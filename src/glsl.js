export const VERT = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const LIB = `
precision highp float; varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+3.7)*.28+vn(p*4.3+9.1)*.17;}
const vec3 GROUND=vec3(.0196,.0275,.051), SOD=vec3(1.,.541,.169), MAG=vec3(1.,.18,.576), CYA=vec3(.07,.878,1.);
vec2 cover(vec2 uv,float view,float vid,vec2 f){ // object-fit: cover around a focal point
 vec2 s=view>vid?vec2(1.,vid/view):vec2(view/vid,1.); vec2 o=clamp(f-s*.5,vec2(0.),1.-s); return uv*s+o; }
`;
