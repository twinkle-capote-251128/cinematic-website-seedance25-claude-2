// node tools/review.mjs <round> [1440|390] [shot ...]   needs `npm run dev`
import puppeteer from 'puppeteer-core'; import fs from 'node:fs'; import path from 'node:path';
const seen=new Set(), PERF=!!process.env.PERF;
const [round='1',width='1440',...only]=process.argv.slice(2), W=+width, H=W<700?844:900, out=path.join(process.env.SHOTS||'.shots','r'+round); fs.mkdirSync(out,{recursive:true});
const b=await puppeteer.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage(); p.on('pageerror',e=>console.log('PAGEERROR',e.message)); p.on('console',m=>['error','warn'].includes(m.type())&&!seen.has(m.text().slice(-80))&&seen.add(m.text().slice(-80))&&console.log(m.type(),m.text().slice(0,300))); p.on('requestfailed',r=>console.log('REQFAIL',r.url(),r.failure()?.errorText));
await p.setViewport({width:W,height:H,deviceScaleFactor:W<700?2:1,isMobile:W<700,hasTouch:W<700}); await p.goto(process.env.URL||'http://localhost:5173',{waitUntil:'domcontentloaded'}); await p.waitForFunction('document.documentElement.dataset.ready',{timeout:40000});
if(!PERF)await p.evaluate('window.__lock=1'); const z=ms=>new Promise(r=>setTimeout(r,ms)), S=await p.evaluate('__vk.S'); const go=(y,d=.9)=>p.evaluate((y,d)=>new Promise(r=>__vk.lenis.scrollTo(y,{duration:d,onComplete:r,force:true})),y,d);
const shot=n=>p.screenshot({path:path.join(out,`${n}-${W}.jpg`),type:'jpeg',quality:88}); const pin=(id,k)=>S[id].top+(S[id].h-H)*k;
const perf=async(n,ms=1500)=>{const r=await p.evaluate(ms=>new Promise(r=>{const a=[];window.__probe=d=>a.push(d);setTimeout(()=>{window.__probe=null;a.sort((x,y)=>x-y);r({fps:(1000/(a.reduce((s,v)=>s+v,0)/a.length)).toFixed(1),p95:a[a.length*.95|0].toFixed(1),q:__vk.quality})},ms)}),ms);console.log(W,n,JSON.stringify(r))};
const steps=[
 ['1-hero',async()=>{await z(5200)}],['2-midscroll',async()=>{await go(pin('hero',.5));await z(500)}],
 ['3-interlude-half',async()=>{await go(pin('interlude',.3),1.2);await z(2300)}],['3b-interlude-open',async()=>{await go(pin('interlude',.80));await z(500)}],
 ['4-transition',async()=>{await go(S.discography.top-H*.42);await z(700)}],['5-carousel',async()=>{await go(pin('discography',.06+.88*3/7),1.4);await z(2600)}],
 ['5b-spin',async()=>{if(W<700)return;await p.mouse.move(1000,500);await p.mouse.down();for(let i=0;i<8;i++){await p.mouse.move(1000-i*70,500);await z(16)}}],
 ['6-tour',async()=>{if(W>700)await p.mouse.up();await go(S.tour.top+H*.42,1.2);if(W>700){await p.mouse.move(420,330);const r=await p.evaluate(()=>{const b=document.querySelector('.outline .row[data-i="2"] .city').getBoundingClientRect();return [b.left+b.width*.42,b.top+b.height*.5]});await p.mouse.move(...r,{steps:8});}await z(1900)}],
 ['7-close',async()=>{await go(pin('close',.52),1.2);await z(1500)}],['7b-end',async()=>{await go(pin('close',1));await z(1200)}]];
for(const [n,f] of steps){ await f(); if(!only.length||only.some(o=>n.startsWith(o))){await shot(n);if(PERF&&!n.endsWith('spin'))await perf(n,900)} }
await b.close();
