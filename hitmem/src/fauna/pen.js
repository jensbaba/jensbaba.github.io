// PEN: writes down what one animal does, second by second, and reads it back for any moment. A track depends only on the numbers that went
// into it, so everybody in a party sees the same animal do the same thing. Reactions to one player are tracks too, but private ones.
import { ss } from '../sculpt.js';
import { Route } from '../paths.js';
import { PI, TAU } from './rig.js';

const sin = Math.sin, cos = Math.cos, wrap = (a) => a - TAU * Math.round(a / TAU), lerp = (a, b, k) => a + (b - a) * k, clamp = (v) => Math.max(0, Math.min(1, v));
const STAY = 0, TURN = 1, GO = 2, FLY = 3, CLIMB = 4, WHEEL = 5;
/** Metres a second in the air. */
export const WING = { pigeon: 8.5, sparrow: 6.5, starling: 8.5, gull: 7, crow: 7, hawk: 9 };
const GLIDES = new Set(['gull', 'hawk', 'crow']);

export class Pen {
  /** clips: those of the species. r: random numbers to draw from. */
  constructor(kind, clips, size, r, t, x, y, z, yaw) { Object.assign(this, { kind, clips, size, r, t, x, y, z, yaw, t0: t, segs: [], i: 0, bird: kind in WING, trunk: null }); }
  has(c) { return c in this.clips; }
  speed(c) { const k = this.clips[c]; return k.travel / k.dur * this.size; }
  add(s) { s.a = this.t; this.t += s.d; s.b = this.t; this.segs.push(s); return this; }
  /** One clip, on the spot, for so many seconds. A clip that plays once is played once, then `rest` fills what is left. */
  stay(clip, secs, rest = 'stand') {
    if (!(secs > .02)) return this; const c = this.clips[clip] ? clip : 'stand', C = this.clips[c], at = this.trunk;
    if (C.once) { const d = Math.min(secs, C.dur); this.add({ m: at ? CLIMB : STAY, d, clip: c, p0: 0, x: this.x, y: this.y, z: this.z, yaw: this.yaw, ...at }); return secs - d > .05 ? this.stay(rest, secs - d) : this; }
    return this.add({ m: at ? CLIMB : STAY, d: secs, clip: c, p0: this.r(), x: this.x, y: this.y, z: this.z, yaw: this.yaw, ...at });
  }
  /** The clip from start to end, n times. */
  say(clip, n = 1) { const C = this.clips[clip]; if (C) for (let i = 0; i < (C.once ? n : 1); i++) { this.stay(clip, C.dur * (C.once ? 1 : n)); this.segs[this.segs.length - 1].p0 = 0; } return this; }
  until(t, clip = 'stand') { return this.stay(clip, t - this.t); }
  face(yaw) {
    const d = wrap(yaw - this.yaw); if (Math.abs(d) < .12) { return this; } const n = Math.abs(d) / (this.bird || this.size * this.clips.walk.travel < .15 ? 7 : 3.6) + .12; this.add({ m: TURN, d: n, clip: 'walk', p0: 0, x: this.x, y: this.y, z: this.z, yaw: this.yaw, dy: d }); this.yaw += d; return this;
  }
  look(x, z) { return this.face(Math.atan2(x - this.x, z - this.z)); }
  /** How long go() would take. */
  cost(x, z, clip = 'walk') { return Math.hypot(x - this.x, z - this.z) / this.speed(clip) + .5; }
  go(x, z, clip = 'walk') { const d = Math.hypot(x - this.x, z - this.z); if (d < .02) return this; if (clip !== 'drag') this.look(x, z); else this.look(2 * this.x - x, 2 * this.z - z); return this.along(null, clip, x, z, d); }
  /** A way of several points: a Route, or a list [[x, z], …] that begins here. */
  way(rt, clip = 'walk') { const R = rt instanceof Route ? rt : new Route(rt); if (R.len < .05) return this; this.face(R.heading(0)); const e = R.at(R.len, {}); return this.along(R, clip, e.x, e.z, R.len, R.heading(R.len)); }
  along(rt, clip, x, z, d, yaw = this.yaw) { const c = this.has(clip) ? clip : 'walk', v = this.speed(c); this.add({ m: GO, d: d / v, clip: c, p0: 0, x: this.x, y: this.y, z: this.z, yaw: this.yaw, x1: x, z1: z, rt, len: d }); this.x = x; this.z = z; this.yaw = yaw; return this; }
  /** Through the air to x, y, z. h: how high the arc is; up / down: leaves from, or comes down to, a place to stand on. */
  fly(x, y, z, { h = null, yaw = null, up = true, down = true, slow = 1 } = {}) {
    const dx = x - this.x, dz = z - this.z, dy = y - this.y, L = Math.hypot(dx, dz, dy), flat = Math.hypot(dx, dz), v = WING[this.kind] * slow, dir = flat > .1 ? Math.atan2(dx, dz) : this.yaw, end = yaw ?? dir + (this.r() - .5) * .8;
    if (up) { this.face(dir + wrap(this.yaw - dir) * .4); this.stay('takeoff', this.clips.takeoff.dur); } const H = h ?? Math.min(2.4, .25 + L * .13), d = Math.max(.12, (L + H * .8) / v + (up ? .35 : 0) + (down ? .55 : 0));
    // A curve that leaves the way the bird is heading and comes in the way it will stand.
    const c0 = flat * (up ? .55 : 1), c1 = flat * (yaw === null ? .7 : .35); this.add({ m: FLY, d, clip: 'fly', p0: this.r(), x: this.x, y: this.y, z: this.z, yaw: this.yaw, x1: x, y1: y, z1: z, ax: sin(this.yaw) * c0, az: cos(this.yaw) * c0, bx: sin(end) * c1, bz: cos(end) * c1, dir, end, H, up, down, flat, glides: GLIDES.has(this.kind) }); this.x = x; this.y = y; this.z = z; this.yaw = end; return this;
  }
  /** Round and round in the air. lead: the circle of the one they follow, so that a flock turns as one. */
  wheel(cx, cz, R, turns, dir = 1, lift = 0, soar = false, lead = R, e = null) { const a0 = Math.atan2(this.x - cx, this.z - cz), v = WING[this.kind]; this.add({ m: WHEEL, d: TAU * lead * Math.abs(turns) / v, clip: 'fly', p0: this.r(), cx, cz, R, a0, w: dir * v / lead, y: this.y, lift, soar, e: e ?? this.r() * 6 }); const a = a0 + dir * TAU * turns; this.x = cx + sin(a) * R; this.z = cz + cos(a) * R; this.y += lift; this.yaw = a + dir * PI / 2; return this; }
  /** Up or down a trunk: tree = { x, z, at(y) → [x, z, r] }. a: the side of the trunk; spin 0 head up, PI head down. */
  climb(tree, y1, a1 = null, clip = 'trot') {
    const now = this.trunk; let a0 = now ? now.a1 : Math.atan2(this.x - tree.x, this.z - tree.z); const y0 = now ? now.y1 : 0; if (!now) { this.face(a0 + PI); this.yaw = a0 + PI; } const to = a1 === null ? a0 : a0 + wrap(a1 - a0), up = y1 >= y0, v = this.speed('trot') * 1.1, dist = Math.hypot(y1 - y0, (to - a0) * .14), s0 = now ? now.s1 : 0, tilt = Math.atan2((to - a0) * .14, y1 - y0 + 1e-6), s1 = Math.abs(y1 - y0) < .02 ? s0 : s0 + wrap(tilt - s0);
    this.trunk = null; const base = { tree, a0, a1: to, y0, y1, s0, s1 }; this.add({ m: CLIMB, d: Math.max(.1, dist / v), clip, p0: 0, len: dist, go: true, ...base }); this.y = y1; void up;
    if (y1 <= .001) { const q = tree.at(0), r = q[2] + .30; this.x = q[0] + sin(to) * r; this.z = q[1] + cos(to) * r; this.y = tree.y; this.yaw = to; } else this.trunk = { tree, a0: to, a1: to, y0: y1, y1, s0: s1, s1 }; return this;
  }
  /** Is it in the air when the track ends? */
  get aloft() { const s = this.segs[this.segs.length - 1]; return !!s && (s.m === WHEEL || (s.m === FLY && !s.down)); }
  hint(t) { const S = this.segs; let i = this.i; if (i >= S.length || S[i].a > t) i = 0; while (i < S.length - 1 && S[i].b <= t) i++; return this.i = i; }
  /** Fills o with x, y, z, yaw, pitch, roll, spin, clip, phase. False outside the track. */
  at(t, o) {
    const S = this.segs; if (!S.length) return false; const s = S[this.hint(t)], u = Math.max(0, t - s.a), k = clamp(u / s.d), C = this.clips[s.clip]; o.pitch = o.roll = o.spin = 0; o.clip = s.clip; o.phase = s.p0 + u / C.dur; o.moving = false; o.air = false; o.tree = null; o.rest = s.m === STAY;
    if (s.m === STAY) { o.x = s.x; o.y = s.y; o.z = s.z; o.yaw = s.yaw; }
    else if (s.m === TURN) { o.x = s.x; o.y = s.y; o.z = s.z; o.yaw = s.yaw + s.dy * ss(0, 1, k); o.phase = Math.abs(s.dy) * k * .5; }
    else if (s.m === GO) { const q = k * s.len; if (s.rt) s.rt.at(q, o); else { o.x = lerp(s.x, s.x1, k); o.z = lerp(s.z, s.z1, k); o.yaw = s.yaw; } o.y = s.y; o.phase = q / (C.travel * this.size); o.moving = true; }
    else if (s.m === CLIMB) {
      const e = s.go ? k : 0, y = lerp(s.y0, s.y1, e), a = lerp(s.a0, s.a1, e), q = s.tree.at(Math.max(0, y)), on = ss(0, .22, y), r = q[2] + .30 * (1 - on) - .010 * on; o.x = q[0] + sin(a) * r; o.z = q[1] + cos(a) * r; o.y = s.tree.y + y; o.yaw = a + PI; o.pitch = -PI / 2 * on; o.tree = s.tree; o.ta = a; o.ty = y; o.spin = lerp(s.s0, s.s1, ss(0, Math.min(1, .25 / s.d), k)); if (s.go) { o.phase = k * s.len / (C.travel * this.size); o.moving = true; }
    } else if (s.m === WHEEL) { const a = s.a0 + s.w * u, R = s.R * (1 + .10 * sin(u * .5 + s.e) * ss(0, 1.6, u) * ss(0, 1.6, s.d - u)); o.x = s.cx + sin(a) * R; o.z = s.cz + cos(a) * R; o.y = s.y + s.lift * k + .5 * sin(u * .8 + s.e) * (s.soar ? .4 : 1) * ss(0, 1.5, u) * ss(0, 1.5, s.d - u); o.yaw = a + Math.sign(s.w) * PI / 2; o.roll = -Math.sign(s.w) * Math.min(.55, 4 / s.R) * ss(0, .5, u); o.air = true; if (s.soar ? sin(u * .45 + s.e) > -.6 : sin(u * .9 + s.e) > .82) { o.clip = 'glide'; o.phase = u / 3; } }
    else { // in the air: gathers speed, holds it, and slows before the landing
      const f = s.up ? k * k * (1.9 - .9 * k) : k, g = s.down ? 1 - (1 - f) ** 1.25 : f, e = lerp(f, g, k), arc = sin(PI * clamp(e)), e2 = e * e, e3 = e2 * e, h = 3 * e2 - 2 * e3, h0 = e3 - 2 * e2 + e, h1 = e3 - e2, dh = 6 * (e - e2), d0 = 3 * e2 - 4 * e + 1, d1 = 3 * e2 - 2 * e; o.x = s.x + (s.x1 - s.x) * h + s.ax * h0 + s.bx * h1; o.z = s.z + (s.z1 - s.z) * h + s.az * h0 + s.bz * h1; o.y = lerp(s.y, s.y1, e) + s.H * Math.max(0, arc) ** .85 + (s.up ? .05 * (1 - k) * this.size * ss(0, .1, k) : 0);
      const vx = (s.x1 - s.x) * dh + s.ax * d0 + s.bx * d1, vz = (s.z1 - s.z) * dh + s.az * d0 + s.bz * d1; o.yaw = s.flat > .3 ? Math.atan2(vx, vz) : s.yaw + wrap(s.end - s.yaw) * k; if (s.up) o.yaw = s.yaw + wrap(o.yaw - s.yaw) * ss(0, .1, k); if (s.down) o.yaw += wrap(s.end - o.yaw) * ss(.9, 1, k); o.roll = clamp(1 - Math.abs(k - .5) * 2) * .5 * clamp(wrap(s.dir - s.yaw) * -.5 + .5) - .25 * clamp(1 - Math.abs(k - .5) * 2); o.air = true; const rem = s.b - t;
      if (s.down && rem < .62) { o.clip = 'brake'; o.phase = u / this.clips.brake.dur; } else if ((s.glides ? k > .3 && sin(u * .9 + s.p0 * 6) > -.35 : s.d > 2.2 && k > .4 && sin(u * 1.4 + s.p0 * 6) > .72)) { o.clip = 'glide'; o.phase = u / 3; }
    }
    return t >= this.t0;
  }
}
export { wrap };
