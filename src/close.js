import * as THREE from 'three';
import { VERT, LIB } from './glsl.js';
import { Clip } from './media.js';
import { clock } from './clock.js';
const FRAG = LIB + `uniform sampler2D t; uniform float uView,uAsp,uDim,uLamp,uT,uPulse,uSee; void main(){ vec2 f=uView<1.?vec2(.68,.5):vec2(.56,.42); vec2 uv=cover(vUv,uView,uAsp,f); vec3 c=texture2D(t,uv).rgb; c=c*1.12;
 // house lights: the lamp above frame cuts, and the haze keeps a little of it
 vec2 p=(vUv-vec2(.70,1.16))*vec2(uView,1.); float a=atan(p.x,-p.y); float h=fbm(vUv*vec2(2.5,4.)+uT*.03); c+=vec3(1.,.9,.78)*exp(-length(p)*1.7)*(.45+h)*(.62*uLamp)*(1.+.22*uPulse)*(.35+.65*exp(-a*a*4.)); c+=vec3(.5,.3,.42)*.05*h*uDim; 
 c=c*uDim; c=mix(GROUND*.75,c+GROUND*.4,min(1.,uDim*1.6)); c+=(hash(gl_FragCoord.xy+fract(uT)*23.)-.5)*.022; gl_FragColor=vec4(c*uSee,1.); }`;
export class Close {
  constructor() { this.clip = new Clip('close'); const f = v => ({ value: v }); this.u = { t: { value: this.clip.tex }, uView: f(1.6), uAsp: f(16 / 9), uDim: f(1), uLamp: f(1), uT: f(0), uPulse: f(0), uSee: f(1) };
    this.scene = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, depthTest: false, depthWrite: false })); m.frustumCulled = false; this.scene.add(m); }
  update(p, view) { const u = this.u, s = (a, b) => { const x = Math.max(0, Math.min(1, (p - a) / (b - a))); return x * x * (3 - 2 * x); }; this.clip.update(); u.uView.value = view; u.uAsp.value = this.clip.aspect; u.uT.value = clock.t; u.uPulse.value = clock.pulse; u.uLamp.value = 1 - s(.30, .42) * .9 - s(.42, .7) * .1; u.uDim.value = 1 - s(.62, .97) * .9; }
}
