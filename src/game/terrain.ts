import { DUNGEONS, ZONES } from './data';
import type { DungeonId, SceneId } from './types';

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

// Expanded world radius supporting all 12 interconnected biomes
export const WORLD_RADIUS = 132;
export const RIVER_CENTER_X = 24;

export const OVERWORLD_COLLIDERS: CircleCollider[] = [
  // Central Aether Fountain
  { x: 0, z: 0, r: 3.4 },
  // Town Houses
  { x: -16, z: -14, r: 5.5 },
  { x: 18, z: -14, r: 5.2 },
  { x: 20, z: 12, r: 4.2 },
  { x: -18, z: 18, r: 5.0 },
  { x: -4, z: 22, r: 4.4 },
  // Waterfall cliff
  { x: 32, z: -12, r: 4.5 },
  { x: 29, z: -17, r: 3.8 },
  // Briarwood tents
  { x: -53, z: -29, r: 2.8 },
  { x: -43, z: -42, r: 2.8 },
  // Ancient ruin pillars framing Hollow Crypt Portal
  { x: -4.2, z: -77.5, r: 1.5 },
  { x: 12.2, z: -77.5, r: 1.5 },
  // Frostpeak Lodge houses
  { x: 66, z: -42, r: 4.8 },
  { x: 88, z: -38, r: 4.4 },
  // Sunscourge Pyramid centerpiece
  { x: 96, z: 78, r: 8.5 },
  // Blackhollow Castle towers
  { x: -24, z: -116, r: 4.2 },
  { x: 0, z: -116, r: 4.2 },
  // Saltwind tavern
  { x: -56, z: 68, r: 4.4 },
];

export const DUNGEON_PORTAL_POS = { x: DUNGEONS.hollow_crypt.portalX, z: DUNGEONS.hollow_crypt.portalZ };
export const DUNGEON_RETURN_POS = { x: 0, z: 6 };
export const DUNGEON_SPAWN_POS = { x: 0, z: 2 };

export interface ChestDef {
  id: string;
  x: number;
  z: number;
  scene: SceneId;
  rewardGold: number;
  rewardItems: { itemId: string; qty: number }[];
}

export const CHESTS: ChestDef[] = [
  { id: 'chest_briar', x: -51, z: -38, scene: 'overworld', rewardGold: 85, rewardItems: [{ itemId: 'aether_shard', qty: 2 }, { itemId: 'elixir_sun', qty: 1 }] },
  { id: 'chest_meadow', x: 45, z: 24, scene: 'overworld', rewardGold: 60, rewardItems: [{ itemId: 'mana_potion', qty: 3 }, { itemId: 'iron_ore', qty: 3 }] },
  { id: 'chest_frost', x: 92, z: -48, scene: 'overworld', rewardGold: 160, rewardItems: [{ itemId: 'mithril_ore', qty: 3 }, { itemId: 'frost_brew', qty: 1 }] },
  { id: 'chest_cove', x: -84, z: 86, scene: 'overworld', rewardGold: 150, rewardItems: [{ itemId: 'elixir_sun', qty: 2 }, { itemId: 'aether_shard', qty: 2 }] },
  { id: 'chest_elder', x: -88, z: 18, scene: 'overworld', rewardGold: 110, rewardItems: [{ itemId: 'sunleaf_herb', qty: 4 }, { itemId: 'timber_wood', qty: 4 }] },
  // Hollow Crypt
  { id: 'chest_dungeon_ward', x: 11, z: -50, scene: 'hollow_crypt', rewardGold: 140, rewardItems: [{ itemId: 'hollow_essence', qty: 2 }, { itemId: 'elixir_sun', qty: 2 }] },
  { id: 'chest_dungeon_final', x: 0, z: -95, scene: 'hollow_crypt', rewardGold: 280, rewardItems: [{ itemId: 'hollow_essence', qty: 3 }, { itemId: 'sunreach_greatsword', qty: 1 }] },
  // Embercore Caldera
  { id: 'chest_ember_ward', x: 11, z: -50, scene: 'embercore', rewardGold: 240, rewardItems: [{ itemId: 'ember_core', qty: 2 }, { itemId: 'frost_brew', qty: 2 }] },
  { id: 'chest_ember_final', x: 0, z: -95, scene: 'embercore', rewardGold: 460, rewardItems: [{ itemId: 'ember_core', qty: 4 }, { itemId: 'ember_sigil', qty: 1 }] },
  // Sunken Pharaoh's Tomb
  { id: 'chest_tomb_ward', x: 11, z: -50, scene: 'sunken_tomb', rewardGold: 260, rewardItems: [{ itemId: 'pharaoh_gold', qty: 2 }, { itemId: 'frost_brew', qty: 2 }] },
  { id: 'chest_tomb_final', x: 0, z: -95, scene: 'sunken_tomb', rewardGold: 520, rewardItems: [{ itemId: 'pharaoh_gold', qty: 4 }, { itemId: 'scarab_charm', qty: 1 }] },
];

function hash2(ix: number, iz: number): number {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function riverCenterZOffset(z: number): number {
  return RIVER_CENTER_X + Math.sin(z * 0.05) * 3.8;
}

export function isOnBridge(x: number, z: number): boolean {
  const rx = riverCenterZOffset(z);
  return Math.abs(z - 4.5) <= 4.2 && Math.abs(x - rx) <= 6.2;
}

export function isRoad(x: number, z: number): boolean {
  const townDist = Math.hypot(x, z);
  if (townDist < 12.8) return true;
  // North road to Ashen Ruins & Blackhollow Castle
  if (z <= -8 && z >= -114 && Math.abs(x - Math.sin(z * 0.05) * 2.5) < 3.2) return true;
  // West branch to Briarwood Camp & Cinderfall
  if (x >= -84 && x <= 0 && z <= -18 && z >= -82 && Math.abs((z + 32) - (x + 44) * 0.65) < 3.0) return true;
  // Direct west trail to Elderwood Ruins
  if (x >= -82 && x <= -12 && Math.abs(z - 6) < 3.0) return true;
  // East road over bridge to Emerald Meadow & Sunscourge
  if (x >= 10 && x <= 84 && Math.abs(z - 4.5) < 2.9) return true;
  // NE trail to Frostpeak
  if (x >= 20 && x <= 84 && z <= 4 && z >= -58 && Math.abs(z + (x - 20) * 0.92) < 3.0) return true;
  // SE trail to Sunscourge Kingdom
  if (x >= 34 && x <= 84 && z >= 6 && z <= 64 && Math.abs(z - (x - 30) * 1.05) < 3.0) return true;
  // SW road to Bandit Crossroads & Saltwind Cove
  if (z >= 10 && z <= 80 && Math.abs(x + z * 0.88) < 3.0) return true;
  // Training yard dirt circle
  if (Math.hypot(x + 19, z - 8) < 7.2) return true;
  return false;
}

export function getBiomeAt(x: number, z: number): string {
  if (x > 48 && z < -24) return 'snow';
  if (x < -48 && z < -46) return 'volcano';
  if (x > 44 && z > 28) return 'desert';
  if (z < -82 && Math.abs(x + 8) < 42) return 'graveyard';
  if (x < -42 && z > 48) return 'coast';
  if (x < -52 && z >= -22 && z <= 32) return 'forest';
  return 'meadow';
}

export function getGroundHeight(x: number, z: number, sceneId: SceneId = 'overworld'): number {
  if (sceneId !== 'overworld') {
    if (z < -72) {
      const distDais = Math.hypot(x, z + 86);
      if (distDais < 7.5) return 0.32;
      if (distDais < 9.5) return (1 - (distDais - 7.5) / 2) * 0.32;
    }
    return 0;
  }

  const dist = Math.hypot(x, z);
  const townFlatten = Math.max(0, Math.min(1, (dist - 19) / 14));

  const n1 = smoothNoise(x * 0.028 + 10, z * 0.028 + 10) - 0.5;
  const n2 = smoothNoise(x * 0.075 + 25, z * 0.075 - 7) - 0.5;
  let h = (n1 * 4.8 + n2 * 1.1) * townFlatten;

  // Elevate Frostpeak snow plateau gently
  const snowD = Math.hypot(x - 82, z + 56);
  if (snowD < 34) {
    const t = 1 - snowD / 34;
    h = h * (1 - t * 0.7) + (2.6 + n2 * 1.2) * (t * 0.7);
  }

  // Elevate Ashen Ruins & Blackhollow ridge
  const ruinDist = Math.hypot(x - 4, z + 72);
  if (ruinDist < 22) {
    const t = 1 - ruinDist / 22;
    h = h * (1 - t) + 2.2 * t;
  }
  const castleDist = Math.hypot(x + 12, z + 108);
  if (castleDist < 26) {
    const t = 1 - castleDist / 26;
    h = h * (1 - t) + 3.0 * t;
  }

  // Flatten Saltwind Cove slightly toward sandy shoreline
  const coveD = Math.hypot(x + 72, z - 78);
  if (coveD < 30) {
    const t = 1 - coveD / 30;
    h = h * (1 - t * 0.85) + -0.15 * (t * 0.85);
  }

  // Smooth Cinderfall volcanic crater bowl
  const volcD = Math.hypot(x + 82, z + 78);
  if (volcD < 30) {
    const t = 1 - volcD / 30;
    h = h * (1 - t * 0.7) + 1.4 * (t * 0.7);
  }

  // Whispering Stream riverbed carving
  const rx = riverCenterZOffset(z);
  const riverDist = Math.abs(x - rx);
  if (z > -20 && z < 75 && riverDist < 7.2) {
    const trench = Math.cos((riverDist / 7.2) * Math.PI * 0.5);
    h -= trench * trench * 1.9;
  }

  // Stone Arch Bridge deck above water
  if (isOnBridge(x, z)) {
    const bx = Math.abs(x - rx) / 6.2;
    const arch = (1 - bx * bx) * 0.95 + 0.35;
    h = Math.max(h, arch);
  }

  // Natural mountain cliff perimeter beyond playable boundary
  if (dist > WORLD_RADIUS - 4) {
    const rim = (dist - (WORLD_RADIUS - 4)) / 20;
    const ridgeNoise = smoothNoise(x * 0.055, z * 0.055) * 6.5;
    h += Math.pow(rim, 1.55) * 22 + ridgeNoise * Math.min(1, rim);
  }

  // Keep town plaza cleanly flat at y = 0
  if (dist < 18) {
    const k = Math.max(0, (dist - 12) / 6);
    h = h * k;
  }

  return h;
}

export function clampDungeonPosition(x: number, z: number): { x: number; z: number } {
  let cz = Math.max(-97.5, Math.min(8.5, z));
  let maxX = 13.5;
  if (cz > -4) maxX = 6.5;
  else if (cz > -28) maxX = 13.2;
  else if (cz > -38) maxX = 4.2;
  else if (cz > -60) maxX = 14.2;
  else if (cz > -70) maxX = 4.5;
  else maxX = 16.5;
  return { x: Math.max(-maxX, Math.min(maxX, x)), z: cz };
}

export function getDungeonRoomAt(z: number): number {
  if (z < -66) return 3;
  if (z < -34) return 2;
  return 1;
}

export function getZoneAt(x: number, z: number, sceneId: SceneId) {
  if (sceneId !== 'overworld') {
    const d = DUNGEONS[sceneId as DungeonId];
    const r = getDungeonRoomAt(z);
    const roomLabel = r === 1 ? 'Antechamber' : r === 2 ? 'Hall of Trials' : 'Inner Sanctum';
    return { id: d.id, name: `${d.name} — ${roomLabel}`, subtitle: d.subtitle };
  }
  let best = ZONES[0];
  let bestDist = Infinity;
  for (const zDef of ZONES) {
    const d = Math.hypot(x - zDef.x, z - zDef.z);
    if (d <= zDef.radius && d < bestDist) {
      bestDist = d;
      best = zDef;
    }
  }
  if (bestDist === Infinity) {
    return { id: 'valen_wilds', name: 'Valenreach Wilds', subtitle: 'Open Frontier' };
  }
  return { id: best.id, name: best.name, subtitle: best.subtitle };
}

export const DUNGEON_HAZARDS = [
  { x: -5, z: -16, r: 2.8 },
  { x: 5, z: -21, r: 2.8 },
  { x: -6, z: -51, r: 3.1 },
  { x: 6, z: -51, r: 3.1 },
];
