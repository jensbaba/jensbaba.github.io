// YOU RAN INTO SOMEBODY. What happens next is up to them. Everybody has a temper of their own (hot, shy, odd), and the harder and the more often you run into people, the further it goes:
// from a sorry to a hand on a sore shoulder, a row, somebody walking along to finish the row, a shove, a slap, a fist, a chase, a grudge that is settled later. Or they run from you,
// drop to the pavement, laugh, film it, make a dance of it. Never the same card twice within a while.
//   const S = new Bumps(brain, tools)      S.hit(t, w, me) you ran into walker w     S.hear(a, from, t) somebody else did     S.update(t, dt)
// The walker stays the walker: while a row lasts the body is steered from here (bends mode 'row'), afterwards it walks back to where its own route has got to.
// Intents: { type: 'knock', x, z, run } the bump itself · { type: 'smack', how: 'shove' | 'slap' | 'punch' | 'miss', x, z, px, pz } a hand arrived, or did not. A row never brings anybody down.

import { rng } from '../kit.js';
import { BOUNDS, groundY, isRoad } from '../layout.js';
import { PEOPLE } from '../people.js';
import { dice, holding, Tour } from '../paths.js';
import { LANDS } from '../clash.js';
import { Moments, STREET } from './moments.js';

export const ROW = { most: 8, hot: 3, rest: 7, chase: 4.95, floor: .22, shove: .05, slap: .07, punch: .15, reach: 1.25, lose: 24 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---- what one person can do, one thing at a time. A beat gets (row, seconds since it began, dt, t) and says true = done or 'lost' = you got away. -------------------------------------------

export const act = (clip, sec = 0, face = true) => (r, u, dt, t, S) => { const a = r.a; if (!r.on) { r.on = true; r.len = sec || S.dur(a, clip) * .94; a.play(clip, t, true); } S.stand(r, dt, face); return u > r.len; };
export const stare = (sec) => (r, u, dt, t, S) => { r.a.play('stand', t); S.stand(r, dt, true, 2.4); return u > sec; };
/** Up to you, d metres away; gives up after `most` seconds. */
export const come = (d, v, most, idle = 'stand') => (r, u, dt, t, S) => { const { a, P } = r; if (S.B.go(a, P.x, P.z, v, dt, t, d, idle, true) <= d + .22) return true; return u > most ? 'lost' : false; };
/** Walks along with you and goes on about it. */
export const along = (sec, d, clip) => (r, u, dt, t, S) => { const { a, P } = r, l = S.B.go(a, P.x, P.z, 2.5, dt, t, d, clip, true); if (l < d + .5) S.turn(r, dt); return u > sec ? true : l > 13 ? 'lost' : false; };
/** At a distance behind you, looking elsewhere whenever you look round. */
const tail = (sec, d) => (r, u, dt, t, S) => { const { a, P } = r, dx = a.px - P.x, dz = a.pz - P.z, l = Math.hypot(dx, dz) || 1, seen = (-Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / l > .5; r.blind = seen; if (seen && l < d + 5) { S.B.halt(a, dt); a.play(a.id % 2 ? 'phone' : 'look', t); } else S.B.go(a, P.x, P.z, 2.6, dt, t, d, 'stand', true); if (u > sec) { r.blind = false; return true; } return l > ROW.lose + 6 ? 'lost' : false; };
const chase = (sec) => (r, u, dt, t, S) => { const { a, P } = r, d = S.B.go(a, P.x, P.z, ROW.chase, dt, t, .85, 'c_guard', true); if (d < 1.2) return true; return u > sec || d > ROW.lose ? 'lost' : false; };
export const away = (sec, v = 4.4) => (r, u, dt, t, S) => { r.blind = u > .6; S.B.flee(r.T, r.a, r.P, dt, t, v); if (u > sec) { r.a.scared = false; r.a.goal = null; r.blind = false; return true; } return false; };
/** Round you with both fists up. */
const circle = (sec) => (r, u, dt, t, S) => {
  const { a, P } = r; a.play('c_guard', t); S.turn(r, dt, 7); const dx = a.px - P.x, dz = a.pz - P.z, d = Math.hypot(dx, dz) || 1; if (d > 3.2) return chase(6)(r, u, dt, t, S) === 'lost' ? 'lost' : false;
  const side = r.side ||= a.id % 2 ? 1 : -1, k = clamp((1.12 - d) * 2.4, -1.7, 1.3), v = Math.sin(u * 2.6) > -.2 ? .62 : .1; S.shift(a, (dx / d * k + dz / d * side * v) * dt, (dz / d * k - dx / d * side * v) * dt); return u > sec && d < 1.5;
};
/** A hand that is meant for you: shove, slap, jab, punch. Whoever steps out of the way in time is not there any more. */
export const hit = (clip) => (r, u, dt, t, S) => {
  const { a, P } = r, how = clip.slice(2), D = S.dur(a, clip); if (!r.on) { if (S.far(r) > ROW.reach) { if (S.B.go(a, P.x, P.z, 3.6, dt, t, .8, 'stand', true) > ROW.reach && u < 5) return false; if (u >= 5) return 'lost'; } r.on = true; r.at = t; r.hot = true; a.v = 0; a.play(clip, t, true); r.landed = false; }
  const w = S.since(t, r.at), land = LANDS[clip] * D; if (w < land * .8) S.turn(r, dt, 6); S.B.halt(a, dt); const l = S.far(r); if (w < land && l > .78) S.shift(a, (P.x - a.px) / l * Math.min(1.1, (l - .78) * 5) * dt, (P.z - a.pz) / l * Math.min(1.1, (l - .78) * 5) * dt);
  if (!r.landed && w >= land) { r.landed = true; r.got = l < ROW.reach && (Math.sin(a.ya) * (P.x - a.px) + Math.cos(a.ya) * (P.z - a.pz)) / l > .55; S.smack(r, r.got ? (how === 'jab' ? 'punch' : how) : 'miss', how === 'jab' ? .6 : 1); }
  return w > D * .95;
};
/** One of these, whichever fits what just happened. */
export const either = (test, yes, no) => (r, u, dt, t, S) => { r.beats.splice(r.i + 1, 0, ...(test(r, S) ? yes : no)); return true; };
export const got = (r) => r.got;
/** People round here look up. */
export const scene = (n) => (r, u, dt, t, S) => { S.onlookers(r, n, t); return true; };

// ---- the cards. w(m): how likely with this person, m = { run, again, hot, shy, odd, r }; hot: takes one of the few places for people who mean it -------------------------------------------

const CARDS = {
  // Nothing much
  sorry: { w: (m) => 1.3 * m.shy + .35, make: () => [act('c_sorry')] },
  shrug: { w: (m) => .7 - .3 * m.run, make: () => [act('shrug')] },
  sore: { w: (m) => .5 + .7 * m.run, make: (R) => [act('c_sore'), R() < .5 ? act('a_grudge') : stare(1.2)] },
  dust: { w: (m) => .75, make: () => [act('c_dust'), stare(.9)] },
  never: { w: (m) => .8, make: () => [stare(.5), act('c_waveOff')] },
  whoMe: { w: (m) => .5 * (1 - m.hot) + .1, make: () => [act('a_whoMe'), act('shrug')] },
  palm: { w: (m) => .5, make: () => [act('c_facepalm')] },
  stare: { w: (m) => .5 + .3 * m.hot, make: (R) => [stare(2.5 + R() * 3.5), act('a_huff')] },
  laugh: { w: (m) => .5 * m.odd + .3, make: (R) => [act('laugh', 2.4 + R() * 1.6), act('waveHi')] },
  drop: { w: (m) => .55 + .35 * m.run, make: (R) => [act('a_fumble', 0, false), act('c_pickUp', 0, false), R() < .5 ? act('angryArms') : act('c_facepalm')] },
  // Off their feet
  tumble: { w: (m) => 1.5 * m.run + .12, down: true, make: (R, m) => [scene(3), ...(m.hot > .6 ? [act('c_comeOn'), come(.9, 2.4, 5), hit('c_shove')] : m.shy > .6 ? [act('c_sorry')] : R() < .5 ? [act('c_dust'), act('rage', 3.6)] : [act('c_sore'), act('laugh', 2.2)])] },
  tumbleChase: { w: (m) => .9 * m.run * m.hot, hot: true, down: true, make: (R) => [scene(3), act('c_fistShake'), chase(9 + R() * 6), hit(R() < .5 ? 'c_punch' : 'c_shove'), act('c_dustHands')] },
  // Words
  rant: { w: (m) => .8 * m.hot + .25, make: (R) => [act('angryArms'), act(R() < .5 ? 'argue' : 'rage', 3 + R() * 2.5), act('c_waveOff')] },
  followRant: { w: (m) => .9 * m.hot, hot: true, make: (R) => [act('angryArms'), along(8 + R() * 7, 1.15, 'argue'), scene(2), act(R() < .5 ? 'c_facepalm' : 'c_fistShake')] },
  comeOn: { w: (m) => .8 * m.hot, hot: true, make: (R) => [come(.95, 2.1, 5), act('c_comeOn'), stare(1.2), R() < .4 ? hit('c_shove') : act('c_waveOff')] },
  lecture: { w: (m) => .45, make: (R) => [come(1.1, 1.6, 5), act('point', 2.2), act('argue', 3.4), act('c_waveOff')] },
  report: { w: (m) => .45, make: (R) => [act('point', 1.8), act('phoneCall', 6 + R() * 4)] },
  // Hands
  shove: { w: (m) => .9 * m.hot + .15 * m.run, hot: true, make: (R) => [come(.85, 2.5, 5), hit('c_shove'), scene(2), either(got, [R() < .5 ? act('c_dustHands') : act('c_comeOn')], [act('angryArms')])] },
  slap: { w: (m) => .7 * m.hot + .15 * m.run, hot: true, make: () => [come(.8, 2.3, 5), hit('c_slap'), scene(2), either(got, [act('a_huff')], [act('angryArms')])] },
  punch: { w: (m) => 1.0 * m.hot * (.45 + m.run), hot: true, make: (R) => [act('c_guard', .7), come(.85, 3, 5), hit('c_punch'), scene(4), either(got, [act(R() < .45 ? 'c_ouch' : R() < .5 ? 'c_dustHands' : 'c_comeOn')], [act('c_fistShake')])] },
  fight: { w: (m) => .75 * m.hot * (.4 + m.run + .3 * m.again), hot: true, make: (R) => [act('c_comeOn'), scene(4), come(1.1, 2.8, 5), circle(1.4 + R()), hit('c_jab'), circle(.8 + R()), hit(R() < .5 ? 'c_jab' : 'c_shove'), circle(.7 + R()), hit('c_punch'), either(got, [act('c_dustHands')], [act('c_winded')])] },
  chase: { w: (m) => 1.1 * m.hot * (.4 + m.run), hot: true, make: (R) => [act('angryArms', 1.3), chase(9 + R() * 8), hit(['c_shove', 'c_slap', 'c_punch'][Math.floor(R() * 3)]), scene(3), either(got, [act('c_dustHands')], [act('c_winded')])] },
  bluff: { w: (m) => .5 * m.hot, make: () => [come(.95, 2.8, 4), act('c_guard', 2.2), act('laugh', 2.2), act('c_waveOff')] },
  grudge: { w: (m) => .55 * m.hot * (.6 + m.odd), hot: true, make: (R) => [act('shrug'), tail(9 + R() * 9, 6), come(.8, 3.4, 7), hit('c_shove'), scene(2), act('c_laughAt', 2.4), away(4, 3.6)] },
  // Out of here
  flee: { w: (m) => .9 * m.shy * (.4 + m.run), make: (R) => [act('startle'), away(4 + R() * 4), act('look', 3)] },
  hands: { w: (m) => .6 * m.shy, make: (R) => [act('handsUp', 2.2 + R() * 2), act('c_sorry')] },
  cower: { w: (m) => .45 * m.shy * (.4 + m.run), make: (R) => [act('cower', 2.5 + R() * 2.5), act('look', 2.5)] },
  back: { w: (m) => .55 * m.shy, make: () => [act('jumpBack'), act('handStop'), stare(1.4)] },
  // Another way to look at it
  laughAt: { w: (m) => .8 * m.odd, make: (R) => [act('c_laughAt', 3 + R() * 3), act('c_waveOff')] },
  film: { w: (m) => .8 * m.odd, make: (R) => [act('a_wow'), along(6 + R() * 6, 2.6, 'film'), act('waveHi')] },
  five: { w: (m) => .6 * m.odd, make: () => [come(.9, 1.7, 5), act('a_highFive'), act('laugh', 1.8)] },
  dance: { w: (m) => .7 * m.odd, make: (R) => [act(R() < .5 ? 'dance' : 'dance2', 4 + R() * 3), act('a_flourish')] },
  bow: { w: (m) => .55 * m.odd, make: (R) => [act(R() < .5 ? 'a_flourish' : 'a_curtsey'), act('a_softWave')] },
  drama: { w: (m) => .6 * m.odd, make: () => [act('a_faint'), scene(2), act('c_laughAt', 2.8)] },
  spin: { w: (m) => .5 * m.odd + .25 * m.run, make: () => [act('a_twirl', 0, false), act('c_comeOn')] },
};
const NAMES = Object.keys(CARDS);
/** Company for somebody who is in a row with you. */
const MATES = { angry: (R) => [come(1.25, 2.6, 5), act('c_comeOn'), act('argue', 2.6), act('c_waveOff')], peace: (R) => [come(1.15, 2.4, 5), act('handStop'), act('c_sorry')] };

export class Bumps {
  constructor(B, tools) { this.B = B; Object.assign(this, tools); this.rows = []; this.last = []; this.temper = new Map(); this.count = 0; this.o = { x: 0, y: 0, z: 0, yaw: 0, clip: 'walk', phase: 0, clip2: null, phase2: 0, mix: 0, hide: false, s: 1, lean: 0, gaze: null, gazeK: 0, pin: false }; this.p = { x: 0, z: 0 }; this.street = new Moments(this); }
  dur(a, clip) { return this.clipDur(a.person, this.clipFor(a.person, clip)); }
  far(r) { return Math.hypot(r.a.px - r.P.x, r.a.pz - r.P.z) || .01; }
  turn(r, dt, rate = 5) { this.B.face(r.a, r.P.x, r.P.z, dt, rate); }
  stand(r, dt, face = true, rate = 5) { this.B.halt(r.a, dt); if (face) this.turn(r, dt, rate); }
  /** A body moved without steps of its own: pushed, or sidestepping. */
  shift(a, dx, dz) { const p = this.p; p.x = a.px + dx; p.z = a.pz + dz; this.B.collide.resolve(p, .3); p.x = clamp(p.x, BOUNDS.xMin, BOUNDS.xMax); p.z = clamp(p.z, BOUNDS.zMin, BOUNDS.zMax); const g = groundY(p.x, p.z); if (g - a.py > .4 || Math.hypot(p.x - a.px, p.z - a.pz) > .4) return; a.px = p.x; a.pz = p.z; a.py += (g - a.py) * .3; }

  // ---- how it starts ---------------------------------------------------------------------------------------
  nature(w) { let q = this.temper.get(w); if (!q) { const i = this.B.walkers.indexOf(w), h = dice(i, 11.3), s = dice(i, 27.9), o = dice(i, 43.1); this.temper.set(w, q = { hot: h ** 1.5 * 1.2, shy: s * s * (1.1 - h * .7), odd: o * o * 1.1, n: 0 }); } return q; }
  /** You ran into w at me.speed. True = there is a reaction. */
  hit(t, w, me) {
    const had = this.rows.find((r) => r.w === w); if (had) return this.anew(had, t, me); const n = this.nature(w), run = clamp((me.speed - 2.4) / 1.8, 0, 1); n.n++; this.count++; const seed = Math.floor(dice(t, w.x, w.z, this.count) * 1e6);
    const m = { run, again: Math.min(3, n.n - 1), hot: clamp(n.hot + .18 * (n.n - 1), 0, 1.4), shy: n.shy, odd: n.odd }, hot = this.rows.filter((r) => r.hot || r.card.hot).length; let sum = 0; const L = []; for (const k of NAMES) { const c = CARDS[k]; if (this.last.includes(k) || c.hot && (hot >= ROW.hot || me.drawn)) continue; const q = Math.max(0, c.w(m)); sum += q; L.push([k, q]); }
    let u = dice(seed, 3.7) * sum, name = 'shrug'; for (const [k, q] of L) if ((u -= q) <= 0) { name = k; break; } if (this.rows.filter((q) => !q.street).length >= ROW.most) return false; this.last.push(name); if (this.last.length > ROW.rest) this.last.shift();
    const o = this.o, back = this.put(w, t, me), kind = back && run > .5 ? 2 : (Math.cos(o.yaw) * (me.x - o.x) - Math.sin(o.yaw) * (me.z - o.z) > 0 ? 0 : 1); this.begin(w, me, name, seed, t, run, kind, true);
    this.B.share('bmp', this.r2(t), this.r2(o.x), this.r2(o.z), NAMES.indexOf(name), seed, Math.round(run * 10), kind); this.B.say({ type: 'knock', x: o.x, z: o.z, run }); return true;
  }
  /** Reads where the walker is; true when you came from behind. */
  put(w, t, me) { const o = this.o; o.hide = false; o.s = 1; o.gaze = null; o.gazeK = 0; w.at(t, o, me); return Math.sin(o.yaw) * (me.x - o.x) + Math.cos(o.yaw) * (me.z - o.z) < -.15; }
  hear(a, from, t) { if (a[3] >= STREET.code) { this.street.hear(a, from, t); return; } const [t0, x, z, k, seed, run, kind] = a; if (!Number.isFinite(t0 + x + z + k + seed + run + kind) || Math.abs(this.since(t, t0)) > 6 || !NAMES[k]) return; const P = this.B.find(from), w = this.B.whoWas(t0, x, z); if (!P || !w || this.rows.some((r) => r.w === w) || this.rows.length >= ROW.most) return; this.put(w, t, P); this.begin(w, P, NAMES[k], seed, t, clamp(run / 10, 0, 1), kind, false); }
  begin(w, P, name, seed, t, run, kind, own, beats = null) {
    const o = this.o, R = rng(seed), T = { seed, id: 'row', own, who: P.key, actors: [], k: -1, scared: false }, a = new this.Actor(T, 'row', w.person, o.x, o.z, o.yaw); T.actors.push(a); a.py = o.y ?? groundY(o.x, o.z); a.size = o.s || 1; a.ct = t; a.adopt(o, t); a.holds = w.holds || null; if (a.holds) a.tel = a.holds;
    const card = CARDS[name] || { hot: false }, n = this.nature(w), r = { w, a, P, T, R, own, card, name, i: 0, tb: t, on: false, len: 0, at: 0, got: false, landed: false, hot: !!card.hot, blind: false, side: 0, hits: t, vx: 0, vz: 0, lost: 0, t0: t, beats: null };
    const l = Math.hypot(o.x - P.x, o.z - P.z) || 1, push = beats ? 0 : .7 + 1.9 * run; r.vx = (o.x - P.x) / l * push; r.vz = (o.z - P.z) / l * push;
    r.beats = beats || [card.down ? act('c_tumble', 0, false) : act(kind === 2 ? 'trip' : kind === 0 ? 'bumpL' : 'bumpR', kind === 2 ? 1.45 : 1.2, false), ...card.make(R, { run, hot: n.hot, shy: n.shy, odd: n.odd })]; this.rows.push(r);
    const b = { mode: 'row', row: r }; this.B.bend(w, b); if (r.hot && R() < .35) this.company(r, t); return r;
  }
  /** Into the same person again, before they were done. */
  anew(r, t, me) {
    if (this.since(t, r.hits) < 1.6 || !(me.speed > 2.4) || (r.on && r.at && this.since(t, r.at) < 1)) return false; r.hits = t; r.P = me; r.street = false; r.mate = null; const a = r.a, l = this.far(r); r.vx = (a.px - me.x) / l * 2.2; r.vz = (a.pz - me.z) / l * 2.2; this.nature(r.w).n++; this.B.say({ type: 'knock', x: a.px, z: a.pz, run: 1 });
    const hot = !me.drawn && r.R() < .3 + this.nature(r.w).hot * .6, down = r.R() < .45; this.next(r, [act(down ? 'c_tumble' : 'hurt', 0, false), scene(3), ...(hot ? [act('c_guard', .5), chase(8), hit('c_punch'), act('c_dustHands')] : [act('c_sorry'), away(3.5, 4)])], t); return true;
  }
  next(r, beats, t) { r.beats = beats; r.i = 0; r.on = false; r.at = 0; r.tb = t; r.blind = false; r.a.goal = null; r.a.way = null; }
  /** Somebody beside them has an opinion too: they join in, or they step in. */
  company(r, t) {
    let best = null, m = 4.5; for (const w of this.B.walkers) { if (w === r.w || !this.usable(w)) continue; const d = Math.hypot(w.x - r.a.px, w.z - r.a.pz); if (d < m) { m = d; best = w; } } if (!best || this.rows.length >= ROW.most) return; this.put(best, t, r.P); if (this.o.hide) return;
    const peace = r.R() < .55; this.begin(best, r.P, peace ? 'peace' : 'angry', r.T.seed + 1, t, 0, 0, r.own, [stare(.8 + r.R() * 1.4), ...MATES[peace ? 'peace' : 'angry'](r.R)]);
  }
  usable(w) { return w.x !== undefined && !this.B.bends.has(w) && !w.over && this.ordinary(w.person) && !isRoad(w.x, w.z) && !(w.body && w.body.pin); }
  /** They stop and look; one films it, one laughs, one claps. */
  onlookers(r, n, t) {
    let k = 0; const { a, R, B = this.B } = r; for (const w of B.walkers) {
      if (k >= n) break; if (!this.usable(w)) continue; const d = Math.hypot(w.x - a.px, w.z - a.pz); if (d > 9 || d < 1.2 || R() < .35 || !this.clear(w.x, w.z, a.px, a.pz)) continue; k++; const q = R(), C = PEOPLE[w.person].clips, clip = q < .34 ? 'look' : q < .54 ? 'film' : q < .70 ? 'laugh' : q < .80 ? 'applaud' : q < .92 ? 'a_wow' : 'c_facepalm';
      const c = this.clipFor(w.person, clip); B.bend(w, { mode: 'startle', t0: this.clockAt(t + R() * .7), hold: C[c].once ? C[c].dur : 2.6 + R() * 3, clip: c, turn: true, x: a.px, z: a.pz, eye: { x: a.px, y: 1.5, z: a.pz } });
    }
  }
  smack(r, how, k) {
    const { a, P, own } = r, l = this.far(r), B = this.B, dx = (P.x - a.px) / l, dz = (P.z - a.pz) / l;
    if (r.street) { // between two of them: the other one takes it
      const m = r.mate; if (how !== 'miss' && m && this.rows.includes(m)) { const down = r.R() < .4; m.vx = dx * 2.4; m.vz = dz * 2.4; this.next(m, [act(down ? 'c_tumble' : 'hurt', 0, false), scene(2), act(['c_fistShake', 'c_comeOn', 'c_dust', 'c_waveOff'][Math.floor(r.R() * 4)])], B.now); }
      B.say({ type: 'thud', how, x: a.px, z: a.pz }); return;
    }
    if (!own) return; if (how !== 'miss') { B.hp = Math.max(Math.min(B.hp, ROW.floor), B.hp - ROW[how] * k); B.lastHurt = t0(B); }
    B.say({ type: 'smack', how, x: a.px, z: a.pz, px: dx, pz: dz, k });
  }

  // ---- while it lasts ----------------------------------------------------------------------------------------
  at(r, t, out) { const a = r.a; a.at(t, out); out.gazeK = Math.max(0, a.eyeK); if (a.eyeK > .05) out.gaze = a.eye; r.w.holds = holding(out); return true; }
  /** A shot near by, or a gun on them: whatever the row was about, it is over. */
  scare(r, t) { if (r.scared) return; r.scared = true; r.hot = false; this.next(r, r.R() < .35 ? [act('handsUp', 2.6), away(4)] : [away(5 + r.R() * 3, 4.6), act('look', 2)], t); }
  shotAt(t, x, z) { for (const r of this.rows) if (Math.hypot(r.a.px - x, r.a.pz - z) < 24) this.scare(r, t); }
  update(t, dt, me) {
    this.street.update(t, me);
    for (let i = this.rows.length - 1; i >= 0; i--) {
      const r = this.rows[i], { a, P, w } = r; if (this.B.bends.get(w)?.row !== r) { this.rows.splice(i, 1); continue; }
      if (r.vx || r.vz) { this.shift(a, r.vx * dt, r.vz * dt); const k = Math.exp(-dt * 4.2); r.vx *= k; r.vz *= k; if (Math.abs(r.vx) + Math.abs(r.vz) < .02) r.vx = r.vz = 0; }
      const e = a.eye; e.x = P.x; e.z = P.z; e.y = (P.y ?? 0) + 1.6; a.eyeK += ((r.blind || a.clip === 'c_tumble' || a.clip === 'c_winded' || a.clip === 'c_pickUp' ? 0 : .9) - a.eyeK) * (1 - Math.exp(-dt * 5));
      if (r.street && me.drawn && !r.scared && Math.hypot(a.px - me.x, a.pz - me.z) < 11 && this.B.aimedAt(a, me)) { r.P = me; r.street = false; r.mate = null; this.scare(r, t); continue; }
      if (P.drawn && !r.scared && this.far(r) < 11 && this.since(t, r.t0) > .5 && this.B.aimedAt(a, P)) this.scare(r, t);
      const over = P.state !== 'hunt' || this.since(t, r.t0) > 70; let guard = 0, res = over ? 'over' : true; if (!over) while (guard++ < 6) { const b = r.beats[r.i]; if (!b) { res = 'over'; break; } res = b(r, this.since(t, r.tb), dt, t, this); if (res === 'lost') { this.next(r, r.lost++ ? [] : r.a.v > 2.4 || this.far(r) > 8 ? [act('c_winded', 0, false), act('c_fistShake')] : [act(r.R() < .5 ? 'c_fistShake' : 'c_waveOff')], t); continue; } if (res !== true) break; r.i++; r.on = false; r.at = 0; r.tb = t; }
      if (res === 'over') { this.home(r, t); this.rows.splice(i, 1); }
    }
  }
  /** Back to where their own day has got to by then, on foot. */
  home(r, t) {
    const { a, w } = r, G = this.B.grid, C = PEOPLE[w.person].clips, q = new Tour(w.person, a.px, a.pz, a.ya, a.size), p = this.o, b = { mode: 'tour', t0: this.clockAt(t - .002), x: r.P.x, z: r.P.z, r: r.R(), trait: r.R(), tour: q, from: { clip: a.clip, phase: a.phase(a.clip, a.ct, a.rev, t), yaw: a.ya } }; let T = .8, found = false; if (w.holds !== undefined) w.holds = null;
    for (let i = 0; i < 14; i++) {
      p.hide = false; w.at(this.clockAt(t + T), p); if (p.hide || isRoad(p.x, p.z)) { T += 4; continue; } const g = G.route(a.px, a.pz, p.x, p.z); if (!g) { T += 5; continue; }
      if (g.len < .06) { q.stay('stand', T); found = true; break; } if (g.len < .5) T = g.len / .55 + .21; const v = g.len / Math.max(.1, T - .21); if (v < 2.3 || i > 11 && v < 3.4) { q.go(g, Math.max(v, .35), v > 1.9 ? ('jog' in C ? 'jog' : 'run') : v > 1.6 && 'hurryLate' in C ? 'hurryLate' : 'walk', true); found = true; break; } T = g.len / 1.45 + .3 + i * .5;
    }
    if (!found) { q.stay('look', 3); q.stay('stand', 3); b.open = true; } this.B.bend(w, b);
  }
  dispose() { this.rows.length = 0; }
}
const t0 = (B) => B.now;
