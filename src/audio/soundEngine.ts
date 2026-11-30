class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.playTone(540, 0.06, 'triangle', 0.05);
  }

  selectDistrict() {
    this.playTone(420, 0.09, 'sine', 0.06);
    this.playTone(630, 0.11, 'sine', 0.05, 0.04);
  }

  countTick() {
    this.playTone(760, 0.04, 'square', 0.02);
  }

  seatDeclared(isPlayer = false) {
    if (isPlayer) {
      this.playTone(523.25, 0.14, 'triangle', 0.08);
      this.playTone(659.25, 0.16, 'triangle', 0.08, 0.06);
      this.playTone(783.99, 0.22, 'triangle', 0.09, 0.12);
    } else {
      this.playTone(440, 0.09, 'sine', 0.04);
    }
  }

  allianceSeal() {
    this.playTone(392, 0.14, 'triangle', 0.07);
    this.playTone(493.88, 0.16, 'triangle', 0.07, 0.08);
    this.playTone(587.33, 0.24, 'triangle', 0.08, 0.16);
  }

  oathFanfare() {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.42, 'triangle', 0.09, idx * 0.11);
    });
  }

  alert() {
    this.playTone(310, 0.14, 'sawtooth', 0.04);
    this.playTone(260, 0.18, 'sawtooth', 0.04, 0.1);
  }
}

export const soundEngine = new SoundEngine();
