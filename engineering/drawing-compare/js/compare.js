/* Drawing Compare: from two opened files to a list of changes.
   Everything here runs on the visitor's device. Nothing is sent or stored.
   docs.old and docs.neu are { n: number of sheets, pdf: pdf.js document } or { n: 1, pic: ImageBitmap } */
const docs={}
const Compare={
 px:5400,  // long side of a sheet while it is compared, in pixels (app.js lowers it on phones)
 area:1e9,  // most pixels in one picture (app.js lowers it on phones)
 sure:80,  // text read with less confidence than this is shown as "check by eye"
}
const free=(...l)=>l.forEach(c=>{if(c)c.width=c.height=0})
const dims=async(k,p)=>{const d=docs[k];if(d.pic)return {w:d.pic.width,h:d.pic.height};const v=(await d.pdf.getPage(p)).getViewport({scale:1});return {w:v.width,h:v.height}}
// draw sheet p of a document into a W x H canvas; T maps its own base pixels to the frame
async function paint(k,p,W,H,base,T,notes){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,W,H);const d=docs[k];if(!d||!p)return c;T=T||{a:1,b:0,x:0,y:0}
 if(d.pic){x.setTransform(T.a*base,T.b*base,-T.b*base,T.a*base,T.x,T.y);x.imageSmoothingQuality='high';x.drawImage(d.pic,0,0);x.setTransform(1,0,0,1,0,0);return c}
 const pg=await d.pdf.getPage(p);await pg.render({canvasContext:x,viewport:pg.getViewport({scale:base}),transform:[T.a,T.b,-T.b,T.a,T.x,T.y],annotationMode:notes?1:0,background:'#fff'}).promise;return c}
/* which old sheet belongs to which new one: compare small pictures of them */
async function thumbs(k){const o=[];for(let p=1;p<=docs[k].n;p++){const d=await dims(k,p),L=Math.max(d.w,d.h),s=190/L,W=Math.round(d.w*s),H=Math.round(d.h*s),c=await paint(k,p,W,H,s),g=c.getContext('2d').getImageData(0,0,W,H).data,v=new Float32Array(48*48);for(let y=0;y<H;y++)for(let x=0;x<W;x++)v[Math.floor(y*48/H)*48+Math.floor(x*48/W)]+=255-g[(y*W+x)*4+1];const m=v.reduce((a,b)=>a+b)/v.length;let q=0;for(let i=0;i<v.length;i++){v[i]-=m;q+=v[i]*v[i]}q=Math.sqrt(q)||1;for(let i=0;i<v.length;i++)v[i]/=q;o.push({p,v,c,land:d.w>d.h,d})}return o}
function match(A,B){if(A.length===1&&B.length===1)return [{a:1,b:1,s:1}];/* one sheet each: always compare them */const S=[];for(const a of A)for(const b of B)S.push([a.land===b.land?a.v.reduce((s,q,i)=>s+q*b.v[i],0)-Math.abs(a.p-b.p)*.004:-1,a.p,b.p]);S.sort((x,y)=>y[0]-x[0]);const ua=new Set(),ub=new Set(),out=[];for(const [s,a,b] of S)if(s>.55&&!ua.has(a)&&!ub.has(b)){ua.add(a);ub.add(b);out.push({a,b,s})}
 for(const b of B)if(!ub.has(b.p))out.push({a:0,b:b.p,s:0});for(const a of A)if(!ua.has(a.p))out.push({a:a.p,b:0,s:0});return out.sort((x,y)=>(x.b||x.a+.5)-(y.b||y.a+.5))}
/* one pair of sheets */
const DATE=/\b\d{1,2}[-. ](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-. ]\d{2,4}\b|\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b|\b20\d\d-\d\d-\d\d\b/i,REV=/^(REV\.?|REVISION|IFR|IFC|IFA|IFI|AFC|AB|AS BUILT|ISSUED FOR .*|RE-?ISSUED.*|FOR (REVIEW|APPROVAL|CONSTRUCTION).*)( ?\w{1,2})?$/i
const scanned=async(k,p)=>{const l=await(await docs[k].pdf.getPage(p)).getOperatorList({annotationMode:0});const O=Reader.pdf.OPS;return l.fnArray.length<600&&l.fnArray.some(f=>f===O.paintImageXObject||f===O.paintInlineImageXObject)}
async function one(q,say,sens,ocr){
 const ref=q.b?['neu',q.b]:['old',q.a],d=await dims(...ref),L=Math.max(d.w,d.h),PX=Math.min(Compare.px,Math.floor(Math.sqrt(Compare.area*L/Math.min(d.w,d.h)))),k=PX/L,W=Math.round(d.w*k),H=Math.round(d.h*k),s={...q,W,H,kb:k,ch:[],notes:[],T:null}
 if(!q.a||!q.b){s.lone=q.b?'new':'gone';const c=await paint(ref[0],ref[1],W,H,k);s.over=await blobOf(c);s.ch.push({x0:W*.02,y0:H*.02,x1:W*.98,y1:H*.98,kind:'sheet',t:q.b?'This sheet is new in the latest revision':'This sheet is not in the latest revision',was:'',now:'',type:q.b?'Added':'Removed',st:'',note:''});await crops(s,q.b?null:c,q.b?c:null);free(c);return s}
 const da=await dims('old',q.a),ka=PX/Math.max(da.w,da.h);s.ka=ka
 say('laying one over the other',.05);const cb=await paint('neu',q.b,W,H,k),dB=cb.getContext('2d').getImageData(0,0,W,H).data,B=Diff.mask(dB,W*H),gB=Diff.soft(Diff.grey(dB,W,H),W,H);await Diff.yieldUI()
 const al=q.T?{T:q.T,err:0}:await Diff.align(T=>paint('old',q.a,W,H,ka,T),B.m,W,H,()=>say('laying one over the other',.2));s.T=al.T
 const ca=await paint('old',q.a,W,H,ka,al.T),dA=ca.getContext('2d').getImageData(0,0,W,H).data,A=Diff.mask(dA,W*H),gA=Diff.soft(Diff.grey(dA,W,H),W,H);say('looking for changes',.45);await Diff.yieldUI()
 const photo=docs.old.pic||docs.neu.pic||await scanned('old',q.a)||await scanned('neu',q.b),w=Math.max(Diff.wobble(A,B,W,H),photo?3:0),r=Math.max(0,w+(sens==='fine'?-1:sens==='rough'?2:0)),D=Diff.compare(A,B,W,H,{r,tidy:r>0&&sens!=='fine'});s.photo=!!photo;s.same=D.same;s.r=r
 await Diff.yieldUI();say('reading what changed',.6)
 const min=r===0?3:sens==='fine'?5:sens==='rough'?40:r>1?20:6,comp=Diff.cells(D.all,W,H,4,min).filter(c=>r<2||Math.max(c.x1-c.x0,c.y1-c.y0)>8).filter(c=>!photo||!(c.x1-c.x0>W*.5&&c.y1-c.y0>H*.5||c.x1<W*.035||c.x0>W*.965||c.y1<H*.03||c.y0>H*.97))
 // lines of text on both sheets, in the frame of the new one
 const lines=async(key,p,cv,scale,T)=>{let L=[];const d=docs[key];if(!d.pic){const o=await Reader.linesOf(await d.pdf.getPage(p));if(o.lines.length>=25||!o.images)return o.lines.map(l=>{const a=Diff.ap(T,l.b.x0*scale,l.b.y0*scale),b=Diff.ap(T,l.b.x1*scale,l.b.y1*scale);l.f={x0:a[0],y0:a[1],x1:b[0],y1:b[1]};return l})}const z=2384/Math.max(W,H);return Reader.linesOfPicture(cv,1/z).map(l=>{l.f=l.b;return l})}
 const id={a:1,b:0,x:0,y:0},copies=[],cp=c=>{const o=document.createElement('canvas');copies.push(o);o.width=W;o.height=H;o.getContext('2d',{willReadFrequently:true}).drawImage(c,0,0);return o}
 const [la,lb]=[await lines('old',q.a,cp(ca),ka,al.T),await lines('neu',q.b,cp(cb),k,id)]
 // when the sheets do not fit to the pixel, look at every character by its shape as well
 if(r>0&&sens!=='rough'){say('checking every character',.58);await Diff.yieldUI();const V=[],one=(l,m)=>{const h=l.rot?l.f.x1-l.f.x0:l.f.y1-l.f.y0;if(h<7||h>70)return;for(const g of Diff.split(m,W,l.f,l.rot)){const len=l.rot?g.y1-g.y0:g.x1-g.x0;if(len>h*2.6||len<2)continue;V.push({g,l,v:Diff.like(gA,gB,W,H,g,r+1)})}};let n=0;for(const l of lb){one(l,B.m);if(++n%250===0)await Diff.yieldUI()}
  const q=V.map(o=>o.v).sort((a,b)=>a-b),thr=photo?Math.max(.74,Math.min(.9,(q[Math.floor(q.length*.04)]||.9)-.02)):.905;for(const o of V)if(o.v<thr){const g=o.g;comp.push({...g,n:photo?22:30,shape:o.v});for(let y=g.y0;y<g.y1;y++)for(let i=y*W+g.x0,e=y*W+g.x1;i<e;i++){if(B.m[i]&&!A.m[i])D.neu[i]=D.all[i]=1;if(A.m[i]&&!B.m[i])D.old[i]=D.all[i]=1}}}
 // the picture: what stayed is grey, what went is red, what is new is blue
 {const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),p=new Uint32Array(im.data.buffer),gr=0xff000000;const thickO=Diff.grow(D.old,W,H,1),thickN=Diff.grow(D.neu,W,H,1);for(let i=0;i<W*H;i++)p[i]=D.mark[i]?0xff30a8f5:thickN[i]&&(D.neu[i]||!B.m[i]||!A.m[i])?0xffe8590c:thickO[i]&&(D.old[i]||!B.m[i])?0xff1f2ee0:B.m[i]||A.m[i]?0xff9c9187:0xffffffff;x.putImageData(im,0,0);s.over=await blobOf(c);free(c)}
 const G=new Map(),cell=120,put=(l,o)=>{l.o=o;for(let y=Math.floor(l.f.y0/cell);y<=Math.floor(l.f.y1/cell);y++)for(let x=Math.floor(l.f.x0/cell);x<=Math.floor(l.f.x1/cell);x++){const g=x+','+y;(G.get(g)||G.set(g,[]).get(g)).push(l)}};la.forEach(l=>put(l,0));lb.forEach(l=>put(l,1))
 const tx=new Set(),rest=[];for(const c of comp){const mx=(c.x0+c.x1)/2,my=(c.y0+c.y1)/2,f=(G.get(Math.floor(mx/cell)+','+Math.floor(my/cell))||[]).filter(l=>mx>l.f.x0-3&&mx<l.f.x1+3&&my>l.f.y0-3&&my<l.f.y1+3&&c.x1-c.x0<l.f.x1-l.f.x0+14&&c.y1-c.y0<l.f.y1-l.f.y0+14);if(f.length)f.forEach(l=>{tx.add(l);l.hit=(l.hit||0)+c.n;if(c.shape<.7)l.sure=1});else rest.push(c)}
 // a changed text brings in its partner on the other sheet
 for(const l of [...tx])for(const m of l.o?la:lb)if(!tx.has(m)&&Diff.hits(l.f,m.f,0)){const ov=Math.min(l.f.y1,m.f.y1)-Math.max(l.f.y0,m.f.y0),ox=Math.min(l.f.x1,m.f.x1)-Math.max(l.f.x0,m.f.x0);if(ov>.4*Math.min(l.f.y1-l.f.y0,m.f.y1-m.f.y0)&&ox>.3*Math.min(l.f.x1-l.f.x0,m.f.x1-m.f.x0))tx.add(m)}
 const items=[...tx].map(l=>({...l.f,l})),tg=Diff.gather(items,r>1?5:3),geo=Diff.gather(rest,30,Math.min(W,H)*.3)
 // text inside a changed piece of drawing belongs to it
 let all=[];for(const g of geo){const own=g.x1-g.x0>W*.3&&g.y1-g.y0>H*.3?[]:tg.filter(t=>!t.used&&Diff.hits(g,t,4)&&(g.x1-g.x0)*(g.y1-g.y0)>(t.x1-t.x0)*(t.y1-t.y0)*.5);own.forEach(t=>t.used=1);const b=own.reduce((b,t)=>Diff.join(b,t),{x0:g.x0,y0:g.y0,x1:g.x1,y1:g.y1});all.push({...b,geo:g.of,txt:own.flatMap(t=>t.of.map(o=>o.l))})}
 for(const t of tg)if(!t.used)all.push({x0:t.x0,y0:t.y0,x1:t.x1,y1:t.y1,geo:[],txt:t.of.map(o=>o.l)})
 all=all.filter(c=>c.txt.length||c.geo.reduce((a,g)=>a+g.n,0)>=(r>1?60:r?14:5))
 // a piece of linework is easier to find with the name beside it
 const mid=l=>[(l.f.x0+l.f.x1)/2,(l.f.y0+l.f.y1)/2];for(const c of all)if(!c.txt.length){let m=230;for(const l of lb){if((l.gs?.length||l.t?.length||0)<2||l.rot)continue;const [x,y]=mid(l),d=Math.hypot(Math.max(c.x0-x,0,x-c.x1),Math.max(c.y0-y,0,y-c.y1));if(d<m){m=d;c.by=l}}}
 const want=[...new Set(all.flatMap(c=>c.txt.concat(c.by||[])))];if(want.length&&await ocr!=='no')for(let i=0;i<want.length;i+=90){await Reader.read(want.slice(i,i+90));say('reading what changed',.62+.3*Math.min(1,(i+90)/want.length))}
 const cnt=(M,c)=>{let n=0;for(let y=Math.max(0,Math.floor(c.y0));y<Math.min(H,c.y1);y++)for(let x=Math.max(0,Math.floor(c.x0)),a=y*W+x;x<Math.min(W,c.x1);x++,a++)n+=M[a];return n}
 const say2=(l)=>l.sort((a,b)=>Math.abs(a.f.y0-b.f.y0)>(a.f.y1-a.f.y0)*.6?a.f.y0-b.f.y0:a.f.x0-b.f.x0).map(l=>(l.t||'').trim()).filter(Boolean).join(' ')
 for(const c of all){const was=say2(c.txt.filter(l=>!l.o)),now=say2(c.txt.filter(l=>l.o)),o=cnt(D.old,c),n=cnt(D.neu,c),flat=t=>t.replace(photo?/[\s.,]/g:/\s/g,'').toUpperCase(),tight=t=>t.replace(/\s/g,'').toUpperCase();const doubt=c.txt.length>0&&(!!photo||c.txt.some(l=>!l.real&&(!(l.t||'').trim()||(l.c??0)<Compare.sure)));let type=o>n*7?'Removed':n>o*7?'Added':'Changed',kind=c.txt.length&&!c.geo.length?'text':'line',t=''
  if(kind==='text'){if(was&&now&&flat(was)===flat(now)){const a=c.txt.filter(l=>!l.o)[0],b=c.txt.filter(l=>l.o)[0],mv=a&&b?Math.hypot(a.f.x0-b.f.x0,a.f.y0-b.f.y0):0;if(mv<2.5&&r>0&&(photo||o+n<40)&&!c.txt.some(l=>l.sure))continue;const alike=tight(was)===tight(now);type=mv>2.5&&alike?'Moved':'Changed';t=!alike?'':mv>2.5?'Text moved: '+now:'Same text, drawn differently: '+now}else if(!was&&now)type='Added';else if(was&&!now)type='Removed';if(type==='Added'&&was&&was.length<now.length*.4||type==='Removed'&&now&&now.length<was.length*.4)c.one=1;else if(was&&now&&type!=='Moved')type='Changed'}
  else t=type==='Added'?'New lines':type==='Removed'?'Lines removed':'Lines changed';if(kind==='line'&&(was||now)&&type!=='Changed')t+=' with text: '+(now||was)
  const rev=kind==='text'&&!!(was||now)&&[was,now].filter(Boolean).every(v=>DATE.test(v)||REV.test(v.trim()));s.ch.push({x0:c.x0,y0:c.y0,x1:c.x1,y1:c.y1,doubt,conf:c.txt.map(l=>l.real?99:l.c),kind:rev?'rev':kind,type,was:kind==='text'&&!(c.one&&type==='Added')?was:'',now:kind==='text'&&!(c.one&&type==='Removed')?now:'',t:kind==='line'&&!was&&!now&&c.by?.t?t+', near '+c.by.t.trim():t,st:'',note:''})}
 // same text gone in one place and new close by: it was moved
 for(const a of s.ch)if(a.type==='Removed'&&a.was&&!a.dead){const b=s.ch.find(b=>b.type==='Added'&&!b.dead&&b.now.replace(/\s/g,'')===a.was.replace(/\s/g,'')&&b.now.length>2&&Math.hypot(b.x0-a.x0,b.y0-a.y0)<W*.06);if(b){b.dead=1;Object.assign(a,Diff.join(a,b),{type:'Moved',t:'Text moved: '+a.was,now:a.was,doubt:a.doubt||b.doubt})}}
 s.ch=s.ch.filter(c=>!c.dead).map(c=>{const g=7;return {...c,x0:Math.max(0,c.x0-g),y0:Math.max(0,c.y0-g),x1:Math.min(W,c.x1+g),y1:Math.min(H,c.y1+g)}}).sort((a,b)=>Math.floor(a.y0/(H/9))-Math.floor(b.y0/(H/9))||a.x0-b.x0)
 // comments of the old PDF, and coloured marks printed on it
 const nt=[];if(docs.old.pdf){const pg=await docs.old.pdf.getPage(q.a),vp=pg.getViewport({scale:ka});for(const a of await pg.getAnnotations().catch(()=>[])){if(/^(Link|Widget|Popup)$/.test(a.subtype)||!a.rect)continue;const v=vp.convertToViewportRectangle(a.rect),p1=Diff.ap(al.T,Math.min(v[0],v[2]),Math.min(v[1],v[3])),p2=Diff.ap(al.T,Math.max(v[0],v[2]),Math.max(v[1],v[3]));nt.push({x0:p1[0],y0:p1[1],x1:p2[0],y1:p2[1],t:(a.contentsObj?.str||a.contents||'').trim(),who:a.titleObj?.str||a.title||'',sub:a.subtype})}}
 for(const m of Diff.gather(Diff.cells(D.mark,W,H,6,45),46))if(!nt.some(n=>Diff.hits(n,m,10)))nt.push({x0:m.x0,y0:m.y0,x1:m.x1,y1:m.y1,t:'',who:'',sub:'Mark'})
 s.ch.forEach((c,i)=>c.id=i)
 for(const n of nt){const pin=/^(Text|FileAttachment|Stamp|Caret)$/.test(n.sub)||n.x1-n.x0<60&&n.y1-n.y0<60,g=pin?110:16,b={x0:n.x0-g,y0:n.y0-g,x1:n.x1+g,y1:n.y1+g};n.ids=s.ch.filter(h=>Diff.hits(h,b)&&cnt(D.all,{x0:Math.max(h.x0,b.x0),y0:Math.max(h.y0,b.y0),x1:Math.min(h.x1,b.x1),y1:Math.min(h.y1,b.y1)})>7).map(h=>h.id)}
 s.notes=nt.map(n=>({...n,st:'',note:''}));await crops(s,ca,cb);free(ca,cb,...copies);say('done',1);return s}
const blobOf=c=>new Promise(r=>c.toBlob(r,'image/png'))
async function crops(s,ca,cb){for(const c of [...s.ch,...s.notes]){const w=Math.max((c.x1-c.x0)*1.35,240),h=Math.max((c.y1-c.y0)*1.35,w*.44),ww=Math.max(w,h/.44),X=(c.x0+c.x1)/2-ww/2,Y=(c.y0+c.y1)/2-ww*.22,f=(src)=>{const o=document.createElement('canvas');o.width=400;o.height=176;const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,400,176);if(src){x.imageSmoothingQuality='high';x.drawImage(src,X,Y,ww,ww*.44,0,0,400,176)}const u=o.toDataURL('image/jpeg',.82);free(o);return u};c.a=f(ca);c.b=f(cb)}return []}
