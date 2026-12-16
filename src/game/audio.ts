/**
 * 零依赖 Web Audio 合成音效引擎
 * 在首次交互时唤醒 AudioContext，提供爽快Q弹的玩具风打击/互动反馈。
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(m: boolean) {
    this.muted = m;
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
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
    delay = 0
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public swordSlash(combo = 0) {
    const base = 360 + combo * 70;
    this.tone(base, 140, 0.12, 'triangle', 0.15);
    this.tone(base * 1.5, 220, 0.08, 'sine', 0.08);
  }

  public spearThrust() {
    this.tone(720, 260, 0.16, 'sawtooth', 0.09);
    this.tone(980, 520, 0.14, 'sine', 0.11);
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
