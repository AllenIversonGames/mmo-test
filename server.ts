import express from 'express';
import http from 'http';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { WebSocket, WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT) || 3000;
const MAX_PLAYERS = 50;
const BROADCAST_INTERVAL_MS = 100; // 10 Hz batched sync for 30–50 players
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

const EPHEMERAL_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(24).toString('hex');

interface PlayerAppearance {
  gender: 'male' | 'female';
  hairStyle: number;
  hairColor: string;
  face: number;
  skinTone: string;
  outfit: number;
  armorDye?: string | null;
  capeColor?: string | null;
  showCape?: boolean;
  hideHelmet?: boolean;
  weaponTransmog?: string | null;
}

interface ServerPlayer {
  playerId: string;
  account: string;
  name: string;
  classId: string;
  level: number;
  title?: string;
  appearance: PlayerAppearance;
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
  lastChatAt: number;
  lastMoveAt: number;
  lastHitAt: number;
  alive: boolean;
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

function sanitizeAppearance(raw: unknown): PlayerAppearance {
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

function serializePlayer(p: ServerPlayer) {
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

function serializeEnemy(e: SharedEnemy) {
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

function safeSend(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function start() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Cross-origin headers so GitHub Pages clients can call /api/login & /api/health
  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const players = new Map<string, ServerPlayer>();
  const enemies = new Map<string, SharedEnemy>();
  const parties = new Map<string, PartyState>();
  let partySeq = 1;
  let snapshotSeq = 1;
  let enemySeq = 1;
  let dirtyPositions = false;
  const dirtyScenes = new Set<string>();

  app.get('/api/health', (_req, res) => {
    const scenes: Record<string, number> = {};
    for (const p of players.values()) {
      scenes[p.sceneId] = (scenes[p.sceneId] ?? 0) + 1;
    }
    res.json({
      ok: true,
      runtime: 'node-ws',
      name: 'Adventures of Questing — Valenreach Test Realm',
      version: '0.1.3',
      onlinePlayers: players.size,
      maxPlayers: MAX_PLAYERS,
      trackedEnemies: enemies.size,
      scenes,
    });
  });

  app.post('/api/login', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const account = cleanStr(body.accountName, 24);
    if (!account || account.length < 2) {
      res.status(400).json({ ok: false, error: 'Enter an account name (2–24 characters).' });
      return;
    }
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    const payload = `${account}|${expiresAt}|${crypto.randomBytes(4).toString('hex')}`;
    const sig = crypto.createHmac('sha256', EPHEMERAL_SECRET).update(payload).digest('base64url');
    const token = `${Buffer.from(payload).toString('base64url')}.${sig}`;
    const wsProto = req.protocol === 'https' ? 'wss:' : 'ws:';
    res.json({
      ok: true,
      account,
      sessionToken: token,
      expiresAt,
      wsUrl: `${wsProto}//${req.get('host')}/ws`,
      maxPlayers: MAX_PLAYERS,
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32 * 1024 });

  const broadcastAll = (payload: unknown, excludeId?: string) => {
    const json = JSON.stringify(payload);
    for (const [id, p] of players) {
      if (id === excludeId) continue;
      if (p.ws.readyState === WebSocket.OPEN) p.ws.send(json);
    }
  };

  const broadcastScene = (sceneId: string, payload: unknown, excludeId?: string) => {
    const json = JSON.stringify(payload);
    for (const [id, p] of players) {
      if (id === excludeId || p.sceneId !== sceneId) continue;
      if (p.ws.readyState === WebSocket.OPEN) p.ws.send(json);
    }
  };

  const sendSceneEnemies = (ws: WebSocket, sceneId: string) => {
    const list: ReturnType<typeof serializeEnemy>[] = [];
    for (const e of enemies.values()) {
      if (e.sceneId === sceneId) list.push(serializeEnemy(e));
    }
    safeSend(ws, { type: 'enemy:snapshot', seq: enemySeq++, sceneId, enemies: list });
  };

  const broadcastPartyUpdate = (partyId: string) => {
    const party = parties.get(partyId);
    if (!party) return;
    const members = party.memberIds
      .map((id) => players.get(id))
      .filter((p): p is ServerPlayer => Boolean(p))
      .map((p) => ({
        playerId: p.playerId,
        name: p.name,
        classId: p.classId,
        level: p.level,
        isLeader: p.playerId === party.leaderId,
        hpPct: Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100))),
      }));
    for (const mid of party.memberIds) {
      const m = players.get(mid);
      if (m) safeSend(m.ws, { type: 'party:update', partyId: party.id, members });
    }
  };

  const removeFromParty = (player: ServerPlayer) => {
    if (!player.partyId) return;
    const party = parties.get(player.partyId);
    player.partyId = null;
    if (!party) return;
    party.memberIds = party.memberIds.filter((id) => id !== player.playerId);
    safeSend(player.ws, { type: 'party:update', partyId: null, members: [] });
    if (party.memberIds.length <= 1) {
      for (const remId of party.memberIds) {
        const rem = players.get(remId);
        if (rem) {
          rem.partyId = null;
          safeSend(rem.ws, { type: 'party:update', partyId: null, members: [] });
        }
      }
      parties.delete(party.id);
    } else {
      if (party.leaderId === player.playerId) party.leaderId = party.memberIds[0];
      broadcastPartyUpdate(party.id);
    }
  };

  wss.on('connection', (ws) => {
    let playerId: string | null = null;

    ws.on('pong', () => {
      if (playerId) {
        const p = players.get(playerId);
        if (p) p.alive = true;
      }
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type ?? '');

      if (type === 'ping') {
        safeSend(ws, { type: 'pong', ts: Date.now() });
        return;
      }

      if (type === 'join') {
        const requestedId = cleanStr(msg.playerId, 64);
        if (!requestedId) return;
        const alreadyExists = players.has(requestedId);
        if (!alreadyExists && players.size >= MAX_PLAYERS) {
          safeSend(ws, { type: 'error', message: `Realm test server is full (${MAX_PLAYERS}/${MAX_PLAYERS} players).` });
          ws.close();
          return;
        }
        const existing = players.get(requestedId);
        if (existing && existing.ws !== ws) existing.ws.terminate();

        const rawClass = cleanStr(msg.classId, 24, 'warrior');
        const rawScene = cleanStr(msg.sceneId, 24, 'overworld');
        const p: ServerPlayer = {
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
          lastChatAt: 0,
          lastMoveAt: 0,
          lastHitAt: 0,
          alive: true,
          ws,
        };
        playerId = p.playerId;
        players.set(p.playerId, p);

        safeSend(ws, {
          type: 'welcome',
          seq: snapshotSeq++,
          maxPlayers: MAX_PLAYERS,
          onlinePlayers: players.size,
          players: Array.from(players.values()).map(serializePlayer),
        });
        sendSceneEnemies(ws, p.sceneId);
        broadcastAll(
          { type: 'player:joined', player: serializePlayer(p), onlinePlayers: players.size, maxPlayers: MAX_PLAYERS },
          p.playerId
        );
        broadcastAll({
          type: 'chat',
          id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          channel: 'system',
          sender: 'Realm',
          text: `${p.name} entered Valenreach (${players.size}/${MAX_PLAYERS} online).`,
          timestamp: Date.now(),
        });
        return;
      }

      if (!playerId) return;
      const p = players.get(playerId);
      if (!p) return;
      p.alive = true;

      if (type === 'move') {
        const now = Date.now();
        if (now - p.lastMoveAt < 50) return;
        const incomingSeq = Number(msg.seq);
        if (Number.isFinite(incomingSeq) && incomingSeq > 0) {
          if (incomingSeq < p.lastSeq) return;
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
        if (msg.appearance) p.appearance = sanitizeAppearance(msg.appearance);
        if (msg.mountId !== undefined) {
          p.mountId = typeof msg.mountId === 'string' && VALID_MOUNTS.has(msg.mountId) ? msg.mountId : null;
        }
        dirtyPositions = true;
        if (p.sceneId !== prevScene) sendSceneEnemies(ws, p.sceneId);
      } else if (type === 'enemy:seed') {
        const sceneId = cleanStr(msg.sceneId, 24, p.sceneId);
        if (!VALID_SCENES.has(sceneId)) return;
        const list = Array.isArray(msg.enemies) ? msg.enemies : [];
        for (const raw of list.slice(0, 120)) {
          const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const id = cleanStr(item.id, 64);
          if (!id || enemies.has(id)) continue;
          const maxHp = Math.floor(cleanNum(item.maxHp, 10, 500000, 100));
          const x = cleanNum(item.x, -140, 140, 0);
          const z = cleanNum(item.z, -140, 140, 0);
          enemies.set(id, {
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
        sendSceneEnemies(ws, sceneId);
      } else if (type === 'enemy:hit') {
        const now = Date.now();
        if (now - p.lastHitAt < 45) return;
        p.lastHitAt = now;
        const enemyId = cleanStr(msg.enemyId, 64);
        const sceneId = cleanStr(msg.sceneId, 24, p.sceneId);
        if (!enemyId || !VALID_SCENES.has(sceneId)) return;
        let e = enemies.get(enemyId);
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
          enemies.set(enemyId, e);
        }
        if (!e.alive) {
          safeSend(ws, {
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
        if (!e.ownerId || !players.has(e.ownerId)) e.ownerId = p.playerId;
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
          broadcastScene(e.sceneId, {
            type: 'enemy:killed',
            sceneId: e.sceneId,
            enemyId: e.id,
            killerId: p.playerId,
            contributors,
            respawnIn: Math.ceil(e.respawnTime),
          });
        } else {
          dirtyScenes.add(e.sceneId);
        }
      } else if (type === 'enemy:pos') {
        const enemyId = cleanStr(msg.enemyId, 64);
        const e = enemies.get(enemyId);
        if (!e || !e.alive) return;
        if (!e.ownerId || !players.has(e.ownerId)) e.ownerId = p.playerId;
        if (e.ownerId !== p.playerId) return;
        e.x = cleanNum(msg.x, -140, 140, e.x);
        e.z = cleanNum(msg.z, -140, 140, e.z);
        dirtyScenes.add(e.sceneId);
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
          const party = parties.get(p.partyId);
          if (party) {
            for (const mid of party.memberIds) {
              const m = players.get(mid);
              if (m) safeSend(m.ws, chatPayload);
            }
          }
        } else {
          broadcastAll(chatPayload);
        }
      } else if (type === 'party:invite') {
        const targetId = cleanStr(msg.targetId, 64);
        const target = players.get(targetId);
        if (!target || target.playerId === p.playerId) return;
        safeSend(target.ws, { type: 'party:invite', fromId: p.playerId, fromName: p.name });
      } else if (type === 'party:accept') {
        const fromId = cleanStr(msg.fromId, 64);
        const leader = players.get(fromId);
        if (!leader || leader.playerId === p.playerId) return;
        let party: PartyState | undefined = leader.partyId ? parties.get(leader.partyId) : undefined;
        if (!party) {
          party = { id: `pty_${partySeq++}`, leaderId: leader.playerId, memberIds: [leader.playerId] };
          parties.set(party.id, party);
          leader.partyId = party.id;
        }
        if (party.memberIds.length >= 4) {
          safeSend(ws, { type: 'error', message: 'Party is full (4/4).' });
          return;
        }
        removeFromParty(p);
        if (!party.memberIds.includes(p.playerId)) party.memberIds.push(p.playerId);
        p.partyId = party.id;
        broadcastPartyUpdate(party.id);
      } else if (type === 'party:leave') {
        removeFromParty(p);
      }
    });

    ws.on('close', () => {
      if (!playerId) return;
      const p = players.get(playerId);
      if (!p || p.ws !== ws) return;
      removeFromParty(p);
      for (const e of enemies.values()) {
        if (e.ownerId === playerId) e.ownerId = null;
      }
      players.delete(playerId);
      broadcastAll({ type: 'player:left', playerId, onlinePlayers: players.size, maxPlayers: MAX_PLAYERS });
    });
  });

  const tickTimer = setInterval(() => {
    const now = Date.now();
    if (dirtyPositions && players.size > 0) {
      dirtyPositions = false;
      broadcastAll({
        type: 'snapshot',
        seq: snapshotSeq++,
        ts: now,
        onlinePlayers: players.size,
        maxPlayers: MAX_PLAYERS,
        players: Array.from(players.values()).map(serializePlayer),
      });
    }
    for (const e of enemies.values()) {
      if (!e.alive && now >= e.respawnAt) {
        e.alive = true;
        e.hp = e.maxHp;
        e.x = e.homeX;
        e.z = e.homeZ;
        e.ownerId = null;
        e.contributors.clear();
        broadcastScene(e.sceneId, {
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
    for (const sceneId of dirtyScenes) {
      const list: ReturnType<typeof serializeEnemy>[] = [];
      for (const e of enemies.values()) {
        if (e.sceneId === sceneId) list.push(serializeEnemy(e));
      }
      broadcastScene(sceneId, { type: 'enemy:snapshot', seq: enemySeq++, sceneId, enemies: list });
    }
    dirtyScenes.clear();
  }, BROADCAST_INTERVAL_MS);

  const pingTimer = setInterval(() => {
    for (const [id, p] of players) {
      if (!p.alive) {
        removeFromParty(p);
        players.delete(id);
        p.ws.terminate();
        broadcastAll({ type: 'player:left', playerId: id, onlinePlayers: players.size, maxPlayers: MAX_PLAYERS });
        continue;
      }
      p.alive = false;
      p.ws.ping();
    }
  }, 15000);

  server.on('close', () => {
    clearInterval(tickTimer);
    clearInterval(pingTimer);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Valenreach v0.1.3] Server listening on http://0.0.0.0:${PORT} (WS /ws, max ${MAX_PLAYERS} players)`);
  });
}

start().catch((err) => {
  console.error('Failed to start multiplayer server:', err);
  process.exit(1);
});
