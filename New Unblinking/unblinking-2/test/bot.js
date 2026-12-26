// A test pilot. It has a head, two hands and buttons, and nothing else: everything goes through the same input path as a headset.
(() => {
  const TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  class Bot {
    constructor(G) { this.G = G; this.look = 0; this.pitch = 0; this.mode = 'idle'; this.ph = 0; this.L = { x: -.22, y: 1.05, z: -.25 }; this.R = { x: .22, y: 1.05, z: -.25 }; this.btn = {}; this.eul = { L: [-.3, 0, 0], R: [-.3, 0, 0] }; this.sw = 0; this.skill = 1; this.log = []; G.input.fixed = (dt, I) => this.drive(dt, I); const V3 = G.input.head.constructor, Q = G.input.headQ.constructor; this.v = (x, y, z) => new V3(x, y, z); this.q = () => new Q(); this.E = (x, y, z) => { const q = new Q(); const c = Math.cos, s = Math.sin, a = x / 2, b = y / 2, d = z / 2; q.set(s(a) * c(b) * c(d) + c(a) * s(b) * s(d), c(a) * s(b) * c(d) - s(a) * c(b) * s(d), c(a) * c(b) * s(d) - s(a) * s(b) * c(d), c(a) * c(b) * c(d) + s(a) * s(b) * s(d)); return q; }; }
    // one frame of body
    drive(dt, I) {
      const P = this.G.player, y = wrap(this.look - P.yaw), qy = this.E(0, y, 0); I.head.set(0, this.kneel ? 1.0 : 1.65, 0); I.headQ.copy(this.E(this.pitch, y, 0)); I.move.x = I.move.y = 0; this.ph += dt * TAU * 1.7; let l = this.L, r = this.R; const arm = this.G.player.weapons().length;
      if (this.mode === 'run') { const s = Math.sin(this.ph), c = Math.cos(this.ph); l = { x: -.22, y: 1.12 - Math.max(0, c) * .05, z: -.18 + s * .3 }; r = { x: .22, y: 1.12, z: -.18 - s * .3 }; this.eul.R = this.eul.L = [-.2, 0, 0]; }
      if (this.mode === 'idle') { l = { x: -.22, y: 1.05, z: -.25 }; r = { x: .24, y: 1.1, z: -.32 }; }
      if (this.mode === 'block') { r = { x: .32, y: 1.3, z: -.42 }; this.eul.R = [0, 1.45, 0]; l = { x: -.2, y: 1.2, z: -.3 }; }
      if (this.mode === 'swing') { this.sw += dt / .42; const u = this.sw % 2, k = u < 1 ? -1 + 2 * u : 3 - 2 * u, s = k * k * k * .4 + k * .6, h = this.aimY ?? 1.3; r = { x: .05 - s * .5, y: h, z: -.42 }; this.eul.R = [this.aimP || 0, s * 1.15, 0]; l = { x: -.22, y: 1.05, z: -.2 }; }
      if (this.mode === 'hands') { l = this.L; r = this.R; }
      for (const [h, t, e] of [[I.L, l, this.eul.L], [I.R, r, this.eul.R]]) { const p = this.v(t.x, t.y + (this.kneel ? -.6 : 0), t.z).applyQuaternion(qy); if (h.tracked) { const d = p.sub(h.lp), m = 9 * dt; if (d.length() > m) d.setLength(m); h.lp.add(d); } else h.lp.copy(p); h.lq.copy(qy.clone().multiply(this.E(...e))); h.rl.copy(h.lp); h.rq.copy(h.lq); h.tracked = true; const s = h.side < 0 ? 'L' : 'R', b = this.btn; I.btn(h, b[s + 't'] ? 1 : 0, b[s + 'g'] ? 1 : 0, !!b[s + 'a'], !!b[s + 'b']); h.sx = h.sy = 0; }
      if (I.L.bDown) I.menuDown = true;
    }
    tick(dt = 1 / 60) { this.G.tick(dt); this.t = (this.t || 0) + dt; }
    run(gen, max = 600) { const t0 = this.t || 0; let r; while (!(r = gen.next()).done) { this.tick(); if (this.t - t0 > max) return { timeout: true, at: this.where() }; } return r.value; }
    where() { const p = this.G.player.feet; return [p.x, p.y, p.z].map(v => +v.toFixed(1)); }
    *wait(s) { for (let t = 0; t < s; t += 1 / 60) yield; }
    *press(k, s = .08) { this.btn[k] = true; yield* this.wait(s); this.btn[k] = false; yield* this.wait(.05); }
    face(x, z) { const p = this.G.player.feet; this.look = Math.atan2(-(x - p.x), -(z - p.z)); }
    dist(x, z) { const p = this.G.player.feet; return Math.hypot(x - p.x, z - p.z); }
    *jump() { this.mode = 'hands'; this.L = { x: -.22, y: 1.35, z: -.3 }; this.R = { x: .22, y: 1.35, z: -.3 }; yield* this.wait(.12); this.L = { x: -.22, y: .8, z: -.28 }; this.R = { x: .22, y: .8, z: -.28 }; yield* this.wait(.14); }
    // go somewhere on foot, hopping gaps and fighting whatever objects
    *go(x, z, tol = 1.5, o = {}) {
      let best = 1e9, stuck = 0; const G = this.G; while (this.dist(x, z) > tol) {
        if (G.player.dead) { yield* this.wait(4); if (o.die) return 'dead'; } const e = this.threat(); if (e && !o.pacifist) { const r = yield* this.fight(o.die); if (r === 'dead' && o.die) return 'dead'; best = 1e9; }
        const p = G.player.feet, d = this.dist(x, z), ux = (x - p.x) / d, uz = (z - p.z) / d; this.face(x, z); this.mode = 'run'; const ahead = G.region.ground(p.x + ux * 1.1, p.z + uz * 1.1, p.y + .6);
        if (d > 1.5 && ahead < p.y - 2.2 && G.player.grounded) { yield* this.jump(); this.mode = 'run'; for (let i = 0; i < 22; i++) yield; } if (d < best - .3) { best = d; stuck = 0; } else if ((stuck += 1 / 60) > 2.5) { stuck = 0; o.n = (o.n || 0) + 1; if (o.n > 8) return 'stuck'; if (o.n % 3 === 0) { yield* this.press('Ra'); } this.look += o.n % 2 ? 1.1 : -1.1; for (let i = 0; i < 50; i++) yield; yield* this.jump(); this.mode = 'run'; }
        yield;
      } return 'ok';
    }
    foes() { return [...this.G.enemies.values()].filter(e => !e.dead && !e.def.dummy && !e.hidden); }
    threat() { const h = this.G.player.head; let b = null, bd = 14; for (const e of this.foes()) { if (e.state === 'hide') continue; const d = e.pos.distanceTo(h) - e.def.r; if (d < bd) { bd = d; b = e; } } return b; }
    *draw(k = 'hip') { const G = this.G; this.mode = 'hands'; for (let n = 0; n < 4 && !G.input.R.item; n++) { this.btn.Rg = false; const t = this.v(0, 0, 0); for (let i = 0; i < 40; i++) { G.player.holG[k].getWorldPosition(t); if (k === 'hip') t.y += .05; const l = t.sub(G.player.pos).applyQuaternion(this.E(0, -this.look, 0)); this.R = { x: l.x, y: l.y, z: l.z }; yield; } this.btn.Rg = true; yield* this.wait(.1); } this.R = { x: .3, y: 1.2, z: -.4 }; yield* this.wait(.2); return !!G.input.R.item; }
    *drink() { const G = this.G, k = G.save.hol.b1?.id && 'b1' || G.save.hol.b2?.id && 'b2'; if (!k || G.input.L.item) return false; const t = this.v(0, 0, 0); const old = this.mode; this.mode = 'hands'; this.btn.Lg = false; for (let i = 0; i < 16; i++) { G.player.holG[k].getWorldPosition(t); const l = t.sub(G.player.pos).applyQuaternion(this.E(0, -this.look, 0)); this.L = { x: l.x, y: l.y, z: l.z }; yield; } this.btn.Lg = true; yield* this.wait(.08); this.L = { x: 0, y: 1.56, z: -.07 }; yield* this.wait(.22); const ok = !G.input.L.item; this.btn.Lg = false; this.mode = old; yield; return ok; }
    // swings, blocks, dodges, drinks; with a human reaction delay
    *fight(die) {
      const G = this.G, P = G.player; let react = 0, last = null, ct = 0, n = 0, drinkCd = 0, T0 = this.t; this.lit = 0; while (true) {
        if (P.dead) { this.mode = 'idle'; yield* this.wait(3.5); return 'dead'; } if (this.t - T0 > 900) return 'long';
        let L = this.foes().filter(e => e.state !== 'hide'), b = L.find(e => e.def.boss); if (!L.length && G.ui.bossE && !G.ui.bossE.dead) { this.mode = 'idle'; yield; continue; } if (!L.length) { if (++n > 70) return 'clear'; this.mode = 'idle'; yield; continue; } n = 0;
        if (!P.weapons().length && !P.returning.length) { yield* this.draw(['hip', 'back', 'hip2'].find(k => G.save.hol[k]) || 'hip'); continue; }
        // take the Light when it offers itself
        if (G.lit && G.lm && !G.input.R.item?.def?.light) { this.lit++; this.btn.Rg = false; yield* this.wait(.05); this.mode = 'hands'; for (let i = 0; i < 25; i++) { const l = G.lp.clone().sub(P.pos).applyQuaternion(this.E(0, -this.look, 0)); this.R = { x: l.x, y: l.y, z: l.z }; yield; } this.btn.Rg = true; yield* this.wait(.1); continue; } const light = G.input.R.item?.def?.light; this.btn.Rg = true;
        if (P.hp < P.maxHp * .45 && drinkCd < this.t) { drinkCd = this.t + 2; yield* this.drink(); }
        let L2 = L.some(q => q.type === 'moon' && q.state === 'open') ? L.filter(q => q.type === 'moon') : L; let e = null, bd = 1e9; for (const q of L2) { const d = this.dist(q.pos.x, q.pos.z) - q.def.r + (q.type === 'moon' && q.state !== 'open' ? 90 : 0); if (d < bd) { bd = d; e = q; } } if (!e) { yield; continue; }
        const dx = e.pos.x - P.feet.x, dz = e.pos.z - P.feet.z, d = Math.hypot(dx, dz), c = e.hitW[0]; this.face(e.pos.x, e.pos.z); if (this.strafe) this.look += this.strafe;
        // notice danger after a human delay
        let dodge = null; const near = L.find(q => (q.state === 'act' || q.state === 'wind' && q.windT - q.st < .12) && this.dist(q.pos.x, q.pos.z) < (q.atk?.reach || q.atk?.range || 2) + 1.6);
        for (const h of G.haz2.list) { if (h.k === 'ring' && h.t > h.d) { const R = (h.t - h.d) * h.sp, q = Math.hypot(P.feet.x - h.pos.x, P.feet.z - h.pos.z); if (q - R > .2 && q - R < h.sp * .24) dodge = 'jump'; } if (h.k === 'zone' && h.d - h.t < .75 && h.d > h.t && Math.hypot(P.feet.x - h.pos.x, P.feet.z - h.pos.z) < h.r + .25) dodge = 'out'; if (h.k === 'contact' && !h.hit) { const q = G.enemies.get(h.e); if (q && q.pos.distanceTo(P.head) < 4.5) dodge = 'side'; } if (h.k === 'shot' && h.pos.distanceTo(P.chest) < 2.4) dodge ||= 'block'; if (h.k === 'floor' && h.t > h.d && P.grounded) dodge = 'jump'; if (h.k === 'spread' && h.d - h.t < .65) dodge = 'side'; if (h.k === 'beam' && h.t > h.d - .1) dodge ||= 'beam'; }
        if (near && !dodge) dodge = near.atk?.heavy || near.atk?.anim === 'reach' ? 'side' : 'block'; if (!dodge) react = 0; else react += 1 / 60; const go = dodge && react > .1 && (last === dodge || (last = dodge, Math.random() < this.skill));
        if (go) { if (dodge === 'jump') { yield* this.jump(); this.mode = 'run'; yield* this.wait(.2); react = 0; continue; } if ((dodge === 'side' || dodge === 'out' || dodge === 'beam') && P.dashCd <= 0) { this.look += (this.t % 2 < 1 ? 1 : -1) * (dodge === 'out' ? 2.2 : 1.5); this.mode = 'idle'; yield; yield* this.press('Ra', .05); yield* this.wait(.1); react = 0; continue; } if (dodge === 'block') { this.mode = 'block'; yield; continue; } if (dodge === 'out') { this.look += 1.8; this.mode = 'run'; yield; continue; } }
        const w = P.weapons()[0], reach = (w?.def.tip || 1) * .8 + e.def.r * .75 + .25; this.aimY = Math.max(.75, Math.min(1.75, c.y - P.pos.y)); this.aimP = Math.max(-.7, Math.min(1.1, Math.atan2(c.y - P.pos.y - this.aimY, Math.max(.6, d)))); if (d > reach) { this.mode = 'run'; if (light && d < 9 && !w.ready && ct <= 0) this.btn.Rt = true; } else { this.mode = 'swing'; this.btn.Rt = false; }
        if (light && d > 3.5 && d < 12) { if (!w.ready) { this.btn.Rt = true; } else { this.btn.Rt = false; this.mode = 'swing'; yield* this.wait(.5); } }
        const ax = P.feet.x + dx / d * 1.1, az = P.feet.z + dz / d * 1.1; if (this.mode === 'run' && P.grounded && G.region.ground(ax, az, P.feet.y + .6) < P.feet.y - 2.2) this.mode = 'idle'; yield;
      }
    }
  }
  window.Bot = Bot;
})();
