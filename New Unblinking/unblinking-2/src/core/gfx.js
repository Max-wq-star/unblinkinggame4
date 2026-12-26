// One shader for the whole world: vertex colours, nine surfaces, sun, sky, 4 point lights, reflections, fog.
// Each vertex names its surface; the pixel shader adds that surface's grain, shine and creases.
import * as THREE from 'three';
import { V, rand } from './util.js';
export const U = {
  uTime: { value: 0 }, uSunDir: { value: V(.3, .8, .4).normalize() }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uSky: { value: new THREE.Color(.3, .3, .4) }, uGnd: { value: new THREE.Color(.2, .1, .2) }, uRim: { value: new THREE.Color(.3, .2, .5) },
  uFogCol: { value: new THREE.Color(.1, 0, .1) }, uFog: { value: new THREE.Vector2(15, 90) },
  uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 1)) }, uLC: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) },
};
// Surfaces. scale (tiles per metre), bump, gloss, reflectance, metalness, colour variation, light wrap, saturation
//        0 skin 1 stone 2 wood/bark 3 metal 4 cloth 5 soil 6 leaf 7 wet 8 bone
const MT = [[3.1, .5, .36, .045, 0, .55, .5, .56], [.62, 1.2, .3, .035, 0, .75, .12, .6], [.8, 1.35, .2, .03, 0, .85, .15, .68], [2.6, .5, .6, .5, 1, .4, .05, .5], [4.2, .6, .12, .02, 0, .5, .3, .7], [.34, .8, .16, .02, 0, .6, .15, .55], [1.6, .5, .34, .04, 0, .45, .7, .66], [3, .12, .93, .07, 0, .25, .3, .9], [3.5, .5, .5, .05, 0, .45, .25, .75]];
const row = (n, f) => `const vec4 ${n}[9]=vec4[9](${MT.map(m => `vec4(${f(m).map(v => v.toFixed(3)).join(',')})`).join(',')});`;
export const DETAIL = { value: null };
const VERT = `
attribute vec4 aCol; attribute vec4 aMat; uniform float uTime,uSway;
${row('MA', m => m.slice(0, 4))} ${row('MB', m => m.slice(4, 8))}
varying vec3 vP,vN,vW,vC; varying vec4 vS; varying vec2 vG; varying float vD; flat varying vec4 vA; flat varying float vL;
void main(){
 vec4 p=vec4(position,1.); vec3 n=normal; int m=int(aMat.x+.5);
 #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
 #endif
 vec4 w=modelMatrix*p;
 if(uSway>0.){ float s=uSway*max(position.y,0.); w.x+=sin(uTime*1.3+w.x*.35+w.z*.2)*s; w.z+=cos(uTime*1.1+w.z*.4)*s*.7; }
 vP=p.xyz*MA[m].x; vN=n; vW=w.xyz; vA=vec4(MA[m].y,MA[m].z,MA[m].w,MB[m].x); vS=MB[m]; vS.x=1.-aMat.y/255.; vL=float(m);
 vec3 c=aCol.rgb*aCol.rgb; float l=dot(c,vec3(.3,.6,.1)); vC=mix(vec3(l),c,mix(MB[m].w,1.,min(aCol.a*1.5,1.))); vG=vec2(aCol.a,0.);
 vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv;
}`;
const FRAG = `
uniform float uFade,uFlash,uGlow,uLow; uniform vec3 uSunDir,uSunCol,uSky,uGnd,uRim,uFogCol,uTint,uFlashCol; uniform vec2 uFog; uniform vec4 uLP[4]; uniform vec3 uLC[4]; uniform highp sampler2DArray uDet; uniform highp mat4 modelMatrix;
varying vec3 vP,vN,vW,vC; varying vec4 vS; varying vec2 vG; varying float vD; flat varying vec4 vA; flat varying float vL;
void main(){
 if(uFade<1.){ float h=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))); if(h>uFade) discard; }
 vec3 no=normalize(vN);
 #ifdef DOUBLE_SIDED
  if(!gl_FrontFacing&&vL!=6.) no=-no;
 #endif
 // surface detail: height in alpha, slopes in rg
 vec3 dn; float h;
 if(vL==5.){ vec4 a=texture(uDet,vec3(vP.xz,5.)),b=texture(uDet,vec3(vP.xz*4.7+.3,5.)); vec2 g=a.rg+b.rg-1.; dn=vec3(g.x,0.,g.y)*1.4; h=a.a*.6+b.a*.4; }
 else if(uLow>.5){ vec3 b=abs(no); vec4 t; if(b.y>b.x&&b.y>b.z){ t=texture(uDet,vec3(vP.xz,vL)); dn=vec3(t.r*2.-1.,0.,t.g*2.-1.); } else if(b.x>b.z){ t=texture(uDet,vec3(vP.zy,vL)); dn=vec3(0.,t.g*2.-1.,t.r*2.-1.); } else { t=texture(uDet,vec3(vP.xy,vL)); dn=vec3(t.r*2.-1.,t.g*2.-1.,0.); } h=t.a; }
 else { vec3 b=no*no; b*=b; b/=b.x+b.y+b.z; vec4 x=texture(uDet,vec3(vP.zy,vL)),y=texture(uDet,vec3(vP.xz,vL)),z=texture(uDet,vec3(vP.xy,vL)); vec2 gx=(x.rg*2.-1.)*b.x,gy=(y.rg*2.-1.)*b.y,gz=(z.rg*2.-1.)*b.z; dn=vec3(gy.x+gz.x,gx.y+gz.y,gx.x+gy.y); h=x.a*b.x+y.a*b.y+z.a*b.z; }
 vec3 n=normalize(mat3(modelMatrix)*normalize(no-dn*vA.x));
 vec3 v=normalize(cameraPosition-vW); float ao=vS.x*(.72+.28*smoothstep(.1,.5,h)), nv=clamp(dot(n,v),0.,1.);
 vec3 c=vC*uTint*(1.+(h-.5)*2.*vS.y); float gl=clamp(vA.y+(h-.5)*.35*(1.-vA.y),.02,.97), e=exp2(1.+9.5*gl), sk=e*.05+.12, w=vS.z;
 vec3 F0=mix(vec3(vA.z),c*1.5+.04,vA.w);
 vec3 sky=mix(vec3(dot(uSky,vec3(.33))),uSky,.62), gnd=mix(vec3(dot(uGnd,vec3(.33))),uGnd,.7);
 float d=dot(n,uSunDir), s=clamp((d+w)/(1.+w),0.,1.); vec3 L=uSunCol*s*1.32*mix(1.,ao,.6)+mix(gnd,sky,n.y*.5+.5)*ao*.8; vec3 S=uSunCol*pow(clamp(dot(n,normalize(uSunDir+v)),0.,1.),e)*sk*step(0.,d);
 if(vL==0.) L+=uSunCol*vec3(.16,.03,.02)*smoothstep(-.45,.1,d)*smoothstep(.55,.0,d);
 for(int i=0;i<4;i++){ vec3 l=uLP[i].xyz-vW; float q=length(l); if(q>uLP[i].w) continue; l/=max(q,.01); float a=1.-q/uLP[i].w; a*=a; float k=dot(n,l); L+=uLC[i]*a*clamp((k+w)/(1.+w),0.,1.)*1.1*mix(1.,ao,.5); if(uLow<.5&&k>0.) S+=uLC[i]*a*pow(clamp(dot(n,normalize(l+v)),0.,1.),e)*sk; }
 float fr=pow(1.-nv,5.); vec3 r=reflect(-v,n); vec3 env=mix(gnd*.6,sky*1.1,smoothstep(-.35,.5,r.y))+uSunCol*pow(clamp(dot(r,uSunDir),0.,1.),3.+20.*gl)*.7;
 vec3 o=c*(1.-vA.w*.72)*L+S*F0*9.+env*(F0+(1.-F0)*fr*gl*gl)*ao*(.25+.9*gl)+uRim*pow(1.-nv,4.)*.2*ao;
 o+=c*vG.x*4.2*uGlow; o=mix(o,uFlashCol,uFlash);
 float f=clamp((vD-uFog.x)/(uFog.y-uFog.x),0.,1.); o=mix(o,uFogCol,f*f*(3.-2.*f)*(1.-min(vG.x*uGlow,.85)*.75));
 o=max(o,0.); o=o*(1.+o*.2)/(1.+o*.62); // soft highlight roll-off
 gl_FragColor=vec4(o,1.);
 #include <colorspace_fragment>
}`;
export const LOW = { value: 0 };
export function makeMat(o = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: { ...U, uDet: DETAIL, uLow: LOW, uSway: { value: o.sway || 0 }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color(1, .9, .8) }, uFade: { value: 1 }, uGlow: { value: o.glow ?? 1 }, uTint: { value: new THREE.Color(1, 1, 1) } },
  });
}
export const worldMat = makeMat(), worldMat2 = makeMat({ double: true });
export const addMat = (color, opacity = 1, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, ...o });

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _s = V(), _a = V(), _b = V(), _c = V();
const col = {}; const rgb = c => Array.isArray(c) ? c : (col[c] ||= [(c >> 16) & 255, (c >> 8) & 255, c & 255]);
export function mat(p, r, s) { _p.set(...(p || [0, 0, 0])); _q.setFromEuler(_e.set(...(r || [0, 0, 0]))); if (typeof s === 'number') _s.set(s, s, s); else _s.set(...(s || [1, 1, 1])); return new THREE.Matrix4().compose(_p, _q, _s); }
// which surface a colour belongs to, unless the model says otherwise
const GOLD = new Set([0xd8b058, 0xe8b848, 0xf0c050, 0xf0d070, 0xe0c070, 0x9a8450, 0xc8a050, 0xd8b060]);
export const colRGB = rgb;
export function matFor(g, c, glow = 0) { if (glow > .3) return 7; if (g.mtc && g.mtc[c] !== undefined) return g.mtc[c]; if (GOLD.has(c)) return 3; if (g.mt !== undefined) return g.mt; const [r, G, b] = rgb(c); return G > r * 1.08 && G > b * 1.02 ? 6 : r > b * 1.12 && r + G + b < 420 ? 2 : 1; }
const cache = new Map();
const prim = (k, f) => { let g = cache.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); cache.set(k, g); } return g; };
// Geometry accumulator. Colours are sRGB hex; c2 makes a bottom-to-top gradient; glow 0..1 emits light.
export class Geo {
  static low = false; // while true, shapes are built coarse, for scenery seen from far away
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
  add(g, c, o = {}) {
    const pos = g.attributes.position, nor = g.attributes.normal, m = o.m || mat(o.p, o.r, o.s); _n.getNormalMatrix(m);
    const A = rgb(c), B = o.c2 !== undefined ? rgb(o.c2) : A, gl = (o.glow || 0) * 255, flat = o.flat, jit = o.jit ?? .07, ns = o.noise || 0, mt = o.mt ?? matFor(this, c, o.glow);
    let lo = 0, hi = 1; if (B !== A) { g.boundingBox || g.computeBoundingBox(); lo = g.boundingBox.min.y; hi = g.boundingBox.max.y - lo || 1; }
    const v = [_a, _b, _c];
    for (let i = 0; i < pos.count; i += 3) {
      const base = this.p.length;
      for (let k = 0; k < 3; k++) {
        const w = v[k].fromBufferAttribute(pos, i + k); const t = (w.y - lo) / hi;
        if (ns) { const h = 1 + ns * (Math.sin(w.x * 9.1 + w.y * 7.3) * Math.cos(w.z * 8.7 + w.y * 5.1)); w.multiplyScalar(h); }
        w.applyMatrix4(m); this.p.push(w.x, w.y, w.z);
        const j = 1 + (flat ? 0 : (Math.sin(w.x * 5.3 + w.y * 11.7 + w.z * 7.9) * jit));
        this.c.push(Math.min(255, (A[0] + (B[0] - A[0]) * t) * j), Math.min(255, (A[1] + (B[1] - A[1]) * t) * j), Math.min(255, (A[2] + (B[2] - A[2]) * t) * j), gl); this.m.push(mt, o.ao ? o.ao * 255 : 0);
        if (!flat) { _p.fromBufferAttribute(nor, i + k).applyMatrix3(_n).normalize(); this.n.push(_p.x, _p.y, _p.z); }
      }
      if (flat) {
        _b.sub(_a); _c.sub(_a); _p.crossVectors(_b, _c).normalize(); for (let k = 0; k < 3; k++) this.n.push(_p.x, _p.y, _p.z);
        const f = 1 + (Math.sin(i * 12.9898 + this.p[base] * 3) * jit * 1.6); for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) { const ix = this.c.length - 12 + k * 4 + q; this.c[ix] = Math.min(255, this.c[ix] * f); }
      }
    }
    return this;
  }
  merge(o, m, tint) {
    _n.getNormalMatrix(m); const T = tint || [1, 1, 1], P = o.p, N = o.n, C = o.c; for (const v of o.m) this.m.push(v);
    for (let i = 0, j = 0; i < P.length; i += 3, j += 4) {
      _a.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); this.p.push(_a.x, _a.y, _a.z); _a.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(_n).normalize(); this.n.push(_a.x, _a.y, _a.z);
      this.c.push(Math.min(255, C[j] * T[0]), Math.min(255, C[j + 1] * T[1]), Math.min(255, C[j + 2] * T[2]), C[j + 3]);
    } return this;
  }
  // push the surface in and out with solid noise and relight it: turns tidy shapes into weathered ones. from = first vertex
  rough(a, f, from = 0) {
    const P = this.p, N = this.n, n = P.length / 3, acc = new Map(), key = i => (P[i * 3] * 500 | 0) + ',' + (P[i * 3 + 1] * 500 | 0) + ',' + (P[i * 3 + 2] * 500 | 0), nz = (x, y, z) => Math.sin(x * 1.7 + Math.sin(y * 2.3 + z)) * Math.sin(y * 1.3 + Math.sin(z * 1.9 + x * .7)) + .5 * Math.sin(x * 4.1 + z * 2.7 + 1.3 * Math.sin(y * 3.7)) * Math.sin(z * 3.9 - y * 2.9) + .25 * Math.sin(x * 9.1 + y * 7.3) * Math.sin(z * 8.7 - x * 5.1);
    const keys = []; for (let i = from; i < n; i++) { const k = keys[i] = key(i); let e = acc.get(k); if (!e) acc.set(k, e = [0, 0, 0, 0, 0, 0]); e[0] += N[i * 3]; e[1] += N[i * 3 + 1]; e[2] += N[i * 3 + 2]; } for (let i = from; i < n; i++) { const e = acc.get(keys[i]), l = Math.hypot(e[0], e[1], e[2]) || 1, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (e[6] === undefined) e[6] = nz(x * f, y * f, z * f) * a; const d = e[6] / l; P[i * 3] += e[0] * d; P[i * 3 + 1] += e[1] * d; P[i * 3 + 2] += e[2] * d; const q = 1 + e[6] / a * .16; for (let k = 0; k < 3; k++) this.c[i * 4 + k] = Math.min(255, this.c[i * 4 + k] * q); this.m[i * 2 + 1] = Math.max(this.m[i * 2 + 1], Math.max(0, -e[6] / a) * 110); }
    for (let i = from; i < n; i += 3) { _a.fromArray(P, i * 3); _b.fromArray(P, i * 3 + 3).sub(_a); _c.fromArray(P, i * 3 + 6).sub(_a); _p.crossVectors(_b, _c); for (let k = 0; k < 3; k++) { const e = acc.get(keys[i + k]); e[3] += _p.x; e[4] += _p.y; e[5] += _p.z; } } for (let i = from; i < n; i++) { const e = acc.get(keys[i]), l = Math.hypot(e[3], e[4], e[5]); if (l > 1e-9) { N[i * 3] = e[3] / l; N[i * 3 + 1] = e[4] / l; N[i * 3 + 2] = e[5] / l; } } return this;
  }
  // a mass of single leaves, lit as one soft volume
  leaves(p, R, n, c, size, rnd, sq = .6) {
    const A = rgb(c), low = Geo.low; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996 + rnd(), k = R * (.55 + .5 * rnd()), nx = Math.cos(a) * q, nz = Math.sin(a) * q, x = p[0] + nx * k * 1.2, Y = p[1] + y * k * sq, z = p[2] + nz * k * 1.2, b = rnd() * 6.28, L = size * (.65 + rnd() * .7) * (low ? 1.95 : 1), dx = Math.cos(b) * L, dz = Math.sin(b) * L, dy = -L * (.15 + rnd() * .5), wx = -Math.sin(b) * L * .3, wz = Math.cos(b) * L * .3, v = [[x, Y, z], [x + dx * .5 + wx, Y + dy * .3, z + dz * .5 + wz], [x + dx, Y + dy, z + dz], [x + dx * .5 - wx, Y + dy * .3, z + dz * .5 - wz]], sh = .5 + .5 * (y * .5 + .5) + rnd() * .25; if (low && i % 4) continue; const l = Math.hypot(nx, y + .5, nz); for (const j of [0, 1, 2, 0, 2, 3]) { this.p.push(...v[j]); this.n.push(nx / l, (y + .5) / l, nz / l); this.c.push(Math.min(255, A[0] * sh), Math.min(255, A[1] * sh), Math.min(255, A[2] * sh), 0); this.m.push(6, (1 - (y * .5 + .5)) * 90); } } return this;
  }
  box(w, h, d, c, o = {}) { return this.add(prim('b', () => new THREE.BoxGeometry(1, 1, 1)), c, { flat: 1, ...o, s: mul(o.s, [w, h, d]) }); }
  ball(r, c, o = {}) { const d = Geo.low ? Math.max(0, Math.min(2, (o.d ?? 2) - 1)) : o.d ?? 2; return this.add(prim('i' + d + (o.flat ? 'f' : ''), () => { const g = new THREE.IcosahedronGeometry(1, d); if (!o.flat) { const p = g.attributes.position; g.setAttribute('normal', p.clone()); } return g; }), c, { ...o, s: mul(o.s, [r, r, r]) }); }
  cyl(r1, r2, h, c, o = {}) { const n = o.n || 7; return this.add(prim(`c${r1 / (r2 || 1e-3)}|${!r2}|${n}|${!!o.open}`, () => new THREE.CylinderGeometry(r2 ? r1 / r2 : r1 ? 1 : 0, r2 ? 1 : 0, 1, n, 1, !!o.open)), c, { flat: 1, ...o, s: mul(o.s, [r2 || r1, h, r2 || r1]) }); }
  cone(r, h, c, o = {}) { return this.cyl(0, r, h, c, o); }
  tor(r, t, c, o = {}) { const k = `t${(t / r).toFixed(3)}|${o.n || 14}|${o.arc || 0}`; return this.add(prim(k, () => new THREE.TorusGeometry(1, t / r, o.k || 5, o.n || 14, o.arc || Math.PI * 2)), c, { ...o, s: mul(o.s, [r, r, r]) }); }
  tube(pts, r0, r1, c, o = {}) { // tapered limb through points
    const n = Geo.low ? Math.max(3, Math.ceil((o.n || 6) * .4)) : o.n || 6, up = V(0, 1, .01), P = pts.map(p => V(...p)), rings = [], pos = [], nor = [];
    for (let i = 0; i < P.length; i++) { const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(); const x = V().crossVectors(Math.abs(t.y) > .95 ? V(1, 0, 0) : up, t).normalize(), y = V().crossVectors(t, x); const u = i / (P.length - 1), r = o.rf ? o.rf(u) : r0 + (r1 - r0) * u; rings.push(Array.from({ length: n }, (_, k) => { const a = k / n * 6.2832; const d = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); return [P[i].clone().addScaledVector(d, r), d]; })); }
    const put = (...q) => q.forEach(([p, d]) => { pos.push(p.x, p.y, p.z); nor.push(d.x, d.y, d.z); });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][(k + 1) % n], d = rings[i + 1][k], e = rings[i + 1][(k + 1) % n]; put(a, b, e); put(a, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return this.add(g, c, o);
  }
  // smooth turned shape: profile = [[radius, y], ...] from bottom to top
  lathe(prof, c, o = {}) { const n = Geo.low ? Math.max(5, Math.ceil((o.n || 12) * .45)) : o.n || 12; return this.add(prim(`l${n}|${prof}`, () => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), n)), c, o); }
  // fat round-ended limb from a to b
  pill(a, b, r0, r1, c, o = {}) {
    const A = V(...a), B = V(...b), L = A.distanceTo(B) || 1e-3, k = o.k || 2, pr = []; for (let i = 0; i <= k; i++) { const q = i / k * 1.5708; pr.push([Math.sin(q) * r0, -Math.cos(q) * r0]); } if (o.mid) pr.push([o.mid, L * (o.at ?? .5)]); for (let i = k; i >= 0; i--) { const q = i / k * 1.5708; pr.push([Math.sin(q) * r1, L + Math.cos(q) * r1]); }
    const f = v => +v.toFixed(3); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); return this.lathe(pr.map(v => v.map(f)), c, { n: 8, ...o, m: new THREE.Matrix4().compose(A, q, V(...(o.sq || [1, 1, 1]))) });
  }
  // box with soft corners
  rbox(w, h, d, r, c, o = {}) {
    if (Geo.low) return this.box(w, h, d, c, o); const key = `rb${[w, h, d, r].map(v => v.toFixed(3))}`; return this.add(prim(key, () => { const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], R = H.map(v => Math.min(r, v * .98)), v = [0, 0, 0], n = [0, 0, 0]; for (let i = 0; i < P.count; i++) { for (let k = 0; k < 3; k++) { const t = P.getComponent(i, k), s = Math.sign(t), inn = H[k] - R[k]; v[k] = s * inn; n[k] = Math.abs(t) > .4 ? s : 0; } const l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) { P.setComponent(i, k, v[k] + n[k] / l * R[k]); N.setComponent(i, k, n[k] / l); } } return g; }), c, o);
  }
  tri(pts, c, o = {}) { const g = new THREE.BufferGeometry(), f = []; for (let i = 1; i < pts.length - 1; i++) { f.push(...pts[0], ...pts[i], ...pts[i + 1]); f.push(...pts[0], ...pts[i + 1], ...pts[i]); } g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(f.length), 3)); return this.add(g, c, { flat: 1, ...o }); }
  // an eyeball looking along +Z (or o.r)
  eye(r, o = {}) {
    const M = o.m || mat(o.p, o.r), iris = o.iris ?? 0xc8262e, d = r < .06 ? 1 : 2, k = r < .06 ? 8 : 14, ws = o.w ?? .56;
    const K = Geo.low ? 8 : r < .06 ? 12 : 26, cap = (th, seg) => prim(`cap${th.toFixed(2)}|${seg}|${K}`, () => new THREE.SphereGeometry(1, K, seg, 0, Math.PI * 2, 0, th).rotateX(Math.PI / 2)), fib = (th, c, k, lo, hi, gw) => { const i0 = this.p.length / 3, g = prim(`iris${th.toFixed(2)}|${Geo.low ? 9 : r < .06 ? 14 : 44}`, () => new THREE.SphereGeometry(1, Geo.low ? 9 : r < .06 ? 14 : 44, 2, 0, Math.PI * 2, 0, th).rotateX(Math.PI / 2)); this.add(g, c, { m: at(r * k), jit: 0, glow: gw, mt: 7 }); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), q = Math.hypot(x, y), a = Math.round(Math.atan2(y, x) * 7 + 99), f = q < 1e-3 ? lo : lo + (hi - lo) * Math.abs(Math.sin(a * 127.1 + (q > Math.sin(th) * .8 ? 3 : 0)) * 43.7 % 1); for (let j = 0; j < 3; j++) this.c[(i0 + i) * 4 + j] *= f; } };
    const at = (s, sx = 1) => M.clone().multiply(mat([0, 0, 0], [0, 0, 0], [s * sx, s, s])), gl = o.glow || 0, W = { mt: 7 };
    this.ball(1, o.sclera ?? 0xb9a78e, { m: at(r), d: r < .06 ? 2 : 3, c2: o.sclera2 ?? 0xd6c6ae, jit: .1, glow: o.sg || 0, ...W });
    if (o.back !== undefined) this.add(prim(`back${K}`, () => new THREE.SphereGeometry(1, K, 6, 0, Math.PI * 2, 0, 1.25).rotateX(-Math.PI / 2)), dark(o.back, .82), { m: at(r * 1.012), mt: 0, jit: .12 });
    this.add(cap(ws * 1.5, 2), 0xa88672, { m: at(r * .9995), jit: .25, ...W }); // blood in the white, close to the iris
    this.add(cap(ws * .98, 2), dark(iris, .22), { m: at(r * 1.008), jit: 0, glow: gl * .15, ...W });
    fib(ws * .92, iris, 1.016, .3, .95, gl * .6);
    fib(ws * .6, mixc(iris, 0xffd890, .3), 1.024, .55, 1.15, gl * .75);
    this.add(cap(ws * .4, 1), o.pupil ?? 0x020103, { m: at(r * 1.034, o.slit ? .34 : 1), jit: 0, ...W });
    if (o.lid) { const L = (a, k, th) => this.add(prim(`lid${th}|${k}`, () => { const g = new THREE.SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, th), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), e = Math.max(0, 1 - Math.abs(Math.acos(Math.min(1, y)) - th + .12) * 5); const q = 1 + e * .075 + .02 * Math.sin(P.getX(i) * 9 + y * 14); P.setXYZ(i, P.getX(i) * q, y * q, P.getZ(i) * q); } g.computeVertexNormals(); return g; }), o.lid, { m: M.clone().multiply(mat([0, 0, 0], [a, 0, 0], r * k)), jit: .1, mt: 0, c2: dark(o.lid, .8) }); L(-.3, 1.09, 1.25); L(Math.PI + .3, 1.075, 1.0); }
    return this;
  }
  build() {
    // shared corners are stored once
    const n = this.p.length / 3, g = new THREE.BufferGeometry(), ix = new Uint32Array(n), from = new Uint32Array(n), size = 1 << Math.ceil(Math.log2(n * 2 + 2)), tab = new Int32Array(size).fill(-1), P = new Float32Array(this.p), N8 = new Int8Array(n * 4), C8 = new Uint8Array(n * 4), M8 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N8[i * 4 + k] = this.n[i * 3 + k] * 127; } for (let k = 0; k < 4; k++) C8[i * 4 + k] = Math.max(0, Math.min(255, this.c[i * 4 + k])); M8[i * 4] = this.m[i * 2]; M8[i * 4 + 1] = this.m[i * 2 + 1]; }
    const F = new Uint32Array(P.buffer), N3 = new Uint32Array(N8.buffer), C3 = new Uint32Array(C8.buffer), M3 = new Uint32Array(M8.buffer); let v = 0;
    for (let i = 0; i < n; i++) { let h = Math.imul(F[i * 3], 73856093) ^ Math.imul(F[i * 3 + 1], 19349663) ^ Math.imul(F[i * 3 + 2], 83492791) ^ Math.imul(N3[i], 2654435) ^ C3[i]; h = (h ^ h >>> 15) & size - 1; for (;;) { const q = tab[h]; if (q < 0) { tab[h] = v; from[v] = i; ix[i] = v++; break; } const j = from[q]; if (F[j * 3] === F[i * 3] && F[j * 3 + 1] === F[i * 3 + 1] && F[j * 3 + 2] === F[i * 3 + 2] && N3[j] === N3[i] && C3[j] === C3[i] && M3[j] === M3[i]) { ix[i] = q; break; } h = h + 1 & size - 1; } }
    const p = new Float32Array(v * 3), N = new Int8Array(v * 4), C = new Uint8Array(v * 4), M = new Uint8Array(v * 4), n4 = new Uint32Array(N.buffer), c4 = new Uint32Array(C.buffer), m4 = new Uint32Array(M.buffer); for (let i = 0; i < v; i++) { const j = from[i]; p[i * 3] = P[j * 3]; p[i * 3 + 1] = P[j * 3 + 1]; p[i * 3 + 2] = P[j * 3 + 2]; n4[i] = N3[j]; c4[i] = C3[j]; m4[i] = M3[j]; }
    this.tris = n / 3; return attrs(g, p, N, C, M, v < 65536 ? new Uint16Array(ix) : ix);
  }
  mesh(m = worldMat) { return new THREE.Mesh(this.build(), m); }
}
const mul = (s, b) => s === undefined ? b : typeof s === 'number' ? b.map(v => v * s) : b.map((v, i) => v * s[i]);
export const dark = (c, k) => ((Math.min(255, (c >> 16 & 255) * k) << 16) | (Math.min(255, (c >> 8 & 255) * k) << 8) | Math.min(255, (c & 255) * k)) >>> 0;
export const mixc = (a, b, t) => [16, 8, 0].reduce((v, s) => v | (Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s), 0) >>> 0;
function attrs(g, p, n, c, m, ix) { g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(m, 4, false)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g; }
export const geoCache = new Map(), bake = { Geo: null };
export const cached = (k, f) => { let g = geoCache.get(k); if (!g) { g = unpack(k); if (!g) { const G = new (bake.Geo || Geo)(k.startsWith('hand:') ? .004 : 0); f(G); g = G.build(); } geoCache.set(k, g); } return g; };
// ---- sculpted models and surface textures, made ahead of time by tools/bake.mjs
let store = null; const packed = new Map();
export async function loadModels(url = 'models.bin') { const r = await fetch(url); if (!r.ok) throw new Error('models ' + r.status); store = await r.arrayBuffer(); const L = new DataView(store).getUint32(0, true), base = 4 + L; for (const [k, o, ...a] of JSON.parse(new TextDecoder().decode(new Uint8Array(store, 4, L)))) packed.set(k, [o + base, ...a]); DETAIL.value = detail(new Uint8Array(store, packed.get('*tex')[0], 256 * 256 * 9)); }
function unpack(k) { const e = packed.get(k); if (!e) return null; let [o, nv, ni, lo, s, nl] = e; const al = n => { const q = o; o += n + (4 - n % 4) % 4; return q; }; const P = new Uint16Array(store, al(nv * 6), nv * 3), N = new Int8Array(store.slice(al(nv * 4), o)).subarray(0, nv * 4), C = new Uint8Array(store.slice(al(nv * 4), o)).subarray(0, nv * 4), M = new Uint8Array(store, al(nv * 2), nv * 2), ix = new Uint16Array(store.slice(al(ni * 2), o)).subarray(0, ni), il = new Uint16Array(store.slice(al(nl * 2), o)).subarray(0, nl), p = new Float32Array(nv * 3), m = new Uint8Array(nv * 4); for (let i = 0; i < nv * 3; i++) p[i] = lo[i % 3] + P[i] * s; for (let i = 0; i < nv; i++) { m[i * 4] = M[i * 2]; m[i * 4 + 1] = M[i * 2 + 1]; } const g = attrs(new THREE.BufferGeometry(), p, N, C, m, ix); if (nl) { const q = g.lo = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(new THREE.BufferAttribute(il, 1)); q.boundingSphere = g.boundingSphere; q.hi = g; } return g; }
// swap everything under a node between its near and far models
export function setFar(o, far) { if (o.userData.far === far) return; o.userData.far = far; o.traverse(m => { const g = m.geometry; if (!g) return; if (far ? g.lo : g.hi) m.geometry = far ? g.lo : g.hi; }); }
function detail(h) { const n = 256, D = 9, d = new Uint8Array(n * n * D * 4); for (let k = 0; k < D; k++) { const b = k * n * n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = b + y * n + x, q = i * 4, X = h[b + y * n + (x + 1 & 255)] - h[b + y * n + (x + 255 & 255)], Y = h[b + (y + 1 & 255) * n + x] - h[b + (y + 255 & 255) * n + x]; d[q] = Math.max(0, Math.min(255, 127.5 + X * 1.6)); d[q + 1] = Math.max(0, Math.min(255, 127.5 + Y * 1.6)); d[q + 2] = 0; d[q + 3] = h[i]; } } const t = new THREE.DataArrayTexture(d, n, n, D); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; }

// Dynamic point lights: anyone can ask for a light this frame, the nearest four win.
const want = [];
export function light(p, color, radius, power = 1) { want.push({ p, color, radius, power }); }
export function resolveLights(cam) {
  for (const w of want) w.d = w.p.distanceTo(cam) - w.radius * w.power * .5; want.sort((a, b) => a.d - b.d);
  for (let i = 0; i < 4; i++) { const w = want[i]; if (w) { U.uLP.value[i].set(w.p.x, w.p.y, w.p.z, w.radius); U.uLC.value[i].set(w.color).multiplyScalar(w.power); } else U.uLC.value[i].setRGB(0, 0, 0); } want.length = 0;
}

// Particles: one ring buffer, one draw call
const PN = 700;
export class Particles {
  constructor(scene) {
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(PN * 3); this.col = new Float32Array(PN * 4); this.vel = new Float32Array(PN * 3); this.l = new Float32Array(PN * 4); this.i = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aC', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); g.boundingSphere = new THREE.Sphere(V(), 1e9);
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: { value: 900 } }, vertexShader: 'attribute vec4 aC; varying vec3 vC; uniform float uS; void main(){ vC=aC.rgb; vec4 p=viewMatrix*vec4(position,1.); gl_PointSize=min(aC.a*uS/max(-p.z,.1),90.); if(aC.a<=0.) p.z=9.; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(vC*a*a,a); }' }));
    this.m.frustumCulled = false; scene.add(this.m); this.tmp = new THREE.Color();
  }
  one(p, vx, vy, vz, color, size, life, grav = 0) { const i = this.i = (this.i + 1) % PN; this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([vx, vy, vz], i * 3); this.tmp.set(color); this.col.set([this.tmp.r, this.tmp.g, this.tmp.b, size], i * 4); this.l.set([life, life, size, grav], i * 4); }
  burst(p, color, n = 14, sp = 3, size = .05, life = .6, grav = 4) { for (let i = 0; i < n; i++) { const a = rand(6.283), u = rand(-1, 1), s = Math.sqrt(1 - u * u), v = sp * rand(.3, 1); this.one(p, Math.cos(a) * s * v, u * v + sp * .25, Math.sin(a) * s * v, color, size * rand(.5, 1.3), life * rand(.5, 1.2), grav); } }
  update(dt) {
    const { pos, vel, l, col } = this;
    for (let i = 0; i < PN; i++) { const j = i * 4; if (l[j] <= 0) continue; l[j] -= dt; const k = i * 3; if (l[j] <= 0) { col[j + 3] = 0; continue; } vel[k + 1] -= l[j + 3] * dt; pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt; col[j + 3] = l[j + 2] * Math.min(1, l[j] / l[j + 1] * 1.6); }
    this.g.attributes.position.needsUpdate = this.g.attributes.aC.needsUpdate = true;
  }
}
