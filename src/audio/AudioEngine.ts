export type SfxKind =
  | 'shoot'
  | 'dash'
  | 'hit'
  | 'hurt'
  | 'roar'
  | 'laser'
  | 'phase'
  | 'adrenaline'
  | 'rage'
  | 'heal'
  | 'victory'
  | 'death'
  | 'telegraph';

/** Procedural WebAudio synthesizer for SFX and beat-synced boss music. */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  sfxVolume = 0.45;
  musicVolume = 0.28;

  // Beat bus for music-synced bosses (Providence, Supreme Calamitas)
  private bpm = 140;
  private musicPlaying = false;
  private beatAcc = 0;
  private stepIdx = 0;
  private rootMidi = 45; // A2
  private scale: number[] = [0, 2, 3, 7, 8, 10];
  beatIndex = 0;
  beatJustFired = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.musicGain.gain.value = this.musicVolume;
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setVolumes(sfx: number, music: number): void {
    this.sfxVolume = sfx;
    this.musicVolume = music;
    if (this.sfxGain) this.sfxGain.gain.value = sfx;
    if (this.musicGain) this.musicGain.gain.value = music;
  }

  startBossMusic(bpm: number, rootMidi = 45, intensity = 1): void {
    this.bpm = bpm;
    this.rootMidi = rootMidi;
    this.scale = intensity >= 2 ? [0, 1, 3, 6, 7, 10] : [0, 2, 3, 5, 7, 10];
    this.musicPlaying = true;
    this.beatAcc = 0;
    this.stepIdx = 0;
    this.beatIndex = 0;
  }

  stopMusic(): void {
    this.musicPlaying = false;
  }

  /** Called every 60Hz tick; fires rhythmic synth notes and sets `beatJustFired` on quarter notes. */
  tick(dt = 1 / 60): void {
    this.beatJustFired = false;
    if (!this.musicPlaying) return;
    const sixteenth = 60 / this.bpm / 4;
    this.beatAcc += dt;
    if (this.beatAcc >= sixteenth) {
      this.beatAcc -= sixteenth;
      const step = this.stepIdx++;
      if (step % 4 === 0) {
        this.beatIndex++;
        this.beatJustFired = true;
      }
      this.playMusicStep(step);
    }
  }

  private midiToFreq(m: number): number {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  private playMusicStep(step: number): void {
    if (!this.ctx || !this.musicGain || this.musicVolume <= 0.005 || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;
    // Driving bass on 8th notes
    if (step % 2 === 0) {
      const pattern = [0, 0, 3, 0, 4, 3, 2, 1];
      const degree = pattern[(step >> 1) % pattern.length];
      const note = this.rootMidi + this.scale[degree % this.scale.length];
      this.tone(this.midiToFreq(note), 'sawtooth', 0.11, 0.14, this.musicGain, now, 650);
    }
    // Kick on beat 0, 4, 8, 12
    if (step % 4 === 0) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.12);
    }
    // Arpeggio lead on off-beats
    if (step % 4 === 2 || step % 16 === 15) {
      const arp = [0, 2, 3, 5, 4, 2, 1, 3];
      const deg = arp[(step >> 2) % arp.length];
      const note = this.rootMidi + 24 + this.scale[deg % this.scale.length];
      this.tone(this.midiToFreq(note), 'triangle', 0.09, 0.08, this.musicGain, now, 2200);
    }
  }

  private tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number,
    dest: GainNode,
    now: number,
    filterHz?: number,
    endFreq?: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    if (filterHz) {
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filterHz, now);
      osc.connect(f).connect(g).connect(dest);
    } else {
      osc.connect(g).connect(dest);
    }
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  play(kind: SfxKind): void {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.005 || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;
    const dest = this.sfxGain;
    switch (kind) {
      case 'shoot':
        this.tone(540 + Math.random() * 120, 'triangle', 0.06, 0.12, dest, now, undefined, 220);
        break;
      case 'hit':
        this.tone(180 + Math.random() * 60, 'square', 0.04, 0.07, dest, now, 900, 90);
        break;
      case 'dash':
        this.tone(420, 'sine', 0.13, 0.22, dest, now, undefined, 980);
        break;
      case 'hurt':
        this.tone(150, 'sawtooth', 0.22, 0.3, dest, now, 500, 55);
        break;
      case 'roar':
        this.tone(110, 'sawtooth', 0.48, 0.28, dest, now, 420, 48);
        this.tone(165, 'square', 0.42, 0.14, dest, now, 600, 62);
        break;
      case 'laser':
        this.tone(760, 'sawtooth', 0.34, 0.22, dest, now, 1800, 220);
        break;
      case 'phase':
        this.tone(240, 'sawtooth', 0.5, 0.25, dest, now, 1400, 620);
        this.tone(480, 'triangle', 0.5, 0.2, dest, now, undefined, 960);
        break;
      case 'adrenaline':
        this.tone(520, 'sine', 0.3, 0.25, dest, now, undefined, 1320);
        break;
      case 'rage':
        this.tone(190, 'sawtooth', 0.32, 0.25, dest, now, 900, 380);
        break;
      case 'heal':
        this.tone(660, 'sine', 0.22, 0.2, dest, now, undefined, 1040);
        break;
      case 'telegraph':
        this.tone(880, 'sine', 0.09, 0.1, dest, now, undefined, 1180);
        break;
      case 'victory':
        this.tone(440, 'triangle', 0.25, 0.24, dest, now);
        this.tone(554, 'triangle', 0.3, 0.24, dest, now + 0.12);
        this.tone(659, 'triangle', 0.45, 0.28, dest, now + 0.24);
        break;
      case 'death':
        this.tone(220, 'sawtooth', 0.55, 0.3, dest, now, 600, 45);
        break;
    }
  }
}
