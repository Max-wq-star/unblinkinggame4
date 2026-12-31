// Serves the game and relays group messages. No accounts, no database. Bans and mods: see staff.mjs.
import http from 'node:http'; import https from 'node:https'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { randomInt } from 'node:crypto'; import { WebSocketServer } from 'ws'; import * as Staff from './staff.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist'), PORT = +process.env.PORT || 8080, MAX = 8;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const cache = new Map();
const handler = (req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]); if (u === '/api/hello') { res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); return res.end('{"game":"unblinking","v":1}'); }
  const f = path.normalize(path.join(ROOT, u === '/' ? 'index.html' : u === '/.well-known/assetlinks.json' ? 'assetlinks.json' : u)); if (!f.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  // a big file may be kept already packed, as name.gz, so that it is small enough to upload
  let st = fs.statSync(f, { throwIfNoEntry: false }), ready = false; if (!st) { st = fs.statSync(f + '.gz', { throwIfNoEntry: false }); ready = !!st; } if (!st?.isFile()) { res.writeHead(404); return res.end('Not found'); }
  // files are packed once and kept; a browser that already has this version is told so instead of being sent it again
  const tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, h = { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', etag: tag, vary: 'accept-encoding' }; if (req.headers['if-none-match'] === tag) { res.writeHead(304, h); return res.end(); }
  const zip = /\.(js|bin|html|json|webmanifest|svg)$/.test(f) && /\bgzip\b/.test(req.headers['accept-encoding'] || ''); if (zip) h['content-encoding'] = 'gzip'; const k = f + tag + zip, hit = cache.get(k); const send = d => { h['content-length'] = d.length; res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : d); }; if (hit) return send(hit);
  if (ready) return fs.readFile(f + '.gz', (e, d) => { if (e) { res.writeHead(404); return res.end('Not found'); } if (zip) { cache.set(k, d); return send(d); } zlib.gunzip(d, (e, u) => { if (e) { res.writeHead(500); return res.end(); } send(u); }); }); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end('Not found'); } if (!zip) return send(d); zlib.gzip(d, { level: 6 }, (e, z) => { if (e) { delete h['content-encoding']; return send(d); } cache.set(k, z); send(z); }); });
};
const safe = (q, s) => { try { handler(q, s); } catch { s.writeHead(400); s.end(); } };
const server = process.env.TLS_KEY && process.env.TLS_CERT ? https.createServer({ key: fs.readFileSync(process.env.TLS_KEY), cert: fs.readFileSync(process.env.TLS_CERT) }, safe) : http.createServer(safe);
const rooms = new Map(), fails = new Map(); let nid = 1, seq = 1; const wss = new WebSocketServer({ noServer: true, maxPayload: 262144 });
server.on('upgrade', (q, s, h) => { if (q.url !== '/ws') return s.destroy(); wss.handleUpgrade(q, s, h, w => wss.emit('connection', w, q)); });
const tx = (c, m) => { if (c.w.readyState === 1 && c.w.bufferedAmount < 1e6) c.w.send(JSON.stringify(m)); };
const conns = new Map(), roleOf = c => c.own ? 'own' : c.rank, roleFor = (o, v) => o.own && o.hide && !v.own ? '' : roleOf(o), size = R => { let n = 0; for (const o of R.m.values()) if (!o.own) n++; return n; }; // the owner never takes up a place
const newCode = () => { let code; do code = String(randomInt(100000, 1000000)); while (rooms.has(code)); return code; };
const tooMany = (k, n) => { const f = fails.get(k); return f && f.n >= n && Date.now() - f.t < 60000; }, miss = k => { const f = fails.get(k); fails.set(k, { n: f && Date.now() - f.t < 60000 ? f.n + 1 : 1, t: Date.now() }); };
const tellOwner = m => { for (const o of conns.values()) if (o.adm) tx(o, m); }, refresh = () => tellOwner({ t: 'own', ok: true, list: Staff.list() });
const KICK = 5 * 60000, BAN = r => { const m = Math.ceil((r.until - Date.now()) / 60000), n = (v, w) => `${v} more ${w}${v === 1 ? '' : 's'}`; return `You are banned from playing with others${r.until ? ' for ' + (m > 2880 ? n(Math.ceil(m / 1440), 'day') : m > 90 ? n(Math.ceil(m / 60), 'hour') : n(Math.max(1, m), 'minute')) : ''}. You can still play alone.`; };
const kick = o => { const R = o.room; if (!R) return; (R.kicked ||= new Map()).set(o.dev, Date.now() + KICK); for (const q of R.m.values()) if (q !== o) tx(q, { t: 'banned', id: o.id, n: o.name, kick: 1 }); eject(o, { t: 'err', e: 'You were removed from that group.' }); }, barred = (R, c) => !c.own && (R.kicked?.get(c.dev) || 0) > Date.now(); // kicked: out now, and out of that one group for five minutes
const later = c => 1e12 + seq++, place = c => ({ t: 'reg', id: c.id, r: c.r, q: c.q, nap: c.nap ? 1 : 0 });
// A headset that has died, been taken off or lost its signal goes quiet long before its connection closes. It is moved to the back of the line, so somebody who is awake runs the world.
// Counted in ticks, not time, so a pause of this server never puts anybody to sleep
const NAP = 6; setInterval(() => { for (const R of rooms.values()) for (const c of R.m.values()) if (c.r && !c.nap && ++c.still >= NAP) { c.nap = true; c.q = later(c); for (const o of R.m.values()) tx(o, place(c)); } }, 500).unref();
const wake = c => { c.still = 0; if (!c.nap) return; c.nap = false; c.q = seq++; for (const o of c.room.m.values()) if (o !== c) { tx(o, place(c)); if (o.r) tx(c, place(o)); } tx(c, { ...place(c), woke: 1 }); };
const eject = (c, m) => { leave(c); c.out = true; tx(c, m); c.w.close(4003); setTimeout(() => c.w.terminate(), 1500).unref(); };
function leave(c) { const R = c.room; if (!R) return; c.room = null; R.m.delete(c.id); for (const o of R.m.values()) tx(o, { t: 'left', id: c.id }); if (!R.m.size) rooms.delete(R.code); }
function setRole(c) { c.rank = c.own ? '' : Staff.rankOf(c.dev)?.kind || ''; tx(c, { t: 'you', role: roleOf(c) }); if (c.room) for (const o of c.room.m.values()) if (o !== c) tx(o, { t: 'role', id: c.id, role: roleFor(c, o) }); }
const BLADE = { judge: [], verdict: ['co'], caller: ['mod', 'adm'] }, may = (c, e) => { const k = typeof e === 'string' ? e.split(':')[0] : ''; return !Object.hasOwn(BLADE, k) || BLADE[k].includes(c.rank); };
const honest = (c, m) => m?.t === 'spawn' && !c.own && !c.rank ? { t: 'nothing' } : m?.t === 'eq' && !c.own ? { t: 'eq', e: Array.isArray(m.e) ? m.e.map(e => may(c, e) ? e : null) : [] } : m; // each of the three staff weapons is only ever seen with whoever it belongs to, and only somebody with a rank places things
const KINDS = ['', 'pvp', 'hunt'], kindOf = k => KINDS.includes(k) ? k : '';
function ban(who, via, len) { // who: {n, dev, ip}. Nobody sharing the owner's own connection is caught by address
  const home = [...conns.values()].some(o => (o.own || o.rank === 'co') && o.dev !== who.dev && o.ip === who.ip); for (const q of Staff.list()) if (q.kind === 'ban' && !q.off && q.dev === who.dev) Staff.close(q.k); const r = Staff.add({ kind: 'ban', until: Staff.LEN[len] ? Date.now() + Staff.LEN[len] : 0, n: who.n, dev: who.dev, ip: home ? '' : who.ip, by: via?.by, why: via?.why }); for (const o of [...conns.values()]) if (!o.own && o.dev && Staff.banOf(o.dev, o.ip)?.k === r.k) { if (o.room) for (const q of o.room.m.values()) if (q !== o) tx(q, { t: 'banned', id: o.id, n: o.name }); eject(o, { t: 'err', e: BAN(r), tok: Staff.token(r) }); } return r;
}
const strip = r => { if (Staff.close(r.k)) for (const q of conns.values()) if (q.dev === r.dev) { tx(q, { t: 'void', k: r.k }); setRole(q); } };
function rank(o, k) { // one rank each, and one co-owner in all: a new one takes the place of the old
  if (k !== '' && !Staff.RANKS.includes(k) || k && Staff.rankOf(o.dev)?.kind === k) return; for (const r of Staff.list()) if (!r.off && Staff.RANKS.includes(r.kind) && (r.dev === o.dev || k === 'co' && r.kind === 'co')) strip(r); if (!k) return;
  const r = Staff.add({ kind: k, n: o.name, dev: o.dev }); for (const q of conns.values()) if (q.dev === o.dev) { tx(q, { t: 'tok', tok: Staff.token(r), k: r.k }); setRole(q); }
}
const SPAN = { kick: 'removed', hour: 'banned for 1 hour', day: 'banned for 1 day', week: 'banned for 7 days' };
function deputy(c, m) { // the co-owner: kicks, and bans of up to a week, for people in the same group
  const o = c.room.m.get(m.id), now = Date.now(); if (c.rank !== 'co' || m.a !== 'ban' || !o || o === c || !Object.hasOwn(SPAN, m.len)) return; c.acts = (c.acts || []).filter(t => now - t < 600000); if (c.acts.length >= 12) return tx(c, { t: 'note', m: 'That is a lot at once. Wait a few minutes.' }); c.acts.push(now);
  if (o.own) return tx(c, { t: 'note', m: `The owner has to decide about ${o.name || 'them'}.` }); /* and a hidden owner stays hidden */ m.len === 'kick' ? kick(o) : ban({ n: o.name, dev: o.dev, ip: o.ip }, { by: c.name }, m.len); refresh(); tellOwner({ t: 'note', m: `${c.name} ${SPAN[m.len].replace(/^\w+/, w => `${w} ${o.name || 'someone'}`)}.` });
}
function admin(c, m) {
  const o = conns.get(m.id), len = m.len ?? 'ever'; if (len !== 'kick' && !Object.hasOwn(Staff.LEN, len)) return;
  if (m.a === 'ban' && o?.dev && !o.own) len === 'kick' ? kick(o) : ban({ n: o.name, dev: o.dev, ip: o.ip }, null, len); else if (m.a === 'unban') { if (Staff.get(m.k)?.kind === 'ban') Staff.close(m.k); }
  else if ((m.a === 'mod' || m.a === 'rank') && o?.dev && !o.own) rank(o, m.a === 'mod' ? 'mod' : m.r);
  else if (m.a === 'unmod') { const r = Staff.get(m.k); if (Staff.RANKS.includes(r?.kind)) strip(r); }
  else if (m.a === 'rep') { const r = Staff.get(m.k); if (r?.kind === 'rep' && !r.off) { const res = !m.ok ? 'dismissed' : len === 'kick' ? 'kicked' : 'banned'; Staff.close(r.k, res); if (m.ok) { if (len === 'kick') { for (const q of [...conns.values()]) if (q.dev === r.dev && !q.own) kick(q); } else ban(r, r, len); for (const q of Staff.list()) if (q.kind === 'rep' && !q.off && q.dev === r.dev) { Staff.close(q.k, res); settled(q); } } settled(r); } }
  else if (m.a === 'give') { // a present for somebody in a group. Their own game checks that the thing exists
    const n = Math.min(99999, Math.max(1, Math.floor(+m.n) || 1)); if (o?.room && ['weapon', 'item', 'armor', 'hopes'].includes(m.k) && /^[a-z]{0,20}$/.test(m.g ?? '')) tx(o, { t: 'gift', k: m.k, g: m.g || '', n }); return;
  }
  else if (m.a === 'rooms') return tx(c, { t: 'rooms', l: [...rooms.values()].filter(R => R.pub).slice(0, 40).map(R => ({ code: R.code, k: R.k || '', n: size(R), who: [...R.m.values()].map(q => q.name || '...').slice(0, 9) })) });
  refresh();
}
const settled = r => { for (const q of conns.values()) if (q.rank === 'mod' || q.rank === 'co') tx(q, { t: 'void', k: r.k, res: r.res, n: r.n }); };
wss.on('connection', (w, q) => {
  const addr = String(q.headers['cf-connecting-ip'] || q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim(); const c = { w, id: nid++, ip: Staff.ipTag(addr), dev: '', name: '', own: false, adm: false, rank: '', reps: [], room: null, r: null, q: 1e15, n: 0, alive: true, still: 0, nap: false }; conns.set(c.id, c); const all = m => { if (c.room) for (const o of c.room.m.values()) if (o !== c) tx(o, m); };
  const enter = R => { c.room = R; tx(c, { t: 'room', code: R.code, pub: !!R.pub, k: R.k || '', id: c.id, peers: [...R.m.values()].map(o => ({ id: o.id, r: o.r, q: o.q, nap: o.nap ? 1 : 0, role: roleFor(o, c) })) }); for (const o of R.m.values()) tx(o, { t: 'joined', id: c.id, role: roleFor(c, o) }); R.m.set(c.id, c); };
  const auth = m => {
    if (c.dev || !Staff.goodDev(m.dev)) return; c.dev = m.dev; c.hide = !!m.hide;
    // a wrong key makes you an ordinary player: every check below still applies
    if (m.key) { const e = !Staff.ready ? 'The server has no ADMIN_KEY yet, or it is shorter than 12 characters.' : tooMany('key ' + addr, 8) ? 'Too many tries. Wait a minute.' : Staff.isKey(m.key) ? '' : 'That is not the key.'; if (e) { if (Staff.ready) miss('key ' + addr); tx(c, { t: 'own', ok: false, e }); } else { c.own = true; if (m.adm) { c.adm = true; Staff.merge(m.list); for (const o of [...conns.values()]) if (!o.own && o.dev) { const b = Staff.banOf(o.dev, o.ip); if (b) eject(o, { t: 'err', e: BAN(b), tok: Staff.token(b) }); else if ((Staff.rankOf(o.dev)?.kind || '') !== o.rank) setRole(o); } return refresh(); } } }
    for (const r of Staff.present(c.dev, m.toks)) tx(c, { t: 'void', k: r.k, res: r.res, n: r.n });
    const b = !c.own && Staff.banOf(c.dev, c.ip); if (b) return eject(c, { t: 'err', e: BAN(b), tok: b.dev === c.dev ? Staff.token(b) : undefined }); const r = Staff.rankOf(c.dev); if (r) tx(c, { t: 'tok', tok: Staff.token(r), k: r.k }); setRole(c);
  };
  w.on('pong', () => { c.alive = true; }); c.beat = setInterval(() => { c.n = 0; }, 1000); c.ping = setInterval(() => { if (!c.alive) return w.terminate(); c.alive = false; w.ping(); }, 15000);
  w.on('message', d => {
    if (c.out || ++c.n > 240) return; if (d.length > (c.dev ? 65536 : 262144)) return; let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'auth') return auth(m); if (!c.dev) return tx(c, { t: 'err', e: 'This page is out of date. Refresh it and try again.' }); if (c.adm) { if (m.t === 'adm') admin(c, m); return; }
    if (!c.room) { if (m.t === 'random') { // strangers: the fullest public group with space, or a new one. Private groups are never offered.
        const k = kindOf(m.k); let R = null; for (const q of rooms.values()) if (q.pub && (q.k || '') === k && !barred(q, c) && size(q) < MAX && (!R || size(q) > size(R))) R = q; if (!R) { R = { code: newCode(), pub: true, k, m: new Map() }; rooms.set(R.code, R); } enter(R); } else if (m.t === 'create') { const R = { code: newCode(), m: new Map() }; rooms.set(R.code, R); enter(R); } else if (m.t === 'join') { if (tooMany(addr, 12)) return tx(c, { t: 'err', e: 'Too many wrong numbers. Wait a minute.' }); let R = rooms.get(String(m.code)); if (!R && m.back && /^\d{6}$/.test(m.code)) { miss(addr); R = { code: String(m.code), m: new Map() }; rooms.set(R.code, R); } /* this server was restarted: whoever finds the way back first opens the door again */ if (R) for (const o of [...R.m.values()]) if (o.dev === c.dev && o.still > 1) { leave(o); o.w.terminate(); } /* their own sleeping double */ if (R && !R.m.size) rooms.set(R.code, R); if (!R) { miss(addr); return tx(c, { t: 'err', e: 'No group answers to that number.' }); } if (barred(R, c)) return tx(c, { t: 'err', e: 'You were removed from that group. Try again in a few minutes.' }); if (!c.own && size(R) >= MAX) return tx(c, { t: 'err', e: 'That group already has eight.' }); enter(R); } return; }
    if (m.t === 'tag') { if (c.own) { c.hide = !!m.hide; setRole(c); } return; }
    if (m.t === 'adm') return deputy(c, m);
    if (m.t === 'report') { // anyone may tell the owner about somebody, the owner decides
      const o = c.room.m.get(m.id), now = Date.now(); c.reps = c.reps.filter(t => now - t < 600000); const plain = !['mod', 'co'].includes(c.rank); if (c.own || !o || o === c || !Staff.WHY.includes(m.why)) return; if (o.own ? c.askedOwn : Staff.reported(o.dev, c.name)) return tx(c, { t: 'note', m: `You already asked about ${o.name || 'them'}.` }); if (c.reps.length >= (plain ? 3 : 10)) return tx(c, { t: 'note', m: 'That is a lot of requests. Wait a few minutes.' }); c.reps.push(now); if (o.own) { c.askedOwn = true; return tx(c, { t: 'note', m: `Sent. The owner will decide about ${o.name || 'them'}.` }); } /* the answer must not give a hidden owner away */ const r = Staff.add({ kind: 'rep', n: o.name, dev: o.dev, ip: o.ip, by: c.name, why: m.why }); tx(c, { t: 'tok', tok: Staff.token(r), k: r.k }); tx(c, { t: 'note', m: `Sent. The owner will decide about ${r.n || 'them'}.` }); refresh(); tellOwner({ t: 'note', m: `${r.by} asks you to ban ${r.n}: ${r.why}.` }); return; }
    if (m.t === 'm' && m.m?.t === 'hello') c.name = String(m.m.name || 'Wanderer').slice(0, 16);
    if (m.t === 'reg') { if (!m.same || c.r !== m.r) { c.r = String(m.r).slice(0, 20); c.still = 0; c.nap = false; c.q = seq++; } tx(c, place(c)); all(place(c)); } else if (m.t === 'm') { if (m.m?.t === 'p') wake(c); const k = m.m?.t; if (k === 'p' || k === 'snap') { for (const o of c.room.m.values()) if (o !== c && !o.nap) tx(o, { t: 'm', id: c.id, m: m.m }); } else all({ t: 'm', id: c.id, m: honest(c, m.m) }); } else if (m.t === 'to') { const o = c.room.m.get(m.to); if (o) tx(o, { t: 'm', id: c.id, m: honest(c, m.m) }); }
  });
  w.on('close', () => { clearInterval(c.beat); clearInterval(c.ping); conns.delete(c.id); leave(c); }); w.on('error', () => { });
});
setInterval(() => { for (const [k, f] of fails) if (Date.now() - f.t > 60000) fails.delete(k); }, 60000).unref();
server.listen(PORT, () => console.log(`Unblinking is awake on ${server instanceof https.Server ? 'https' : 'http'}://localhost:${PORT}`));
