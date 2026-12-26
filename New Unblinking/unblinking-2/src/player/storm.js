// The two weapons that grow into something else: the Stormbound Hammer and the Astral Rings.
// Every upgrade adds a power and never removes one. What each level gives is listed in PATHS (items.js).
import * as THREE from 'three';
import { V, clamp, rand, segPoint2, segSeg2, r2 } from '../core/util.js';
import { addMat, light } from '../core/gfx.js';
import { ringMesh } from '../game/models.js';
import { MANA } from '../game/items.js';
const _a = V(), _b = V(), _c = V(), _d = V(), UP = V(0, 1, 0), Q = new THREE.Quaternion();
export const stormColor = lv => lv >= 4 ? 0xffc93a : 0x6fb4ff;
// ---- lightning that runs along the ground. Hits each creature once per line.
export function lightningLine(G, from, dir, dmg, color, len = 14, step = 1.35, wide = 1.35) {
  const seen = new Set(), d = dir.clone().setY(0).normalize(), n = Math.ceil(len / step); let y = from.y;
  for (let i = 1; i <= n; i++) G.later(i * .045, () => {
    const p = V(from.x + d.x * i * step, y, from.z + d.z * i * step), g = G.region.ground(p.x, p.z, y + 1.2); if (g > y - 3) y = g; p.y = y; G.bolt(p, color, 9); G.parts.burst(p, color, 9, 4, .06, .5, 3); if (i % 3 === 1) G.au.play('thunder', p, .55);
    for (const e of G.enemies.values()) { if (e.dead || e.hidden || seen.has(e.id)) continue; const c = e.center(_a); if (Math.hypot(c.x - p.x, c.z - p.z) < wide + e.def.r * e.size && c.y - p.y < 7 && p.y - c.y < 3) { seen.add(e.id); G.strike(e, dmg, { dir: d, part: 0, pos: c.clone(), id: 'hammer', charged: 1, shot: 1, ab: 1, stun: !e.def.boss }); } }
  });
}
// ---- hammer: B with the head raised pulls you up after it; B with it held forward sends lightning out along the ground
export function hammerPower(G, w) {
  const P = G.player, lv = w.lv, up = w.hand.pos.y > P.head.y - .12;
  if (lv < 1) { G.hint('It hums, but it is asleep. Harrow can wake it at the forge.', 3); G.au.play('deny'); return; }
  if (P.leap) return; if (up) { if (!P.grounded && P.coyote <= 0) return; if (!P.spend(MANA.leap)) return; P.leap = { w, t: 0 }; P.grounded = false; P.coyote = 0; P.pos.y += .05; P.vel.set(P.fwd.x * 2.6, 4, P.fwd.z * 2.6); G.au.play('leap', w.tip); G.bolt(w.tip.clone(), stormColor(lv), 7); w.hand.pulse(1, 220); G.tut('ability'); return; }
  if (lv < 2) { G.hint('Raise the hammer above your head, then press B.', 3); G.au.play('deny'); return; }
  if (!P.spend(MANA.line)) return; const d = P.fwd.clone(); _a.copy(w.tip).sub(P.chest).setY(0); if (_a.length() > .35) d.lerp(_a.normalize(), .5).normalize(); const near = G.aimAssist(P.chest, d, 1).setY(0); if (near.lengthSq() > .1) d.copy(near.normalize());
  lightningLine(G, P.feet, d, w.dmg() * (lv >= 4 ? 2.8 : 1.25), stormColor(lv)); G.au.play('thunder', w.tip); w.hand.pulse(1, 180); G.tut('ability');
}
export function updateLeap(P, dt) {
  const L = P.leap, { G } = P; if (!L) return; L.t += dt; const w = L.w, held = w.hand.item === w;
  if (L.t < .24) { P.vel.y = Math.min(9.4, P.vel.y + 34 * dt); if (Math.random() < dt * 60) G.parts.one(w.tip, rand(-.4, .4), -2, rand(-.4, .4), stormColor(w.lv), .07, .5); }
  else if (held && !L.dive && w.speed > 2.6 && w.dir.y < -.5) { L.dive = 1; P.vel.y = Math.min(P.vel.y, -15); G.au.play('whoosh_heavy', w.tip, 6); }
  if (held) light(w.tip, stormColor(w.lv), 8, 1.6); if (L.t > .3) L.fall = Math.min(L.fall || 0, P.vel.y);
  if ((P.grounded && L.t > .3) || L.t > 6) { P.leap = null; if (!held || L.t > 6) return; const lv = w.lv, c = stormColor(lv), D = w.dmg(), k = clamp(-(L.fall || 0) / 10, .7, 1.5); P.inv = Math.max(P.inv, .35); G.casting = 1; G.shock(P.feet.clone(), 4.4, D * 1.35 * k * (lv >= 4 ? 1.8 : 1), c, 'hammer', 1, 5); G.casting = 0; G.bolt(P.feet.clone().addScaledVector(P.fwd, .9), c, 12); G.au.play('slam', P.feet); G.au.play('thunder', P.feet); for (const h of G.input.hands) h.pulse(1, 220); if (lv >= 3 && P.mana >= MANA.leapLine) { P.spend(MANA.leapLine); for (const a of [-.9, -.45, 0, .45, .9]) lightningLine(G, P.feet.clone(), P.fwd.clone().applyAxisAngle(UP, a), D * (lv >= 4 ? 2.1 : .95), c, 10, 1.9, 1.5); } }
}
// ---- rings: five on each arm. Punch to throw one; they always come home.
const HOLD = [0, 3, 6, 9]; // seconds they stay with your arm, by level
const BEAM = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5);
export class RingSet {
  constructor(w) { this.w = w; this.G = w.G; this.out = []; this.pc = 0; this.worn = []; w.mesh.visible = false; for (let i = 0; i < 5; i++) { const m = ringMesh(w.lv); m.scale.setScalar(.92 + (i % 2) * .1); m.position.y = -.04 - i * .043; m.rotation.x = Math.PI / 2; w.g.add(m); this.worn.push(m); } this.las = null; }
  get lv() { return this.w.lv; }
  cast(dir) {
    const { G, w } = this, h = w.hand; if (this.out.length >= 5) return; const m = ringMesh(this.lv); m.position.copy(h.pos); G.scene.add(m); const v = G.aimAssist(h.pos, dir.clone(), 15), r = { m, p: h.pos.clone(), v, t: 0, s: 'out', hits: new Map(), cap: [], q: rand(6.28), k: 1 }; this.out.push(r); G.au.play('ring', h.pos, 1 + this.out.length * .06); h.pulse(.6, 50); G.tut('charge');
    if (G.net.state === 'on') G.net.send({ t: 'ps', o: { p: [r2(r.p.x), r2(r.p.y), r2(r.p.z)], v: [r2(v.x), r2(v.y), r2(v.z)], r: .2, c: w.def.color, l: .8, s: 'ring', n: 14 } });
  }
  punch(dt) { const { G, w } = this; this.pc -= dt; if (w.speed > 2.4 && this.pc <= 0 && w.dir.dot(G.player.fwd3) > .5 && G.player.canAct) { this.pc = .32; this.cast(w.dir); } }
  // returns true when the squeeze meant something here
  grip() { if (this.lv < 3) return false; const { G } = this, F = this.out.filter(r => r.s === 'follow'), L = this.out.filter(r => r.s === 'lock'); if (F.length) { for (const r of F) { r.s = 'lock'; r.t = 0; G.parts.burst(r.p, 0xffc060, 14, 2, .05, .6, 0); } G.au.play('ringlock', F[0].p); this.w.hand.pulse(.9, 90); return true; } if (L.length) { for (const r of L) { r.s = 'back'; r.t = 0; } G.au.play('ring', L[0].p, .7); return true; } return false; }
  // caught attacks go where the hand points
  fire() { const { G, w } = this; let n = 0; const h = w.hand; for (const r of this.out) for (const c of r.cap.splice(0)) { const aim = this.aim(); G.pshot({ p: r.p.clone(), v: aim.sub(r.p).normalize().multiplyScalar(17), dmg: 24 + c.dmg * 2, r: .2, color: c.color, life: 2.5, home: 2.5, deflect: 1, wid: 'rings' }); n++; } if (n) { G.au.play('wave', h.pos); h.pulse(1, 120); } return n; }
  aim() { const { G, w } = this, h = w.hand, d = G.aimAssist(h.rayO, h.rayD.clone(), 1); return h.rayO.clone().addScaledVector(d, this.reach(h.rayO, d)); }
  reach(o, d) { let b = 16; for (const e of this.G.enemies.values()) if (!e.dead && !e.hidden) { const c = e.center(_a), t = _b.copy(c).sub(o).dot(d); if (t > 0 && t < b && _b.addScaledVector(d, -t).length() < e.def.r + .8) b = t; } return b; }
  laser() { // B while rings are out at the last level
    const R = this.out.filter(r => r.s === 'lock' || r.s === 'follow'); if (this.lv < 3 || !R.length) return false; if (this.las) return true; const { G } = this; if (!G.player.spend(MANA.laser)) return true; this.las = { t: 1.7, k: 0, R, m: R.map(() => { const g = new THREE.Group(); g.add(new THREE.Mesh(BEAM, addMat(0xff9a30, .45)), new THREE.Mesh(BEAM, addMat(0xfff4d8, .95))); G.scene.add(g); return g; }) }; G.au.play('laser', R[0].p); this.w.hand.pulse(1, 200); return true;
  }
  endLaser() { if (!this.las) return; for (const g of this.las.m) { g.removeFromParent(); g.children.forEach(c => c.material.dispose()); } this.las = null; }
  update(dt) {
    const { G, w } = this, h = w.hand, P = G.player, D = w.dmg(), lv = this.lv; this.punch(dt); if (h.trigDown && !h.uiHot) this.fire(); const n = 5 - this.out.length; this.worn.forEach((m, i) => { m.visible = i < n; m.spin(dt, G.time + i); });
    for (let i = this.out.length - 1; i >= 0; i--) {
      const r = this.out[i]; r.t += dt; for (const [k, v] of r.hits) if (v <= dt) r.hits.delete(k); else r.hits.set(k, v - dt); const stood = r.col && !r.col.off && P.grounded && Math.abs(P.feet.y - r.col.y1) < .12 && Math.hypot(P.feet.x - r.p.x, P.feet.z - r.p.z) < .85; const o = _d.copy(r.p); let big = 1, flat = false;
      if (r.s === 'out') { const e = G.nearestEnemy(r.p, 12); if (e) { const s = r.v.length(); r.v.addScaledVector(_a.copy(e.center(_b)).sub(r.p).normalize(), 2.8 * s * dt).setLength(s); } r.p.addScaledVector(r.v, dt); big = 1.8; if (r.t > .72 || G.region.solid(r.p, .05) && r.t > .06) { r.s = lv >= 1 ? 'follow' : 'back'; r.t = 0; } }
      else if (r.s === 'follow') { const j = this.out.indexOf(r); if (!stood && !(lv >= 2 && !P.grounded)) { /* hangs still while you are in the air, so you can land on it */ const a = r.q + G.time * 2.1; _a.copy(h.rayO).addScaledVector(h.rayD, 2.3 + j * 1.05); _a.x += Math.cos(a) * .25; _a.y += Math.sin(a * 1.3) * .12; _a.z += Math.sin(a) * .25; const g = G.region.ground(_a.x, _a.z, _a.y + 2); if (_a.y < g + .25) _a.y = g + .25; r.p.lerp(_a, 1 - Math.exp(-6.5 * dt)); } else r.t -= dt * .6; flat = lv >= 2; big = lv >= 2 ? 4.4 : 2.4; if (r.t > HOLD[lv]) { r.s = 'back'; r.t = 0; } }
      else if (r.s === 'lock') { flat = true; big = 5; if (r.t > 25) { r.s = 'back'; r.t = 0; } }
      else { // home: a widening corkscrew that tightens as it nears the arm
        _a.copy(h.pos).sub(r.p); const l = _a.length(); r.p.addScaledVector(_a.normalize(), Math.min(l, (7 + r.t * 16) * dt)); _b.crossVectors(_a, UP).normalize(); const k = Math.min(1, l * .5) * 3.4 * dt; r.p.addScaledVector(_b, Math.cos(r.t * 13 + r.q) * k).y += Math.sin(r.t * 13 + r.q) * k; big = 1 + Math.min(1, l * .4); if (l < .3 || r.t > 4) { if (r.cap.length) this.fire(); this.drop(r); this.out.splice(i, 1); h.pulse(.45, 45); G.au.play('ringhome', h.pos); continue; }
      }
      // catch what is thrown at you
      if (lv >= 1 && r.cap.length < 3) for (const q of G.haz2.list) if (q.k === 'shot' && !q.caught && q.pos.distanceTo(r.p) < .34 + .13 * r.k + q.r) { q.caught = true; r.cap.push({ dmg: q.dmg, color: q.color }); G.au.play('catch', r.p); G.fx(r.p, q.color, 16, 2); h.pulse(.7, 60); if (!this.told) { this.told = 1; G.hint('Caught. Pull the trigger to throw it back.', 3); } if (r.cap.length > 2) break; }
      for (const e of G.enemies.values()) { if (e.dead || e.hidden || r.hits.has(e.id) || e.pos.distanceToSquared(r.p) > (5 + e.size * 3 + e.def.r * 2) ** 2) continue; for (let k = 0; k < e.hitW.length; k++) { const R = e.hits[k][3] * e.size + .13 * r.k; if (segSeg2(o, r.p, e.hitW[k], e.hitE[k]) < R * R) { r.hits.set(e.id, r.s === 'lock' ? .6 : .4); G.strike(e, D * (r.s === 'out' ? .62 : .36), { dir: r.v, part: k, pos: r.p.clone(), id: 'rings', shot: 1 }); break; } } }
      r.k += (big - r.k) * Math.min(1, dt * 7); r.m.position.copy(r.p); r.m.scale.setScalar(r.k); if (flat) { Q.setFromAxisAngle(_a.set(1, 0, 0), Math.PI / 2); r.m.quaternion.slerp(Q, Math.min(1, dt * 8)); } else { r.m.rotation.x += dt * 9; r.m.rotation.y += dt * 5; } r.m.spin(dt, G.time + r.q); r.m.disc.visible = flat && lv >= 2; r.m.disc.material.opacity = stood ? .42 : .2; if (Math.random() < dt * (r.s === 'lock' ? 8 : 26)) G.parts.one(_a.set(r.p.x + rand(-.13, .13) * r.k, r.p.y, r.p.z + rand(-.13, .13) * r.k), 0, .2, 0, r.cap[0]?.color ?? 0xffb45c, .05, .5); if (r.cap.length) light(r.p, r.cap[0].color, 5, 1.2);
      // solid enough to land on
      const step = lv >= 2 && (r.s === 'follow' || r.s === 'lock'); if (step) { if (!r.col || r.rg !== G.region) { r.rg = G.region; r.col = G.region.cyl(r.p.x, r.p.z, 0, 0, .56, { dyn: 1, soft: 1, thin: 1 }); } r.col.off = false; r.col.x = r.p.x; r.col.z = r.p.z; r.col.y1 = r.p.y + .04; r.col.y0 = r.p.y - .04; } else if (r.col) r.col.off = true;
    }
    const L = this.las; if (L) { L.t -= dt; L.k -= dt; const tick = L.k <= 0; if (tick) L.k = .17; const to = this.aim(); L.R.forEach((r, i) => { const g = L.m[i]; g.visible = this.out.includes(r) && r.s !== 'back'; if (!g.visible) return; _c.copy(to).sub(r.p); const len = _c.length() + 1.2; _c.normalize(); const end = _d.copy(r.p).addScaledVector(_c, len); g.position.copy(r.p); g.lookAt(end); const k = Math.min(1, L.t * 5) * (1 + .2 * Math.sin(G.time * 50 + i)); g.children[0].scale.set(.12 * k, .12 * k, len); g.children[1].scale.set(.045 * k, .045 * k, len); light(end.clone(), 0xffa040, 7, 1.4); if (Math.random() < dt * 30) G.parts.burst(end, 0xffc060, 4, 3, .05, .4, 2); if (tick) for (const e of G.enemies.values()) if (!e.dead && !e.hidden) for (let k2 = 0; k2 < e.hitW.length; k2++) { const R = e.hits[k2][3] * e.size + .12; if (segSeg2(r.p, end, e.hitW[k2], e.hitE[k2], _b) < R * R) { G.strike(e, D * .3, { dir: _c.clone(), part: k2, pos: _b.clone(), id: 'rings', shot: 1, ab: 1, charged: 1, soft: 1 }); break; } } }); h.pulse(.3, 30); if (L.t <= 0) this.endLaser(); }
  }
  drop(r) { r.m.removeFromParent(); r.m.free(); if (r.col) { r.col.off = true; const D = r.rg.dyn, i = D.indexOf(r.col); if (i >= 0) D.splice(i, 1); } }
  dispose() { this.endLaser(); for (const r of this.out) this.drop(r); this.out.length = 0; for (const m of this.worn) m.free(); }
}
