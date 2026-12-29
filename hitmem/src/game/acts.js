// STREET ACTS. What the fourteen street artists (artists.js) do out there, and with whom. Same rules as the scenes in happenings.js: everything follows from the
// seed, so all players of a party see the same show, and no seed gives the same show twice. Passers-by stop, react on the beat, are asked to join in, say yes, say no.
//   ACTS[type] = { at, stars: [kinds that must exist], make(S, p) }   run by happenings.js in a programme of their own
//   ACT_PROPS[name] = (b) => geometry
import * as THREE from 'three';
import { PAL } from '../style.js';
import { mix } from '../kit.js';

const PI = Math.PI, TAU = PI * 2, H = PI / 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, frac = (x) => x - Math.floor(x);
const loop = (rx, rz, n, at) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return at(Math.cos(a) * rx, Math.sin(a) * rz); });

// ═════════════════════════════════════════════ THINGS THEY BRING ═════════════════════════════════════════════
const wing = (b, s, white) => { // half a pair, root at the origin, reaching out along x
  const rows = [[0, .050, .012], [.05, .062, .010], [.11, .060, .007], [.17, .044, .005], [.225, .020, .003], [.245, .006, .002]].map(([x, w, t]) => loop(1, 1, 10, (c, d) => [s * x, d * t + .02 * Math.sin(x * 9), c * w - x * .22])); if (s < 0) for (const r of rows) r.reverse(); b.paint(white, { k: .96 }); b.loft(rows);
};
const bird = (b, coat, neck, belly) => { // facing +z, feet at y = 0
  const S = [[-.150, .052, .004, .022], [-.105, .054, .014, .030], [-.055, .066, .034, .038], [0, .076, .044, .046], [.045, .088, .042, .046], [.080, .112, .031, .034], [.098, .140, .023, .025], [.112, .160, .022, .023], [.128, .166, .016, .017], [.137, .166, .004, .005]];
  b.paint(coat); b.loft(S.map(([z, y, rx, ry]) => loop(rx, ry, 12, (c, d) => [-c, y + d, z])), { colorAt: (i, j) => (i >= 4 && i <= 6 ? neck : i < 4 && j > 6 && j < 11 ? belly : null) });
  b.paint(PAL.soot); b.at({ y: .163, z: .137, rx: H }, () => b.lathe([[.006, 0], [.004, .012], [.0008, .022]], 6)); b.paint(PAL.ink, { gloss: .5 }); for (const s of [-1, 1]) b.ball({ r: .0045, x: s * .017, y: .170, z: .122, seg: 6, rows: 4 }); b.paint(mix(PAL.red, PAL.cream, .35)); for (const s of [-1, 1]) b.tube([[s * .016, .040, -.004], [s * .018, .014, .004], [s * .018, .004, .010], [s * .019, .004, .026]], .0035, 5);
};
const folded = (b, col) => { b.paint(col); for (const s of [-1, 1]) b.loft([[-.150, .010, .012], [-.09, .026, .030], [-.02, .040, .036], [.04, .038, .030], [.062, .022, .016]].map(([z, x, r]) => loop(.010, r, 8, (c, d) => [s * (x + .008) + (s > 0 ? -c : -c), .080 + d, z]))); };
export const ACT_PROPS = {
  /** The key of a clockwork, stuck in the back: it turns about z, the shaft points forward. */
  key(b) { const G = { gloss: .55 }; b.paint(mix(PAL.ochre, PAL.cab, .3), G); b.at({ rx: H }, () => { b.cyl({ r: .013, h: .15, y: .01, seg: 10, ch: .002 }); b.cyl({ r: .026, h: .018, y: .055, seg: 14, ch: .004 }); }); for (const s of [-1, 1]) b.tube(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU; return [s * (.075 - .062 * Math.cos(a)), .055 * Math.sin(a), -.115]; }), .012, 8); },
  baton(b) { b.paint(PAL.white, { gloss: .3 }); b.tube([[0, .02, 0], [0, -.16, .012], [0, -.33, .02]], (k) => .0052 - .0026 * k, 6); b.paint(mix(PAL.umber, PAL.rust, .4), { gloss: .35 }); b.lathe([[.002, .052], [.009, .046], [.012, .030], [.006, .008], [.004, 0]], 10); },
  wand(b) { b.paint(PAL.ink, { gloss: .5 }); b.at({ rx: .06 }, () => { b.cyl({ r: .008, h: .30, y: -.17, seg: 10, ch: .001 }); b.paint(PAL.white, { gloss: .4 }); b.cyl({ r: .0086, h: .045, y: -.30, seg: 10, ch: .001 }); }); },
  /** Upside down on a small table, waiting. */
  topper(b) { b.paint(PAL.ink, { gloss: .25 }); b.lathe([[.002, 0], [.090, 0], [.094, .010], [.088, .130], [.092, .165], [.145, .172], [.150, .180], [.143, .184], [.090, .178], [.082, .130], [.086, .014], [.002, .012]], 24); b.paint(mix(PAL.red, PAL.oxblood, .3)); b.lathe([[.0935, .125], [.0955, .130], [.0955, .160], [.0935, .164]], 24); },
  smalltable(b) { b.paint(PAL.ink, { gloss: .2 }); b.at({}, () => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.tube([[Math.cos(a) * .20, .006, Math.sin(a) * .20], [Math.cos(a) * .03, .34, Math.sin(a) * .03], [Math.cos(a) * .02, .78, Math.sin(a) * .02]], .010, 6); } }); b.paint(mix(PAL.oxblood, PAL.red, .25)); b.loft([[.50, .235], [.62, .226], [.74, .218], [.785, .212], [.800, .200], [.802, .002]].map(([y, r], i) => loop(1, 1, 28, (c, s) => { const a = Math.atan2(s, c), q = r + (i < 3 ? .016 * (3 - i) / 3 * Math.cos(9 * a) : 0); return [c * q, y - (i === 0 ? .02 * Math.cos(4.5 * a) ** 2 : 0), s * q]; }).reverse())); b.paint(mix(PAL.ochre, PAL.cab, .4)); b.lathe([[.2155, .738], [.2195, .742], [.2175, .758], [.214, .762]], 28); },
  /** One metre of cloth along z, to be stretched between two hands. */
  ribbon(b) { b.paint(PAL.white); const R = []; for (let i = 0; i <= 14; i++) { const u = i / 14, w = .030 * (.35 + .65 * Math.sin(PI * clamp(.08 + u * .84))), s = -.10 * Math.sin(PI * u); R.push([[-w, s + .006 * Math.sin(u * 17), u], [0, s + .012, u], [w, s - .006 * Math.sin(u * 13), u], [0, s - .004, u]]); } b.loft(R); },
  /** What hangs out of a hand. */
  hanging(b) { b.paint(PAL.white); const R = []; for (let i = 0; i <= 10; i++) { const u = i / 10, w = .034 * (.4 + .6 * Math.sin(PI * clamp(.10 + u * .80))), x = .012 * Math.sin(u * 7); R.push([[x + w, -u * .5, .010 * Math.sin(u * 9)], [x, -u * .5, .012], [x - w, -u * .5, -.010 * Math.sin(u * 8)], [x, -u * .5, -.008]]); } b.loft(R); },
  dove(b) { bird(b, PAL.white, PAL.white, PAL.cream); }, dovewingL(b) { wing(b, 1, PAL.white); }, dovewingR(b) { wing(b, -1, PAL.white); },
  pigeon(b) { const g = mix(PAL.steel, PAL.slate, .35); bird(b, g, mix(PAL.copper, PAL.navy, .45), mix(g, PAL.bone, .3)); folded(b, mix(g, PAL.bone, .22)); }, pigeonfly(b) { const g = mix(PAL.steel, PAL.slate, .35); bird(b, g, mix(PAL.copper, PAL.navy, .45), mix(g, PAL.bone, .3)); },
  pigeonwingL(b) { wing(b, 1, mix(PAL.steel, PAL.slate, .25)); }, pigeonwingR(b) { wing(b, -1, mix(PAL.steel, PAL.slate, .25)); },
  /** One end of a concertina, its handle on the outside (+x is outside for the left hand). */
  boxend(b) { const o = loop(.082, .082, 6, (c, s) => [c, s]); b.paint(mix(PAL.umber, PAL.rust, .5), { gloss: .4 }); b.loft([[-.045, .92], [-.040, 1], [-.012, 1], [-.007, .92]].map(([x, k]) => o.map(([y, z]) => [x, y * k, z * k]))); b.paint(mix(PAL.ochre, PAL.cab, .3), { gloss: .5 }); b.loft([[-.007, .55], [-.004, .55], [-.003, .02]].map(([x, k]) => o.map(([y, z]) => [x, y * k, z * k]))); },
  /** Folds along z from 0 to 1. */
  bellows(b) { const n = 14, R = []; for (let i = 0; i <= n; i++) R.push(loop(1, 1, 6, (c, s) => { const r = i % 2 ? .078 : .056; return [c * r, s * r, i / n]; }).reverse()); b.paint(mix(PAL.red, PAL.oxblood, .3)); b.loft(R, { flat: true, colorAt: (i) => (i % 4 === 1 ? mix(PAL.ochre, PAL.cab, .4) : null) }); },
  /** Two sticks and a loop of string between them would be too fine to see: one hoop on a long handle. */
  hoop(b) { b.paint(mix(PAL.red, PAL.cream, .2), { gloss: .3 }); b.tube([[0, .05, 0], [0, -.26, .02], [0, -.46, .03]], .011, 8); b.paint(PAL.cab, { gloss: .3 }); b.tube(Array.from({ length: 23 }, (_, i) => { const a = i / 22 * TAU - H; return [Math.cos(a) * .150, -.610 - Math.sin(a) * .150, .036]; }), .010, 7); },
  notebook(b) { b.paint(PAL.ink, { gloss: .2 }); b.at({ rx: .1 }, () => { b.box({ w: .115, h: .165, d: .012, y: .035, ch: .003 }); b.paint(PAL.cream); b.box({ w: .105, h: .152, d: .004, y: .035, z: .0085, ch: .001 }); b.paint(PAL.steel); for (let i = 0; i < 5; i++) b.box({ w: .075 - (i % 3) * .012, h: .003, d: .0006, x: -.008, y: .085 - i * .022, z: .011 }); }); },
  pencil(b) { b.paint(PAL.cab, { gloss: .3 }); b.tube([[0, .06, -.02], [0, -.06, .02]], .0045, 6); b.paint(PAL.ink); b.tube([[0, -.06, .02], [0, -.075, .025]], (k) => .004 * (1 - .8 * k), 6); },
  plinth(b) { b.paint(mix(PAL.umber, PAL.ochre, .30), { gloss: .25 }); b.lathe([[.29, 0], [.30, .012], [.30, .05], [.275, .065], [.262, .23], [.285, .25], [.29, .262], [.29, .288], [.28, .300], [.002, .300]], 26); },
  coin(b) { b.paint(mix(PAL.ochre, PAL.cab, .4), { gloss: .7 }); b.cyl({ r: .013, h: .003, seg: 12 }); },
  flower(b) { b.paint(PAL.bottle, { k: 1.3 }); b.tube([[0, -.10, 0], [.006, .04, 0], [0, .17, .01]], .0035, 5); b.at({ y: .06, rz: -.8 }, () => b.loft([[0, .002], [.03, .012], [.06, .010], [.08, .001]].map(([y, r]) => loop(r, .0015, 8, (c, s) => [c, y, s]).reverse()))); b.paint(PAL.white); b.at({ y: .175, z: .01 }, () => { for (let i = 0; i < 8; i++) b.at({ ry: i / 8 * TAU, rz: .25 }, () => b.loft([[.008, .004], [.022, .011], [.036, .009], [.044, .001]].map(([x, r]) => loop(.0022, r, 7, (c, s) => [x, c, s])))); b.paint(PAL.cab); b.ball({ r: .011, y: .003, sy: .6, seg: 10, rows: 6 }); }); },
  crumbbag(b) { b.paint(mix(PAL.camel, PAL.cream, .2)); b.loft([[-.15, .040, .026], [-.145, .046, .030], [-.05, .048, .034], [.01, .040, .030], [.022, .044, .034]].map(([y, rx, rz]) => loop(rx, rz, 14, (c, s) => [c, y, s]).reverse()), { capEnd: false }); },
};
export const ACT_TINTED = ['ribbon', 'hanging', 'flower'];

// ═════════════════════════════════════════════ PEOPLE WHO WATCH, PEOPLE WHO JOIN ═════════════════════════════════════════════
const has = (a, c) => !!a.K.clips[c];
/** One gesture from start to end, or a loop for `sec` seconds. */
const act = (a, clip, sec, o) => a.do(clip, a.K.clips[clip] && !a.K.clips[clip].once ? sec : null, o);
const shuffled = (S, L) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(S.rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const REACT = {
  wow: ['a_wow', 'applaud', 'h_clap', 'a_wow'], laugh: ['laugh', 'a_giggle', 'laugh', 'h_clap'], clap: ['applaud', 'h_clap', 'h_clap', 'waveBig'], tense: ['a_peek', 'h_wring', 'look2', 'foldArms'], jump: ['startle', 'jumpBack', 'startle2', 'a_wow'], aww: ['a_blush', 'h_clap', 'laugh'], sour: ['shrug', 'a_huff', 'foldArms', 'a_noThanks'], up: ['lookUp', 'point', 'film', 'a_pop'],
};
const IDLE = ['look', 'film', 'look2', 'listen', 'nodAlong', 'foldArms', 'look3', 'photo', 'whisper', 'stand3', 'cupSip'], MUSIC = ['dance', 'groove', 'nodAlong', 'dance2', 'film', 'dance3', 'h_clap', 'a_airGuitar', 'a_airDrum', 'look'];
/** Watch until U, each in their own way. */
function watch(S, a, U, face, list = IDLE, back = false) {
  for (let i = 0; i < 40 && U - a.cur.u > .05; i++) {
    const left = U - a.cur.u; let c = S.one(list); if (c === 'cupSip' || !has(a, c)) c = 'look'; if (back && S.chance(.35)) c = 'a_peek'; const C = a.K.clips[c];
    if (C?.once) { if (C.dur < left - .4) a.do(c, null, { face }); else a.do('look', Math.min(left, 2), { face }); } else a.do(c, left < 4.5 ? left : S.R(2.6, 5.2), { face });
  } return a;
}
/**
 * A ring of onlookers: they come one after another, some leave early, the short ones behind stand on tiptoe. hits: [[u, kind]], what they all react to, each a little
 * later than the next.
 */
function ring(S, p, n, u0, u1, hits = [], { r = 2.75, arc = 2.3, face = null, list = IDLE, late = 12, stay = .72, center = [0, 0], open = S.R(-.15, .15) } = {}) {
  if (S.site.tight) { r = Math.min(r, 1.95); arc = 2.9; n = Math.min(n, 5); } const gap = S.site.tight ? .70 : .24, per = Math.max(2, Math.floor(arc * r / .82)), slots = []; for (let k = 0; k < 2; k++) for (let i = 0; i <= per - k; i++) { const th = (per - k ? i / (per - k) - .5 : 0) * arc * (k ? .92 : 1); if (Math.abs(th - open) < gap) continue; const at = p(center[0] + Math.sin(th) * (r + k * .95), center[1] + Math.cos(th) * (r + k * .95)); if (S.H.ground.free(at[0], at[1])) slots.push([th, r + k * .95, k]); } // a gap to see through
  const near = shuffled(S, slots.filter((s) => !s[2])), far = shuffled(S, slots.filter((s) => s[2])), order = [...near, ...far], out = [], H0 = hits.slice().sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < n && i < order.length; i++) {
    const a = S.who(), [th, q, row] = order[i], U = u0 + (i ? S.R(0, late) : 0), end = S.chance(stay) ? u1 + S.R(.4, 4) : S.R(Math.min(U + 12, u1), u1), at = p(center[0] + Math.sin(th) * (q + S.R(-.08, .12)), center[1] + Math.cos(th) * (q + S.R(-.08, .12))), f = face || p(center[0], center[1]);
    try { a.enter(U, at); } catch { S.cast.pop(); continue; } a.slot = at; a.row = row;
    for (const [u, kind] of H0) { if (u < a.cur.u + .1 || u > end - 1) continue; const w = u + S.R(.05, .55); watch(S, a, w, f, list, !!row); const c = S.one(REACT[kind]), C = a.K.clips[c]; if (C) a.do(c, C.once ? Math.min(C.dur, 3.4) : S.R(1.8, 3), { face: f }); }
    watch(S, a, end, f, list, !!row); a.leave(); out.push(a);
  } return out;
}
/** Somebody out of the crowd is asked. They look round for someone else it could be, and then they do, or do not. Returns true when they come along; they stand at `at` then. */
function ask(S, star, v, u, at, face, yes = S.chance(.78)) {
  v.until(u + .5, 'look', { face: star }); v.do('a_whoMe', null, { face: star }); if (!yes) { act(v, S.one(['a_noThanks', 'a_shrink', 'shrug']), 2.4, { face: star }); return false; }
  if (S.chance(.35)) act(v, S.one(['a_blush', 'laugh']), 2, { face: star }); v.to(at, { v: 1.15 }); v.do('stand', .4, { face }); return true;
}
/** Down with a small thing: coin, flower. It flies from hand to where it lands. */
function toss(S, a, to, face, type = 'coin', tint = null) { const t = S.prop(type, tint), u = a.cur.u; t.key(u, S.hold(a, 'r')); a.do('a_toss', null, { face }); t.key(u + .95, S.put(to, { y: .012, ry: S.R(0, 6) }), { blend: .55, arc: .35, spin: 2 }); return u + 1.5; }
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = new THREE.Vector3(1, 1, 1);
const after = (pose, f) => { const g = (u, M) => { if (!pose(u, M)) return false; f(u, M); return true; }; if (pose.hand === 'chest') pose.spare = true; else { g.who = pose.who; g.hand = pose.hand; } return g; };
const spun = (pose, angle) => after(pose, (u, M) => M.multiply(M2.makeRotationZ(angle(u))));
/** A bird: at(u, M) places the body, flap(u) 0..1 how hard the wings work. closed: a body with folded wings for when it sits. */
function flyer(S, kind, at, flap, u0, off, sit = null) {
  const beat = S.R(0, 6), body = (u, M) => at(u, M), w = (s) => (u, M) => { if (!at(u, M)) return false; const k = flap(u); if (k < .05) return false; M.multiply(M2.makeTranslation(s * .022, .100, .012)); M.multiply(M2.makeRotationZ(s * (.15 + .95 * k * Math.sin(u * 38 + beat)))); return true; };
  const flying = sit ? (u, M) => (flap(u) >= .05 ? body(u, M) : false) : body; S.prop(sit ? kind + 'fly' : kind).key(u0, flying).hide(off); if (sit) S.prop(kind).key(u0, (u, M) => (flap(u) < .05 ? body(u, M) : false)).hide(off);
  S.prop(kind + 'wingL').key(u0, w(1)).hide(off); S.prop(kind + 'wingR').key(u0, w(-1)).hide(off);
}
const place = (M, x, y, z, yaw, rx = 0, rz = 0) => M.compose(V1.set(x, y, z), Q1.setFromEuler(E1.set(rx, yaw, rz)), ONE);
/** The way a star says hello, goodbye, thanks. */
const BOW = { 'act:stilts': 'stiltBow', 'act:toy': 'a_toyNod', 'act:diva': 'a_curtsey', 'act:bronze': 'a_statueWake', 'act:band': 'a_bandNod', 'act:skater': 'a_twirl', 'act:critic': 'a_measure', 'act:bubbles': 'a_softWave', 'act:dreamer': 'yawn', 'act:pigeons': 'a_softWave', 'act:bush': 'a_giggle' };
const bow = (a, o) => act(a, BOW[a.person] || 'h_bow', 2.4, o);
/** What each of them can do that nobody else can. */
const TRICK = {
  'act:mime': ['a_wall', 'a_onSpot', 'a_rope'], 'act:toy': ['a_toy'], 'act:magic': ['a_scarves', 'a_flourish', 'a_conjure'], 'act:skater': ['a_skateDance', 'a_spin'], 'act:conductor': ['a_conductBig', 'a_conduct'], 'act:diva': ['a_sing', 'a_singHigh'], 'act:bubbles': ['a_pop', 'dance2'], 'act:stilts': ['stiltWobble', 'dance', 'a_flourish'], 'act:bronze': ['h_statue', 'a_statueNod'], 'act:dreamer': ['a_drowse'], 'act:critic': ['a_shoo', 'a_measure'], 'act:band': ['dance3', 'a_airDrum'], 'act:pigeons': ['a_perch', 'a_lift'], 'act:bush': ['a_giggle', 'dance'],
};
const RIVALS = ['act:mime', 'act:toy', 'act:magic', 'act:skater', 'act:conductor', 'act:diva', 'act:stilts'];
const baton = (S, a) => S.prop('baton').key(-1e4, S.hold(a, 'r', { y: -.01, z: .01, rx: -.6 }));
const FACE = 6; // everybody plays towards p(0, 6)

/** The concertina of the one-man band. */
function concertina(S, a) {
  const l = S.hold(a, 'l', { x: -.02, y: .01 }), r = S.hold(a, 'r', { x: .02, y: .01 }), L = new THREE.Matrix4(), R = new THREE.Matrix4(), end = (mine, other, flip) => { const g = (u, M) => { if (!mine(u, L) || !other(u, R)) return false; V1.setFromMatrixPosition(L); V2.setFromMatrixPosition(R).sub(V1); const yaw = Math.atan2(V2.z, -V2.x), len = Math.hypot(V2.x, V2.z); M.compose(V1, Q1.setFromEuler(E1.set(0, yaw, -Math.atan2(V2.y, len) * -1)), ONE); return true; }; g.who = a; g.hand = flip ? 'r' : 'l'; return g; };
  S.prop('boxend').key(-1e4, end(l, r, 0)); S.prop('boxend').key(-1e4, end(r, l, 1)); const c = S.cord(l, r); S.prop('bellows').key(-1e4, (u, M) => { if (!c(u, M)) return false; V1.set(0, 0, 1).transformDirection(M); const e = M.elements, z = Math.hypot(e[8], e[9], e[10]), k = Math.max(.02, z - .076); for (let i = 8; i < 11; i++) { const d = e[i] / z; e[i + 4] += d * .038; e[i] = d * k; } return true; });
}

export const ACTS = {
  // Walls, ropes, dogs: none of them there. Somebody has to hold the other end.
  mime: { at: 'mid', stars: ['act:mime'], make(S, p) {
    const m = S.star('act:mime'), hits = [], bits = shuffled(S, ['wall', 'dog', 'spot', 'box', 'rope']).slice(0, S.chance(.5) ? 3 : 4), f = p(0, FACE); if (!bits.includes('rope') && S.chance(.6)) bits.push('rope'); m.enter(0, p(0, 0)).do('a_beckon', 2, { face: f }); let v = null, back = null;
    for (const bit of bits) {
      if (bit === 'wall') { m.do('a_wall', S.R(7, 9.6), { face: f }); hits.push([m.cur.u - 2, S.one(['laugh', 'wow'])]); act(m, S.one(['a_tears', 'shrug', 'h_bow']), 2, { face: f }); }
      else if (bit === 'dog') { m.to(p(-1.7, .1), { v: 1.3, clip: 'walkLight' }).do('h_pick', .9, { face: p(-1.3, .1) }).to(p(1.8, .2), { clip: 'a_lead_walk', v: .95, line: true }).do('a_beckon', 1.2, { face: p(2.6, .2) }); hits.push([m.cur.u - .8, 'laugh']); m.to(p(0, 0), { clip: 'a_lead_walk', v: S.R(1.2, 1.7), line: true }); if (S.chance(.5)) { m.do('h_kneel', 2.2, { face: p(.7, 0) }); hits.push([m.cur.u - 1, 'aww']); } }
      else if (bit === 'spot') { m.do('a_onSpot', S.R(4, 6), { face: p(S.one([-6, 6]), 1) }).do('a_onSpot', 2.4, { rate: 1.7 }); hits.push([m.cur.u - 1.5, 'wow']); act(m, S.one(['a_faint', 'a_shrink', 'a_giggle']), 2, { face: f }); }
      else if (bit === 'box') { for (const q of [f, p(6, 0), p(0, -6), p(-6, 0)]) m.do('a_wall', 2.3, { face: q, rate: 1.4 }); hits.push([m.cur.u - 3, 'tense']); act(m, S.one(['a_tears', 'a_shrink']), 2, { face: f }); m.do('h_shove', 1, { face: f }); hits.push([m.cur.u, 'clap']); m.do('a_curtsey', null, { face: f }); }
      else { // two ends of a rope that nobody can see
        v = S.who(); back = p(S.one([-1.2, 1.2]), 2.2); v.enter(Math.max(2, m.cur.u - 7), back); const u = m.cur.u; m.do('a_beckon', 2.4, { face: v }); if (!ask(S, m, v, u + .4, p(1.75, .05), p(0, 0))) { m.until(v.cur.u - .8, 'a_beckon', { face: v }); act(m, S.one(['a_tears', 'a_huff']), 2, { face: v }); hits.push([m.cur.u - 1.5, 'laugh']); v.do('laugh', null, { face: m }).leave(); v = null; continue; }
        m.until(v.cur.u, 'h_pick', { face: v }); const wins = S.chance(.5), d = wins ? -.42 : .42, s = [p(d, 0)[0] - p(0, 0)[0], p(d, 0)[1] - p(0, 0)[1]]; v.do('a_rope', 6, { face: m }); m.do('a_rope', 6, { face: v }); hits.push([m.cur.u - 5, 'laugh']);
        m.do('a_rope', 3, { go: s }); v.do('a_rope', 3, { go: s }); hits.push([m.cur.u, 'clap']); if (wins) { act(v, S.one(['shrug', 'laugh']), 2, { face: m }); act(m, 'h_bow', 2, { face: v }); } else { act(m, 'a_tears', 2, { face: v }); act(v, 'laugh', 2, { face: m }); }
        const w = Math.max(m.cur.u, v.cur.u); m.until(w, 'stand', { face: v }); v.until(w, 'stand', { face: m }).to(p(.92, .05), { line: true, v: 1 }); m.to(p(0, 0), { line: true, v: 1 }).until(v.cur.u, 'stand', { face: v }).do('a_shake', 1.8, { face: v }); v.do('a_shake', 1.8, { face: m }).leave(); m.do('stand', .4, { face: f });
      }
    }
    m.do('h_bow', null, { face: f }); const U = m.cur.u; hits.push([U - 1.4, 'clap']); if (S.chance(.5)) m.do('a_handKiss', null, { face: f }); ring(S, p, 7, 3, U, hits, { face: p(0, 0) }); m.leave(); S.cheer(U - 1, 12).draw(4, U, 14, { film: .5, share: .5 }).risk('distract', 'show', 3, U, 13, .5);
  } },

  // Walks behind people exactly as they walk. They notice. Or not.
  shadow: { at: 'open', stars: ['act:mime'], make(S, p) {
    const m = S.star('act:mime'), hits = [], n = S.chance(.5) ? 3 : 4, home = p(-3.4, -.9); m.enter(0, home); for (let i = 0; i < n; i++) {
      const v = S.who(), way = S.one(['laugh', 'cross', 'blind', 'five', 'scold']), g = S.one(['walkStrut', 'walkHeavy', 'walkProud', 'walkBop', 'walkTired', 'walkHandsBehind', 'walkLight']), s = { v: S.R(.95, 1.25), clip: g, line: true, even: true }, u0 = m.cur.u + 1.6; v.enter(u0, p(-3.2, .35), { v: s.v, clip: g }); m.until(u0 + .5, S.one(['a_softWave', 'a_beckon', 'look']), { face: v });
      const X = way === 'blind' ? 3.0 : S.R(.6, 2.2); v.to(p(X, .35), s); m.to(p(-3.3, .35), { line: true, v: 1.6, clip: 'a_sneak_walk' }).to(p(X - 1.05, .35), s); hits.push([m.cur.u - 1.8, 'laugh']);
      if (way === 'blind') { act(m, 'h_bow', 2, { face: p(0, FACE) }); v.leave({ clip: g, v: s.v }); }
      else {
        v.until(m.cur.u - .5, 'stand2').do('look2', .9, { face: m }); act(m, S.one(['lookUp', 'tieShoe', 'a_wall', 'a_hush']), 2.6, { face: p(S.R(-4, 4), FACE) }); v.until(m.cur.u, 'look', { face: m });
        if (way === 'laugh') { act(v, 'laugh', 2.4, { face: m }); act(m, 'h_bow', 2, { face: v }); hits.push([v.cur.u, 'clap']); v.leave(); } else if (way === 'five') { act(v, 'laugh', 2, { face: m }); m.until(v.cur.u, 'a_blush', { face: v }); v.to(p(X - .16, .35), { line: true, v: .8 }); m.until(v.cur.u, 'stand', { face: v }).do('a_highFive', null, { face: v }); v.do('a_highFive', null, { face: m }).leave(); hits.push([m.cur.u - .8, 'clap']); }
        else if (way === 'cross') { act(v, S.one(['a_huff', 'argue']), 2.6, { face: m }); act(m, 'a_tears', 2, { face: v }); hits.push([m.cur.u - 2, 'laugh']); v.leave({ v: 1.7 }); } else { act(v, S.one(['a_shoo', 'argue']), 2.4, { face: m }); act(m, 'a_shoo', 2.4, { face: v }); hits.push([m.cur.u, 'laugh']); v.do('shrug', null, { face: m }).leave(); }
      } m.to(home, { v: 1.5, clip: 'walkLight' });
    }
    const U = m.cur.u; m.do('h_bow', null, { face: p(0, FACE) }).leave(); hits.push([U + .6, 'clap']); ring(S, p, 5, 4, U + 2, hits, { r: 3.0, arc: 1.7, center: [0, 1.0] }); S.cheer(U + 1, 12).draw(5, U, 13, { film: .5, share: .4 }).risk('distract', 'show', 4, U, 12, .45);
  } },

  // Metal from hat to shoe. A coin makes him move. Leaning in too close does as well.
  bronze: { at: 'mid', stars: ['act:bronze'], make(S, p) {
    const b = S.star('act:bronze'), hits = [], pt = p(0, 0), hp = p(.15, .98), dy = .300, f = p(0, FACE), POSES = shuffled(S, ['h_statue', 'point', 'a_conduct', 'a_sing', 'a_perch', 'waitWatch', 'a_airViolin', 'foldArms']), still = (u, i, o = {}) => b.until(u, POSES[i % POSES.length], { dy, face: f, fade: .9, hold: [.12, .35, .62, .8][i % 4], keep: true, ...o }); S.dress('plinth', S.put(pt), { until: 90 }); S.solid(-1e4, 1e4, pt, .34); S.dress('hat', S.put(hp, { rx: PI, y: .118 }), { until: 90 });
    b.enter(0, p(0, .62)).to(pt, { line: true, dy1: dy, v: .7 }); let u = b.cur.u + S.R(5, 8), i = 0; const n = 3 + Math.floor(S.R(0, 2)), prank = 1 + Math.floor(S.R(0, n - 1)); still(u, i++);
    for (let k = 0; k < n; k++) {
      const v = S.who(), side = S.one([-1, 1]);
      if (k === prank) { // a picture with the statue
        const c = S.who(); v.enter(u, p(side * .66, .12)); c.enter(u + .5, p(-side * .3, 2.0)); act(v, S.one(['a_pose', 'point', 'a_measure']), 3.4, { face: c }); c.do('photo', 3.2, { face: pt }); const w = u + 3.2; still(w, i++); b.do('a_statueWake', null, { dy, face: v, pin: true }); hits.push([w + .3, 'jump']); v.until(w + .2, 'a_pose', { face: c }); v.do(S.one(['jumpBack', 'startle']), .9, { face: b }).to(p(side * 1.5, .9), { line: true, rev: true, v: 1.8 }); act(v, S.one(['laugh', 'a_faint', 'a_shoo']), 2.4, { face: b }); c.until(w + .3, 'photo', { face: pt }).do('startle', .8, { face: b }); act(c, 'laugh', 2, { face: v }); hits.push([w + 2.6, 'laugh']); v.leave(); c.leave(); u = b.cur.u + S.R(4, 6); still(u, i++);
      } else {
        v.enter(u, p(.35, 1.55)); if (S.chance(.5)) act(v, S.one(['a_measure', 'a_peek', 'point']), 3, { face: pt }); const w = toss(S, v, hp, hp); still(w, i++); b.do(S.chance(.6) ? 'a_statueNod' : 'h_wave', S.chance(.5) ? null : 3.2, { dy, face: v, fade: .7 }); hits.push([w + 1.2, S.one(['wow', 'laugh', 'clap'])]); act(v, S.one(['a_wow', 'laugh', 'h_clap', 'applaud']), 2.4, { face: pt }); v.leave(); u = b.cur.u + S.R(4, 7); still(u, i++);
      }
    }
    b.do('a_statueWake', null, { dy, face: f }); const U = b.cur.u; hits.push([U - 2, 'clap']); b.to(p(0, .62), { line: true, dy0: dy, v: .8 }).leave(); ring(S, p, 5, 6, U, hits, { r: 2.9, arc: 2.1 }); S.cheer(U - 1.6, 10).draw(6, U, 11, { film: .6, share: .4 }).risk('distract', 'show', 5, U, 11, .45);
  } },

  // Runs as long as the spring does. Then somebody has to turn the key.
  toy: { at: 'mid', stars: ['act:toy'], make(S, p) {
    const t = S.star('act:toy'), hits = [], f = p(0, FACE), turns = [], n = 2 + Math.floor(S.R(0, 2)); t.enter(0, p(0, 0)); const box = S.prop('boombox'); box.key(-1e4, S.hold(t, 'l', { up: true, y: -.30, ry: H })).key(t.cur.u + .5, S.put(p(-1.5, -.5), { ry: .4 }), { blend: .6 }); t.to(p(-1.1, -.3), { v: .8 }).do('a_toyNod', null, { face: f }).to(p(0, 0), { v: .8, line: true });
    for (let k = 0; k < n; k++) {
      const fast = k > 0 && S.chance(.4); t.do('a_toy', S.R(4, 7), { face: f, rate: fast ? 1.9 : 1 }); if (S.chance(.55)) { const s = S.one([-1, 1]); t.to(p(s * 1.1, .35), { v: fast ? 1.5 : .75, line: true }).do('a_toyWave', null, { face: p(s * 2, 3) }).to(p(0, 0), { v: fast ? 1.6 : .75, line: true }); } if (fast) hits.push([t.cur.u - 2, 'laugh']);
      t.do('a_toyDown', null, { face: f }); const d = t.cur.u; hits.push([d - .8, S.one(['tense', 'aww', 'laugh'])]); const v = S.who(), L = k < n - 1; v.enter(d - S.R(2, 5), p(S.one([-1.3, 1.3]), 1.9)).until(d + 1.0, 'look', { face: t }); if (!L) { v.until(d + 2.6, 'look', { face: t }); act(v, 'applaud', 2.4, { face: t }); v.leave(); break; }
      act(v, S.one(['a_whoMe', 'shrug', 'point']), 2, { face: t }); const s = 1; v.along([p(s * 1.15, .3), p(s * .95, -.75), p(0, -.80)], { v: 1.2 }); const w = v.cur.u + .3; v.do('a_wind', 3.2, { face: t, pin: true }); turns.push([w, w + 2.9]); t.until(w + 2.8, 'a_toyDown', { face: f }); t.segs[t.segs.length - 1].hold = 1;
      v.to(p(.7, -1.2), { line: true, rev: true, v: 1.1 }); v.do('look', 1.2, { face: t }); t.do('a_toyUp', null, { face: f }); hits.push([t.cur.u - .6, 'clap']); act(v, S.one(['h_clap', 'a_wow', 'laugh']), 2.4, { face: t }); v.leave(); if (S.chance(.4)) t.do('a_toyWave', null, { face: f });
    }
    const e = t.cur.u; t.until(e + 1.2, 'a_toyDown', { face: f }); t.segs[t.segs.length - 1].hold = 1; t.do('a_toyUp', null, { face: f }).do('a_toyNod', null, { face: f }); const U = t.cur.u; hits.push([U - 1.2, 'clap']); t.to(p(-1.05, -.30), { v: .9 }).do('h_pick', 1, { face: p(-1.5, -.5) }); box.key(t.cur.u - .5, S.hold(t, 'l', { up: true, y: -.30, ry: H })); t.leave();
    const speed = (u) => { let a = 0; for (const [x, y] of turns) a += 9 * clamp(u - x, 0, y - x); return -a + Math.max(0, u) * .8; }; S.prop('key', null, 1.25).key(-1e4, spun(S.hold(t, 'chest', { y: .06, z: -.165 }), speed)); ring(S, p, 6, 5, U, hits, { list: MUSIC }); S.cheer(U - 1, 11).draw(4, U, 14, { film: .55, share: .45 }).risk('distract', 'show', 3, U, 13, .5).solid(2, U + 4, p(-1.5, -.5), .25);
  } },

  // Drum, cymbals, concertina and feet: all him. Whoever dances, dances. Not everybody asked was invited.
  band: { at: 'open', stars: ['act:band'], make(S, p) {
    const b = S.star('act:band'), hits = [], f = p(0, FACE), guest = S.one(['act:conductor', 'act:critic', 'act:skater', 'act:toy', null, null]); concertina(S, b); b.enter(0, p(0, 0)).do('a_bandNod', null, { face: f }); const A = S.R(12, 18); b.do('a_squeeze', A, { face: f }); hits.push([b.cur.u, 'clap']);
    const pair = (u, x, z, T) => { const a = S.who('woman'), c = S.who(), d = .43; a.enter(u, p(x - d, z)); c.enter(u + S.R(0, 1.5), p(x + d, z), { exit: a.from, off: .3 }); const w = c.cur.u + .3; a.until(w, 'dance', { face: c }).do('a_twoStep', T, { face: c }); c.until(w, 'stand', { face: a }).do('a_twoStep', T, { face: a }); if (S.chance(.5)) { a.do('a_twirl', null, { face: c }).do('a_twoStep', T * .6, { face: c }); c.do('a_twoStep', T * .6 + 1.5, { face: a }); } act(a, 'laugh', 2, { face: c }); act(c, S.one(['h_bow', 'a_blush']), 2, { face: a }); a.leave(); c.beside(a, .5); };
    pair(S.R(6, 10), -1.7, 1.2, S.R(8, 14)); if (S.chance(.6)) pair(S.R(14, 22), 1.75, 1.3, S.R(7, 12));
    b.to(p(.7, .2), { v: .7, line: true }).do('a_squeeze', S.R(6, 9), { face: p(2, 5), rate: 1.12 }).to(p(-.6, .2), { v: .7, line: true });
    if (guest) {
      const g = S.star(guest), u = b.cur.u; g.enter(u - 2, p(.1, 2.0));
      if (guest === 'act:conductor') { baton(S, g); g.do('a_measure', null, { face: b }).do('a_conduct', 6, { face: b }).do('a_conductBig', 7, { face: b, rate: 1.1 }).do('a_cut', null, { face: b }); const c = g.cur.u - 1.55; b.do('a_squeeze', 3, { face: g }).do('a_squeeze', Math.max(1, c - b.cur.u), { face: g, rate: 1.25 }).do('a_bandNod', null, { face: g }); hits.push([c + .2, 'wow'], [c + 3.4, 'laugh']); act(g, 'h_bow', 2, { face: p(0, -FACE) }); }
      else if (guest === 'act:critic') { g.do('a_measure', null, { face: b }); act(g, 'a_huff', 2, { face: b }); b.do('a_squeeze', 6, { face: g, rate: 1.2 }); hits.push([g.cur.u - 1, 'laugh']); if (S.chance(.5)) { g.do('nodAlong', 3, { face: b }).do('groove', 4, { face: b }); hits.push([g.cur.u - 1, 'wow']); act(g, 'a_shrink', 2, { face: b }); } else act(g, 'a_shoo', 2, { face: b }); b.do('a_bandNod', null, { face: g }); }
      else { act(g, guest === 'act:toy' ? 'a_toyWave' : 'a_skateWave', 2, { face: b }); g.do(guest === 'act:toy' ? 'a_toy' : 'a_skateDance', 8, { face: p(0, FACE) }); if (guest === 'act:skater') g.do('a_spin', null); b.do('a_squeeze', g.cur.u - b.cur.u, { face: g, rate: 1.1 }); hits.push([g.cur.u - .5, 'clap']); bow(g, { face: b }); b.do('a_bandNod', null, { face: g }); }
      g.leave();
    }
    b.do('a_squeeze', S.R(5, 9), { face: f, rate: 1.2 }).do('a_bandNod', null, { face: f }); const U = b.cur.u; hits.push([U - 1.6, 'clap']); ring(S, p, 7, 5, U, hits, { r: 3.3, list: MUSIC }); b.leave(); S.cheer(U - 1, 15).draw(4, U, 18, { film: .4, share: .55 }).risk('distract', 'show', 2, U, 17, .65);
  } },

  // A hat, a table, and a man who is as surprised as you are.
  magic: { at: 'mid', stars: ['act:magic'], make(S, p) {
    const m = S.star('act:magic'), hits = [], f = p(0, FACE), tp = p(-.23, .54), top = .80; S.solid(-1e4, 1e4, tp, .26, S.dress('smalltable', S.put(tp), { until: 95 })); S.dress('topper', S.put(tp, { y: top }), { until: 95 }); m.enter(0, p(0, 0)).do('a_flourish', null, { face: f }); hits.push([m.cur.u, 'tense']);
    const tricks = shuffled(S, ['dove', 'scarves', 'bouquet', 'nothing', 'volunteer', 'balls']).slice(0, 4), tints = shuffled(S, [PAL.red, PAL.cab, PAL.bottle, PAL.navy, PAL.white, PAL.copper]);
    for (const q of tricks) {
      if (q === 'scarves') { m.do('stand', .4, { face: f }); const u = m.cur.u, n = 4, per = 1.3; m.do('a_scarves', per * n, { face: f, rate: 1, ph0: 0 }); const l = S.hold(m, 'l', { y: -.01 }), r = S.hold(m, 'r', { y: -.01 }); for (let k = 0; k < n; k++) { const a = u + k * per; S.prop('ribbon', tints[k % 6]).key(a + .05, S.cord(l, r)).hide(a + per); if (k) S.prop('hanging', tints[(k - 1) % 6], .8 + .25 * k).key(a, S.hold(m, 'r', { up: true })).hide(u + per * n); } hits.push([m.cur.u - .5, 'wow']); act(m, 'h_bow', 2, { face: f }); continue; }
      if (q === 'volunteer') { const v = S.who(), at = p(.95, .55); v.enter(Math.max(3, m.cur.u - S.R(4, 8)), p(S.one([-1, 1]), 2.1)); const u = m.cur.u; m.do('a_beckon', 2.6, { face: v }); if (!ask(S, m, v, u + .4, at, p(0, 0))) { m.until(v.cur.u, 'a_beckon', { face: v }); act(m, 'shrug', 2, { face: f }); hits.push([m.cur.u, 'laugh']); act(v, 'laugh', 2, { face: m }); v.leave(); continue; } m.until(v.cur.u, 'look', { face: v }).do('a_conjure', 4.4, { face: tp }); v.until(m.cur.u, 'a_peek', { face: tp }); const w = m.cur.u; m.do('a_reachIn', null, { face: tp }); const fl = S.prop('flower', tints[0], 1.25); fl.key(w + 1.9, S.hold(m, 'r', { up: true, y: .03, rx: .25 })); hits.push([w + 2.3, 'wow']); v.until(w + 2.2, 'look', { face: tp }).do('a_wow', null, { face: m }); m.until(v.cur.u, 'stand', { face: v }).do('h_give', 1.7, { face: v }); fl.key(m.cur.u - .8, S.hold(v, 'r', { up: true, y: .03, rx: .25 }), { blend: .3 }); v.until(m.cur.u, 'stand', { face: m }).do(S.one(['stand', 'look']), 1.4, { face: m }).leave(); act(m, 'h_bow', 2, { face: f }); continue; }
      m.do('a_conjure', S.R(3, 5), { face: tp }); const u = m.cur.u; m.do('a_reachIn', null, { face: tp }); const out = u + 2.12;
      if (q === 'dove') { const o = { x: 0, y: 0, z: 0, set: false }, hand = S.hold(m, 'r', { up: true, y: .05 }), go = out + 1.1, s = S.one([-1, 1]), yaw = S.yaw; flyer(S, 'dove', (t, M) => { if (t < go) return hand(t, M); if (!o.set) { if (!hand(t, M)) return false; o.x = M.elements[12]; o.y = M.elements[13]; o.z = M.elements[14]; o.set = true; } const k = t - go, r = .5 + k * .9, a = yaw + s * (k * 1.25), x = o.x + Math.sin(a) * r * k * .7 / (.6 + k * .3), z = o.z + Math.cos(a) * r * k * .7 / (.6 + k * .3); place(M, x, o.y + .5 * k + .22 * k * k, z, a + s * .9, -.35, s * -.25); return true; }, (t) => (t < go - .5 ? .06 : 1), out, out + 9); hits.push([out + .5, 'wow'], [out + 2.2, 'up']); m.do('lookUp', 2, { face: f }); }
      else if (q === 'bouquet') { const g = S.prop('bouquet'), v = S.who('woman'); g.key(out, S.hold(m, 'r', { up: true, rx: .2 })); v.enter(u - S.R(3, 8), p(1.0, 1.7)).until(out + 2, 'look', { face: m }); m.do('stand', .5, { face: v }).to(p(.62, .75), { v: 1 }).do('h_give', 1.7, { face: v }); v.until(m.cur.u - 1.7, 'a_blush', { face: m }).until(m.cur.u, 'stand', { face: m }); g.key(m.cur.u - .85, S.hold(v, 'r', { up: true, rx: .15 }), { blend: .3 }); hits.push([out + .3, 'wow'], [m.cur.u, 'aww']); v.do('stand', 1.6, { face: m }).leave(); m.do('a_handKiss', null, { face: v }).to(p(0, 0), { v: 1 }); }
      else if (q === 'balls') { for (let k = 0; k < 7; k++) { const d = S.yaw + S.R(-1.2, 1.2), b = S.prop('ball', tints[k % 6]), e = out + k * .17, land = [tp[0] + Math.sin(d) * .55, tp[1] + Math.cos(d) * .55]; b.key(e, S.put(tp, { y: top + .15 })).key(e + .02, S.roll(land, d, S.R(1, 2.2), e + .5, 2.4, .036), { blend: .55, arc: .5 }); b.hide(out + 26); } hits.push([out + .6, 'laugh']); act(m, 'a_shrink', 2, { face: f }); }
      else { hits.push([out + 1.2, S.one(['laugh', 'sour'])]); act(m, 'shrug', 2, { face: f }); m.do('a_reachIn', null, { face: tp }); act(m, S.one(['a_huff', 'a_faint', 'h_wring']), 2, { face: f }); }
    }
    m.do('a_flourish', null, { face: f }).do('h_bow', null, { face: f }); const U = m.cur.u; hits.push([U - 1.4, 'clap']); ring(S, p, 6, 4, U, hits, { r: 2.9 }); if (S.chance(.35)) { const c = S.star('act:critic'); c.enter(U - 16, p(1.7, 1.3)).do('a_notes', 6, { face: m }); S.prop('notebook').key(-1e4, S.hold(c, 'l', { y: .01 })); c.until(U - 4, 'a_notes', { face: m }); act(c, S.one(['a_grudge', 'a_huff']), 2, { face: m }); c.leave(); } m.leave(); S.cheer(U - 1, 12).draw(4, U, 13, { film: .45, share: .45 }).risk('distract', 'show', 3, U, 12, .5);
  } },

  // Bubbles as big as a head. Nobody is too old.
  bubbles: { at: 'open', stars: ['act:bubbles'], make(S, p) {
    const b = S.star('act:bubbles'), hits = [], f = p(0, FACE), pp = p(-.35, .42), n = 5 + Math.floor(S.R(0, 3)); S.solid(-1e4, 1e4, pp, .17, S.dress('pail', S.put(pp), { until: 85 })); S.prop('hoop').key(-1e4, S.hold(b, 'r', { y: .02 })); b.enter(0, p(0, 0)).do('a_softWave', null, { face: f }); const all = [];
    for (let k = 0; k < n; k++) { const face = p(S.R(-2, 2), FACE), u = b.cur.u; b.do('a_bubble', 5.6, { face, rate: 1, ph0: 0 }); const m = 5 + Math.floor(S.R(0, 5)); for (let i = 0; i < m; i++) all.push({ u: u + 2.1 + i / m * 2.2, r: S.R(.06, .15) * (i === 1 ? 2.1 : 1), life: S.R(5, 11), a: S.R(-.6, .6), w: S.R(0, 9), v: S.R(.16, .34), up: S.R(.05, .16) }); if (k === 1 || k === 3) act(b, S.one(['laugh', 'a_softWave', 'a_pop']), 2, { face: f }); hits.push([u + 4.6, S.one(['wow', 'up', 'up', 'laugh'])]); }
    const hand = S.hold(b, 'r', { y: -.60, z: .036 }); const born = all.map(() => null); S.airs.push((u, air) => { for (let i = 0; i < all.length; i++) { const q = all[i], w = u - q.u; if (w < 0 || w > q.life) { if (w < -1) born[i] = null; continue; } if (!born[i]) { if (w > .5 || !hand(u, M1)) continue; const e = M1.elements; born[i] = [e[12], e[13], e[14]]; } const o = born[i], g = ss(0, .5, w), a = S.yaw + q.a, d = q.v * w; air.bubble(o[0] + Math.sin(a) * d + .10 * Math.sin(w * 1.3 + q.w), o[1] + q.up * w + .07 * Math.sin(w * 1.9 + q.w), o[2] + Math.cos(a) * d + .10 * Math.cos(w * 1.1 + q.w), q.r * (.35 + .65 * g) * (1 + .5 * ss(q.life - .06, q.life, w)), .9 * ss(q.life, q.life - .08, w)); } });
    const J = 2 + Math.floor(S.R(0, 2)); for (let j = 0; j < J; j++) { const v = S.who(), x = lerp(-1.6, 1.6, J > 1 ? j / (J - 1) : .5), z = S.R(1.5, 2.1); v.enter(5 + j * 4, p(x, z)); for (let k = 0; k < 4; k++) { act(v, S.one(['a_pop', 'a_pop', 'a_wow', 'laugh', 'lookUp', 'dance2']), 2.6, { face: b }); if (S.chance(.5)) v.to(p(x + S.R(-.45, .45), z + S.R(-.3, .3)), { line: true, v: 1.1 }); } v.do('waveHi', null, { face: b }).leave(); }
    if (S.chance(.5)) { const d = S.star('act:dreamer'); d.enter(18, p(2.4, .9)).to(p(-2.3, 1.0), { clip: 'a_sleep_walk', v: .7, line: true }).do('startle', .8).do('rub', 2).do('a_pop', null, { face: b }).leave(); hits.push([d.end - 8, 'laugh']); }
    b.do('h_bow', null, { face: f }); const U = b.cur.u; hits.push([U - 1.2, 'clap']); ring(S, p, 5, 6, U, hits, { r: 3.4 }); b.leave(); S.cheer(U - 1, 12).draw(4, U, 15, { film: .6, share: .5 }).risk('distract', 'show', 3, U, 14, .5);
  } },

  // Not a bush.
  bush: { at: 'nook', stars: ['act:bush'], make(S, p) {
    const b = S.star('act:bush'), hits = [], f = p(0, FACE), n = 4 + Math.floor(S.R(0, 2)); b.enter(0, p(0, 0)).do('a_hush', null, { face: f }).do('a_duck', null, { face: f }); let u = b.cur.u + 2.5;
    for (let k = 0; k < n; k++) {
      const s = k % 2 ? 1 : -1, odd = k === n - 1 && S.chance(.6) ? S.one(['act:critic', 'act:mime', 'act:dreamer']) : null, v = odd ? S.star(odd) : S.who(), at = p(s * -.05, 1.25), clip = odd ? undefined : S.one(['walkEasy', 'walkBrisk', 'phoneWalk', 'walkPockets', 'walkBop']); v.enter(u, p(s * 2.6, 1.3), { ...(clip && has(v, clip) && { clip }) }).to(at, { line: true, v: odd === 'act:dreamer' ? .7 : S.R(1, 1.35) }); const hit = v.cur.u - .18; b.until(hit, 'a_hide', { face: f }).do('a_spring', null, { face: v });
      if (odd === 'act:dreamer') { v.to(p(s * -2.6, 1.3), { line: true, v: .7 }); act(b, 'shrug', 2, { face: v }); hits.push([hit + 1.5, 'laugh']); v.leave(); } else if (odd === 'act:critic') { v.do('a_measure', null, { face: b }); act(v, S.one(['a_grudge', 'a_shoo']), 2, { face: b }); act(b, 'a_shrink', 2, { face: v }); hits.push([hit + 3, 'laugh']); v.leave(); } else if (odd === 'act:mime') { v.do('a_faint', null, { face: b }).do('a_hide', 3, { face: f }); act(v, 'a_spring', 2, { face: b }); b.until(v.cur.u - 1.8, 'a_giggle', { face: v }).do('jumpBack', .9, { face: v }); hits.push([hit + 1, 'laugh'], [v.cur.u - 1.4, 'clap']); act(b, 'laugh', 2, { face: v }); v.do('h_bow', null, { face: b }).leave(); }
      else {
        const way = S.one(['laugh', 'laugh', 'cross', 'run', 'freeze', 'chase']); v.do(S.one(['jumpBack', 'startle', 'startle2']), .85, { face: b }); hits.push([hit + .5, 'laugh']); if (way === 'run') v.leave({ run: true }); else if (way === 'laugh') { act(v, S.one(['laugh', 'a_faint', 'a_giggle']), 2.4, { face: b }); v.leave(); } else if (way === 'cross') { act(v, S.one(['a_shoo', 'argue', 'a_huff']), 3, { face: b }); act(b, S.one(['a_shrink', 'shrug']), 2, { face: v }); v.leave({ v: 1.6 }); } else if (way === 'freeze') { v.do('stand', 1.6, { face: b }).do('a_measure', null, { face: b }).do('photo', 2.4, { face: b }).leave(); b.do('waveHi', null, { face: v }); } else { v.to(p(s * -1.5, 1.6), { line: true, rev: true, v: 1.6 }); act(v, 'laugh', 2, { face: b }); v.leave(); act(b, 'a_giggle', 2, { face: v }); }
      }
      if (S.chance(.3)) act(b, 'a_giggle', 2, { face: f }); b.do('a_duck', null, { face: f }); u = Math.max(b.cur.u + 1.2, hit + 6) + S.R(1.5, 4);
    }
    b.do('a_hide', 2, { face: f }).do('a_spring', null, { face: f }).do('h_bow', null, { face: f }); const U = b.cur.u; hits.push([U - 1.2, 'clap']); b.leave(); ring(S, p, 4, 8, U, hits, { r: 3.3, arc: 1.5, center: [0, .2] }); S.cheer(U - 1, 9).draw(8, U, 9, { film: .6, share: .3 }).risk('distract', 'show', 6, U, 9, .35);
  } },

  // Sings to the last row, faints for the first.
  diva: { at: 'open', stars: ['act:diva'], make(S, p) {
    const d = S.star('act:diva'), hits = [], f = p(0, FACE), foe = S.one(['act:critic', 'act:mime', 'act:conductor', null]); d.enter(0, p(0, 0)).do('a_curtsey', null, { face: f }).do('a_sing', S.R(8, 12), { face: f }); hits.push([d.cur.u, 'aww']);
    const v = S.who('man'), side = S.one([-1, 1]); v.enter(6, p(side * 1.25, 1.75)); watch(S, v, d.cur.u, d); d.to(p(side * .75, .85), { v: .9 }).do('a_plead', 5, { face: v }); const w = v.cur.u; act(v, 'a_whoMe', 2, { face: d }); act(v, S.one(['a_blush', 'a_shrink', 'a_wow']), 2.4, { face: d }); v.until(d.cur.u, 'stand', { face: d }); hits.push([w + 3, 'laugh']);
    if (S.chance(.5)) { d.do('a_handKiss', null, { face: v }); v.until(d.cur.u - 1.5, 'stand', { face: d }).do('a_faint', null, { face: d }); hits.push([d.cur.u, 'laugh']); } else { act(v, 'h_bow', 2, { face: d }); d.do('stand', 1.2, { face: v }); } watch(S, v, d.cur.u + 14, d); d.to(p(0, 0), { v: .95 });
    if (foe) { const g = S.star(foe), u = d.cur.u; g.enter(u + 1.5, p(-side * 1.5, .9)); if (foe === 'act:conductor') { baton(S, g); g.do('a_conduct', 7, { face: d }); d.do('a_sing', g.cur.u - d.cur.u, { face: g }); g.do('a_conductBig', 5.4, { face: d }); d.do('a_singHigh', null, { face: f }); g.do('a_cut', null, { face: d }); hits.push([d.cur.u - 2.5, 'wow']); act(g, 'h_bow', 2, { face: d }); } else if (foe === 'act:critic') { S.prop('notebook').key(-1e4, S.hold(g, 'l', { y: .01 })); g.do('a_notes', 5, { face: d }); d.do('a_sing', 6, { face: f }); act(g, S.one(['a_huff', 'a_grudge']), 2, { face: d }); d.until(g.cur.u - 1.2, 'a_sing', { face: g }).do('a_faint', null, { face: f }); hits.push([d.cur.u - 2, 'tense']); act(g, S.one(['shrug', 'a_shrink']), 2, { face: d }); d.do('a_huff', null, { face: g }); hits.push([d.cur.u, 'laugh']); } else { for (const c of ['a_sing', 'a_singHigh']) { const u2 = Math.max(d.cur.u, g.cur.u); g.until(u2 + .9, 'look', { face: d }); d.until(u2, 'stand', { face: g }); act(d, c, 6, { face: f }); act(g, c, 6, { face: f }); hits.push([g.cur.u - 2, 'laugh']); } d.until(g.cur.u - .5, 'look', { face: g }).do('a_huff', null, { face: g }); act(g, 'a_blush', 2, { face: d }); } g.leave(); }
    d.do('stand', .5, { face: f }).do('a_singHigh', null, { face: f }); hits.push([d.cur.u - 2.6, 'wow'], [d.cur.u + .3, 'clap']); d.do('a_curtsey', null, { face: f }); if (S.chance(.65)) { const c = S.who(), u = d.cur.u, bq = S.prop('bouquet'); c.enter(u - 5, p(.35, 2.1)); bq.key(-1e4, S.hold(c, 'r', { up: true, y: -.02, rx: .2 })); c.until(u, 'look', { face: d }).to(p(.05, .98), { v: 1.2, line: true }).do('h_give', 1.7, { face: d }); d.until(c.cur.u - .9, 'stand', { face: c }); bq.key(c.cur.u - .85, S.hold(d, 'r', { up: true, y: -.02, rx: .25 }), { blend: .3 }); d.until(c.cur.u + 1.6, 'stand', { face: c }); act(c, 'h_clap', 2, { face: d }); c.leave(); } else d.do('a_handKiss', null, { face: f });
    const U = d.cur.u; v.leave(); ring(S, p, 7, 4, U, hits, { r: 3.4 }); d.leave(); S.cheer(U - 2, 15).draw(4, U, 18, { film: .45, share: .5 }).risk('distract', 'show', 2, U, 16, .6);
  } },

  // An orchestra needs instruments. A great conductor does not.
  orchestra: { at: 'open', stars: ['act:conductor'], make(S, p) {
    const c = S.star('act:conductor'), hits = [], f = p(0, FACE), n = 3 + Math.floor(S.R(0, 2)), parts = shuffled(S, ['a_airViolin', 'a_airDrum', 'a_airGuitar', 'a_airViolin', 'a_squeeze']), band = [], wrong = Math.floor(S.R(0, n)); baton(S, c); c.enter(0, p(0, 0)).do('a_hush', null, { face: f });
    for (let i = 0; i < n; i++) { const v = S.who(), th = lerp(-.95, .95, i / (n - 1)), at = p(Math.sin(th) * 1.75, Math.cos(th) * 1.75); v.enter(2 + i * 1.3, p(Math.sin(th * 1.1) * 2.9, Math.cos(th * 1.1) * 2.9)); const u = Math.max(c.cur.u, v.cur.u + .6); c.until(u, 'look', { face: v }).do('a_cueYou', null, { face: v }); if (!ask(S, c, v, u, at, p(0, 0), i < 2 || S.chance(.75))) { act(c, 'a_shoo', 2, { face: v }); hits.push([c.cur.u, 'laugh']); v.leave(); continue; } c.until(v.cur.u - 1.2, 'a_beckon', { face: v }); v.part = parts[i]; band.push(v); }
    const go = Math.max(c.cur.u, ...band.map((v) => v.cur.u)) + .5; c.until(go, 'a_hush', { face: f }).do('a_conduct', 6.4, { face: f }); band.forEach((v, i) => v.until(go + .4 + i * 1.2, 'look', { face: c }).do(v.part, 6.2 - i * 1.2, { face: c })); let u = c.cur.u; const w = band[wrong % band.length];
    c.do('a_cut', null, { face: w }).do('a_hush', null, { face: w }); hits.push([c.cur.u - 3, 'tense']); for (const v of band) if (v !== w) v.until(u + 1.5, v.part, { face: c }).until(c.cur.u, 'look', { face: w }); w.until(u + 3.6, w.part, { face: c, rate: 1.4 }); hits.push([u + 3, 'laugh']); act(w, S.one(['a_shrink', 'a_blush']), 2, { face: c }); w.until(c.cur.u, 'stand', { face: c });
    u = c.cur.u; c.do('a_conduct', 5, { face: f }).do('a_conductBig', S.R(8, 12), { face: f }).do('a_cut', null, { face: f }); const end = c.cur.u - 1.6; for (const v of band) v.do(v.part, 5, { face: c }).until(end + S.R(0, .1), v.part, { face: c, rate: 1.35 }).until(end + 1.5, 'stand', { face: c }); hits.push([end - 6, 'wow'], [end + .5, 'clap']); c.do('h_bow', null, { face: p(0, -FACE) }); for (const v of band) { act(v, 'h_bow', 2, { face: c }); if (S.chance(.5)) act(v, 'laugh', 2, { face: c }); v.leave(); }
    if (S.chance(.6)) act(c, S.one(['a_faint', 'a_cueYou', 'a_flourish']), 2, { face: f }); const U = c.cur.u; ring(S, p, 5, 8, U, hits, { r: 3.7, arc: 1.9, late: 16 }); c.leave(); S.cheer(end + 1, 15).draw(6, U, 17, { film: .45, share: .5 }).risk('distract', 'show', 4, U, 16, .6);
  } },

  // Eight wheels, no brakes, everybody's friend.
  skater: { at: 'open', stars: ['act:skater'], make(S, p) {
    const k = S.star('act:skater'), hits = [], f = p(0, FACE), R = 1.65, round = (from, n, o) => k.along(Array.from({ length: n }, (_, i) => { const a = from + (i + 1) * TAU / 8; return p(Math.sin(a) * R, Math.cos(a) * R); }), o); S.solid(-1e4, 1e4, p(0, -.3), .26, S.dress('boombox', S.put(p(0, -.3)), { until: 85 })); k.enter(0, p(0, -R), { v: 2.4 });
    round(PI, 8, { v: 2.6 }); round(PI, 8, { v: 2.8, clip: 'a_rollArms' }); hits.push([k.cur.u, 'wow']); k.to(p(0, .7), { v: 1.6, clip: 'a_roll', line: true }).do('a_spin', null, { face: f }).do('a_skateDance', S.R(5, 8), { face: f }); hits.push([k.cur.u - 4, 'clap']);
    if (S.chance(.8)) { const v = S.who(), s = S.one([-1, 1]); v.enter(k.cur.u - 7, p(s * 1.5, 2.3)); const u = k.cur.u; act(k, 'a_beckon', 2.6, { face: v }); if (ask(S, k, v, u + .4, p(s * .43, 1.2), p(-s * .43, 1.2))) { k.until(v.cur.u - 1, 'a_beckon', { face: v }).to(p(-s * .43, 1.2), { line: true, v: 1.2, clip: 'a_roll' }); const w = Math.max(k.cur.u, v.cur.u); k.until(w, 'stand', { face: v }).do('a_twoStep', 7, { face: v }).do('a_twirl', null, { face: v }).do('a_highFive', null, { face: v }); v.until(w, 'stand', { face: k }).do('a_twoStep', 7, { face: k }).do('h_clap', 1.6, { face: k }).do('a_highFive', null, { face: k }); hits.push([k.cur.u - 1, 'clap']); v.leave(); } else { k.until(v.cur.u, 'a_skateDance', { face: v }); act(k, 'shrug', 2, { face: v }); hits.push([k.cur.u, 'laugh']); v.leave(); } }
    if (S.chance(.5)) { k.to(p(1.2, -1.1), { v: 2.2 }).to(p(-.6, .9), { v: 3.1, clip: 'a_skate', line: true }).do('stiltWobble' in k.K.clips ? 'stiltWobble' : 'startle2', 1.2, { face: f }); hits.push([k.cur.u - .6, 'tense']); act(k, 'laugh', 2, { face: f }); hits.push([k.cur.u - 1, 'laugh']); } else { round(PI * .5, 7, { v: 2.7 }); k.do('a_spin', null, { face: f }); hits.push([k.cur.u - .5, 'wow']); }
    k.do('a_skateWave', null, { face: f }); const U = k.cur.u; hits.push([U - 1.6, 'clap']); ring(S, p, 7, 5, U, hits, { r: 3.4, arc: 2.6, face: p(0, 0), list: MUSIC }); k.leave(); S.cheer(U - 1, 14).draw(4, U, 16, { film: .5, share: .5 }).risk('distract', 'show', 3, U, 15, .55);
  } },

  // They come when she stands still. Everybody else has to stand still too.
  pigeons: { at: 'mid', stars: ['act:pigeons'], make(S, p) {
    const a = S.star('act:pigeons'), hits = [], f = p(0, FACE), bag = S.prop('crumbbag'); a.enter(0, p(0, 0)); bag.key(-1e4, S.hold(a, 'l', { up: true })).key(6.5, S.put(p(.55, -.25), { rx: H * .9, y: .04 }), { blend: .5 }); a.do('a_toss', null, { face: p(-.6, 3) }).do('a_toss', null, { face: p(.8, 3) }).until(8, 'a_hush', { face: f }); const T = S.R(22, 32), start = a.cur.u, up = start + T + (S.chance(.6) ? 16 : 4);
    const spots = [S.hold(a, 'l', { up: true, y: .035 }), S.hold(a, 'r', { up: true, y: .035 }), S.hold(a, 'head', { up: true, y: .245, z: -.01 }), S.hold(a, 'chest', { up: true, x: .165, y: .185 }), S.hold(a, 'chest', { up: true, x: -.165, y: .185 })]; for (const g of spots) g.spare = true;
    const comes = (u0, pose, ry, leaves) => { const th = S.R(0, TAU), R0 = S.R(7, 10), o = new THREE.Vector3(), T0 = 2.4, X = S.R(0, TAU); flyer(S, 'pigeon', (u, M) => { if (u < leaves) { if (!pose(u, M)) return false; const q = ss(0, 1, (u - u0) / T0), e = M.elements; o.set(e[12], e[13], e[14]); if (q >= 1) { M.multiply(M2.makeRotationY(ry + .5 * Math.sin(Math.floor(u * .7 + X) * 2.3))); return true; } const x = o.x + Math.sin(th) * R0 * (1 - q), z = o.z + Math.cos(th) * R0 * (1 - q); place(M, x, o.y + 3.2 * (1 - q) ** 1.6 + .12 * (1 - q), z, th + PI, .2 * q, 0); return true; } const k = u - leaves, b = X + k * .5, d = 1.1 * k * (1 + .25 * k); place(M, o.x + Math.sin(b) * d, o.y + .9 * k + .35 * k * k, o.z + Math.cos(b) * d, b, -.45, 0); return true; }, (u) => (u < u0 + T0 - .05 ? 1 : u < leaves ? (frac(u * .23 + X) > .94 ? .4 : 0) : 1), u0, leaves + 7, true); };
    const n = 3 + Math.floor(S.R(0, 3)), first = shuffled(S, [0, 1, 2, 3, 4]).slice(0, n); a.do('a_perch', T, { face: f }); first.forEach((i, j) => { const u = start + 2 + j * S.R(1.6, 3); comes(u, spots[i], S.R(-.8, .8), up + S.R(0, .25)); hits.push([u + 2.4, j === n - 1 ? 'wow' : S.one(['aww', 'up'])]); });
    for (let j = 0; j < 8; j++) { const q = S.R(-1.3, 1.3), r = S.R(.75, 1.7), at = p(Math.sin(q) * r, Math.cos(q) * r), y0 = S.put(at, { ry: S.R(0, TAU) }), X = S.R(0, 9); comes(S.R(3, 12), (u, M) => { y0(u, M); const g = Math.floor(u * .35 + X), e = frac(u * .35 + X), step = ss(.6, .9, e), h = (i) => Math.sin(i * 12.9) * 4; M.elements[12] += .14 * Math.sin(lerp(h(g), h(g + 1), step)); M.elements[14] += .14 * Math.cos(lerp(h(g), h(g + 1), step)); if (e < .55) M.multiply(M2.makeRotationX(.55 * Math.max(0, Math.sin(u * 7 + X)))); return true; }, 0, up + S.R(-.1, .5)); }
    if (S.chance(.55)) { const l = S.who(); l.enter(start + S.R(8, 12), p(-1.7, 1.6)); act(l, S.one(['laugh', 'argue']), 3, { face: a }); hits.push([l.cur.u, 'sour']); act(l, 'a_shrink', 2, { face: a }); watch(S, l, up, a); l.leave(); }
    if (up > start + T + 10) { const v = S.who(), w = start + T - 6; v.enter(w - 6, p(1.3, 2.0)); act(v, 'a_whoMe', 2, { face: a }); v.to(p(1.45, .35), { v: .9 }).do('stand', .6, { face: f }); const q = v.cur.u; v.until(up, 'a_perch', { face: f }); const g = S.hold(v, S.one(['l', 'r']), { up: true, y: .035 }), h = S.hold(v, 'chest', { up: true, x: .16, y: .19 }); g.spare = h.spare = true; comes(q + 2, g, .4, up + .1); comes(q + 5, h, -.3, up + .2); hits.push([q + 4.5, 'wow']); v.do('a_lift', null, { face: f }); act(v, 'laugh', 2, { face: a }); v.leave(); }
    a.until(up - .4, 'a_perch', { face: f }).do('a_lift', null, { face: f }); hits.push([up + .2, 'up'], [up + 2.4, 'clap']); a.do('a_softWave', null, { face: f }); const U = a.cur.u; a.to(p(.45, .1), { line: true, v: .8 }).do('h_pick', 1, { face: p(.55, -.25) }); bag.key(a.cur.u - .5, S.hold(a, 'l', { up: true })); a.leave(); ring(S, p, 4, 9, U, hits, { r: 3.0 }); S.cheer(up + 1.5, 10).draw(8, U, 12, { film: .6, share: .4 }).risk('distract', 'show', 6, U, 12, .45);
  } },

  // Has not woken up yet and will not be told.
  dreamer: { at: 'mid', stars: ['act:dreamer'], make(S, p) {
    const d = S.star('act:dreamer'), f = p(0, FACE), hits = []; let x = -2.1; d.enter(4, p(x, .5)); const n = 2 + Math.floor(S.R(0, 2)); let end = 0;
    for (let k = 0; k < n; k++) { // somebody waits for a bus, a friend, better weather. Now they are a pillow
      const h = S.who(), at = p(-1.15 + k * 1.35, .1 + (k % 2) * .5), by = p(-1.15 + k * 1.35 + .50, .1 + (k % 2) * .5); h.enter(k * 2, at); d.to(by, { v: .75 }).do('a_drowse', S.R(1.4, 2.6), { face: p(-1.15 + k * 1.35 + .5, FACE), pin: true }); const u = d.cur.u; h.until(u - 1, S.one(['phone', 'waitWatch', 'waitShift', 'look']), { face: p(-1.15 + k * 1.35, FACE) }); h.until(u + .4, 'stand', { face: p(-1.15 + k * 1.35, FACE) }); const len = S.R(5, 9), hf = { face: p(-1.15 + k * 1.35, FACE), pin: true }; d.do('a_shoulder', len, { pin: true }); hits.push([u + 2, 'laugh']); h.do('look3', 1.6, hf); act(h, S.one(['shrug', 'a_whoMe', 'a_shrink']), 2, hf); const way = S.one(['go', 'wake', 'hush']);
      if (way === 'hush') { h.do('a_hush', null, hf).until(d.cur.u, 'stand', hf); d.do('yawn', null, { pin: true }).do('laugh', null, { face: h }); act(h, 'waveHi', 2, { face: d }); h.leave(); } else if (way === 'go') { h.until(d.cur.u - .4, 'waitWatch', hf); h.leave(); d.do('startle', .8).do('rub', 2.2).do('yawn', null); hits.push([d.cur.u - 3, 'laugh']); } else { h.until(d.cur.u, 'stand', hf); act(h, S.one(['a_shoo', 'argue']), 2.2, { face: d }); d.do('startle', .8, { face: h }); act(d, S.one(['h_bow', 'a_blush']), 2, { face: h }); h.leave(); } end = d.cur.u;
    }
    if (S.chance(.5)) { const g = S.who(); g.enter(end + 1, p(1.2, 1.2)); d.do('a_drowse', 3, { face: f }).to(p(2.2, .8), { v: .7 }); act(g, 'point', 2, { face: d }); act(g, 'laugh', 2, { face: d }); g.leave(); } ring(S, p, 3, 8, end, hits, { r: 2.9, arc: 1.6 }); d.leave(); S.draw(6, end, 8, { film: .5, share: .25 }).risk('distract', 'show', 6, end, 8, .3);
  } },

  // Everybody gets the same thirty seconds. Hardly anybody gets the nod.
  audition: { at: 'open', stars: ['act:critic'], make(S, p) {
    const c = S.star('act:critic'), hits = [], f = p(0, FACE), seat = p(0, 0), st = S.dress('stool', S.put(seat), { until: 100 }); S.solid(-1e4, 1e4, seat, .25, st); S.prop('notebook').key(-1e4, S.hold(c, 'l', { y: .01 })); S.prop('pencil').key(-1e4, S.hold(c, 'r', { y: .02, rx: .5 })); c.enter(0, p(0, .50)).do('a_measure', null, { face: f }).until(9, 'a_notes', { face: f }); const spot = p(0, 1.95), n = 3 + Math.floor(S.R(0, 2)), stars = shuffled(S, RIVALS.filter((k) => k !== 'act:stilts')), Q = [];
    for (let i = 0; i < n; i++) { const pro = i > 0 && S.chance(.34), v = pro ? S.star(stars[i]) : S.who(); v.pro = pro; v.enter(2 + i * 2.2, p(1.55 + i * .62, 1.75 - i * .12)); Q.push(v); if (v.person === 'act:conductor') baton(S, v); }
    let u = 9; Q.forEach((v, i) => { // the queue moves up one place at a time
      for (let j = i; j > 0; j--) { v.until(Q[i - j].go ?? v.cur.u, S.one(['stand', 'waitShift', 'waitWatch', 'a_count', 'neckRoll']), { face: spot }); v.to(p(1.55 + (j - 1) * .62, 1.75 - (j - 1) * .12), { line: true, v: .8 }); } const t0 = Math.max(u, v.cur.u + .2); v.until(t0, 'fixCoat', { face: spot }).to(spot, { line: true, v: 1.1 }); v.go = v.cur.u; c.until(v.cur.u, 'a_notes', { face: f });
      const list = v.pro ? TRICK[v.person] : ['a_airViolin', 'a_airGuitar', 'dance', 'dance2', 'a_airDrum', 'a_sing', 'a_scarves', 'a_twirl', 'a_onSpot', 'dance3', 'a_plead']; act(v, 'h_bow', 2, { face: c }); const s0 = v.cur.u; act(v, S.one(list), S.R(4, 6), { face: c }); if (v.cur.u - s0 < 4) act(v, S.one(list), 4, { face: c }); const good = v.pro ? S.chance(.7) : S.chance(.35); c.until(v.cur.u - 2.4, 'foldArms', { face: v }); act(c, 'a_notes', 2.6, { face: v }); const w = c.cur.u; v.until(w + .8, 'stand', { face: c });
      if (good) { act(c, S.one(['a_grudge', 'a_grudge', 'applaud']), 2.4, { face: v }); hits.push([w + 1, 'clap']); act(v, S.one(['a_wow', 'laugh', 'a_twirl', 'h_bow']), 2.4, { face: c }); } else { act(c, S.one(['a_shoo', 'a_huff', 'a_noThanks']), 2.4, { face: v }); hits.push([w + 1.4, S.one(['laugh', 'sour'])]); act(v, S.one(['a_tears', 'a_huff', 'shrug', 'argue', 'a_faint']), 2.6, { face: c }); } u = Math.max(c.cur.u, v.cur.u) + .3; v.leave();
    });
    if (S.chance(.5)) { c.until(u + 1, 'look', { face: f }).do('look', 1.4, { face: p(-5, 1) }).do('look2', 1.4, { face: p(5, 1) }).do('dance', 4, { face: f }); hits.push([c.cur.u - 2, 'wow']); act(c, 'a_shrink', 2, { face: f }); } const U = c.cur.u; ring(S, p, 5, 7, U, hits, { r: 3.6, arc: 1.4, center: [-1.0, .2], face: p(0, 1) }); c.leave(); S.cheer(U, 9, { share: .5 }).draw(8, U, 13, { film: .4, share: .35 }).risk('distract', 'show', 6, U, 13, .4);
  } },

  // Two of them on one corner. That cannot go well, and then it does.
  duel: { at: 'open', stars: RIVALS, make(S, p) {
    const [A, B] = shuffled(S, RIVALS).slice(0, 2).map((k) => S.star(k)), hits = [], f = p(0, FACE), ax = p(-1.15, 0), bx = p(1.15, 0); for (const a of [A, B]) if (a.person === 'act:conductor') baton(S, a); A.enter(0, ax).do('stand', .6, { face: f }); act(A, S.one(TRICK[A.person]), 5, { face: f }); B.enter(3, bx); act(B, S.one(['foldArms', 'look2', 'a_measure']), 3, { face: A }); let u = Math.max(A.cur.u, B.cur.u); const n = 2 + Math.floor(S.R(0, 2));
    for (let i = 0; i < n; i++) for (const [a, b] of [[B, A], [A, B]]) { if (i === n - 1 && a === A && S.chance(.4)) break; a.until(u, 'look', { face: b }); act(a, S.one(TRICK[a.person]), S.R(3.6, 5.5), { face: f }); hits.push([a.cur.u - .8, S.one(['wow', 'clap', 'laugh'])]); b.until(u + .8, 'look', { face: a }); act(b, S.one(['foldArms', 'a_huff', 'shrug', 'a_measure', 'look2']), 2.4, { face: a }); b.until(a.cur.u, 'look', { face: a }); u = Math.max(a.cur.u, b.cur.u) + .2; }
    const peace = S.chance(.65), tall = [A, B].some((a) => a.person === 'act:stilts'); A.until(u, 'look', { face: B }); B.until(u, 'look', { face: A }); if (peace) { if (!tall) { A.to(p(-.47, .1), { line: true, v: .9 }); B.to(p(.47, .1), { line: true, v: .9 }); const w = Math.max(A.cur.u, B.cur.u); for (const [a, b] of [[A, B], [B, A]]) a.until(w, 'stand', { face: b }).do('a_shake', 2.4, { face: b }); } for (const [a, b] of [[A, B], [B, A]]) { bow(a, { face: b }); act(a, S.one(TRICK[a.person]), 5, { face: f }); bow(a, { face: f }); } } else { act(A, 'a_huff', 2.4, { face: B }); act(B, S.one(['a_huff', 'a_faint', 'a_shoo']), 2.4, { face: A }); }
    const U = Math.max(A.cur.u, B.cur.u); hits.push([U - 1, peace ? 'clap' : 'laugh']); ring(S, p, 8, 4, U, hits, { r: 3.3, arc: 2.1 }); A.leave({ dir: -1 }); B.leave({ dir: 1 }); S.cheer(U - 1, 14).draw(4, U, 16, { film: .55, share: .55 }).risk('distract', 'show', 3, U, 15, .6);
  } },

  // All of them, in a row, straight through everybody's evening.
  parade: { at: 'open', stars: ['act:stilts', 'act:band', 'act:conductor'], make(S, p) {
    const E = S.exit({ min: 30, max: 140, far: true }), pool = shuffled(S, ['act:toy', 'act:mime', 'act:bubbles', 'act:diva', 'act:bush', 'act:magic', 'act:dreamer']).slice(0, 3), L = ['act:conductor', 'act:stilts', 'act:band', ...pool].map((k) => S.star(k)), v = .85, at = p(0, .4), gap = 1.75; let X; for (let i = 0; i < 4; i++) { X = S.exit({ min: 30, max: 140, far: true, not: E }); if ((X.z - S.z) * (E.z - S.z) < 0) break; }
    baton(S, L[0]); concertina(S, L[2]); L.forEach((a, i) => { const off = i > 2 ? (i % 2 ? .45 : -.45) : 0, clip = a.K.gait.walk; a.enter(i * gap / v, at, { exit: E, v, clip, off, even: true }); }); const stop = L[L.length - 1].cur.u + .5; // the head of the line waits for its tail
    L.forEach((a, i) => { const th = lerp(-1.1, 1.1, i / (L.length - 1)), t = p(Math.sin(th) * 1.7, Math.cos(th) * 1.0 - .6); a.to(t, { v: 1, clip: a.K.gait.walk, line: true }).until(stop + 2, S.one(['look', 'stand']), { face: p(Math.sin(th) * 6, 7) }); act(a, a.person === 'act:band' ? 'a_squeeze' : a.person === 'act:conductor' ? 'a_conductBig' : S.one(TRICK[a.person]), 6, { face: p(Math.sin(th) * 5, 7) }); if (a.person === 'act:band') a.do('a_squeeze', 5, { rate: 1.2 }); else act(a, S.one(TRICK[a.person]), 5); a.until(stop + 15, 'stand', { face: p(0, 7) }); bow(a, { face: p(Math.sin(th) * 5, 7) }); });
    const U = Math.max(...L.map((a) => a.cur.u)) + .3, tail = []; for (let i = 0; i < 4; i++) { const w = S.who(); w.enter(4 + i * 2, p(-2.4 + i * 1.6, 2.7 + (i % 2) * .5)); watch(S, w, stop + 8, p(0, 0), MUSIC); act(w, 'applaud', 2, { face: p(0, 0) }); tail.push(w); }
    L.forEach((a, i) => { a.until(U + i * gap / v, 'stand', { face: p(0, 7) }); a.leave({ exit: X, v, clip: a.K.gait.walk, off: i > 2 ? (i % 2 ? .45 : -.45) : 0, even: true }); }); tail.forEach((w, i) => { const u = U + (L.length + i * .7) * gap / v; watch(S, w, u, p(0, 0), MUSIC); if (i < 3) w.leave({ exit: X, v, clip: S.one(['walkBop', 'walkStrut', 'walkArms']), off: i % 2 ? .5 : -.4 }); else w.do('waveBig', null, { face: L[0] }).leave(); });
    S.cheer(stop + 14, 22).draw(2, U + 10, 24, { film: .6, share: .7 }).risk('distract', 'show', 0, U + 14, 22, .75);
  } },

  // Somebody with no plan at all goes for a walk, and meets people.
  stroll: { at: 'mid', stars: ['act:stilts', 'act:mime', 'act:toy', 'act:magic', 'act:bubbles', 'act:diva', 'act:critic', 'act:skater', 'act:conductor', 'act:dreamer'], make(S, p) { wander(S, p, S.one(ACTS.stroll.stars)); } },
  stroll2: { at: 'open', stars: ['act:stilts', 'act:skater', 'act:toy', 'act:critic', 'act:mime', 'act:diva', 'act:pigeons', 'act:bronze', 'act:bush'], make(S, p) { wander(S, p, S.one(ACTS.stroll2.stars)); } },
};

/** A long way on foot with three to five encounters. What comes of them depends on who meets whom. */
function wander(S, p, kind) {
  const a = S.star(kind), g = a.K.gait, E = S.exit({ min: 45, max: 150, far: true }), tall = kind === 'act:stilts', T = a.K.temper, n = 3 + Math.floor(S.R(0, 3)); if (kind === 'act:conductor') baton(S, a); if (kind === 'act:critic') S.prop('notebook').key(-1e4, S.hold(a, 'l', { y: .01 })); if (kind === 'act:toy') S.prop('key', null, 1.25).key(-1e4, spun(S.hold(a, 'chest', { y: .06, z: -.165 }), (u) => u * .8)); a.enter(0, p(0, 0), { v: g.v, clip: g.walk });
  for (let i = 0; i < n; i++) {
    const c = [a.cur.x, a.cur.z], v = S.who(), D = tall ? 1.25 : .95; let pt = c; if (i) { pt = S.ahead(c, E, S.R(7, 11)); a.to(pt, { v: g.v, clip: g.walk }); pt = [a.cur.x, a.cur.z]; } const U = a.cur.u, nx = S.ahead(pt, E, D + .1), l = Math.hypot(nx[0] - pt[0], nx[1] - pt[1]) || 1, at = [pt[0] + (nx[0] - pt[0]) / l * D, pt[1] + (nx[1] - pt[1]) / l * D]; v.enter(U + S.R(-3, .4), at); const w = Math.max(U, v.cur.u); v.until(w, S.one(['stand', 'look', 'phone', 'waitWatch']), { face: a }); a.until(w + .1, 'stand', { face: v });
    const ways = tall ? ['tip', 'tip', 'wobble', 'photo', 'show', 'cross'] : kind === 'act:critic' ? ['judge', 'judge', 'judge', 'shake'] : kind === 'act:dreamer' ? ['nap', 'startle', 'nap'] : kind === 'act:bronze' ? ['photo', 'show', 'shake'] : ['greet', 'photo', 'five', 'dance', 'gift', 'cross', 'show', 'shake', 'copy'], way = S.one(ways), like = (x, L, sec = 2.4) => act(x, S.one(L), sec, { face: x === a ? v : a });
    if (way === 'tip' || way === 'greet') { like(a, T.greet.length ? T.greet : ['waveHi']); like(v, ['waveHi', 'h_bow', 'a_wow', 'laugh']); like(a, T.like); }
    else if (way === 'wobble') { a.do('stiltWobble', null, { face: v }); like(v, ['startle', 'a_wow']); like(v, ['laugh', 'applaud']); a.do('stiltTip', null, { face: v }); }
    else if (way === 'photo') { const s = S.one([-1, 1]), side = [pt[0] + (at[1] - pt[1]) / D * .62 * s * (tall ? 1.15 : 1), pt[1] - (at[0] - pt[0]) / D * .62 * s * (tall ? 1.15 : 1)], c2 = S.who(), far = [pt[0] + (at[0] - pt[0]) / D * 2.6, pt[1] + (at[1] - pt[1]) / D * 2.6]; c2.enter(w, far); like(v, ['point', 'a_beckon', 'waveHi']); v.to(side, { line: true, v: .9 }); const t = Math.max(v.cur.u, c2.cur.u) + .3; v.until(t, 'stand', { face: c2 }).do('a_pose', 3.6, { face: c2 }); c2.until(t, 'look', { face: a }).do('photo', 3.4, { face: a }).do(S.one(['waveHi', 'laugh']), null, { face: v }); a.until(t, 'look', { face: c2 }); act(a, S.one(tall ? ['stiltTip'] : ['a_pose', ...T.like]), 3.6, { face: c2 }); act(v, 'laugh', 2, { face: a }); c2.leave(); }
    else if (way === 'five') { a.do('a_highFive', null, { face: v }); v.do('a_highFive', null, { face: a }); like(v, ['laugh', 'a_wow']); }
    else if (way === 'shake') { a.do('a_shake', 2.4, { face: v }); v.do('a_shake', 2.4, { face: a }); like(v, ['waveHi', 'shrug', 'laugh']); }
    else if (way === 'dance') { like(v, ['a_whoMe']); a.until(v.cur.u, 'a_beckon', { face: v }); if (S.chance(.7)) { const t = v.cur.u; v.do('a_twoStep', 6.5, { face: a }); a.until(t, 'stand', { face: v }).do('a_twoStep', 6.5, { face: v }).do('a_twirl', null, { face: v }); like(v, ['applaud', 'laugh', 'h_bow']); } else { like(v, ['a_noThanks', 'a_shrink']); like(a, T.sour.length ? T.sour : ['shrug']); } }
    else if (way === 'gift') { const t = S.prop('flower', S.one([PAL.white, PAL.red, PAL.cab, PAL.cream]), 1.25), u = a.cur.u; t.key(u - .1, S.hold(a, 'r', { up: true, y: .03, rx: .25 })); a.do('h_give', 1.7, { face: v }); const yes = S.chance(.75); if (yes) { t.key(u + .95, S.hold(v, 'r', { up: true, y: .03, rx: .25 }), { blend: .3 }); v.until(u + 1.7, 'stand', { face: a }).do('stand', 1.6, { face: a }); like(a, T.like); } else { like(v, ['a_noThanks', 'a_huff']); t.key(a.cur.u + 1.2, S.put([pt[0] + .3, pt[1] + .1], { y: .02, rx: H }), { blend: .5 }); t.hide(a.cur.u + 40); like(a, T.sour.length ? T.sour : ['shrug']); } }
    else if (way === 'show') { act(a, S.one(TRICK[kind] || ['h_bow']), 5, { face: v }); v.until(a.cur.u - 2, 'look', { face: a }); like(v, ['a_wow', 'applaud', 'laugh', 'shrug']); S.cheer(a.cur.u, 6, { a, share: .5 }); }
    else if (way === 'copy') { const c1 = S.one(['shrug', 'a_huff', 'laugh', 'waveHi', 'a_blush']); for (let k = 0; k < 2; k++) { v.until(Math.max(v.cur.u, a.cur.u), 'stand', { face: a }); like(v, [k ? 'a_whoMe' : c1]); a.until(v.cur.u - .6, 'look', { face: v }); like(a, [k ? 'a_whoMe' : c1]); } v.until(a.cur.u - .5, 'look', { face: a }); like(v, ['laugh', 'a_huff']); }
    else if (way === 'cross') { like(v, ['argue', 'a_shoo', 'a_huff']); like(a, T.sour.length ? T.sour : ['shrug']); }
    else if (way === 'judge') { a.do('a_measure', null, { face: v }); like(v, ['shrug', 'a_shrink', 'a_whoMe', 'fixCoat']); a.do('a_notes', 3, { face: v }); like(a, ['a_grudge', 'a_huff', 'a_shoo']); like(v, ['argue', 'a_huff', 'laugh', 'a_tears']); }
    else if (way === 'nap') { a.do('a_drowse', 5.6, { face: v }); v.until(w + 1.5, 'look', { face: a }); like(v, ['a_hush', 'a_giggle', 'shrug']); if (S.chance(.5)) { v.do('h_clap', 1.2, { face: a }); a.do('startle', .8, { face: v }); } a.do('yawn', null); }
    else { like(v, ['a_wow', 'point']); v.do('h_clap', 1.4, { face: a }); a.until(v.cur.u - 1, 'a_drowse').do('startle', .8, { face: v }).do('rub', 2); like(v, ['laugh', 'shrug']); }
    if (tall || i % 2 === 0) S.draw(w, w + 8, 9, { a, film: .5, share: .35 }); v.leave();
  }
  a.leave({ exit: E, v: g.v, clip: g.walk }); S.risk('distract', 'show', 0, a.end, 8, .3, { a });
}
/** Those who can also do it with their back to a shop window, the audience to the left and right of them and the pavement open in front. */
for (const k of ['mime', 'bronze', 'toy', 'band', 'magic', 'bubbles', 'bush', 'diva', 'orchestra', 'pigeons', 'dreamer', 'duel', 'shadow', 'stroll', 'stroll2']) ACTS[k].wall = true;
/** Metres round the middle that belong to the act alone. */
for (const [k, r] of Object.entries({ mime: 1.9, bronze: 1.3, toy: 1.6, band: 1.5, magic: 1.5, bubbles: 1.4, diva: 1.6, orchestra: 1.5, skater: 2.3, pigeons: 1.7, audition: 1.3, duel: 1.7 })) ACTS[k].stage = r;
export const ACT_TYPES = Object.keys(ACTS);
