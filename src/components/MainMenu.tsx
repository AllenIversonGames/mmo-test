import { Play, Plus, Settings, Shield, Trash2, Users } from 'lucide-react';
import { CLASSES, DUNGEONS, TITLES } from '../game/data';
import type { CharacterSaveData } from '../game/types';

interface MainMenuProps {
  characters: CharacterSaveData[];
  showSelect: boolean;
  onContinue: (char: CharacterSaveData) => void;
  onNewCharacter: () => void;
  onToggleSelect: (show: boolean) => void;
  onDeleteCharacter: (id: string) => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  characters,
  showSelect,
  onContinue,
  onNewCharacter,
  onToggleSelect,
  onDeleteCharacter,
  onOpenSettings,
}: MainMenuProps) {
  const latest = characters[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10">
      <div className="absolute inset-0 bg-gradient-to-b from-[#120d08]/72 via-transparent to-[#120d08]/82 pointer-events-none" />

      {/* Top Brand Title */}
      <div className="relative z-10 flex flex-col items-center pt-4 md:pt-8 text-center">
        <div className="text-xs tracking-[0.26em] uppercase text-[#ffd87a] font-semibold mb-1.5 drop-shadow">
          Adventures of Questing
        </div>
        <h1 className="font-display text-5xl md:text-7xl font-bold tracking-wider text-[#fff5dc] drop-shadow-[0_4px_18px_rgba(0,0,0,0.88)]">
          Valenreach
        </h1>
        <p className="mt-2.5 max-w-md text-sm text-[#e8dec6] drop-shadow-[0_2px_6px_rgba(0,0,0,0.88)]">
          Oakhaven awaits. Choose your hero, join live realm events, and claim relics across three dungeons.
        </p>
      </div>

      {/* Rich Character Selection Panel */}
      {showSelect && (
        <div className="pointer-events-auto relative z-10 mx-auto my-auto w-full max-w-2xl rounded-xl border border-[#d6ab56]/70 bg-[#17110c]/96 p-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#c8a252]/25 pb-3 mb-4">
            <div>
              <h2 className="font-display text-xl text-[#fff0ca]">Heroes of Valenreach</h2>
              <div className="text-[11px] text-[#b8a786]">{characters.length} saved hero{characters.length === 1 ? '' : 'es'} on this device</div>
            </div>
            <button
              onClick={() => onToggleSelect(false)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-[#d8ccb2] hover:bg-[#2a2118] transition-colors whitespace-nowrap"
            >
              Close
            </button>
          </div>
          {characters.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#b9ab90]">
              No heroes created yet. Forge your first adventurer to enter Oakhaven.
            </div>
          ) : (
            <div className="rpg-scroll max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {characters.map((ch) => {
                const cls = CLASSES[ch.classId];
                const rank = ch.classProgress[ch.classId]?.rank ?? 1;
                const questsDone = Object.values(ch.quests).filter((q) => q.status === 'completed').length;
                const titleObj = ch.activeTitleId ? TITLES.find((t) => t.id === ch.activeTitleId) : null;
                const swatch = ch.appearance.armorDye ?? cls.color;
                return (
                  <div
                    key={ch.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-lg border border-[#c8a252]/30 bg-[#231a12]/92 px-4 py-3 hover:border-[#f0c766]/80 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#e6be63]/75 text-[#fff7e0] shadow"
                        style={{ backgroundColor: swatch }}
                      >
                        <Shield className="h-6 w-6" />
                        <span
                          className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border border-black"
                          style={{ backgroundColor: ch.appearance.capeColor ?? cls.accent }}
                          title="Armor & Cape Dye"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-base font-bold text-[#fff3d4] truncate">
                            {ch.name}
                          </span>
                          <span className="text-xs font-semibold text-[#f0d082] tabular-nums">Lv {ch.level}</span>
                          {titleObj && (
                            <span className="text-[10px] font-medium" style={{ color: titleObj.color }}>
                              «{titleObj.label}»
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#cbbca0] flex items-center gap-2 mt-0.5 flex-wrap">
                          <span style={{ color: cls.accent }} className="font-medium">{cls.name} · Rank {rank}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums text-[#f5c75d]">{ch.gold}g</span>
                          <span aria-hidden="true">·</span>
                          <span>{ch.sceneId === 'overworld' ? 'Valenreach' : DUNGEONS[ch.sceneId]?.name ?? 'Dungeon'}</span>
                        </div>
                        <div className="text-[10px] text-[#9e8f75] flex items-center gap-2.5 mt-1 tabular-nums">
                          <span>Quests {questsDone}</span>
                          <span>Bosses {ch.bossKills ?? 0}</span>
                          <span>Lore {ch.collectedLore?.length ?? 0}</span>
                          <span>Zones {ch.discoveredZones?.length ?? 1}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-auto">
                      <button
                        onClick={() => onContinue(ch)}
                        className="rounded-md bg-[#c8983b] px-4 py-2 text-xs font-bold text-[#17120c] hover:bg-[#e0b254] transition-colors whitespace-nowrap"
                      >
                        Enter World
                      </button>
                      <button
                        onClick={() => onDeleteCharacter(ch.id)}
                        title="Delete Hero"
                        className="rounded-md border border-[#7a3430]/70 p-2 text-[#e07b72] hover:bg-[#4f201d] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4 flex justify-end border-t border-[#c8a252]/20 pt-3">
            <button
              onClick={onNewCharacter}
              className="flex items-center gap-1.5 rounded-md bg-[#2f5b8a] px-4 py-2 text-xs font-semibold text-[#f5f0e6] hover:bg-[#3c6ea3] transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Hero
            </button>
          </div>
        </div>
      )}

      {/* Bottom Primary Menu Bar */}
      <div className="pointer-events-auto relative z-10 flex flex-wrap items-center justify-center gap-3 pb-4">
        {latest && (
          <button
            onClick={() => onContinue(latest)}
            className="flex items-center gap-2 rounded-lg border border-[#f5d382]/85 bg-[#c89636] px-7 py-3 text-sm font-bold text-[#1a130a] shadow-lg hover:bg-[#e0b252] transition-colors whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            Play as {latest.name}
          </button>
        )}
        <button
          onClick={onNewCharacter}
          className="flex items-center gap-2 rounded-lg border border-[#c8a252]/65 bg-[#1b150f]/94 px-6 py-3 text-sm font-semibold text-[#f5e7c4] shadow-lg hover:bg-[#2a2117] transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          New Hero
        </button>
        {characters.length > 0 && (
          <button
            onClick={() => onToggleSelect(!showSelect)}
            className="flex items-center gap-2 rounded-lg border border-[#c8a252]/45 bg-[#1b150f]/90 px-5 py-3 text-sm font-medium text-[#e6dac0] shadow-lg hover:bg-[#2a2117] transition-colors whitespace-nowrap"
          >
            <Users className="h-4 w-4" />
            Heroes ({characters.length})
          </button>
        )}
        <button
          onClick={onOpenSettings}
          className="flex items-center gap-2 rounded-lg border border-[#c8a252]/45 bg-[#1b150f]/90 px-5 py-3 text-sm font-medium text-[#e6dac0] shadow-lg hover:bg-[#2a2117] transition-colors whitespace-nowrap"
        >
          <Settings className="h-4 w-4" />
          Settings
        </button>
      </div>
    </div>
  );
}

