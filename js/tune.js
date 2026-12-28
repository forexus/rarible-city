// Picks the sharpest picture this computer can hold at 60 frames a second.
// It judges the middle frame time of a stretch, so a hiccup while something loads never costs sharpness.
export const STEPS = [['low', .72], ['low', 1], ['medium', .85], ['medium', 1], ['high', .85], ['high', 1], ['ultra', 1]];
const mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];

export class Tuner {
  /** set(level, scale) applies a step; top is the heaviest step it may try */
  constructor(level, top, set) { this.i = STEPS.findIndex(s => s[0] === level && s[1] === 1); this.top = Math.max(this.i, top); this.cap = this.top; this.capT = 0; this.set = set; this.hold = 0; this.from = null; this.trial = false; this.best = -1; this.rest(2.5); }
  rest(s) { this.wait = s; this.f = []; this.sum = 0; this.good = this.bad = 0; }
  go(i, trial = false) { this.i = i; this.trial = trial; this.rest(.7); this.set(...STEPS[i]); }
  /** ms since the last frame; quiet: a moment without a ball in play, when a short pause goes unnoticed */
  tick(ms, quiet) {
    const s = Math.min(ms, 250) / 1e3; if (this.capT > 0 && (this.capT -= s) <= 0) this.cap = this.top; if (this.wait > 0) { this.wait -= s; return; }
    this.f.push(ms); this.sum += s; if (this.sum < 1.2 || this.f.length < 9) return; const m = mid(this.f); this.f = []; this.sum = 0;
    if (this.hold) { if (m < this.hold * 1.12 && m > this.hold * .7) return; this.hold = 0; }
    if (m > 20.5) {
      this.good = 0; if (++this.bad < 2 && m < 34) return;
      if (this.trial) { this.cap = this.i - 1; this.capT = 240; this.from = null; this.go(this.i - 1); return; }
      this.from ||= { i: this.i, m };
      // a window in the background or a screen held at a lower rate gets no faster from a plainer picture, so give the sharpness back
      if (this.from.i - this.i >= 2 && m > this.from.m * .94) { const b = this.from; this.from = null; this.go(b.i); this.hold = b.m; return; }
      if (this.i > 0) this.go(Math.max(0, this.i - (m > 45 ? 2 : 1)));
    } else {
      this.bad = 0; this.from = null; if (m > 18.2) { this.good = 0; return; } if (++this.good >= 3) { this.trial = false; this.best = Math.max(this.best, this.i); }
      const back = Math.min(this.best, this.cap); if (this.i < back && this.good >= (quiet ? 2 : 4)) this.go(back); else if (this.good >= 4 && quiet && this.i < this.cap) this.go(this.i + 1, true);
    }
  }
}
