import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const turn = (a, b, max) => a + clamp(angDiff(a, b), -max, max);
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const r2 = v => Math.round(v * 100) / 100;
function h2(x, y) { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
export function noise2(x, y) { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v); }
export const fbm = (x, y) => noise2(x, y) * .55 + noise2(x * 2.1 + 7, y * 2.1) * .3 + noise2(x * 4.3, y * 4.3 + 3) * .15;
// squared distance between a point and a segment; writes the closest parameter to segT.t
export const segT = { t: 0 };
const _ab = V(), _ap = V();
export function segPoint2(a, b, p) { _ab.subVectors(b, a); _ap.subVectors(p, a); const l = _ab.lengthSq(); const t = l ? clamp(_ap.dot(_ab) / l, 0, 1) : 0; segT.t = t; return _ap.addScaledVector(_ab, -t).lengthSq(); }
export class Bus { constructor() { this.m = {}; } on(k, f) { (this.m[k] ||= []).push(f); return this; } emit(k, ...a) { for (const f of this.m[k] || []) f(...a); } }

// closest approach of segments p1-q1 and p2-q2, squared; out = nearest point on the first
export function segSeg2(p1, q1, p2, q2, out) {
  const ax = q1.x - p1.x, ay = q1.y - p1.y, az = q1.z - p1.z, bx = q2.x - p2.x, by = q2.y - p2.y, bz = q2.z - p2.z, rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;
  const a = ax * ax + ay * ay + az * az, e = bx * bx + by * by + bz * bz, f = bx * rx + by * ry + bz * rz, cl = v => v < 0 ? 0 : v > 1 ? 1 : v; let s = 0, t = 0;
  if (a < 1e-9) t = e < 1e-9 ? 0 : cl(f / e); else { const c = ax * rx + ay * ry + az * rz; if (e < 1e-9) s = cl(-c / a); else { const b = ax * bx + ay * by + az * bz, d = a * e - b * b; s = d > 1e-9 ? cl((b * f - c * e) / d) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); } } }
  const x = p1.x + ax * s, y = p1.y + ay * s, z = p1.z + az * s; if (out) out.set(x, y, z); return (x - p2.x - bx * t) ** 2 + (y - p2.y - by * t) ** 2 + (z - p2.z - bz * t) ** 2;
}
