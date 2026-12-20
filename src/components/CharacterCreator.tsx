import { ArrowLeft, Crosshair, RotateCcw, RotateCw, Shield, Sparkles, Sword, Zap } from 'lucide-react';
import {
  CLASSES,
  FACE_NAMES,
  HAIR_COLORS,
  HAIR_STYLE_NAMES,
  OUTFIT_COLORS,
  SKIN_TONES,
} from '../game/data';
import type { CharacterAppearance, ClassId } from '../game/types';

interface CharacterCreatorProps {
  name: string;
  classId: ClassId;
  appearance: CharacterAppearance;
  onNameChange: (name: string) => void;
  onClassChange: (cls: ClassId) => void;
  onAppearanceChange: (app: CharacterAppearance) => void;
  onRotate: (rad: number) => void;
  onBack: () => void;
  onCreate: () => void;
}

const STARTER_CLASSES: ClassId[] = ['warrior', 'mage', 'rogue', 'ranger'];

export function CharacterCreator({
  name,
  classId,
  appearance,
  onNameChange,
  onClassChange,
  onAppearanceChange,
  onRotate,
  onBack,
  onCreate,
}: CharacterCreatorProps) {
  const cls = CLASSES[classId];

  const iconForClass = (id: ClassId) => {
    if (id === 'warrior') return <Sword className="h-4 w-4" />;
    if (id === 'mage') return <Sparkles className="h-4 w-4" />;
    if (id === 'rogue') return <Zap className="h-4 w-4" />;
    if (id === 'ranger') return <Crosshair className="h-4 w-4" />;
    return <Shield className="h-4 w-4" />;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-6">
      {/* Top Bar */}
      <div className="pointer-events-auto flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-lg border border-[#c8a252]/50 bg-[#18120c]/92 px-4 py-2 text-xs font-semibold text-[#f0e2c2] hover:bg-[#271e15] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="text-center">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-[#fff1cf] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            Create Your Hero
          </h2>
          <p className="text-xs text-[#d6c8ad]">Drag the hero or use the arrows to rotate</p>
        </div>
        <div className="w-20" />
      </div>

      {/* Left & Right side panels framing unobstructed center 3D pedestal */}
      <div className="my-auto flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {/* Left Panel: Name & Class */}
        <div className="pointer-events-auto rpg-scroll w-full max-w-[300px] max-h-[68vh] overflow-y-auto rounded-xl border border-[#c8a252]/55 bg-[#17120d]/94 p-4 shadow-2xl space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#e6cb86] mb-1.5">Character Name</label>
            <input
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Enter hero name..."
              className="w-full rounded-md border border-[#c8a252]/40 bg-[#0f0b08] px-3 py-2 text-sm text-[#fff3d6] outline-none focus:border-[#f0c766]"
            />
          </div>

          <div>
            <div className="text-xs font-semibold text-[#e6cb86] mb-2">Starting Class</div>
            <div className="space-y-2">
              {STARTER_CLASSES.map((cid) => {
                const c = CLASSES[cid];
                const active = classId === cid;
                return (
                  <button
                    key={cid}
                    onClick={() => onClassChange(cid)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#f0c766] bg-[#2e2316]'
                        : 'border-[#c8a252]/25 bg-[#1f1811] hover:border-[#c8a252]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-display text-sm font-semibold text-[#fff1cf]">
                        <span style={{ color: c.color }}>{iconForClass(cid)}</span>
                        {c.name}
                      </span>
                      <span className="text-[11px] text-[#c7b99d]">{c.role}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#b8aa8d]">{c.tagline}</p>
                  </button>
                );
              })}
              <div className="rounded-lg border border-[#c8a252]/18 bg-[#120e0a]/80 px-3 py-2 text-[11px] text-[#a6987e]">
                Unlockable in Valenreach: <span className="text-[#e6cb86]">Guardian</span>,{' '}
                <span className="text-[#ffd666]">Paladin</span>, <span className="text-[#b87aff]">Necromancer</span>,{' '}
                <span className="text-[#ff8364]">Berserker</span>, <span className="text-[#ffb742]">Sunblade</span> &{' '}
                <span className="text-[#6ec5ff]">Spellblade</span>.
              </div>
            </div>
          </div>

          <div className="border-t border-[#c8a252]/20 pt-3 space-y-2">
            <div>
              <div className="text-[11px] font-semibold text-[#e6cb86]">Passive · {cls.passive.name}</div>
              <p className="text-[11px] text-[#c8bba0] leading-snug">{cls.passive.description}</p>
            </div>
            <div className="text-xs font-semibold text-[#e6cb86] pt-1">Base Attributes</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs tabular-nums">
              <div className="flex justify-between text-[#c8bba0]">
                <span>HP</span>
                <span className="text-[#fff1cf]">{cls.baseHp}</span>
              </div>
              <div className="flex justify-between text-[#c8bba0]">
                <span>MP</span>
                <span className="text-[#fff1cf]">{cls.baseMp}</span>
              </div>
              <div className="flex justify-between text-[#c8bba0]">
                <span>ATK</span>
                <span className="text-[#fff1cf]">{cls.baseAtk}</span>
              </div>
              <div className="flex justify-between text-[#c8bba0]">
                <span>DEF</span>
                <span className="text-[#fff1cf]">{cls.baseDef}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Appearance */}
        <div className="pointer-events-auto rpg-scroll w-full max-w-[300px] max-h-[68vh] overflow-y-auto rounded-xl border border-[#c8a252]/55 bg-[#17120d]/94 p-4 shadow-2xl space-y-4">
          <div>
            <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Body Frame</div>
            <div className="grid grid-cols-2 gap-2">
              {(['male', 'female'] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => onAppearanceChange({ ...appearance, gender: g })}
                  className={`rounded-md border py-2 text-xs font-semibold capitalize transition-colors ${
                    appearance.gender === g
                      ? 'border-[#f0c766] bg-[#2e2316] text-[#fff1cf]'
                      : 'border-[#c8a252]/25 bg-[#1f1811] text-[#c7b99d]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Skin Tone</div>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((tone) => (
                <button
                  key={tone}
                  onClick={() => onAppearanceChange({ ...appearance, skinTone: tone })}
                  style={{ backgroundColor: tone }}
                  className={`h-7 w-7 rounded-md border-2 transition-transform ${
                    appearance.skinTone === tone ? 'border-[#ffd973] scale-110' : 'border-[#33281d]'
                  }`}
                  aria-label={`Skin tone ${tone}`}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Hairstyle</div>
            <div className="grid grid-cols-2 gap-1.5">
              {HAIR_STYLE_NAMES.map((label, idx) => (
                <button
                  key={label}
                  onClick={() => onAppearanceChange({ ...appearance, hairStyle: idx })}
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap truncate ${
                    appearance.hairStyle === idx
                      ? 'border-[#f0c766] bg-[#2e2316] text-[#fff1cf]'
                      : 'border-[#c8a252]/25 bg-[#1f1811] text-[#c7b99d]'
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
                  onClick={() => onAppearanceChange({ ...appearance, hairColor: hc })}
                  style={{ backgroundColor: hc }}
                  className={`h-6 w-6 rounded-md border-2 transition-transform ${
                    appearance.hairColor === hc ? 'border-[#ffd973] scale-110' : 'border-[#33281d]'
                  }`}
                  aria-label={`Hair color ${hc}`}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Expression</div>
            <div className="grid grid-cols-3 gap-1.5">
              {FACE_NAMES.map((label, idx) => (
                <button
                  key={label}
                  onClick={() => onAppearanceChange({ ...appearance, face: idx })}
                  className={`rounded-md border py-1.5 text-[11px] font-medium transition-colors ${
                    appearance.face === idx
                      ? 'border-[#f0c766] bg-[#2e2316] text-[#fff1cf]'
                      : 'border-[#c8a252]/25 bg-[#1f1811] text-[#c7b99d]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#e6cb86] mb-1.5">Starting Outfit Trim</div>
            <div className="grid grid-cols-2 gap-1.5">
              {OUTFIT_COLORS.map((o, idx) => (
                <button
                  key={o.name}
                  onClick={() => onAppearanceChange({ ...appearance, outfit: idx })}
                  className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-[11px] transition-colors ${
                    appearance.outfit === idx
                      ? 'border-[#f0c766] bg-[#2e2316] text-[#fff1cf]'
                      : 'border-[#c8a252]/25 bg-[#1f1811] text-[#c7b99d]'
                  }`}
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm border border-black/40"
                    style={{ backgroundColor: o.primary }}
                  />
                  <span className="truncate">{o.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>
            <div className="mt-2 text-[10px] text-[#9e9177]">
              Armor dyes, capes, titles, and weapon transmogs can be customized in-game anytime.
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls: Rotate & Enter Game */}
      <div className="pointer-events-auto flex items-center justify-center gap-3">
        <button
          onClick={() => onRotate(-0.55)}
          className="rounded-lg border border-[#c8a252]/50 bg-[#17120d]/92 p-2.5 text-[#f0e2c2] hover:bg-[#2a2016] transition-colors"
          aria-label="Rotate Left"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          onClick={onCreate}
          className="rounded-lg border border-[#f5d382]/85 bg-[#c89636] px-8 py-3 text-sm font-bold text-[#1a130a] shadow-lg hover:bg-[#e0b252] transition-colors whitespace-nowrap"
        >
          Enter Valenreach
        </button>
        <button
          onClick={() => onRotate(0.55)}
          className="rounded-lg border border-[#c8a252]/50 bg-[#17120d]/92 p-2.5 text-[#f0e2c2] hover:bg-[#2a2016] transition-colors"
          aria-label="Rotate Right"
        >
          <RotateCw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
