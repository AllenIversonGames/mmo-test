/**
 * Adventures of Questing — Valenreach
 * Cloudflare Workers + Durable Objects Multiplayer Server
 *
 * Uses the native Workers WebSocketPair API (NO `ws` or `Socket.IO`).
 * Handles HTTP Upgrade manually, provides cross-origin Test Login (/api/login)
 * and Health (/api/health), and runs a single-region Durable Object shard
 * supporting 50+ concurrent players with server-authoritative shared creature
 * HP, atomic kills/respawns, and monotonic anti-desync sequence numbers.
 */

export interface Env {
  REALM_SHARD: DurableObjectNamespace;
  AUTH_SECRET?: string;
}

const MAX_PLAYERS = 50;
const BROADCAST_INTERVAL_MS = 100; // 10 Hz tick for smooth 30–50 player sync
const VALID_SCENES = new Set(['overworld', 'hollow_crypt', 'embercore', 'sunken_tomb']);
const VALID_CLASSES = new Set([
  'warrior',
  'mage',
  'rogue',
  'ranger',
  'guardian',
  'paladin',
  'necromancer',
  'berserker',
  'sunblade',
  'spellblade',
]);
const VALID_MOUNTS = new Set([
  'oakhaven_steed',
  'shadow_wolf',
  'frost_stag',
  'ember_drake',
  'aether_panther',
]);

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

function cleanStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen) || fallback;
}

function cleanNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  return /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;
}

function sanitizeAppearance(raw: unknown) {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    gender: a.gender === 'female' ? 'female' : 'male',
    hairStyle: Math.floor(cleanNum(a.hairStyle, 0, 7, 0)),
    hairColor: sanitizeColor(a.hairColor, '#3b281c'),
    face: Math.floor(cleanNum(a.face, 0, 3, 0)),
    skinTone: sanitizeColor(a.skinTone, '#e2b992'),
    outfit: Math.floor(cleanNum(a.outfit, 0, 3, 0)),
    armorDye: typeof a.armorDye === 'string' && /^#[0-9a-fA-F]{6}$/.test(a.armorDye) ? a.armorDye : null,
    capeColor: typeof a.capeColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(a.capeColor) ? a.capeColor : null,
    showCape: a.showCape !== false,
    hideHelmet: Boolean(a.hideHelmet),
    weaponTransmog: typeof a.weaponTransmog === 'string' ? cleanStr(a.weaponTransmog, 20) : null,
  };
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function signTestToken(account: string, secret: string): Promise<{ token: string; expiresAt: number }> {
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  const payload = `${account}|${expiresAt}|${crypto.randomUUID().slice(0, 8)}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
  return {
    token: `${toBase64Url(new TextEncoder().encode(payload))}.${toBase64Url(sig)}`,
    expiresAt,
  };
}

interface ShardPlayer {
  playerId: string;
  account: string;
  name: string;
  classId: string;
  level: number;
  title?: string;
  appearance: ReturnType<typeof sanitizeAppearance>;
  sceneId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  mountId: string | null;
  partyId: string | null;
  lastSeq: number;
  lastMoveAt: number;
  lastChatAt: number;
  lastHitAt: number;
  ws: WebSocket;
}

interface SharedEnemy {
  id: string;
  sceneId: string;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTime: number;
  respawnAt: number;
  ownerId: string | null;
  contributors: Map<string, number>;
}

interface PartyState {
  id: string;
  leaderId: string;
  memberIds: string[];
}

export class RealmShard implements DurableObject {
  private players = new Map<string, ShardPlayer>();
  private enemies = new Map<string, SharedEnemy>();
  private parties = new Map<string, PartyState>();
  private partySeq = 1;
  private snapshotSeq = 1;
  private enemySeq = 1;
  private dirtyPlayers = false;
  private dirtyScenes = new Set<string>();
  private tickHandle: ReturnType<typeof setInterval> | null = null;
  private state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
    void this.state; // kept for future persistent storage hooks
  }

  private ensureTickLoop() {
    if (this.tickHandle !== null) return;
    this.tickHandle = setInterval(() => this.tick(), BROADCAST_INTERVAL_MS);
  }

  private stopTickLoopIfEmpty() {
    if (this.players.size === 0 && this.tickHandle !== null) {
      clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
  }

  private serializePlayer(p: ShardPlayer) {
    return {
      playerId: p.playerId,
      account: p.account,
      name: p.name,
      classId: p.classId,
      level: p.level,
      title: p.title,
      appearance: p.appearance,
      sceneId: p.sceneId,
      x: Number(p.x.toFixed(2)),
      y: Number(p.y.toFixed(2)),
      z: Number(p.z.toFixed(2)),
      yaw: Number(p.yaw.toFixed(3)),
      hp: p.hp,
      maxHp: p.maxHp,
      mountId: p.mountId,
      seq: p.lastSeq,
    };
  }

  private serializeEnemy(e: SharedEnemy) {
    return {
      id: e.id,
      x: Number(e.x.toFixed(2)),
      z: Number(e.z.toFixed(2)),
      hp: Math.round(e.hp),
      maxHp: e.maxHp,
      alive: e.alive,
      ownerId: e.ownerId,
    };
  }

  private send(ws: WebSocket, payload: unknown) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // socket already closing
    }
  }

  private broadcastAll(payload: unknown, excludeId?: string) {
    const json = JSON.stringify(payload);
    for (const [id, p] of this.players) {
      if (id === excludeId) continue;
      try {
        p.ws.send(json);
      } catch {
        // ignore broken socket until close handler runs
      }
    }
  }

  private broadcastScene(sceneId: string, payload: unknown, excludeId?: string) {
    const json = JSON.stringify(payload);
    for (const [id, p] of this.players) {
      if (id === excludeId || p.sceneId !== sceneId) continue;
      try {
        p.ws.send(json);
      } catch {
        // ignore broken socket
      }
    }
  }

  private sendSceneEnemies(ws: WebSocket, sceneId: string) {
    const list: ReturnType<typeof this.serializeEnemy>[] = [];
    for (const e of this.enemies.values()) {
      if (e.sceneId === sceneId) list.push(this.serializeEnemy(e));
    }
    this.send(ws, {
      type: 'enemy:snapshot',
      seq: this.enemySeq++,
      sceneId,
      enemies: list,
    });
  }

  private broadcastPartyUpdate(partyId: string) {
    const party = this.parties.get(partyId);
    if (!party) return;
    const members = party.memberIds
      .map((id) => this.players.get(id))
      .filter((p): p is ShardPlayer => Boolean(p))
      .map((p) => ({
        playerId: p.playerId,
        name: p.name,
        classId: p.classId,
        level: p.level,
        isLeader: p.playerId === party.leaderId,
        hpPct: Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100))),
      }));
    for (const mid of party.memberIds) {
      const m = this.players.get(mid);
      if (m) this.send(m.ws, { type: 'party:update', partyId: party.id, members });
    }
  }

  private removeFromParty(player: ShardPlayer) {
    if (!player.partyId) return;
    const party = this.parties.get(player.partyId);
    player.partyId = null;
    if (!party) return;
    party.memberIds = party.memberIds.filter((id) => id !== player.playerId);
    this.send(player.ws, { type: 'party:update', partyId: null, members: [] });
    if (party.memberIds.length <= 1) {
      for (const remId of party.memberIds) {
        const rem = this.players.get(remId);
        if (rem) {
          rem.partyId = null;
          this.send(rem.ws, { type: 'party:update', partyId: null, members: [] });
        }
      }
      this.parties.delete(party.id);
    } else {
      if (party.leaderId === player.playerId) party.leaderId = party.memberIds[0];
      this.broadcastPartyUpdate(party.id);
    }
  }

  private tick() {
    const now = Date.now();

    // 1. Batched player snapshot (10 Hz) with monotonic seq number
    if (this.dirtyPlayers && this.players.size > 0) {
      this.dirtyPlayers = false;
      this.broadcastAll({
        type: 'snapshot',
        seq: this.snapshotSeq++,
        ts: now,
        onlinePlayers: this.players.size,
        maxPlayers: MAX_PLAYERS,
        players: Array.from(this.players.values()).map((p) => this.serializePlayer(p)),
      });
    }

    // 2. Check authoritative enemy respawns so all players see respawns simultaneously
    for (const e of this.enemies.values()) {
      if (!e.alive && now >= e.respawnAt) {
        e.alive = true;
        e.hp = e.maxHp;
        e.x = e.homeX;
        e.z = e.homeZ;
        e.ownerId = null;
        e.contributors.clear();
        this.broadcastScene(e.sceneId, {
          type: 'enemy:respawn',
          sceneId: e.sceneId,
          enemyId: e.id,
          hp: e.hp,
          maxHp: e.maxHp,
          x: e.x,
          z: e.z,
        });
      }
    }

    // 3. Batched shared creature HP/position sync per dirty scene
    for (const sceneId of this.dirtyScenes) {
      const list: ReturnType<typeof this.serializeEnemy>[] = [];
      for (const e of this.enemies.values()) {
        if (e.sceneId === sceneId) list.push(this.serializeEnemy(e));
      }
      this.broadcastScene(sceneId, {
        type: 'enemy:snapshot',
        seq: this.enemySeq++,
        sceneId,
        enemies: list,
      });
    }
    this.dirtyScenes.clear();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/health') {
      const scenes: Record<string, number> = {};
      for (const p of this.players.values()) {
        scenes[p.sceneId] = (scenes[p.sceneId] ?? 0) + 1;
      }
      return jsonResponse({
        ok: true,
        runtime: 'cloudflare-workers-websocketpair',
        name: 'Adventures of Questing — Valenreach Test Realm',
        version: '0.1.3',
        onlinePlayers: this.players.size,
        maxPlayers: MAX_PLAYERS,
        trackedEnemies: this.enemies.size,
        scenes,
      });
    }

    if (url.pathname === '/ws') {
      // Manual HTTP Upgrade handling required by Cloudflare Workers WebSocketPair API
      const upgradeHeader = request.headers.get('Upgrade');
      if (!upgradeHeader || upgradeHeader.toLowerCase() !== 'websocket') {
        return new Response('Expected Upgrade: websocket', {
          status: 426,
          headers: CORS_HEADERS,
        });
      }

      const pair = new WebSocketPair();
      const clientSocket = pair[0];
      const serverSocket = pair[1];

      // Must call accept() on the server side of WebSocketPair
      serverSocket.accept();
      this.handleWebSocket(serverSocket);

      return new Response(null, {
        status: 101,
        webSocket: clientSocket,
      });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  }

  private handleWebSocket(ws: WebSocket) {
    let playerId: string | null = null;
    this.ensureTickLoop();

    ws.addEventListener('message', (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type ?? '');

      if (type === 'ping') {
        this.send(ws, { type: 'pong', ts: Date.now() });
        return;
      }

      if (type === 'join') {
        const requestedId = cleanStr(msg.playerId, 64);
        if (!requestedId) return;
        const alreadyExists = this.players.has(requestedId);
        if (!alreadyExists && this.players.size >= MAX_PLAYERS) {
          this.send(ws, { type: 'error', message: `Realm full (${MAX_PLAYERS}/${MAX_PLAYERS} players).` });
          ws.close(1013, 'Server full');
          return;
        }
        const existing = this.players.get(requestedId);
        if (existing && existing.ws !== ws) {
          try {
            existing.ws.close(1000, 'Reconnected elsewhere');
          } catch {
            // ignore
          }
        }
        const rawClass = cleanStr(msg.classId, 24, 'warrior');
        const rawScene = cleanStr(msg.sceneId, 24, 'overworld');
        const p: ShardPlayer = {
          playerId: requestedId,
          account: cleanStr(msg.account, 24, 'Guest'),
          name: cleanStr(msg.name, 20, 'Adventurer'),
          classId: VALID_CLASSES.has(rawClass) ? rawClass : 'warrior',
          level: Math.floor(cleanNum(msg.level, 1, 99, 1)),
          title: msg.title ? cleanStr(msg.title, 28) : undefined,
          appearance: sanitizeAppearance(msg.appearance),
          sceneId: VALID_SCENES.has(rawScene) ? rawScene : 'overworld',
          x: cleanNum(msg.x, -140, 140, 0),
          y: cleanNum(msg.y, -20, 60, 0),
          z: cleanNum(msg.z, -140, 140, 7.5),
          yaw: cleanNum(msg.yaw, -Math.PI * 4, Math.PI * 4, Math.PI),
          hp: Math.floor(cleanNum(msg.hp, 1, 100000, 200)),
          maxHp: Math.floor(cleanNum(msg.maxHp, 1, 100000, 200)),
          mountId: typeof msg.mountId === 'string' && VALID_MOUNTS.has(msg.mountId) ? msg.mountId : null,
          partyId: existing?.partyId ?? null,
          lastSeq: 0,
          lastMoveAt: 0,
          lastChatAt: 0,
          lastHitAt: 0,
          ws,
        };
        playerId = p.playerId;
        this.players.set(p.playerId, p);

        this.send(ws, {
          type: 'welcome',
          seq: this.snapshotSeq++,
          maxPlayers: MAX_PLAYERS,
          onlinePlayers: this.players.size,
          players: Array.from(this.players.values()).map((pl) => this.serializePlayer(pl)),
        });
        // Immediately push authoritative creature state for player's scene
        this.sendSceneEnemies(ws, p.sceneId);

        this.broadcastAll(
          {
            type: 'player:joined',
            player: this.serializePlayer(p),
            onlinePlayers: this.players.size,
            maxPlayers: MAX_PLAYERS,
          },
          p.playerId
        );
        this.broadcastAll({
          type: 'chat',
          id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          channel: 'system',
          sender: 'Realm',
          text: `${p.name} joined Valenreach (${this.players.size}/${MAX_PLAYERS} online).`,
          timestamp: Date.now(),
        });
        return;
      }

      if (!playerId) return;
      const p = this.players.get(playerId);
      if (!p) return;

      if (type === 'move') {
        const now = Date.now();
        if (now - p.lastMoveAt < 50) return;
        const incomingSeq = Number(msg.seq);
        if (Number.isFinite(incomingSeq) && incomingSeq > 0) {
          if (incomingSeq < p.lastSeq) return; // drop stale out-of-order packets
          p.lastSeq = incomingSeq;
        }
        p.lastMoveAt = now;
        const prevScene = p.sceneId;
        const rawScene = cleanStr(msg.sceneId, 24, p.sceneId);
        p.sceneId = VALID_SCENES.has(rawScene) ? rawScene : p.sceneId;
        p.x = cleanNum(msg.x, -140, 140, p.x);
        p.y = cleanNum(msg.y, -20, 60, p.y);
        p.z = cleanNum(msg.z, -140, 140, p.z);
        p.yaw = cleanNum(msg.yaw, -Math.PI * 4, Math.PI * 4, p.yaw);
        p.hp = Math.floor(cleanNum(msg.hp, 0, 100000, p.hp));
        p.maxHp = Math.floor(cleanNum(msg.maxHp, 1, 100000, p.maxHp));
        if (msg.level !== undefined) p.level = Math.floor(cleanNum(msg.level, 1, 99, p.level));
        if (typeof msg.classId === 'string' && VALID_CLASSES.has(msg.classId)) p.classId = msg.classId;
        if (msg.mountId !== undefined) {
          p.mountId = typeof msg.mountId === 'string' && VALID_MOUNTS.has(msg.mountId) ? msg.mountId : null;
        }
        this.dirtyPlayers = true;

        if (p.sceneId !== prevScene) {
          this.sendSceneEnemies(ws, p.sceneId);
        }
      } else if (type === 'enemy:seed') {
        const sceneId = cleanStr(msg.sceneId, 24, p.sceneId);
        if (!VALID_SCENES.has(sceneId)) return;
        const list = Array.isArray(msg.enemies) ? msg.enemies : [];
        for (const raw of list.slice(0, 120)) {
          const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const id = cleanStr(item.id, 64);
          if (!id || this.enemies.has(id)) continue; // idempotent! never reset live creature
          const maxHp = Math.floor(cleanNum(item.maxHp, 10, 500000, 100));
          const x = cleanNum(item.x, -140, 140, 0);
          const z = cleanNum(item.z, -140, 140, 0);
          this.enemies.set(id, {
            id,
            sceneId,
            homeX: x,
            homeZ: z,
            x,
            z,
            hp: maxHp,
            maxHp,
            alive: true,
            respawnTime: cleanNum(item.respawnTime, 3, 300, 18),
            respawnAt: 0,
            ownerId: null,
            contributors: new Map(),
          });
        }
        this.sendSceneEnemies(ws, sceneId);
      } else if (type === 'enemy:hit') {
        const now = Date.now();
        if (now - p.lastHitAt < 45) return; // anti-spam rate limit
        p.lastHitAt = now;
        const enemyId = cleanStr(msg.enemyId, 64);
        const sceneId = cleanStr(msg.sceneId, 24, p.sceneId);
        if (!enemyId || !VALID_SCENES.has(sceneId)) return;
        let e = this.enemies.get(enemyId);
        if (!e) {
          const maxHp = Math.floor(cleanNum(msg.maxHp, 10, 500000, 120));
          const x = cleanNum(msg.x, -140, 140, p.x);
          const z = cleanNum(msg.z, -140, 140, p.z);
          e = {
            id: enemyId,
            sceneId,
            homeX: x,
            homeZ: z,
            x,
            z,
            hp: maxHp,
            maxHp,
            alive: true,
            respawnTime: cleanNum(msg.respawnTime, 3, 300, 18),
            respawnAt: 0,
            ownerId: p.playerId,
            contributors: new Map(),
          };
          this.enemies.set(enemyId, e);
        }
        if (!e.alive) {
          // Correct stale client immediately so ghost creatures cannot persist
          this.send(ws, {
            type: 'enemy:killed',
            sceneId: e.sceneId,
            enemyId: e.id,
            killerId: '',
            contributors: [],
            respawnIn: Math.max(1, Math.ceil((e.respawnAt - now) / 1000)),
          });
          return;
        }
        const dmg = Math.floor(cleanNum(msg.damage, 1, 2500, 10));
        e.hp = Math.max(0, e.hp - dmg);
        if (!e.ownerId || !this.players.has(e.ownerId)) e.ownerId = p.playerId;
        e.contributors.set(p.playerId, (e.contributors.get(p.playerId) ?? 0) + dmg);
        if (Number.isFinite(Number(msg.x)) && Number.isFinite(Number(msg.z))) {
          e.x = cleanNum(msg.x, -140, 140, e.x);
          e.z = cleanNum(msg.z, -140, 140, e.z);
        }
        if (e.hp <= 0) {
          e.alive = false;
          e.respawnAt = now + e.respawnTime * 1000;
          const contributors = Array.from(e.contributors.keys());
          e.contributors.clear();
          e.ownerId = null;
          this.broadcastScene(e.sceneId, {
            type: 'enemy:killed',
            sceneId: e.sceneId,
            enemyId: e.id,
            killerId: p.playerId,
            contributors,
            respawnIn: Math.ceil(e.respawnTime),
          });
        } else {
          this.dirtyScenes.add(e.sceneId);
        }
      } else if (type === 'enemy:pos') {
        const enemyId = cleanStr(msg.enemyId, 64);
        const e = this.enemies.get(enemyId);
        if (!e || !e.alive) return;
        // Only the authoritative aggro owner steers the shared creature's position
        if (!e.ownerId || !this.players.has(e.ownerId)) e.ownerId = p.playerId;
        if (e.ownerId !== p.playerId) return;
        e.x = cleanNum(msg.x, -140, 140, e.x);
        e.z = cleanNum(msg.z, -140, 140, e.z);
        this.dirtyScenes.add(e.sceneId);
      } else if (type === 'chat') {
        const now = Date.now();
        if (now - p.lastChatAt < 700) return;
        p.lastChatAt = now;
        const text = cleanStr(msg.text, 160);
        if (!text) return;
        const channel = msg.channel === 'party' ? 'party' : 'world';
        const chatPayload = {
          type: 'chat',
          id: `msg_${now}_${Math.random().toString(36).slice(2, 6)}`,
          channel,
          sender: p.name,
          text,
          timestamp: now,
        };
        if (channel === 'party' && p.partyId) {
          const party = this.parties.get(p.partyId);
          if (party) {
            for (const mid of party.memberIds) {
              const m = this.players.get(mid);
              if (m) this.send(m.ws, chatPayload);
            }
          }
        } else {
          this.broadcastAll(chatPayload);
        }
      } else if (type === 'party:invite') {
        const targetId = cleanStr(msg.targetId, 64);
        const target = this.players.get(targetId);
        if (!target || target.playerId === p.playerId) return;
        this.send(target.ws, {
          type: 'party:invite',
          fromId: p.playerId,
          fromName: p.name,
        });
      } else if (type === 'party:accept') {
        const fromId = cleanStr(msg.fromId, 64);
        const leader = this.players.get(fromId);
        if (!leader || leader.playerId === p.playerId) return;
        let party: PartyState | undefined = leader.partyId ? this.parties.get(leader.partyId) : undefined;
        if (!party) {
          party = { id: `pty_${this.partySeq++}`, leaderId: leader.playerId, memberIds: [leader.playerId] };
          this.parties.set(party.id, party);
          leader.partyId = party.id;
        }
        if (party.memberIds.length >= 4) {
          this.send(ws, { type: 'error', message: 'Party is full (4/4).' });
          return;
        }
        this.removeFromParty(p);
        if (!party.memberIds.includes(p.playerId)) party.memberIds.push(p.playerId);
        p.partyId = party.id;
        this.broadcastPartyUpdate(party.id);
      } else if (type === 'party:leave') {
        this.removeFromParty(p);
      }
    });

    const cleanup = () => {
      if (!playerId) return;
      const p = this.players.get(playerId);
      if (!p || p.ws !== ws) return;
      this.removeFromParty(p);
      for (const e of this.enemies.values()) {
        if (e.ownerId === playerId) e.ownerId = null;
      }
      this.players.delete(playerId);
      this.broadcastAll({
        type: 'player:left',
        playerId,
        onlinePlayers: this.players.size,
        maxPlayers: MAX_PLAYERS,
      });
      this.stopTickLoopIfEmpty();
    };

    ws.addEventListener('close', cleanup);
    ws.addEventListener('error', cleanup);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // Test / Guest Login endpoint (no real passwords stored or required)
    if (url.pathname === '/api/login' && request.method === 'POST') {
      let body: Record<string, unknown> = {};
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
      }
      const account = cleanStr(body.accountName, 24);
      if (!account || account.length < 2) {
        return jsonResponse({ ok: false, error: 'Enter an account name (2–24 characters).' }, 400);
      }
      const secret = env.AUTH_SECRET || 'valenreach-test-realm-session-key';
      const { token, expiresAt } = await signTestToken(account, secret);
      const wsProto = url.protocol === 'https:' ? 'wss:' : 'ws:';
      return jsonResponse({
        ok: true,
        account,
        sessionToken: token,
        expiresAt,
        wsUrl: `${wsProto}//${url.host}/ws`,
        maxPlayers: MAX_PLAYERS,
      });
    }

    if (url.pathname === '/api/health' || url.pathname === '/ws') {
      const shardId = env.REALM_SHARD.idFromName('valenreach-main');
      const stub = env.REALM_SHARD.get(shardId);
      return stub.fetch(request);
    }

    return jsonResponse(
      {
        ok: true,
        service: 'Adventures of Questing — Valenreach Realm Worker',
        version: '0.1.3',
        endpoints: ['/api/health', '/api/login (POST)', '/ws (WebSocketPair)'],
      },
      200
    );
  },
};
