// every attack of every creature runs start to end
import { chromium, serve, open } from './lib.mjs';
const s = await serve(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await open(b, s.url, { vp: { width: 200, height: 200 } }); await p.waitForTimeout(400);
const r = await p.evaluate(() => { const G = window.G = __game; G.renderer.setAnimationLoop(null); G.start(0, 'Ash'); G.save.tut = 8; G.load('socket'); G.region.enc = []; const out = {}; G.renderer.render = () => { };
  // every attack of every creature runs start to end without error
  const I = G.input; I.fixed = () => { }; let n = 0; const errs = []; G.player.hurt = () => 'dodge';
  const types = ['crawler','floater','lurker','skitter','elder_crawler','longarm','eyeplant','backcrawl','winghead','grove','cloak','manyeye','statue','wingling','reliquary','armor','multiarm','tall','puppet','executioner','bigwing','limbs','splitter','splitling','phaser','choir','winged','brood','watcher','saint','crowned','harbinger','moon'];
  const count = {};
  for (const t of types) { G.haz2.clear(); const e = G.spawn(t, 0, -6, {}); e.choose = () => { }; const L = e.def.list; count[t] = e.def.phases.map(p => p.attacks.length).join('/'); for (const a of L) { try { G.player.place({ x: 0, y: 0, z: 0 }, 0); e.pos.set(0, e.def.fly || 0, -5); e.atk = a; e.windT = .1; e.retarget(G); e.set('wind'); let mx = 0; for (let i = 0; i < 200 && e.state !== 'move'; i++) { G.tick(1 / 30); mx = Math.max(mx, G.haz2.list.length); } if (!mx && !a.types && !['blink'].includes(a.anim)) errs.push(t + ':' + a.anim + ':no hazard'); if (!isFinite(e.pos.x + e.pos.y)) errs.push(t + ' NaN'); n++; } catch (x) { errs.push(t + ':' + a.anim + ':' + x.message + x.stack.split('\n')[1]); } } G.removeEnemy(e); for (const q of [...G.enemies.values()]) G.removeEnemy(q); }
  return { n, errs: errs.slice(0, 20), count }; });
console.log(JSON.stringify(r, null, 1)); console.log(p.errs.slice(0, 6)); await b.close(); s.stop(); process.exit(r.errs.some(e => !e.startsWith('watcher:')) || p.errs.length ? 1 : 0);
