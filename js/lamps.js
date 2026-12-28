// Every light in the machine: playfield inserts, neon, and the 20 baked light groups. Rules set a state, shows paint over it.
import * as THREE from '../lib/three.module.min.js';
import { inserts, PF } from './layout.js';
const lin = h => { const c = parseInt(h.slice(1), 16), f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [f(c >> 16), f((c >> 8) & 255), f(c & 255)]; };
export const col = h => Array.isArray(h) ? h : (cache[h] ||= lin(h)); const cache = {};
export const hsv = (h, s = 1, v = 1) => { const f = n => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)].map(x => x * x); };
export const GROUPS = ['AMB', 'GI_LL', 'GI_LR', 'GI_ML', 'GI_MR', 'GI_UL', 'GI_UR', 'BUMP', 'DECK', 'HOTEL', 'WHALE', 'FL_L', 'FL_R', 'FL_B', 'SPOT', 'SCREEN', 'RAMPL', 'RAMPR', 'SUN', 'APRON'];
// where each light group sits, for light shows that sweep across the table
const GPOS = { GI_LL: [3.5, 15], GI_LR: [15.5, 15], GI_ML: [1, 24], GI_MR: [18, 22], GI_UL: [4.5, 32], GI_UR: [15, 34], BUMP: [15.3, 38], DECK: [4.5, 41], HOTEL: [4.3, 45], WHALE: [10.7, 36], FL_L: [2, 27], FL_R: [17, 27], FL_B: [12, 45], SPOT: [9.5, 22], SCREEN: [10, 46], RAMPL: [5, 32], RAMPR: [13.5, 34], SUN: [11.5, 45], APRON: [9.5, 6], AMB: [9.5, 22] };

export class Lamps {
  constructor(pack) {
    this.names = [...pack.lamps, ...inserts.map(i => i.id)]; this.n = this.names.length; this.ix = Object.fromEntries(this.names.map((n, i) => [n, i])); this.first = pack.lamps.length;
    this.cur = new Float32Array(this.n * 4); this.goal = new Float32Array(this.n * 3); this.pos = new Float32Array(this.n * 3); this.fast = new Uint8Array(this.n);
    this.tex = new THREE.DataTexture(this.cur, this.n, 1, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    this.st = {}; this.shows = []; this.gi = {}; this.g = GROUPS.map(() => new THREE.Vector3()); this.scale = pack.scale; this.t = 0; this.master = 1; this.dim = 1;
    inserts.forEach((i, k) => { this.pos.set([i.x, i.y, 0], (this.first + k) * 3); }); this.insertCol = Object.fromEntries(inserts.map(i => [i.id, i.color]));
    for (const n of pack.lamps) this.st[n] = { m: 'on', c: [1, 1, 1], k: 1 };
    for (const i of inserts) this.st[i.id] = { m: 'off', c: col(i.color), k: 1 };
    this.group = Object.fromEntries(GROUPS.map(g => [g, { c: [1, 1, 1], k: 1 }]));
  }
  /** mode: off, on, dim, blink, fast, pulse, flash (once) */
  set(id, m, c, k) { const s = this.st[id]; if (!s) return; if (s.m !== m || m === 'flash') s.t0 = this.t; s.m = m; s.c = c ? col(c) : this.insertCol[id] ? col(this.insertCol[id]) : s.c; s.k = k ?? 1; }
  tube(id, c, k = 1, m = 'on') { const s = this.st[id]; if (s) { s.m = m; s.c = c ? col(c) : [1, 1, 1]; s.k = k; } }
  glow(g, c, k) { const q = this.group[g]; if (c) q.c = col(c); if (k !== undefined) q.k = k; }
  /** fn(t, x, y, base, id, isGroup) -> [r,g,b] or null to leave the lamp alone */
  show(fn, dur, pri = 1, tag = '') { this.shows = this.shows.filter(s => !tag || s.tag !== tag); this.shows.push({ fn, dur, pri, t: 0, tag }); this.shows.sort((a, b) => a.pri - b.pri); }
  stop(tag) { this.shows = this.shows.filter(s => s.tag !== tag); }
  value(s) {
    const t = this.t - (s.t0 || 0); let v = 1;
    switch (s.m) { case 'off': v = 0; break; case 'dim': v = .22; break; case 'blink': v = (this.t * 2.4) % 1 < .55 ? 1 : .03; break; case 'fast': v = (this.t * 6.5) % 1 < .5 ? 1 : .02; break; case 'pulse': v = .3 + .7 * (.5 + .5 * Math.sin(this.t * 5)); break; case 'flash': v = Math.max(0, 1 - t * 2.2); break; }
    return v * s.k;
  }
  update(dt) {
    this.t += dt; for (const s of this.shows) s.t += dt; this.shows = this.shows.filter(s => s.t < s.dur);
    const up = 1 - Math.exp(-dt * 60), dn = 1 - Math.exp(-dt * 17), P = this.pos;
    for (let i = 0; i < this.n; i++) {
      const id = this.names[i], s = this.st[id], v = this.value(s); let r = s.c[0] * v, g = s.c[1] * v, b = s.c[2] * v;
      for (const q of this.shows) { const o = q.fn(q.t, P[i * 3], P[i * 3 + 1], [r, g, b], id, false, q.dur); if (o) [r, g, b] = o; }
      const k = (i >= this.first ? 2.6 : 1.25) * this.master, j = i * 4; r *= k; g *= k; b *= k;
      const f = r + g + b > this.cur[j] + this.cur[j + 1] + this.cur[j + 2] ? up : dn;
      this.cur[j] += (r - this.cur[j]) * f; this.cur[j + 1] += (g - this.cur[j + 1]) * f; this.cur[j + 2] += (b - this.cur[j + 2]) * f; this.cur[j + 3] = 1;
    }
    this.tex.needsUpdate = true;
    GROUPS.forEach((n, i) => {
      const q = this.group[n], p = GPOS[n]; let [r, g, b] = [q.c[0] * q.k, q.c[1] * q.k, q.c[2] * q.k];
      if (n !== 'AMB' && n !== 'SCREEN') for (const s of this.shows) { const o = s.fn(s.t, p[0], p[1], [r, g, b], n, true, s.dur); if (o) [r, g, b] = o; }
      const m = n === 'AMB' ? 1 : this.master, v = this.g[i], f = r + g + b > (v.x + v.y + v.z) / m ? 1 - Math.exp(-dt * 45) : 1 - Math.exp(-dt * 14);
      v.x += (r * m - v.x) * f; v.y += (g * m - v.y) * f; v.z += (b * m - v.z) * f;
    });
  }
}
// ---------------------------------------------------------------- light shows
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const SHOWS = {
  // a bright band that travels up the table
  sweepUp: (c, sp = 46, w = 5, n = 1) => (t, x, y, b, id, G) => { const d = ((t * sp) % 60) - 4; if (t * sp > 60 * n) return null; const k = Math.max(0, 1 - Math.abs(y - d) / w); return k > 0 ? mixc(mul(b, .35), mul(col(c), G ? 2.2 : 1.6), k) : mul(b, .35); },
  sweepDown: (c, sp = 46, w = 5) => (t, x, y, b, id, G) => { const d = 50 - t * sp, k = Math.max(0, 1 - Math.abs(y - d) / w); return mixc(mul(b, .35), mul(col(c), G ? 2.2 : 1.6), k); },
  // rings that spread out from a point
  ring: (c, cx, cy, sp = 40, w = 4) => (t, x, y, b, id, G, D) => { const d = Math.hypot(x - cx, y - cy), k = Math.max(0, 1 - Math.abs(d - t * sp) / w); return mixc(mul(b, .5 + .5 * t / D), mul(col(c), G ? 2.4 : 1.7), k); },
  strobe: (c, hz = 14) => (t, x, y, b, id, G, D) => (t * hz) % 1 < .45 ? mul(col(c), (G ? 2.6 : 1.8) * (1 - .4 * t / D)) : [0, 0, 0],
  rainbow: (sp = 1.2) => (t, x, y, b, id, G) => mul(hsv((y / 46 + x / 60 + t * sp) % 1), G ? 1.6 : 1.2),
  spin: (c1, c2, sp = 5) => (t, x, y, b, id, G) => { const a = Math.atan2(y - 21, x - 9.5) + t * sp; return mixc(mul(col(c1), G ? 1.8 : 1.3), mul(col(c2), G ? 1.8 : 1.3), .5 + .5 * Math.sin(a * 2)); },
  sparkle: (c, rate = 9) => (t, x, y, b, id, G) => { const h = Math.sin(x * 12.98 + y * 78.23 + Math.floor(t * rate) * 37.7) * 43758.5, r = h - Math.floor(h); return r > .72 ? mul(col(c), G ? 1.6 : 1.5) : mul(b, .4); },
  dark: (k = .08) => (t, x, y, b) => mul(b, k),
  fadeIn: () => (t, x, y, b, id, G, D) => mul(b, Math.min(1, t / D)),
  heart: (c, hz = 1.6) => (t, x, y, b, id, G) => { const p = (t * hz) % 1, k = Math.exp(-p * 7) + .7 * Math.exp(-((p - .28) ** 2) * 300); return mixc(mul(b, .2), mul(col(c), G ? 2 : 1.4), Math.min(1, k)); },
};
