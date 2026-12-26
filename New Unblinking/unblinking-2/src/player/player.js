// The player's body: arm-swing locomotion, surface pushing, jumping, dashing, holsters, health.
import * as THREE from 'three';
import { V, clamp, damp, segPoint2, rand, angDiff, lerp } from '../core/util.js';
import { HeldWeapon, ability } from './weapon.js';
import { handMesh, itemMesh, scabbard, mini } from '../game/models.js';
import { WEAPONS, ITEMS, isWeapon, HOLS, LOOKS, defOf } from '../game/items.js';
import { addMat } from '../core/gfx.js';
import { TUNE } from '../combat/bestiary.js';
import { updateLeap, stormColor } from './storm.js';
const _a = V(), _b = V(), _c = V(), UP = V(0, 1, 0), con = { n: V(), d: 0 };
export class Player {
  constructor(G) {
    this.G = G; this.pos = V(); this.yaw = 0; this.yawQ = new THREE.Quaternion(); this.vel = V(); this.head = V(0, 1.65, 0); this.feet = V(); this.chest = V(); this.fwd = V(0, 0, -1); this.fwd3 = V(0, 0, -1); this.right = V(1, 0, 0); this.grounded = true; this.env = [0, 0]; this.speed = 0; this.dashT = 0; this.dashCd = 0; this.dashDir = V(); this.inv = 0; this.hp = 100; this.dead = false; this.barrier = 0; this.ward = 0; this.gravK = 1; this.gravT = 0; this.root = null; this.lastSafe = V(); this.anch = [null, null]; this.air2 = false; this.coyote = 0; this.stepD = 0; this.jl = [0, 0]; this.returning = []; this.abCd = 0; this.bodyYaw = 0; this.tall = 1.65; this.snapReady = true; this.hurtT = 0; this.combat = 0; this.parryT = [9, 9]; this.mana = 100; this.arm = [0, 0]; this.leap = null;
    this.rig = new THREE.Group(); G.scene.add(this.rig); this.hm = []; for (const h of G.input.hands) { const m = handMesh(h.side, LOOKS[0]); G.scene.add(m); this.hm.push(m); }
    this.belt = new THREE.Group(); G.scene.add(this.belt); this.holG = {}; const at = { hip: [-.2, -.02, .02], hip2: [.21, 0, .02], back: [.12, .52, .2], b1: [-.1, .02, -.17], b2: [.1, .02, -.17] }; for (const k of HOLS) { const g = new THREE.Group(); g.position.set(...at[k]); this.belt.add(g); this.holG[k] = g; } this.scab = scabbard(); this.scab.scale.set(1, 1.05, 1); this.belt.add(this.scab); this.barrierM = new THREE.Mesh(new THREE.TorusGeometry(.75, .02, 5, 40), addMat(0xffb45c, .8)); this.barrierM.visible = false; G.scene.add(this.barrierM); this.nearHol = [null, null];
  }
  get maxHp() { return 100 + this.G.save.hpUp; } get canAct() { return !this.dead && this.G.playing; } get canBeHit() { return !this.dead && this.G.playing && this.G.time > this.safeUntil; } get dodging() { return this.dashT > 0 || this.inv > 0; }
  safeUntil = 0;
  place(p, yaw = 0) { const h = this.G.input.head; this.yaw = yaw - new THREE.Euler().setFromQuaternion(this.G.input.headQ, 'YXZ').y; this.yawQ.setFromAxisAngle(UP, this.yaw); _a.set(h.x, 0, h.z).applyQuaternion(this.yawQ); this.pos.set(p.x - _a.x, p.y, p.z - _a.z); this.vel.set(0, 0, 0); this.lastSafe.copy(p); this.safeUntil = this.G.time + 1.5; this.root = null; this.anch = [null, null]; this.frames(); for (const h of this.G.input.hands) if (h.item?.trail) h.item.first = true; }
  frames() { const I = this.G.input; this.yawQ.setFromAxisAngle(UP, this.yaw); const w = (o, p) => o.copy(p).applyQuaternion(this.yawQ).add(this.pos); w(this.head, I.head); this.feet.set(this.head.x, this.pos.y, this.head.z); this.chest.copy(this.head); this.chest.y -= .38; this.fwd3.set(0, 0, -1).applyQuaternion(I.headQ).applyQuaternion(this.yawQ); this.fwd.copy(this.fwd3).setY(0); if (this.fwd.lengthSq() < .03) this.fwd.set(0, this.fwd3.y < 0 ? 1 : -1, 0).applyQuaternion(I.headQ).applyQuaternion(this.yawQ).setY(0); this.fwd.normalize(); this.right.set(-this.fwd.z, 0, this.fwd.x); for (const h of I.hands) { w(h.pos, h.lp); h.quat.copy(this.yawQ).multiply(h.lq); w(h.rayO, h.rl); h.rayD.set(0, 0, -1).applyQuaternion(h.rq).applyQuaternion(this.yawQ); } }
  gravity(g, t) { this.gravK = g; this.gravT = t; }
  dash(dir, k = 1) { this.dashDir.copy(dir).setY(0).normalize(); this.dashT = .2 * k; this.dashK = 1; this.G.au.play('dash'); this.G.tut('dash'); this.didDash = this.G.time; }
  update(dt) {
    const { G } = this, I = G.input, S = G.settings, R = G.region; this.dashCd -= dt; this.inv -= dt; this.abCd -= dt; this.barrier -= dt; this.ward -= dt; this.hurtT -= dt; this.combat -= dt; if (this.gravT > 0 && (this.gravT -= dt) <= 0) this.gravK = 1; for (let i = 0; i < 2; i++) this.parryT[i] += dt;
    // turning
    const tx = I.R.sx; if (S.turn === 'snap') { if (Math.abs(tx) > .7 && this.snapReady) { this.snapReady = false; this.turnBy(-Math.sign(tx) * S.snap * Math.PI / 180); } if (Math.abs(tx) < .4) this.snapReady = true; } else if (Math.abs(tx) > .15) this.turnBy(-tx * dt * 2);
    this.frames(); if (!G.playing || this.dead) { this.vel.set(0, 0, 0); this.visuals(dt); return; }
    const old = _c.copy(this.pos).clone();
    // --- 1. surfaces: an empty or gripping fist that presses into the world pushes you off it
    let touch = 0; const push = V(); if (!this.root) for (let i = 0; i < 2; i++) { const h = I.hands[i]; if (!h.tracked || !I.xr && !I.fixed) { this.anch[i] = null; continue; } const hit = R.probe(h.pos, .075, con), climb = h.grip > .5 && !h.item; if (this.anch[i]) { if (!hit && !(climb && this.anch[i].climb)) { this.anch[i] = null; continue; } } else if (hit && (!h.item || h.item.def?.worn) || (hit && climb)) { this.anch[i] = { p: h.pos.clone(), climb: climb && con.d > -.02 }; h.pulse(.4, 25); G.au.play('pat', h.pos); } else continue; if (this.anch[i].climb && !climb) this.anch[i].climb = false; _a.copy(this.anch[i].p).sub(h.pos); if (!this.anch[i].climb && hit) { const out = _a.dot(con.n); if (out < 0) { /* pulling away: let go */ _a.addScaledVector(con.n, -out); } } if (_a.lengthSq() > .25) { this.anch[i] = null; continue; } push.add(_a); touch++; }
    if (touch) { push.divideScalar(touch); this.pos.add(push); const v = push.clone().divideScalar(Math.max(dt, .005)).clampLength(0, 8.5); this.vel.lerp(v, Math.min(1, dt * 22)); }
    // --- 2. swinging arms through the air: hands sweeping down and back, relative to the head, drive you forward
    const fl = _b.copy(this.fwd).applyQuaternion(this.yawQ.clone().invert()), drive = [0, 0]; const down = [0, 0];
    for (let i = 0; i < 2; i++) { const h = I.hands[i]; const rx = h.lv.x - I.headV.x, ry = h.lv.y - I.headV.y, rz = h.lv.z - I.headV.z, sp = Math.hypot(rx, ry, rz); const low = h.lp.y < I.head.y - .22; let d = low && sp > .55 ? Math.max(0, -(rx * fl.x + rz * fl.z)) + Math.max(0, -ry) * .45 : 0; this.arm[i] = Math.max(d, this.arm[i] - dt * 4); drive[i] = d; down[i] = low && ry < -1.25 && Math.abs(ry) > Math.hypot(rx, rz) * 1.1 ? -ry : 0; if (down[i]) this.jl[i] = G.time; }
    // a weapon in hand never slows a run: both arms pumping is running, one arm alone is a swing. Face to face with something, arms are for fighting.
    const run = Math.min(this.arm[0], this.arm[1]) > .5, close = !!G.nearestEnemy(this.feet, this.combat > 0 ? 3.4 : 2.4); for (let i = 0; i < 2; i++) { const it = I.hands[i].item; if (it?.def?.dmg) drive[i] *= close ? (run ? .4 : .1) : run ? 1 : .35; }
    this.rest = Math.max(drive[0], drive[1]) > .5 ? 0 : (this.rest || 0) + dt; // arms still for a moment: stop, don't slide
    const s = Math.min(6, Math.max(drive[0], drive[1]) * .8 + Math.min(drive[0], drive[1]) * .5); this.env[0] = s > this.env[0] ? damp(this.env[0], s, 13, dt) : damp(this.env[0], s, this.rest > .2 ? 11 : 3.4, dt); let wish = this.env[0] * 2.8 * S.armGain; if (wish < .35) wish = 0; const top = (9.2 + (G.save.abil.stride ? 1.3 : 0)) * (R.wade?.(this.feet) ? .72 : 1); wish = Math.min(wish, top);
    if (wish > 1.4) G.tut('move'); let wx = this.fwd.x * wish, wz = this.fwd.z * wish; if (S.dir === 'hands' && (I.xr || I.fixed)) { _a.set(0, 0, 0); for (const h of I.hands) _a.add(_b.set(0, 0, -1).applyQuaternion(h.rq).applyQuaternion(this.yawQ)); _a.setY(0).normalize(); if (_a.lengthSq() > .5) { wx = _a.x * wish; wz = _a.z * wish; } }
    // optional thumbstick / WASD
    const mx = I.xr ? (S.stick ? I.L.sx : 0) : I.move.x, my = I.xr ? (S.stick ? -I.L.sy : 0) : I.move.y; if (Math.hypot(mx, my) > .15) { const q = Math.min(1, Math.hypot(mx, my)) * (I.xr ? 3.6 : 5) * (R.wade?.(this.feet) ? .72 : 1), l = Math.hypot(mx, my); wx += (this.right.x * mx + this.fwd.x * my) / l * q; wz += (this.right.z * mx + this.fwd.z * my) / l * q; if (!I.xr) G.tut('move'); }
    if (this.root) { wx = wz = 0; }
    if (!touch) { const k = this.grounded ? 11 : 2.4; if (this.grounded || wx || wz) { this.vel.x = damp(this.vel.x, wx, k, dt); this.vel.z = damp(this.vel.z, wz, k, dt); } }
    // --- 3. both hands pushing down together: jump
    const both = this.jl[0] > 0 && this.jl[1] > 0 && Math.abs(this.jl[0] - this.jl[1]) < .1 && G.time - Math.max(...this.jl) < .06; const bal = Math.min(down[0], down[1]), wantJump = both && bal > 1.25 || (!I.xr && I.hit('Space')); this.coyote = this.grounded ? .14 : this.coyote - dt;
    if (wantJump && !this.root && !(this.jumpCd > 0)) { const p = I.xr || I.fixed ? clamp(3.1 + bal * .85, 4, 6.4) : 5.2; if (this.coyote > 0) this.jump(p); else if (G.save.abil.breath && !this.air2) { this.air2 = true; this.jump(p * .95); G.parts.burst(this.feet, 0xc0a0ff, 18, 3); } } this.jumpCd = (this.jumpCd || 0) - dt;
    // --- 4. dash
    if ((I.R.aDown || I.L.aDown) && this.dashCd <= 0 && !this.root) { this.dashCd = 1; const l = Math.hypot(I.L.sx, I.L.sy); this.dash(l > .5 ? _a.copy(this.fwd).multiplyScalar(-I.L.sy).addScaledVector(this.right, I.L.sx) : !I.xr && (I.move.x || I.move.y) ? _a.copy(this.fwd).multiplyScalar(I.move.y).addScaledVector(this.right, I.move.x) : this.fwd); this.inv = Math.max(this.inv, .34); if (G.save.abil.riposte) G.shock(this.feet, 1.8, 18, 0xffe0a0, null); }
    if (this.dashT > 0) { this.dashT -= dt; const v = G.save.abil.stride ? 14.5 : 12.5; this.vel.x = this.dashDir.x * v; this.vel.z = this.dashDir.z * v; this.vel.y = Math.max(this.vel.y, this.grounded ? 0 : .3); if (this.dashT <= 0) { this.vel.x *= .35; this.vel.z *= .35; } }
    // gravity & integration
    if (!touch) { this.vel.y -= 11.5 * this.gravK * dt; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y += this.vel.y * dt; }
    this.collide(dt, old, R, touch); this.frames(); updateLeap(this, dt);
    this.speed = Math.hypot(this.pos.x - old.x, this.pos.z - old.z) / Math.max(dt, .001); if (this.grounded) { this.stepD += this.speed * dt; if (this.stepD > 1.5) { this.stepD = 0; G.au.play(R.wade?.(this.feet) ? 'splash' : 'step'); } }
    for (const h of I.hands) this.handLogic(h, dt); this.deskKeys(I); this.returns(dt); if (this.root) this.rooted(dt);
    if (this.barrier > 0) { for (const e of G.enemies.values()) if (!e.dead && e.pos.distanceTo(this.feet) < 2 + e.def.r && !((e.cool.bar || 0) > 0)) { e.cool.bar = .5; G.strike(e, 22, { ab: 1, dir: _a.copy(e.pos).sub(this.feet), part: 0, pos: e.center(), id: 'rings' }); } }
    this.visuals(dt);
  }
  turnBy(a) { _a.copy(this.G.input.head).setY(0); _b.copy(_a).applyQuaternion(this.yawQ); this.yaw += a; this.yawQ.setFromAxisAngle(UP, this.yaw); _a.applyQuaternion(this.yawQ); this.pos.x += _b.x - _a.x; this.pos.z += _b.z - _a.z; for (const h of this.G.input.hands) if (h.item?.trail) h.item.first = true; }
  jump(v) { this.vel.y = v; this.grounded = false; this.coyote = 0; this.jumpCd = .32; this.jl = [0, 0]; this.pos.y += .02; this.G.au.play('jump'); this.G.tut('jump'); }
  collide(dt, old, R, touch) {
    const h = this.G.input.head; _a.set(h.x, 0, h.z).applyQuaternion(this.yawQ); const p = _b.set(this.pos.x + _a.x, this.pos.y, this.pos.z + _a.z), ox = old.x + _a.x, oz = old.z + _a.z; const g0 = R.ground(ox, oz, old.y + .4);
    // refuse to walk up walls of terrain; slide instead
    const step = .32 + Math.hypot(p.x - ox, p.z - oz) * 1.5; if (!touch && R.height(p.x, p.z) > p.y + step) { if (R.height(p.x, oz) <= p.y + step) p.z = oz; else if (R.height(ox, p.z) <= p.y + step) p.x = ox; else { p.x = ox; p.z = oz; } }
    // creatures stop you, but never shove you: only the part of a step that goes further into them is refused
    if (this.dashT <= 0) for (const e of this.G.enemies.values()) { if (e.dead || e.hidden || e.def.fly || e.def.final || e.state === 'hide') continue; const m = Math.min(1.6, e.def.r * e.size * .9) + .22, dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz) || .01, d0 = Math.hypot(ox - e.pos.x, oz - e.pos.z); if (d < m && d < d0 && Math.abs(p.y - e.pos.y) < 2) { const k = Math.min(m, d0) / d; p.x = e.pos.x + dx * k; p.z = e.pos.z + dz * k; } }
    R.collide(p, .24, .45, 1.45); if (this.dashT <= 0 || !R.veilAt?.(p)) R.veil?.(p, ox, oz); R.clampPlayer(p);
    const g = R.ground(p.x, p.z, p.y + .42); const was = this.grounded; if (p.y <= g + .02 && this.vel.y <= .05) { if (!was && this.vel.y < -3) { this.G.au.play('land'); } p.y = Math.abs(g - p.y) < .5 && was ? damp(p.y, g, 22, dt) : g; if (p.y < g) p.y = Math.max(p.y, g - .06); this.vel.y = 0; this.grounded = true; this.air2 = false; } else if (was && !touch && this.vel.y <= 0 && p.y - g < .38) { p.y = damp(p.y, g, 18, dt); this.vel.y = 0; this.grounded = true; } else this.grounded = false; if (p.y < g - .06) p.y = g;
    this.onPlatform = this.grounded && R.isPlatform(p.x, p.z, p.y); if (this.grounded) { const mv = R.carry?.(p, dt); if (mv) p.add(mv); if (R.height(p.x, p.z) > -90 || this.onPlatform) { this.safeT = (this.safeT || 0) + dt; if (this.safeT > .6 && !R.moving?.(p)) { this.safeT = 0; this.lastSafe.copy(p); } } }
    if (p.y < R.killY) { this.hurt(12, { unb: 1, nododge: 1, from: p }); this.G.au.play('portal'); this.G.fade(.5); p.copy(this.lastSafe); p.y += .1; this.vel.set(0, 0, 0); }
    this.pos.set(p.x - _a.x, p.y, p.z - _a.z);
  }
  // ---- hands, holsters, items
  handLogic(h, dt) {
    const { G } = this, S = G.settings; if (h.uiHot && h.trigDown) return;
    if (h.item) { h.item.update(dt); }
    this.nearHol[h.side < 0 ? 0 : 1] = this.findHol(h);
    if (h.gripDown) this.gripDown(h); else if (h.gripUp) this.gripUp(h);
    if (h.trigDown && !h.uiHot) { if (h.item && !h.item.trail) this.useItem(h); else if (!h.item) G.region.interact(h) || G.talk?.(h); }
    if (h.item && !h.item.trail) { const d = h.item.entry && ITEMS[h.item.entry.id]; if (d?.heal && h.pos.distanceTo(_a.copy(this.head).addScaledVector(this.fwd3, .06).setY(this.head.y - .09)) < .13) this.useItem(h); if (d?.key) G.region.tryKey(h); }
    if (h.bDown && h === G.input.R || (G.input.keys._KeyR && G.input.hit('KeyR') && h === G.input.R)) this.special();
  }
  weapons() { return this.G.input.hands.map(h => h.item).filter(i => i && i.trail); }
  special() { const w = this.weapons().find(w => !w.twin); if (!w || this.abCd > 0) return; this.abCd = .45; ability(this.G, w); }
  // ---- mana: spent by powers, won back with plain steel
  spend(n) { if (this.mana < n) { this.G.au.play('deny'); this.G.hint(`Not enough mana (${n}). Kill with plain strikes to win it back.`, 2.5); return false; } this.mana -= n; return true; }
  gain(n) { const b = this.mana; this.mana = Math.min(100, b + n); if (n >= 8 && this.mana > b) { this.G.au.play('mana'); for (let i = 0; i < 8; i++) this.G.parts.one(this.G.input.L.pos, rand(-.3, .3), rand(.2, .9), rand(-.3, .3), 0x5aa8ff, .045, .7); } }
  findHol(h) { let b = null, bd = .2; for (const k of HOLS) { this.holG[k].getWorldPosition(_a); if (k === 'hip') _a.y += .05; const d = _a.distanceTo(h.pos); if (d < bd + (k === 'back' ? .08 : 0)) { bd = d; b = k; } } return b; }
  gripDown(h) {
    const { G } = this, sv = G.save; if (!G.pack.open && h.item?.rings?.grip()) return;
    if (h.item && !h.item.twin) { const slot = it.def?.own ? -1 : G.pack.hover(h); if (slot >= 0) return this.toSlot(h, slot); const k = !it.def?.own && this.nearHol[h.side < 0 ? 0 : 1]; if (k) return this.toHol(h, k); if (G.settings.stickyGrip && !h.item.def?.worn) return this.letGo(h); return; }
    const slot = G.pack.hover(h); if (slot >= 0 && sv.inv[slot]) { const it = sv.inv[slot]; const one = { ...it, n: 1 }; if ((it.n || 1) > 1) it.n--; else sv.inv[slot] = null; G.pack.dirty = true; G.tut('pack'); return this.give(h, one); }
    const k = this.nearHol[h.side < 0 ? 0 : 1]; if (k && sv.hol[k]) { const it = sv.hol[k], one = { ...it, n: 1 }; if ((it.n || 1) > 1) it.n--; else sv.hol[k] = null; this.refreshBelt(); return this.give(h, one); }
    if (this.returning.length) { const r = this.returning[0]; r.to = h; return; } if (G.region.grab(h)) return; G.region.interact(h);
  }
  gripUp(h) { const it = h.item; if (!it) { return; } if (it.twin || it.def?.worn || this.G.settings.stickyGrip) return; this.letGo(h); }
  letGo(h) {
    const { G } = this, it = h.item; const slot = G.pack.hover(h); if (slot >= 0) return this.toSlot(h, slot); const k = this.nearHol[h.side < 0 ? 0 : 1]; if (k) return this.toHol(h, k); const d = defOf(it.entry), sp = h.lv.length();
    if (d.throwable && sp > 1.9) return this.throwIt(h, d); if (it.def?.own) { G.parts.burst(h.pos, 0xff2a4a, 50, 3, .06, 1, 0); this.drop(h); return; } if (it.trail && it.def.light) { this.drop(h); return this.returning.push({ entry: it.entry, p: h.pos.clone(), t: 0, mesh: itemMesh(it.entry.id), light: 1 }); }
    const e = it.entry; this.drop(h); this.returning.push({ entry: e, p: h.pos.clone(), v: h.lv.clone().applyQuaternion(this.yawQ), t: 0, mesh: itemMesh(e.id, G.save.weapons[e.id]?.lv) });
  }
  throwIt(h, d) {
    const { G } = this, it = h.item, e = it.entry, dmg = it.trail ? it.dmg() * 1.5 : 0; const v = G.aimAssist(h.pos, h.lv.clone().applyQuaternion(this.yawQ).lerp(this.fwd3.clone().multiplyScalar(h.lv.length()), .25).normalize(), it.trail ? 19 : 11); this.drop(h); const mesh = itemMesh(e.id, G.save.weapons[e.id]?.lv); mesh.quaternion.copy(h.quat); G.au.play('whoosh_heavy', h.pos, 6);
    if (it.trail) { const back = s => { if (s.done) return; s.done = true; this.returning.push({ entry: e, p: s.p.clone(), t: 0, mesh, fast: 1 }); }; G.pshot({ p: h.pos.clone(), v, dmg, r: .32, color: d.color, life: .95, pierce: true, spin: e.id === 'hammer' ? 20 : 0, mesh, wid: e.id, charged: 1, onEnd: back, onHit: en => { const lv = G.save.weapons.hammer?.lv || 0; if (e.id === 'hammer' && lv > 1) { G.bolt(en.center(), stormColor(lv)); G.au.play('thunder', en.pos); } } }); if (e.id !== 'hammer') mesh.quaternion.setFromUnitVectors(UP, v.clone().normalize()); }
    else G.pshot({ p: h.pos.clone(), v, dmg: 0, r: .1, color: 0xfff2a0, life: 4, grav: 9, spin: 9, mesh, ghost: true, onEnd: s => { G.bomb(s.p); }, });
  }
  give(h, entry) {
    const { G } = this; if (h.item) this.drop(h); if (isWeapon(entry)) { h.item = new HeldWeapon(G, entry, h); const o = h.side < 0 ? G.input.R : G.input.L; if (h.item.def.pair && !o.item) { o.item = new HeldWeapon(G, entry, o, true); h.item.pairOf = o.item; } G.au.play('draw', h.pos); G.tut('draw'); } else { const m = itemMesh(entry.id); G.scene.add(m); h.item = { entry, def: ITEMS[entry.id], update: () => { m.position.copy(h.pos); m.quaternion.copy(h.quat); }, dispose: () => m.removeFromParent() }; G.au.play('grab', h.pos); } h.pulse(.5, 40); G.net?.equip();
  }
  drop(h) { const it = h.item; if (!it) return; if (it.pairOf) { it.pairOf.hand.item = null; it.pairOf.dispose(); } it.dispose(); h.item = null; this.G.net?.equip(); }
  toHol(h, k) { const { G } = this, e = h.item.entry, sv = G.save; if (h.item.def?.light) { G.hint('It will not be sheathed. It is waiting.', 2); return; } const cur = sv.hol[k]; const belt = k === 'b1' || k === 'b2'; if (belt === isWeapon(e)) { const alt = this.homeFor(e); if (alt) { this.drop(h); this.store(e); G.au.play('stow', h.pos); } return; } if (cur && cur.id === e.id && !isWeapon(e)) cur.n = (cur.n || 1) + 1; else if (cur) { this.drop(h); sv.hol[k] = e; this.store(cur); this.refreshBelt(); G.au.play('sheathe', h.pos); return; } else sv.hol[k] = e; this.drop(h); this.refreshBelt(); G.au.play(isWeapon(e) ? 'sheathe' : 'stow', h.pos); h.pulse(.6, 60); if (isWeapon(e)) G.tut('sheathe'); }
  toSlot(h, i) { const { G } = this, e = h.item.entry, sv = G.save; if (h.item.def?.light) return; const cur = sv.inv[i]; this.drop(h); if (!cur) sv.inv[i] = e; else if (cur.id === e.id && !isWeapon(e)) cur.n = (cur.n || 1) + 1; else { sv.inv[i] = e; this.give(h, cur); } G.pack.dirty = true; G.au.play('stow', h.pos); h.pulse(.5, 40); G.tut('stow'); }
  homeFor(e) { const s = this.G.save, d = WEAPONS[e.id]; if (d) { for (const k of [d.hol || 'hip', 'hip', 'back', 'hip2']) if (!s.hol[k]) return k; } else if (ITEMS[e.id]?.heal || e.id === 'bomb') { for (const k of ['b1', 'b2']) if (!s.hol[k] || s.hol[k].id === e.id) return k; } return null; }
  // puts anything somewhere safe. Items are never lost.
  store(e, n = e.n || 1) { const s = this.G.save, one = { id: e.id, ...(isWeapon(e) ? {} : { n }) }; const mx = ITEMS[e.id]?.max || 1; if (!isWeapon(e)) { const st = s.inv.find(x => x && x.id === e.id && (x.n || 1) + n <= mx); if (st) { st.n = (st.n || 1) + n; this.G.pack.dirty = true; return true; } } const k = this.homeFor(e); if (k) { const c = s.hol[k]; if (c && !isWeapon(e)) c.n = (c.n || 1) + n; else s.hol[k] = one; this.refreshBelt(); return true; } const i = s.inv.indexOf(null); if (i < 0) { if (isWeapon(e)) { s.inv.push(one); this.G.pack.dirty = true; return true; } return false; } s.inv[i] = one; this.G.pack.dirty = true; return true; }
  // everything currently in hand or flying home, written back into a copy for saving
  heldEntries() { const r = this.returning.map(x => x.entry); for (const h of this.G.input.hands) if (h.item && !h.item.twin) r.push(h.item.entry); for (const p of this.G.pshots.list) if (p.wid && p.onEnd && !p.done && p.mesh) r.push({ id: p.wid }); return r.filter(e => e.id !== 'light' && e.id !== 'judge'); }
  stowAll() { for (const h of this.G.input.hands) if (h.item && !h.item.twin) { const e = h.item.entry; this.drop(h); if (e.id !== 'light' && e.id !== 'judge') this.store(e); } for (const r of this.returning) { r.mesh.removeFromParent(); if (r.entry.id !== 'light') this.store(r.entry); } this.returning.length = 0; }
  returns(dt) { const { G } = this; for (let i = this.returning.length - 1; i >= 0; i--) { const r = this.returning[i]; if (!r.on) { r.on = true; G.scene.add(r.mesh); } r.t += dt; const wait = r.fast ? .15 : .9; if (r.to && (r.to.grip > .4) && !r.to.item) { const d = _a.copy(r.to.pos).sub(r.p), l = d.length(); r.p.addScaledVector(d, Math.min(1, 20 * dt / Math.max(l, .01))); if (l < .22) { r.mesh.removeFromParent(); this.returning.splice(i, 1); this.give(r.to, r.entry); continue; } } else if (r.t > wait) { r.to = null; _a.copy(this.chest); _a.y -= .3; const l = _a.sub(r.p).length(); r.p.addScaledVector(_a, Math.min(1, 11 * dt / Math.max(l, .01))); if (l < .25) { r.mesh.removeFromParent(); this.returning.splice(i, 1); if (!r.light) { if (!this.store(r.entry)) G.region.dropItem(r.p, r.entry); G.au.play('stow', this.chest); } else G.lightHome = true; continue; } } else if (r.v) { r.v.y -= 9 * dt; r.p.addScaledVector(r.v, dt); const g = G.region.ground(r.p.x, r.p.z, r.p.y + .5) + .08; if (r.p.y < g) { r.p.y = g; r.v.set(0, 0, 0); } } r.mesh.position.copy(r.p); if (r.fast) r.mesh.rotation.x += dt * 18; } }
  useItem(h) {
    const { G } = this, it = h.item, id = it.entry.id, d = ITEMS[id]; let ok = false; if (d.heal) { if (this.hp >= this.maxHp) { if (!(it.nag > G.time)) { it.nag = G.time + 2; G.hint('You are whole already.', 1.5); } return; } this.heal(d.heal); ok = true; G.tut('heal'); } else if (id === 'ward') { this.ward = 15; G.au.play('shield'); ok = true; } else if (id === 'heart') { G.save.hpUp += 10; this.hp += 10; G.au.play('heal'); G.toast('Health +10'); ok = true; G.autosave('heart'); } if (ok) { G.parts.burst(h.pos, d.color, 20, 2, .05, .8, 0); this.drop(h); }
  }
  heal(n, quiet) { if (this.dead) return; const b = this.hp; this.hp = Math.min(this.maxHp, this.hp + n); if (!quiet && this.hp > b) this.G.au.play('heal'); }
  deskKeys(I) {
    if (I.xr || I.fixed) return; const { G } = this, s = G.save, R = I.R; const eq = k => { if (R.item) { const e = R.item.entry; if (e.id === 'light') return; if (e.id === 'judge') { this.drop(R); return; } this.drop(R); this.store(e); if (!k) return; } if (k && s.hol[k]) { const e = s.hol[k]; s.hol[k] = null; this.refreshBelt(); this.give(R, e); } };
    if (I.hit('KeyF')) { if (R.item) { eq(null); G.tut('sheathe'); } else eq(['hip', 'back', 'hip2'].find(k => s.hol[k])); } if (I.hit('Digit1')) eq('hip'); if (I.hit('Digit2')) eq('back'); if (I.hit('Digit3')) eq('hip2'); if (I.hit('KeyE')) { if (this.returning.length) this.returning[0].to = R, R.grip = 1; G.region.interact({ pos: this.chest.clone().addScaledVector(this.fwd, .8), desk: 1, side: 1, pulse() { }, item: null }) || G.talk?.(); }
    if (I.hit('KeyH')) { const k = ['b1', 'b2'].find(k => ITEMS[s.hol[k]?.id]?.heal); let e = k && s.hol[k]; if (!e) { e = s.inv.find(x => x && ITEMS[x.id]?.heal); } if (e && this.hp < this.maxHp) { this.heal(ITEMS[e.id].heal); if ((e.n || 1) > 1) e.n--; else if (k) s.hol[k] = null; else s.inv[s.inv.indexOf(e)] = null; this.refreshBelt(); G.pack.dirty = true; G.tut('heal'); } }
  }
  // ---- being hit
  bodyDist(p) { _a.copy(this.head); _a.y -= .1; _b.copy(this.feet); _b.y += .5; return Math.sqrt(segPoint2(_a, _b, p)); }
  bladeAt(p, r) { if (this.barrier > 0 && p.distanceTo(this.chest) < 1.1) return { speed: 2, dir: _c.copy(p).sub(this.chest).normalize().clone(), hand: this.G.input.R }; for (const w of this.weapons()) if (Math.sqrt(segPoint2(w.base, w.tip, p)) < r + w.def.r) return { speed: w.speed, dir: w.speed > 1.3 ? w.dir.clone().lerp(this.fwd3, .5).normalize() : this.fwd3.clone(), hand: w.hand }; return null; }
  // a weapon blocks when it is between you and the blow, held across its path
  blocking(from) {
    if (this.barrier > 0) return { parry: false, hand: this.G.input.R }; _a.copy(from).sub(this.chest); _a.y *= .4; _a.normalize(); for (const w of this.weapons()) { _b.lerpVectors(w.base, w.tip, .5).sub(this.chest); const ahead = _b.dot(_a); if (ahead < .12 || ahead > 1.5) continue; const lat = Math.sqrt(Math.max(0, _b.lengthSq() - ahead * ahead)); if (lat > (w.def.whip ? 1 : .66)) continue; _c.copy(w.tip).sub(w.base).normalize(); if (!w.def.fist && Math.abs(_c.dot(_a)) > .8) continue; const i = w.hand.side < 0 ? 0 : 1; return { parry: this.parryT[i] < .28 || (w.speed > 1.2 && w.speed < 7), hand: w.hand, w }; } return null;
  }
  hurt(dmg, o = {}) {
    const { G } = this; if (this.dead || !this.canBeHit) return 'none'; if (!o.nododge && this.dodging) { G.dodged(); return 'dodge'; } if (this.hurtT > 0 && !o.beam) return 'none';
    const b = !o.unb && o.from && this.blocking(o.from); if (b) { const p = b.parry && !o.beam; G.au.play(p ? 'parry' : 'block', b.hand.pos); b.hand.pulse(1, p ? 160 : 100); G.parts.burst(b.w ? b.w.tip : b.hand.pos, 0xffe0a0, p ? 26 : 12, 4); G.tut('block'); if (o.e && o.melee) G.guarded(o.e, p); if (p) { G.tut('parry'); if (o.e) G.parry(o.e); this.combat = 4; return 'parry'; } if (!o.heavy) { this.combat = 4; return 'block'; } dmg *= .35; }
    dmg *= (this.ward > 0 ? .5 : 1) * (o.nododge ? 1 : TUNE.dmg); dmg *= G.tutK(); this.hp -= dmg; this.hurtT = .45; this.combat = 6; this.redT = .5; G.au.play('hurt'); for (const h of G.input.hands) h.pulse(.8, 90); if (this.hp <= 0) { this.hp = 0; G.playerDown(); } return 'hit';
  }
  grabbed(e, dur, dmg) { if (this.root || this.dead) return; this.root = { e, t: dur, tick: .3, dmg, n: 3 }; this.G.hint('It has you. Swing free!', 2.5); this.G.au.play('squelch', this.chest); }
  rooted(dt) { const r = this.root; r.t -= dt; r.tick -= dt; if (r.tick <= 0) { r.tick = .7; this.hurtT = 0; this.hurt(r.dmg, { unb: 1, nododge: 1, from: r.e.pos }); } for (const h of this.G.input.hands) { const s = h.lv.length(); if (s > 2.4 && !(h.rc > this.G.time)) { h.rc = this.G.time + .3; r.n--; h.pulse(.9, 60); this.G.au.play('hit', h.pos, 1); } } if (r.t <= 0 || r.n <= 0 || r.e.dead || r.e.state === 'stag' || r.e.state === 'open') { this.root = null; this.G.parts.burst(this.chest, 0x80c0a0, 20, 4); } }
  // ---- visuals
  refreshBelt() { for (const k of HOLS) { const g = this.holG[k]; g.clear(); const it = this.G.save.hol[k]; if (!it) continue; const m = isWeapon(it) ? itemMesh(it.id, this.G.save.weapons[it.id]?.lv) : mini(it.id, .1); if (isWeapon(it)) { if (k === 'back') { m.rotation.set(.2, 0, Math.PI - .5); m.position.y = -.02; } else m.rotation.set(Math.PI - .25, 0, 0); } g.add(m); } this.scab.visible = true; }
  setLook(l) { this.hm.forEach((m, i) => { m.removeFromParent(); this.hm[i] = handMesh(i ? 1 : -1, l); this.G.scene.add(this.hm[i]); }); }
  visuals(dt) {
    const { G } = this, I = G.input; I.hands.forEach((h, i) => { const m = this.hm[i]; m.visible = h.tracked && !this.dead; m.position.copy(h.pos); if (this.anch[i] && !this.anch[i].climb) m.position.lerp(this.anch[i].p, .8); m.quaternion.copy(h.quat); const f = !!h.item || h.grip > .4; m.fist.visible = f; m.open.visible = !f; const b = this.blocking(_c.copy(this.chest).add(this.fwd)); if (b?.hand === h) this.parryT[i] += 0; else this.parryT[i] = 0; });
    const y = Math.atan2(-this.fwd.x, -this.fwd.z), k = Math.abs(angDiff(this.bodyYaw, y)); if (k > .5 || this.speed > 1) this.bodyYaw += angDiff(this.bodyYaw, y) * Math.min(1, dt * 7); this.tall = Math.max(this.tall * .9999, I.head.y); const bh = Math.max(.55, I.head.y * .57 - .02); this.belt.position.set(this.head.x, this.pos.y + bh, this.head.z).addScaledVector(this.fwd, -.02); this.belt.rotation.y = this.bodyYaw; const L = G.settings.lefty ? 1 : -1; this.holG.hip.position.x = L * .2; this.holG.hip2.position.x = -L * .21; this.holG.back.position.x = -L * .14; this.scab.position.set(L * .2, -.02, .02); this.scab.rotation.set(Math.PI - .25, 0, 0); this.belt.visible = !this.dead && (I.xr || I.fixed || I.mouse.pitch < -.5); this.belt.updateMatrixWorld(true);
    const B = this.barrierM; B.visible = this.barrier > 0; if (B.visible) { B.position.copy(this.chest); B.rotation.set(Math.PI / 2 + Math.sin(G.time * 7) * .5, Math.cos(G.time * 6) * .5, 0); }
  }
}
