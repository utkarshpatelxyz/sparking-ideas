/* Drawing reader: takes the lettering out of a PDF sheet and turns it into text with positions */
const Reader=(()=>{
let lib,OPS
const now=()=>performance.now()
async function init(R){ // R: {pdf,pdfWorker,tess,tessWorker,tessCore,lang} blob urls / bytes
 if(lib)return
 lib=await import(R.pdf);if(R.port)lib.GlobalWorkerOptions.workerPort=R.port;else lib.GlobalWorkerOptions.workerSrc=R.pdfWorker;OPS=lib.OPS
}
let pool=[],queue=[]
async function ocrInit(R,n){
 if(pool.length)return
 pool=await Promise.all(Array.from({length:n},()=>new Promise((ok,no)=>{
  const w=new Worker(R.ocrWorker);w.onmessage=e=>e.data.ok?ok({w}):no(Error(e.data.err));w.onerror=e=>no(Error(e.message||'reader'));w.postMessage({core:R.tessCore,lang:R.lang})})))
 pump()
}
function pump(){for(const p of pool)if(!p.busy&&queue.length){const j=queue.shift();p.busy=1;p.w.onmessage=e=>{p.busy=0;e.data.err?j.no(Error(e.data.err)):j.ok(e.data.tsv);pump()};p.w.postMessage({img:j.img,mode:j.mode},[j.img])}}
const ocr=(img,mode)=>new Promise((ok,no)=>{queue.push({img,mode,ok,no});pump()})
const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]]
// every small path on the page, in page points with y down
async function shapes(page){
 const vp=page.getViewport({scale:1}),list=await page.getOperatorList({annotationMode:0})
 let m=vp.transform.slice(),st=[],lw=1;const out=[],lines=[];let images=0
 let cur=null
 for(let i=0;i<list.fnArray.length;i++){
  const f=list.fnArray[i],a=list.argsArray[i]
  if(f===OPS.save)st.push([m,lw]);else if(f===OPS.restore){if(st.length)[m,lw]=st.pop()}
  else if(f===OPS.transform)m=mul(m,a)
  else if(f===OPS.setLineWidth)lw=a[0]
  else if(f===OPS.constructPath)cur={ops:a[0],args:a[1],m}
  else if(f===OPS.fill||f===OPS.eoFill||f===OPS.stroke||f===OPS.closeStroke){
   if(!cur)continue
   const p=cur;cur=null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,j=0;const pts=[]
   const pt=(x,y)=>{const X=p.m[0]*x+p.m[2]*y+p.m[4],Y=p.m[1]*x+p.m[3]*y+p.m[5];if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y;return [X,Y]}
   for(const o of p.ops){
    if(o===OPS.moveTo){pts.push(['M',...pt(p.args[j],p.args[j+1])]);j+=2}
    else if(o===OPS.lineTo){pts.push(['L',...pt(p.args[j],p.args[j+1])]);j+=2}
    else if(o===OPS.curveTo){pts.push(['C',...pt(p.args[j],p.args[j+1]),...pt(p.args[j+2],p.args[j+3]),...pt(p.args[j+4],p.args[j+5])]);j+=6}
    else if(o===OPS.curveTo2||o===OPS.curveTo3){const A=pt(p.args[j],p.args[j+1]),B=pt(p.args[j+2],p.args[j+3]);pts.push(['C',...A,...B,...B]);j+=4}
    else if(o===OPS.rectangle){const [x,y,w,h]=p.args.slice(j,j+4);pts.push(['M',...pt(x,y)],['L',...pt(x+w,y)],['L',...pt(x+w,y+h)],['L',...pt(x,y+h)],['Z']);j+=4}
    else if(o===OPS.closePath)pts.push(['Z'])
   }
   const s={x0,y0,x1,y1,w:x1-x0,h:y1-y0,pts,fill:f===OPS.fill||f===OPS.eoFill}
   if(s.fill)out.push(s);else lines.push(s)
  }
  else if(f===OPS.paintImageXObject||f===OPS.paintInlineImageXObject){const w=Math.hypot(m[0],m[1]),h=Math.hypot(m[2],m[3]);if(w*h>.25*vp.width*vp.height)images++}
 }
 return {fills:out,lines,w:vp.width,h:vp.height,images}
}
// letters -> lines of text; first level, then upright
function group(gl,vertical){
 const A=vertical?'y0':'x0',B=vertical?'y1':'x1',C=vertical?'x0':'y0',D=vertical?'x1':'y1'
 const cell=12,grid=new Map(),par=gl.map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i}
 gl.forEach((g,i)=>{for(let a=Math.floor(g[A]/cell);a<=Math.floor(g[B]/cell);a++)for(let c=Math.floor(g[C]/cell);c<=Math.floor(g[D]/cell);c++){const k=a+','+c;(grid.get(k)||grid.set(k,[]).get(k)).push(i)}})
 gl.forEach((g,i)=>{const H=g[D]-g[C],R=Math.max(H,4)*.75
  for(let a=Math.floor(g[A]/cell);a<=Math.floor((g[B]+R)/cell);a++)for(let c=Math.floor(g[C]/cell);c<=Math.floor(g[D]/cell);c++)for(const j of grid.get(a+','+c)||[]){
   if(j<=i&&find(i)===find(j))continue;if(i===j)continue
   const q=gl[j],h=q[D]-q[C],mx=Math.max(h,H),mn=Math.min(h,H);if(mx>14.5)continue
   const ov=Math.min(g[D],q[D])-Math.max(g[C],q[C]),gap=Math.max(g[A],q[A])-Math.min(g[B],q[B])
   const small=mn<mx*.45
   if(ov>=(small?mn*.6:mn*.55)&&gap<mx*(small?.5:.62)&&(small||mx<mn*1.9)){par[find(i)]=find(j)}
  }})
 const m=new Map();gl.forEach((g,i)=>{const r=find(i);(m.get(r)||m.set(r,[]).get(r)).push(g)})
 return [...m.values()]
}
function join(gl){
 const cell=8,grid=new Map(),par=gl.map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},e=.08
 gl.forEach((g,i)=>{for(let a=Math.floor((g.x0-e)/cell);a<=Math.floor((g.x1+e)/cell);a++)for(let c=Math.floor((g.y0-e)/cell);c<=Math.floor((g.y1+e)/cell);c++){const k=a+','+c,l=grid.get(k)||grid.set(k,[]).get(k)
  for(const j of l){const q=gl[j];if(find(i)!==find(j)&&g.x0-e<q.x1&&q.x0-e<g.x1&&g.y0-e<q.y1&&q.y0-e<g.y1){const b=box([g,q]);if(b.x1-b.x0<17&&b.y1-b.y0<17)par[find(i)]=find(j)}}l.push(i)}})
 const m=new Map();gl.forEach((g,i)=>{const r=find(i);(m.get(r)||m.set(r,[]).get(r)).push(g)})
 return [...m.values()].map(gs=>{const b=box(gs);return {...b,w:b.x1-b.x0,h:b.y1-b.y0,parts:gs,pts:gs.length===1?gs[0].pts:null}})
}
function box(gs){return {x0:Math.min(...gs.map(g=>g.x0)),y0:Math.min(...gs.map(g=>g.y0)),x1:Math.max(...gs.map(g=>g.x1)),y1:Math.max(...gs.map(g=>g.y1))}}
function textLines(sh){
 const g1=sh.fills.filter(g=>g.w<16&&g.h<16&&(g.w>.3||g.h>.3)&&g.pts.length>2)
 const arrow=g=>g.pts&&g.pts.length<=5&&g.pts.every(p=>p[0]!=='C')&&!isBar(g)
 // letters are often drawn in pieces: join the pieces that touch
 const g2=join(g1)
 const out=[],rest=[]
 for(const gs of group(g2,false)){const big=gs.filter(g=>g.h>2);if(big.length>1||(big.length&&gs.length>1&&big[0].h>3))out.push({gs,rot:0});else rest.push(...gs)}
 for(const gs of group(rest,true)){const b=box(gs);if(gs.filter(g=>g.w>2).length>1&&b.y1-b.y0>(b.x1-b.x0)*1.15)out.push({gs,rot:1});else if(b.x1-b.x0<16&&b.y1-b.y0<16&&(b.y1-b.y0>3)&&!(gs.length===1&&arrow(gs[0])))out.push({gs,rot:0})}
 for(const l of out)Object.assign(l,box(l.gs))
 return out.filter(l=>{const h=l.rot?l.x1-l.x0:l.y1-l.y0;return h>2.6&&h<24})
}
function isBar(g){return g.pts?.length===5&&(g.w<g.h*.3||g.h<g.w*.35)}
// draw lines of text in rows on clean sheets, keep the row positions, read them
const H=34,PADX=26,ROW=62,SW=1500,SH=1900
function compose(lines){
 const items=lines.map(l=>{const h=l.rot?l.x1-l.x0:l.y1-l.y0,w=l.rot?l.y1-l.y0:l.x1-l.x0;const ref=Math.max(...l.gs.map(g=>l.rot?g.w:g.h)),s=H/Math.max(ref,h*.7);return {l,s,W:w*s+PADX*2,h:h*s}}).sort((a,b)=>b.W-a.W)
 const sheets=[];let s=null
 // one text per row keeps the layout simple for the recogniser
 for(const it of items){if(it.W>SW){it.s*=SW/it.W;it.h*=SW/it.W;it.W=SW}
  if(!s||s.y+ROW>SH){s={y:14,it:[]};sheets.push(s)}
  it.y=s.y;s.it.push(it);s.y+=ROW}
 return sheets
}
function paint(sheet){
 const c=new OffscreenCanvas(Math.ceil(Math.max(...sheet.it.map(i=>i.W))+10),sheet.y+10),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000'
 for(const it of sheet.it){const l=it.l;x.save();x.translate(PADX,it.y+(ROW-it.h)/2);x.scale(it.s,it.s)
  if(l.cv){const m=.6,a=(l.x0-m)*l.k,b=(l.y0-m)*l.k,w=(l.x1-l.x0+2*m)*l.k,h=(l.y1-l.y0+2*m)*l.k;x.imageSmoothingQuality='high';if(l.rot){x.translate(l.y1,-l.x0);x.rotate(Math.PI/2)}else x.translate(-l.x0,-l.y0);x.drawImage(l.cv,a,b,w,h,l.x0-m,l.y0-m,w/l.k,h/l.k);x.restore();continue}
  if(l.rot){x.translate(l.y1,-l.x0);x.rotate(Math.PI/2)}else x.translate(-l.x0,-l.y0)
  const skip=test.nodots?new Set(marks(l).g.filter(q=>q.k==='.').map(q=>q.g)):null
  for(const g of l.gs.filter(g=>!skip?.has(g)).flatMap(g=>g.parts)){x.beginPath();for(const p of g.pts)p[0]==='M'?x.moveTo(p[1],p[2]):p[0]==='L'?x.lineTo(p[1],p[2]):p[0]==='C'?x.bezierCurveTo(p[1],p[2],p[3],p[4],p[5],p[6]):x.closePath();x.fill('evenodd')}
  x.restore()}
 return c
}
// text that is still text in the file
async function realText(page){
 const vp=page.getViewport({scale:1}),c=await page.getTextContent(),out=[]
 for(const i of c.items){if(!i.str.trim())continue
  const m=mul(vp.transform,i.transform),h=Math.hypot(m[2],m[3]),rot=Math.abs(m[1])>Math.abs(m[0])?1:0,x=m[4],y=m[5]
  out.push(rot?{x0:x-h*.75,x1:x,y0:y-i.width,y1:y,rot,t:i.str.trim(),c:99}:{x0:x,x1:x+i.width,y0:y-h*.75,y1:y,rot,t:i.str.trim(),c:99})}
 return out
}
const circles=sh=>sh.lines.concat(sh.fills).filter(l=>l.w>4&&l.w<900&&Math.abs(l.w-l.h)<Math.max(.6,l.w*.02)&&(l.pts.length>11||l.pts.filter(p=>p[0]==='C').length>=3)).map(l=>({x:(l.x0+l.x1)/2,y:(l.y0+l.y1)/2,r:l.w/2}))
// where the short pen strokes are: small round symbols are drawn from hundreds of them
function ink(sh){const m={};for(const l of sh.lines)if(l.w<1.6&&l.h<1.6){const k=Math.round((l.x0+l.x1)/4)+','+Math.round((l.y0+l.y1)/4);m[k]=(m[k]||0)+1}return m}
// scans and pictures: take the lettering off the linework, then read it like the rest
function lift(cv,k){
 const W=cv.width,H=cv.height,x=cv.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,W,H),d=im.data,N=W*H,B=new Uint8Array(N),hist=new Uint32Array(256)
 for(let i=0;i<N;i++){const g=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;B[i]=g;hist[g]++}
 let sum=0,sb=0,wb=0,best=0,th=150;for(let i=0;i<256;i++)sum+=i*hist[i];for(let i=0;i<256;i++){wb+=hist[i];if(!wb||wb===N)continue;sb+=i*hist[i];const m=sb/wb-(sum-sb)/(N-wb),v=wb*(N-wb)*m*m;if(v>best){best=v;th=i}}th=Math.min(200,th+12)
 for(let i=0;i<N;i++)B[i]=B[i]<=th?1:0
 const long=Math.round(17*k),kill=new Uint8Array(N)
 for(let y=0;y<H;y++)for(let a=0;a<W;){if(!B[y*W+a]){a++;continue}let e=a;while(e<W&&B[y*W+e])e++;if(e-a>long)kill.fill(1,y*W+a,y*W+e);a=e}
 for(let c=0;c<W;c++)for(let a=0;a<H;){if(!B[a*W+c]){a++;continue}let e=a;while(e<H&&B[e*W+c])e++;if(e-a>long)for(let q=a;q<e;q++)kill[q*W+c]=1;a=e}
 for(let i=0;i<N;i++)if(kill[i])B[i]=0
 // connected marks
 const lab=new Int32Array(N),st=new Int32Array(N),out=[],mx=16.5*k;let id=0
 for(let i=0;i<N;i++){if(!B[i]||lab[i])continue;id++;let n=0,p=0,x0=W,x1=0,y0=H,y1=0;st[n++]=i;lab[i]=id
  while(p<n){const q=st[p++],X=q%W,Y=(q-X)/W;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=X+dx,b=Y+dy;if(a<0||b<0||a>=W||b>=H)continue;const z=b*W+a;if(B[z]&&!lab[z]){lab[z]=id;st[n++]=z}}}
  const w=x1-x0+1,h=y1-y0+1;if(w<mx&&h<mx&&n>=3)out.push({x0:x0/k,y0:y0/k,x1:(x1+1)/k,y1:(y1+1)/k,w:w/k,h:h/k,pts:[['C'],['C'],['C'],['C']]});else for(let p=0;p<n;p++)B[st[p]]=0}
 for(let i=0;i<N;i++){const v=B[i]?Math.min(d[i*4],90):255;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}
 x.putImageData(im,0,0);return out
}
async function readRaster(cv,k,onStep){
 const fills=lift(cv,k),lines=textLines({fills});let n=0
 for(const l of lines)l.cv=cv,l.k=k
 const sheets=compose(lines);await Promise.all(sheets.map(async s=>{await readRows(s);onStep?.(++n/sheets.length)}))
 return lines.filter(l=>l.t).map(l=>({x0:l.x0,y0:l.y0,x1:l.x1,y1:l.y1,rot:l.rot,t:l.t,c:Math.round(l.c)}))
}
// decimal points: a speck the recogniser can miss, but a mark of its own on the drawing
function marks(l){
 const g=l.gs.map(g=>l.rot?{g,a:l.y1-g.y1,b:l.y1-g.y0,c:g.x0-l.x0,d:g.x1-l.x0}:{g,a:g.x0-l.x0,b:g.x1-l.x0,c:g.y0-l.y0,d:g.y1-l.y0}).sort((p,q)=>p.a-q.a),mh=Math.max(...g.map(q=>q.d-q.c)),tall=g.filter(q=>q.d-q.c>mh*.6)
 const med=a=>a.sort((p,q)=>p-q)[a.length>>1],H=med(tall.map(q=>q.d-q.c)),base=med(tall.map(q=>q.d))
 return {H,base,g:g.map(q=>{const w=q.b-q.a,h=q.d-q.c,dot=w<H*.34&&h<H*.34&&q.c>base-H*.36&&q.d<base+H*.14,com=!dot&&w<H*.36&&h<H*.5&&h>H*.18&&q.c>base-H*.36&&q.d>base+H*.05;return {...q,k:dot?'.':com?',':''}})}
}
function decimals(l){
 let t=l.t;if(!t||!/\d/.test(t)||l.gs.length<2)return t
 const raw=marks(l).g,g=[]
 // pieces above one another belong to one letter
 for(const q of raw){const p=g[g.length-1];if(p&&!q.k&&!p.k&&Math.min(p.b,q.b)-q.a>.45*Math.min(p.b-p.a,q.b-q.a)){p.b=Math.max(p.b,q.b);continue}g.push({...q})}
 const big=g.filter(q=>!q.k),pt=g.filter(q=>q.k);if(!pt.length)return t
 const body=[...t].filter(c=>!/[\s.,]/.test(c))
 if(big.length===body.length){ // one mark per character: put each point exactly where it is drawn
  const after={};let n=0;for(const q of g)q.k?(n&&(after[n-1]=after[n-1]||q.k)):n++
  let o='',i=-1;const c=[...t];for(let j=0;j<c.length;j++){if(/[\s.,]/.test(c[j])){o+=c[j];continue}
   i++;o+=c[j];if(after[i]&&/\d/.test(c[j])&&/\d/.test(body[i+1]||'')){o+=after[i];while(j+1<c.length&&/[\s.,]/.test(c[j+1]))j++}}
  return o}
 // "28 5mm" with a dot on the drawing: fill the gap, only when every dot is accounted for
 const gaps=[...t.matchAll(/\d (?=\d{1,2}(?!\d))/g)].length,have=(t.match(/[.,]/g)||[]).length
 if(gaps&&gaps+have===pt.length)return t.replace(/(\d) (?=\d{1,2}(?!\d))/g,'$1.')
 // letters touching each other: use the place along a plain number
 if(/^\d{2,7}$/.test(t)&&pt.length===1){const a=g[0].a,W=g[g.length-1].b-a,w=W/(t.length+.5),i=Math.round(((pt[0].a+pt[0].b)/2-a-w*.25)/w);if(i>0&&i<t.length)return t.slice(0,i)+pt[0].k+t.slice(i)}
 return t
}
const test={nodots:false}
async function readRows(s){
 const c=paint(s),tsv=await ocr(await(await c.convertToBlob({type:'image/png'})).arrayBuffer(),6)
 for(const row of tsv.split('\n')){const v=row.split('\t');if(v[0]!=='5'||!v[11]?.trim())continue
  const it=s.it[Math.round((+v[7]+v[9]/2-14-ROW/2)/ROW)];if(!it)continue
  it.l.t=it.l.t?it.l.t+' '+v[11].trim():v[11].trim();it.l.c=Math.min(it.l.c??100,+v[10])}
 for(const it of s.it)it.l.t=decimals(it.l)
}
// drawings come in many sheet sizes: bring the lettering to one common height
function unit(sh){const h=textLines(sh).filter(l=>!l.rot&&l.gs.length>3).map(l=>l.y1-l.y0).sort((a,b)=>a-b),big=sh.fills.filter(g=>g.h>16&&g.h<60&&g.w<60&&g.pts.some(p=>p[0]==='C')).length
 let m=h[h.length>>1];if(h.length>=25&&m>3.6&&m<13)return 1;if(h.length<25){if(big<80)return 1;m=24}
 const u=Math.max(.3,Math.min(4,7/m)),q=o=>{for(const k of ['x0','y0','x1','y1','w','h'])o[k]*=u;for(const p of o.pts)for(let i=1;i<p.length;i++)p[i]*=u};sh.fills.forEach(q);sh.lines.forEach(q);sh.w*=u;sh.h*=u;return u}
async function readSheet(page,onStep){
 const sh=await shapes(page),u=unit(sh),lines=textLines(sh),sheets=compose(lines),real=(await realText(page)).map(l=>({...l,x0:l.x0*u,x1:l.x1*u,y0:l.y0*u,y1:l.y1*u}))
 if(lines.length<25&&real.length<25&&sh.images){
  const L=Math.max(sh.w,sh.h),f=2384/L,s=Math.min(5,5600/L),vp=page.getViewport({scale:s}),c=new OffscreenCanvas(vp.width,vp.height)
  await page.render({canvasContext:c.getContext('2d',{willReadFrequently:true}),viewport:vp}).promise
  return {w:sh.w*f,h:sh.h*f,u:f,scan:true,lines:await readRaster(c,s/f,onStep),circles:[],ink:{}}
 }
 let k=0;await Promise.all(sheets.map(async s=>{await readRows(s);onStep?.(++k/sheets.length)}))
 const out=lines.filter(l=>l.t).map(l=>({x0:l.x0,y0:l.y0,x1:l.x1,y1:l.y1,rot:l.rot,t:l.t,c:Math.round(l.c)})).concat(real)
 return {w:sh.w,h:sh.h,u,scan:false,lines:out,circles:circles(sh),ink:ink(sh)}
}
async function readPicture(bmp,onStep){const L=Math.max(bmp.width,bmp.height),q=Math.max(1,Math.min(2.5,5600/L)),c=new OffscreenCanvas(bmp.width*q,bmp.height*q);c.getContext('2d',{willReadFrequently:true}).drawImage(bmp,0,0,c.width,c.height);const f=2384/L;return {w:bmp.width*f,h:bmp.height*f,u:f,scan:true,lines:await readRaster(c,q/f,onStep),circles:[],ink:{}}}
// for comparing drawings: find the lines of text first, read only the ones that are needed
async function linesOf(page){const sh=await shapes(page),u=unit(sh),q=l=>{l.x0/=u;l.x1/=u;l.y0/=u;l.y1/=u;return l},real=await realText(page);return {lines:textLines(sh).map(l=>({...l,b:q({x0:l.x0,x1:l.x1,y0:l.y0,y1:l.y1})})).concat(real.map(l=>({...l,real:true,b:{x0:l.x0,x1:l.x1,y0:l.y0,y1:l.y1}}))),images:sh.images,n:sh.fills.length+sh.lines.length,u}}
function linesOfPicture(cv,k){const L=textLines({fills:lift(cv,k)});for(const l of L){l.cv=cv;l.k=k;l.b={x0:l.x0*k,x1:l.x1*k,y0:l.y0*k,y1:l.y1*k}}return L}
async function read(lines){const L=lines.filter(l=>!l.real&&l.t===undefined);L.forEach(l=>l.t='');await Promise.all(compose(L).map(readRows))}
return {test,linesOf,linesOfPicture,read,init,ocrInit,shapes,textLines,compose,paint,readSheet,readPicture,open:async(d,o)=>lib.getDocument({data:d,verbosity:0,isEvalSupported:false,...o}).promise,get pdf(){return lib}}
})()
