/* Drawing Compare: from two opened files to a list of changes.
   Everything here runs on the visitor's device. Nothing is sent or stored.
   docs.old and docs.neu are { n: number of sheets, pdf: pdf.js document } or { n: 1, pic: ImageBitmap } */
const docs={}
const Compare={
 px:5400,  // long side of a sheet while it is compared, in pixels (app.js lowers it on phones)
 area:1e9,  // most pixels in one picture (app.js lowers it on phones)
 alike:.045, // a character counts as the same when less than this share of its ink differs (relevant.js)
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
const scanned=async(k,p)=>{const l=await(await docs[k].pdf.getPage(p)).getOperatorList({annotationMode:0});const O=Reader.pdf.OPS;return l.fnArray.filter(f=>f===O.constructPath).length<200&&l.fnArray.some(f=>f===O.paintImageXObject||f===O.paintInlineImageXObject)&&(l.fnArray.length<600||(await Reader.shapes(await docs[k].pdf.getPage(p))).images>0)}
async function one(q,say,sens,ocr){
 const ref=q.b?['neu',q.b]:['old',q.a],d=await dims(...ref),L=Math.max(d.w,d.h),PX=Math.min(Compare.px,Math.floor(Math.sqrt(Compare.area*L/Math.min(d.w,d.h)))),k=PX/L,W=Math.round(d.w*k),H=Math.round(d.h*k),s={...q,W,H,kb:k,ch:[],notes:[],T:null}
 if(!q.a||!q.b){s.lone=q.b?'new':'gone';const c=await paint(ref[0],ref[1],W,H,k);s.over=await blobOf(c);s.ch.push({x0:W*.02,y0:H*.02,x1:W*.98,y1:H*.98,kind:'sheet',t:q.b?'This sheet is new in the latest revision':'This sheet is not in the latest revision',was:'',now:'',type:q.b?'Added':'Removed',st:'',note:''});await crops(s,q.b?null:c,q.b?c:null);s[q.b?'pb':'pa']=await blobOf(c);free(c);return s}
 const da=await dims('old',q.a),ka=PX/Math.max(da.w,da.h);s.ka=ka
 say('laying one over the other',.05);const cb=await paint('neu',q.b,W,H,k),dB=cb.getContext('2d').getImageData(0,0,W,H).data,B=Diff.mask(dB,W*H),gB=Diff.soft(Diff.grey(dB,W,H),W,H);await Diff.yieldUI()
 const al=q.T?{T:q.T,err:0}:await Diff.align(T=>paint('old',q.a,W,H,ka,T),B.m,W,H,()=>say('laying one over the other',.2));s.T=al.T
 const ca=await paint('old',q.a,W,H,ka,al.T),dA=ca.getContext('2d').getImageData(0,0,W,H).data,A=Diff.mask(dA,W*H),gA=Diff.soft(Diff.grey(dA,W,H),W,H);say('looking for changes',.45);await Diff.yieldUI()
 const photo=docs.old.pic||docs.neu.pic||await scanned('old',q.a)||await scanned('neu',q.b),w=Math.max(Diff.wobble(A,B,W,H),photo?3:0),r=Math.max(0,w+(sens==='fine'?-1:sens==='rough'?2:0)),D=Diff.compare(A,B,W,H,{r,tidy:r>0&&sens!=='fine'});s.photo=!!photo;s.same=D.same;s.r=r
 await Diff.yieldUI();say('reading what changed',.6)
 const min=r===0?3:sens==='fine'?5:sens==='rough'?40:r>1?20:6,comp=Diff.cells(D.all,W,H,4,min).filter(c=>r<2||Math.max(c.x1-c.x0,c.y1-c.y0)>8).filter(c=>!photo||!(c.x1-c.x0>W*.5&&c.y1-c.y0>H*.5||c.x1<W*.035||c.x0>W*.965||c.y1<H*.03||c.y0>H*.97))
 // lines of text on both sheets, in the frame of the new one
 const lines=async(key,p,cv,scale,T)=>{let L=[],have=[];const d=docs[key];if(!d.pic){const o=await Reader.linesOf(await d.pdf.getPage(p));const scan=await scanned(key,p),file=()=>o.lines.map(l=>{const at=(x0,y0,x1,y1)=>{const a=Diff.ap(T,x0*scale,y0*scale),b=Diff.ap(T,x1*scale,y1*scale);return {x0:a[0],y0:a[1],x1:b[0],y1:b[1]}};if(l.gs)l.gf=l.gs.map(g=>at(g.x0/o.u,g.y0/o.u,g.x1/o.u,g.y1/o.u));const a=Diff.ap(T,l.b.x0*scale,l.b.y0*scale),b=Diff.ap(T,l.b.x1*scale,l.b.y1*scale);l.f={x0:a[0],y0:a[1],x1:b[0],y1:b[1]};return l});if(!scan&&(o.lines.length>=25||!o.images&&o.n<400))return file();if(!scan)have=file()}const z=2384/Math.max(W,H);return have.concat(Reader.linesOfPicture(cv,1/z).map(l=>{l.f=l.b;l.gf=l.gs.map(g=>({x0:g.x0/z,y0:g.y0/z,x1:g.x1/z,y1:g.y1/z}));return l}).filter(l=>!have.some(m=>Diff.hits(l.f,m.f))))}
 const id={a:1,b:0,x:0,y:0},copies=[],cp=c=>{const o=document.createElement('canvas');copies.push(o);o.width=W;o.height=H;o.getContext('2d',{willReadFrequently:true}).drawImage(c,0,0);return o}
 const [la,lb]=[await lines('old',q.a,cp(ca),ka,al.T),await lines('neu',q.b,cp(cb),k,id)]
 const every=sens==='fine'
 say('checking every character',.58);await Diff.yieldUI()
 const A1=Diff.grow(A.m,W,H,1),B1=Diff.grow(B.m,W,H,1),Q=Relevant(A.m,B.m,A1,B1,W,H),minor=[],cell=120
 const index=L=>{const G=new Map();for(const l of L)for(let y=Math.floor(l.f.y0/cell);y<=Math.floor(l.f.y1/cell);y++)for(let x=Math.floor(l.f.x0/cell);x<=Math.floor(l.f.x1/cell);x++){const g=x+','+y;(G.get(g)||G.set(g,[]).get(g)).push(l)}return G}
 const around=(G,b,p)=>{const o=new Set();for(let y=Math.floor((b.y0-p)/cell);y<=Math.floor((b.y1+p)/cell);y++)for(let x=Math.floor((b.x0-p)/cell);x<=Math.floor((b.x1+p)/cell);x++)for(const l of G.get(x+','+y)||[])if(Diff.hits(l.f,b,p))o.add(l);return [...o]}
 for(const [L,o,M] of [[la,0,A.m],[lb,1,B.m]])for(const l of L){l.o=o;if(!l.gf)l.gf=Diff.split(M,W,l.f,l.rot);l.h=Q.letterHeight(l)}
 const Ga=index(la),Gb=index(lb)
 // what the pixels say: which lines of text have a difference in them, and which differences are linework
 const tx=new Set(),rest=[];for(const c of comp){const mx=(c.x0+c.x1)/2,my=(c.y0+c.y1)/2,m={x0:mx,y0:my,x1:mx,y1:my},f=around(Ga,m,3).concat(around(Gb,m,3)).filter(l=>c.x1-c.x0<l.f.x1-l.f.x0+14&&c.y1-c.y0<l.f.y1-l.f.y0+14);if(f.length){c.of=f;f.forEach(l=>tx.add(l))}else rest.push(c)}
 // what the shapes say: every character is looked for on the other sheet, a little moved or in another size if need be
 const small=t=>t.replace(/\s/g,'').toUpperCase(),soso=.12;let limit=Compare.alike,count=0
 for(const l of [...la,...lb]){
  if(++count%400===0)await Diff.yieldUI()
  const near=around(l.o?Ga:Gb,l.f,l.h*1.5).filter(m=>!m.rot===!l.rot).sort((a,b)=>Math.hypot(a.f.x0-l.f.x0,a.f.y0-l.f.y0)-Math.hypot(b.f.x0-l.f.x0,b.f.y0-l.f.y0)).slice(0,6)
  const twin=l.real?near.filter(m=>m.real):[]
  const gap=m=>Math.min(...[['x0','x0'],['x1','x1']].map(([p])=>Math.hypot(m.f[p]-l.f[p],m.f.y0-l.f.y0)),Math.hypot((m.f.x0+m.f.x1-l.f.x0-l.f.x1)/2,(m.f.y0+m.f.y1-l.f.y0-l.f.y1)/2)),said=twin.filter(m=>small(m.t)===small(l.t));if(said.length){l.same=said.some(m=>gap(m)<=l.h);l.far=!l.same;continue} // text in the file on both sheets: the words decide
  l.q=Q.line(l,!l.o,near)||{worst:tx.has(l)?1:0,move:0}
  const other=twin.find(m=>Diff.hits(l.f,m.f)&&Math.abs(m.f.x0-l.f.x0)<l.h&&Math.abs(m.f.x1-l.f.x1)<l.h&&Math.abs(m.f.y0-l.f.y0)<l.h*.6)
  l.far=!other&&l.q.worst<=limit&&l.q.move>1;l.same=!other&&l.q.worst<=limit&&!l.far
 }
 if(photo){const v=[...la,...lb].filter(l=>l.q).map(l=>l.q.worst).sort((a,b)=>a-b),m=v[Math.floor(v.length*.75)]||0;limit=Math.max(.035,Math.min(.1,m*2.5));for(const l of [...la,...lb])if(l.q&&!l.far)l.same=l.same&&l.q.worst<=limit||l.q.worst<=limit&&l.q.move<=1}
 // a text is only the same when the text at that place on the other sheet found its match too
 for(const l of [...la,...lb])if(!l.same)for(const m of around(l.o?Ga:Gb,l.f,0)){const ov=Math.min(l.f.y1,m.f.y1)-Math.max(l.f.y0,m.f.y0),ox=Math.min(l.f.x1,m.f.x1)-Math.max(l.f.x0,m.f.x0);if(ov>.4*Math.min(l.f.y1-l.f.y0,m.f.y1-m.f.y0)&&ox>.3*Math.min(l.f.x1-l.f.x0,m.f.x1-m.f.x0))m.pair=l.pair=true}
 for(const l of [...la,...lb]){
  if(l.same&&!l.pair){if(tx.has(l)){if(every)continue;tx.delete(l);if(l.o)minor.push({...l.f,l})}}
  else if(l.pair||l.real&&!l.same)tx.add(l)}
 // letters that differ but were inside the allowed wobble are marked as well
 for(const l of tx)if(!l.same)for(const g of l.gf){if(!l.real&&Q.glyph(g,!l.o,l.q?.T||{s:1,ox:0,oy:0,cx:0,cy:0},2)<=limit)continue;for(let y=Math.max(0,Math.floor(g.y0));y<Math.min(H,g.y1);y++)for(let i=y*W+Math.max(0,Math.floor(g.x0)),e=y*W+Math.min(W,Math.ceil(g.x1));i<e;i++)if(l.o?B.m[i]&&!A.m[i]:A.m[i]&&!B.m[i]){(l.o?D.neu:D.old)[i]=1;D.all[i]=1}}
 // linework that only moved by a few pixels, or has another line thickness
 const reach=Math.round(8*PX/5400),wide=(M)=>i=>{for(let y=-4;y<=4;y+=2)for(let x=-4;x<=4;x+=2)if(M[i+y*W+x])return 1;return 0},side={old:wide(D.old),neu:wide(D.neu)},quiet=[]
 if(!every){const keep=[];for(const c of rest){if(++count%300===0)await Diff.yieldUI();if(Q.lines(c,D.old,D.neu,side,reach,r))quiet.push(c);else keep.push(c)}rest.length=0;rest.push(...keep);for(const c of comp)if(c.of&&!c.of.some(l=>tx.has(l)))quiet.push(c)}
 const items=[...tx].map(l=>({...l.f,l})),tg=Diff.gather(items,r>1?5:3),geo=Diff.gather(rest,30,Math.min(W,H)*.3)
 const live=[...tx].map(l=>l.f).concat(rest)
 for(const c of quiet)if(!c.of)minor.push({...c,line:1})
 for(const c of quiet){const near=live.filter(b=>Diff.hits(b,c,3));for(let y=c.y0;y<c.y1;y++)for(let x=c.x0,i=y*W+x;x<c.x1;x++,i++)if(D.all[i]&&!near.some(b=>x>=b.x0-3&&x<=b.x1+3&&y>=b.y0-3&&y<=b.y1+3))D.all[i]=D.old[i]=D.neu[i]=0}
 // the picture: what stayed is grey, what went is red, what is new is blue
 {const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),p=new Uint32Array(im.data.buffer),gr=0xff000000;const thickO=Diff.grow(D.old,W,H,1),thickN=Diff.grow(D.neu,W,H,1);for(let i=0;i<W*H;i++)p[i]=D.mark[i]?0xff30a8f5:thickN[i]&&(D.neu[i]||!B.m[i]||!A.m[i])?0xffe8590c:thickO[i]&&(D.old[i]||!B.m[i])?0xff1f2ee0:B.m[i]||A.m[i]?0xff9c9187:0xffffffff;x.putImageData(im,0,0);s.over=await blobOf(c);free(c)}
 // text inside a changed piece of drawing belongs to it
 let all=[];for(const g of geo){const own=g.x1-g.x0>W*.3&&g.y1-g.y0>H*.3?[]:tg.filter(t=>!t.used&&Diff.hits(g,t,4)&&(g.x1-g.x0)*(g.y1-g.y0)>(t.x1-t.x0)*(t.y1-t.y0)*.5);own.forEach(t=>t.used=1);const b=own.reduce((b,t)=>Diff.join(b,t),{x0:g.x0,y0:g.y0,x1:g.x1,y1:g.y1});all.push({...b,geo:g.of,txt:own.flatMap(t=>t.of.map(o=>o.l))})}
 for(const t of tg)if(!t.used)all.push({x0:t.x0,y0:t.y0,x1:t.x1,y1:t.y1,geo:[],txt:t.of.map(o=>o.l)})
 all=all.filter(c=>c.txt.length||c.geo.reduce((a,g)=>a+g.n,0)>=(r>1?60:r?14:5))
 // a piece of linework is easier to find with the name beside it
 const mid=l=>[(l.f.x0+l.f.x1)/2,(l.f.y0+l.f.y1)/2];for(const c of all)if(!c.txt.length){let m=230;for(const l of lb){if((l.gs?.length||l.t?.length||0)<2||l.rot)continue;const [x,y]=mid(l),d=Math.hypot(Math.max(c.x0-x,0,x-c.x1),Math.max(c.y0-y,0,y-c.y1));if(d<m){m=d;c.by=l}}}
 const want=[...new Set(all.flatMap(c=>c.txt.concat(c.by||[])))];if(want.length&&await ocr!=='no')for(let i=0;i<want.length;i+=90){await Reader.read(want.slice(i,i+90));say('reading what changed',.62+.3*Math.min(1,(i+90)/want.length))}
 const cnt=(M,c)=>{let n=0;for(let y=Math.max(0,Math.floor(c.y0));y<Math.min(H,c.y1);y++)for(let x=Math.max(0,Math.floor(c.x0)),a=y*W+x;x<Math.min(W,c.x1);x++,a++)n+=M[a];return n}
 const say2=(l)=>l.sort((a,b)=>Math.abs(a.f.y0-b.f.y0)>(a.f.y1-a.f.y0)*.6?a.f.y0-b.f.y0:a.f.x0-b.f.x0).map(l=>(l.t||'').trim()).filter(Boolean).join(' ')
 for(const c of all){const was=say2(c.txt.filter(l=>!l.o)),now=say2(c.txt.filter(l=>l.o)),o=cnt(D.old,c),n=cnt(D.neu,c),/* points and look-alike letters are only forgiven when the text had to be read from its shape, and the shapes agree */loose=c.txt.every(l=>!l.real&&(l.q?.worst??1)<=soso),flat=t=>loose?t.replace(/[\s.,;:'`]/g,'').toUpperCase().replace(/[OQ]/g,'0').replace(/[I|!\[\]]/g,'1'):t.replace(/\s/g,'').toUpperCase(),tight=t=>t.replace(/\s/g,'').toUpperCase();const doubt=c.txt.length>0&&(!!photo||c.txt.some(l=>!l.real&&(!(l.t||'').trim()||(l.c??0)<Compare.sure)));let unsure=false,type=o>n*7?'Removed':n>o*7?'Added':'Changed',kind=c.txt.length&&!c.geo.length?'text':'line',t=''
  if(kind==='text'){if(was&&now&&flat(was)===flat(now)){const a=c.txt.filter(l=>!l.o)[0],b=c.txt.filter(l=>l.o)[0],mv=a&&b?Math.hypot(a.f.x0-b.f.x0,a.f.y0-b.f.y0):0;const far=c.txt.some(l=>l.far)||a&&mv>a.h*1.5,odd=c.txt.some(l=>!l.same&&!l.far&&!l.real&&(l.q?.worst??1)>soso);if(!every&&!far&&!odd){minor.push({...c,l:b});continue}const alike=tight(was)===tight(now);type=far&&alike?'Moved':'Changed';t=!alike?'':far?'Text moved: '+now:odd&&!every?'Looks different, reads the same: '+now:'Same text, drawn differently: '+now;if(odd)unsure=true}else if(!was&&now)type='Added';else if(was&&!now)type='Removed';if(type==='Added'&&was&&was.length<now.length*.4||type==='Removed'&&now&&now.length<was.length*.4)c.one=1;else if(was&&now&&type!=='Moved')type='Changed'}
  else t=type==='Added'?'New lines':type==='Removed'?'Lines removed':'Lines changed';if(kind==='line'&&(was||now)&&type!=='Changed')t+=' with text: '+(now||was)
  const rev=kind==='text'&&!!(was||now)&&[was,now].filter(Boolean).every(v=>DATE.test(v)||REV.test(v.trim()));s.ch.push({x0:c.x0,y0:c.y0,x1:c.x1,y1:c.y1,doubt:doubt||unsure,conf:c.txt.map(l=>l.real?99:l.c),kind:rev?'rev':kind,type,was:kind==='text'&&!(c.one&&type==='Added')?was:'',now:kind==='text'&&!(c.one&&type==='Removed')?now:'',t:kind==='line'&&!was&&!now&&c.by?.t?t+', near '+c.by.t.trim():t,st:'',note:''})}
 // same text gone in one place and new close by: it was moved
 for(const a of s.ch)if(a.type==='Removed'&&a.was&&!a.dead){const b=s.ch.find(b=>b.type==='Added'&&!b.dead&&b.now.replace(/\s/g,'')===a.was.replace(/\s/g,'')&&b.now.length>2&&Math.hypot(b.x0-a.x0,b.y0-a.y0)<W*.06);if(b){b.dead=1;Object.assign(a,Diff.join(a,b),{type:'Moved',t:'Text moved: '+a.was,now:a.was,doubt:a.doubt||b.doubt})}}
 s.ch=s.ch.filter(c=>!c.dead).map(c=>{const g=7;return {...c,x0:Math.max(0,c.x0-g),y0:Math.max(0,c.y0-g),x1:Math.min(W,c.x1+g),y1:Math.min(H,c.y1+g)}}).sort((a,b)=>Math.floor(a.y0/(H/9))-Math.floor(b.y0/(H/9))||a.x0-b.x0)
 // comments of the old PDF, and coloured marks printed on it
 const nt=[];let notedOld=false;if(docs.old.pdf){const pg=await docs.old.pdf.getPage(q.a),vp=pg.getViewport({scale:ka});for(const a of await pg.getAnnotations().catch(()=>[])){if(/^(Link|Widget|Popup)$/.test(a.subtype)||!a.rect)continue;notedOld=true;const v=vp.convertToViewportRectangle(a.rect),p1=Diff.ap(al.T,Math.min(v[0],v[2]),Math.min(v[1],v[3])),p2=Diff.ap(al.T,Math.max(v[0],v[2]),Math.max(v[1],v[3]));nt.push({x0:p1[0],y0:p1[1],x1:p2[0],y1:p2[1],t:(a.contentsObj?.str||a.contents||'').trim(),who:a.titleObj?.str||a.title||'',sub:a.subtype})}}
 for(const m of Diff.gather(Diff.cells(D.mark,W,H,6,45),46))if(!nt.some(n=>Diff.hits(n,m,10)))nt.push({x0:m.x0,y0:m.y0,x1:m.x1,y1:m.y1,t:'',who:'',sub:'Mark'})
 s.ch.forEach((c,i)=>c.id=i)
 // the same content, only nudged, resized or drawn again: kept apart, not counted
 s.minor=Diff.gather(minor.map(c=>({x0:c.x0,y0:c.y0,x1:c.x1,y1:c.y1,line:!!c.line,words:c.l?.real||c.l?.t?(c.l.t||'').trim():''})),6,Math.min(W,H)*.2).sort((a,b)=>a.y0-b.y0||a.x0-b.x0).slice(0,400).map(g=>({x0:g.x0-5,y0:g.y0-5,x1:g.x1+5,y1:g.y1+5,minor:true,kind:'minor',type:'Same content',was:'',now:'',t:g.of.every(o=>o.line)?'Same lines, moved slightly or drawn again':'Same text, moved slightly, resized or drawn again'+(g.of.length===1&&g.of[0].words?': '+g.of[0].words:''),st:'',note:'',ids:[]}))
 for(const n of nt){const pin=/^(Text|FileAttachment|Stamp|Caret)$/.test(n.sub)||n.x1-n.x0<60&&n.y1-n.y0<60,g=pin?110:16,b={x0:n.x0-g,y0:n.y0-g,x1:n.x1+g,y1:n.y1+g};n.ids=s.ch.filter(h=>Diff.hits(h,b)&&cnt(D.all,{x0:Math.max(h.x0,b.x0),y0:Math.max(h.y0,b.y0),x1:Math.min(h.x1,b.x1),y1:Math.min(h.y1,b.y1)})>7).map(h=>h.id)}
 s.notes=nt.map(n=>({...n,st:'',note:''}));await crops(s,ca,cb);if(notedOld){const n=await paint('old',q.a,W,H,ka,al.T,true),x=ca.getContext('2d');x.globalCompositeOperation='darken';x.drawImage(n,0,0);free(n)}[s.pa,s.pb]=await Promise.all([blobOf(ca),blobOf(cb)]);free(ca,cb,...copies);say('done',1);return s}
const blobOf=c=>new Promise(r=>c.toBlob(r,'image/png'))
async function crops(s,ca,cb){for(const c of [...s.ch,...s.notes,...(s.minor||[])]){const w=Math.max((c.x1-c.x0)*1.35,240),h=Math.max((c.y1-c.y0)*1.35,w*.44),ww=Math.max(w,h/.44),X=(c.x0+c.x1)/2-ww/2,Y=(c.y0+c.y1)/2-ww*.22,f=(src)=>{const o=document.createElement('canvas');o.width=400;o.height=176;const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,400,176);if(src){x.imageSmoothingQuality='high';x.drawImage(src,X,Y,ww,ww*.44,0,0,400,176)}const u=o.toDataURL('image/jpeg',.82);free(o);return u};c.a=f(ca);c.b=f(cb)}return []}
