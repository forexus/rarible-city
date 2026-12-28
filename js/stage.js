// The show: moving parts, inserts and neon that follow the rules, light shows, particles, beams, fireworks and cameras.
import * as THREE from '../lib/three.module.min.js';
import * as L from './layout.js';
import { SHOWS, col, hsv } from './lamps.js';
import { level, UP } from './engine.js';
import { WHO } from './rules.js';
const V3 = THREE.Vector3, D = Math.PI / 180, X = new V3(1, 0, 0), Z = new V3(0, 0, 1), rnd = Math.random, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, pick = a => a[rnd() * a.length | 0], ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const PK = '#FF2E93', CY = '#19F0FF', YE = '#FAFF00', OR = '#FF7A2F', PU = '#8A5CFF', TE = '#19E8D8', WH = '#FFF2E8', SHOT = { orbit: [1.4, 30], gallery: [3.4, 31], causeway: [5.6, 29], lobby: [7.7, 33], whale: [10.7, 33.6], skyway: [13.4, 29], diamond: [15.35, 29.5], right: [17.3, 31] };
const C = { PK: col(PK), CY: col(CY), YE: col(YE), OR: col(OR), PU: col(PU), TE: col(TE), WH: col(WH) }, NEON = [C.PK, C.CY, C.YE, C.OR];

export class Stage {
  constructor(eng, w, snd) {
    this.e = eng; this.l = eng.lamps; this.w = w; this.s = snd; this.t = 0; this.a = {}; this.v = {}; this.pulse = {}; this.jaw = 0; this.jawV = 0; this.jawOn = false; this.pull = 0; this.heli = 0; this.whirl = 0; this.liftOn = 0; this.paintK = 0; this.calm = false; this.sway = 0; this.cine = null; this.mode = 'player'; this.off = [0, 0]; this.camP = new V3(0, -20, 30); this.camL = new V3(10, 20, 0); this.camF = 45; this.by = 12; this.bx = 10; this.inset = { l: -.98, r: .98, t: .96, b: -.96 }; this.beams = []; this.fw = 0; this.dark = 0; this.att = 0; this.attT = 99; this.attI = -1; this.q = new THREE.Quaternion(); this.night = 1; this.bases();
  }
  bases() {   // resting colour and strength of every light group
    this.base = { AMB: ['#b7a8ff', .5], GI_LL: ['#ffb9d8', 1.35], GI_LR: ['#bdeeff', 1.35], GI_ML: ['#ffc7a4', 1.25], GI_MR: ['#bbf1ff', .95], GI_UL: ['#ffd2b4', 1.05], GI_UR: ['#e0c8ff', 1.05], BUMP: ['#ff8ac8', .7], DECK: ['#8ff5ff', .4], HOTEL: ['#ff9ad0', .4], WHALE: ['#66c8ff', 1.1], FL_L: ['#ff5fa8', 0], FL_R: ['#19f0ff', 0], FL_B: ['#ffffff', 0], SPOT: ['#fff0e4', 4.6], SCREEN: ['#c79aff', .95], RAMPL: ['#ff2e93', .09], RAMPR: ['#19f0ff', .09], SUN: ['#ffb060', .26], APRON: ['#f4ff3a', .16] }; this.gi = 1;
  }
  hit(k, v = 1) { this.a[k] = Math.max(this.a[k] || 0, v); }
  glow(g, c, k = 1) { const p = this.pulse[g] ||= [0, 0, 0]; c = col(c); for (let i = 0; i < 3; i++) p[i] = Math.max(p[i], c[i] * k); }
  dome(i, c, k = 1.6) { this.l.set('dome' + i, 'flash', c, k); }
  domes(c, k = 1.6) { for (let i = 0; i < 8; i++) this.dome(i, Array.isArray(c) ? c[i % c.length] : c, k); }
  flash(c, k = .25) { const p = this.e.post; if (this.calm) k *= .25; p.flash = Math.max(p.flash, k); p.flashC.set(...col(c)); }
  kick(x, y, z) { if (this.calm) return; this.e.shakeV.x += x; this.e.shakeV.y += y; this.e.shakeV.z += z; }
  confetti(n = 90, cols = NEON) { for (let i = 0; i < n; i++) this.e.spark([1 + 18 * rnd(), 12 + 32 * rnd(), 11 + 8 * rnd()], [(rnd() - .5) * 26, (rnd() - .5) * 20, -6 * rnd()], pick(cols), .13 + .12 * rnd(), 2.4 + 1.6 * rnd(), 1, -22, (rnd() - .5) * 16); }
  fountain(x, y, z, cols, n = 40, sp = 46) { for (let i = 0; i < n; i++) this.e.spark([x, y, z], [(rnd() - .5) * sp * .7, (rnd() - .5) * sp * .7, sp * (.6 + .9 * rnd())], pick(cols), .1 + .13 * rnd(), .8 + .7 * rnd(), rnd() < .25 ? 3 : 0, -95, 0); }
  fireworks(n) { this.fw = Math.max(this.fw, n); }
  beam(dur, cols = [C.PK, C.CY, C.YE]) { this.beamT = Math.max(this.beamT || 0, dur); this.beamC = cols; }
  // ------------------------------------------------------------ physics events that you can see and hear
  physics(t, d) {
    const e = this.e, b = d?.ball, x = b?.x ?? d?.x ?? 9.5, y = b?.y ?? 20, z = b?.layer === 'deck' ? 5 : .6, p = (x - 9.5) / 12, s = this.s, vol = v => clamp((v / 120) ** .8, .05, 1);
    switch (t) {
      case 'flipUp': s.any('flipup', 3, { g: d.id === 'P' ? .4 : .75, p: d.id === 'L' || d.id === 'P' ? -.35 : .35, gap: 0 }); this.kick(0, 0, d.id === 'P' ? 0 : .5); break;
      case 'flipDown': s.any('flipdn', 3, { g: .5, p: d.id === 'L' || d.id === 'P' ? -.35 : .35, gap: 0 }); break;
      case 'plunge': s.fx('launch', { g: clamp((d.v - 40) / 34, .35, 1), p: .7 }); this.v.plunger = 60; e.burst([19.35, 8, .7], C.YE, 16, 34, .09, .5, 0, -40); break;
      case 'sling': { const l = d.id === 'slingL'; s.any('sling', 3, { p, g: .9 }); this.hit('kick_' + d.id); this.hit(d.id); this.glow(l ? 'GI_LL' : 'GI_LR', l ? PK : CY, 2.2); e.burst([x + (l ? .5 : -.5), y, .8], l ? C.PK : C.CY, 14, 42, .1, .45); this.kick(l ? 2.4 : -2.4, 1, 0); break; }
      case 'bumper': { const i = +d.id[4] - 1, q = L.bumpers[i], c = [C.PK, C.CY, C.YE][i]; s.any('bump', 3, { p, g: .95 }); this.hit(d.id); this.glow('BUMP', [PK, CY, YE][i], 2.6); e.burst([q.x, q.y, 1.9], c, 18, 52, .11, .5); e.spark([q.x, q.y, 2.2], [0, 0, 0], c, 1.1, .35, 2, 0); this.kick((q.x - x) * 1.6, (q.y - y) * 1.6, .6); break; }
      case 'spin': s.any('spin', 2, { p, g: clamp(d.w / 60, .15, .7), gap: 14 }); this.e.spark([d.id === 'spinL' ? 1.37 : 17.3, d.id === 'spinL' ? 31.2 : 31.6, 1.4], [(rnd() - .5) * 20, (rnd() - .5) * 20, 26 * rnd()], C.YE, .1, .4, 3, -60); break;
      case 'spinHit': s.any('metal', 3, { p, g: .3 }); break;
      case 'target': s.any('target', 3, { p, g: vol(d.v) }); this.hit('t_' + d.id); { const q = L.standups.find(o => o.id === d.id), m = d.id.startsWith('mint'); e.burst([(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, q.layer === 'deck' ? 4.9 : .6], m ? C.TE : d.id === 'bid' ? C.PK : C.OR, 14, 34, .09, .45); if (m) this.glow('GI_MR', TE, 1.6); } break;
      case 'drop': s.fx('drop', { p, g: vol(d.v) + .2 }); { const q = L.drops.find(o => o.id === d.id); e.burst([(q.a[0] + q.b[0]) / 2 + .2, (q.a[1] + q.b[1]) / 2, .6], C.YE, 16, 34, .1, .5); this.glow('GI_ML', YE, 1.5); } break;
      case 'hit': { const v = d.v, g = vol(v); if (d.mat === 'rubber' || d.mat === 'feed') s.any('rubber', 3, { p, g: g * .8 }); else if (d.mat === 'metal') s.any('metal', 3, { p, g: g * .55 }); else if (d.mat === 'flipper') s.any('rubber', 3, { p, g: g * .55, r: 1.2 }); else if (d.mat === 'ramp') s.any('plastic', 3, { p, g: g * .5 }); else if (d.mat !== 'bumper' && d.mat !== 'target' && d.mat !== 'drop') s.any('plastic', 3, { p, g: g * .7 }); if (v > 130 && d.mat !== 'flipper') e.burst([x, y, z], C.WH, 5, 20, .06, .25); break; }
      case 'ballBall': s.fx('ballball', { p: ((d.a?.x ?? 9.5) - 9.5) / 12, g: vol(d.v) }); if (d.v > 60) e.burst([(d.a.wx3 + d.b.wx3) / 2, (d.a.wy3 + d.b.wy3) / 2, 1], C.WH, 8, 26, .07, .3); break;
      case 'land': s.fx('land', { p, g: clamp(d.v / 60, .1, .7) }); break;
      case 'rampExit': s.any('metal', 3, { p, g: .3 }); break;
      case 'rampIn': s.any('plastic', 3, { p, g: .45, r: .8 }); this.hit('in_' + d.id); break;
      case 'rampMade': if (d.id !== 'deckExit') { this.hit('run_' + d.id, 1.6); const l = d.id === 'causeway'; this.glow(l ? 'RAMPL' : 'RAMPR', l ? PK : CY, 1.6); } break;
      case 'roll': if (d.id === 'shooter' || d.id === 'orbTop' && d.up) s.fx('gate', { p, g: .5 }); if (d.id === 'orbTop' || d.id === 'nftT') this.hit('gate'); break;
      case 'whaleHit': this.hit('whale', 1); this.jawV += 14; e.burst([10.75, 32.6, 1.4], C.CY, 26, 44, .12, .6); this.glow('WHALE', CY, 2.4); this.kick(0, 3, .5); break;
      case 'diamond': this.hit('gem'); e.burst([15.35, 32.5, 2.4], [col('#B08CFF'), C.CY, C.WH], 40, 46, .11, .9, 3, -50); break;
      case 'kickback': s.fx('kickout', { p: -.7 }); e.burst([1.24, 13.6, .7], C.OR, 22, 46, .1, .5); this.kick(0, 3, 0); break;
      case 'drain': s.fx('drain', { p }); break;
      case 'deckDrain': s.any('plastic', 3, { p, g: .4 }); break;
    }
  }
  // ------------------------------------------------------------ events from the rules
  fx(k, d = {}) {
    const e = this.e;
    switch (k) {
      case 'jaw': this.jawOn = d.open; break; case 'lift': this.liftOn = 1.3; this.liftBall = d.ball; break; case 'gem': this.hit('gem', 1.5); break;
      case 'kick': if (d.h === 'whale') { this.fountain(d.x, d.y, 1.5, [C.CY, C.WH, C.CY], 36, 36); this.kick(0, -3, 1); } else e.burst([d.x, d.y, d.h === 'whirl' ? 5 : .8], C.YE, 20, 40, .1, .5); break;
      case 'whirl': this.whirl = 1.6; this.fountain(5.55, 42.35, 4.8, [C.CY, C.WH, C.TE], 60, 40); break; case 'paint': { const c = col(hsvHex(rnd())); this.paintC = c; const n = pick(this.l.names.slice(this.l.first)), i = this.l.ix[n] * 3, q = this.l.pos; e.burst([q[i], q[i + 1], .8], c, 26, 40, .2, .9, 0, -70); this.paint ||= {}; this.paint[n] = c; break; }
      case 'sign': { const p = SHOT[d.s]; e.burst([...p, 1.6], C.TE, 50, 48, .13, .9, 3, -60); this.domes('#3DFF8F', 1); break; }
      case 'skill': e.burst([d.x, d.y, 1], NEON, 70, 60, .14, 1, 3, -70); this.flash(YE, .16); break;
      case 'modeShot': this.domes(d.c, 1.2); this.kick(0, 2, 0); break;
      case 'jackpot': { const p = SHOT[d.s] || SHOT.whale, big = d.k > 1; this.fountain(p[0], p[1], 1.4, NEON, big ? 150 : 70, big ? 70 : 54); this.confetti(big ? 260 : 80); this.flash(big ? '#ffffff' : PK, big ? .5 : .22); e.post.rad = this.calm ? 0 : big ? .16 : .07; this.v.ca = big ? .02 : .01; this.kick(0, big ? 9 : 4, big ? 3 : 1); this.beam(big ? 5 : 2.4); if (big) this.fireworks(9); break; }
      case 'win': this.confetti(240, [col(d.c), C.WH, C.YE]); this.fireworks(7); this.flash(d.c, .3); this.beam(4, [col(d.c), C.WH]); this.paint = null; break;
      case 'mult': this.confetti(70); this.flash(d.x > 2 ? '#FF2A2A' : '#3DFF8F', .2); this.beam(2.5); break; case 'warn': this.flash('#FF2A2A', .3); this.v.ca = .02; break; case 'dropsUp': this.hit('dropsUp'); break; case 'drain': this.kick(0, -3, 0); break;
      case 'hole': if (d.h === 'gallery') { e.burst([3.42, 31, .6], C.YE, 26, 34, .1, .6); this.glow('GI_UL', YE, 1.6); } else if (d.h === 'lobby') { e.burst([7.75, 33.2, .6], C.TE, 24, 34, .1, .6); this.glow('HOTEL', PK, 1.4); } break;
    }
  }
  show(k, ...o) {
    const l = this.l, S = SHOWS, sh = (f, d, p = 2, t = 'main') => l.show(f, d, p, t);
    switch (k) {
      case 'ready': l.stop('att'); sh(S.fadeIn(), 1.1, 3); this.paint = null; break; case 'hype': sh(S.rainbow(1.6), 1.7); break; case 'frenzy': sh(S.ring(PK, 15.3, 38, 34, 5), 1.3); break; case 'skill': sh(S.sparkle(YE, 18), 1.1); this.domes(YE); break; case 'nft': sh(S.sweepDown(YE, 60, 6), .8); break;
      case 'rarity': sh(S.spin(o[0], '#ffffff', 9), 1.1); this.domes(o[0]); break; case 'mint': sh(S.ring(TE, 17.6, 20, 42, 4), 1); this.domes(TE); break; case 'drop': sh(S.strobe(YE, 9), .7); break; case 'ring': sh(S.ring(o[0], o[1] ?? 9.5, o[2] ?? 21, 46, 4), .8); break;
      case 'jackpot': sh(S.strobe(o[0] || PK, 13), .55, 4); l.show(S.sweepUp(YE, 70, 7), 1.2, 3, 'jp2'); this.domes([PK, CY, YE, OR], 2); break; case 'extra': sh(S.heart('#FF2A2A', 1.5), 2.6, 4); this.domes('#FF2A2A', 2); this.confetti(120); break; case 'lock': sh(S.ring(CY, 10.75, 34, 30, 6), 1.6); this.glow('WHALE', CY, 3); break;
      case 'moby': sh(S.dark(.05), 1.5, 4); setTimeout(() => { sh(S.strobe(CY, 11), 1.1, 4); this.domes([CY, WH], 2.4); this.flash(CY, .35); this.beam(8, [C.CY, C.PK]); }, 1500); break; case 'pool': sh(S.spin(CY, PK, 7), 2, 3); this.domes([CY, PK], 2); this.beam(6, [C.CY, C.PK]); this.confetti(120, [C.CY, C.WH, C.PK]); break;
      case 'golden': sh(S.dark(.04), 1.3, 4); setTimeout(() => { sh(S.sweepUp(YE, 30, 9), 1.9, 4); this.domes(YE, 2.4); this.beam(9, [C.YE, C.OR]); this.confetti(200, [C.YE, C.OR, C.WH]); this.fireworks(6); }, 1300); break;
      case 'sunrise': sh(S.dark(.03), 1.5, 4); setTimeout(() => { sh(S.sweepUp(OR, 20, 14), 2.8, 4); this.domes([OR, YE, PK], 2.6); this.beam(14, [C.OR, C.YE, C.PK]); this.confetti(300, [C.YE, C.OR, C.PK]); this.fireworks(16); }, 1500); break; case 'finale': sh(S.rainbow(3), 3.4, 5); this.fireworks(24); this.confetti(380); this.domes([PK, CY, YE, OR], 3); break;
      case 'mode': sh(S.spin(o[0], '#ffffff', 6), 1.6, 3); this.domes(o[0], 1.6); break; case 'win': sh(S.rainbow(2.4), 2, 4); this.domes(o[0], 2); break; case 'drain': sh(S.sweepDown('#1a5cff', 34, 8), 1.8, 4); break; case 'bonus': sh(S.sparkle(YE, 16), .9, 3); this.confetti(60); break;
    }
  }
  tilt() { this.l.show(SHOWS.dark(0), 2.4, 9, 'tilt'); this.flash('#FF2A2A', .4); this.kick(9, 4, 2); this.v.ca = .03; }
  slow(k, d) { this.slowK = k; this.slowT = d; }
  timeScale(dt) { if (!(this.slowT > 0)) return 1; this.slowT -= dt; return mix(this.slowK, 1, ease(1 - this.slowT / .35)); }
  // ------------------------------------------------------------ every frame
  update(dt, game) {
    this.t += dt; const e = this.e, n = e.nodes, w = this.w, a = this.a, t = this.t, p = e.post; for (const k in a) a[k] = Math.max(0, a[k] - dt * (k.startsWith('run_') ? 1.1 : k.startsWith('t_') ? 9 : k === 'whale' ? 3 : 7)); for (const g in this.pulse) { const q = this.pulse[g], f = Math.exp(-dt * 7); q[0] *= f; q[1] *= f; q[2] *= f; }
    p.flash *= Math.exp(-dt * 9); if (p.flash < .002) p.flash = 0; p.rad *= Math.exp(-dt * 5); if (p.rad < .001) p.rad = 0; this.v.ca = (this.v.ca || 0) * Math.exp(-dt * 5); p.ca = .0018 + this.v.ca;
    const Q = this.q, rotX = (o, r) => o.quaternion.copy(o.userData.q0).multiply(Q.setFromAxisAngle(X, r)), rotZ = (o, r) => o.quaternion.copy(o.userData.q0).multiply(Q.setFromAxisAngle(Z, r));
    for (const f of w.flip) { const o = n['flip' + f.id]; o.rotation.set(0, 0, f.a); }
    for (const [k, nx, ny] of [['slingL', .88, .47], ['slingR', -.88, .47]]) { const o = n['kick_' + k], v = a['kick_' + k] || 0; o.position.set(o.userData.home.x + nx * v * .42, o.userData.home.y + ny * v * .42, o.userData.home.z); }
    for (let i = 1; i < 4; i++) { const o = n['ring_bump' + i]; o.position.z = o.userData.home.z - .42 * (a['bump' + i] || 0); }
    for (const d of L.drops) { const o = n['t_' + d.id], up = w.drops[d.id].up; const c = o.userData.z ?? 0, g = up ? 0 : -1.12; o.userData.z = c + (g - c) * (1 - Math.exp(-dt * (up ? 22 : 34))); o.position.z = o.userData.home.z + o.userData.z; } for (const d of L.standups) rotX(n['t_' + d.id], -(a['t_' + d.id] || 0) * .22);
    rotX(n.spin_spinL, w.spin.spinL.a); rotX(n.spin_spinR, w.spin.spinR.a); rotX(n.gate_gate, (a.gate || 0) * 1.1); rotX(n.gate_deckGate, game.onDeck ? .5 * Math.max(0, Math.sin(t * 9)) * (a.gate || 0) : 0); rotZ(n.disc, w.disc.a); this.whirl = Math.max(0, this.whirl - dt); this.swA = (this.swA || 0) - dt * (1.6 + 14 * this.whirl); rotZ(n.swirl, this.swA);
    this.jawV += ((this.jawOn ? 1 : 0) - this.jaw) * 210 * dt - this.jawV * 13 * dt; this.jaw = clamp(this.jaw + this.jawV * dt, -.06, 1.25); rotX(n.whaleHead, -24 * D * this.jaw); const bob = Math.sin(t * 1.7) * .05 + (a.whale || 0) * .16; n.whaleHead.position.z = n.whaleHead.userData.home.z + bob; n.whaleBody.position.z = n.whaleBody.userData.home.z + bob * .8;
    const hb = Math.sin(t * 1.3) * .09, hs = this.heliUp || 0; for (const k of ['heli', 'heliRotor', 'heliTail']) { const o = n[k]; o.position.z = o.userData.home.z + hb + hs; } n.heliRotor.rotation.z = t * 21; rotX(n.heliTail, t * 26); rotZ(n.gem, t * .9 + 6 * (a.gem || 0)); n.gem.position.z = n.gem.userData.home.z + .1 * Math.sin(t * 2.1) + .5 * (a.gem || 0);
    this.v.plunger = Math.max(0, (this.v.plunger || 0) - dt * 260); const pl = n.plunger, k = this.pull; pl.position.y = pl.userData.home.y - 2.1 * k + (this.v.plunger > 0 ? .3 : 0); n.spring.scale.y = 1 - .42 * k; n.spring.position.y = 1.17 * .42 * k;
    const cab = n.cab; if (this.liftOn > 0) { this.liftOn -= dt; const b = this.liftBall; if (b && b.layer === 'held') cab.position.z = b.wz3 - L.BALL_R - .05; } else cab.position.z += (cab.userData.home.z - cab.position.z) * (1 - Math.exp(-dt * 6));
    this.lights(dt, game); this.sky(dt); this.moveBeams(dt, game);
  }
  /** the ball rolls: integrate its spin into an orientation */
  balls(dt) { const out = []; for (const b of this.w.balls) { const x = b.wx * dt, y = b.wy * dt, z = b.wz * dt, a = Math.hypot(x, y, z); if (a > 1e-5 && b.layer !== 'held') { const s = Math.sin(a / 2) / a, q = b.q, X = x * s, Y = y * s, Zz = z * s, W = Math.cos(a / 2), [i, j, k, l] = q; const n = [W * i + X * l + Y * k - Zz * j, W * j - X * k + Y * l + Zz * i, W * k + X * j - Y * i + Zz * l, W * l - X * i - Y * j - Zz * k], m = 1 / Math.hypot(...n); b.q = n.map(v => v * m); } out.push({ x: b.wx3, y: b.wy3, z: b.wz3, q: b.q }); } this.e.setBalls(out.slice(0, 8)); const c = this.trailC || [.75, .9, 1.1], T = []; for (const b of this.w.balls) if (b.layer !== 'captive' && b.layer !== 'held') T.push({ id: b.id, x: b.wx3, y: b.wy3, z: b.wz3, v: b.layer === 'ramp' ? Math.abs(b.vs) : Math.hypot(b.vx, b.vy), c }); this.e.setTrails(T, dt); }
  lights(dt, game) {
    const l = this.l, t = this.t, a = this.a, p = game.p, play = game.phase === 'play', att = game.phase === 'attract' || game.phase === 'over' || game.phase === 'entry', bt = this.s.beat(), beat = Math.exp(-bt.b * 5), set = (id, m, c, k) => l.set(id, m, c, k), on = (id, v, c, k = 1) => set(id, v ? 'on' : 'dim', c, v ? k : .45); const beatM = this.calm ? .3 : 1;
    // light groups: rest + pulses + a little of the beat
    const mb = !!game.mb, dim = game.tilt ? .12 : game.phase === 'bonus' ? .4 : 1; for (const g in this.base) { const [c, k] = this.base[g], u = col(c), q = this.pulse[g] || [0, 0, 0], v = k * (g === 'AMB' || g === 'SCREEN' ? 1 : this.gi * dim) * (g.startsWith('GI') ? 1 + .22 * beat * beatM * (mb ? 2 : 1) : 1); l.glow(g, [u[0] * v + q[0], u[1] * v + q[1], u[2] * v + q[2]], 1); } if (mb && !game.tilt) { const h = [C.PK, C.CY, C.YE, C.OR][bt.n % 4]; for (const [g, m] of [['FL_L', 0], ['FL_R', 1], ['FL_B', 2]]) if (bt.n % 3 === m) this.glow(g, h, .55 * beat); }
    this.trailC = game.x > 2 ? [1.2, .35, .3] : game.x > 1 ? [.4, 1.2, .7] : mb ? [1.2, .5, 1] : [.75, .9, 1.1];
    // ---- inserts
    if (att) { for (let i = l.first; i < l.n; i++) set(l.names[i], 'on', null, .32); this.attShow(dt); } else {
      const A = game.arrows(); for (const s of L.shotIds) { const q = A[s]; if (!q) { set('arrow_' + s, 'off'); continue; } const [c, m] = q[Math.floor(t * 1.7) % q.length]; if (m === 'beat') set('arrow_' + s, 'on', c, .12 + 1.1 * beat); else if (m === 'odd') set('arrow_' + s, 'on', c, Math.sin(t * 7.3) + Math.sin(t * 4.1 + 1) > .1 ? 1 : .1); else set('arrow_' + s, m, c); }
      set('orbit_1', game.comboT > 0 ? 'fast' : 'off', CY); set('orbit_2', game.spinL > 0 ? 'fast' : 'off', YE); set('right_1', game.spinR > 0 ? 'fast' : 'off', YE); set('causeway_1', game.comboT > 0 ? 'fast' : 'off', CY); set('skyway_1', game.comboT > 0 ? 'fast' : 'off', CY); set('gallery_1', p.open && !game.mode && !mb ? 'pulse' : 'off', YE); set('diamond_1', 'pulse', null, clamp(p.hodl / 2.5e6, .15, 1));
      for (let i = 0; i < 3; i++) set('lock' + (i + 1), i < p.locks ? 'on' : i === p.locks && p.jaw && !mb ? 'fast' : 'dim', null, i < p.locks ? 1 : .8); ['dropD', 'dropR', 'dropO', 'dropP'].forEach(d => game.drop ? set(d, 'fast') : on(d, !this.w.drops[d].up)); ['mintM', 'mintI', 'mintN', 'mintT'].forEach((d, i) => p.pool ? set(d, 'pulse') : on(d, p.mint[i])); ['sunS', 'sunU', 'sunN'].forEach((d, i) => game.mb?.kind === 'pool' ? set(d, !game.mb.sun || game.mb.sun[i] ? 'fast' : 'dim') : on(d, p.sun[i]));
      set('bid', game.mode?.id === 'polly' || game.drop ? 'fast' : p.bid ? 'on' : 'dim', null, p.bid || game.mode?.id === 'polly' || game.drop ? 1 : .5); ['nftN', 'nftF', 'nftT'].forEach((d, i) => game.skill?.on && !game.moved ? set(d, i === game.skill.lane ? 'fast' : 'dim', null, i === game.skill.lane ? 1.2 : .3) : on(d, p.nft[i])); ['laneR1', 'laneA', 'laneR2', 'laneE'].forEach((d, i) => on(d, p.rare[i])); set('kick', p.kick ? 'on' : 'off'); set('extra', p.eb ? 'fast' : 'off'); set('again', game.save > 0 && play ? (game.save < 4 ? 'fast' : 'blink') : p.extra ? 'on' : 'off');
      for (let i = 0; i < 6; i++) set('rar' + i, i < p.rarity ? 'dim' : i === p.rarity ? 'pulse' : 'off', null, i < p.rarity ? 1.5 : 1); for (const c in WHO) { const id = 'cit_' + c, run = game.mode?.id === c, sel = game.sel && game.sel.list[game.sel.i] === c, d = p.done[c]; set(id, run || sel ? 'fast' : d === 2 ? 'on' : d ? 'dim' : p.open && !game.mode && !mb ? 'pulse' : 'dim', d === 2 && !run ? '#ffffff' : WHO[c].color, d === 2 ? 1 : d ? .6 : .7); }
      for (let i = 0; i < 8; i++) { const v = game.x > 1 ? game.xT / game.xMax * 8 : p.hype; set('hype' + i, v > i + .01 ? (game.x > 1 && game.xT < 6 ? 'fast' : 'on') : 'off', game.x > 1 ? (game.x > 2 ? '#FF2A2A' : '#3DFF8F') : null, clamp(v - i, .35, 1)); } set('x2', game.x === 2 ? 'blink' : 'off'); set('x3', game.x === 3 ? 'blink' : 'off'); set('golden', game.mb?.kind === 'golden' || game.goldenReady() ? 'fast' : p.golden ? 'on' : 'dim', null, p.golden || game.goldenReady() ? 1 : .4); set('sunrise', game.mb?.kind === 'sunrise' || game.sunriseReady() ? 'fast' : p.lap ? 'on' : 'dim', null, p.lap || game.sunriseReady() ? 1 : .4);
      if (this.paint && game.mode?.id === 'iggy') for (const k in this.paint) set(k, 'on', this.paint[k], .9); else this.paint = null;
    }
    // the ring of LEDs round the record
    const rc = game.mode ? col(WHO[game.mode.id].color) : mb ? C.PK : game.x > 1 ? col('#3DFF8F') : null, sp = this.w.disc.w ? this.w.disc.a / (Math.PI * 2) * 24 : t * 7, tm = game.mode ? clamp(game.mode.t / game.mode.max) * 24 : game.save > 0 && play ? clamp(game.save / game.saveMax) * 24 : 0; for (let i = 0; i < 24; i++) { const f = ((i - sp) % 24 + 24) % 24, tail = Math.max(0, 1 - f / 8); let c = rc || hsv(((i / 24) + t * .08) % 1), k = tail * .9 + .12 * beat; if (tm) { k = i < tm ? .85 : .04; c = game.mode ? (game.mode.t < 10 ? C.OR : rc) : C.OR; } set('led' + i, 'on', c, k); }
    // ---- neon
    const T = (id, k, c, m) => l.tube(id, c, k, m), fl = (id, base, key, c) => T(id, base + 1.5 * (a[key] || 0), c); const G = game.tilt ? .06 : 1; fl('edge_slingL', .75 * G, 'slingL'); fl('edge_slingR', .75 * G, 'slingR'); for (const q of ['diamondtop', 'dropside', 'gallery', 'lobby', 'mintside', 'upfeed']) T('edge_' + q, (.72 + .2 * beat * beatM) * G); for (let i = 1; i < 4; i++) fl('cap_bump' + i, (game.frenzy > 0 ? .5 + .5 * beat : .55) * G, 'bump' + i); T('apronEdge', .7 * G); T('deckEdge', (game.onDeck ? .7 + .3 * Math.sin(t * 9) : .75) * G); T('billEdge', .9 * G); T('cityEdge', .7 * G); T('whirl', (.6 + .4 * Math.sin(t * 5)) * G + this.whirl); T('whaleNeon', (.7 + (a.whale || 0) + (p.jaw || mb ? .35 * Math.sin(t * 8) : 0)) * G); T('crown', .9 * G); T('gemCore', (.55 + .35 * Math.sin(t * 2.6) + 1.6 * (a.gem || 0)) * G); T('helipad', .8 * G); T('heliLight', t % 1.1 < .12 ? 2 : .1); T('carLights', .9); T('figR', .8); T('podium', .7); T('podium2', .7); T('coin', .5); T('btnL', .8 + 1.4 * (this.w.btn.L ? 1 : 0)); T('btnR', .8 + 1.4 * (this.w.btn.R ? 1 : 0)); T('start', att ? (t % .9 < .5 ? 1.5 : .2) : .5); T('action', game.canPlunge() || game.sel ? (t % .5 < .28 ? 1.8 : .3) : mb ? .5 + beat : .8);
    for (const [r, id] of [['rampL', 'causeway'], ['rampR', 'skyway']]) { const lit = !att && (game.arrows()[id] || 0), run = a['run_' + id] || 0; T(r, (.72 + .8 * Math.min(1, run)) * G); for (let i = 0; i < 8; i++) { const f = ((t * (run ? 22 : lit ? 9 : 3) - i) % 8 + 8) % 8; T(`${r}_c${i}`, ((lit || run ? .3 : .22) + (run ? 1.7 : lit ? 1.2 : .55) * Math.max(0, 1 - f / 3)) * G); } }
    const lift = this.liftOn > 0 || p.pool || game.atHotel?.() && play || game.drop; for (let i = 0; i < 6; i++) T('lift' + i, (lift ? .25 + 1.3 * Math.max(0, 1 - (((t * 9 - i) % 6 + 6) % 6) / 2.5) : .5) * G); for (let i = 0; i < 4; i++) T('hs' + i, (att ? (Math.floor(t * 3) % 5 >= i ? 1 : .12) : p.mint[i] || p.pool ? 1.1 : .28 + .1 * Math.sin(t * 3 + i)) * G); T('hotelLines', .75 * G); T('hotelWord', (Math.sin(t * 31) + Math.sin(t * 7.7) > 1.86 ? .15 : .95) * G);
    const hy = game.x > 1 ? 11 : 11 * p.hype / 8; for (let i = 0; i <= 10; i++) { const r = 10 - i; T('sun' + i, (.62 + .35 * beat * beatM * (r / 10 < .6 ? 1 : .4) + (r < hy ? .35 : 0) + (mb ? .5 * Math.max(0, Math.sin(t * 8 - i * .6)) : 0)) * G); } for (let i = 0; i < 8; i++) T('win' + i, (.5 + .5 * Math.max(0, Math.sin(t * .8 + i * 1.7) + .3 * Math.sin(t * 5 + i * 4))) * G);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) T(`bb${r}_${i}`, .7 + .5 * (bt.n % 3 === r ? beat : 0) * beatM); T('spkL', .5 + .9 * beat * beatM); T('spkR', .5 + .9 * beat * beatM); T('tword', 1); T('tpalm', .9); for (let i = 0; i < 4; i++) { T('tsun' + i, .8 + .4 * Math.max(0, Math.sin(t * 2 - i))); T('tcity' + i, .7 + .3 * Math.sin(t * 1.1 + i * 2)); }
    this.e.lcd.uniforms.uBright.value = 1.35 * (1 + .1 * beat * beatM); this.e.trl.uniforms.uBright.value = 1.05 * (game.tilt ? .3 : 1) * (1 + .12 * beat * beatM * (mb ? 2 : 1));
  }
  attShow(dt) { if (this.l.shows.length || (this.attS = (this.attS || 0) - dt) > 0) return; const S = SHOWS, c = pick([PK, CY, YE, OR, PU]), c2 = pick([PK, CY, YE, WH]); const f = pick([[S.sweepUp(c, 34, 7, 3), 5], [S.rainbow(.5), 5], [S.spin(c, c2, 3), 5], [S.ring(c, 9.5, 21, 26, 6), 2], [S.sparkle(c, 7), 3.4], [S.sweepDown(c, 30, 8), 2]]); this.l.show(f[0], f[1], 1, 'att'); this.attS = .4; }
  sky(dt) {
    const e = this.e; for (let i = 0; i < 6; i++) if (e.fire[i].w > 0) { e.fire[i].w += dt; if (e.fire[i].w > 1.8) e.fire[i].w = 0; } if (this.fw > 0 && (this.fwT = (this.fwT || 0) - dt) <= 0) { this.fw--; this.fwT = .16 + .3 * rnd(); const i = e.fire.findIndex(f => f.w <= 0); if (i >= 0) { e.fire[i].set((rnd() - .5) * 1.5, .2 + .36 * rnd(), rnd() * 99, .001); e.fireC[i].set(...pick(NEON)); } }
  }
  moveBeams(dt, game) {
    const B = this.e.beamList; B.length = 0; this.beamT = Math.max(0, (this.beamT || 0) - dt); const on = game.mb && !game.tilt ? .55 : 0, k = Math.max(on, clamp(this.beamT)); this.bk = (this.bk || 0) + (k - (this.bk || 0)) * (1 - Math.exp(-dt * 6)); if (this.bk < .01) return; const t = this.t, cs = this.beamC || [C.PK, C.CY]; for (let i = 0; i < 6; i++) { const l = i % 2, x = l ? 20 : .3, y = 45 - (i >> 1) * 9, s = t * (1.1 + .13 * i) + i * 1.9; B.push({ p: [x, y, 9.4], d: [(l ? -1 : 1) * (.55 + .5 * Math.sin(s)), -.35 + .7 * Math.sin(s * .77 + 1), -.62 - .25 * Math.sin(s * .6)], c: cs[i % cs.length], k: this.bk * (this.calm ? .06 : .15), w0: .12, w1: 1.9, len: 24 }); }
  }
  // ------------------------------------------------------------ cameras
  /** the closest camera at a given pitch that keeps every point inside the free part of the screen */
  fit(pitch, fov, pts, asp, s = this.inset) {
    const th = Math.tan(fov * D / 2), cp = Math.cos(pitch * D), sp = Math.sin(pitch * D), F = pts.map(([x, y, z]) => ({ x, u: y * sp + z * cp, f: y * cp - z * sp })); let lo = -400, hi = Math.min(...F.map(q => q.f)) - 1, best = null; const test = ef => { let a = -1e9, b = 1e9, l = -1e9, r = 1e9; for (const q of F) { const z = q.f - ef; a = Math.max(a, q.u - s.t * th * z); b = Math.min(b, q.u - s.b * th * z); l = Math.max(l, q.x - s.r * th * asp * z); r = Math.min(r, q.x - s.l * th * asp * z); } return a <= b && l <= r ? [(a + b) / 2, (l + r) / 2] : null; };
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, q = test(m); if (q) { best = [m, ...q]; lo = m; } else hi = m; } const [ef, eu, ex] = best || [-60, 30, 10.1]; const p = new V3(ex, eu * sp + ef * cp, eu * cp - ef * sp); return { p, l: new V3(ex, p.y + 30 * cp, p.z - 30 * sp), f: fov };
  }
  setInset(i) { this.inset = i; this.dirty = true; }
  plan(asp) {   // the standard views for this window shape
    const tall = asp < .9, wide = asp > 1.25, P = (y0, y1, z1, m = 0) => [[-.9 + m, y0, 2.6], [21.2 - m, y0, 2.6], [0, y1, z1], [20.2, y1, z1], [10, y0 - .4, 0]]; const S = this.view = {}; S.player = this.fit(tall ? 60 : wide ? 40 : 47, tall ? 40 : wide ? 48 : 44, P(tall ? 4.7 : 5.5, 46, wide ? 8.2 : 9, tall ? .75 : .6), asp); S.top = this.fit(80, 30, P(3.6, 46, 5), asp); S.low = this.fit(tall ? 52 : 42, tall ? 46 : 44, P(4.2, 32, 5, 1), asp); S.high = this.fit(tall ? 56 : 48, tall ? 46 : 44, P(17, 46, 8.6, 1), asp); S.asp = asp; this.dirty = false;
  }
  cam(k, d = 2) { if (!this.cinema && k !== 'attract') { this.cine = null; return; } this.cine = k ? { k, t: 0, d } : null; }
  shot(k, t, asp) {
    const n = asp < .9 ? 1.45 : 1, V = (a, b, f) => ({ p: new V3(...a), l: new V3(...b), f: Math.min(78, f * n) }), s = Math.sin(t * .5), lv = (a, b, f) => ({ p: level(...a), l: level(...b), f: Math.min(80, f * (n > 1 ? 1.72 : 1)) });
    switch (k) { case 'whale': return V([10.7 + 1.6 * s, 21.5, 8.6], [10.75, 34.6, 1.4], 40); case 'gallery': return V([7.4 + s, 19.5, 9.5], [4.2, 31.4, 1.6], 38); case 'wide': return lv([-24 + 7 * t, -34, 30], [10, 22, 2], 44); case 'fly': return V([10 + 3 * s, -2 + 3.4 * t, 11 + .4 * t], [10.2, 20 + 3 * t, 1.5], 46); case 'deck': return V([13.5 - .8 * t, 30.5, 10.5], [5.2, 42.6, 4.2], 40); case 'disc': return V([9.5 + 12 * Math.cos(.5 + t * .22), 20.6 - 13 * Math.sin(.5 + t * .22), 8.5], [9.5, 21, .5], 38); case 'bump': return V([18.5 - .5 * t, 25, 8.5], [15, 38.5, 1.5], 42); case 'orbit': { const a = -1.2 + t * .2; return lv([10 + 118 * Math.sin(a), 24 - 128 * Math.cos(a), 22 + 9 * Math.sin(t * .3)], [10, 25, 3], 39); } case 'front': return lv([-34 + 8 * t, -108 + 3 * t, 27 - .8 * t], [10, 24, 8], 38); case 'sun': return V([11.5 + s, 25 + .6 * t, 6.2], [11, 46, 4.3], 42); }
  }
  camera(dt, game, asp) {
    if (this.dirty !== false || Math.abs((this.view?.asp || 0) - asp) > .002) this.plan(asp); const V = this.view, e = this.e; let g, stiff = 7; const c = this.cine; if (c) { c.t += dt; if (c.t > c.d) this.cine = null; }
    if (game.phase === 'attract' && this.attract !== false) { this.attT += dt; const L = [['orbit', 11], ['fly', 8.5], ['whale', 6], ['disc', 8], ['deck', 7], ['front', 8], ['bump', 6.5], ['sun', 7]]; if (this.attI < 0 || this.attT > L[this.attI % L.length][1]) { this.attI = (this.attI + 1) % L.length; this.attT = 0; this.cut = true; } g = this.shot(L[this.attI][0], this.attT, asp); stiff = 60; if (this.calm) g = this.shot('front', 3, asp); }
    else if (this.cine) { g = this.shot(c.k, c.t, asp); stiff = 5; } else {
      this.attI = -1; const bs = this.w.balls.filter(b => b.layer !== 'captive' && b.y > 5), lowest = bs.sort((a, b) => a.y - b.y)[0], lane = lowest && this.w.inLane(lowest); const ty = lowest && !lane ? lowest.y + lowest.vy * .06 : 12, tx = lowest ? lowest.x : 10; this.by += (clamp(ty, 8, 42) - this.by) * (1 - Math.exp(-dt * 3)); this.bx += (tx - this.bx) * (1 - Math.exp(-dt * 2.5)); g = { p: null }; const m = this.mode;
      if (m === 'follow') { const k = ease((this.by - 13) / 22); g = { p: V.low.p.clone().lerp(V.high.p, k), l: V.low.l.clone().lerp(V.high.l, k), f: mix(V.low.f, V.high.f, k) }; } else { const s = V[m] || V.player; g = { p: s.p.clone(), l: s.l.clone(), f: s.f }; } if (!this.calm) { const px = (this.bx - 10) * (m === 'top' ? .03 : .1); g.p.x += px; g.l.x += px * .55; if (m === 'player') { const d = (this.by - 20) * .05; g.p.y += d; g.p.z -= d * .4; } }
    }
    const k = this.cut ? 1 : 1 - Math.exp(-dt * stiff); this.cut = false; this.camP.lerp(g.p, k); this.camL.lerp(g.l, k); this.camF += (g.f - this.camF) * k; const cam = e.cam; cam.position.copy(this.camP); cam.up.copy(UP); if (game.phase === 'attract') cam.up.copy(UP); else cam.up.set(0, 0, 1); cam.fov = this.camF; cam.lookAt(this.camL);
    // the title keeps the machine in the free part of the screen, next to the menu
    const o = game.phase === 'attract' ? this.off : null; if (o && (o[0] || o[1])) cam.setViewOffset(1e3 * asp, 1e3, -1e3 * asp * o[0], 1e3 * o[1], 1e3 * asp, 1e3); else { if (cam.view) cam.view.enabled = false; cam.updateProjectionMatrix(); }
  }
}
const hsvHex = h => { const f = n => { const k = (n + h * 6) % 6; return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(5) + f(3) + f(1); };
