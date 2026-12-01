import { AlertSoundId, AmbientTrackConfig, AmbientTrackId } from '../types/clock';

export const AMBIENT_TRACKS: AmbientTrackConfig[] = [
  { id: 'rain', label: 'Pluie', description: 'Averse douce et régulière' },
  { id: 'forest', label: 'Forêt', description: 'Feuillage et chants lointains' },
  { id: 'ocean', label: 'Océan', description: 'Ressac lent des vagues' },
  { id: 'white-noise', label: 'Bruit blanc', description: 'Souffle apaisant calibré' },
  { id: 'fireplace', label: 'Cheminée', description: 'Crépitement chaleureux' },
  { id: 'soft-wind', label: 'Vent doux', description: 'Brise légère et fluide' },
];

export const ALERT_SOUNDS: { id: AlertSoundId; label: string }[] = [
  { id: 'carillon', label: 'Carillon doux' },
  { id: 'cristal', label: 'Éveil cristallin' },
  { id: 'horizon', label: 'Horizon harmonique' },
  { id: 'impulsion', label: 'Impulsion claire' },
];

interface TrackNodes {
  gainNode: GainNode;
  cleanup: () => void;
}

class SoftSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private trackNodes = new Map<AmbientTrackId, TrackNodes>();
  private noiseBuffer: AudioBuffer | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private alarmInterval: number | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.7;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.pinkBuffer && this.pinkBuffer.sampleRate === ctx.sampleRate) {
      return this.pinkBuffer;
    }
    const length = ctx.sampleRate * 5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    this.pinkBuffer = buffer;
    return buffer;
  }

  public setMasterVolume(volume: number, isMuted: boolean) {
    if (!this.ctx || !this.masterGain) return;
    const target = isMuted ? 0 : Math.max(0, Math.min(1, volume));
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  public syncAmbientState(
    activeTracks: Record<AmbientTrackId, boolean>,
    volumes: Record<AmbientTrackId, number>,
    masterVolume: number,
    isMuted: boolean
  ) {
    const anyActive = Object.values(activeTracks).some(Boolean);
    if (!anyActive && !this.ctx) return;

    if (anyActive) {
      this.ensureContext();
    }
    if (!this.ctx || !this.masterGain) return;

    this.setMasterVolume(masterVolume, isMuted);

    (Object.keys(activeTracks) as AmbientTrackId[]).forEach((trackId) => {
      const isActive = activeTracks[trackId];
      const vol = volumes[trackId] ?? 0.6;
      if (isActive) {
        this.startOrUpdateTrack(trackId, vol);
      } else {
        this.stopTrack(trackId);
      }
    });
  }

  private startOrUpdateTrack(trackId: AmbientTrackId, volume: number) {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const existing = this.trackNodes.get(trackId);
    if (existing) {
      existing.gainNode.gain.setTargetAtTime(volume, ctx.currentTime, 0.08);
      return;
    }

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
    gainNode.gain.setTargetAtTime(volume, ctx.currentTime, 0.12);
    gainNode.connect(this.masterGain);

    const cleanups: (() => void)[] = [];

    if (trackId === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 380;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3400;

      src.connect(hp);
      hp.connect(lp);
      lp.connect(gainNode);
      src.start();

      // Subtle raindrop texture
      const dropInterval = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (Math.random() > 0.55) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const dropGain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(900 + Math.random() * 1400, t);
        osc.frequency.exponentialRampToValueAtTime(420, t + 0.045);
        dropGain.gain.setValueAtTime(0.0001, t);
        dropGain.gain.linearRampToValueAtTime(0.035, t + 0.004);
        dropGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        osc.connect(dropGain);
        dropGain.connect(gainNode);
        osc.start(t);
        osc.stop(t + 0.06);
      }, 140);

      cleanups.push(() => {
        window.clearInterval(dropInterval);
        try { src.stop(); } catch {}
        src.disconnect();
      });
    } else if (trackId === 'ocean') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 480;
      lp.Q.value = 0.7;

      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.55;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11; // ~9s wave cycle

      const lfoFilterDepth = ctx.createGain();
      lfoFilterDepth.gain.value = 340;

      const lfoAmpDepth = ctx.createGain();
      lfoAmpDepth.gain.value = 0.35;

      lfo.connect(lfoFilterDepth);
      lfoFilterDepth.connect(lp.frequency);

      lfo.connect(lfoAmpDepth);
      lfoAmpDepth.connect(waveGain.gain);

      src.connect(lp);
      lp.connect(waveGain);
      waveGain.connect(gainNode);

      src.start();
      lfo.start();

      cleanups.push(() => {
        try { src.stop(); } catch {}
        try { lfo.stop(); } catch {}
        src.disconnect();
        lfo.disconnect();
      });
    } else if (trackId === 'forest') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 620;
      bp.Q.value = 0.8;

      const breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.45;

      src.connect(bp);
      bp.connect(breezeGain);
      breezeGain.connect(gainNode);
      src.start();

      const birdInterval = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (Math.random() > 0.38) return;
        const t = this.ctx.currentTime;
        const baseFreq = 2100 + Math.random() * 1400;
        const notes = Math.random() > 0.5 ? 2 : 3;
        for (let i = 0; i < notes; i++) {
          const start = t + i * 0.11;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq + i * 180, start);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.16, start + 0.06);
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(0.04, start + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);
          osc.connect(g);
          g.connect(gainNode);
          osc.start(start);
          osc.stop(start + 0.095);
        }
      }, 1500);

      cleanups.push(() => {
        window.clearInterval(birdInterval);
        try { src.stop(); } catch {}
        src.disconnect();
      });
    } else if (trackId === 'white-noise') {
      const src = ctx.createBufferSource();
      src.buffer = this.getWhiteNoiseBuffer(ctx);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 4200;

      const level = ctx.createGain();
      level.gain.value = 0.28;

      src.connect(lp);
      lp.connect(level);
      level.connect(gainNode);
      src.start();

      cleanups.push(() => {
        try { src.stop(); } catch {}
        src.disconnect();
      });
    } else if (trackId === 'fireplace') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;

      const hearthGain = ctx.createGain();
      hearthGain.gain.value = 0.9;

      src.connect(lp);
      lp.connect(hearthGain);
      hearthGain.connect(gainNode);
      src.start();

      const crackleInterval = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (Math.random() > 0.65) return;
        const t = this.ctx.currentTime;
        const popSrc = this.ctx.createBufferSource();
        popSrc.buffer = this.getWhiteNoiseBuffer(this.ctx);

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800 + Math.random() * 2800;
        bp.Q.value = 3.5;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.12 + Math.random() * 0.14, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);

        popSrc.connect(bp);
        bp.connect(g);
        g.connect(gainNode);
        popSrc.start(t, Math.random() * 2, 0.03);
      }, 110);

      cleanups.push(() => {
        window.clearInterval(crackleInterval);
        try { src.stop(); } catch {}
        src.disconnect();
      });
    } else if (trackId === 'soft-wind') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 380;
      bp.Q.value = 2.2;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;

      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 200;

      lfo.connect(lfoDepth);
      lfoDepth.connect(bp.frequency);

      const windGain = ctx.createGain();
      windGain.gain.value = 0.85;

      src.connect(bp);
      bp.connect(windGain);
      windGain.connect(gainNode);

      src.start();
      lfo.start();

      cleanups.push(() => {
        try { src.stop(); } catch {}
        try { lfo.stop(); } catch {}
        src.disconnect();
        lfo.disconnect();
      });
    }

    this.trackNodes.set(trackId, {
      gainNode,
      cleanup: () => {
        cleanups.forEach((fn) => fn());
        gainNode.disconnect();
      },
    });
  }

  private stopTrack(trackId: AmbientTrackId) {
    const existing = this.trackNodes.get(trackId);
    if (!existing || !this.ctx) return;
    const ctx = this.ctx;
    this.trackNodes.delete(trackId);
    existing.gainNode.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    window.setTimeout(() => {
      existing.cleanup();
    }, 350);
  }

  public playAlertPattern(soundId: AlertSoundId, masterVolume: number, isMuted: boolean) {
    if (isMuted || masterVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    this.setMasterVolume(masterVolume, isMuted);

    const t = ctx.currentTime;

    const triggerTone = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'sine',
      peak = 0.25
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t + startOffset);
      g.gain.setValueAtTime(0.0001, t + startOffset);
      g.gain.linearRampToValueAtTime(peak, t + startOffset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + startOffset + duration);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + startOffset);
      osc.stop(t + startOffset + duration + 0.03);
    };

    if (soundId === 'carillon') {
      triggerTone(523.25, 0, 0.7, 'sine', 0.25); // C5
      triggerTone(659.25, 0.18, 0.7, 'sine', 0.23); // E5
      triggerTone(783.99, 0.36, 0.9, 'sine', 0.22); // G5
      triggerTone(1046.5, 0.56, 1.1, 'sine', 0.2); // C6
    } else if (soundId === 'cristal') {
      triggerTone(880, 0, 0.45, 'triangle', 0.22);
      triggerTone(1174.66, 0.14, 0.45, 'triangle', 0.2);
      triggerTone(1318.51, 0.28, 0.7, 'sine', 0.22);
    } else if (soundId === 'horizon') {
      triggerTone(440, 0, 0.9, 'sine', 0.22);
      triggerTone(554.37, 0.05, 0.9, 'sine', 0.18);
      triggerTone(659.25, 0.25, 1.0, 'sine', 0.22);
    } else {
      // impulsion
      triggerTone(880, 0, 0.14, 'sine', 0.26);
      triggerTone(880, 0.2, 0.14, 'sine', 0.26);
      triggerTone(1046.5, 0.4, 0.3, 'sine', 0.28);
    }
  }

  public startRingingLoop(soundId: AlertSoundId, masterVolume: number, isMuted: boolean) {
    this.stopRingingLoop();
    this.playAlertPattern(soundId, masterVolume, isMuted);
    this.alarmInterval = window.setInterval(() => {
      this.playAlertPattern(soundId, masterVolume, isMuted);
    }, 2000);
  }

  public stopRingingLoop() {
    if (this.alarmInterval !== null) {
      window.clearInterval(this.alarmInterval);
      this.alarmInterval = null;
    }
  }

  public dispose() {
    this.stopRingingLoop();
    this.trackNodes.forEach((node) => node.cleanup());
    this.trackNodes.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const soundEngine = new SoftSoundEngine();
