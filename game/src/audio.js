// Procedural WebAudio sounds: marble roll, wall thock, core chime, well gulp,
// exit fanfare. No audio files, nothing loaded over the network.

export class VaultAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensureContext() {
    if (!this.ctx && typeof window !== 'undefined' && window.AudioContext) {
      this.ctx = new window.AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freqFrom, freqTo, seconds, type = 'sine', gainPeak = 0.16, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + seconds + 0.05);
  }
  playTiltWhoosh() { this.tone(180, 520, 0.22, 'triangle', 0.07); }
  playWallThock() { this.tone(150, 70, 0.12, 'square', 0.10); }
  playCoreChime(nth = 0) { this.tone(660 + nth * 160, 990 + nth * 160, 0.28, 'sine', 0.16); this.tone(1320 + nth * 160, 1760, 0.2, 'sine', 0.06, 0.05); }
  playWellGulp() { this.tone(700, 90, 0.45, 'sawtooth', 0.10); }
  playGateUnlock() { this.tone(440, 440, 0.12, 'triangle', 0.14); this.tone(880, 880, 0.3, 'triangle', 0.14, 0.13); }
  playVaultFanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.34, 'triangle', 0.16, i * 0.13)); }
  playUndoClick() { this.tone(520, 340, 0.09, 'square', 0.06); }
}
