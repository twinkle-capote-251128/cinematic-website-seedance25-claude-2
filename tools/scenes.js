// Stand-in footage. One rooftop, in metres, one camera, one lighting setup.
export const POST = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 R; uniform float uBloom,uStack; uniform float T; out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+T*91.)*43758.5453);}
void main(){ vec2 f=gl_FragCoord.xy; bool m=false;
 if(uStack>.5){ if(f.y<R.y) m=true; else f.y-=R.y; }
 vec2 u=f/R; if(m){ o=vec4(vec3(texture(S,u).a),1.); return; }
 vec3 c=texture(S,u).rgb; vec3 b=vec3(0.);
 for(int i=2;i<7;i++){ float l=float(i); vec2 px=exp2(l)/R*.5;
  b+=(textureLod(S,u+px*vec2(1,1),l).rgb+textureLod(S,u+px*vec2(-1,1),l).rgb+textureLod(S,u+px*vec2(1,-1),l).rgb+textureLod(S,u-px,l).rgb)*.25; }
 for(int i=1;i<6;i++){ float k=float(i)*.035; b+=(textureLod(S,u+vec2(k,0),4.).rgb+textureLod(S,u-vec2(k,0),4.).rgb)*.10*vec3(.7,.9,1.3); }
 c+=b*.2*uBloom; c=1.-exp(-c*1.25); c=max(c-.012,0.);
 float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.22);
 c*=1.+(h(f)-.5)*.16; o=vec4(max(c,0.),1.);}`;

const PRE = `#version 300 es
precision highp float; uniform vec2 R; uniform float T; uniform sampler2D TA,TB; out vec4 o;
#define TAU 6.2831853
const vec3 MAG=vec3(1.,.06,.36), CYA=vec3(.02,.72,1.), SOD=vec3(1.,.38,.07), KEY=vec3(1.,.95,.86);
const vec3 CAM=vec3(0,1.75,0), LITE=vec3(1.75,3.62,11.); const float F=2.4;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
vec2 loop(float r){return r*vec2(cos(TAU*T),sin(TAU*T));}
// two cross-faded phases give directional drift that still loops
float drift(vec2 p,vec2 v,float s){float a=fract(T),b=fract(T+.5);float w=abs(2.*a-1.);
 return mix(fbm(vec3(p-v*a,s)),fbm(vec3(p-v*b,s+9.)),w);}
float S(float t){return sin(TAU*t);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(r1,r2,t);}
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float lean(){ // lean in, straighten, look up
 return smoothstep(.02,.32,T)*(1.-smoothstep(.45,.72,T)); }
float lookup(){ return smoothstep(.55,.74,T)*(1.-smoothstep(.86,1.,T)); }
float mic(vec3 p){ float d=cap(p,vec3(0,0,-.3),vec3(0,1.42,-.3),.011,.011);
 d=min(d,cap(p,vec3(0,1.42,-.3),vec3(0,1.53,-.2),.013,.02)); d=min(d,ell(p-vec3(0,1.545,-.185),vec3(.03,.036,.034)));
 return min(d,max(length(p.xz-vec2(0,-.3))-.14,abs(p.y-.012)-.012)); }
float body(vec3 p){
 float sway=.012*S(T); p.x-=sway*p.y;
 float d=cap(p,vec3(-.1,.92,0),vec3(-.13,.5,-.03),.085,.062); d=min(d,cap(p,vec3(-.13,.5,-.03),vec3(-.17,.08,.02),.06,.045));
 float e=cap(p,vec3(.1,.92,0),vec3(.15,.5,-.05),.085,.062); e=min(e,cap(p,vec3(.15,.5,-.05),vec3(.2,.08,.03),.06,.045)); d=min(d,e);
 d=smin(d,ell(p-vec3(-.18,.045,-.05),vec3(.042,.045,.11)),.05); d=smin(d,ell(p-vec3(.21,.045,-.04),vec3(.042,.045,.11)),.05);
 vec3 q=p; float a=lean()*.2; q.y-=.95; q.yz=rot(-a)*q.yz; q.y+=.95;
 float t=smin(cap(q*vec3(1,1,1.35),vec3(0,.98,0),vec3(0,1.3,.02),.125,.155),cap(q,vec3(-.165,1.41,.02),vec3(.165,1.41,.02),.055,.055),.1);
 // long coat, open at the front, hem moving
 vec3 c=p; float hem=smoothstep(1.15,.35,p.y); c.x+=hem*.05*sin(p.y*5.+TAU*T); c.z-=hem*.05;
 float fold=.018*hem*sin(atan(c.x,c.z)*9.+p.y*3.+S(T)*.5);
 float coat=cap(c*vec3(1,1,1.3),vec3(0,1.12,.01),vec3(0,.5,.03),.13,.27)+fold; coat=max(coat,.42-p.y+.03*sin(c.x*14.));
 coat=max(coat,-(length(vec2(c.x*1.9,c.z+.32))-.3-.1*hem)); 
 d=smin(d,coat*.8,.03); d=smin(d,t,.07);
 // arms: one up on the mic, one low on the stand
 vec3 lh=vec3(-.02,1.43,-.27), rh=vec3(.02,1.14,-.31);
 float ar=cap(q,vec3(-.2,1.4,.02),vec3(-.33,1.16,-.12),.058,.046); ar=min(ar,cap(q,vec3(-.33,1.16,-.12),lh+vec3(0,-.03,a*.55),.045,.03)); ar=smin(ar,ell(q-lh-vec3(0,0,a*.55),vec3(.045,.05,.045)),.03);
 float br=cap(q,vec3(.2,1.4,.02),vec3(.31,1.12,-.06),.058,.046); br=min(br,cap(q,vec3(.31,1.12,-.06),rh+vec3(0,0,a*.2),.045,.03)); br=smin(br,ell(q-rh-vec3(0,0,a*.2),vec3(.045,.045,.045)),.03);
 d=smin(d,min(ar,br),.035);
 vec3 k=q-vec3(0,1.5,.0); k.yz=rot(-(lean()*.12-lookup()*.42))*k.yz;
 d=smin(d,cap(k,vec3(0,-.08,.02),vec3(0,.05,.01),.052,.048),.05);
 float hd=smin(ell(k-vec3(0,.15,0),vec3(.075,.105,.09)),ell(k-vec3(0,.075,-.035),vec3(.045,.045,.045)),.05);
 float w=.008*sin(k.y*42.+k.x*30.)+.006*sin(k.x*90.);
 float hair=smin(smin(ell(k-vec3(0,.165,.022),vec3(.105,.112,.115)),cap(k,vec3(-.07,.12,.03),vec3(-.105,-.12,.04),.05,.032),.05),smin(cap(k,vec3(.07,.12,.03),vec3(.11,-.10,.05),.05,.03),cap(k,vec3(0,.13,.055),vec3(.01,-.13,.085),.09,.075),.05),.05)+w;
 hair=max(hair,-ell(k-vec3(0,.09,-.105),vec3(.066,.125,.085)));
 return min(d,min(hd,hair)); }
vec3 AP=vec3(1.,1.2,8.);
float artist(vec3 p){ p-=AP; return min(body(p),mic(p)); }
float pid; bool phone;
float person(vec3 p,float s,float arm,float t,out float ph){
 p/=1.; ph=1e3; p.x*=1.+.0*s; float w=.92+.16*h1(s*3.1);
 float d=ell(p-vec3(0,-.12,0),vec3(.082,.115,.1)*w);
 float hr=h1(s*7.7); 
 if(hr<.35) d=smin(d,cap(p,vec3(0,-.12,-.03),vec3(0,-.36,-.05),.09,.085),.05)+.004*sin(p.x*95.);
 else if(hr<.5) d=min(d,ell(p-vec3(0,-.0,-.03),vec3(.05,.05,.05)));
 else if(hr<.66) d=min(d,ell(p-vec3(0,-.075,0),vec3(.105,.1,.115)))+.005*sin(p.x*70.)*sin(p.y*70.);
 d=smin(d,cap(p,vec3(0,-.2,0),vec3(0,-.33,.0),.058,.062),.04);
 d=smin(d,cap(p,vec3(-.16,-.38,0),vec3(.16,-.38,0),.075,.075),.09);
 d=smin(d,cap(p*vec3(1,1,1.3),vec3(0,-.45,0),vec3(0,-1.,0),.2,.2),.1);
 if(arm>.0){ float sd=h1(s*5.3)<.5?-1.:1.; float w=.05*S(t+s*.37);
  vec3 el=vec3(sd*(.27+w*.4),-.24,.06), hn=vec3(sd*(.2+w*1.6),.1+.1*h1(s*9.),.1);
  if(arm>1.5) hn=vec3(sd*(.13+w*.3),.06,.12);
  float a=cap(p,vec3(sd*.17,-.38,0),el,.055,.043); a=min(a,cap(p,el,hn,.041,.026));
  vec3 q=p-hn; q.xy=rot(sd*.15+w*2.)*q.xy;
  a=smin(a,box(q-vec3(0,.05,0),vec3(.026,.028,.004))-.014,.03);
  if(arm<1.5){ for(int i=0;i<4;i++){float x=(float(i)-1.5); a=smin(a,cap(q,vec3(x*.017,.08,0),vec3(x*.027,.155-abs(x)*.012,.0),.0095,.007),.012);}
   a=smin(a,cap(q,vec3(-sd*.03,.03,0),vec3(-sd*.065,.085,0),.011,.008),.015); }
  else ph=box(q-vec3(0,.115,-.02),vec3(.082,.044,.005))-.004;
  d=smin(d,a,.03); }
 return d; }
const int NP=15; vec4 P(int i){ float f=float(i); // xyz of crown, w: 0 none 1 arm 2 phone
 if(i<3){float x=-1.05+f*.98; return vec4(x+.16*h1(f),1.50+.05*h1(f+3.)-(f<1.5?.13:0.),1.95,0.);}
 if(i<8){float k=f-3.; return vec4(-1.18+k*.56+.12*h1(f),1.585+.07*h1(f*2.)-(k<2.5?.15:0.),2.65,k==4.?1.:0.);}
 float k=f-8.; return vec4(-1.62+k*.53+.14*h1(f),1.66+.09*h1(f*3.)-(k<2.5?.17:0.),3.5,k==3.?2.:(k==6.?1.:(k==5.?2.:0.))); }
float crowd(vec3 p,out float ph){ float d=1e3; ph=1e3; for(int i=0;i<NP;i++){ vec4 a=P(i); float s=float(i)+1.;
  a.x+=.022*S(T+h1(s)); a.y+=.014*S(2.*T+h1(s*2.)); vec3 q=p-a.xyz; float b=length((q-vec3(0,-.3,0))*vec3(1,.55,1))-.55; if(b>min(d,.25)){d=min(d,b+.05);continue;}
  float e; float c=person(q,s,a.w,T,e); d=min(d,c); ph=min(ph,e);} return d; }
vec3 rim(vec3 n,vec3 v,vec3 p,float pw){ vec3 l=normalize(LITE-p); float g=1.-max(dot(n,v),0.); float f=pow(g,pw), w=pow(g,1.5);
 vec3 c=KEY*f*smoothstep(-.45,.55,dot(n,l))*(2.4+3.*max(n.y,0.));
 c+=MAG*(w*max(-n.x,0.)*1.05+pow(max(-n.x,0.),3.)*.10); c+=CYA*(w*max(n.x,0.)*.8+pow(max(n.x,0.),3.)*.07); return c; }
float rain(vec2 u,float k){ float s=0.; for(int i=0;i<3;i++){ float f=float(i); vec2 p=u*vec2(46.+f*22.,2.2+f); p.x+=u.y*5.; float id=floor(p.x); p.y+=T*(floor(h1(id+f*17.)*3.)+5.)*1.+h1(id*1.7+f)*9.;
  float y=fract(p.y); float x=fract(p.x)-.5; s+=smoothstep(.09,.0,abs(x))*smoothstep(.0,.03,y)*smoothstep(.16,.03,y)*step(.45,h1(id*3.3+f)); } return s*k; }
`;
const scene = (body) => PRE + `void main(){ vec2 u=(gl_FragCoord.xy-.5*R)/R.y; vec3 c=vec3(0); float A=1.;\n${body}\n o=vec4(c,A);}`;

export const SCENES = {
artist: scene(`
 vec3 rd=normalize(vec3(u,F)); float t=6.6,d; bool hit=false; vec3 p; float near=1e3;
 if(abs(u.x-.3)<.24&&u.y<.42) for(int i=0;i<110;i++){p=CAM+rd*t; d=artist(p); near=min(near,d); if(d<.0012){hit=true;break;} t+=d*.75; if(t>9.6)break;}
 vec2 L=LITE.xy-CAM.xy; L=L*F/LITE.z; float r=length(u-L); vec2 dl=u-L;
 A=0.;
 if(hit){ vec2 e=vec2(.002,0); vec3 n=normalize(vec3(artist(p+e.xyy)-artist(p-e.xyy),artist(p+e.yxy)-artist(p-e.yxy),artist(p+e.yyx)-artist(p-e.yyx)));
  n=normalize(n+.35*(vec3(n3(p*vec3(60,14,60)),n3(p*vec3(50,20,50)+5.),n3(p*vec3(60,14,60)+9.))-.5)); c=rim(n,-rd,p,2.6); A=1.;
  c*=mix(.16,1.,smoothstep(1.2,2.1,p.y)); }
 else {
  // wet stage
  if(rd.y<0.){ float tf=(1.2-CAM.y)/rd.y; vec3 g=CAM+rd*tf; if(g.z<13.&&g.z>5.6){ float w=fbm(vec3(g.xz*vec2(5.,1.6),1.)+vec3(loop(.15),0)); float fall=smoothstep(5.6,7.,g.z);
    vec3 nn=normalize(vec3((w-.5)*.35,1.,(fbm(vec3(g.xz*vec2(6.,2.),4.))-.5)*.25)); vec3 rr=reflect(rd,nn); 
    float sx=u.x-L.x*.86-(w-.5)*.12; c+=KEY*exp(-sx*sx*260.)*1.5*fall; c+=KEY*exp(-sx*sx*30.)*.16*fall;
    c+=MAG*smoothstep(.56,.8,w+.1*S(T))*.35*smoothstep(.3,-.9,u.x)*fall+MAG*.05*fall*exp(-pow(u.x+.05,2.)*5.); c+=CYA*smoothstep(.58,.8,w)*.35*smoothstep(.2,1.,u.x)*fall;
    float tt=.05; bool rh=false; if(abs(g.x-1.)<.8) for(int i=0;i<30;i++){float dd=artist(g+rr*tt); if(dd<.01){rh=true;break;} tt+=dd; if(tt>4.)break;} if(rh)c*=.12;
    float puddle=smoothstep(.42,.6,w); c*=.35+.65*puddle; A=.0; } }
 }
 // lamp, flare, shafts through haze
 float hz=.55+.9*drift(u*2.6,vec2(.35,.05),2.); float an=atan(dl.y,dl.x);
 float sh=pow(.5+.5*sin(an*9.+S(T)*.25),3.)*.5+pow(.5+.5*sin(an*17.-1.3+S(T)*.2),5.)*.5;
 float edge=smoothstep(.86,.45,abs(u.x))*smoothstep(-.5,-.2,u.y);
 float occ=hit?.10:1.;
 vec3 hc=KEY*(.0030/(r*r+.0022))+vec3(.75,.85,1.)*exp(-r*4.6)*.34*hz+vec3(.8,.85,1.)*sh*exp(-r*3.1)*.36*hz*smoothstep(.15,-.2,dl.y)*edge;
 hc+=vec3(.35,.6,1.)*exp(-abs(dl.y)*150.)*exp(-abs(dl.x)*3.6)*.8; hc+=KEY*exp(-abs(dl.y)*420.)*exp(-abs(dl.x)*5.)*1.; 
 c+=hc*occ*(1.+.03*S(3.*T));
 c+=vec3(.9,.95,1.)*rain(u,1.)*exp(-r*3.4)*.8*edge; c*=smoothstep(.889,.7,abs(u.x))*smoothstep(-.5,-.36,u.y)*mix(1.,smoothstep(.5,.47,u.y),smoothstep(.25,.4,abs(dl.x)));
`),
crowd: scene(`
 vec3 rd=normalize(vec3(u,F)); float t=1.5,d,e; bool hit=false; vec3 p; A=0.;
 if(u.y<.3) for(int i=0;i<80;i++){p=CAM+rd*t; d=crowd(p,e); float m=min(d,e); if(m<.0018){hit=true;break;} t+=m*.8; if(t>4.2)break;}
 if(hit){A=1.; if(e<d){ vec2 s=p.xy*60.; c=mix(vec3(.35,.75,1.),vec3(1.,.4,.7),n3(vec3(p.xy*28.,1.)))*(.5+.8*n3(vec3(s*.5,3.)))*1.1; }
  else { vec2 h=vec2(.003,0); float z; vec3 n=normalize(vec3(crowd(p+h.xyy,z)-crowd(p-h.xyy,z),crowd(p+h.yxy,z)-crowd(p-h.yxy,z),crowd(p+h.yyx,z)-crowd(p-h.yyx,z)));
   n=normalize(n+.3*(vec3(n3(p*vec3(170,30,170)),n3(p*vec3(90)),0.)-.45)); c=rim(n,-rd,p,3.)*.8; c*=smoothstep(-.5,-.05,u.y+.12)*.9+.1; c*=smoothstep(4.4,2.,t)*.4+.6; } }
`),
buildings: scene(`
 vec2 q=gl_FragCoord.xy/R; vec4 b=texture(TA,q); vec4 s=texture(TB,q); A=b.a;
 // green channel tags are avoided: the flickering sign is chosen by position
 float fl=1.; if(q.x>.40&&q.x<.55) fl=.72+.28*step(.12,fract(sin(floor(T*48.)*12.98)*437.5))*(step(.2,T)*step(T,.34))+.28*(1.-step(.2,T)*step(T,.34));
 c=pow(b.rgb,vec3(1.7))*.7+pow(s.rgb,vec3(1.9))*1.35*fl;
 vec3 g=vec3(0); for(int i=4;i<8;i++) g+=textureLod(TB,q,float(i)).rgb; c+=g*g*.16*fl*(.7+.6*drift(u*3.,vec2(.2,.1),1.))*mix(.35,1.,A);
 float wet=fbm(vec3(u*vec2(60.,9.),1.)); c+=g*b.a*.05*wet; 
`),
sky: scene(`
 vec2 p=u*vec2(1.,2.1); p/=(1.15-u.y*.55); float a=drift(p*2.1+fbm(vec3(p*1.7,3.))*.7,vec2(.42,.03),1.); float b=drift(p*5.2+a*1.3,vec2(.6,.05),6.);
 float m=smoothstep(.3,.78,a*.72+b*.34); float low=smoothstep(.55,-.5,u.y); float k=fbm(vec3(p*1.1+4.,2.));
 vec3 lit=mix(SOD*vec3(.8,.62,.75),MAG*vec3(.75,.7,.95),smoothstep(.3,.62,k+u.y*.35+.05)); c=lit*pow(m,1.55)*(.13+.62*low); c+=vec3(.012,.016,.045)*(1.-m); c+=SOD*.12*pow(low,3.);
 c*=1.-.35*smoothstep(.2,.8,b)*smoothstep(-.1,.5,u.y);
 vec2 dp=vec2(mix(-.7,.62,T),.31+.01*S(T)); float bl=.35+.65*step(.5,fract(T*8.)); c+=vec3(1.,.25,.2)*.0000035/(dot(u-dp,u-dp)+.000003)*bl*smoothstep(0.,.08,T)*smoothstep(1.,.92,T);
`),
interlude: scene(`
 u.x+=.02*S(T); 
 // out-of-focus street behind
 for(int i=0;i<16;i++){ float f=float(i); vec2 b=vec2(-.95+1.7*h1(f*2.3),-.42+.85*h1(f*5.1)); float r=.05+.1*h1(f*7.); float dd=length((u-b)*vec2(1.25,1.))-r; 
  vec3 k=h1(f*3.7)<.62?MAG:(h1(f*9.)<.6?CYA:SOD); c+=k*(smoothstep(.05,-.05,dd)*.13+smoothstep(.02,0.,abs(dd))*.02+exp(-max(dd,0.)*9.)*.1)*(.75+.25*S(T+h1(f))); }
 float sm=drift(u*vec2(1.6,2.4),vec2(-.35,.12),4.); c+=MAG*.3*smoothstep(.25,.8,sm)*exp(-pow(u.y,2.)*3.); c*=.55+.8*sm;
 // profile, facing left, right of frame
 vec2 f=(u-vec2(.40,.0))/.92; float y=f.y; float x=-.115;
 x+=.03*exp(-pow((y-.27)/.13,2.)); x-=.0; // forehead sits back at the top
 float P=-.16; P+=.10*smoothstep(.22,.55,y); P+=.028*exp(-pow((y-.105)/.03,2.)); // brow dip
 float nose=smoothstep(.115,-.035,y)*smoothstep(-.075,-.04,y); P-=.052*pow(nose,1.15); P+=.018*smoothstep(-.03,-.08,y);
 P-=.020*exp(-pow((y+.112)/.018,2.)); P-=.018*exp(-pow((y+.158)/.02,2.)); P+=.012*exp(-pow((y+.135)/.007,2.)); P+=.018*exp(-pow((y+.2)/.02,2.));
 P-=.012*exp(-pow((y+.265)/.045,2.)); P+=.24*smoothstep(-.29,-.40,y);
 float dx=f.x-P; float in_=smoothstep(-.002,.004,dx); float ey=length((f-vec2(-.085,.085))*vec2(1.,1.8));
 float skin=n3(vec3(f*160.,1.))*.35+n3(vec3(f*60.,2.))*.3+.5; float e=max(dx,0.);
 vec3 face=vec3(.002)+KEY*exp(-e*62.)*.95*smoothstep(-.42,.15,y)*skin+vec3(1.,.5,.35)*exp(-e*20.)*.16*skin; face+=MAG*exp(-e*7.)*.09*skin*(1.-smoothstep(0.,.5,y)*.4); face+=CYA*exp(-pow((f.x-.36)*4.,2.))*.05*skin;
 face*=1.-.75*exp(-pow(ey/.04,2.)); vec2 l=f-vec2(-.13,.082); float lash=smoothstep(.007,.0,abs(l.y+l.x*.25+l.x*l.x*5.))*step(-.05,l.x)*step(l.x,.05); face=mix(face,vec3(.0),lash*.8);
 float lid=exp(-pow((l.y+.012+l.x*.25)/.006,2.))*step(-.045,l.x)*step(l.x,.03); face+=KEY*lid*.10;
 float hair=smoothstep(.10,.2,f.x+.1*n3(vec3(f.x*8.,y*3.,1.))-.12*smoothstep(-.1,.3,y)*0.); face=mix(face,CYA*.12*pow(n3(vec3(f.x*90.+y*20.,y*4.,2.)),3.),hair);
 c=mix(c,face,in_);
 // breath
 vec2 m=u-vec2(.40-.17*.92,-.125); float ph=fract(T*2.); vec2 bp=(m+vec2(.42*ph,-.10*ph)); float br=drift(u*vec2(4.,5.)+vec2(ph*2.,0.),vec2(-.8,.3),8.);
 float pl=exp(-dot(bp*vec2(1.6,3.),bp*vec2(1.6,3.))/(.006+.07*ph))*sin(3.1416*ph); c+=vec3(1.,.9,.95)*pl*smoothstep(.28,.8,br)*.85*(1.-in_);
`),
tour: scene(`
 float sw=S(T); vec2 L=vec2(-.34,.27); float r=length(u-L); float hz=.4+1.*drift(u*2.,vec2(.3,0.),1.);
 c=vec3(.02,.015,.05)+(MAG*.55*smoothstep(.9,-.1,length((u-vec2(-.55+.25*sw,.08))*vec2(1.,1.4)))+CYA*.5*smoothstep(.9,-.1,length((u-vec2(.6-.25*sw,.1))*vec2(1.,1.4))))*hz*.95;
 for(int i=0;i<6;i++){float f=float(i); vec2 o_=vec2(-.8+f*.32,.56); float a=(f-2.5)*-.13+.22*S(T+f*.17); vec2 dd=u-o_; float ang=atan(dd.x,-dd.y)-a; c+=(mod(f,2.)<.5?MAG:CYA)*exp(-ang*ang*260.)*.6*hz*smoothstep(-.35,.3,u.y);}
 c+=KEY*(.006/(r*r+.006))+KEY*exp(-r*5.)*.7*hz+vec3(.4,.7,1.)*exp(-abs(u.y-L.y)*110.)*exp(-abs(u.x-L.x)*2.4)*.9;
 for(int k=0;k<13;k++){ float f=float(k)/12.; float sc=mix(.034,.21,pow(f,1.7)); float yy=mix(.06,-.52,pow(f,1.35)); float xs=u.x/sc+h1(float(k))*7.; 
  vec3 back=c; vec3 fr=mix(mix(MAG,CYA,smoothstep(-.6,.6,u.x+.25*sw))*.30*hz,vec3(.004,.004,.012),smoothstep(0.,.45,f)); float cov=0.; vec3 add=vec3(0);
  for(int j=-1;j<=1;j++){ float id=floor(xs/1.55)+float(j); float s=id*13.7+float(k)*41.; vec2 q=vec2(xs-(id+.5)*1.55-(h1(s)-.5)*.5-.07*S(T+h1(s*2.)),(u.y-yy)/sc-(h1(s*3.)-.5)*.5-.06*S(2.*T+h1(s*4.)));
   float d=length(q*vec2(1.25,1.))-.42; float sh=length(max(abs(q-vec2(0,-1.35))-vec2(.42,.42),0.))-.32; d=smin(d,sh,.22); d=min(d,length(vec2(q.x,max(abs(q.y+.45)-.2,0.)))-.2);
   float a=h1(s*5.); if(a<.24){ float sd=h1(s*6.)<.5?-1.:1.; vec2 A1=vec2(sd*.62,-1.),B1=vec2(sd*(.72+.1*S(T+a)),1.05+.5*h1(s*8.)); vec2 g=q-A1,bb=B1-A1; float tt=clamp(dot(g,bb)/dot(bb,bb),0.,1.); d=min(d,length(g-bb*tt)-mix(.17,.09,tt)); 
     vec2 w=q-B1-vec2(0,.24); if(a<.10){ float pb=max(abs(w.x)-.17,abs(w.y)-.3); if(pb<0.&&k>1) add+=mix(vec3(.45,.8,1.),vec3(1.,.4,.7),h1(s*2.2))*.75; d=min(d,pb-.03);} else d=min(d,length(w*vec2(1.2,.75))-.14);}
   cov=max(cov,smoothstep(1.5/(sc*R.y),-1.5/(sc*R.y),d)); add+=(KEY*.8+mix(MAG,CYA,step(0.,u.x)))*smoothstep(.17,0.,abs(d+.02))*smoothstep(-.25,.55,q.y)*.5*(.4+.6*h1(s*11.))*(1.-f*.35)*(d<.03?1.:0.); }
  c=mix(back,fr,cov)+add*cov; }
 c+=mix(MAG,CYA,smoothstep(-.5,.5,u.x))*.07*hz;
`),
close: scene(`
 vec2 q=gl_FragCoord.xy/R; vec2 p=u*vec2(1.,2.2); float a=drift(p*1.9,vec2(.3,.02),2.); float b=drift(p*4.6+a,vec2(.42,.03),7.); float m=smoothstep(.34,.8,a*.7+b*.36);
 c=mix(SOD*vec3(.7,.5,.7),MAG*vec3(.5,.6,.9),smoothstep(-.05,.4,u.y))*m*(.05+.33*smoothstep(.5,-.1,u.y));
 // skyline and streets below
 for(int k=0;k<4;k++){ float f=float(k); float sc=13.+f*-1.8; float x=u.x*sc+f*5.3; float id=floor(x); float hh=-.075-.05*f+.15*pow(h1(id*1.3+f*9.),1.8)-.01*f; if(u.y<hh){ vec2 g=vec2(fract(x),u.y); vec3 w=vec3(.004,.004,.012)*(4.-f); vec2 cell=vec2(floor(x*17.),floor(u.y*(210.-f*24.))); float on=step(.88-.02*f,h2(cell+f*3.)); vec2 cf=fract(vec2(x*17.,u.y*(210.-f*24.)));
    w+=mix(SOD,h2(cell*1.7)<.3?CYA:SOD*vec3(1.,1.3,2.),.5)*on*.42*step(.25,cf.x)*step(.3,cf.y)*(.8+.2*S(T+h2(cell))); 
    if(h1(id*7.+f)<.42){ vec3 nk=h1(id*3.+f)<.55?MAG:CYA; float sx=abs(g.x-.5); w+=nk*(smoothstep(.06,.02,sx)*smoothstep(.034,.02,abs(u.y-hh+.06))*.8); } c=w+mix(SOD,MAG,h1(id))*.03*(3.-f);} 
   float g2=h1(id*7.+f)<.42?1.:0.; c+=(h1(id*3.+f)<.55?MAG:CYA)*g2*exp(-length(vec2((fract(x)-.5)/sc*3.,(u.y-hh+.075))*vec2(1.,1.))*16.)*.16; }
 float hz=drift(u*vec2(1.5,3.),vec2(.25,.0),3.); c+=mix(MAG,SOD,.4)*.12*exp(-pow((u.y+.1)*5.,2.))*hz;
 // wet roof
 float roof=-.27; if(u.y<roof){ float dd=(roof-u.y); float w=fbm(vec3(u.x*5./(.25+dd),.9/(dd+.04),1.)); float pd=smoothstep(.4,.62,w); vec3 rf=mix(MAG,CYA,smoothstep(-.2,.7,u.x+.3*(w-.5)))*.24+SOD*.14*exp(-pow(u.x+.5,2.)*7.); c=vec3(.004,.004,.011)+rf*pd*exp(-dd*7.); }
 if(abs(u.y-roof-.012)<.012) c=vec3(.003)+KEY*.03*smoothstep(.022,.024,u.y-roof);
 // the artist from behind
 { vec3 ro=vec3(0,1.2,0); vec3 rd=normalize(vec3(u-vec2(.36,-.115),2.4)); float t=8.6,d; bool hit=false; vec3 z; if(abs(u.x-.36)<.12) for(int i=0;i<80;i++){z=ro+rd*t; vec3 y=z-vec3(0,.35,10.4); d=body(vec3(-y.x,y.y,-y.z)); if(d<.0015){hit=true;break;} t+=d*.7; if(t>12.)break;}
  if(hit){ c=vec3(.002,.002,.006); vec2 h=vec2(.02,0); vec3 y=z-vec3(0,.35,10.4); vec3 n=normalize(vec3(body(vec3(-y.x-.01,y.y,-y.z))-body(vec3(-y.x+.01,y.y,-y.z)),body(vec3(-y.x,y.y+.01,-y.z))-body(vec3(-y.x,y.y-.01,-y.z)),-(body(vec3(-y.x,y.y,-y.z+.01))-body(vec3(-y.x,y.y,-y.z-.01))))); float f=pow(1.-max(dot(n,-rd),0.),3.); c+=f*(MAG*.5*step(n.x,0.)+CYA*.4*step(0.,n.x)+KEY*.25*max(n.y,0.)); } }
 c+=vec3(.5,.55,.7)*.05*smoothstep(.35,.8,hz)*smoothstep(-.5,.1,u.y);
`),
'loop-1': scene(`
 vec2 p=u; p+= .22*vec2(fbm(vec3(p*2.2,1.)+vec3(loop(.35),0.))-.5,fbm(vec3(p*2.2+5.,2.)+vec3(loop(.35),0.))-.5); float w1=drift(p*3.,vec2(.1,.8),1.); vec2 w=vec2(w1,drift(p*3.+3.,vec2(-.1,.7),4.));
 float s=drift(p*2.3+w*1.9,vec2(.1,1.),7.); float ri=1.-abs(2.*s-1.); ri=pow(ri,5.); vec2 d=rot(.42)*(u-vec2(.1,.6)); float bm=exp(-pow(d.x/(.05+.24*max(-d.y,0.)),2.)); 
 c=MAG*bm*(.05+ri*.95+.4*smoothstep(.45,.75,s)); c+=vec3(1.,.5,.75)*pow(ri,4.)*bm*.5; c+=MAG*.03*s;
`),
'loop-2': scene(`
 float per=1./(.62-u.y); vec2 g=vec2(u.x*per*2.4,per*4.2); float e=.02; 
 #define W(q) (n3(vec3((q)*vec2(.55,1.),1.)+vec3(loop(.5),.0))*.9+.35*n3(vec3((q)*vec2(1.2,2.2),2.)+vec3(loop(.7),0.))+.18*n3(vec3((q)*2.2,5.)+vec3(loop(.6),0.)))
 float a=W(g),b=W(g+vec2(e,0)),d=W(g+vec2(0,e)); vec2 n=vec2(b-a,d-a)/e; float sp=pow(clamp(.42+n.y*.42+n.x*.12,0.,1.),5.); float s2=pow(clamp(.40-n.y*.4+n.x*.3,0.,1.),8.);
 c=CYA*vec3(.6,.8,1.)*sp*1.1+vec3(.6,1.,1.)*pow(sp,4.)*1.; c+=SOD*s2*1.3*smoothstep(.0,.6,fbm(vec3(g*.4,8.))); c*=smoothstep(.55,.1,u.y)*.9+.1; c*=.35+.9*exp(-u.x*u.x*4.);
`),
'loop-3': scene(`
 float r0=0.; vec2 p=u; for(int i=0;i<3;i++){ float f=float(i); vec2 o_=vec2(-.2+.35*f,-.25+.3*h1(f+2.)); float r=length((u-o_)*vec2(1.,1.7)); float t=fract(T+f*.333); float am=sin(3.1416*t); float wv=sin((r-t*.9)*62.)*exp(-pow((r-t*.9)*7.,2.))*am; p+=normalize(u-o_+1e-4)*wv*.045; }
 p.x+=.09*(fbm(vec3(u*vec2(4.,16.),1.)+vec3(loop(.3),0.))-.5); p.y+=.05*(fbm(vec3(u*7.,4.)+vec3(loop(.3),0.))-.5);
 float d=abs(length(p-vec2(0,.02))-.27); float d2=max(abs(p.x)-.012,abs(p.y-.02)-.19); vec2 q=p-vec2(0,.02); float d3=abs(abs(q.x)+q.y*.6-.1); d3=max(d3,abs(q.y)-.12); float br=smoothstep(.2,.42,fbm(vec3(u*vec2(5.,22.),9.)+vec3(loop(.25),0.)));
 vec3 RD=vec3(1.,.1,.16); c=RD*(.0055/(d+.004))*br*.9+RD*exp(-d*9.)*.3; c+=SOD*(.0035/(max(d3,0.)+.004))*br+SOD*exp(-max(d3,0.)*12.)*.16; c+=vec3(1.,.7,.6)*smoothstep(.012,.0,d)*br*.8; float gr=fbm(vec3(u*26.,2.)); c*=.45+.9*gr; c+=RD*.03;
`),
'loop-4': scene(`
 vec2 off=vec2(0); float dr=0.; for(int k=0;k<3;k++){ float f=float(k); vec2 g=vec2(7.+f*4.,2.2+f); vec2 p=u*g+f*3.3; float id=floor(p.x); p.y+=T*(1.+floor(h1(id+f)*2.))+h1(id*2.+f)*5.; vec2 cc=fract(p)-.5; float iy=floor(p.y); cc.x+=.2*sin(p.y*3.+id)*.6; vec2 s=cc/g; float r=.008+.011*h1(id+f*2.); float d=length(s*vec2(1.,.8))-r; float m=smoothstep(.004,-.004,d); off+=-s*m*14.*smoothstep(1.2,.2,d/-r); dr+=m*.4; float tr=smoothstep(r*.6,0.,abs(s.x))*step(0.,s.y)*smoothstep(.2,0.,s.y); off.x+=s.x*tr*6.; }
 vec2 sp=u*46.; vec2 si=floor(sp); vec2 sc=fract(sp)-.5-(vec2(h2(si),h2(si+4.))-.5)*.5; float sm=smoothstep(.2*h2(si+9.),0.,length(sc)); off-=sc*sm*.12; vec2 p=u+off*.7;
 for(int i=0;i<22;i++){ float f=float(i); vec2 b=vec2(h1(f*2.1)-.5,h1(f*4.7)-.5)*1.25; float r=.05+.11*h1(f*3.); float d=length(p-b)-r; vec3 k=h1(f*8.)<.82?SOD:(h1(f*5.)<.5?MAG:CYA*.8); c+=k*(smoothstep(.03,-.02,d)*.62+smoothstep(.02,0.,abs(d+.004))*.16+exp(-max(d,0.)*14.)*.10)*(.8+.2*S(T+h1(f))); } c*=.8+dr*.35; c+=SOD*.03;
`),
'loop-5': scene(`
 vec3 V=vec3(.42,.08,1.); float g=exp(-dot(u-vec2(.1,.05),u-vec2(.1,.05))*3.2); float bar=.62+.38*pow(abs(sin(u.x*36.)),.4); float hz=.5+.8*drift(u*2.,vec2(.3,.1),2.); c=(V*.95*g+vec3(.8,.35,1.)*pow(g,4.)*.55)*bar*hz;
 vec3 rd=normalize(vec3(u*1.12+vec2(.02,.0),F*.86)); float cv=0.; 
 for(int k=0;k<11;k++){ float f=float(k); float s=f*3.7+2.; float x=-.56+f*.112+.05*(h1(s)-.5); float top=-.13+.30*h1(s*2.)-.10*step(.7,h1(s*4.)); float sc=.8+.35*h1(s*3.); vec2 A1=vec2(x*1.08,-.75),B1=vec2(x+.028*S(T+h1(s)),top); vec2 q=u-A1,b=B1-A1; float t=clamp(dot(q,b)/dot(b,b),0.,1.); float d=length(q-b*t)-mix(.052,.026,t)*sc; vec2 w=rot((h1(s*6.)-.5)*.7+.12*S(T+h1(s)))*(u-B1)/sc; 
  d=smin(d,(length(max(abs(w-vec2(0,.04))-vec2(.018,.024),0.))-.016)*sc,.02); float fing=h1(s*9.); for(int j=0;j<4;j++){ if(fing<.25&&(j==1||j==2)) continue; float e=float(j)-1.5; vec2 a=vec2(e*.0165,.072),z=vec2(e*(fing<.6?.03:.018),.15-abs(e)*.012); vec2 qq=w-a,bb=z-a; d=smin(d,(length(qq-bb*clamp(dot(qq,bb)/dot(bb,bb),0.,1.))-.0088)*sc,.006);} { vec2 a=vec2(.03,.03),z=vec2(.066,.075),qq=w-a,bb=z-a; d=smin(d,(length(qq-bb*clamp(dot(qq,bb)/dot(bb,bb),0.,1.))-.0095)*sc,.012);} 
  float m=smoothstep(.003,-.003,d); c=mix(c,V*.012,m)+V*.5*g*smoothstep(.012,.0,abs(d+.004))*m; }
 for(int k=0;k<7;k++){ float f=float(k); vec2 q=u-vec2(-.5+f*.17+.04*h1(f),-.42+.05*h1(f*3.)+.008*S(T*2.+h1(f))); float d=min(length(q*vec2(1.15,1.))-.075,length(max(abs(q-vec2(0,-.16))-vec2(.07,.05),0.))-.05); c=mix(c,V*.01,smoothstep(.003,-.003,d)); }
`),
'loop-6': scene(`
 vec3 B=vec3(.05,.2,1.); float hz=.25+1.3*drift(u*2.4,vec2(.35,.1),3.); for(int i=0;i<7;i++){ float f=float(i); vec2 o_=vec2(-.45+f*.15,.58); vec2 d=u-o_; float a=(f-3.)*.10+.26*S(T+f*.14); float an=atan(d.x,-d.y)-a; float r=length(d); float w=exp(-an*an*900.)*1.1+exp(-an*an*110.)*.28; c+=mix(B,vec3(.3,.6,1.),mod(f,2.)*.5)*w*hz*exp(-r*.9); c+=vec3(.6,.8,1.)*.0009/(dot(d,d)+.0009); }
 float fl=smoothstep(-.32,-.5,u.y); c+=B*fl*.35*hz; c+=B*.03;
`),
'loop-7': scene(`
 vec3 G=vec3(.04,1.,.36); vec2 p=rot(.5)*u; float e=.006; 
 #define H(q) (.5*sin(((q).x+.24*fbm(vec3((q)*1.5,1.)+vec3(loop(.22),0.)))*15.+S(T)*.5)+1.1*fbm(vec3((q)*vec2(3.2,1.1),4.)+vec3(loop(.3),0.)))
 float a=H(p),b=H(p+vec2(e,0)),d=H(p+vec2(0,e)); vec3 n=normalize(vec3(-(b-a)/e*.13,-(d-a)/e*.13,1.)); float r=pow(max(dot(n,normalize(vec3(-.95,.25,.18))),0.),2.2); float s=pow(max(dot(n,normalize(vec3(-.6,.2,.6))),0.),26.); float wv=.8+.2*sin(p.x*520.)*sin(p.y*520.);
 c=G*r*.8*wv+vec3(.6,1.,.8)*s*.28; c+=vec3(.0,.2,.3)*pow(max(n.x,0.),2.)*.35; c*=.35+1.*exp(-dot(u+vec2(.12,-.1),u+vec2(.12,-.1))*3.5);
`),
'loop-8': scene(`
 vec2 L=vec2(.1+.012*S(T),.12); vec2 d=u-L; float r=length(d); vec3 AM=vec3(1.,.62,.24); float an=atan(d.y,d.x); float st=pow(.5+.5*sin(an*6.+.5),22.)+.5*pow(.5+.5*sin(an*13.),30.);
 c=KEY*(.006/(r*r+.003))+AM*exp(-r*5.)*.62+AM*st*exp(-r*4.5)*.45; c+=vec3(1.,.7,.35)*exp(-abs(d.y)*170.)*exp(-abs(d.x)*2.4)*1.1; 
 for(int i=1;i<7;i++){ float f=float(i); vec2 g=u+L*(f*.55-.9)*1.7; float q=length(g)-(.02+.025*h1(f*3.)); c+=mix(AM,mod(f,2.)<.5?CYA:MAG,.45)*(smoothstep(.008,-.004,q)*.07+smoothstep(.006,0.,abs(q))*.08); }
 c+=AM*smoothstep(.012,.0,abs(r-.36))*.06; c+=vec3(1.,.85,.65)*rain(u*1.1,1.)*(.12+exp(-r*3.2)*1.1); c*=.8+.45*drift(u*2.,vec2(.2,.2),2.);
`)
};

// Facades and signage are drawn once with canvas 2D, then lit in the shader.
export function facades(W=1280,H=720){
  let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
  const base=mk(),b=base.getContext('2d'),neon=mk(),n=neon.getContext('2d'); n.fillStyle='#000';n.fillRect(0,0,W,H);
  const B=[[-10,185,330],[170,165,250],[330,205,372],[530,150,286],[675,215,392],[885,150,300],[1030,262,350]];
  for(const [x,w,h] of B){ const y=H-h-40; const g=b.createLinearGradient(0,y,0,H); g.addColorStop(0,'#120d18');g.addColorStop(1,'#1d0f1e'); b.fillStyle=g;b.fillRect(x,y,w,H-y);
    for(let j=y;j<H;j+=5)for(let i=x+((j/5)%2)*5;i<x+w;i+=10){const v=rnd();b.fillStyle=`rgba(${50+v*40|0},${22+v*16|0},${36+v*22|0},${.25+v*.45})`;b.fillRect(i,j,Math.min(9,x+w-i),4)}
    b.fillStyle='#0a080f';b.fillRect(x-4,y-7,w+8,11);b.fillRect(x,y+20,w,3);
    const cols=Math.floor(w/34),mx=(w-cols*34)/2;
    for(let r=0;r<Math.floor(h/46);r++)for(let c=0;c<cols;c++){const wx=x+mx+c*34+8,wy=y+36+r*46;b.fillStyle='#050409';b.fillRect(wx-2,wy-2,22,30);
      if(rnd()<.15){const lg=b.createLinearGradient(0,wy,0,wy+26);const k=rnd();lg.addColorStop(0,k<.8?'#ffb060':'#ff9ac0');lg.addColorStop(1,k<.8?'#a84a10':'#7a2050');b.fillStyle=lg;b.globalAlpha=.5+rnd()*.5;b.fillRect(wx,wy,18,26);b.globalAlpha=1;b.fillStyle='#0a0508';b.fillRect(wx+8,wy,2,26);b.fillRect(wx,wy+12,18,2);if(rnd()<.5){b.fillStyle='rgba(10,4,8,.75)';b.fillRect(wx,wy,18,6+rnd()*12)}}}
    if(rnd()<.6){b.fillStyle='#07060b';const tx=x+w*.3;b.fillRect(tx,y-44,34,30);b.beginPath();b.moveTo(tx-3,y-44);b.lineTo(tx+17,y-58);b.lineTo(tx+37,y-44);b.fill();for(const k of[3,16,29])b.fillRect(tx+k,y-14,2,14)}
  }
  // fire escape
  b.strokeStyle='#06050a';b.lineWidth=2;for(let r=0;r<6;r++){const y=350+r*46;b.strokeRect(700,y,80,12);for(let i=0;i<9;i++){b.beginPath();b.moveTo(700+i*10,y);b.lineTo(700+i*10,y+12);b.stroke()}b.beginPath();b.moveTo(r%2?700:780,y+12);b.lineTo(r%2?780:700,y+46);b.stroke()}
  n.globalCompositeOperation='lighter';n.lineCap='round';n.lineJoin='round';
  const M='#ff2e93',C='#12e0ff',O='#ff8a2b';
  const tube=(col,lw,path)=>{for(const [bl,a,w] of[[40,.5,lw],[12,.6,lw],[2,.8,lw*.8]]){n.save();n.shadowColor=col;n.shadowBlur=bl;n.globalAlpha=a;n.strokeStyle=col;n.lineWidth=w;path();n.restore()}n.strokeStyle='rgba(255,235,245,.42)';n.lineWidth=lw*.35;path()};
  const word=(t,x,y,s,col,vert,f='600 '+s+'px "Arial Narrow",Arial')=>{n.font=f;n.textAlign='center';n.textBaseline='middle';const L=vert?[...t].map((c,i)=>[c,x,y+i*s*.98]):[[t,x,y]];tube(col,s*.075,()=>L.forEach(([c,a,d])=>n.strokeText(c,a,d)))};
  const rect=(x,y,w,h,col,lw=3)=>tube(col,lw,()=>n.strokeRect(x,y,w,h));
  word('HOTEL',150,392,46,M,true);rect(118,362,64,238,M);
  word('Paradiso',435,345,50,C,false,'italic 50px Georgia');tube(C,3,()=>{n.beginPath();n.moveTo(345,384);n.quadraticCurveTo(440,370,528,384);n.stroke()});
  word('RECORDS',580,418,30,M,true);rect(560,396,40,222,O,2.5);
  tube(M,4,()=>{n.beginPath();n.arc(438,470,34,0,7);n.stroke();n.beginPath();n.arc(438,470,20,0,7);n.stroke();n.beginPath();n.arc(438,470,5,0,7);n.stroke()});
  word('24H',262,480,42,C);rect(222,452,80,56,M,2.5);
  word('SODIUM',812,300,34,O);word('BAR',835,366,58,M);tube(C,4,()=>{n.beginPath();n.moveTo(742,420);n.lineTo(870,420);n.lineTo(856,408);n.moveTo(870,420);n.lineTo(856,432);n.stroke()});
  word('NOODLE',955,396,34,C,true);rect(933,374,44,214,M,2.5);
  word('Midnight',1160,352,56,M,false,'italic 56px Georgia');word('CINEMA',1160,414,40,C);rect(1056,304,212,146,C,3);
  for(let i=0;i<14;i++){n.fillStyle=i%2?O:M;n.shadowColor=n.fillStyle;n.shadowBlur=16;n.beginPath();n.arc(1062+i*15.5,470,3.4,0,7);n.fill()}n.shadowBlur=0;
  word('OPEN',70,520,28,C);word('LIQUOR',1200,520,34,O);
  return [base,neon];
}
