// Renders the stand-in clips: node tools/render.mjs [--still] [id ...]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {spawn} from 'node:child_process'; import {fileURLToPath} from 'node:url'; import puppeteer from 'puppeteer-core';
const dir=path.dirname(fileURLToPath(import.meta.url)), out=path.join(dir,'../public/clips'); fs.mkdirSync(out,{recursive:true});
const args=process.argv.slice(2), still=args.includes('--still'), pick=args.filter(a=>!a.startsWith('--')); const stillDir=process.env.STILLS||path.join(dir,'../.stills'); if(still)fs.mkdirSync(stillDir,{recursive:true});
const FPS=24, hero={w:1280,h:720,s:8,stack:1}, sq={w:640,h:640,s:6}, wide={w:1280,h:720,s:8};
const CLIPS={artist:hero,crowd:{...hero,w:960,h:540},buildings:hero,sky:{...wide,w:960,h:540,bloom:.6},interlude:wide,tour:wide,close:wide}; for(let i=1;i<9;i++)CLIPS['loop-'+i]=sq;
const page=`<!doctype html><script type="module">
import {SCENES,POST,facades} from '/scenes.js';
const cv=document.createElement('canvas'),g=cv.getContext('webgl2',{preserveDrawingBuffer:true});g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
const VS='#version 300 es\\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
const prog=(fs)=>{const p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(p,h)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p};
const tex=(c)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t};
let st;
window.setup=(id,W,H,stack,bloom)=>{cv.width=W;cv.height=stack?H*2:H;const P=prog(SCENES[id]),Q=prog(POST);let a=null,b=null;if(id==='buildings'){[a,b]=facades(W,H).map(tex)}
 const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,8,g.RGBA16F,W,H);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
 const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);st={P,Q,t,f,a,b,W,H,stack,bloom}};
window.frame=async(T,url)=>{const {P,Q,t,f,a,b,W,H,stack,bloom}=st;const u=(p,n)=>g.getUniformLocation(p,n);
 g.useProgram(P);g.bindFramebuffer(g.FRAMEBUFFER,f);g.viewport(0,0,W,H);g.uniform2f(u(P,'R'),W,H);g.uniform1f(u(P,'T'),T);g.uniform1i(u(P,'TA'),0);g.uniform1i(u(P,'TB'),1);if(a){g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,a);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,b)}
 g.enable(g.SCISSOR_TEST);const N=6;for(let y=0;y<N;y++){g.scissor(0,Math.floor(H*y/N),W,Math.ceil(H/N)+1);g.drawArrays(g.TRIANGLES,0,3);g.flush()}g.disable(g.SCISSOR_TEST);
 g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);g.generateMipmap(g.TEXTURE_2D);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,cv.width,cv.height);g.useProgram(Q);g.uniform1i(u(Q,'S'),0);g.uniform2f(u(Q,'R'),W,H);g.uniform1f(u(Q,'T'),T);g.uniform1f(u(Q,'uBloom'),bloom);g.uniform1f(u(Q,'uStack'),stack?1:0);g.drawArrays(g.TRIANGLES,0,3);
 const bl=await new Promise(r=>cv.toBlob(r,'image/jpeg',.96));await fetch(url,{method:'POST',body:bl})};
window.ready=1;</script>`;
let sink; const srv=http.createServer((q,r)=>{ if(q.method==='POST'){const b=[];q.on('data',d=>b.push(d)).on('end',async()=>{await sink(Buffer.concat(b));r.end()});return}
 if(q.url==='/scenes.js'){r.setHeader('content-type','text/javascript');return r.end(fs.readFileSync(path.join(dir,'scenes.js')))} r.setHeader('content-type','text/html');r.end(page)}).listen(0,'127.0.0.1');
await new Promise(r=>srv.on('listening',r)); const base=`http://127.0.0.1:${srv.address().port}`;
const br=await puppeteer.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,protocolTimeout:600000,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const pg=await br.newPage(); pg.on('pageerror',e=>console.log('ERR',e.message)); await pg.goto(base); await pg.waitForFunction('window.ready');
for(const id of pick.length?pick:Object.keys(CLIPS)){ const c=CLIPS[id],t0=Date.now(); try{ await pg.evaluate((...a)=>setup(...a),id,c.w,c.h,c.stack||0,c.bloom??1);
 if(still){ for(const T of [.1,.62]){ sink=b=>fs.writeFileSync(path.join(stillDir,`${id}-${T}.jpg`),b); await pg.evaluate((T,u)=>frame(T,u),T,base+'/f'); } }
 else { const n=c.s*FPS, ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r',FPS,'-i','-','-c:v','libx264','-preset','medium','-crf',c.w===640?'24':'22','-pix_fmt','yuv420p','-g','24','-bf','0','-movflags','+faststart','-an',path.join(out,id+'.mp4')],{stdio:['pipe','inherit','inherit']});
  sink=b=>new Promise(r=>ff.stdin.write(b,r)); for(let i=0;i<n;i++) await pg.evaluate((T,u)=>frame(T,u),i/n,base+'/f'); ff.stdin.end(); await new Promise(r=>ff.on('close',r)); }
 console.log(id,((Date.now()-t0)/1000).toFixed(1)+'s'); }catch(e){console.log(id,'FAILED',e.message.slice(0,600))} }
await br.close(); srv.close();
