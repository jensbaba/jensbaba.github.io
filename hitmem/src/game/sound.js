// WHAT YOU HEAR. Everything is made here out of noise and a few tones; there are no files. play.js says what happens, this decides how it sounds.
//   bed      the city far and near: rumble, voices, now and then a horn. Muffled inside a room or a car.
//   heart    beats when the killer is close, faster the closer they are.
//   tension  a low tone under everything, following the mood of the round.
//   one-offs shots (near, far, left, right), steps, reload, picture, mark, hit, siren, end of the round.
// Sound may be missing (no Web Audio, not allowed yet): then every call does nothing and the game goes on.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), R = Math.random;

export class Sound {
  constructor() { this.ctx = null; this.off = false; this.hushed = false; this.level = .8; this.next = { horn: 0, talk: 0, beat: 0 }; this.way = 0; this.foot = 1; this.k = { room: -1, tense: -1 }; this.pulse = 0; }

  /** Call from a click or a key: browsers allow sound only then. */
  start() {
    if (this.ctx) { this.wake(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { this.ctx = new A({ latencyHint: 'interactive' }); this.build(); this.wake(); } catch (e) { console.error('No sound.', e); this.ctx = null; }
  }
  wake() { const c = this.ctx; if (c && c.state !== 'running' && !this.hushed) c.resume?.().catch?.(() => {}); }
  /** The game stands still, or the page is hidden. */
  hush(on) { if (this.hushed === on) return; this.hushed = on; const c = this.ctx; if (!c) return; if (on) c.suspend?.().catch?.(() => {}); else this.wake(); }
  toggle() { this.off = !this.off; if (this.ctx) this.master.gain.setTargetAtTime(this.off ? 0 : this.level, this.ctx.currentTime, .05); return !this.off; }

  build() {
    const c = this.ctx, n = c.sampleRate;
    const noise = (sec, brown) => { const b = c.createBuffer(1, Math.floor(n * sec), n), d = b.getChannelData(0); let y = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; if (brown) { y = (y + .02 * w) / 1.02; d[i] = y * 3.5; } else d[i] = w; } const f = Math.floor(n * .05); for (let i = 0; i < f; i++) d[i] = d[i] * i / f + d[d.length - f + i] * (1 - i / f); return b; }; // the end runs into the beginning
    this.white = noise(2); this.brown = noise(5, true);
    this.master = c.createGain(); this.master.gain.value = this.off ? 0 : this.level; const lim = c.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .22;
    this.ear = c.createBiquadFilter(); this.ear.type = 'lowpass'; this.ear.frequency.value = 18000; this.ear.connect(lim); lim.connect(this.master); this.master.connect(c.destination); // `ear` closes for a moment when you are hit
    // Echo between tall walls: early slaps, then a dark tail.
    const L = 1.9, ir = c.createBuffer(2, Math.floor(n * L), n); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < d.length; i++) { const u = i / n, k = .55 * Math.exp(-u * 3.2); y += ((R() * 2 - 1) - y) * (.65 - .28 * u); d[i] = y * k; } for (const [at, g] of [[.041, .7], [.073, .5], [.118, .42], [.19, .3]]) { const i = Math.floor((at + ch * .006) * n); for (let j = 0; j < 90; j++) d[i + j] += (R() * 2 - 1) * g * (1 - j / 90); } }
    this.echo = c.createConvolver(); this.echo.buffer = ir; this.wet = c.createGain(); this.wet.gain.value = .5; this.echo.connect(this.wet); this.wet.connect(this.ear);
    // The bed.
    this.city = c.createGain(); this.city.gain.value = 0; this.wall = c.createBiquadFilter(); this.wall.type = 'lowpass'; this.wall.frequency.value = 9000; this.city.connect(this.wall); this.wall.connect(this.ear);
    this.loop(this.brown, 'lowpass', 190, .5, .42, this.city); this.loop(this.brown, 'bandpass', 420, .5, .30, this.city, 1.3); this.talk = [[330, 1.1], [610, 1.4], [1050, 1.7], [2300, .9]].map(([f, q], i) => this.loop(this.white, 'bandpass', f, q, .010, this.city, .7 + i * .13));
    // Heart and tension.
    this.low = c.createGain(); this.low.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170; lp.connect(this.low); this.low.connect(this.ear); for (const f of [43.6, 43.9, 65.2]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = c.createGain(); g.gain.value = f > 60 ? .16 : .3; o.connect(g); g.connect(lp); o.start(); }
  }
  loop(buffer, type, freq, q, gain, to, rate = 1) { const c = this.ctx, s = c.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = gain; s.connect(f); f.connect(g); g.connect(to); s.start(0, R() * buffer.duration); return g.gain; }

  // ---- building blocks -------------------------------------------------------------------------------------
  /** An output with a place: volume, side, how much of it echoes, how dull. */
  out(gain, pan = 0, echo = 0, dull = 0) {
    const c = this.ctx, g = c.createGain(); g.gain.value = gain; let last = g; if (dull) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = dull; g.connect(f); last = f; } if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); last.connect(p); last = p; } last.connect(this.ear);
    if (echo) { const e = c.createGain(); e.gain.value = echo; last.connect(e); e.connect(this.echo); } return g;
  }
  hiss(to, at, dur, gain, type, freq, q = .7, f1 = 0) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.white; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, at); if (f1) f.frequency.exponentialRampToValueAtTime(f1, at + dur); const g = c.createGain(); g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur); s.connect(f); f.connect(g); g.connect(to); s.start(at, R() * 1.4, dur + .02); }
  tone(to, at, dur, gain, type, f0, f1 = 0, attack = .004) { const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + dur); const g = c.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(g); g.connect(to); o.start(at); o.stop(at + dur + .02); }
  get ok() { return this.ctx && this.ctx.state === 'running' && !this.off; }

  // ---- what happens ------------------------------------------------------------------------------------------
  /** What an animal lets you hear. Quiet: it belongs to the street. */
  animal(what, kind, d, pan = 0, size = 1) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime, k = 1 / (1 + d / 4), low = 1 / size, dull = 5200 - Math.min(3800, d * 150), T = this.tone.bind(this);
    if (what === 'flutter') { const now = t - (this.flaps || 0); if (now < .07) return; this.flaps = t; const to = this.out(.16 * k, pan, .1, dull); for (let i = 0; i < 6; i++) this.hiss(to, t + i * (.055 + R() * .02), .05, .9 - i * .12, 'bandpass', 900 + R() * 500, 1.2, 500); }
    else if (what === 'bark') { const f = (kind === 'terrier' ? 640 : kind === 'hound' ? 330 : 430) * low, to = this.out(.13 * k, pan, .4, dull); for (let i = 0, n = 1 + Math.floor(R() * 2); i < n; i++) { T(to, t + i * .24, .13, .8, 'sawtooth', f * 1.25, f * .62, .012); this.hiss(to, t + i * .24, .09, .5, 'bandpass', f * 3, 1.4, f * 1.6); } }
    else if (what === 'howl') { const f = (kind === 'terrier' ? 520 : 350) * low, to = this.out(.07 * k, pan, .7, 1500); T(to, t, .7, .6, 'triangle', f * .7, f * 1.1, .2); T(to, t + .5, 1.7, .8, 'triangle', f * 1.12, f * .9, .25); }
    else if (what === 'meow') { const f = (size < .7 ? 980 : 620) * (.92 + R() * .16), to = this.out(.07 * k, pan, .2, 3200); T(to, t, .2, .6, 'sawtooth', f * .8, f * 1.25, .05); T(to, t + .16, .34, .8, 'sawtooth', f * 1.25, f * .72, .04); }
    else if (what === 'hiss') this.hiss(this.out(.08 * k, pan, .1), t, .7, .9, 'highpass', 3000, .6, 2200);
    else if (what === 'coo') { const f = 330 + R() * 40, to = this.out(.07 * k, pan, .1, 900); T(to, t, .22, .7, 'sine', f, f * .92, .06); T(to, t + .26, .5, .9, 'sine', f * 1.14, f * .88, .08); }
    else if (what === 'box') T(this.out(.03 * k, pan), t, .07, .8, 'triangle', 2600 + R() * 700, 3300, .01);
    else if (what === 'call') {
      if (kind === 'crow') { const to = this.out(.07 * k, pan, .4, 2600); for (let i = 0; i < 2; i++) T(to, t + i * .42, .28, .8, 'sawtooth', 560, 430, .03); } else if (kind === 'gull') { const to = this.out(.05 * k, pan, .6, 3400); for (let i = 0; i < 3; i++) T(to, t + i * .3, .26, .8, 'triangle', 1500 - i * 60, 950, .05); }
      else if (kind === 'starling') { const to = this.out(.025 * k, pan, .2); for (let i = 0; i < 5; i++) { const f = 1900 + R() * 2200; T(to, t + i * .11, .1, .7, 'sine', f, f * (.7 + R() * .6), .015); } } else if (kind === 'sparrow') { const to = this.out(.03 * k, pan, .1); for (let i = 0, n = 1 + Math.floor(R() * 3); i < n; i++) T(to, t + i * .14, .07, .8, 'sine', 3300 + R() * 700, 4300, .01); }
    }
  }
  /** d metres away, pan -1 left .. 1 right. */
  shot(d = 0, pan = 0, own = false) {
    if (!this.ok) return; const t = this.ctx.currentTime + (own ? 0 : Math.min(.45, d / 343)), k = own ? 2.6 : 1.4 / (1 + d / 18), to = this.out(k, pan, own ? .35 : .5 + Math.min(.5, d / 80), own ? 0 : 11000 / (1 + d / 14));
    this.hiss(to, t, .035, 1, 'highpass', 1800); this.hiss(to, t, .22, .9, 'lowpass', 5200, .6, 420); this.tone(to, t, .16, .9, 'sine', 170, 46); this.hiss(to, t + .02, .5, .16, 'bandpass', 700, .5, 220);
  }
  blast(d, pan) { if (!this.ok) return; const t = this.ctx.currentTime + Math.min(.45, d / 343), to = this.out(1.1 / (1 + d / 30), pan, .8); this.hiss(to, t, 1.1, 1, 'lowpass', 1900, .5, 90); this.tone(to, t, .8, 1, 'sine', 95, 28); }
  dry() { if (this.ok) this.hiss(this.out(1.1), this.ctx.currentTime, .03, 1, 'bandpass', 2600, 3); }
  reload() { if (!this.ok) return; const t = this.ctx.currentTime, to = this.out(1.1, .15); for (const [u, f, g] of [[.18, 2100, .6], [.24, 1500, .5], [.86, 1700, .9], [.90, 900, .7], [1.24, 2500, .8], [1.32, 1900, 1]]) this.hiss(to, t + u, .05, g, 'bandpass', f, 2.5); }
  draw(on) { if (this.ok) this.hiss(this.out(.5, .2), this.ctx.currentTime, .16, 1, 'bandpass', on ? 1100 : 1500, 1.2, on ? 2400 : 700); }
  paper() { if (!this.ok) return; const t = this.ctx.currentTime, to = this.out(.5); this.hiss(to, t, .11, 1, 'bandpass', 3200, 1, 5200); this.hiss(to, t + .10, .07, .6, 'bandpass', 4300, 1.4); }
  answer(seen) { if (!this.ok) return; const t = this.ctx.currentTime, to = this.out(.10, 0, .25); if (seen) { this.tone(to, t, .5, .8, 'sine', 523); this.tone(to, t + .12, .7, .8, 'sine', 784); } else this.tone(to, t, .35, .6, 'sine', 330, 294); }
  mark(pan = 0) { if (!this.ok) return; const t = this.ctx.currentTime, to = this.out(.16, pan, .3); this.tone(to, t, .18, .9, 'triangle', 988); this.tone(to, t + .09, .3, .9, 'triangle', 1319); }
  hit() { if (!this.ok) return; const c = this.ctx, t = c.currentTime, f = this.ear.frequency; f.cancelScheduledValues(t); f.setValueAtTime(700, t); f.exponentialRampToValueAtTime(18000, t + 2.4); const to = this.out(1.6); this.tone(to, t, .28, 1, 'sine', 110, 40); this.hiss(to, t, .09, .6, 'lowpass', 900); }
  /** Two coats and a shoulder. */
  knock(run) { if (!this.ok) return; const t = this.ctx.currentTime, to = this.out(.7 + .7 * run); this.tone(to, t, .13, .7, 'sine', 125, 58, .003); this.hiss(to, t, .14, .5, 'lowpass', 1100, .7, 300); this.hiss(to, t + .03, .16, .12, 'bandpass', 2600, .8, 1400); }
  smack(how, pan = 0, near = 1) {
    if (!this.ok) return; const t = this.ctx.currentTime; if (how === 'miss') { this.hiss(this.out(.35 * near, pan), t, .20, .8, 'bandpass', 500, 1.1, 1500); return; } const to = this.out((how === 'shove' ? 1 : 1.3) * near, pan * .4, .12);
    if (how === 'slap') { this.hiss(to, t, .045, 1, 'bandpass', 2300, .8); this.hiss(to, t + .004, .12, .4, 'bandpass', 1100, .9, 600); } else { this.tone(to, t, .17, 1, 'sine', how === 'punch' ? 145 : 105, 46, .002); this.hiss(to, t, how === 'punch' ? .06 : .12, .8, 'lowpass', how === 'punch' ? 1900 : 800, .8, 300); }
  }
  /** Somebody went down: one low stroke that the whole square seems to feel. */
  victim() { if (!this.ok) return; const t = this.ctx.currentTime + .1, to = this.out(.55, 0, .6); this.tone(to, t, 2.4, .9, 'sine', 55, 41, .02); this.tone(to, t, 1.6, .20, 'triangle', 110, 104, .02); this.siren(7 + R() * 5); }
  siren(wait = 0) { if (!this.ok) return; const c = this.ctx, t = c.currentTime + wait, pan = R() * 1.6 - .8, to = this.out(1, pan, 1.6, 1300), o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(620, t); for (let i = 0; i < 4; i++) { o.frequency.linearRampToValueAtTime(1240, t + i * 3 + 1.1); o.frequency.linearRampToValueAtTime(620, t + i * 3 + 3); } g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.030, t + 4); g.gain.linearRampToValueAtTime(.0001, t + 12); o.connect(g); g.connect(to); o.start(t); o.stop(t + 12.1); }
  end(won) { if (!this.ok) return; const t = this.ctx.currentTime + .35, to = this.out(.30, 0, .9, 2600); if (won) [[110, 0], [164.8, .05], [220, .5], [277.2, .95], [329.6, 1.4]].forEach(([f, u]) => { this.tone(to, t + u, 4.6 - u, .30, 'triangle', f, 0, .12); this.tone(to, t + u, 4.2 - u, .10, 'sine', f * 2, 0, .2); }); else [[98, 0], [103.8, .1], [146.8, .6], [155.6, 1.2]].forEach(([f, u]) => this.tone(to, t + u, 4.8 - u, .30, 'triangle', f, f * .94, .25)); }
  begin() { if (!this.ok) return; const t = this.ctx.currentTime, to = this.out(.4, 0, .7); this.tone(to, t, 1.8, .9, 'sine', 65, 49, .02); this.tone(to, t + .5, 2.2, .4, 'triangle', 130.8, 0, .05); this.tone(to, t + .5, 2.2, .3, 'triangle', 155.6, 0, .05); }
  horn(pan = R() * 1.8 - .9) { const t = this.ctx.currentTime, base = [311, 349, 370, 415][Math.floor(R() * 4)], to = this.out(.05 + R() * .05, pan, 1.1, 1100), n = R() < .35 ? 2 : 1; for (let i = 0; i < n; i++) for (const m of [1, 1.26]) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), a = t + i * .28, d = n > 1 ? .16 : .25 + R() * .4; o.type = 'sawtooth'; o.frequency.value = base * m; g.gain.setValueAtTime(.0001, a); g.gain.linearRampToValueAtTime(.7, a + .02); g.gain.setValueAtTime(.7, a + d); g.gain.linearRampToValueAtTime(.0001, a + d + .05); o.connect(g); g.connect(to); o.start(a); o.stop(a + d + .08); } }
  step(run, pan) { const t = this.ctx.currentTime, to = this.out((run ? 1.3 : .75) * (.8 + R() * .4), pan * .15, .06); this.tone(to, t, .07, .10, 'sine', 120, 62, .003); this.hiss(to, t, .10, .75, 'lowpass', 900 + R() * 400, .8, 260); this.hiss(to, t + .014, .05, .16, 'bandpass', 2300 + R() * 900, 1); }

  /** Every frame. o: { room 0..1 (inside), crowd 0..1, tense 0..1, near 0..1 (how close the killer is), speed, feet } */
  frame(dt, o) {
    this.pulse = Math.max(0, this.pulse - dt * 3.2); const c = this.ctx; if (!c) { this.beat(dt, o, false); return; } if (c.state !== 'running') { this.wake(); this.beat(dt, o, false); return; } const t = c.currentTime, K = this.k, N = this.next;
    if (Math.abs(K.room - o.room) > .02) { K.room = o.room; this.city.gain.setTargetAtTime(.38 - .27 * o.room, t, .4); this.wall.frequency.setTargetAtTime(9000 * .03 ** o.room, t, .25); }
    if (Math.abs(K.tense - o.tense) > .02) { K.tense = o.tense; this.low.gain.setTargetAtTime(.30 * o.tense * o.tense, t, 1.2); }
    if (t > N.talk) { N.talk = t + .5 + R() * .9; for (const g of this.talk) g.setTargetAtTime((.004 + R() * .020) * (.35 + .65 * o.crowd), t, .35); }
    if (t > N.horn) { if (N.horn && o.room < .5 && this.ok) this.horn(); N.horn = t + 7 + R() * 18; }
    if (o.feet && o.speed > .4) { const run = o.speed > 3.4; this.way += o.speed * dt; if (this.way > (run ? 1.55 : .95)) { this.way = 0; this.foot = -this.foot; if (this.ok) this.step(run, this.foot); } }
    this.beat(dt, o, this.ok);
  }
  /** Two strokes, then rest. The picture feels it too (pulse), for whoever plays without sound. */
  beat(dt, o, loud) {
    if (o.near <= .02) { this.next.beat = .3; return; } this.next.beat -= dt; if (this.next.beat > 0) return; this.next.beat = 1.05 - .57 * o.near; this.pulse = 1;
    if (loud) { const t = this.ctx.currentTime, to = this.out(.15 + .45 * o.near); this.tone(to, t, .16, 1, 'sine', 74, 42, .008); this.tone(to, t + .19, .15, .7, 'sine', 66, 38, .008); }
  }
}
