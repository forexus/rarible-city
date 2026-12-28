// Rarible City - ball physics.
// Runs without any rendering, so the same code is used by the game and by the headless playtests.
// Units: inches, seconds. The table plane is x/y; gravity pulls towards -y because the table is tilted.
import * as L from './layout.js';

const R = L.BALL_R, G = 386.09, D2R = Math.PI / 180;
const SINP = Math.sin(L.PF.PITCH), COSP = Math.cos(L.PF.PITCH);
export const DT = 1 / 2000;
const MU_PF = 0.17;            // ball on lacquered wood
const VMAX = 230;
const WIRE_DRAG = 0.055;

// e: bounce at low speed, k: how quickly bounce is lost with speed (per 100 in/s), mu: grip
const MAT = {
  metal:   { e: 0.5,  k: 0.25, mu: 0.12 },
  wood:    { e: 0.42, k: 0.2,  mu: 0.2 },
  plastic: { e: 0.4,  k: 0.2,  mu: 0.18 },
  rubber:  { e: 0.8,  k: 0.32, mu: 0.5 },
  target:  { e: 0.45, k: 0.25, mu: 0.25 },
  drop:    { e: 0.3,  k: 0.1,  mu: 0.2 },
  bumper:  { e: 0.6,  k: 0.2,  mu: 0.2 },
  feed:    { e: 0.12, k: 0.2,  mu: 0.7 },   // rubber-lined guide that settles the ball on the upper flipper
};
const FLIP = { e: 0.7, k: 0.42, mu: 0.62, accUp: 2500, accDown: 1050 };
const FLIP_MINI = { e: 0.6, k: 0.42, mu: 0.6, accUp: 2200, accDown: 1000 };

let NEXT = 1;
class Ball {
  constructor(x, y, layer = 'pf') {
    this.id = NEXT++;
    this.layer = layer;
    this.x = x; this.y = y; this.z = 0;               // z is height above the current surface
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.wx = 0; this.wy = 0; this.wz = 0;
    this.ox = x; this.oy = y;
    this.q = [0, 0, 0, 1];
    this.ramp = null; this.s = 0; this.t = 0; this.vs = 0; this.vt = 0;
    this.wx3 = x; this.wy3 = y; this.wz3 = R;         // world position of the centre
    this.still = 0; this.age = 0; this.hole = null; this.held = null; this.cool = 0;
    this.lastHit = 0;
  }
  get speed() { return this.layer === 'ramp' ? Math.abs(this.vs) : Math.hypot(this.vx, this.vy); }
}

export class World {
  constructor(seed = 1) {
    this.seed = seed >>> 0 || 1;
    this.time = 0; this.acc = 0;
    this.balls = [];
    this.handlers = [];
    this.btn = { L: false, R: false };
    this.flippersOn = true;
    this.tilted = false;
    this.disc = { w: 0, target: 0, a: 0 };            // turntable spin, rad/s
    this.magnet = 0;                                   // turntable magnet strength 0..1
    this.jawOpen = false;
    this.kickbackLit = true;
    this.assist = 0;                                   // 0..1: gently steers a well-timed flip towards the nearest shot
    this.scripts = [];
    this.build();
  }
  rnd() { let t = (this.seed += 0x6D2B79F5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  on(fn) { this.handlers.push(fn); }
  emit(type, d) { for (const h of this.handlers) h(type, d); }

  // ------------------------------------------------------------ set-up
  build() {
    this.col = { pf: [], deck: [] };
    this.sens = { pf: [], deck: [] };
    const seg = (layer, a, b, r, mat, dev = null) => {
      const c = { k: 0, ax: a[0], ay: a[1], bx: b[0], by: b[1], r, m: MAT[mat], mat, dev, on: true };
      this.col[layer].push(c); return c;
    };
    const circ = (layer, x, y, r, mat, dev = null) => {
      const c = { k: 1, ax: x, ay: y, bx: x, by: y, r, m: MAT[mat], mat, dev, on: true };
      this.col[layer].push(c); return c;
    };
    for (const w of L.walls) for (let i = 0; i < w.pts.length - 1; i++) seg(w.layer, w.pts[i], w.pts[i + 1], w.r, w.mat);
    for (const p of L.posts) circ(p.layer || 'pf', p.x, p.y, p.r, p.mat);

    this.slings = {};
    for (const s of L.slings) {
      const d = { type: 'sling', id: s.id, cool: 0 };
      this.slings[s.id] = d;
      const [a, b, c] = s.tri;
      seg('pf', a, b, s.r, 'rubber'); seg('pf', b, c, s.r, 'rubber'); seg('pf', a, c, s.r, 'rubber', d);
    }
    this.bumpers = {};
    for (const b of L.bumpers) { const d = { type: 'bumper', id: b.id, cool: 0 }; this.bumpers[b.id] = d; circ('pf', b.x, b.y, b.r, 'bumper', d); }
    this.drops = {};
    for (const t of L.drops) { const d = { type: 'drop', id: t.id, up: true }; d.c = seg(t.layer, t.a, t.b, 0.05, 'drop', d); this.drops[t.id] = d; }
    this.standups = {};
    for (const t of L.standups) { const d = { type: 'target', id: t.id, cool: 0 }; seg(t.layer, t.a, t.b, 0.07, 'target', d); this.standups[t.id] = d; }
    this.jaw = { type: 'jaw', id: 'whale', cool: 0 };
    this.jaw.c = seg('pf', L.jaw.a, L.jaw.b, 0.1, 'plastic', this.jaw);
    for (const g of L.gates) { const c = seg(g.layer, g.a, g.b, 0.03, 'metal', { type: 'gate', id: g.id }); c.k = 2; c.nx = g.n[0]; c.ny = g.n[1]; }

    const sen = (layer, id, kind, a, b) => this.sens[layer].push({ id, kind, ax: a[0], ay: a[1], bx: b[0], by: b[1] });
    for (const r of L.rollovers) sen(r.layer, r.id, 'roll', r.a, r.b);
    this.spin = {};
    for (const s of L.spinners) { sen(s.layer, s.id, 'spin', s.a, s.b); this.spin[s.id] = { id: s.id, a: 0, w: 0, acc: 0 }; }
    for (const r of L.ramps) if (r.entry) sen('pf', r.id, 'ramp', r.entry.a, r.entry.b);

    this.grid = { pf: this.makeGrid(this.col.pf), deck: this.makeGrid(this.col.deck) };

    this.flip = L.flippers.map(f => ({
      ...f, a: f.rest * D2R, w: 0, a0: f.rest * D2R, a1: f.up * D2R, dir: f.up > f.rest ? 1 : -1, pressed: false,
      kn: (f.r0 - f.r1) / f.len, p: f.layer === 'deck' ? FLIP_MINI : FLIP, up: false,
    }));
    for (const f of this.flip) f.kc = Math.sqrt(1 - f.kn * f.kn);

    this.ramps = {};
    for (const r of L.ramps) this.ramps[r.id] = this.makeRamp(r);

    const cap = new Ball(L.diamond.x, L.diamond.y0, 'captive');
    this.captive = cap; this.balls.push(cap);
  }
  makeGrid(cols) {
    const NX = 22, NY = 48, cells = Array.from({ length: NX * NY }, () => []);
    const reach = R + 0.2 + 0.7072;
    cols.forEach((c, i) => {
      const x0 = Math.max(0, Math.floor(Math.min(c.ax, c.bx) - reach - c.r)), x1 = Math.min(NX - 1, Math.floor(Math.max(c.ax, c.bx) + reach + c.r));
      const y0 = Math.max(0, Math.floor(Math.min(c.ay, c.by) - reach - c.r)), y1 = Math.min(NY - 1, Math.floor(Math.max(c.ay, c.by) + reach + c.r));
      const dx = c.bx - c.ax, dy = c.by - c.ay, L2 = dx * dx + dy * dy || 1e-9;
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const px = gx + 0.5, py = gy + 0.5, u = Math.max(0, Math.min(1, ((px - c.ax) * dx + (py - c.ay) * dy) / L2));
        if (Math.hypot(px - c.ax - u * dx, py - c.ay - u * dy) < reach + c.r) cells[gy * NX + gx].push(c);
      }
    });
    return { NX, NY, cells };
  }
  makeRamp(r) {
    const p = r.pts, n = p.length, S = new Float64Array(n), T = [], N = [], dH = new Float64Array(n), K = new Float64Array(n);
    for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]);
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dy) || 1e-6;
      T.push([dx / l, dy / l, dz / l]); N.push([-dy / h, dx / h]);
      dH[i] = (dz * COSP + dy * SINP) / l;
    }
    for (let i = 1; i < n - 1; i++) {
      const a = Math.atan2(T[i - 1][1], T[i - 1][0]), b = Math.atan2(T[i + 1][1], T[i + 1][0]);
      let d = b - a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      K[i] = d / (S[i + 1] - S[i - 1]);
    }
    return { id: r.id, p, n, S, T, N, dH, K, len: S[n - 1], hw: r.hw, hw1: r.hw1, wireFrom: r.wireFrom, sWire: S[Math.min(n - 1, r.wireFrom)], sMade: r.made < n ? S[r.made] : 1e9 };
  }

  // ------------------------------------------------------------ commands from the rules
  serve() { const b = new Ball(L.plunger.x, L.plunger.y); this.balls.push(b); return b; }
  addBall(x, y, vx = 0, vy = 0, layer = 'pf') { const b = new Ball(x, y, layer); b.vx = vx; b.vy = vy; b.wy = vx / R; b.wx = -vy / R; this.balls.push(b); return b; }
  remove(b) { const i = this.balls.indexOf(b); if (i >= 0) this.balls.splice(i, 1); }
  inLane(b) { return b.layer === 'pf' && b.x > 18.7 && b.y < 9 && Math.abs(b.vy) < 4; }
  plunge(v) {
    let hit = false;
    for (const b of this.balls) if (b.layer === 'pf' && b.x > 18.7 && b.y < 9.5) { b.vy = v; b.vx = 0; b.wx = -v / R * 0.6; hit = true; }
    if (hit) this.emit('plunge', { v });
    return hit;
  }
  // release a held ball with a given velocity
  release(b, x, y, vx, vy, layer = 'pf', z = 0) {
    b.layer = layer; b.x = b.ox = x; b.y = b.oy = y; b.vx = vx; b.vy = vy; b.z = z; b.vz = 0; b.hole = null; b.held = null; b.cool = 0.35; b.still = 0;
    b.wy = 0.5 * vx / R; b.wx = -0.5 * vy / R; b.wz = 0;
  }
  // move a held ball along a list of 3D points
  carry(b, pts, dur, done) {
    b.layer = 'held'; b.held = pts;
    const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    this.scripts.push({ b, pts, S, len: S[S.length - 1] || 1e-6, t: 0, dur, done });
  }
  setDrop(id, up) { const d = this.drops[id]; d.up = up; d.c.on = up; }
  setJaw(open) { this.jawOpen = open; this.jaw.c.on = !open; }
  toRamp(b, id, s, t, vs, vt) { b.layer = 'ramp'; b.ramp = this.ramps[id]; b.s = s; b.t = t; b.vs = vs; b.vt = vt; b.madeRamp = false; b.wireRamp = false; }
  nudge(dx, dy) { for (const b of this.balls) if (b.layer === 'pf' || b.layer === 'deck') { b.vx += dx; b.vy += dy; } }

  // ------------------------------------------------------------ time stepping
  advance(dt) {
    this.acc += Math.min(dt, 0.05);
    let n = 0;
    while (this.acc >= DT) { this.step(DT); this.acc -= DT; n++; }
    return n;
  }
  step(h) {
    this.time += h;
    for (let i = this.scripts.length - 1; i >= 0; i--) {
      const q = this.scripts[i]; q.t += h;
      const s = Math.min(1, q.t / q.dur) * q.len; let k = 1; while (k < q.S.length - 1 && q.S[k] < s) k++;
      const u = Math.min(1, (s - q.S[k - 1]) / Math.max(1e-6, q.S[k] - q.S[k - 1])), a = q.pts[k - 1], c = q.pts[k];
      q.b.wx3 = a[0] + (c[0] - a[0]) * u; q.b.wy3 = a[1] + (c[1] - a[1]) * u; q.b.wz3 = a[2] + (c[2] - a[2]) * u + R;
      q.b.x = q.b.wx3; q.b.y = q.b.wy3;
      if (q.t >= q.dur) { this.scripts.splice(i, 1); q.done && q.done(q.b); }
    }
    // turntable motor
    const dw = this.disc.target - this.disc.w; this.disc.w += Math.max(-14 * h, Math.min(14 * h, dw)); this.disc.a += this.disc.w * h;
    // spinners wind down
    for (const id in this.spin) {
      const s = this.spin[id]; if (!s.w) continue;
      s.a += s.w * h; s.acc += Math.abs(s.w) * h; s.w *= 1 - 0.95 * h; s.w -= Math.sign(s.w) * 3.5 * h;
      if (s.acc > Math.PI) { s.acc -= Math.PI; this.emit('spin', { id, w: Math.abs(s.w) }); }
      if (Math.abs(s.w) < 1.2) { s.w = 0; s.acc = 0; }
    }
    this.stepFlippers(h);
    const bs = this.balls;
    for (let i = 0; i < bs.length; i++) {
      const b = bs[i]; b.age += h; if (b.cool > 0) b.cool -= h;
      if (b.layer === 'pf' || b.layer === 'deck') this.stepFlat(b, h);
      else if (b.layer === 'ramp') this.stepRamp(b, h);
      else if (b.layer === 'captive') this.stepCaptive(b, h);
    }
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) this.ballBall(bs[i], bs[j]);
    for (const k in this.slings) if (this.slings[k].cool > 0) this.slings[k].cool -= h;
    for (const k in this.bumpers) if (this.bumpers[k].cool > 0) this.bumpers[k].cool -= h;
    for (const k in this.standups) if (this.standups[k].cool > 0) this.standups[k].cool -= h;
    if (this.jaw.cool > 0) this.jaw.cool -= h;
  }
  stepFlippers(h) {
    for (const f of this.flip) {
      const want = this.flippersOn && !this.tilted && this.btn[f.btn];
      if (want !== f.pressed) { f.pressed = want; this.emit(want ? 'flipUp' : 'flipDown', { id: f.id }); }
      const target = want ? f.a1 : f.a0, dir = want ? f.dir : -f.dir;
      if (Math.abs(f.a - target) < 1e-5 && f.w === 0) continue;
      f.w += dir * (want ? f.p.accUp * Math.max(0.12, 1 - Math.abs(f.w) / 82) : f.p.accDown) * h;   // coils lose pull as they speed up
      const na = f.a + f.w * h;
      if ((target - na) * dir <= 0) { f.a = target; f.w = Math.abs(f.w) > 12 ? -f.w * 0.06 : 0; if (Math.abs(f.w) < 1) f.w = 0; } else f.a = na;
    }
  }

  // ---- rolling on the playfield or the deck
  stepFlat(b, h) {
    const deck = b.layer === 'deck';
    b.ox = b.x; b.oy = b.y;
    b.vy -= G * SINP * h;
    if (b.z > 0 || b.vz > 0) {
      b.vz -= G * COSP * h; b.z += b.vz * h;
      if (b.z <= 0) { b.z = 0; if (b.vz < -12) { this.emit('land', { ball: b, v: -b.vz }); b.vz *= -0.32; } else b.vz = 0; }
    }
    if (b.z < 0.02) {
      let ux = b.vx - R * b.wy, uy = b.vy + R * b.wx;
      if (!deck) {
        const dx = b.x - L.turntable.x, dy = b.y - L.turntable.y, d2 = dx * dx + dy * dy;
        if (d2 < L.turntable.r * L.turntable.r) {
          if (this.disc.w) { ux += this.disc.w * dy; uy -= this.disc.w * dx; }
          if (this.magnet > 0) {
            const d = Math.sqrt(d2) + 0.15, a = this.magnet * 2600 / (d * d + 1.2);
            b.vx -= a * dx / d * h; b.vy -= a * dy / d * h; b.vx *= 1 - 5 * this.magnet * h; b.vy *= 1 - 5 * this.magnet * h;
          }
        }
      }
      const u = Math.hypot(ux, uy);
      if (u > 1e-6) {
        const j = Math.min(u * 2 / 7, MU_PF * G * COSP * h * (deck ? 1.1 : 1)) / u, jx = -ux * j, jy = -uy * j;
        b.vx += jx; b.vy += jy; b.wx += 2.5 * jy / R; b.wy -= 2.5 * jx / R;
      }
      const v = Math.hypot(b.vx, b.vy); if (v > 0.01) { const f = Math.max(0, 1 - 1.1 * h / v); b.vx *= f; b.vy *= f; }
      b.wz *= 1 - 0.8 * h;
    }
    const sp = Math.hypot(b.vx, b.vy); if (sp > VMAX) { b.vx *= VMAX / sp; b.vy *= VMAX / sp; }
    if (b.aim && this.time - b.lastHit > 0.006) { if (this.assist > 0) this.aimHelp(b); else b.aim = 0; }
    b.x += b.vx * h; b.y += b.vy * h;
    b.still = sp < 1.5 ? b.still + h : 0;

    // plunger rest
    if (!deck && b.x > 18.7 && b.y < L.plunger.y) { b.y = L.plunger.y; if (b.vy < 0) { if (b.vy < -10) this.emit('hit', { ball: b, v: -b.vy, mat: 'metal' }); b.vy *= -0.2; } }

    const g = this.grid[deck ? 'deck' : 'pf'], gx = b.x | 0, gy = b.y | 0;
    if (gx >= 0 && gx < g.NX && gy >= 0 && gy < g.NY) { const cell = g.cells[gy * g.NX + gx]; for (let i = 0; i < cell.length; i++) if (cell[i].on) this.collide(b, cell[i]); }
    for (const f of this.flip) if ((f.layer === 'deck') === deck) this.hitFlipper(b, f);

    // switches that the ball rolls through
    const ss = this.sens[deck ? 'deck' : 'pf'];
    for (let i = 0; i < ss.length; i++) {
      const s = ss[i], ex = s.bx - s.ax, ey = s.by - s.ay;
      const d0 = (b.ox - s.ax) * ey - (b.oy - s.ay) * ex, d1 = (b.x - s.ax) * ey - (b.y - s.ay) * ex;
      if ((d0 > 0) === (d1 > 0)) continue;
      const l2 = ex * ex + ey * ey, u = ((b.x - s.ax) * ex + (b.y - s.ay) * ey) / l2;
      if (u < -0.02 || u > 1.02) continue;
      if (s.kind === 'roll') this.emit('roll', { id: s.id, ball: b, up: b.vy > 0, v: sp });
      else if (s.kind === 'spin') { const q = this.spin[s.id]; q.w = Math.sign(b.vy) * Math.min(95, Math.abs(b.vy) * 0.62); b.vx *= 0.95; b.vy *= 0.94; this.emit('spinHit', { id: s.id, ball: b, v: sp }); }
      else if (s.kind === 'ramp' && b.vy > 0) {
        const r = this.ramps[s.id], c = r.p[0], T = r.T[0], N = r.N[0];
        const vs = (b.vx * T[0] + b.vy * T[1]) * 0.93, vt = b.vx * N[0] + b.vy * N[1];
        this.toRamp(b, s.id, 0.001, (b.x - c[0]) * N[0] + (b.y - c[1]) * N[1], vs, vt * 0.7);
        this.emit('rampIn', { id: s.id, ball: b, v: vs }); return;
      }
    }
    if (b.cool <= 0) for (const o of L.holes) {
      if ((o.layer === 'deck') !== deck) continue;
      if (o.id === 'whale' && !this.jawOpen && b.y < 33) continue;
      const dx = b.x - o.x, dy = b.y - o.y, d2 = dx * dx + dy * dy;
      if (d2 < o.r * o.r && (!o.maxV || sp < o.maxV)) {
        b.layer = 'held'; b.hole = o.id; b.vx = b.vy = 0; b.z = 0;
        const z0 = deck ? L.PF.DECK_Z : 0;
        this.carry(b, [[b.x, b.y, z0], [o.x, o.y, z0 - (o.id === 'lobby' || o.id === 'whale' ? 0 : 0.35)]], 0.07, () => this.emit('hole', { id: o.id, ball: b }));
        return;
      }
    }
    if (deck && b.y < 37.62 && b.x < 6.9) {
      const r = this.ramps.deckExit; let k = 0; while (k < r.n - 1 && r.p[k][0] > b.x) k++;
      this.emit('deckDrain', { ball: b }); this.toRamp(b, 'deckExit', r.S[k], 0, Math.max(10, -b.vx * 0.5), 0); return;
    }
    if (!deck) {
      const k = L.kickback;
      if (this.kickbackLit && b.x < 2.0 && b.y < k.y && b.vy < 0) { this.kickbackLit = false; b.vx = 0; b.x = k.x; b.vy = 86 + 8 * this.rnd(); b.wx = 0; this.emit('kickback', { ball: b }); }
      if (b.y < L.drainY && b.x < 18.5) { this.remove(b); this.emit('drain', { ball: b }); return; }
      if (b.x < -1 || b.x > 21.5 || b.y > 47 || b.y < 3) { this.remove(b); this.emit('lost', { ball: b }); return; }
    }
    b.wx3 = b.x; b.wy3 = b.y; b.wz3 = R + b.z + (deck ? L.PF.DECK_Z : 0);
  }
  collide(b, c) {
    let dx = c.bx - c.ax, dy = c.by - c.ay, u = 0;
    if (c.k !== 1) { const l2 = dx * dx + dy * dy || 1e-9; u = ((b.x - c.ax) * dx + (b.y - c.ay) * dy) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u; }
    let nx = b.x - c.ax - dx * u, ny = b.y - c.ay - dy * u, d = Math.sqrt(nx * nx + ny * ny); const lim = R + c.r;
    if (d >= lim) return;
    if (d < 1e-6) { nx = 0; ny = 1; d = 1; } else { nx /= d; ny /= d; }
    if (c.k === 2) { // one-way gate: solid only from the far side
      const side = nx * c.nx + ny * c.ny; if (side <= 0) return;
      const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.25 * vn * nx; b.vy -= 1.25 * vn * ny; }
      const push = Math.min(lim - d, 0.02); b.x += nx * push; b.y += ny * push; return;
    }
    const pen = lim - d; b.x += nx * pen; b.y += ny * pen;
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return;
    const sp = -vn, dev = c.dev;
    if (dev) {
      if (dev.type === 'sling' && sp > 14 && dev.cool <= 0 && u > 0.1 && u < 0.9 && !this.tilted) {
        dev.cool = 0.09; const k = 66 + 18 * this.rnd();
        b.vx += nx * (sp + k); b.vy += ny * (sp + k); const tw = (this.rnd() - 0.5) * 24; b.vx += -ny * tw; b.vy += nx * tw; b.vz = 10;
        this.emit('sling', { id: dev.id, ball: b }); return;
      }
      if (dev.type === 'bumper' && sp > 3 && dev.cool <= 0 && !this.tilted) {
        dev.cool = 0.06; 
        // the longer one ball rattles around up here, the softer the kick: it always comes down within a few seconds
        if (this.time - (b.bumpT ?? -9) > 1.6) b.bump0 = this.time; b.bumpT = this.time;
        const k = (38 + 14 * this.rnd()) * Math.max(0.3, Math.min(1, 1 - (this.time - b.bump0 - 1.4) / 1.6));
        // a hit from above is thrown sideways instead of straight back up through the top lanes
        const up = Math.max(0, ny), side = Math.abs(nx) > 0.12 ? Math.sign(nx) : this.rnd() < 0.5 ? -1 : 1; let ex = nx + side * 0.9 * up, ey = up ? ny * 0.3 : ny; const el = Math.hypot(ex, ey), tw = (this.rnd() - 0.5) * 24;
        ex /= el; ey /= el; b.vx = b.vx * 0.15 + ex * k - ey * tw; b.vy = b.vy * 0.15 + ey * k + ex * tw;
        this.emit('bumper', { id: dev.id, ball: b }); return;
      }
    }
    const e = c.m.e / (1 + c.m.k * sp / 100) * (sp < 4 ? 0.2 : 1);
    this.bounce(b, nx, ny, vn, 0, 0, e, c.m.mu);
    if (sp > 9) this.emit('hit', { ball: b, v: sp, mat: c.mat });
    if (!dev) return;
    if (dev.type === 'drop' && sp > 9) { this.setDrop(dev.id, false); this.emit('drop', { id: dev.id, ball: b, v: sp }); }
    else if (dev.type === 'target' && sp > 8 && dev.cool <= 0) { dev.cool = 0.12; this.emit('target', { id: dev.id, ball: b, v: sp }); }
    else if (dev.type === 'jaw' && sp > 12 && dev.cool <= 0) { dev.cool = 0.2; this.emit('whaleHit', { ball: b, v: sp }); }
  }
  // impulse against a surface moving at (sx, sy), with grip acting on the ball's spin
  bounce(b, nx, ny, vn, sx, sy, e, mu) {
    const jn = -(1 + e) * vn, tx = -ny, ty = nx;
    const vt = (b.vx - sx) * tx + (b.vy - sy) * ty - R * b.wz;
    const lim = mu * jn, jt = Math.max(-lim, Math.min(lim, -vt * 2 / 7));
    b.vx += nx * jn + tx * jt; b.vy += ny * jn + ty * jt; b.wz -= 2.5 * jt / R;
    // roll against the wall: the ball tries to climb, which takes some forward roll out of it
    const uz = R * (b.wy * nx - b.wx * ny), jz = Math.max(-lim, Math.min(lim, -uz * 2 / 7));
    b.wx += -2.5 * ny * jz / R; b.wy += 2.5 * nx * jz / R;
    if (jz > 6 && b.z < 0.3) b.vz = Math.min(26, b.vz + jz * 0.55);
  }
  hitFlipper(b, f) {
    const px = b.x - f.x, py = b.y - f.y, reach = f.len + f.r1 + R + 0.1;
    if (px * px + py * py > reach * reach) return;
    const ca = Math.cos(f.a), sa = Math.sin(f.a);
    const lx = px * ca + py * sa, ly = -px * sa + py * ca, sgn = ly >= 0 ? 1 : -1, ay = Math.abs(ly);
    const s = lx * f.kc - ay * f.kn; let nlx, nly, d;
    if (s <= 0) { d = Math.hypot(lx, ay) || 1e-6; nlx = lx / d; nly = ay / d; d -= f.r0; }
    else if (s >= f.len * f.kc) { const ex = lx - f.len; d = Math.hypot(ex, ay) || 1e-6; nlx = ex / d; nly = ay / d; d -= f.r1; }
    else { nlx = f.kn; nly = f.kc; d = lx * nlx + ay * nly - f.r0; }
    if (d >= R) return;
    nly *= sgn;
    const nx = nlx * ca - nly * sa, ny = nlx * sa + nly * ca, pen = R - d;
    b.x += nx * pen; b.y += ny * pen;
    const cx = b.x - nx * R - f.x, cy = b.y - ny * R - f.y;           // contact point from the pivot
    const sx = -f.w * cy, sy = f.w * cx, vn = (b.vx - sx) * nx + (b.vy - sy) * ny;
    if (vn >= 0) return;
    const sp = -vn, e = sp < 5 ? 0 : f.p.e / (1 + f.p.k * sp / 100);
    this.bounce(b, nx, ny, vn, sx, sy, e, f.p.mu);
    if (sp > 14 && this.time - b.lastHit > 0.03) this.emit('hit', { ball: b, v: sp, mat: 'flipper' });
    b.lastHit = this.time; b.lastFlip = f.id; b.aim = f.w ? 1 : b.aim || 0;
  }
  // shot assist: once the ball has left a moving flipper, take out part of a small aiming error
  aimHelp(b) {
    b.aim = 0; const v = Math.hypot(b.vx, b.vy); if (v < 95 || b.vy < 60) return; let best = 0, bd = 1;
    for (const [x, y, tol] of L.aims) { const dx = x - b.x, dy = y - b.y; if (dy < 5) continue; const e = Math.atan2(dy, dx) - Math.atan2(b.vy, b.vx), k = Math.abs(e) / tol; if (k < bd) { bd = k; best = e; } }
    const a = best * this.assist, c = Math.cos(a), s = Math.sin(a), vx = b.vx; b.vx = vx * c - b.vy * s; b.vy = vx * s + b.vy * c;
  }

  // ---- climbing a ramp or riding a wireform: gravity along the path decides everything
  stepRamp(b, h) {
    const r = b.ramp, wire = b.s >= r.sWire;
    let i = Math.min(r.n - 2, Math.max(0, Math.floor(b.s / 0.25))); while (i < r.n - 2 && r.S[i + 1] < b.s) i++; while (i > 0 && r.S[i] > b.s) i--;
    const u = Math.max(0, Math.min(1, (b.s - r.S[i]) / (r.S[i + 1] - r.S[i]))), mix = (A, B) => A + (B - A) * u;
    const dH = mix(r.dH[i], r.dH[i + 1]), K = mix(r.K[i], r.K[i + 1]);
    const Nx = mix(r.N[i][0], r.N[i + 1][0]), Ny = mix(r.N[i][1], r.N[i + 1][1]);
    b.vs -= 5 / 7 * G * dH * h;
    b.vs -= Math.sign(b.vs) * Math.min(Math.abs(b.vs), (wire ? 1.5 : 2.5) * h + Math.abs(b.vs) * (wire ? 0.22 : 0.3) * h);
    if (wire && b.vs > 0) b.vs -= WIRE_DRAG * b.vs * b.vs * h;      // the return wires brake the ball, so it reaches the flipper at a playable pace
    const lat = -K * b.vs * b.vs - 5 / 7 * G * SINP * Ny;
    if (wire) { b.vt += (lat * 0.12 - b.t * 900 - b.vt * 14) * h; b.t += b.vt * h; b.t = Math.max(-0.12, Math.min(0.12, b.t)); }
    else {
      const f = Math.min(1, b.s / r.sWire), lim = r.hw + (r.hw1 - r.hw) * f - R;
      b.vt += lat * h; b.t += b.vt * h;
      if (Math.abs(b.t) > lim) {
        const sg = Math.sign(b.t); b.t = sg * lim;
        if (b.vt * sg > 0) { const dv = b.vt * sg; b.vt = -sg * dv * (dv > 4 ? 0.35 : 0); b.vs -= Math.sign(b.vs) * Math.min(Math.abs(b.vs), dv * 0.07); if (dv > 12) this.emit('hit', { ball: b, v: dv, mat: 'ramp' }); }
      }
    }
    b.s += b.vs * h;
    if (!b.wireRamp && b.s >= r.sWire) { b.wireRamp = true; this.emit('wire', { id: r.id, ball: b }); }
    if (!b.madeRamp && b.s >= r.sMade) { b.madeRamp = true; this.emit('rampMade', { id: r.id, ball: b, v: b.vs }); }
    if (b.s < 0) {
      const c = r.p[0], T = r.T[0], N = r.N[0];
      b.layer = 'pf'; b.ramp = null; b.x = c[0] + N[0] * b.t; b.y = c[1] + N[1] * b.t - 0.02; b.ox = b.x; b.oy = b.y;
      b.vx = T[0] * b.vs + N[0] * b.vt; b.vy = T[1] * b.vs + N[1] * b.vt; b.z = 0; b.wx = -b.vy / R; b.wy = b.vx / R; b.wz = 0;
      this.emit('rampFail', { id: r.id, ball: b }); return;
    }
    if (b.s >= r.len) {
      const e = r.p[r.n - 1], T = r.T[r.n - 1];
      b.layer = 'pf'; b.ramp = null; b.x = b.ox = e[0]; b.y = b.oy = e[1]; b.z = e[2]; b.vz = -6;
      b.vx = T[0] * b.vs * 0.8; b.vy = T[1] * b.vs * 0.8; b.wx = -b.vy / R; b.wy = b.vx / R; b.wz = 0;
      this.emit('rampExit', { id: r.id, ball: b }); return;
    }
    const a = r.p[i], c = r.p[i + 1];
    b.wx3 = mix(a[0], c[0]) + Nx * b.t; b.wy3 = mix(a[1], c[1]) + Ny * b.t; b.wz3 = mix(a[2], c[2]) + R;
    b.x = b.wx3; b.y = b.wy3; b.vx = r.T[i][0] * b.vs; b.vy = r.T[i][1] * b.vs;
    b.wx = -r.T[i][1] * b.vs / R; b.wy = r.T[i][0] * b.vs / R; b.wz = 0;
    b.still = Math.abs(b.vs) < 1.5 ? b.still + h : 0;
  }
  stepCaptive(b, h) {
    const d = L.diamond;
    b.vx = 0; b.vy -= 5 / 7 * G * SINP * h + Math.sign(b.vy) * Math.min(Math.abs(b.vy), 6 * h); b.y += b.vy * h; b.x = d.x;
    if (b.y < d.y0) { b.y = d.y0; b.vy = b.vy < -8 ? -b.vy * 0.25 : 0; }
    if (b.y > d.y1) { b.y = d.y1; if (b.vy > 0) { const v = b.vy; b.vy *= -0.4; this.emit('diamond', { v }); } }
    b.wx = -b.vy / R; b.wx3 = b.x; b.wy3 = b.y; b.wz3 = R;
  }
  ballBall(a, b) {
    if (a.layer === 'held' || b.layer === 'held') return;
    const dx = b.wx3 - a.wx3, dy = b.wy3 - a.wy3, dz = b.wz3 - a.wz3, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= 4 * R * R || d2 < 1e-9) return;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, pen = 2 * R - d;
    const mv = (o, sx, sy) => {
      if (o.layer === 'ramp') { const i = Math.min(o.ramp.n - 1, Math.floor(o.s / 0.25)), T = o.ramp.T[i]; return [T[0] * sx + T[1] * sy]; }
      return null;
    };
    // push apart
    const push = (o, k) => {
      if (o.layer === 'ramp') { o.s += mv(o, nx, ny)[0] * k; }
      else if (o.layer === 'captive') { o.y += ny * k; }
      else { o.x += nx * k; o.y += ny * k; }
    };
    push(a, -pen / 2); push(b, pen / 2);
    if (vn >= 0) return;
    const j = -(1 + 0.88) * vn / 2;
    const imp = (o, k) => {
      if (o.layer === 'ramp') o.vs += mv(o, nx, ny)[0] * k * 1.0;
      else if (o.layer === 'captive') o.vy += ny * k;
      else { o.vx += nx * k; o.vy += ny * k; }
    };
    imp(a, -j); imp(b, j);
    if (-vn > 8) this.emit('ballBall', { v: -vn, a, b });
  }
}
