// BODIES. Every skeleton knows the exact shape of its owner, so an arm can be told to stay out of the coat, the lap, the table, the wall and other people.
//
//   rig = rigOf(person, geometry?)   the shape of one outfit, measured once on its near model. People who share clips but not clothes have a rig each.
//                                    Trunk, skirt of the coat and head are a skin of distances round an axis (Skin below), bent by the same weights as the
//                                    cloth itself; thighs, shins and arms are capsules; the hand is a handful of points on its own surface.
//   rig.settle(data, clips)          once, while baking: no forearm or hand passes through its own body in any frame of any clip. Clips that touch the
//                                    body on purpose (clip.touch) are no exception: a hand rests ON the cloth, never in it.
//   rig.pose(P, at, ...)             live: one skeleton in P (12 numbers per bone, rows of a 3x4 matrix that carries the modelled body to the posed one)
//   rig.look / point / reach / keep  live: bend that skeleton. All of them work in the person's own space (feet at 0, facing +z).
//   rig.expel(P, p, r)               p out of this body as it stands in P: how others keep their hands off it
// Nothing here allocates while the game runs.
import * as THREE from 'three';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const STATIONS = [0, .34, .68, 1], HAND_POINTS = 9; // where along the forearm, and how many points of the hand, are felt for

// ── small matrix work on flat arrays: bone i of P starts at i * 12 ──
const joint = (P, i, p, o) => { const k = i * 12; for (let r = 0; r < 3; r++) o[r] = P[k + r * 4] * p[0] + P[k + r * 4 + 1] * p[1] + P[k + r * 4 + 2] * p[2] + P[k + r * 4 + 3]; return o; };
const R9 = new Float64Array(9), T9 = new Float64Array(12);
/** Rotation that takes direction a to direction b the short way. False when there is nothing to do. */
function between(a, b, R = R9) {
  const la = Math.hypot(a[0], a[1], a[2]), lb = Math.hypot(b[0], b[1], b[2]); if (la < 1e-6 || lb < 1e-6) return false;
  const ax = a[0] / la, ay = a[1] / la, az = a[2] / la, bx = b[0] / lb, by = b[1] / lb, bz = b[2] / lb, c = ax * bx + ay * by + az * bz; if (c > .9999999 || c < -.995) return false;
  const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, k = 1 / (1 + c);
  R[0] = c + x * x * k; R[1] = x * y * k - z; R[2] = x * z * k + y; R[3] = y * x * k + z; R[4] = c + y * y * k; R[5] = y * z * k - x; R[6] = z * x * k - y; R[7] = z * y * k + x; R[8] = c + z * z * k; return true;
}
const quat9 = (q, R = R9) => { const { x, y, z, w } = q; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); return R; };
/** Turn bone i (as posed) by R about the point p. */
function spin(P, i, R, p) {
  const k = i * 12; for (let q = 0; q < 12; q++) T9[q] = P[k + q];
  for (let c = 0; c < 4; c++) { const x = T9[c] - (c === 3 ? p[0] : 0), y = T9[4 + c] - (c === 3 ? p[1] : 0), z = T9[8 + c] - (c === 3 ? p[2] : 0); for (let r = 0; r < 3; r++) P[k + r * 4 + c] = R[r * 3] * x + R[r * 3 + 1] * y + R[r * 3 + 2] * z + (c === 3 ? p[r] : 0); }
}

const S = [0, 0, 0], E0 = [0, 0, 0], W0 = [0, 0, 0], E1 = [0, 0, 0], W1 = [0, 0, 0], E2 = [0, 0, 0], W2 = [0, 0, 0], pt = [0, 0, 0], a3 = [0, 0, 0], b3 = [0, 0, 0], c3 = [0, 0, 0], d3 = [0, 0, 0], q3 = [0, 0, 0];
const _m4 = new THREE.Matrix4(), _n4 = new THREE.Matrix4(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();

// ── poses as joints: seven numbers per bone, how it is turned in its parent (x, y, z, w) and where its joint sits there. Whatever is blended this way keeps the length of every bone. ──
const JA = new Float64Array(7 * 160), JB = new Float64Array(7 * 160), WQ = new Float64Array(4 * 160), WP = new Float64Array(3 * 160), SA = new Float32Array(12 * 160), SB = new Float32Array(12 * 160), FT = new Float64Array(12), KEEP = new Float32Array(12 * 160);
/** Turn b (at bi) towards c by k, the short way, into o (at oi). */
function slerp(o, oi, ax, ay, az, aw, bx, by, bz, bw, k) {
  let c = ax * bx + ay * by + az * bz + aw * bw; if (c < 0) { c = -c; bx = -bx; by = -by; bz = -bz; bw = -bw; } let u = 1 - k, v = k; if (c < .9995) { const a = Math.acos(c), s = Math.sin(a); u = Math.sin(u * a) / s; v = Math.sin(v * a) / s; }
  const x = ax * u + bx * v, y = ay * u + by * v, z = az * u + bz * v, w = aw * u + bw * v, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); o[oi] = x * l; o[oi + 1] = y * l; o[oi + 2] = z * l; o[oi + 3] = w * l;
}

/** Keeps the arm's lengths: the wrist within reach and no nearer to the shoulder than an elbow folds (tight), the elbow on its circle as close as possible to where it wanted to be. */
function fold(Sh, El, Wr, A, B, tight = true) {
  let x = Wr[0] - Sh[0], y = Wr[1] - Sh[1], z = Wr[2] - Sh[2]; const l = Math.hypot(x, y, z) || 1e-5, d = clamp(l, tight ? Math.sqrt(A * A + B * B - 1.68 * A * B) : Math.abs(A - B) + .04, (A + B) * .9985); x /= l; y /= l; z /= l;
  Wr[0] = Sh[0] + x * d; Wr[1] = Sh[1] + y * d; Wr[2] = Sh[2] + z * d;
  const c = (A * A + d * d - B * B) / (2 * d), h = Math.sqrt(Math.max(0, A * A - c * c)), bx = Sh[0] + x * c, by = Sh[1] + y * c, bz = Sh[2] + z * c;
  let ex = El[0] - bx, ey = El[1] - by, ez = El[2] - bz, k = ex * x + ey * y + ez * z; ex -= x * k; ey -= y * k; ez -= z * k; let e = Math.hypot(ex, ey, ez);
  if (e < 1e-4) { ex = x * y; ey = y * y - 1; ez = z * y; e = Math.hypot(ex, ey, ez) || 1; } // straight arm: let the elbow hang
  El[0] = bx + ex / e * h; El[1] = by + ey / e * h; El[2] = bz + ez / e * h;
}

/**
 * The outside of a trunk or a head: how far the cloth is from an upright axis, for every height and every direction, and which bones carry it there.
 * A point is brought back into the modelled pose by those same bones, compared there, and pushed out along the slope of the cloth.
 */
const COLS = 36, STEP = .024, L3 = [0, 0, 0], G3 = [0, 0, 0];
/** p as bone b sees it, into G3. */
const inside = (P, p, b) => { const k = b * 12, x = p[0] - P[k + 3], y = p[1] - P[k + 7], z = p[2] - P[k + 11]; G3[0] = P[k] * x + P[k + 4] * y + P[k + 8] * z; G3[1] = P[k + 1] * x + P[k + 5] * y + P[k + 9] * z; G3[2] = P[k + 2] * x + P[k + 6] * y + P[k + 10] * z; };
class Skin {
  /** by(bone) = the bone that counts for it, or -1: not part of this. starts = [[bone, all bones of its neighbourhood], ...] */
  constructor(g, n, by, starts) {
    const V = g.attributes.position.array, K = g.attributes.aSkin.array, I = g.index.array, own = new Int16Array(V.length / 3), T = this.T = [], slot = new Int16Array(n).fill(-1); this.ok = false; let lo = 9, hi = -9, zf = -9, zb = 9;
    for (let v = 0; v < own.length; v++) { const b = by(K[v * 4 + 2] >= K[v * 4 + 3] ? K[v * 4] : K[v * 4 + 1]); own[v] = b; if (b < 0) continue; if (slot[b] < 0) { slot[b] = T.length; T.push(b); } const y = V[v * 3 + 1], z = V[v * 3 + 2]; lo = Math.min(lo, y); hi = Math.max(hi, y); zf = Math.max(zf, z); zb = Math.min(zb, z); }
    if (!(hi > lo)) return; this.lo = lo; this.hi = hi; const N = this.N = Math.max(3, Math.ceil((hi - lo) / STEP) + 1), m = T.length; let sz = 0, sn = 0; for (let v = 0; v < own.length; v++) if (own[v] >= 0) { sz += V[v * 3 + 2]; sn++; } const zc = this.zc = clamp(sz / sn, zb + .05, zf - .05);
    const R = this.R = new Float32Array(N * COLS), W = this.W = new Float32Array(N * COLS * m), C = new Float32Array(N * COLS), w = new Float32Array(m), p = [0, 0, 0];
    const side = new Int16Array(n * n).fill(-1); for (const k of T) for (let i = 0; i < n; i++) { const o = by(i); side[k * n + i] = slot[o < 0 || slot[o] < 0 ? k : o]; }
    const v3 = [0, 0, 0], f = [0, 0, 0], span = (u, v) => Math.hypot(V[u * 3] - V[v * 3], V[u * 3 + 1] - V[v * 3 + 1], V[u * 3 + 2] - V[v * 3 + 2]);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2]; if (own[a] < 0 || own[b] < 0 || own[c] < 0) continue; const far = Math.max(span(a, b), span(b, c), span(c, a)), n1 = clamp(Math.ceil(far / .014), 1, 12); v3[0] = a; v3[1] = b; v3[2] = c;
      for (let i = 0; i <= n1; i++) for (let j = 0; j <= n1 - i; j++) {
        f[0] = i / n1; f[1] = j / n1; f[2] = 1 - (i + j) / n1; w.fill(0); p[0] = p[1] = p[2] = 0;
        for (let q = 0; q < 3; q++) { const v = v3[q], e = f[q]; p[0] += V[v * 3] * e; p[1] += V[v * 3 + 1] * e; p[2] += V[v * 3 + 2] * e; for (let r = 0; r < 2; r++) { const k = K[v * 4 + 2 + r]; if (k > 0) w[side[own[v] * n + K[v * 4 + r]]] += k * e; } }
        const x = p[0], z = p[2] - zc, r = Math.sqrt(x * x + z * z), d = Math.round((Math.atan2(x, z) / TAU + 1) * COLS) % COLS, k = Math.round((p[1] - lo) / (hi - lo) * (N - 1)) * COLS + d; if (r > R[k]) R[k] = r; C[k]++; for (let q = 0; q < m; q++) W[k * m + q] += w[q];
      }
    }
    // Directions nobody was seen in take after the ones beside them; empty heights after the ones above and below.
    const full = []; for (let y = 0; y < N; y++) { let n = 0; for (let a = 0; a < COLS; a++) { const k = y * COLS + a; if (C[k]) { n++; for (let q = 0; q < m; q++) W[k * m + q] /= C[k]; } } full.push(n); }
    const copy = (k, i, j, f) => { R[k] = lerp(R[i], R[j], f); for (let q = 0; q < m; q++) W[k * m + q] = lerp(W[i * m + q], W[j * m + q], f); };
    for (let y = 0; y < N; y++) if (full[y]) for (let a = 0; a < COLS; a++) { const k = y * COLS + a; if (C[k]) continue; let l = 1, r = 1; while (!C[y * COLS + (a - l + COLS) % COLS]) l++; while (!C[y * COLS + (a + r) % COLS]) r++; copy(k, y * COLS + (a - l + COLS) % COLS, y * COLS + (a + r) % COLS, l / (l + r)); }
    for (let y = 0; y < N; y++) if (!full[y]) { let d = y, u = y; while (d > 0 && !full[d]) d--; while (u < N - 1 && !full[u]) u++; for (let a = 0; a < COLS; a++) copy(y * COLS + a, (full[d] ? d : u) * COLS + a, (full[u] ? u : d) * COLS + a, u > d ? (y - d) / (u - d) : 0); }
    // The stretch of height where each of the leading bones has the most to say: there the search begins.
    this.start = starts.filter(([b]) => slot[b] >= 0).map(([b, L]) => { let y0 = 9, y1 = -9; const S = L.map((q) => slot[q]).filter((q) => q >= 0); for (let y = 0; y < N; y++) { let mine = 0, all = 0; for (let a = 0; a < COLS; a++) for (let q = 0; q < m; q++) { const x = W[(y * COLS + a) * m + q]; all += x; if (S.includes(q)) mine += x; } if (mine > all * .42) { const h = lo + (hi - lo) * y / (N - 1); y0 = Math.min(y0, h); y1 = Math.max(y1, h); } } return { b, y0, y1 }; }).filter((q) => q.y1 >= q.y0); this.w = new Float32Array(m); this.top = R.reduce((a, b) => Math.max(a, b), 0); this.ok = this.start.length > 0;
  }
  /** Bone weights at L3 into this.w. */
  weigh() { const m = this.T.length, w = this.w, y = clamp(Math.round((L3[1] - this.lo) / (this.hi - this.lo) * (this.N - 1)), 0, this.N - 1), f = (Math.atan2(L3[0], L3[2] - this.zc) / TAU + 1) * COLS, a = Math.floor(f), u = f - a, i = (y * COLS + a % COLS) * m, j = (y * COLS + (a + 1) % COLS) * m; for (let q = 0; q < m; q++) w[q] = this.W[i + q] * (1 - u) + this.W[j + q] * u; }
  /** p (thickness r) out of here. Returns how far it moved. */
  push(P, p, r) {
    const T = this.T, w = this.w, m = T.length;
    this.far = this.top + r + .06; let best = 9, bx = 0, by = 0, bz = 0; for (const e of this.start) { inside(P, p, e.b); const o = Math.max(e.y0 - G3[1], G3[1] - e.y1, 0); if (o >= best || G3[1] < this.lo - .06 || G3[1] > this.hi + .06 || G3[0] * G3[0] + (G3[2] - this.zc) * (G3[2] - this.zc) > this.far * this.far) continue; best = o; bx = G3[0]; by = G3[1]; bz = G3[2]; }
    if (best > .3) return 0; L3[0] = bx; L3[1] = by; L3[2] = bz;
    for (let it = 0; it < 2; it++) { this.weigh(); let x = 0, y = 0, z = 0, s = 0; for (let q = 0; q < m; q++) if (w[q] > .02) { inside(P, p, T[q]); x += G3[0] * w[q]; y += G3[1] * w[q]; z += G3[2] * w[q]; s += w[q]; } if (s < .01) return 0; L3[0] = x / s; L3[1] = y / s; L3[2] = z / s; }
    if (L3[1] < this.lo - r || L3[1] > this.hi + r) return 0;
    const N = this.N, dx = L3[0], dz = L3[2] - this.zc, l = Math.hypot(dx, dz), h = clamp((L3[1] - this.lo) / (this.hi - this.lo)) * (N - 1), y = Math.min(N - 2, Math.floor(h)), v = h - y, f = (Math.atan2(dx, dz) / TAU + 1) * COLS, a = Math.floor(f), u = f - a, i = a % COLS, j = (a + 1) % COLS, R = this.R, A = R[y * COLS + i], B = R[y * COLS + j], C = R[(y + 1) * COLS + i], D = R[(y + 1) * COLS + j];
    const out = clamp(Math.max(this.lo - L3[1], L3[1] - this.hi) / Math.max(r, .004)), rad = lerp(lerp(A, B, u), lerp(C, D, u), v) * Math.sqrt(1 - out * out); if (l > rad + r * 1.6) return 0;
    const sy = clamp(-(lerp(C, D, u) - lerp(A, B, u)) * (N - 1) / (this.hi - this.lo), -1.2, 1.2), sa = clamp(-lerp(B - A, D - C, v) * COLS / TAU / Math.max(l, .05), -.9, .9), g = Math.sqrt(1 + sy * sy + sa * sa), d = (l - rad) / g; if (d >= r) return 0;
    const ux = l > 1e-4 ? dx / l : 0, uz = l > 1e-4 ? dz / l : 1, k = (r - d) / g, nx = (ux + sa * uz) * k, ny = sy * k, nz = (uz - sa * ux) * k; let x = 0, yy = 0, z = 0, s = 0; for (let q = 0; q < m; q++) if (w[q] > .02) { const o = T[q] * 12, e = w[q]; x += e * (P[o] * nx + P[o + 1] * ny + P[o + 2] * nz); yy += e * (P[o + 4] * nx + P[o + 5] * ny + P[o + 6] * nz); z += e * (P[o + 8] * nx + P[o + 9] * ny + P[o + 10] * nz); s += e; }
    p[0] += x / s; p[1] += yy / s; p[2] += z / s; return r - d;
  }
}

const RIGS = new WeakMap();
/** The rig of one outfit. geometry: its near model, when somebody has it at hand already. */
export function rigOf(person, geometry = null) { let r = RIGS.get(person); if (!r) RIGS.set(person, r = new Rig(person, geometry)); return r; }
export const measured = (person) => RIGS.get(person) || null;

export class Rig {
  constructor(person, geometry = null) {
    const B = this.bones = person.bones, I = this.index = Object.fromEntries(B.map((b, i) => [b.name, i])); this.n = B.length;
    this.under = B.map((_, i) => B.map((__, j) => j).filter((j) => { for (let q = j; q != null && q >= 0; q = B[q].parent == null ? -1 : I[B[q].parent]) if (q === i) return true; return false; })); // everything that hangs on a bone, itself included
    this.ok = ['root', 'spine', 'chest', 'head', 'lUpperArm', 'lForeArm', 'lHand', 'rUpperArm', 'rForeArm', 'rHand'].every((k) => k in I);
    if (this.ok) try { this.measure(geometry || person.build(0).geometry()); } catch (e) { console.error(e); this.ok = false; }
  }

  // ───────────────────────── joints ─────────────────────────
  /** P into joints J. root (optional) = [x, z, sin, cos]: the whole body stands somewhere else. */
  split(P, J, root = null) {
    const n = this.n, T = this.tree ||= this.bones.map((b) => (b.parent == null ? -1 : this.index[b.parent])), A = this.at ||= Float64Array.from(this.bones.flatMap((b) => b.pos));
    for (let i = 0; i < n; i++) {
      const k = i * 12, q = i * 4, m = i * 3, o = i * 7; let a = P[k], b = P[k + 1], c = P[k + 2], d = P[k + 4], e = P[k + 5], f = P[k + 6], g = P[k + 8], h = P[k + 9], l = P[k + 10]; const px = A[m], py = A[m + 1], pz = A[m + 2];
      let x, y, z, w, s; if (a + e + l > 0) { s = Math.sqrt(a + e + l + 1) * 2; w = s / 4; x = (h - f) / s; y = (c - g) / s; z = (d - b) / s; } else if (a > e && a > l) { s = Math.sqrt(1 + a - e - l) * 2; w = (h - f) / s; x = s / 4; y = (b + d) / s; z = (c + g) / s; } else if (e > l) { s = Math.sqrt(1 + e - a - l) * 2; w = (c - g) / s; x = (b + d) / s; y = s / 4; z = (f + h) / s; } else { s = Math.sqrt(1 + l - a - e) * 2; w = (d - b) / s; x = (c + g) / s; y = (f + h) / s; z = s / 4; }
      s = 1 / Math.sqrt(x * x + y * y + z * z + w * w); x *= s; y *= s; z *= s; w *= s; let X = a * px + b * py + c * pz + P[k + 3], Y = d * px + e * py + f * pz + P[k + 7], Z = g * px + h * py + l * pz + P[k + 11];
      if (root) { const u = X, v = Z, r = Math.atan2(root[2], root[3]) / 2, S = Math.sin(r), C = Math.cos(r), x0 = x, y0 = y, z0 = z, w0 = w; X = root[3] * u + root[2] * v + root[0]; Z = -root[2] * u + root[3] * v + root[1]; x = C * x0 + S * z0; y = C * y0 + S * w0; z = C * z0 - S * x0; w = C * w0 - S * y0; }
      WQ[q] = x; WQ[q + 1] = y; WQ[q + 2] = z; WQ[q + 3] = w; WP[m] = X; WP[m + 1] = Y; WP[m + 2] = Z; const p = T[i];
      if (p < 0) { J[o] = x; J[o + 1] = y; J[o + 2] = z; J[o + 3] = w; J[o + 4] = X; J[o + 5] = Y; J[o + 6] = Z; continue; }
      const u = -WQ[p * 4], v = -WQ[p * 4 + 1], t = -WQ[p * 4 + 2], r = WQ[p * 4 + 3]; J[o] = r * x + u * w + v * z - t * y; J[o + 1] = r * y - u * z + v * w + t * x; J[o + 2] = r * z + u * y - v * x + t * w; J[o + 3] = r * w - u * x - v * y - t * z;
      X -= WP[p * 3]; Y -= WP[p * 3 + 1]; Z -= WP[p * 3 + 2]; const tx = 2 * (v * Z - t * Y), ty = 2 * (t * X - u * Z), tz = 2 * (u * Y - v * X); J[o + 4] = X + r * tx + v * tz - t * ty; J[o + 5] = Y + r * ty + t * tx - u * tz; J[o + 6] = Z + r * tz + u * ty - v * tx;
    } return J;
  }
  /** Joints J into P. */
  join(J, P) {
    const T = this.tree, A = this.at; for (let i = 0; i < this.n; i++) {
      const o = i * 7, p = T[i], q = i * 4, m = i * 3, k = i * 12; let x = J[o], y = J[o + 1], z = J[o + 2], w = J[o + 3], X = J[o + 4], Y = J[o + 5], Z = J[o + 6];
      if (p >= 0) { const u = WQ[p * 4], v = WQ[p * 4 + 1], t = WQ[p * 4 + 2], r = WQ[p * 4 + 3], a = x, b = y, c = z, d = w; x = r * a + u * d + v * c - t * b; y = r * b - u * c + v * d + t * a; z = r * c + u * b - v * a + t * d; w = r * d - u * a - v * b - t * c; const tx = 2 * (v * Z - t * Y), ty = 2 * (t * X - u * Z), tz = 2 * (u * Y - v * X), x1 = X + r * tx + v * tz - t * ty, y1 = Y + r * ty + t * tx - u * tz, z1 = Z + r * tz + u * ty - v * tx; X = WP[p * 3] + x1; Y = WP[p * 3 + 1] + y1; Z = WP[p * 3 + 2] + z1; }
      WQ[q] = x; WQ[q + 1] = y; WQ[q + 2] = z; WQ[q + 3] = w; WP[m] = X; WP[m + 1] = Y; WP[m + 2] = Z; const a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - x * w), g = 2 * (x * z - y * w), h = 2 * (y * z + x * w), l = 1 - 2 * (x * x + y * y), px = A[m], py = A[m + 1], pz = A[m + 2];
      P[k] = a; P[k + 1] = b; P[k + 2] = c; P[k + 3] = X - a * px - b * py - c * pz; P[k + 4] = d; P[k + 5] = e; P[k + 6] = f; P[k + 7] = Y - d * px - e * py - f * pz; P[k + 8] = g; P[k + 9] = h; P[k + 10] = l; P[k + 11] = Z - g * px - h * py - l * pz;
    } return P;
  }
  /** Between the poses A and B, k of the way, into P. Every joint turns, nothing shrinks; the feet stay where the two poses have them on average, so nobody slides or sinks. */
  blend(P, A, B, k, root = null) {
    this.split(A, JA); this.split(B, JB, root); const n = this.n * 7, L = this.legs ||= ['l', 'r'].filter((s) => ['Thigh', 'Shin', 'Foot'].every((b) => s + b in this.index)).map((s) => { const [a, b, c] = ['Thigh', 'Shin', 'Foot'].map((q) => this.index[s + q]), d = (i, j) => Math.hypot(...[0, 1, 2].map((q) => this.bones[i].pos[q] - this.bones[j].pos[q])); return { a, b, c, A: d(a, b), B: d(b, c) }; });
    for (let q = 0; q < L.length; q++) { const l = L[q]; joint(A, l.c, this.bones[l.c].pos, a3); joint(B, l.c, this.bones[l.c].pos, b3); if (root) { const x = b3[0], z = b3[2]; b3[0] = root[3] * x + root[2] * z + root[0]; b3[2] = -root[2] * x + root[3] * z + root[1]; } for (let r = 0; r < 3; r++) FT[q * 3 + r] = a3[r] + (b3[r] - a3[r]) * k; }
    for (let o = 0; o < n; o += 7) { slerp(JA, o, JA[o], JA[o + 1], JA[o + 2], JA[o + 3], JB[o], JB[o + 1], JB[o + 2], JB[o + 3], k); for (let r = 4; r < 7; r++) JA[o + r] += (JB[o + r] - JA[o + r]) * k; } this.join(JA, P);
    for (let q = 0; q < L.length; q++) {
      const l = L[q], p = this.bones; joint(P, l.a, p[l.a].pos, S); joint(P, l.b, p[l.b].pos, E1); joint(P, l.c, p[l.c].pos, W1); let m = 0; for (let r = 0; r < 3; r++) m += (FT[q * 3 + r] - W1[r]) ** 2; m = Math.sqrt(m); const f = m < 1e-4 ? 0 : clamp(1.6 - m / .16); if (f <= 0) continue; // two poses that far apart have no foot in common
      for (let r = 0; r < 3; r++) { d3[r] = (FT[q * 3 + r] - W1[r]) * f; W1[r] += d3[r]; E1[r] += d3[r] * .5; } for (let r = 0; r < 12; r++) _hold[r] = P[l.c * 12 + r]; fold(S, E1, W1, l.A, l.B, false); this.limb(P, l.a, l.b, l.c, E1, W1, _hold);
    } return P;
  }
  /** A two-bone limb a-b-c to elbow or knee El and end Wr. H (optional) = the matrix whose turn the end keeps. */
  limb(P, a, b, c, El, Wr, H = null) {
    const p = this.bones; joint(P, a, p[a].pos, S); joint(P, b, p[b].pos, a3); for (let q = 0; q < 3; q++) { b3[q] = a3[q] - S[q]; d3[q] = El[q] - S[q]; } if (between(b3, d3)) for (const i of this.under[a]) spin(P, i, R9, S);
    joint(P, b, p[b].pos, a3); joint(P, c, p[c].pos, q3); for (let q = 0; q < 3; q++) { b3[q] = q3[q] - a3[q]; d3[q] = Wr[q] - a3[q]; } if (between(b3, d3)) for (const i of this.under[b]) spin(P, i, R9, a3);
    if (H) this._keep(P, null, H, c);
  }
  /** What is left of a leap from pose Q to pose P, as joints, into D; and D, k of it, back on top of P. */
  leap(Q, P, D) {
    this.split(Q, JA); this.split(P, JB); for (let o = 0; o < this.n * 7; o += 7) { const x = JA[o], y = JA[o + 1], z = JA[o + 2], w = JA[o + 3], u = -JB[o], v = -JB[o + 1], t = -JB[o + 2], r = JB[o + 3]; D[o] = w * u + x * r + y * t - z * v; D[o + 1] = w * v - x * t + y * r + z * u; D[o + 2] = w * t + x * v - y * u + z * r; D[o + 3] = w * r - x * u - y * v - z * t; for (let q = 4; q < 7; q++) D[o + q] = JA[o + q] - JB[o + q]; }
  }
  rest(P, D, k) {
    this.split(P, JA); for (let o = 0; o < this.n * 7; o += 7) { slerp(FT, 0, 0, 0, 0, 1, D[o], D[o + 1], D[o + 2], D[o + 3], k); const x = FT[0], y = FT[1], z = FT[2], w = FT[3], u = JA[o], v = JA[o + 1], t = JA[o + 2], r = JA[o + 3]; JA[o] = w * u + x * r + y * t - z * v; JA[o + 1] = w * v - x * t + y * r + z * u; JA[o + 2] = w * t + x * v - y * u + z * r; JA[o + 3] = w * r - x * u - y * v - z * t; for (let q = 4; q < 7; q++) JA[o + q] += D[o + q] * k; } this.join(JA, P);
  }

  // ───────────────────────── measuring ─────────────────────────
  measure(g) {
    const I = this.index, B = this.bones, V = g.attributes.position.array, K = g.attributes.aSkin?.array; if (!K) { this.ok = false; return; }
    const by = B.map(() => []); for (let v = 0, k = 0; v < V.length; v += 3, k += 4) by[K[k + 2] >= K[k + 3] ? K[k] : K[k + 1]]?.push([V[v], V[v + 1], V[v + 2]]);
    const pos = (n) => B[I[n]].pos, off = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1)); return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t); };
    const pick = (L, q, none) => { if (!L.length) return none; L.sort((a, b) => a - b); return L[Math.min(L.length - 1, Math.floor(L.length * q))]; };
    const cap = (n, a, b, none, q = .72) => ({ i: I[n], a, b, r: clamp(pick(by[I[n]].map((p) => off(p, a, b)), q, none), none * .5, none * 1.7) });
    const top = pos('lUpperArm')[1], hip = (I.lThigh != null ? pos('lThigh')[1] : pos('root')[1]);
    this.size = top / 1.44;
    const skull = new Set(this.under[I.neck ?? I.head]), coat = B.map((b, i) => (/^coat/.test(b.name) ? i : -1)).filter((i) => i >= 0),
      trunk = (i) => (i === I.root || i === I.spine || i === I.chest || coat.includes(i) ? i : /^[lr]Clav/.test(B[i].name) ? I.chest : -1) /* bags, capes and scarves hang loose: they give way to an arm */, face = (i) => (!skull.has(i) ? -1 : i === I.neck ? i : I.head);
    this.skins = [new Skin(g, B.length, trunk, [[I.chest, [I.chest]], [I.spine, [I.spine]], [I.root, [I.root, ...coat]]]), new Skin(g, B.length, face, [[I.head, [I.head]], ...(I.neck != null ? [[I.neck, [I.neck]]] : [])])].filter((q) => q.ok);
    this.solid = [];
    for (const s of ['l', 'r']) if (I[s + 'Thigh'] != null && I[s + 'Shin'] != null) this.solid.push({ ...cap(s + 'Thigh', pos(s + 'Thigh'), pos(s + 'Shin'), .082), soft: .004 }, ...(I[s + 'Foot'] != null ? [{ ...cap(s + 'Shin', pos(s + 'Shin'), pos(s + 'Foot'), .060), soft: .004 }] : []));
    for (const b of B) if (/^coat/.test(b.name)) { // a panel of the skirt: a soft ridge just inside the cloth
      const L = by[I[b.name]].filter((p) => p[1] < b.pos[1] - .02); if (!L.length) continue; const low = Math.min(...L.map((p) => p[1])), H = L.filter((p) => p[1] < low + .06), m = [0, 1, 2].map((q) => H.reduce((t, p) => t + p[q], 0) / H.length), r = .055, d = Math.hypot(b.pos[0], b.pos[2]) || 1, e = Math.hypot(m[0], m[2]) || 1;
      this.solid.push({ i: I[b.name], a: [b.pos[0] * (1 - r / d), b.pos[1], b.pos[2] * (1 - r / d)], b: [m[0] * (1 - r / e), m[1], m[2] * (1 - r / e)], r, soft: .004 });
    }
    this.arm = {};
    for (const [p, s] of [['l', 1], ['r', -1]]) {
      const Sh = pos(p + 'UpperArm'), El = pos(p + 'ForeArm'), Wr = pos(p + 'Hand'), hand = [...by[I[p + 'Hand']]]; for (const b of B) if (new RegExp(`^${p}(Index|Mid|Ring|Little|Thumb)`).test(b.name)) hand.push(...by[I[b.name]]);
      let end = [Wr[0], Wr[1] - .15 * this.size, Wr[2]], far = 0; for (const v of hand) { const d = Math.hypot(v[0] - Wr[0], v[1] - Wr[1], v[2] - Wr[2]); if (d > far && d < .24) { far = d; end = v; } }
      if (far > .08) { const c = [0, 0, 0]; let n = 0; for (const v of hand) if (Math.hypot(v[0] - Wr[0], v[1] - Wr[1], v[2] - Wr[2]) > far * .82) { c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; n++; } end = c.map((x) => x / n); }
      const up = cap(p + 'UpperArm', Sh, El, .052, .85), fore = cap(p + 'ForeArm', El, Wr, .042, .85), has = (n) => (I[p + n] != null ? I[p + n] : -1);
      // How thick the sleeve is along the forearm, and points spread evenly over the hand, each on the bone it belongs to.
      const L = by[fore.i].map((q) => { const d = [Wr[0] - El[0], Wr[1] - El[1], Wr[2] - El[2]], t = ((q[0] - El[0]) * d[0] + (q[1] - El[1]) * d[1] + (q[2] - El[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); return [t, off(q, El, Wr)]; }), r = STATIONS.map((t) => clamp(pick(L.filter((q) => Math.abs(q[0] - t) < .17).map((q) => q[1]), .9, fore.r), fore.r * .6, .085)); r[0] = Math.min(r[0], up.r);
      const all = this.under[I[p + 'Hand']].filter((i) => i === I[p + 'Hand'] || /^[lr](Index|Mid|Ring|Little|Thumb|[TIMRP])\d*$/.test(B[i].name)).flatMap((i) => by[i].map((q) => ({ i, q }))), dots = []; if (all.length) { const D = all.map((e) => Math.hypot(e.q[0] - Wr[0], e.q[1] - Wr[1], e.q[2] - Wr[2])); for (let n = 0; n < HAND_POINTS; n++) { let b = 0; for (let k = 1; k < all.length; k++) if (D[k] > D[b]) b = k; dots.push(all[b]); all.forEach((e, k) => { D[k] = Math.min(D[k], Math.hypot(e.q[0] - all[b].q[0], e.q[1] - all[b].q[1], e.q[2] - all[b].q[2])); }); } } else dots.push({ i: I[p + 'Hand'], q: end });
      this.arm[p] = { s, up, fore, hand: I[p + 'Hand'], Sh, El, Wr, end, dots, H: dots.map(() => [0, 0, 0]), A: Math.hypot(El[0] - Sh[0], El[1] - Sh[1], El[2] - Sh[2]), B: Math.hypot(Wr[0] - El[0], Wr[1] - El[1], Wr[2] - El[2]), reach: Math.hypot(end[0] - Wr[0], end[1] - Wr[1], end[2] - Wr[2]), r,
        index: [has('Index1'), has('Index2'), has('Index3')].filter((k) => k >= 0), curl: ['Mid', 'Ring', 'Little'].map((f) => [has(f + '1'), has(f + '2'), has(f + '3')].filter((k) => k >= 0)).filter((L) => L.length), thumb: has('Thumb') };
    }
    this.caps = [...this.solid, ...['l', 'r'].flatMap((p) => [this.arm[p].up, this.arm[p].fore])]; this.J = new Float64Array(this.caps.length * 6);
  }

  // ───────────────────────── contact ─────────────────────────
  /** Where the capsules are in P, six numbers each, into J (this.J: its own). Once per pose, before anybody asks expel(). */
  stand(P, J = this.J) { for (let k = 0; k < this.caps.length; k++) { const c = this.caps[k]; joint(P, c.i, c.a, a3); joint(P, c.i, c.b, b3); for (let q = 0; q < 3; q++) { J[k * 6 + q] = a3[q]; J[k * 6 + 3 + q] = b3[q]; } } return J; }
  /** p, r thick, out of this body as posed in P, with J from stand(P, J); arms = 'l' | 'r' | 'lr' | '': which of its arms count as well. hand: p belongs to a hand, which may hold a wrist. Returns how far it moved. */
  expel(P, p, r, arms = 'lr', hand = false, J = this.J) {
    let m = 0; const C = this.caps, n = C.length - 4; for (const q of this.skins) m += q.push(P, p, r);
    for (let k = 0; k < C.length; k++) { if (k >= n && !arms.includes(k < n + 2 ? 'l' : 'r')) continue; const to = hand && k >= n && (k - n) % 2 ? .8 : 1, o = k * 6; for (let q = 0; q < 3; q++) { a3[q] = J[o + q]; b3[q] = lerp(J[o + q], J[o + 3 + q], to); } m += pushCap(a3, b3, C[k].r - (C[k].soft || 0) + r, p); } return m;
  }

  /** One arm, solved. own: 0 leaves its own body alone. more(pt, r) may push pt out of other things (tables, walls, people). free = how much overlap is let pass. Returns how far something had to move. */
  arm1(P, p, own, more, free = 0) {
    const A = this.arm[p], n = STATIONS.length, other = p === 'l' ? 'r' : 'l'; let total = 0; if (own) this.stand(P);
    for (let pass = 0; pass < 3; pass++) {
      joint(P, A.up.i, A.Sh, S); joint(P, A.fore.i, A.El, E0); joint(P, A.hand, A.Wr, W0); for (let q = 0; q < 3; q++) { E1[q] = E0[q]; W1[q] = W0[q]; }
      for (let k = 0; k < A.dots.length; k++) { const h = joint(P, A.dots[k].i, A.dots[k].q, A.H[k]); for (let q = 0; q < 3; q++) h[q] -= W0[q]; }
      let any = 0;
      for (let it = 0; it < 5; it++) {
        let hit = 0;
        for (let k = 0; k < n + A.dots.length; k++) {
          const t = k < n ? STATIONS[k] : 1, h = k < n ? null : A.H[k - n], r = (k < n ? A.r[k] * (k ? 1 : .8) : .005) - free; for (let q = 0; q < 3; q++) c3[q] = pt[q] = E1[q] + (W1[q] - E1[q]) * t + (h ? h[q] : 0);
          let m = 0; if (own) m += this.expel(P, pt, r, k ? other : '', !!h || t > .8); if (more) m += more(pt, r); if (m < 1e-4) continue; hit += m;
          const w = 1 / ((1 - t) * (1 - t) + t * t); for (let q = 0; q < 3; q++) { const d = clamp(pt[q] - c3[q], -.12, .12) * w; E1[q] += d * (1 - t); W1[q] += d * t; }
          fold(S, E1, W1, A.A, A.B);
        }
        any += hit; if (hit < .002) break;
      }
      if (any < .002) break; total += any; this.set(P, p, E1, W1);
    }
    return total;
  }
  /** Puts elbow and wrist there (already folded). The hand turns along with the forearm. */
  set(P, p, El, Wr) {
    const A = this.arm[p]; joint(P, A.up.i, A.Sh, S); joint(P, A.fore.i, A.El, a3);
    for (let q = 0; q < 3; q++) { b3[q] = a3[q] - S[q]; d3[q] = El[q] - S[q]; } if (between(b3, d3)) for (const i of this.under[A.up.i]) spin(P, i, R9, S);
    joint(P, A.fore.i, A.El, a3); joint(P, A.hand, A.Wr, q3); for (let q = 0; q < 3; q++) { b3[q] = q3[q] - a3[q]; d3[q] = Wr[q] - a3[q]; } if (between(b3, d3)) for (const i of this.under[A.fore.i]) spin(P, i, R9, a3);
  }

  // ───────────────────────── while baking ─────────────────────────
  /** No joint snaps. A pose is worked out for every frame by itself, so an elbow can choose the other side from one frame to the next. Wherever a joint turns faster than a body can, its turn is
   *  spread over the frames around it; then hands and feet are put back on the path they had, unless that path itself was too fast. */
  calm(data, base, c) {
    const F = c.frames, N = this.n, w = N * 12, dt = c.dur / F, loop = !c.once, far = c.once ? F - 1 : F; if (F < 6) return; const J = new Float64Array(F * N * 7), P = new Float32Array(w), at = (f) => (loop ? (f + F) % F : clamp(f, 0, F - 1));
    for (let f = 0; f < F; f++) { this.split(data.subarray(base + f * w, base + f * w + w), JA); J.set(JA.subarray(0, N * 7), f * N * 7); }
    const lim = (i) => { const b = this.bones[i].name, q = /UpperArm|Clav/.test(b) ? 460 : /ForeArm|Hand|Thigh|Shin|Foot/.test(b) ? 640 : 560; return Math.min(q * dt, 21) * Math.PI / 180; }, touched = new Uint8Array(F), hot = new Uint8Array(F), T = new Float64Array(F * 4), limbs = this.limbs ||= [['UpperArm', 'ForeArm', 'Hand', 1], ['Thigh', 'Shin', 'Foot', 0]].flatMap(([a, b, e, arm]) => ['l', 'r'].filter((s) => [a, b, e].every((q) => s + q in this.index)).map((s) => { const [i, j, k] = [a, b, e].map((q) => this.index[s + q]), d = (x, y) => Math.hypot(...[0, 1, 2].map((q) => this.bones[x].pos[q] - this.bones[y].pos[q])); return { i, j, k, arm, A: d(i, j), B: d(j, k) }; }));
    const top = 5.2 * dt, ends = limbs.map((l) => { // where hands and feet go, seen from the shoulder in the chest's own turn (feet: in the room)
      const W = new Float64Array(F * 3); for (let f = 0; f < F; f++) { const D = data.subarray(base + f * w, base + f * w + w); joint(D, l.k, this.bones[l.k].pos, W1); if (l.arm) { joint(D, l.i, this.bones[l.i].pos, S); const k = this.index.chest * 12, x = W1[0] - S[0], y = W1[1] - S[1], z = W1[2] - S[2]; for (let q = 0; q < 3; q++) W1[q] = D[k + q] * x + D[k + 4 + q] * y + D[k + 8 + q] * z; } for (let q = 0; q < 3; q++) W[f * 3 + q] = W1[q]; }
      if (l.arm) for (let it = 0; it < 60; it++) { hot.fill(0); let any = 0; for (let f = 0; f < far; f++) { const g = at(f + 1); if (Math.hypot(W[g * 3] - W[f * 3], W[g * 3 + 1] - W[f * 3 + 1], W[g * 3 + 2] - W[f * 3 + 2]) > top) { any = 1; for (let q = -2; q < 4; q++) { if (loop || f + q > 0 && f + q < F - 1) hot[at(f + q)] = 1; } } } if (!any) break; const O = W.slice(); for (let f = 0; f < F; f++) if (hot[f]) { touched[f] = 1; const a = at(f - 1), b = at(f + 1); for (let q = 0; q < 3; q++) W[f * 3 + q] = O[f * 3 + q] * .5 + (O[a * 3 + q] + O[b * 3 + q]) * .25; } }
      return W;
    });
    for (let i = 0; i < N; i++) {
      const most = Math.cos(lim(i) / 2); for (let it = 0; it < 90; it++) {
        hot.fill(0); let any = 0; for (let f = 0; f < far; f++) { const a = (f * N + i) * 7, b = (at(f + 1) * N + i) * 7; if (Math.abs(J[a] * J[b] + J[a + 1] * J[b + 1] + J[a + 2] * J[b + 2] + J[a + 3] * J[b + 3]) < most) { any = 1; for (let q = -2; q < 4; q++) if (loop || f + q > 0 && f + q < F - 1) hot[at(f + q)] = 1; } } if (!any) break;
        for (let f = 0; f < F; f++) for (let q = 0; q < 4; q++) T[f * 4 + q] = J[(f * N + i) * 7 + q];
        for (let f = 0; f < F; f++) if (hot[f]) { touched[f] = 1; const a = at(f - 1) * 4, b = at(f + 1) * 4, m = f * 4, o = (f * N + i) * 7; slerp(FT, 0, T[a], T[a + 1], T[a + 2], T[a + 3], T[b], T[b + 1], T[b + 2], T[b + 3], .5); slerp(J, o, T[m], T[m + 1], T[m + 2], T[m + 3], FT[0], FT[1], FT[2], FT[3], .5); }
      }
    }
    // What an arm does in between: the way of the upper arm and of the forearm, both free of leaps. The hand gives up its path before the elbow turns over.
    const ways = limbs.map((l, q) => {
      if (!l.arm) return null; const W = ends[q], U = [new Float64Array(F * 3), new Float64Array(F * 3)], k = this.index.chest * 12;
      for (let f = 0; f < F; f++) {
        JA.set(J.subarray(f * N * 7, (f + 1) * N * 7)); this.join(JA, P); joint(P, l.i, this.bones[l.i].pos, S); joint(P, l.j, this.bones[l.j].pos, E1); for (let r = 0; r < 3; r++) { b3[r] = E1[r] - S[r]; W1[r] = W[f * 3 + r]; } for (let r = 0; r < 3; r++) E1[r] = P[k + r] * b3[0] + P[k + 4 + r] * b3[1] + P[k + 8 + r] * b3[2];
        c3[0] = c3[1] = c3[2] = 0; fold(c3, E1, W1, l.A, l.B, false); for (let r = 0; r < 3; r++) { U[0][f * 3 + r] = E1[r] / l.A; U[1][f * 3 + r] = (W1[r] - E1[r]) / l.B; }
      }
      [460, 640].forEach((rate, z) => {
        const V = U[z], most = Math.cos(Math.min(rate * dt, 21) * Math.PI / 180); for (let it = 0; it < 140; it++) {
          hot.fill(0); let any = 0; for (let f = 0; f < far; f++) { const a = f * 3, b = at(f + 1) * 3; if (V[a] * V[b] + V[a + 1] * V[b + 1] + V[a + 2] * V[b + 2] < most) { any = 1; for (let r = -2; r < 4; r++) if (loop || f + r > 0 && f + r < F - 1) hot[at(f + r)] = 1; } } if (!any) break; const O = V.slice();
          for (let f = 0; f < F; f++) if (hot[f]) { touched[f] = 1; const a = at(f - 1) * 3, b = at(f + 1) * 3, m = f * 3; let x = O[m] * .5 + (O[a] + O[b]) * .25, y = O[m + 1] * .5 + (O[a + 1] + O[b + 1]) * .25, u = O[m + 2] * .5 + (O[a + 2] + O[b + 2]) * .25; if (Math.hypot(x, y, u) < .1) { y -= .3; u += .2; } const g = Math.hypot(x, y, u); V[m] = x / g; V[m + 1] = y / g; V[m + 2] = u / g; }
        }
      });
      return U;
    });
    if (!touched.includes(1)) return; const H = new Float32Array(12);
    for (let f = 0; f < F; f++) {
      if (!touched[f]) continue; JA.set(J.subarray(f * N * 7, (f + 1) * N * 7)); this.join(JA, P);
      limbs.forEach((l, q) => {
        const W = ends[q], p = this.bones, U = ways[q], m = f * 3; joint(P, l.i, p[l.i].pos, S); for (let r = 0; r < 12; r++) H[r] = P[l.k * 12 + r];
        if (U) { const k = this.index.chest * 12, turn = (V, o, by) => { for (let r = 0; r < 3; r++) o[r] = by * (P[k + r * 4] * V[m] + P[k + r * 4 + 1] * V[m + 1] + P[k + r * 4 + 2] * V[m + 2]); }; turn(U[0], E1, l.A); turn(U[1], W1, l.B); for (let r = 0; r < 3; r++) { E1[r] += S[r]; W1[r] += E1[r]; } }
        else { joint(P, l.j, p[l.j].pos, E1); joint(P, l.k, p[l.k].pos, c3); for (let r = 0; r < 3; r++) { W1[r] = W[m + r]; E1[r] += (W1[r] - c3[r]) * .5; } fold(S, E1, W1, l.A, l.B, false); }
        this.limb(P, l.i, l.j, l.k, E1, W1, H);
      });
      data.set(P, base + f * w);
    }
  }
  settle(data, clips) {
    if (!this.ok) return; const n = this.n * 12;
    for (const c of Object.values(clips)) {
      const F = c.frames, base = c.start * n; this.calm(data, base, c);
      for (const p of ['l', 'r']) {
        const A = this.arm[p], D = new Float32Array(F * 6), P = new Float32Array(n), fix = new Float32Array(6), back = Math.exp(-c.dur / F * 5); let worst = 0;
        // Every frame starts from the way out of the frame before, so an arm never changes its mind about the side it passes on. A loop goes round until it closes.
        for (let u = 0, end = F; u < end; u++) {
          const f = u % F; P.set(data.subarray(base + f * n, base + f * n + n)); joint(P, A.fore.i, A.El, E2); joint(P, A.hand, A.Wr, W2); let m = 0; for (let q = 0; q < 6; q++) m += Math.abs(fix[q] *= back);
          if (m > .001) { joint(P, A.up.i, A.Sh, S); for (let q = 0; q < 3; q++) { E1[q] = E2[q] + fix[q]; W1[q] = W2[q] + fix[q + 3]; } fold(S, E1, W1, A.A, A.B); this.set(P, p, E1, W1); } else fix.fill(0);
          this.arm1(P, p, 1, null); joint(P, A.fore.i, A.El, E1); joint(P, A.hand, A.Wr, W1); let off = 0; for (let q = 0; q < 3; q++) { fix[q] = E1[q] - E2[q]; fix[q + 3] = W1[q] - W2[q]; }
          for (let q = 0; q < 6; q++) { off = Math.max(off, Math.abs(D[f * 6 + q] - fix[q])); D[f * 6 + q] = fix[q]; } worst = Math.max(worst, Math.hypot(fix[0], fix[1], fix[2]), Math.hypot(fix[3], fix[4], fix[5]));
          if (u === F - 1 && !c.once && worst > .002) end = F * 2; if (u >= F && off < .001) break;
        }
        if (worst < .002) continue;
        // The way out is eased in and out over the neighbouring frames, so nothing twitches; what little then remains is pushed out once more.
        let G = D; for (let s = 0; s < 3; s++) { const N = new Float32Array(F * 6); for (let f = 0; f < F; f++) { const a = c.once ? Math.max(0, f - 1) : (f + F - 1) % F, b = c.once ? Math.min(F - 1, f + 1) : (f + 1) % F; for (let q = 0; q < 6; q++) N[f * 6 + q] = .27 * G[a * 6 + q] + .46 * G[f * 6 + q] + .27 * G[b * 6 + q]; } G = N; }
        for (let f = 0; f < F; f++) {
          let any = 0; for (let q = 0; q < 6; q++) any += Math.abs(G[f * 6 + q]); if (any < .0006) continue; const at = base + f * n; P.set(data.subarray(at, at + n));
          joint(P, A.up.i, A.Sh, S); joint(P, A.fore.i, A.El, E1); joint(P, A.hand, A.Wr, W1); for (let q = 0; q < 3; q++) { E1[q] += G[f * 6 + q]; W1[q] += G[f * 6 + 3 + q]; } fold(S, E1, W1, A.A, A.B); this.set(P, p, E1, W1); this.arm1(P, p, 1, null, .002); data.set(P, at);
        }
      }
      this.calm(data, base, c); // making way for the body can turn an elbow over just as well
    }
  }

  // ───────────────────────── live ─────────────────────────
  /** P = the pose for these rows, blended joint by joint: a = [row, row, blend, weight of b], b likewise. root (optional) = [x, z, sin, cos], where b stands seen from a. */
  pose(P, data, a, ai, b, bi, root) {
    const n = this.n * 12, k = a[ai + 3], two = k > .001 && !!b, read = (O, r0, r1, f) => { r0 *= n; r1 *= n; for (let i = 0; i < n; i++) O[i] = data[r0 + i] * (1 - f) + data[r1 + i] * f; };
    if (!two) { read(P, a[ai], a[ai + 1], a[ai + 2]); return P; } read(SA, a[ai], a[ai + 1], a[ai + 2]); read(SB, b[bi], b[bi + 1], b[bi + 2]); return this.blend(P, SA, SB, Math.min(1, k), root);
  }
  /** Which way the face looks: [turn, up], in radians. */
  facing(P, o) { const k = this.index.head * 12, x = P[k + 2], y = P[k + 6], z = P[k + 10]; o[0] = Math.atan2(x, z); o[1] = Math.asin(clamp(y / (Math.hypot(x, y, z) || 1), -1, 1)); return o; }
  /** Turns chest, neck and head so that the face looks along [turn, up], as far as a neck goes. k = how much of the way. */
  look(P, turn, up, k = 1, trunk = .10) {
    if (!(k > .004) || !this.ok) return; const I = this.index, F = b3, ck = I.chest * 12, front = Math.atan2(P[ck + 2], P[ck + 10]);
    const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x)), to = front + clamp(wrap(turn - front), -1.25, 1.25), tilt = clamp(up, -.75, .60);
    this.facing(P, F); const y0 = F[0] + wrap(to - F[0]) * k, p0 = F[1] + (tilt - F[1]) * k;
    for (const n of CHAIN) {
      const share = n === 'chest' ? trunk : n === 'neck' ? .45 : 1; if (I[n] == null || !share) continue; this.facing(P, F); const ya = F[0], pa = F[1], yb = ya + wrap(y0 - ya) * share, pb = pa + (p0 - pa) * share;
      _q0.setFromEuler(_e.set(-pb, yb, 0, 'YXZ')); _q1.setFromEuler(_e.set(-pa, ya, 0, 'YXZ')).invert(); quat9(_q0.multiply(_q1)); joint(P, I[n], this.bones[I[n]].pos, a3); for (const i of this.under[I[n]]) spin(P, i, R9, a3);
    }
  }
  /** Turns hand p so that its fingers run along `along` and the palm faces `palm`; k of the way. */
  turnHand(P, p, along, palm, k, index = false) {
    const A = this.arm[p], o = A.hand * 12; _y.set(-along[0], -along[1], -along[2]).normalize(); _x.set(-palm[0] * A.s, -palm[1] * A.s, -palm[2] * A.s); _x.addScaledVector(_y, -_x.dot(_y)); if (_x.lengthSq() < 1e-5) return; _x.normalize(); _z.crossVectors(_x, _y);
    _m4.makeBasis(_x, _y, _z); _q1.setFromRotationMatrix(_m4)
      .multiply(index ? A.restI ||= this._rest(this.bones[A.index[0]].pos, this.bones[A.index[1]].pos) : A.rest ||= this._rest(A.Wr, A.end)); // the modelled hand hangs a little turned; that is taken out first
    _n4.set(P[o], P[o + 1], P[o + 2], 0, P[o + 4], P[o + 5], P[o + 6], 0, P[o + 8], P[o + 9], P[o + 10], 0, 0, 0, 0, 1); _q0.setFromRotationMatrix(_n4).normalize(); _q1.multiply(_qi.copy(_q0).invert()); // from now to wanted
    _q0.identity().slerp(_q1, k); quat9(_q0); joint(P, A.hand, A.Wr, a3); for (const i of this.under[A.hand]) spin(P, i, R9, a3);
  }
  _rest(a, b) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); return new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(0, -1, 0)); }
  /** Arm, hand and index finger in one line with T (a point in the person's own space). k eases it in. bend = 0 stretched .. 1 close to the body. */
  point(P, p, T, k, bend = .12) {
    if (!(k > .004) || !this.ok) return; const A = this.arm[p]; joint(P, A.up.i, A.Sh, S); joint(P, A.fore.i, A.El, E1); joint(P, A.hand, A.Wr, W1);
    let x = T[0] - S[0], y = T[1] - S[1], z = T[2] - S[2]; const d = Math.hypot(x, y, z) || 1; x /= d; y /= d; z /= d; const L = Math.max(.14, Math.min((A.A + A.B) * (1 - .22 * bend), d - A.reach - .07));
    for (let q = 0; q < 3; q++) W1[q] = lerp(W1[q], S[q] + [x, y, z][q] * L, k); const hang = [A.s * .16, -.30, -.10]; for (let q = 0; q < 3; q++) E1[q] = lerp(E1[q], S[q] + [x, y, z][q] * L * .5 + hang[q], k);
    fold(S, E1, W1, A.A, A.B); this.set(P, p, E1, W1);
    for (let it = 0; it < 2; it++) { // twice, because turning the hand moves the knuckle the line starts from
      const i = A.index.length ? A.index[0] : A.hand; joint(P, i, A.index.length ? this.bones[i].pos : A.Wr, q3); for (let q = 0; q < 3; q++) d3[q] = T[q] - q3[q]; c3[0] = -A.s * .55; c3[1] = -.80; c3[2] = 0; this.turnHand(P, p, [d3[0], d3[1], d3[2]], [c3[0], c3[1], c3[2]], k, A.index.length > 1);
    }
    this.fingers(P, p, k);
  }
  /** Index straight, the others closed, thumb over them. Only for hands with finger bones. */
  fingers(P, p, k) {
    const A = this.arm[p], h = A.hand * 12; if (!A.index.length) return;
    const lay = (i, angles) => { // bone i = the hand, then turned about its own joints
      for (let q = 0; q < 12; q++) T12[q] = P[h + q]; for (const [j, c] of angles) { const s = Math.sin(-c * A.s), C = Math.cos(c), o = this.bones[j].pos; for (let r = 0; r < 3; r++) { const a = T12[r * 4], b = T12[r * 4 + 1], t = T12[r * 4 + 3] + a * o[0] + b * o[1]; T12[r * 4] = a * C + b * s; T12[r * 4 + 1] = -a * s + b * C; T12[r * 4 + 3] = t - T12[r * 4] * o[0] - T12[r * 4 + 1] * o[1]; } }
      for (let q = 0; q < 12; q++) P[i * 12 + q] = lerp(P[i * 12 + q], T12[q], k);
    };
    const rest = (i) => this.bones[i].rest || 0, ia = []; for (const i of A.index) { if (rest(i)) ia.push([i, -rest(i)]); lay(i, ia); } // some hands are modelled half open
    for (const L of A.curl) { const an = []; L.forEach((i, q) => { an.push([i, (q ? 1.45 : 1.25) - rest(i)]); lay(i, an); }); }
    if (A.thumb >= 0) lay(A.thumb, [[A.thumb, .35]]);
  }
  /** The palm on T. palm = where the palm should face (or null: the hand keeps its turn). */
  reach(P, p, T, k, palm = null) {
    if (!(k > .004) || !this.ok) return; const A = this.arm[p]; joint(P, A.up.i, A.Sh, S);
    if (palm) { let x = T[0] - S[0], y = T[1] - S[1], z = T[2] - S[2]; const n = Math.hypot(...palm) || 1, m = palm.map((q) => q / n), c = x * m[0] + y * m[1] + z * m[2]; x -= m[0] * c; y -= m[1] * c; z -= m[2] * c; if (Math.hypot(x, y, z) > .02) this.turnHand(P, p, [x, y, z], m, k); }
    for (let it = 0; it < 2; it++) {
      joint(P, A.up.i, A.Sh, S); joint(P, A.fore.i, A.El, E1); joint(P, A.hand, A.Wr, W1); const s = this.size, at = [A.Wr[0] - A.s * .014 * s, lerp(A.Wr[1], A.end[1], .48), lerp(A.Wr[2], A.end[2], .48)]; joint(P, A.hand, at, q3);
      for (let q = 0; q < 3; q++) { W1[q] += (T[q] - q3[q]) * k; E1[q] += (T[q] - q3[q]) * k * .45 + (q === 1 ? -.05 * k : 0); } fold(S, E1, W1, A.A, A.B);
      for (let q = 0; q < 12; q++) _hold[q] = P[A.hand * 12 + q]; this.set(P, p, E1, W1); if (palm) this._keep(P, A, _hold);
    }
  }
  /** Gives the hand its former turn back after the arm moved. */
  _keep(P, A, K, at = A.hand) {
    const o = at * 12; _n4.set(P[o], P[o + 1], P[o + 2], 0, P[o + 4], P[o + 5], P[o + 6], 0, P[o + 8], P[o + 9], P[o + 10], 0, 0, 0, 0, 1); _q0.setFromRotationMatrix(_n4).normalize().invert(); _n4.set(K[0], K[1], K[2], 0, K[4], K[5], K[6], 0, K[8], K[9], K[10], 0, 0, 0, 0, 1); _q1.setFromRotationMatrix(_n4).normalize().multiply(_q0);
    quat9(_q1); joint(P, at, this.bones[at].pos, a3); for (const i of this.under[at]) spin(P, i, R9, a3);
  }
  /** Both arms out of the own body and out of whatever `more` knows. fix (24 numbers that belong to this person: the way out, and as much of it as is shown) remembers it: an arm gives way at
   *  once, but comes back slowly, so that nothing twitches at the edge of a coat or beside somebody who walks past. */
  keep(P, more = null, fix = null, dt = 0) {
    if (!this.ok) return; const back = Math.exp(-dt * 5), soft = dt > 0 ? 1 - Math.exp(-dt * 15) : 0; if (fix) KEEP.set(P);
    for (let a = 0; a < 2; a++) {
      const p = a ? 'r' : 'l', A = this.arm[p], o = a * 6; if (!fix) { this.arm1(P, p, 1, more); continue; }
      joint(P, A.fore.i, A.El, E2); joint(P, A.hand, A.Wr, W2); let m = 0; for (let q = 0; q < 6; q++) m += Math.abs(fix[o + q] *= back);
      if (m > .001) { joint(P, A.up.i, A.Sh, S); for (let q = 0; q < 3; q++) { E1[q] = E2[q] + fix[o + q]; W1[q] = W2[q] + fix[o + 3 + q]; } fold(S, E1, W1, A.A, A.B); this.set(P, p, E1, W1); } else fix.fill(0, o, o + 6);
      if (this.arm1(P, p, 1, more) > 0) { joint(P, A.fore.i, A.El, E1); joint(P, A.hand, A.Wr, W1); for (let q = 0; q < 3; q++) { fix[o + q] = E1[q] - E2[q]; fix[o + 3 + q] = W1[q] - W2[q]; } for (let q = 0; q < 6; q += 3) { const l = Math.hypot(fix[o + q], fix[o + q + 1], fix[o + q + 2]), most = q ? .20 : .12; if (l > most) for (let r = 0; r < 3; r++) fix[o + q + r] *= most / l; } } // an arm makes way, it does not wring itself round somebody
      // What is shown follows that quickly but without a leap, and always as a whole arm.
      let s = 0; for (let q = 0; q < 6; q++) { const g = fix[12 + o + q] += (fix[o + q] - fix[12 + o + q]) * soft; s += Math.abs(g); } for (const i of this.under[A.up.i]) for (let q = i * 12; q < i * 12 + 12; q++) P[q] = KEEP[q];
      if (s > .001) { joint(P, A.up.i, A.Sh, S); for (let q = 0; q < 3; q++) { E1[q] = E2[q] + fix[12 + o + q]; W1[q] = W2[q] + fix[15 + o + q]; } fold(S, E1, W1, A.A, A.B); this.set(P, p, E1, W1); }
    }
  }
}
const CHAIN = ['chest', 'neck', 'head'], T12 = new Float64Array(12), _hold = new Float32Array(12), _qi = new THREE.Quaternion(), _e = new THREE.Euler();

/** p (the sample in hand, unless told otherwise) out of a capsule a-b; R = its radius plus the thickness of p. */
export function pushCap(a, b, R, p = pt) {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y + (p[2] - a[2]) * z) / (x * x + y * y + z * z || 1)), dx = p[0] - a[0] - x * t, dy = p[1] - a[1] - y * t, dz = p[2] - a[2] - z * t, e = dx * dx + dy * dy + dz * dz;
  if (R <= 0 || e >= R * R) return 0; const d = Math.sqrt(e), k = R - d; if (d < 1e-5) { p[2] += k; return k; } p[0] += dx / d * k; p[1] += dy / d * k; p[2] += dz / d * k; return k;
}
/** p out of a box [x0, y0, z0, x1, y1, z1], by the nearest side; never downwards through a table top it lies on. */
export function pushBox(p, B, r) {
  const x0 = p[0] - B[0] + r, x1 = B[3] - p[0] + r, y0 = p[1] - B[1] + r, y1 = B[4] - p[1] + r, z0 = p[2] - B[2] + r, z1 = B[5] - p[2] + r, m = Math.min(x0, x1, y0, y1, z0, z1); if (m <= 0) return 0;
  if (m === y1) p[1] += m; else if (m === y0) p[1] -= m; else if (m === x0) p[0] -= m; else if (m === x1) p[0] += m; else if (m === z0) p[2] -= m; else p[2] += m; return m;
}
