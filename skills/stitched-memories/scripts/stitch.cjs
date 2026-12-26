// Node.js + sharp. Render an independent thread overlay after approving clean plates.
// Run: node stitch.cjs plan.json [new-output-directory] [--preview] [--report]
'use strict';
const fs=require('node:fs'), path=require('node:path');
function resolveSharp(){
  try {return require('sharp')} catch(e){
    if(e.code!=='MODULE_NOT_FOUND')throw e;
    const root=path.join(require('node:os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
    if(fs.existsSync(root))return require(root);
    throw Error("Missing sharp. Install dependencies in a project copy of scripts/ or set NODE_PATH to your node_modules directory.");
  }
}
const sharp=resolveSharp();
const W=1080,H=1920;
function check(ok,msg){ if(!ok) throw Error(msg) }
const exists=p=>fs.existsSync(p);
const svg=(body,w=W,h=H)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>');
const inRange=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const point=(p)=>Array.isArray(p)&&p.length===2&&inRange(p[0],0,W)&&inRange(p[1],0,H);
function lineArt(d,holes,material){
  const cotton=material==='cotton', ink=material==='ink';
  const stroke=(color,width,dy=0,opacity=1,extra='')=>
    '<path d="'+d+'" transform="translate(0 '+dy+')" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-opacity="'+opacity+'" stroke-linecap="round" stroke-linejoin="round" '+extra+'/>';
  const eye=holes.map(([x,y])=>'<g transform="translate('+x+' '+y+')"><ellipse cy="1" rx="5" ry="4.1" fill="#fff2da" opacity=".55"/><ellipse rx="4.5" ry="3.8" fill="#41221a" opacity=".58"/><ellipse rx="3" ry="2.6" fill="#441311"/></g>').join('');
  if(ink) return svg(stroke('#b51c18',3.2));
  const w=cotton?4.5:3.35;
  return svg(stroke('#441f0c',w+6,3.4,.045)+stroke('#361004',w+3,2.8,.09)+stroke('#310900',w+.8,2,.15)+eye+
    stroke('#870d12',w)+stroke('#ce191b',w*.76,-.38)+stroke('#ff7052',.72,-.97,.75)+
    (cotton?stroke('#ffc294',.9,-.3,.46,'stroke-dasharray=".5 3.3"'):stroke('#ffe2c4',.65,-.9,.66)));
}
function route(frame,i,plan){
  const h=plan.direction==='horizontal', a=plan.joins[i-1], b=plan.joins[i];
  let d=a==null?'':h?'M-10 '+a+' L36 '+a:'M'+a+' -10 L'+a+' 36';
  const cmds=frame.route;
  check(Array.isArray(cmds)&&cmds.length>0&&cmds[0][0]===(a==null?'M':'C'),'First frame starts with M, later frames with C');
  for(const [op,...coords] of cmds){
    check(['M','L','Q','C'].includes(op)&&coords.length===({M:2,L:2,Q:4,C:6})[op]&&coords.every((x,j)=>inRange(x,0,j%2?H:W)),'Invalid path in '+frame.file);
    d+=' '+op+coords.join(' ');
  }
  if(a!=null) check(cmds[0][h?2:1]===a && cmds[0][h?1:2]>36,'Curve must enter tangent at '+frame.file);
  if(b!=null){
    check(point(frame.exit),'Missing exit control at '+frame.file);
    d+=' C'+frame.exit.join(' ')+(h?' 1000 '+b+' 1044 '+b+' L1090 '+b:' '+b+' 1840 '+b+' 1884 L'+b+' 1930');
  }
  check((frame.holes||[]).every(point),'Bad hole coordinate');
  return lineArt(d,frame.holes||[],plan.material);
}
async function avoidZones(thread,zones,file){
  if(!zones.length)return;
  const mask=await sharp(thread).ensureAlpha().extractChannel('alpha').raw().toBuffer();
  for(const rect of zones){
    const [l,t,r,b,label]=rect;
    check([l,t,r,b].every(Number.isInteger)&&point([l,t])&&point([r,b])&&r>l&&b>t,'Invalid protected region in '+file);
    for(let y=t;y<b;y++)for(let x=l;x<r;x++){
      if(mask[y*W+x]>110)throw Error('Thread enters '+(label||'protected area')+' in '+file+' at '+x+','+y+'. Redirect the thread or hide it behind the cutout.');
    }
  }
}
async function plate(file){
  // Center without cropping. Only use reflection padding when borders are plain stock.
  const {data,info}=await sharp(file).rotate().resize(W,H,{fit:'inside'}).removeAlpha().png().toBuffer({resolveWithObject:true});
  const dx=W-info.width,dy=H-info.height;
  const left=Math.floor(dx/2),top=Math.floor(dy/2);
  if(!dx&&!dy)return data;
  return sharp(data).extend({left,top,right:dx-left,bottom:dy-top,extendWith:'mirror'}).png().toBuffer();
}
async function inspect(buf,h,at,edge){
  const {data,info}=await sharp(buf).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const picked=[];
  for(let z=at-10;z<=at+10;z++){
    const off=(h?z*info.width+edge:edge*info.width+z)*3;
    const [r,g,b]=data.subarray(off,off+3);
    if(r>115&&r>g+76&&r>b+70&&g<105) picked.push(z);
  }
  check(picked.length>=2&&picked.length<=7,'Unclear red thread at '+at+' near edge '+edge+'. Inspect plate or move join.');
  return (picked[0]+picked.at(-1)+1)/2;
}
async function main(){
  const args=process.argv.slice(2);
  const flags=args.filter(a=>a.startsWith('--'));
  const positional=args.filter(a=>!a.startsWith('--'));
  const [input,dest]=positional;
  const preview=flags.includes('--preview');
  check(input&&positional.length<=2&&flags.every(f=>['--preview','--report'].includes(f)),'Usage: node stitch.cjs plan.json [NEW_OUTPUT_DIR] [--preview] [--report]');
  const plan=JSON.parse(fs.readFileSync(input,'utf8')), frames=plan.frames;
  const h=plan.direction==='horizontal', lim=h?H:W;
  check(h||plan.direction==='vertical','Use horizontal or vertical');
  check(['cotton','silk','ink'].includes(plan.material),'Use cotton, silk or ink');
  check(Array.isArray(frames)&&frames.length>0&&frames.length===plan.joins.length+1,'Need N-1 joins for N ordered frames');
  check(plan.joins.every(v=>Number.isInteger(v)&&inRange(v,16,lim-16)),'Invalid join');
  const work=frames.map((f,i)=>{
    const file=path.resolve(path.dirname(input),f.file);
    check(exists(file),'Missing '+file);
    return {file,thread:route(f,i,plan)};
  });
  for(const [i,entry] of work.entries())await avoidZones(entry.thread,frames[i].avoid||[],frames[i].file);
  check(!dest||!exists(dest),'Choose a new output directory to preserve existing files');
  const out=dest||fs.mkdtempSync(path.join(require('node:os').tmpdir(),'stitch-'));
  if(dest) fs.mkdirSync(out,{recursive:true});
  const report=[], small=[], length=h?W:H;
  let previous;
  for(const [i,{file,thread}] of work.entries()){
    const buf=await sharp(await plate(file)).composite([{input:thread}]).removeAlpha().png().toBuffer();
    const tag=String(i+1).padStart(Math.max(2,String(frames.length).length),'0');
    fs.writeFileSync(path.join(out,tag+'.png'),buf);
    if(i){
      const at=plan.joins[i-1],next=await Promise.all([0,20].map(x=>inspect(buf,h,at,x)));
      const error=Math.abs(previous[0]-next[0]);
      check(error<=1&&[...previous,...next].every(v=>Math.abs(v-at)<=1),'Seam failed at '+tag);
      report.push({between:[i,i+1],axis:h?'y':'x',target:at,previous,next,error});
    }
    if(i+1<work.length) previous=await Promise.all([length-1,length-21].map(x=>inspect(buf,h,plan.joins[i],x)));
    if(preview&&frames.length<=24) small.push({input:await sharp(buf).resize(324,576).png().toBuffer(),left:h?324*i:0,top:h?0:576*i});
  }
  if(small.length) await sharp({create:{width:h?324*frames.length:324,height:h?576:576*frames.length,channels:3,background:'#fef1df'}}).composite(small).png().toFile(path.join(out,'preview.png'));
  const result={direction:plan.direction,material:plan.material,size:[W,H],order:frames.map(f=>path.basename(f.file)),protectedRegions:frames.reduce((n,f)=>n+(f.avoid||[]).length,0),seams:report};
  if(flags.includes('--report')) fs.writeFileSync(path.join(out,'check.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify({...result,output:path.resolve(out)}));
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
