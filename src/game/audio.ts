import { CastleMusic, type Cue } from './music.ts';

/**
 * 零依赖 Web Audio 合成音效引擎
 * 在首次交互时唤醒 AudioContext，提供爽快Q弹的玩具风打击/互动反馈。
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private music = new CastleMusic();
  private effects?: GainNode;
  private listening = false;

  private visibility = () => {
    if (!this.ctx) return;
    if (document.hidden || this.muted) this.music.stop();
    if (this.effects) this.effects.gain.value = document.hidden || this.muted ? 0 : 1;
  };

  private unlock = () => {
    window.removeEventListener('pointerdown', this.unlock);
    window.removeEventListener('keydown', this.unlock);
    this.ensureCtx();
  };

  public score(zone: Cue, boss: boolean, playing: boolean) {
    if (typeof window === 'undefined') return;
    if (!playing || this.muted || document.hidden) {
      this.music.stop();
      return;
    }
    if (!this.ctx && !this.listening) {
      this.listening = true;
      window.addEventListener('pointerdown', this.unlock);
      window.addEventListener('keydown', this.unlock);
    }
    if (this.ctx?.state === 'running') this.music.request(this.ctx, zone, boss);
  }

  public setMuted(m: boolean) {
    this.muted = m;
    this.visibility();
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined' || document.hidden) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
          this.effects = this.ctx.createGain();
          this.effects.connect(this.ctx.destination);
          document.addEventListener('visibilitychange', this.visibility);
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0,
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.effects!);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public knock(high: boolean) {
    const pitch = high ? 784 : 294;
    this.tone(pitch * 2, pitch * 1.93, 0.085, 'triangle', 0.09);
    this.tone(pitch, pitch * 0.98, 0.46, 'sine', 0.18);
  }

  public mopSweep() {
    this.tone(300, 480, 0.11, 'sine', 0.11);
    this.tone(520, 740, 0.1, 'triangle', 0.09, 0.05);
  }

  public cleanPop() {
    this.tone(520, 880, 0.09, 'sine', 0.13);
    this.tone(780, 1240, 0.11, 'sine', 0.1, 0.05);
  }

  public enemyHit() {
    this.tone(190, 75, 0.11, 'square', 0.12);
    this.tone(320, 120, 0.09, 'triangle', 0.14);
  }

  public playerHurt() {
    this.tone(160, 65, 0.2, 'sawtooth', 0.16);
  }

  public dodgeRoll() {
    this.tone(240, 110, 0.13, 'sine', 0.1);
  }

  public healChime() {
    this.tone(523.25, 523.25, 0.12, 'sine', 0.11, 0);
    this.tone(659.25, 659.25, 0.14, 'sine', 0.11, 0.07);
    this.tone(783.99, 783.99, 0.18, 'sine', 0.12, 0.14);
  }

  public chestFanfare() {
    const notes = [440, 493.88, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.tone(n, n, idx === notes.length - 1 ? 0.35 : 0.11, 'triangle', 0.13, idx * 0.09);
    });
  }

  public victoryFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n, idx === 3 ? 0.45 : 0.14, 'triangle', 0.15, idx * 0.11);
    });
  }

  public uiBlip() {
    this.tone(580, 680, 0.06, 'sine', 0.08);
  }
}

export const sound = new SoundEngine();
