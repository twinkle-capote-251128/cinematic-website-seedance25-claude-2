import * as THREE from 'three';
import { VERT, LIB } from './glsl.js';
import { Clip } from './media.js';
import { clock, reduced } from './clock.js';
import { LYRIC } from './content.js';

const N = LYRIC.flat().length;
const FRAG = LIB + `
uniform sampler2D tV,tM; uniform float uView,uAsp,uGrow,uW[${N}],uDim,uT,uOn,uRise,uPulse;
void main(){
 vec4 m=texture2D(tM,vUv); int id=int(floor(m.b*255./20.+.5))-1; float w=0.; for(int i=0;i<${N};i++) if(i==id) w=uW[i];
 // each word is wiped upward out of its own baseline
 float edge=m.a; float wipe=1.-smoothstep(w*1.12-.10,w*1.12,edge); 
 float ink=m.r*wipe; float dist=(1.-m.g)*.5; // 0 at the letter edge, in screen heights
 float g=uGrow; float n=(fbm(vUv*vec2(uView,1.)*3.+uT*.05)-.5)*.10*smoothstep(0.,.25,g);
 float open=g>0.?1.-smoothstep(g-.006-g*.34,g+.0005,dist+n*step(.0001,dist)):0.; float a=max(ink,open*uOn);
 vec2 uv=cover(vUv,uView,uAsp,vec2(.60,.5)); uv=(uv-.5)*(1.-.035*(1.-smoothstep(0.,.5,g)))+.5; vec3 v=texture2D(tV,uv).rgb;
 float lift=mix(1.55,1.,smoothstep(.0,.45,g)); vec3 f=1.-pow(1.-clamp(v,0.,1.),vec3(lift)); vec3 fl=mix(MAG*.72,vec3(.16,.42,1.)*.8,smoothstep(.55,1.,vUv.x+.25*n)); f=mix(max(f,fl*(.42+.5*fbm(vUv*vec2(uView,1.)*2.2+uT*.06))),f,smoothstep(0.,.3,g));
 float rimv=smoothstep(.030,.0,abs(dist-g))*smoothstep(.0,.03,g)*(1.-smoothstep(.3,.5,g)); f+=mix(MAG,SOD,vUv.x)*rimv*.35*step(.001,dist);
 vec3 c=mix(GROUND*.75,f,a); c*=mix(1.,.0,uRise); c=max(c,GROUND*.7); c+=(hash(gl_FragCoord.xy+fract(uT)*37.)-.5)*.022; gl_FragColor=vec4(c,uDim); }`;

export class Interlude {
  constructor() {
    this.clip = new Clip('interlude'); this.fire = Array(N).fill(Infinity); this.want = 0; this.mask = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    this.u = { tV: { value: this.clip.tex }, tM: { value: this.mask }, uView: { value: 1.6 }, uAsp: { value: 16 / 9 }, uGrow: { value: 0 }, uW: { value: Array(N).fill(0) }, uDim: { value: 1 }, uT: { value: 0 }, uOn: { value: 0 }, uRise: { value: 0 }, uPulse: { value: 0 } };
    this.scene = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false })); m.frustumCulled = false; this.scene.add(m);
  }
  /* The lyric as a texture. r: ink, g: distance to the nearest letter, b: word index, a: height inside the word, for the wipe */
  layout(w, h) {
    const H = Math.min(1400, Math.round(h * Math.min(devicePixelRatio, 2))), W = Math.round(H * w / h), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    const lines = w / h < .8 ? [['I', 'sang'], ['until'], ['the'], ['street'], ['sang'], ['back']] : LYRIC; const indent = w / h < .8 ? [0, .10, 0, .02, .16, .05] : [0, .19, .06];
    const set = s => { x.font = `400 ${s}px "Instrument Serif", "Times New Roman", serif`; if ('letterSpacing' in x) x.letterSpacing = `${-s * .05}px`; };
    let s = H * .5; set(s); const gap = .2; const width = l => l.reduce((a, t) => a + x.measureText(t).width, 0) + s * gap * (l.length - 1);
    s *= Math.min(1, Math.min(...lines.map((l, i) => W * (.945 - indent[i]) / width(l)))); const lh = w / h < .8 ? .80 : .79; s = Math.min(s, H * .93 / (lines.length * lh)); set(s);
    const id = new Uint8Array(W * H), up = new Uint8Array(W * H); x.fillStyle = '#fff'; let k = 0, top = (H - lines.length * s * lh) / 2 + s * .68;
    lines.forEach((l, i) => { let px = W * (.03 + indent[i]); const y = top + i * s * lh; l.forEach(t => { const tw = x.measureText(t).width; const before = x.getImageData(0, 0, W, H).data; x.fillText(t, px, y); const after = x.getImageData(0, 0, W, H).data; k++;
      for (let j = Math.max(0, Math.floor(y - s)); j < Math.min(H, y + s * .35); j++) for (let q = Math.max(0, Math.floor(px - s * .1)); q < Math.min(W, px + tw + s * .15); q++) { const o = j * W + q; if (after[o * 4 + 3] > before[o * 4 + 3]) { id[o] = k * 20; up[o] = Math.max(0, Math.min(255, 255 * (y + s * .27 - j) / (s * 1.05))); } }
      px += tw + s * gap; }); });
    const ink = x.getImageData(0, 0, W, H).data;
    // spread each word's id a few pixels past its ink, so edge filtering never samples a neighbour's id
    for (let pass = 0; pass < 3; pass++) { const src = id.slice(), us = up.slice(); for (let o = W; o < W * (H - 1); o++) if (!src[o]) { const n = src[o - 1] ? o - 1 : src[o + 1] ? o + 1 : src[o - W] ? o - W : src[o + W] ? o + W : 0; if (n) { id[o] = src[n]; up[o] = us[n]; } } }
    // distance field at quarter size, two-pass chamfer, plenty for a soft growing edge
    const q = 4, w2 = Math.ceil(W / q), h2 = Math.ceil(H / q), d = new Float32Array(w2 * h2).fill(1e4);
    for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) if (ink[(Math.min(H - 1, j * q + 2) * W + Math.min(W - 1, i * q + 2)) * 4 + 3] > 127) d[j * w2 + i] = 0;
    const R2 = Math.SQRT2, at = (i, j) => i < 0 || j < 0 || i >= w2 || j >= h2 ? 1e4 : d[j * w2 + i];
    for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) d[j * w2 + i] = Math.min(at(i, j), at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + R2, at(i + 1, j - 1) + R2);
    for (let j = h2 - 1; j >= 0; j--) for (let i = w2 - 1; i >= 0; i--) d[j * w2 + i] = Math.min(at(i, j), at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + R2, at(i - 1, j + 1) + R2);
    const out = new Uint8Array(W * H * 4); for (let j = 0; j < H; j++) { const fy = Math.min(h2 - 1.001, j / q), y0 = fy | 0, ty = fy - y0; for (let i = 0; i < W; i++) { const o = j * W + i, t = ((H - 1 - j) * W + i) * 4, fx = Math.min(w2 - 1.001, i / q), x0 = fx | 0, tx = fx - x0; const a = y0 * w2 + x0;
      const dd = (d[a] * (1 - tx) + d[a + 1] * tx) * (1 - ty) + (d[a + w2] * (1 - tx) + d[a + w2 + 1] * tx) * ty; out[t] = ink[o * 4 + 3]; out[t + 1] = 255 * (1 - Math.min(1, dd * q / H / .5)); out[t + 2] = id[o]; out[t + 3] = up[o]; } }
    // word ids must not blend between words
    this.mask.dispose(); const T = this.mask = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; this.u.tM.value = T; T.magFilter = T.minFilter = Math.abs(H - h * Math.min(devicePixelRatio, 2)) < 2 ? THREE.NearestFilter : THREE.LinearFilter;
  }
  // p: 0..1 through the pinned section
  update(p, view) {
    const u = this.u; this.clip.update(); u.uView.value = view; u.uAsp.value = this.clip.aspect; u.uT.value = clock.t;
    const want = p < .1 ? 0 : Math.min(N, Math.floor((p - .1) / .46 * N) + 1);
    // a word asked for by the scroll waits for the next beat
    const next = Math.ceil(clock.beats); let last = -Infinity;
    for (let i = 0; i < N; i++) { if (i < want) { if (this.fire[i] === Infinity) this.fire[i] = reduced ? 0 : Math.max(next, last + 1); last = this.fire[i]; } else this.fire[i] = Infinity;
      const tgt = clock.beats >= this.fire[i] ? 1 : 0; u.uW.value[i] += (tgt - u.uW.value[i]) * (reduced ? 1 : tgt ? .085 : .16); if (Math.abs(tgt - u.uW.value[i]) < .002) u.uW.value[i] = tgt; }
    const g = Math.max(0, Math.min(1, (p - .68) / .22)); u.uGrow.value = g * g * (1.6 - .6 * g) * .62; u.uOn.value = g > 0 ? 1 : 0; if (g > 0) u.uW.value.fill(1);
  }
}
