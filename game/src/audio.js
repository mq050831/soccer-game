// WebAudio synth sound: no audio files, everything generated.
// All calls are safe before any user gesture (context is created lazily).
const AudioSys = {
  ctx: null,
  master: null,
  muted: false,
  crowdGain: null,
  crowdSrc: null,

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.startCrowdBed();
      return true;
    } catch (e) { return false; }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* ignore */ }
  },

  noiseBurst(dur, vol, filterFreq) {
    if (!this.ensure()) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = filterFreq || 1200; f.Q.value = 0.7;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    } catch (e) { /* ignore */ }
  },

  startCrowdBed() {
    try {
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 420;
      const g = this.ctx.createGain();
      g.gain.value = 0.03;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start();
      this.crowdGain = g;
      this.crowdSrc = src;
    } catch (e) { /* ignore */ }
  },

  setExcitement(x) {
    if (this.crowdGain && this.ctx) {
      this.crowdGain.gain.setTargetAtTime(0.03 + 0.05 * clamp(x, 0, 1), this.ctx.currentTime, 0.4);
    }
  },

  kick(power) { this.tone(150, 0.09, 'triangle', 0.25 + 0.25 * (power || 0), 60); this.noiseBurst(0.05, 0.12, 900); },
  pass() { this.tone(320, 0.06, 'sine', 0.14, 220); },
  bounce() { this.tone(110, 0.07, 'sine', 0.12, 70); },
  post() { this.tone(620, 0.16, 'square', 0.08, 480); },
  whistle(long) {
    this.tone(2350, long ? 0.5 : 0.18, 'square', 0.07);
    setTimeout(() => this.tone(2350, long ? 0.5 : 0.18, 'square', 0.07), long ? 550 : 220);
    if (long) setTimeout(() => this.tone(2350, 0.7, 'square', 0.07), 1150);
  },
  cheer() { this.noiseBurst(1.4, 0.4, 1600); this.tone(523, 0.5, 'sine', 0.1, 784); },
  groan() { this.noiseBurst(0.9, 0.22, 500); this.tone(220, 0.6, 'sawtooth', 0.05, 160); },
};
