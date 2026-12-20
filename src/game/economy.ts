import { createInventoryItem, ITEMS, makeUid } from './data';
import type {
  CharacterSaveData,
  EconomyState,
  GuildData,
  GuildRank,
  InventoryItem,
  MarketListing,
} from './types';

const ECONOMY_KEY = 'aoq_economy_v1';

export interface GuildPerkDef {
  id: string;
  title: string;
  description: string;
  metric: 'killsTotal' | 'questsCleared' | 'eventsCleared' | 'bossesCleared';
  goal: number;
  rewardGold: number;
  rewardTitleId?: string;
}

export const GUILD_PERKS: GuildPerkDef[] = [
  { id: 'gp_vanguard', title: 'Guild Vanguard', description: 'Defeat 15 monsters as a guild.', metric: 'killsTotal', goal: 15, rewardGold: 220 },
  { id: 'gp_chronicle', title: 'Oathkeepers', description: 'Complete 5 quests.', metric: 'questsCleared', goal: 5, rewardGold: 280 },
  { id: 'gp_events', title: 'Watchers of the Realm', description: 'Clear 2 Dynamic World Events.', metric: 'eventsCleared', goal: 2, rewardGold: 380 },
  { id: 'gp_slayers', title: 'Titanslayers', description: 'Defeat 2 Dungeon or World Bosses.', metric: 'bossesCleared', goal: 2, rewardGold: 520, rewardTitleId: 't_legend' },
];

export const MATERIAL_PRICE_GUIDE = [
  { itemId: 'iron_ore', suggested: 18 },
  { itemId: 'timber_wood', suggested: 16 },
  { itemId: 'sunleaf_herb', suggested: 22 },
  { itemId: 'wolf_pelt', suggested: 24 },
  { itemId: 'aether_shard', suggested: 45 },
  { itemId: 'mithril_ore', suggested: 65 },
  { itemId: 'frostbloom', suggested: 55 },
  { itemId: 'hollow_essence', suggested: 90 },
  { itemId: 'ember_core', suggested: 140 },
  { itemId: 'pharaoh_gold', suggested: 145 },
];

export function guildXpForLevel(level: number): number {
  return Math.round(150 + (level - 1) * 140);
}

function defaultListings(): MarketListing[] {
  return [
    {
      id: 'mkt_sys_iron',
      sellerId: 'exchange',
      sellerName: 'Oakhaven Exchange',
      item: createInventoryItem('iron_ore', 5),
      priceGold: 85,
      listedAt: Date.now() - 100000,
      isSystemVendor: true,
    },
    {
      id: 'mkt_sys_herb',
      sellerId: 'exchange',
      sellerName: 'Oakhaven Exchange',
      item: createInventoryItem('sunleaf_herb', 4),
      priceGold: 75,
      listedAt: Date.now() - 90000,
      isSystemVendor: true,
    },
    {
      id: 'mkt_sys_mithril',
      sellerId: 'exchange',
      sellerName: 'Frostpeak Caravan',
      item: createInventoryItem('mithril_ore', 3),
      priceGold: 185,
      listedAt: Date.now() - 80000,
      isSystemVendor: true,
    },
    {
      id: 'mkt_sys_shard',
      sellerId: 'exchange',
      sellerName: 'Oakhaven Exchange',
      item: createInventoryItem('aether_shard', 2),
      priceGold: 95,
      listedAt: Date.now() - 70000,
      isSystemVendor: true,
    },
  ];
}

export function loadEconomy(): EconomyState {
  try {
    const raw = localStorage.getItem(ECONOMY_KEY);
    if (!raw) return { guild: null, listings: defaultListings(), tradeHistory: [] };
    const parsed = JSON.parse(raw) as Partial<EconomyState>;
    return {
      guild: parsed.guild ?? null,
      listings: Array.isArray(parsed.listings) && parsed.listings.length > 0 ? parsed.listings : defaultListings(),
      tradeHistory: Array.isArray(parsed.tradeHistory) ? parsed.tradeHistory.slice(0, 25) : [],
    };
  } catch {
    return { guild: null, listings: defaultListings(), tradeHistory: [] };
  }
}

export function saveEconomy(state: EconomyState) {
  try {
    localStorage.setItem(ECONOMY_KEY, JSON.stringify(state));
  } catch {
    // ignore storage limits
  }
}

export function createGuild(
  owner: CharacterSaveData,
  name: string,
  tag: string,
  emblem: GuildData['emblem'],
  color: string,
  motto: string
): GuildData {
  return {
    id: makeUid('gld'),
    name: name.trim().slice(0, 24) || 'Dawnbreakers',
    tag: tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'DAWN',
    emblem,
    color,
    motto: motto.trim().slice(0, 80) || 'Stand fast, strike true.',
    level: 1,
    xp: 0,
    bankGold: 0,
    eventsCleared: 0,
    bossesCleared: 0,
    questsCleared: 0,
    killsTotal: 0,
    members: [
      {
        id: owner.id,
        name: owner.name,
        classId: owner.classId,
        level: owner.level,
        rank: 'Leader',
        contribution: 0,
      },
    ],
    claimedPerks: [],
    chat: [
      {
        id: makeUid('gc'),
        sender: 'Guild Ledger',
        rank: 'System',
        text: `Founded by ${owner.name}. Share guild achievements as you fight monsters, finish quests, and clear World Events.`,
        timestamp: Date.now(),
      },
    ],
    createdAt: Date.now(),
  };
}

export function addGuildProgress(
  guild: GuildData | null,
  ownerId: string,
  delta: { xp?: number; kills?: number; quests?: number; events?: number; bosses?: number }
): GuildData | null {
  if (!guild) return null;
  let level = guild.level;
  let xp = guild.xp + (delta.xp ?? 0);
  while (xp >= guildXpForLevel(level)) {
    xp -= guildXpForLevel(level);
    level += 1;
  }
  const members = guild.members.map((m) =>
    m.id === ownerId ? { ...m, contribution: m.contribution + (delta.xp ?? 0) } : m
  );
  return {
    ...guild,
    level,
    xp,
    killsTotal: guild.killsTotal + (delta.kills ?? 0),
    questsCleared: guild.questsCleared + (delta.quests ?? 0),
    eventsCleared: guild.eventsCleared + (delta.events ?? 0),
    bossesCleared: guild.bossesCleared + (delta.bosses ?? 0),
    members,
  };
}

export function promoteGuildMember(rank: GuildRank, dir: 'up' | 'down'): GuildRank {
  const order: GuildRank[] = ['Initiate', 'Veteran', 'Officer', 'Leader'];
  const idx = order.indexOf(rank);
  if (idx === -1) return 'Initiate';
  if (dir === 'up') return order[Math.min(order.length - 2, idx + 1)];
  return order[Math.max(0, idx - 1)];
}

// Atomic listing validation: prevents duplicate items or invalid prices
export function validateAndCreateListing(
  char: CharacterSaveData,
  invUid: string,
  priceGold: number
): { ok: true; listing: MarketListing; nextInventory: InventoryItem[] } | { ok: false; error: string } {
  const cleanPrice = Math.floor(priceGold);
  if (!Number.isFinite(cleanPrice) || cleanPrice < 1 || cleanPrice > 999999) {
    return { ok: false, error: 'Price must be between 1 and 999,999 Gold.' };
  }
  const idx = char.inventory.findIndex((i) => i.uid === invUid);
  if (idx === -1) {
    return { ok: false, error: 'Item no longer exists in your bag.' };
  }
  const target = char.inventory[idx];
  const def = ITEMS[target.itemId];
  if (!def) return { ok: false, error: 'Unknown item.' };
  const nextInventory = char.inventory.filter((i) => i.uid !== invUid);
  const listing: MarketListing = {
    id: makeUid('mkt'),
    sellerId: char.id,
    sellerName: char.name,
    item: { ...target },
    priceGold: cleanPrice,
    listedAt: Date.now(),
  };
  return { ok: true, listing, nextInventory };
}
