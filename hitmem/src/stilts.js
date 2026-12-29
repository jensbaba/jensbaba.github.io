// ON STILTS. A second, small set of clips for somebody who stands .74 m higher than everybody else. The upper body borrows from the ordinary clips; the legs are
// long and nearly straight, swing from the hip and never quite stand still.
export const STILT = .74;
const TAU = Math.PI * 2, LEGS = /^(root|[lr](Thigh|Shin|Foot))$/;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, frac = (x) => x - Math.floor(x);
const without = (P, re, k = 1) => ({ rot(n, x = 0, y = 0, z = 0) { if (!re.test(n)) P.rot(n, x * k, y * k, z * k); }, move(n, x = 0, y = 0, z = 0) { if (!re.test(n)) P.move(n, x * k, y * k, z * k); } });
const arm = (P, s, u, f, h = [0, 0, 0]) => { const p = s > 0 ? 'l' : 'r'; P.rot(p + 'UpperArm', u[0], s * (u[2] || 0), s * u[1]); P.rot(p + 'ForeArm', f[0], -s * (f[1] || 0), s * (f[2] || 0)); P.rot(p + 'Hand', h[0], h[1], s * h[2]); };

export function stiltClips(base) {
  const C = base.clips, pos = Object.fromEntries(base.bones.map((b) => [b.name, b.pos])), hip = pos.lThigh[1], A = hip - pos.lShin[1], B = pos.lShin[1] + STILT, L = A + B, out = {}, sin = Math.sin;
  const upper = (name, ph, P, k = 1) => { const c = C[name] || C.stand; c.pose(c.once ? clamp(ph) : frac(ph), without(P, LEGS, k)); };
  /** One leg with its foot z ahead of the hip and h above the ground, for a body dx to the side. */
  const leg = (P, s, z, h, dx, y) => { const p = s > 0 ? 'l' : 'r', H = L + y - h, D = Math.min(L * .9995, Math.hypot(H, z)), k = Math.PI - Math.acos(clamp((A * A + B * B - D * D) / (2 * A * B), -1, 1)), t = Math.atan2(-z, H) - Math.atan2(B * sin(k), A + B * Math.cos(k)); P.rot(p + 'Thigh', t, 0, -dx / L); P.rot(p + 'Shin', k, 0, 0); const c = s > 0 ? 'L' : 'R', f = Math.min(0, t); P.rot('coatF' + c, f * 1.15 - .02, 0, 0); P.rot('coat' + c, t * .3, 0, 0); P.rot('coatB' + c, Math.max(0, t) * .8, 0, 0); };
  const root = (P, dx, y) => P.move('root', dx, STILT + y, 0);
  /** Little steps on the spot, one foot and the other. */
  const tread = (ph, P, k = 1) => { const w = TAU * ph, dx = -.045 * k * sin(w), l = Math.max(0, sin(w)) ** 2 * k, r = Math.max(0, -sin(w)) ** 2 * k, y = -.006; root(P, dx, y); leg(P, 1, .03 * l, .055 * l, dx, y); leg(P, -1, .03 * r, .055 * r, dx, y); P.rot('spine', 0, 0, -.05 * k * sin(w)); };
  const quiet = (k, P) => { root(P, .02 * sin(TAU * k), -.004); leg(P, 1, .02, 0, .02 * sin(TAU * k), -.004); leg(P, -1, -.02, 0, .02 * sin(TAU * k), -.004); };
  const stride = (ph, P, a, lift, sway) => {
    const w = TAU * ph, dx = sway * sin(w), foot = (p) => { p = frac(p); if (p < .5) return [a * (1 - 4 * p), 0]; const q = (p - .5) * 2; return [-a * Math.cos(Math.PI * q) * (1 + .16 * sin(Math.PI * q) * Math.cos(Math.PI * q)), lift * sin(Math.PI * q) ** 1.4]; }, l = foot(ph), r = foot(ph + .5), st = l[1] ? r[0] : l[0], y = Math.sqrt(L * L - st * st) - L - .003;
    root(P, dx, y); leg(P, 1, l[0], l[1], dx, y); leg(P, -1, r[0], r[1], dx, y); P.rot('spine', .02, .10 * Math.cos(w), -.35 * dx); P.rot('head', 0, -.06 * Math.cos(w), 0);
  };
  const balance = (P, o, f, w = 0) => { for (const s of [1, -1]) arm(P, s, [-.12 - .10 * s * sin(w), o + .07 * s * sin(w + 1)], [-.34, f], [0, 0, .1]); };
  const add = (name, frames, dur, pose, o = {}) => { out[name] = { frames, dur, pose, once: false, ...o }; };

  add('stand', 36, 3.4, (ph, P) => { upper('stand', ph, P, .5); tread(ph, P); balance(P, .20, .10, TAU * ph); });
  add('walk', 36, 1.9, (ph, P) => { upper('stand', 0, P, .4); stride(ph, P, .36, .10, .042); balance(P, .34, .05, TAU * ph); }, { stride: 1.44 });
  add('run', 30, 1.15, (ph, P) => { upper('stand', 0, P, .4); stride(ph, P, .50, .15, .03); P.rot('spine', .10, 0, 0); balance(P, .85, -.1, TAU * ph * 2); }, { stride: 2.0 });
  // Everything a body does above the belt, over the little steps.
  for (const n of ['look', 'look2', 'look3', 'stand2', 'listen', 'argue', 'talkA', 'talkB', 'h_clap', 'h_juggle', 'h_wave', 'point', 'dance', 'handsUp', 'a_beckon', 'film', 'phone']) if (C[n] && !C[n].once) add(n, 32, Math.max(2.4, C[n].dur), (ph, P) => { upper(n, ph, P); tread(ph, P, n === 'dance' ? 1.6 : 1); }, { touch: C[n].touch });
  for (const n of ['laugh', 'shrug', 'waveHi', 'waveBig', 'applaud', 'startle', 'a_flourish', 'a_handKiss', 'a_noThanks', 'a_wow', 'blowKiss']) if (C[n]?.once) add(n, 30, C[n].dur, (k, P) => { upper(n, k, P); quiet(k, P); }, { once: true, touch: C[n].touch });
  add('stiltTip', 34, 3.4, (k, P) => { upper('tipHat', k, P); quiet(k, P); P.rot('spine', .16 * ss(.25, .5, k) * ss(.85, .62, k), 0, 0); }, { once: true, touch: 'r' });
  add('stiltBow', 38, 4.0, (k, P) => { const b = ss(.08, .42, k) * ss(.94, .64, k); upper('stand', 0, P, .5); quiet(k, P); P.rot('spine', .62 * b, 0, 0); P.rot('chest', .34 * b, 0, 0); P.rot('head', .12 * b, 0, 0); arm(P, -1, [-.55 * b, .12], [-1.45 * b, .55 * b], [0, 0, 0]); arm(P, 1, [.35 * b, .75 * b + .1], [-.3, 0], [0, 0, .2 * b]); }, { once: true });
  add('stiltScold', 40, 4.2, (k, P) => { const b = ss(.06, .3, k) * ss(.96, .76, k), q = b * sin(TAU * 5 * k); upper('stand', 0, P, .5); quiet(k, P); P.rot('spine', .40 * b, 0, 0); P.rot('chest', .16 * b, 0, 0); P.rot('head', .20 * b, .10 * q, 0); arm(P, 1, [.10 * b, .62 * b + .08], [-1.55 * b, -.55 * b], [0, 0, 0]); arm(P, -1, [-1.10 * b + .07 * q, .14], [-1.05 * b + .16 * q, .1], [-.2 * b, 0, .2 * q]); }, { once: true });
  add('stiltWobble', 48, 4.0, (k, P) => { // nearly; and then not
    const b = ss(.02, .16, k) * ss(1, .74, k), w = TAU * 3.2 * k, dx = .13 * b * sin(w) * (1 - .5 * k), z = .16 * b * Math.cos(w * .8); upper('stand', 0, P, .5); root(P, dx, -.02 * b); leg(P, 1, .02 + z, .05 * b * Math.max(0, sin(w)), dx, -.02 * b); leg(P, -1, -.02 - z, .05 * b * Math.max(0, -sin(w)), dx, -.02 * b); P.rot('spine', .16 * b * Math.cos(w * 1.1), 0, -.30 * b * sin(w)); P.rot('head', -.1 * b, 0, .2 * b * sin(w));
    for (const s of [1, -1]) arm(P, s, [-.3 * b * Math.cos(w * 1.6 + s), .25 + b * (.95 + .45 * s * sin(w * 1.4))], [-.35, 0], [0, 0, .3 * b * sin(w * 2)]);
  }, { once: true });
  add('cower', 28, 2.6, (ph, P) => { const w = TAU * ph; tread(ph * 2, P, .8); P.rot('spine', .30, .1 * sin(w), 0); P.rot('head', .15, .3 * sin(w), 0); for (const s of [1, -1]) arm(P, s, [-1.0, .25], [-1.7, .5], [0, 0, 0]); });
  // Over they go, all in one piece, round the ends of the stilts; the hands come first.
  const down = (k, P) => { const u = k ** 2.1, f = 1.44 * u, b = Math.max(0, ss(.96, 1, k)) * .0; root(P, 0, -L + L * Math.cos(f) - b); P.move('root', 0, 0, L * sin(f)); P.rot('root', f, 0, 0); P.rot('lThigh', -.02, 0, .03); P.rot('rThigh', .03, 0, -.05); P.rot('spine', -.12 * u, 0, 0); P.rot('head', -.55 * ss(.2, 1, k), .3 * ss(.7, 1, k), 0); const a = ss(.1, .75, k), w = sin(TAU * 2 * k) * (1 - k); for (const s of [1, -1]) arm(P, s, [-2.55 * a, .50 * a + .4 * w * s], [-.35 * a, .1], [.1 * a, 0, 0]); };
  add('fall', 30, 1.25, down, { once: true }); add('dead', 8, 5, (ph, P) => { down(1, P); P.rot('chest', .010 * sin(TAU * ph), 0, 0); });
  return out;
}
