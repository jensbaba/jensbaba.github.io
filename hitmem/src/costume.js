// WHAT THE STREET ARTISTS WEAR. Hats and pieces nobody else in the wardrobe has. wear.js hands over its tools and mixes these in with its own, so a look asks
// for them by the same fields as for everything else (the looks themselves are in game/artists.js).
//   hat 'top' | 'nightcap' | 'leaves'
//   bow       colour: a tie in a bow, at the throat            braces    colour: over both shoulders, crossed behind
//   sash      colour: from one shoulder to the other hip       patches   [colours]: squares sewn on the coat, front and back
//   rouge     colour: a round spot on either cheek             tear      colour: a small drop under one eye
//   medals    colour: two rows of buttons with a bar between   leaves    [colours]: leaves all over coat, sleeves and hood
//   stilts    { cloth, band, wood, high }: trousers that go on down over stilts, instead of shoes
//   skates    { boot, wheel }: four wheels under either trainer
//   ruff      colour: a pleated collar                   cape      [outside, inside]: hangs from the shoulders to the knee
//   drum      [shell, skin, metal]: a bass drum on the back with a cymbal on top, on two straps
import { PAL } from './style.js';
import { ring, mix, rng } from './kit.js';

const PI = Math.PI, TAU = PI * 2, HALF = PI / 2;

export function costume(K) {
  const { curve, lerp, ss, add, unit, worn, patch, densify, strap, CROWN, frontOf, backOf, armAt, brim } = K, open = { capStart: false, capEnd: false };
  const at3 = (form, a, y) => { const p = form(a, y), q = form(a + .03, y), r = form(a, y + .006), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; let n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); if (n[0] * p[0] + n[2] * (p[2] + .004) < 0) n = n.map((x) => -x); return { p, n }; };
  /** One leaf: b = where it grows, d = the way it points, n = away from what it lies on. Both sides, a fold along the middle. */
  function leaf(b, p, d, n, l, w, lift) {
    const s = unit([d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]]), P = (along, side, up) => [0, 1, 2].map((i) => p[i] + d[i] * along + s[i] * side + n[i] * up), a = P(0, 0, .002), m = P(l * .48, 0, lift * .55 + .003), t = P(l, 0, lift), L = P(l * .42, -w, lift * .30 + .008), R = P(l * .42, w, lift * .30 + .008);
    for (const f of [[a, R, m], [m, R, t], [a, m, L], [L, m, t]]) b.face(f, n); for (const f of [[a, R, t], [a, t, L]]) b.face(f, n.map((x) => -x));
  }

  const hats = {
    top(b, H, lod, col, trim, g) { // a tall hat, a shade wider at the top, the brim rolled up at the sides
      const n = lod ? 12 : 32, base = Array.from({ length: n }, (_, j) => { const a = j / n * TAU, p = H.form(a, CROWN(Math.abs(Math.atan2(Math.sin(a - HALF), Math.cos(a - HALF))))[0] + .004), l = Math.hypot(p[0], p[2]) || 1, o = .010 + g + .012 * ss(.2, -.6, Math.sin(a)); return [p[0] + p[0] / l * o, p[1], p[2] + p[2] / l * o]; }); // the hair needs room at the back
      const row = (k, y, w = 0) => base.map(([x, y0, z]) => { const c = ss(.05, .15, y), r = .1035 + g, l = Math.hypot(x, z + .006) || 1; return [lerp(x, x / l * r, c) * k, lerp(y0, .186 + y, w), lerp(z, (z + .006) / l * r * 1.06 - .006, c) * k]; });
      b.paint(col, { gloss: .22 }); b.loft([row(.985, 0), row(1, .010, .25), row(.985, .045, 1), row(.975, .085, 1), row(.985, .125, 1), row(1.02, .160, 1), row(1.035, .170, 1), row(1.02, .1745, 1), row(.90, .1755, 1), row(.45, .1750, 1)], { capStart: false });
      brim(b, H.form, CROWN, lod, (a) => .040 + .004 * Math.abs(Math.sin(a)) + .010 * ss(.2, -.6, Math.sin(a)), (a) => .006 * Math.abs(Math.sin(a)) - .012 * Math.abs(Math.cos(a)), g + .003);
      b.paint(trim, { gloss: .15 }); b.loft([row(1.0, .012, .3), row(1.022, .016, .5), row(1.018, .046, 1), row(.99, .050, 1)], open);
    },
    nightcap(b, H, lod, col, trim, g) { // knitted, too long, over to one side and down behind the ear
      const n = lod ? 10 : 28; b.paint(col); worn(b, H.form, CROWN, [[0, .003], [0, .012 + g], [.35, .017 + g], [.70, .020 + g], [.92, .021 + g], [1, .019 + g]].slice(lod ? 1 : 0), n);
      const T = [[.004, .236, -.010], [.012, .272, -.030], [.044, .286, -.054], [.082, .254, -.074], [.103, .204, -.082], [.110, .150, -.082]], R = [.060, .052, .040, .029, .020, .013]; b.tube(T, (k) => { const q = k * (R.length - 1), i = Math.min(R.length - 2, Math.floor(q)); return lerp(R[i], R[i + 1], q - i); }, lod ? 6 : 14);
      b.paint(trim); worn(b, H.form, CROWN, [[0, .004], [0, .015 + g], [.5, .019 + g], [1, .017 + g], [1, .006]], n, { top: (lo) => lo + .030, capEnd: false }); b.ball({ r: .023, x: .111, y: .134, z: -.082, seg: lod ? 6 : 12, rows: lod ? 4 : 8 });
    },
    /** Leaves over a hood that is up (look.hoodUp); they leave the face free. */
    leaves(b, H, lod, col, trim) {
      const r = rng(91), tones = [col, trim, mix(col, trim, .5), mix(col, PAL.ochre, .22)], q = lod ? 1.8 : 1, edge = curve([[0, .206], [.45, .194], [.80, .158], [1.02, .100], [1.14, .050], [1.24, .014], [PI, .004]]);
      for (let v = .010; v < .240; v += .0165 * q) for (let k = 0, N = Math.max(4, Math.round((lod ? 9 : 21) * Math.sqrt(Math.max(.10, 1 - (Math.max(0, v - .13) / .108) ** 2)))); k < N; k++) {
        const a = (k + r() * .7) / N * TAU, d = Math.abs(Math.atan2(Math.sin(a - HALF), Math.cos(a - HALF))); if (v < edge(d)[0] + .004) continue; const p = H.form(a, v), u = unit([p[0], (p[1] - .125) * .8, p[2] + .01]), tw = (r() - .5) * 1.3, dn = unit([-u[0] * u[1] + Math.cos(a + HALF) * tw, -1 + u[1] * u[1] - (v > .20 ? .2 : 0), -u[2] * u[1] + Math.sin(a + HALF) * tw]);
        b.paint(tones[Math.floor(r() * 4)], { gloss: .10, k: .86 + r() * .3 }); leaf(b, add(p, u, .029), dn, u, (.044 + r() * .018) * q, (.0150 + r() * .005) * q, .013 + r() * .016);
      }
      b.paint(tones[0]); if (!lod) for (const s of [1, -1]) b.tube([[s * .020, .250, .004], [s * .034, .292, .010], [s * .046, .316, .022]], (k) => .0042 - .002 * k, 5); // two twigs
      if (!lod) for (const s of [1, -1]) for (let i = 0; i < 3; i++) { b.paint(tones[i], { gloss: .1 }); leaf(b, [s * (.030 + i * .008), .280 + i * .017, .008 + i * .007], unit([s * (i % 2 ? .9 : .2), .5, i % 2 ? .3 : 1]), unit([-s * .4, .8, .3]), .036, .011, .006); }
    },
  };

  /** On the head, in head units. */
  function face(b, H, lod, L) {
    if (lod) return; const f = frontOf(H.form), spot = (x, y, r, q = 1) => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 12 * TAU) * r, y + Math.sin(i / 12 * TAU) * r * q]);
    if (L.rouge != null) { b.paint(L.rouge); for (const s of [1, -1]) b.at({ sx: s }, () => patch(b, f, spot(.0400, .0845, .0100), { off: .0011, th: .002, bevel: .0004, inner: [.5] })); }
    if (L.tear != null) { b.paint(L.tear); patch(b, f, [[.0300, .1010], [.0338, .0915], [.0300, .0835], [.0262, .0915]], { off: .0012, th: .002, bevel: .0004 }); }
  }

  /** On the body. */
  function extras(b, D, W, L, lod, front) {
    const hi = !lod, T = D.top, q = D.shoulder[0] / .194, y = D.hipY, h = (v) => T - (1.52 - v) * (q < .9 ? .93 : 1), back = backOf(D.coat);
    if (L.sash != null) { b.paint(L.sash, { gloss: .15 }); strap(b, D.coat, [[-.110, h(1.36), false], [-.112, h(1.470), false], [-.104, h(1.500), true], [-.074, h(1.400), true], [.010, h(1.250), true], [.098, h(1.090), true], [.150, h(1.010), true], [.150, h(.985), false], [.080, h(1.060), false], [-.020, h(1.200), false], [-.100, h(1.350), false]].map(([x, v, f]) => [x * q, v, f]), .030 * q, .0100, lod); }
    if (L.braces != null) { b.paint(L.braces, { gloss: .1 }); for (const s of [1, -1]) strap(b, D.coat, [[s * .040, y + .090, false], [s * .070, h(1.280), false], [s * .094, h(1.440), false], [s * .100, h(1.500), true], [s * .092, h(1.420), true], [s * .080, h(1.260), true], [s * .078, y + .090, true]].map(([x, v, f]) => [x * q, v, f]), .0125, .0085, lod); }
    if (L.bow != null) { // knot and two wings
      const v = T - .034; b.paint(L.bow, { gloss: .12 }); for (const s of [1, -1]) b.at({ sx: s }, () => patch(b, front, densify([[.004, v - .010], [.030, v - .027], [.056, v - .025], [.060, v], [.056, v + .025], [.030, v + .023], [.004, v + .010]], hi ? .018 : 9), { off: .0200, th: .014, bevel: .003, inner: hi ? [.6] : [], puff: .005 }));
      patch(b, front, [[-.0095, v - .013], [.0095, v - .013], [.0095, v + .013], [-.0095, v + .013]], { off: .0275, th: .012, bevel: .003 });
    }
    if (L.medals != null) for (let i = 0; i < (lod ? 3 : 5); i++) { // the front of a parade coat
      const v = h(1.420) - i * (lod ? .150 : .080), w = (.112 - i * .009) * q; b.paint(L.medals, { gloss: .45, k: 1.05 }); patch(b, front, densify([[-w, v - .007], [w, v - .007], [w, v + .007], [-w, v + .007]], hi ? .03 : 9), { off: .0135, th: .012, bevel: .002 });
      if (hi) for (const s of [1, -1, 0]) patch(b, front, Array.from({ length: 10 }, (_, k) => [s * w + Math.cos(k / 10 * TAU) * .0125, v + Math.sin(k / 10 * TAU) * .0125]), { off: .0200, th: .013, bevel: .003, inner: [.5], puff: .002 });
    }
    if (L.patches) { // whoever mends a coat for thirty years ends up with another one
      const r = rng(17), P = [[-.085, 1.33, .046, 1], [.080, 1.205, .040, 1], [-.070, 1.060, .050, 1], [.095, .900, .052, 1], [-.105, .780, .048, 1], [.030, .705, .040, 1], [.070, 1.330, .050, 0], [-.075, 1.170, .052, 0], [.060, .960, .052, 0], [-.080, .800, .050, 0]];
      P.forEach(([x, v, s, f], i) => { v = h(v); if (v - s < D.hem + .02) return; const t = (r() - .5) * .5, c = Math.cos(t) * s, n = Math.sin(t) * s; b.paint(L.patches[i % L.patches.length]); patch(b, f ? front : back, densify([[x * q - c, v - n - c * .8], [x * q + c, v + n - c * .8], [x * q + c - n, v + n + c * .8], [x * q - c - n, v - n + c * .8]], hi ? .03 : 9), { off: .0060, th: .008, bevel: .0015, inner: hi ? [.6] : [] }); });
    }
    if (L.ruff != null) { // pleats standing round the neck
      const { rx, rz, cz } = D.collar, n = lod ? 16 : 56, R = (r, v, w) => Array.from({ length: n }, (_, j) => { const a = j / n * TAU, z = j % 2 ? w : -w; return [Math.cos(a) * (rx + r), T + v + z - Math.sin(a) * .012, cz + Math.sin(a) * (rz + r)]; });
      b.paint(L.ruff); b.loft([R(-.006, -.004, 0), R(.022, .004, .004), R(.052, .003, .011), R(.053, -.002, .011), R(.022, -.006, .004), R(-.006, -.016, 0)], open);
    }
    if (L.cape) { // open at the front, wide at the hem, always clear of the coat
      const [out, into] = L.cape, n = lod ? 9 : 26, low = L.capeHem ?? .60, m = lod ? 5 : 16, a0 = .42, F = (v, o) => { const u = ss(T - .02, low, v), a1 = lerp(a0 + .22, a0 - .30, u); return Array.from({ length: n }, (_, j) => { const a = a1 - (PI + 2 * a1) * j / (n - 1), p = D.coat(a, Math.max(D.hem + .01, Math.min(T - .012, v))), fold = lod ? 0 : .011 * u * Math.cos(j * 1.9), g = .020 + .060 * u + fold + o; return [p[0] + Math.cos(a) * g, v, p[2] + Math.sin(a) * g]; }); };
      const vs = Array.from({ length: m + 1 }, (_, i) => lerp(T + .004, low, (i / m) ** .85)); const O = vs.map((v) => F(v, .006)), I = vs.map((v) => F(v, -.002)).reverse();
      b.paint(out); b.loft([...O, ...I], { ...open, closed: false, colorAt: (r) => (r > m ? into : out) });
      b.paint(out); strap(b, D.coat, [[.110 * q, T - .030, true], [.125 * q, T - .040, false], [.090 * q, T - .058, false], [0, T - .072, false], [-.090 * q, T - .058, false], [-.125 * q, T - .040, false], [-.110 * q, T - .030, true]], .014, .012, lod);
    }
    if (L.drum) {
      const [shell, skin, metal] = L.drum, r = .235, z = D.coat(-HALF, h(1.24))[2] - .125, v = h(1.21), n = lod ? 14 : 36; b.at({ y: v, z, rx: HALF }, () => {
        b.paint(shell, { gloss: .25 }); b.lathe([[r, -.080], [r, .080]], n, open); b.paint(metal, { gloss: .5 }); for (const e of [1, -1]) b.lathe([[r - .004, e * .066], [r + .010, e * .068], [r + .010, e * .088], [r - .012, e * .092]].slice().sort((x, w) => x[1] - w[1]), n, open);
        b.paint(skin); b.lathe([[0, -.084], [r - .004, -.084], [r - .004, .084], [0, .084]], n);
      });
      b.paint(metal, { gloss: .6, k: 1.1 }); b.tube([[0, v + r - .02, z], [0, v + r + .10, z - .035]], .008, 6); b.at({ y: v + r + .075, z: z - .035, rx: .16 }, () => { b.lathe([[0, .004], [.030, .012], [.115, -.002], [.115, -.005], [.030, .006], [0, 0]], n); b.at({ y: .022 }, () => b.lathe([[0, .012], [.030, .006], [.115, .018], [.115, .015], [.030, 0], [0, .004]], n)); });
      b.paint(mix(shell, PAL.ink, .5)); for (const s of [1, -1]) strap(b, D.coat, [[s * .125, h(1.13), true], [s * .150, h(1.17), false], [s * .118, h(1.34), false], [s * .098, h(1.470), false], [s * .094, h(1.500), true], [s * .092, h(1.42), true]].map(([x, w, f]) => [x * q, w, f]), .020, .0100, lod);
    }
    if (L.leaves) {
      const r = rng(53), C = L.leaves, k = lod ? 2.0 : 1, y1 = T - .010, put = (p, n, down, l) => { b.paint(C[Math.floor(r() * C.length)], { gloss: .10, k: .82 + r() * .34 }); leaf(b, add(p, n, .003), down, n, l, l * (.33 + r() * .06), .014 + r() * .022); };
      for (let v = D.hem + .010; v < y1; v += .030 * k) { const N = Math.round((lod ? 9 : 22) * (v > T - .12 ? .72 : 1)); for (let j = 0; j < N; j++) { const a = (j + r() * .8) / N * TAU, { p, n } = at3(D.coat, a, Math.min(y1, v + r() * .02)), t = (r() - .5) * 1.4, d = unit([Math.cos(a + HALF) * t, -1, Math.sin(a + HALF) * t]), e = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; put(p, n, unit([d[0] - n[0] * e, d[1] - n[1] * e, d[2] - n[2] * e]), (.052 + r() * .026) * (lod ? 1.7 : 1)); } }
      for (const s of [1, -1]) b.at({ sx: s }, () => { const keep = b.skin; b.skin = W.arm(s, false); for (let t = .075; t < D.cuff - .035; t += .032 * k) { const { p, d } = armAt(D, t), rad = lerp(.058, .050, t / D.cuff) * (q < .9 ? .92 : 1), N = lod ? 4 : 7; for (let j = 0; j < N; j++) { const a = (j + r() * .8) / N * TAU, u = unit([d[1], -d[0], 0]), w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], n = unit([0, 1, 2].map((i) => u[i] * Math.cos(a) + w[i] * Math.sin(a))), tw = (r() - .5) * 1.2; put(add(p, n, rad), n, unit([0, 1, 2].map((i) => d[i] + (w[i] * Math.cos(a) - u[i] * Math.sin(a)) * tw)), (.046 + r() * .020) * (lod ? 1.7 : 1)); } } b.skin = keep; });
    }
  }

  /** Below the trousers. */
  function stilts(b, D, W, S, lod) {
    const n = lod ? 9 : 20, top = D.kneeY - .06, low = -S.high, step = lod ? .20 : .10, x = D.hipX;
    for (const s of [1, -1]) b.at({ sx: s }, () => {
      b.skin = W.leg(s); const R = []; let i = 0; for (let v = top; v > low + .075; v -= step) { const k = (top - v) / (top - low), rx = lerp(.074, .060, k), rz = lerp(.080, .066, k); R.push([v, rx, rz, i % 2]); R.push([Math.max(low + .070, v - step + .0005), lerp(rx, .060, step), lerp(rz, .066, step), i % 2]); i++; }
      const rows = R.map(([v, rx, rz]) => ring({ x, y: v, z: .002, rx, rz, n })), u = R[R.length - 1]; b.paint(S.cloth).loft(rows, { capStart: false, capEnd: false, colorAt: (r) => (R[r][3] ? S.band : S.cloth) });
      b.paint(mix(S.cloth, PAL.ink, .6)).loft([ring({ x, y: u[0], z: .002, rx: u[1], rz: u[2], n }), ring({ x, y: u[0] + .010, z: .002, rx: u[1] - .008, rz: u[2] - .008, n }), ring({ x, y: u[0] + .03, z: .002, rx: .02, rz: .02, n })], { capStart: false });
      b.paint(S.wood, { gloss: .2 }); b.loft([ring({ x, y: low + .16, z: 0, rx: .022, rz: .022, n: 8 }), ring({ x, y: low + .045, z: 0, rx: .022, rz: .022, n: 8 })]);
      b.paint(PAL.ink, { gloss: .2 }); b.loft([[low + .052, .024], [low + .044, .032], [low + .010, .036], [low, .032]].map(([v, r]) => ring({ x, y: v, z: 0, rx: r, rz: r, n: lod ? 6 : 12 })));
    });
  }
  /** Under a trainer of size k. */
  function skates(b, D, W, S, lod, k) {
    for (const s of [1, -1]) b.at({ sx: s }, () => {
      b.skin = W.shoe(s); b.paint(PAL.steel, { gloss: .5 }); b.box({ w: .044, h: .014, d: .20 * k + .02, x: D.hipX, y: -.012, z: .056 * k, ch: .003 });
      for (const z of [-.030, .118]) { b.paint(PAL.steel, { gloss: .5 }); b.box({ w: .030, h: .026, d: .030, x: D.hipX, y: -.036, z: z * k, ch: .004 }); b.paint(S.wheel, { gloss: .3 }); for (const e of [1, -1]) b.at({ x: D.hipX + e * .032, y: -.042, z: z * k, rz: HALF }, () => b.lathe([[.018, -.013], [.028, -.011], [.030, 0], [.028, .011], [.018, .013]], lod ? 7 : 14)); }
      if (!lod) { b.paint(S.wheel); b.at({ x: D.hipX, y: -.020, z: .200 * k, rx: HALF }, () => b.cyl({ r: .017, h: .026, seg: 10, ch: .004 })); } // the stopper
    });
  }
  return { hats, face, extras, stilts, skates };
}
/** How far a pair of skates lifts whoever stands on them. */
export const SKATE_LIFT = .072;
