import { AudioSettings, RadioStationId } from '../types/game';
import { LANDMARKS } from '../data/mamelodiWorld';

interface SpatialSourceNode {
  id: string;
  panner: PannerNode;
  gain: GainNode;
  x: number;
  z: number;
  ambientType: string;
}

export class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bassBoostFilter: BiquadFilterNode | null = null;

  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private tireNoiseNode: AudioBufferSourceNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;

  private spatialHubs: SpatialSourceNode[] = [];
  private schedulerTimer: number | null = null;
  private stepIndex = 0;
  private initialized = false;
  private bassLevel = 4;
  private settings: AudioSettings = {
    masterVolume: 0.75,
    musicVolume: 0.65,
    sfxVolume: 0.85,
    muted: false,
    station: 'amapiano',
  };

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.bassBoostFilter = this.ctx.createBiquadFilter();
    this.bassBoostFilter.type = 'lowshelf';
    this.bassBoostFilter.frequency.value = 110;
    this.bassBoostFilter.gain.value = this.bassLevel * 2.2;

    this.musicGain.connect(this.bassBoostFilter);
    this.bassBoostFilter.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.setupEngineSynth();
    this.setupTireScreech();
    this.setupSpatialLandmarks();
    this.applySettings(this.settings);
    this.startBeatScheduler();
    this.initialized = true;
  }

  private setupEngineSynth(): void {
    if (!this.ctx || !this.sfxGain) return;
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineGain = this.ctx.createGain();

    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';
    this.engineOsc1.frequency.value = 54;
    this.engineOsc2.frequency.value = 27;

    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 240;
    this.engineFilter.Q.value = 2.5;

    this.engineGain.gain.value = 0.0;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  private setupTireScreech(): void {
    if (!this.ctx || !this.sfxGain) return;
    const bufferSize = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.tireNoiseNode = this.ctx.createBufferSource();
    this.tireNoiseNode.buffer = buffer;
    this.tireNoiseNode.loop = true;

    this.tireFilter = this.ctx.createBiquadFilter();
    this.tireFilter.type = 'bandpass';
    this.tireFilter.frequency.value = 1450;
    this.tireFilter.Q.value = 5.0;

    this.tireGain = this.ctx.createGain();
    this.tireGain.gain.value = 0;

    this.tireNoiseNode.connect(this.tireFilter);
    this.tireFilter.connect(this.tireGain);
    this.tireGain.connect(this.sfxGain);
    this.tireNoiseNode.start();
  }

  private setupSpatialLandmarks(): void {
    if (!this.ctx || !this.sfxGain) return;
    for (const lm of LANDMARKS) {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 12;
      panner.maxDistance = 120;
      panner.rolloffFactor = 1.4;
      panner.positionX.value = lm.x;
      panner.positionY.value = 1.5;
      panner.positionZ.value = lm.z;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.08;
      panner.connect(this.sfxGain);
      gain.connect(panner);

      // Subtle continuous atmospheric drone per zone
      const osc = this.ctx.createOscillator();
      osc.type = lm.ambientType === 'shisanyama' ? 'sine' : 'triangle';
      osc.frequency.value =
        lm.ambientType === 'shisanyama'
          ? 55
          : lm.ambientType === 'taxi_rank'
            ? 110
            : 82.4;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      osc.connect(filter);
      filter.connect(gain);
      osc.start();

      this.spatialHubs.push({
        id: lm.id,
        panner,
        gain,
        x: lm.x,
        z: lm.z,
        ambientType: lm.ambientType,
      });
    }
  }

  public applySettings(next: AudioSettings, bassLevel?: number): void {
    this.settings = { ...next };
    if (typeof bassLevel === 'number') {
      this.bassLevel = bassLevel;
    }
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const masterVal = next.muted ? 0 : next.masterVolume;
    this.masterGain.gain.setTargetAtTime(masterVal, now, 0.04);
    this.musicGain.gain.setTargetAtTime(
      next.station === 'street' ? 0 : next.musicVolume * 0.65,
      now,
      0.05,
    );
    this.sfxGain.gain.setTargetAtTime(next.sfxVolume, now, 0.04);
    if (this.bassBoostFilter) {
      this.bassBoostFilter.gain.setTargetAtTime(this.bassLevel * 2.4, now, 0.08);
    }
  }

  public updateListenerAndVehicle(params: {
    camX: number;
    camY: number;
    camZ: number;
    fwdX: number;
    fwdY: number;
    fwdZ: number;
    isDriving: boolean;
    speedKmh: number;
    rpm: number;
    driftAmount: number;
  }): void {
    if (!this.ctx) return;
    const listener = this.ctx.listener;
    if (listener.positionX) {
      listener.positionX.value = params.camX;
      listener.positionY.value = params.camY;
      listener.positionZ.value = params.camZ;
      listener.forwardX.value = params.fwdX;
      listener.forwardY.value = params.fwdY;
      listener.forwardZ.value = params.fwdZ;
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    }

    const now = this.ctx.currentTime;
    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
      if (params.isDriving) {
        const rpmRatio = Math.min(1, Math.max(0, params.rpm / 6500));
        const baseFreq = 44 + rpmRatio * 105;
        this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
        this.engineOsc2.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
        this.engineFilter.frequency.setTargetAtTime(190 + rpmRatio * 680, now, 0.06);
        this.engineGain.gain.setTargetAtTime(0.06 + rpmRatio * 0.075, now, 0.06);
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    if (this.tireGain && this.tireFilter) {
      const screech = params.isDriving ? Math.min(1, Math.max(0, params.driftAmount)) : 0;
      this.tireGain.gain.setTargetAtTime(screech * 0.14, now, 0.03);
      this.tireFilter.frequency.setTargetAtTime(1250 + screech * 650, now, 0.05);
    }
  }

  private startBeatScheduler(): void {
    if (this.schedulerTimer !== null) window.clearInterval(this.schedulerTimer);
    // 16th-note pulse at ~114 BPM => ~131ms per step
    this.schedulerTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (this.settings.muted || this.settings.station === 'street') return;
      this.triggerBeatStep(this.settings.station, this.stepIndex);
      this.stepIndex = (this.stepIndex + 1) % 16;
    }, 132);
  }

  private triggerBeatStep(station: RadioStationId, step: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    if (station === 'amapiano') {
      // Four-on-the-floor warm kick
      if (step % 4 === 0) {
        this.playKick(now, 118, 44, 0.24, 0.34);
      }
      // Signature crisp amapiano shaker on every 16th with groove accent
      this.playShaker(now, step % 2 === 0 ? 0.07 : 0.13);
      // Deep Amapiano Log Drum bassline on syncopated steps
      const logNotes: Record<number, number> = {
        0: 65.41,
        3: 65.41,
        6: 77.78,
        8: 58.27,
        11: 77.78,
        14: 87.31,
      };
      if (logNotes[step]) {
        this.playLogDrum(now, logNotes[step], 0.22 + this.bassLevel * 0.025);
      }
      // Rhodes chord stabs on beat 0 and 10
      if (step === 0 || step === 10) {
        this.playChordPad(now, step === 0 ? [261.63, 311.13, 392.0, 466.16] : [233.08, 293.66, 349.23, 415.3]);
      }
    } else if (station === 'kwaito') {
      // Classic Kwaito 106-110 BPM bounce kick & clap
      if (step === 0 || step === 4 || step === 8 || step === 12 || step === 14) {
        this.playKick(now, 105, 40, 0.26, 0.38);
      }
      if (step === 4 || step === 12) {
        this.playClap(now, 0.14);
      }
      if (step % 2 === 1) {
        this.playShaker(now, 0.06);
      }
      // Heavy Kwaito organ/square bass riff
      const kwaitoBass: Record<number, number> = {
        0: 55.0,
        2: 55.0,
        6: 65.41,
        8: 73.42,
        11: 65.41,
        14: 49.0,
      };
      if (kwaitoBass[step]) {
        this.playKwaitoBass(now, kwaitoBass[step], 0.18 + this.bassLevel * 0.02);
      }
      if (step === 0 || step === 6) {
        this.playChordPad(now, [220, 261.63, 329.63]);
      }
    }
  }

  private playKick(time: number, startFreq: number, endFreq: number, dur: number, amp: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur * 0.6);
    g.gain.setValueAtTime(amp, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur);
  }

  private playLogDrum(time: number, freq: number, amp: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const click = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.65, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.055);
    click.type = 'triangle';
    click.frequency.setValueAtTime(freq * 3, time);
    const clickGain = this.ctx.createGain();
    clickGain.gain.setValueAtTime(amp * 0.35, time);
    clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    g.gain.setValueAtTime(amp, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(g);
    click.connect(clickGain);
    clickGain.connect(this.musicGain);
    g.connect(this.musicGain);

    osc.start(time);
    click.start(time);
    osc.stop(time + 0.3);
    click.stop(time + 0.05);
  }

  private playKwaitoBass(time: number, freq: number, amp: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, time);
    filter.frequency.exponentialRampToValueAtTime(120, time + 0.2);
    g.gain.setValueAtTime(amp, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  private playChordPad(time: number, freqs: number[]): void {
    if (!this.ctx || !this.musicGain) return;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, time);
      g.gain.setValueAtTime(0.032, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.48);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.5);
    }
  }

  private playShaker(time: number, amp: number): void {
    if (!this.ctx || !this.musicGain) return;
    const len = Math.floor(this.ctx.sampleRate * 0.04);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(time);
  }

  private playClap(time: number, amp: number): void {
    if (!this.ctx || !this.musicGain) return;
    const len = Math.floor(this.ctx.sampleRate * 0.09);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.musicGain);
    src.start(time);
  }

  public playHorn(x?: number, z?: number): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(415, now);
    osc2.frequency.setValueAtTime(523.25, now);

    g.gain.setValueAtTime(0.11, now);
    g.gain.setValueAtTime(0.11, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    if (typeof x === 'number' && typeof z === 'number') {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.refDistance = 10;
      panner.maxDistance = 140;
      panner.positionX.value = x;
      panner.positionY.value = 1;
      panner.positionZ.value = z;
      osc1.connect(g);
      osc2.connect(g);
      g.connect(panner);
      panner.connect(this.sfxGain);
    } else {
      osc1.connect(g);
      osc2.connect(g);
      g.connect(this.sfxGain);
    }
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.25);
    osc2.stop(now + 0.25);
  }

  public playHydraulics(): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(800, now + 0.24);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  public playBump(intensity = 0.7): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
    g.gain.setValueAtTime(Math.min(0.35, 0.22 * intensity), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playTripChime(type: 'pickup' | 'complete' | 'alert' = 'pickup'): void {
    this.init();
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes =
      type === 'complete'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'alert'
          ? [440, 349.23]
          : [523.25, 783.99];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      g.gain.setValueAtTime(0.12, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.24);
    });
  }

  public playFootstep(sprinting: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(sprinting ? 140 : 105, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.06);
    g.gain.setValueAtTime(sprinting ? 0.065 : 0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public dispose(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.tireNoiseNode?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.initialized = false;
  }
}
