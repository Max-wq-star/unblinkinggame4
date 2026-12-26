// Hazards: everything that can hurt a player. Created by the authority, simulated on every headset,
// and each headset decides only whether its *own* player was hit, blocked, parried or dodged.
import * as THREE from 'three';
import { V, clamp, segPoint2, angDiff } from '../core/util.js';
import { addMat, light } from '../core/gfx.js';
const G1 = { ball: new THREE.IcosahedronGeometry(1, 1), ring: new THREE.TorusGeometry(1, .035, 5, 40).rotateX(Math.PI / 2), wall: new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, .5, 0), disc: new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), edge: new THREE.RingGeometry(.93, 1, 32).rotateX(-Math.PI / 2), col: new THREE.CylinderGeometry(.55, 1, 1, 12, 1, true).translate(0, .5, 0), beam: new THREE.CylinderGeometry(1, 1, 1, 9, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5) };
const _a = V(), _b = V(), _c = V();
export class Hazards {
  constructor(G) { this.G = G; this.list = []; this.g = new THREE.Group(); G.scene.add(this.g); }
  mesh(geo, color, op = .8) { const m = new THREE.Mesh(G1[geo], addMat(color, op)); this.g.add(m); return m; }
  clear() { for (const h of this.list) this.end(h); this.list.length = 0; }
  end(h) { for (const k of ['m', 'm2', 'm3']) if (h[k]) { h[k].removeFromParent(); h[k].material.dispose(); } }
  add(o) {
    const h = { ...o, t: 0, hit: false }, { G } = this; if (o.p) h.pos = V(...o.p);
    switch (o.k) {
      case 'fx': G.au.play(o.s, h.pos); G.fx(h.pos, 0xd0a0ff, 30); return;
      case 'shot': h.vel = V(...o.v); h.m = this.mesh('ball', o.color, .95); h.m.scale.setScalar(o.r); h.m2 = this.mesh('ball', o.color, .28); h.m2.scale.setScalar(o.r * 2.1); break;
      case 'ring': h.d ??= 0; h.m = this.mesh('ring', o.color || 0xff8060); h.m2 = this.mesh('wall', o.color || 0xff8060, .22); h.m.visible = h.m2.visible = false; break;
      case 'zone': h.m = this.mesh('edge', o.color); h.m2 = this.mesh('disc', o.color, .3); h.m3 = this.mesh('col', o.color, .55); h.m3.visible = false; for (const m of [h.m, h.m2]) m.position.copy(h.pos).setY(h.pos.y + .05); h.m.scale.setScalar(o.r); break;
      case 'beam': h.m = this.mesh('beam', o.color, .25); h.m2 = this.mesh('beam', 0xffffff, .9); h.m2.visible = false; h.tk = 0; break;
      case 'grav': G.player.gravity(o.g, o.dur); G.say('The ground forgets you. Jump far.'); G.region.liftPlatforms?.(o.dur); return;
      case 'floor': G.say('Get off the ground!'); h.tk = 0; h.m = this.mesh('disc', 0xff3060, .1); h.a = G.region.arenaOf(null); h.m.position.set(h.a.x, G.region.arenaY(null) + .07, h.a.z); h.m.scale.setScalar(h.a.r); break;
      case 'spread': h.m = this.mesh('edge', 0xffc040); h.m2 = this.mesh('disc', 0xffc040, .18); G.say(G.n > 1 ? 'Spread out!' : 'Keep moving!'); break;
      case 'soak': h.m = this.mesh('wall', 0x60d0ff, .35); h.m.position.copy(h.pos); h.m.scale.set(o.r, 2.6, o.r); h.m2 = this.mesh('disc', 0x60d0ff, .3); h.m2.position.copy(h.pos).y += .05; h.m2.scale.setScalar(o.r); if (!this.list.some(q => q.k === 'soak')) G.say(G.n > 1 ? 'Every blue circle needs someone standing in it.' : 'Stand in the blue circle.'); break;
    }
    this.list.push(h);
  }
  update(dt) {
    const { G, list } = this, P = G.player, T = G.time; for (let i = list.length - 1; i >= 0; i--) { const h = list[i]; h.t += dt; if (this.step(h, dt, G, P, T)) { this.end(h); list.splice(i, 1); } }
  }
  step(h, dt, G, P) {
    const e = h.e && G.enemies.get(h.e), foot = P.feet, dead = !P.canBeHit;
    if (h.e && (!e || e.dead) && h.k !== 'beam') return true;
    switch (h.k) {
      case 'melee': { if (e.state === 'stag' || (e.state === 'open' && e.st < .1)) return true; if (h.t < h.d) return false; if (h.snd) G.au.play('whoosh_heavy', e.pos, 3); if (dead) return true; _a.copy(P.head).sub(e.pos); const dy = _a.y; _a.y = 0; const d = _a.length() - .25; if (d < h.r && Math.abs(dy) < 4.6 * e.size + 1 && Math.cos(angDiff(e.yaw, Math.atan2(_a.x, _a.z))) > h.arc) { if (h.low && P.feet.y - e.pos.y > .45 && !P.grounded) { G.dodged(); return true; } P.hurt(h.dmg * e.dmgK, { from: e.center(_b), e, heavy: h.heavy, unb: h.unb, melee: 1 }); } return true; }
      case 'contact': if (h.t > h.dur || e.state === 'stag') return true; if (!dead && !h.hit) { let hit = false; for (let i = 0; i < e.hitW.length; i++) if (!e.hits[i][5] && Math.min(P.bodyDist(e.hitW[i]), P.bodyDist(e.hitE[i])) < h.r * .6 + e.hits[i][3] * e.size * .6) hit = true; if (hit) { h.hit = true; const r = P.hurt(h.dmg * e.dmgK, { from: e.center(_b), e, heavy: h.heavy, melee: 1 }); if (r === 'dodge') h.hit = false; return r !== 'dodge'; } } return false;
      case 'shot': {
        if (h.t > h.life || h.caught) return true; const t = h.home && G.playerById(h.tgt); if (t) { _a.copy(t.pos).setY(t.pos.y - .3).sub(h.pos).normalize(); const s = h.vel.length(); h.vel.addScaledVector(_a, h.home * dt * s).setLength(s); } h.vel.y -= (h.grav || 0) * dt; h.pos.addScaledVector(h.vel, dt); h.m.position.copy(h.pos); h.m2.position.copy(h.pos); h.m2.scale.setScalar(h.r * (2 + .3 * Math.sin(h.t * 20)));
        if (Math.random() < dt * 22) G.parts.one(h.pos, 0, .1, 0, h.color, h.r * .5, .4); if (h.pos.distanceTo(P.head) < 6) light(h.pos, h.color, 4, .8);
        if (!dead) { const b = P.bladeAt(h.pos, h.r + .13); if (b) { if (b.speed > 1.3) { G.pshot({ p: h.pos.clone(), v: G.aimAssist(h.pos, b.dir, 13), dmg: 22 + h.dmg * 1.4, r: .16, color: 0xfff0b0, life: 3, deflect: 1 }); G.au.play('parry', h.pos); b.hand.pulse(.9, 90); } else { G.au.play('block', h.pos); b.hand.pulse(.6, 60); } G.fx(h.pos, h.color, 14); G.tut('block'); return true; } if (P.bodyDist(h.pos) < h.r + .2) { const r = P.hurt(h.dmg * (G.enemies.get(h.src)?.dmgK || 1), { from: h.pos, shot: 1 }); if (r !== 'dodge') { G.fx(h.pos, h.color, 16); G.au.play('pop', h.pos); return true; } } }
        if (h.t > .15 && G.region.solid(h.pos, h.r * .5)) { G.fx(h.pos, h.color, 8); return true; } return false;
      }
      case 'ring': { const t = h.t - h.d; if (t < 0) return false; if (!h.go) { h.go = true; h.m.visible = h.m2.visible = true; G.au.play('slam', h.pos); h.pr = 0; } const R = t * h.sp; h.m.position.copy(h.pos).y += .12; h.m.scale.set(R, 3, R); h.m2.position.copy(h.pos); h.m2.scale.set(R, .5, R); const f = 1 - R / h.R; h.m.material.opacity = .9 * f + .1; h.m2.material.opacity = .3 * f; if (!dead && !h.hit) { const d = Math.hypot(P.head.x - h.pos.x, P.head.z - h.pos.z); if (d > h.pr - .25 && d < R + .15) { if (Math.abs(foot.y - h.pos.y) < .42) { if (P.hurt(h.dmg, { from: _a.set(h.pos.x, foot.y, h.pos.z), unb: 1 }) !== 'dodge') h.hit = true; } else if (foot.y > h.pos.y) { h.hit = true; G.dodged(); } } } h.pr = R; return R > h.R; }
      case 'zone': { const u = clamp(h.t / h.d, 0, 1); if (u < 1) { h.m2.scale.setScalar(Math.max(.01, h.r * u)); h.m2.material.opacity = .15 + .35 * u; return false; } const q = h.t - h.d; if (!h.go) { h.go = true; h.m3.visible = true; h.m3.position.copy(h.pos); G.au.play('zone', h.pos); G.fx(h.pos, h.color, 14, 5); } h.m3.scale.set(h.r, 3.2 * Math.min(1, q * 9), h.r); h.m3.material.opacity = .6 * (1 - q / .5); if (!h.hit && !dead && q < .22 && Math.hypot(P.head.x - h.pos.x, P.head.z - h.pos.z) < h.r && Math.abs(foot.y - h.pos.y) < 2.2) { if (P.hurt(h.dmg, { from: h.pos, unb: 1 }) !== 'dodge') h.hit = true; } return q > .5; }
      case 'beam': { if (!e || e.dead || e.state === 'open' || e.state === 'stag' || h.t > h.d + h.dur) return true; const u = clamp((h.t - h.d) / h.dur, 0, 1), y = h.y0 + h.sw * u, live = h.t > h.d; const o = e.muzzle(), gy = e.def.boss || e.def.mini ? G.region.arenaY(e) : e.pos.y - (e.def.fly || 0); const ty = gy + h.h; if (e.def.final) o.set(e.pos.x, ty, e.pos.z); const drop = Math.atan2(o.y - ty, 5); const reach = h.len; for (const m of [h.m, h.m2]) { m.position.copy(o); m.rotation.order = 'YXZ'; m.rotation.set(drop * .0, y, 0); } _a.set(Math.sin(y), 0, Math.cos(y)); // beam dips to chest height within 4m
          const dip = Math.min(1, 4 / reach); _b.copy(o).addScaledVector(_a, reach); _b.y = ty; h.m.lookAt(_b); h.m2.lookAt(_b); h.m.scale.set(live ? .22 : .05, live ? .22 : .05, reach); h.m2.visible = live; h.m2.scale.set(.08, .08, reach); h.m.material.opacity = live ? .4 : .3 + .3 * Math.sin(h.t * 25); h.tk -= dt;
          if (live && !dead && h.tk <= 0) { _c.copy(P.head).y -= .35; const d2 = segPoint2(o, _b, _c); if (d2 < .36 * .36 + .06 || (Math.abs(P.head.y - _c.y) > 0 && segPoint2(o, _b, P.head) < .09)) { h.tk = .45; const r = P.hurt(h.dmg, { from: o, beam: 1 }); if (r === 'dodge') h.tk = .1; } } return false; }
      case 'grab': if (h.t < h.d) return false; if (!dead) { _a.copy(P.head).sub(e.pos).setY(0); if (_a.length() < h.r && Math.cos(angDiff(e.yaw, Math.atan2(_a.x, _a.z))) > h.arc && !P.dodging) P.grabbed(e, h.dur, h.dmg); else if (_a.length() < h.r + 2) G.dodged(); } return true;
      case 'floor': { const live = h.t > h.d; h.m.material.opacity = live ? .5 + .1 * Math.sin(h.t * 8) : .08 + .16 * (h.t / h.d) * (Math.sin(h.t * 9) * .5 + .5); if (live && !dead) { h.tk -= dt; if (h.tk <= 0 && P.grounded && !P.onPlatform && Math.hypot(P.head.x - h.a.x, P.head.z - h.a.z) < h.a.r) { h.tk = .8; P.hurt(h.dmg, { from: V(P.head.x, foot.y - 1, P.head.z), unb: 1, nododge: 1 }); } } return h.t > h.d + h.dur; }
      case 'spread': { if (h.t < h.d - .6) { h.pos = V(P.head.x, foot.y + .06, P.head.z); h.m.position.copy(h.pos); h.m2.position.copy(h.pos); } h.m.scale.setScalar(h.r); h.m2.scale.setScalar(h.r * clamp(h.t / h.d, .01, 1)); if (h.t < h.d) return false; G.au.play('zone', h.pos); G.fx(h.pos, 0xffc040, 24, 6); if (!dead) { const near = G.targets().some(t => !t.local && t.pos.distanceTo(P.head) < h.r), own = Math.hypot(P.head.x - h.pos.x, P.head.z - h.pos.z) < h.r * .8; if (near || own) P.hurt(h.dmg * (near ? 1.3 : 1), { from: h.pos, unb: 1 }); } return true; }
      case 'soak': { const ins = G.targets().some(t => Math.hypot(t.pos.x - h.pos.x, t.pos.z - h.pos.z) < h.r); h.m.material.color.set(ins ? 0x70ffb0 : 0x60d0ff); h.m2.material.color.copy(h.m.material.color); h.m.scale.y = 2.6 * (1 - h.t / h.d) + .05; if (h.t < h.d) return false; if (ins) G.au.play('checkpoint'); else { G.au.play('thunder', h.pos); if (!dead) P.hurt(h.dmg, { from: h.pos, unb: 1, nododge: 1 }); } return true; }
    } return true;
  }
}
// Things players launch: crescents, thrown weapons, ring casts, deflected shots. Owner's headset scores the hits.
export class PlayerShots {
  constructor(G) { this.G = G; this.list = []; }
  add(o) { const h = { ...o, t: 0, seen: new Set() }; if (!o.mesh) { h.m = G1M(o); this.G.scene.add(h.m); } else { h.m = o.mesh; this.G.scene.add(h.m); } h.m.position.copy(h.p); this.list.push(h); return h; }
  clear() { for (const h of this.list) this.kill(h); this.list.length = 0; }
  kill(h) { if (!h.keepMesh) { h.m.removeFromParent(); h.m.traverse?.(c => { if (c.material && c.material.blending === THREE.AdditiveBlending) c.material.dispose(); }); } h.onEnd && h.onEnd(h); }
  update(dt) {
    const { G } = this; for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i]; h.t += dt; if (h.home) { const e = G.nearestEnemy(h.p, 14); if (e) { _a.copy(e.center(_b)).sub(h.p).normalize(); const s = h.v.length(); h.v.addScaledVector(_a, h.home * s * dt).setLength(s); } } if (h.grav) h.v.y -= h.grav * dt; h.p.addScaledVector(h.v, dt); h.m.position.copy(h.p); if (h.style === 'wave') { h.m.lookAt(_a.copy(h.p).add(h.v)); h.m.rotateZ(h.roll || 0); h.m.scale.setScalar(1 + h.t * 1.2); } else if (h.spin) { h.m.rotation.x += dt * h.spin; }
      if (h.color && Math.random() < dt * 40) G.parts.one(h.p, 0, 0, 0, h.color, .06, .35); light(h.p, h.color || 0xffffff, 5, 1);
      let end = h.t > h.life; if (!h.ghost) for (const e of G.enemies.values()) { if (e.dead || e.hidden || h.seen.has(e.id)) continue; for (let k = 0; k < e.hitW.length; k++) { const R = e.hits[k][3] * e.size + h.r; if (segPoint2(e.hitW[k], e.hitE[k], h.p) < R * R) { h.seen.add(e.id); G.strike(e, h.dmg, { dir: h.v, part: k, pos: h.p, id: h.wid, shot: 1, charged: h.charged, ab: h.ab }); h.onHit && h.onHit(e, h); if (!h.pierce) end = true; break; } } if (end) break; }
      if (!end && h.t > .06 && !h.pass && G.region.solid(h.p, .05)) { h.onLand && h.onLand(h); end = true; } if (end) { this.kill(h); this.list.splice(i, 1); }
    }
  }
}
const waveGeo = new THREE.TorusGeometry(.8, .07, 4, 18, Math.PI).translate(0, -.35, 0), ringGeo = new THREE.TorusGeometry(.12, .018, 5, 16);
function G1M(o) { const m = new THREE.Mesh(o.style === 'wave' ? waveGeo : o.style === 'ring' ? ringGeo : G1.ball, addMat(o.color, .85)); if (!o.style) m.scale.setScalar(o.r); return m; }
