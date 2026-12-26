// Sky dome, stars, and the Moon - an enormous eye that drifts, blinks and follows you.
import * as THREE from 'three';
import { V, noise2, rand, damp, rng } from '../core/util.js';
import { U } from '../core/gfx.js';
let noiseTex;
export function getNoise() {
  if (noiseTex) return noiseTex; const N = 256, d = new Uint8Array(N * N * 4);
  const tile = (x, y, f, o) => { const u = x / N * f, v = y / N * f, a = u / f, b = v / f, n = (p, q) => noise2(p + o, q + o); return (n(u, v) * (1 - a) + n(u - f, v) * a) * (1 - b) + (n(u, v - f) * (1 - a) + n(u - f, v - f) * a) * b; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = 255 * (tile(x, y, 5, 40) * .5 + tile(x, y, 11, 80) * .3 + tile(x, y, 27, 120) * .2); d[i + 1] = 255 * tile(x, y, 40, 200); d[i + 2] = 255 * tile(x, y, 9, 300); d[i + 3] = 255; }
  noiseTex = new THREE.DataTexture(d, N, N); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.magFilter = THREE.LinearFilter; noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true; return noiseTex;
}
// Shared eye shader; used for the moon on a quad and for the final boss
const EYE = `
vec3 eyeColor(vec2 p,vec2 look,float blink,sampler2D T,vec3 iris,float rage,float t){
 float r=length(p); float a=atan(p.y,p.x);
 vec3 sc=mix(vec3(.86,.78,.70),vec3(.62,.36,.40),smoothstep(.45,1.,r));
 float vn=texture2D(T,vec2(a*.4775,r*.55)).g; float vv=texture2D(T,p*.9+3.).r; float vein=smoothstep(.10,.0,abs(vn-.5+(vv-.5)*.5))*smoothstep(.35,.95,r);
 sc=mix(sc,vec3(.55,.05,.10),vein*(.55+rage*.45)); sc*=.72+.28*vv*1.6;
 vec2 q=p-look*.42*(1.-r*.2); float ir=length(q); float ia=atan(q.y,q.x);
 float f=texture2D(T,vec2(ia*.9549,ir*.35+.1)).g*.6+texture2D(T,vec2(ia*.4775+.3,ir*.8)).b*.6;
 vec3 ic=iris*(.35+f*1.15)*(1.-smoothstep(.30,.44,ir)*.55)+vec3(1.,.62,.25)*smoothstep(.24,.13,ir)*.8*f;
 float R=.43; sc=mix(ic,sc,smoothstep(R-.015,R+.02,ir)); sc*=1.-.55*smoothstep(.06,.0,abs(ir-R));
 float pr=.15+.02*sin(t*.7)+rage*-.05; float pu=length(q*vec2(1.+rage*1.8,1.)); sc=mix(vec3(.012,.0,.02),sc,smoothstep(pr-.01,pr+.012,pu));
 sc+=vec3(1.,.95,.9)*smoothstep(.055,.03,length(q-vec2(-.13,.15)))*.8;
 float lid=mix(1.25,-.02,blink); float top=lid*(1.-p.x*p.x*.45), bot=-lid*(1.-p.x*p.x*.35);
 float cover=max(smoothstep(top-.01,top+.01,p.y),smoothstep(bot+.01,bot-.01,p.y));
 vec3 skin=mix(vec3(.20,.07,.20),vec3(.35,.13,.24),texture2D(T,vec2(p.x*.6,p.y*1.4)).r)*(.55+.45*smoothstep(1.,.0,abs(p.y)));
 skin*=.6+.4*smoothstep(0.,.12,min(abs(p.y-top),abs(p.y-bot)));
 return mix(sc,skin,cover);
}`;
export const eyeUniforms = () => ({ T: { value: getNoise() }, look: { value: new THREE.Vector2() }, blink: { value: 0 }, iris: { value: new THREE.Color(.62, .06, .16) }, rage: { value: 0 }, uTime: U.uTime, fade: { value: 1 } });
export function makeEyeBall(r) { // true 3D version for the final fight; local +Z is the gaze centre
  const u = eyeUniforms(); u.flash = { value: 0 };
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `uniform sampler2D T; uniform vec2 look; uniform float blink,rage,uTime,flash,fade; uniform vec3 iris; varying vec3 vP,vN,vV; ${EYE}
  void main(){ vec3 c; if(vP.z>0.) c=eyeColor(vP.xy,look,blink,T,iris,rage,uTime); else { float n=texture2D(T,vP.xy*.8).r; c=mix(vec3(.42,.16,.2),vec3(.18,.05,.14),n); } float l=.45+.55*max(0.,vN.y*.5+.5); float rim=pow(1.-max(dot(vN,vV),0.),3.); c=c*l+vec3(.6,.12,.35)*rim*.8; c=mix(c,vec3(1.,.95,.8),flash); gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` })); return m;
}
export class Sky {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g);
    this.u = { T: { value: getNoise() }, uTime: U.uTime, h: { value: new THREE.Color() }, m: { value: new THREE.Color() }, z: { value: new THREE.Color() }, c: { value: new THREE.Color() }, cl: { value: .6 }, md: { value: V(0, .4, -1).normalize() } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D T; uniform float uTime,cl; uniform vec3 h,m,z,c,md; varying vec3 d;
    void main(){ vec3 n=normalize(d); float y=n.y; vec3 k=mix(h,m,smoothstep(-.02,.28,y)); k=mix(k,z,smoothstep(.22,.8,y));
     vec2 p=n.xz/(abs(y)+.28); float a=texture2D(T,p*.11+uTime*.0009).r, b=texture2D(T,p*.23-uTime*.0013+a*.12).r; float q=smoothstep(.46,.78,a*.6+b*.55)*cl*smoothstep(-.02,.12,y);
     k=mix(k,c*(.55+b*.9),q); float g=max(0.,dot(n,md)); k+=c*pow(g,9.)*.55; k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)*.006; gl_FragColor=vec4(max(k,0.),1.);
     #include <colorspace_fragment>
    }` })); this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.g.add(this.dome);
    const R = rng(9), pos = [], sc = []; for (let i = 0; i < 700; i++) { const y = R() ** .7, a = R() * 6.283, s = Math.sqrt(1 - y * y); pos.push(Math.cos(a) * s * 380, y * 380, Math.sin(a) * s * 380); sc.push(1 + R() * 2.5); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('s', new THREE.Float32BufferAttribute(sc, 1));
    this.su = { uTime: U.uTime, a: { value: 1 }, eye: { value: 0 } };
    this.stars = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: this.su, vertexShader: 'attribute float s; uniform float uTime,eye; varying float v; void main(){ v=.45+.55*sin(uTime*(.3+s*.4)+s*40.); gl_PointSize=s*(1.6+eye*7.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float a,eye; varying float v; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p); float k=max(0.,1.-d)*(.4+.6*v); if(eye>.5){ float open=max(.08,v); float lid=smoothstep(.0,.15,open*(1.-p.x*p.x)*.7-abs(p.y)); k=lid*(1.-smoothstep(.12,.22,d))*.0+lid*(d<.2?.05:.9); } gl_FragColor=vec4(vec3(1.,.86,.95)*k*a,1.); }' })); this.stars.renderOrder = -9; this.stars.frustumCulled = false; this.g.add(this.stars);
    this.mu = eyeUniforms(); this.mu.halo = { value: new THREE.Color(.7, .1, .35) };
    this.moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: this.mu, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D T; uniform vec2 look; uniform float blink,rage,uTime,fade; uniform vec3 iris,halo; varying vec2 vU; ${EYE}
    void main(){ vec2 p=vU*1.6; float r=length(p); float ed=smoothstep(1.,.985,r); vec3 c=vec3(0.); if(r<1.) c=eyeColor(p,look,blink,T,iris,rage,uTime)*(1.-.45*smoothstep(.6,1.,r)); float g=pow(max(0.,1.6-r)/.6,2.6)*.55*(1.-ed); gl_FragColor=vec4(mix(halo,c,ed),max(ed,g)*fade);
     #include <colorspace_fragment>
    }` })); this.moon.renderOrder = -8; this.moon.frustumCulled = false; this.g.add(this.moon); this.nextBlink = 6; this.bt = 9; this.t = 0; this.tl = V(); this.lidded = 0;
  }
  set(s) { // {h,m,z,c,cl,stars,moon:{az,el,size,iris},sun,sky,gnd,rim,fog:[n,f]}
    this.u.h.value.set(s.h); this.u.m.value.set(s.m); this.u.z.value.set(s.z); this.u.c.value.set(s.c); this.u.cl.value = s.cl ?? .7; this.su.a.value = s.stars ?? 1;
    const M = s.moon || {}, az = M.az ?? 0, el = M.el ?? .5; this.u.md.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); this.moon.position.copy(this.u.md.value).multiplyScalar(360); const z = (M.size ?? 190) * 1.6; this.moon.scale.set(z, z, 1); this.g.updateMatrixWorld(true); this.moon.lookAt(this.g.position); this.moon.visible = M.hide !== true; this.mu.iris.value.set(M.iris ?? 0xb02a3e); this.mu.halo.value.set(M.halo ?? 0x8a1f55); this.mu.fade.value = 1;
    U.uSunDir.value.copy(this.u.md.value).lerp(V(.3, 1, .4), .45).normalize(); U.uSunCol.value.set(s.sun ?? 0xc9a0c0).multiplyScalar(s.sunK ?? 1.5); U.uSky.value.set(s.sky ?? 0x5a4a7a).multiplyScalar(s.skyK ?? 1.3); U.uGnd.value.set(s.gnd ?? 0x3a2038); U.uRim.value.set(s.rim ?? 0x9a5aa8); U.uFogCol.value.set(s.fogc ?? s.h); U.uFog.value.set(...(s.fog || [14, 95]));
  }
  update(dt, cam, headDir) {
    this.g.position.copy(cam); this.t += dt; this.bt += dt; if (this.t > this.nextBlink) { this.t = 0; this.bt = 0; this.nextBlink = rand(7, 22); }
    const b = this.bt < 1.5 ? Math.sin(Math.min(1, this.bt / 1.5) * Math.PI) ** .6 : 0; this.mu.blink.value = Math.max(this.lidded, b, .06 + .05 * Math.sin(U.uTime.value * .11));
    // the pupil drifts, then slides toward wherever the player is standing/looking
    const w = U.uTime.value, k = .5 + .5 * Math.sin(w * .07); const tx = Math.sin(w * .13) * .6 * (1 - k) + headDir.x * -.5 * k + cam.x * -.006, ty = -.55 * k + Math.cos(w * .17) * .4 * (1 - k); this.mu.look.value.x = damp(this.mu.look.value.x, tx, .9, dt); this.mu.look.value.y = damp(this.mu.look.value.y, ty, .9, dt);
  }
}
