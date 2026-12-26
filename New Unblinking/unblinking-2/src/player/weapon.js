// A weapon in a hand. Damage comes from how the blade actually moves through space.
import * as THREE from 'three';
import { V, clamp, segSeg2, segT, rand } from '../core/util.js';
import { WEAPONS, weaponDamage, MANA } from '../game/items.js';
import { weaponMesh, Trail } from '../game/models.js';
import { light, addMat } from '../core/gfx.js';
import { RingSet, hammerPower, stormColor } from './storm.js';
const TILT = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2), _q = new THREE.Quaternion(), _a = V(), _b = V(), _p = V(), _w = V(), X = V(1, 0, 0);
const N = 6;
const _p2 = V(), _q3 = V();
export class HeldWeapon {
  constructor(G, entry, hand, twin) {
    this.G = G; this.entry = entry; this.def = WEAPONS[entry.id]; this.hand = hand; this.twin = twin; this.mesh = weaponMesh(entry.id, G.save.weapons[entry.id]?.lv); this.g = new THREE.Group(); this.g.add(this.mesh); G.scene.add(this.g); this.q = new THREE.Quaternion().copy(hand.quat).multiply(TILT); this.base = V(); this.tip = V(); this.prev = Array.from({ length: N }, () => V()); this.pl = Array.from({ length: N }, () => V()); this.first = true; this.speed = 0; this.dir = V(); this.hits = new Map(); this.charge = 0; this.ready = false; this.trail = new Trail(G.scene, this.def.color); this.wt = 0; this.flurry = 0;
    if (this.def.whip) this.initWhip(); if (entry.id === 'rings') this.rings = new RingSet(this); this.hi = 0;
  }
  get lv() { return this.G.save.weapons[this.entry.id]?.lv || 0; }
  dmg() { let d = weaponDamage(this.entry.id, this.lv); if (this.def.light) d = 34 + Math.min(5, Object.keys(this.G.save.bosses).filter(k => k !== 'winged').length) * 9; return d; }
  initWhip() { this.links = Array.from({ length: 15 }, () => ({ p: this.hand.pos.clone(), o: this.hand.pos.clone() })); this.im = new THREE.InstancedMesh(new THREE.TorusGeometry(.055, .014, 4, 8), addMat(0xffe49a, .95), 15); this.im.frustumCulled = false; this.G.scene.add(this.im); }
  update(dt) {
    const { def, hand, G } = this; const bt = (G.settings.blade || 0) * Math.PI / 180; const want = _q.copy(hand.quat).multiply(TILT); if (bt) want.multiply(new THREE.Quaternion().setFromAxisAngle(X, bt)); this.q.slerp(want, 1 - Math.exp(-def.handling * dt)); this.g.position.copy(hand.pos); this.g.quaternion.copy(this.q); _w.set(0, 1, 0).applyQuaternion(this.q);
    this.base.copy(hand.pos).addScaledVector(_w, def.base); this.tip.copy(hand.pos).addScaledVector(_w, def.tip); if (def.whip) this.whip(dt, _w);
    // speed is measured in the player's own frame, so running never counts as swinging
    const inv = G.player.yawQ.clone().invert(), rp = G.player.pos; let sp = 0;
    for (let i = 0; i < N; i++) { _p.lerpVectors(this.base, this.tip, i / (N - 1)); if (def.whip) _p.copy(this.links[Math.round(i / (N - 1) * 14)].p); _a.copy(_p).sub(rp).applyQuaternion(inv); if (!this.first && dt > 0) { const s = _a.distanceTo(this.pl[i]) / dt; if (s > sp) { sp = s; this.dir.copy(_a).sub(this.pl[i]).applyQuaternion(G.player.yawQ).normalize(); } } this.pl[i].copy(_a); }
    if (sp > 45) sp = 0; this.speed += (sp - this.speed) * (sp > this.speed ? .75 : 1 - Math.exp(-16 * dt)); const m = def.min;
    this.trail.update(def.whip ? this.links[9].p : _a.lerpVectors(this.base, this.tip, .35), this.tip, clamp((this.speed - m) / 4, 0, 1) * (this.ready ? 1 : .65)); this.wt -= dt;
    if (this.speed > m * 1.5 && this.wt <= 0) { this.wt = .32; G.au.play(def.snd || (def.heavy ? 'whoosh_heavy' : 'whoosh'), this.tip, this.speed); hand.pulse(clamp(this.speed * .035, .05, .35), 45); }
    for (const [k, v] of this.hits) if (v - dt <= 0) this.hits.delete(k); else this.hits.set(k, v - dt);
    if (this.flurry > 0) this.flurry -= dt;
    // charge: hold the trigger
    if (G.player.canAct && hand.trigger > .55 && !hand.uiHot && !this.twin) { const c0 = this.charge; this.charge = Math.min(1, this.charge + dt / (G.save.abil.dawnlight ? .65 : 1)); if (c0 === 0) G.au.play('charge', this.tip); if (this.charge >= 1 && !this.ready) { this.ready = true; this.rt = 6; G.au.play('charged', this.tip); hand.pulse(1, 80); } if (this.charge < 1) hand.pulse(this.charge * .25, 20); } else if (!this.ready) this.charge = 0; else if ((this.rt -= dt) < 0) { this.ready = false; this.charge = 0; }
    const u = this.mesh.material.uniforms; u.uGlow.value = 1 + this.charge * 1.5 + (this.flurry > 0 ? 1 : 0); u.uFlash.value = this.ready ? .18 + .1 * Math.sin(G.time * 14) : this.charge * .1;
    if (this.ready || def.light) light(this.tip, def.color, def.light ? 7 : 4, def.light ? 1.6 : 1); if (def.light && Math.random() < dt * 30) { _p.lerpVectors(this.base, this.tip, Math.random()); G.parts.one(_p, rand(-.1, .1), rand(.05, .3), rand(-.1, .1), 0xffe9a8, .035, 1); }
    if (this.ready && Math.random() < dt * 25) G.parts.one(this.tip, 0, .3, 0, def.color, .05, .5);
    if (!this.first && G.player.canAct && !this.twinHidden) { this.hitTest(m); if (this.ready && this.speed > m * 2 && hand.trigger < .3) this.release(); }
    if (def.own) { this.hot = this.ready ? .5 : (this.hot || 0) - dt; if (this.hot > 0 && this.speed > m) this.judge(); light(_a.lerpVectors(this.base, this.tip, .4), def.color, 6, 1.1 + .4 * Math.sin(G.time * 3)); if (Math.random() < dt * 34) { _p.lerpVectors(this.base, this.tip, Math.random()); G.parts.one(_p, rand(-.15, .15), rand(-.05, .5), rand(-.15, .15), Math.random() < .3 ? 0xffd060 : 0xff2a4a, this.ready ? .06 : .035, 1.1); } }
    if (this.rings) this.rings.update(dt); this.hi = hand.pos.y > G.player.chest.y + .12 ? .55 : this.hi - dt;
    // ground slams with heavy heads
    if (def.heavy && this.ready === false && this.hi > 0 && this.speed > 3 && this.dir.y < -.6 && !(this.sl > 0) && this.tip.y < G.region.ground(this.tip.x, this.tip.z, this.tip.y + .5) + .12) { this.sl = 1.2; G.au.play('slam', this.tip); hand.pulse(1, 120); const sk = this.entry.id === 'hammer' && this.lv > 1; G.shock(this.tip, sk ? 3 : 2.2, this.dmg() * .5, def.color, this.entry.id); if (sk) { G.bolt(this.tip, stormColor(this.lv)); G.au.play('thunder', this.tip); } } this.sl -= dt;
    for (let i = 0; i < N; i++) { _p.lerpVectors(this.base, this.tip, i / (N - 1)); this.prev[i].copy(def.whip ? this.links[Math.round(i / (N - 1) * 14)].p : _p); } this.first = false;
  }
  hitTest(m) {
    const { G, def } = this; if (this.speed < m) return;
    for (const e of G.enemies.values()) {
      if (e.dead || e.hidden || this.hits.has(e.id) || _a.copy(e.pos).sub(this.tip).lengthSq() > (4 + 3 * e.size + e.def.r * 2) ** 2) continue; let best = -1, bm = 0; const P = this.prev, z = e.size, solid = e.state !== 'act' && e.state !== 'rec' && e.state !== 'stag' && e.state !== 'open';
      // sweep the whole edge from where it was to where it is, in steps finer than the thinnest limb
      const test = (a, b) => { for (let k = 0; k < e.hitW.length; k++) { const H = e.hits[k], R = H[3] * z + def.r, m = H[6] && solid ? 9 : H[4]; if (m > bm && segSeg2(a, b, e.hitW[k], e.hitE[k], _q3) < R * R) { bm = m; best = k; _w.copy(_q3); } } };
      if (def.whip) { for (let i = 0; i < N; i++) { _p.copy(this.links[Math.round(i / (N - 1) * 14)].p); test(P[i], _p); if (i) test(_p2, _p); _p2.copy(_p); } }
      else { const n = Math.min(12, Math.ceil(Math.max(P[N - 1].distanceTo(this.tip), P[0].distanceTo(this.base)) / .07) || 1); for (let i = 1; i <= n; i++) test(_p.lerpVectors(P[0], this.base, i / n), _p2.lerpVectors(P[N - 1], this.tip, i / n)); }
      if (best < 0) continue; this.hits.set(e.id, (def.icd || .3) * (this.flurry > 0 ? .55 : 1)); const pw = clamp(this.speed / def.ref, .55, 1.45), ch = this.ready ? 2.2 : 1; _b.copy(_w);
      const r = G.strike(e, this.dmg() * pw * ch * (this.flurry > 0 ? 1.15 : 1), { dir: this.dir, part: best, pos: _b, id: this.entry.id, charged: ch > 1, heavy: def.heavy }); this.hand.pulse(r === 'guard' ? 1 : clamp(.35 + pw * .4, 0, 1), r === 'guard' ? 110 : def.heavy ? 90 : 55);
      if (r === 'pass') continue; if (r !== 'guard') { G.au.play(def.hitSnd || 'hit', _b, pw); if (def.light) { G.bolt(_b, 0xffe9a8, 5); G.parts.burst(_b, 0xffe9a8, 34, 6, .07, .8, 0); } if (def.leech) G.player.heal(this.dmg() * def.leech, true); } if (ch > 1) this.release();
    }
  }
  // the owner's weapon, charged, against players. The server checks who is asking; this only points
  judge() {
    const { G } = this, n = G.net; if (!n.own || n.state !== 'on') return; for (const p of n.here()) { if (!p.av || p.judged || p.role === 'own') continue; const h = p.av.head.position, f = _w.copy(h); f.y -= 1.35; if (segSeg2(this.base, this.tip, h, f, _q3) > .4 ** 2) continue; p.judged = 1; setTimeout(() => { p.judged = 0; }, 3000); this.hot = 0; this.ready = false; this.charge = 0; n.order('ban', { id: p.id, len: G.settings.judge }); this.hand.pulse(1, 400); G.au.play('riposte', h); return; }
  }
  // charged swing: every weapon throws its cut forward
  release() { const { G, def } = this; this.ready = false; this.charge = 0; const d = G.aimAssist(this.tip, G.player.fwd3.clone().lerp(this.dir, .25).normalize(), 15); G.pshot({ p: this.base.clone().lerp(this.tip, .6), v: d, dmg: this.dmg() * 1.1, r: .7, color: def.color, life: .9, pierce: true, style: 'wave', roll: Math.atan2(this.dir.y, this.dir.dot(G.player.right)) + Math.PI / 2, wid: this.entry.id, charged: 1 }); G.au.play('wave', this.tip); this.hand.pulse(1, 100); G.tut('charge'); }
  whip(dt, w) { const L = this.links, len = .18, g = 6 * dt * dt; dt = Math.max(dt, .004); L[0].p.copy(this.hand.pos).addScaledVector(w, .12); for (let i = 1; i < L.length; i++) { const l = L[i]; _a.copy(l.p).sub(l.o).multiplyScalar(.975).clampLength(0, .5); l.o.copy(l.p); l.p.add(_a); l.p.y -= g; } for (let k = 0; k < 6; k++) for (let i = 1; i < L.length; i++) { _a.copy(L[i].p).sub(L[i - 1].p); const d = _a.length() || 1e-3; if (i === 1) { L[1].p.copy(L[0].p).addScaledVector(w, len); continue; } _a.multiplyScalar((d - len) / d); if (i > 1) { L[i].p.addScaledVector(_a, -.65); L[i - 1].p.addScaledVector(_a, .35); } } const m = new THREE.Matrix4(); for (let i = 0; i < L.length; i++) { const n = L[Math.min(i + 1, L.length - 1)].p, o = L[Math.max(0, i - 1)].p; _q.setFromUnitVectors(X, _a.copy(n).sub(o).normalize()); if (i % 2) _q.multiply(new THREE.Quaternion().setFromAxisAngle(X, 1.57)); m.compose(L[i].p, _q, _b.set(1.8, 1, 1)); this.im.setMatrixAt(i, m); } this.im.instanceMatrix.needsUpdate = true; this.base.copy(L[1].p); this.tip.copy(L[14].p); }
  dispose() { this.rings?.dispose(); this.g.removeFromParent(); this.mesh.material.dispose(); this.trail.dispose(); if (this.im) { this.im.removeFromParent(); this.im.dispose(); } }
}
// B button / R key: the weapon's special ability
export function ability(G, w) {
  if (w.entry.id === 'hammer') return hammerPower(G, w); if (w.rings && (w.rings.laser() | (w.pairOf?.rings.laser() || 0))) return; if (!G.player.spend(MANA[w.def.ab])) return;
  G.casting = 1; cast(G, w); G.casting = 0; w.hand.pulse(1, 140); G.tut('ability');
}
function cast(G, w) {
  const d = w.def, P = G.player, D = w.dmg(), p = w.tip.clone(), c = d.color; const wave = (a, k = 1, o = {}) => G.pshot({ p: P.chest.clone().addScaledVector(P.fwd, .4), v: G.aimAssist(P.chest, P.fwd3.clone().applyAxisAngle(V(0, 1, 0), a), 14), dmg: D * k, r: .7, color: c, life: 1.2, pierce: true, style: 'wave', roll: rand(3), wid: w.entry.id, charged: 1, ...o });
  switch (d.ab) {
    case 'crescent': wave(0, 1.5); G.au.play('wave', p); break;
    case 'flurry': w.flurry = 6; if (w.pairOf) w.pairOf.flurry = 6; G.au.play('shield', p); break;
    case 'quake': G.shock(P.feet, 5.5, D * 1.2, c, w.entry.id, 1); G.au.play('slam', P.feet); break;
    case 'lance': G.pshot({ p: P.chest.clone(), v: G.aimAssist(P.chest, P.fwd3.clone(), 24), dmg: D * 1.7, r: .3, color: c, life: 1.2, pierce: true, wid: w.entry.id, charged: 1 }); G.au.play('wave', p); break;
    case 'dawn': for (const a of [-.35, 0, .35]) wave(a, 1.3, { life: 2.4, r: .9 }); G.au.play('hit_light', p); G.parts.burst(p, c, 60, 9, .08, 1.2, 0); break;
    case 'barrier': P.barrier = 5; G.au.play('shield', p); break;
    case 'reap': G.shock(P.feet, 4, D * 1.4, c, w.entry.id, 1); P.heal(14); G.au.play('wave', p); break;
    case 'step': { P.dash(P.fwd, 1.9); P.inv = Math.max(P.inv, .7); G.shock(P.feet, 2.5, D, c, w.entry.id, 1); G.au.play('blink', p); break; }
    case 'bind': for (const e of G.enemies.values()) if (!e.dead && e.pos.distanceTo(P.feet) < 8) { G.strike(e, D * .6, { dir: P.fwd, part: 0, pos: e.center(), id: w.entry.id, charged: 1, stun: 1 }); G.bolt(e.center(), c, 6); } G.au.play('shield', p); break;
    case 'pulse': G.shock(P.feet, 4.5, D * .9, c, w.entry.id, 1, 7); G.au.play('slam', p); break;
  }
}
