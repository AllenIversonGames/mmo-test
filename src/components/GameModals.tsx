import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Download,
  Flame,
  Footprints,
  Hammer,
  Lock,
  Palette,
  Send,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Sun,
  Sword,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ARMOR_DYES,
  CAPE_COLORS,
  CLASSES,
  DAILY_CHALLENGES,
  DUNGEONS,
  HAIR_COLORS,
  HAIR_STYLE_NAMES,
  ITEMS,
  LORE_MONUMENTS,
  MOUNTS,
  MOUNT_ORDER,
  MOUNT_UNLOCK_LEVEL,
  NPCS,
  QUESTS,
  RARITY_COLORS,
  RARITY_LABELS,
  RECIPES,
  TITLES,
  ZONES,
  classXpForRank,
  computeCharacterStats,
  computeItemStats,
} from '../game/data';
import {
  GUILD_PERKS,
  MATERIAL_PRICE_GUIDE,
  guildXpForLevel,
} from '../game/economy';
import { drawWorldOrMinimap, type MapMarker } from '../game/minimap';
import {
  type PartyInvite,
  type PartyMember,
  type RemotePlayerSnapshot,
  type SocialChatMessage,
} from '../game/network';
import type {
  CharacterAppearance,
  CharacterSaveData,
  ClassId,
  DungeonId,
  EconomyState,
  EquipSlot,
  GameSettings,
  GuildData,
  InventoryItem,
  ItemCategory,
  MountId,
  QuestDef,
  QuestMapArea,
  SceneId,
  WorldEventSnapshot,
} from '../game/types';

export type ActivePanel = 'none' | 'inventory' | 'quests' | 'map' | 'classes' | 'progress' | 'social' | 'menu' | 'npc';

interface GameModalsProps {
  panel: ActivePanel;
  npcId: string | null;
  character: CharacterSaveData;
  settings: GameSettings;
  sceneId: SceneId;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  mapMarkers: MapMarker[];
  questMarkers: Record<string, '!' | '?' | 'active' | null>;
  questAreas: QuestMapArea[];
  activeEvent: WorldEventSnapshot | null;
  economy: EconomyState;
  mpConnected: boolean;
  mpStatusLabel: string;
  onlinePlayers: number;
  maxPlayers: number;
  remotePlayers: RemotePlayerSnapshot[];
  partyMembers: PartyMember[];
  pendingInvite: PartyInvite | null;
  liveChat: SocialChatMessage[];
  serverUrl: string;
  onConnectServer: (url: string) => void;
  onDisconnectServer: () => void;
  onSendChat: (channel: 'world' | 'party', text: string) => void;
  onInviteParty: (playerId: string) => void;
  onAcceptPartyInvite: (fromId: string) => void;
  onDeclinePartyInvite: () => void;
  onLeaveParty: () => void;
  onClose: () => void;
  onEquipItem: (item: InventoryItem) => void;
  onUseItem: (itemId: string) => void;
  onSellItem: (uid: string) => void;
  onBuyItem: (itemId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onUpgradeEquipped: (slot: EquipSlot) => void;
  onAppearanceChange: (app: CharacterAppearance) => void;
  onSelectTitle: (titleId: string | null) => void;
  onAcceptQuest: (questId: string) => void;
  onTurnInQuest: (questId: string) => void;
  onTrackQuest: (questId: string) => void;
  onSwitchClass: (classId: ClassId) => void;
  mounted: boolean;
  onUnlockMount: (mountId: MountId) => void;
  onSelectMount: (mountId: MountId) => void;
  onToggleMount: () => void;
  onFastTravel: (zoneId: string) => void;
  onEnterDungeon: (dungeonId: DungeonId) => void;
  onTriggerEvent: () => void;
  onTeleportEvent: () => void;
  onCreateGuild: (name: string, tag: string, emblem: GuildData['emblem'], color: string, motto: string) => void;
  onGuildChat: (text: string) => void;
  onClaimGuildPerk: (perkId: string) => void;
  onPromoteGuildMember: (memberId: string, dir: 'up' | 'down') => void;
  onListMarketItem: (uid: string, price: number) => string | null;
  onBuyMarketListing: (listingId: string) => void;
  onCancelMarketListing: (listingId: string) => void;
  onClaimAchievement: (achId: string) => void;
  onClaimDaily: (dailyId: string) => void;
  onSettingsChange: (s: GameSettings) => void;
  onSaveNow: () => void;
  onExportSave: () => void;
  onImportSave: (raw: string) => void;
  onReturnToMenu: () => void;
}

const SLOT_LABELS: Record<EquipSlot, string> = {
  helmet: 'Helmet',
  chest: 'Chest',
  gloves: 'Gloves',
  boots: 'Boots',
  mainHand: 'Main Hand',
  offHand: 'Off Hand',
  accessory: 'Accessory',
};

const SLOT_ORDER: EquipSlot[] = ['helmet', 'chest', 'gloves', 'boots', 'mainHand', 'offHand', 'accessory'];
const TRANSMOG_STYLES = ['none', 'sword', 'greatsword', 'dagger', 'staff', 'halberd', 'bow', 'axe'];

function itemQtyOf(char: CharacterSaveData, itemId: string): number {
  return char.inventory.filter((i) => i.itemId === itemId).reduce((s, i) => s + i.qty, 0);
}

export function GameModals(props: GameModalsProps) {
  const { panel, npcId, character, settings, onClose } = props;
  const [invTab, setInvTab] = useState<'gear' | 'cosmetics'>('gear');
  const [invFilter, setInvFilter] = useState<'all' | ItemCategory>('all');
  const [invSort, setInvSort] = useState<'rarity' | 'name' | 'value'>('rarity');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [questTab, setQuestTab] = useState<'main' | 'side' | 'repeatable' | 'hidden' | 'lore'>('main');
  const [npcTab, setNpcTab] = useState<'talk' | 'shop' | 'craft'>('talk');
  const [craftFilter, setCraftFilter] = useState<'all' | 'weapon' | 'armor' | 'alchemy'>('all');
  const [classTab, setClassTab] = useState<'classes' | 'mounts' | 'achievements' | 'daily'>('classes');
  const [socialTab, setSocialTab] = useState<'guild' | 'market' | 'trade' | 'party'>('guild');
  const [guildName, setGuildName] = useState('');
  const [guildTag, setGuildTag] = useState('');
  const [guildEmblem, setGuildEmblem] = useState<GuildData['emblem']>('shield');
  const [guildColor, setGuildColor] = useState('#e6be63');
  const [guildMotto, setGuildMotto] = useState('');
  const [guildChatInput, setGuildChatInput] = useState('');
  const [marketSelUid, setMarketSelUid] = useState('');
  const [marketPrice, setMarketPrice] = useState('50');
  const [marketError, setMarketError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatChannel, setChatChannel] = useState<'world' | 'party'>('world');
  const [serverInput, setServerInput] = useState(props.serverUrl);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNpcTab('talk');
  }, [npcId]);

  useEffect(() => {
    setServerInput(props.serverUrl);
  }, [props.serverUrl]);

  useEffect(() => {
    if (panel === 'map' && mapCanvasRef.current) {
      drawWorldOrMinimap(
        mapCanvasRef.current,
        props.sceneId,
        props.playerX,
        props.playerZ,
        props.playerYaw,
        character.discoveredZones,
        props.mapMarkers,
        true,
        props.questMarkers,
        props.questAreas
      );
    }
  }, [
    panel,
    props.sceneId,
    props.playerX,
    props.playerZ,
    props.playerYaw,
    character.discoveredZones,
    props.mapMarkers,
    props.questMarkers,
    props.questAreas,
  ]);

  if (panel === 'none') return null;

  const stats = computeCharacterStats(character);

  const rarityRank: Record<string, number> = { legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1 };
  const filteredInv = character.inventory
    .filter((i) => invFilter === 'all' || ITEMS[i.itemId]?.category === invFilter)
    .sort((a, b) => {
      const da = ITEMS[a.itemId];
      const db = ITEMS[b.itemId];
      if (!da || !db) return 0;
      if (invSort === 'rarity') return (rarityRank[db.rarity] ?? 0) - (rarityRank[da.rarity] ?? 0);
      if (invSort === 'value') return db.value - da.value;
      return da.name.localeCompare(db.name);
    });

  const renderStatDiff = (candidate: InventoryItem) => {
    const def = ITEMS[candidate.itemId];
    if (!def?.slot) return null;
    const eq = character.equipped[def.slot];
    const eqDef = eq ? ITEMS[eq.itemId] : undefined;
    const cSt = computeItemStats(def, candidate.upgradeLevel);
    const eSt = eqDef ? computeItemStats(eqDef, eq?.upgradeLevel ?? 0) : { hp: 0, mp: 0, atk: 0, def: 0, crit: 0, speed: 0 };
    const rows: { label: string; val: number; diff: number }[] = [
      { label: 'ATK', val: cSt.atk, diff: cSt.atk - eSt.atk },
      { label: 'DEF', val: cSt.def, diff: cSt.def - eSt.def },
      { label: 'HP', val: cSt.hp, diff: cSt.hp - eSt.hp },
      { label: 'MP', val: cSt.mp, diff: cSt.mp - eSt.mp },
      { label: 'CRIT', val: cSt.crit, diff: cSt.crit - eSt.crit },
    ].filter((r) => r.val > 0 || r.diff !== 0);

    return (
      <div className="mt-2 space-y-1 text-xs tabular-nums">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between">
            <span className="text-[#bfb195]">{r.label}</span>
            <span>
              <span className="text-[#fff1cf] font-semibold">+{r.val}</span>
              {r.diff !== 0 && (
                <span className={`ml-1.5 text-[11px] ${r.diff > 0 ? 'text-[#65e8a3]' : 'text-[#ff786b]'}`}>
                  ({r.diff > 0 ? `+${r.diff}` : r.diff})
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
    );
  };

  const modalShell = (title: string, children: React.ReactNode, widthClass = 'max-w-4xl') => (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/62 p-3 md:p-6">
      <div
        className={`flex max-h-[88vh] w-full ${widthClass} flex-col overflow-hidden rounded-xl border border-[#c8a252]/70 bg-[#17120d]/96 shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-[#c8a252]/25 px-5 py-3.5">
          <h2 className="font-display text-xl font-bold text-[#fff0ca]">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-[#d8c9a8] hover:bg-[#2a2016] transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="rpg-scroll flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );

  // ---- INVENTORY, SET BONUSES & COSMETICS ----
  if (panel === 'inventory') {
    const selDef = selectedItem ? ITEMS[selectedItem.itemId] : undefined;
    const app = character.appearance;
    return modalShell(
      'Character, Gear & Cosmetics',
      <div className="space-y-4">
        <div className="flex gap-1.5 border-b border-[#c8a252]/20 pb-3">
          <button
            onClick={() => setInvTab('gear')}
            className={`flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold ${
              invTab === 'gear' ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#d6c8ad]'
            }`}
          >
            <Shield className="h-3.5 w-3.5" /> Gear & Bag
          </button>
          <button
            onClick={() => setInvTab('cosmetics')}
            className={`flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold ${
              invTab === 'cosmetics' ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#d6c8ad]'
            }`}
          >
            <Palette className="h-3.5 w-3.5" /> Cosmetics & Titles
          </button>
        </div>

        {invTab === 'cosmetics' ? (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-4 rounded-lg border border-[#c8a252]/28 bg-[#1f1811] p-4">
              <div>
                <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Armor Dye</div>
                <div className="flex flex-wrap items-center gap-2">
                  {ARMOR_DYES.map((d) =>
                    d.hex === null ? (
                      <button
                        key={d.name}
                        title={d.name}
                        onClick={() => props.onAppearanceChange({ ...app, armorDye: null })}
                        className={`rounded border px-2.5 py-1 text-[11px] ${
                          !app.armorDye ? 'border-[#ffd973] bg-[#2e2316] text-[#fff1cf]' : 'border-[#c8a252]/30 text-[#b8aa8d]'
                        }`}
                      >
                        {d.name}
                      </button>
                    ) : (
                      <button
                        key={d.name}
                        title={d.name}
                        onClick={() => props.onAppearanceChange({ ...app, armorDye: d.hex })}
                        style={{ backgroundColor: d.hex }}
                        className={`h-6 w-6 rounded border-2 ${
                          app.armorDye === d.hex ? 'border-[#ffd973] scale-110' : 'border-[#33281d]'
                        }`}
                      />
                    )
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[#e6cb86]">Cape Color</span>
                  <label className="flex items-center gap-1.5 text-[11px] text-[#d6c8ad] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={app.showCape !== false}
                      onChange={(e) => props.onAppearanceChange({ ...app, showCape: e.target.checked })}
                      className="accent-[#d9a645]"
                    />
                    Show Cape
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {CAPE_COLORS.map((cc) =>
                    cc.hex === null ? (
                      <button
                        key={cc.name}
                        title={cc.name}
                        onClick={() => props.onAppearanceChange({ ...app, capeColor: null })}
                        className={`rounded border px-2.5 py-1 text-[11px] ${
                          !app.capeColor ? 'border-[#ffd973] bg-[#2e2316] text-[#fff1cf]' : 'border-[#c8a252]/30 text-[#b8aa8d]'
                        }`}
                      >
                        {cc.name}
                      </button>
                    ) : (
                      <button
                        key={cc.name}
                        title={cc.name}
                        onClick={() => props.onAppearanceChange({ ...app, capeColor: cc.hex })}
                        style={{ backgroundColor: cc.hex }}
                        className={`h-6 w-6 rounded border-2 ${
                          app.capeColor === cc.hex ? 'border-[#ffd973] scale-110' : 'border-[#33281d]'
                        }`}
                      />
                    )
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#e6dac0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(app.hideHelmet)}
                  onChange={(e) => props.onAppearanceChange({ ...app, hideHelmet: e.target.checked })}
                  className="accent-[#d9a645]"
                />
                Hide Helmet (show hair & expression)
              </label>

              <div>
                <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Hairstyle</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {HAIR_STYLE_NAMES.map((label, idx) => (
                    <button
                      key={label}
                      onClick={() => props.onAppearanceChange({ ...app, hairStyle: idx })}
                      className={`rounded border px-2 py-1 text-[11px] truncate ${
                        app.hairStyle === idx
                          ? 'border-[#ffd973] bg-[#2e2316] text-[#fff1cf]'
                          : 'border-[#c8a252]/25 bg-[#19130d] text-[#c7b99d]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Hair Color</div>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((hc) => (
                    <button
                      key={hc}
                      onClick={() => props.onAppearanceChange({ ...app, hairColor: hc })}
                      style={{ backgroundColor: hc }}
                      className={`h-6 w-6 rounded border-2 ${
                        app.hairColor === hc ? 'border-[#ffd973] scale-110' : 'border-[#33281d]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Weapon Transmog</div>
                <div className="flex flex-wrap gap-1.5">
                  {TRANSMOG_STYLES.map((st) => {
                    const active = (app.weaponTransmog ?? 'none') === st;
                    return (
                      <button
                        key={st}
                        onClick={() => props.onAppearanceChange({ ...app, weaponTransmog: st === 'none' ? null : st })}
                        className={`rounded border px-2.5 py-1 text-[11px] capitalize ${
                          active
                            ? 'border-[#ffd973] bg-[#2e2316] text-[#fff1cf]'
                            : 'border-[#c8a252]/25 bg-[#19130d] text-[#c7b99d]'
                        }`}
                      >
                        {st === 'none' ? 'Default' : st}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-[#c8a252]/28 bg-[#1f1811] p-4">
              <div className="text-xs font-semibold text-[#e6cb86] mb-1">Character Titles</div>
              <button
                onClick={() => props.onSelectTitle(null)}
                className={`w-full rounded border px-3 py-2 text-left text-xs ${
                  !character.activeTitleId
                    ? 'border-[#ffd973] bg-[#2e2316] text-[#fff1cf]'
                    : 'border-[#c8a252]/20 bg-[#19130d] text-[#b8aa8d]'
                }`}
              >
                No Title Equipped
              </button>
              <div className="space-y-1.5 max-h-[320px] overflow-y-auto rpg-scroll pr-1">
                {TITLES.map((t) => {
                  const unlocked = character.unlockedTitles.includes(t.id);
                  const active = character.activeTitleId === t.id;
                  return (
                    <button
                      key={t.id}
                      disabled={!unlocked}
                      onClick={() => props.onSelectTitle(t.id)}
                      className={`w-full rounded border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#ffd973] bg-[#2e2316]'
                          : unlocked
                            ? 'border-[#c8a252]/30 bg-[#19130d] hover:border-[#e6be63]'
                            : 'border-[#c8a252]/12 bg-[#14100c] opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold" style={{ color: unlocked ? t.color : '#8b806d' }}>
                          «{t.label}»
                        </span>
                        <span className="text-[10px] text-[#9e9177]">
                          {active ? 'Equipped' : unlocked ? 'Use' : 'Locked'}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#a6987e]">{t.unlockHint}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
      <div className="grid gap-5 md:grid-cols-[270px_1fr]">
        {/* Equipped Slots + Stats + Active Set Bonuses */}
        <div className="space-y-3">
          <div className="rounded-lg border border-[#c8a252]/30 bg-[#1f1811] p-3">
            <div className="font-display text-sm font-semibold text-[#f2d68f]">{character.name}</div>
            <div className="text-xs text-[#b8aa8d] mb-2">
              Lv {character.level} {CLASSES[character.classId].name} · {character.gold} Gold
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#bfb195]">HP</span>
                <span>{stats.maxHp}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#bfb195]">MP</span>
                <span>{stats.maxMp}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#bfb195]">ATK</span>
                <span>{stats.atk}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#bfb195]">DEF</span>
                <span>{stats.def}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#bfb195]">CRIT</span>
                <span>{stats.crit}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#bfb195]">SPD</span>
                <span>{stats.speed}</span>
              </div>
            </div>
            {stats.activeSets.length > 0 && (
              <div className="mt-2.5 border-t border-[#c8a252]/20 pt-2 space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#e6cb86]">Set Bonuses</div>
                {stats.activeSets.map((s) => (
                  <div key={s.id} className="text-[11px] text-[#7ae8a8]">
                    {s.name} ({s.count}/4): <span className="text-[#d6f5e3]">{s.bonusText}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            {SLOT_ORDER.map((slot) => {
              const eq = character.equipped[slot];
              const def = eq ? ITEMS[eq.itemId] : undefined;
              const upgradeCost = eq ? 45 + eq.upgradeLevel * 55 : 0;
              return (
                <div
                  key={slot}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#c8a252]/25 bg-[#211912] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] text-[#9e9177]">{SLOT_LABELS[slot]}</div>
                    <div
                      className="text-xs font-semibold truncate"
                      style={{ color: def ? RARITY_COLORS[def.rarity] : '#786c57' }}
                    >
                      {def ? `${def.name}${eq && eq.upgradeLevel > 0 ? ` +${eq.upgradeLevel}` : ''}` : 'Empty'}
                    </div>
                  </div>
                  {eq && eq.upgradeLevel < 5 && (
                    <button
                      onClick={() => props.onUpgradeEquipped(slot)}
                      title={`Upgrade for ${upgradeCost}g & 1 Iron Ore`}
                      className="shrink-0 rounded border border-[#c8a252]/40 px-2 py-0.5 text-[10px] text-[#f0d58c] hover:bg-[#33271a]"
                    >
                      +{eq.upgradeLevel + 1} ({upgradeCost}g)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Inventory Grid + Tooltip */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {(['all', 'weapon', 'armor', 'accessory', 'consumable', 'material'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setInvFilter(cat)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    invFilter === cat
                      ? 'bg-[#c89636] text-[#1a130a]'
                      : 'bg-[#241c14] text-[#c7b99d] hover:text-[#fff1cf]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <select
              value={invSort}
              onChange={(e) => setInvSort(e.target.value as 'rarity' | 'name' | 'value')}
              className="rounded-md border border-[#c8a252]/35 bg-[#120e0a] px-2 py-1 text-xs text-[#e6dac0]"
            >
              <option value="rarity">Sort: Rarity</option>
              <option value="value">Sort: Value</option>
              <option value="name">Sort: Name</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[300px] overflow-y-auto rpg-scroll pr-1">
            {filteredInv.map((item) => {
              const def = ITEMS[item.itemId];
              if (!def) return null;
              const active = selectedItem?.uid === item.uid;
              return (
                <button
                  key={item.uid}
                  onClick={() => setSelectedItem(item)}
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    active ? 'border-[#ffd973] bg-[#302418]' : 'border-[#c8a252]/25 bg-[#1f1811] hover:border-[#c8a252]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span
                      className="h-3 w-3 rounded-sm shrink-0 mt-0.5 border border-black/40"
                      style={{ backgroundColor: def.color }}
                    />
                    {item.qty > 1 && <span className="text-[10px] font-bold text-[#e6cb86] tabular-nums">×{item.qty}</span>}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold truncate" style={{ color: RARITY_COLORS[def.rarity] }}>
                    {def.name}
                    {item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : ''}
                  </div>
                  <div className="text-[10px] text-[#a6987e] capitalize">{RARITY_LABELS[def.rarity]} · {def.category}</div>
                </button>
              );
            })}
            {filteredInv.length === 0 && (
              <div className="col-span-full py-10 text-center text-xs text-[#a6987e]">No items in this category.</div>
            )}
          </div>

          {selectedItem && selDef && (
            <div className="rounded-lg border border-[#c8a252]/45 bg-[#211912] p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-display text-sm font-bold" style={{ color: RARITY_COLORS[selDef.rarity] }}>
                    {selDef.name}
                    {selectedItem.upgradeLevel > 0 ? ` +${selectedItem.upgradeLevel}` : ''}
                  </div>
                  <div className="text-[11px] text-[#b8aa8d]">
                    {RARITY_LABELS[selDef.rarity]} {selDef.slot ? SLOT_LABELS[selDef.slot] : selDef.category} · Sell value{' '}
                    {Math.round(selDef.value * 0.4)}g
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {selDef.slot && (
                    <button
                      onClick={() => {
                        props.onEquipItem(selectedItem);
                        setSelectedItem(null);
                      }}
                      className="rounded-md bg-[#c89636] px-3 py-1.5 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                    >
                      Equip
                    </button>
                  )}
                  {selDef.category === 'consumable' && (
                    <button
                      onClick={() => {
                        props.onUseItem(selDef.id);
                        if (selectedItem.qty <= 1) setSelectedItem(null);
                      }}
                      className="rounded-md bg-[#3c8c5e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#49a36f]"
                    >
                      Use
                    </button>
                  )}
                  <button
                    onClick={() => {
                      props.onSellItem(selectedItem.uid);
                      if (selectedItem.qty <= 1) setSelectedItem(null);
                    }}
                    className="rounded-md border border-[#8f3f38] px-3 py-1.5 text-xs text-[#f09990] hover:bg-[#3d1c19]"
                  >
                    Sell
                  </button>
                </div>
              </div>
              <p className="mt-1.5 text-xs text-[#d6c8ad]">{selDef.description}</p>
              {renderStatDiff(selectedItem)}
            </div>
          )}
        </div>
      </div>
        )}
      </div>
    );
  }

  // ---- WORLD MAP & DUNGEONS ----
  if (panel === 'map') {
    return modalShell(
      props.sceneId !== 'overworld' ? `${DUNGEONS[props.sceneId].name} Map` : 'World Map of Valenreach',
      <div className="grid gap-5 md:grid-cols-[1fr_270px]">
        <div className="overflow-hidden rounded-lg border border-[#c8a252]/55 bg-[#120e0a]">
          <canvas ref={mapCanvasRef} width={560} height={460} className="block h-auto w-full" />
        </div>
        <div className="space-y-3 max-h-[460px] overflow-y-auto rpg-scroll pr-1">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#e6cb86]">
              Regions ({character.discoveredZones.length}/{ZONES.length})
            </div>
            {ZONES.map((z) => {
              const known = character.discoveredZones.includes(z.id);
              return (
                <div
                  key={z.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] px-3 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#f5e6c4] truncate">{known ? z.name : 'Undiscovered'}</div>
                    <div className="text-[10px] text-[#a6987e]">{z.levelRange}</div>
                  </div>
                  {known && z.waypoint && (
                    <button
                      onClick={() => {
                        props.onFastTravel(z.id);
                        onClose();
                      }}
                      className="rounded border border-[#c8a252]/45 bg-[#2e2316] px-2 py-0.5 text-[10px] font-semibold text-[#f2d68f] hover:bg-[#3f301e] shrink-0"
                    >
                      Travel
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5 border-t border-[#c8a252]/20 pt-2.5">
            <div className="text-xs font-semibold text-[#e6cb86]">Dungeons (3)</div>
            {(Object.keys(DUNGEONS) as DungeonId[]).map((did) => {
              const d = DUNGEONS[did];
              return (
                <div
                  key={did}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate" style={{ color: d.accentHex }}>
                      {d.name}
                    </div>
                    <div className="text-[10px] text-[#a6987e]">
                      {d.levelRange} · {d.bossName.split(',')[0]}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      props.onEnterDungeon(did);
                      onClose();
                    }}
                    className="rounded border border-[#c8a252]/45 bg-[#2e2316] px-2.5 py-1 text-[10px] font-semibold text-[#fff0ca] hover:bg-[#3f301e] shrink-0"
                  >
                    Enter
                  </button>
                </div>
              );
            })}
          </div>
          <div className="space-y-1.5 border-t border-[#c8a252]/20 pt-2.5">
            <div className="text-xs font-semibold text-[#e6cb86]">Live World Event</div>
            {props.activeEvent ? (
              <div className="rounded-lg border border-[#ff8668]/45 bg-[#2a1712] p-2.5 space-y-1.5">
                <div className="text-xs font-bold text-[#ffd2c4]">{props.activeEvent.title}</div>
                <div className="text-[10px] text-[#e6bfb3] tabular-nums">
                  {props.activeEvent.regionName} · {props.activeEvent.progress}/{props.activeEvent.goal} ·{' '}
                  {Math.max(0, Math.ceil(props.activeEvent.timeLeft))}s left
                </div>
                <button
                  onClick={() => {
                    props.onTeleportEvent();
                    onClose();
                  }}
                  className="w-full rounded bg-[#d96144] py-1 text-[11px] font-bold text-white hover:bg-[#eb7557]"
                >
                  Jump to Event
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  props.onTriggerEvent();
                }}
                className="w-full rounded-md border border-[#e6be63]/45 bg-[#2b2115] py-1.5 text-[11px] font-semibold text-[#ffe3a1] hover:bg-[#3a2c1c]"
              >
                Trigger Live World Event
              </button>
            )}
          </div>
          <div className="space-y-1 text-[10px] text-[#b8aa8d] border-t border-[#c8a252]/20 pt-2">
            <div><span className="text-[#ffd86b] font-semibold">Gold dashed ring:</span> Quest objective area</div>
            <div><span className="text-[#ff8a6b] font-semibold">Coral dashed ring:</span> Active world event</div>
            <div><span className="text-[#65e8a3] font-semibold">?</span> Turn-in · <span className="text-[#ffd86b] font-semibold">!</span> Available quest</div>
          </div>
        </div>
      </div>
    );
  }

  // ---- QUEST LOG & LORE JOURNAL ----
  if (panel === 'quests') {
    const list = questTab === 'lore' ? [] : QUESTS.filter((q) => q.kind === questTab);
    return modalShell(
      'Quest & Lore Journal',
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {(['main', 'side', 'repeatable', 'hidden', 'lore'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setQuestTab(t)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                questTab === t ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#cbbca0]'
              }`}
            >
              {t === 'lore' ? `Lore (${character.collectedLore.length}/${LORE_MONUMENTS.length})` : `${t} Quests`}
            </button>
          ))}
        </div>
        {questTab === 'lore' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {LORE_MONUMENTS.map((l) => {
              const found = character.collectedLore.includes(l.id);
              return (
                <div
                  key={l.id}
                  className={`rounded-lg border p-3.5 ${
                    found ? 'border-[#e6be63]/45 bg-[#211a11]' : 'border-[#c8a252]/18 bg-[#18130e] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#ffe6a1]">
                      {found ? l.title : 'Undiscovered Monument'}
                    </span>
                    <span className="text-[10px] text-[#a6987e]">{l.region}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#d6c8ad]">
                    {found ? l.excerpt : 'Seek the glowing cyan-gold Lore Monument in this region to unlock its chronicle.'}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
        <div className="space-y-3">
          {list.map((q) => {
            const st = character.quests[q.id];
            const giver = NPCS.find((n) => n.id === q.giverId);
            const tracked = character.trackedQuestId === q.id;
            return (
              <div
                key={q.id}
                className="rounded-lg border border-[#c8a252]/30 bg-[#1f1811] p-4 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-base font-semibold text-[#fff0ca]">{q.title}</div>
                    <div className="text-[11px] text-[#b8aa8d]">
                      From {giver?.name ?? 'Oakhaven'} · Level {q.levelReq}+ · Reward {q.reward.xp} XP, {q.reward.gold}g
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {st?.status === 'completed' && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-[#65e8a3]">
                        <Check className="h-3.5 w-3.5" /> Done
                      </span>
                    )}
                    {st && st.status !== 'completed' && (
                      <button
                        onClick={() => props.onTrackQuest(q.id)}
                        className={`rounded px-3 py-1 text-xs font-semibold ${
                          tracked ? 'bg-[#c89636] text-[#1a130a]' : 'border border-[#c8a252]/40 text-[#e6d29f]'
                        }`}
                      >
                        {tracked ? 'Tracking' : 'Track'}
                      </button>
                    )}
                    {!st && <span className="text-xs text-[#9e9177]">Visit {giver?.name}</span>}
                  </div>
                </div>
                <p className="text-xs text-[#d6c8ad]">{q.summary}</p>
                {st && (
                  <div className="space-y-1 border-t border-[#c8a252]/15 pt-2 text-xs tabular-nums">
                    {q.objectives.map((o) => {
                      const val = st.progress[o.id] ?? 0;
                      return (
                        <div key={o.id} className="flex justify-between">
                          <span className={val >= o.required ? 'text-[#65e8a3]' : 'text-[#e6dac0]'}>{o.label}</span>
                          <span>
                            {Math.min(val, o.required)}/{o.required}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </div>,
      'max-w-3xl'
    );
  }

  // ---- CLASSES, ACHIEVEMENTS & DAILY CHALLENGES ----
  if (panel === 'classes' || panel === 'progress') {
    const metricValue = (m: string) => {
      if (m === 'kills') return character.kills;
      if (m === 'bosses') return character.bossKills;
      if (m === 'zones') return character.discoveredZones.length;
      if (m === 'level') return character.level;
      if (m === 'crafts') return character.crafts;
      if (m === 'goldEarned') return character.goldEarned;
      if (m === 'gather') return character.gatheredCount;
      if (m === 'lore') return character.collectedLore.length;
      if (m === 'quests') return Object.values(character.quests).reduce((s, q) => s + q.completedCount, 0);
      return 0;
    };

    return modalShell(
      'Classes & Progression',
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'classes' as const, label: 'Classes' },
            { id: 'mounts' as const, label: `Mounts (Lv.${MOUNT_UNLOCK_LEVEL})` },
            { id: 'achievements' as const, label: 'Achievements' },
            { id: 'daily' as const, label: 'Daily Challenges' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setClassTab(t.id)}
              className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                classTab === t.id ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#cbbca0]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {classTab === 'classes' && (
          <div className="grid gap-3 md:grid-cols-2">
            {(Object.keys(CLASSES) as ClassId[]).map((cid) => {
              const c = CLASSES[cid];
              const unlocked = character.unlockedClasses.includes(cid);
              const active = character.classId === cid;
              const prog = character.classProgress[cid] ?? { rank: 1, xp: 0 };
              const nextXp = classXpForRank(prog.rank);
              return (
                <div
                  key={cid}
                  className={`rounded-lg border p-4 ${
                    active ? 'border-[#f0c766] bg-[#2a2016]' : 'border-[#c8a252]/28 bg-[#1f1811]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display text-base font-bold text-[#fff1cf]">{c.name}</div>
                      <div className="text-[11px]" style={{ color: c.accent }}>
                        {c.role} · Rank {prog.rank}
                      </div>
                    </div>
                    {active ? (
                      <span className="text-xs font-semibold text-[#65e8a3]">Equipped</span>
                    ) : unlocked ? (
                      <button
                        onClick={() => props.onSwitchClass(cid)}
                        className="rounded-md bg-[#c89636] px-3 py-1 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                      >
                        Switch
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#9e9177]">Locked</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-[#cbbca0]">{c.tagline}</p>
                  <div className="mt-1.5 rounded border border-[#c8a252]/18 bg-[#17120d] px-2.5 py-1 text-[11px] text-[#e6d5a8]">
                    <span className="font-semibold text-[#f5c75d]">Passive · {c.passive.name}:</span> {c.passive.description}
                  </div>
                  {unlocked ? (
                    <div className="mt-2">
                      <div className="flex justify-between text-[10px] text-[#b8aa8d] tabular-nums">
                        <span>Class XP</span>
                        <span>
                          {prog.xp} / {nextXp}
                        </span>
                      </div>
                      <div className="mt-0.5 h-1.5 overflow-hidden rounded-sm bg-black/55">
                        <div
                          className="h-full"
                          style={{ width: `${Math.min(100, (prog.xp / nextXp) * 100)}%`, backgroundColor: c.color }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-[11px] text-[#e6c478]">{c.unlockHint}</div>
                  )}
                  <div className="mt-3 space-y-1 border-t border-[#c8a252]/15 pt-2 text-[11px]">
                    {c.abilities.map((a) => (
                      <div key={a.id} className="flex justify-between text-[#d6c8ad]">
                        <span>
                          [{a.key}] {a.name}
                        </span>
                        <span className="text-[#a6987e]">Rank {a.unlockRank}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {classTab === 'mounts' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#c8a252]/35 bg-[#1f1811] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Footprints className="h-4 w-4 text-[#f5c75d]" />
                  <div>
                    <div className="font-display text-sm font-bold text-[#fff1cf]">Valenreach Stables</div>
                    <div className="text-[11px] text-[#b8aa8d]">
                      {character.level >= MOUNT_UNLOCK_LEVEL
                        ? `Unlocked · Press Z outdoors to mount or dismount · ${character.gold}g available`
                        : `Reach Level ${MOUNT_UNLOCK_LEVEL} to unlock your Oakhaven Charger and stable mounts.`}
                    </div>
                  </div>
                </div>
                {character.level >= MOUNT_UNLOCK_LEVEL && props.sceneId === 'overworld' && (
                  <button
                    onClick={() => {
                      props.onToggleMount();
                      onClose();
                    }}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      props.mounted
                        ? 'border border-[#e6be63] bg-[#2e2316] text-[#ffe599] hover:bg-[#3f301e]'
                        : 'bg-[#c89636] text-[#17110a] hover:bg-[#e0b252]'
                    }`}
                  >
                    {props.mounted ? 'Dismount (Z)' : 'Ride Now (Z)'}
                  </button>
                )}
              </div>
              {character.level < MOUNT_UNLOCK_LEVEL ? (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-[#d6c396] tabular-nums">
                    <span>Riding Unlock Progress</span>
                    <span>
                      Level {character.level} / {MOUNT_UNLOCK_LEVEL}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-sm bg-black/55">
                    <div
                      className="h-full bg-[#d9a645]"
                      style={{ width: `${Math.min(100, (character.level / MOUNT_UNLOCK_LEVEL) * 100)}%` }}
                    />
                  </div>
                </div>
              ) : props.sceneId !== 'overworld' ? (
                <div className="text-[11px] text-[#f0c766]">Return to the overworld to summon a mount.</div>
              ) : null}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {MOUNT_ORDER.map((mid) => {
                const m = MOUNTS[mid];
                const unlocked = character.unlockedMounts.includes(mid);
                const selected = character.activeMountId === mid;
                const meetsLevel = character.level >= m.levelReq;
                const canAfford = character.gold >= m.costGold;
                const speedBonus = Math.round((m.speedMult - 1) * 100);
                return (
                  <div
                    key={mid}
                    className={`rounded-lg border p-4 flex flex-col justify-between gap-3 ${
                      selected
                        ? 'border-[#f0c766] bg-[#2a2016]'
                        : 'border-[#c8a252]/28 bg-[#1f1811]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-8 w-8 shrink-0 rounded-lg border-2 flex items-center justify-center shadow"
                            style={{ backgroundColor: m.bodyColor, borderColor: m.accentColor }}
                          >
                            <Footprints className="h-4 w-4 text-[#fff7e0]" />
                          </span>
                          <div className="min-w-0">
                            <div
                              className="font-display text-sm font-bold truncate"
                              style={{ color: RARITY_COLORS[m.rarity] }}
                            >
                              {m.name}
                            </div>
                            <div className="text-[10px] text-[#b8aa8d] capitalize tabular-nums">
                              {RARITY_LABELS[m.rarity]} · +{speedBonus}% Speed
                            </div>
                          </div>
                        </div>
                        {!meetsLevel && (
                          <span className="flex items-center gap-1 rounded border border-[#5c5140] bg-[#16120e] px-2 py-0.5 text-[10px] text-[#9e9177] shrink-0">
                            <Lock className="h-3 w-3" /> Lv.{m.levelReq}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#cbbca0]">{m.tagline}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#c8a252]/15 pt-2.5">
                      <span className="text-[10px] text-[#a6987e]">{m.unlockHint}</span>
                      {unlocked ? (
                        selected ? (
                          <span className="text-xs font-semibold text-[#65e8a3]">Active</span>
                        ) : (
                          <button
                            onClick={() => props.onSelectMount(mid)}
                            className="rounded-md bg-[#c89636] px-3 py-1 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                          >
                            Equip
                          </button>
                        )
                      ) : meetsLevel ? (
                        <button
                          disabled={!canAfford}
                          onClick={() => props.onUnlockMount(mid)}
                          className="rounded-md bg-[#c89636] px-3 py-1 text-xs font-bold text-[#17110a] hover:bg-[#e0b252] disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
                        >
                          {m.costGold > 0 ? `Buy ${m.costGold}g` : 'Claim Free'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#8f8068]">Locked</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {classTab === 'achievements' && (
          <div className="space-y-2.5">
            {ACHIEVEMENTS.map((a) => {
              const cur = metricValue(a.metric);
              const claimed = character.claimedAchievements.includes(a.id);
              const ready = cur >= a.goal && !claimed;
              return (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] px-4 py-3"
                >
                  <div>
                    <div className="font-display text-sm font-semibold text-[#fff1cf]">{a.title}</div>
                    <div className="text-xs text-[#b8aa8d]">{a.description}</div>
                    <div className="mt-1 text-[11px] text-[#d6c396] tabular-nums">
                      Progress: {Math.min(cur, a.goal)}/{a.goal} · Reward: {a.rewardXp} XP, {a.rewardGold}g
                    </div>
                  </div>
                  {claimed ? (
                    <span className="text-xs font-semibold text-[#65e8a3]">Claimed</span>
                  ) : ready ? (
                    <button
                      onClick={() => props.onClaimAchievement(a.id)}
                      className="rounded-md bg-[#c89636] px-4 py-1.5 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                    >
                      Claim
                    </button>
                  ) : (
                    <span className="text-xs text-[#9e9177] tabular-nums">{Math.min(100, Math.round((cur / a.goal) * 100))}%</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {classTab === 'daily' && (
          <div className="space-y-2.5">
            {DAILY_CHALLENGES.map((d) => {
              const cur = character.dailyProgress[d.metric] ?? 0;
              const claimed = character.dailyClaimed.includes(d.id);
              const ready = cur >= d.goal && !claimed;
              return (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] px-4 py-3"
                >
                  <div>
                    <div className="font-display text-sm font-semibold text-[#fff1cf]">{d.title}</div>
                    <div className="text-xs text-[#b8aa8d] tabular-nums">
                      {Math.min(cur, d.goal)}/{d.goal} · Reward: {d.rewardXp} XP, {d.rewardGold}g
                      {d.rewardItemId ? ` + ${ITEMS[d.rewardItemId]?.name}` : ''}
                    </div>
                  </div>
                  {claimed ? (
                    <span className="text-xs font-semibold text-[#65e8a3]">Claimed</span>
                  ) : ready ? (
                    <button
                      onClick={() => props.onClaimDaily(d.id)}
                      className="rounded-md bg-[#c89636] px-4 py-1.5 text-xs font-bold text-[#17110a]"
                    >
                      Claim
                    </button>
                  ) : (
                    <span className="text-xs text-[#9e9177]">In Progress</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ---- NPC DIALOGUE, SHOP & BLACKSMITH ----
  if (panel === 'npc' && npcId) {
    const npc = NPCS.find((n) => n.id === npcId);
    if (!npc) return null;

    const npcQuests: QuestDef[] = QUESTS.filter((q) => {
      const st = character.quests[q.id];
      const prereqOk = !q.prereqQuestId || character.quests[q.prereqQuestId]?.status === 'completed';
      if (st?.status === 'ready' && q.turnInId === npc.id) return true;
      if (st?.status === 'active' && (q.giverId === npc.id || q.turnInId === npc.id)) return true;
      if (!st && q.giverId === npc.id && prereqOk) return true;
      if (st?.status === 'completed' && q.kind === 'repeatable' && q.giverId === npc.id) return true;
      return false;
    });

    return modalShell(
      `${npc.name} — ${npc.title}`,
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5 border-b border-[#c8a252]/20 pb-3">
          <button
            onClick={() => setNpcTab('talk')}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold ${
              npcTab === 'talk' ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#d6c8ad]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Dialogue & Quests
          </button>
          {npc.shopItemIds && (
            <button
              onClick={() => setNpcTab('shop')}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold ${
                npcTab === 'shop' ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#d6c8ad]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" /> Shop ({character.gold}g)
            </button>
          )}
          {npc.canCraft && (
            <button
              onClick={() => setNpcTab('craft')}
              className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold ${
                npcTab === 'craft' ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#d6c8ad]'
              }`}
            >
              <Hammer className="h-3.5 w-3.5" /> Blacksmith Forge
            </button>
          )}
        </div>

        {npcTab === 'talk' && (
          <div className="space-y-4">
            <p className="rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-4 text-sm leading-relaxed text-[#f0e3c7]">
              “{npc.greeting}”
            </p>
            {npcQuests.map((q) => {
              const st = character.quests[q.id];
              return (
                <div key={q.id} className="rounded-lg border border-[#c8a252]/40 bg-[#231a12] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-semibold text-[#ffe6a1]">{q.title}</span>
                    <span className="text-[11px] uppercase text-[#c7b99d]">{q.kind}</span>
                  </div>
                  <p className="text-xs text-[#e2d4b8]">
                    {st?.status === 'ready'
                      ? q.dialogueComplete
                      : st?.status === 'active'
                        ? q.dialogueActive
                        : q.dialogueStart}
                  </p>
                  <div className="text-[11px] text-[#cbbca0]">
                    Rewards: {q.reward.xp} XP · {q.reward.gold} Gold
                    {q.reward.items?.map((it) => ` · ${ITEMS[it.itemId]?.name} ×${it.qty}`).join('')}
                  </div>
                  <div className="flex justify-end pt-1">
                    {st?.status === 'ready' && q.turnInId === npc.id ? (
                      <button
                        onClick={() => props.onTurnInQuest(q.id)}
                        className="rounded-md bg-[#44a36d] px-4 py-2 text-xs font-bold text-white hover:bg-[#52ba7e]"
                      >
                        Complete Quest
                      </button>
                    ) : !st || (st.status === 'completed' && q.kind === 'repeatable') ? (
                      <button
                        onClick={() => props.onAcceptQuest(q.id)}
                        className="rounded-md bg-[#c89636] px-4 py-2 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                      >
                        Accept Quest
                      </button>
                    ) : (
                      <span className="text-xs text-[#e6cb86]">In Progress</span>
                    )}
                  </div>
                </div>
              );
            })}
            {npc.canSwitchClass && (
              <div className="rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3.5 flex items-center justify-between">
                <div className="text-xs text-[#e2d4b8]">Train or swap between unlocked classes.</div>
                <button
                  onClick={() => props.onAcceptQuest('__open_classes__')}
                  className="rounded-md bg-[#2f5b8a] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3c6ea3]"
                >
                  Open Classes
                </button>
              </div>
            )}
          </div>
        )}

        {npcTab === 'shop' && npc.shopItemIds && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {npc.shopItemIds.map((iid) => {
              const def = ITEMS[iid];
              if (!def) return null;
              const afford = character.gold >= def.value;
              return (
                <div
                  key={iid}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate" style={{ color: RARITY_COLORS[def.rarity] }}>
                      {def.name}
                    </div>
                    <div className="text-[11px] text-[#b8aa8d] truncate">{def.description}</div>
                  </div>
                  <button
                    disabled={!afford}
                    onClick={() => props.onBuyItem(iid)}
                    className="shrink-0 rounded-md bg-[#c89636] px-3 py-1.5 text-xs font-bold text-[#17110a] hover:bg-[#e0b252] disabled:opacity-40 tabular-nums"
                  >
                    {def.value}g
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {npcTab === 'craft' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'weapon', 'armor', 'alchemy'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCraftFilter(cat)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${
                    craftFilter === cat ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#cbbca0]'
                  }`}
                >
                  {cat === 'all' ? 'All Recipes' : cat}
                </button>
              ))}
            </div>
            <div className="space-y-2.5">
              {RECIPES.filter((r) => craftFilter === 'all' || (r.category ?? 'weapon') === craftFilter).map((r) => {
                const res = ITEMS[r.resultItemId];
                if (!res) return null;
                const canCraft =
                  character.gold >= r.goldCost &&
                  r.ingredients.every((ing) => itemQtyOf(character, ing.itemId) >= ing.qty);
                return (
                  <div
                    key={r.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[#c8a252]/28 bg-[#1f1811] p-3.5"
                  >
                    <div>
                      <div className="text-sm font-semibold" style={{ color: RARITY_COLORS[res.rarity] }}>
                        {res.name}
                        {r.qty > 1 ? ` ×${r.qty}` : ''}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#cbbca0] tabular-nums">
                        <span>{r.goldCost} Gold</span>
                        {r.ingredients.map((ing) => {
                          const have = itemQtyOf(character, ing.itemId);
                          return (
                            <span key={ing.itemId} className={have >= ing.qty ? 'text-[#65e8a3]' : 'text-[#ff8a7d]'}>
                              {ITEMS[ing.itemId]?.name} {have}/{ing.qty}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      disabled={!canCraft}
                      onClick={() => props.onCraftRecipe(r.id)}
                      className="shrink-0 rounded-md bg-[#c89636] px-4 py-2 text-xs font-bold text-[#17110a] hover:bg-[#e0b252] disabled:opacity-40"
                    >
                      {r.category === 'alchemy' ? 'Brew' : 'Forge Item'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>,
      'max-w-3xl'
    );
  }

  // ---- GUILD, MARKETPLACE, TRADE & SOCIAL ----
  if (panel === 'social') {
    const guild = props.economy.guild;
    const emblemChoices: { id: GuildData['emblem']; label: string }[] = [
      { id: 'shield', label: 'Shield' },
      { id: 'sword', label: 'Blade' },
      { id: 'crown', label: 'Crown' },
      { id: 'flame', label: 'Flame' },
      { id: 'sun', label: 'Sun' },
      { id: 'skull', label: 'Skull' },
    ];
    const guildColors = ['#e6be63', '#56a6e8', '#e05c4d', '#58c98a', '#9b72e8', '#f08a38'];
    const renderEmblem = (id: GuildData['emblem'], color: string, cls = 'h-5 w-5') => {
      switch (id) {
        case 'sword':
          return <Sword className={cls} style={{ color }} />;
        case 'crown':
          return <Crown className={cls} style={{ color }} />;
        case 'flame':
          return <Flame className={cls} style={{ color }} />;
        case 'sun':
          return <Sun className={cls} style={{ color }} />;
        case 'skull':
          return <Skull className={cls} style={{ color }} />;
        default:
          return <Shield className={cls} style={{ color }} />;
      }
    };

    const sendRealmChat = () => {
      const txt = chatInput.trim();
      if (!txt) return;
      props.onSendChat(chatChannel, txt);
      setChatInput('');
    };

    const submitGuildCreate = () => {
      if (!guildName.trim()) return;
      props.onCreateGuild(guildName, guildTag, guildEmblem, guildColor, guildMotto);
      setGuildName('');
      setGuildTag('');
      setGuildMotto('');
    };

    const sendGuildMsg = () => {
      const txt = guildChatInput.trim();
      if (!txt) return;
      props.onGuildChat(txt);
      setGuildChatInput('');
    };

    const submitListing = () => {
      if (!marketSelUid) {
        setMarketError('Choose an item from your bag.');
        return;
      }
      const err = props.onListMarketItem(marketSelUid, Number(marketPrice));
      if (err) {
        setMarketError(err);
      } else {
        setMarketError(null);
        setMarketSelUid('');
        setMarketPrice('50');
      }
    };

    const rankBadge = (rank: string) =>
      rank === 'Leader'
        ? 'text-[#ffd86b]'
        : rank === 'Officer'
          ? 'text-[#7cc4ff]'
          : rank === 'Veteran'
            ? 'text-[#7ee8a8]'
            : 'text-[#bfb195]';

    return modalShell(
      'Guild, Marketplace & Social',
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5 border-b border-[#c8a252]/20 pb-3">
          {[
            { id: 'guild' as const, label: guild ? `Guild [${guild.tag}]` : 'Guild' },
            { id: 'market' as const, label: 'Marketplace' },
            { id: 'trade' as const, label: 'Trade' },
            { id: 'party' as const, label: 'Party & Chat' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSocialTab(t.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                socialTab === t.id ? 'bg-[#c89636] text-[#1a130a]' : 'bg-[#241c14] text-[#d6c8ad] hover:text-[#fff1cf]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {socialTab === 'guild' && (
          <div className="space-y-4">
            {!guild ? (
              <div className="rounded-lg border border-[#c8a252]/35 bg-[#1f1811] p-4 space-y-3">
                <div className="font-display text-base font-bold text-[#ffe6a1]">Found Your Guild</div>
                <p className="text-xs text-[#b8aa8d]">
                  Create a persistent guild emblem, motto, rank structure, and shared progression ledger. Invites activate automatically when online multiplayer is connected.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs text-[#d6c8ad]">
                    Guild Name
                    <input
                      value={guildName}
                      maxLength={24}
                      onChange={(e) => setGuildName(e.target.value)}
                      placeholder="Dawnbreakers"
                      className="mt-1 w-full rounded border border-[#c8a252]/35 bg-[#100c08] px-3 py-1.5 text-xs text-[#fff1cf] outline-none focus:border-[#ffd973]"
                    />
                  </label>
                  <label className="text-xs text-[#d6c8ad]">
                    Tag (up to 4 letters)
                    <input
                      value={guildTag}
                      maxLength={4}
                      onChange={(e) => setGuildTag(e.target.value.toUpperCase())}
                      placeholder="DAWN"
                      className="mt-1 w-full rounded border border-[#c8a252]/35 bg-[#100c08] px-3 py-1.5 text-xs uppercase text-[#fff1cf] outline-none focus:border-[#ffd973]"
                    />
                  </label>
                </div>
                <label className="block text-xs text-[#d6c8ad]">
                  Motto
                  <input
                    value={guildMotto}
                    maxLength={80}
                    onChange={(e) => setGuildMotto(e.target.value)}
                    placeholder="Stand fast, strike true."
                    className="mt-1 w-full rounded border border-[#c8a252]/35 bg-[#100c08] px-3 py-1.5 text-xs text-[#fff1cf] outline-none focus:border-[#ffd973]"
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {emblemChoices.map((ec) => (
                      <button
                        key={ec.id}
                        onClick={() => setGuildEmblem(ec.id)}
                        title={ec.label}
                        className={`rounded border p-2 ${
                          guildEmblem === ec.id ? 'border-[#ffd973] bg-[#2e2316]' : 'border-[#c8a252]/25 bg-[#16110c]'
                        }`}
                      >
                        {renderEmblem(ec.id, guildColor, 'h-4 w-4')}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    {guildColors.map((col) => (
                      <button
                        key={col}
                        onClick={() => setGuildColor(col)}
                        style={{ backgroundColor: col }}
                        className={`h-6 w-6 rounded border-2 ${guildColor === col ? 'border-white scale-110' : 'border-black/40'}`}
                      />
                    ))}
                  </div>
                </div>
                <button
                  disabled={!guildName.trim()}
                  onClick={submitGuildCreate}
                  className="rounded-md bg-[#c89636] px-5 py-2 text-xs font-bold text-[#17110a] hover:bg-[#e0b252] disabled:opacity-40"
                >
                  Create Guild
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#c8a252]/40 bg-[#231b13] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#c8a252]/45 bg-[#14100b]">
                      {renderEmblem(guild.emblem, guild.color, 'h-6 w-6')}
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold text-[#fff0ca]">
                        {guild.name} <span className="text-sm text-[#e6cb86]">[{guild.tag}]</span>
                      </div>
                      <div className="text-xs italic text-[#cbbca0]">“{guild.motto}”</div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-xs font-bold text-[#ffe39c]">Guild Level {guild.level}</div>
                    <div className="mt-1 h-2 w-36 overflow-hidden rounded-sm bg-black/60">
                      <div
                        className="h-full bg-[#e0b24b]"
                        style={{ width: `${Math.min(100, (guild.xp / guildXpForLevel(guild.level)) * 100)}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-[#b8aa8d]">
                      {guild.xp} / {guildXpForLevel(guild.level)} XP
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#e6cb86]">Members ({guild.members.length})</span>
                      <span className="text-[10px] text-[#a6987e]">Solo founder · Offline</span>
                    </div>
                    {guild.members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2 rounded border border-[#c8a252]/22 bg-[#16110c] px-3 py-2 text-xs">
                        <div>
                          <span className="font-semibold text-[#fff1cf]">{m.name}</span>{' '}
                          <span className={`text-[10px] font-semibold ${rankBadge(m.rank)}`}>({m.rank})</span>
                          <div className="text-[10px] text-[#a6987e] tabular-nums">
                            Lv {m.level} {CLASSES[m.classId].name} · {m.contribution} XP contrib
                          </div>
                        </div>
                        {m.rank !== 'Leader' && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => props.onPromoteGuildMember(m.id, 'up')}
                              className="rounded border border-[#c8a252]/30 px-1.5 py-0.5 text-[10px] text-[#f0d58c]"
                            >
                              +
                            </button>
                            <button
                              onClick={() => props.onPromoteGuildMember(m.id, 'down')}
                              className="rounded border border-[#c8a252]/30 px-1.5 py-0.5 text-[10px] text-[#f0d58c]"
                            >
                              -
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                    <div className="text-[10px] text-[#9e9177] pt-1">
                      Permissions: Leader &amp; Officer manage invites and ranks when connected to a multiplayer server.
                    </div>
                  </div>

                  <div className="space-y-2 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3.5">
                    <div className="text-xs font-semibold text-[#e6cb86]">Guild Achievements &amp; Perks</div>
                    {GUILD_PERKS.map((p) => {
                      const val = guild[p.metric];
                      const claimed = guild.claimedPerks.includes(p.id);
                      const ready = val >= p.goal && !claimed;
                      return (
                        <div key={p.id} className="flex items-center justify-between gap-2 rounded border border-[#c8a252]/20 bg-[#16110c] px-2.5 py-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-semibold text-[#fff1cf] truncate">{p.title}</div>
                            <div className="text-[10px] text-[#b8aa8d] tabular-nums">
                              {Math.min(val, p.goal)}/{p.goal} · +{p.rewardGold}g
                            </div>
                          </div>
                          {claimed ? (
                            <span className="text-[10px] font-semibold text-[#65e8a3]">Claimed</span>
                          ) : ready ? (
                            <button
                              onClick={() => props.onClaimGuildPerk(p.id)}
                              className="rounded bg-[#c89636] px-2.5 py-1 text-[10px] font-bold text-[#17110a]"
                            >
                              Claim
                            </button>
                          ) : (
                            <span className="text-[10px] text-[#9e9177]">Active</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3.5">
                  <div className="text-xs font-semibold text-[#e6cb86]">Guild Chat</div>
                  <div className="rpg-scroll h-28 overflow-y-auto space-y-1 rounded border border-[#c8a252]/18 bg-[#120e0a] p-2.5 text-xs">
                    {guild.chat.map((m) => (
                      <div key={m.id}>
                        <span className={m.rank === 'System' ? 'text-[#f5c75d] font-semibold' : 'text-[#7ee8a8] font-semibold'}>
                          [{m.sender}]
                        </span>{' '}
                        <span className="text-[#e6dac0]">{m.text}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={guildChatInput}
                      maxLength={140}
                      onChange={(e) => setGuildChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendGuildMsg()}
                      placeholder="Write a guild ledger note..."
                      className="flex-1 rounded border border-[#c8a252]/35 bg-[#0f0b08] px-3 py-1.5 text-xs text-[#fff1cf] outline-none focus:border-[#f0c766]"
                    />
                    <button
                      onClick={sendGuildMsg}
                      className="flex items-center gap-1 rounded bg-[#c89636] px-3 py-1.5 text-xs font-bold text-[#17110a]"
                    >
                      <Send className="h-3.5 w-3.5" /> Post
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {socialTab === 'market' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-[#c8a252]/35 bg-[#231b13] px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#ffe6a1]">
                <Coins className="h-4 w-4 text-[#f5c75d]" /> Valenreach Exchange (Local Persistent Ledger)
              </div>
              <div className="text-xs font-bold text-[#ffd86b] tabular-nums">{character.gold} Gold</div>
            </div>

            <div className="grid gap-4 md:grid-cols-[1fr_240px]">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#e6cb86]">Active Listings ({props.economy.listings.length})</div>
                  <div className="rpg-scroll max-h-56 overflow-y-auto space-y-1.5 pr-1">
                    {props.economy.listings.map((lst) => {
                      const def = ITEMS[lst.item.itemId];
                      if (!def) return null;
                      const mine = lst.sellerId === character.id;
                      const afford = character.gold >= lst.priceGold;
                      return (
                        <div key={lst.id} className="flex items-center justify-between gap-2 rounded border border-[#c8a252]/25 bg-[#1f1811] px-3 py-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-semibold truncate" style={{ color: RARITY_COLORS[def.rarity] }}>
                              {def.name}{lst.item.qty > 1 ? ` ×${lst.item.qty}` : ''}{lst.item.upgradeLevel > 0 ? ` +${lst.item.upgradeLevel}` : ''}
                            </div>
                            <div className="text-[10px] text-[#a6987e]">Seller: {lst.sellerName}</div>
                          </div>
                          {mine ? (
                            <button
                              onClick={() => props.onCancelMarketListing(lst.id)}
                              className="shrink-0 rounded border border-[#8f3f38] px-2.5 py-1 text-[10px] text-[#ffada4] hover:bg-[#3b1c19]"
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              disabled={!afford}
                              onClick={() => props.onBuyMarketListing(lst.id)}
                              className="shrink-0 rounded bg-[#c89636] px-2.5 py-1 text-[10px] font-bold text-[#17110a] hover:bg-[#e0b252] disabled:opacity-40 tabular-nums"
                            >
                              Buy {lst.priceGold}g
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3 space-y-2">
                  <div className="text-xs font-semibold text-[#e6cb86]">List Item From Your Bag</div>
                  <div className="grid gap-2 sm:grid-cols-[1fr_95px_auto]">
                    <select
                      value={marketSelUid}
                      onChange={(e) => {
                        setMarketSelUid(e.target.value);
                        setMarketError(null);
                      }}
                      className="rounded border border-[#c8a252]/35 bg-[#100c08] px-2 py-1.5 text-xs text-[#fff1cf]"
                    >
                      <option value="">Select item...</option>
                      {character.inventory.map((it) => {
                        const d = ITEMS[it.itemId];
                        return d ? (
                          <option key={it.uid} value={it.uid}>
                            {d.name}{it.qty > 1 ? ` ×${it.qty}` : ''}
                          </option>
                        ) : null;
                      })}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={999999}
                      value={marketPrice}
                      onChange={(e) => setMarketPrice(e.target.value)}
                      className="rounded border border-[#c8a252]/35 bg-[#100c08] px-2 py-1.5 text-xs text-[#fff1cf] tabular-nums"
                      placeholder="Gold"
                    />
                    <button
                      onClick={submitListing}
                      className="rounded bg-[#c89636] px-3 py-1.5 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                    >
                      List
                    </button>
                  </div>
                  {marketError && <div className="text-[11px] text-[#ff8a7d]">{marketError}</div>}
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3 space-y-1.5">
                  <div className="text-xs font-semibold text-[#e6cb86]">Material Price Guide</div>
                  {MATERIAL_PRICE_GUIDE.map((g) => (
                    <div key={g.itemId} className="flex justify-between text-[11px] tabular-nums">
                      <span className="text-[#d6c8ad] truncate">{ITEMS[g.itemId]?.name ?? g.itemId}</span>
                      <span className="text-[#f5c75d]">{g.suggested}g</span>
                    </div>
                  ))}
                </div>
                {props.economy.tradeHistory.length > 0 && (
                  <div className="rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3 space-y-1">
                    <div className="text-xs font-semibold text-[#e6cb86]">Recent Activity</div>
                    {props.economy.tradeHistory.slice(0, 5).map((h) => (
                      <div key={h.id} className="flex justify-between gap-2 text-[10px] text-[#cbbca0]">
                        <span className="truncate">{h.text}</span>
                        <span className="text-[#ffd86b] shrink-0 tabular-nums">{h.gold}g</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {socialTab === 'trade' && (
          <div className="rounded-lg border border-[#c8a252]/35 bg-[#1f1811] p-5 space-y-3">
            <div className="font-display text-base font-bold text-[#ffe6a1]">Player-to-Player Trade</div>
            <p className="text-xs leading-relaxed text-[#d6c8ad]">
              Direct trading uses atomic lock-and-confirm swaps so items and gold cannot duplicate. In this offline local session there are no other players online to trade with — use the <span className="text-[#ffd86b] font-semibold">Marketplace</span> tab or town merchants to buy, sell, and list items right now.
            </p>
            <div className="text-[11px] text-[#a6987e]">
              Live trade windows enable automatically when connected to a multiplayer game server.
            </div>
          </div>
        )}

        {socialTab === 'party' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#c8a252]/40 bg-[#231b13] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${props.mpConnected ? 'bg-[#4ef0a6]' : 'bg-[#d9a44b]'}`} />
                  <div>
                    <div className="text-xs font-semibold text-[#ffe6a1]">{props.mpStatusLabel}</div>
                    <div className="text-[10px] text-[#b8aa8d]">
                      Real WebSocket test realm · Supports up to {props.maxPlayers} concurrent players
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#6cf5b8] tabular-nums">
                  {props.onlinePlayers}/{props.maxPlayers} Online
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={serverInput}
                  onChange={(e) => setServerInput(e.target.value)}
                  placeholder="wss://your-realm-server/ws"
                  className="flex-1 min-w-[180px] rounded border border-[#c8a252]/35 bg-[#0f0b08] px-3 py-1.5 text-xs text-[#fff1cf] outline-none focus:border-[#f0c766]"
                />
                {props.mpConnected ? (
                  <button
                    onClick={props.onDisconnectServer}
                    className="rounded border border-[#8f3f38] bg-[#2e1714] px-3 py-1.5 text-xs font-semibold text-[#ffada4] hover:bg-[#42201c]"
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    onClick={() => props.onConnectServer(serverInput)}
                    className="rounded bg-[#c89636] px-3.5 py-1.5 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                  >
                    Connect Realm
                  </button>
                )}
              </div>
            </div>

            {props.pendingInvite && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#65e8a3]/55 bg-[#12261c] px-4 py-2.5 text-xs">
                <span className="text-[#c6f7dd]">
                  <span className="font-bold text-white">{props.pendingInvite.fromName}</span> invited you to their party.
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => props.onAcceptPartyInvite(props.pendingInvite!.fromId)}
                    className="rounded bg-[#3c9e69] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#4ab57b]"
                  >
                    Accept
                  </button>
                  <button
                    onClick={props.onDeclinePartyInvite}
                    className="rounded border border-[#8f3f38] px-3 py-1 text-[11px] text-[#ffada4]"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-[#f5d585]">
                    Your Party ({props.partyMembers.length > 0 ? props.partyMembers.length : 1}/4)
                  </span>
                  {props.partyMembers.length > 1 && (
                    <button
                      onClick={props.onLeaveParty}
                      className="text-[10px] text-[#ff9f94] hover:underline"
                    >
                      Leave Party
                    </button>
                  )}
                </div>
                {props.partyMembers.length > 0 ? (
                  props.partyMembers.map((pm) => (
                    <div key={pm.playerId} className="rounded border border-[#c8a252]/25 bg-[#17120d] px-3 py-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#fff1cf]">
                          {pm.name} {pm.isLeader ? '★' : ''}
                        </span>
                        <span className="text-[10px] text-[#b8aa8d] tabular-nums">
                          Lv {pm.level} {CLASSES[pm.classId]?.name ?? pm.classId}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-black/60">
                        <div className="h-full bg-[#4bd988]" style={{ width: `${pm.hpPct}%` }} />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded border border-[#c8a252]/30 bg-[#17120d] px-3 py-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#fff1cf]">{character.name} (Leader)</span>
                    <span className="text-[#b8aa8d]">Lv {character.level} {CLASSES[character.classId].name}</span>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-[#f5d585]">
                    Realm Players ({props.remotePlayers.length})
                  </span>
                  <Users className="h-4 w-4 text-[#e6cb86]" />
                </div>
                <div className="rpg-scroll max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {props.remotePlayers.length === 0 ? (
                    <div className="text-xs text-[#9e9177] py-2">
                      {props.mpConnected
                        ? 'Waiting for other players to join this realm.'
                        : 'Connect to a live realm server to see other players.'}
                    </div>
                  ) : (
                    props.remotePlayers.map((rp) => {
                      const isSelf = rp.playerId === character.id;
                      return (
                        <div
                          key={rp.playerId}
                          className="flex items-center justify-between gap-2 rounded border border-[#c8a252]/22 bg-[#17120d] px-2.5 py-1.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold truncate text-[#6cf5b8]">
                              {rp.name} {isSelf ? '(You)' : ''}
                            </div>
                            <div className="text-[10px] text-[#a6987e] tabular-nums">
                              Lv {rp.level} {CLASSES[rp.classId]?.name ?? rp.classId} · {rp.sceneId === 'overworld' ? 'Overworld' : DUNGEONS[rp.sceneId]?.name ?? rp.sceneId}
                            </div>
                          </div>
                          {!isSelf && (
                            <button
                              onClick={() => props.onInviteParty(rp.playerId)}
                              className="shrink-0 rounded border border-[#c8a252]/40 bg-[#2b2116] px-2 py-0.5 text-[10px] font-semibold text-[#ffe39c] hover:bg-[#3a2d1e]"
                            >
                              Invite
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#e6cb86]">
                  {props.mpConnected ? 'Live Realm Chat' : 'Session Chat Log (Local)'}
                </div>
                <div className="flex gap-1">
                  {(['world', 'party'] as const).map((ch) => (
                    <button
                      key={ch}
                      onClick={() => setChatChannel(ch)}
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        chatChannel === ch ? 'bg-[#c89636] text-[#17110a]' : 'bg-[#17120d] text-[#a6987e]'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rpg-scroll h-32 overflow-y-auto space-y-1 rounded border border-[#c8a252]/18 bg-[#120e0a] p-2.5 text-xs">
                {props.liveChat.map((m) => (
                  <div key={m.id}>
                    <span
                      className={
                        m.channel === 'system'
                          ? 'text-[#f5c75d] font-semibold'
                          : m.channel === 'party'
                            ? 'text-[#7ee8a8] font-semibold'
                            : 'text-[#7cc4ff] font-semibold'
                      }
                    >
                      [{m.channel === 'party' ? 'Party ' : ''}{m.sender}]
                    </span>{' '}
                    <span className="text-[#e6dac0]">{m.text}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  maxLength={160}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendRealmChat()}
                  placeholder={props.mpConnected ? `Send to ${chatChannel} chat...` : 'Write a local note...'}
                  className="flex-1 rounded-md border border-[#c8a252]/35 bg-[#0f0b08] px-3 py-1.5 text-xs text-[#fff1cf] outline-none focus:border-[#f0c766]"
                />
                <button
                  onClick={sendRealmChat}
                  className="flex items-center gap-1 rounded-md bg-[#c89636] px-3.5 py-1.5 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
                >
                  <Send className="h-3.5 w-3.5" /> Send
                </button>
              </div>
            </div>
          </div>
        )}
      </div>,
      'max-w-3xl'
    );
  }

  // ---- PAUSE / SETTINGS / SAVE & LOAD ----
  return modalShell(
    'Game Menu & Settings',
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-4">
          <div className="font-display text-sm font-semibold text-[#f5d585]">Audio & Controls</div>
          <label className="block text-xs text-[#d6c8ad]">
            Music Volume ({Math.round(settings.musicVolume * 100)}%)
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => props.onSettingsChange({ ...settings, musicVolume: Number(e.target.value) })}
              className="mt-1 w-full accent-[#d9a645]"
            />
          </label>
          <label className="block text-xs text-[#d6c8ad]">
            SFX Volume ({Math.round(settings.sfxVolume * 100)}%)
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => props.onSettingsChange({ ...settings, sfxVolume: Number(e.target.value) })}
              className="mt-1 w-full accent-[#d9a645]"
            />
          </label>
          <label className="block text-xs text-[#d6c8ad]">
            Camera Sensitivity ({settings.cameraSensitivity.toFixed(1)}×)
            <input
              type="range"
              min={0.4}
              max={2}
              step={0.1}
              value={settings.cameraSensitivity}
              onChange={(e) => props.onSettingsChange({ ...settings, cameraSensitivity: Number(e.target.value) })}
              className="mt-1 w-full accent-[#d9a645]"
            />
          </label>
          <div className="space-y-1.5 pt-1 text-xs text-[#e6dac0]">
            {[
              { key: 'muted' as const, label: 'Mute All Audio' },
              { key: 'showDamageNumbers' as const, label: 'Floating Damage Numbers' },
              { key: 'showMinimap' as const, label: 'Show Minimap' },
              { key: 'showKeyHints' as const, label: 'Show Keybind Hints' },
            ].map((chk) => (
              <label key={chk.key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings[chk.key]}
                  onChange={(e) => props.onSettingsChange({ ...settings, [chk.key]: e.target.checked })}
                  className="accent-[#d9a645]"
                />
                {chk.label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#c8a252]/25 bg-[#1f1811] p-4">
          <div className="space-y-2.5">
            <div className="font-display text-sm font-semibold text-[#f5d585]">Save & Data</div>
            <p className="text-xs text-[#b8aa8d]">
              Progress auto-saves every 30 seconds in your browser. You can also export or import a JSON backup.
            </p>
            <button
              onClick={props.onSaveNow}
              className="w-full rounded-md bg-[#c89636] py-2 text-xs font-bold text-[#17110a] hover:bg-[#e0b252]"
            >
              Save Character Now
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={props.onExportSave}
                className="flex items-center justify-center gap-1.5 rounded-md border border-[#c8a252]/40 py-2 text-xs text-[#f0dca8] hover:bg-[#2b2218]"
              >
                <Download className="h-3.5 w-3.5" /> Export
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-md border border-[#c8a252]/40 py-2 text-xs text-[#f0dca8] hover:bg-[#2b2218]"
              >
                <Upload className="h-3.5 w-3.5" /> Import
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then((txt) => props.onImportSave(txt));
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          <button
            onClick={props.onReturnToMenu}
            className="w-full rounded-md border border-[#8f3f38] bg-[#2e1714] py-2 text-xs font-semibold text-[#ffada4] hover:bg-[#42201c]"
          >
            Return to Main Menu
          </button>
        </div>
      </div>

      {/* Unused icons safeguard */}
      <div className="hidden">
        <Shield />
        <Sword />
      </div>
    </div>,
    'max-w-2xl'
  );
}
