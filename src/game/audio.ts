export type MusicTrack = 'menu' | 'town' | 'wilds' | 'dungeon' | 'combat';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentTrack: MusicTrack | null = null;
  private loopTimer: number | null = null;
  private stepIdx = 0;

  musicVolume = 0.35;
  sfxVolume = 0.65;
  muted = false;

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  applyVolumes() {
    if (!this.musicGain || !this.sfxGain || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.28, t, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume * 0.45, t, 0.04);
  }

  setSettings(music: number, sfx: number, muted: boolean) {
    this.musicVolume = music;
    this.sfxVolume = sfx;
    this.muted = muted;
    this.applyVolumes();
  }

  playMusic(track: MusicTrack) {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIdx = 0;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }

    const patterns: Record<MusicTrack, { tempo: number; notes: number[]; bass: number[]; wave: OscillatorType }> = {
      menu: {
        tempo: 460,
        notes: [261.6, 329.6, 392.0, 493.9, 523.3, 493.9, 392.0, 329.6, 293.7, 349.2, 440.0, 523.3, 392.0, 329.6, 293.7, 246.9],
        bass: [130.8, 130.8, 146.8, 164.8],
        wave: 'triangle',
      },
      town: {
        tempo: 390,
        notes: [293.7, 370.0, 440.0, 587.3, 440.0, 370.0, 329.6, 440.0, 293.7, 329.6, 370.0, 440.0, 493.9, 440.0, 370.0, 329.6],
        bass: [146.8, 164.8, 123.5, 110.0],
        wave: 'triangle',
      },
      wilds: {
        tempo: 360,
        notes: [261.6, 329.6, 392.0, 523.3, 440.0, 392.0, 329.6, 349.2, 392.0, 440.0, 523.3, 587.3, 523.3, 440.0, 392.0, 329.6],
        bass: [130.8, 174.6, 196.0, 130.8],
        wave: 'sine',
      },
      dungeon: {
        tempo: 420,
        notes: [220.0, 233.1, 261.6, 220.0, 196.0, 220.0, 261.6, 293.7, 220.0, 196.0, 174.6, 196.0, 220.0, 164.8, 174.6, 196.0],
        bass: [110.0, 98.0, 87.3, 82.4],
        wave: 'sawtooth',
      },
      combat: {
        tempo: 220,
        notes: [220.0, 220.0, 261.6, 293.7, 329.6, 293.7, 261.6, 220.0, 196.0, 196.0, 246.9, 293.7, 329.6, 261.6, 246.9, 196.0],
        bass: [110.0, 110.0, 98.0, 123.5],
        wave: 'triangle',
      },
    };

    const p = patterns[track];
    this.loopTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = p.notes[this.stepIdx % p.notes.length];
      this.tone(freq, p.wave, now, p.tempo / 1000 * 1.15, track === 'dungeon' ? 0.08 : 0.14, this.musicGain, track === 'dungeon' ? 700 : 1800);
      if (this.stepIdx % 4 === 0) {
        const bFreq = p.bass[Math.floor(this.stepIdx / 4) % p.bass.length];
        this.tone(bFreq, 'sine', now, (p.tempo / 1000) * 3.8, 0.2, this.musicGain, 500);
      }
      this.stepIdx++;
    }, p.tempo);
  }

  private tone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    dur: number,
    gainVal: number,
    dest: AudioNode,
    cutoff = 2400,
    endFreq?: number
  ) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + dur);
    }
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainVal, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  private noise(dur: number, gainVal: number, cutoff: number) {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  sfxSwing() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.noise(0.14, 0.24, 900);
    this.tone(240, 'triangle', this.ctx.currentTime, 0.12, 0.12, this.sfxGain, 1200, 110);
  }

  sfxHit(crit = false) {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.noise(0.09, crit ? 0.35 : 0.2, crit ? 1800 : 1200);
    this.tone(crit ? 190 : 150, 'sawtooth', now, 0.11, crit ? 0.25 : 0.16, this.sfxGain, 1600, 58);
    if (crit) {
      this.tone(880, 'triangle', now + 0.02, 0.18, 0.16, this.sfxGain, 3200, 1320);
    }
  }

  sfxMagic() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(520, 'sine', now, 0.28, 0.2, this.sfxGain, 2800, 180);
    this.tone(780, 'triangle', now + 0.04, 0.22, 0.14, this.sfxGain, 3200, 1040);
  }

  sfxHeal() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.3, 659.3, 784.0, 1046.5].forEach((f, i) => {
      this.tone(f, 'sine', now + i * 0.065, 0.34, 0.16, this.sfxGain!, 3200);
    });
  }

  sfxDodge() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    this.noise(0.18, 0.22, 650);
  }

  sfxShield() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.noise(0.08, 0.24, 2100);
    this.tone(420, 'triangle', now, 0.14, 0.22, this.sfxGain, 2800, 680);
    this.tone(840, 'sine', now + 0.015, 0.18, 0.14, this.sfxGain, 3200, 560);
  }

  sfxLoot() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(660, 'triangle', now, 0.14, 0.18, this.sfxGain, 3400);
    this.tone(990, 'triangle', now + 0.08, 0.2, 0.18, this.sfxGain, 3600);
  }

  sfxLevelUp() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [392.0, 493.9, 587.3, 784.0].forEach((f, i) => {
      this.tone(f, 'triangle', now + i * 0.11, 0.55, 0.24, this.sfxGain!, 3200);
    });
  }

  sfxBossHorn() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(110, 'sawtooth', now, 0.75, 0.24, this.sfxGain, 420, 82);
  }

  sfxUi() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(620, 'triangle', now, 0.065, 0.1, this.sfxGain, 2400, 740);
  }

  sfxNpc() {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(360, 'triangle', now, 0.1, 0.12, this.sfxGain, 1500, 420);
    this.tone(480, 'triangle', now + 0.09, 0.12, 0.11, this.sfxGain, 1600, 440);
  }
}

export const soundEngine = new SoundEngine();
