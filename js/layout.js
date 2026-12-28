// Rarible City - playfield layout. An original table.
// Units are inches. x runs left to right, y runs up the table from the player, z is height above the wood.
// Physics, the Blender model builder and the artwork all read this one file.

export const PF = { W: 20.25, L: 46, C: 9.475, PITCH: 6.5 * Math.PI / 180, DECK_Z: 4.3 };
export const BALL_R = 0.53125;
const C = PF.C;
export const mir = x => 2 * C - x;

const D = Math.PI / 180;
export function arc(cx, cy, r, a0, a1, n = 10) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (a0 + (a1 - a0) * i / n) * D;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

// ---------------------------------------------------------------- walls
// r = half thickness of a free-standing guide. layer: 'pf' main playfield, 'deck' the raised pool deck.
export const walls = [];
const W = (id, pts, mat = 'metal', r = 0, extra = {}) => walls.push({ id, pts, mat, r, layer: 'pf', h: 1.15, ...extra });

// Outer boundary
W('apronL', [[7.6, 6.1], [0.45, 11.6]], 'metal', 0, { kind: 'apron' });
W('apronR', [[mir(7.6), 6.1], [mir(0.45), 11.6]], 'metal', 0, { kind: 'apron' });
W('sideL', [[0.45, 11.6], [0.45, 18.9], [1.12, 20.12]], 'wood', 0, { kind: 'outer' });
W('dropBack', [[1.12, 20.12], [0.82, 20.36], [1.47, 24.72], [1.82, 24.78]], 'plastic', 0, { kind: 'outer' });
W('orbitOuter', [...arc(8.02, 29.12, 7.57, 215, 180, 14), [0.45, 40.5], ...arc(5.25, 40.5, 4.8, 180, 90, 16), ...arc(15.2, 40.5, 4.8, 90, 0, 16), [20.0, 5.6]], 'metal', 0, { kind: 'outer' });
W('shooterInner', [[18.6, 41.15], [18.6, 5.6]], 'wood', 0.1, { kind: 'rail' });
W('upFlipTop', [...arc(13.9, 26.9, 4.6, 0, -39, 12), [17.62, 23.75]], 'feed', 0, { kind: 'outer' });
W('upFlipBot', [[17.85, 22.95], [18.24, 21.25]], 'metal', 0, { kind: 'outer' });
W('mintBelow', [[18.24, 17.95], [18.5, 17.3]], 'metal', 0, { kind: 'outer' });

// Inlane guides
W('guideL', [[2.12, 17.95], [2.12, 13.6], [6.02, 11.21]], 'metal', 0.09, { kind: 'guide' });
W('guideR', [[mir(2.12), 17.95], [mir(2.12), 13.6], [mir(6.02), 11.21]], 'metal', 0.09, { kind: 'guide' });

// Orbit inner rail, wraps behind the whale and becomes the left side of the bumper nest
W('orbitInner', [[2.35, 29.15], [2.35, 40.5], ...arc(5.25, 40.95, 2.9, 180, 90, 12), [12.2, 42.95], [12.55, 42.6], [12.55, 40.9], [12.4, 37.6], [14.3, 35.4]], 'metal', 0.06, { kind: 'rail' });
W('nestFloor', [[14.3, 35.4], [16.05, 34.2], [16.05, 29.4]], 'metal', 0.06, { kind: 'rail' });

// Gallery scoop
W('scoopR', [[4.62, 28.5], [4.5, 31.9]], 'metal', 0.06, { kind: 'rampside' });
W('scoopBack', [[2.41, 31.9], [4.5, 31.9]], 'metal', 0.05, { kind: 'rail' });

// Causeway (left ramp) right side, lobby guard, Mint Hotel lobby
W('lobbyGuard', [[6.76, 28.5], [6.72, 30.4], [7.6, 31.17]], 'metal', 0.07, { kind: 'rail' });
W('lobbyBack', [[7.6, 31.17], [6.95, 32.2], [6.95, 34.1], [8.75, 34.1], [9.72, 32.95]], 'metal', 0.06, { kind: 'rail' });

// Whale mouth
W('whaleMouth', [[9.72, 32.95], [9.8, 34.8], [11.7, 34.8], [11.77, 32.85]], 'plastic', 0.06, { kind: 'rail' });
W('whaleCheekR', [[11.77, 32.8], [12.4, 32.4], [12.43, 28.5]], 'metal', 0.06, { kind: 'rail' });

// Skyway (right ramp) right side and Diamond captive lane
W('diamondL', [[14.57, 28.5], [14.66, 29.7], [14.66, 32.1]], 'metal', 0.06, { kind: 'rampside' });
W('diamondTop', [[14.66, 32.1], [16.05, 32.1]], 'metal', 0.05, { kind: 'rail' });

// N-F-T lane dividers
W('nft1', [[14.45, 43.0], [14.45, 41.0]], 'plastic', 0.12, { kind: 'divider' });
W('nft2', [[16.35, 43.0], [16.35, 41.0]], 'plastic', 0.12, { kind: 'divider' });

// Pool deck (raised)
const DK = { layer: 'deck', h: 0.8 };
W('deckOuter', [[8.3, 37.1], [8.3, 42.3], ...arc(5.8, 42.3, 2.5, 0, 90, 10), ...arc(3.1, 42.4, 2.4, 90, 180, 10), [0.7, 39.7], [2.85, 37.95], [2.85, 37.3]], 'plastic', 0, { ...DK, kind: 'deckwall' });
W('deckLane', [[6.95, 41.9], [6.95, 37.1]], 'plastic', 0.08, { ...DK, kind: 'deckrail' });
W('deckFeed', [[6.95, 40.35], [6.22, 39.52]], 'metal', 0.05, { ...DK, kind: 'deckrail' });

// ---------------------------------------------------------------- posts (rubbered)
export const posts = [
  { x: 2.12, y: 18.05, r: 0.17, mat: 'rubber' }, { x: mir(2.12), y: 18.05, r: 0.17, mat: 'rubber' },
  { x: 2.35, y: 29.1, r: 0.15, mat: 'rubber' }, { x: 4.62, y: 28.42, r: 0.15, mat: 'rubber' },
  { x: 6.76, y: 28.42, r: 0.15, mat: 'rubber' }, { x: 7.62, y: 31.14, r: 0.15, mat: 'rubber' },
  { x: 9.72, y: 32.88, r: 0.15, mat: 'rubber' }, { x: 11.77, y: 32.78, r: 0.15, mat: 'rubber' },
  { x: 12.43, y: 28.42, r: 0.15, mat: 'rubber' }, { x: 14.57, y: 28.42, r: 0.15, mat: 'rubber' },
  { x: 16.05, y: 29.35, r: 0.15, mat: 'rubber' },
  { x: 14.45, y: 43.05, r: 0.15, mat: 'rubber' }, { x: 16.35, y: 43.05, r: 0.15, mat: 'rubber' },
  { x: 14.45, y: 40.95, r: 0.15, mat: 'rubber' }, { x: 16.35, y: 40.95, r: 0.15, mat: 'rubber' },
  { x: 12.55, y: 40.85, r: 0.13, mat: 'rubber' },
  { x: 1.12, y: 20.1, r: 0.12, mat: 'rubber' }, { x: 1.7, y: 24.7, r: 0.14, mat: 'rubber' },
  { x: 2.85, y: 37.9, r: 0.14, mat: 'rubber', layer: 'deck' }, { x: 6.95, y: 41.95, r: 0.14, mat: 'rubber', layer: 'deck' },
];

// ---------------------------------------------------------------- moving parts
const REST = 27.5, UP = 27.5;
export const flippers = [
  { id: 'L', btn: 'L', x: C - 3.4, y: 10.6, len: 2.66, r0: 0.45, r1: 0.27, rest: -REST, up: UP, layer: 'pf' },
  { id: 'R', btn: 'R', x: C + 3.4, y: 10.6, len: 2.66, r0: 0.45, r1: 0.27, rest: 180 + REST, up: 180 - UP, layer: 'pf' },
  { id: 'U', btn: 'R', x: 17.5, y: 23.3, len: 2.35, r0: 0.42, r1: 0.24, rest: 180 + 42, up: 180 - 12, layer: 'pf' },
  { id: 'P', btn: 'L', x: 5.95, y: 39.0, len: 1.72, r0: 0.3, r1: 0.18, rest: 180 + 38, up: 180 - 24, layer: 'deck' },
];

export const slings = [
  { id: 'slingL', tri: [[3.95, 17.7], [3.95, 14.5], [6.5, 12.91]], r: 0.2, layer: 'pf' },
  { id: 'slingR', tri: [[mir(3.95), 17.7], [mir(3.95), 14.5], [mir(6.5), 12.91]], r: 0.2, layer: 'pf' },
];

export const bumpers = [
  // small bodies, and every gap (between them and to the walls) is wider than the ball, so nothing can wedge
  { id: 'bump1', x: 14.48, y: 38.2, r: 0.6 },
  { id: 'bump2', x: 16.72, y: 39.09, r: 0.6 },
  { id: 'bump3', x: 16.44, y: 36.48, r: 0.6 },
];

function bank(ids, p1, p2, len, extra) {
  const n = ids.length, out = [], dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L;
  for (let i = 0; i < n; i++) {
    const m = L * (i + 0.5) / n, a = m - len / 2, b = m + len / 2;
    out.push({ id: ids[i], a: [p1[0] + ux * a, p1[1] + uy * a], b: [p1[0] + ux * b, p1[1] + uy * b], layer: 'pf', ...extra });
  }
  return out;
}
// D-R-O-P: read bottom to top is P-O-R-D so that the word reads downwards from the top
export const drops = bank(['dropP', 'dropO', 'dropR', 'dropD'], [1.15, 20.2], [1.79, 24.62], 1.03, {});
export const standups = [
  ...bank(['mintT', 'mintN', 'mintI', 'mintM'], [18.24, 18.05], [18.24, 21.15], 0.7, {}),
  { id: 'bid', a: [6.86, 30.42], b: [7.47, 30.95], layer: 'pf' },
  { id: 'sunS', a: [0.97, 43.36], b: [0.8, 42.5], layer: 'deck' },
  { id: 'sunU', a: [2.3, 44.55], b: [1.62, 44.12], layer: 'deck' },
  { id: 'sunN', a: [4.8, 44.68], b: [3.9, 44.68], layer: 'deck' },
];

// one-way gate at the top of the shooter lane: opens for balls moving along n
export const gates = [
  { id: 'gate', a: [18.5, 41.3], b: [20.0, 42.2], n: [-0.5145, 0.8575], layer: 'pf' },
  { id: 'deckGate', a: [6.95, 42.0], b: [8.3, 43.1], n: [-0.6317, 0.7752], layer: 'deck' },
];
export const spinners = [
  { id: 'spinL', a: [0.45, 31.2], b: [2.29, 31.2], layer: 'pf' },
  { id: 'spinR', a: [16.11, 31.6], b: [18.5, 31.6], layer: 'pf' },
];

// rollover switches (a ball centre crossing the segment fires them)
export const rollovers = [
  { id: 'laneR1', a: [0.45, 15.6], b: [2.03, 15.6], layer: 'pf' },              // R - left outlane
  { id: 'laneA', a: [2.21, 15.6], b: [3.75, 15.6], layer: 'pf' },               // A - left inlane
  { id: 'laneR2', a: [mir(3.75), 15.6], b: [mir(2.21), 15.6], layer: 'pf' },    // R - right inlane
  { id: 'laneE', a: [mir(2.03), 15.6], b: [18.5, 15.6], layer: 'pf' },          // E - right outlane
  { id: 'nftN', a: [12.6, 42.0], b: [14.33, 42.0], layer: 'pf' },
  { id: 'nftF', a: [14.57, 42.0], b: [16.23, 42.0], layer: 'pf' },
  { id: 'nftT', a: [16.47, 41.95], b: [18.5, 41.4], layer: 'pf' },
  { id: 'orbL', a: [0.45, 34.0], b: [2.29, 34.0], layer: 'pf' },
  { id: 'orbTop', a: [9.0, 43.46], b: [9.0, 45.3], layer: 'pf' },
  { id: 'laneRt', a: [16.11, 33.6], b: [18.5, 33.6], layer: 'pf' },
  { id: 'shooter', a: [18.7, 8.4], b: [20.0, 8.4], layer: 'pf' },
];

// holes that catch the ball
export const holes = [
  { id: 'gallery', x: 3.42, y: 30.95, r: 0.62, layer: 'pf' },
  { id: 'lobby', x: 7.75, y: 33.15, r: 0.62, layer: 'pf' },
  { id: 'whale', x: 10.75, y: 33.95, r: 1.0, layer: 'pf' },
  { id: 'whirl', x: 5.55, y: 42.35, r: 0.5, layer: 'deck', maxV: 95 },
];
export const jaw = { id: 'jaw', a: [9.84, 32.66], b: [11.66, 32.7], layer: 'pf' };

export const turntable = { x: C, y: 20.6, r: 2.45 };
export const diamond = { x: 15.35, y0: 28.35, y1: 31.45 };
export const kickback = { x: 1.24, y: 12.9 };
export const plunger = { x: 19.35, y: 7.2 };
export const drainY = 6.7;

// ---------------------------------------------------------------- ramps
// Each ramp is a centre line with height and half width. type 'p' moulded ramp, 'w' wireform.
function smooth(pts, it = 2) {
  for (let k = 0; k < it; k++) {
    const o = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      o.push(a.map((v, j) => v * 0.75 + b[j] * 0.25), a.map((v, j) => v * 0.25 + b[j] * 0.75));
    }
    o.push(pts[pts.length - 1]);
    pts = o;
  }
  return pts;
}
function resample(pts, step) {
  const out = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    let a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    while (acc + d >= step) {
      const t = (step - acc) / d, p = a.map((v, j) => v + (b[j] - v) * t);
      out.push(p); a = p; d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); acc = 0;
    }
    acc += d;
  }
  const last = pts[pts.length - 1], q = out[out.length - 1];
  if (Math.hypot(last[0] - q[0], last[1] - q[1], last[2] - q[2]) > step * 0.3) out.push(last); else out[out.length - 1] = last;
  return out;
}
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

// Causeway: straight climb, U-turn left, wireform home to the left inlane
function causeway() {
  const p = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([lerp(5.69, 5.0, t), lerp(28.2, 34.9, t), 2.62 * (0.25 * t * t + 0.75 * ss(t) * 0.55 + 0.75 * t * 0.45)]); }
  arc(3.28, 34.9, 1.72, 0, 180, 12).slice(1).forEach(([x, y], i) => p.push([x, y, 2.62 - 0.3 * Math.sin(Math.PI / 2 * Math.min(1, (i + 1) / 7))]));   // always downhill past the crest
  p.push([1.56, 32, 2.18], [1.56, 28, 2.0], [1.56, 24.6, 1.82], [1.7, 22.4, 1.66], [2.3, 20.3, 1.45], [2.9, 18.8, 1.28], [3.02, 17.6, 1.12], [3.02, 16.7, 1.02]);
  return resample(smooth(p), 0.25);
}
// Skyway: longer climb, big right-hand loop over the bumpers, wireform home to the right inlane
function skyway() {
  const p = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; p.push([lerp(13.5, 13.0, t), lerp(28.2, 38.6, t), 3.3 * (0.2 * t * t + 0.8 * ss(t) * 0.5 + 0.8 * t * 0.5)]); }
  arc(15.25, 38.6, 2.25, 180, 0, 14).slice(1).forEach(([x, y], i) => p.push([x, y, 3.3 - 0.42 * Math.sin(Math.PI / 2 * Math.min(1, (i + 1) / 9))]));
  p.push([17.55, 34, 2.68], [17.58, 29, 2.42], [17.58, 25.4, 2.24], [17.4, 22.8, 2.02], [16.7, 20.6, 1.72], [16.05, 19.0, 1.4], [15.93, 17.7, 1.15], [15.93, 16.7, 1.02]);
  return resample(smooth(p), 0.25);
}
// Pool deck gutter: runs along the front edge of the deck and drops on to the Causeway wireform
function deckExit() {
  const p = [[6.5, 37.22, 4.28], [4.6, 37.16, 4.18], [2.9, 37.05, 4.05], [1.75, 36.9, 3.9], [1.42, 36.2, 3.55], [1.5, 35.2, 2.95], [1.56, 34.2, 2.42],
    [1.56, 32, 2.18], [1.56, 28, 2.0], [1.56, 24.6, 1.82], [1.7, 22.4, 1.66], [2.3, 20.3, 1.45], [2.9, 18.8, 1.28], [3.02, 17.6, 1.12], [3.02, 16.7, 1.02]];
  return resample(smooth(p), 0.25);
}
const cw = causeway(), sw = skyway(), dx = deckExit();
const firstIdx = (pts, f) => { for (let i = 0; i < pts.length; i++) if (f(pts[i], i)) return i; return pts.length - 1; };
export const ramps = [
  { id: 'causeway', entry: { a: [4.77, 28.2], b: [6.61, 28.2] }, pts: cw, hw: 0.92, hw1: 0.8, wireFrom: firstIdx(cw, (p, i) => i > 20 && p[0] < 1.7 && p[1] < 35), made: firstIdx(cw, (p, i) => i > 20 && p[1] > 35.9) },
  { id: 'skyway', entry: { a: [12.58, 28.2], b: [14.42, 28.2] }, pts: sw, hw: 0.92, hw1: 0.8, wireFrom: firstIdx(sw, (p, i) => i > 30 && p[1] > 39.2), made: firstIdx(sw, (p, i) => i > 30 && p[0] > 15) },
  { id: 'deckExit', entry: null, pts: dx, hw: 0.56, hw1: 0.56, wireFrom: firstIdx(dx, p => p[1] < 36.6), made: 1e9 },
];
export const lift = { x: 7.75, y: 33.15, z: PF.DECK_Z, out: [7.62, 37.4] };

// ---------------------------------------------------------------- playfield lights (inserts)
// shape: a = arrow, c = circle, r = rounded bar, t = triangle, d = small round LED
export const inserts = [];
const I = (id, shape, x, y, size, color, label = '', rot = 90, extra = {}) => inserts.push({ id, shape, x: +x.toFixed(3), y: +y.toFixed(3), size, color, label, rot, ...extra });
const along = (x0, y0, x1, y1, d) => { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l; return [x0 + ux * d, y0 + uy * d, Math.atan2(uy, ux) * 180 / Math.PI]; };
// name, line of the shot, distance of the arrow, distances of the circles behind it
const SHOTS = [
  ['orbit', [10.4, 10.2, 1.6, 28.8], 15.2, [13.8, 12.7], '#FF7A2F', 'SUNSET LOOP'],
  ['gallery', [10.3, 10.3, 3.42, 30.9], 17.2, [15.75], '#FAFF00', 'GALLERY'],
  ['causeway', [10.25, 10.35, 5.69, 28.2], 16.3, [14.5], '#FF2E93', 'CAUSEWAY'],
  ['lobby', [16.0, 22.6, 7.75, 33.15], 11.1, [], '#FAFF00', 'MINT HOTEL'],
  ['whale', [10.3, 10.3, 10.75, 32.7], 19.1, [], '#19F0FF', 'FEED MOBY'],
  ['skyway', [8.7, 10.35, 13.5, 28.2], 15.6, [14.15], '#19F0FF', 'SKYWAY'],
  ['diamond', [8.65, 10.3, 15.35, 27.3], 15.4, [13.95], '#B08CFF', 'DIAMOND'],
  ['right', [8.6, 10.25, 17.2, 29.0], 17.85, [16.55], '#FF2E93', 'FLAMINGOS'],
];
export const shotIds = SHOTS.map(s => s[0]);
// where each shot points at, and how far off (radians) the optional shot assist still helps
const TOL = { gallery: .085, causeway: .06, skyway: .06, lobby: .06, whale: .035, diamond: .035, orbit: .05, right: .05 };
export const aims = SHOTS.map(s => [s[1][2], s[1][3], TOL[s[0]]]);
export const shotNames = Object.fromEntries(SHOTS.map(s => [s[0], s[5]]));
for (const [id, ln, da, dc, col, name] of SHOTS) {
  let [x, y, a] = along(...ln, da); I('arrow_' + id, 'a', x, y, 0.62, '#ffffff', name, a, { shot: id });
  dc.forEach((d, i) => { [x, y, a] = along(...ln, d); I(`${id}_${i + 1}`, 'c', x, y, id === 'right' ? 0.34 : 0.4, col, ['x', 'xx'][i], a, { shot: id }); });
}
[0, 1, 2].forEach(i => I('lock' + (i + 1), 'c', 10.58 - 0.02 * i, 27.85 - 1.08 * i, 0.42, '#19F0FF', String(i + 1)));
const letters = (pre, tg, dx, dy, col, r) => tg.forEach(([k, ch], i) => { const t = [...drops, ...standups].find(q => q.id === pre + k); I(pre + k, 'c', (t.a[0] + t.b[0]) / 2 + dx, (t.a[1] + t.b[1]) / 2 + dy, r, col, ch); });
letters('drop', [['D', 'D'], ['R', 'R'], ['O', 'O'], ['P', 'P']], 0.98, -0.14, '#FAFF00', 0.38);
letters('mint', [['M', 'M'], ['I', 'I'], ['N', 'N'], ['T', 'T']], -0.95, 0, '#19E8D8', 0.33);
I('bid', 't', 7.78, 29.95, 0.42, '#FF2E93', '$', 128);
[['nftN', 13.46, 'N'], ['nftF', 15.4, 'F'], ['nftT', 17.4, 'T']].forEach(([k, x, ch]) => I(k, 'c', x, 41.2, 0.4, '#FAFF00', ch));
[['laneR1', 1.24, 'R'], ['laneA', 2.98, 'A'], ['laneR2', mir(2.98), 'R'], ['laneE', mir(1.24), 'E']].forEach(([k, x, ch]) => I(k, 'c', x, 14.35, 0.42, '#FAFF00', ch));
I('kick', 't', 1.24, 16.95, 0.42, '#FF2A2A', 'SAVE', 90);
I('extra', 'c', 3.42, 29.05, 0.36, '#FF2A2A', 'EB');
I('again', 'c', C, 7.95, 0.62, '#FF7A2F', 'SHOOT AGAIN');
export const RARITY = [['COMMON', '#E8ECFF'], ['UNCOMMON', '#3DFF8F'], ['RARE', '#2E8BFF'], ['EPIC', '#B14CFF'], ['LEGENDARY', '#FF8A1F'], ['1 OF 1', '#FAFF00']];
RARITY.forEach(([n, col], i) => { const a = (207 + i * 25.2) * D; I('rar' + i, 'c', C + 2.95 * Math.cos(a), 15.0 + 2.95 * Math.sin(a), 0.4, col, ['C', 'U', 'R', 'E', 'L', '1/1'][i]); });
export const CITIZENS = [
  { id: 'mingo', name: 'DJ MINGO', role: 'Club Vinyl', color: '#FF2E93' }, { id: 'gatsby', name: 'GATSBY GATOR', role: 'Art dealer', color: '#3DFF8F' },
  { id: 'iggy', name: 'IGGY', role: 'Street artist', color: '#8A5CFF' }, { id: 'bill', name: 'CAPTAIN BILL', role: 'Boat smuggler', color: '#19F0FF' },
  { id: 'faux', name: 'FAUX', role: 'Master forger', color: '#FF8A1F' }, { id: 'polly', name: 'POLLY PADDLES', role: 'Auctioneer', color: '#FF2A4F' },
];
CITIZENS.forEach((c, i) => { const a = (170 - i * 32) * D; I('cit_' + c.id, 'c', C + 3.35 * Math.cos(a), 20.6 + 3.35 * Math.sin(a), 0.6, '#ffffff', '', 90, { face: c.id }); });
for (let i = 0; i < 8; i++) { const a = 211 + i * 16.857; I('hype' + i, 'r', C + 3.2 * Math.cos(a * D), 20.6 + 3.2 * Math.sin(a * D), 0.36, i < 3 ? '#19F0FF' : i < 6 ? '#FF2E93' : '#FAFF00', '', a, {}); }
I('golden', 'c', 6.3, 17.0, 0.52, '#FF8A1F', 'GOLDEN HOUR'); I('sunrise', 'c', mir(6.3), 17.0, 0.52, '#FAFF00', 'SUNRISE');
I('x2', 'c', 8.55, 26.75, 0.42, '#3DFF8F', '2X'); I('x3', 'c', 8.35, 28.0, 0.42, '#FF2A2A', '3X');
for (let i = 0; i < 24; i++) { const a = (90 - i * 15) * D; I('led' + i, 'd', C + 2.62 * Math.cos(a), 20.6 + 2.62 * Math.sin(a), 0.085, '#ffffff'); }
[['sunS', 1.85, 42.65, 'S'], ['sunU', 2.55, 43.55, 'U'], ['sunN', 4.35, 43.75, 'N']].forEach(([k, x, y, ch]) => I(k, 'c', x, y, 0.34, '#FF9A2E', ch, 90, { layer: 'deck' }));

/** outline of an insert in playfield inches */
export function insertPoly(i) {
  const s = i.size, r = i.rot * D, c = Math.cos(r), n = Math.sin(r), out = [];
  const put = pts => pts.forEach(([u, v]) => out.push([i.x + u * c - v * n, i.y + u * n + v * c]));
  const round = (pts, rr, k = 4) => { const o = []; pts.forEach((b, j) => { const a = pts[(j + pts.length - 1) % pts.length], d = pts[(j + 1) % pts.length]; const la = Math.hypot(a[0] - b[0], a[1] - b[1]), ld = Math.hypot(d[0] - b[0], d[1] - b[1]); const p = [b[0] + (a[0] - b[0]) / la * rr, b[1] + (a[1] - b[1]) / la * rr], q = [b[0] + (d[0] - b[0]) / ld * rr, b[1] + (d[1] - b[1]) / ld * rr]; for (let t = 0; t <= k; t++) { const w = t / k; o.push([p[0] * (1 - w) ** 2 + b[0] * 2 * w * (1 - w) + q[0] * w * w, p[1] * (1 - w) ** 2 + b[1] * 2 * w * (1 - w) + q[1] * w * w]); } }); return o; };
  if (i.shape === 'a') put(round([[1.45 * s, 0], [-0.95 * s, 0.62 * s], [-0.95 * s, -0.62 * s]], 0.12));
  else if (i.shape === 't') put(round([[1.05 * s, 0], [-0.7 * s, 0.86 * s], [-0.7 * s, -0.86 * s]], 0.08));
  else if (i.shape === 'r') put(round([[0.42 * s, 1.05 * s], [-0.42 * s, 1.05 * s], [-0.42 * s, -1.05 * s], [0.42 * s, -1.05 * s]], 0.07));
  else { const k = i.shape === 'd' ? 12 : 36; for (let q = 0; q < k; q++) { const a = 2 * Math.PI * q / k; out.push([i.x + s * Math.cos(a), i.y + s * Math.sin(a)]); } }
  return out;
}
