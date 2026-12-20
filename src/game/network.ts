import type { CharacterAppearance, ClassId, SceneId } from './types';

// Clean multiplayer-ready interfaces so a real WebSocket/Colyseus server can be attached
// without rewriting gameplay code. No fake NPC players are spawned.
export interface RemotePlayerSnapshot {
  playerId: string;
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

export interface NetworkAdapter {
  readonly connected: boolean;
  readonly statusLabel: string;
  connect(serverUrl: string): Promise<boolean>;
  disconnect(): void;
  sendPosition(snapshot: RemotePlayerSnapshot): void;
  sendChat(channel: 'world' | 'party', text: string): void;
  inviteToParty(playerId: string): void;
  addFriend(name: string): void;
  inspectPlayer(playerId: string): RemotePlayerSnapshot | null;
}

export class LocalOfflineNetworkAdapter implements NetworkAdapter {
  readonly connected = false;
  readonly statusLabel = 'Local Session (No Multiplayer Server Connected)';

  async connect(_serverUrl: string): Promise<boolean> {
    return false;
  }

  disconnect(): void {
    // no-op in offline session
  }

  sendPosition(_snapshot: RemotePlayerSnapshot): void {
    // ready to serialize player snapshot over WebSocket when backend is connected
  }

  sendChat(_channel: 'world' | 'party', _text: string): void {
    // handled in UI local log only
  }

  inviteToParty(_playerId: string): void {
    // requires live multiplayer session
  }

  addFriend(_name: string): void {
    // requires live multiplayer session
  }

  inspectPlayer(_playerId: string): RemotePlayerSnapshot | null {
    return null;
  }
}

export const networkAdapter: NetworkAdapter = new LocalOfflineNetworkAdapter();
