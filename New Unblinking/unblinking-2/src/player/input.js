// Turns tracked controllers (or mouse+keyboard for desktop testing) into the same two "hands".
import * as THREE from 'three';
import { V, damp, clamp } from '../core/util.js';
export class Hand {
  constructor(side) { this.side = side; this.name = side < 0 ? 'left' : 'right'; this.lp = V(side * .22, 1.05, -.25); this.lq = new THREE.Quaternion(); this.lv = V(); this.prev = this.lp.clone(); this.pos = V(); this.quat = new THREE.Quaternion(); this.rayO = V(); this.rayD = V(0, 0, -1); this.trigger = 0; this.grip = 0; this.a = this.b = this.stick = false; this.sx = this.sy = 0; this.trigDown = this.trigUp = this.gripDown = this.gripUp = this.aDown = this.bDown = false; this.act = null; this.tracked = false; this.item = null; this.rl = V(); this.rq = new THREE.Quaternion(); }
  pulse(i = .5, ms = 40) { try { this.act?.pulse?.(clamp(i, 0, 1), ms); } catch { } }
}
export class Input {
  constructor(G) {
    this.G = G; this.L = new Hand(-1); this.R = new Hand(1); this.hands = [this.L, this.R]; this.head = V(0, 1.65, 0); this.headQ = new THREE.Quaternion(); this.headV = V(); this.ph = this.head.clone(); this.menuDown = false; this.xr = false; this.keys = {}; this.mouse = { yaw: 0, pitch: 0, l: false, r: false, x: 0, y: 0 }; this.swing = 0; this.combo = 0; this.move = { x: 0, y: 0 }; this.fixed = null;
  }
  bindDesktop(el) {
    const k = this.keys; addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (['Tab', 'Space'].includes(e.code)) e.preventDefault(); if (!e.repeat) { k[e.code] = true; k['_' + e.code] = true; } }); addEventListener('keyup', e => { k[e.code] = false; }); addEventListener('blur', () => { for (const c in k) k[c] = false; });
    el.addEventListener('mousedown', e => { if (this.xr) return; if (!this.G.playing) return; if (document.pointerLockElement !== el && !this.G.ui?.freeMouse) { try { el.requestPointerLock()?.catch?.(() => { this.drag = true; }); } catch { this.drag = true; } } if (e.button === 0) { this.mouse.l = true; this.mouse.lDown = true; } if (e.button === 2) this.mouse.r = true; });
    addEventListener('mouseup', e => { if (e.button === 0) { this.mouse.l = false; this.mouse.lUp = true; } if (e.button === 2) this.mouse.r = false; }); el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (document.pointerLockElement === el || (this.drag && (e.buttons & 3))) { this.mouse.yaw -= e.movementX * .0024; this.mouse.pitch = clamp(this.mouse.pitch - e.movementY * .0024, -1.45, 1.45); } });
  }
  hit(c) { const v = this.keys['_' + c]; this.keys['_' + c] = false; return v; }
  poll(dt, frame, renderer) {
    this.menuDown = false; const s = renderer?.xr.isPresenting && renderer.xr.getSession(); this.xr = !!s; if (this.fixed) this.fixed(dt, this); else if (s && frame) this.pollXR(dt, frame, renderer, s); else if (!s) this.pollDesk(dt);
    for (const h of this.hands) { if (dt > 0) { const v = V().subVectors(h.lp, h.prev).divideScalar(dt); if (v.lengthSq() > 900) v.set(0, 0, 0); h.lv.lerp(v, 1 - Math.exp(-38 * dt)); h.prev.copy(h.lp); } }
    if (dt > 0) { this.headV.lerp(V().subVectors(this.head, this.ph).divideScalar(dt), 1 - Math.exp(-25 * dt)); this.ph.copy(this.head); }
  }
  btn(h, t, g, a, b) { const T = t > .55 || (h._t && t > .35), Q = g > .5 || (h._g && g > .3); h.trigger = t; h.grip = g; h.trigDown = T && !h._t; h.trigUp = !T && h._t; h.gripDown = Q && !h._g; h.gripUp = !Q && h._g; h.aDown = a && !h.a; h.bDown = b && !h.b; h._t = T; h._g = Q; h.a = a; h.b = b; }
  pollXR(dt, frame, renderer, session) {
    const ref = renderer.xr.getReferenceSpace(), vp = frame.getViewerPose(ref); if (vp) { const t = vp.transform; this.head.set(t.position.x, t.position.y, t.position.z); this.headQ.set(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w); }
    this.L.tracked = this.R.tracked = false;
    for (const src of session.inputSources) {
      const h = src.handedness === 'left' ? this.L : src.handedness === 'right' ? this.R : null; if (!h || !src.gripSpace) continue; const p = frame.getPose(src.gripSpace, ref), r = frame.getPose(src.targetRaySpace, ref);
      if (p) { const t = p.transform; h.lp.set(t.position.x, t.position.y, t.position.z); h.lq.set(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w); if (!h.was) h.prev.copy(h.lp); h.tracked = true; } h.was = !!p;
      if (r) { const t = r.transform; h.rl.set(t.position.x, t.position.y, t.position.z); h.rq.set(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w); }
      const gp = src.gamepad; if (!gp) continue; h.act = gp.hapticActuators?.[0] || null; const B = i => gp.buttons[i]; this.btn(h, B(0)?.value || 0, B(1)?.value || 0, !!B(4)?.pressed, !!B(5)?.pressed); h.sx = gp.axes[2] || 0; h.sy = gp.axes[3] || 0; h.stick = !!B(3)?.pressed;
      if (h === this.L && h.bDown) this.menuDown = true; // Y opens the pack
    }
  }
  pollDesk(dt) { // synthesised hands: same physics, same hit detection as VR
    const k = this.keys, m = this.mouse, on = this.G.playing; this.head.set(0, k.KeyC ? 1.0 : 1.65, 0); this.headQ.setFromEuler(new THREE.Euler(m.pitch, m.yaw, 0, 'YXZ')); this.move.x = on ? (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) : 0; this.move.y = on ? (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) : 0; this.menuDown = !!(this.hit('Tab') || this.hit('KeyI'));
    const R = this.R, L = this.L, open = this.G.pack?.open || this.G.ui?.modal; for (const h of this.hands) h.tracked = true;
    if (m.lDown && !open && R.item && !(this.swing > 0)) { this.swing = 1; this.combo = (this.combo + 1) % 4; }
    let rp = V(.3, -.42, -.42), re = [-.2, .1, 0], w = m.r && !open; const chg = k.KeyQ && !open;
    if (w) { rp.set(.36, -.14, -.5); re = [-1.2, 1.3, 0]; } if (chg) { rp.set(.36, .05, -.15); re = [.9, 0, .2]; }
    if (this.swing > 0) { this.swing -= dt / (R.item?.def?.heavy ? .6 : .38); const u = 1 - this.swing, q = u < .3 ? u / .3 : 1 - (u - .3) / .7 * 0, c = this.combo, f = u < .3 ? -q : -1 + 2 * Math.min(1, (u - .3) / .4); const s = R.item?.def; if (s?.fist) { rp.set(.12, -.2, -.3 - .45 * Math.max(0, f)); re = [-1.2, 0, 0]; } else if (c === 0) { rp.set(-f * .45, -.22 - f * .12, -.55); re = [-1.3, -f * -1.2, -.2]; re = [-1.35, f * 1.25, 0]; } else if (c === 1) { rp.set(f * .45, -.18 - f * .1, -.55); re = [-1.35, -f * 1.25, 0]; } else if (c === 2) { rp.set(.08, .22 - (f + 1) * .3, -.5); re = [.7 - (f + 1) * 1.15, 0, 0]; } else { rp.set(.1, -.2, -.3 - .4 * (f + 1) / 2); re = [-1.55, 0, 0]; } }
    const Y = this.headQ, flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(m.pitch * .8, m.yaw, 0, 'YXZ')); const kd = this.swing > 0 ? 34 : 14; const set = (h, p, e) => { const t = p.clone().applyQuaternion(flat).add(this.head); h.lp.lerp(t, 1 - Math.exp(-kd * dt)); h.lq.slerp(flat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0] + 1.57 - .2, e[1], e[2], 'YXZ'))), 1 - Math.exp(-kd * dt)); };
    set(R, rp, [re[0], re[1], re[2]]); set(L, V(-.3, w ? -.3 : -.45, -.4), [-.2, 0, 0]);
    // rays come from the camera so the crosshair works as a pointer
    for (const h of this.hands) { h.rl.copy(this.head); h.rq.copy(Y); }
    this.btn(R, (chg || (open && m.l)) ? 1 : 0, open && m.l ? 1 : 0, !!k.ShiftLeft, !!k.KeyR); this.btn(L, 0, 0, false, false); R.sx = 0; L.sx = L.sy = 0; if (m.lUp && chg) { } m.lDown = m.lUp = false;
  }
}
