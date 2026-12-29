// ONE CLOCK, AND FRIENDS WHO WALK SMOOTHLY. Used by net.js, main.js and play.js.
//
// shared   the clock of the party. The city is worked out from the time, so two computers whose clocks differ by a second would see every car in another place.
// Sync     finds out how far this computer's clock is from that of whoever has been in the party longest. Nobody asks anybody anything: every message
//          carries when it was sent and, for each of the others, how long their messages seem to take. From those two the difference follows.
// Track    a friend's last few messages. He is drawn a moment ago, between two of them, so he never stops and starts with the network.
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export const shared = {
  off: 0, aim: 0, // seconds this computer's clock is behind the party's: as used now, and as last measured
  now() { return Date.now() / 1000 + this.off; },
  /** Runs a little faster or slower until it is right. free: nobody is watching the street, so set it at once. */
  step(dt, free = false) { const d = this.aim - this.off; if (d) this.off = free || Math.abs(d) > 5 || Math.abs(d) < .001 ? this.aim : this.off + clamp(d, -.04 * dt, .04 * dt); },
};

const SPAN = 20000; // ms: the quickest message of the last one or two spans counts
export class Sync {
  constructor() { this.L = new Map(); this.off = Math.round(shared.off * 1000); this.ok = false; }
  /** Something came in from `id`, sent with stamp s = [their clock, their distance to the party's clock, [[id, ms], ...]]; own = my id over there. */
  hear(id, s, own, at = Date.now()) {
    if (!s) return; let e = this.L.get(id); if (!e) this.L.set(id, e = { last: 0, min: Infinity, was: Infinity, from: at, n: 0, off: 0, back: null }); if (s[0] === e.last) return; e.last = s[0]; e.off = s[1]; e.n++;
    const d = at - s[0]; if (at - e.from > SPAN || Math.abs(d - e.min) > 60000 && e.n > 1) { e.was = Math.abs(d - e.min) > 60000 ? Infinity : e.min; e.min = Infinity; e.from = at; } e.min = Math.min(e.min, d);
    const q = s[2].find((v) => v[0] === own); e.back = q ? q[1] : null;
  }
  /** ids: everybody, longest here first. The first one's clock is the party's. */
  settle(ids, own) {
    for (const id of this.L.keys()) if (!ids.includes(id)) this.L.delete(id); if (ids[0] === own || !ids.length) { this.ok = true; return; }
    const e = this.L.get(ids[0]); if (!e || e.back === null || e.n < 3) return; this.off = Math.round((e.back - Math.min(e.min, e.was)) / 2 + e.off); this.ok = true; shared.aim = this.off / 1000;
  }
  /** Somebody is new here, or cannot measure me yet: talk more often for a moment. */
  get eager() { for (const e of this.L.values()) if (e.n < 8 || e.back === null) return true; return false; }
  stamp() { const L = []; for (const [id, e] of this.L) { const m = Math.min(e.min, e.was); if (Number.isFinite(m)) L.push([id, m]); } return [Date.now(), this.off, L]; }
}

export class Track {
  constructor() { this.L = []; this.base = null; this.late = .02; this.delay = .12; this.at = 0; this.o = [0, 0, 0, 0, 0]; this.c = [0, 0, 0, 0, 0, 0]; this.car = null; }
  /** ms: when it was sent, by the sender's own clock; at: seconds here; p = [x, y, z, yaw, speed]; c = the car or null. */
  put(ms, at, p, c) {
    const t = ms === null ? at : ms / 1000, d = at - t, L = this.L, gone = at - this.at; this.at = at;
    if (this.base === null || Math.abs(d - this.base) > 5) { this.base = d; this.late = .02; L.length = 0; } this.base = d < this.base ? d : Math.min(d, this.base + gone * .0005); this.late = Math.max(d - this.base, this.late * Math.exp(-gone / 6));
    if (L.length && t <= L[L.length - 1].t) return; L.push({ t, p, c }); if (L.length > 24) L.shift();
  }
  /** Where he was a moment ago: fills o (and c, when he drives). */
  read(at, dt) {
    const L = this.L, n = L.length, o = this.o; if (!n) return o; const want = clamp(this.late + .065, .08, .45); this.delay += clamp(want - this.delay, -.06 * dt, .3 * dt); const T = at - this.base - this.delay;
    let i = n - 1; while (i > 0 && L[i].t > T) i--; const a = L[i], b = L[i + 1] || null; let k = 0, q = a, r = b; if (b && T > a.t) { const from = Math.max(a.t, b.t - .12); k = clamp((T - from) / (b.t - from), 0, 1); } // after a silence only the last bit of the way counts
    else if (!b && i > 0 && T > a.t && a.t - L[i - 1].t < .3 && (a.p[4] > 0 || a.c)) { q = L[i - 1]; r = a; k = 1 + Math.min(T - a.t, .25) / (a.t - q.t); } // nothing newer came yet: on in the same direction, for a quarter of a second
    if (r && Math.hypot(r.p[0] - q.p[0], r.p[2] - q.p[2]) > 8) { q = r; r = null; }
    if (!r) for (let j = 0; j < 5; j++) o[j] = q.p[j]; else { for (let j = 0; j < 3; j++) o[j] = lerp(q.p[j], r.p[j], k); o[3] = q.p[3] + turn(q.p[3], r.p[3]) * Math.min(k, 1); o[4] = k < .5 ? q.p[4] : r.p[4]; }
    const c = r && k >= .5 ? r.c : q.c; if (!c) { this.car = null; return o; } const C = this.car = this.c, u = r && q.c && r.c && q.c[0] === r.c[0] ? q.c : c, v = u === c && c === q.c && r && r.c && r.c[0] === c[0] ? r.c : c;
    C[0] = c[0]; if (u === v) { for (let j = 1; j < 6; j++) C[j] = c[j]; } else { C[1] = lerp(u[1], v[1], k); C[2] = lerp(u[2], v[2], k); C[3] = u[3] + turn(u[3], v[3]) * k; C[4] = lerp(u[4], v[4], Math.min(k, 1)); C[5] = lerp(u[5], v[5], Math.min(k, 1)); } return o;
  }
}
