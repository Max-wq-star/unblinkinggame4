// The villagers. Friendly. Mostly the right shape.
import { V, damp, angDiff } from '../core/util.js';
import { Model, animate } from '../combat/model.js';
import { mitt, smile, teeth } from '../combat/creatures.js';
const T = Math.PI;
const LOOK = {
  maud(M) {
    const skin = 0xd8beac, r = 0x6a5290, r2 = 0x9a7cc0, b = M.part(null, [0, 0, 0], g => {
      g.lathe([[.48, 0], [.5, .08], [.42, .45], [.32, .85], [.24, 1.1], [0, 1.18]], r, { c2: r2, n: 16 }); for (let i = 0; i < 9; i++) { const a = i * .698; g.ball(.12, r, { p: [C(a) * .44, .07, S(a) * .44], s: [1, .8, 1] }); }
      g.pill([0, 1.1, 0], [-.02, 1.42, .06], .12, .12, skin); g.ball(.27, skin, { p: [-.03, 1.66, .1], s: [1, 1.02, .95], c2: 0xecd6c4 }); g.ball(.31, r, { p: [-.03, 1.74, .0], s: [1.05, 1, .95], c2: r2 }); g.tor(.27, .055, r2, { p: [-.03, 1.7, .13], n: 18, k: 7, s: [1, 1.05, 1] }); g.pill([-.03, 1.98, -.06], [.06, 2.18, -.24], .13, .05, r2);
      smile(g, .09, 1.55, .335, .035); g.ball(.05, 0xe8a898, { p: [-.03, 1.61, .345] }); for (const s of [-1, 1]) g.ball(.05, 0xe09a98, { p: [-.03 + s * .15, 1.6, .28], s: [1, .7, .5] });
      g.tor(.24, .05, 0xd8b058, { p: [0, 1.14, .02], r: [1.5, 0, 0], n: 16 }); g.pill([.5, .02, .24], [.52, 1.72, .22], .045, .04, 0x6a5242); g.tor(.16, .04, 0xd8b058, { p: [.52, 1.88, .22], n: 16 }); });
    M.eye(b, [-.03, 1.76, .29], .125, { iris: 0x78b468, lid: skin }); M.eye(b, [.52, 1.88, .22], .11, { iris: 0xf0c048, glow: .5 }); M.arm(b, [.26, 1.0, .06], .26, .26, .085, r, { bx: -.7, be: -.5, bz: .35, c2: r2, wrist: 1.3, key: 'a', end: mitt(skin, 1.1) }); M.arm(b, [-.26, 1.0, .06], .26, .26, .085, r, { bz: .22, c2: r2, wrist: 1.3, key: 'a', end: mitt(skin, 1.1) });
  },
  harrow(M) {
    const skin = 0xc09480, ap = 0x4a3440, b = M.part(null, [0, 0, 0], g => {
      g.lathe([[0, .62], [.38, .66], [.46, .85], [.56, 1.2], [.5, 1.5], [.24, 1.64], [0, 1.66]], 0x7a4a40, { c2: 0xa06a56, n: 18, s: [1, 1, .85] }); g.rbox(.66, .85, .1, .05, ap, { p: [0, .96, .42], r: [-.05, 0, 0] }); g.rbox(.3, .2, .05, .03, 0x6a4c58, { p: [0, .78, .48] });
      for (const s of [-1, 1]) { g.pill([s * .22, .68, 0], [s * .24, .2, 0], .2, .17, 0x443a50); g.ball(.19, 0x2e2636, { p: [s * .25, .1, .07], s: [1, .62, 1.4] }); g.pill([s * .22, 1.58, .3], [s * .2, 1.3, .44], .035, .035, ap); }
      g.ball(.26, skin, { p: [0, 1.76, .1], s: [1.1, .95, .95], c2: 0xd8b09a }); g.ball(.075, 0xd89880, { p: [0, 1.76, .36] }); for (const s of [-1, 1]) g.pill([0, 1.67, .34], [s * .17, 1.61, .28], .055, .03, 0xa8583a); g.lathe([[0, -.3], [.1, -.27], [.2, -.1], [.21, .02], [0, .06]], 0xa8583a, { p: [0, 1.6, .16], s: [1, 1, .75], c2: 0xc87850, n: 14 }); g.tor(.262, .045, 0x3a3044, { p: [0, 1.86, .1], r: [1.5, 0, 0], n: 18, s: [1.1, 1, 1] }); });
    M.eye(b, [-.13, 1.86, .31], .1, { iris: 0xffa838, lid: skin }); M.eye(b, [.13, 1.86, .31], .1, { iris: 0xffa838, lid: skin }); M.eye(b, [0, 1.12, .47], .11, { iris: 0xffa030, glow: .6, lid: ap });
    M.arm(b, [-.56, 1.36, 0], .36, .36, .16, skin, { be: -.9, wrist: 1.3, key: 'a1', end: (g, l) => { mitt(0x5a4450, 1.9)(g, l); g.pill([0, -l - .1, -.1], [0, -l - .1, .55], .04, .04, 0x6a4c40); g.rbox(.24, .22, .4, .06, 0x9a94a2, { p: [0, -l - .1, .6], r: [0, 1.57, 0] }); } }); M.arm(b, [.56, 1.36, 0], .36, .36, .16, skin, { bx: -.4, be: -.7, wrist: 1.3, key: 'a2', end: mitt(0x5a4450, 1.9) }); M.arm(b, [.46, 1.05, .14], .22, .24, .09, skin, { bx: -.9, be: -.9, wrist: 1.3, key: 'a3', end: mitt(skin, 1.1) });
  },
  wen(M) {
    const skin = 0xe8e0d4, t = 0x3c6478, t2 = 0x74a8b4, b = M.part(null, [0, 0, 0], g => {
      g.lathe([[.5, 0], [.53, .08], [.4, .5], [.27, 1.0], [.22, 1.24], [.1, 1.34], [0, 1.35]], t, { c2: t2, n: 16 }); g.tor(.5, .05, 0xd8d8e0, { p: [0, .08, 0], r: [1.57, 0, 0], n: 20 });
      g.pill([0, 1.3, 0], [0, 1.46, .02], .1, .1, skin); g.ball(.26, skin, { p: [0, 1.66, .05], s: [.95, 1.08, .95] }); g.ball(.29, 0xd4d8e8, { p: [0, 1.74, -.03], s: [1.02, 1, .92] }); for (const s of [-1, 1]) g.tube([[s * .22, 1.76, .02], [s * .33, 1.5, .03], [s * .29, 1.2, .08]], .1, .055, 0xd4d8e8, { n: 7 }); g.ball(.13, 0xd4d8e8, { p: [0, 2.05, -.08] });
      g.tor(.262, .06, 0xa83a5c, { p: [0, 1.7, .06], r: [1.57, 0, 0], n: 18, s: [.96, .97, 1.25] }); g.pill([-.2, 1.68, -.2], [-.32, 1.42, -.3], .06, .035, 0xa83a5c); g.ball(.04, 0xe0a8a0, { p: [0, 1.6, .305] }); smile(g, .06, 1.52, .29, .02); });
    for (const s of [-1, 1]) { const a = M.arm(b, [s * .23, 1.12, .06], .26, .26, .075, t, { bx: -1.1, be: -.9, bz: -.02, c2: t2, wrist: 1.35, key: 'a', end: mitt(skin, 1.15) }); M.eye(a.el, [0, -.34, -.05], .075, { iris: 0x58a0e8, lim: 2 }); }
  },
  pell(M) {
    const skin = 0xd4b4a2, y = 0xc09a48, b = M.part(null, [0, 0, 0], g => {
      g.lathe([[0, .14], [.24, .17], [.28, .32], [.2, .54], [.1, .62], [0, .63]], y, { c2: 0xe0be68, n: 14 }); g.rbox(.13, .12, .03, .02, 0x8a5a78, { p: [.1, .34, .25], r: [0, .3, .2] }); for (const s of [-1, 1]) { g.pill([s * .11, .2, 0], [s * .12, .08, 0], .075, .07, skin); g.ball(.09, 0x6a4a58, { p: [s * .12, .05, .04], s: [1, .6, 1.4] }); g.ball(.07, skin, { p: [s * .32, .88, .01], s: [.5, 1, .8] }); }
      g.ball(.33, skin, { p: [0, .9, .02], s: [1.05, .95, .97], c2: 0xecd0be }); g.ball(.31, 0x503650, { p: [0, 1.0, -.06], s: [1.06, .92, .95] }); for (let i = 0; i < 7; i++) { const a = i * .9; g.pill([C(a) * .16, 1.2, S(a) * .14 - .04], [C(a) * .28, 1.36 + (i % 3) * .05, S(a) * .24 - .04], .085, .025, 0x684668, { n: 6 }); }
      smile(g, .12, .75, .32, .04); teeth(g, 2, .03, .765, .325, .04, { bow: 0 }); g.ball(.035, 0xe8a090, { p: [.01, .84, .345] }); });
    M.eye(b, [-.12, .95, .24], .115, { iris: 0x6a50b8 }); M.eye(b, [.14, .94, .24], .09, { iris: 0x6a50b8 }); M.eye(b, [.02, 1.11, .23], .06, { iris: 0x6a50b8 }); for (const s of [-1, 1]) M.arm(b, [s * .2, .5, .02], .13, .14, .055, y, { bz: .5, c2: skin, wrist: 1.2, key: 'a', end: mitt(skin, .85) });
  },
  odo(M) {
    const skin = 0xccb49c, k = 0x5a5046, b = M.part(null, [0, 0, 0], g => {
      g.lathe([[.4, .02], [.42, .1], [.42, .45], [.34, .85], [.22, 1.05], [0, 1.1]], 0x6c6c54, { c2: 0xa09a74, n: 16 }); g.tor(.4, .035, 0xc8a860, { p: [0, .48, 0], r: [1.57, 0, 0], n: 18 }); g.ball(.25, skin, { p: [0, 1.24, .05], s: [1, .98, .95] }); g.ball(.085, 0xd89c88, { p: [0, 1.25, .3] });
      g.lathe([[0, -.62], [.07, -.56], [.2, -.22], [.25, 0], [.2, .1], [0, .12]], 0xe4dccc, { p: [0, 1.14, .16], s: [1, 1, .62], n: 14, c2: 0xf4eee0 }); for (const s of [-1, 1]) g.pill([0, 1.17, .33], [s * .15, 1.13, .28], .05, .035, 0xf4eee0);
      g.lathe([[.27, -.04], [.44, -.03], [.45, .02], [.27, .04]], k, { p: [0, 1.42, .02], n: 20 }); g.lathe([[.27, 0], [.29, .2], [.26, .4], [.12, .47], [0, .47]], k, { p: [0, 1.42, .02], n: 16, c2: 0x786c5e }); g.tor(.285, .035, 0x9a4a50, { p: [0, 1.48, .02], r: [1.57, 0, 0], n: 18 }); });
    M.eye(b, [-.1, 1.32, .23], .06, { iris: 0x8a6240, lid: skin }); M.eye(b, [.1, 1.32, .23], .06, { iris: 0x8a6240, lid: skin }); M.eye(b, [0, 1.68, .26], .13, { iris: 0xb07a4a, lid: k }); for (const s of [-1, 1]) M.arm(b, [s * .34, .9, 0], .26, .27, .09, 0x6c6c54, { bz: .28, c2: 0xa09a74, wrist: 1.3, key: 'a', end: mitt(skin, 1.15) });
  },
}; const C = Math.cos, S = Math.sin; export const NPCLOOK = LOOK;
export class Npc {
  constructor(R, o) { this.R = R; this.G = R.G; this.o = o; this.pos = V(o.at[0], 0, o.at[1]); this.pos.y = R.ground(o.at[0], o.at[1]); const M = this.model = new Model('npc_' + o.look); LOOK[o.look](M); R.g.add(M.root); this.def = { fly: undefined, gait: 6 }; this.t = Math.random() * 9; this.seed = 1; this.state = 'move'; this.st = 0; this.atk = null; this.spd = 0; this.yaw = o.ry || 0; this.goal = null; this.head = V(); this.queue = []; R.npcs = R.npcs || {}; R.npcs[o.look] = this; R.cyl(this.pos.x, this.pos.z, this.pos.y, this.pos.y + 1.6, .28, { dyn: 1 }); this.col = R.dyn[R.dyn.length - 1]; this.T = R.thing({ pos: V(this.pos.x, this.pos.y + 1.2, this.pos.z), r: .9, use: () => this.talk() }); R.ups.push(dt => this.update(dt)); this.near = false; }
  height() { return { maud: 2.45, harrow: 2.35, wen: 2.45, pell: 1.75, odo: 2.25 }[this.o.look]; }
  say(l) { this.queue = Array.isArray(l) ? [...l] : [l]; this.next(); }
  next() { const l = this.queue.shift(); if (!l) return; this.G.speaker = this; this.G.ui.speak(this.o.name, this.sp ||= V(), l); this.G.ui.sp.pitch = { maud: 1.1, harrow: .6, wen: 1.4, pell: 2, odo: .85 }[this.o.look]; }
  talk() { if (this.G.speaker === this && this.G.ui.sp) { this.G.ui.sp.s = 0; return; } const l = this.o.lines(this.G, this); if (l) this.say(l); }
  walk(x, z) { this.goal = V(x, 0, z); }
  update(dt) {
    this.t += dt; const P = this.G.player.feet; let sp = 0; if (this.goal) { const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z, d = Math.hypot(dx, dz); if (d < .2) this.goal = null; else { sp = Math.min(2.6, d * 3); this.pos.x += dx / d * sp * dt; this.pos.z += dz / d * sp * dt; this.pos.y = this.R.ground(this.pos.x, this.pos.z, this.pos.y + .8); this.yaw += angDiff(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 5); } } const d = this.pos.distanceTo(P); if (!this.goal && d < 7) this.yaw += angDiff(this.yaw, Math.atan2(P.x - this.pos.x, P.z - this.pos.z)) * Math.min(1, dt * 2.5); this.spd = damp(this.spd, sp, 6, dt); if (d < 26) animate(this, dt, d < 14 ? this.G.player.head : null);
    this.model.root.position.copy(this.pos); this.model.root.rotation.y = this.yaw; this.T.pos.set(this.pos.x, this.pos.y + 1.1, this.pos.z); this.col.x = this.pos.x; this.col.z = this.pos.z; if (this.sp) this.sp.set(this.pos.x, this.pos.y + this.height() + .32, this.pos.z); if (d < 3.2 && !this.near && !this.goal && !this.G.ui.sp && this.G.playing) { this.near = true; this.talk(); } if (d > 9) { this.near = false; if (this.G.speaker === this && d > 13 && this.G.ui.sp) this.G.ui.sp.s = 0; }
  }
}
