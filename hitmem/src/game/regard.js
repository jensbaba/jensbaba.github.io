// WHAT THEY THINK OF YOU. The street artists have a temper (artists.js) and this lays it over whatever they are doing: they greet you when you come close, are pleased
// when you stay to watch, take offence when you push or run past, and every one of them does it in their own way. It never moves anybody: it only bends a gesture,
// a turn of the body and a look over their part for a moment, and only on this screen, so a party still sees the same show.
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** What may be interrupted: waiting, looking, and things they do for themselves. Anything with a partner or a thing in the air goes on. */
const CALM = /^(stand|look|listen|wait|foldArms|tapFoot|phone|film|h_statue|a_(toy|beckon|squeeze|measure|perch|hide|drowse|conduct|onSpot|wall|notes|sing|skateDance|peek|softWave))\d?$/;
const pick = (L) => L[Math.floor(Math.random() * L.length)];

export class Regard {
  constructor(a) { this.a = a; this.T = a.K.temper; this.clip = null; this.from = 0; this.dur = 1; this.rest = -1; this.met = -1e9; this.near = 0; this.seen = 0; this.sore = 0; this.k = 0; this.echo = 0; this.beat = 0; this.eye = { x: 0, y: 1.6, z: 0 }; this.lay = (t, o) => this.over(t, o); }
  /** Starts a gesture if they are able to at this moment. */
  start(t, list, calm = true) {
    const a = this.a, C = a.K.clips, u = t - a.scene.T0, g = a.segs[a.i]; if (!list || !list.length || !g || g.move || u < a.start || u > a.end) return false; if (calm && !(CALM.test(g.clip) || g.hold != null)) return false;
    const c = pick(list), D = C[c]; if (!D || !this.T.hands && !a.free(u, u + 3)) return false; const n = D.once ? D.dur : 2.6; if (g.u1 - u < n * .75 + .3 || u - g.u0 < .5) return false; this.clip = c; this.once = D.once; this.from = t; this.dur = D.once ? D.dur : Math.min(n, g.u1 - u - .2); return true;
  }
  /** me: the player { x, z, y, yaw, speed, on, inside }, armed: something in the hand that frightens people. */
  update(t, dt, me, armed) {
    const a = this.a, o = a.o, T = this.T; if (this.clip && t > this.from + this.dur) { this.clip = null; } if (o.hide || !me || !me.on || me.inside || a.gone) { this.near = this.seen = 0; this.k = this.echo = 0; return; }
    const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz), v = me.speed || 0, facing = d > .01 ? (Math.sin(me.yaw) * dx + Math.cos(me.yaw) * dz) / d : 0; this.d = d; this.v = v; this.eye.x = me.x; this.eye.z = me.z; this.eye.y = (me.y || 0) + 1.6; // you look along -z at yaw 0
    this.near = d < 4.4 ? this.near + dt : d > 6 ? 0 : this.near; this.sore = Math.max(0, this.sore - dt / 12); const watches = d < 7.5 && v < .5 && facing > .7; this.seen = watches ? this.seen + dt : Math.max(0, this.seen - dt * 2); this.k += ((d < 5.5 ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 3));
    const g = a.segs[a.i]; this.echo += ((T.mirror && !this.clip && g && !g.move && d < 5 && v > .7 && CALM.test(g.clip) && a.free(t - a.scene.T0, t - a.scene.T0 + 1) ? 1 : 0) - this.echo) * (1 - Math.exp(-dt * 6)); if (this.echo > .01) this.beat += dt * clamp(v, .8, 5) * .62;
    if (this.clip || t < this.rest || d > 9) return; const again = (s) => { this.rest = t + s; };
    if (T.still && d < 1.7) { if (g && g.clip === 'a_hide' ? this.start(t, ['a_spring'], false) : this.start(t, ['a_statueWake'], true)) { this.sore = 0; again(16); return; } }
    if (T.asleep && g && g.clip === 'a_drowse' && (d < 1.1 || v > 4 && d < 2.6)) { if (this.start(t, ['startle'])) { again(9); return; } }
    if (armed && d < 8 && facing > .5) { if (this.start(t, T.fear || T.still ? T.fear : T.nerve > .5 ? ['cower', 'handsUp'] : T.mirror ? ['handsUp'] : ['handsUp', 'startle'])) { again(5); return; } }
    if (d < .95 || v > 3.6 && d < 1.9) { this.sore += .5; if (this.start(t, v > 3.6 && T.nerve > .4 ? ['startle', ...T.sour] : T.sour)) { again(7 - 4 * T.nerve); return; } }
    if (d < 4.2 && v < 3 && t - this.met > 45 && this.near > .4) { if (this.start(t, this.sore > .4 ? T.sour : T.greet)) { this.met = t; again(4 + 3 * Math.random()); return; } if (!T.greet.length) this.met = t; }
    if (this.seen > 6 + 5 * (1 - T.warm)) { if (this.start(t, this.sore > .5 ? T.sour : T.like)) { this.seen = 0; again(8 + 10 * (1 - T.warm)); } }
  }
  /** Laid over the part: crowd.js calls it after at(), happenings.js for the things they hold. */
  over(t, o) {
    if (o.hide) return false; const C = this.a.K.clips; if (this.k > .02 && !o.gaze && !o.pin) { o.gaze = this.eye; o.gazeK = .8 * this.k; }
    let c = this.clip, k = 0, ph = 0; if (c && t >= this.from && t <= this.from + this.dur) { const w = t - this.from, f = this.once ? .30 : .38; k = Math.min(ss(0, f, w), ss(this.dur, this.dur - f - .12, w)); ph = this.once ? clamp(w / this.dur) : w / C[c].dur; } else if (this.echo > .01) { c = 'a_onSpot'; k = this.echo; ph = this.beat; if (!C[c]) return false; } if (k < .002) return false;
    if (o.mix > .5 && o.clip2) { o.clip = o.clip2; o.phase = o.phase2; } o.clip2 = c; o.phase2 = ph; o.mix = k; o.gaze = this.eye; o.gazeK = Math.max(o.gazeK, .85 * k);
    if (!this.T.still) { const to = wrap(Math.atan2(this.eye.x - o.x, this.eye.z - o.z) - o.yaw); if (Math.abs(to) < 2.2) o.yaw += to * k * .8; } return false; // the lean stays
  }
}
