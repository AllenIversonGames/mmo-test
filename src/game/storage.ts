import { CLASSES, MOUNTS, MOUNT_UNLOCK_LEVEL, createInventoryItem, makeUid } from './data';
import type { CharacterAppearance, CharacterSaveData, ClassId, GameSettings, MountId } from './types';

const CHARS_KEY = 'valenreach_characters_v1';
const SETTINGS_KEY = 'valenreach_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.35,
  sfxVolume: 0.65,
  muted: false,
  cameraSensitivity: 1.0,
  invertY: false,
  showDamageNumbers: true,
  showKeyHints: true,
  showMinimap: true,
};

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Safely migrate Phase 1 saves into Phase 2 schema without losing any data
export function migrateCharacter(raw: Partial<CharacterSaveData>): CharacterSaveData {
  const classId: ClassId = raw.classId && CLASSES[raw.classId] ? raw.classId : 'warrior';
  const baseClassProg: CharacterSaveData['classProgress'] = {
    warrior: { rank: 1, xp: 0 },
    mage: { rank: 1, xp: 0 },
    rogue: { rank: 1, xp: 0 },
    ranger: { rank: 1, xp: 0 },
    guardian: { rank: 1, xp: 0 },
    paladin: { rank: 1, xp: 0 },
    necromancer: { rank: 1, xp: 0 },
    berserker: { rank: 1, xp: 0 },
    spellblade: { rank: 1, xp: 0 },
    sunblade: { rank: 1, xp: 0 },
  };
  const unlocked = new Set<ClassId>(raw.unlockedClasses ?? ['warrior', 'mage', 'rogue', 'ranger']);
  // Ensure starter classes (including Ranger) are unlocked
  unlocked.add('warrior');
  unlocked.add('mage');
  unlocked.add('rogue');
  unlocked.add('ranger');

  const rawScene = raw.sceneId as string | undefined;
  const validScene: CharacterSaveData['sceneId'] =
    rawScene === 'hollow_crypt' || rawScene === 'embercore' || rawScene === 'sunken_tomb'
      ? rawScene
      : 'overworld';

  const level = raw.level ?? 1;
  const unlockedMountsSet = new Set<MountId>(
    Array.isArray(raw.unlockedMounts) ? raw.unlockedMounts.filter((m): m is MountId => Boolean(MOUNTS[m])) : []
  );
  if (level >= MOUNT_UNLOCK_LEVEL) {
    unlockedMountsSet.add('oakhaven_steed');
  }
  const unlockedMounts = Array.from(unlockedMountsSet);
  const rawActiveMount = raw.activeMountId && unlockedMountsSet.has(raw.activeMountId) ? raw.activeMountId : null;
  const activeMountId: MountId | null = rawActiveMount ?? (unlockedMounts.length > 0 ? unlockedMounts[0] : null);

  return {
    id: raw.id ?? makeUid('hero'),
    name: raw.name ?? 'Adventurer',
    appearance: {
      gender: raw.appearance?.gender ?? 'male',
      hairStyle: raw.appearance?.hairStyle ?? 0,
      hairColor: raw.appearance?.hairColor ?? '#5c3b21',
      face: raw.appearance?.face ?? 0,
      skinTone: raw.appearance?.skinTone ?? '#e6bc98',
      outfit: raw.appearance?.outfit ?? 0,
      armorDye: raw.appearance?.armorDye ?? null,
      capeColor: raw.appearance?.capeColor ?? null,
      showCape: raw.appearance?.showCape ?? true,
      hideHelmet: raw.appearance?.hideHelmet ?? false,
      weaponTransmog: raw.appearance?.weaponTransmog ?? null,
    },
    classId,
    unlockedClasses: Array.from(unlocked),
    classProgress: { ...baseClassProg, ...(raw.classProgress ?? {}) },
    level,
    xp: raw.xp ?? 0,
    gold: raw.gold ?? 60,
    goldEarned: raw.goldEarned ?? 60,
    kills: raw.kills ?? 0,
    bossKills: raw.bossKills ?? 0,
    crafts: raw.crafts ?? 0,
    lootCollected: raw.lootCollected ?? 0,
    gatheredCount: raw.gatheredCount ?? 0,
    dungeonClears: raw.dungeonClears ?? 0,
    hp: raw.hp ?? 220,
    mp: raw.mp ?? 100,
    equipped: raw.equipped ?? {},
    inventory: Array.isArray(raw.inventory) ? raw.inventory : [],
    quests: raw.quests ?? {},
    trackedQuestId: raw.trackedQuestId ?? null,
    discoveredZones: Array.isArray(raw.discoveredZones) ? raw.discoveredZones : ['oakhaven'],
    collectedLore: Array.isArray(raw.collectedLore) ? raw.collectedLore : [],
    activeTitleId: raw.activeTitleId ?? 't_recruit',
    unlockedTitles: Array.isArray(raw.unlockedTitles) && raw.unlockedTitles.length > 0 ? raw.unlockedTitles : ['t_recruit'],
    claimedAchievements: Array.isArray(raw.claimedAchievements) ? raw.claimedAchievements : [],
    dailyDate: raw.dailyDate ?? todayKey(),
    dailyProgress: raw.dailyProgress ?? {},
    dailyClaimed: Array.isArray(raw.dailyClaimed) ? raw.dailyClaimed : [],
    sceneId: validScene,
    posX: raw.posX ?? 0,
    posZ: raw.posZ ?? 7.5,
    unlockedMounts,
    activeMountId,
    seenIntro: raw.seenIntro ?? false,
    updatedAt: raw.updatedAt ?? Date.now(),
  };
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: GameSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

export function loadCharacters(): CharacterSaveData[] {
  try {
    const raw = localStorage.getItem(CHARS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as Partial<CharacterSaveData>[];
    return Array.isArray(list) ? list.map(migrateCharacter) : [];
  } catch {
    return [];
  }
}

export function saveCharacters(list: CharacterSaveData[]) {
  try {
    localStorage.setItem(CHARS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function upsertCharacter(char: CharacterSaveData): CharacterSaveData[] {
  const list = loadCharacters();
  const next = { ...char, updatedAt: Date.now() };
  const idx = list.findIndex((c) => c.id === next.id);
  if (idx >= 0) list[idx] = next;
  else list.unshift(next);
  saveCharacters(list);
  return list;
}

export function deleteCharacter(id: string): CharacterSaveData[] {
  const list = loadCharacters().filter((c) => c.id !== id);
  saveCharacters(list);
  return list;
}

export function createNewCharacter(
  name: string,
  classId: ClassId,
  appearance: CharacterAppearance
): CharacterSaveData {
  const cls = CLASSES[classId];
  const equipped: CharacterSaveData['equipped'] = {
    mainHand: createInventoryItem(cls.starterWeaponId),
    chest: createInventoryItem(cls.starterChestId),
    gloves: createInventoryItem('leather_gloves'),
    boots: createInventoryItem('leather_boots'),
  };
  if (cls.starterOffHandId) equipped.offHand = createInventoryItem(cls.starterOffHandId);
  if (cls.starterHelmetId) equipped.helmet = createInventoryItem(cls.starterHelmetId);

  return migrateCharacter({
    id: makeUid('hero'),
    name: name.trim() || 'Adventurer',
    appearance: { showCape: true, hideHelmet: false, ...appearance },
    classId,
    hp: cls.baseHp + 45,
    mp: cls.baseMp + 20,
    equipped,
    inventory: [
      createInventoryItem('health_potion', 5),
      createInventoryItem('mana_potion', 4),
      createInventoryItem('iron_ore', 2),
      createInventoryItem('sunleaf_herb', 2),
    ],
    trackedQuestId: 'q_first_steps',
    sceneId: 'overworld',
    posX: 0,
    posZ: 7.5,
  });
}

export function exportSaveJson(char: CharacterSaveData): string {
  return JSON.stringify({ app: 'Valenreach', version: 2, character: char }, null, 2);
}

export function importSaveJson(raw: string): CharacterSaveData | null {
  try {
    const parsed = JSON.parse(raw);
    const char = parsed?.character ?? parsed;
    if (!char || typeof char.name !== 'string' || !char.classId || !CLASSES[char.classId as ClassId]) {
      return null;
    }
    return migrateCharacter({ ...char, id: makeUid('hero'), updatedAt: Date.now() });
  } catch {
    return null;
  }
}
