import { useEffect, useRef } from 'react';
import {
  Award,
  Axe,
  Backpack,
  Compass,
  Crosshair,
  Flame,
  Footprints,
  Heart,
  Lock,
  Map as MapIcon,
  Menu,
  ScrollText,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Sun,
  Sword,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { CLASSES, DUNGEONS, ITEMS, MOUNTS, MOUNT_UNLOCK_LEVEL, QUESTS, TITLES, xpForLevel } from '../game/data';
import { drawWorldOrMinimap, type MapMarker } from '../game/minimap';
import type {
  AbilityDef,
  CharacterSaveData,
  DamageNumberEvent,
  GameSettings,
  HudSnapshot,
  QuestMapArea,
} from '../game/types';

interface GameHUDProps {
  character: CharacterSaveData;
  hud: HudSnapshot;
  settings: GameSettings;
  damageNumbers: DamageNumberEvent[];
  toasts: { id: number; text: string; tone: 'info' | 'loot' | 'warn' }[];
  zoneBanner: { name: string; subtitle: string } | null;
  mapMarkers: MapMarker[];
  questMarkers: Record<string, '!' | '?' | 'active' | null>;
  questAreas: QuestMapArea[];
  onlinePlayers: number;
  maxPlayers: number;
  mpConnected: boolean;
  onAttack: () => void;
  onAbility: (idx: number) => void;
  onBlock: () => void;
  onDodge: () => void;
  onJump: () => void;
  onToggleMount: () => void;
  onCycleTarget: () => void;
  onInteract: () => void;
  onUsePotion: (itemId: string) => void;
  onTeleportEvent: () => void;
  onOpenPanel: (panel: 'inventory' | 'quests' | 'map' | 'classes' | 'progress' | 'social' | 'menu') => void;
  onToggleMute: () => void;
  onJoystickMove: (x: number, y: number) => void;
}

function AbilityIcon({ icon, className }: { icon: AbilityDef['icon']; className?: string }) {
  switch (icon) {
    case 'flame':
      return <Flame className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'wind':
      return <Wind className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'snowflake':
      return <Snowflake className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'crosshair':
      return <Crosshair className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'axe':
      return <Axe className={className} />;
    default:
      return <Sword className={className} />;
  }
}

export function GameHUD({
  character,
  hud,
  settings,
  damageNumbers,
  toasts,
  zoneBanner,
  mapMarkers,
  questMarkers,
  questAreas,
  onlinePlayers,
  maxPlayers,
  mpConnected,
  onAttack,
  onAbility,
  onBlock,
  onDodge,
  onJump,
  onToggleMount,
  onCycleTarget,
  onInteract,
  onUsePotion,
  onTeleportEvent,
  onOpenPanel,
  onToggleMute,
  onJoystickMove,
}: GameHUDProps) {
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyActive = useRef(false);

  const cls = CLASSES[character.classId];
  const classRank = character.classProgress[character.classId]?.rank ?? 1;
  const xpNeeded = xpForLevel(character.level);
  const xpPct = Math.min(100, (character.xp / xpNeeded) * 100);
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (hud.mp / Math.max(1, hud.maxMp)) * 100));

  const hpPotionCount = character.inventory
    .filter((i) => i.itemId === 'health_potion' || i.itemId === 'elixir_sun' || i.itemId === 'frost_brew')
    .reduce((sum, i) => sum + i.qty, 0);
  const mpPotionCount = character.inventory
    .filter((i) => i.itemId === 'mana_potion')
    .reduce((sum, i) => sum + i.qty, 0);
  const activeTitle = character.activeTitleId
    ? TITLES.find((t) => t.id === character.activeTitleId)
    : undefined;
  const mountUnlocked = character.level >= MOUNT_UNLOCK_LEVEL;
  const activeMountDef = hud.activeMountId ? MOUNTS[hud.activeMountId] : null;

  const trackedQuest = character.trackedQuestId
    ? QUESTS.find((q) => q.id === character.trackedQuestId)
    : undefined;
  const trackedState = trackedQuest ? character.quests[trackedQuest.id] : undefined;

  useEffect(() => {
    if (!miniRef.current || !settings.showMinimap) return;
    drawWorldOrMinimap(
      miniRef.current,
      hud.sceneId,
      hud.playerX,
      hud.playerZ,
      hud.playerYaw,
      character.discoveredZones,
      mapMarkers,
      false,
      questMarkers,
      questAreas
    );
  }, [hud.playerX, hud.playerZ, hud.playerYaw, hud.sceneId, settings.showMinimap, character.discoveredZones, mapMarkers, questMarkers, questAreas]);

  const updateJoy = (clientX: number, clientY: number) => {
    if (!joyRef.current) return;
    const rect = joyRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    const dx = Math.max(-maxR, Math.min(maxR, clientX - cx));
    const dy = Math.max(-maxR, Math.min(maxR, clientY - cy));
    onJoystickMove(dx / maxR, dy / maxR);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Projected 3D-to-2D world labels (NPCs, quest markers, enemies) */}
      {hud.projected.map((ent) => (
        <div
          key={ent.id}
          style={{ left: `${ent.x}px`, top: `${ent.y}px` }}
          className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center whitespace-nowrap"
        >
          {ent.isNpc && ent.questMarker && (
            <div
              className={`font-display text-lg font-bold leading-none mb-0.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
                ent.questMarker === '?' ? 'text-[#65e8a3]' : ent.questMarker === '!' ? 'text-[#ffd254]' : 'text-[#9bd4ff]'
              }`}
            >
              {ent.questMarker === 'active' ? '…' : ent.questMarker}
            </div>
          )}
          <div
            className={`text-[11px] font-semibold leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] ${
              ent.isRemotePlayer
                ? 'text-[#6cf5b8]'
                : ent.isNpc
                  ? 'text-[#6ec5ff]'
                  : ent.isBoss
                    ? 'text-[#ff9c59]'
                    : ent.isElite
                      ? 'text-[#f0c766]'
                      : ent.isTarget
                        ? 'text-[#ff6a57]'
                        : 'text-[#f5ede0]'
            }`}
          >
            {ent.isEnemy ? `${ent.name} · ${ent.level}` : ent.name}
          </div>
          {ent.isRemotePlayer && ent.subtitle && (
            <div className="text-[9px] font-medium text-[#b8f7dc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
              {ent.subtitle}
            </div>
          )}
          {ent.isEnemy && (ent.hp < ent.maxHp || ent.isTarget || ent.isBoss) && (
            <div className="mt-0.5 h-1.5 w-16 overflow-hidden rounded-sm border border-black/80 bg-[#140f0c]">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${Math.max(0, (ent.hp / Math.max(1, ent.maxHp)) * 100)}%`,
                  backgroundColor: ent.isBoss ? '#c962ff' : '#d9483b',
                }}
              />
            </div>
          )}
        </div>
      ))}

      {/* Rising Damage Numbers */}
      {damageNumbers.map((d) => (
        <div
          key={d.id}
          style={{ left: `${d.x}px`, top: `${d.y}px` }}
          className={`damage-pop absolute font-display font-bold tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
            d.kind === 'crit'
              ? 'text-2xl text-[#ffdf59]'
              : d.kind === 'player'
                ? 'text-lg text-[#ff5a52]'
                : d.kind === 'heal'
                  ? 'text-lg text-[#66eba7]'
                  : 'text-base text-[#fff7e8]'
          }`}
        >
          {d.text}
        </div>
      ))}

      {/* Top-Left: Live Realm Badge, Quest Tracker, World Event Card & Toasts */}
      <div className="absolute left-3 top-3 flex max-w-[264px] flex-col gap-2">
        {mpConnected && (
          <button
            onClick={() => onOpenPanel('social')}
            className="pointer-events-auto self-start flex items-center gap-1.5 rounded-md border border-[#4dd49b]/55 bg-[#102119]/92 px-2.5 py-1 text-[10px] font-semibold text-[#89f5c6] hover:border-[#89f5c6] transition-colors shadow tabular-nums"
          >
            <span className="h-2 w-2 rounded-full bg-[#4ef0a6]" />
            Realm Live · {onlinePlayers}/{maxPlayers}
          </button>
        )}
        {hud.activeEvent && hud.sceneId === 'overworld' && (
          <div className="pointer-events-auto rounded-lg border border-[#ff8b54]/80 bg-[#26120b]/94 px-3 py-2 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold text-[#ffb98f] truncate">
                {hud.activeEvent.title}
              </span>
              <span className="text-[10px] font-bold text-[#ffd9a8] tabular-nums shrink-0">
                {Math.ceil(hud.activeEvent.timeLeft)}s
              </span>
            </div>
            <div className="mt-0.5 text-[10px] text-[#e8c6a8] flex items-center justify-between gap-2">
              <span className="truncate">{hud.activeEvent.regionName}</span>
              <span className="tabular-nums shrink-0">
                {hud.activeEvent.progress}/{hud.activeEvent.goal}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-[#140905]">
                <div
                  className="h-full bg-[#ff7a45] transition-[width] duration-150"
                  style={{ width: `${(hud.activeEvent.progress / Math.max(1, hud.activeEvent.goal)) * 100}%` }}
                />
              </div>
              <button
                onClick={onTeleportEvent}
                className="rounded border border-[#ffad78]/80 bg-[#a8441e] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#c95326]"
              >
                Go
              </button>
            </div>
          </div>
        )}

        {trackedQuest && trackedState && trackedState.status !== 'completed' && (
          <button
            onClick={() => onOpenPanel('quests')}
            className="pointer-events-auto rounded-lg border border-[#c8a252]/55 bg-[#16110c]/92 px-3 py-2 text-left hover:border-[#f0c766] transition-colors shadow"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-semibold text-[#f5d585] truncate">
                {trackedQuest.title}
              </span>
              <span
                className={`text-[10px] font-semibold shrink-0 ${
                  trackedState.status === 'ready' ? 'text-[#65e8a3]' : 'text-[#c9b894]'
                }`}
              >
                {trackedState.status === 'ready' ? 'Turn In ?' : trackedQuest.kind}
              </span>
            </div>
            <div className="mt-1 space-y-0.5 text-[11px] text-[#e6dac0]">
              {trackedQuest.objectives.map((obj) => {
                const cur = trackedState.progress[obj.id] ?? 0;
                const done = cur >= obj.required;
                return (
                  <div key={obj.id} className={`flex justify-between gap-2 tabular-nums ${done ? 'text-[#7ae8a8]' : ''}`}>
                    <span className="truncate">{obj.label}</span>
                    <span className="shrink-0">
                      {Math.min(cur, obj.required)}/{obj.required}
                    </span>
                  </div>
                );
              })}
            </div>
          </button>
        )}

        {hud.sceneId !== 'overworld' && (
          <div
            className="rounded-lg border px-3 py-2 text-xs text-[#ece2ff]"
            style={{
              borderColor: DUNGEONS[hud.sceneId].accentHex,
              backgroundColor: 'rgba(22, 16, 30, 0.92)',
            }}
          >
            <div className="font-display font-semibold" style={{ color: DUNGEONS[hud.sceneId].accentHex }}>
              {DUNGEONS[hud.sceneId].name} · Room {hud.dungeonRoom}/3
            </div>
            <div className="text-[11px] text-[#c0b3d4] tabular-nums mt-0.5">
              Foes left: {hud.dungeonEnemiesLeft}
              {hud.dungeonBossAlive ? ` · ${DUNGEONS[hud.sceneId].bossName.split(',')[0]} awaits` : ' · Cleared!'}
            </div>
          </div>
        )}

        {/* Transient loot / status toast stack */}
        <div className="space-y-1">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium shadow ${
                t.tone === 'loot'
                  ? 'border-[#e6be63]/55 bg-[#241b0e]/92 text-[#ffe599]'
                  : t.tone === 'warn'
                    ? 'border-[#d95b4b]/60 bg-[#2b1411]/92 text-[#ffb4a8]'
                    : 'border-[#5aa9e6]/45 bg-[#111c26]/90 text-[#c9e6ff]'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      </div>

      {/* Top-Center: Active Target Frame, Boss Phase, Interrupt & Zone Banner */}
      <div className="absolute left-1/2 top-3 flex -translate-x-1/2 flex-col items-center gap-2">
        {hud.target && (
          <div
            className={`w-64 sm:w-72 rounded-lg border bg-[#16110c]/94 px-3 py-2 shadow-lg ${
              hud.target.tier === 'worldboss'
                ? 'border-[#ff7c52]'
                : hud.bossPhase === 2
                  ? 'border-[#ff4778]'
                  : 'border-[#c8a252]/60'
            }`}
          >
            <div className="flex items-center justify-between text-xs gap-2">
              <span
                className={`font-display font-semibold truncate ${
                  hud.target.tier === 'worldboss'
                    ? 'text-[#ff7e54]'
                    : hud.target.tier === 'boss'
                      ? 'text-[#ff9c59]'
                      : hud.target.tier === 'elite'
                        ? 'text-[#f2cc6b]'
                        : 'text-[#f7ebd2]'
                }`}
              >
                {hud.target.tier === 'worldboss' ? '★ ' : ''}
                {hud.target.name}
              </span>
              <span className="text-[11px] text-[#cbbda0] tabular-nums shrink-0">
                {hud.bossPhase === 2 ? 'P2 · ' : ''}Lv {hud.target.level} · {hud.target.distance}m
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-sm border border-black/70 bg-[#0d0a08]">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${Math.max(0, (hud.target.hp / Math.max(1, hud.target.maxHp)) * 100)}%`,
                  backgroundColor:
                    hud.bossPhase === 2
                      ? '#ff3366'
                      : hud.target.tier === 'worldboss'
                        ? '#ff6b42'
                        : hud.target.tier === 'boss'
                          ? '#b654ff'
                          : '#d64538',
                }}
              />
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#d6c8ad] tabular-nums">
              <span>{hud.target.hp} / {hud.target.maxHp}</span>
              {hud.interruptPrompt && <span className="font-bold text-[#ffd24d]">{hud.interruptPrompt}</span>}
            </div>
          </div>
        )}

        {hud.bossTelegraphText && (
          <div className="rounded-md border border-[#ff6b7c] bg-[#361119]/95 px-4 py-1.5 text-xs font-bold text-[#ffd6db] shadow-lg">
            {hud.bossTelegraphText}
          </div>
        )}

        {hud.comboBanner && (
          <div className="rounded-md border border-[#ffd866] bg-[#2e200b]/95 px-4 py-1 text-xs font-display font-bold tracking-wide text-[#ffe899] shadow-lg">
            {hud.comboBanner}
          </div>
        )}

        {zoneBanner && (
          <div className="mt-6 rounded-xl border border-[#e6be63]/65 bg-[#16110c]/92 px-8 py-3 text-center shadow-2xl">
            <div className="font-display text-xl font-bold text-[#fff0c7]">{zoneBanner.name}</div>
            <div className="text-xs text-[#d6c396]">{zoneBanner.subtitle}</div>
          </div>
        )}
      </div>

      {/* Top-Right: Minimap & Utility Buttons */}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-2">
        {settings.showMinimap && (
          <button
            onClick={() => onOpenPanel('map')}
            title="Open World Map (M)"
            className="pointer-events-auto group relative overflow-hidden rounded-full border-2 border-[#c8a252]/80 bg-[#14100c] shadow-xl"
          >
            <canvas ref={miniRef} width={132} height={132} className="block h-[116px] w-[116px] md:h-[132px] md:w-[132px]" />
            <div className="absolute inset-x-0 bottom-0 bg-[#120d08]/90 py-0.5 text-center text-[10px] font-medium text-[#f0dca8] truncate px-2">
              {hud.zoneName.split('—')[0].trim()}
            </div>
          </button>
        )}

        <div className="pointer-events-auto flex items-center gap-1.5">
          {[
            { id: 'inventory' as const, icon: Backpack, title: 'Inventory & Cosmetics (I)' },
            { id: 'quests' as const, icon: ScrollText, title: 'Quests & Lore (J)' },
            { id: 'classes' as const, icon: Award, title: 'Classes & Progress (K)' },
            { id: 'social' as const, icon: Users, title: 'Guild, Market & Social (G)' },
            { id: 'map' as const, icon: MapIcon, title: 'World Map (M)' },
          ].map((btn) => (
            <button
              key={btn.id}
              title={btn.title}
              onClick={() => onOpenPanel(btn.id)}
              className="rounded-md border border-[#c8a252]/50 bg-[#17120d]/92 p-2 text-[#f0e0b8] hover:border-[#f0c766] hover:bg-[#2a2016] transition-colors"
            >
              <btn.icon className="h-4 w-4" />
            </button>
          ))}
          <button
            title={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
            onClick={onToggleMute}
            className="rounded-md border border-[#c8a252]/50 bg-[#17120d]/92 p-2 text-[#f0e0b8] hover:border-[#f0c766] transition-colors"
          >
            {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            title="Menu (Esc)"
            onClick={() => onOpenPanel('menu')}
            className="rounded-md border border-[#c8a252]/50 bg-[#17120d]/92 p-2 text-[#f0e0b8] hover:border-[#f0c766] transition-colors"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Contextual Interact Prompt (positioned high enough to never touch HUD bars) */}
      {hud.interactPrompt && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2">
          <button
            onClick={onInteract}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-lg border bg-[#1a140e]/95 px-4 py-2 text-left shadow-xl hover:bg-[#2c2117] transition-colors ${
              hud.interactPrompt.kind === 'gather'
                ? 'border-[#73e89c]/80'
                : hud.interactPrompt.kind === 'lore'
                  ? 'border-[#ffe184]/85'
                  : 'border-[#f0c766]/80'
            }`}
          >
            <span className="rounded border border-[#f0c766]/70 bg-[#c89636] px-1.5 py-0.5 text-xs font-bold text-[#17110a]">
              F
            </span>
            <div>
              <div className="text-xs font-semibold text-[#fff1cf] leading-tight">{hud.interactPrompt.label}</div>
              {hud.interactPrompt.sublabel && (
                <div className="text-[10px] text-[#cbbca0]">{hud.interactPrompt.sublabel}</div>
              )}
            </div>
          </button>
        </div>
      )}

      {/* Touch Virtual Joystick (mobile only) */}
      <div
        ref={joyRef}
        onPointerDown={(e) => {
          joyActive.current = true;
          updateJoy(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joyActive.current) updateJoy(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          joyActive.current = false;
          onJoystickMove(0, 0);
        }}
        onPointerCancel={() => {
          joyActive.current = false;
          onJoystickMove(0, 0);
        }}
        className="pointer-events-auto absolute bottom-5 left-4 flex h-24 w-24 items-center justify-center rounded-full border border-[#c8a252]/40 bg-[#16110c]/55 md:hidden"
      >
        <div className="h-9 w-9 rounded-full border border-[#e6be63]/70 bg-[#c89636]/40" />
      </div>

      {/* Bottom-Left on Desktop (never overlaps Action Hotbar!), above joystick on Mobile */}
      <div className="absolute bottom-[118px] left-3 md:bottom-4 md:left-3 flex flex-col items-start gap-1.5">
        {hud.comboCount > 0 && (
          <div className="rounded-md border border-[#ffd866]/70 bg-[#2b1e0a]/92 px-2.5 py-0.5 text-[11px] font-display font-bold text-[#ffe58c] tabular-nums shadow">
            Combo ×{hud.comboCount} / 5
          </div>
        )}
        <div className="flex items-center gap-2.5 rounded-xl border border-[#c8a252]/70 bg-[#16110c]/94 px-3 py-2 shadow-2xl">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#e6be63]/75 text-[#fff3d6]"
            style={{ backgroundColor: cls.color }}
          >
            <AbilityIcon icon={cls.abilities[0].icon} className="h-5 w-5" />
          </div>
          <div className="w-40 sm:w-48">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-xs font-bold text-[#fff1cf] truncate">{character.name}</span>
              <span className="text-[10px] text-[#e6cb86] tabular-nums shrink-0">
                Lv {character.level} · {cls.name}
              </span>
            </div>
            {activeTitle && (
              <div className="text-[10px] leading-tight truncate -mt-0.5" style={{ color: activeTitle.color }}>
                «{activeTitle.label}»
              </div>
            )}
            {/* HP Bar */}
            <div className="relative mt-1 h-3 w-full overflow-hidden rounded-sm border border-black/80 bg-[#0e0a07]">
              <div
                className="h-full bg-[#c4342d] transition-[width] duration-75"
                style={{ width: `${hpPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white tabular-nums drop-shadow">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            {/* MP Bar */}
            <div className="relative mt-1 h-2.5 w-full overflow-hidden rounded-sm border border-black/80 bg-[#0e0a07]">
              <div
                className="h-full bg-[#2e78c7] transition-[width] duration-75"
                style={{ width: `${mpPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white tabular-nums drop-shadow">
                {hud.mp} / {hud.maxMp}
              </span>
            </div>
          </div>
          <div className="hidden sm:flex flex-col items-end justify-center pl-2 border-l border-[#c8a252]/25 text-[11px] tabular-nums">
            <span className="text-[#f5c75d] font-semibold">{character.gold}g</span>
            <span className="text-[#b8aa8d] text-[10px]">Rank {classRank}</span>
          </div>
        </div>
        {settings.showKeyHints && (
          <div className="hidden lg:flex items-center gap-1.5 text-[10px] text-[#f0e4c8]/82 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] pl-1">
            <span>WASD Move</span>
            <span>·</span>
            <span>1–4 Skills</span>
            <span>·</span>
            <span>R Parry</span>
            <span>·</span>
            <span>Shift Dodge</span>
            <span>·</span>
            <span>F Interact</span>
            <span>·</span>
            <span>Z Mount</span>
            <span>·</span>
            <span>M Map</span>
          </div>
        )}
      </div>

      {/* Bottom-Right: Action Hotbar (Potions, Target, Block/Parry, 4 Class Skills, Dodge, Jump, Mount, Attack) */}
      <div className="pointer-events-auto absolute bottom-4 right-3 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          {hud.mounted && activeMountDef && (
            <div className="rounded-md border border-[#e6be63]/75 bg-[#241a0d]/94 px-2 py-0.5 text-[10px] font-semibold text-[#ffe899] tabular-nums shadow">
              {activeMountDef.name} · +{Math.round((activeMountDef.speedMult - 1) * 100)}% SPD
            </div>
          )}
          {hud.buffTimer > 0 && (
            <div className="rounded-md border border-[#f5c75d]/60 bg-[#2b200e]/92 px-2 py-0.5 text-[10px] font-semibold text-[#ffe599] tabular-nums">
              Empowered · {hud.buffTimer.toFixed(1)}s
            </div>
          )}
        </div>

        <div className="flex items-end gap-1.5">
          {/* Consumables & Target */}
          <button
            onClick={() => onUsePotion(character.inventory.some((i) => i.itemId === 'health_potion') ? 'health_potion' : 'elixir_sun')}
            disabled={hpPotionCount === 0}
            title="Drink Health Potion"
            className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#d96152]/70 bg-[#261412]/92 text-[#ff9385] hover:bg-[#3d1e1b] disabled:opacity-40 transition-colors"
          >
            <Heart className="h-4 w-4" />
            <span className="absolute -bottom-1 -right-1 rounded bg-[#140e0a] px-1 text-[9px] font-bold text-[#fff1cf] tabular-nums border border-[#c8a252]/40">
              {hpPotionCount}
            </span>
          </button>
          <button
            onClick={() => onUsePotion('mana_potion')}
            disabled={mpPotionCount === 0}
            title="Drink Mana Potion"
            className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#5ba3f0]/70 bg-[#121c29]/92 text-[#85c2ff] hover:bg-[#1a2b40] disabled:opacity-40 transition-colors"
          >
            <Sparkles className="h-4 w-4" />
            <span className="absolute -bottom-1 -right-1 rounded bg-[#140e0a] px-1 text-[9px] font-bold text-[#fff1cf] tabular-nums border border-[#c8a252]/40">
              {mpPotionCount}
            </span>
          </button>
          <button
            onClick={onCycleTarget}
            title="Cycle Target (Tab)"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#c8a252]/65 bg-[#1b1610]/92 text-[#f0dca8] hover:bg-[#2b2218] transition-colors"
          >
            <Crosshair className="h-4 w-4" />
          </button>

          {/* 4 Class Abilities */}
          {cls.abilities.map((ab, idx) => {
            const cd = hud.skillCooldowns[ab.id] ?? 0;
            const locked = classRank < ab.unlockRank;
            return (
              <button
                key={ab.id}
                onClick={() => onAbility(idx)}
                title={`${ab.name} (${ab.key}): ${ab.description}${locked ? ` — Requires Rank ${ab.unlockRank}` : ''}`}
                className={`relative flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center overflow-hidden rounded-full border-2 shadow-lg transition-transform active:scale-95 ${
                  locked
                    ? 'border-[#544c40] bg-[#1a1714]/85 text-[#756c5c]'
                    : cd > 0
                      ? 'border-[#6e6049] bg-[#1b1610]/90 text-[#9c8f78]'
                      : 'border-[#e6be63] bg-[#211810]/92 text-[#fff3d6] hover:scale-105'
                }`}
              >
                <span style={{ color: locked || cd > 0 ? undefined : ab.color }}>
                  <AbilityIcon icon={ab.icon} className="h-5 w-5" />
                </span>
                <span className="absolute left-1 top-0.5 text-[9px] font-bold text-[#f0dca8]">{ab.key}</span>
                {cd > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-bold text-white tabular-nums">
                    {cd.toFixed(1)}
                  </span>
                )}
                {locked && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/65 text-[9px] font-semibold text-[#e6cb86]">
                    R{ab.unlockRank}
                  </span>
                )}
              </button>
            );
          })}

          {/* Primary Attack & Defensive/Mobility Cluster */}
          <div className="flex flex-col items-center gap-1.5 ml-0.5">
            <div className="flex gap-1">
              <button
                onClick={onBlock}
                title="Block / Interrupt Cast (R)"
                className={`relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border transition-colors ${
                  hud.blockActive
                    ? 'border-[#ffe57a] bg-[#8f6415] text-white'
                    : 'border-[#e6be63]/75 bg-[#211a10]/92 text-[#f7dca0] hover:bg-[#332717]'
                }`}
              >
                <Shield className="h-4 w-4" />
                <span className="absolute bottom-0 right-1 text-[8px] font-bold text-[#fff1cf]">R</span>
                {hud.blockCooldown > 0 && !hud.blockActive && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/65 text-[10px] font-bold text-white tabular-nums">
                    {hud.blockCooldown.toFixed(0)}
                  </span>
                )}
              </button>
              <button
                onClick={onDodge}
                title="Dodge Roll (Shift)"
                className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#c8a252]/70 bg-[#1c1610]/92 text-[#e8d5a3] hover:bg-[#2b2218]"
              >
                <Wind className="h-4 w-4" />
                {hud.dodgeCooldown > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/65 text-[10px] font-bold text-white tabular-nums">
                    {hud.dodgeCooldown.toFixed(0)}
                  </span>
                )}
              </button>
              <button
                onClick={onJump}
                title="Jump (Space)"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#c8a252]/70 bg-[#1c1610]/92 text-[#e8d5a3] hover:bg-[#2b2218]"
              >
                <Compass className="h-4 w-4" />
              </button>
              <button
                onClick={onToggleMount}
                title={
                  !mountUnlocked
                    ? `Mounts unlock at Level ${MOUNT_UNLOCK_LEVEL}`
                    : hud.sceneId !== 'overworld'
                      ? 'Mounts can only be summoned outdoors'
                      : hud.mounted
                        ? 'Dismount (Z)'
                        : `Summon ${activeMountDef?.name ?? 'Mount'} (Z)`
                }
                className={`relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border transition-colors ${
                  !mountUnlocked || hud.sceneId !== 'overworld'
                    ? 'border-[#5c5140] bg-[#1a1612]/85 text-[#857863]'
                    : hud.mounted
                      ? 'border-[#ffe57a] bg-[#8f6415] text-white shadow-[0_0_10px_rgba(255,220,110,0.45)]'
                      : 'border-[#c8a252]/70 bg-[#1c1610]/92 text-[#e8d5a3] hover:bg-[#2b2218]'
                }`}
              >
                {mountUnlocked ? (
                  <Footprints className="h-4 w-4" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                <span className="absolute bottom-0 right-0.5 text-[7px] font-bold text-[#fff1cf] leading-none">
                  {mountUnlocked ? 'Z' : '10'}
                </span>
              </button>
            </div>
            <button
              onClick={onAttack}
              title="Basic Attack (Click)"
              className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#ffd473] bg-[#9e2b24] text-[#fff6e0] shadow-xl hover:bg-[#b8362e] active:scale-95 transition-transform"
            >
              <Sword className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Edge XP Progress Line */}
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-[#120e0a]/90">
        <div
          className="h-full bg-[#e6b345] transition-[width] duration-200"
          style={{ width: `${xpPct}%` }}
        />
      </div>

      {/* Death countdown banner */}
      {hud.isDead && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1c0808]/55">
          <div className="rounded-xl border border-[#d9584a] bg-[#1a0d0b]/95 px-8 py-5 text-center shadow-2xl">
            <div className="font-display text-2xl font-bold text-[#ffb8ad]">You Have Fallen</div>
            <div className="mt-1 text-sm text-[#e0c8c3] tabular-nums">
              Reviving at Oakhaven Fountain in {hud.respawnTimer.toFixed(1)}s
            </div>
          </div>
        </div>
      )}

      <span className="sr-only">{Object.keys(ITEMS).length}</span>
    </div>
  );
}

