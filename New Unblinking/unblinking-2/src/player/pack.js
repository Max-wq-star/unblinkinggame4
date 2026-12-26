// The backpack: a physical satchel that hangs in front of you. Reach in, take things out, put things back.
import * as THREE from 'three';
import { V } from '../core/util.js';
import { satchel, mini } from '../game/models.js';
import { defOf, isWeapon } from '../game/items.js';
import { addMat } from '../core/gfx.js';
const _a = V(), _b = V(), COLS = 4;
export class Pack {
  constructor(G) { this.G = G; this.open = false; this.g = new THREE.Group(); this.g.visible = false; G.scene.add(this.g); this.bag = satchel(); this.g.add(this.bag); this.cells = []; this.dirty = true; this.geo = new THREE.RingGeometry(.052, .058, 20); this.hot = [-1, -1]; }
  toggle(v = !this.open) {
    const { G } = this; if (v === this.open) return; this.open = v; this.g.visible = v; G.au.play('bag'); if (v) { const P = G.player; this.off = V(P.fwd.x * .52, -.32, P.fwd.z * .52); if (!G.input.xr && !G.input.fixed) this.off.set(P.fwd.x * .75, -.12, P.fwd.z * .75); this.yaw = Math.atan2(-P.fwd.x, -P.fwd.z); this.dirty = true; G.tut('bag'); G.ui.openMenu(this); } else G.ui.closeMenu();
  }
  build() {
    this.dirty = false; for (const c of this.cells) { c.g.removeFromParent(); c.ring.material.dispose(); } this.cells = []; const inv = this.G.save.inv, rows = Math.ceil(inv.length / COLS), dx = .135, dy = Math.min(.125, .5 / rows); this.bag.scale.y = Math.max(1, rows * dy / .46); inv.forEach((it, i) => { const g = new THREE.Group(); g.position.set((i % COLS - (COLS - 1) / 2) * dx, ((rows - 1) / 2 - Math.floor(i / COLS)) * dy, .0); const ring = new THREE.Mesh(this.geo, addMat(it ? 0xc8a8e0 : 0x6a5080, .6)); g.add(ring); if (it) { const m = mini(it.id, isWeapon(it) ? .13 : .072); m.position.z = .03; g.add(m); g.m = m; if ((it.n || 1) > 1) { const l = this.G.ui.label('' + it.n, .03); l.position.set(.04, -.04, .06); g.add(l); } } this.g.add(g); this.cells.push({ g, ring }); });
  }
  // which slot is this hand touching (or pointing at)? -1 = none
  hover(h) {
    if (!this.open) return -1; let b = -1, bd = .085; if (!h.pos) return -1; for (let i = 0; i < this.cells.length; i++) { this.cells[i].g.getWorldPosition(_a); const d = _a.distanceTo(h.pos); if (d < bd) { bd = d; b = i; } } if (b >= 0 || !h.rayO) return b; if (h.pos.distanceTo(this.g.position) < .3 && this.G.input.xr) return -1; bd = .06; for (let i = 0; i < this.cells.length; i++) { this.cells[i].g.getWorldPosition(_a); _b.copy(_a).sub(h.rayO); const t = _b.dot(h.rayD); if (t < 0 || t > 2.5) continue; const d = _b.addScaledVector(h.rayD, -t).length(); if (d < bd) { bd = d; b = i; } } return b;
  }
  update(dt) {
    const { G } = this; if (!this.open) return; if (this.dirty) this.build(); this.g.position.copy(G.player.head).add(this.off); this.g.rotation.set(-.25, this.yaw, 0); this.g.updateMatrixWorld(true); G.input.hands.forEach((h, k) => { const i = this.hover(h); if (i !== this.hot[k]) { if (i >= 0) { h.pulse(.15, 15); const it = G.save.inv[i]; if (it) { const d = defOf(it); G.ui.tip = { t: d.name, d: d.desc, w: isWeapon(it) ? it.id : null }; G.ui.menuDirty = true; } } this.hot[k] = i; } }); this.cells.forEach((c, i) => { const on = this.hot.includes(i); c.ring.material.opacity = on ? 1 : .45; c.ring.scale.setScalar(on ? 1.15 : 1); if (c.g.m) c.g.m.rotation.y += dt * (on ? 2.5 : .4); }); if (this.off.lengthSq() && this.g.position.distanceTo(G.player.head) > 3) this.toggle(false);
  }
}
