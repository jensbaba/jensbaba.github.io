// Co-op for up to 4. The city runs off a shared clock, so only the players themselves are sent.
// Multiplayer uses the self-hosted WebSocket server.
//
// One message says everything about one player, so a lost or late one does no harm:  { p, g, s }
//   p = [x, y, z, yaw, speed]
//   g = { r: [seed, round], s: state letter, d: gun in hand 0|1, v: victims so far, k: a beat every 3 s, so a sleeping page can be told from a quiet player, e: the last few events [n, type, ...], w: street characters he is dealing with,
//         c: the car he drives [id, x, z, heading, steering, speed] or null }
//   s = [ms on the sender's clock, ms from there to the party's clock, [[id, ms], ...]]   (see together.js; send() adds it)
// Nothing that comes in is trusted: cleanMsg() rebuilds every message field by field. server.mjs uses the same function.
import { Sync } from './together.js';

export const MAX = 4;
const STATES = 'bhcdowl'; // briefing, hunting, captive, down, out, round won, round lost
const TYPES = new Set(['th', 'neu', 'tgt', 'won', 'bang', 'fell', 'held', 'free', 'hp', 'kil', 'wnd', 'ino', 'mrk', 'bmp']);
const num = (v, top = 1e4) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < top ? v : 0);
const whole = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null);
const word = (v) => typeof v === 'string' && v.length <= 96 && /^[\x20-\x7e]*$/.test(v) && !(v in {});
const fine = (v) => (typeof v === 'number' ? Number.isFinite(v) && Math.abs(v) < 1e10 : word(v));

function cleanGame(g) {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return null;
  const c = Array.isArray(g.c) && g.c.length === 6 && (whole(g.c[0], 0, 1e6) !== null || word(g.c[0])) && g.c.slice(1).every((v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e4) ? [g.c[0], g.c[1], g.c[2], g.c[3], Math.max(-1, Math.min(1, g.c[4])), Math.max(-12, Math.min(40, g.c[5]))] : null;
  const seed = Array.isArray(g.r) ? whole(g.r[0], 1, 2 ** 31) : null, round = Array.isArray(g.r) ? whole(g.r[1], 0, 99999) : null, e = [], w = [];
  if (Array.isArray(g.e)) for (const q of g.e.slice(-8)) if (Array.isArray(q) && q.length >= 2 && q.length <= 12 && whole(q[0], 0, 1e9) !== null && TYPES.has(q[1]) && q.every(fine)) e.push(q.slice());
  if (Array.isArray(g.w)) for (const q of g.w.slice(0, 2)) if (Array.isArray(q) && q.length <= 12 && q.every((v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6)) w.push(q.slice());
  return { r: seed !== null && round !== null ? [seed, round] : null, s: typeof g.s === 'string' && g.s.length === 1 && STATES.includes(g.s) ? g.s : 'b', d: g.d === 1 ? 1 : 0, v: whole(g.v, 0, 99) ?? 0, k: whole(g.k, 0, 999) ?? 0, e, w, c };
}
/** When it was sent, for the clocks. */
export function cleanStamp(s) {
  const ms = (v, top) => Number.isInteger(v) && Math.abs(v) < top; if (!Array.isArray(s) || !ms(s[0], 1e14) || !ms(s[1], 1e13) || !Array.isArray(s[2])) return null;
  return [s[0], s[1], s[2].slice(0, MAX).filter((q) => Array.isArray(q) && word(q[0]) && ms(q[1], 1e13)).map((q) => [q[0], q[1]])];
}
/** { p, g, s } rebuilt from anything, or null when there is no position in it. */
export function cleanMsg(m) {
  if (!m || typeof m !== 'object' || !Array.isArray(m.p) || m.p.length > 8) return null;
  return { p: [num(m.p[0]), num(m.p[1]), num(m.p[2]), num(m.p[3]), Math.min(12, Math.max(0, num(m.p[4])))], g: cleanGame(m.g), s: cleanStamp(m.s) };
}

export const cleanCode = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);

/**
 * Resolves { id, send({p, g}), eager, leave() } or throws Error with a readable message.
 * onPlayers(Map id -> {p, g, s} of the others, [ids of everybody, own included, longest here first])
 * onLost()  the party is gone for good            onGap(true | false)  the line is down for a moment, and back again
 */
export async function join(code, onPlayers, onLost, onGap = () => {}) {
  return viaSocket(code, onPlayers, onLost, onGap);
}
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), PATIENCE = 30000; // ms that a broken line gets to come back

function viaSocket(code, onPlayers, onLost, onGap) {
  // The key brings you back to your own place after a broken line. Only the server ever sees it.
  const key = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''), url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?party=${encodeURIComponent(code)}&key=${key}`;
  return new Promise((res, rej) => {
    const m = new Map(), here = new Set(), sync = new Sync(); let ws, id = null, over = false, ready = false, lost = 0, wait = 400, heard = 0, beats = false;
    const ids = () => [...here].sort((a, b) => a - b); // the server hands out rising numbers
    const tell = () => { if (id) sync.settle(ids(), id); if (ready) onPlayers(m, ids()); }, send = (o) => { if (ws.readyState === 1 && ws.bufferedAmount < 20000) ws.send(JSON.stringify({ ...o, s: sync.stamp() })); };
    const party = { get id() { return id; }, get eager() { return sync.eager; }, send, leave: () => { over = true; clearInterval(watch); ws.close(1000); } };
    const enter = async () => { for (const from = Date.now(); here.size > 1 && !sync.ok && Date.now() - from < 1500 && !over;) { send({ p: [0, 0, 0, 0, 0], g: null }); await nap(90); } if (over) return; ready = true; res(party); tell(); };
    const end = (word) => { if (over) return; over = true; clearInterval(watch); if (ready) { m.clear(); here.clear(); onLost(); } else rej(new Error(word)); };
    const open = () => {
      const mine = ws = new WebSocket(url); heard = Date.now();
      mine.onmessage = (e) => {
        if (mine !== ws) return; heard = Date.now(); let d; try { d = JSON.parse(e.data); } catch { return; } if (!d || typeof d !== 'object') return; const from = typeof d.id === 'string' && /^\d{1,12}$/.test(d.id) ? d.id : null;
        if (d.k === 'beat') beats = true;
        else if (d.k === 'full') end('That party already has 4 players.');
        else if (d.k === 'in' && from) {
          const first = id === null; id = from; here.clear(); here.add(id); if (Array.isArray(d.all)) for (const q of d.all.slice(0, MAX)) if (/^\d{1,12}$/.test(q)) here.add(String(q)); for (const k of [...m.keys()]) if (!here.has(k)) m.delete(k);
          if (first) enter(); else if (ready) { lost = 0; wait = 400; onGap(false); tell(); }
        }
        else if (d.k === 'p' && from && from !== id) { const c = cleanMsg(d); if (c && (m.has(from) || m.size < MAX - 1)) { sync.hear(from, c.s, id); here.add(from); m.set(from, c); tell(); } }
        else if (d.k === 'here' && from) { if (here.size < MAX) { here.add(from); tell(); } }
        else if (d.k === 'out' && from) { here.delete(from); m.delete(from); tell(); }
      };
      mine.onclose = () => {
        if (mine !== ws || over) return; if (!ready) return end('Could not reach the game server.'); const now = Date.now(); if (!lost) { lost = now; onGap(true); } if (now - lost > PATIENCE) return end();
        setTimeout(() => { if (!over) open(); }, wait); wait = Math.min(3000, wait * 1.6);
      };
    };
    const watch = setInterval(() => { if (beats && ws.readyState === 1 && Date.now() - heard > 12000) { const old = ws; ws.onclose(); old.onclose = null; old.close(); } }, 2000); // the line is dead, only nobody said so
    open();
  });
}
