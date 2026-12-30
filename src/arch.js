import * as THREE from 'three';
import { Clip } from './media.js';
import { LIB } from './glsl.js';
import { TRACKS } from './content.js';
import { clock } from './clock.js';

const V = `varying vec2 vUv; varying float vZ; void main(){vUv=uv;vec4 m=modelViewMatrix*vec4(position,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}`;
const common = LIB + `varying float vZ; uniform sampler2D t; uniform float uFog,uDim,uOn,uSee,uT; uniform vec3 uWash; uniform vec2 uPad;`;
// clip plane: feathered so it comes out of the fog, never a rectangle
const PLANE = common + `void main(){ vec2 q=vUv; vec2 e=min(q,1.-q); float n=(fbm(q*5.+uT*.04)-.5)*.10; vec2 c=(q-.5)*2.; float sd=length(max(abs(c)-vec2(.58,.62),0.)); float a=1.-smoothstep(.02,.40,sd+n);
 vec3 v=texture2D(t,q).rgb; float f=1.-exp(-uFog*uFog*vZ*vZ); v=v*uDim*(1.+.28*smoothstep(.6,1.,uDim)); v=mix(v,GROUND+uWash*.10,f); gl_FragColor=vec4(v,a*(1.-f*.72)*uSee); }`;
const MIRROR = common + `void main(){ vec2 q=vec2(vUv.x,1.-vUv.y); float down=1.-vUv.y; vec3 v=vec3(0.); float rip=(fbm(vec2(vUv.x*3.,down*26.+uT*.25))-.5)*(.03+.07*down); 
 for(int i=0;i<7;i++){float k=float(i)-3.; v+=texture2D(t,clamp(vec2(q.x+rip+k*(.004+.020*down),down*.9+.04+k*k*.004*down),.01,.99),3.).rgb;} v/=7.;
 vec2 c=(vUv-.5)*2.; float a=1.-smoothstep(.45,1.,abs(c.x)); a*=smoothstep(.0,.10,down)*exp(-down*3.4); float f=1.-exp(-uFog*uFog*vZ*vZ); gl_FragColor=vec4(v*uDim*1.15*a*(1.-f*.85)*uSee,1.); }`;
// bloom belongs to the centre clip only: its bright part, thresholded, spread, in its own colour
const BLOOM = common + `void main(){ vec2 q=(vUv-.5)*uPad+.5; vec3 s=vec3(0.); float w=0.; for(int i=0;i<16;i++){ float a=float(i)*2.399, r=sqrt((float(i)+.5)/16.)*.42; vec2 p=q+vec2(cos(a),sin(a))*r; vec2 cl=clamp(p,.03,.97); float in_=exp(-length(p-cl)*7.); vec3 c=texture2D(t,cl,4.).rgb; float l=max(c.r,max(c.g,c.b)); s+=c*smoothstep(.42,.95,l)*in_*(1.-r*1.2); w+=1.-r*1.2; }
 s/=w; vec2 e=min(vUv,1.-vUv); s*=smoothstep(0.,.3,min(e.x,e.y)); gl_FragColor=vec4(s*uDim*uSee,1.); }`;
const WASH = LIB + `uniform vec3 uWash; uniform float uT,uSee; uniform float uK; void main(){ vec2 p=vUv-.5; float h=fbm(vUv*vec2(3.,5.)+vec2(uT*.03,0.)); float g=exp(-dot(p*vec2(1.7,3.4),p*vec2(1.7,3.4))*2.2); gl_FragColor=vec4(uWash*g*(.4+h)*uK*uSee,1.); }`;

const wrap = d => ((d + 4) % 8 + 8) % 8 - 4;
export class Arch {
  constructor() {
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(34, 1.6, .1, 60); this.rot = 0; this.scrollRot = 0; this.off = 0; this.offT = 0; this.vel = 0; this.spin = 0; this.wash = new THREE.Color(TRACKS[0].hue); this.center = 0; this.near = 0;
    this.group = new THREE.Group(); this.scene.add(this.group); const G = new THREE.PlaneGeometry(1, 1);
    const mk = (fs, u, add, w, h, order) => { const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: fs, uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide })); m.scale.set(w, h, 1); m.renderOrder = order; m.frustumCulled = false; return m; };
    this.fog = { value: .1 }; this.see = { value: 1 }; this.uT = { value: 0 }; const wash = { value: this.wash };
    this.back = mk(WASH, { uWash: wash, uT: this.uT, uSee: this.see, uK: { value: .34 } }, true, 24, 9, 0); this.back.position.set(0, .3, -6); this.group.add(this.back);
    this.items = TRACKS.map((k, i) => { const clip = new Clip('loop-' + (i + 1), { mips: true }); const g = new THREE.Group(); const dim = { value: 0 };
      const u = () => ({ t: { value: clip.tex }, uFog: this.fog, uDim: dim, uOn: { value: 0 }, uSee: this.see, uT: this.uT, uWash: wash, uPad: { value: new THREE.Vector2(2, 2) } });
      const pl = mk(PLANE, u(), false, 2.5, 2.5, 2), mi = mk(MIRROR, u(), true, 2.5, 2.2, 1); mi.position.y = -2.22; g.add(pl, mi); this.group.add(g); return { clip, g, pl, mi, dim, hue: new THREE.Color(k.hue) }; });
    const c = this.items[0]; this.bdim = { value: 1 }; this.bloom = mk(BLOOM, { t: { value: c.clip.tex }, uFog: this.fog, uDim: this.bdim, uOn: { value: 0 }, uSee: this.see, uT: this.uT, uWash: wash, uPad: { value: new THREE.Vector2(2.1, 2.1) } }, true, 5.25, 5.25, 50); this.group.add(this.bloom);
  }
  load() { this.items.forEach(i => i.clip.load()); }
  loadFirst() { return this.items[0].clip.load(); }
  resize(view) { this.cam.aspect = view; this.cam.position.set(0, .12, view < 1 ? 7.4 : 6.0); this.cam.updateProjectionMatrix(); this.narrow = view < 1; }
  nudge(n) { this.offT = Math.round(this.offT + this.snapS()) - this.snapS() + n; }
  snapS() { return this.idle ? Math.round(this.scrollRot) : this.scrollRot; }
  update(dt, rise, active) {
    const k = 1 - Math.exp(-dt * (this.dragging ? 22 : 3.1)); // long settle, no overshoot
    let target = this.scrollRot + this.offT; if (!this.dragging && this.idle) target = Math.round(target);
    const prev = this.rot; this.rot += (target - this.rot) * k; const v = Math.abs(this.rot - prev) / Math.max(dt, .001); this.spin += (Math.min(1, v / 5) - this.spin) * (v > this.spin * 5 ? .2 : .045);
    this.uT.value = clock.t; this.fog.value = .072 + this.spin * .085; const c = this.center = ((Math.round(this.rot) % 8) + 8) % 8;
    this.wash.lerp(this.items[c].hue, 1 - Math.exp(-dt * 3)); this.group.position.y = -6.2 * (1 - rise); this.group.rotation.x = (1 - rise) * -.22;
    this.items.forEach((it, i) => { const d = wrap(i - this.rot), a = Math.abs(d), s = Math.sign(d); const e = Math.min(a, 1), far = Math.max(0, a - 1);
      const x = s * (e * 2.42 + 1.86 * (1 - Math.exp(-far * .85)) * 1.42), z = .55 * (1 - e) - e * 1.25 - far * 2.05, y = -.10 * e - far * .13;
      it.g.position.set(x, y + .32, z); it.g.rotation.y = -s * (e * .62 + (1 - Math.exp(-far)) * .42); it.pl.renderOrder = 20 - a * 2; it.mi.renderOrder = 10 - a; it.dim.value = (a < 1 ? 1 - .56 * a : .44 * Math.exp(-far * .55)) * (1 - this.spin * .45); it.g.visible = a < 3.7 && it.clip.seen;
      const on = active && i === c; it.clip.play(on); if (on || !it.clip.seen) it.clip.update(); });
    const m = this.items[c], dd = Math.abs(wrap(c - this.rot)); this.bloom.position.copy(m.g.position); this.bloom.position.z += .02; this.bloom.rotation.y = m.g.rotation.y; this.bloom.material.uniforms.t.value = m.clip.tex; this.bloom.visible = m.clip.seen; this.bdim.value = Math.max(0, 1 - dd * 2.1) * (1.5 + .35 * clock.pulse);
  }
  quiet() { this.items.forEach(i => i.clip.play(false)); }
}
