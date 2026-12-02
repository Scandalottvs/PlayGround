// ─────────────────────────────────────────────────────────────
//  Áudio sintetizado — ambiente e efeitos
// ─────────────────────────────────────────────────────────────

const SOUND_KEY = 'nonoceu.sound';

class AudioEngine {
  constructor() {
    this.enabled = true;
    try { this.enabled = localStorage.getItem(SOUND_KEY) !== 'off'; } catch {}
    this.ctx = null;
    this.master = null;
    this.ambientStarted = false;
    this.noise = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.9 : 0;
      this.master.connect(this.ctx.destination);
      this.buildNoise();
      if (this.enabled) this.startAmbient();
    } catch (err) {
      console.warn('Áudio indisponível', err);
    }
  }

  buildNoise() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3;
    }
    this.noise = buffer;
  }

  startAmbient() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    const ctx = this.ctx;
    const bus = ctx.createGain();
    bus.gain.value = 0.55;
    bus.connect(this.master);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;
    filter.connect(bus);

    const freqs = [
      { f: 55, type: 'sine', g: 0.05 },
      { f: 82.5, type: 'triangle', g: 0.022 },
      { f: 110.2, type: 'sine', g: 0.015 },
      { f: 164.8, type: 'sine', g: 0.008 },
    ];
    const oscs = [];
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = f.type;
      osc.frequency.value = f.f;
      const g = ctx.createGain();
      g.gain.value = f.g;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      oscs.push({ osc, g });
    }

    // oscilação lenta
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.037;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // vento
    if (this.noise) {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 700;
      bp.Q.value = 0.6;
      const ng = ctx.createGain();
      ng.gain.value = 0.035;
      src.connect(bp);
      bp.connect(ng);
      ng.connect(bus);
      src.start();
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.06;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.02;
      windLfo.connect(windGain);
      windGain.connect(ng.gain);
      windLfo.start();
    }
    this.ambient = { bus, oscs };
  }

  setEnabled(on) {
    this.enabled = on;
    try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch {}
    if (this.master) {
      this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.15);
    }
    if (on) {
      if (!this.ctx) this.unlock();
      else {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.startAmbient();
      }
    }
  }

  tone(freq, dur = 0.2, type = 'sine', vol = 0.08, slide = 0, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.linearRampToValueAtTime(freq + slide, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  burst(dur = 0.18, vol = 0.12, cutoff = 1200, delay = 0) {
    if (!this.ctx || !this.enabled || !this.noise) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.ctx || !this.enabled) return;
    switch (name) {
      case 'click': this.tone(520, 0.05, 'sine', 0.03); break;
      case 'hit': this.burst(0.16, 0.14, 1600); this.tone(90, 0.18, 'sine', 0.12, -30); break;
      case 'crit': this.burst(0.22, 0.18, 2600); this.tone(180, 0.22, 'triangle', 0.12, -80); break;
      case 'enemyHit': this.burst(0.2, 0.12, 900); this.tone(70, 0.25, 'sine', 0.1, -20); break;
      case 'heal': this.tone(440, 0.16, 'sine', 0.06, 160); this.tone(660, 0.22, 'sine', 0.05, 120, 0.08); break;
      case 'qi': this.tone(300, 0.18, 'sine', 0.04, 220); break;
      case 'level': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.28, 'sine', 0.06, 0, i * 0.09)); break;
      case 'breakthrough': this.tone(110, 1.8, 'sine', 0.15, 0); this.tone(220, 1.6, 'triangle', 0.05, 0); this.burst(0.7, 0.12, 2200); this.tone(880, 0.8, 'sine', 0.04, -200, 0.2); break;
      case 'death': this.tone(220, 0.7, 'sine', 0.09, -120); this.burst(0.5, 0.08, 600); break;
      case 'flee': this.burst(0.3, 0.06, 2200); break;
      case 'error': this.tone(140, 0.16, 'square', 0.035, -30); break;
      case 'open': this.tone(740, 0.12, 'sine', 0.035, 120); break;
      case 'cultivate': this.tone(330, 0.5, 'sine', 0.05, 180); this.tone(495, 0.6, 'sine', 0.03, 100, 0.1); break;
      case 'perfect': [784, 988, 1318].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.05, 0, i * 0.07)); break;
      case 'day': this.tone(392, 0.3, 'sine', 0.04, 0); this.tone(523, 0.4, 'sine', 0.03, 0, 0.12); break;
      default: break;
    }
  }
}

export const audio = new AudioEngine();
