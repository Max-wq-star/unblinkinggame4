// One state machine drives everything from a Shy One to the Moon.
// spawn > move <> wind > act > rec > (open) > move ; stag ; dead. Only the "authority" headset runs think();
// the others just play back states, so authority can pass to anyone at any moment.
import * as THREE from 'three';
import { V, clamp, rand, turn, damp, angDiff, r2 } from '../core/util.js';
import { stepIn } from './attacks.js';
import { Model, animate } from './model.js';
import { BUILD } from './creatures.js';
import { BEASTS, TUNE } from './bestiary.js';
export const ST = ['spawn', 'hide', 'move', 'wind', 'act', 'rec', 'open', 'stag', 'dead'];
const _v = V(), _h = V();
export class Enemy {
  constructor(G, id, type, x, y, z, o = {}) {
    const d = this.def = BEASTS[type]; this.G = G; this.id = id; this.type = type; this.pos = V(x, y, z); this.net = V(x, y, z); this.netYaw = 0; this.yaw = o.yaw ?? rand(6.28); this.enc = o.enc || null; this.by = o.by || null;
    const k = G.scale(d); this.maxHp = o.maxHp || Math.round(d.hp * k.hp); this.hp = o.hp ?? this.maxHp; this.dmgK = k.dmg * (G.save.bosses?.winged ? 1 : .85); this.aggr = k.aggr * TUNE.pace; this.state = 'spawn'; this.st = 0; this.t = rand(50); this.seed = rand(6.28); this.spd = 0; this.cd = rand(.3, 1.2) + (d.boss ? 1.5 : 0); this.cds = {}; this.atk = null; this.windT = 1; this.vy = 0; this.air = false; this.phase = 0; this.count = 0; this.hurtAcc = 0; this.tgtId = null; this.fury = 0; this.gone = 0; this.side = Math.random() < .5 ? -1 : 1; this.prev = this.pos.clone(); this.dist = 99; this.cool = {}; this.elite = !d.boss && !d.mini && !d.fake && G.tier >= 4 && Math.random() < .35;
    const M = this.model = new Model(d.model || type); (d.build || BUILD[d.model || type])(M); M.root.scale.setScalar((d.size || 1) * (this.elite ? 1.15 : 1)); if (this.elite) M.mat.uniforms.uTint.value.setRGB(1.25, .8, 1.35); if (d.noblink) M.eyes.forEach(e => { e.bp = 1e9; }); G.scene.add(M.root); M.hits.sort((a, b) => a.limb - b.limb); this.hits = M.hits.length ? M.hits.map(h => [h.p.x, h.p.y, h.p.z, h.r, h.k, h.limb, h.shield]) : d.hits; this.hitW = this.hits.map(() => V()); this.hitE = this.hits.map(() => V()); this.sync(); if (!o.hush) { G.fx(this.pos, 0xb060c0, 12); }
  }
  get alive() { return this.state !== 'dead'; } get dead() { return this.state === 'dead'; } get size() { return this.model.root.scale.x; }
  set(s) { this.state = s; this.st = 0; }
  sync() { // visuals + world-space hit spheres
    const r = this.model.root, s = r.scale.x; r.position.copy(this.pos); if (this.def.fly === undefined) r.position.y = this.pos.y; if (this.state === 'hide') r.position.y -= .42; r.rotation.y = this.yaw + (this.back || 0); r.visible = !this.hidden;
const H = this.model.hits; if (H.length) { r.updateMatrixWorld(true); for (let i = 0; i < H.length; i++) { this.hitW[i].copy(H[i].p).applyMatrix4(H[i].o.matrixWorld); this.hitE[i].copy(H[i].q).applyMatrix4(H[i].o.matrixWorld); } return; }
    const c = Math.cos(r.rotation.y), n = Math.sin(r.rotation.y); this.hits.forEach(([x, y, z], i) => this.hitW[i].set(this.pos.x + (x * c + z * n) * s, r.position.y + (y + this.model.body.position.y) * s, this.pos.z + (z * c - x * n) * s)); this.hitW.forEach((w, i) => this.hitE[i].copy(w));
  }
  muzzle() { const c = this.model.core || this.model.eyes[0] || this.model.body; c.updateWorldMatrix(true, false); const p = V().setFromMatrixPosition(c.matrixWorld); if (this.def.final) p.set(this.pos.x + Math.sin(this.yaw) * 5.4, this.pos.y, this.pos.z + Math.cos(this.yaw) * 5.4); else p.add(_v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(.3 * this.size)); return p; }
  center(out = V()) { return out.copy(this.hitW[0]); }
  push(dx, dz, d) { const R = this.G.region, ox = this.pos.x, oz = this.pos.z; let hit = false; const fly = this.def.fly; const nx = ox + dx * d, nz = oz + dz * d; if (!fly) { const g = R.ground(nx, nz, this.pos.y + .3); if (g < this.pos.y - 1.6 && !this.air) return true; if (g > this.pos.y + .7) return true; } this.pos.x = nx; this.pos.z = nz; hit = R.collide(this.pos, this.def.r * Math.min(1.4, this.size), (fly ? -.3 : .5), (fly ? .3 : 1.6)); R.leash(this); return hit; }
  tele(G, x, z) { const g = G.region.ground(x, z, G.region.arenaY(this) + 3); if (g < -90) return; this.pos.set(x, g + (this.def.fly || 0), z); G.region.leash(this); this.net.copy(this.pos); this.prev.copy(this.pos); this.jumped = true; }
  retarget(G) { const T = G.targets(); if (!T.length) { this.tgtId = null; return; } if (this.def.boss && T.length > 1 && Math.random() < .55) this.tgtId = T[Math.floor(rand(T.length))].id; else { let b = null, bd = 1e9; for (const t of T) { const d = t.pos.distanceTo(this.pos) + (G.enemyCountOn(t.id, this) * 2); if (d < bd) { bd = d; b = t; } } this.tgtId = b.id; } }
  update(dt, auth) {
    const G = this.G; this.t += dt; this.st += dt; const m = this.model.mat.uniforms; m.uFlash.value = Math.max(0, m.uFlash.value - dt * 6); for (const k in this.cool) this.cool[k] -= dt; if (this.fury > 0) this.fury -= dt;
    if (this.state === 'dead') { m.uFade.value = clamp(1 - this.st / .9, 0, 1); if (this.def.boss) m.uFade.value = clamp(1 - this.st / 2.6, 0, 1); this.gone = this.st > (this.def.boss ? 2.7 : 1); }
    else if (auth) this.think(dt, G);
    else { // puppet
      const k = 1 - Math.exp(-10 * dt); if (this.pos.distanceToSquared(this.net) > 25) this.pos.copy(this.net); else this.pos.lerp(this.net, k); this.yaw += angDiff(this.yaw, this.netYaw) * k;
    }
    const sp = Math.hypot(this.pos.x - this.prev.x, this.pos.z - this.prev.z) / Math.max(dt, .001); this.spd = damp(this.spd, Math.min(sp, 12), 8, dt); this.prev.copy(this.pos);
    const t = G.tgt(this); if (this.def.move === 'backward') { const want = this.state === 'move' && this.spd > .5 ? Math.PI : 0; this.back = damp(this.back || 0, want, 7, dt); }
    if (this.def.move === 'phase') { this.ghost = this.state === 'move' && this.dist > 2.6; m.uFade.value = damp(m.uFade.value, this.ghost ? .16 : 1, 7, dt); } else if (this.state !== 'dead') m.uFade.value = this.state === 'spawn' ? clamp(this.st / .7, .05, 1) : 1;
    if (this.fury > 0 || this.elite) m.uGlow.value = 1 + Math.sin(this.t * 9) * .3 + .5;
    const spread = this.state === 'open' && this.def.boss ? 1 : 0; if (spread) m.uFlash.value = Math.max(m.uFlash.value, .1 + .08 * Math.sin(this.t * 9));
    if (this.ripC) { const on = this.rip > G.time; m.uFlashCol.value.setRGB(1, on ? .72 : .9, on ? .15 : .8); if (on) m.uFlash.value = Math.max(m.uFlash.value, .3 + .22 * Math.sin(G.time * 26)); else this.ripC = 0; }
    animate(this, dt, t ? _h.copy(t.pos) : null); this.def.anim && this.def.anim(this, dt, t ? t.pos : null); this.sync();
  }
  think(dt, G) {
    const d = this.def, R = G.region; if (!G.tgt(this) || Math.random() < dt * .12) this.retarget(G); const t = G.tgt(this), a = this.atk; if (this.cd > 0) this.cd -= dt * this.aggr; for (const k in this.cds) this.cds[k] -= dt * this.aggr;
    this.hurtAcc = Math.max(0, this.hurtAcc - dt * 12);
    // gravity / hover
    if (d.move !== 'moon') { const g = R.ground(this.pos.x, this.pos.z, this.pos.y + .5 - (d.fly ? 0 : 0)); if (d.fly) { if (!(this.state === 'act' && this.lockY)) { const base = d.boss || d.mini || g < -90 ? R.arenaY(this, g) : g; const y = base + d.fly * (d.mini ? 1 : 1) - (this.state === 'open' ? (d.sag || .5) : this.state === 'act' && a?.anim !== 'cast' && d.boss ? (d.sag || 0) * .6 : 0); this.pos.y = damp(this.pos.y, y, 3, dt); } } else { this.vy -= 14 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= g) { this.pos.y = g; this.vy = 0; this.air = false; } if (this.pos.y < -80) this.G.kill(this); } }
    if (t) this.dist = Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z); const want = t ? Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z) : this.yaw;
    if (d.phases.length > 1 && this.phase < d.phases.length - 1 && this.hp / this.maxHp <= d.phases[this.phase].until && this.state !== 'spawn') { this.phase++; this.count = 0; G.phaseUp(this); this.set('spawn'); this.windT = 1; if (d.move === 'moon') this.roots = false; return; }
    switch (this.state) {
      case 'spawn': this.yaw = turn(this.yaw, want, dt * 3); if (this.st > (d.boss ? 1.6 : .8)) { this.set(d.move === 'ambush' ? 'hide' : 'move'); } break;
      case 'hide': if (t && this.dist < (d.wake || 4)) { G.au.play(d.voice, this.pos, d.pitch); this.set('move'); this.cd = .2; } break;
      case 'move': this.yaw = turn(this.yaw, want, dt * d.turn); if (t) { this.walk(dt, t, want, R, G); this.choose(G, want); } break;
      case 'wind': this.yaw = turn(this.yaw, want, dt * d.turn * (this.st < this.windT * .75 ? .9 : .15)); if (a.step && this.st > this.windT * .45) stepIn(this, dt, a); if (this.st >= this.windT) { this.set('act'); a.start(this, G, a); this.count++; } break;
      case 'act': if (a.step) stepIn(this, dt, a); if (a.tick) a.tick(this, G, a, dt); if (this.crash) { this.crash = false; G.haz({ k: 'fx', p: [r2(this.pos.x), r2(this.pos.y + 1), r2(this.pos.z)], s: 'slam' }); a.end && a.end(this, G); this.lockY = 0; this.set('open'); this.openT = 4; break; } if (this.st >= a.act) { a.end && a.end(this, G); this.lockY = 0; this.set('rec'); } break;
      case 'rec': if (this.st >= a.rec) { const oe = d.openEvery; this.cds[a.ix] = a.cd; const ph = d.phases[this.phase]; const more = (d.boss || d.mini ? .3 + .12 * this.phase : .16) * (d.id === 'winged' ? .5 : 1); if (Math.random() < more) { this.cd = .06; this.chain = 1; } else this.cd = d.boss || d.mini ? (ph.gap || .8) + rand(.4) : rand(.5, 1.4); if (oe && this.count >= oe && !a.keepOpen) { this.count = 0; this.openT = d.openT; this.set('open'); G.announceOpen(this); } else this.set('move'); this.atk = null; if (d.boss) this.retarget(G); } break;
      case 'open': if (d.move === 'moon') this.moon(dt, G, want); if (this.st > (this.openT || 3)) { if (d.move === 'moon') { this.roots = false; } this.set('move'); } break;
      case 'stag': if (this.st > .85) this.set('move'); break;
    }
    // keep bodies from overlapping
    if (d.move !== 'moon' && d.sp && this.state !== 'act') for (const o of G.enemies.values()) if (o !== this && !o.dead && o.def.move !== 'moon') { const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, q = dx * dx + dz * dz, rr = (d.r + o.def.r) * 1.15; if (q < rr * rr && q > 1e-4) { const l = Math.sqrt(q); this.push(dx / l, dz / l, (rr - l) * dt * 4); } }
  }
  walk(dt, t, want, R, G) {
    const d = this.def, sp = d.sp * this.aggr ** .5 * (this.fury > 0 ? 1.35 : 1) * dt; if (!d.sp && d.move !== 'moon') return; const f = q => this.push(Math.sin(want + q), Math.cos(want + q), sp); let k = d.keep; if (Math.random() < dt * .3) this.side *= -1;
    // larger groups: spread around the target instead of queueing
    const flank = G.tier >= 2 && !d.boss ? this.side * clamp((this.dist - k) * .25, 0, 1.1) : 0;
    switch (d.move) {
      case 'moon': this.moon(dt, G, want); break;
      case 'keep': case 'orbit': case 'swoop': if (this.dist > k + 1) f(this.side * .35 + flank); else if (this.dist < k - 1) f(Math.PI + this.side * .5); else this.push(Math.sin(want + 1.57 * this.side), Math.cos(want + 1.57 * this.side), sp * .6); break;
      case 'hitrun': if (this.flee > 0) { this.flee -= dt; f(Math.PI + this.side * .6); } else if (this.dist > k) f(Math.sin(this.t * 3) * .5); if (this.cds[0] > 1.6 && !(this.flee > 0)) this.flee = 1.5; break;
      case 'stalk': if (this.dist > k) f(0); else if (this.dist < k * .55) f(Math.PI); else this.push(Math.sin(want + 1.57 * this.side), Math.cos(want + 1.57 * this.side), sp * .35); break;
      default: if (this.dist > k) f(d.boss ? 0 : flank + Math.sin(this.t * 1.7 + this.seed) * .35); else if (this.cd > .5 && this.dist < k * .8) f(Math.PI); else this.push(Math.sin(want + 1.57 * this.side), Math.cos(want + 1.57 * this.side), sp * .35);
    }
  }
  choose(G, want) {
    const d = this.def; if (this.cd > 0 || (d.final && this.roots && !G.minionsOf(this, 'tendril'))) return; if (Math.abs(angDiff(this.yaw, want)) > .7 && !d.fly) return; if (!d.boss && !d.mini && !G.token(this)) return;
    const dy = G.tgt(this).pos.y - this.pos.y; let tot = 0; const L = d.phases[this.phase].attacks.filter(a => !(this.cds[a.ix] > 0) && this.dist <= a.range && this.dist >= a.min && (a.tier || 0) <= G.tier && (!a.ok || a.ok(this, G, a)) && (d.fly || Math.abs(dy) < 4.5)); if (!L.length) return; // whatever it did last, and the time before, is unlikely to come next
    const W = L.map(a => a.w * (a.ix === this.last ? .08 : a.ix === this.last2 ? .4 : 1) * (this.used?.has(a.ix) ? .6 : 1.5)); for (const w of W) tot += w; let q = rand(tot); const a = L[Math.max(0, W.findIndex(w => (q -= w) <= 0))]; this.last2 = this.last; this.last = a.ix; (this.used ||= new Set()).add(a.ix); if (this.used.size >= L.length) this.used.clear();
    this.atk = a; this.windT = a.wind / (.75 + .25 * this.aggr) * (this.chain ? .72 : 1) * ((d.boss || d.mini) && Math.random() < .22 ? 1.45 : 1); this.chain = 0; this.set('wind'); G.au.play('warn', this.pos, d.pitch); if (Math.random() < .5) G.au.play(d.voice, this.pos, d.pitch);
  }
  moon(dt, G, want) { // hangs beyond the rim, held by roots; sinks to the rim when they are cut
    const c = G.region.arenaOf(this), y0 = G.region.arenaY(this), ph = this.def.phases[this.phase]; this.lid = !!ph.lid && this.state !== 'open'; const down = this.state === 'open'; const dist = down ? c.r + 2.4 : c.r + 13, y = y0 + (down ? 2.6 : 12 + Math.sin(this.t * .4) * 1.5); if (this.ang === undefined) this.ang = Math.PI; if (!down) this.ang += dt * .05 * this.side;
    this.pos.x = damp(this.pos.x, c.x + Math.sin(this.ang) * dist, 1.6, dt); this.pos.z = damp(this.pos.z, c.z + Math.cos(this.ang) * dist, 1.6, dt); this.pos.y = damp(this.pos.y, y, 1.6, dt); if (down) this.yaw = turn(this.yaw, want, dt);
    if (this.state === 'move') { if (!this.roots) { this.roots = true; const n = ph.roots + (G.n > 2 ? 1 : 0) + (G.n > 5 ? 1 : 0); for (let i = 0; i < n; i++) { const q = this.seed + i / n * 6.283; G.spawn('tendril', c.x + Math.sin(q) * c.r * .62, c.z + Math.cos(q) * c.r * .62, { enc: this.enc, by: this.id }); } G.say('Cut the roots.'); } else if (this.st > .3 && !G.minionsOf(this, 'tendril')) { this.set('open'); this.openT = 13; G.announceOpen(this); G.say('It falls. Now - the light.'); } }
  }
}
