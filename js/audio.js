export const MELODY_NOTES = [
  392, 523.25, 523.25, 587.33, 523.25, 493.88, 440, 440, 440, 587.33, 587.33, 659.25, 587.33, 523.25, 493.88, 392,
  392, 659.25, 659.25, 698.46, 659.25, 587.33, 523.25, 440, 392, 392, 440, 587.33, 493.88, 523.25
];

export function computeSnowCrunchParams(speedPxPerMs) {
  const v = Number.isFinite(speedPxPerMs) && speedPxPerMs > 0 ? speedPxPerMs : 0;
  if (v <= 0.015) return { gain: 0, freqHz: 1200 };
  const norm = Math.min(v, 3.2) / 3.2;
  return { gain: Number((0.045 + norm * 0.19).toFixed(4)), freqHz: Math.round(1280 + norm * 2920) };
}

export class MusicBoxAudio {
  constructor() {
    this.ctx = null; this.muted = false; this.noteIdx = 0;
    this.loopTimer = null; this.crunchFilter = null; this.crunchGain = null; this.silenceTm = null;
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const sr = this.ctx.sampleRate, len = sr * 2, buf = this.ctx.createBuffer(1, len, sr), ch = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048;
      ch[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 1.4 + w * 0.16 + (Math.random() > 0.965 ? (Math.random() * 2 - 1) * 0.95 : 0)));
    }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    this.crunchFilter = this.ctx.createBiquadFilter(); this.crunchFilter.type = 'bandpass'; this.crunchFilter.Q.value = 1.65;
    this.crunchGain = this.ctx.createGain(); this.crunchGain.gain.value = 0;
    src.connect(this.crunchFilter); this.crunchFilter.connect(this.crunchGain); this.crunchGain.connect(this.ctx.destination);
    src.start(0);
  }
  playTone(freq, dur = 1.05, vol = 0.14, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay, m = this.ctx.createOscillator(), o = this.ctx.createOscillator();
    const eg = this.ctx.createGain(), og = this.ctx.createGain();
    m.type = 'sine'; m.frequency.setValueAtTime(freq, t); o.type = 'triangle'; o.frequency.setValueAtTime(freq * 3, t);
    eg.gain.setValueAtTime(0.0001, t); eg.gain.linearRampToValueAtTime(vol, t + 0.008); eg.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(vol * 0.22, t + 0.004); og.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.35);
    m.connect(eg); o.connect(og); eg.connect(this.ctx.destination); og.connect(this.ctx.destination);
    m.start(t); o.start(t); m.stop(t + dur + 0.04); o.stop(t + dur * 0.4);
  }
  playNextOrnamentNote() {
    this.unlock(); const f = MELODY_NOTES[this.noteIdx++ % MELODY_NOTES.length];
    this.playTone(f, 1.15, 0.16); this.playTone(f * 0.5, 1.25, 0.05, 0.01); return this.noteIdx;
  }
  playSnowChime() { this.unlock(); [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => this.playTone(f, 0.8, 0.07, i * 0.06)); }
  playBlindBoxShake() { this.unlock(); [523.25, 587.33, 659.25, 783.99].forEach((f, i) => this.playTone(f, 0.25, 0.08, i * 0.08)); }
  playStarClimax() {
    this.unlock(); [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.playTone(f, 1.5, 0.13, i * 0.08));
    if (!this.loopTimer) this.loopTimer = setInterval(() => { if (!this.muted && this.ctx) this.playTone(MELODY_NOTES[this.noteIdx++ % MELODY_NOTES.length], 1.1, 0.065); }, 540);
  }
  updateSnowCrunch(spd) {
    this.unlock(); if (!this.ctx || !this.crunchGain || this.muted) return;
    const { gain, freqHz } = computeSnowCrunchParams(spd), t = this.ctx.currentTime;
    this.crunchFilter.frequency.setTargetAtTime(freqHz, t, 0.018); this.crunchGain.gain.setTargetAtTime(gain, t, 0.015);
    clearTimeout(this.silenceTm); this.silenceTm = setTimeout(() => this.stopSnowCrunch(), 55);
  }
  stopSnowCrunch() { if (this.ctx && this.crunchGain) this.crunchGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); }
  toggleMute() { this.muted = !this.muted; if (this.muted) this.stopSnowCrunch(); return this.muted; }
}
