export type ClassId =
  | 'warrior'
  | 'mage'
  | 'rogue'
  | 'guardian'
  | 'sunblade'
  | 'paladin'
  | 'necromancer'
  | 'ranger'
  | 'berserker'
  | 'spellblade';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type EquipSlot =
  | 'helmet'
  | 'chest'
  | 'gloves'
  | 'boots'
  | 'mainHand'
  | 'offHand'
  | 'accessory';

export type ItemCategory = 'weapon' | 'armor' | 'accessory' | 'consumable' | 'material';

export type WeaponStyle =
  | 'sword'
  | 'greatsword'
  | 'dagger'
  | 'staff'
  | 'halberd'
  | 'bow'
  | 'axe'
  | 'shield'
  | 'orb'
  | 'none';

export type HelmetStyle = 'none' | 'hood' | 'cap' | 'helm' | 'horned' | 'wizard' | 'crown';

export type DungeonId = 'hollow_crypt' | 'embercore' | 'sunken_tomb';

export type SceneId = 'overworld' | DungeonId;

export type MountId =
  | 'oakhaven_steed'
  | 'shadow_wolf'
  | 'frost_stag'
  | 'ember_drake'
  | 'aether_panther';

export interface MountDef {
  id: MountId;
  name: string;
  tagline: string;
  rarity: Rarity;
  levelReq: number;
  costGold: number;
  speedMult: number;
  bodyColor: string;
  accentColor: string;
  eyeColor: string;
  saddleColor: string;
  dustColor: string;
  unlockHint: string;
  shape: 'horse' | 'wolf' | 'stag' | 'drake' | 'panther';
}

export interface ItemStats {
  hp?: number;
  mp?: number;
  atk?: number;
  def?: number;
  crit?: number;
  speed?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  slot?: EquipSlot;
  rarity: Rarity;
  levelReq: number;
  value: number;
  stats?: ItemStats;
  color: string;
  accentColor?: string;
  weaponStyle?: WeaponStyle;
  helmetStyle?: HelmetStyle;
  setId?: string;
  healHp?: number;
  healMp?: number;
  maxStack?: number;
}

export interface ItemSetBonusDef {
  id: string;
  name: string;
  bonus2Text: string;
  bonus2: ItemStats;
  bonus4Text: string;
  bonus4: ItemStats;
}

export interface InventoryItem {
  uid: string;
  itemId: string;
  qty: number;
  upgradeLevel: number;
}

export interface AbilityDef {
  id: string;
  name: string;
  key: string;
  description: string;
  cooldown: number;
  manaCost: number;
  range: number;
  kind: 'melee' | 'aoe' | 'projectile' | 'dash' | 'buff' | 'heal' | 'drain';
  power: number;
  color: string;
  radius?: number;
  duration?: number;
  unlockRank: number;
  icon: 'sword' | 'flame' | 'shield' | 'zap' | 'wind' | 'sparkles' | 'heart' | 'snowflake' | 'sun' | 'crosshair' | 'skull' | 'axe';
}

export interface PassiveDef {
  id: string;
  name: string;
  description: string;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  tagline: string;
  role: string;
  color: string;
  accent: string;
  unlockHint?: string;
  passive: PassiveDef;
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  baseCrit: number;
  moveSpeed: number;
  preferredWeapon: string;
  starterWeaponId: string;
  starterOffHandId?: string;
  starterChestId: string;
  starterHelmetId?: string;
  abilities: AbilityDef[];
}

export type Gender = 'male' | 'female';

export interface CharacterAppearance {
  gender: Gender;
  hairStyle: number; // 0..7
  hairColor: string;
  face: number; // 0..2
  skinTone: string;
  outfit: number; // 0..3
  armorDye?: string | null;
  capeColor?: string | null;
  showCape?: boolean;
  hideHelmet?: boolean;
  weaponTransmog?: string | null;
}

export interface TitleDef {
  id: string;
  label: string;
  unlockHint: string;
  color: string;
}

export interface QuestObjective {
  id: string;
  label: string;
  kind: 'kill' | 'collect' | 'explore' | 'talk' | 'dungeon' | 'dummy' | 'gather' | 'lore';
  targetId: string;
  required: number;
}

export interface QuestReward {
  xp: number;
  gold: number;
  classXp?: number;
  titleId?: string;
  items?: { itemId: string; qty: number }[];
}

export type QuestKind = 'main' | 'side' | 'repeatable' | 'hidden';

export interface QuestDef {
  id: string;
  title: string;
  kind: QuestKind;
  giverId: string;
  turnInId: string;
  summary: string;
  dialogueStart: string;
  dialogueActive: string;
  dialogueComplete: string;
  levelReq: number;
  prereqQuestId?: string;
  objectives: QuestObjective[];
  reward: QuestReward;
}

export interface QuestProgress {
  questId: string;
  status: 'active' | 'ready' | 'completed';
  progress: Record<string, number>;
  completedCount: number;
}

export type NpcRole = 'Elder' | 'Trainer' | 'Blacksmith' | 'Merchant' | 'Scout' | 'Archivist' | 'Alchemist';

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  x: number;
  z: number;
  rotation: number;
  color: string;
  accentColor: string;
  hairColor: string;
  skinTone: string;
  helmetStyle: HelmetStyle;
  weaponStyle: WeaponStyle;
  greeting: string;
  shopItemIds?: string[];
  canCraft?: boolean;
  canSwitchClass?: boolean;
  faction?: string;
}

export type EnemyKind =
  | 'dummy'
  | 'goblin'
  | 'goblin_chief'
  | 'wolf'
  | 'alpha_wolf'
  | 'slime'
  | 'bandit'
  | 'skeleton'
  | 'undead_knight'
  | 'wisp'
  | 'treant'
  | 'frost_wolf'
  | 'ice_golem'
  | 'fire_elemental'
  | 'cinder_brute'
  | 'scarab'
  | 'dune_raider'
  | 'ghost'
  | 'pirate'
  | 'warden_vael'
  | 'hollow_king'
  | 'magma_sentinel'
  | 'pyroclast'
  | 'anub_guard'
  | 'khemra'
  | 'ymirak'
  | 'lord_vexis';

export interface EnemyDef {
  kind: EnemyKind;
  name: string;
  level: number;
  hp: number;
  atk: number;
  def: number;
  speed: number;
  aggroRange: number;
  attackRange: number;
  attackCooldown: number;
  xp: number;
  goldMin: number;
  goldMax: number;
  scale: number;
  tier: 'normal' | 'elite' | 'miniboss' | 'boss' | 'worldboss';
  respawnTime: number;
  drops: { itemId: string; chance: number; min?: number; max?: number }[];
}

export interface ZoneDef {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  waypoint?: boolean;
  levelRange: string;
  faction?: string;
}

export interface GatherNodeDef {
  id: string;
  kind: 'ore' | 'herb' | 'wood' | 'crystal';
  label: string;
  itemId: string;
  x: number;
  z: number;
  minQty: number;
  maxQty: number;
  respawnTime: number;
}

export interface LoreDef {
  id: string;
  title: string;
  region: string;
  excerpt: string;
  x: number;
  z: number;
  rewardXp: number;
  rewardGold: number;
}

export interface DungeonDef {
  id: DungeonId;
  name: string;
  subtitle: string;
  levelRange: string;
  portalX: number;
  portalZ: number;
  returnX: number;
  returnZ: number;
  skyHex: string;
  fogHex: string;
  wallTint: string;
  floorTint: string;
  accentHex: string;
  fireHex: string;
  hazardHex: string;
  bossKind: EnemyKind;
  bossName: string;
}

export interface RecipeDef {
  id: string;
  resultItemId: string;
  qty: number;
  goldCost: number;
  category?: 'weapon' | 'armor' | 'accessory' | 'alchemy';
  ingredients: { itemId: string; qty: number }[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  goal: number;
  metric: 'kills' | 'quests' | 'zones' | 'level' | 'bosses' | 'crafts' | 'goldEarned' | 'gather' | 'lore';
  rewardGold: number;
  rewardXp: number;
  rewardTitleId?: string;
}

export interface DailyChallengeDef {
  id: string;
  title: string;
  metric: 'kills' | 'quests' | 'loot' | 'dungeon' | 'gather';
  goal: number;
  rewardGold: number;
  rewardXp: number;
  rewardItemId?: string;
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  cameraSensitivity: number;
  invertY: boolean;
  showDamageNumbers: boolean;
  showKeyHints: boolean;
  showMinimap: boolean;
}

export interface CharacterSaveData {
  id: string;
  name: string;
  appearance: CharacterAppearance;
  classId: ClassId;
  unlockedClasses: ClassId[];
  classProgress: Record<ClassId, { rank: number; xp: number }>;
  level: number;
  xp: number;
  gold: number;
  goldEarned: number;
  kills: number;
  bossKills: number;
  crafts: number;
  lootCollected: number;
  gatheredCount: number;
  dungeonClears: number;
  hp: number;
  mp: number;
  equipped: Partial<Record<EquipSlot, InventoryItem>>;
  inventory: InventoryItem[];
  quests: Record<string, QuestProgress>;
  trackedQuestId: string | null;
  discoveredZones: string[];
  collectedLore: string[];
  activeTitleId: string | null;
  unlockedTitles: string[];
  claimedAchievements: string[];
  dailyDate: string;
  dailyProgress: Record<string, number>;
  dailyClaimed: string[];
  sceneId: SceneId;
  posX: number;
  posZ: number;
  unlockedMounts: MountId[];
  activeMountId: MountId | null;
  seenIntro: boolean;
  updatedAt: number;
}

export interface ComputedStats {
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  crit: number;
  speed: number;
  activeSets: { id: string; name: string; count: number; bonusText: string }[];
}

export interface ProjectedEntity {
  id: string;
  name: string;
  subtitle?: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  level: number;
  isEnemy: boolean;
  isNpc: boolean;
  isRemotePlayer?: boolean;
  isBoss: boolean;
  isElite: boolean;
  isTarget: boolean;
  questMarker?: '!' | '?' | 'active' | null;
  distance: number;
}

export interface DamageNumberEvent {
  id: number;
  x: number;
  y: number;
  text: string;
  kind: 'normal' | 'crit' | 'player' | 'heal' | 'xp';
}

export interface InteractPrompt {
  id: string;
  kind: 'npc' | 'portal' | 'chest' | 'returnPortal' | 'gather' | 'lore';
  label: string;
  sublabel?: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  dodgeCooldown: number;
  dodgeMaxCooldown: number;
  skillCooldowns: Record<string, number>;
  buffTimer: number;
  sceneId: SceneId;
  zoneName: string;
  zoneSubtitle: string;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  target: {
    id: string;
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    tier: 'normal' | 'elite' | 'miniboss' | 'boss' | 'worldboss';
    distance: number;
  } | null;
  interactPrompt: InteractPrompt | null;
  projected: ProjectedEntity[];
  dungeonRoom: number;
  dungeonEnemiesLeft: number;
  dungeonBossAlive: boolean;
  inCombat: boolean;
  isDead: boolean;
  respawnTimer: number;
  bossTelegraphText: string | null;
  bossPhase: number;
  interruptPrompt: string | null;
  blockActive: boolean;
  blockCooldown: number;
  comboCount: number;
  comboTimer: number;
  comboBanner: string | null;
  activeEvent: WorldEventSnapshot | null;
  mounted: boolean;
  activeMountId: MountId | null;
}

export type WorldEventKind =
  | 'invasion'
  | 'village_defence'
  | 'portal'
  | 'merchant'
  | 'rare_hunt'
  | 'treasure';

export interface WorldEventSnapshot {
  id: string;
  kind: WorldEventKind;
  title: string;
  regionName: string;
  x: number;
  z: number;
  timeLeft: number;
  progress: number;
  goal: number;
  rewardGold: number;
  rewardXp: number;
}

export type GuildRank = 'Leader' | 'Officer' | 'Veteran' | 'Initiate';

export interface GuildMember {
  id: string;
  name: string;
  classId: ClassId;
  level: number;
  rank: GuildRank;
  contribution: number;
}

export interface GuildChatMessage {
  id: string;
  sender: string;
  rank: GuildRank | 'System';
  text: string;
  timestamp: number;
}

export interface GuildData {
  id: string;
  name: string;
  tag: string;
  emblem: 'shield' | 'sword' | 'crown' | 'flame' | 'sun' | 'skull';
  color: string;
  motto: string;
  level: number;
  xp: number;
  bankGold: number;
  eventsCleared: number;
  bossesCleared: number;
  questsCleared: number;
  killsTotal: number;
  members: GuildMember[];
  claimedPerks: string[];
  chat: GuildChatMessage[];
  createdAt: number;
}

export interface MarketListing {
  id: string;
  sellerId: string;
  sellerName: string;
  item: InventoryItem;
  priceGold: number;
  listedAt: number;
  isSystemVendor?: boolean;
}

export interface EconomyState {
  guild: GuildData | null;
  listings: MarketListing[];
  tradeHistory: { id: string; text: string; gold: number; at: number }[];
}

export interface QuestMapArea {
  x: number;
  z: number;
  radius: number;
  label: string;
  kind: 'objective' | 'turnin' | 'available' | 'event';
}

