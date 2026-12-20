import type { CharacterAppearance, ClassId, SceneId } from './types';

export interface RemotePlayerSnapshot {
  playerId: string;
  account?: string;
  name: string;
  classId: ClassId;
  level: number;
  title?: string;
  appearance: CharacterAppearance;
  sceneId: SceneId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
}

export interface PartyMember {
  playerId: string;
  name: string;
  classId: ClassId;
  level: number;
  isLeader: boolean;
  hpPct: number;
}

export interface PartyInvite {
  fromId: string;
  fromName: string;
}

export interface FriendEntry {
  playerId: string;
  name: string;
  online: boolean;
  lastRegion?: string;
}

export interface SocialChatMessage {
  id: string;
  channel: 'world' | 'party' | 'system';
  sender: string;
  text: string;
  timestamp: number;
}

export interface TestAccount {
  accountName: string;
  serverUrl: string;
  signedInAt: number;
}

const TEST_ACCOUNT_KEY = 'aoq_test_account_v1';

export function getDefaultServerUrl(): string {
  if (typeof window === 'undefined') return '';
  const { protocol, host, hostname } = window.location;
  // GitHub Pages & file:// launcher have no local WebSocket backend by default
  if (protocol === 'file:' || hostname.endsWith('github.io')) return '';
  const wsProto = protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProto}//${host}/ws`;
}

export function loadTestAccount(): TestAccount | null {
  try {
    const raw = localStorage.getItem(TEST_ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TestAccount>;
    if (!parsed.accountName || typeof parsed.accountName !== 'string') return null;
    return {
      accountName: parsed.accountName.trim().slice(0, 24),
      serverUrl: typeof parsed.serverUrl === 'string' ? parsed.serverUrl.trim() : getDefaultServerUrl(),
      signedInAt: typeof parsed.signedInAt === 'number' ? parsed.signedInAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveTestAccount(account: TestAccount | null) {
  try {
    if (!account) {
      localStorage.removeItem(TEST_ACCOUNT_KEY);
    } else {
      localStorage.setItem(TEST_ACCOUNT_KEY, JSON.stringify(account));
    }
  } catch {
    // ignore storage errors
  }
}

export interface MultiplayerCallbacks {
  onStatusChange?: (connected: boolean, label: string, onlineCount: number, maxPlayers: number) => void;
  onPlayersSync?: (players: RemotePlayerSnapshot[]) => void;
  onChat?: (msg: SocialChatMessage) => void;
  onPartyUpdate?: (partyId: string | null, members: PartyMember[]) => void;
  onPartyInvite?: (invite: PartyInvite) => void;
  onError?: (message: string) => void;
}

export interface NetworkAdapter {
  readonly connected: boolean;
  readonly statusLabel: string;
  readonly onlineCount: number;
  readonly maxPlayers: number;
  setCallbacks(cb: MultiplayerCallbacks): void;
  connect(serverUrl: string, localPlayer?: RemotePlayerSnapshot): Promise<boolean>;
  disconnect(): void;
  updateLocalIdentity(localPlayer: RemotePlayerSnapshot): void;
  sendPosition(snapshot: RemotePlayerSnapshot): void;
  sendChat(channel: 'world' | 'party', text: string): void;
  inviteToParty(playerId: string): void;
  acceptPartyInvite(fromId: string): void;
  leaveParty(): void;
  addFriend(name: string): void;
  inspectPlayer(playerId: string): RemotePlayerSnapshot | null;
  getPlayers(): RemotePlayerSnapshot[];
}

export class WsMultiplayerAdapter implements NetworkAdapter {
  private ws: WebSocket | null = null;
  private cb: MultiplayerCallbacks = {};
  private players = new Map<string, RemotePlayerSnapshot>();
  private localPlayer: RemotePlayerSnapshot | null = null;
  private lastUrl = '';
  private lastSentAt = 0;
  private manualDisconnect = false;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;

  connected = false;
  statusLabel = 'Offline Local Mode';
  onlineCount = 0;
  maxPlayers = 50;

  setCallbacks(cb: MultiplayerCallbacks) {
    this.cb = cb;
  }

  private emitStatus(connected: boolean, label: string) {
    this.connected = connected;
    this.statusLabel = label;
    this.cb.onStatusChange?.(connected, label, this.onlineCount, this.maxPlayers);
  }

  private emitPlayers() {
    this.cb.onPlayersSync?.(Array.from(this.players.values()));
  }

  async connect(serverUrl: string, localPlayer?: RemotePlayerSnapshot): Promise<boolean> {
    if (localPlayer) this.localPlayer = localPlayer;
    const trimmed = serverUrl.trim();
    if (!trimmed) {
      this.disconnect();
      this.emitStatus(false, 'Offline Local Mode (No Server URL)');
      return false;
    }
    this.manualDisconnect = false;
    this.lastUrl = trimmed;
    this.clearReconnect();
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.emitStatus(false, 'Connecting to realm server...');

    return new Promise((resolve) => {
      let settled = false;
      const done = (ok: boolean) => {
        if (!settled) {
          settled = true;
          resolve(ok);
        }
      };

      let socket: WebSocket;
      try {
        socket = new WebSocket(trimmed);
      } catch {
        this.emitStatus(false, 'Invalid WebSocket URL (use ws:// or wss://)');
        done(false);
        return;
      }

      this.ws = socket;
      const timeout = window.setTimeout(() => {
        if (socket.readyState === WebSocket.CONNECTING) {
          socket.close();
          this.emitStatus(false, 'Offline Local Mode (Server Unreachable)');
          done(false);
        }
      }, 4500);

      socket.onopen = () => {
        window.clearTimeout(timeout);
        this.reconnectAttempts = 0;
        if (this.localPlayer) {
          socket.send(JSON.stringify({ type: 'join', ...this.localPlayer }));
        }
        this.emitStatus(true, `Connected (${this.onlineCount || 1}/${this.maxPlayers})`);
        done(true);
      };

      socket.onmessage = (evt) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = String(msg.type ?? '');
        if (type === 'welcome') {
          this.maxPlayers = Number(msg.maxPlayers) || 50;
          this.onlineCount = Number(msg.onlinePlayers) || 1;
          this.players.clear();
          const list = Array.isArray(msg.players) ? (msg.players as RemotePlayerSnapshot[]) : [];
          for (const pl of list) {
            if (pl?.playerId) this.players.set(pl.playerId, pl);
          }
          this.emitStatus(true, `Live Realm (${this.onlineCount}/${this.maxPlayers} online)`);
          this.emitPlayers();
        } else if (type === 'snapshot') {
          this.maxPlayers = Number(msg.maxPlayers) || this.maxPlayers;
          this.onlineCount = Number(msg.onlinePlayers) || this.players.size;
          const list = Array.isArray(msg.players) ? (msg.players as RemotePlayerSnapshot[]) : [];
          const next = new Map<string, RemotePlayerSnapshot>();
          for (const pl of list) {
            if (pl?.playerId) next.set(pl.playerId, pl);
          }
          this.players = next;
          this.emitStatus(true, `Live Realm (${this.onlineCount}/${this.maxPlayers} online)`);
          this.emitPlayers();
        } else if (type === 'player:joined') {
          const pl = msg.player as RemotePlayerSnapshot | undefined;
          if (pl?.playerId) {
            this.players.set(pl.playerId, pl);
            this.onlineCount = Number(msg.onlinePlayers) || this.players.size;
            this.emitStatus(true, `Live Realm (${this.onlineCount}/${this.maxPlayers} online)`);
            this.emitPlayers();
          }
        } else if (type === 'player:left') {
          const id = String(msg.playerId ?? '');
          this.players.delete(id);
          this.onlineCount = Number(msg.onlinePlayers) || this.players.size;
          this.emitStatus(true, `Live Realm (${this.onlineCount}/${this.maxPlayers} online)`);
          this.emitPlayers();
        } else if (type === 'chat') {
          this.cb.onChat?.({
            id: String(msg.id ?? `msg_${Date.now()}`),
            channel: msg.channel === 'party' ? 'party' : msg.channel === 'system' ? 'system' : 'world',
            sender: String(msg.sender ?? 'Realm'),
            text: String(msg.text ?? ''),
            timestamp: Number(msg.timestamp) || Date.now(),
          });
        } else if (type === 'party:update') {
          const members = Array.isArray(msg.members) ? (msg.members as PartyMember[]) : [];
          this.cb.onPartyUpdate?.(msg.partyId ? String(msg.partyId) : null, members);
        } else if (type === 'party:invite') {
          this.cb.onPartyInvite?.({
            fromId: String(msg.fromId ?? ''),
            fromName: String(msg.fromName ?? 'Player'),
          });
        } else if (type === 'error') {
          this.cb.onError?.(String(msg.message ?? 'Server error'));
        }
      };

      socket.onerror = () => {
        window.clearTimeout(timeout);
        if (!settled) {
          this.emitStatus(false, 'Offline Local Mode (No Realm Server)');
          done(false);
        }
      };

      socket.onclose = () => {
        window.clearTimeout(timeout);
        this.ws = null;
        this.players.clear();
        this.onlineCount = 0;
        this.emitPlayers();
        if (!this.manualDisconnect && this.reconnectAttempts < 3 && this.lastUrl) {
          this.reconnectAttempts += 1;
          this.emitStatus(false, `Reconnecting (${this.reconnectAttempts}/3)...`);
          this.reconnectTimer = window.setTimeout(() => {
            void this.connect(this.lastUrl);
          }, 1800 * this.reconnectAttempts);
        } else {
          this.emitStatus(false, 'Offline Local Mode');
        }
        done(false);
      };
    });
  }

  private clearReconnect() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.clearReconnect();
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.players.clear();
    this.onlineCount = 0;
    this.emitPlayers();
    this.emitStatus(false, 'Offline Local Mode');
  }

  updateLocalIdentity(localPlayer: RemotePlayerSnapshot): void {
    this.localPlayer = localPlayer;
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'join', ...localPlayer }));
    }
  }

  sendPosition(snapshot: RemotePlayerSnapshot): void {
    this.localPlayer = snapshot;
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastSentAt < 100) return; // 10 Hz throttle
    this.lastSentAt = now;
    this.ws.send(
      JSON.stringify({
        type: 'move',
        sceneId: snapshot.sceneId,
        x: snapshot.x,
        y: snapshot.y,
        z: snapshot.z,
        yaw: snapshot.yaw,
        hp: snapshot.hp,
        maxHp: snapshot.maxHp,
        level: snapshot.level,
        classId: snapshot.classId,
      })
    );
  }

  sendChat(channel: 'world' | 'party', text: string): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'chat', channel, text }));
  }

  inviteToParty(playerId: string): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'party:invite', targetId: playerId }));
  }

  acceptPartyInvite(fromId: string): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'party:accept', fromId }));
  }

  leaveParty(): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'party:leave' }));
  }

  addFriend(_name: string): void {
    // reserved for future persistent friend list service
  }

  inspectPlayer(playerId: string): RemotePlayerSnapshot | null {
    return this.players.get(playerId) ?? null;
  }

  getPlayers(): RemotePlayerSnapshot[] {
    return Array.from(this.players.values());
  }
}

export const networkAdapter: NetworkAdapter = new WsMultiplayerAdapter();
