// ANIMALS: the parts they share. A bent skeleton for every moment of every movement, baked into one texture per species; a model that is one skin;
// and a herd that draws all animals of a species at once, each in a coat of its own.
import * as THREE from 'three';
import { paint, skinDepth } from '../style.js';
import { coarse, fresh } from '../kit.js';
import { curve, normals, shade } from '../sculpt.js';

const _o = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _t = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4();
export const PI = Math.PI, TAU = PI * 2;

/** Pose fields by name, and a pose as a row of numbers. `list` fields may be given as one array: tail: [..5] fills t1..t5. */
export function fields(names, lists = {}) {
  const at = Object.fromEntries(names.map((n, i) => [n, i])), n = names.length;
  const row = (p, base = null) => { const v = base ? base.slice() : new Array(n).fill(0); for (const k in p) { const L = lists[k]; if (L) p[k].forEach((x, i) => { if (x !== undefined && i < L.length) v[at[L[i]]] = x; }); else { if (!(k in at)) throw new Error('no such pose field: ' + k); v[at[k]] = p[k]; } } return v; };
  return { at, n, row };
}
/** keys = [[moment 0..1, pose], ...]; a loop closes by itself. over(v, k) adds what runs on top (breath, wagging). Returns k => row. */
export function track(F, keys, loop, over = null) {
  const K = keys.map(([t, p]) => [t, ...F.row(p)]); if (loop && K[K.length - 1][0] < 1) K.push([1, ...K[0].slice(1)]);
  const c = K.length > 1 ? curve(K) : null, flat = K[0].slice(1), v = new Float64Array(F.n);
  return (k) => { const r = c ? c(k) : flat; for (let i = 0; i < v.length; i++) v[i] = r[i]; if (over) over(v, k); return v; };
}

/** Two bones a and b from a joint to a point (y, z) in their plane. sgn < 0: the joint between them points forward. Returns the directions of both as angles from "up". */
const _r = [0, 0];
export function reach(a, b, y, z, sgn) {
  const d = Math.min((a + b) * .998, Math.max(Math.abs(a - b) * 1.02 + 1e-4, Math.hypot(y, z))), f = Math.atan2(z, y), A = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), u = f + sgn * A, l = Math.hypot(y, z) || 1e-6;
  _r[0] = u; _r[1] = Math.atan2(z / l * d - a * Math.sin(u), y / l * d - a * Math.cos(u)); return _r;
}

/** All movements of one skeleton. bones: [{ name, parent, pos }], moves: { name: { dur, frames, once, travel, at(k) } }, solve(row, L) fills L[i] = { q, m, s } (turn, shift, size) in the parent's frame. */
export function bake(bones, moves, solve) {
  const n = bones.length, up = bones.map((b) => (b.parent == null ? -1 : bones.findIndex((c) => c.name === b.parent))), clips = {}; let rows = 0;
  for (const k in moves) { const c = moves[k]; clips[k] = { start: rows, frames: c.frames, dur: c.dur, once: !!c.once, travel: c.travel || 0, air: !!c.air }; rows += c.frames; }
  const total = Math.ceil(rows / 4) * 4, data = new Float32Array(n * 12 * total), L = bones.map(() => ({ q: new THREE.Quaternion(), m: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1) })), W = bones.map(() => new THREE.Matrix4()), one = new THREE.Vector3(1, 1, 1), S = new THREE.Matrix4();
  for (const k in moves) for (let f = 0; f < clips[k].frames; f++) {
    const c = moves[k]; for (const l of L) { l.q.identity(); l.m.set(0, 0, 0); l.s.set(1, 1, 1); } solve(c.at(c.once ? f / (c.frames - 1) : f / c.frames), L);
    for (let i = 0; i < n; i++) {
      const b = bones[i].pos, p = up[i], o = p < 0 ? [0, 0, 0] : bones[p].pos; _o.set(b[0] - o[0] + L[i].m.x, b[1] - o[1] + L[i].m.y, b[2] - o[2] + L[i].m.z); _m.compose(_o, L[i].q, one);
      if (p < 0) W[i].copy(_m); else W[i].multiplyMatrices(W[p], _m);
      S.copy(W[i]).scale(L[i].s).multiply(_m.makeTranslation(-b[0], -b[1], -b[2])); const e = S.elements, at = ((clips[k].start + f) * n + i) * 12; for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) data[at + r * 4 + q] = e[q * 4 + r]; // the size of a bone is its own: it is not handed on
    }
  }
  const tex = new THREE.DataTexture(data, n * 12, total / 4, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; return { tex, clips };
}

/** Collects the skins of one animal: positions, bones, and which part of the coat each point belongs to. */
export class Model {
  constructor() { this.P = []; this.N = []; this.C = []; this.F = []; this.S = []; this.S2 = []; this.Z = []; this.I = []; }
  /** mesh { V, T } of sculpt.js. bones(x, y, z) => [[bone, weight], ...]; zone(x, y, z) => number of the part; all = field of everything around it, for the soft shade. */
  add({ V, T }, { bones, zone, gloss = 0, all = null, k = .6, reach: far = 1 }) {
    const n0 = this.P.length / 3, N = normals(V, T), A = all ? shade({ V, T }, all, k, far) : null; for (let i = 0; i < V.length; i += 3) {
      const x = V[i], y = V[i + 1], z = V[i + 2], w = bones(x, y, z).filter((b) => b[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((s, b) => s + b[1], 0) || 1, a = A ? A[i / 3] : 1; while (w.length < 4) w.push([0, 0]);
      this.P.push(x, y, z); this.N.push(N[i], N[i + 1], N[i + 2]); this.C.push(a, a, a, 1); this.F.push(0, gloss); this.S.push(w[0][0], w[1][0], w[0][1] / t, w[1][1] / t); this.S2.push(w[2][1] / t, w[3][1] / t, w[2][0], w[3][0]); this.Z.push(typeof zone === 'function' ? zone(x, y, z) : zone);
    }
    for (const i of T) this.I.push(n0 + i); return this;
  }
  /** A ball, drawn out along the axes. */
  ball([x, y, z], [a, b, c], o, seg = 8, rows = 6) {
    const V = [], T = []; for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) { const p = j / rows * PI, q = i / seg * TAU; V.push(x + Math.sin(p) * Math.cos(q) * a, y + Math.cos(p) * b, z + Math.sin(p) * Math.sin(q) * c); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const p = j * seg + i, q = j * seg + (i + 1) % seg; T.push(p, q, p + seg, q, q + seg, p + seg); } return this.add(outward(V, T), o);
  }
  /** A tube through points [x, y, z, radius]. */
  tube(P, o, seg = 6) {
    const V = [], T = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(Math.abs(d.x) > .8 ? 0 : 1, Math.abs(d.x) > .8 ? 1 : 0, 0).cross(d).normalize(), v = d.clone().cross(u); for (let j = 0; j < seg; j++) { const q = j / seg * TAU, c = Math.cos(q) * p[3], s = Math.sin(q) * p[3]; V.push(p[0] + u.x * c + v.x * s, p[1] + u.y * c + v.y * s, p[2] + u.z * c + v.z * s); } });
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; T.push(a, b, a + seg, b, b + seg, a + seg); } for (let j = 1; j < seg - 1; j++) { const e = (P.length - 1) * seg; T.push(0, j + 1, j, e, e + j, e + j + 1); } return this.add(outward(V, T), o);
  }
  get tris() { return this.I.length / 3; }
  geometry() {
    const g = new THREE.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s)); A('position', this.P, 3); A('normal', this.N, 3); A('color', this.C, 4); A('fx', this.F, 2); A('aSkin', this.S, 4); A('aSkin2', this.S2, 4); A('aZone', this.Z, 1);
    g.setIndex(this.I); g.computeBoundingSphere(); return g;
  }
}

/** Turns a closed mesh the right way out. */
function outward(V, T) { let v = 0; for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3; v += V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) + V[a + 1] * (V[b + 2] * V[c] - V[b] * V[c + 2]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c]); } if (v < 0) for (let t = 0; t < T.length; t += 3) [T[t + 1], T[t + 2]] = [T[t + 2], T[t + 1]]; return { V, T }; }

/** Weights by nearness to the bones: segs = [[bone, a, b, radius], ...] (a, b = ends of the bone); soft = how wide a joint bends, in metres. */
export function nearest(segs, soft) {
  return (x, y, z) => {
    let best = 1e9; const D = segs.map(([b, p, q, r]) => { const ex = q[0] - p[0], ey = q[1] - p[1], ez = q[2] - p[2], l = ex * ex + ey * ey + ez * ez, t = l ? Math.max(0, Math.min(1, ((x - p[0]) * ex + (y - p[1]) * ey + (z - p[2]) * ez) / l)) : 0, d = Math.hypot(x - p[0] - ex * t, y - p[1] - ey * t, z - p[2] - ez * t) - r; if (d < best) best = d; return [b, d]; });
    return D.map(([b, d]) => [b, Math.exp(-(((d - best) / soft) ** 2) * 1.4)]);
  };
}

/** Colours of all coats of a species: rows of palette hexes, one per part. */
export function wardrobe(coats) {
  const w = Math.max(...coats.map((c) => c.length)), d = new Float32Array(w * coats.length * 4), c = new THREE.Color(); coats.forEach((row, j) => { for (let i = 0; i < w; i++) { c.setHex(row[i] ?? row[0]); d.set([c.r, c.g, c.b, 1], (j * w + i) * 4); } });
  const t = new THREE.DataTexture(d, w, coats.length, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}

/** All animals of one species on the screen, in one draw call. */
export class Herd {
  constructor(scene, { name, model, baked, coats, cap, shadow = true }) {
    const full = model.geometry(), mat = paint({ skin: baked.tex, coat: wardrobe(coats) }), depth = skinDepth(baked.tex); this.clips = baked.clips; this.cap = cap; this.tris = model.tris;
    this.lods = [full, coarse(full, .018)].map((g, k) => {
      const I = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, aA = I('aA', 4), aB = I('aB', 4), aC = I('aCoat', 1);
      const m = new THREE.InstancedMesh(g, mat, cap); m.name = 'animals-' + name + (k ? '-far' : ''); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.customDepthMaterial = depth; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; scene.add(m); return { m, aA, aB, aC, n: 0 };
    }); this.mesh = this.lods[0].m;
  }
  begin() { for (const l of this.lods) l.n = 0; }
  row(a, i, c, ph, mix) {
    if (c.once) { const f = Math.max(0, Math.min(1, ph)) * (c.frames - 1), k = Math.min(c.frames - 2, Math.floor(f)); a[i] = c.start + k; a[i + 1] = c.start + k + 1; a[i + 2] = f - k; } else { const f = (ph - Math.floor(ph)) * c.frames, k = Math.floor(f) % c.frames; a[i] = c.start + k; a[i + 1] = c.start + (k + 1) % c.frames; a[i + 2] = f - Math.floor(f); } a[i + 3] = mix;
  }
  /** o: { x, y, z, yaw, pitch, roll, spin, s, clip, phase, clip2, phase2, mix, coat }. y = ground under the feet. off = metres from the eye: from 14 on the model has fewer triangles. */
  put(o, off = 0) {
    const c = this.clips[o.clip], L = this.lods[off > 14 ? 1 : 0]; if (!c || L.n >= this.cap) return; const i = L.n++; _e.set(o.pitch || 0, o.yaw, o.roll || 0); _q.setFromEuler(_e); if (o.spin) _q.multiply(_t.setFromAxisAngle(_y, o.spin)); L.m.instanceMatrix.array.set(_m.compose(_o.set(o.x, o.y, o.z), _q, _s.setScalar(o.s)).elements, i * 16);
    const d = o.clip2 && o.mix > .001 ? this.clips[o.clip2] : null; this.row(L.aA.array, i * 4, c, o.phase, d ? o.mix : 0); if (d) this.row(L.aB.array, i * 4, d, o.phase2, 0); L.aC.array[i] = o.coat;
  }
  end() { for (const { m, aA, aB, aC, n } of this.lods) { m.count = n; m.visible = n > 0; if (n) { fresh(m.instanceMatrix, n); fresh(aA, n); fresh(aB, n); fresh(aC, n); } } }
}
