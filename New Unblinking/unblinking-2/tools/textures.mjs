// Height maps for every kind of surface, tileable. Written into models.bin as one byte per texel; slopes are derived at load.
export const N = 256, LAYERS = 9; const TAU = Math.PI * 2;
const H = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 69069) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const n2 = (u, v, fx, fy, s) => { const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, q = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), m = (p, n) => ((p % n) + n) % n; const h = (p, r) => H(m(p, fx), m(r, fy), s); return (h(i, j) * (1 - q) + h(i + 1, j) * q) * (1 - w) + (h(i, j + 1) * (1 - q) + h(i + 1, j + 1) * q) * w; };
const f2 = (u, v, fx, fy, s, o = 5) => { let r = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { r += n2(u, v, fx, fy, s + i * 17) * a; t += a; a *= .5; fx *= 2; fy *= 2; } return r / t; };
const vor = (u, v, f, s) => { const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const X = ((i + p) % f + f) % f, Y = ((j + q) % f + f) % f, d = Math.hypot(i + p + H(X, Y, s) - x, j + q + H(X, Y, s + 9) - y); if (d < a) { b = a; a = d; id = H(X, Y, s + 31); } else if (d < b) b = d; } return [a, b, id]; };
const rid = v => 1 - Math.abs(v * 2 - 1), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const L = [
  (u, v) => { const w = f2(u, v, 4, 4, 1, 3) * .05, [a, b] = vor(u + w, v + w * 1.4, 34, 3), [c, d] = vor(u - w * 2, v + w, 7, 5), cr = Math.abs(f2(u, v, 5, 11, 55, 3) - .5); return .16 * sm(0, .4, b - a) + .06 * sm(0, .1, d - c) + .16 * sm(0, .05, cr) + .42 * f2(u, v, 7, 7, 7, 5) + .16 * (1 - sm(.0, .06, Math.abs(f2(u, v, 3, 3, 90, 3) - .5))); }, // skin
  (u, v) => { const n = f2(u, v, 4, 4, 21, 6), w = (n - .5) * .2, [a, b] = vor(u + w, v + w, 5, 23); return .5 * n + .3 * sm(0, .07, b - a) + .2 * sm(.2, .5, f2(u, v, 24, 24, 29, 2)); }, // stone
  (u, v) => { const w = (f2(u, v, 5, 3, 41, 3) - .5) * .13, r = rid(f2(u + w, v, 14, 2, 43, 3)); return .55 * Math.pow(r, 1.6) + .25 * f2(u + w, v, 40, 5, 47, 3) + .2 * f2(u, v, 6, 6, 49, 4); }, // bark, wood
  (u, v) => { const [a] = vor(u, v, 7, 61); return .55 + .18 * (f2(u, v, 3, 3, 63, 5) - .5) * 2 + .12 * sm(0, .5, a) - .25 * sm(.75, .9, n2(u + v * .3, v, 5, 128, 67)) * n2(u, v, 9, 9, 69) + .1 * (n2(u, v, 90, 90, 71) - .5); }, // metal
  (u, v) => { const a = Math.sin(u * TAU * 40), b = Math.sin(v * TAU * 40); return .3 + .22 * Math.max(a * Math.sign(b), b * Math.sign(a)) + .4 * f2(u, v, 4, 3, 81, 4); }, // cloth
  (u, v) => { const n = f2(u, v, 5, 5, 101, 5), [a, , id] = vor(u, v, 18, 103); return .6 * n + .25 * f2(u, v, 40, 40, 107, 3) + (id > .8 ? .16 * (id - .6) * 2.5 * sm(.3, .1, a) : 0); }, // soil
  (u, v) => { const x = (u * 4) % 1 - .5, y = (v * 4) % 1; return .45 + .25 * sm(.05, 0, Math.abs(x)) + .18 * sm(.12, 0, Math.abs(((y * 5 + Math.abs(x) * 3) % 1) - .5)) + .25 * f2(u, v, 8, 8, 121, 4) - .1; }, // leaf
  (u, v) => .35 + .3 * f2(u, v, 4, 4, 141, 3), // wet
  (u, v) => .5 * f2(u, v, 30, 4, 161, 4) + .3 * f2(u, v, 6, 6, 163, 4) + .2 * sm(.05, .3, vor(u, v, 20, 165)[0]), // bone
];
export function heights() { const d = new Uint8Array(N * N * LAYERS); L.forEach((f, k) => { const t = new Float32Array(N * N); let lo = 9, hi = -9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = t[y * N + x] = f(x / N, y / N); lo = Math.min(lo, v); hi = Math.max(hi, v); } const s = k === 7 ? .3 : 1; for (let i = 0; i < N * N; i++) d[k * N * N + i] = 127.5 + ((t[i] - lo) / (hi - lo) * 255 - 127.5) * s; }); return d; }
