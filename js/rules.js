// Rarible City - the rules. No rendering and no sound in here: everything visible or audible goes out through `io`,
// so the same code runs in the game and in the headless playtests.
import { CITIZENS, RARITY } from './layout.js';
export const K = 1e3, M = 1e6;
export const fmt = n => Math.round(n).toLocaleString('en-US');
export const short = n => n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n));
export const RAR_X = [1, 1.5, 2, 3, 5, 10], WHO = Object.fromEntries(CITIZENS.map((c, i) => [c.id, { ...c, i }]));
const OPEN = { orbit: 1, gallery: 1, causeway: 1, lobby: 1, whale: 1, skyway: 1, diamond: 1, right: 1 };
const REST = n => ({ n, score: 0, ball: 1, extra: 0, rare: [0, 0, 0, 0], rarity: 0, nft: [0, 0, 0], bx: 1, hype: 0, mint: [0, 0, 0, 0], sun: [0, 0, 0], whale: 0, jaw: false, locks: 0, moby: 0, done: {}, art: [], open: true, need: 0, hodl: 250 * K, hodls: 0, drops: 0, bid: 0, pool: false, pools: 0, kick: true, eb: 0, ebs: 0, ebWhy: {}, golden: 0, lap: 0, flock: 0, st: { hits: 0, ramps: 0, loops: 0, jackpots: 0, combos: 0, best: 0 }, ballSt: null });
const BALLST = () => ({ hits: 0, ramps: 0, loops: 0, jack: 0, art: 0 });

// ------------------------------------------------------------------ the six commissions
export const MODES = {
  mingo: {
    title: 'KEEP IT SPINNING', goal: 'LOOPS + SPINNERS FILL THE CLUB', time: 45, music: 'club',
    start: (g, m) => { m.v = 18; m.flip = 0; g.w.disc.target = 8; },
    end: g => { g.w.disc.target = 0; },
    shot: (g, m, s) => { const k = { orbit: 21, right: 16, causeway: 10, skyway: 10 }[s]; if (!k) return; m.v += k; g.modeShot(m, k > 15 ? 900 * K : 500 * K, k > 15); },
    sw: (g, m, t) => { if (t === 'spin') { m.v += 1.7; g.add(20 * K, m); } else if (t === 'bumper') m.v += .9; },
    tick: (g, m, dt) => { m.v = Math.max(0, m.v - dt * 1.5); if (g.onDisc) m.v += dt * 7; m.flip += dt; if (m.flip > 9) { m.flip = 0; g.w.disc.target *= -1; g.io.sfx('scratch', { g: .6 }); } if (m.v >= 100) g.winMode(); },
    arrows: () => ({ orbit: 1, right: 1 }), bar: m => m.v / 100, note: m => `CROWD ${Math.min(100, Math.round(m.v))}%`,
  },
  gatsby: {
    title: 'LIGHT EVERY SIGN', goal: 'HIT 5 DIFFERENT GREEN SHOTS', time: 60, music: 'rooftop',
    start: (g, m) => { m.lit = { ...OPEN }; m.n = 0; },
    shot: (g, m, s) => { if (!m.lit[s]) return; delete m.lit[s]; m.n++; g.io.fx('sign', { s, n: m.n }); g.modeShot(m, (600 + 200 * m.n) * K, true); if (m.n >= 5) g.winMode(); },
    arrows: m => m.lit, bar: m => m.n / 5, note: m => `${m.n} OF 5 SIGNS`,
  },
  iggy: {
    title: 'PAINT THE TOWN', goal: 'HIT EVERYTHING THAT SHINES', time: 50, music: 'club',
    start: (g, m) => { m.n = 0; },
    sw: (g, m, t) => { const k = { sling: 1, bumper: 1, target: 3, drop: 3, whaleHit: 3, diamond: 3, roll: 1, spin: .25 }[t]; if (!k) return; const a = Math.floor(m.n / 10); m.n = Math.min(40, m.n + k); g.add(60 * K * k, m); g.io.fx('paint', { n: m.n }); if (Math.floor(m.n / 10) > a) { g.say(m.n % 20 < 10 ? 'iggy_hit2' : 'iggy_hit', 2); g.msg({ t: `${Math.round(m.n * 2.5)}% PAINTED`, d: 1.1, c: '#8A5CFF' }); } if (m.n >= 40) g.winMode(); },
    shot: (g, m, s) => { if (s === 'causeway' || s === 'skyway' || s === 'orbit') MODES.iggy.sw(g, m, 'target'); },
    arrows: () => OPEN, bar: m => m.n / 40, note: m => `${Math.round(m.n * 2.5)}% PAINTED`,
  },
  bill: {
    title: 'MIDNIGHT RUN', goal: 'ALTERNATE THE RAMPS: 5 RUNS', time: 24, leg: true, music: 'drive',
    start: (g, m) => { m.n = 0; m.next = null; },
    shot: (g, m, s) => { if (s !== 'causeway' && s !== 'skyway') return; if (m.next && s !== m.next) { g.msg({ t: 'WRONG SIDE!', s: 'USE THE OTHER RAMP', d: 1.1, c: '#19F0FF' }); return; } m.n++; m.next = s === 'causeway' ? 'skyway' : 'causeway'; m.t = m.max; m.ten = false; g.modeShot(m, (700 + 300 * m.n) * K, true); if (m.n >= 5) g.winMode(); },
    arrows: m => (m.next ? { [m.next]: 1 } : { causeway: 1, skyway: 1 }), bar: m => m.n / 5, note: m => `RUN ${m.n} OF 5`,
  },
  faux: {
    title: 'SPOT THE FAKE', goal: 'THE REAL ONE BLINKS IN TIME', time: 60, music: 'rooftop',
    start: (g, m) => { m.n = 0; MODES.faux.deal(g, m); },
    deal: (g, m) => { const pool = ['orbit', 'causeway', 'whale', 'skyway', 'right', 'diamond'], pick = []; while (pick.length < 3) { const q = pool.splice(Math.floor(g.w.rnd() * pool.length), 1)[0]; pick.push(q); } m.set = pick; m.real = pick[Math.floor(g.w.rnd() * 3)]; },
    shot: (g, m, s) => { if (!m.set.includes(s)) return; if (s === m.real) { m.n++; g.say('faux_hit', 2); g.modeShot(m, (900 + 300 * m.n) * K, false); if (m.n >= 4) { g.winMode(); return; } } else { g.say('faux_hit2', 2); g.io.sfx('buzz', { g: .5 }); m.t = Math.max(3, m.t - 5); g.msg({ t: 'FAKE!', s: '-5 SECONDS', d: 1.2, c: '#FF8A1F' }); } MODES.faux.deal(g, m); },
    arrows: m => Object.fromEntries(m.set.map(s => [s, s === m.real ? 1 : 2])), bar: m => m.n / 4, note: m => `${m.n} OF 4 REAL ONES`,
  },
  polly: {
    title: 'GOING ONCE', goal: 'CHASE THE LIT SHOT + BID TARGET', time: 50, music: 'drive',
    start: (g, m) => { m.n = 0; m.bid = 2 * M; m.i = 0; m.mv = 0; m.seq = ['causeway', 'orbit', 'skyway', 'right', 'whale']; },
    sw: (g, m, t, id) => { if (t !== 'spin') m.bid += 40 * K; if (t === 'target' && id === 'bid') MODES.polly.raise(g, m); },
    raise: (g, m) => { m.n++; m.bid += 750 * K; m.mv = 0; m.i = (m.i + 1) % 5; g.modeShot(m, m.bid * .3, true); if (m.n >= 4) g.winMode(m.bid); },
    shot: (g, m, s) => { if (s === m.seq[m.i]) MODES.polly.raise(g, m); },
    tick: (g, m, dt) => { m.mv += dt; if (m.mv > 6) { m.mv = 0; m.i = (m.i + 1) % 5; g.io.sfx('tick', { g: .7 }); } },
    arrows: m => ({ [m.seq[m.i]]: 1 }), bar: m => m.n / 4, note: m => `BID ${short(m.bid)}  ${['', 'GOING ONCE', 'GOING TWICE', 'LAST CALL', 'SOLD'][m.n]}`,
  },
};
const NAMES = { mingo: [['Midnight', 'Velvet', 'Platinum', 'Infinite', 'Analog', 'Magenta'], ['Groove', 'Rotation', 'Encore', 'Bassline', 'Needle Drop', 'Afterparty']], gatsby: [['Emerald', 'Gilded', 'Electric', 'Grand', 'Lagoon', 'Marquee'], ['Boulevard', 'Vacancy', 'Lobby', 'Sunburst', 'Façade', 'Overture']], iggy: [['Fresh', 'Dripping', 'Loud', 'Reckless', 'Acid', 'Runaway'], ['Alley', 'Splash', 'Wall', 'Scribble', 'Weekend', 'Handstyle']], bill: [['Low', 'Silent', 'Salted', 'Moonlit', 'Outbound', 'Restless'], ['Tide', 'Cargo', 'Wake', 'Harbor', 'Current', 'Horizon']], faux: [['Almost', 'Certified', 'Borrowed', 'Perfect', 'Unsigned', 'Honest'], ['Portrait', 'Copy', 'Original', 'Alibi', 'Signature', 'Study']], polly: [['Final', 'Rising', 'Reckless', 'Anonymous', 'Crimson', 'Record'], ['Bid', 'Paddle', 'Hammer', 'Reserve', 'Plumage', 'Offer']], drop: [['Limited', 'Sold-Out', 'Rapid', 'Neon', 'Weekend', 'Flash'], ['Drop', 'Edition', 'Palm', 'Vending', 'Queue', 'Release']], golden: [['Golden'], ['Hour']], sunrise: [['The Whole'], ['City at Sunrise']] };

export class Game {
  constructor(w, io) {
    this.w = w; this.t = 0; this.phase = 'attract'; this.players = [REST(1)]; this.pi = 0; this.jobs = []; this.feed = 0; this.feedT = 0; this.save = 0; this.x = 1; this.xT = 0; this.combo = 0; this.comboT = 0; this.spinL = 0; this.spinR = 0; this.frenzy = 0; this.mode = null; this.mb = null; this.drop = null; this.sel = null; this.skill = null; this.bonus = null; this.entry = null; this.tilt = false; this.bob = 0; this.warn = 0; this.warnCd = 0; this.moved = false; this.log = [];
    const no = () => {}; this.io = new Proxy(io || {}, { get: (o, k) => o[k] ? o[k].bind(o) : no }); w.on((t, d) => this.event(t, d));
  }
  get p() { return this.players[this.pi]; }
  after(s, fn, tag = '') { this.jobs.push({ at: this.t + s, fn, tag }); }
  cancel(tag) { this.jobs = this.jobs.filter(j => j.tag !== tag); }
  say(id, pri = 1, d = 0) { this.io.say(id, pri, d); }
  msg(m) { this.io.msg({ d: 1.6, k: 'big', ...m }); }
  live() { return this.w.balls.filter(b => b.layer !== 'captive'); }
  count() { return this.live().length + this.feed; }
  // ---------------------------------------------------------------- score
  add(n, m) { n = Math.round(n * this.x / 10) * 10; this.p.score += n; if (m) m.total = (m.total || 0) + n; return n; }
  hype(n = 1) {
    const p = this.p; if (this.x >= 3) return; p.hype = Math.min(8, p.hype + n * .5); this.io.fx('hype', { n: p.hype }); if (p.hype < 8) return; p.hype = 0;
    if (this.x === 1) { this.x = 2; this.xT = this.xMax = 30; this.say('city_hype', 3); this.msg({ t: 'HYPE x2', s: 'EVERYTHING SCORES DOUBLE', d: 2.4, k: 'mult', c: '#3DFF8F' }); } else { this.x = 3; this.xT = this.xMax = 25; this.say('city_triple', 3); this.msg({ t: 'HYPE x3', s: 'EVERYTHING SCORES TRIPLE', d: 2.4, k: 'mult', c: '#FF2A2A' }); }
    this.io.sfx('hype'); this.io.show('hype', this.x); this.io.fx('mult', { x: this.x });
  }
  lightEb(why) { const p = this.p; if (p.ebWhy[why] || p.ebs + p.eb >= 3) return; p.ebWhy[why] = 1; p.eb++; this.say('city_extralit', 3); this.msg({ t: 'EXTRA BALL LIT', s: 'SHOOT THE GALLERY', d: 2.2, c: '#FF2A2A' }); this.io.sfx('skill'); }
  /** a finished artwork joins the player's collection */
  mint(kind, base, ed) {
    const p = this.p, r = kind === 'sunrise' ? 5 : kind === 'golden' ? Math.max(3, p.rarity) : p.rarity, seed = Math.floor(this.w.rnd() * 1e9), [a, b] = NAMES[kind], v = this.add((base + p.bid) * RAR_X[r]); const piece = { who: kind, rarity: r, seed, name: `${a[seed % a.length]} ${b[(seed >> 5) % b.length]}`, value: v, ed: ed || '1/1', no: p.art.length + 1 };
    p.art.push(piece); this.st.art++; p.bid = 0; if (kind !== 'golden' && kind !== 'sunrise') p.rarity = 0; this.io.minted(piece); return piece;
  }
  // ---------------------------------------------------------------- game flow
  start() { this.players = [REST(1)]; this.pi = 0; this.log = []; this.phase = 'play'; this.jobs = []; this.clearTable(); this.newBall(true); }
  /** pick up a saved game at the ball it was on */
  restore(d) { this.players = d.players.map(p => ({ ...REST(p.n), ...p })); this.pi = Math.min(d.pi | 0, this.players.length - 1); this.jobs = []; this.clearTable(); this.newBall(false); }
  addPlayer() { if (this.phase !== 'play' || this.p.ball > 1 || this.players.length >= 4 || this.pi > 0) return false; this.players.push(REST(this.players.length + 1)); this.io.sfx('lane'); this.msg({ t: `PLAYER ${this.players.length}`, s: 'JOINS THE GAME', d: 1.4 }); return true; }
  clearTable() { for (const b of this.live()) this.w.remove(b); this.w.scripts = []; this.feed = 0; this.w.setJaw(false); this.w.disc.target = 0; for (const id in this.w.drops) this.w.setDrop(id, true); }
  newBall(first) {
    const p = this.p; this.phase = 'play'; this.st = p.ballSt = BALLST(); this.tilt = this.w.tilted = false; this.w.flippersOn = true; this.warn = 0; this.bob = 0; this.moved = false; this.save = 0; this.saveMax = 14; this.x = 1; this.xT = 0; this.combo = 0; this.comboT = 0; this.spinL = this.spinR = this.frenzy = 0; this.mode = this.mb = this.drop = this.sel = this.bonus = null; this.idle = 0; p.kick = true; this.w.kickbackLit = true; this.w.setJaw(p.jaw); this.io.fx('jaw', { open: p.jaw }); this.dropsUp(true);
    this.skill = { on: true, lane: Math.floor(this.w.rnd() * 3), t: 0, sup: 0 }; const b = this.w.serve(); b.manual = true; this.io.sfx('eject'); this.io.music('theme'); this.io.muffle(true); this.io.show('ready'); this.io.phase('ready');
    if (first) this.say('city_welcome', 3, .3); else if (p.ball === 3) this.say('city_ball3', 2, .3); else if (p.ball === 2) this.say('city_ball2', 2, .3); if (this.players.length > 1) this.msg({ t: `PLAYER ${p.n}`, s: `BALL ${p.ball}`, d: 2 });
  }
  dropsUp(quiet) { for (const id in this.w.drops) this.w.setDrop(id, true); if (!quiet) this.io.sfx('dropreset'); this.io.fx('dropsUp'); }
  laneBall() { return this.live().find(b => this.w.inLane(b)); }
  canPlunge() { const b = this.laneBall(); return this.phase === 'play' && !!b && !b.auto && !this.tilt; }
  /** pull 0..1. The first 70% aims at the N-F-T skill lanes, a full pull goes round the Sunset Loop */
  static speed(q) { const P = [[0, 50], [.12, 53.1], [.32, 55.0], [.34, 55.25], [.5, 55.85], [.52, 56.1], [.7, 57.2], [.72, 62], [1, 84]]; let i = 1; while (i < P.length - 1 && P[i][0] < q) i++; const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * Math.max(0, Math.min(1, (q - a) / (c - a))); }
  plunge(q) { if (!this.canPlunge()) return false; const v = Game.speed(q); this.w.plunge(v); this.idle = 0; if (this.skill && !this.moved) { this.skill.t = 9; this.skill.full = q > .72; if (this.skill.full) this.skill.sup = 9; } this.io.launched(q); return true; }
  flip(side) {   // a flipper button went down
    const p = this.p; if (this.entry) { this.entry.c = (this.entry.c + (side === 'L' ? 27 : 1)) % 28; this.io.sfx('move'); return; }
    if (this.sel) { const n = this.sel.list.length; this.sel.i = (this.sel.i + (side === 'L' ? n - 1 : 1)) % n; this.sel.moved = this.t; this.io.sfx('move'); if (this.w.btn.L && this.w.btn.R) this.choose(); return; }
    if (this.phase === 'bonus') { if (this.w.btn.L && this.w.btn.R) this.bonusFast = true; return; } if (this.phase !== 'play' || this.tilt) return;
    if (this.skill?.on && !this.moved) this.skill.lane = (this.skill.lane + (side === 'L' ? 2 : 1)) % 3;
    const rot = a => side === 'L' ? [...a.slice(1), a[0]] : [a[a.length - 1], ...a.slice(0, -1)]; p.rare = rot(p.rare); p.nft = rot(p.nft);
  }
  action() { if (this.entry) { this.enter(); return true; } if (this.sel) { this.choose(); return true; } return false; }
  nudge(dx, dy) {
    if (this.phase !== 'play' || this.tilt) return false; this.w.nudge(dx, dy); this.bob += 1; if (this.bob > 2.7 && this.warnCd <= 0) { this.warn++; this.warnCd = 1; this.bob = 1; if (this.warn >= 3) { this.doTilt(); return true; } this.say('city_careful', 3); this.io.sfx('buzz', { g: .5 }); this.msg({ t: 'CAREFUL!', s: this.warn === 2 ? 'ONE MORE AND THE CITY CLOSES' : 'WARNING 1 OF 2', d: 1.4, c: '#FF2A2A' }); this.io.fx('warn'); } return true;
  }
  doTilt() { this.tilt = this.w.tilted = true; this.w.disc.target = 0; this.sel = null; this.save = 0; this.feed = 0; this.cancel('sel'); this.cancel('spit'); this.io.sfx('tiltthud'); this.io.tilt(); this.say('city_tilt', 5, .3); this.msg({ t: 'TILT', s: 'THE CITY IS CLOSED', d: 5, c: '#FF2A2A', p: 9 }); this.mode?.def.end?.(this); this.mode = this.drop = null; if (this.mb) this.mb = null; for (const b of this.live()) if (b.layer === 'held' && b.hole) this.kick(b, .5); }
  // ---------------------------------------------------------------- ball delivery
  launchBalls(n) { this.feed += n; }
  kick(b, d = .7) {   // throw the ball back out of the hole that caught it
    const w = this.w, r = () => w.rnd(), h = b.hole; this.after(d, () => { if (!w.balls.includes(b) || b.layer !== 'held') return; const o = { gallery: [3.42, 30.7, 16.5 + 3 * r(), -42 - 4 * r(), 'pf'], whale: [10.75, 32.9, ...this.mouth(), 'pf'], whirl: [5.55, 42.2, -14 + 8 * r(), -24, 'deck'] }[h]; if (h === 'lobby') { this.ride(b); return; } if (!o) return; if (h === 'whale') { w.setJaw(true); this.io.fx('jaw', { open: true }); this.after(.4, () => { if (this.spitting > this.t) return; w.setJaw(this.p.jaw); this.io.fx('jaw', { open: this.p.jaw }); }); } w.release(b, ...o); this.io.sfx(h === 'whale' ? 'burp' : 'kickout', { x: o[0] }); this.io.fx('kick', { h, x: o[0], y: o[1] }); });
  }
  ride(b) {   // the Mint Hotel lift
    const w = this.w; if (!w.balls.includes(b) || b.layer !== 'held') return; this.io.sfx('liftbell', { g: .6 }); this.io.fx('lift', { ball: b }); this.onDeck = true; w.carry(b, [[7.75, 33.15, 0], [7.75, 33.15, 4.3], [7.62, 37.4, 4.3]], 1.1, q => { w.release(q, 7.62, 37.4, 0, 72 + 8 * w.rnd(), 'deck'); this.io.sfx('eject', { x: 7.6 }); });
  }
  flush(b, d) {   // down the whirlpool: a tube under the deck joins the Causeway wire
    const w = this.w, r = w.ramps.deckExit; this.after(d, () => { if (!w.balls.includes(b) || b.layer !== 'held') return; this.io.sfx('splash', { g: .5 }); let k = 0; while (k < r.n - 1 && !(r.p[k][1] < 35.2)) k++; w.carry(b, [[5.55, 42.35, 4.1], [5.55, 42.2, 2.7], [3.6, 40, 2.9], [1.7, 36.8, 3.1], r.p[k]], .95, q => { w.toRamp(q, 'deckExit', r.S[k], 0, 30, 0); this.onDeck = false; }); });
  }
  /** Moby aims at a flipper, never at the drain */
  mouth() { const r = this.w.rnd(); this.side = !this.side; return this.side ? [10.5 + 3 * r, -20 - 3 * r] : [-7.5 + 3 * r, -28 - 3 * r]; }
  spit(n) { for (let i = 0; i < n; i++) this.after(1.1 * i, () => { if (this.phase !== 'play') return; this.w.addBall(10.75, 32.9, ...this.mouth()).cool = .35; this.io.sfx('burp'); this.io.fx('kick', { h: 'whale', x: 10.75, y: 32.6, i }); }, 'spit'); this.spitting = this.t + 1.1 * n; }
  // ---------------------------------------------------------------- time
  tick(dt) {
    this.t += dt; for (let i = 0; i < this.jobs.length; i++) { const j = this.jobs[i]; if (j.at <= this.t) { this.jobs.splice(i--, 1); j.fn(); } }
    if (this.phase === 'bonus') return this.tickBonus(dt); if (this.phase !== 'play') return;
    const w = this.w, L = this.live(), p = this.p; this.feedT -= dt; if (this.feed > 0 && this.feedT <= 0 && !L.some(b => b.layer === 'pf' && b.x > 18.7 && b.y < 16)) { const b = w.serve(); b.auto = true; this.feed--; this.feedT = 1.2; this.io.sfx('eject', { g: .6 }); }
    this.onDisc = false; for (const b of L) { if (b.auto && b.y > 32 && b.layer === 'pf') b.auto = false; if ((b.auto || (this.mb && !b.manual)) && w.inLane(b) && b.age > .4) { b.auto = true; if ((b.wait = (b.wait || 0) + dt) > .35) { b.wait = 0; w.plunge(68 + 8 * w.rnd()); this.io.launched(1, true); } } if (b.layer === 'pf' && (b.x - 9.475) ** 2 + (b.y - 20.6) ** 2 < 6) this.onDisc = true; this.unstick(b, dt); }
    this.bob = Math.max(0, this.bob - dt * .8); this.warnCd -= dt; this.idle += dt;
    const busy = !L.some(b => b.layer !== 'held' && !w.inLane(b)); this.frozen = busy; if (busy) return;   // clocks stop while the ball is out of play
    if (this.save > 0 && this.moved) this.save -= dt; if (this.skill && this.moved) { this.skill.t -= dt; if (this.skill.t <= 0) this.skill = null; }
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; this.spinL -= dt; this.spinR -= dt; if (this.frenzy > 0) this.frenzy -= dt; p.hodl = Math.min(9 * M, p.hodl + 14 * K * dt);
    if (this.xT > 0 && (this.xT -= dt) <= 0) { this.x = 1; this.p.hype = 0; this.io.sfx('sad', { g: .4 }); this.msg({ t: 'HYPE IS OVER', s: 'BUILD IT BACK UP', d: 1.2 }); }
    const m = this.mode; if (m) { m.def.tick?.(this, m, dt); if (this.mode === m) { m.t -= dt; if (m.t < 10.2 && !m.ten && m.max > 12) { m.ten = true; if (!m.def.leg) this.say('city_ten', 2); } const s = Math.ceil(m.t); if (s < 6 && s !== m.sec) { m.sec = s; this.io.sfx('tick', { g: .9 }); } if (m.t <= -1.2) this.loseMode(); } }
    const d = this.drop; if (d) { d.t -= dt; d.left = Math.max(0, Math.round(100 * d.t / d.max)); d.v = d.v0 * (.2 + .8 * Math.max(0, d.t / d.max)); const s = Math.floor(d.t * (d.t < 6 ? 2 : 1)); if (s !== d.sec) { d.sec = s; this.io.sfx('tick', { g: .5 }); } if (d.t <= 0) { this.drop = null; this.say('city_soldout', 2); this.io.sfx('modelose'); this.msg({ t: 'SOLD OUT', s: 'TOO SLOW FOR THIS ONE', d: 1.8, c: '#FF2A2A' }); this.io.music(this.track()); } }
    if (this.mb) this.tickMb(dt);
  }
  unstick(b, dt) {   // ball search
    if (b.layer === 'held' || this.w.inLane(b) || this.w.btn.L || this.w.btn.R) { b.stuck = 0; return; } b.stuck = b.still > .5 ? (b.stuck || 0) + dt : 0; if (b.stuck > 3 && !b.poked) { b.poked = 1; b.vx += (this.w.rnd() - .5) * 60; b.vy += 24; this.io.sfx('knock', { g: .3 }); } if (b.stuck > 5) { b.poked = 0; b.stuck = 0; this.w.release(b, 15.9, 17.2, 0, -8); } if (!b.stuck) b.poked = 0;
  }
  track() { return this.mb ? { moby: 'moby', pool: 'pool', golden: 'sunrise', sunrise: 'sunrise' }[this.mb.kind] : this.mode ? this.mode.def.music : this.drop ? 'drive' : 'theme'; }
  // ---------------------------------------------------------------- switches
  event(t, d) {
    if (this.phase !== 'play') { if (t === 'hole') this.kick(d.ball, .4); if (t === 'drain' && this.phase === 'attract') this.io.sfx('drain'); return; }
    if (t === 'drain') return this.drained(d.ball, false); if (t === 'lost') return this.drained(d.ball, true); if (this.tilt) { if (t === 'hole') this.kick(d.ball, .4); return; }
    const p = this.p, m = this.mode, sw = (id) => { this.st.hits++; p.st.hits++; this.idle = 0; if (!this.moved) this.firstHit(t, id); m?.def.sw?.(this, m, t, id); this.mbSwitch(t, id); };
    switch (t) {
      case 'sling': sw(d.id); this.add(1110); break;
      case 'bumper': { sw(d.id); p.flock++; this.add(this.frenzy > 0 ? 80 * K : 15 * K + 500 * Math.min(40, p.flock)); if (p.flock % 15 === 0 && this.frenzy <= 0) { this.frenzy = 20; this.msg({ t: 'FLAMINGO FRENZY', s: 'BUMPERS 80,000', d: 1.8, c: '#FF2E93' }); this.io.sfx('skill'); this.io.show('frenzy'); } break; }
      case 'spin': { m?.def.sw?.(this, m, 'spin', d.id); const lit = d.id === 'spinL' ? this.spinL > 0 : this.spinR > 0; this.add(lit ? 45 * K : 9 * K); if (this.drop) this.drop.v0 += 10 * K; break; }
      case 'target': this.target(d.id, sw); break;
      case 'drop': this.dropHit(d.id, sw); break;
      case 'roll': this.roll(d, sw); break;
      case 'rampMade': if (d.id !== 'deckExit') { sw(d.id); this.st.ramps++; p.st.ramps++; this.add(250 * K); this.shot(d.id, d.ball); } break;
      case 'whaleHit': sw('whale'); this.whaleHit(d); break;
      case 'diamond': if (d.v > 26) { sw('diamond'); this.diamond(); } break;
      case 'kickback': p.kick = false; sw('kick'); this.add(100 * K); this.say('city_kickback', 3); this.io.sfx('launch', { x: 1.2 }); this.msg({ t: 'KICKBACK', s: 'NICE SAVE', d: 1.2, c: '#FF2A2A' }); this.io.fx('kickback'); break;
      case 'hole': this.hole(d.id, d.ball); break;
      case 'deckDrain': this.onDeck = false; break;
    }
  }
  firstHit(t, id) {   // the ball is in play
    if (id === 'shooter' || id === 'laneRt' && !this.moved && this.t < 0) return; this.moved = true; if (this.save <= 0) this.save = this.saveMax; for (const b of this.live()) b.manual = false; this.io.muffle(false); this.io.phase('live');
  }
  roll(d, sw) {
    const p = this.p, id = d.id; if (id === 'shooter') return; if (d.ball.auto) return;
    if (id.startsWith('nft')) { const i = ['nftN', 'nftF', 'nftT'].indexOf(id); const first = !this.moved; sw(id);
      if (first && this.skill?.on) { const ok = i === this.skill.lane; this.skill.on = false; if (ok) { const v = this.add(1 * M * p.ball + 500 * K * p.lap); this.say('city_skill', 3); this.io.sfx('skill'); this.msg({ t: 'SKILL SHOT', v, d: 1.8, c: '#FAFF00' }); this.io.show('skill'); this.io.fx('skill', { x: 13.46 + 1.95 * i, y: 42 }); p.nft[i] = 1; this.hype(2); } }
      if (d.up) return; this.add(25 * K); if (!p.nft[i]) { p.nft[i] = 1; this.io.sfx('note' + (2 + i * 2)); } else this.io.sfx('note0', { g: .5 }); if (p.nft.every(Boolean)) { p.nft = [0, 0, 0]; if (p.bx < 10) p.bx++; const v = this.add(300 * K * p.bx); this.say('city_bonusx', 2); this.msg({ t: `BONUS ${p.bx}X`, v, d: 1.5, c: '#FAFF00' }); this.io.sfx('skill'); this.io.show('nft'); if (p.bx === 4) this.lightEb('bonus'); } return; }
    if (id === 'orbTop') { sw(id); if (this.t - (d.ball.loop || -9) < 1.6) { d.ball.loop = -9; this.st.loops++; p.st.loops++; this.add(200 * K); this.shot('orbit', d.ball); } return; }
    if (id === 'orbL') { if (d.up) d.ball.loop = this.t; sw(id); this.add(10 * K); return; }
    if (id === 'laneRt') { sw(id); if (d.up) { this.add(100 * K); this.shot('right', d.ball); } return; }
    const i = ['laneR1', 'laneA', 'laneR2', 'laneE'].indexOf(id); if (i < 0) return; sw(id); if (d.up) return; this.add(10 * K); if (i === 1) this.spinR = 11; if (i === 2) this.spinL = 11; if (!p.rare[i]) { p.rare[i] = 1; this.add(50 * K); this.io.sfx('note' + [1, 3, 4, 6][i]); } else this.io.sfx('lane', { g: .5 });
    if (p.rare.every(Boolean)) { p.rare = [0, 0, 0, 0]; p.kick = this.w.kickbackLit = true; const v = this.add(500 * K * (p.rarity + 1)); if (p.rarity >= 5) { p.bid += 1 * M; this.io.sfx('ching'); } else { p.rarity++; this.say('city_' + ['', 'uncommon', 'rare', 'epic', 'legendary', 'oneofone'][p.rarity], 3); if (p.rarity === 4) this.lightEb('legend'); } this.msg({ t: RARITY[p.rarity][0], s: p.rarity > 4 && p.bid ? `NEXT MINT x10 +${short(p.bid)}` : `NEXT MINT x${RAR_X[p.rarity]}`, v, d: 2, c: RARITY[p.rarity][1], k: 'rare' }); this.io.sfx('skill'); this.io.show('rarity', RARITY[p.rarity][1]); this.hype(1); }
  }
  target(id, sw) {
    const p = this.p; sw(id); if (id === 'bid') { p.bid += 500 * K; this.add(100 * K); this.io.sfx('ching', { g: .7 }); this.msg({ t: 'NEW BID', s: `NEXT MINT +${short(p.bid)}`, d: 1.2, c: '#FF2E93', k: 'small' }); if (this.drop) { this.drop.v0 += 500 * K; this.drop.t = Math.min(this.drop.max, this.drop.t + 4); } return; }
    if (id.startsWith('sun')) { const i = 'SUN'.indexOf(id[3]); this.add(100 * K); this.io.sfx('note' + (3 + i)); if (!p.sun[i]) { p.sun[i] = 1; if (p.sun.every(Boolean)) { const v = this.add(1 * M); this.msg({ t: 'S-U-N', s: 'WHIRLPOOL IS LIT', v, d: 1.6, c: '#FF9A2E' }); this.io.sfx('skill'); this.hype(1); } } return; }
    const i = 'MINT'.indexOf(id[4]); this.add(25 * K); if (!p.mint[i]) { p.mint[i] = 1; this.add(60 * K); this.io.sfx('note' + (i * 2 + 1)); if (p.mint.every(Boolean)) { const v = this.add(750 * K); this.hype(1); if (!p.pool) { p.pool = true; this.say('city_liftlit', 2); this.msg({ t: 'M-I-N-T', s: 'TAKE THE LIFT: POOL PARTY IS LIT', v, d: 2.2, c: '#19E8D8' }); } else { p.bid += 1 * M; this.msg({ t: 'M-I-N-T', s: `NEXT MINT +${short(p.bid)}`, v, d: 1.6, c: '#19E8D8' }); } this.io.sfx('minted'); this.io.show('mint'); this.after(1, () => { p.mint = [0, 0, 0, 0]; }); } } else this.io.sfx('note1', { g: .4 });
  }
  dropHit(id, sw) {
    const p = this.p; sw(id); this.add(60 * K); this.io.sfx('note' + ('PORD'.indexOf(id[4]) * 2)); if (this.drop) this.drop.v0 += 250 * K; if (Object.values(this.w.drops).some(q => q.up)) return;
    const v = this.add(500 * K); this.hype(1); this.after(.9, () => this.dropsUp()); p.drops++;
    if (this.mb) { if (!this.mb.added && this.count() < 6) { this.mb.added = 1; this.launchBalls(1); this.save = Math.max(this.save, 8); this.say('city_addball', 3); this.msg({ t: 'ADD A BALL', v, d: 1.4, c: '#FAFF00' }); this.io.sfx('skill'); } else this.msg({ t: 'D-R-O-P', v, d: 1, k: 'small', c: '#FAFF00' }); return; }
    if (this.drop) { this.drop.v0 += 1 * M; this.drop.t = this.drop.max; return; } this.drop = { t: 24, max: 24, v0: (4 + p.drops) * M, v: 5 * M, left: 100, sec: -1 }; this.say('city_drop', 3); this.io.sfx('siren', { g: .4 }); this.io.show('drop'); this.msg({ t: 'THE DROP IS LIVE', s: 'SHOOT THE GALLERY OR THE HOTEL', d: 2.4, c: '#FAFF00', k: 'drop' }); if (!this.mode) this.io.music('drive');
  }
  mintDrop(b) { const d = this.drop; this.drop = null; const q = this.mint('drop', d.v, `${Math.max(1, d.left)}/100`); this.say('city_minted', 4); this.io.sfx('jackpot'); this.io.show('jackpot', '#FAFF00'); this.msg({ t: 'YOU GOT ONE', s: `EDITION ${q.ed}`, v: q.value, d: 2.6, c: '#FAFF00', k: 'mint', piece: q }); this.hype(2); this.io.music(this.track()); }
  diamond() { const p = this.p, v = this.add(p.hodl); p.hodls++; p.hodl = 250 * K + 100 * K * p.hodls; this.say('city_diamond', 3); this.io.sfx('ching'); this.msg({ t: 'DIAMOND HANDS', s: 'HOLD LONGER, EARN MORE', v, d: 1.8, c: '#B08CFF' }); this.io.show('ring', '#B08CFF', 15.35, 30); this.io.fx('gem'); if (p.hodls === 4) this.lightEb('hodl'); this.shot('diamond'); }
  // ---------------------------------------------------------------- the eight shots
  shot(s, b) {
    const p = this.p; this.hype(1); if (!this.mb && ['causeway', 'skyway', 'orbit', 'right'].includes(s) && !(this.lastShot?.s === s && this.t - this.lastShot.t < 1)) { this.lastShot = { s, t: this.t }; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 5.2; p.st.best = Math.max(p.st.best, this.combo); if (this.combo > 1) { p.st.combos++; const n = this.combo, v = this.add(200 * K * Math.min(25, n * n)); if (n < 5 || n % 2) this.say(n === 2 ? 'city_combo' : n === 3 ? 'city_supercombo' : 'city_megacombo', 1); this.msg({ t: `${n}x COMBO`, v, d: 1, c: '#19F0FF', k: 'small' }); this.io.sfx('note' + Math.min(7, n + 1)); this.hype(1); } }
    if (!p.open && !this.mode && !this.mb && s !== 'gallery') { p.need = Math.max(0, p.need - 1); if (!p.need) this.openGallery(); }
    if (this.skill && s === 'lobby' && this.skill.sup > 0 && this.skill.t > 0) { this.skill = null; const v = this.add(3 * M); this.say('city_superskill', 3); this.io.sfx('skill'); this.msg({ t: 'SUPER SKILL SHOT', v, d: 2, c: '#FAFF00' }); this.io.show('skill'); p.pool = true; }
    const m = this.mode; m?.def.shot?.(this, m, s); this.mbShot(s, b); this.io.shot(s);
  }
  openGallery() { this.p.open = true; this.say('city_gallery', 2); this.io.sfx('lane'); this.msg({ t: 'GALLERY OPEN', s: 'A NEW ARTIST IS WAITING', d: 1.6, c: '#FAFF00' }); }
  /** with the gallery open, an artist also waits in the hotel lobby */
  atHotel() { return this.p.open && !this.p.pool && !this.mode && !this.mb && !this.drop && !this.sunriseReady() && !this.goldenReady() && CITIZENS.some(c => !this.p.done[c.id]); }
  goldenReady() { const p = this.p; return !p.golden && Object.keys(p.done).length >= 3; }
  sunriseReady() { return Object.keys(this.p.done).length >= 6; }
  hole(id, b) {
    const p = this.p, m = this.mode; this.st.hits++; if (!this.moved) this.firstHit('hole', id); this.idle = 0; this.io.fx('hole', { h: id });
    if (id === 'gallery') { this.io.sfx('scoopin', { x: 3.4 }); this.add(100 * K); this.shot('gallery', b); let d = .75;
      if (this.drop) { this.mintDrop(b); d = 1.8; } if (p.eb > 0) { p.eb--; p.ebs++; p.extra++; this.after(d - .4, () => { this.say('city_extra', 5); this.io.sfx('extra'); this.io.show('extra'); this.msg({ t: 'EXTRA BALL', s: 'THE NIGHT IS YOUNG', d: 2.4, c: '#FF2A2A', k: 'extra' }); }); d += 1.9; }
      if (this.mb || this.mode) { this.kick(b, d); return; }
      if (this.sunriseReady()) { this.after(d, () => this.startBig('sunrise', b)); return; } if (this.goldenReady()) { this.after(d, () => this.startBig('golden', b)); return; }
      if (p.open) { this.after(d - .3, () => this.openSelect(b)); return; } this.msg({ t: 'GALLERY CLOSED', s: `${p.need} MORE SHOT${p.need > 1 ? 'S' : ''} TO OPEN IT`, d: 1.4 }); this.kick(b, d); return; }
    if (id === 'lobby') {
      this.add(150 * K); this.shot('lobby', b); this.io.sfx('scoopin', { x: 7.7, g: .7 }); if (this.drop) { this.mintDrop(b); this.kick(b, 1.6); return; }
      if (this.atHotel()) { this.after(.5, () => this.openSelect(b)); return; } if (!this.mb) this.say('city_lift', 1); if (!this.mode && !this.mb) this.msg({ t: 'POOL DECK', s: p.pool ? 'SINK THE BALL: POOL PARTY!' : 'HIT S-U-N, THEN THE WHIRLPOOL', d: 2, c: '#19F0FF', k: 'small' }); this.kick(b, .25); return;
    }
    if (id === 'whirl') return this.whirl(b); if (id === 'whale') return this.eaten(b);
  }
  whirl(b) {
    const p = this.p; this.io.sfx('splash'); this.io.fx('whirl'); if (this.mb?.kind === 'pool') { this.mbShot('whirl', b); this.kick(b, 1); return; }
    if (p.pool && !this.mb) { p.pool = false; this.after(.7, () => { this.startMb('pool', { lit: { causeway: 1, skyway: 1 }, jp: 1.5 * M }); this.launchBalls(2); this.save = Math.max(this.save, 14); this.say('city_poolparty', 4); this.io.show('pool'); this.msg({ t: 'POOL PARTY', s: 'RAMPS SCORE JACKPOTS', d: 2.6, c: '#19F0FF', k: 'mb', vid: 'pool' }); }); this.kick(b, 2.2); return; }
    const n = p.sun.filter(Boolean).length, v = this.add(n === 3 ? 2.5 * M + p.pools * M : (300 + 300 * n) * K); if (n === 3) { p.pools++; p.sun = [0, 0, 0]; this.say('city_jackpot', 3); this.io.sfx('jackpot'); this.io.show('jackpot', '#19F0FF'); this.p.st.jackpots++; this.msg({ t: 'WHIRLPOOL JACKPOT', v, d: 1.8, c: '#19F0FF', k: 'jackpot' }); this.hype(2); } else this.msg({ t: 'WHIRLPOOL', v, d: 1.2, c: '#19F0FF', k: 'small' }); this.flush(b, .7);
  }
  // ---------------------------------------------------------------- Moby
  need() { const p = this.p; return Math.min(4, [2, 2, 3][p.locks] + p.moby); }
  whaleHit(d) { const p = this.p; this.add(100 * K); this.io.sfx('moby' + (this.w.rnd() < .5 ? 1 : 2), { g: .8 }); this.io.fx('whaleHit', d); this.shot('whale', d.ball); if (this.mb || p.jaw) return; p.whale++; if (p.whale >= this.need()) { p.whale = 0; this.openJaw(); this.say('moby_hungry', 2, .15); this.msg({ t: 'MOBY IS HUNGRY', s: 'FEED HIM A BALL', d: 1.8, c: '#19F0FF' }); } else { if (this.w.rnd() < .6) this.say('moby_ouch', 1, .1); this.msg({ t: 'WAKE UP MOBY', s: `${this.need() - p.whale} MORE`, d: 1, c: '#19F0FF', k: 'small' }); } }
  openJaw() { this.p.jaw = true; this.w.setJaw(true); this.io.fx('jaw', { open: true }); }
  closeJaw() { this.p.jaw = false; this.w.setJaw(false); this.io.fx('jaw', { open: false }); }
  eaten(b) {
    const p = this.p; this.io.sfx('mobyroar', { g: .55 }); this.shot('whale', b);
    if (this.mb) { const q = this.mb, sup = q.sup; if (q.kind === 'moby') { this.closeJaw(); this.mbShot('feed', b); } this.kick(b, sup ? 2.2 : .9); return; }   // in the other multiballs his mouth stays open
    this.closeJaw(); p.locks++; const v = this.add(p.locks * M); this.hype(1);
    if (p.locks < 3) { this.say(p.locks === 1 ? 'moby_one' : 'moby_two', 3, .5); this.io.show('lock'); this.msg({ t: `BALL ${p.locks} EATEN`, s: `${3 - p.locks} MORE FOR MULTIBALL`, v, d: 2.4, c: '#19F0FF', k: 'video', vid: 'mobyeat' }); this.io.cam('whale', 1.9); this.kick(b, 2.2); return; }
    p.locks = 0; p.moby++; this.say('moby_multi', 5, .5); this.io.show('moby'); this.io.sfx('splash', { d: .3 }); this.io.cam('whale', 2.7); this.io.music('moby'); this.msg({ t: 'MOBY MULTIBALL', s: 'JACKPOTS ON FOUR SHOTS', d: 3.4, c: '#19F0FF', k: 'mb', vid: 'mobymulti' });
    this.startMb('moby', { lit: { orbit: 1, causeway: 1, skyway: 1, right: 1 }, jp: 2 * M }); this.save = 18; this.saveMax = 18; this.after(2.4, () => { this.openJaw(); this.io.fx('jaw', { open: true }); }); this.kick(b, 2.7); this.after(3.4, () => this.spit(2)); this.after(5.4, () => { if (this.mb && !this.mb.sup) this.closeJaw(); });
  }
  // ---------------------------------------------------------------- multiball
  startMb(kind, o) { this.mb = { kind, n: 0, sum: 0, total: 0, t: 0, lap: 1, all: { ...o.lit }, grace: 6, ...o }; this.cancel('sel'); this.io.music(this.track()); this.io.phase('mb'); }
  mbSwitch(t, id) { const q = this.mb; if (!q) return; if (q.kind === 'pool' && t === 'target' && id.startsWith('sun')) { q.sun ||= [1, 1, 1]; const i = 'SUN'.indexOf(id[3]); if (!q.sun[i]) return; q.sun[i] = 0; const all = !q.sun.some(Boolean), v = this.add((all ? 2.5 : .75) * M, q); this.msg({ t: all ? 'CANNONBALL' : 'SPLASH', v, d: all ? 1.2 : .8, k: 'small', c: '#FF9A2E' }); if (all) { q.sun = [1, 1, 1]; this.io.sfx('splash'); this.io.fx('whirl'); } } }
  mbShot(s, b) {
    const q = this.mb; if (!q) return; const jackpot = (v, id = 'city_jackpot', col = '#FF2E93', t = 'JACKPOT', sf = 'jackpot') => { v = this.add(v, q); q.n++; q.sum += v; this.p.st.jackpots++; this.st.jack++; this.say(id, 3); this.io.sfx(sf); this.io.show('jackpot', col); this.msg({ t, v, d: 1.7, c: col, k: 'jackpot' }); this.io.fx('jackpot', { s, k: sf === 'super' ? 3 : 1 }); };
    if (q.kind === 'moby') {
      if (s === 'feed') { if (!q.sup) return; q.sup = false; jackpot(10 * M * q.lap + q.sum * .4, 'city_super', '#19F0FF', 'SUPER JACKPOT', 'super'); this.io.slow(.35, .9); this.io.cam('whale', 2); this.say('moby_laugh', 2, 2.4); q.lap++; q.sum = 0; q.lit = { ...q.all }; q.jp += 1 * M; return; }
      if (!q.lit[s]) return; delete q.lit[s]; const left = Object.keys(q.lit).length; jackpot(q.jp + 250 * K * q.n, left === 1 ? 'city_double' : 'city_jackpot', '#FF2E93', left === 1 ? 'DOUBLE JACKPOT' : 'JACKPOT', left === 1 ? 'double' : 'jackpot'); if (!left) { q.sup = true; this.openJaw(); this.say('city_feed', 3, 1.2); this.after(1.4, () => q === this.mb && this.msg({ t: 'FEED MOBY', s: 'SUPER JACKPOT IS LIT', d: 2, c: '#19F0FF' })); }
    } else if (q.kind === 'pool') {
      if (s === 'whirl' || s === 'lobby') { if (s === 'lobby' && !q.sup) { this.add(500 * K, q); return; } if (!q.sup) { jackpot(1 * M, 'city_jackpot', '#19F0FF'); return; } if (s === 'lobby') return; q.sup = false; jackpot(6 * M * q.lap + q.sum * .3, 'city_super', '#FF9A2E', 'SUPER JACKPOT', 'super'); this.io.slow(.4, .7); q.lap++; q.sum = 0; q.jp += 500 * K; return; }
      if (!q.lit[s]) return; jackpot(q.jp + 250 * K * q.n, 'city_jackpot', '#19F0FF'); q.hit = (q.hit || 0) + 1; if (q.hit >= 3 && !q.sup) { q.hit = 0; q.sup = true; this.after(1.2, () => q === this.mb && this.msg({ t: 'LIFT IS LIT', s: 'SUPER JACKPOT IN THE WHIRLPOOL', d: 2, c: '#FF9A2E' })); }
    } else {
      const sun = q.kind === 'sunrise'; if (q.fin) { if (s !== 'gallery' && s !== 'whale') return; q.fin = false; jackpot(sun ? 60 * M : 20 * M, 'city_super', '#FF9A2E', sun ? 'THE CITY IS YOURS' : 'GOLDEN SUPER', 'super'); this.io.slow(.3, 1.2); this.io.show('finale'); if (!q.minted) { q.minted = 1; this.mint(q.kind, sun ? 25 * M : 10 * M); } q.lap++; q.jp += (sun ? 4 : 1) * M; q.lit = { ...q.all }; return; }
      if (!q.lit[s]) return; delete q.lit[s]; const n = 8 - Object.keys(q.lit).length; jackpot(q.jp + (sun ? 500 : 250) * K * n, n % 3 === 0 ? 'city_double' : 'city_jackpot', sun ? '#FF9A2E' : '#FAFF00', sun ? 'SUNRISE JACKPOT' : 'GOLDEN JACKPOT', n % 3 === 0 ? 'double' : 'jackpot'); if (!Object.keys(q.lit).length || (!sun && n >= 6)) { q.lit = {}; q.fin = true; this.after(1.3, () => q === this.mb && this.msg({ t: 'FINISH IT', s: 'GALLERY OR MOBY FOR THE SUPER', d: 2.2, c: '#FF9A2E' })); }
    }
  }
  tickMb(dt) { const q = this.mb; q.t += dt; if (this.t > (this.spitting || 0) && !this.jobs.some(j => j.tag === 'spit') && q.t > q.grace && this.count() <= 1) this.endMb(); }
  endMb() { const q = this.mb; this.mb = null; if (this.p.jaw && q.kind !== 'pool') this.closeJaw(); this.saveMax = 14; this.msg({ t: { moby: 'MOBY TOTAL', pool: 'POOL PARTY TOTAL', golden: 'GOLDEN HOUR TOTAL', sunrise: 'SUNRISE TOTAL' }[q.kind], v: q.total, d: 2.4, c: '#19F0FF' }); this.io.music(this.track()); this.io.phase('live'); }
  startBig(kind, b) {
    const sun = kind === 'sunrise', p = this.p; if (sun) { p.lap++; p.done = {}; p.golden = 0; p.open = true; } else p.golden = 1; this.startMb(kind, { lit: { ...OPEN }, jp: (sun ? 5 : 2.5) * M, grace: 9 }); this.say(sun ? 'city_sunrise' : 'city_golden', 5, .3); this.io.show(sun ? 'sunrise' : 'golden'); this.io.sfx('super'); this.io.cam('wide', 3.2); this.msg({ t: sun ? 'SUNRISE' : 'GOLDEN HOUR', s: 'EVERY SHOT IS A JACKPOT', d: 3.6, c: sun ? '#FF9A2E' : '#FAFF00', k: 'mb', vid: 'sunrise' }); this.openJaw(); this.save = sun ? 45 : 22; this.kick(b, 3.4); this.after(3.2, () => this.launchBalls(sun ? 4 : 2));
  }
  // ---------------------------------------------------------------- commissions
  openSelect(b) {
    const p = this.p, list = CITIZENS.map(c => c.id).filter(c => !p.done[c]); if (!list.length) { this.kick(b); return; } this.sel = { list, i: 0, b, t0: this.t, max: 14 }; this.say('city_choose', 2); this.io.sfx('move'); this.io.cam('gallery', 99); this.io.phase('select'); this.after(14, () => this.choose(), 'sel');
  }
  choose() { const s = this.sel; if (!s || this.t - s.t0 < .35) return; this.cancel('sel'); this.sel = null; this.io.cam(null); this.startMode(s.list[s.i], s.b); }
  startMode(id, b) {
    const def = MODES[id], p = this.p; p.open = false; p.need = 3; const m = this.mode = { id, def, t: def.time, max: def.time, total: 0, n: 0 }; def.start(this, m); this.say(id + '_intro', 4, .35); this.io.sfx('modestart'); this.io.music(def.music); this.io.show('mode', WHO[id].color); this.io.phase('mode'); this.msg({ t: def.title, s: def.goal, d: 3.4, c: WHO[id].color, k: 'mode', vid: id }); this.kick(b, 2.4); this.save = Math.max(this.save, 6); this.log.push(id);
  }
  modeShot(m, v, voice) { v = this.add(v, m); this.io.sfx('double', { g: .55 }); this.io.show('ring', WHO[m.id].color, 9.5, 21); this.io.fx('modeShot', { c: WHO[m.id].color }); if (voice && (m.said = !m.said)) this.say(`${m.id}_${m.k2 ? 'hit2' : 'hit'}`, 2), m.k2 = !m.k2; if (this.mode === m) this.msg({ t: m.def.note(m), v, d: 1.2, c: WHO[m.id].color }); return v; }
  winMode(extra = 0) {
    const m = this.mode; if (!m) return; const p = this.p; this.mode = null; m.def.end?.(this, m); p.done[m.id] = 2; const wins = Object.values(p.done).filter(v => v === 2).length, q = this.mint(m.id, 5 * M + extra + 1 * M * wins); m.total += q.value; this.say(m.id + '_win', 5, .8); this.io.sfx('modewin'); this.io.show('win', WHO[m.id].color); this.io.fx('win', { c: WHO[m.id].color }); this.msg({ t: 'MINTED', s: `${q.name} - ${RARITY[q.rarity][0]}`, v: q.value, d: 5, c: WHO[m.id].color, k: 'mint', piece: q, p: 5 }); this.hype(3); if (wins === 2) this.lightEb('wins'); this.afterMode();
  }
  loseMode() { const m = this.mode; if (!m) return; this.mode = null; m.def.end?.(this, m); if (!this.p.done[m.id]) this.p.done[m.id] = 1; this.say('city_timeup', 3); this.io.sfx('modelose'); this.msg({ t: 'TIME IS UP', s: `COMMISSION TOTAL ${fmt(m.total)}`, d: 2.2, c: WHO[m.id].color }); this.afterMode(); }
  afterMode() { this.io.music(this.track()); this.io.phase(this.mb ? 'mb' : 'live'); if (this.sunriseReady()) this.after(3, () => { this.say('city_six', 3); this.msg({ t: 'SUNRISE IS READY', s: 'SHOOT THE GALLERY', d: 2.6, c: '#FF9A2E' }); }); else if (this.goldenReady()) this.after(3, () => this.msg({ t: 'GOLDEN HOUR IS READY', s: 'SHOOT THE GALLERY', d: 2.6, c: '#FAFF00' })); }
  // ---------------------------------------------------------------- drains
  drained(b, lost) {
    this.io.sfx('drain', { x: b.x, g: this.count() > 0 ? .5 : 1 }); this.io.fx('drain', { x: b.x }); const left = this.count(); if (this.tilt) { if (!left) this.endBall(); return; }
    if (lost || this.save > 0 || !this.moved) { this.launchBalls(1); if (!this.mb && !lost) { this.save = 0; this.say('city_saved', 3); this.io.sfx('saved'); this.msg({ t: 'BALL SAVED', s: 'KEEP GOING', d: 1.6, c: '#FF7A2F' }); this.after(2, () => { if (!this.mb) this.save = Math.max(this.save, 3); }); } return; }
    if (left === 0 && !this.jobs.some(j => j.tag === 'spit')) this.endBall();
  }
  endBall() {
    const p = this.p, s = this.st; this.phase = 'bonus'; if (this.mode) { const m = this.mode; m.def.end?.(this, m); p.done[m.id] ||= 1; this.mode = null; } this.mb = this.drop = this.sel = this.skill = null; this.cancel('sel'); this.cancel('spit'); this.jobs = []; this.save = 0; this.w.disc.target = 0; this.x = 1; this.xT = 0; if (this.p.jaw) this.w.setJaw(true);
    const rows = this.tilt ? [] : [['SWITCHES', s.hits, s.hits * 2 * K], ['RAMPS', s.ramps, s.ramps * 60 * K], ['LOOPS', s.loops, s.loops * 60 * K], ['ARTWORKS', p.art.length, p.art.length * 500 * K], ['RARITY', RARITY[p.rarity][0], p.rarity * 400 * K]].filter(r => r[2] > 0); const base = rows.reduce((a, r) => a + r[2], 0);
    this.bonus = { rows, base, bx: p.bx, total: base * p.bx, t: 0, i: -1, tilt: this.tilt }; this.bonusFast = false; this.io.phase('drain'); this.io.music(null); if (!this.tilt) { this.io.sfx('sad', { g: .7 }); this.say('city_bonus', 1, .9); this.io.show('drain'); } this.w.flippersOn = !this.tilt;
  }
  tickBonus(dt) {
    const b = this.bonus; b.t += dt * (this.bonusFast ? 3 : 1); const step = .42, start = b.tilt ? 0 : 1.3, i = Math.floor((b.t - start) / step); if (i !== b.i && i >= 0 && i < b.rows.length) { b.i = i; this.io.sfx('note' + Math.min(7, i + 1)); } const end = start + b.rows.length * step; if (b.t > end + .3 && !b.paid) { b.paid = true; this.p.score += b.total; if (b.total) { this.io.sfx('ching'); this.io.show('bonus'); } } if (b.t > end + (b.tilt ? 1.8 : 2.1)) this.nextBall();
  }
  nextBall() {
    const p = this.p; this.bonus = null; p.bx = 1; if (p.extra > 0) { p.extra--; this.newBall(); this.say('city_again', 4, .2); this.msg({ t: 'SHOOT AGAIN', s: `PLAYER ${p.n}`, d: 2, c: '#FF7A2F' }); return; }
    p.ball++; const n = this.players.length; for (let k = 1; k <= n; k++) { const i = (this.pi + k) % n; if (this.players[i].ball <= 3) { this.pi = i; this.newBall(); return; } } this.gameOver();
  }
  gameOver() { this.phase = 'over'; this.io.music('rooftop'); this.io.phase('over'); this.queue = this.players.filter(p => this.io.qualifies(p.score)); if (this.queue.length) this.nextEntry(); else { this.say('city_gameover', 4, .5); this.finish(); } }
  nextEntry() { const p = this.queue.shift(); if (!p) { this.say('city_gameover', 4, .3); this.finish(); return; } this.entry = { p, s: '', c: 0 }; this.io.sfx('extra'); this.io.show('win', '#FAFF00'); this.say('city_highscore', 5, .4); this.io.phase('entry'); }
  static ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ \u2190';
  enter(ch) { const e = this.entry; if (!e) return; const c = ch || Game.ABC[e.c]; if (c === '\u2190') { e.s = e.s.slice(0, -1); this.io.sfx('move'); return; } e.s += c; this.io.sfx('lane'); if (e.s.length >= 3) { const p = e.p, name = e.s.trim() || 'AAA'; this.entry = null; this.io.score({ name, score: p.score, art: p.art.length }); this.after(.6, () => this.nextEntry()); } }
  finish() { this.entry = null; this.io.phase('finish'); this.io.finished(this.players); }
  attract() { this.phase = 'attract'; this.jobs = []; this.clearTable(); this.mode = this.mb = this.drop = this.sel = this.bonus = this.entry = null; this.x = 1; this.tilt = this.w.tilted = false; this.io.music('rooftop'); this.io.muffle(false); this.io.phase('attract'); }
  // ---------------------------------------------------------------- lights that show the state
  /** every shot arrow can carry several goals; it cycles through their colours */
  arrows() {
    const p = this.p, A = {}, put = (s, c, k = 'blink') => (A[s] ||= []).push([c, k]); if (this.phase !== 'play' || this.tilt) return A; const m = this.mode, q = this.mb;
    if (m) { const a = m.def.arrows(m), c = WHO[m.id].color; for (const s in a) if (a[s]) put(s, m.id === 'faux' ? (a[s] === 1 ? '#FAFF00' : '#FFA800') : c, m.id === 'faux' ? (a[s] === 1 ? 'beat' : 'odd') : 'blink'); }
    if (q) { const c = { moby: '#FF2E93', pool: '#19F0FF', golden: '#FAFF00', sunrise: '#FF7A2F' }[q.kind]; for (const s in q.lit) put(s, c, 'fast'); if (q.sup) put(q.kind === 'pool' ? 'lobby' : 'whale', '#FFFFFF', 'fast'); if (q.fin) { put('gallery', '#FFFFFF', 'fast'); put('whale', '#FFFFFF', 'fast'); } }
    if (this.drop) { put('gallery', '#FAFF00', 'fast'); put('lobby', '#FAFF00', 'fast'); }
    if (!q) { if (p.eb) put('gallery', '#FF2A2A', 'fast'); if (!m) { if (this.sunriseReady()) put('gallery', '#FF7A2F', 'fast'); else if (this.goldenReady()) put('gallery', '#FAFF00', 'fast'); else if (p.open) { put('gallery', '#FAFF00', 'blink'); if (!p.pool) put('lobby', '#FAFF00', 'blink'); } else if (p.need) for (const s of ['causeway', 'skyway', 'orbit']) put(s, '#ffffff', 'pulse'); } if (p.jaw) put('whale', '#19F0FF', 'blink'); else if (!m) put('whale', '#19F0FF', 'dim'); if (p.pool) put('lobby', '#19E8D8', 'blink'); }
    if (this.skill?.sup > 0 && this.moved && this.skill.t > 0) put('lobby', '#FAFF00', 'fast');
    if (this.comboT > 0) for (const s of ['causeway', 'skyway', 'orbit', 'right']) if (!A[s]) put(s, '#19F0FF', 'pulse'); return A;
  }
  /** one line that tells a newcomer what to aim for */
  hint() {
    const p = this.p; if (this.tilt) return 'TILT'; if (this.mb) { const q = this.mb; return q.kind === 'moby' ? (q.sup ? 'FEED MOBY FOR THE SUPER JACKPOT' : 'PINK ARROWS SCORE JACKPOTS') : q.kind === 'pool' ? (q.sup ? 'TAKE THE LIFT TO THE WHIRLPOOL' : 'BOTH RAMPS SCORE JACKPOTS') : q.fin ? 'GALLERY OR MOBY: SUPER JACKPOT' : 'EVERY LIT ARROW IS A JACKPOT'; }
    if (this.drop) return 'SHOOT THE GALLERY OR THE MINT HOTEL'; if (this.mode) return this.mode.def.goal; if (this.canPlunge()) return 'PULL THE PLUNGER: AIM FOR THE LIT LANE'; if (p.eb) return 'GALLERY SCOOP: EXTRA BALL'; if (this.sunriseReady()) return 'GALLERY SCOOP STARTS SUNRISE'; if (this.goldenReady()) return 'GALLERY SCOOP STARTS GOLDEN HOUR';
    const L = []; if (p.open) L.push(p.pool ? 'GALLERY SCOOP: PICK AN ARTIST' : 'GALLERY OR HOTEL: PICK AN ARTIST'); else L.push(`${p.need} RAMPS OR LOOPS OPEN THE GALLERY`); if (p.jaw) L.push('MOBY IS OPEN: FEED HIM THE BALL'); else L.push(`HIT MOBY ${this.need() - p.whale} MORE TO OPEN HIS MOUTH`); L.push(p.pool ? 'MINT HOTEL LIFT: START THE POOL PARTY' : 'SPELL M-I-N-T FOR THE POOL PARTY', 'D-R-O-P STARTS A LIMITED DROP', 'R-A-R-E LANES RAISE YOUR RARITY', 'RAMPS AND LOOPS BUILD THE HYPE'); return L[Math.floor(this.t / 4.5) % L.length];
  }
}
