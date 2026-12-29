// THE STREET HAS ITS OWN AFFAIRS. Every few seconds something happens between the people round you that has nothing to do with you: two friends spot each other, two strangers
// walk into each other and settle it, somebody drops what they carry and somebody else picks it up, trips, is late, has a picture taken. Now and then one of them wants something from you.
//   const M = new Moments(bumps)      M.update(t, me)      M.hear(k, a, from, t) a moment another player's computer began
// Everybody in it is a row of bumps.js, so they come from their own walk and go back to it. Bodies and hands only: nobody says a word.

import { rng } from '../kit.js';
import { isRoad } from '../layout.js';
import { act, along, away, come, either, got, hit, scene, stare } from './bumps.js';

export const STREET = { first: 4, gap: [3, 7], near: 3, close: 13, far: 24, rest: 6, most: 6, code: 100 };

// ---- beats for two. Each has a counter that the other one can wait for ------------------------------------------------
const mark = (r) => { r.step = (r.step || 0) + 1; return true; };
/** Until the other has got to step n, or has gone. */
const until = (n, idle = 'stand', most = 14) => (r, u, dt, t, S) => { r.a.play(idle, t); S.stand(r, dt, true, 4); const m = r.mate; return !m || !S.rows.includes(m) || (m.step || 0) >= n || u > most; };
/** Something of their own: eyes on that, not on anybody. */
const own = (clip, sec = 0) => { const f = act(clip, sec, false); return (r, u, dt, t, S) => { r.blind = true; const done = f(r, u, dt, t, S); if (done) r.blind = false; return done; }; };
const one = (R, ...L) => L[Math.floor(R() * L.length)];

// ---- two people: [near, far] metres apart at the start, meet = they come from opposite sides. make(R) gives the beats of the first and of the second ---------------
const PAIR = {
  friends: { w: 3, d: [2.5, 10], make: (R) => { const v = 1.5 + R() * .6, chat = 5 + R() * 7; return [
    [act(one(R, 'waveBig', 'waveHi'), 1.8), mark, come(1.05, v, 9), mark, until(2), act(one(R, 'a_highFive', 'a_shake'), 1.9), act(one(R, 'talkA', 'talkB', 'laugh'), chat), mark, act('waveHi')],
    [stare(.7), act('waveHi', 1.6), mark, come(1.05, v, 9), mark, until(2), act('a_highFive', 1.9), act(one(R, 'listen', 'nodAlong', 'talkC'), chat * .6), act('laugh', chat * .4), until(3, 'listen', 4), act('waveHi')]]; } },
  clash: { w: 3.2, d: [.6, 4.2], meet: true, make: (R) => { const q = R(), to = () => { const f = come(.62, 1.35, 4); return (r, u, dt, t, S) => { r.blind = true; const done = f(r, u, dt, t, S); if (done) r.blind = false; return done; }; }, b0 = one(R, 'bumpL', 'bumpR'), a = [to(), act(b0, 1.2, false)], b = [to(), act(b0, 1.2, false)];
    if (q < .16) return [[...a, act('c_sorry')], [...b, act('c_sorry'), act('a_softWave')]];
    if (q < .30) return [[...a, act('c_sorry')], [...b, act('c_dust'), act('c_waveOff')]];
    if (q < .44) return [[...a, act('laugh', 2.6), act('waveHi')], [...b, stare(.5), act('laugh', 2.4)]];
    if (q < .60) return [[...a, act('angryArms'), scene(2), act('argue', 3.5 + R() * 3), act('c_waveOff')], [...b, act('a_whoMe'), act(one(R, 'argue', 'rage'), 3 + R() * 3), act('a_huff')]];
    if (q < .74) return [[...a, own('a_fumble'), until(1), act('a_softWave')], [...b, act('c_facepalm'), come(.95, 1.4, 4), own('c_pickUp'), mark, act('c_sorry')]];
    if (q < .88) return [[...a, act('angryArms'), come(.8, 2.2, 4), hit('c_shove'), scene(3), either(got, [act('c_comeOn'), act('c_waveOff')], [act('c_fistShake')])], [...b, act('a_whoMe'), until(9, 'stand', 6), act('c_fistShake')]];
    return [[...a, act('c_comeOn'), scene(4), come(.8, 2.4, 4), hit('c_shove'), act('c_guard', 1.4), away(4, 4)], [...b, act('c_comeOn'), until(9, 'c_guard', 7), act('c_dustHands')]]; } },
  lost: { w: 1.8, d: [2, 7], make: (R) => [[own('patPockets', 2.6), until(1, 'look', 9), act(one(R, 'c_sorry', 'a_softWave')), act('waveHi')], [own('c_pickUp'), act('waveBig', 1.6), come(.95, 2.2, 8), mark, act('a_softWave')]] },
  fall: { w: 1.5, d: [1.5, 7], make: (R) => [[own('c_tumble'), mark, act('c_dust'), until(1, 'c_sore', 5), act('a_softWave')], [act('startle'), come(1, 2.8, 7), mark, act(one(R, 'handStop', 'talkA'), 2.2), act('waveHi')]] },
  laughs: { w: .9, d: [2, 8], make: (R) => [[own('trip'), own('a_sole'), act('c_fistShake')], [stare(.8), act('c_laughAt', 3 + R() * 2), act('c_waveOff')]] },
  picture: { w: 1.6, d: [2, 8], make: (R) => [[act('waveHi'), come(2.4, 1.5, 7), mark, act('a_beckon', 1.6), act('a_pose', 5.4), mark, act('a_softWave')], [stare(1.2), until(1), act(one(R, 'photo', 'lowPhoto'), 6.2), until(2, 'stand', 4), act('waveHi')]] },
  way: { w: 1.6, d: [2, 8], make: (R) => [[act('waveHi', 1.6), come(1.1, 1.6, 7), mark, act('readMap', 2.6), until(1), act('nodAlong', 1.8), act('waveHi')], [stare(1), until(1), act('listen', 2), act('point', 2.8), mark, act(one(R, 'waveHi', 'shrug'))]] },
  glare: { w: .8, d: [2, 7], make: () => [[own('sneeze')], [stare(1.6), act('a_shoo'), act('a_huff')]] },
  groove: { w: .9, d: [2, 8], make: (R) => [[own(one(R, 'dance2', 'dance3'), 6 + R() * 4), act('a_flourish')], [stare(1), act('applaud'), act(one(R, 'groove', 'c_laughAt'), 3)]] },
};
// ---- one person ----------------------------------------------------------------------------------------------------------
const SOLO = {
  late: { w: 2, make: (R) => [own('waitWatch', 2), own('startle'), away(5 + R() * 4, 4.2), own('c_winded')] },
  stumble: { w: 1.2, make: (R) => [own('trip'), own(one(R, 'a_sole', 'c_dust', 'look'), 2.4)] },
  drops: { w: 1.4, make: (R) => [own('a_fumble'), own('c_pickUp'), own(one(R, 'c_facepalm', 'fixCoat', 'shrug'))] },
  badCall: { w: 1.4, make: (R) => [own('phoneCall', 3.5), own('rage', 3.4), own(one(R, 'c_facepalm', 'a_huff'))] },
  goodCall: { w: 1.1, make: (R) => [own('phone', 2.6), own('a_wow'), own(one(R, 'dance3', 'a_twirl', 'a_giggle'), 2.6)] },
  bug: { w: .8, make: () => [own('a_swat'), own('a_swat'), own('look', 1.6)] },
  sights: { w: 1.6, make: (R) => [own('lookUp', 3), own(one(R, 'photo', 'film', 'selfie'), 5), own('pointSign')] },
  turns: { w: 1, make: () => [own('patPockets', 3), own('c_facepalm'), away(4, 2.4)] },
};
// ---- somebody and you ----------------------------------------------------------------------------------------------------
const YOU = {
  hello: { w: 1.4, make: (R) => [act(one(R, 'waveHi', 'tipHat', 'a_softWave'))] },
  asksWay: { w: 1, make: () => [act('waveHi', 1.5), come(1.35, 1.7, 7), act('readMap', 3), stare(2.4), act('shrug')] },
  mistakes: { w: 1, make: () => [act('waveBig', 2.2), come(1.5, 2.1, 6), act('a_whoMe', 1.2), act('c_sorry'), act('c_facepalm')] },
  selfie: { w: .8, make: () => [act('a_wow'), come(1.3, 1.8, 7), act('selfie', 4), act('waveHi')] },
  suspects: { w: 1, make: (R) => [stare(2.4), along(4 + R() * 4, 3.4, 'look'), act('a_huff')] },
  noThanks: { w: .7, make: () => [act('a_noThanks')] },
};
const ALL = [['pair', PAIR], ['solo', SOLO], ['you', YOU]].flatMap(([how, L]) => Object.entries(L).map(([name, c]) => ({ name, how, ...c })));

/** Where somebody in the street is, in the form a row asks for: they can be a counterpart just as you can. */
class Other {
  constructor(w) { this.w = w; this.row = null; this.key = 'street'; this.state = 'hunt'; this.drawn = false; this.yaw = 0; this.speed = 0; this.y = 0; }
  get x() { return this.row ? this.row.a.px : this.w.x; }
  get z() { return this.row ? this.row.a.pz : this.w.z; }
}

export class Moments {
  constructor(S) { this.S = S; this.next = null; this.last = []; this.L = []; this.n = 0; this.log = null; }
  card(name) { return ALL.find((c) => c.name === name); }
  /** Who can take part. A thing for one is for somebody who is out alone; for two, people who walk or stand with others can join in too. */
  free(w, how = 'pair') { return this.S.usable(w) && (how === 'pair' || !w.party) && (how !== 'solo' || !!w.loop); }
  update(t, me) {
    const S = this.S, B = S.B; if (this.next === null) this.next = S.clockAt(t + STREET.first); if (S.since(t, this.next) < 0 || me.state !== 'hunt') return;
    const R = B.rnd, [g0, g1] = STREET.gap; this.next = S.clockAt(t + (g0 + R() * (g1 - g0)) * B.n); if (S.rows.filter((r) => r.street).length >= STREET.most) return;
    const L = this.L; L.length = 0; for (const w of B.walkers) { if (!this.free(w)) continue; const d = Math.hypot(w.x - me.x, w.z - me.z); if (d > STREET.near && d < STREET.far && (d < STREET.close || B.seen(w.x, w.z))) L.push(w); } if (!L.length) { this.next = S.clockAt(t + 1.5); return; }
    // What can happen with the people who are there, by weight
    const can = []; let sum = 0; for (const c of ALL) {
      if (this.last.includes(c.name) || c.how === 'you' && (me.drawn || me.speed > 3)) continue; let a = null, b = null, top = 0;
      if (c.how === 'pair') { for (const p of L) for (const q of L) { if (p === q) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < c.d[0] || d > c.d[1]) continue; const k = R(); if (k <= top || c.meet && !this.facing(p, q, t)) continue; if (!S.clear(p.x, p.z, q.x, q.z)) continue; top = k; a = p; b = q; } if (!a) continue; }
      else { for (const p of L) { if (!this.free(p, c.how)) continue; const k = R(); if (k > top && (c.how === 'solo' || Math.hypot(p.x - me.x, p.z - me.z) < 9)) { top = k; a = p; } } if (!a) continue; }
      can.push([c, a, b]); sum += c.w;
    }
    let u = R() * sum; for (const [c, a, b] of can) if ((u -= c.w) <= 0) { const seed = Math.floor(R() * 1e6), k = ALL.indexOf(c); if (this.start(c, a, b, me, seed, t, true)) { this.last.push(c.name); if (this.last.length > STREET.rest) this.last.shift(); B.share('bmp', S.r2(t), S.r2(a.x), S.r2(a.z), STREET.code + k, seed, b ? S.r2(b.x) : 0, b ? S.r2(b.z) : 0); } break; }
  }
  /** They walk towards each other. */
  facing(p, q, t) { const S = this.S, o = S.o; S.put(p, t, q); const a = o.yaw, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, f = (Math.sin(a) * (q.x - p.x) + Math.cos(a) * (q.z - p.z)) / l; S.put(q, t, p); return Math.cos(a - o.yaw) < -.3 && f > .1; }
  hear(a, from, t) {
    const [t0, x, z, k, seed, x2, z2] = a, c = ALL[k - STREET.code], S = this.S, B = S.B; if (!c || !Number.isFinite(t0 + x + z + seed + x2 + z2) || Math.abs(S.since(t, t0)) > 6) return; const P = B.find(from), w = B.whoWas(t0, x, z); if (!P || !w || !this.free(w, c.how)) return;
    const b = c.how === 'pair' ? B.whoWas(t0, x2, z2) : null; if (c.how === 'pair' && (!b || b === w || !this.free(b))) return; if (this.next !== null) this.next = S.clockAt(this.next + 3); this.start(c, w, b, P, seed, t, false);
  }
  start(c, a, b, me, seed, t, mine) {
    const S = this.S, R = rng(seed), make = c.make(R), row = (w, P, beats, n) => { S.put(w, t, P); if (S.o.hide) return null; const r = S.begin(w, P, c.name, seed + n, t, 0, 0, mine, beats); r.street = true; return r; }; this.n++; if (this.log) this.log.push(c.name);
    if (c.how === 'you') { const r = row(a, me, make, 0); if (r) r.street = false; return !!r; }
    if (c.how === 'solo') { const o = S.o; S.put(a, t, me); const P = new Other({ x: o.x - Math.sin(o.yaw) * 3, z: o.z - Math.cos(o.yaw) * 3 }); const r = row(a, P, make, 0); if (r) r.blind = true; return !!r; }
    const A = new Other(a), Q = new Other(b), r = row(a, Q, make[0], 0); if (!r) return false; const q = row(b, A, make[1], 1); if (!q) { r.beats = []; return false; } A.row = r; Q.row = q; r.mate = q; q.mate = r; return true;
  }
}
