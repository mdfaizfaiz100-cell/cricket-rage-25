// Procedural Web Audio API SFX Engine + Optional Speech Commentary Announcer

export class SoundEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.crowdGain = null;
    this.crowdSource = null;
    this.unlocked = false;
    this.cheerTimer = null;
  }

  updateSettings(settings) {
    this.settings = settings;
    if (this.crowdGain && this.ctx) {
      this.crowdGain.gain.setTargetAtTime(0.055 * this.settings.crowdVolume, this.ctx.currentTime, 0.2);
    }
  }

  unlock() {
    if (this.unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this._startCrowdBed();
      this.unlocked = true;
    } catch {
      // silent fallback
    }
  }

  _startCrowdBed() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.6;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.05 * (this.settings?.crowdVolume ?? 0.55);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    this.crowdSource = src;
    this.crowdGain = gain;
  }

  _sfxVol() {
    return Math.max(0, Math.min(1, this.settings?.sfxVolume ?? 0.8));
  }

  playBatHit(power = 0.8, quality = 'good') {
    if (!this.ctx) return;
    const v = this._sfxVol();
    if (v <= 0.01) return;
    const now = this.ctx.currentTime;

    // Crisp willow wood knock
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = quality === 'perfect' ? 'triangle' : 'sine';
    const baseFreq = quality === 'edge' ? 1150 : quality === 'perfect' ? 390 : 320;
    osc.frequency.setValueAtTime(baseFreq + power * 140, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.09);

    oscGain.gain.setValueAtTime(0.45 * v * Math.max(0.35, power), now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Transient leather crack burst
    const nLen = Math.floor(this.ctx.sampleRate * 0.05);
    const buf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.2));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = quality === 'edge' ? 2800 : 1450;
    bp.Q.value = 1.6;

    const ng = this.ctx.createGain();
    ng.gain.value = (quality === 'edge' ? 0.35 : 0.65) * v * Math.max(0.4, power);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.ctx.destination);
    noise.start(now);
  }

  playBounce(intensity = 0.6) {
    if (!this.ctx) return;
    const v = this._sfxVol() * intensity;
    if (v <= 0.02) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.06);
    g.gain.setValueAtTime(0.18 * v, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playStumps() {
    if (!this.ctx) return;
    const v = this._sfxVol();
    if (v <= 0.01) return;
    const now = this.ctx.currentTime;
    // Triple wooden clatter
    [0, 0.045, 0.095, 0.16].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + idx * 140 + Math.random() * 120, now + offset);
      osc.frequency.exponentialRampToValueAtTime(180, now + offset + 0.08);
      g.gain.setValueAtTime(0.32 * v * (1 - idx * 0.16), now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  playCheer(level = 'medium', duration = 2.4) {
    if (!this.ctx || !this.crowdGain) return;
    const cv = this.settings?.crowdVolume ?? 0.55;
    if (cv <= 0.01) return;
    const now = this.ctx.currentTime;
    const peak = level === 'huge' ? 0.36 : level === 'high' ? 0.25 : level === 'gasp' ? 0.16 : 0.14;
    this.crowdGain.gain.cancelScheduledValues(now);
    this.crowdGain.gain.setValueAtTime(this.crowdGain.gain.value, now);
    this.crowdGain.gain.linearRampToValueAtTime(peak * cv, now + 0.22);
    this.crowdGain.gain.setTargetAtTime(0.055 * cv, now + duration * 0.55, 0.55);

    if (level === 'huge' || level === 'high') {
      this._playStadiumHorn(level === 'huge');
    }
  }

  _playStadiumHorn(isSix = false) {
    if (!this.ctx) return;
    const v = this._sfxVol();
    if (v <= 0.01) return;
    const now = this.ctx.currentTime;
    const notes = isSix ? [392, 523.25, 659.25] : [392, 523.25];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      g.gain.setValueAtTime(0.0001, now + i * 0.1);
      g.gain.linearRampToValueAtTime(0.08 * v, now + i * 0.1 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.42);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.45);
    });
  }

  playUI(type = 'click') {
    if (!this.ctx) return;
    const v = this._sfxVol();
    if (v <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const f = type === 'select' ? 680 : type === 'win' ? 523 : 480;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(type === 'select' ? 920 : 640, now + 0.06);
    g.gain.setValueAtTime(0.1 * v, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playFanfare(win = true) {
    if (!this.ctx) return;
    const v = this._sfxVol();
    if (v <= 0.01) return;
    const now = this.ctx.currentTime;
    const notes = win ? [523.25, 659.25, 783.99, 1046.5] : [330, 293.66, 261.63];
    notes.forEach((n, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = n;
      g.gain.setValueAtTime(0.001, now + i * 0.13);
      g.gain.linearRampToValueAtTime(0.16 * v, now + i * 0.13 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.55);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + i * 0.13);
      osc.stop(now + i * 0.13 + 0.6);
    });
  }

  playTargetHit() {
    if (!this.ctx) return;
    const v = this._sfxVol();
    if (v <= 0.01) return;
    const now = this.ctx.currentTime;
    [587.3, 880, 1174.6].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.15 * v, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.25);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.28);
    });
  }

  playCoinFlip() {
    if (!this.ctx) return;
    const v = this._sfxVol();
    if (v <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(2400, now + 0.25);
    g.gain.setValueAtTime(0.1 * v, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  announce(text) {
    if (!this.settings?.voiceCommentary) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.12;
      u.pitch = 1.05;
      u.volume = Math.min(1, this._sfxVol() * 0.85);
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech errors
    }
  }
}
