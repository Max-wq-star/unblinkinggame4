// Individual save files. Each headset keeps its own three slots; nothing about a save ever travels to other
// players, so one player's progress cannot overwrite another's.
import { WEAPONS, ITEMS, HOLS, isWeapon, maxLv } from '../game/items.js';
const KEY = i => `unblinking.save.${i}`, VERSION = 1;
const store = (() => { try { localStorage.setItem('unblinking.t', '1'); return localStorage; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, removeItem: k => { delete m[k]; }, volatile: true }; } })();
export const storageWorks = () => !store.volatile;
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
export const fresh = name => ({ v: VERSION, id: uid(), name: name || 'Wanderer', created: Date.now(), saved: 0, play: 0, region: 'village', cp: { r: 'village', i: 0 }, unlocked: 0, bosses: {}, minis: {}, weapons: { iron: { lv: 0 } }, hol: { hip: { id: 'iron' }, back: null, hip2: null, b1: null, b2: null }, inv: Array(12).fill(null), cap: 12, hopes: 0, earned: 0, bought: {}, hpUp: 0, hp: 100, abil: {}, chests: {}, found: {}, quests: {}, tut: 0, looks: ['plain'], look: 'plain', gates: {}, stats: { kills: 0, deaths: 0 }, ended: false });
// bring any stored object up to a complete, valid save
export function repair(s) {
  const f = fresh(); const o = { ...f, ...s, v: VERSION }; for (const k of ['bosses', 'minis', 'weapons', 'hol', 'bought', 'abil', 'chests', 'found', 'quests', 'gates', 'stats', 'cp']) o[k] = { ...(k === 'weapons' || k === 'stats' || k === 'cp' ? f[k] : k === 'hol' ? { hip: null, back: null, hip2: null, b1: null, b2: null } : {}), ...(s[k] || {}) };
  delete o.weapons.judge; o.cap = Math.min(20, Math.max(12, o.cap | 0)); o.inv = (Array.isArray(o.inv) ? o.inv : []).map(x => x && (WEAPONS[x.id] || ITEMS[x.id]) ? x : null); while (o.inv.length < o.cap) o.inv.push(null);
  for (const id in o.weapons) if (WEAPONS[id]) o.weapons[id] = { ...o.weapons[id], lv: Math.max(0, Math.min(maxLv(id), o.weapons[id]?.lv | 0)) };
  const seen = new Set(); const uniq = x => { if (!isWeapon(x)) return x; if (seen.has(x.id) || !o.weapons[x.id]) return null; seen.add(x.id); return x; };
  for (const h of HOLS) { o.hol[h] = uniq(o.hol[h]); if (o.hol[h] && !WEAPONS[o.hol[h].id] && !ITEMS[o.hol[h].id]) o.hol[h] = null; } o.inv = o.inv.map(uniq);
  for (const id in o.weapons) if (WEAPONS[id] && !seen.has(id) && id !== 'light') { if (!o.hol.hip && WEAPONS[id].hol === 'hip') o.hol.hip = { id }; else { const i = o.inv.indexOf(null); if (i >= 0) o.inv[i] = { id }; else o.inv.push({ id }); } }
  return o;
}
export function read(i) { for (const k of [KEY(i), KEY(i) + '.bak']) { try { const s = JSON.parse(store.getItem(k)); if (s && s.v && s.id) return repair(s); } catch { } } return null; }
export function write(i, s) { s.saved = Date.now(); try { const t = JSON.stringify(s), old = store.getItem(KEY(i)); if (old) store.setItem(KEY(i) + '.bak', old); store.setItem(KEY(i), t); return !store.volatile; } catch (e) { console.warn('save failed', e); return false; } }
export function erase(i) { store.removeItem(KEY(i)); store.removeItem(KEY(i) + '.bak'); }
const SK = 'unblinking.settings';
export const defaults = { turn: 'snap', snap: 45, vignette: .6, stick: false, stickyGrip: false, lefty: false, dir: 'head', armGain: 1, blade: 0, master: .9, music: .6, sfx: 1, mic: false, seated: 0, subtitles: true, detail: 0, judge: 'ever', ownerTag: true };
export function loadSettings() { try { return { ...defaults, ...JSON.parse(store.getItem(SK) || '{}') }; } catch { return { ...defaults }; } }
export function saveSettings(s) { try { store.setItem(SK, JSON.stringify(s)); } catch { } }
export const lastSlot = v => { try { if (v === undefined) return +(store.getItem('unblinking.last') || 0); store.setItem('unblinking.last', v); } catch { return 0; } };
