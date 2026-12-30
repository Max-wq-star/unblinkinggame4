// Who is the owner, who is co-owner, mod or admin, who is banned, and what mods have asked for.
// The owner is whoever knows ADMIN_KEY (an environment variable on the host; never put it in the code).
// Free hosts forget everything when they sleep, so nothing here relies on a disk: the owner's own headset keeps the full
// list and hands it back whenever the game is opened, and mods, reports and bans also carry a copy sealed with the key.
import { createHmac, createHash, timingSafeEqual, randomUUID, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
const KEY = (process.env.ADMIN_KEY || '').trim(), READY = KEY.length >= 12, DAY = 864e5, IPDAYS = 30, CAP = 600;
export const WHY = ['Harassment', 'Hateful words', 'Cheating', 'Ruining the game', 'Bad name'];
const h = s => createHash('sha256').update(s).digest(), str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
export const goodDev = d => typeof d === 'string' && /^[\w-]{8,64}$/.test(d);
export const isKey = k => READY && typeof k === 'string' && timingSafeEqual(h(k.trim()), h(KEY));
export const ready = READY;
export const ipTag = ip => createHmac('sha256', KEY || 'no-key').update('ip:' + ip).digest('base64url').slice(0, 22); // addresses are only ever kept scrambled
export const LEN = { hour: 36e5, day: DAY, week: 7 * DAY, ever: 0 }; // how long a ban can last
export const over = r => r.until > 0 && Date.now() >= r.until;
export const RANKS = ['co', 'mod', 'adm']; // highest first. Below the owner, above everybody else
const recs = new Map(); // {k, kind: ban | co | mod | adm | rep, until: when a ban ends (0 = never), n: name, dev, ip, ca: created, at: last changed, off, by, why, res}
const clean = r => r && typeof r === 'object' && ['ban', 'rep', ...RANKS].includes(r.kind) && goodDev(r.k) && goodDev(r.dev) ? { k: r.k, kind: r.kind, n: str(r.n, 16), dev: r.dev, ip: str(r.ip, 22), ca: +r.ca || 0, at: Math.min(+r.at || 0, Date.now()), until: Math.max(0, +r.until || 0), off: r.off ? 1 : 0, by: str(r.by, 16), why: WHY.includes(r.why) ? r.why : '', res: str(r.res, 12) } : null;
const put = r => { const o = recs.get(r.k); if (!o || r.at > o.at) recs.set(r.k, r); if (recs.size > CAP) { const l = [...recs.values()].sort((a, b) => b.off - a.off || a.at - b.at); recs.delete(l[0].k); } };
const LOCK = h('lock:' + KEY);
export const token = r => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', LOCK, iv), b = Buffer.concat([c.update(JSON.stringify(r)), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64url'); }; // sealed: whoever carries it can neither read nor change it
function open(t) { if (!READY || typeof t !== 'string' || t.length > 1500) return null; try { const b = Buffer.from(t, 'base64url'), d = createDecipheriv('aes-256-gcm', LOCK, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return clean(JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString())); } catch { return null; } }
export const merge = l => { if (Array.isArray(l)) for (const r of l.slice(0, CAP)) { const c = clean(r); if (c) put(c); } };
export const list = () => [...recs.values()].sort((a, b) => b.at - a.at);
export const add = o => { const r = { off: 0, by: '', why: '', res: '', ip: '', n: '', ...o, k: randomUUID(), ca: Date.now(), at: Date.now() }; put(r); return r; };
export const close = (k, res = '') => { const r = recs.get(k); if (!r || r.off) return null; r.off = 1; r.res = res; r.at = Date.now(); return r; };
export const get = k => recs.get(k);
// signed copies people bring back. Returns the ones that have since been settled, so they can forget them.
export function present(dev, toks) { const gone = []; if (Array.isArray(toks)) for (const t of toks.slice(0, 40)) { const r = open(t); if (!r || r.kind !== 'rep' && r.dev !== dev) continue; const o = recs.get(r.k); if (o?.off) gone.push(o); else if (!o) put(r); } return gone; }
// the newest rank a device was given. There is one co-owner at a time: whoever was made one last
export const rankOf = dev => { let b = null, co = null; for (const r of recs.values()) if (!r.off && RANKS.includes(r.kind)) { if (r.kind === 'co' && (!co || r.ca > co.ca)) co = r; if (r.dev === dev && (!b || r.ca > b.ca)) b = r; } return b?.kind === 'co' && b !== co ? null : b; };
export const banOf = (dev, ip) => list().find(r => r.kind === 'ban' && !r.off && !over(r) && (r.dev === dev || r.ip && r.ip === ip && Date.now() - r.ca < IPDAYS * DAY));
export const reported = (dev, by) => list().some(r => r.kind === 'rep' && !r.off && r.dev === dev && r.by === by);
