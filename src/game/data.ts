import type {
  AchievementDef,
  CharacterSaveData,
  ClassDef,
  ClassId,
  ComputedStats,
  DailyChallengeDef,
  DungeonDef,
  DungeonId,
  EnemyDef,
  EnemyKind,
  EquipSlot,
  GatherNodeDef,
  InventoryItem,
  ItemDef,
  ItemSetBonusDef,
  LoreDef,
  MountDef,
  MountId,
  NpcDef,
  QuestDef,
  Rarity,
  RecipeDef,
  TitleDef,
  ZoneDef,
} from './types';

export const MAX_LEVEL = 20;
export const MOUNT_UNLOCK_LEVEL = 10;

export const MOUNT_ORDER: MountId[] = [
  'oakhaven_steed',
  'shadow_wolf',
  'frost_stag',
  'ember_drake',
  'aether_panther',
];

export const MOUNTS: Record<MountId, MountDef> = {
  oakhaven_steed: {
    id: 'oakhaven_steed',
    name: 'Oakhaven Charger',
    tagline: 'Sturdy bay warhorse outfitted with Valenreach gold tack.',
    rarity: 'uncommon',
    levelReq: MOUNT_UNLOCK_LEVEL,
    costGold: 0,
    speedMult: 1.48,
    bodyColor: '#6f4729',
    accentColor: '#e6b84c',
    eyeColor: '#24170f',
    saddleColor: '#8d2d23',
    dustColor: '#cbb692',
    unlockHint: 'Auto-unlocked at Level 10',
    shape: 'horse',
  },
  shadow_wolf: {
    id: 'shadow_wolf',
    name: 'Briarwood Dire Wolf',
    tagline: 'Fast woodland runner tamed from the deep Briarwood pack.',
    rarity: 'rare',
    levelReq: MOUNT_UNLOCK_LEVEL,
    costGold: 180,
    speedMult: 1.54,
    bodyColor: '#48505d',
    accentColor: '#c98e46',
    eyeColor: '#ffba42',
    saddleColor: '#3a2b20',
    dustColor: '#a7b0be',
    unlockHint: 'Level 10 · 180g at Stables',
    shape: 'wolf',
  },
  frost_stag: {
    id: 'frost_stag',
    name: 'Rimehorn Stag',
    tagline: 'Sure-footed winter hart crowned with gleaming frost antlers.',
    rarity: 'rare',
    levelReq: MOUNT_UNLOCK_LEVEL,
    costGold: 320,
    speedMult: 1.58,
    bodyColor: '#e5eef7',
    accentColor: '#76d4ff',
    eyeColor: '#58b8f0',
    saddleColor: '#315375',
    dustColor: '#cceeff',
    unlockHint: 'Level 10 · 320g at Stables',
    shape: 'stag',
  },
  ember_drake: {
    id: 'ember_drake',
    name: 'Embercore Drake',
    tagline: 'Winged caldera ground-drake forged in volcanic ash and flame.',
    rarity: 'epic',
    levelReq: MOUNT_UNLOCK_LEVEL,
    costGold: 480,
    speedMult: 1.64,
    bodyColor: '#962920',
    accentColor: '#ff9638',
    eyeColor: '#ffe066',
    saddleColor: '#2d1c19',
    dustColor: '#ff9c54',
    unlockHint: 'Level 10 · 480g at Stables',
    shape: 'drake',
  },
  aether_panther: {
    id: 'aether_panther',
    name: 'Astral Panther',
    tagline: 'Swift gilded prowler trailing faint arcane starlight.',
    rarity: 'legendary',
    levelReq: MOUNT_UNLOCK_LEVEL,
    costGold: 550,
    speedMult: 1.68,
    bodyColor: '#2d244c',
    accentColor: '#f5c75d',
    eyeColor: '#a884ff',
    saddleColor: '#4c2b78',
    dustColor: '#b794ff',
    unlockHint: 'Level 10 · 550g at Stables',
    shape: 'panther',
  },
};

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#c8c2b4',
  uncommon: '#59c779',
  rare: '#4da3ff',
  epic: '#b774ff',
  legendary: '#f5b041',
};

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

export const SKIN_TONES = [
  '#f4d6be',
  '#e6bc98',
  '#d29c72',
  '#b5784f',
  '#8b5434',
  '#5d3724',
];

export const HAIR_COLORS = [
  '#2c221b',
  '#5c3b21',
  '#9e6c2b',
  '#d9b15f',
  '#8f2f24',
  '#38495c',
  '#cbd2db',
  '#6b4875',
  '#2a8068',
  '#e06388',
];

export const ARMOR_DYES = [
  { name: 'Default', hex: null },
  { name: 'Royal Blue', hex: '#2a5691' },
  { name: 'Crimson', hex: '#8c2626' },
  { name: 'Emerald', hex: '#246b46' },
  { name: 'Obsidian', hex: '#24272e' },
  { name: 'Gilded Gold', hex: '#c79634' },
  { name: 'Frost White', hex: '#cfd9e6' },
  { name: 'Amethyst', hex: '#59337a' },
  { name: 'Cinder Orange', hex: '#b34b1e' },
];

export const CAPE_COLORS = [
  { name: 'Match Armor', hex: null },
  { name: 'Crimson Banner', hex: '#8c2222' },
  { name: 'Azure Dawn', hex: '#214d85' },
  { name: 'Forest Cloak', hex: '#255939' },
  { name: 'Shadow Velvet', hex: '#1e1b24' },
  { name: 'Sunburst Gold', hex: '#c9932e' },
  { name: 'Glacier Mantle', hex: '#c4d8ed' },
  { name: 'Void Silk', hex: '#5c2a80' },
];

export const HAIR_STYLE_NAMES = [
  'Swept Hero',
  'Spiky Crest',
  'Long Braid',
  'Ranger Tail',
  'Noble Part',
  'Twin Tails',
  'Battle Mohawk',
  'Royal Waves',
];

export const FACE_NAMES = ['Determined', 'Calm', 'Fierce'];

export const OUTFIT_COLORS = [
  { name: 'Oakhaven Blue', primary: '#2d5885', secondary: '#c9a34e' },
  { name: 'Briarwood Green', primary: '#316244', secondary: '#9a7a42' },
  { name: 'Ironheart Crimson', primary: '#7d2828', secondary: '#d2c29d' },
  { name: 'Dusk Slate', primary: '#3a3f4a', secondary: '#7fa4c9' },
];

export const TITLES: TitleDef[] = [
  { id: 't_recruit', label: 'Oakhaven Recruit', unlockHint: 'Starter title', color: '#d6c8ad' },
  { id: 't_briar', label: 'Briarwood Bane', unlockHint: 'Clear Briarwood Camp', color: '#78d47e' },
  { id: 't_crypt', label: 'Crypt Breaker', unlockHint: 'Defeat Malakor, the Hollow King', color: '#c78cff' },
  { id: 't_explorer', label: 'Realm Cartographer', unlockHint: 'Discover 8 regions', color: '#63c7ff' },
  { id: 't_frost', label: 'Frostpeak Warden', unlockHint: 'Defeat Ymirak, Frost Colossus', color: '#94e2ff' },
  { id: 't_ember', label: 'Ember Sovereign', unlockHint: 'Defeat Pyroclast in Embercore Caldera', color: '#ff8e52' },
  { id: 't_pharaoh', label: 'Tomb Conqueror', unlockHint: 'Defeat Khemra in Sunken Tomb', color: '#f5c75d' },
  { id: 't_loremaster', label: 'Loremaster of Valen', unlockHint: 'Discover 6 Lore Monuments', color: '#ffd98a' },
  { id: 't_artisan', label: 'Master Artisan', unlockHint: 'Craft or upgrade 10 times', color: '#e6b345' },
  { id: 't_legend', label: 'Legend of Valenreach', unlockHint: 'Reach Level 10', color: '#ffdf6b' },
];

export const ITEM_SETS: Record<string, ItemSetBonusDef> = {
  ironheart: {
    id: 'ironheart',
    name: 'Ironheart Vanguard',
    bonus2Text: '+45 HP · +8 DEF',
    bonus2: { hp: 45, def: 8 },
    bonus4Text: '+120 HP · +18 ATK · +14 DEF',
    bonus4: { hp: 120, atk: 18, def: 14 },
  },
  hollow: {
    id: 'hollow',
    name: 'Hollow Sovereign',
    bonus2Text: '+16 ATK · +6% CRIT',
    bonus2: { atk: 16, crit: 6 },
    bonus4Text: '+35 ATK · +80 MP · +12% CRIT',
    bonus4: { atk: 35, mp: 80, crit: 12 },
  },
  frostpeak: {
    id: 'frostpeak',
    name: 'Frostpeak Warden',
    bonus2Text: '+90 HP · +12 DEF',
    bonus2: { hp: 90, def: 12 },
    bonus4Text: '+210 HP · +24 ATK · +22 DEF',
    bonus4: { hp: 210, atk: 24, def: 22 },
  },
  sunscourge: {
    id: 'sunscourge',
    name: 'Sunscourge Pharaoh',
    bonus2Text: '+24 ATK · +8% CRIT',
    bonus2: { atk: 24, crit: 8 },
    bonus4Text: '+52 ATK · +15% CRIT · +0.8 SPD',
    bonus4: { atk: 52, crit: 15, speed: 0.8 },
  },
};

export const DUNGEONS: Record<DungeonId, DungeonDef> = {
  hollow_crypt: {
    id: 'hollow_crypt',
    name: 'Hollow Crypt',
    subtitle: 'Vault of the Fallen King',
    levelRange: 'Lv 3–6',
    portalX: 4,
    portalZ: -77.5,
    returnX: 4,
    returnZ: -71,
    skyHex: '#130f1c',
    fogHex: '#130f1c',
    wallTint: '#39324a',
    floorTint: '#252036',
    accentHex: '#b36eff',
    fireHex: '#b66eff',
    hazardHex: '#ff426b',
    bossKind: 'hollow_king',
    bossName: 'Malakor, the Hollow King',
  },
  embercore: {
    id: 'embercore',
    name: 'Embercore Caldera',
    subtitle: 'Molten Heart of Cinderfall',
    levelRange: 'Lv 6–10',
    portalX: -86,
    portalZ: -86,
    returnX: -76,
    returnZ: -75,
    skyHex: '#240f0c',
    fogHex: '#240f0c',
    wallTint: '#3b2421',
    floorTint: '#2b1a18',
    accentHex: '#ff6f36',
    fireHex: '#ff7b29',
    hazardHex: '#ff4800',
    bossKind: 'pyroclast',
    bossName: 'Pyroclast, Ember Sovereign',
  },
  sunken_tomb: {
    id: 'sunken_tomb',
    name: "Sunken Pharaoh's Tomb",
    subtitle: 'Buried Vault of Sunscourge',
    levelRange: 'Lv 7–12',
    portalX: 88,
    portalZ: 68,
    returnX: 78,
    returnZ: 58,
    skyHex: '#21190e',
    fogHex: '#21190e',
    wallTint: '#6e5838',
    floorTint: '#4f3e26',
    accentHex: '#f5c749',
    fireHex: '#ffd166',
    hazardHex: '#d4a12c',
    bossKind: 'khemra',
    bossName: 'Khemra, the Undying Pharaoh',
  },
};

export const CLASSES: Record<ClassId, ClassDef> = {
  warrior: {
    id: 'warrior',
    name: 'Warrior',
    tagline: 'Heavy melee strikes & battlefield dominance',
    role: 'Melee Bruiser',
    color: '#d9534f',
    accent: '#f2b84b',
    passive: { id: 'p_warrior', name: 'Iron Resolve', description: 'Gain +10% armor mitigation and restore 12 HP on melee kills.' },
    baseHp: 215,
    baseMp: 75,
    baseAtk: 25,
    baseDef: 14,
    baseCrit: 10,
    moveSpeed: 7.5,
    preferredWeapon: 'Greatsword / Broadsword',
    starterWeaponId: 'iron_broadsword',
    starterOffHandId: 'wooden_buckler',
    starterChestId: 'tunic_oak',
    abilities: [
      { id: 'cleave', name: 'Iron Cleave', key: '1', description: 'Heavy sweeping strike in a front arc.', cooldown: 3.2, manaCost: 10, range: 4.8, kind: 'melee', power: 1.7, color: '#e05a47', unlockRank: 1, icon: 'sword' },
      { id: 'whirlwind', name: 'Whirlwind', key: '2', description: 'Spinning blade storm damaging every nearby foe.', cooldown: 7.2, manaCost: 18, range: 5.2, radius: 5.4, kind: 'aoe', power: 1.6, color: '#f2a141', unlockRank: 1, icon: 'wind' },
      { id: 'war_cry', name: 'Rallying Shout', key: '3', description: 'Restore HP and boost ATK power for 8s.', cooldown: 14, manaCost: 16, range: 0, kind: 'buff', power: 0.28, duration: 8, color: '#e8c456', unlockRank: 1, icon: 'shield' },
      { id: 'heroic_leap', name: 'Breaker Charge', key: '4', description: 'Lunge forward and slam with crushing force.', cooldown: 9.5, manaCost: 22, range: 8.5, radius: 4.8, kind: 'dash', power: 2.25, color: '#ff6e42', unlockRank: 2, icon: 'flame' },
    ],
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    tagline: 'Ranged arcane bolts & explosive area spells',
    role: 'Spellcaster',
    color: '#4da3ff',
    accent: '#9bd8ff',
    passive: { id: 'p_mage', name: 'Aether Conduit', description: 'Basic bolts restore bonus MP and spells hit +12% harder.' },
    baseHp: 160,
    baseMp: 145,
    baseAtk: 31,
    baseDef: 8,
    baseCrit: 14,
    moveSpeed: 7.3,
    preferredWeapon: 'Arcane Staff',
    starterWeaponId: 'apprentice_staff',
    starterOffHandId: 'amber_orb',
    starterChestId: 'mage_vestment',
    starterHelmetId: 'apprentice_hat',
    abilities: [
      { id: 'fireball', name: 'Firebolt', key: '1', description: 'Hurl a blazing bolt that erupts on impact.', cooldown: 2.4, manaCost: 12, range: 21, radius: 3.6, kind: 'projectile', power: 1.8, color: '#ff7b38', unlockRank: 1, icon: 'flame' },
      { id: 'frost_nova', name: 'Frost Nova', key: '2', description: 'Freezing ring damaging and chilling nearby foes.', cooldown: 7.5, manaCost: 22, range: 6.5, radius: 7.0, kind: 'aoe', power: 1.55, color: '#5cc8ff', unlockRank: 1, icon: 'snowflake' },
      { id: 'aether_mend', name: 'Aether Mend', key: '3', description: 'Channel sky-energy to recover health.', cooldown: 12, manaCost: 24, range: 0, kind: 'heal', power: 0.44, color: '#63e3a1', unlockRank: 1, icon: 'heart' },
      { id: 'starfall', name: 'Storm Lance', key: '4', description: 'Overcharged lightning spear with massive burst.', cooldown: 9, manaCost: 28, range: 22, radius: 4.8, kind: 'projectile', power: 2.65, color: '#a774ff', unlockRank: 2, icon: 'zap' },
    ],
  },
  rogue: {
    id: 'rogue',
    name: 'Rogue',
    tagline: 'Swift strikes, high critical rate & nimble dashes',
    role: 'Skirmisher',
    color: '#59c779',
    accent: '#d8f56c',
    passive: { id: 'p_rogue', name: 'Lethal Tempo', description: 'Critical strikes restore 8 MP and grant swift mobility.' },
    baseHp: 180,
    baseMp: 95,
    baseAtk: 27,
    baseDef: 10,
    baseCrit: 25,
    moveSpeed: 8.6,
    preferredWeapon: 'Twin Daggers',
    starterWeaponId: 'iron_dagger',
    starterOffHandId: 'parry_dagger',
    starterChestId: 'scout_jerkin',
    starterHelmetId: 'scout_hood',
    abilities: [
      { id: 'twin_fang', name: 'Twin Fang', key: '1', description: 'Rapid dagger slashes with heightened crit.', cooldown: 2.2, manaCost: 8, range: 4.4, kind: 'melee', power: 1.6, color: '#59c779', unlockRank: 1, icon: 'sword' },
      { id: 'shadow_step', name: 'Shadow Lunge', key: '2', description: 'Dash through foes slicing everything nearby.', cooldown: 6, manaCost: 16, range: 9, radius: 3.8, kind: 'dash', power: 1.9, color: '#6ce0a8', unlockRank: 1, icon: 'wind' },
      { id: 'blade_flurry', name: 'Fan of Knives', key: '3', description: 'Launch steel darts at all surrounding enemies.', cooldown: 8, manaCost: 18, range: 7, radius: 7.4, kind: 'aoe', power: 1.5, color: '#c9e062', unlockRank: 1, icon: 'crosshair' },
      { id: 'evasive_focus', name: 'Keen Focus', key: '4', description: 'Boost damage and restore health sharply.', cooldown: 13, manaCost: 18, range: 0, kind: 'buff', power: 0.32, duration: 8, color: '#4de39e', unlockRank: 2, icon: 'sparkles' },
    ],
  },
  ranger: {
    id: 'ranger',
    name: 'Ranger',
    tagline: 'Long-range bow volleys, traps & agile kiting',
    role: 'Marksman',
    color: '#6ec45e',
    accent: '#f0df78',
    passive: { id: 'p_ranger', name: 'Deadeye', description: '+15% critical hit chance when striking enemies past 7m.' },
    baseHp: 185,
    baseMp: 105,
    baseAtk: 28,
    baseDef: 11,
    baseCrit: 20,
    moveSpeed: 8.4,
    preferredWeapon: 'War Bow',
    starterWeaponId: 'pine_bow',
    starterChestId: 'scout_jerkin',
    starterHelmetId: 'scout_hood',
    abilities: [
      { id: 'pierce_shot', name: 'Piercing Arrow', key: '1', description: 'Fire a high-velocity arrow from long range.', cooldown: 2.3, manaCost: 10, range: 24, radius: 2.6, kind: 'projectile', power: 1.75, color: '#9de065', unlockRank: 1, icon: 'crosshair' },
      { id: 'volley_rain', name: 'Arrow Rain', key: '2', description: 'Loose a wide volley shredding clustered foes.', cooldown: 7.0, manaCost: 20, range: 8, radius: 7.2, kind: 'aoe', power: 1.6, color: '#e8d058', unlockRank: 1, icon: 'wind' },
      { id: 'hunter_step', name: 'Vault Shot', key: '3', description: 'Quickly dash forward firing a bursting bolt.', cooldown: 6.8, manaCost: 16, range: 8.5, radius: 4.0, kind: 'dash', power: 1.85, color: '#78e0a4', unlockRank: 1, icon: 'zap' },
      { id: 'hawk_focus', name: 'Hawk’s Eye', key: '4', description: 'Heighten precision for huge damage and heal.', cooldown: 14, manaCost: 18, range: 0, kind: 'buff', power: 0.34, duration: 9, color: '#d8f56c', unlockRank: 1, icon: 'sparkles' },
    ],
  },
  guardian: {
    id: 'guardian',
    name: 'Guardian',
    tagline: 'Unbreakable bastion with shield slams & wards',
    role: 'Protector',
    color: '#e6b85c',
    accent: '#fff0b3',
    unlockHint: 'Reach Level 3 or clear Briarwood Camp',
    passive: { id: 'p_guardian', name: 'Stonewall', description: 'Reduces incoming damage by 18% while above 30% HP.' },
    baseHp: 285,
    baseMp: 95,
    baseAtk: 22,
    baseDef: 24,
    baseCrit: 10,
    moveSpeed: 7.1,
    preferredWeapon: 'Longsword & Tower Shield',
    starterWeaponId: 'guardian_blade',
    starterOffHandId: 'oakhaven_tower_shield',
    starterChestId: 'iron_cuirass',
    starterHelmetId: 'iron_helm',
    abilities: [
      { id: 'shield_bash', name: 'Shield Slam', key: '1', description: 'Smash enemies with your crested shield.', cooldown: 3.0, manaCost: 10, range: 4.6, kind: 'melee', power: 1.6, color: '#e6b85c', unlockRank: 1, icon: 'shield' },
      { id: 'aegis_wave', name: 'Bastion Wave', key: '2', description: 'Golden shockwave striking surrounding foes.', cooldown: 7.2, manaCost: 18, range: 5.5, radius: 6.0, kind: 'aoe', power: 1.65, color: '#f5cb6e', unlockRank: 1, icon: 'sun' },
      { id: 'sanctuary', name: 'Ward of Dawn', key: '3', description: 'Restore a generous portion of HP.', cooldown: 12.5, manaCost: 22, range: 0, kind: 'heal', power: 0.46, color: '#82e8b0', unlockRank: 1, icon: 'heart' },
      { id: 'vanguard_dash', name: 'Valiant Charge', key: '4', description: 'Charge forth behind your crest and cleave.', cooldown: 9.5, manaCost: 22, range: 8.5, radius: 5.0, kind: 'dash', power: 2.05, color: '#ffdd7a', unlockRank: 2, icon: 'sparkles' },
    ],
  },
  paladin: {
    id: 'paladin',
    name: 'Paladin',
    tagline: 'Holy crusader uniting radiant smites & self-healing',
    role: 'Holy Knight',
    color: '#ffd166',
    accent: '#fff6d1',
    unlockHint: 'Reach Level 4 or clear any Dungeon',
    passive: { id: 'p_paladin', name: 'Aegis of Light', description: 'Critical hits automatically heal you for 6% max HP.' },
    baseHp: 265,
    baseMp: 125,
    baseAtk: 26,
    baseDef: 20,
    baseCrit: 14,
    moveSpeed: 7.4,
    preferredWeapon: 'Greatsword & Shield',
    starterWeaponId: 'guardian_blade',
    starterOffHandId: 'oakhaven_tower_shield',
    starterChestId: 'iron_cuirass',
    abilities: [
      { id: 'holy_smite', name: 'Radiant Smite', key: '1', description: 'Call dawn-light down through your blade.', cooldown: 2.8, manaCost: 11, range: 5.0, kind: 'melee', power: 1.8, color: '#ffe07d', unlockRank: 1, icon: 'sun' },
      { id: 'consecrate', name: 'Consecrated Ring', key: '2', description: 'Sanctify the ground, damaging foes around you.', cooldown: 7.5, manaCost: 20, range: 6, radius: 6.4, kind: 'aoe', power: 1.65, color: '#ffec9e', unlockRank: 1, icon: 'sparkles' },
      { id: 'lay_hands', name: 'Divine Grace', key: '3', description: 'Massive holy mend restoring half your HP.', cooldown: 13.5, manaCost: 26, range: 0, kind: 'heal', power: 0.54, color: '#7ff0b6', unlockRank: 1, icon: 'heart' },
      { id: 'judgment', name: 'Judgment Hammer', key: '4', description: 'Hurl a radiant hammer bursting in light.', cooldown: 8.5, manaCost: 24, range: 18, radius: 4.5, kind: 'projectile', power: 2.3, color: '#ffd166', unlockRank: 1, icon: 'zap' },
    ],
  },
  necromancer: {
    id: 'necromancer',
    name: 'Necromancer',
    tagline: 'Dark life-draining bolts & spectral soul harvests',
    role: 'Drain Caster',
    color: '#9e5bff',
    accent: '#d2abff',
    unlockHint: 'Reach Level 4 or collect 3 Hollow Essence',
    passive: { id: 'p_necro', name: "Reaper's Tithe", description: 'Defeating an enemy restores 10% HP and 12% MP.' },
    baseHp: 178,
    baseMp: 155,
    baseAtk: 32,
    baseDef: 10,
    baseCrit: 16,
    moveSpeed: 7.4,
    preferredWeapon: 'Crypt Staff & Focus',
    starterWeaponId: 'storm_spire_staff',
    starterOffHandId: 'amber_orb',
    starterChestId: 'mage_vestment',
    abilities: [
      { id: 'soul_bolt', name: 'Soul Bolt', key: '1', description: 'Launch necrotic energy siphoning enemy life.', cooldown: 2.5, manaCost: 11, range: 20, radius: 3.4, kind: 'projectile', power: 1.8, color: '#b774ff', unlockRank: 1, icon: 'skull' },
      { id: 'grave_harvest', name: 'Grave Harvest', key: '2', description: 'Drain life from all nearby enemies to heal yourself.', cooldown: 7.2, manaCost: 22, range: 6.5, radius: 6.8, kind: 'drain', power: 1.65, color: '#9e5bff', unlockRank: 1, icon: 'heart' },
      { id: 'bone_nova', name: 'Bone Tempest', key: '3', description: 'Erupt jagged bone spikes around you.', cooldown: 8.5, manaCost: 22, range: 6.5, radius: 6.8, kind: 'aoe', power: 1.9, color: '#d8d2e6', unlockRank: 1, icon: 'wind' },
      { id: 'lich_pact', name: 'Lich Ascendance', key: '4', description: 'Surge dark power, boosting damage sharply.', cooldown: 14, manaCost: 24, range: 0, kind: 'buff', power: 0.42, duration: 9, color: '#c785ff', unlockRank: 1, icon: 'sparkles' },
    ],
  },
  berserker: {
    id: 'berserker',
    name: 'Berserker',
    tagline: 'Ferocious heavy axes & risk-reward fury strikes',
    role: 'Rage Fighter',
    color: '#e04836',
    accent: '#ff9248',
    unlockHint: 'Reach Level 5 or defeat 25 monsters',
    passive: { id: 'p_zerk', name: 'Bloodlust', description: 'Deal up to +35% bonus ATK as your HP drops lower.' },
    baseHp: 245,
    baseMp: 75,
    baseAtk: 34,
    baseDef: 11,
    baseCrit: 18,
    moveSpeed: 7.9,
    preferredWeapon: 'War Axe / Greatsword',
    starterWeaponId: 'iron_greataxe',
    starterChestId: 'iron_cuirass',
    abilities: [
      { id: 'blood_axe', name: 'Blood Cleave', key: '1', description: 'Vicious overhead axe chop with lethal power.', cooldown: 2.7, manaCost: 9, range: 4.8, kind: 'melee', power: 2.0, color: '#ff5138', unlockRank: 1, icon: 'axe' },
      { id: 'rampage', name: 'Rampage Spin', key: '2', description: 'Wild cyclone carving through every enemy close by.', cooldown: 6.5, manaCost: 16, range: 5.5, radius: 5.8, kind: 'aoe', power: 1.95, color: '#ff7a38', unlockRank: 1, icon: 'wind' },
      { id: 'frenzy', name: 'Frenzy Roar', key: '3', description: 'Enter blood rage for massive ATK & slight heal.', cooldown: 13.5, manaCost: 14, range: 0, kind: 'buff', power: 0.44, duration: 9, color: '#ffaa3b', unlockRank: 1, icon: 'flame' },
      { id: 'exec_slam', name: 'Execution Leap', key: '4', description: 'Crash into the fray shattering nearby armor.', cooldown: 9.0, manaCost: 20, range: 9.0, radius: 5.2, kind: 'dash', power: 2.55, color: '#ff3b30', unlockRank: 1, icon: 'zap' },
    ],
  },
  spellblade: {
    id: 'spellblade',
    name: 'Spellblade',
    tagline: 'Blink-striking duelist weaving frost, fire & steel',
    role: 'Elemental Hybrid',
    color: '#38c7ff',
    accent: '#ff8a5b',
    unlockHint: 'Reach Level 6 or defeat Pyroclast / Khemra',
    passive: { id: 'p_spell', name: 'Spellweave', description: 'Basic attacks shave 0.5s off all active skill cooldowns.' },
    baseHp: 215,
    baseMp: 135,
    baseAtk: 31,
    baseDef: 15,
    baseCrit: 20,
    moveSpeed: 8.2,
    preferredWeapon: 'Runic Sword & Orb',
    starterWeaponId: 'obsidian_greatsword',
    starterOffHandId: 'amber_orb',
    starterChestId: 'ashen_plate',
    abilities: [
      { id: 'arcane_edge', name: 'Arcane Edge', key: '1', description: 'Razor arc infused with crackling blue rune fire.', cooldown: 2.4, manaCost: 10, range: 5.2, kind: 'melee', power: 1.85, color: '#45d1ff', unlockRank: 1, icon: 'sword' },
      { id: 'blink_strike', name: 'Phase Strike', key: '2', description: 'Blink forward through space cutting all foes.', cooldown: 6.0, manaCost: 16, range: 9.5, radius: 4.5, kind: 'dash', power: 2.15, color: '#70e0ff', unlockRank: 1, icon: 'zap' },
      { id: 'frostfire', name: 'Frostfire Ring', key: '3', description: 'Detonate ice and flame simultaneously.', cooldown: 7.5, manaCost: 22, range: 6.8, radius: 7.2, kind: 'aoe', power: 2.0, color: '#ff8c42', unlockRank: 1, icon: 'flame' },
      { id: 'runic_surge', name: 'Runic Surge', key: '4', description: 'Launch a radiant prism bolt from afar.', cooldown: 6.8, manaCost: 20, range: 20, radius: 4.2, kind: 'projectile', power: 2.45, color: '#a774ff', unlockRank: 1, icon: 'sparkles' },
    ],
  },
  sunblade: {
    id: 'sunblade',
    name: 'Sunblade',
    tagline: 'Radiant prestige knight wielding solar arcs & dawn steel',
    role: 'Prestige Hybrid',
    color: '#ffad42',
    accent: '#fff3c4',
    unlockHint: 'Reach Level 5 or defeat Malakor in the Hollow Crypt',
    passive: { id: 'p_sun', name: 'Solar Flare', description: 'Permanent +10% Crit and radiant healing bursts on buffs.' },
    baseHp: 255,
    baseMp: 125,
    baseAtk: 33,
    baseDef: 18,
    baseCrit: 20,
    moveSpeed: 7.9,
    preferredWeapon: 'Runic Greatsword',
    starterWeaponId: 'sunreach_greatsword',
    starterOffHandId: 'oakhaven_tower_shield',
    starterChestId: 'suncrest_plate',
    starterHelmetId: 'suncrest_crown',
    abilities: [
      { id: 'solar_slash', name: 'Solar Arc', key: '1', description: 'Sweep a radiant wave of golden light.', cooldown: 2.4, manaCost: 12, range: 5.5, kind: 'melee', power: 2.0, color: '#ffb742', unlockRank: 1, icon: 'sun' },
      { id: 'dawn_flare', name: 'Dawn Flare', key: '2', description: 'Fire a piercing orb of sunlit energy.', cooldown: 5.2, manaCost: 18, range: 21, radius: 4.5, kind: 'projectile', power: 2.25, color: '#ffdd66', unlockRank: 1, icon: 'flame' },
      { id: 'radiant_nova', name: 'Radiant Nova', key: '3', description: 'Detonate solar fire around you.', cooldown: 9.2, manaCost: 22, range: 6.8, radius: 7.2, kind: 'aoe', power: 2.15, color: '#ffd166', unlockRank: 1, icon: 'sparkles' },
      { id: 'zenith_vow', name: 'Zenith Vow', key: '4', description: 'Awaken solar zeal for massive damage & heal.', cooldown: 13.5, manaCost: 22, range: 0, kind: 'buff', power: 0.42, duration: 10, color: '#fff09c', unlockRank: 1, icon: 'heart' },
    ],
  },
};

export const ITEMS: Record<string, ItemDef> = {
  // Consumables
  health_potion: { id: 'health_potion', name: 'Crimson Potion', description: 'Restores 130 Health immediately.', category: 'consumable', rarity: 'common', levelReq: 1, value: 18, color: '#d94b4b', healHp: 130, maxStack: 50 },
  mana_potion: { id: 'mana_potion', name: 'Aether Vial', description: 'Restores 95 Mana immediately.', category: 'consumable', rarity: 'common', levelReq: 1, value: 16, color: '#4a98f5', healMp: 95, maxStack: 50 },
  elixir_sun: { id: 'elixir_sun', name: 'Sunleaf Elixir', description: 'Restores 280 Health and 140 Mana.', category: 'consumable', rarity: 'rare', levelReq: 1, value: 55, color: '#f2be4b', healHp: 280, healMp: 140, maxStack: 25 },
  frost_brew: { id: 'frost_brew', name: 'Frostbloom Draught', description: 'Restores 420 Health and 180 Mana.', category: 'consumable', rarity: 'epic', levelReq: 1, value: 95, color: '#78d9ff', healHp: 420, healMp: 180, maxStack: 25 },

  // Materials
  iron_ore: { id: 'iron_ore', name: 'Iron Ore', description: 'Sturdy ore mined around Valenreach.', category: 'material', rarity: 'common', levelReq: 1, value: 12, color: '#8e969e', maxStack: 99 },
  mithril_ore: { id: 'mithril_ore', name: 'Mithril Ore', description: 'Shimmering pale metal from Frostpeak cliffs.', category: 'material', rarity: 'rare', levelReq: 1, value: 38, color: '#a8dcff', maxStack: 99 },
  timber_wood: { id: 'timber_wood', name: 'Ancient Timber', description: 'Dense oak logs from the woodland wilds.', category: 'material', rarity: 'common', levelReq: 1, value: 10, color: '#7d5230', maxStack: 99 },
  sunleaf_herb: { id: 'sunleaf_herb', name: 'Sunleaf Herb', description: 'Fragrant golden leaf used in healing brews.', category: 'material', rarity: 'common', levelReq: 1, value: 12, color: '#6fd160', maxStack: 99 },
  frostbloom: { id: 'frostbloom', name: 'Frostbloom', description: 'Rare crystalline flower from snowy peaks.', category: 'material', rarity: 'rare', levelReq: 1, value: 34, color: '#80e5ff', maxStack: 99 },
  wolf_pelt: { id: 'wolf_pelt', name: 'Timber Pelt', description: 'Thick fur prized for leatherwork.', category: 'material', rarity: 'common', levelReq: 1, value: 14, color: '#7a6552', maxStack: 99 },
  goblin_badge: { id: 'goblin_badge', name: 'Briar Tooth', description: 'Trophy taken from goblin raiders.', category: 'material', rarity: 'uncommon', levelReq: 1, value: 18, color: '#6ca34f', maxStack: 99 },
  aether_shard: { id: 'aether_shard', name: 'Aether Shard', description: 'Glowing sky-stone fragment.', category: 'material', rarity: 'rare', levelReq: 1, value: 35, color: '#4fc3ff', maxStack: 99 },
  hollow_essence: { id: 'hollow_essence', name: 'Hollow Essence', description: 'Dark crystal from the Hollow Crypt.', category: 'material', rarity: 'epic', levelReq: 1, value: 75, color: '#a864ff', maxStack: 99 },
  ember_core: { id: 'ember_core', name: 'Ember Core', description: 'Living heart of molten rock from Cinderfall.', category: 'material', rarity: 'epic', levelReq: 1, value: 90, color: '#ff6f36', maxStack: 99 },
  pharaoh_gold: { id: 'pharaoh_gold', name: 'Sunscourge Relic', description: 'Engraved golden scarab from the buried tomb.', category: 'material', rarity: 'epic', levelReq: 1, value: 95, color: '#f5c749', maxStack: 99 },

  // Starter & Region Weapons
  iron_broadsword: { id: 'iron_broadsword', name: 'Oakhaven Broadsword', description: 'Reliable steel blade forged at Ironheart.', category: 'weapon', slot: 'mainHand', rarity: 'common', levelReq: 1, value: 40, color: '#bfc7d1', accentColor: '#c9a34e', weaponStyle: 'sword', stats: { atk: 13, crit: 2 } },
  iron_greataxe: { id: 'iron_greataxe', name: 'Ironheart War Axe', description: 'Heavy twin-bearded axe built for ferocious swings.', category: 'weapon', slot: 'mainHand', rarity: 'uncommon', levelReq: 1, value: 92, color: '#8f98a3', accentColor: '#d9534f', weaponStyle: 'axe', stats: { atk: 22, hp: 20, crit: 5 } },
  pine_bow: { id: 'pine_bow', name: 'Briarwood Longbow', description: 'Curved woodland bow with steady draw weight.', category: 'weapon', slot: 'mainHand', rarity: 'common', levelReq: 1, value: 44, color: '#7a522e', accentColor: '#74d169', weaponStyle: 'bow', stats: { atk: 15, crit: 6 } },
  apprentice_staff: { id: 'apprentice_staff', name: 'Skywood Staff', description: 'Oak staff tipped with an aether crystal.', category: 'weapon', slot: 'mainHand', rarity: 'common', levelReq: 1, value: 42, color: '#735035', accentColor: '#56c2ff', weaponStyle: 'staff', stats: { atk: 14, mp: 22 } },
  iron_dagger: { id: 'iron_dagger', name: 'Briar Dagger', description: 'Quick balanced knife favored by scouts.', category: 'weapon', slot: 'mainHand', rarity: 'common', levelReq: 1, value: 38, color: '#adb6bf', accentColor: '#548c58', weaponStyle: 'dagger', stats: { atk: 12, crit: 6 } },
  guardian_blade: { id: 'guardian_blade', name: 'Bastion Longsword', description: 'Steadfast sword carried by Oakhaven shields.', category: 'weapon', slot: 'mainHand', rarity: 'uncommon', levelReq: 1, value: 85, color: '#d4dce6', accentColor: '#e6be63', weaponStyle: 'sword', setId: 'ironheart', stats: { atk: 17, def: 4, hp: 28 } },
  briar_cleaver: { id: 'briar_cleaver', name: "Chief's Jagged Blade", description: 'Notched greatsword from Grak.', category: 'weapon', slot: 'mainHand', rarity: 'uncommon', levelReq: 2, value: 110, color: '#7a6f61', accentColor: '#76b54c', weaponStyle: 'greatsword', stats: { atk: 26, crit: 5 } },
  storm_spire_staff: { id: 'storm_spire_staff', name: 'Tempest Spire Staff', description: 'Channels crackling arcs of blue lightning.', category: 'weapon', slot: 'mainHand', rarity: 'rare', levelReq: 3, value: 210, color: '#4c5e82', accentColor: '#72d4ff', weaponStyle: 'staff', stats: { atk: 36, mp: 48, crit: 7 } },
  obsidian_greatsword: { id: 'obsidian_greatsword', name: 'Ashen Fang Greatsword', description: 'Dark steel blade edged with crimson ruin-gold.', category: 'weapon', slot: 'mainHand', rarity: 'rare', levelReq: 3, value: 225, color: '#2e3138', accentColor: '#cf483c', weaponStyle: 'greatsword', stats: { atk: 42, hp: 35, crit: 6 } },
  fang_dagger: { id: 'fang_dagger', name: 'Shadowfang Dirk', description: 'Razor-edged fang blade for ambushes.', category: 'weapon', slot: 'mainHand', rarity: 'rare', levelReq: 3, value: 205, color: '#34473e', accentColor: '#69f0a4', weaponStyle: 'dagger', stats: { atk: 35, crit: 13, speed: 0.4 } },
  amethyst_reaver: { id: 'amethyst_reaver', name: "Hollow King's Reaver", description: 'Colossal runic blade of violet crypt power.', category: 'weapon', slot: 'mainHand', rarity: 'epic', levelReq: 4, value: 440, color: '#3a224d', accentColor: '#c98aff', weaponStyle: 'greatsword', setId: 'hollow', stats: { atk: 58, hp: 70, crit: 10 } },
  frostbite_axe: { id: 'frostbite_axe', name: 'Frostbite Colossus Axe', description: 'Glacial war axe shattered from Ymirak.', category: 'weapon', slot: 'mainHand', rarity: 'legendary', levelReq: 6, value: 790, color: '#8ad4ff', accentColor: '#eef8ff', weaponStyle: 'axe', setId: 'frostpeak', stats: { atk: 82, hp: 110, def: 12, crit: 12 } },
  embercore_blade: { id: 'embercore_blade', name: 'Magmafang Greatsword', description: 'Molten obsidian blade blazing with Cinderfall fire.', category: 'weapon', slot: 'mainHand', rarity: 'legendary', levelReq: 6, value: 860, color: '#3d1c16', accentColor: '#ff7b29', weaponStyle: 'greatsword', stats: { atk: 88, hp: 90, crit: 16 } },
  pharaoh_bow: { id: 'pharaoh_bow', name: 'Golden Scarab Bow', description: 'Relic bow firing blazing desert arrows.', category: 'weapon', slot: 'mainHand', rarity: 'legendary', levelReq: 7, value: 880, color: '#f0bc42', accentColor: '#48e0e0', weaponStyle: 'bow', setId: 'sunscourge', stats: { atk: 84, crit: 20, speed: 0.65 } },
  sunreach_greatsword: { id: 'sunreach_greatsword', name: 'Dawnbreaker of Valen', description: 'Legendary golden greatsword glowing like sunrise.', category: 'weapon', slot: 'mainHand', rarity: 'legendary', levelReq: 5, value: 820, color: '#f5b841', accentColor: '#fff5bf', weaponStyle: 'greatsword', stats: { atk: 74, hp: 95, mp: 45, crit: 14, def: 8 } },

  // Off-hand
  wooden_buckler: { id: 'wooden_buckler', name: 'Oak Buckler', description: 'Light wooden shield bound in iron.', category: 'weapon', slot: 'offHand', rarity: 'common', levelReq: 1, value: 35, color: '#805734', accentColor: '#b5b8bf', weaponStyle: 'shield', stats: { def: 5, hp: 20 } },
  oakhaven_tower_shield: { id: 'oakhaven_tower_shield', name: 'Crested Vanguard Shield', description: 'Heavy kite shield bearing Oakhaven crest.', category: 'weapon', slot: 'offHand', rarity: 'rare', levelReq: 2, value: 165, color: '#2b333d', accentColor: '#e6b84c', weaponStyle: 'shield', setId: 'ironheart', stats: { def: 16, hp: 70 } },
  amber_orb: { id: 'amber_orb', name: 'Fledgling Aether Orb', description: 'Floating focus steadying arcane reserves.', category: 'weapon', slot: 'offHand', rarity: 'common', levelReq: 1, value: 38, color: '#4fc3ff', accentColor: '#d9a441', weaponStyle: 'orb', stats: { atk: 6, mp: 26 } },
  void_focus: { id: 'void_focus', name: 'Prism of Hollow Echoes', description: 'Crystalline orb humming with ward magic.', category: 'weapon', slot: 'offHand', rarity: 'epic', levelReq: 4, value: 360, color: '#9e5bff', accentColor: '#ffd978', weaponStyle: 'orb', setId: 'hollow', stats: { atk: 24, mp: 65, crit: 9 } },
  parry_dagger: { id: 'parry_dagger', name: 'Main-Gauche', description: 'Off-hand blade for turning attacks.', category: 'weapon', slot: 'offHand', rarity: 'common', levelReq: 1, value: 36, color: '#a3aeb8', accentColor: '#59a66b', weaponStyle: 'dagger', stats: { atk: 8, crit: 5 } },
  frost_shield: { id: 'frost_shield', name: 'Glacier Bulwark', description: 'Solid rime shield radiating winter chill.', category: 'weapon', slot: 'offHand', rarity: 'epic', levelReq: 5, value: 420, color: '#78b8e6', accentColor: '#f0f8ff', weaponStyle: 'shield', setId: 'frostpeak', stats: { def: 26, hp: 130 } },

  // Helmets
  scout_hood: { id: 'scout_hood', name: 'Briarwood Hood', description: 'Supple forest cowl concealing the brow.', category: 'armor', slot: 'helmet', rarity: 'common', levelReq: 1, value: 32, color: '#31573b', accentColor: '#a8844c', helmetStyle: 'hood', stats: { def: 3, crit: 3 } },
  apprentice_hat: { id: 'apprentice_hat', name: "Scholar's Pointed Hat", description: 'Wide-brimmed hat trimmed with woven gold.', category: 'armor', slot: 'helmet', rarity: 'common', levelReq: 1, value: 34, color: '#2c4875', accentColor: '#d9b155', helmetStyle: 'wizard', stats: { def: 2, mp: 22, atk: 4 } },
  iron_helm: { id: 'iron_helm', name: 'Ironheart Helm', description: 'Solid steel helm deflecting heavy blows.', category: 'armor', slot: 'helmet', rarity: 'uncommon', levelReq: 1, value: 75, color: '#b0b8c2', accentColor: '#d9af4e', helmetStyle: 'helm', setId: 'ironheart', stats: { def: 8, hp: 32 } },
  horned_vanguard_helm: { id: 'horned_vanguard_helm', name: 'Dreadhorn Greathelm', description: 'Horned knight helm forged from ruin steel.', category: 'armor', slot: 'helmet', rarity: 'rare', levelReq: 3, value: 190, color: '#393d47', accentColor: '#e0b352', helmetStyle: 'horned', stats: { def: 14, hp: 60, atk: 6 } },
  hollow_crown: { id: 'hollow_crown', name: 'Crown of the Hollow King', description: 'Cursed royal diadem radiating amethyst light.', category: 'armor', slot: 'helmet', rarity: 'epic', levelReq: 4, value: 390, color: '#462c5e', accentColor: '#cf8aff', helmetStyle: 'crown', setId: 'hollow', stats: { def: 16, atk: 18, mp: 45, crit: 8 } },
  frost_helm: { id: 'frost_helm', name: 'Frostpeak Warhelm', description: 'Horned silver helm crowned with ice gems.', category: 'armor', slot: 'helmet', rarity: 'epic', levelReq: 5, value: 440, color: '#8abce6', accentColor: '#eaf6ff', helmetStyle: 'horned', setId: 'frostpeak', stats: { def: 22, hp: 95, atk: 12 } },
  pharaoh_crown: { id: 'pharaoh_crown', name: 'Nemes of Khemra', description: 'Solar golden headdress of Sunscourge.', category: 'armor', slot: 'helmet', rarity: 'legendary', levelReq: 6, value: 720, color: '#f2c144', accentColor: '#48e0e0', helmetStyle: 'crown', setId: 'sunscourge', stats: { def: 22, atk: 28, crit: 12, hp: 90 } },
  suncrest_crown: { id: 'suncrest_crown', name: 'Valen Suncrest Circlet', description: 'Radiant golden circlet worn by champions.', category: 'armor', slot: 'helmet', rarity: 'legendary', levelReq: 5, value: 680, color: '#f2be4c', accentColor: '#fff8d1', helmetStyle: 'crown', stats: { def: 20, atk: 22, hp: 85, crit: 11 } },

  // Chest
  tunic_oak: { id: 'tunic_oak', name: 'Oakhaven Tunic', description: 'Padded leather brigandine of village militia.', category: 'armor', slot: 'chest', rarity: 'common', levelReq: 1, value: 44, color: '#3b5d82', accentColor: '#c9a34e', stats: { def: 6, hp: 28 } },
  mage_vestment: { id: 'mage_vestment', name: 'Skyweave Robe', description: 'Sapphire coat lined with protective runes.', category: 'armor', slot: 'chest', rarity: 'common', levelReq: 1, value: 44, color: '#2e4f8a', accentColor: '#8ad4ff', stats: { def: 4, mp: 38, atk: 5 } },
  scout_jerkin: { id: 'scout_jerkin', name: 'Wolfhide Jerkin', description: 'Flexible cured-leather armor.', category: 'armor', slot: 'chest', rarity: 'common', levelReq: 1, value: 44, color: '#376143', accentColor: '#a8844c', stats: { def: 5, crit: 4, hp: 18 } },
  iron_cuirass: { id: 'iron_cuirass', name: 'Vanguard Steel Plate', description: 'Polished breastplate with gold trim.', category: 'armor', slot: 'chest', rarity: 'uncommon', levelReq: 2, value: 115, color: '#b8c0c9', accentColor: '#d9a645', setId: 'ironheart', stats: { def: 14, hp: 65 } },
  ashen_plate: { id: 'ashen_plate', name: 'Ashen Warden Armor', description: 'Dark crypt alloys with crimson pauldrons.', category: 'armor', slot: 'chest', rarity: 'rare', levelReq: 3, value: 240, color: '#333640', accentColor: '#c4453d', stats: { def: 19, hp: 90, atk: 8 } },
  hollow_mantle: { id: 'hollow_mantle', name: "Malakor's Royal Plate", description: 'Regal obsidian armor with violet sigils.', category: 'armor', slot: 'chest', rarity: 'epic', levelReq: 4, value: 460, color: '#2e223d', accentColor: '#b774ff', setId: 'hollow', stats: { def: 26, hp: 130, atk: 14, mp: 35 } },
  frost_plate: { id: 'frost_plate', name: 'Frostpeak Citadel Plate', description: 'Insulated glacial plate forged in the north.', category: 'armor', slot: 'chest', rarity: 'epic', levelReq: 5, value: 520, color: '#6ea7d6', accentColor: '#eef8ff', setId: 'frostpeak', stats: { def: 32, hp: 165, atk: 14 } },
  pharaoh_plate: { id: 'pharaoh_plate', name: 'Sunscourge Gilded Cuirass', description: 'Golden desert armor blessed by the sun.', category: 'armor', slot: 'chest', rarity: 'legendary', levelReq: 6, value: 860, color: '#d9a22e', accentColor: '#48e0e0', setId: 'sunscourge', stats: { def: 32, hp: 175, atk: 24, crit: 10 } },
  suncrest_plate: { id: 'suncrest_plate', name: 'Armor of the First Dawn', description: 'Legendary gold-inlaid champion plate.', category: 'armor', slot: 'chest', rarity: 'legendary', levelReq: 5, value: 840, color: '#d99e32', accentColor: '#fff3ba', stats: { def: 30, hp: 165, atk: 18, crit: 8 } },

  // Gloves & Boots
  leather_gloves: { id: 'leather_gloves', name: "Traveller's Gloves", description: 'Stitched hide gloves.', category: 'armor', slot: 'gloves', rarity: 'common', levelReq: 1, value: 26, color: '#6e4f35', stats: { def: 2, atk: 3 } },
  steel_gauntlets: { id: 'steel_gauntlets', name: 'Ironheart Gauntlets', description: 'Articulated plated gauntlets.', category: 'armor', slot: 'gloves', rarity: 'uncommon', levelReq: 2, value: 78, color: '#adb6bf', accentColor: '#c9a34e', setId: 'ironheart', stats: { def: 6, atk: 6, crit: 2 } },
  crypt_grips: { id: 'crypt_grips', name: 'Hollowbound Gauntlets', description: 'Dark-iron gloves laced with amethyst.', category: 'armor', slot: 'gloves', rarity: 'epic', levelReq: 4, value: 270, color: '#3c2b4f', accentColor: '#bf80ff', stats: { def: 12, atk: 15, crit: 6 } },
  leather_boots: { id: 'leather_boots', name: 'Roadworn Boots', description: 'Comfortable leather boots.', category: 'armor', slot: 'boots', rarity: 'common', levelReq: 1, value: 28, color: '#593d28', stats: { def: 2, speed: 0.25 } },
  vanguard_greaves: { id: 'vanguard_greaves', name: 'Silverfoot Greaves', description: 'Balanced iron greaves with brass guards.', category: 'armor', slot: 'boots', rarity: 'rare', levelReq: 2, value: 140, color: '#9fb0c4', accentColor: '#e0b34f', stats: { def: 9, hp: 40, speed: 0.45 } },
  strider_boots: { id: 'strider_boots', name: 'Windstep Treads', description: 'Enchanted boots granting brisk strides.', category: 'armor', slot: 'boots', rarity: 'epic', levelReq: 4, value: 290, color: '#2e5948', accentColor: '#72f0be', setId: 'sunscourge', stats: { def: 11, crit: 6, speed: 0.9 } },
  frost_greaves: { id: 'frost_greaves', name: 'Frostpeak Striders', description: 'Heavy spiked boots built for blizzard peaks.', category: 'armor', slot: 'boots', rarity: 'rare', levelReq: 5, value: 280, color: '#7eaad1', accentColor: '#ffffff', setId: 'frostpeak', stats: { def: 14, hp: 70, speed: 0.5 } },

  // Accessories
  aether_pendant: { id: 'aether_pendant', name: 'Oakhaven Aether Charm', description: 'Warm blue crystal pendant.', category: 'accessory', slot: 'accessory', rarity: 'uncommon', levelReq: 1, value: 95, color: '#4fc3ff', stats: { hp: 32, mp: 26, atk: 5 } },
  wolf_ring: { id: 'wolf_ring', name: 'Signet of the Pack', description: 'Bronze band of fierce predator instinct.', category: 'accessory', slot: 'accessory', rarity: 'rare', levelReq: 2, value: 185, color: '#d9a441', stats: { atk: 12, crit: 8, speed: 0.35 } },
  hollow_amulet: { id: 'hollow_amulet', name: 'Heart of the Rift', description: 'Legendary amulet from Valenreach core.', category: 'accessory', slot: 'accessory', rarity: 'legendary', levelReq: 4, value: 620, color: '#b774ff', accentColor: '#ffd96b', stats: { hp: 100, mp: 65, atk: 20, def: 12, crit: 10 } },
  ember_sigil: { id: 'ember_sigil', name: 'Signet of Cinderfall', description: 'Blazing ruby seal dropped by Pyroclast.', category: 'accessory', slot: 'accessory', rarity: 'legendary', levelReq: 6, value: 680, color: '#ff6d38', accentColor: '#ffd659', stats: { atk: 32, hp: 110, crit: 12 } },
  scarab_charm: { id: 'scarab_charm', name: 'Eye of Sunscourge', description: 'Solar amulet boosting agility and strikes.', category: 'accessory', slot: 'accessory', rarity: 'legendary', levelReq: 6, value: 690, color: '#f5c749', accentColor: '#48e0e0', setId: 'sunscourge', stats: { atk: 26, crit: 14, speed: 0.7 } },
};

export const ZONES: ZoneDef[] = [
  { id: 'oakhaven', name: 'Oakhaven Square', subtitle: 'Heart of Valenreach', x: 0, z: 0, radius: 28, color: '#4fc3ff', waypoint: true, levelRange: 'Safe Hub', faction: 'Oakhaven Crown' },
  { id: 'emerald_meadow', name: 'Emerald Meadow', subtitle: 'Whispering Stream & Crossing', x: 34, z: 18, radius: 24, color: '#5ec96f', waypoint: true, levelRange: 'Lv 1–2', faction: 'Oakhaven Crown' },
  { id: 'briarwood_camp', name: 'Briarwood Camp', subtitle: 'Goblin Raider Stronghold', x: -44, z: -32, radius: 22, color: '#e67e22', waypoint: true, levelRange: 'Lv 1–3' },
  { id: 'wolfs_hollow', name: "Wolf's Hollow", subtitle: 'Timber Pine Overlook', x: 48, z: -36, radius: 22, color: '#7da1b8', waypoint: true, levelRange: 'Lv 2–3' },
  { id: 'bandit_crossroads', name: 'Bandit Crossroads', subtitle: 'Shattered Trade Road', x: -36, z: 42, radius: 22, color: '#c04f4f', waypoint: true, levelRange: 'Lv 2–4' },
  { id: 'ashen_ruins', name: 'Ashen Ruins', subtitle: 'Entrance to Hollow Crypt', x: 4, z: -70, radius: 24, color: '#a36eff', waypoint: true, levelRange: 'Lv 3–5' },
  { id: 'ancient_forest', name: 'Elderwood Ruins', subtitle: 'Overgrown Elven Sanctuary', x: -78, z: 6, radius: 28, color: '#4ec985', waypoint: true, levelRange: 'Lv 3–5', faction: 'Sylvan Circle' },
  { id: 'frostpeak', name: 'Frostpeak Village', subtitle: 'Snow-Bound Mountain Outpost', x: 82, z: -56, radius: 30, color: '#9ad9ff', waypoint: true, levelRange: 'Lv 5–8', faction: 'Frostpeak Clan' },
  { id: 'cinderfall', name: 'Cinderfall Wastes', subtitle: 'Volcanic Ash & Embercore Portal', x: -82, z: -78, radius: 30, color: '#ff6e38', waypoint: true, levelRange: 'Lv 6–10' },
  { id: 'sunscourge', name: 'Sunscourge Kingdom', subtitle: 'Golden Dunes & Sunken Tomb', x: 82, z: 60, radius: 32, color: '#f5c749', waypoint: true, levelRange: 'Lv 7–11', faction: 'Sunscourge Archivists' },
  { id: 'blackhollow', name: 'Blackhollow Castle', subtitle: 'Haunted Keep & Graveyard', x: -12, z: -108, radius: 28, color: '#9478d6', waypoint: true, levelRange: 'Lv 8–12' },
  { id: 'saltwind_cove', name: 'Saltwind Cove', subtitle: 'Coastal Pier & Pirate Hideout', x: -72, z: 78, radius: 30, color: '#38c7e0', waypoint: true, levelRange: 'Lv 4–7', faction: 'Tidebreakers' },
];

export const NPCS: NpcDef[] = [
  { id: 'elder_rowan', name: 'Elder Rowan', title: 'Keeper of the Fountain', role: 'Elder', x: -2.2, z: -7.5, rotation: 0.2, color: '#2c4f82', accentColor: '#e5bc55', hairColor: '#cbd2db', skinTone: '#f0d2b6', helmetStyle: 'crown', weaponStyle: 'staff', faction: 'Oakhaven Crown', greeting: 'Welcome to Oakhaven, traveler. Our realm spans from the snowy peaks of Frostpeak to the dunes of Sunscourge—restore the shattered shrines before darkness swallows us.' },
  { id: 'master_aldric', name: 'Master Aldric', title: 'Class & Combat Trainer', role: 'Trainer', x: -16.5, z: 8.5, rotation: 1.15, color: '#7d2828', accentColor: '#d9b552', hairColor: '#4c3221', skinTone: '#e2b591', helmetStyle: 'none', weaponStyle: 'greatsword', faction: 'Oakhaven Crown', greeting: 'Ten martial paths stand open to those who prove themselves. Train here, then return whenever you unlock a new discipline.', canSwitchClass: true },
  { id: 'smith_borin', name: 'Borin Ironheart', title: 'Blacksmith & Armorer', role: 'Blacksmith', x: 15.8, z: -10.5, rotation: -0.9, color: '#4a3f3a', accentColor: '#d97634', hairColor: '#362319', skinTone: '#d49d73', helmetStyle: 'none', weaponStyle: 'axe', faction: 'Oakhaven Crown', greeting: 'Bring me iron, mithril, timber, and monster cores—I will forge legend-worthy sets and temper your gear up to +5.', shopItemIds: ['iron_broadsword', 'iron_greataxe', 'pine_bow', 'iron_helm', 'iron_cuirass', 'oakhaven_tower_shield', 'steel_gauntlets', 'vanguard_greaves', 'obsidian_greatsword', 'ashen_plate'], canCraft: true },
  { id: 'merchant_lyra', name: 'Lyra Swiftcoin', title: 'Potions & Curiosities', role: 'Merchant', x: 15.5, z: 10.5, rotation: -2.1, color: '#34664a', accentColor: '#e8c458', hairColor: '#8f3a29', skinTone: '#f2d3ba', helmetStyle: 'hood', weaponStyle: 'orb', faction: 'Oakhaven Crown', greeting: 'Heading beyond the river? Stock up on crimson potions, aether vials, and sunleaf elixirs before you roam.', shopItemIds: ['health_potion', 'mana_potion', 'elixir_sun', 'frost_brew', 'apprentice_staff', 'iron_dagger', 'storm_spire_staff', 'fang_dagger', 'aether_pendant', 'wolf_ring'] },
  { id: 'scout_maren', name: 'Scout Maren', title: 'Outpost Warden', role: 'Scout', x: 2.5, z: -24.5, rotation: 0.1, color: '#2e5942', accentColor: '#c9a34e', hairColor: '#3d2817', skinTone: '#d29c72', helmetStyle: 'hood', weaponStyle: 'bow', faction: 'Oakhaven Crown', greeting: 'Roads branch to every corner of Valenreach: Elderwood west, Saltwind Cove southwest, Frostpeak northeast, and Sunscourge across the river!' },
  // New regional NPCs
  { id: 'sylvi_druid', name: 'Lore Keeper Sylvi', title: 'Elderwood Guardian', role: 'Archivist', x: -72, z: 10, rotation: 1.4, color: '#2d6e4a', accentColor: '#d9c568', hairColor: '#4a7a42', skinTone: '#f0d4bc', helmetStyle: 'crown', weaponStyle: 'staff', faction: 'Sylvan Circle', greeting: 'These mossy pillars once sang to the sky. Clear the restless treants threatening our grove and claim Sylvan blessings.' },
  { id: 'captain_freya', name: 'Captain Freya', title: 'Frostpeak Shield', role: 'Scout', x: 75, z: -50, rotation: -1.8, color: '#456a94', accentColor: '#e6f2ff', hairColor: '#d9b15f', skinTone: '#f4d8c4', helmetStyle: 'horned', weaponStyle: 'axe', faction: 'Frostpeak Clan', greeting: 'Blizzards howl off the summit since Ymirak awoke! Gather frostbloom and mithril, and help us topple the Frost Colossus.', shopItemIds: ['frost_brew', 'frost_helm', 'frost_plate', 'frost_greaves', 'frost_shield'], canCraft: true },
  { id: 'pyro_korr', name: 'Pyromancer Korr', title: 'Cinderfall Watcher', role: 'Alchemist', x: -71, z: -72, rotation: 2.4, color: '#78281c', accentColor: '#ff9642', hairColor: '#2c221b', skinTone: '#b5784f', helmetStyle: 'wizard', weaponStyle: 'staff', faction: 'Ember Order', greeting: 'The Embercore Caldera portal flares behind me. Steel yourself before challenging Pyroclast in the magma depths!' },
  { id: 'archivist_tarek', name: 'Archivist Tarek', title: 'Sunscourge Scholar', role: 'Archivist', x: 73, z: 54, rotation: -2.5, color: '#8f6b24', accentColor: '#48e0e0', hairColor: '#2c221b', skinTone: '#b5784f', helmetStyle: 'hood', weaponStyle: 'orb', faction: 'Sunscourge Archivists', greeting: 'The Sunken Tomb opened after generations beneath the golden sands. Khemra wakes—bring me relics if you dare descend.', shopItemIds: ['elixir_sun', 'pharaoh_crown', 'pharaoh_plate', 'scarab_charm'], canCraft: true },
  { id: 'quartermaster_jin', name: 'Quartermaster Jin', title: 'Saltwind Broker', role: 'Merchant', x: -64, z: 72, rotation: 2.8, color: '#2b596e', accentColor: '#e6be63', hairColor: '#2c221b', skinTone: '#d29c72', helmetStyle: 'cap', weaponStyle: 'dagger', faction: 'Tidebreakers', greeting: 'Pirates seized our southern dock! Drive them back to their brigantine and I will trade you fine coastal steel.', shopItemIds: ['health_potion', 'mana_potion', 'elixir_sun', 'iron_greataxe', 'fang_dagger'] },
];

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  dummy: { kind: 'dummy', name: 'Training Dummy', level: 1, hp: 140, atk: 0, def: 0, speed: 0, aggroRange: 0, attackRange: 0, attackCooldown: 99, xp: 14, goldMin: 0, goldMax: 0, scale: 1, tier: 'normal', respawnTime: 4, drops: [] },
  goblin: { kind: 'goblin', name: 'Briar Goblin', level: 1, hp: 95, atk: 11, def: 3, speed: 4.5, aggroRange: 13, attackRange: 2.6, attackCooldown: 1.85, xp: 38, goldMin: 8, goldMax: 16, scale: 0.88, tier: 'normal', respawnTime: 16, drops: [{ itemId: 'goblin_badge', chance: 0.55 }, { itemId: 'iron_ore', chance: 0.3 }, { itemId: 'health_potion', chance: 0.25 }, { itemId: 'leather_gloves', chance: 0.14 }] },
  goblin_chief: { kind: 'goblin_chief', name: 'Grak, Briar Chief', level: 3, hp: 340, atk: 21, def: 8, speed: 4.8, aggroRange: 15, attackRange: 3.1, attackCooldown: 1.7, xp: 145, goldMin: 40, goldMax: 68, scale: 1.32, tier: 'elite', respawnTime: 36, drops: [{ itemId: 'briar_cleaver', chance: 0.55 }, { itemId: 'goblin_badge', chance: 1, min: 2, max: 3 }, { itemId: 'aether_shard', chance: 0.5 }] },
  wolf: { kind: 'wolf', name: 'Timber Wolf', level: 2, hp: 115, atk: 15, def: 4, speed: 5.9, aggroRange: 14, attackRange: 2.6, attackCooldown: 1.55, xp: 48, goldMin: 10, goldMax: 20, scale: 1, tier: 'normal', respawnTime: 16, drops: [{ itemId: 'wolf_pelt', chance: 0.65 }, { itemId: 'health_potion', chance: 0.2 }, { itemId: 'leather_boots', chance: 0.15 }] },
  alpha_wolf: { kind: 'alpha_wolf', name: 'Frostback Alpha', level: 3, hp: 320, atk: 23, def: 9, speed: 6.2, aggroRange: 15, attackRange: 2.9, attackCooldown: 1.45, xp: 145, goldMin: 42, goldMax: 72, scale: 1.35, tier: 'elite', respawnTime: 35, drops: [{ itemId: 'wolf_pelt', chance: 1, min: 2, max: 4 }, { itemId: 'wolf_ring', chance: 0.45 }, { itemId: 'aether_shard', chance: 0.45 }] },
  slime: { kind: 'slime', name: 'Meadow Slime', level: 1, hp: 80, atk: 9, def: 2, speed: 3.3, aggroRange: 11, attackRange: 2.5, attackCooldown: 2.0, xp: 30, goldMin: 6, goldMax: 12, scale: 0.95, tier: 'normal', respawnTime: 14, drops: [{ itemId: 'mana_potion', chance: 0.35 }, { itemId: 'sunleaf_herb', chance: 0.4 }, { itemId: 'aether_shard', chance: 0.18 }] },
  bandit: { kind: 'bandit', name: 'Crossroads Bandit', level: 2, hp: 145, atk: 17, def: 6, speed: 5.0, aggroRange: 14, attackRange: 2.8, attackCooldown: 1.75, xp: 58, goldMin: 18, goldMax: 32, scale: 1.0, tier: 'normal', respawnTime: 18, drops: [{ itemId: 'iron_ore', chance: 0.45 }, { itemId: 'elixir_sun', chance: 0.16 }, { itemId: 'fang_dagger', chance: 0.12 }] },
  skeleton: { kind: 'skeleton', name: 'Risen Skeleton', level: 3, hp: 165, atk: 19, def: 7, speed: 4.5, aggroRange: 15, attackRange: 2.8, attackCooldown: 1.8, xp: 68, goldMin: 18, goldMax: 30, scale: 1.02, tier: 'normal', respawnTime: 20, drops: [{ itemId: 'iron_ore', chance: 0.5 }, { itemId: 'aether_shard', chance: 0.3 }, { itemId: 'mana_potion', chance: 0.25 }] },
  undead_knight: { kind: 'undead_knight', name: 'Ashen Knight', level: 4, hp: 295, atk: 26, def: 12, speed: 4.4, aggroRange: 15, attackRange: 3.3, attackCooldown: 2.0, xp: 130, goldMin: 34, goldMax: 56, scale: 1.24, tier: 'elite', respawnTime: 28, drops: [{ itemId: 'hollow_essence', chance: 0.48 }, { itemId: 'obsidian_greatsword', chance: 0.22 }, { itemId: 'horned_vanguard_helm', chance: 0.24 }] },
  wisp: { kind: 'wisp', name: 'Rift Wisp', level: 3, hp: 135, atk: 22, def: 5, speed: 4.9, aggroRange: 16, attackRange: 3.8, attackCooldown: 1.9, xp: 74, goldMin: 20, goldMax: 34, scale: 0.95, tier: 'normal', respawnTime: 20, drops: [{ itemId: 'aether_shard', chance: 0.7 }, { itemId: 'storm_spire_staff', chance: 0.16 }] },
  // New regional enemies
  treant: { kind: 'treant', name: 'Elderwood Treant', level: 4, hp: 270, atk: 24, def: 12, speed: 3.8, aggroRange: 14, attackRange: 3.1, attackCooldown: 2.1, xp: 118, goldMin: 24, goldMax: 44, scale: 1.38, tier: 'normal', respawnTime: 20, drops: [{ itemId: 'timber_wood', chance: 0.85, min: 1, max: 3 }, { itemId: 'sunleaf_herb', chance: 0.55 }, { itemId: 'aether_shard', chance: 0.35 }] },
  frost_wolf: { kind: 'frost_wolf', name: 'Frostpeak Wolf', level: 5, hp: 250, atk: 28, def: 11, speed: 6.1, aggroRange: 16, attackRange: 2.8, attackCooldown: 1.5, xp: 138, goldMin: 30, goldMax: 52, scale: 1.12, tier: 'normal', respawnTime: 18, drops: [{ itemId: 'wolf_pelt', chance: 0.75 }, { itemId: 'frostbloom', chance: 0.45 }, { itemId: 'frost_greaves', chance: 0.16 }] },
  ice_golem: { kind: 'ice_golem', name: 'Glacier Sentinel', level: 6, hp: 480, atk: 35, def: 18, speed: 3.9, aggroRange: 15, attackRange: 3.4, attackCooldown: 2.2, xp: 215, goldMin: 48, goldMax: 78, scale: 1.48, tier: 'elite', respawnTime: 30, drops: [{ itemId: 'mithril_ore', chance: 0.8, min: 1, max: 2 }, { itemId: 'frost_shield', chance: 0.25 }, { itemId: 'frost_helm', chance: 0.2 }] },
  fire_elemental: { kind: 'fire_elemental', name: 'Cinder Wisp', level: 6, hp: 310, atk: 38, def: 12, speed: 5.0, aggroRange: 16, attackRange: 3.8, attackCooldown: 1.85, xp: 195, goldMin: 44, goldMax: 72, scale: 1.18, tier: 'normal', respawnTime: 20, drops: [{ itemId: 'ember_core', chance: 0.5 }, { itemId: 'aether_shard', chance: 0.55 }] },
  cinder_brute: { kind: 'cinder_brute', name: 'Cinder Brute', level: 7, hp: 520, atk: 42, def: 18, speed: 4.3, aggroRange: 15, attackRange: 3.4, attackCooldown: 2.1, xp: 245, goldMin: 60, goldMax: 95, scale: 1.45, tier: 'elite', respawnTime: 30, drops: [{ itemId: 'ember_core', chance: 0.75 }, { itemId: 'obsidian_greatsword', chance: 0.25 }] },
  scarab: { kind: 'scarab', name: 'Sunscourge Scarab', level: 6, hp: 290, atk: 32, def: 14, speed: 5.2, aggroRange: 15, attackRange: 2.8, attackCooldown: 1.6, xp: 175, goldMin: 38, goldMax: 66, scale: 1.05, tier: 'normal', respawnTime: 18, drops: [{ itemId: 'pharaoh_gold', chance: 0.45 }, { itemId: 'iron_ore', chance: 0.5 }] },
  dune_raider: { kind: 'dune_raider', name: 'Dune Corsair', level: 7, hp: 370, atk: 38, def: 14, speed: 5.1, aggroRange: 15, attackRange: 3.0, attackCooldown: 1.75, xp: 210, goldMin: 55, goldMax: 85, scale: 1.08, tier: 'normal', respawnTime: 20, drops: [{ itemId: 'pharaoh_gold', chance: 0.55 }, { itemId: 'strider_boots', chance: 0.16 }] },
  ghost: { kind: 'ghost', name: 'Blackhollow Wraith', level: 7, hp: 360, atk: 40, def: 12, speed: 5.1, aggroRange: 16, attackRange: 3.4, attackCooldown: 1.8, xp: 225, goldMin: 50, goldMax: 88, scale: 1.15, tier: 'normal', respawnTime: 20, drops: [{ itemId: 'hollow_essence', chance: 0.55 }, { itemId: 'void_focus', chance: 0.15 }] },
  pirate: { kind: 'pirate', name: 'Saltwind Buccaneer', level: 4, hp: 245, atk: 24, def: 9, speed: 5.2, aggroRange: 15, attackRange: 2.8, attackCooldown: 1.7, xp: 112, goldMin: 32, goldMax: 58, scale: 1.04, tier: 'normal', respawnTime: 18, drops: [{ itemId: 'iron_ore', chance: 0.45 }, { itemId: 'elixir_sun', chance: 0.25 }, { itemId: 'fang_dagger', chance: 0.16 }] },
  // Dungeon mini-bosses & bosses
  warden_vael: { kind: 'warden_vael', name: 'Warden Vael', level: 4, hp: 620, atk: 30, def: 14, speed: 4.7, aggroRange: 16, attackRange: 3.8, attackCooldown: 2.1, xp: 270, goldMin: 95, goldMax: 130, scale: 1.5, tier: 'miniboss', respawnTime: 999, drops: [{ itemId: 'hollow_essence', chance: 1, min: 2, max: 3 }, { itemId: 'crypt_grips', chance: 0.5 }, { itemId: 'strider_boots', chance: 0.45 }] },
  hollow_king: { kind: 'hollow_king', name: 'Malakor, the Hollow King', level: 5, hp: 1250, atk: 38, def: 16, speed: 4.4, aggroRange: 22, attackRange: 4.5, attackCooldown: 2.35, xp: 680, goldMin: 240, goldMax: 340, scale: 2.05, tier: 'boss', respawnTime: 999, drops: [{ itemId: 'hollow_essence', chance: 1, min: 3, max: 5 }, { itemId: 'amethyst_reaver', chance: 0.72 }, { itemId: 'hollow_crown', chance: 0.62 }, { itemId: 'hollow_mantle', chance: 0.52 }, { itemId: 'hollow_amulet', chance: 0.48 }] },
  magma_sentinel: { kind: 'magma_sentinel', name: 'Ignis Gatekeeper', level: 7, hp: 980, atk: 44, def: 19, speed: 4.5, aggroRange: 17, attackRange: 4.0, attackCooldown: 2.05, xp: 460, goldMin: 150, goldMax: 210, scale: 1.65, tier: 'miniboss', respawnTime: 999, drops: [{ itemId: 'ember_core', chance: 1, min: 2, max: 3 }, { itemId: 'frost_brew', chance: 1 }] },
  pyroclast: { kind: 'pyroclast', name: 'Pyroclast, Ember Sovereign', level: 9, hp: 1950, atk: 54, def: 21, speed: 4.5, aggroRange: 22, attackRange: 4.8, attackCooldown: 2.2, xp: 1050, goldMin: 420, goldMax: 560, scale: 2.2, tier: 'boss', respawnTime: 999, drops: [{ itemId: 'ember_core', chance: 1, min: 4, max: 6 }, { itemId: 'embercore_blade', chance: 0.8 }, { itemId: 'ember_sigil', chance: 0.65 }] },
  anub_guard: { kind: 'anub_guard', name: 'Anub, Tomb Warden', level: 8, hp: 1040, atk: 46, def: 20, speed: 4.7, aggroRange: 17, attackRange: 4.0, attackCooldown: 2.0, xp: 490, goldMin: 170, goldMax: 230, scale: 1.68, tier: 'miniboss', respawnTime: 999, drops: [{ itemId: 'pharaoh_gold', chance: 1, min: 2, max: 3 }, { itemId: 'scarab_charm', chance: 0.4 }] },
  khemra: { kind: 'khemra', name: 'Khemra, the Undying Pharaoh', level: 10, hp: 2200, atk: 58, def: 22, speed: 4.6, aggroRange: 22, attackRange: 4.8, attackCooldown: 2.25, xp: 1200, goldMin: 480, goldMax: 640, scale: 2.25, tier: 'boss', respawnTime: 999, drops: [{ itemId: 'pharaoh_gold', chance: 1, min: 4, max: 6 }, { itemId: 'pharaoh_bow', chance: 0.8 }, { itemId: 'pharaoh_crown', chance: 0.65 }, { itemId: 'pharaoh_plate', chance: 0.55 }, { itemId: 'scarab_charm', chance: 0.6 }] },
  // Overworld Endgame World Bosses
  ymirak: { kind: 'ymirak', name: 'Ymirak, Frost Colossus', level: 8, hp: 1750, atk: 48, def: 21, speed: 4.1, aggroRange: 20, attackRange: 4.6, attackCooldown: 2.4, xp: 920, goldMin: 360, goldMax: 480, scale: 2.3, tier: 'worldboss', respawnTime: 90, drops: [{ itemId: 'mithril_ore', chance: 1, min: 3, max: 5 }, { itemId: 'frostbite_axe', chance: 0.72 }, { itemId: 'frost_plate', chance: 0.6 }, { itemId: 'frost_helm', chance: 0.55 }] },
  lord_vexis: { kind: 'lord_vexis', name: 'Lord Vexis, Dread Sovereign', level: 10, hp: 2100, atk: 56, def: 23, speed: 4.5, aggroRange: 20, attackRange: 4.8, attackCooldown: 2.2, xp: 1180, goldMin: 460, goldMax: 620, scale: 2.25, tier: 'worldboss', respawnTime: 90, drops: [{ itemId: 'hollow_essence', chance: 1, min: 3, max: 6 }, { itemId: 'amethyst_reaver', chance: 0.65 }, { itemId: 'hollow_mantle', chance: 0.55 }, { itemId: 'hollow_amulet', chance: 0.6 }] },
};

export interface SpawnPoint {
  id: string;
  kind: EnemyKind;
  x: number;
  z: number;
  room?: number;
}

export const OVERWORLD_SPAWNS: SpawnPoint[] = [
  // Training Dummies
  { id: 'dummy_1', kind: 'dummy', x: -20.5, z: 5.5 },
  { id: 'dummy_2', kind: 'dummy', x: -22.2, z: 10.5 },
  // Emerald Meadow
  { id: 'slime_1', kind: 'slime', x: 30, z: 15 },
  { id: 'slime_2', kind: 'slime', x: 36, z: 22 },
  { id: 'slime_3', kind: 'slime', x: 41, z: 11 },
  { id: 'goblin_m1', kind: 'goblin', x: 39, z: 28 },
  // Briarwood Camp
  { id: 'gob_1', kind: 'goblin', x: -38, z: -26 },
  { id: 'gob_2', kind: 'goblin', x: -46, z: -25 },
  { id: 'gob_3', kind: 'goblin', x: -49, z: -36 },
  { id: 'gob_4', kind: 'goblin', x: -39, z: -39 },
  { id: 'gob_chief', kind: 'goblin_chief', x: -47, z: -33 },
  // Wolf's Hollow
  { id: 'wolf_1', kind: 'wolf', x: 42, z: -30 },
  { id: 'wolf_2', kind: 'wolf', x: 52, z: -32 },
  { id: 'wolf_3', kind: 'wolf', x: 50, z: -43 },
  { id: 'wolf_4', kind: 'wolf', x: 40, z: -42 },
  { id: 'wolf_alpha', kind: 'alpha_wolf', x: 54, z: -38 },
  // Bandit Crossroads
  { id: 'bandit_1', kind: 'bandit', x: -31, z: 36 },
  { id: 'bandit_2', kind: 'bandit', x: -41, z: 40 },
  { id: 'bandit_3', kind: 'bandit', x: -34, z: 49 },
  { id: 'slime_4', kind: 'slime', x: -24, z: 44 },
  // Ashen Ruins
  { id: 'skel_1', kind: 'skeleton', x: -6, z: -58 },
  { id: 'skel_2', kind: 'skeleton', x: 10, z: -56 },
  { id: 'wisp_1', kind: 'wisp', x: 15, z: -66 },
  { id: 'wisp_2', kind: 'wisp', x: -12, z: -68 },
  { id: 'uknight_1', kind: 'undead_knight', x: 4, z: -64 },
  // Elderwood Ruins (West)
  { id: 'tr_1', kind: 'treant', x: -82, z: 2 },
  { id: 'tr_2', kind: 'treant', x: -88, z: 14 },
  { id: 'tr_3', kind: 'wisp', x: -76, z: -6 },
  // Frostpeak Village (NE)
  { id: 'fw_1', kind: 'frost_wolf', x: 76, z: -64 },
  { id: 'fw_2', kind: 'frost_wolf', x: 92, z: -54 },
  { id: 'ig_1', kind: 'ice_golem', x: 95, z: -66 },
  { id: 'wb_ymirak', kind: 'ymirak', x: 102, z: -58 },
  // Cinderfall Wastes (NW)
  { id: 'fe_1', kind: 'fire_elemental', x: -78, z: -76 },
  { id: 'fe_2', kind: 'fire_elemental', x: -94, z: -72 },
  { id: 'cb_1', kind: 'cinder_brute', x: -88, z: -84 },
  // Sunscourge Kingdom (SE)
  { id: 'sc_1', kind: 'scarab', x: 76, z: 64 },
  { id: 'sc_2', kind: 'scarab', x: 94, z: 54 },
  { id: 'dr_1', kind: 'dune_raider', x: 88, z: 68 },
  // Blackhollow Castle (Far North)
  { id: 'gh_1', kind: 'ghost', x: -18, z: -102 },
  { id: 'gh_2', kind: 'ghost', x: -4, z: -106 },
  { id: 'wb_vexis', kind: 'lord_vexis', x: -12, z: -115 },
  // Saltwind Cove (SW Coast)
  { id: 'pi_1', kind: 'pirate', x: -68, z: 82 },
  { id: 'pi_2', kind: 'pirate', x: -78, z: 76 },
  { id: 'pi_3', kind: 'pirate', x: -84, z: 88 },
];

export function getDungeonSpawns(dungeonId: DungeonId): SpawnPoint[] {
  if (dungeonId === 'embercore') {
    return [
      { id: 'e_fe_1', kind: 'fire_elemental', x: -6, z: -12, room: 1 },
      { id: 'e_fe_2', kind: 'fire_elemental', x: 6, z: -14, room: 1 },
      { id: 'e_cb_1', kind: 'cinder_brute', x: 0, z: -20, room: 1 },
      { id: 'e_cb_2', kind: 'cinder_brute', x: -8, z: -46, room: 2 },
      { id: 'e_fe_3', kind: 'fire_elemental', x: 8, z: -46, room: 2 },
      { id: 'e_mini', kind: 'magma_sentinel', x: 0, z: -50, room: 2 },
      { id: 'e_boss', kind: 'pyroclast', x: 0, z: -86, room: 3 },
    ];
  }
  if (dungeonId === 'sunken_tomb') {
    return [
      { id: 't_sc_1', kind: 'scarab', x: -6, z: -12, room: 1 },
      { id: 't_sc_2', kind: 'scarab', x: 6, z: -13, room: 1 },
      { id: 't_dr_1', kind: 'dune_raider', x: 0, z: -19, room: 1 },
      { id: 't_skel_1', kind: 'skeleton', x: -8, z: -46, room: 2 },
      { id: 't_dr_2', kind: 'dune_raider', x: 8, z: -46, room: 2 },
      { id: 't_mini', kind: 'anub_guard', x: 0, z: -50, room: 2 },
      { id: 't_boss', kind: 'khemra', x: 0, z: -86, room: 3 },
    ];
  }
  return [
    { id: 'd_skel_1', kind: 'skeleton', x: -6, z: -12, room: 1 },
    { id: 'd_skel_2', kind: 'skeleton', x: 6, z: -13, room: 1 },
    { id: 'd_slime_1', kind: 'slime', x: 0, z: -18, room: 1 },
    { id: 'd_wisp_1', kind: 'wisp', x: -7, z: -22, room: 1 },
    { id: 'd_uk_1', kind: 'undead_knight', x: -8, z: -46, room: 2 },
    { id: 'd_uk_2', kind: 'undead_knight', x: 8, z: -46, room: 2 },
    { id: 'd_wisp_2', kind: 'wisp', x: 0, z: -53, room: 2 },
    { id: 'd_miniboss', kind: 'warden_vael', x: 0, z: -48, room: 2 },
    { id: 'd_boss', kind: 'hollow_king', x: 0, z: -86, room: 3 },
  ];
}

export const DUNGEON_SPAWNS = getDungeonSpawns('hollow_crypt');

export const GATHER_NODES: GatherNodeDef[] = [
  { id: 'g_iron_1', kind: 'ore', label: 'Iron Vein', itemId: 'iron_ore', x: 26, z: -16, minQty: 1, maxQty: 2, respawnTime: 40 },
  { id: 'g_iron_2', kind: 'ore', label: 'Iron Vein', itemId: 'iron_ore', x: -30, z: -16, minQty: 1, maxQty: 2, respawnTime: 40 },
  { id: 'g_herb_1', kind: 'herb', label: 'Sunleaf Patch', itemId: 'sunleaf_herb', x: 32, z: 10, minQty: 1, maxQty: 3, respawnTime: 35 },
  { id: 'g_herb_2', kind: 'herb', label: 'Sunleaf Patch', itemId: 'sunleaf_herb', x: -64, z: 14, minQty: 2, maxQty: 3, respawnTime: 35 },
  { id: 'g_wood_1', kind: 'wood', label: 'Ancient Timber', itemId: 'timber_wood', x: -66, z: -2, minQty: 2, maxQty: 3, respawnTime: 40 },
  { id: 'g_wood_2', kind: 'wood', label: 'Pine Timber', itemId: 'timber_wood', x: 38, z: -24, minQty: 1, maxQty: 3, respawnTime: 40 },
  { id: 'g_mithril_1', kind: 'ore', label: 'Mithril Vein', itemId: 'mithril_ore', x: 86, z: -42, minQty: 1, maxQty: 2, respawnTime: 50 },
  { id: 'g_frost_1', kind: 'herb', label: 'Frostbloom', itemId: 'frostbloom', x: 68, z: -58, minQty: 1, maxQty: 2, respawnTime: 45 },
  { id: 'g_crystal_1', kind: 'crystal', label: 'Aether Outcrop', itemId: 'aether_shard', x: -8, z: -62, minQty: 1, maxQty: 2, respawnTime: 50 },
  { id: 'g_crystal_2', kind: 'crystal', label: 'Ember Crystal', itemId: 'ember_core', x: -74, z: -84, minQty: 1, maxQty: 1, respawnTime: 55 },
  { id: 'g_relic_1', kind: 'crystal', label: 'Sand Relic', itemId: 'pharaoh_gold', x: 74, z: 68, minQty: 1, maxQty: 1, respawnTime: 55 },
];

export const LORE_MONUMENTS: LoreDef[] = [
  { id: 'lore_fountain', title: 'The First Aether Shard', region: 'Oakhaven Square', excerpt: 'Long before walls ringed Oakhaven, a luminous sky-shard struck this basin and awakened the blue flame that shelters Valenreach.', x: -5.5, z: -2, rewardXp: 45, rewardGold: 25 },
  { id: 'lore_elderwood', title: 'Song of the Moss Pillars', region: 'Elderwood Ruins', excerpt: 'Elven wardens bound their memories into silver pillars. When the rift dimmed, the treants turned restless to guard the silence.', x: -84, z: 10, rewardXp: 85, rewardGold: 45 },
  { id: 'lore_briar', title: 'Grak’s Banner', region: 'Briarwood Camp', excerpt: 'Driven from northern caverns by rising frost, goblin clans turned to raiding Oakhaven’s trade carts.', x: -52, z: -26, rewardXp: 70, rewardGold: 40 },
  { id: 'lore_frost', title: 'Oath of Frostpeak', region: 'Frostpeak Village', excerpt: 'High above the timberline, the Frostpeak Clan carved watchfires against Ymirak—a titan forged of ancient winter.', x: 84, z: -48, rewardXp: 110, rewardGold: 65 },
  { id: 'lore_cinder', title: 'The Shattered Caldera', region: 'Cinderfall Wastes', excerpt: 'Pyroclast sleeps beneath the basalt rim, feeding rivers of ember across the ash plains whenever the sky-rift trembles.', x: -76, z: -76, rewardXp: 120, rewardGold: 70 },
  { id: 'lore_sunscourge', title: 'Seal of Khemra', region: 'Sunscourge Kingdom', excerpt: 'Seven golden priests locked Pharaoh Khemra inside the Sunken Tomb—only for tomb raiders to break the third scarab.', x: 78, z: 50, rewardXp: 120, rewardGold: 70 },
  { id: 'lore_blackhollow', title: 'Crown of Dread', region: 'Blackhollow Castle', excerpt: 'Once the royal seat of Valenreach’s northern dukes, Blackhollow fell in a single violet night when Lord Vexis claimed the crypt.', x: -6, z: -98, rewardXp: 140, rewardGold: 85 },
  { id: 'lore_saltwind', title: 'The Tidebreaker Pact', region: 'Saltwind Cove', excerpt: 'Smugglers and free captains carved a harbor out of sandstone coves—until rival buccaneers hoisted black sails over the pier.', x: -60, z: 80, rewardXp: 90, rewardGold: 55 },
];

export const QUESTS: QuestDef[] = [
  { id: 'q_first_steps', title: 'Awakening in Oakhaven', kind: 'main', giverId: 'elder_rowan', turnInId: 'master_aldric', summary: 'Strike a training dummy in Oakhaven’s western yard to warm up your combat stance.', dialogueStart: 'Welcome, adventurer! Speak with Master Aldric and test your attacks on the Training Dummies in the western yard.', dialogueActive: 'The training dummies stand just west of the fountain, beside Master Aldric.', dialogueComplete: 'Sharp form! You are ready for real steel.', levelReq: 1, objectives: [{ id: 'hit_dummy', label: 'Defeat a Training Dummy', kind: 'dummy', targetId: 'dummy', required: 1 }], reward: { xp: 85, gold: 45, classXp: 50, items: [{ itemId: 'health_potion', qty: 3 }, { itemId: 'aether_pendant', qty: 1 }] } },
  { id: 'q_briarwood_raid', title: 'Clear Briarwood Camp', kind: 'main', giverId: 'master_aldric', turnInId: 'elder_rowan', summary: 'Push back goblin raiders in Briarwood Camp northwest of Oakhaven.', dialogueStart: 'Briarwood Goblins press from the northwest. Defeat 4 goblins and Chief Grak—then I will open the Guardian path.', dialogueActive: 'Follow the north road past Scout Maren, then bear west into Briarwood Camp.', dialogueComplete: 'Magnificent! Oakhaven stands strong, and Guardian is unlocked.', levelReq: 1, prereqQuestId: 'q_first_steps', objectives: [{ id: 'kill_gobs', label: 'Defeat Briar Goblins', kind: 'kill', targetId: 'goblin', required: 4 }, { id: 'kill_chief', label: 'Defeat Grak, Briar Chief', kind: 'kill', targetId: 'goblin_chief', required: 1 }], reward: { xp: 240, gold: 120, classXp: 130, titleId: 't_briar', items: [{ itemId: 'iron_cuirass', qty: 1 }, { itemId: 'elixir_sun', qty: 2 }] } },
  { id: 'q_ashen_echo', title: 'Shadows of Ashen Ruins', kind: 'main', giverId: 'elder_rowan', turnInId: 'elder_rowan', summary: 'Explore Ashen Ruins north of town and shatter the undead guarding the Hollow Crypt.', dialogueStart: 'Discover the Ashen Ruins and defeat the skeletons and Ashen Knight outside the crypt portal.', dialogueActive: 'Head straight north past Scout Maren toward the violet portal.', dialogueComplete: 'The portal is unsealed. Malakor awaits inside.', levelReq: 2, prereqQuestId: 'q_briarwood_raid', objectives: [{ id: 'find_ruins', label: 'Discover Ashen Ruins', kind: 'explore', targetId: 'ashen_ruins', required: 1 }, { id: 'kill_skel', label: 'Defeat Risen Skeletons', kind: 'kill', targetId: 'skeleton', required: 2 }, { id: 'kill_uk', label: 'Defeat Ashen Knight', kind: 'kill', targetId: 'undead_knight', required: 1 }], reward: { xp: 340, gold: 175, classXp: 170, items: [{ itemId: 'horned_vanguard_helm', qty: 1 }, { itemId: 'aether_shard', qty: 2 }] } },
  { id: 'q_hollow_king', title: 'Crown of the Hollow King', kind: 'main', giverId: 'elder_rowan', turnInId: 'elder_rowan', summary: 'Enter the Hollow Crypt portal and vanquish Malakor, the Hollow King.', dialogueStart: 'Step through the violet portal in Ashen Ruins and defeat Warden Vael and Malakor!', dialogueActive: 'The Hollow Crypt portal stands north of the Ashen Ruins obelisks.', dialogueComplete: 'You restored Oakhaven’s dawn! The Sunblade class and Crypt Breaker title are yours.', levelReq: 3, prereqQuestId: 'q_ashen_echo', objectives: [{ id: 'kill_vael', label: 'Defeat Warden Vael', kind: 'kill', targetId: 'warden_vael', required: 1 }, { id: 'kill_boss', label: 'Vanquish Malakor, the Hollow King', kind: 'kill', targetId: 'hollow_king', required: 1 }], reward: { xp: 780, gold: 440, classXp: 340, titleId: 't_crypt', items: [{ itemId: 'hollow_amulet', qty: 1 }, { itemId: 'sunreach_greatsword', qty: 1 }] } },
  // Regional Main/Side Arcs
  { id: 'q_elderwood', title: 'Silence of the Elderwood', kind: 'main', giverId: 'sylvi_druid', turnInId: 'sylvi_druid', summary: 'Calm the restless treants in the ancient western forest and gather wood.', dialogueStart: 'The mossy ruins stir with anger. Defeat 2 Elderwood Treants and collect 2 Ancient Timber.', dialogueActive: 'Search the western Elven ruins around the glowing green colonnades.', dialogueComplete: 'The grove breathes peacefully again. Take these herbs and coin.', levelReq: 3, objectives: [{ id: 'kill_tr', label: 'Defeat Elderwood Treants', kind: 'kill', targetId: 'treant', required: 2 }, { id: 'col_wood', label: 'Collect Ancient Timber', kind: 'collect', targetId: 'timber_wood', required: 2 }], reward: { xp: 360, gold: 185, classXp: 160, items: [{ itemId: 'elixir_sun', qty: 2 }, { itemId: 'aether_shard', qty: 2 }] } },
  { id: 'q_frostpeak', title: 'Titan of Frostpeak', kind: 'main', giverId: 'captain_freya', turnInId: 'captain_freya', summary: 'Hunt Frostpeak Wolves and defeat the World Boss Ymirak.', dialogueStart: 'Ymirak shakes our snowy ridge! Thin the pack and bring down the Frost Colossus.', dialogueActive: 'Check the snowy peak east of Frostpeak Village.', dialogueComplete: 'Frostpeak will sing your name through every winter storm!', levelReq: 5, objectives: [{ id: 'kill_fw', label: 'Defeat Frostpeak Wolves', kind: 'kill', targetId: 'frost_wolf', required: 2 }, { id: 'kill_ym', label: 'Defeat Ymirak, Frost Colossus', kind: 'kill', targetId: 'ymirak', required: 1 }], reward: { xp: 980, gold: 520, classXp: 360, titleId: 't_frost', items: [{ itemId: 'frostbite_axe', qty: 1 }, { itemId: 'frost_brew', qty: 2 }] } },
  { id: 'q_embercore', title: 'Heart of Cinderfall', kind: 'main', giverId: 'pyro_korr', turnInId: 'pyro_korr', summary: 'Enter the Embercore Caldera portal and defeat Pyroclast.', dialogueStart: 'Venture through the fiery portal behind me and shatter Pyroclast, Ember Sovereign.', dialogueActive: 'The Embercore Caldera stands in the northwest volcanic basin.', dialogueComplete: 'The lava calms! Accept the Ember Sovereign title.', levelReq: 6, objectives: [{ id: 'kill_pyro', label: 'Defeat Pyroclast, Ember Sovereign', kind: 'kill', targetId: 'pyroclast', required: 1 }], reward: { xp: 1180, gold: 640, classXp: 420, titleId: 't_ember', items: [{ itemId: 'embercore_blade', qty: 1 }] } },
  { id: 'q_sunken_tomb', title: 'Wrath of the Pharaoh', kind: 'main', giverId: 'archivist_tarek', turnInId: 'archivist_tarek', summary: 'Enter the Sunken Tomb in Sunscourge and defeat Khemra.', dialogueStart: 'Step into the golden tomb portal and lay Khemra, the Undying Pharaoh, back to rest.', dialogueActive: 'The portal lies beside the great pyramid of Sunscourge Kingdom.', dialogueComplete: 'Sunscourge honors you, Tomb Conqueror!', levelReq: 7, objectives: [{ id: 'kill_kh', label: 'Defeat Khemra, the Undying Pharaoh', kind: 'kill', targetId: 'khemra', required: 1 }], reward: { xp: 1320, gold: 720, classXp: 460, titleId: 't_pharaoh', items: [{ itemId: 'pharaoh_bow', qty: 1 }] } },
  // Side & Hidden & Repeatable
  { id: 'q_meadow_slimes', title: 'Bridge Over Troubled Slimes', kind: 'side', giverId: 'merchant_lyra', turnInId: 'merchant_lyra', summary: 'Cross the stone bridge east to Emerald Meadow and clear 3 slimes.', dialogueStart: 'Clear three Meadow Slimes past the east bridge so my supply cart can roll.', dialogueActive: 'Cross the cobblestone bridge east of Oakhaven.', dialogueComplete: 'Safe roads again! Take these potions.', levelReq: 1, objectives: [{ id: 'find_meadow', label: 'Discover Emerald Meadow', kind: 'explore', targetId: 'emerald_meadow', required: 1 }, { id: 'kill_slimes', label: 'Defeat Meadow Slimes', kind: 'kill', targetId: 'slime', required: 3 }], reward: { xp: 130, gold: 70, classXp: 70, items: [{ itemId: 'health_potion', qty: 3 }, { itemId: 'mana_potion', qty: 3 }] } },
  { id: 'q_wolf_pelts', title: 'Pelts for the Forge', kind: 'side', giverId: 'smith_borin', turnInId: 'smith_borin', summary: 'Gather 3 Timber Pelts from Wolf’s Hollow.', dialogueStart: 'Bring me 3 Timber Pelts from northeast Wolf’s Hollow for padded plate lining.', dialogueActive: 'Timber Wolves roam the pine ridge northeast of the bridge.', dialogueComplete: 'Fine pelts! My forge stands ready.', levelReq: 1, objectives: [{ id: 'collect_pelt', label: 'Collect Timber Pelts', kind: 'collect', targetId: 'wolf_pelt', required: 3 }], reward: { xp: 175, gold: 90, classXp: 90, items: [{ itemId: 'steel_gauntlets', qty: 1 }, { itemId: 'iron_ore', qty: 4 }] } },
  { id: 'q_saltwind', title: 'Clear Saltwind Pier', kind: 'side', giverId: 'quartermaster_jin', turnInId: 'quartermaster_jin', summary: 'Drive 3 Saltwind Buccaneers off the coastal hideout.', dialogueStart: 'Help clear those buccaneers from our sandy cove and claim my finest coin.', dialogueActive: 'Fight the pirates along the wooden pier and beach to the southwest.', dialogueComplete: 'The harbor is free once more!', levelReq: 4, objectives: [{ id: 'kill_pi', label: 'Defeat Saltwind Buccaneers', kind: 'kill', targetId: 'pirate', required: 3 }], reward: { xp: 340, gold: 210, classXp: 150, items: [{ itemId: 'elixir_sun', qty: 2 }] } },
  { id: 'q_lore_hidden', title: 'Echoes of the First Age', kind: 'hidden', giverId: 'elder_rowan', turnInId: 'elder_rowan', summary: 'Study 4 glowing Lore Monuments scattered across Valenreach.', dialogueStart: 'Ancient stones remember what kingdoms forget. Discover four Lore Monuments across our regions.', dialogueActive: 'Look for tall cyan-gold Lore Stones near landmarks.', dialogueComplete: 'Few remember our beginnings as clearly as you now do.', levelReq: 2, objectives: [{ id: 'col_lore', label: 'Read Lore Monuments', kind: 'lore', targetId: 'any', required: 4 }], reward: { xp: 450, gold: 260, classXp: 200, titleId: 't_loremaster' } },
  { id: 'q_daily_bandit', title: 'Bounty: Crossroads Raiders', kind: 'repeatable', giverId: 'scout_maren', turnInId: 'scout_maren', summary: 'Clear 3 bandits along the southwest trade road.', dialogueStart: 'Clear three Crossroads Bandits for steady coin and guild renown.', dialogueActive: 'Follow the southern dirt fork toward the wrecked wagon.', dialogueComplete: 'Reliable as always, ranger.', levelReq: 2, objectives: [{ id: 'kill_bandits', label: 'Defeat Crossroads Bandits', kind: 'kill', targetId: 'bandit', required: 3 }], reward: { xp: 185, gold: 120, classXp: 95, items: [{ itemId: 'iron_ore', qty: 3 }] } },
];

export const RECIPES: RecipeDef[] = [
  { id: 'r_iron_helm', resultItemId: 'iron_helm', qty: 1, goldCost: 30, category: 'armor', ingredients: [{ itemId: 'iron_ore', qty: 4 }] },
  { id: 'r_iron_cuirass', resultItemId: 'iron_cuirass', qty: 1, goldCost: 55, category: 'armor', ingredients: [{ itemId: 'iron_ore', qty: 5 }, { itemId: 'wolf_pelt', qty: 3 }] },
  { id: 'r_oakhaven_shield', resultItemId: 'oakhaven_tower_shield', qty: 1, goldCost: 70, category: 'armor', ingredients: [{ itemId: 'iron_ore', qty: 6 }, { itemId: 'goblin_badge', qty: 2 }] },
  { id: 'r_iron_axe', resultItemId: 'iron_greataxe', qty: 1, goldCost: 65, category: 'weapon', ingredients: [{ itemId: 'iron_ore', qty: 5 }, { itemId: 'timber_wood', qty: 3 }] },
  { id: 'r_obsidian_blade', resultItemId: 'obsidian_greatsword', qty: 1, goldCost: 110, category: 'weapon', ingredients: [{ itemId: 'iron_ore', qty: 6 }, { itemId: 'goblin_badge', qty: 4 }, { itemId: 'aether_shard', qty: 2 }] },
  { id: 'r_storm_staff', resultItemId: 'storm_spire_staff', qty: 1, goldCost: 105, category: 'weapon', ingredients: [{ itemId: 'aether_shard', qty: 4 }, { itemId: 'timber_wood', qty: 3 }] },
  { id: 'r_fang_dagger', resultItemId: 'fang_dagger', qty: 1, goldCost: 95, category: 'weapon', ingredients: [{ itemId: 'goblin_badge', qty: 3 }, { itemId: 'wolf_pelt', qty: 4 }, { itemId: 'aether_shard', qty: 1 }] },
  { id: 'r_void_focus', resultItemId: 'void_focus', qty: 1, goldCost: 180, category: 'weapon', ingredients: [{ itemId: 'aether_shard', qty: 4 }, { itemId: 'hollow_essence', qty: 3 }] },
  { id: 'r_frost_plate', resultItemId: 'frost_plate', qty: 1, goldCost: 260, category: 'armor', ingredients: [{ itemId: 'mithril_ore', qty: 4 }, { itemId: 'wolf_pelt', qty: 4 }, { itemId: 'frostbloom', qty: 2 }] },
  { id: 'r_ember_blade', resultItemId: 'embercore_blade', qty: 1, goldCost: 340, category: 'weapon', ingredients: [{ itemId: 'ember_core', qty: 4 }, { itemId: 'iron_ore', qty: 8 }, { itemId: 'aether_shard', qty: 4 }] },
  { id: 'r_pharaoh_bow', resultItemId: 'pharaoh_bow', qty: 1, goldCost: 340, category: 'weapon', ingredients: [{ itemId: 'pharaoh_gold', qty: 4 }, { itemId: 'timber_wood', qty: 6 }, { itemId: 'aether_shard', qty: 3 }] },
  { id: 'r_suncrest_plate', resultItemId: 'suncrest_plate', qty: 1, goldCost: 280, category: 'armor', ingredients: [{ itemId: 'iron_ore', qty: 10 }, { itemId: 'aether_shard', qty: 5 }, { itemId: 'hollow_essence', qty: 4 }] },
  { id: 'r_brew_sun', resultItemId: 'elixir_sun', qty: 2, goldCost: 25, category: 'alchemy', ingredients: [{ itemId: 'sunleaf_herb', qty: 3 }, { itemId: 'aether_shard', qty: 1 }] },
  { id: 'r_brew_frost', resultItemId: 'frost_brew', qty: 2, goldCost: 45, category: 'alchemy', ingredients: [{ itemId: 'frostbloom', qty: 2 }, { itemId: 'sunleaf_herb', qty: 2 }] },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_first_blood', title: 'First Skirmish', description: 'Defeat 5 monsters across Valenreach.', goal: 5, metric: 'kills', rewardGold: 50, rewardXp: 60 },
  { id: 'ach_slayer', title: 'Warden of the Wilds', description: 'Defeat 25 monsters.', goal: 25, metric: 'kills', rewardGold: 160, rewardXp: 200 },
  { id: 'ach_explorer', title: 'Cartographer of Valen', description: 'Discover 8 distinct regions.', goal: 8, metric: 'zones', rewardGold: 220, rewardXp: 280, rewardTitleId: 't_explorer' },
  { id: 'ach_gather', title: 'Seasoned Harvester', description: 'Gather 10 world resources.', goal: 10, metric: 'gather', rewardGold: 120, rewardXp: 150 },
  { id: 'ach_lore', title: 'Keeper of Memory', description: 'Read 6 Lore Monuments.', goal: 6, metric: 'lore', rewardGold: 240, rewardXp: 300, rewardTitleId: 't_loremaster' },
  { id: 'ach_quests', title: 'Champion of Oakhaven', description: 'Complete 4 quests.', goal: 4, metric: 'quests', rewardGold: 200, rewardXp: 240 },
  { id: 'ach_smith', title: 'Master Artisan', description: 'Craft or upgrade equipment 10 times.', goal: 10, metric: 'crafts', rewardGold: 220, rewardXp: 240, rewardTitleId: 't_artisan' },
  { id: 'ach_king_slayer', title: 'Breaker of the Crypt', description: 'Defeat Malakor, the Hollow King.', goal: 1, metric: 'bosses', rewardGold: 350, rewardXp: 400, rewardTitleId: 't_crypt' },
  { id: 'ach_level10', title: 'Legend of Valenreach', description: 'Reach Character Level 10.', goal: 10, metric: 'level', rewardGold: 500, rewardXp: 600, rewardTitleId: 't_legend' },
];

export const DAILY_CHALLENGES: DailyChallengeDef[] = [
  { id: 'day_slay_6', title: 'Defeat 6 Monsters', metric: 'kills', goal: 6, rewardGold: 95, rewardXp: 120, rewardItemId: 'elixir_sun' },
  { id: 'day_gather_3', title: 'Gather 3 Resources', metric: 'gather', goal: 3, rewardGold: 80, rewardXp: 100, rewardItemId: 'sunleaf_herb' },
  { id: 'day_loot_4', title: 'Gather 4 Loot Drops', metric: 'loot', goal: 4, rewardGold: 75, rewardXp: 90, rewardItemId: 'aether_shard' },
  { id: 'day_quest_1', title: 'Complete 1 Quest', metric: 'quests', goal: 1, rewardGold: 110, rewardXp: 140 },
  { id: 'day_dungeon_1', title: 'Clear Any Dungeon', metric: 'dungeon', goal: 1, rewardGold: 260, rewardXp: 320, rewardItemId: 'hollow_essence' },
];

export function xpForLevel(level: number): number {
  return Math.round(120 + (level - 1) * 95 + (level - 1) * (level - 1) * 32);
}

export function classXpForRank(rank: number): number {
  return Math.round(100 + (rank - 1) * 110);
}

export function getUpgradeMultiplier(upgradeLevel: number): number {
  return 1 + upgradeLevel * 0.14;
}

export function computeItemStats(item: ItemDef, upgradeLevel = 0): Required<NonNullable<ItemDef['stats']>> {
  const mult = getUpgradeMultiplier(upgradeLevel);
  const s = item.stats ?? {};
  return {
    hp: Math.round((s.hp ?? 0) * mult),
    mp: Math.round((s.mp ?? 0) * mult),
    atk: Math.round((s.atk ?? 0) * mult),
    def: Math.round((s.def ?? 0) * mult),
    crit: Math.round((s.crit ?? 0) * (1 + upgradeLevel * 0.08)),
    speed: Number(((s.speed ?? 0)).toFixed(2)),
  };
}

export function computeCharacterStats(char: CharacterSaveData): ComputedStats {
  const cls = CLASSES[char.classId] ?? CLASSES.warrior;
  const lvlBonus = char.level - 1;
  const rankBonus = (char.classProgress[char.classId]?.rank ?? 1) - 1;

  let maxHp = cls.baseHp + lvlBonus * 32 + rankBonus * 14;
  let maxMp = cls.baseMp + lvlBonus * 14 + rankBonus * 8;
  let atk = cls.baseAtk + lvlBonus * 5 + rankBonus * 3;
  let def = cls.baseDef + lvlBonus * 3 + rankBonus * 2;
  let crit = cls.baseCrit + rankBonus * 2 + (char.classId === 'sunblade' ? 10 : 0);
  let speed = cls.moveSpeed;

  const setCounts: Record<string, number> = {};
  for (const slot of Object.keys(char.equipped) as EquipSlot[]) {
    const eq = char.equipped[slot];
    if (!eq) continue;
    const item = ITEMS[eq.itemId];
    if (!item) continue;
    const st = computeItemStats(item, eq.upgradeLevel);
    maxHp += st.hp;
    maxMp += st.mp;
    atk += st.atk;
    def += st.def;
    crit += st.crit;
    speed += st.speed;
    if (item.setId) {
      setCounts[item.setId] = (setCounts[item.setId] ?? 0) + 1;
    }
  }

  const activeSets: ComputedStats['activeSets'] = [];
  for (const sid of Object.keys(setCounts)) {
    const count = setCounts[sid];
    const setDef = ITEM_SETS[sid];
    if (!setDef || count < 2) continue;
    if (count >= 2) {
      maxHp += setDef.bonus2.hp ?? 0;
      maxMp += setDef.bonus2.mp ?? 0;
      atk += setDef.bonus2.atk ?? 0;
      def += setDef.bonus2.def ?? 0;
      crit += setDef.bonus2.crit ?? 0;
      speed += setDef.bonus2.speed ?? 0;
    }
    if (count >= 4) {
      maxHp += setDef.bonus4.hp ?? 0;
      maxMp += setDef.bonus4.mp ?? 0;
      atk += setDef.bonus4.atk ?? 0;
      def += setDef.bonus4.def ?? 0;
      crit += setDef.bonus4.crit ?? 0;
      speed += setDef.bonus4.speed ?? 0;
    }
    activeSets.push({
      id: sid,
      name: setDef.name,
      count,
      bonusText: count >= 4 ? `${setDef.bonus2Text} + ${setDef.bonus4Text}` : setDef.bonus2Text,
    });
  }

  return {
    maxHp: Math.round(maxHp),
    maxMp: Math.round(maxMp),
    atk: Math.round(atk),
    def: Math.round(def),
    crit: Math.min(80, Math.round(crit)),
    speed: Math.min(12.2, Number(speed.toFixed(2))),
    activeSets,
  };
}

export function makeUid(prefix = 'it'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createInventoryItem(itemId: string, qty = 1, upgradeLevel = 0): InventoryItem {
  return { uid: makeUid('item'), itemId, qty, upgradeLevel };
}
