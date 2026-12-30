// Real footage: Seedance 2.5 through the Higgsfield CLI. Prints the plan and spends nothing unless --go is given.
//   node tools/footage.mjs artist --go            both artist takes, saved to .footage/
//   node tools/footage.mjs rest --ref <job id> --go   the other 14 clips, graded from the take you kept
//   node tools/footage.mjs install artist-a       re-encode .footage/artist-a.mp4 into public/clips/artist.mp4
//   node tools/footage.mjs install                the same for every other downloaded clip
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process'; import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), raw=path.join(root,'.footage'), S=JSON.parse(fs.readFileSync(path.join(root,'tools/shots.json'),'utf8'));
const a=process.argv.slice(2), what=a[0], go=a.includes('--go'), ref=a.includes('--ref')?a[a.indexOf('--ref')+1]:null, rate={'720p':7,'1080p':16};
const isArtist=s=>s.id.startsWith('artist-');
if(what==='install'){ const pick=a[1]; for(const s of S.shots){ if(pick?s.id!==pick:isArtist(s))continue; const f=path.join(raw,s.id+'.mp4'); if(!fs.existsSync(f)){console.log('missing',s.id);continue}
  const w=s.ratio==='1:1'?640:1280; execFileSync('ffmpeg',['-y','-loglevel','error','-i',f,'-an','-vf',`scale=${w}:-2`,'-c:v','libx264','-crf','21','-pix_fmt','yuv420p','-g','24','-bf','0','-movflags','+faststart',path.join(root,'public/clips',s.file)],{stdio:'inherit'}); console.log('installed',s.file); } process.exit(); }
const list=S.shots.filter(s=>what==='artist'?isArtist(s):what==='rest'?!isArtist(s):false); if(!list.length){console.log('usage: footage.mjs artist|rest|install');process.exit(1)}
if(what==='rest'&&go&&!ref){console.log('Pass --ref <job id of the artist take you kept>');process.exit(1)}
console.log('Estimated credits:',list.reduce((n,s)=>n+s.seconds*rate[s.resolution],0)); fs.mkdirSync(raw,{recursive:true});
for(const s of list){ const prompt=[s.prompt,...s.use.map(k=>S[k])].join(' '); const args=['generate','create',S.model,'--prompt',prompt,'--mode',ref?'omni_reference':'t2v','--duration',String(s.seconds),'--resolution',s.resolution,'--aspect_ratio',s.ratio,'--generate_audio','false',...(ref?['--video-references',ref]:[]),'--wait','--wait-timeout','20m','--json'];
  if(!go){console.log(`${s.id}  ${s.seconds}s ${s.resolution} ${s.ratio}  ${s.seconds*rate[s.resolution]} credits`);continue}
  if(fs.existsSync(path.join(raw,s.id+'.mp4'))){console.log('have',s.id);continue}
  const cli=process.platform==='win32'?[process.execPath,[path.join(process.env.APPDATA,'npm/node_modules/@higgsfield/cli/bin/higgsfield.js'),...args]]:['higgsfield',args];
  const out=execFileSync(cli[0],cli[1],{encoding:'utf8',maxBuffer:1e8}); fs.writeFileSync(path.join(raw,s.id+'.json'),out); const url=out.match(/https?:\/\/[^"\s]+\.mp4[^"\s]*/)?.[0]; if(!url){console.log('no video url for',s.id,'see .footage/'+s.id+'.json');continue}
  fs.writeFileSync(path.join(raw,s.id+'.mp4'),Buffer.from(await (await fetch(url)).arrayBuffer())); console.log('saved',s.id,url); }
