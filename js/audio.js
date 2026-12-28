// Sound: two sprites (effects and voices), looping music, rolling steel, voice ducking and a small room reverb.
const SR = 44100;
export class Sound {
  constructor() {
    this.vol = { master: .9, music: .8, sfx: .7, voice: 1 }; this.muted = false; this.raw = {}; this.buf = {}; this.loops = {}; this.cur = null; this.want = null; this.queue = []; this.talk = null; this.lead = 0; this.onLine = null; this.last = {}; this.hot = true;
  }
  /** fetch everything; decoding needs no click, so the first flip is already in sync */
  async load(base, prog, small) {
    this.base = base; this.small = small; const get = async f => { const r = await fetch(base + f); if (!r.ok) throw new Error('could not load ' + f); return r.arrayBuffer(); };
    this.man = await (await fetch(base + 'audio.json')).json(); const list = ['effects', 'voices', 'theme_base', 'theme_lead', 'rooftop_base']; let n = 0;
    await Promise.all(list.map(async f => { this.raw[f] = await get(f + '.mp3'); prog?.(++n / list.length); }));
    this.get = get; const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; this.dec = new O(2, 1, small ? 32000 : SR);
    for (const f of ['effects', 'voices', 'rooftop_base']) await this.decode(f);
    for (const k of ['effects', 'voices']) { const b = this.buf[k], d = b.getChannelData(0), lim = Math.round(.3 * b.sampleRate); let i = 0; while (i < lim && Math.abs(d[i]) < .25) i++; this['off_' + k] = i < lim ? i / b.sampleRate - this.man.mark : 0; }
    for (const k in this.man.fx) if (k.startsWith('L_')) this.loops[k] = this.loopBuf(k);
  }
  decode(f) { return this.buf[f] || (this.buf[f] = (async () => { const a = this.raw[f] || await this.get(f + '.mp3'); delete this.raw[f]; return this.buf[f] = await this.dec.decodeAudioData(a); })()); }
  // cut a loop out of the sprite and blend its ends so that it repeats without a tick
  loopBuf(k) { const b = this.buf.effects, sr = b.sampleRate, [o, l] = this.man.fx[k], a = Math.round((o + this.off_effects) * sr), L = Math.round(l * sr), x = b.getChannelData(0).subarray(a, a + L), F = Math.round(.12 * sr), n = L - F, y = new Float32Array(n); for (let i = 0; i < n; i++) { const w = i < F ? i / F : 1; y[i] = i < F ? x[i] * Math.sqrt(w) + x[n + i] * Math.sqrt(1 - w) : x[i]; } const q = this.dec.createBuffer(1, n, sr); q.copyToChannel(y, 0); return q; }
  /** from the first click or key */
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; let c; try { c = this.ctx = new A({ latencyHint: 'interactive' }); } catch { return; } c.resume?.().catch(() => {});
    const g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; }; const comp = c.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .16; this.out = c.createGain(); this.out.gain.value = .82; comp.connect(this.out); this.out.connect(c.destination);
    this.master = g(this.muted ? 0 : this.vol.master, comp); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = .4; this.boost = { music: 1.25, sfx: 1, voice: 1.05 }; this.musicV = g(this.vol.music * 1.25, this.master); this.lp.connect(this.musicV); this.duck = g(1, this.lp); this.sfx = g(this.vol.sfx, this.master); this.voice = g(this.vol.voice * 1.05, this.master);
    // the cabinet stands in a room: a short, bright reverb for everything mechanical
    const L = Math.round(.55 * c.sampleRate), ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < L; i++) { const t = i / c.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (.65 - .5 * t / .55); d[i] = lp * Math.exp(-t * 11) * (i < 90 ? 0 : 1); } for (const [t, a] of [[.007, .5], [.013, .35], [.021, .28], [.031, .2]]) d[Math.round((t + k * .0017) * c.sampleRate)] += a; }
    const cv = c.createConvolver(); cv.buffer = ir; this.wet = g(.2, cv); cv.connect(this.sfx); this.run = {};
    for (const [k, r] of [['L_roll', 1], ['L_wire', 1], ['L_ramp', 1], ['L_motor', 1]]) { const s = c.createBufferSource(); s.buffer = this.loops[k]; s.loop = true; const n = g(0, this.sfx), p = c.createStereoPanner ? c.createStereoPanner() : null; s.connect(p || n); p?.connect(n); s.start(); this.run[k] = { s, g: n, p, r }; }
    if (this.want) { const w = this.want; this.want = null; this.music(w[0], w[1]); }
    // the rest of the soundtrack is decoded while the player is busy
    if (!this.small) { let t = 900; for (const f of ['theme_base', 'theme_lead', 'club_base', 'drive_base', 'moby_base', 'pool_base', 'sunrise_base']) setTimeout(() => this.decode(f).catch?.(() => {}), t += 700); }
  }
  setVol(k, v) { this.vol[k] = v; if (!this.ctx) return; const t = this.ctx.currentTime, n = { master: this.master, music: this.musicV, sfx: this.sfx, voice: this.voice }[k]; n.gain.setTargetAtTime(k === 'master' && this.muted ? 0 : v * (this.boost[k] || 1), t, .03); }
  mute(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.vol.master, this.ctx.currentTime, .02); }
  /** o: g gain, r playback rate, p pan -1..1, d delay, w reverb send */
  fx(name, o = {}) {
    const c = this.ctx, e = this.man?.fx[name]; if (!c || !e || this.quiet || c.state !== 'running') return null; const now = performance.now(); if (now - (this.last[name] || 0) < (o.gap ?? 28)) return null; this.last[name] = now;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf.effects; s.playbackRate.value = o.r || 1; g.gain.value = o.g ?? 1; s.connect(g); let out = g; if (o.p && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.p)); g.connect(p); out = p; } out.connect(this.sfx); if (o.w !== 0) out.connect(this.wet);
    s.start(c.currentTime + (o.d || 0), e[0] + this.off_effects, e[1]); return s;
  }
  any(name, n, o) { return this.fx(name + (Math.random() * n | 0), { r: .96 + .08 * Math.random(), ...o }); }
  hold(d = .5, k = .4) { if (!this.ctx) return; const t = this.ctx.currentTime, g = this.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .02); g.setTargetAtTime(1, t + d, .25); } // music steps back
  /** say a line; a more important line interrupts */
  say(id, pri = 1, delay = 0) {
    const c = this.ctx, e = this.man?.vo[id]; if (!e) return; const txt = this.man.txt?.[id]; if (!c || c.state !== 'running') { this.onLine?.(id, txt, 2); return; } const t = c.currentTime;
    if (this.talk && this.talk.end > t + .12) { if (pri > this.talk.pri) { const o = this.talk; o.g.gain.setTargetAtTime(0, t, .02); try { o.s.stop(t + .1); } catch { /* already stopped */ } } else { if (pri >= 1 && this.queue.length < 2 && this.talk.end - t < 2.2) this.queue.push({ id, pri, until: t + 3.2 }); return; } }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf.voices; g.gain.value = 1; s.connect(g); g.connect(this.voice); const at = t + delay; s.start(at, e[0] + this.off_voices, e[1]); this.talk = { s, g, pri, end: at + e[1] }; this.hold(delay + e[1] - .25, .34); this.onLine?.(id, txt, e[1]);
  }
  /** cross-fade to another track. lead: volume of the melody layer */
  async music(name, o = {}) {
    if (!this.ctx) { this.want = [name, o]; return; } if (this.cur?.name === name) return; const tok = this.tok = (this.tok || 0) + 1, c = this.ctx, old = this.cur; this.cur = { name };
    const fade = (q, d) => { if (!q?.g) return; const t = c.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, d / 3); q.src.forEach(s => { try { s.stop(t + d * 1.6); } catch { /* already stopped */ } }); };
    if (!name) { fade(old, o.fade ?? .8); return; } const m = this.man.music[name]; let bufs; try { bufs = await Promise.all(m.stems.map(s => this.decode(`${name}_${s}`))); } catch { fade(old, .5); return; } if (tok !== this.tok) { fade(old, .3); return; }
    fade(old, o.fade ?? .5); const t = c.currentTime + .03, g = c.createGain(); g.gain.setValueAtTime(old?.g ? .0001 : .4, t); g.gain.exponentialRampToValueAtTime(1, t + (o.in ?? .18)); g.connect(this.duck); const src = [], st = {};
    m.stems.forEach((s, i) => { const b = c.createBufferSource(), q = c.createGain(); b.buffer = bufs[i]; b.loop = true; b.loopStart = m.pre; b.loopEnd = m.pre + m.len; q.gain.value = s === 'lead' ? this.lead : 1; b.connect(q); q.connect(g); b.start(t, m.pre); src.push(b); st[s] = q; }); this.cur = { name, g, src, st, t0: t, bpm: m.bpm, len: m.len };
  }
  setLead(v) { if (Math.abs(v - this.lead) < .01) return; this.lead = v; const q = this.cur?.st?.lead; if (q) q.gain.setTargetAtTime(v, this.ctx.currentTime, .4); }
  /** 0..1 position inside the current beat, for lights that dance */
  beat() { const q = this.cur; if (!q?.g || !this.ctx) return { b: 0, n: 0 }; const x = Math.max(0, this.ctx.currentTime - q.t0) * q.bpm / 60; return { b: x % 1, n: Math.floor(x) }; }
  muffle(f, d = .12) { if (this.ctx) this.lp.frequency.setTargetAtTime(f, this.ctx.currentTime, d); }
  /** the power-down groan of a tilt */
  powerDown() { const q = this.cur; if (!q?.src || !this.ctx) return; const t = this.ctx.currentTime; q.src.forEach(s => { s.playbackRate.setValueAtTime(1, t); s.playbackRate.linearRampToValueAtTime(.02, t + 1.5); }); q.g.gain.setTargetAtTime(0, t + 1.2, .15); q.src.forEach(s => { try { s.stop(t + 2); } catch { /* already stopped */ } }); this.cur = null; }
  /** rolling noise follows the balls. each: {v speed, k 'roll'|'ramp'|'wire', x} */
  roll(list, motor = 0) {
    if (!this.ctx || !this.run) return; const t = this.ctx.currentTime, a = { L_roll: [0, 0, 0], L_wire: [0, 0, 0], L_ramp: [0, 0, 0] }; for (const b of list) { const q = a['L_' + b.k], e = Math.min(1, b.v / 130); if (e > q[0]) q[2] = (b.x - 9.5) / 13; q[0] = Math.max(q[0], e); q[1] += e; }
    for (const k in a) { const [m, s, p] = a[k], n = this.run[k], v = k === 'L_roll' ? .2 * m ** 1.25 : k === 'L_wire' ? .3 * m ** .8 : .3 * m; n.g.gain.setTargetAtTime(Math.min(.4, v * (1 + .2 * Math.max(0, s - m))), t, .035); n.s.playbackRate.setTargetAtTime(.62 + .75 * m, t, .05); n.p?.pan.setTargetAtTime(Math.max(-.7, Math.min(.7, p)), t, .06); }
    this.run.L_motor.g.gain.setTargetAtTime(motor * .2, t, .08); this.run.L_motor.s.playbackRate.setTargetAtTime(.7 + .5 * motor, t, .2);
  }
  tick() { if (this.queue.length && this.ctx && (!this.talk || this.talk.end < this.ctx.currentTime)) { const q = this.queue.shift(); if (q.until > this.ctx.currentTime) this.say(q.id, q.pri); } }
  suspend(on) { if (!this.ctx) return; if (on) this.ctx.suspend?.(); else this.ctx.resume?.().catch(() => {}); }
}
