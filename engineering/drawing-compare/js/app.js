/* Drawing Compare: the page. Files, progress, viewer, list of changes.
   Privacy: the drawings live only in memory. No storage, no cookies, no upload. */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const BASE='/engineering/drawing-compare/',LIB=BASE+'vendor-1/'
const LIMIT={mb:40,sheets:20}
const DOC={old:'Previous revision',neu:'Latest revision'}
const KIND={text:'Text and dimensions',line:'Lines',rev:'Revision data',sheet:'Sheets'}
const ICON={
 old:'<path d="M6 2h8l5 5v15H6zM14 2v5h5"/><path d="M12.500 11.500v3l2 1.200"/><circle cx="12.500" cy="14.500" r="3.800"/>',
 neu:'<path d="M6 2h8l5 5v15H6zM14 2v5h5M9 15l2 2 4-5"/>',ok:'<path d="m4 12 5 5L20 6"/>',
 prev:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',
 eye:'<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'}
const icon=k=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+ICON[k]+'</svg>'
const EYE='<span class="eye">'+icon('eye')+'Check by eye</span>'

// phones: smaller working picture (iOS limits a canvas to about 16.7 million pixels) and fewer readers
const small=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<1100
if(small){Compare.px=4800;Compare.area=16.6e6}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches

const files={}
let R=null,step='up',job=0            // R: the result { S: sheets, sens, names, noText }
let cur=null,filter='all',mode='over',sheet=0,view={x:0,y:0,k:.1},pic={},swipe=.5,flip=false,timer,raf,anim
let unsaved=false                     // marks or notes that are not in a downloaded report yet

/* ---------- libraries, all served from this website ---------- */
const url=f=>new URL(LIB+f,location.origin).href
let pdfP,ocrP
const pdfReady=()=>pdfP??=Reader.init({pdf:url('pdf.min.mjs'),port:new Worker(url('pdf.worker.min.mjs'),{type:'module'})})
 .catch(e=>{pdfP=null;console.warn(e);throw Error('The PDF reader could not be loaded. Check your internet connection and try again.')})
const ocrReady=()=>ocrP??=(async()=>{
 const r=await fetch(url('eng.traineddata.gz'));if(!r.ok)throw Error('reading data')
 let lang=new Uint8Array(await r.arrayBuffer())
 if(lang[0]===0x1f&&lang[1]===0x8b)lang=new Uint8Array(await new Response(new Blob([lang]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 await Reader.ocrInit({ocrWorker:new URL(BASE+'js/ocrworker.js',location.origin).href,tessCore:url('tesseract-core-simd-lstm.wasm.js'),lang},small?2:Math.max(1,Math.min(4,(navigator.hardwareConcurrency||4)-1)))
})().catch(e=>{ocrP=null;throw e})

/* ---------- screens ---------- */
const busy=t=>{$('#busy').hidden=!t;$('#bt').textContent=t||''}
const fail=t=>{$('#err').innerHTML='<div class="msg" role="alert">'+esc(t)+'</div>'}
function go(s){
 step=s;for(const k of ['up','reading','comp'])$('#'+k).hidden=k!==s
 $('#clear').hidden=s==='reading'||!(files.old||files.neu);$('#clear').textContent=s==='comp'?'Start over':'Clear drawings'
 $('#names').textContent=s==='comp'&&R?R.names[0]+'  →  '+R.names[1]:''
 if(s!=='comp')clearInterval(timer);else{size();draw()}
}
// forget everything: files, opened documents, pictures, results
function wipe(){
 job++;clearInterval(timer);cancelAnimationFrame(anim)
 for(const k of ['old','neu']){docs[k]?.pdf?.destroy?.();docs[k]?.pic?.close?.();docs[k]=files[k]=null}
 for(const k of ['a','b','over'])pic[k]?.close?.();pic={};R=null;cur=null;unsaved=false;sheet=0
 for(const s of ['#list','#sheets','#err','#now','#tabs','#set'])$(s).innerHTML='';$('#set').hidden=true
 cv.width=cv.height=1;$('#file').value='';drops();go('up')
}
$('#clear').onclick=()=>{if(!unsaved||confirm('Your marks and notes are not in a downloaded report yet. Clear everything?'))wipe()}
addEventListener('beforeunload',e=>{if(unsaved)e.preventDefault()})
addEventListener('pageshow',e=>{if(e.persisted)location.reload()}) // no copy kept for the browser's back button

/* ---------- 1. the two files ---------- */
function drops(){
 $$('.drop').forEach(d=>{const k=d.dataset.k,f=files[k];d.classList.toggle('has',!!f)
  d.setAttribute('aria-label','Choose the '+DOC[k].toLowerCase()+(f?', now '+f.name:''))
  d.innerHTML=icon(f?'ok':k)+'<div><b>'+DOC[k]+'</b><span>'+(f?esc(f.name)+', '+(f.size/1e6).toFixed(1)+' MB':k==='old'?'With your comments, if there are any':'The new drawing you received')+'</span></div>'})
 $('#start').disabled=!files.old||!files.neu;$('#clear').hidden=!(files.old||files.neu)
}
const kindOf=async f=>{const b=new Uint8Array(await f.slice(0,1100).arrayBuffer()),t=new TextDecoder('latin1').decode(b)
 return t.includes('%PDF-')?'pdf':b[0]===0x89&&t.slice(1,4)==='PNG'?'png':b[0]===0xff&&b[1]===0xd8?'jpg':''}
async function take(k,f){
 $('#err').innerHTML=''
 if(f.size>LIMIT.mb*1e6)return fail('"'+f.name+'" is '+(f.size/1e6).toFixed(0)+' MB. The limit is '+LIMIT.mb+' MB per file.')
 if(!f.size||!await kindOf(f))return fail('"'+f.name+'" is not a PDF, PNG or JPG. If it is a CAD file, export it as PDF first.')
 files[k]=f;drops()
}
let picking
$$('.drop').forEach(d=>{const k=d.dataset.k
 d.onclick=()=>{picking=k;$('#file').value='';$('#file').click()}
 d.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();d.click()}}
 d.ondragover=e=>{e.preventDefault();d.classList.add('over')};d.ondragleave=()=>d.classList.remove('over')
 d.ondrop=async e=>{e.preventDefault();d.classList.remove('over');const f=[...e.dataTransfer.files];if(f[0])await take(k,f[0]);if(f[1])await take(k==='old'?'neu':'old',f[1])}})
$('#file').onchange=e=>{if(e.target.files[0])take(picking,e.target.files[0])}
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>e.preventDefault())
$('#start').onclick=()=>run()
$('#ex').onclick=async()=>{busy('Opening the example');try{
  for(const [k,n,u] of [['old','Example, revision A.pdf','previous.pdf'],['neu','Example, revision B.pdf','latest.pdf']]){const r=await fetch(BASE+'example/'+u);if(!r.ok)throw 0;files[k]=new File([await r.blob()],n,{type:'application/pdf'})}
  drops();busy('');await run()
 }catch(e){busy('');fail('The example could not be loaded. Check your internet connection and try again.')}}

// picture size from the file header, before anything is decoded
async function pixels(f){const b=new DataView(await f.slice(0,524288).arrayBuffer());if(b.getUint8(0)===0x89)return b.getUint32(16)*b.getUint32(20)
 for(let i=2;i+9<b.byteLength;){if(b.getUint8(i)!==0xff){i++;continue}const m=b.getUint8(i+1);if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc)return b.getUint16(i+5)*b.getUint16(i+7);if(m===0xff){i++;continue}i+=2+b.getUint16(i+2)}return 0}
async function openDoc(k){
 const f=files[k],the='The '+DOC[k].toLowerCase(),bad=()=>Error(the+' is incomplete or damaged. Open it in your PDF reader, save it again with "Print to PDF", and try once more.')
 if(await kindOf(f)!=='pdf'){
  if(await pixels(f)>(small?5e7:1.3e8))throw Error(the+' is a very large picture. Save it at a lower resolution, for example 300 dpi, and try again.')
  try{return {n:1,pic:await createImageBitmap(f)}}catch(e){throw Error(the+' could not be opened as a picture. It may be damaged.')}}
 const buf=new Uint8Array(await f.arrayBuffer()),want=new TextDecoder('latin1').decode(buf.slice(0,1200)).match(/\/Linearized[^>]*?\/L (\d+)/);if(want&&+want[1]>buf.length+64)throw bad()
 let d;try{d=await Reader.open(buf,{cMapUrl:url('cmaps/'),cMapPacked:true,standardFontDataUrl:url('standard_fonts/')});if(!d.numPages)throw 0;await d.getPage(1)}
 catch(e){throw e?.name==='PasswordException'?Error(the+' is protected with a password. Save a copy without the password first.'):bad()}
 if(d.numPages>LIMIT.sheets){const n=d.numPages;d.destroy();throw Error(the+' has '+n+' sheets. The limit is '+LIMIT.sheets+' per file. Split the PDF and compare it in parts.')}
 return {n:d.numPages,pdf:d}
}

/* ---------- 2. the comparison ---------- */
$('#cancel').onclick=()=>{job++;go(R?'comp':'up')}
async function run(pairs,sens='normal'){
 const me=++job,prog=f=>{$('#rb').style.width=100*f+'%';$('#rp').setAttribute('aria-valuenow',Math.round(100*f))}
 $('#err').innerHTML='';$('#sheets').innerHTML='';prog(0);$('#rs').textContent='Opening both drawings';go('reading')
 try{
  await pdfReady();let noText=false;const ocr=ocrReady().catch(e=>{console.warn(e);noText=true;return 'no'})
  if(!pairs){for(const k of ['old','neu']){docs[k]?.pdf?.destroy?.();docs[k]?.pic?.close?.();docs[k]=null}R=null;docs.old=await openDoc('old');if(me!==job)return;docs.neu=await openDoc('neu')}
  if(me!==job)return
  const A=await thumbs('old'),B=await thumbs('neu'),P=pairs||match(A,B);if(me!==job)return
  $('#sheets').innerHTML=P.map((q,i)=>'<div class="sheet" id="s'+i+'"><div class="pic"></div><p><span>'+(q.b?'Sheet '+q.b:'Old sheet '+q.a)+'</span><em></em></p></div>').join('')
  P.forEach((q,i)=>$('#s'+i+' .pic').append((q.b?B[q.b-1]:A[q.a-1]).c))
  const S=[]
  for(let i=0;i<P.length;i++){
   const el=$('#s'+i);el.classList.add('on')
   const say=(t,f)=>{if(me!==job)throw {stop:1};$('#rs').textContent=(P.length>1?'Sheet '+(i+1)+' of '+P.length+': ':'')+t;prog((i+f)/P.length)}
   S.push(await one(P[i],say,sens,ocr));if(me!==job)return
   el.classList.replace('on','ok');el.querySelector('em').textContent=S[i].ch.length?S[i].ch.length+(S[i].ch.length===1?' change':' changes'):'No change'}
  let n=0;for(const s of S)for(const c of s.ch)c.no=++n
  let u=0;for(const s of S)for(const c of s.minor||(s.minor=[]))c.no=++u
  let m=0;for(const s of S)for(const c of s.notes){c.no=++m;c.near=s.ch.filter(h=>c.ids.includes(h.id)).map(h=>h.no)}
  R={S,sens,noText,names:[files.old.name,files.neu.name].map(t=>t.replace(/\.\w+$/,''))};cur=null;filter='all';mode='over';unsaved=false
  go('comp');await open(Math.max(0,S.findIndex(s=>s.ch.length)));side();$('#cv').focus({preventScroll:true})
 }catch(e){if(e?.stop||me!==job)return;console.warn(e);go('up');fail(e?.message&&e.constructor===Error?e.message:'The drawings could not be compared. This device may not have enough free memory: close other tabs, or try on a computer.')}
}

/* ---------- 3. the result: list ---------- */
const S=()=>R.S[sheet]
const visible=()=>filter==='minor'?R.S.flatMap((s,i)=>s.minor.map(c=>({c,i}))):filter==='notes'?R.S.flatMap((s,i)=>s.notes.map(c=>({c,i}))):R.S.flatMap((s,i)=>s.ch.filter(c=>filter==='all'||c.kind===filter||filter==='eye'&&c.doubt||filter==='open'&&c.st!=='ok').map(c=>({c,i})))
const words=c=>c.t?esc(c.t):(c.was?'<span class="was">'+esc(c.was)+'</span> ':'')+(c.was&&c.now?'→ ':'')+(c.now?'<span class="new">'+esc(c.now)+'</span>':'')||'Text changed, could not be read'
const plural=(n,t)=>n+' '+t+(n===1?'':'s')
const onSheet=s=>s.b?'sheet '+s.b:'old sheet '+s.a
async function open(i){ // show sheet i
 sheet=i;for(const k of ['a','b','over'])pic[k]?.close?.();const s=S(),me=pic={s};pic.over=await createImageBitmap(s.over);if(me!==pic)return
 fit();bars();draw()
 // both sheets by themselves, for the other views: the same pictures that were compared, so they always match the list
 pic.wait=Promise.all([s.pa,s.pb].map(b=>b?createImageBitmap(b):null)).then(([a,b])=>{if(me===pic){pic.a=a;pic.b=b;pic.ready=true;draw()}else{a?.close();b?.close()}}).catch(e=>console.warn(e))
}
function bars(){
 $('#tabs').hidden=R.S.length<2
 $('#tabs').innerHTML=R.S.map((s,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(i===sheet)+'">'+(s.b?'Sheet '+s.b:'Old sheet '+s.a)+', '+s.ch.length+'</button>').join('')
 $('#modes').innerHTML=[['over','Overlay'],['side','Side by side'],['swipe','Swipe'],['flip','Flip']].map(([k,t])=>'<button type="button" data-m="'+k+'" aria-pressed="'+(mode===k)+'">'+t+'</button>').join('')
 $('#key').hidden=mode!=='over';$('#key').innerHTML='<span><i style="background:#e02e1f"></i>Removed</span><span><i style="background:#0c59e8"></i>New</span><span><i style="background:#87919c"></i>No change</span>'+(R.S.some(s=>s.notes.length)?'<span><i style="background:#f5a830"></i>Comment</span>':'')
 const v=visible(),at=v.findIndex(q=>q.c===cur),off=v.length?'':' disabled'
 $('#stepper').innerHTML='<button class="btn btn-light" type="button" data-s="-1" aria-label="Previous change"'+off+'>'+icon('prev')+'</button><span id="pos" aria-live="polite">'+(at<0?plural(v.length,filter==='notes'?'comment':filter==='minor'?'place':'change'):(at+1)+' of '+v.length)+'</span><button class="btn btn-dark" type="button" data-s="1"'+off+'>Next'+icon('next')+'</button><button class="btn btn-light" type="button" data-all'+(cur?'':' disabled')+'>Show all</button>'
 const n=$('#now');n.hidden=!cur
 if(cur)n.innerHTML=cur.sub?'<small>Comment '+cur.no+'</small><div>'+esc(cur.t||'Mark without text')+'</div>':'<small>'+(cur.minor?'Not counted as a change':'Change '+cur.no+', '+cur.type.toLowerCase())+'</small><div>'+words(cur)+'</div>'+(cur.doubt?EYE:'')
}
function side(){
 const v=visible(),all=R.S.flatMap(s=>s.ch),notes=R.S.flatMap(s=>s.notes),quiet=notes.filter(n=>!n.near.length).length,same=R.S.reduce((a,s)=>a+s.minor.length,0),c=k=>all.filter(q=>q.kind===k).length
 $('#sh').textContent=all.length?plural(all.length,'change')+' found':'No changes found'
 $('#sp').textContent=notes.length?plural(notes.length,'comment')+' on the previous revision'+(quiet?', '+quiet+' with nothing changed there':', all with a change there'):all.length?'Choose one to see it on the drawing.':'No difference was found between the two revisions.'
 $('#fl').innerHTML=[['all','All',all.length],['text','Text',c('text')],['line','Lines',c('line')],['rev','Revision data',c('rev')],['sheet','Sheets',c('sheet')],['eye','Check by eye',all.filter(q=>q.doubt).length],['notes','Comments',notes.length],['open','Not OK yet',all.filter(q=>q.st!=='ok').length],['minor','Same content',same]].filter(f=>f[2]||f[0]==='all').map(([k,t,n])=>'<button type="button" data-f="'+k+'" aria-pressed="'+(filter===k)+'">'+t+' '+n+'</button>').join('')
 const warn=(R.noText?'<div class="msg">The text reader could not be loaded, so changed text is marked but not read. Check your connection and compare again.</div>':'')+(R.S.some(s=>s.same<.6&&!s.lone)?'<div class="msg">These sheets are very different. Check that the right sheets are compared, with the settings button above the drawing.</div>':'')
 $('#list').innerHTML=warn+(filter==='minor'?'<p class="foot-note top">The content is the same here. It was only moved slightly, resized or drawn again, so it is not counted and not in the report.</p>':'')+(v.map(({c,i})=>{
  const on=c===cur,s=R.S[i],pg=R.S.length>1?', '+onSheet(s):''
  const st=c.st==='ok'?'<span class="tag ok">OK</span>':c.st==='q'?'<span class="tag q">Query</span>':c.sub?c.near.length?'<span class="tag ok">Changed here</span>':'<span class="tag q">No change here</span>':''
  return '<div class="ch'+(on?' on':'')+'"><button type="button" aria-expanded="'+on+'" data-c="'+i+':'+(c.minor?'m':c.sub?'n':'c')+':'+c.no+'"><span class="no">'+c.no+'</span><span class="tx"><b>'+(c.sub?esc(c.t||'Mark without text'):words(c))+'</b><small>'+(c.sub?(c.who?esc(c.who)+', ':'')+(c.near.length?'see change '+c.near.join(', '):'nothing changed at this place'):c.minor?'Not counted':c.type+', '+KIND[c.kind].toLowerCase())+pg+'</small>'+(c.doubt?EYE:'')+'</span>'+st+'</button>'
   +(on?'<div class="pair"><figure><img alt="This place on the previous revision" src="'+c.a+'"><figcaption>Previous</figcaption></figure><figure><img alt="This place on the latest revision" src="'+c.b+'"><figcaption>Latest</figcaption></figure></div>'+(c.minor?'':'<div class="act"><button type="button" data-st="ok" aria-pressed="'+(c.st==='ok')+'">OK</button><button type="button" class="q" data-st="q" aria-pressed="'+(c.st==='q')+'">Query</button><input type="text" maxlength="300" placeholder="Add a note" aria-label="Note" value="'+esc(c.note)+'"></div>'):'')+'</div>'}).join('')||'<div class="none">'+(all.length?'Nothing in this group.':'No difference was found.')+'</div>')
  +'<p class="foot-note">A help for checking, not a replacement for it. Check important values by eye.</p>'
 $('#ck').textContent=all.length?all.filter(q=>q.st).length+' of '+all.length+' checked':'';$('.ch.on')?.scrollIntoView({block:'nearest'})
}
const refresh=()=>{side();bars();draw()}
async function pick(c,i){cur=c;if(i!==sheet)await open(i);focus(c);refresh()}
function move(d){const v=visible();if(!v.length)return;let at=v.findIndex(q=>q.c===cur);at=at<0?(d>0?0:v.length-1):(at+d+v.length)%v.length;pick(v[at].c,v[at].i)}
$('#list').onclick=e=>{const b=e.target.closest('button');if(!b)return
 if(b.dataset.c){const [i,k,n]=b.dataset.c.split(':'),c=R.S[i][k==='n'?'notes':k==='m'?'minor':'ch'].find(c=>c.no===+n);c===cur?focus(c):pick(c,+i);$('.ch.on>button')?.focus({preventScroll:true})}
 if(b.dataset.st){cur.st=cur.st===b.dataset.st?'':b.dataset.st;unsaved=true;refresh();$('.act [data-st="'+b.dataset.st+'"]')?.focus({preventScroll:true})}}
$('#list').addEventListener('input',e=>{if(e.target.matches('input')&&cur){cur.note=e.target.value;unsaved=true}})
$('#fl').onclick=e=>{const f=e.target.closest('button')?.dataset.f;if(!f)return;filter=f;cur=null;fit();refresh()}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){cur=null;open(+b.dataset.i).then(side)}}
const showAll=()=>{cur=null;fit();refresh()}
$('#stepper').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.s){move(+b.dataset.s);$('#stepper [data-s="'+b.dataset.s+'"]')?.focus()}else showAll()}
$('#modes').onclick=async e=>{const m=e.target.closest('button')?.dataset.m;if(!m)return
 const was=mode;clearInterval(timer);if(m==='flip'&&was==='flip'){flip=!flip;draw();return}
 mode=m;flip=false;if(mode!=='over'&&!pic.ready){busy('Drawing both revisions');await pic.wait;busy('')}
 if(mode==='flip'&&!calm)timer=setInterval(()=>{if(!document.hidden){flip=!flip;draw()}},900)
 if((mode==='side')!==(was==='side'))cur?focus(cur,true):fit()
 bars();draw();$('#modes [data-m="'+m+'"]')?.focus()}
addEventListener('keydown',e=>{if(step!=='comp'||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'){if(!$('#set').hidden)gear();else showAll();return}
 if(e.target.closest('input,select'))return
 if(!e.shiftKey&&e.key==='ArrowRight'){e.preventDefault();move(1)}
 if(!e.shiftKey&&e.key==='ArrowLeft'){e.preventDefault();move(-1)}})

/* sensitivity, and which sheets belong together */
function gear(){
 const o=$('#set');o.hidden=!o.hidden;$('#gear').setAttribute('aria-expanded',!o.hidden);if(o.hidden){$('#gear').focus();return}
 const s=S();o.innerHTML='<label>Sensitivity<select id="ss">'+[['normal','Normal, only when the content changed'],['fine','Fine, also moved, resized or redrawn'],['rough','Rough, for poor scans']].map(([k,t])=>'<option value="'+k+'"'+(R.sens===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label>'
  +(s.b?'<label>Compare sheet '+s.b+' with<select id="sp2"><option value="0">No old sheet</option>'+Array.from({length:docs.old.n},(_,i)=>'<option value="'+(i+1)+'"'+(s.a===i+1?' selected':'')+'>Old sheet '+(i+1)+'</option>').join('')+'</select></label>':'')
  +(s.lone?'':'<p>Lines that match on this sheet: '+(s.same*100).toFixed(1)+' %</p>')+'<p>Keys: left and right arrows go through the changes, plus and minus zoom, Shift with an arrow moves the drawing.</p><button class="btn btn-dark small" id="again" type="button">Compare again</button>'
 $('#ss').focus()
 $('#again').onclick=()=>{if(unsaved&&!confirm('Comparing again removes your marks and notes. Continue?'))return
  const v=$('#sp2')?+$('#sp2').value:s.a,sens=$('#ss').value;o.hidden=true;$('#gear').setAttribute('aria-expanded',false)
  let P=R.S.map(s=>({a:s.a,b:s.b,s:s.s}));if(v!==s.a){P=P.filter(q=>q.b||q.a!==v).map(q=>q.b===s.b?{...q,a:v}:v&&q.a===v?{...q,a:0}:q);if(s.a)P.push({a:s.a,b:0,s:0})}
  run(P,sens)}
}
$('#gear').onclick=gear

/* ---------- 4. the picture ---------- */
const cv=$('#cv'),cx=cv.getContext('2d'),stage=$('#stage')
function size(){const r=devicePixelRatio||1,w=Math.round(stage.clientWidth*r),h=Math.round(stage.clientHeight*r);if(w&&h&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h;return true}}
let lastW=0
new ResizeObserver(()=>{if(step!=='comp'||!R)return;if(size()){if(Math.abs(stage.clientWidth-lastW)>60){lastW=stage.clientWidth;cur?focus(cur,true):fit()}draw()}}).observe(stage)
const vw=()=>mode==='side'?stage.clientWidth/2:stage.clientWidth
function fit(){const w=vw(),h=stage.clientHeight||600,s=S(),top=h>380?46:34;view.k=Math.min((w-28)/s.W,(h-top-16)/s.H);view.x=w/2-s.W/2*view.k;view.y=top+(h-top-16)/2-s.H/2*view.k}
function focus(c,now){
 const w=vw(),h=stage.clientHeight,k=Math.min(1.15,Math.max(.12,Math.min(w*.46/Math.max(c.x1-c.x0,150),h*.36/Math.max(c.y1-c.y0,80)))),t={k,x:w/2-(c.x0+c.x1)/2*k,y:h*.42-(c.y0+c.y1)/2*k}
 cancelAnimationFrame(anim);if(now||calm){Object.assign(view,t);draw();return}
 const f={...view},t0=performance.now(),run=()=>{const p=Math.min(1,(performance.now()-t0)/420),e=p*p*(3-2*p),kk=f.k*Math.pow(t.k/f.k,e),u=Math.abs(f.k-t.k)<1e-4?e:(1/f.k-1/kk)/((1/f.k-1/t.k)||1)
  const ax=(w/2-f.x)/f.k,ay=(h/2-f.y)/f.k,bx=(w/2-t.x)/t.k,by=(h/2-t.y)/t.k;view.k=kk;view.x=w/2-(ax+(bx-ax)*u)*kk;view.y=h/2-(ay+(by-ay)*u)*kk;draw();if(p<1)anim=requestAnimationFrame(run)};run()
}
function draw(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;render()})}
function render(){
 if(!R||!pic.over)return;const r=devicePixelRatio||1,W=cv.width/r,H=cv.height/r,s=S();cx.setTransform(r,0,0,r,0,0);cx.clearRect(0,0,W,H);cx.imageSmoothingQuality='high'
 const at=(im,ox,x,y,w,h)=>{cx.save();cx.beginPath();cx.rect(x,y,w,h);cx.clip();cx.shadowColor='#0d132140';cx.shadowBlur=18;cx.fillStyle='#fff';cx.fillRect(view.x+ox,view.y,s.W*view.k,s.H*view.k);cx.shadowBlur=0;if(im?.width)cx.drawImage(im,view.x+ox,view.y,s.W*view.k,s.H*view.k);marks(ox);cx.restore()}
 if(mode==='side'){at(pic.a,0,0,0,W/2-1,H);at(pic.b,W/2,W/2+1,0,W/2,H);tag('Previous',W/4,'#c81e1e');tag('Latest',W*.75,'#0c4fd1')}
 else if(mode==='swipe'){const x=W*swipe,y=H/2;at(pic.a,0,0,0,x,H);at(pic.b,0,x,0,W-x,H);cx.fillStyle='#0d1321';cx.fillRect(x-1.5,0,3,H);cx.beginPath();cx.arc(x,y,20,0,7);cx.fill();cx.strokeStyle='#fff';cx.lineWidth=2.4;cx.lineCap='round';cx.beginPath();cx.moveTo(x-5,y-6);cx.lineTo(x-11,y);cx.lineTo(x-5,y+6);cx.moveTo(x+5,y-6);cx.lineTo(x+11,y);cx.lineTo(x+5,y+6);cx.stroke()
  if(x>70)tag('Previous',x/2,'#c81e1e');if(W-x>70)tag('Latest',(x+W)/2,'#0c4fd1')}
 else if(mode==='flip'){at(flip?pic.b:pic.a,0,0,0,W,H);tag(flip?'Latest':'Previous',W/2,flip?'#0c4fd1':'#c81e1e')}
 else at(pic.over,0,0,0,W,H)
}
function tag(t,x,c){cx.font='600 14px Figtree,Arial';const w=cx.measureText(t).width+26;cx.fillStyle=c;cx.beginPath();cx.roundRect(x-w/2,10,w,28,14);cx.fill();cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(t,x,24.5)}
function marks(ox){
 const s=S(),V=c=>[view.x+ox+c.x0*view.k,view.y+c.y0*view.k,(c.x1-c.x0)*view.k,(c.y1-c.y0)*view.k],pad=Math.max(2,5-view.k*3)
 if(cur){const b=V(cur),g=Math.max(10,16*view.k);cx.fillStyle='#0d13215c';cx.beginPath();cx.rect(view.x+ox,view.y,s.W*view.k,s.H*view.k);cx.roundRect(b[0]-g,b[1]-g,b[2]+2*g,b[3]+2*g,9);cx.fill('evenodd');cx.strokeStyle='#ff9f1c';cx.lineWidth=3;cx.beginPath();cx.roundRect(b[0]-g,b[1]-g,b[2]+2*g,b[3]+2*g,9);cx.stroke();return}
 const L=visible().filter(q=>q.i===sheet).map(q=>q.c)
 for(const c of L){const b=V(c),ok=c.st==='ok';cx.fillStyle=ok?'#d3f3e2':c.sub?'#ffe3b0':'#fff0a8';cx.strokeStyle=ok?'#13734b':c.sub?'#e08a00':'#d98200';cx.lineWidth=1.8;cx.beginPath();cx.roundRect(b[0]-pad,b[1]-pad,b[2]+2*pad,b[3]+2*pad,5);cx.globalCompositeOperation='multiply';cx.fill();cx.globalCompositeOperation='source-over';cx.stroke()}
 // numbers last, so that no box covers them
 for(const c of L){const b=V(c),x=b[0]-pad,y=b[1]-pad;cx.font='700 12px Figtree,Arial';const w=Math.max(20,cx.measureText(c.no).width+11);cx.fillStyle=c.st==='ok'?'#13734b':'#0d1321';cx.beginPath();cx.roundRect(x-w/2,y-10,w,20,10);cx.fill();cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(c.no,x,y+.5)}
}
function zoom(f,x=vw()/2,y=stage.clientHeight/2){cancelAnimationFrame(anim);const k=Math.min(4,Math.max(.03,view.k*f));view.x=x-(x-view.x)*k/view.k;view.y=y-(y-view.y)*k/view.k;view.k=k;draw()}
$('.zoom').onclick=e=>{const z=e.target.closest('button')?.dataset.z;if(z==='fit'){cancelAnimationFrame(anim);fit();draw()}else if(z)zoom(z==='in'?1.35:.74)}
{const pt=new Map();let moved=0,sw=false
 const local=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top,r.width]}
 cv.onwheel=e=>{e.preventDefault();let [x,y,w]=local(e);if(mode==='side')x%=w/2;zoom(Math.exp(-e.deltaY*.0014),x,y)}
 cv.onpointerdown=e=>{cancelAnimationFrame(anim);cv.setPointerCapture(e.pointerId);const [x,,w]=local(e);pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1)moved=0;sw=mode==='swipe'&&Math.abs(x-w*swipe)<26}
 cv.onpointermove=e=>{const p=pt.get(e.pointerId),[x,,w]=local(e);if(!p){cv.style.cursor=mode==='swipe'&&Math.abs(x-w*swipe)<20?'ew-resize':'grab';return}
  const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy)
  if(sw){swipe=Math.min(.97,Math.max(.03,x/w));p[0]=e.clientX;p[1]=e.clientY;draw();return}
  if(pt.size===2){const [a,b]=[...pt.values()],r=cv.getBoundingClientRect(),d0=Math.hypot(a[0]-b[0],a[1]-b[1]);p[0]=e.clientX;p[1]=e.clientY;let mx=(a[0]+b[0])/2-r.left;if(mode==='side')mx%=w/2;zoom(Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(20,d0),mx,(a[1]+b[1])/2-r.top)}
  else{view.x+=dx;view.y+=dy;p[0]=e.clientX;p[1]=e.clientY}draw()}
 const up=e=>{const had=pt.delete(e.pointerId);if(!had||moved>6||sw||pt.size||e.type!=='pointerup')return
  let [x,y,w]=local(e);if(mode==='side')x%=w/2;const X=(x-view.x)/view.k,Y=(y-view.y)/view.k,g=12/view.k
  const l=visible().filter(q=>q.i===sheet&&X>q.c.x0-g&&X<q.c.x1+g&&Y>q.c.y0-g&&Y<q.c.y1+g).sort((a,b)=>(a.c.x1-a.c.x0)*(a.c.y1-a.c.y0)-(b.c.x1-b.c.x0)*(b.c.y1-b.c.y0))[0]
  if(l){if(l.c!==cur)pick(l.c,l.i)}else if(cur){cur=null;refresh()}}
 cv.onpointerup=up;cv.onpointercancel=up
 cv.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')zoom(1.25);if(e.key==='-')zoom(.8)
  if(!e.shiftKey||!e.key.startsWith('Arrow'))return;e.preventDefault();const x=e.key==='ArrowLeft'?1:e.key==='ArrowRight'?-1:0,y=e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0
  if(mode==='swipe'&&x)swipe=Math.min(.97,Math.max(.03,swipe-x*.04));else{view.x+=x*70;view.y+=y*70}draw()})}

/* ---------- 5. report and list, made here and downloaded ---------- */
function save(name,parts,type){const u=URL.createObjectURL(new Blob(parts,{type})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000)}
const fileName=()=>(R.names[1].replace(/[^\p{L}\p{N}_-]+/gu,'_').slice(0,80)||'drawing')+'_changes'
$('#csv').onclick=()=>{save(fileName()+'.csv',[Report.csv(R)],'text/csv');unsaved=false}
$('#pdf').onclick=async()=>{busy('Writing the report');await Diff.yieldUI();try{save(fileName()+'.pdf',[await Report.pdf(R)],'application/pdf');unsaved=false}catch(e){console.warn(e);alert('The report could not be made. Try the CSV list, or try again on a computer.')}busy('')}

/* ---------- start ---------- */
drops();go('up')
if(!('OffscreenCanvas' in window)||!('DecompressionStream' in window)||!CanvasRenderingContext2D.prototype.roundRect){fail('This browser is too old for the tool. Please update it, or use a current version of Chrome, Edge, Firefox or Safari.');$('#ex').disabled=true;$$('.drop').forEach(d=>d.onclick=null)}
