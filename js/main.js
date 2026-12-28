// Rarible City: start-up, game loop and the wiring between rules, physics, picture and sound.
import * as THREE from '../lib/three.module.min.js';
import { Engine, loadPack, loadImage } from './engine.js';
import { World } from './physics.js';
import { Game } from './rules.js';
import { Stage } from './stage.js';
import { Lcd, Clips } from './lcd.js';
import { Sound } from './audio.js';
import { Ui, DEF, store } from './ui.js';
import { Bot } from './robot.js';
import { Tuner } from './tune.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), $ = id => document.getElementById(id);
const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820;
const QUALITY = { low: { dpr: 1, msaa: 0, refl: 0, live: 0 }, medium: { dpr: 1.3, msaa: 2, refl: .35, live: 1 }, high: { dpr: 1.6, msaa: 4, refl: .5, live: 1 }, ultra: { dpr: 2, msaa: 4, refl: .75, live: 3 } };
// a first guess from the name of the graphics chip; the frame rate corrects it later
function guess() { let n = ''; try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* unknown chip */ } if (/swiftshader|llvmpipe|basic render|software/i.test(n)) return 'low'; if (phone || /intel|mali|adreno|powervr|uhd|iris|apple gpu/i.test(n)) return 'medium'; return /rtx \d0[6-9]0|rx (6[789]|7[789]|90)\d0/i.test(n) ? 'ultra' : 'high'; }
const SCORES = [['RAR', 400e6], ['IGY', 250e6], ['GTR', 150e6], ['MBY', 90e6], ['PLY', 50e6]].map(([name, score]) => ({ name, score }));

const app = globalThis.rarible = {
  set: { ...DEF, ...store.get('set', {}) }, pull: 0, playing: false, held: false, snd: new Sound(),
  // ---------------------------------------------------------- start-up
  async boot() {
    this.ui = new Ui(this); const ui = this.ui; if (!document.createElement('canvas').getContext('webgl2')) { ui.fail('This browser cannot show 3D graphics (WebGL 2). Try a recent version of Chrome, Edge, Safari or Firefox.'); return; }
    const w = { pack: 0, img: 0, snd: 0 }, up = () => ui.progress(w.pack * .42 + w.img * .36 + w.snd * .22, w.pack < 1 ? 'Building the city' : w.img < 1 ? 'Hanging the artwork' : w.snd < 1 ? 'Waking up the DJ' : 'Turning on the neon'); up(); const A = 'assets/', big = !phone, names = { pf: ['playfield.webp', big ? 0 : 1536], layer: ['plastics.webp', big ? 0 : 1024], light: ['lightmap.jpg'], pano: ['rooftop.webp', big ? 0 : 3072], blade: ['blade.webp'], back: ['backpanel.webp'], cabside: ['cabside.webp', big ? 0 : 1024], cabfront: ['cabfront.webp'], bbside: ['bbside.webp'], vinyl: ['vinyl.webp'], translite: ['backglass.webp', big ? 0 : 1024], faces: ['faces.webp'] }; let k = 0; const total = Object.keys(names).length;
    const fonts = Promise.all(['Anton', 'Tilt Neon', 'Oxanium', 'Chakra Petch'].map(f => document.fonts.load(`40px "${f}"`).catch(() => {}))); const [pack, imgs] = await Promise.all([loadPack(A + 'table.json', (n, t) => { w.pack = clamp(n / (t || 6.2e6)) * .98; up(); }).then(p => { w.pack = 1; up(); return p; }), Promise.all(Object.entries(names).map(async ([id, [f, m]]) => { const im = await loadImage(A + f, m); w.img = ++k / total; up(); return [id, im]; })).then(Object.fromEntries), this.snd.load('audio/', v => { w.snd = v; up(); }, phone).catch(e => { console.warn('sound is off:', e); w.snd = 1; up(); }), fonts]);
    this.pfImg = imgs.pf; this.level = this.set.quality === 'auto' ? guess() : this.set.quality; const q = this.q = { ...QUALITY[this.level], probe: phone ? 64 : 128, particles: phone ? 700 : 1800, aniso: phone ? 4 : 12 }; this.eng = new Engine($('gl'), q); this.eng.build(pack, imgs); $('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); $('boot').hidden = false; $('boot').classList.remove('go'); ui.fail('The graphics card dropped the picture. Reload the page to keep playing.'); });
    this.world = new World(Date.now() & 0x7fffffff); this.game = new Game(this.world, this.io()); this.stage = new Stage(this.eng, this.world, this.snd); this.world.on((t, d) => this.stage.physics(t, d)); this.clips = new Clips('video/'); this.lcd = new Lcd(this.clips, imgs.faces); this.lcd.scores = this.scores();
    const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }; this.tWide = tex(this.lcd.wide.c); this.tBill = tex(this.lcd.bill.c); this.eng.lcd.uniforms.uC.value = this.tWide; this.eng.bill.uniforms.uC.value = this.tBill; this.bot = new Bot(this.world, { sigma: .01, miss: .04 }); this.snd.onLine = (id, t, d) => ui.caption(id, t, d);
    addEventListener('resize', () => this.layout()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.playing && !this.auto) this.pause(true); this.snd.suspend(true); } else this.snd.suspend(false); }); this.apply(); this.layout(); this.home(); this.last = performance.now(); this.frame(this.last); ui.ready(); this.extras(); const h = location.hash; if (h === '#fps' || h === '#demo') { this.set.fps = true; ui.sync(); } if (h === '#demo') this.start(1, true); requestAnimationFrame(t => this.loop(t)); this.ready = true;
  },
  /** things only a published page has: a shared score list, saving pictures, surviving an update */
  async extras() {
    if (!phone) setTimeout(() => { for (const f of ['theme_base', 'theme_lead']) this.snd.decode?.(f)?.catch?.(() => {}); }, 900);
    const c = window.claude; if (!c?.use) return; try { c.hot?.snapshot?.(() => (this.playing && !this.auto ? { v: 1, players: this.game.players, pi: this.game.pi } : {})); c.hot?.ready?.(d => { if (d?.v === 1 && d.players?.length && !this.playing) { this.resume = d; if (!$('menu').hidden) this.ui.view('menu'); } }); } catch { /* not offered here */ }
    c.use('downloads').then(d => { this.dl = d; }).catch(() => {}); try { const db = await c.use('db'); if (!db) return; this.post = s => db.collection('scores').add({ name: s.name, score: s.score, art: s.art, at: Date.now() }).catch(() => {}); this.shared = async () => { try { const q = await db.collection('scores').orderBy('score', 'desc').limit(10).get(); return q.docs.map(d => d.data()).filter(d => typeof d?.name === 'string' && Number.isFinite(d.score)).map(d => ({ name: d.name.slice(0, 3), score: d.score })); } catch { return []; } }; } catch { /* scores stay on this device */ }
  },
  // ---------------------------------------------------------- what the rules can ask for
  io() {
    const a = this, s = this.snd, pan = x => (x === undefined ? 0 : (x - 9.5) / 12);
    return {
      sfx: (n, o = {}) => s.fx(n, { g: o.g ?? 1, p: pan(o.x), d: o.d }), say: (id, p, d) => s.say(id, p, d), music: n => s.music(n), muffle: on => s.muffle(on ? 700 : 20000, on ? .05 : .35), msg: m => a.lcd.msg(m), show: (k, ...o) => a.stage.show(k, ...o), fx: (k, d) => a.stage.fx(k, d), cam: (k, d) => a.stage.cam(k, d), slow: (k, d) => a.stage.slow(k, d), tilt: () => { s.powerDown(); a.stage.tilt(); },
      minted: q => { if (a.auto) return; const L = store.get('art', []); L.push({ who: q.who, seed: q.seed, rarity: q.rarity, name: q.name, value: q.value, ed: q.ed }); store.set('art', L.slice(-200)); }, qualifies: v => { if (a.auto) return false; const L = a.scores(); return v > 0 && (L.length < 10 || v > L[L.length - 1].score); }, score: e => { const L = [...a.scores(), { name: e.name, score: e.score }].sort((x, y) => y.score - x.score).slice(0, 10); store.set('scores', L); a.lcd.scores = L; a.post?.(e); }, finished: p => { const n = a.game; n.after(3.4, () => { if (n.phase === 'over') { a.playing = false; if (a.auto) a.home(); else a.ui.end(p); } }); }, launched: () => { a.pull = 0; },
    };
  },
  scores() { const L = store.get('scores', null); return Array.isArray(L) && L.length ? L : SCORES; },
  // ---------------------------------------------------------- flow
  wake() { this.snd.start(); },
  start(n = 1, auto = false) { if (!auto) this.wake(); this.auto = auto; this.snd.quiet = false; this.held = false; this.playing = true; this.demoT = 0; this.lcd.clear(); this.lcd.shown = 0; this.stage.cine = null; this.stage.cut = true; for (const s of ['L', 'R']) { this.ui.src[s].clear(); this.world.btn[s] = false; } this.ui.view('play'); this.snd.fx('skill', { g: .6 }); const r = auto ? null : this.resume; if (r) { this.resume = null; this.game.restore(r); } else { this.game.start(); for (let i = 1; i < n; i++) this.game.addPlayer(); } this.layout(); if (auto) this.lcd.msg({ t: 'DEMO', s: 'TAP OR PRESS A FLIPPER TO STOP', d: 3, c: '#19F0FF' }); else if (!store.get('played', 0)) { store.set('played', 1); this.game.after(4.6, () => this.ui.tip(this.ui.touch ? 'Tap the left and right half to flip. Drag the plunger down to launch.' : 'Arrow keys or A and D flip. Hold Space and let go to launch.', 9)); } },
  home() { this.playing = this.auto = false; this.held = false; this.lcd.clear(); this.game.attract(); this.snd.quiet = true; this.stage.attI = -1; this.ui.view('menu'); this.layout(); },
  pause(on) { if (on && !this.playing) return; this.held = on; this.ui.paused(on); this.snd.muffle(on ? 420 : this.game.moved ? 20000 : 700); this.clips.pause(on); },
  flip(side, down) { if (this.held || !this.playing) return; this.world.btn[side] = down; if (down) this.game.flip(side); },
  launch() { const v = this.pull; this.pull = 0; if (v > .03 && !this.held) this.game.plunge(v); },
  nudge(x, y) { if (this.held || !this.playing) return; if (this.game.nudge(x, y)) { this.stage.kick(x * .5, y * .5, 0); this.snd.fx('land', { g: .5 }); } },
  mute() { this.snd.start(); this.snd.mute(!this.snd.muted); this.ui.sync(); },
  nextView() { const v = ['player', 'follow', 'top']; this.set.view = v[(v.indexOf(this.set.view) + 1) % 3]; this.apply(); this.ui.sync(); this.lcd.msg({ t: `CAMERA: ${this.set.view.toUpperCase()}`, k: 'small', d: 1, c: '#19F0FF' }); },
  apply() {
    const S = this.set, st = this.stage; store.set('set', S); for (const k of ['music', 'sfx', 'voice']) this.snd.setVol(k, S[k]); if (!st) return; st.mode = S.view; st.calm = S.calm; st.cinema = S.cinema && !S.calm; this.world.assist = S.assist ? .5 : 0; this.eng.post.grain = S.calm ? .012 : .028; if (S.quality === 'auto') this.tune ||= new Tuner(this.level, phone ? 3 : 6, (l, k) => this.quality(l, k)); else { this.tune = null; if (S.quality !== this.level || this.eng.scaleK !== 1) this.quality(S.quality); }
  },
  quality(l, k = 1) { this.level = l; Object.assign(this.q, QUALITY[l]); this.eng.scaleK = k; this.layout(); },
  layout() {
    if (!this.eng) return; const W = innerWidth, H = innerHeight, asp = W / H, tall = asp < .8, scr = $('screen'), t = document.querySelector('.tools'), play = !$('hud').hidden; this.tall = tall; const c = tall ? this.lcd.strip.c : this.lcd.wide.c; if (scr.firstChild !== c) scr.replaceChildren(c); const lw = tall ? Math.min(W - 24, 620) : clamp(W * (asp > 1.5 ? .25 : .3), 210, 470); scr.style.setProperty('--lw', lw + 'px'); scr.style.left = tall ? `${(W - lw) / 2}px` : ''; t.style.flexDirection = tall ? 'column' : ''; const b = scr.getBoundingClientRect(); t.style.top = tall && play ? `${b.bottom + 12}px` : ''; $('hud').classList.toggle('wide', !tall); $('hud').style.setProperty('--ct', b.bottom + 16 + 'px');
    const top = play && tall ? 1 - 2 * (b.bottom + 4) / H : .985; const q = document.querySelector('#menu .in').getBoundingClientRect(); this.stage.off = play || !q.width ? [0, 0] : tall ? [0, clamp(.36 - q.top / H / 2.6, 0, .24)] : [clamp(q.right / W / 2, 0, .26), 0]; this.stage.setInset({ l: tall ? -.99 : asp < 1.3 ? -.8 : -1, r: tall ? .99 : 1, t: top, b: -.985 }); this.eng.resize(W, H);
  },
  // ---------------------------------------------------------- the attract mode plays by itself
  demo(dt) { const w = this.world, L = this.game.live(); if (!L.length) { if ((this.demoT = (this.demoT || 0) + dt) > 1.4) { this.demoT = 0; w.kickbackLit = true; for (const d in w.drops) w.setDrop(d, true); w.serve(); } return; } for (const b of L) { if (w.inLane(b) && b.age > 1.2) w.plunge(66 + 10 * w.rnd()); this.game.unstick(b, dt); } this.bot.tick(); },
  /** the same robot can show a whole game with every rule and light show */
  robot() { const g = this.game, w = this.world, L = g.laneBall(), was = this.botWas ||= {}; if (g.canPlunge() && L.age > 1.6) g.plunge([.6, .42, .22][g.skill?.lane ?? 0]); if (g.sel && g.t - g.sel.t0 > 2.4) g.action(); this.bot.tick(); for (const s of ['L', 'R']) { if (w.btn[s] && !was[s]) g.flip(s); was[s] = w.btn[s]; } },
  // ---------------------------------------------------------- one frame
  frame(now) {
    const dt = Math.min(.05, Math.max(.001, (now - this.last) / 1000)); this.last = now; const g = this.game, st = this.stage, w = this.world, s = this.snd, still = this.held || (!$('sheet').hidden && this.playing); this.fpsN = (this.fpsN || 0) * .95 + dt * .05;
    if (!still) { const k = dt * st.timeScale(dt) * (this.set.pace === 'relaxed' ? .82 : 1); st.pull += (this.pull - st.pull) * (1 - Math.exp(-dt * 30)); if (g.phase === 'attract') this.demo(k); else if (this.auto) this.robot(); w.advance(k); g.tick(k); st.update(dt, g); st.balls(k); const L = []; for (const b of w.balls) if (b.layer !== 'captive' && b.layer !== 'held') { const v = b.layer === 'ramp' ? Math.abs(b.vs) : Math.hypot(b.vx, b.vy); if (v > 4 && b.z < .1) L.push({ v, x: b.wx3, k: b.layer === 'ramp' ? (b.wireRamp || b.ramp.id === 'deckExit' ? 'wire' : 'ramp') : 'roll' }); } s.roll(s.quiet ? [] : L, s.quiet ? 0 : clamp(Math.max(Math.abs(w.disc.w) / 9, st.liftOn > 0 ? .8 : 0))); s.setLead(g.phase === 'play' && g.moved ? clamp(.2 + g.p.hype / 9 + (g.x > 1 ? 1 : 0)) : 0); } else s.roll([], 0);
    st.camera(still ? 0 : dt, g, innerWidth / innerHeight); s.tick(); this.ui.tick(dt); this.lcdT = (this.lcdT || 0) + dt; const wideOn = !this.tall || g.phase === 'attract' || !!st.cine; if (this.lcdT > (this.tall && !wideOn ? .032 : .031)) { const e = this.lcdT; this.lcdT = 0; this.lcd.both = wideOn && this.tall; this.lcd.update(still ? 0 : e, g, { wide: wideOn, strip: this.tall && !$('hud').hidden }); if (wideOn) this.tWide.needsUpdate = true; this.tBill.needsUpdate = true; } this.eng.render(still ? 0 : dt); if (this.set.fps) $('fps').textContent = `${Math.round(1 / this.fpsN)} fps, ${this.level} ${Math.round((this.eng.scaleK || 1) * 100)}%`;
  },
  loop(now) { requestAnimationFrame(t => this.loop(t)); const gap = now - this.last; if (this.held && gap < 60) return; this.frame(now); if (this.tune && !this.held && !document.hidden && gap < 400) this.tune.tick(gap, this.game.phase !== 'play' || this.game.canPlunge()); },
};
app.boot().catch(e => { console.error(e); app.ui?.fail('The table could not be loaded. Check your connection and reload the page.'); });
