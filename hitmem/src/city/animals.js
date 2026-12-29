// STREET ANIMALS. Pigeons, sparrows, starlings, gulls, crows, a hawk; cats, dogs, rats, squirrels. (Raccoons: game/visitors.js.)
// Every place in the city has hours of its own. For each of them the clock decides who is there, how many, and what happens (fauna/scenes.js),
// so everybody in a party meets the same animals. What an animal does because YOU come near is this player's own business, and it goes back afterwards.
import * as THREE from 'three';
import { AVE, BOUNDS, BUILDINGS, LANES, STREETS, crossZ, eastLine, groundY, isRoad, westLine } from '../layout.js';
import { rng } from '../kit.js';
import { walkGrid } from '../paths.js';
import { bird } from '../fauna/birds.js';
import { beast } from '../fauna/four.js';
import { Pen, wrap } from '../fauna/pen.js';
import { Herd, TAU } from '../fauna/rig.js';
import { CATS, DOGS, bully, flock, passing, pick, rats, roost, sky, squirrels } from '../fauna/scenes.js';
import { PERCHES, TREES } from './props.js';
import { TRASH } from './trash.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dist = Math.hypot, between = (r, a, b) => a + (b - a) * r();
/** far: metres at which it is still drawn. size: smallest and largest. fat: half its width, for getting past things. */
const KINDS = {
  pigeon: { of: bird, cap: 130, far: 75, size: [1.06, 1.26], fat: .09 }, sparrow: { of: bird, cap: 80, far: 42, size: [1.15, 1.35], fat: .05 }, starling: { of: bird, cap: 80, far: 60, size: [1.08, 1.24], fat: .07 }, gull: { of: bird, cap: 24, far: 130, size: [.95, 1.1], fat: .13 }, crow: { of: bird, cap: 20, far: 95, size: [.95, 1.1], fat: .12 }, hawk: { of: bird, cap: 3, far: 160, size: [1, 1.1], fat: .12 },
  cat: { of: beast, cap: 30, far: 60, size: [.94, 1.12], fat: .13 }, mutt: { of: beast, cap: 14, far: 85, size: [.92, 1.1], fat: .18 }, hound: { of: beast, cap: 12, far: 90, size: [.92, 1.08], fat: .19 }, terrier: { of: beast, cap: 14, far: 70, size: [.92, 1.12], fat: .15 }, rat: { of: beast, cap: 40, far: 36, size: [1.15, 1.5], fat: .05 }, squirrel: { of: beast, cap: 30, far: 48, size: [1.1, 1.3], fat: .06 },
};
const DOG = { mutt: 5, terrier: 3, hound: 2.4 }, HEAD = { 1: 24, 2: 20, 3: 14, 4: 7, 5: 7, 7: 9, 9: 10, 12: 6, 14: 3 }, FEW = { 1: 10, 2: 8, 3: 5, 4: 2, 5: 1.4, 7: .8 }, VOICE = new Set(['bark', 'howl', 'meow', 'hiss', 'call', 'coo', 'box']);
/** What may turn up where, and how often: the weights are the rarity. n: how many (weights again). */
const OPEN = { pigeons: 30, sparrows: 14, both: 9, starlings: 7, gulls: 6, bully: 4.5, crows: 3, hunt: 3.4, cats: 3, dogs: 5, none: 8 }, SMALL = { sparrows: 16, pigeons: 14, cats: 13, dogs: 4, crows: 1.6, none: 26 }, BIN = { rats: 30, cats: 11, sparrows: 7, pigeons: 5, dogs: 3, crows: 2, gulls: 1.6, none: 26 }, TREE = { squirrels: 34, sparrows: 11, cats: 2, none: 26 }, AIR = { pigeon: 9, gull: 9, starling: 5, crow: 2, hawk: 1.5, none: 14 }, WALK = { mutt: 9, cat: 5, pigeon: 2, rat: 1.2, none: 16 };

function laneGap(x, z) {
  let g = 9; for (const [, P, half] of LANES) for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); g = Math.min(g, dist(x - ax - dx * k, z - az - dz * k) - half); }
  for (const s of STREETS) for (const c of crossZ(s)) g = Math.min(g, Math.abs(z - c) - (x > AVE.x0 - 4 && x < AVE.x1 + 4 ? 1.6 : 1.1)); return g;
}
const HOUSES = Object.values(BUILDINGS).map((b) => { const p = b.poly; return { p, x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])), z0: Math.min(...p.map((q) => q[1])), z1: Math.max(...p.map((q) => q[1])) }; });
const indoors = (x, z) => { for (const h of HOUSES) { if (x < h.x0 || x > h.x1 || z < h.z0 || z > h.z1) continue; let on = false; for (let i = 0, j = h.p.length - 1; i < h.p.length; j = i++) { const a = h.p[i], b = h.p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } if (on) return true; } return false; };
/** No building between the two, with a metre to spare. */
const clearAir = (ax, az, bx, bz) => { const L = dist(bx - ax, bz - az), n = Math.ceil(L / 1.2), nx = (bz - az) / (L || 1), nz = -(bx - ax) / (L || 1); for (let i = 1; i < n; i++) { const k = i / n, w = 1.1 * Math.min(1, k * 6, (1 - k) * 6); for (const s of [-w, 0, w]) if (indoors(ax + (bx - ax) * k + nx * s, az + (bz - az) * k + nz * s)) return false; } return true; };
/** Everywhere in this city where animals can be. */
function places(grid) {
  const L = [], open = [], paved = (x, z, r) => { for (let i = 0; i < 6; i++) if (isRoad(x + Math.sin(i * TAU / 6) * r, z + Math.cos(i * TAU / 6) * r)) return false; return !isRoad(x, z); };
  for (let z = BOUNDS.zMin + 4; z < BOUNDS.zMax - 4; z += 1.5) for (let x = -64; x < 66; x += 1.5) { if (x > AVE.x0 && x < AVE.x1) continue; const g = laneGap(x, z); if (g < .15) continue; let R = 0; for (const q of [.55, .85, 1.2, 1.6, 2.1]) if (grid.free(x, z, q) && paved(x, z, q) && g > q * .5 - .2) R = q; else break; if (R) open.push([x, z, R, R * 2 + Math.min(g, 2) + (Math.abs(x) < 34 ? .6 : 0)]); }
  open.sort((a, b) => b[3] - a[3] || a[1] - b[1] || a[0] - b[0]); const got = []; for (const [x, z, R] of open) { if (R > 1.1 ? got.filter((o) => o[2] > 1.1).length > 34 : got.length > 62) continue; if (got.some((o) => dist(o[0] - x, o[1] - z) < (R > 1.1 ? 11 : 9))) continue; got.push([x, z, R]); L.push({ type: R > 1.1 ? 'open' : 'small', x, z, R }); }
  TRASH.forEach((s) => { const f = [...s.spots.stand, ...s.spots.eat, ...s.spots.rummage, ...s.spots.peek][0]; if (!f) return; let R = 0; for (const q of [.4, .6, .9, 1.2]) if (grid.free(f.x, f.z, q)) R = q; if (R) L.push({ type: 'bin', x: f.x, z: f.z, R: Math.max(.5, R), doors: TRASH.filter((o) => o.big && dist(o.x - f.x, o.z - f.z) < 5.5).map((o) => [o.x, o.z]) }); });
  for (const t of TREES) { const s = STREETS.reduce((a, b) => (Math.abs(b.z - t.z) < Math.abs(a.z - t.z) ? b : a)), k = Math.sign(t.z - s.z); let q = null; for (const o of [0, 1.1, -1.1, 1.8, -1.8]) if (!q && grid.free(t.x + o, t.z + k * 1.0, .75)) q = [t.x + o, t.z + k * 1.0]; if (q) L.push({ type: 'tree', x: q[0], z: q[1], R: .8, tree: t }); }
  for (const s of STREETS) for (const d of [-1, 1]) for (const c of crossZ(s)) { if (c > BOUNDS.zMax - 2 || c < BOUNDS.zMin + 2) continue; const ax = d * 17, bx = d * 74, p = grid.path(ax, c, bx, c, { r: .3, avenue: false, max: 2500 }); if (p) L.push({ type: 'walk', x: d * 42, z: c, R: 28, way: grid.round(p, .8), back: grid.round(p.slice().reverse(), .8) }); }
  for (const g of PERCHES) if (g.length) L.push({ type: 'perch', x: g[0][0], z: g[0][2], R: 2, spots: g });
  for (const z of [-185, -105, -30, 45, 120, 195]) { let a = -99, b = 99; for (let q = z - 45; q <= z + 45; q += 3) { for (let x = 0; x > -60; x -= .5) if (indoors(x, q)) { a = Math.max(a, x); break; } for (let x = 0; x < 60; x += .5) if (indoors(x, q)) { b = Math.min(b, x); break; } } L.push({ type: 'sky', x: (a + b) / 2, z, R: 40, wide: (b - a) / 2 - 2.5 }); }
  L.forEach((p, i) => { const r = rng(9001 + i * 37); p.i = i; p.P = Math.round(between(r, 95, 185)); p.off = r() * p.P; p.y = groundY(p.x, p.z) + .006; p.room = 0; for (const q of [1.6, 2.4, 3.2, 4, 5]) { let ok = true; for (let a = 0; a < 16; a++) if (indoors(p.x + Math.sin(a / 16 * TAU) * (q + .7), p.z + Math.cos(a / 16 * TAU) * (q + .7))) ok = false; if (!ok) break; p.room = q; } p.ways = []; if (p.type !== 'sky' && p.type !== 'walk') for (let a = 0; a < 24; a++) { const q = a / 24 * TAU; if (clearAir(p.x, p.z, p.x + Math.sin(q) * 26, p.z + Math.cos(q) * 26)) p.ways.push(q); } }); return L;
}

export class Animals {
  constructor(ctx) { this.ctx = ctx; this.herds = {}; this.groups = null; this.folk = []; this.near = []; this.t = 0; this.last = null; this.free = 1.2; this.px = 0; this.pz = 0; this.v = 0; this.still = 0; this.sound = null; this.box = new THREE.Frustum(); this.mat = new THREE.Matrix4(); this.ball = new THREE.Sphere(); this.o = {}; this.q = {}; this.P = {}; }
  species(k) { if (this.herds[k]) return this.herds[k]; const K = KINDS[k], M = K.of(k), herd = new Herd(this.ctx.scene, { name: k, model: M.model, baked: M.baked, coats: M.coats, cap: K.cap }); return this.herds[k] = { ...M, herd, K }; }
  animal(k, r, t, size = null, coat = null) {
    const M = this.species(k), s = size ?? between(r, ...M.K.size), [c0, n] = M.names[coat ?? pick(r, M.odds)], bird_ = M.K.of === bird; return { kind: k, M, bird: bird_, size: s, coat: c0 + Math.floor(r() * n), fat: M.K.fat, big: bird_ ? M.S.hip / .082 * s : s, nose: bird_ ? .16 * M.S.hip / .082 * s : (M.S.head[2] + M.S.nose) * s + .04, reach: .5, hx: 0, hz: 0, seed: r(), nerve: r(), pen: new Pen(k, M.baked.clips, s, r, t, 0, 0, 0, 0), priv: null, shown: false, seen: false, cool: 0, friend: 0, ox: 0, oz: 0, bx: 0, by: 0, bz: 0, blend: 0, x: 0, y: 0, z: 0, yaw: 0, clip: '', phase: 0, old: '', oldPhase: 0, fade: 0, pitch: 0, roll: 0, spin: 0, air: false, tree: null, say: 0 };
  }

  // ───────────── who is here now ─────────────
  plan(p, w) {
    const r = rng(p.i * 7919 + w * 104729 + 17), t0 = w * p.P - p.off, t1 = t0 + p.P, S = { r, x: p.x, z: p.z, y: p.y, R: p.R, room: p.room, wide: p.wide, yaw: r() * TAU, t0, t1, key: Math.floor(r() * 1000), lift: p.z < -90 && p.z > -128 ? 3.4 : 0, team: [], events: [], doors: p.doors, tree: p.tree, spots: p.spots, places: null, busy: null, grid: this.grid }, like = {};
    S.ok = (ax, az, bx, bz, fat) => this.grid.line(ax, az, bx, bz, fat + .04) && !isRoad(bx, bz); S.open = clearAir; S.far = (q, d) => { let a = p.ways.length ? p.ways[0] : q; for (const w of p.ways) if (Math.abs(wrap(w - q)) < Math.abs(wrap(a - q))) a = w; const m = Math.min(d, 26); return [p.x + Math.sin(a) * m, p.z + Math.cos(a) * m]; }; S.event = (t, x, z, R) => S.events.push({ t, x, z, R }); S.taste = (k) => ((k === 'scare' && p.room < 2.4) || (p.R < .8 && ['rush', 'file', 'tug', 'quarrel', 'beg', 'court'].includes(k)) ? 0 : like[k] ??= .3 + r() * 1.7);
    const add = (k, n, size, coat) => { for (let i = 0; i < n; i++) S.team.push(this.animal(k, r, t0, size, coat)); }, count = (W) => +pick(r, W);
    if (p.type === 'sky') { const k = pick(r, AIR); if (k === 'none') return S; add(k, k === 'hawk' ? 1 : k === 'gull' || k === 'crow' ? count({ 1: 4, 2: 3, 3: 2, 5: 1 }) : k === 'starling' ? 10 + Math.floor(r() * 24) : 3 + Math.floor(r() * 14)); sky(S); return S; }
    if (p.type === 'perch') { const n = Math.min(p.spots.length, count({ 0: 5, 1: 5, 2: 3.4, 3: 1.6 })); if (!n) return S; add(pick(r, { pigeon: 10, starling: 2, sparrow: 2, crow: .9, gull: p.spots[0][1] > 5 ? 1 : 0 }), n); S.places = this.perches.filter((q) => dist(q[0] - p.x, q[2] - p.z) < 44); S.busy = new Set(); roost(S); return S; }
    if (p.type === 'walk') { let k = pick(r, WALK); if (k === 'none') return S; const n = k === 'mutt' ? count({ 1: 6, 2: 3.4, 3: 1.4, 4: .7 }) : k === 'cat' ? count({ 1: 6, 2: 1.4 }) : k === 'rat' ? count({ 3: 2, 5: 1 }) : count({ 2: 1, 3: 2, 5: 1.4, 7: 1 }); if (k === 'mutt') for (let i = 0; i < n; i++) add(pick(r, DOG), 1); else { add(k, n); if (k === 'cat' && n === 1 && r() < .22) add('cat', 2 + Math.floor(r() * 3), between(r, .48, .56)); } S.way = r() < .5 ? p.way : p.back; passing(S); return S; }
    const what = pick(r, p.type === 'open' ? OPEN : p.type === 'small' ? SMALL : p.type === 'bin' ? BIN : TREE), room = Math.max(1, Math.round(p.R * p.R * 5));
    if (what === 'none') return S;
    if (what === 'squirrels') { add('squirrel', count({ 1: 5, 2: 5, 3: 2.4, 4: .8 })); squirrels(S); return S; }
    if (what === 'rats') { if (!p.doors.length) return S; add('rat', count({ 1: 5, 2: 4, 3: 3, 4: 1.4, 6: 1 })); rats(S); return S; }
    if (what === 'cats' || what === 'hunt') {
      const W = {}; for (const k in CATS) if (p.R >= (k === 'hunt' || k === 'duel' ? 1.1 : k === 'loner' ? .3 : .8)) W[k] = CATS[k].w; const k = what === 'hunt' && p.R >= 1.1 ? 'hunt' : pick(r, W), C = CATS[k], n = C.n[0] + Math.floor(r() * r() * (C.n[1] - C.n[0] + 1)); if (C.young) { add('cat', 1); add('cat', Math.max(2, n - 1), between(r, .46, .56)); } else add('cat', n); if (C.prey) { const b = r() < .55 ? 'sparrow' : r() < .8 ? 'pigeon' : 'starling'; add(b, count({ 1: 2, 2: 2, 3: 3, 5: 2, 7: 1 })); } C.f(S); return S;
    }
    if (what === 'dogs') { const W = {}; for (const k in DOGS) if (p.R >= (k === 'loner' ? .5 : k === 'howl' || k === 'pack' ? 1.2 : 1.5)) W[k] = DOGS[k].w; const k = pick(r, W), D = DOGS[k], n = D.n[0] + Math.floor(r() * r() * (D.n[1] - D.n[0] + 1)); for (let i = 0; i < n; i++) add(pick(r, DOG), 1); D.f(S); return S; }
    const fit = (n) => Math.min(n, room + 1); if (what === 'pigeons' || what === 'bully' || what === 'both') { add('pigeon', fit(count(HEAD))); if (r() < .12 && S.team.length > 1) add('pigeon', 1, null, 'white'); } if (what === 'sparrows' || what === 'both') add('sparrow', what === 'both' ? 1 + Math.floor(r() * 6) : fit(count(HEAD))); if (what === 'starlings') add('starling', fit(count(HEAD))); if (what === 'gulls') add('gull', fit(count(FEW)) > 4 ? 4 : fit(count(FEW))); if (what === 'crows') add('crow', count({ 1: 5, 2: 3, 3: 1.4 }));
    if (what === 'bully') { add(r() < .7 ? 'gull' : 'crow', 1); bully(S); } else flock(S); return S;
  }

  // ───────────── what you do to them ─────────────
  /** A track of its own from where it is now. */
  own(a, t) { const p = a.priv = new Pen(a.kind, a.M.baked.clips, a.size, Math.random, t, a.x - a.ox, a.y, a.z - a.oz, a.yaw + (a.tree ? 0 : a.spin)); if (a.tree) p.trunk = { tree: a.tree, a0: a.ta, a1: a.ta, y0: a.ty, y1: a.ty, s0: a.spin, s1: a.spin }; a.blend = 0; return p; }
  /** A free point about d metres away from (sx, sz). */
  away(a, sx, sz, d) { const b = Math.atan2(a.x - sx, a.z - sz) + (Math.random() - .5) * .7, s = Math.random() < .5 ? 1 : -1; for (const k of [1, .6, .35]) for (const o of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) { const x = a.x + Math.sin(b + o * s) * d * k, z = a.z + Math.cos(b + o * s) * d * k; if (!isRoad(x, z) && this.grid.line(a.x, a.z, x, z, a.fat + .04) && (Math.abs(o) < 1.6 || dist(x - sx, z - sz) > d * .5)) return [x, z]; } return null; }
  /** Frightened by something at (sx, sz). hard 0: moves over; 1: gets out of the way; 2: panic. */
  fright(g, a, sx, sz, hard, t, wait = 0) {
    if (!a.shown || a.air && hard < 2 || a.priv && a.priv.hard >= hard) return; const u = Math.random(); let p;
    if (a.bird) {
      if (a.air) return; p = this.own(a, t); p.hard = hard; if (wait > .02) p.stay('look', wait);
      if (hard < 1 || (hard < 2 && u < .3)) { const q = this.away(a, sx, sz, between(Math.random, .6, 1.5)); if (q && !g.p.spots) { if (u < .16 || (a.kind === 'gull' && u < .6)) p.fly(q[0], g.p.y, q[1], { h: .4 + u }); else p.go(q[0], q[1], a.kind === 'sparrow' ? 'hop' : 'run'); p.stay('look', between(Math.random, .6, 2)); return; } }
      if (hard < 2 && u < .55 && !g.p.spots) { const q = this.away(a, sx, sz, between(Math.random, 2, 4)); if (q) { p.fly(q[0], g.p.y, q[1], { h: .8 + u }); p.stay('look', between(Math.random, .8, 2.4)); return; } }
      if (g.p.room < 2.4) { const o = g.S.far(Math.atan2(a.x - sx, a.z - sz), 9); p.fly(a.x + (o[0] - g.p.x), Math.max(a.y, g.p.y + 3) + Math.random() * 2, a.z + (o[1] - g.p.z), { down: false, h: 0 }); p.up = true; this.noise('flutter', a); return; } const R = Math.min(g.p.room, 4.6) + Math.random() * .6, d = (a.i & 7) === 3 ? -1 : 1, b = Math.atan2(a.x - sx, a.z - sz), cx = g.p.x, cz = g.p.z, top = g.p.y + between(Math.random, 3.2, 6) + (g.p.z < -90 && g.p.z > -128 ? 3.4 : 0) + (hard > 1 ? 1.5 : 0); g.dir ??= d; p.fly(cx + Math.sin(b) * R, Math.max(top, a.y + 1), cz + Math.cos(b) * R, { down: false, h: 0, slow: 1.1 }).wheel(cx, cz, R, between(Math.random, .8, hard > 1 ? 3 : 2), g.dir * d); p.up = true; this.noise('flutter', a); return;
    }
    if (a.kind === 'rat' && g.S.doors?.length) { p = this.own(a, t); p.hard = hard; p.stay('freeze', wait + Math.random() * .3); let D = g.S.doors[0]; for (const q of g.S.doors) if (dist(q[0] - a.x, q[1] - a.z) < dist(D[0] - a.x, D[1] - a.z)) D = q; p.go(D[0], D[1], 'run').stay('freeze', between(Math.random, 3, 9)); a.under = p; return; }
    if (a.kind === 'squirrel' && g.S.tree) { const T = g.S.tree; p = this.own(a, t); p.hard = hard; const b = Math.atan2(T.x - sx, T.z - sz) + (Math.random() - .5) * .8; if (!p.trunk) { p.stay('freeze', wait + .15); const c = T.at(0), s = Math.atan2(a.x - c[0], a.z - c[1]); p.go(c[0] + Math.sin(s) * (c[2] + .3), c[1] + Math.cos(s) * (c[2] + .3), 'run').climb(T, 1.1, s + wrap(b - s) * .6); } p.climb(T, between(Math.random, 2, 3), b).stay('cling', between(Math.random, 1.5, 4)); a.up = true; return; }
    const D = this.away(a, sx, sz, hard > 1 ? between(Math.random, 6, 11) : hard ? between(Math.random, 2.6, 5.5) : between(Math.random, .7, 1.4)); if (!D) return; p = this.own(a, t); p.hard = hard; if (wait > .02) p.stay('look', wait); const cat = a.kind === 'cat'; if (hard === 1 && u < .35) p.look(sx, sz).stay(cat ? 'hiss' : 'bark', between(Math.random, .8, 1.8)); p.go(D[0], D[1], hard ? 'run' : 'trot').look(sx, sz); if (hard) p.stay(cat ? (u < .5 ? 'crouch' : 'sitLook') : u < .3 ? 'bark' : 'look', between(Math.random, 1.5, 4)); else p.stay('look', 1);
  }
  /** Something loud, or something that comes down on them. */
  bang(x, z, R = 70) { if (this.groups) for (const g of this.groups) for (const a of g.S ? g.S.team : []) { const d = dist(a.x - x, a.z - z); if (a.shown && d < R) this.fright(g, a, x, z, 2, this.t, .06 + d / 60 + Math.random() * .3); } }
  /** Its own track has come to an end: what now? */
  next(g, a, t) {
    const p = a.priv, q = this.q, P = this.P; a.air = p.aloft; const dp = dist(P.x - a.x, P.z - a.z); if (a.friend > t && dp < 16 && P.y < 3) return this.pal(g, a, t); a.friend = 0;
    const there = a.pen.at(t, q) && !(a.pen.gone && t > a.pen.t); if (a.bird) {
      if (!there) { if (a.y > 14) { a.priv = null; a.shown = false; return; } p.t = t; const o = g.S.far(a.nerve * TAU, 26); p.fly(o[0], g.p.y + 24, o[1], { down: false, h: 0, up: !a.air }); return; }
      let T = t + .8; for (let i = 0; i < 3; i++) { if (!a.pen.at(T, q)) break; T = t + dist(q.x - a.x, q.z - a.z, q.y - a.y) / (7.5) + (a.air ? .6 : 1); } const d = dist(q.x - a.x, q.z - a.z, q.y - a.y), scared = dist(q.x - P.x, q.z - P.z) < 2.6 + this.v && P.y < 3 && !q.air; p.t = t; p.hard = 0;
      if (a.air) { if (scared) { if (g.p.room < 2.4) { const o = g.S.far(Math.random() * TAU, 9); p.fly(o[0], g.p.y + 4, o[1], { up: false, down: false, h: 0 }); } else p.wheel(g.p.x, g.p.z, clamp(dist(a.x - g.p.x, a.z - g.p.z), 1.6, 5.4), .6, Math.sign(wrap(a.yaw - Math.atan2(a.x - g.p.x, a.z - g.p.z))) || 1); p.hard = 2; return; } if (q.air) { const o = {}; if (a.pen.at(t, o) && o.air && dist(o.x - a.x, o.z - a.z, o.y - a.y) < 2) return this.join(a, o); p.fly(q.x, q.y, q.z, { up: false, down: false, h: 0 }); return; } p.fly(q.x, q.y, q.z, { up: false }); a.landing = true; return; }
      if (d < .35 && a.pen.at(t, q) && !q.air && dist(q.x - a.x, q.z - a.z) < .5) return this.join(a, q); if (scared) { p.stay(Math.random() < .5 ? 'look' : 'stand', 1.2); return; } if (d > 2.2 || q.air || Math.abs(q.y - a.y) > .3) p.fly(q.x, q.y, q.z, { down: !q.air }); else if (this.grid.line(a.x, a.z, q.x, q.z, a.fat)) p.go(q.x, q.z, a.kind === 'sparrow' ? 'hop' : 'walk'); else p.fly(q.x, q.y, q.z, { h: 1 }); return;
    }
    p.t = t; p.hard = 0; if (a.tree) { if (dp < 4.5 && P.y < 3) { const b = Math.atan2(a.tree.x - P.x, a.tree.z - P.z); if (Math.abs(wrap(b - a.ta)) > .7) p.climb(a.tree, clamp(a.ty + (Math.random() - .5), 1.8, 3), b); p.stay('cling', between(Math.random, 1, 3)); p.hard = 1; } else p.climb(a.tree, 0, Math.atan2(a.x - a.tree.x, a.z - a.tree.z)); return; }
    if (!there || q.tree) { p.stay('look', 1.5); return; } let T = t; const c = a.kind === 'rat' || a.kind === 'squirrel' ? 'run' : 'walk', v = p.speed(c); for (let i = 0; i < 3; i++) { a.pen.at(T, q); T = t + dist(q.x - a.x, q.z - a.z) / v + .3; } if (q.tree) { p.stay('look', 1.5); return; } const d = dist(q.x - a.x, q.z - a.z); if (d < .3 && a.pen.at(t, q) && !q.tree && dist(q.x - a.x, q.z - a.z) < .45) return this.join(a, q); if (dist(q.x - P.x, q.z - P.z) < 2.4 && P.y < 3 && a.nerve < .7) { p.stay(p.has('sitLook') ? 'sitLook' : 'look', 2); return; }
    if (this.grid.line(a.x, a.z, q.x, q.z, a.fat)) p.go(q.x, q.z, c); else { const rt = this.grid.route(a.x, a.z, q.x, q.z, { r: .3 }); if (rt) p.way(rt, c); else p.go(q.x, q.z, c); }
  }
  join(a, q) { a.bx = a.x - a.ox - q.x; a.by = a.y - q.y; a.bz = a.z - a.oz - q.z; a.blend = 1; a.priv = null; a.up = false; a.landing = false; }
  /** A cat or a dog that has taken a liking to you: comes over, keeps you company, trots after you for a while. */
  pal(g, a, t) {
    const p = a.priv || this.own(a, t), P = this.P, dog = a.kind !== 'cat', d = dist(P.x - a.x, P.z - a.z), want = dog ? 1.15 : .62, u = Math.random(); p.t = t; p.hard = 0;
    if (d > want + .5) { const k = Math.min(1, (d - want) / d), x = a.x + (P.x - a.x) * k, z = a.z + (P.z - a.z) * k, c = d > 5 && dog ? 'run' : d > 2.4 || this.v > 1.2 ? 'trot' : 'walk'; if (isRoad(x, z) || !this.grid.line(a.x, a.z, x, z, a.fat)) { p.look(P.x, P.z).stay(dog ? (u < .4 ? 'bark' : 'sitLook') : 'sitLook', 1.6); a.friend -= 4; return; } const m = Math.min(1, 1.6 / Math.max(.1, d * k)); p.go(a.x + (x - a.x) * m, a.z + (z - a.z) * m, c); return; }
    p.look(P.x, P.z).stay(dog ? (u < .28 ? 'wag' : u < .5 ? 'sitWag' : u < .62 ? 'beg' : u < .74 ? 'playBow' : u < .82 ? 'spin' : u < .9 ? 'bark' : 'pant') : u < .3 ? 'rub' : u < .5 ? 'meow' : u < .75 ? 'sitLook' : u < .9 ? 'sit' : 'roll', between(Math.random, 1.4, 3.4));
  }
  noise(what, a) { if (!this.sound) return; const d = dist(a.x - this.P.x, a.z - this.P.z); if (d < 26) try { this.sound(what, a.kind, d, a.x, a.z, a.size); } catch { this.sound = null; } }

  /** You and the people round you, as far as this animal cares. */
  sense(g, a, t, dt) {
    const P = this.P, d = P.y < 3 ? dist(P.x - a.x, P.z - a.z) : 99, v = this.v; a.cool -= dt; if (a.air || a.under) return;
    if (d < 8 && a.cool <= 0) {
      const coming = v > .3 && ((a.x - this.px) * this.vx + (a.z - this.pz) * this.vz) > 0;
      if (a.bird) { const R = (a.kind === 'gull' ? 1 : a.kind === 'crow' ? 2.2 : a.kind === 'sparrow' ? 1.7 : 1.2) * (.8 + a.nerve * .5); if (a.y - g.p.y > 2) { /* up there nobody bothers them */ } else if (d < R * (v < .3 ? .55 : 1) + (coming ? v * .62 : 0)) { this.fright(g, a, P.x, P.z, v > 3.4 ? 2 : v > 1.5 || a.nerve > .8 ? 1 : 0, t, Math.max(0, d - 1) * .07 + Math.random() * .12); a.cool = .8; } }
      else if (a.kind === 'rat') { if (d < 2.6 + v * .8) { this.fright(g, a, P.x, P.z, 1, t); a.cool = 1; } } else if (a.kind === 'squirrel') { if (d < 2 + (coming ? v * .8 : 0)) { if (!a.priv || !a.up) this.fright(g, a, P.x, P.z, 1, t); a.cool = 1; } }
      else if (a.friend < t) {
        const cat = a.kind === 'cat', small = a.size < .7, shy = small ? 1 : cat ? .5 : .2, bold = cat ? .74 : .45; if (d < 1 + (coming ? v * .5 : 0) && v > 2.6) { this.fright(g, a, P.x, P.z, v > 4 ? 2 : 1, t); a.cool = 2; }
        else if (a.nerve < shy) { if (d < 1.9 + (coming ? v * .4 : 0)) { this.fright(g, a, P.x, P.z, 1, t); a.cool = 2; } } else if (a.nerve > bold) { if (d < (cat ? 5 : 7) && (this.still > 1.1 || (!cat && d < 4)) && Math.random() < dt * .9 && (a.met || 0) < t) { a.friend = t + between(Math.random, 14, 45); a.met = a.friend + between(Math.random, 25, 70); this.own(a, t); a.priv.hard = 0; this.pal(g, a, t); } } else if (d < .75 && !a.priv) { this.fright(g, a, P.x, P.z, 0, t); a.cool = 1.5; }
        else if (!cat && a.nerve < .32 && d < 3.4 && !a.priv && Math.random() < dt * .7) { const p = this.own(a, t); p.hard = 0; p.look(P.x, P.z).stay('bark', between(Math.random, 1.6, 4)); a.cool = 6; }
      }
    }
    // People walk where they walk; the animal makes room.
    let ox = 0, oz = 0; for (const f of this.near) { const dx = a.x - f.x, dz = a.z - f.z, q = dx * dx + dz * dz, R = a.fat + .42; if (q > .8) continue; const e = Math.sqrt(q) || .01; if (e < R + .25 && a.cool <= 0 && !a.priv && !a.moving && a.friend < t) { this.fright(g, a, f.x, f.z, a.bird && Math.random() < .3 ? 1 : 0, t); a.cool = 1.6; } if (e < R) { ox += dx / e * (R - e); oz += dz / e * (R - e); } }
    if (d < a.fat + .4 && !a.bird) { ox += (a.x - P.x) / (d || .01) * (a.fat + .4 - d); oz += (a.z - P.z) / (d || .01) * (a.fat + .4 - d); } if (a.tree) ox = oz = 0; const k = Math.min(1, dt * 7), nx = clamp(a.ox + (ox ? ox * k : -a.ox * Math.min(1, dt * 1.6)), -.6, .6), nz = clamp(a.oz + (oz ? oz * k : -a.oz * Math.min(1, dt * 1.6)), -.6, .6); if ((nx || nz) && (ox || oz) && !this.grid.free(a.x - a.ox + nx, a.z - a.oz + nz, a.fat * .6)) return; a.ox = nx; a.oz = nz;
  }

  // ───────────── every frame ─────────────
  start() { this.grid = walkGrid(this.ctx.collide); this.perches = PERCHES.flat(); this.groups = places(this.grid).map((p) => ({ p, w: null, S: null, last: 0, dir: null })); if (this.ctx.low) this.groups = this.groups.filter((g) => g.p.i % 3); }
  inView(x, y, z, r) { this.ball.center.set(x, y, z); this.ball.radius = r; return this.box.intersectsSphere(this.ball); }
  update(t, dt, camera) {
    if (!this.groups) this.start(); const c = camera.position, P = this.P, jump = dist(c.x - this.px, c.z - this.pz); P.x = c.x; P.y = c.y; P.z = c.z; if (jump > 6) this.free = .4; else if (dt > 0) { const k = Math.min(1, dt * 8); this.v += (Math.min(9, jump / dt) - this.v) * k; } this.vx = c.x - this.px; this.vz = c.z - this.pz; this.px = c.x; this.pz = c.z; this.still = this.v < .35 ? this.still + dt : 0; this.free -= dt; const was = this.t; this.t = t;
    this.near.length = 0; for (const f of this.folk) if (f && f.x !== undefined && !f.hide && Math.abs(f.x - c.x) < 32 && Math.abs(f.z - c.z) < 32) this.near.push(f);
    camera.updateMatrixWorld(); this.box.setFromProjectionMatrix(this.mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const k in this.herds) this.herds[k].herd.begin();
    for (const g of this.groups) {
      const p = g.p, D = dist(p.x - c.x, p.z - c.z) - p.R, lim = p.type === 'sky' ? 130 : 75; if (D > lim) { if (g.on) { g.on = false; g.S = null; g.w = null; } continue; } g.on = true;
      const w = Math.floor((t + p.off) / p.P); if (w !== g.w && !(g.S && g.S.team.some((a) => a.seen))) { g.w = w; g.S = this.plan(p, w); g.S.team.forEach((a, i) => { a.i = i; }); g.dir = null; }
      const S = g.S; for (const e of S.events) if (e.t > was && e.t <= t && t - was < 1) for (const h of this.groups) if (h !== g && h.S && dist(h.p.x - e.x, h.p.z - e.z) < e.R + 30) for (const a of h.S.team) { const d = dist(a.x - e.x, a.z - e.z); if (d < e.R && (a.bird || a.kind === 'squirrel' || a.kind === 'rat')) this.fright(h, a, e.x, e.z, 2, t, d / 26 + Math.random() * .3); }
      for (const a of S.team) this.one(g, a, t, dt, c);
    }
    for (const k in this.herds) this.herds[k].herd.end();
  }
  one(g, a, t, dt, c) {
    const o = this.o; if (a.priv && t >= a.priv.t) { this.next(g, a, t); if (a.under && a.under !== a.priv) a.under = null; if (a.priv && a.under === a.priv && t < a.priv.t) a.under = null; }
    const T = a.priv || a.pen; let on = T.at(t, o); if (T === a.pen && a.pen.gone && t > a.pen.t) on = false; if (!on) { a.seen = false; a.clip = ''; if (!a.pen.bird || t < a.pen.t0) a.shown = a.pen.gone || a.pen.hole || t < a.pen.t0; return; }
    let x = o.x, y = o.y, z = o.z; if (a.blend > 0) { a.blend = Math.max(0, a.blend - dt / .55); const b = a.blend * a.blend * (3 - 2 * a.blend); x += a.bx * b; y += a.by * b; z += a.bz * b; }
    a.x = x + a.ox; a.y = y; a.z = z + a.oz; a.yaw = a.clip && !o.tree ? a.yaw + clamp(wrap(o.yaw - a.yaw), -dt * 11, dt * 11) : o.yaw; a.pitch = o.pitch; a.roll = o.roll; a.spin = o.spin; a.air = o.air; a.moving = o.moving; a.tree = o.tree; a.ta = o.ta; a.ty = o.ty; const d = dist(a.x - c.x, a.z - c.z), far = d > a.M.K.far, see = !far && this.inView(a.x, a.y + .15, a.z, a.air ? .8 : .6);
    if (!a.shown) { if (see && this.free < 0 && !o.air && d < a.M.K.far * .86 && !a.pen.hole) { a.seen = false; return; } a.shown = true; a.clip = ''; }
    let hid = false; if (a.pen.hole && o.rest) for (const q of g.S.doors) if (dist(q[0] - x, q[1] - z) < .06) hid = true; a.seen = see && !hid; if (far || hid) { a.clip = ''; return; } if (d < 34 || a.friend) this.sense(g, a, t, dt); if (!see && d > 9) { a.clip = ''; return; }
    if (o.clip !== a.clip) { a.old = a.clip; a.oldPhase = a.phase; a.fade = a.old ? 1 : 0; a.clip = o.clip; if (VOICE.has(o.clip)) a.say = Math.random() * .4; } else if (a.fade > 0) { a.fade = Math.max(0, a.fade - dt / (a.bird ? .13 : .22)); const K = a.M.baked.clips[a.old]; if (K && !K.once) a.oldPhase += dt / K.dur; } a.phase = o.phase;
    if (d < 26 && VOICE.has(a.clip) && (a.say -= dt) < 0) { this.noise(a.clip, a); a.say = a.M.baked.clips[a.clip].dur * (.6 + Math.random() * (a.bird ? 3 : 1)); }
    a.s = a.size; a.clip2 = a.fade > 0 ? a.old : null; a.phase2 = a.oldPhase; a.mix = a.fade; a.M.herd.put(a, d);
  }
}

/** Called by streetlife.js. The rest of the game knows them as ctx.fauna: folk (people of this frame), bang(x, z), sound(what, kind, metres, x, z, size). */
export function animals(ctx) {
  const A = ctx.fauna = new Animals(ctx); for (const k in KINDS) A.species(k); let frames = 0;
  ctx.tick((t, dt, camera) => { if (frames < 2) { frames++; return; } A.update(t, dt, camera); }); // the city's one-off shadow map is drawn on the first frame
  return A;
}

