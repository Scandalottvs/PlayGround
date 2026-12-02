// ─────────────────────────────────────────────────────────────
//  Renderização: céu, montanhas, retrato e criaturas
// ─────────────────────────────────────────────────────────────

import { ZONES, REALMS, realmOf } from './content.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexA(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function fitCanvas(canvas, cap = 2) {
  const dpr = Math.min(window.devicePixelRatio || 1, cap);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width || canvas.clientWidth || 800);
  const h = Math.max(1, rect.height || canvas.clientHeight || 500);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  return { w, h, dpr };
}

// ── fundo vivo ──────────────────────────────────────────────

export class SkyRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.zoneIndex = 0;
    this.t = 0;
    this.last = 0;
    this.raf = 0;
    this.mouse = { x: 0, y: 0 };
    this.ridges = [];
    this.stars = [];
    this.particles = [];
    this.bolts = [];
    this.setZone(0, true);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pointermove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  setZone(index, silent = false) {
    this.zoneIndex = Math.max(0, Math.min(8, index));
    this.palette = ZONES[this.zoneIndex].palette;
    const seed = 77 + this.zoneIndex * 31;
    this.ridges = [];
    for (let i = 0; i < 5; i++) {
      this.ridges.push(this.makeRidge(seed + i * 17, i));
    }
    const rng = mulberry32(seed + 99);
    this.stars = Array.from({ length: 90 }, () => ({
      x: rng(), y: rng() * 0.55, r: rng() * 1.4 + 0.3, p: rng() * TAU, s: rng() * 0.6 + 0.2,
    }));
    this.particles = Array.from({ length: 46 }, () => this.newParticle(rng));
    this.bolts = [];
    if (!silent) this.flash = 1;
  }

  newParticle(rng = Math.random) {
    const kind = ['petal', 'mote', 'ember', 'ash', 'shard', 'snow'][this.zoneIndex % 6];
    return {
      x: rng(), y: rng(), vx: rnd(-0.006, 0.006), vy: rnd(-0.008, -0.02),
      size: rnd(0.8, 2.6), phase: rng() * TAU, kind,
      alpha: rnd(0.2, 0.75), spin: rnd(-0.02, 0.02),
    };
  }

  makeRidge(seed, layer) {
    const rng = mulberry32(seed);
    const n = 30;
    const pts = [];
    const phase = rng() * TAU;
    const phase2 = rng() * TAU;
    const base = 0.46 + layer * 0.115;
    const amp = 0.10 + layer * 0.026;
    for (let i = 0; i <= n; i++) {
      const x = -0.18 + (i / n) * 1.36;
      const s1 = Math.sin(i * 0.62 + phase);
      const s2 = Math.sin(i * 0.21 + phase2);
      const jag = Math.abs(Math.sin(i * 1.7 + phase * 2)) * 0.35;
      const y = base - amp * (0.45 + 0.4 * s1 + 0.4 * s2 + jag) + (rng() - 0.5) * 0.02;
      pts.push({ x, y });
    }
    return { pts, layer, base };
  }

  resize() {
    const { w, h, dpr } = fitCanvas(this.canvas);
    this.w = w; this.h = h; this.dpr = dpr;
  }

  start() {
    this.running = true;
    const loop = (ts) => {
      if (!this.running) return;
      const dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 0.016;
      this.last = ts;
      this.t += dt;
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  draw() {
    const { ctx, w, h, palette } = this;
    if (!ctx || !palette || !w) return;
    const t = this.t;
    const mx = this.mouse.x, my = this.mouse.y;

    // céu
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    palette.sky.forEach((c, i) => sky.addColorStop(i / (palette.sky.length - 1), c));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // estrelas
    ctx.save();
    for (const st of this.stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.s + st.p));
      ctx.fillStyle = hexA(palette.particle, 0.5 * tw);
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    this.drawDisc(t, mx, my);
    this.drawFog(t, 0.42, 0.05);
    this.drawLayers(t, mx, my);
    this.drawFog(t, 0.72, 0.035);
    this.drawDecor(t, mx, my);
    this.drawParticles(t);
    this.drawFlash();
  }

  drawDisc(t, mx, my) {
    const { ctx, w, h, palette } = this;
    const [px, py] = palette.discPos;
    const x = px * w + mx * 10, y = py * h + my * 6;
    const r = palette.discR * Math.min(1.3, w / 1200 + 0.45);
    const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.6);
    g.addColorStop(0, hexA(palette.disc, 0.55));
    g.addColorStop(0.25, hexA(palette.disc, 0.14));
    g.addColorStop(1, hexA(palette.disc, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    ctx.save();
    ctx.fillStyle = hexA(palette.disc, 0.88);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.28, r * 0.55, 0, TAU);
    ctx.fill();
    ctx.restore();
    // halo
    ctx.save();
    ctx.strokeStyle = hexA(palette.disc, 0.15);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, TAU); ctx.stroke();
    if (this.zoneIndex === 1) {
      ctx.strokeStyle = hexA(palette.disc, 0.22);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x, y, r * (1.5 + i * 0.06), t * 0.02 + i, t * 0.02 + i + 1.6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawLayers(t, mx, my) {
    const { ctx, w, h, palette } = this;
    for (let i = 0; i < this.ridges.length; i++) {
      const ridge = this.ridges[i];
      const depth = i / (this.ridges.length - 1);
      const offX = (Math.sin(t * 0.013 + i * 0.9) * 8 + mx * (6 + i * 9)) * (0.4 + depth);
      const offY = Math.sin(t * 0.02 + i) * 1.2 + my * (1 + i * 1.2);
      const color = palette.layers[Math.min(i, palette.layers.length - 1)];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-w * 0.2 + offX, h + 20);
      for (const p of ridge.pts) {
        ctx.lineTo(p.x * w + offX, p.y * h + offY);
      }
      ctx.lineTo(w * 1.2 + offX, h + 20);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, ridge.base * h - 120, 0, h);
      grad.addColorStop(0, hexA(color, 0.72));
      grad.addColorStop(1, hexA(color, 0.97));
      ctx.fillStyle = grad;
      ctx.fill();
      // borda iluminada
      ctx.beginPath();
      ridge.pts.forEach((p, j) => {
        const px = p.x * w + offX, py = p.y * h + offY;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = hexA(palette.accent, 0.045 + depth * 0.045);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFog(t, yFrac, alpha) {
    const { ctx, w, h, palette } = this;
    const y = yFrac * h + Math.sin(t * 0.07) * 8;
    const g = ctx.createLinearGradient(0, y - h * 0.12, 0, y + h * 0.16);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, hexA(palette.accent, alpha));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - h * 0.14, w, h * 0.3);
    // faixas mais finas
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 2; i++) {
      const yy = y + i * 26 + Math.sin(t * 0.12 + i) * 7;
      const gg = ctx.createLinearGradient(0, yy, w, yy + 20);
      gg.addColorStop(0, 'rgba(0,0,0,0)');
      gg.addColorStop(0.5, hexA(palette.accent, alpha * 0.7));
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(Math.sin(t * 0.05 + i) * 40, yy, w, 22);
    }
    ctx.restore();
  }

  drawParticles(t) {
    const { ctx, w, h, palette } = this;
    ctx.save();
    for (const p of this.particles) {
      const px = ((p.x + t * p.vx + 1) % 1) * w;
      const py = ((p.y + t * p.vy + 1) % 1) * h;
      const sway = Math.sin(t * 0.4 + p.phase) * 14;
      ctx.globalAlpha = p.alpha * (0.55 + 0.45 * Math.sin(t + p.phase));
      ctx.fillStyle = palette.particle;
      if (p.kind === 'petal' || p.kind === 'shard') {
        ctx.save();
        ctx.translate(px + sway, py);
        ctx.rotate(t * p.spin + p.phase);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.8, p.size * 0.7, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'ember') {
        const g = ctx.createRadialGradient(px + sway, py, 0, px + sway, py, p.size * 5);
        g.addColorStop(0, hexA(palette.particle, 0.9));
        g.addColorStop(1, hexA(palette.particle, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px + sway, py, p.size * 5, 0, TAU); ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px + sway, py, p.size, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawFlash() {
    if (!this.flash) return;
    this.flash = Math.max(0, this.flash - 0.03);
    const { ctx, w, h, palette } = this;
    ctx.fillStyle = hexA(palette.accent, this.flash * 0.04);
    ctx.fillRect(0, 0, w, h);
  }

  drawDecor(t, mx, my) {
    const { ctx, w, h, palette } = this;
    const accent = palette.accent;
    const z = this.zoneIndex;

    if (z === 0) {
      // bambus em primeiro plano
      ctx.save();
      for (let i = 0; i < 7; i++) {
        const x = w * (0.03 + i * 0.16) + Math.sin(t * 0.05 + i) * 4;
        const sway = Math.sin(t * 0.25 + i) * 6;
        const bw = 3 + (i % 3) * 2;
        ctx.strokeStyle = hexA('#0b1c13', 0.85);
        ctx.lineWidth = bw;
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.quadraticCurveTo(x + sway, h * 0.6, x + sway * 1.6, h * (0.05 + (i % 4) * 0.05));
        ctx.stroke();
        ctx.strokeStyle = hexA(palette.accent, 0.12);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 1, h);
        ctx.quadraticCurveTo(x + sway + 1, h * 0.6, x + sway * 1.6 + 1, h * (0.05 + (i % 4) * 0.05));
        ctx.stroke();
        for (let j = 0; j < 4; j++) {
          const yy = h * (0.2 + j * 0.17);
          ctx.beginPath();
          ctx.ellipse(x + sway + (j % 2 ? 12 : -12), yy, 14, 2.4, j % 2 ? 0.5 : -0.5, 0, TAU);
          ctx.fillStyle = hexA('#0d2419', 0.7);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    if (z === 2) {
      ctx.save();
      for (let i = 0; i < 9; i++) {
        const x = (i / 9) * w + 20;
        const hgt = 30 + ((i * 47) % 90);
        ctx.fillStyle = hexA('#120b06', 0.9);
        ctx.beginPath();
        ctx.moveTo(x - 10, h);
        ctx.lineTo(x, h - hgt);
        ctx.lineTo(x + 12, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hexA(accent, 0.12);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (z === 3) {
      // relâmpagos esparsos
      const pulse = Math.sin(t * 1.7) * Math.sin(t * 0.43);
      if (pulse > 0.92) {
        ctx.save();
        ctx.strokeStyle = hexA('#e8dcff', 0.55);
        ctx.lineWidth = 1.5;
        ctx.shadowColor = '#c8a8ff';
        ctx.shadowBlur = 14;
        let x = w * (0.25 + 0.5 * ((Math.sin(t * 0.7) + 1) / 2));
        let y = 0;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let i = 0; i < 8; i++) {
          x += rnd(-26, 26); y += h * 0.075;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    if (z === 4 || z === 7) {
      // pagodes ao longe
      ctx.save();
      const count = z === 4 ? 3 : 5;
      for (let i = 0; i < count; i++) {
        const x = w * (0.14 + i * (0.72 / count));
        const base = h * (0.78 + (i % 2) * 0.04);
        const scale = (z === 4 ? 1 : 1.25) * (0.8 + (i % 3) * 0.18);
        this.pagoda(ctx, x, base, scale, hexA('#0a0810', 0.78), hexA(accent, 0.12));
      }
      ctx.restore();
    }

    if (z === 5) {
      // brasas no horizonte
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const y = h * (0.55 + i * 0.09);
        const g = ctx.createLinearGradient(0, y, w, y + 40);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, hexA(accent, 0.045));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, w, 40);
      }
      ctx.restore();
    }

    if (z === 6) {
      // espelhos flutuantes
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const x = w * (0.1 + i * 0.16) + Math.sin(t * 0.2 + i) * 10;
        const y = h * (0.3 + (i % 3) * 0.13) + Math.cos(t * 0.15 + i * 2) * 8;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(t * 0.1 + i) * 0.12);
        ctx.fillStyle = hexA(accent, 0.06);
        ctx.fillRect(-34, -54, 68, 108);
        ctx.strokeStyle = hexA(accent, 0.18);
        ctx.strokeRect(-34, -54, 68, 108);
        ctx.fillStyle = hexA('#ffffff', 0.05);
        ctx.beginPath();
        ctx.moveTo(-26, -44); ctx.lineTo(10, 44); ctx.lineTo(28, 44); ctx.lineTo(-8, -44);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    if (z === 8) {
      // fenda vertical
      ctx.save();
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0.42, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, hexA(accent, 0.10));
      g.addColorStop(0.58, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = hexA(accent, 0.35);
      ctx.lineWidth = 1.2;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 20;
      ctx.beginPath();
      const baseX = w * 0.5 + Math.sin(t * 0.17) * 6;
      ctx.moveTo(baseX, 0);
      for (let i = 1; i <= 10; i++) {
        const y = (i / 10) * h;
        ctx.lineTo(baseX + Math.sin(i * 2.3 + t * 0.2) * 14, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  pagoda(ctx, x, base, s, fill, rim) {
    ctx.save();
    ctx.translate(x, base);
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const wdt = (70 - i * 12) * s;
      const y = -i * 34 * s;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(-wdt / 2, y);
      ctx.lineTo(-wdt / 2 - 12 * s, y - 10 * s);
      ctx.lineTo(wdt / 2 + 12 * s, y - 10 * s);
      ctx.lineTo(wdt / 2, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.stroke();
      ctx.fillRect(-wdt * 0.22, y - 12 * s, wdt * 0.44, 6 * s);
      ctx.fillRect(-wdt * 0.27, y + 2 * s, 4 * s, 30 * s);
      ctx.fillRect(wdt * 0.19, y + 2 * s, 4 * s, 30 * s);
    }
    ctx.beginPath();
    ctx.moveTo(-4 * s, -tiers * 34 * s);
    ctx.lineTo(0, -tiers * 34 * s - 22 * s);
    ctx.lineTo(4 * s, -tiers * 34 * s);
    ctx.fillStyle = rim;
    ctx.fill();
    ctx.restore();
  }
}

// ── retrato do jogador ──────────────────────────────────────

export function drawPortrait(canvas, level, t) {
  if (!canvas) return;
  const { w, h, dpr } = fitCanvas(canvas, 2);
  if (!w) return;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const realm = realmOf(level);
  const color = REALMS[realm].color;
  const cx = w / 2, cy = h / 2 + 4;
  const R = Math.min(w, h) * 0.39;
  const breath = 1 + Math.sin(t * 1.1) * 0.02;

  // halo
  const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.6);
  g.addColorStop(0, hexA(color, 0.30));
  g.addColorStop(0.55, hexA(color, 0.09));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.7, 0, TAU); ctx.fill();

  // anéis
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, R * (1.06 + i * 0.14), t * (0.12 + i * 0.05), t * (0.12 + i * 0.05) + TAU * 0.78);
    ctx.strokeStyle = hexA(color, 0.22 - i * 0.07);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + t * 0.03;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * 1.2, Math.sin(a) * R * 1.2);
    ctx.lineTo(Math.cos(a) * R * 1.24, Math.sin(a) * R * 1.24);
    ctx.strokeStyle = hexA(color, 0.28);
    ctx.stroke();
  }
  ctx.restore();

  // lótus
  ctx.save();
  ctx.translate(cx, cy + R * 0.62);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.32;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * R * 0.4, Math.sin(a) * R * 0.12, R * 0.36, R * 0.14, a * 0.4, 0, TAU);
    ctx.fillStyle = hexA(color, 0.10);
    ctx.fill();
  }
  ctx.restore();

  // silhueta meditando
  ctx.save();
  ctx.translate(cx, cy + 4);
  ctx.scale(breath, breath);
  const body = ctx.createLinearGradient(0, -R * 0.7, 0, R * 0.75);
  body.addColorStop(0, '#0a0f0d');
  body.addColorStop(1, '#050807');
  ctx.fillStyle = body;
  // pernas cruzadas
  ctx.beginPath();
  ctx.ellipse(0, R * 0.44, R * 0.64, R * 0.20, 0, 0, TAU);
  ctx.fill();
  // tronco
  ctx.beginPath();
  ctx.moveTo(-R * 0.30, R * 0.34);
  ctx.quadraticCurveTo(-R * 0.36, -R * 0.16, -R * 0.16, -R * 0.36);
  ctx.lineTo(R * 0.16, -R * 0.36);
  ctx.quadraticCurveTo(R * 0.36, -R * 0.16, R * 0.30, R * 0.34);
  ctx.closePath();
  ctx.fill();
  // braços
  ctx.beginPath();
  ctx.ellipse(-R * 0.34, R * 0.22, R * 0.11, R * 0.22, 0.5, 0, TAU);
  ctx.ellipse(R * 0.34, R * 0.22, R * 0.11, R * 0.22, -0.5, 0, TAU);
  ctx.fill();
  // cabeça
  ctx.beginPath();
  ctx.arc(0, -R * 0.48, R * 0.155, 0, TAU);
  ctx.fill();
  // pescoço
  ctx.fillRect(-R * 0.06, -R * 0.36, R * 0.12, R * 0.08);
  // luz de contorno
  ctx.strokeStyle = hexA(color, 0.55);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, -R * 0.48, R * 0.155, -1.2, 1.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-R * 0.30, R * 0.34);
  ctx.quadraticCurveTo(-R * 0.36, -R * 0.16, -R * 0.16, -R * 0.36);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(R * 0.30, R * 0.34);
  ctx.quadraticCurveTo(R * 0.36, -R * 0.16, R * 0.16, -R * 0.36);
  ctx.stroke();
  // aura interna
  const aura = ctx.createRadialGradient(0, R * 0.05, 0, 0, R * 0.05, R * 0.5);
  aura.addColorStop(0, hexA(color, 0.22 + 0.06 * Math.sin(t * 2)));
  aura.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(0, R * 0.05, R * 0.5, 0, TAU); ctx.fill();
  ctx.restore();

  // glifos
  const glyphs = REALMS[realm].zh.split('');
  ctx.save();
  ctx.font = `${Math.round(R * 0.16)}px "WenQuanYi Zen Hei", serif`;
  ctx.textAlign = 'center';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + t * 0.09;
    ctx.fillStyle = hexA(color, 0.18 + 0.08 * Math.sin(t + i));
    ctx.fillText(glyphs[i % glyphs.length], Math.cos(a) * R * 1.32, Math.sin(a) * R * 1.32 + 5);
  }
  ctx.restore();
}

// ── criaturas ───────────────────────────────────────────────

export class EnemyRenderer {
  constructor(canvas, enemy) {
    this.canvas = canvas;
    this.enemy = enemy;
    this.ctx = canvas.getContext('2d');
    this.t = 0;
    this.last = 0;
    this.raf = 0;
    this.running = false;
    this.particles = Array.from({ length: 22 }, () => ({
      a: Math.random() * TAU, r: rnd(0.2, 0.7), s: rnd(0.1, 0.4),
      y: rnd(0, 1), size: rnd(0.6, 2),
    }));
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = (ts) => {
      if (!this.running) return;
      const dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 0.016;
      this.last = ts;
      this.t += dt;
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  draw() {
    const { w, h, dpr } = fitCanvas(this.canvas, 2);
    if (!w) return;
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const t = this.t;
    const e = this.enemy;
    const color = e.color || '#e0b070';
    const cx = w / 2;
    const cy = h * 0.55;
    const s = Math.min(w / 460, h / 300);

    // brilho de fundo
    const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.45);
    g.addColorStop(0, hexA(color, e.isBoss ? 0.3 : 0.18));
    g.addColorStop(0.5, hexA(color, 0.05));
    g.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // círculos rúnicos
    this.runeRings(ctx, cx, cy, s, color, t, e.isBoss ? 1.35 : 1);

    // chão de luz
    ctx.save();
    const floor = ctx.createRadialGradient(cx, cy + 92 * s, 5, cx, cy + 92 * s, 150 * s);
    floor.addColorStop(0, hexA(color, 0.20));
    floor.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 92 * s, 150 * s, 30 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // partículas
    ctx.save();
    for (const p of this.particles) {
      const a = p.a + t * p.s;
      const rr = p.r * 160 * s + Math.sin(t + p.a) * 6 * s;
      const x = cx + Math.cos(a) * rr;
      const y = cy - 50 * s + Math.sin(a) * rr * 0.6 - ((t * 8 * p.s + p.y * 80) % 80) * s;
      ctx.fillStyle = hexA(color, 0.25);
      ctx.beginPath(); ctx.arc(x, y, p.size * s, 0, TAU); ctx.fill();
    }
    ctx.restore();

    // criatura
    const bob = Math.sin(t * 1.4) * 3 * s;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.scale(s, s);
    this.creature(ctx, e.type, color, t, e.isBoss);
    ctx.restore();

    // olhos / detalhe
    this.eyes(ctx, cx, cy + bob, s, color, e.type, t);
  }

  runeRings(ctx, cx, cy, s, color, t, mult) {
    const R = 116 * s * mult;
    ctx.save();
    ctx.translate(cx, cy + 10 * s);
    for (let i = 0; i < 3; i++) {
      const rr = R * (1 - i * 0.13);
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.strokeStyle = hexA(color, 0.14 - i * 0.03);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    for (let ring = 0; ring < 2; ring++) {
      const rr = R * (1 - ring * 0.17);
      const rot = t * (ring ? -0.12 : 0.08) + ring;
      ctx.save();
      ctx.rotate(rot);
      const ticks = ring ? 26 : 40;
      for (let i = 0; i < ticks; i++) {
        const a = (i / ticks) * TAU;
        const len = (i % 5 === 0 ? 9 : 4) * s;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        ctx.lineTo(Math.cos(a) * (rr + len), Math.sin(a) * (rr + len));
        ctx.strokeStyle = hexA(color, 0.24);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
    // glifos no anel
    ctx.save();
    ctx.rotate(-t * 0.04);
    ctx.font = `${11 * s}px "WenQuanYi Zen Hei", serif`;
    ctx.textAlign = 'center';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ctx.fillStyle = hexA(color, 0.25);
      ctx.fillText('道氣心虛影', Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92 + 3 * s);
    }
    ctx.restore();
    ctx.restore();
  }

  creature(ctx, type, color, t, boss) {
    const dark = '#04070a';
    const rim = hexA(color, 0.5);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const fill = () => {
      ctx.fillStyle = dark;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };

    if (type === 'beast') {
      // corpo
      ctx.beginPath();
      ctx.ellipse(0, 20, 74, 38, 0, 0, TAU); fill();
      // patas
      for (const [x, w] of [[-48, 14], [-24, 12], [30, 13], [52, 12]]) {
        ctx.beginPath();
        ctx.moveTo(x, 44); ctx.lineTo(x - 3, 92); ctx.lineTo(x + w, 92); ctx.lineTo(x + w - 2, 44);
        ctx.closePath(); fill();
      }
      // cauda
      ctx.beginPath();
      ctx.moveTo(-66, 8);
      ctx.quadraticCurveTo(-118, -16, -108, -58);
      ctx.quadraticCurveTo(-96, -24, -60, -2);
      ctx.closePath(); fill();
      // cabeça
      ctx.beginPath();
      ctx.ellipse(58, -14, 34, 30, -0.15, 0, TAU); fill();
      // focinho
      ctx.beginPath();
      ctx.ellipse(86, 0, 20, 12, 0.1, 0, TAU); fill();
      // orelhas
      for (const [x, y, r] of [[40, -42, 0.5], [62, -44, 0.7]]) {
        ctx.beginPath();
        ctx.moveTo(x - 8, y + 10); ctx.lineTo(x + 2, y - 14); ctx.lineTo(x + 10, y + 8);
        ctx.closePath(); fill();
      }
      // espinhos
      for (let i = 0; i < 5; i++) {
        const x = -44 + i * 24;
        ctx.beginPath();
        ctx.moveTo(x, -6); ctx.lineTo(x + 6, -28 - (i % 2) * 10); ctx.lineTo(x + 14, -4);
        ctx.closePath();
        ctx.fillStyle = hexA(color, 0.28); ctx.fill();
      }
      // listras
      ctx.strokeStyle = hexA(color, 0.22);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-40 + i * 30, -4);
        ctx.quadraticCurveTo(-34 + i * 30, 18, -40 + i * 30, 32);
        ctx.stroke();
      }
    }

    if (type === 'serpent' || type === 'avian') {
      if (type === 'serpent') {
        // corpo sinuoso
        ctx.beginPath();
        ctx.moveTo(-96, 92);
        ctx.bezierCurveTo(-120, 20, 70, 40, 46, -18);
        ctx.bezierCurveTo(30, -60, -50, -60, -28, -96);
        ctx.lineWidth = 34;
        ctx.strokeStyle = dark;
        ctx.stroke();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = rim;
        ctx.stroke();
        // escamas
        ctx.save();
        ctx.lineWidth = 1;
        ctx.strokeStyle = hexA(color, 0.2);
        for (let i = 0; i < 9; i++) {
          const a = i / 9;
          const x = -70 + a * 120 + Math.sin(a * 8) * 12;
          const y = 76 - a * 130;
          ctx.beginPath();
          ctx.arc(x, y, 8, 0.2, 2.6);
          ctx.stroke();
        }
        ctx.restore();
        // cabeça
        ctx.beginPath();
        ctx.ellipse(-26, -104, 26, 20, -0.35, 0, TAU); fill();
        // presas
        ctx.strokeStyle = hexA('#ffffff', 0.5);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-38, -94); ctx.lineTo(-44, -80); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-28, -92); ctx.lineTo(-30, -78); ctx.stroke();
        // língua
        ctx.strokeStyle = hexA('#ff8a8a', 0.6);
        ctx.beginPath(); ctx.moveTo(-46, -94); ctx.lineTo(-64, -96); ctx.stroke();
      } else {
        // asas
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, 8);
          ctx.bezierCurveTo(dir * 60, -70, dir * 150, -80, dir * 170, -20);
          ctx.bezierCurveTo(dir * 120, -30, dir * 80, 20, 0, 40);
          ctx.closePath();
          ctx.fillStyle = hexA(color, 0.13); ctx.fill();
          ctx.strokeStyle = hexA(color, 0.36); ctx.lineWidth = 1; ctx.stroke();
          ctx.strokeStyle = hexA(color, 0.22);
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(dir * 20, 10);
            ctx.lineTo(dir * (50 + i * 26), -44 + i * 18);
            ctx.stroke();
          }
        }
        // corpo
        ctx.beginPath();
        ctx.ellipse(0, 26, 28, 48, 0, 0, TAU); fill();
        // cabeça
        ctx.beginPath();
        ctx.arc(0, -30, 22, 0, TAU); fill();
        // bico
        ctx.beginPath();
        ctx.moveTo(0, -34); ctx.lineTo(18, -22); ctx.lineTo(0, -18); ctx.closePath();
        ctx.fillStyle = hexA(color, 0.7); ctx.fill();
        // cauda
        ctx.beginPath();
        ctx.moveTo(-10, 66);
        ctx.bezierCurveTo(-40, 100, 10, 120, 0, 150);
        ctx.bezierCurveTo(24, 112, 30, 96, 16, 66);
        ctx.closePath(); fill();
      }
    }

    if (type === 'spirit') {
      // corpo etéreo
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.bezierCurveTo(52, -70, 44, -10, 30, 40);
      ctx.bezierCurveTo(18, 84, 44, 96, 46, 112);
      ctx.bezierCurveTo(10, 96, 0, 116, -18, 108);
      ctx.bezierCurveTo(-2, 92, -12, 66, -30, 40);
      ctx.bezierCurveTo(-52, -6, -42, -66, 0, -96);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, -100, 0, 120);
      grad.addColorStop(0, hexA(color, 0.18));
      grad.addColorStop(0.6, hexA(color, 0.05));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = hexA(color, 0.28); ctx.lineWidth = 1; ctx.stroke();
      // máscara
      ctx.beginPath();
      ctx.ellipse(0, -34, 22, 30, 0, 0, TAU);
      ctx.fillStyle = '#e8eef0'; ctx.globalAlpha = 0.8; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = hexA(color, 0.5); ctx.stroke();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(-7, -38, 3.5, 6, -0.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7, -38, 3.5, 6, 0.2, 0, TAU); ctx.fill();
      // fitas
      ctx.strokeStyle = hexA(color, 0.3);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-14 + i * 14, 16);
        ctx.bezierCurveTo(-40 + i * 20, 48, 0 + i * 10, 74, -24 + i * 18, 104);
        ctx.stroke();
      }
    }

    if (type === 'demon') {
      // torso
      ctx.beginPath();
      ctx.moveTo(-40, 96);
      ctx.quadraticCurveTo(-52, 22, -30, -18);
      ctx.quadraticCurveTo(0, -36, 30, -18);
      ctx.quadraticCurveTo(52, 22, 40, 96);
      ctx.closePath(); fill();
      // braços longos
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 28, -6);
        ctx.quadraticCurveTo(dir * 76, 12, dir * 66, 62);
        ctx.quadraticCurveTo(dir * 58, 80, dir * 44, 66);
        ctx.quadraticCurveTo(dir * 50, 28, dir * 20, 14);
        ctx.closePath(); fill();
      }
      // garras
      ctx.strokeStyle = hexA(color, 0.55);
      ctx.lineWidth = 2;
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(dir * 62, 66);
          ctx.lineTo(dir * (70 + i * 6), 78 + i * 2);
          ctx.stroke();
        }
      }
      // cabeça
      ctx.beginPath();
      ctx.ellipse(0, -54, 24, 26, 0, 0, TAU); fill();
      // chifres
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 16, -70);
        ctx.quadraticCurveTo(dir * 42, -100, dir * 26, -124);
        ctx.quadraticCurveTo(dir * 30, -90, dir * 6, -72);
        ctx.closePath(); fill();
      }
      // rachaduras
      ctx.strokeStyle = hexA(color, 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(2, 30); ctx.lineTo(-10, 54); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(18, -2); ctx.lineTo(10, 24); ctx.lineTo(22, 44); ctx.stroke();
    }

    if (type === 'human' || type === 'reflection') {
      // manto / robe
      ctx.beginPath();
      ctx.moveTo(-18, -48);
      ctx.quadraticCurveTo(-46, 20, -52, 96);
      ctx.lineTo(52, 96);
      ctx.quadraticCurveTo(46, 20, 18, -48);
      ctx.closePath(); fill();
      // ombros
      ctx.beginPath();
      ctx.ellipse(0, -44, 30, 16, 0, 0, TAU); fill();
      // cabeça
      ctx.beginPath();
      ctx.arc(0, -78, 20, 0, TAU); fill();
      // cabelo / capuz
      ctx.beginPath();
      ctx.arc(0, -84, 22, Math.PI, TAU);
      ctx.lineTo(20, -70);
      ctx.fillStyle = dark; ctx.fill();
      // braço + arma
      ctx.strokeStyle = dark;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(-26, -30);
      ctx.lineTo(-44, 26);
      ctx.stroke();
      ctx.strokeStyle = hexA(color, 0.5);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-54, 10);
      ctx.lineTo(-32, 72);
      ctx.stroke();
      ctx.strokeStyle = hexA('#ffffff', 0.5);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-58, 4);
      ctx.lineTo(-50, 24);
      ctx.stroke();
      // detalhes do manto
      ctx.strokeStyle = hexA(color, 0.24);
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-36 + i * 18, 8);
        ctx.quadraticCurveTo(-30 + i * 18, 50, -38 + i * 18, 88);
        ctx.stroke();
      }
      if (type === 'reflection') {
        // rachaduras no rosto
        ctx.strokeStyle = hexA('#ffffff', 0.35);
        ctx.beginPath();
        ctx.moveTo(-8, -88); ctx.lineTo(-2, -78); ctx.lineTo(-8, -70); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(6, -90); ctx.lineTo(10, -80); ctx.stroke();
        // segundo reflexo deslocado
        ctx.globalAlpha = 0.12;
        ctx.strokeStyle = hexA(color, 0.8);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(-10, 0, 54, 100, 0.05, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    if (type === 'golem') {
      // torso
      ctx.beginPath();
      ctx.moveTo(-52, 92); ctx.lineTo(-60, -10); ctx.lineTo(-30, -52);
      ctx.lineTo(30, -52); ctx.lineTo(60, -10); ctx.lineTo(52, 92);
      ctx.closePath(); fill();
      // braços
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 54, -18);
        ctx.lineTo(dir * 86, 20);
        ctx.lineTo(dir * 78, 80);
        ctx.lineTo(dir * 52, 72);
        ctx.closePath(); fill();
      }
      // cabeça
      ctx.beginPath();
      ctx.moveTo(-26, -54); ctx.lineTo(-20, -90); ctx.lineTo(20, -90); ctx.lineTo(26, -54);
      ctx.closePath(); fill();
      // rachaduras
      ctx.strokeStyle = hexA(color, 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-20, -40); ctx.lineTo(-8, -14); ctx.lineTo(-22, 16); ctx.lineTo(-6, 44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(26, -30); ctx.lineTo(12, 2); ctx.lineTo(28, 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -86); ctx.lineTo(-4, -70); ctx.lineTo(4, -56); ctx.stroke();
    }
  }

  eyes(ctx, cx, cy, s, color, type, t) {
    const mode = ['beast', 'serpent', 'human', 'demon', 'reflection'].includes(type) ? 'front' : 'none';
    if (mode === 'none') return;
    const y = cy - 14 * s;
    const xs = type === 'beast' ? 58 : type === 'serpent' ? -26 : 0;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = hexA(color, 0.95);
    if (type === 'beast') {
      ctx.beginPath(); ctx.ellipse(cx + 66 * s, cy - 18 * s, 3 * s, 2.2 * s, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 80 * s, cy - 18 * s, 2.6 * s, 2 * s, 0, 0, TAU); ctx.fill();
    } else if (type === 'serpent') {
      ctx.beginPath(); ctx.ellipse(cx - 34 * s, cy - 108 * s, 3 * s, 2.2 * s, -0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx - 18 * s, cy - 106 * s, 2.6 * s, 2 * s, -0.3, 0, TAU); ctx.fill();
    } else if (type === 'human' || type === 'reflection') {
      const pulse = 0.7 + 0.3 * Math.sin(t * 2);
      ctx.globalAlpha = type === 'reflection' ? 0.9 * pulse : 0.75;
      ctx.beginPath(); ctx.ellipse(cx - 7 * s, y - 64 * s, 2.4 * s, 1.8 * s, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 7 * s, y - 64 * s, 2.4 * s, 1.8 * s, 0, 0, TAU); ctx.fill();
    } else if (type === 'demon') {
      ctx.beginPath(); ctx.ellipse(cx - 8 * s, cy - 56 * s, 2.6 * s, 1.8 * s, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 8 * s, cy - 56 * s, 2.6 * s, 1.8 * s, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}
