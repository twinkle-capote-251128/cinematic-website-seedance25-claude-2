import * as THREE from 'three';
import { VERT, LIB } from './glsl.js';
import { Clip } from './media.js';
import { clock, reduced } from './clock.js';

/* The camera. Every hero movement below is computed from these numbers. */
export const CAMERA = { focal: 2.4, rise: 1.12, back: .85, sway: .075, artist: 8 };
export const DEPTH = { crowd: 1, artist: 8, buildings: 40, sky: 400 };

// p: 0 on the roof, 1 fully craned. cx: cursor, -1..1
export function layer(d, p, cx) {
  const c = CAMERA, z = d + c.back * p;
  return {
    scale: d / z,                                             // recedes in proportion to distance
    y: -c.rise * p * c.focal / z,                             // travel is inversely proportional to distance
    x: c.sway * cx * (1 / d - 1 / c.artist) * (reduced ? 0 : 1), // pivots on the artist
  };
}

const FRAG = LIB + `
uniform sampler2D tC,tA,tB,tS; uniform vec4 LC,LA,LB,LS; uniform vec4 uStack; uniform vec4 uAsp;
uniform float uView,uT,uPulse,uRoll,uP,uFocus,uDim,uFast,uPx,uIn; uniform vec2 uHalf;
vec2 uvOf(vec2 p,vec4 L,float asp,float base){ // screen (height units, focus-centred) to clip uv
 vec2 q=(p-L.xy)/(L.z*base); return vec2((q.x+uFocus)/asp+.5,q.y+.5); }
vec4 pick(sampler2D t,vec2 uv,float st){ vec2 e=smoothstep(vec2(0.),vec2(.045,.03),uv)*smoothstep(vec2(1.),vec2(.955,.97),uv); float k=e.x*e.y; vec4 o_=vec4(0.); uv=clamp(uv,.002,.998);
 if(st>.5){ vec3 c=texture2D(t,vec2(uv.x,.5+uv.y*.5)).rgb; float a=texture2D(t,vec2(uv.x,uv.y*.5)).r; o_=vec4(max(c-.02,0.)*1.02*k,smoothstep(.2,.8,a)*k);} else { 
 vec3 c=texture2D(t,uv).rgb; o_=vec4(max(c-.035,0.)*1.036*k,0.); } return o_; }
vec3 screen(vec3 a,vec3 b){return 1.-(1.-clamp(a,0.,1.))*(1.-clamp(b,0.,1.));}
void main(){
 vec2 p=(vUv-.5)*vec2(uView,1.); float cr=cos(uRoll),sr=sin(uRoll); p=mat2(cr,-sr,sr,cr)*p*.985;
 // sky: fills its frame, softest
 vec2 us=uvOf(p,LS,uAsp.w,1.12); vec3 c=texture2D(tS,clamp(vec2((us.x),us.y),.002,.998)).rgb; c=pow(c,vec3(.86))*(.86+.75*uP)*mix(1.,.62,smoothstep(.12,-.1,p.y-LB.y))+vec3(.010,.004,.014);
 // buildings: soft, lifted by the haze in front of them
 vec2 ub=uvOf(p,LB,uAsp.z,1.10); vec4 b=vec4(0.); vec2 bl=vec2(.0011/uAsp.z*1.6,.0011); b+=pick(tB,ub+bl,uStack.z)+pick(tB,ub-bl,uStack.z)+pick(tB,ub+bl*vec2(1,-1),uStack.z)+pick(tB,ub-bl*vec2(1,-1),uStack.z); b*=.25;
 c*=1.-b.a*.97; c=screen(c,b.rgb*.86);
 float hz=fbm(p*vec2(1.5,2.6)+vec2(uT*.035,-uT*.012)); float hz2=fbm(p*vec2(2.8,4.2)+vec2(-uT*.052,uT*.018)+4.);
 float low=smoothstep(.34,-.3,p.y-LB.y); c=mix(c,vec3(.20,.045,.13)+vec3(.0,.03,.07)*smoothstep(-.4,.8,p.x),low*.34*(.45+hz)*(1.-.45*uP));
 // the artist: sharpest thing on the page
 vec2 ua=uvOf(p,LA,uAsp.y,1.); vec4 a=pick(tA,ua,uStack.y); a.rgb*=mix(1.,smoothstep(1.,.80,ua.y)*.55+.45*smoothstep(1.,.93,ua.y),smoothstep(0.,.12,uP))*smoothstep(0.,.14,ua.x)*smoothstep(1.,.90,ua.x); c*=1.-a.a*.985; c=screen(c,a.rgb*(1.+uPulse*.10));
 vec2 lamp=LA.xy+vec2(.3818-uFocus,.408)*LA.z; vec2 d=p-lamp; float r=length(d);
 c+=vec3(1.,.93,.84)*exp(-r*5.2)*(.07+.13*uPulse+.30*smoothstep(0.,.15,uP)); c+=vec3(.75,.55,.8)*exp(-r*2.4)*.16*(.4+hz2)*smoothstep(0.,.15,uP); c+=vec3(.6,.78,1.)*exp(-abs(d.y)*70.)*exp(-abs(d.x)*2.1)*(.05+.10*uPulse);
 // three shafts between the artist and the crowd
 float ang=atan(d.x,-d.y); vec3 beams=vec3(0.);
 for(int i=0;i<3;i++){ float f=float(i); float a0=-1.02+f*.74+sin(uT*(.13+.05*f)+f*2.1)*.17+uFast*(.34-.07*f); float w=.085+.03*f; float e=(ang-a0)/w; float g=exp(-e*e)+.35*exp(-e*e*.22);
  vec3 k=f<.5?MAG:(f<1.5?CYA:mix(MAG,vec3(.55,.2,1.),.35)); beams+=k*g*exp(-r*1.15)*smoothstep(.03,.2,r)*(.35+1.05*hz2)*(f<1.5?1.:.8); }
 c+=beams*(.17+.075*uPulse)*(1.-a.a*.6);
 c+=vec3(.6,.35,.6)*.085*smoothstep(.45,.9,hz)*smoothstep(.55,-.25,p.y);
 // crowd: nearest, softest focus, and it blocks what is behind it
 vec4 LCc=LC; LCc.y+=uPulse*.0045; vec2 uc=uvOf(p,LCc,uAsp.x,1.16); vec4 w=vec4(0.); 
 if(uc.y<1.&&uc.y>-.4){ if(uc.y<.02) uc.y=.02; float R=.0062; for(int i=0;i<8;i++){ float t=float(i)*2.399+.4; float q=sqrt((float(i)+.5)/8.)*R; w+=pick(tC,uc+vec2(cos(t)/uAsp.x,sin(t))*q,uStack.x);} w*=.125; w.a=max(w.a,0.);
  c*=1.-w.a*.96; c=screen(c,w.rgb*(1.05+.2*uPulse)); 
  // stage glow spilling over heads and hands
  float ab=0.; for(int i=0;i<6;i++){float t=float(i)*2.399; ab+=pick(tC,uc+vec2(cos(t)*.02,-.022+sin(t)*.018),uStack.x).a*.1667;} float spill=ab*(1.-w.a); c+=mix(vec3(1.,.8,.6),MAG,.35)*spill*.10*exp(-abs(d.x)*1.3)*(1.+uPulse); }
 // the wet dark the arch waits in
 c*=1.-.55*smoothstep(-.30,-.52,p.y)*(1.-uP);
 float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.16); c=c*uDim*uIn; c=max(c,GROUND*(1.-c)*.9);
 c+=(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)*.03; gl_FragColor=vec4(c,1.); }`;

export class Hero {
  constructor() {
    this.clips = ['crowd', 'artist', 'buildings', 'sky'].map(n => new Clip(n));
    const v4 = () => ({ value: new THREE.Vector4(0, 0, 1, 0) }), f = (v = 0) => ({ value: v });
    const [c, a, b, s] = this.clips;
    this.u = { tC: { value: c.tex }, tA: { value: a.tex }, tB: { value: b.tex }, tS: { value: s.tex }, LC: v4(), LA: v4(), LB: v4(), LS: v4(), uStack: v4(), uAsp: v4(), uView: f(1.6), uT: f(), uPulse: f(), uRoll: f(), uP: f(), uFocus: f(), uDim: f(1), uFast: f(), uIn: f(0) };
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, depthTest: false, depthWrite: false })));
    this.scene.children[0].frustumCulled = false; this.nudge = 0;
  }
  async load() { await Promise.all(this.clips.map(c => c.load())); const c = this.clips, u = this.u; u.uStack.value.set(...c.map(k => k.stacked)); u.uAsp.value.set(...c.map(k => k.aspect)); }
  play(y) { this.clips.forEach(c => c.play(y)); }
  sync(dt) { // one master clock; stragglers are nudged, never cut
    if ((this.nudge += dt) < .5) return; this.nudge = 0; const m = this.clips[1].v;
    for (const { v } of this.clips) { if (v === m || !v.duration) continue; let d = m.currentTime - v.currentTime; const D = m.duration; if (d > D / 2) d -= D; if (d < -D / 2) d += D;
      if (Math.abs(d) > .5) v.currentTime = m.currentTime; else v.playbackRate = Math.abs(d) > .03 ? 1 + Math.max(-.12, Math.min(.12, d)) : 1; }
  }
  update(p, slow, fast, view) {
    const u = this.u; this.clips.forEach(c => c.update());
    const put = (k, d) => { const l = layer(d, p, slow); u[k].value.set(l.x, l.y, l.scale, 0); };
    put('LC', DEPTH.crowd); put('LA', DEPTH.artist); put('LB', DEPTH.buildings); put('LS', DEPTH.sky);
    u.uView.value = view; u.uP.value = p; u.uT.value = reduced ? 0 : clock.t; u.uPulse.value = clock.pulse; u.uFast.value = reduced ? 0 : fast;
    u.uRoll.value = reduced ? 0 : Math.sin(clock.t * Math.PI * 2 / 20) * .0058; // about a third of a degree over ten seconds
    u.uFocus.value = view < 1 ? .27 : Math.max(0, (1.5 - view) * .4); 
  }
}
