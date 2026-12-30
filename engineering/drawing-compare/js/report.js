/* Drawing Compare: the PDF report and the CSV list, written on the visitor's device. */
const Report=(()=>{
const PW=1754,PH=1240,F='Figtree,Arial,sans-serif',INK='#0d1321',DIM='#5d677a'
const KINDS={text:'text and dimensions',line:'lines',rev:'revision data',sheet:'sheets'}
const stat=c=>c.st==='ok'?'OK':c.st==='q'?'Query':'Not checked'
const where=s=>s.b||'old '+s.a
const what=c=>c.t||(c.was&&c.now?c.was+'  →  '+c.now:c.now||c.was||'Text changed, could not be read')

function csv(R){
 // a cell that starts like a formula must not run when the list is opened in Excel
 const cell=s=>{s=String(s??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
 const rows=[['Type','No.','Sheet','What','Previous','Latest','Description','Reading','Status','Note'],
  ...R.S.flatMap(s=>s.ch.map(c=>['Change',c.no,where(s),c.type+', '+KINDS[c.kind],c.was,c.now,c.t,c.doubt?'Check by eye':'',stat(c),c.note])),
  ...R.S.flatMap(s=>s.notes.map(c=>['Comment',c.no,where(s),c.who,'','',c.t||'Mark without text','',(c.near.length?'Changed here (change '+c.near.join(', ')+')':'No change found here')+(c.st?', '+stat(c):''),c.note]))]
 return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')
}

async function pdf(R){
 await Promise.all(['500 20px Figtree','700 20px Figtree'].map(f=>document.fonts.load(f))).catch(()=>{})
 const pages=[],mk=()=>{const c=document.createElement('canvas');c.width=PW;c.height=PH;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,PW,PH);return [c,x]}
 const jpg=c=>new Promise(r=>c.toBlob(async b=>r(new Uint8Array(await b.arrayBuffer())),'image/jpeg',.86)),img=u=>new Promise((r,n)=>{const i=new Image;i.onload=()=>r(i);i.onerror=n;i.src=u})
 const text=(x,t,X,Y,w,s,c=INK)=>{x.font=w+' '+s+'px '+F;x.fillStyle=c;x.fillText(t,X,Y)}
 const cut=(x,t,w)=>{t=String(t);if(x.measureText(t).width<=w)return t;while(t.length>1&&x.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'}
 const wrap=(x,t,w,n)=>{const o=[];let l='';for(const q of String(t).split(/\s+/)){if(l&&x.measureText(l+' '+q).width>w){o.push(l);l=q}else l=l?l+' '+q:q}if(l)o.push(l);if(o.length>n){o.length=n;o[n-1]=cut(x,o[n-1]+' …',w)}return o.map(v=>cut(x,v,w))}
 const add=async(c,pw,ph)=>{pages.push({d:await jpg(c),w:c.width,h:c.height,pw,ph});c.width=c.height=0}
 const frame=(x,t)=>{x.fillStyle=INK;x.fillRect(0,0,PW,92);text(x,'Drawing Compare',60,58,600,32,'#fff');x.textAlign='right';text(x,t,PW-60,57,500,21,'#cfd6e4');text(x,'Page '+(pages.length+1),PW-60,PH-34,500,17,DIM);x.textAlign='left';text(x,'A help for checking, not a replacement for it. Check important values by eye.',60,PH-34,500,17,DIM)}
 const all=R.S.flatMap(s=>s.ch.map(c=>({c,s}))),notes=R.S.flatMap(s=>s.notes)

 {const [c,x]=mk();frame(x,'Comparison report');text(x,'What changed between the revisions',60,200,600,48)
  x.font='500 25px '+F;text(x,'Previous: '+cut(x,R.names[0],1400),60,260,500,25,'#2a3346');x.font='500 25px '+F;text(x,'Latest: '+cut(x,R.names[1],1400),60,300,500,25,'#2a3346')
  text(x,'Compared on '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),60,340,500,25,'#2a3346')
  const box=[[all.length,all.length===1?'change':'changes'],[all.filter(q=>q.c.kind==='text').length,'text and dimensions'],[all.filter(q=>q.c.kind==='line').length,'lines'],[all.filter(q=>q.c.doubt).length,'to check by eye'],[all.filter(q=>q.c.st==='ok').length,'marked OK'],[all.filter(q=>q.c.st==='q').length,'queries']]
  if(notes.length)box.push([notes.filter(n=>!n.near.length).length,'comments, no change'])
  const w=(PW-120-(box.length-1)*16)/box.length;box.forEach(([n,t],i)=>{const X=60+i*(w+16);x.fillStyle='#f3f5f9';x.beginPath();x.roundRect(X,396,w,150,18);x.fill();text(x,n,X+20,466,600,54);x.font='500 19px '+F;text(x,cut(x,t,w-30),X+20,514,500,19,DIM)})
  if(notes.length){text(x,'Comments on the previous revision',60,626,600,28);let y=676;for(const n of notes.slice(0,11)){text(x,n.no,60,y,700,21);x.font='500 21px '+F;text(x,cut(x,(n.t||'Mark without text')+(n.who?'  ('+n.who+')':''),1080),110,y,500,21);text(x,n.near.length?'Changed here: '+n.near.join(', '):'No change found here',1240,y,600,21,n.near.length?'#13734b':'#8a4b00');y+=42}
   if(notes.length>11)text(x,'and '+(notes.length-11)+' more, in the CSV list',110,y,500,21,DIM)}
  await add(c,842,595)}

 for(const s of R.S){const b=await createImageBitmap(s.over),f=Math.min(1,4000/Math.max(s.W,s.H)),c=document.createElement('canvas');c.width=s.W*f;c.height=s.H*f
  const x=c.getContext('2d'),u=Math.max(c.width,c.height)/2400;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);b.close()
  const L=s.ch.filter(h=>h.kind!=='sheet')
  for(const h of L){x.globalCompositeOperation='multiply';x.fillStyle='#ffe58a';x.beginPath();x.roundRect(h.x0*f-6*u,h.y0*f-6*u,(h.x1-h.x0)*f+12*u,(h.y1-h.y0)*f+12*u,7*u);x.fill();x.globalCompositeOperation='source-over';x.strokeStyle='#d98200';x.lineWidth=3*u;x.stroke()}
  for(const h of L){x.font='700 '+20*u+'px '+F;const w=Math.max(30*u,x.measureText(h.no).width+16*u);x.fillStyle=INK;x.beginPath();x.roundRect(h.x0*f-6*u-w/2,h.y0*f-22*u,w,30*u,15*u);x.fill();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(h.no,h.x0*f-6*u,h.y0*f-6.5*u)}
  const A=1191,wide=s.W>s.H;await add(c,wide?A:A*s.W/s.H,wide?A*s.H/s.W:A)}

 const rows=5;for(let i=0;i<all.length;i+=rows){const [c,x]=mk();frame(x,'List of changes');let y=128;for(const [t,X] of [['No.',60],['Previous',130],['Latest',500],['What changed',880],['Review',1420]])text(x,t,X,y,600,18,DIM);y+=16
  for(const {c:h,s} of all.slice(i,i+rows)){x.strokeStyle='#e4e8ef';x.lineWidth=1.5;x.beginPath();x.moveTo(60,y);x.lineTo(PW-60,y);x.stroke();text(x,h.no,60,y+44,700,26)
   for(const [u,X,cl] of [[h.a,130,'#c81e1e'],[h.b,500,'#0c4fd1']]){x.drawImage(await img(u),X,y+12,345,152);x.strokeStyle=cl;x.lineWidth=2.5;x.strokeRect(X,y+12,345,152)}
   let yy=y+38;x.font='600 22px '+F;for(const l of wrap(x,what(h),500,3)){text(x,l,880,yy,600,22);yy+=29}
   text(x,h.type+', '+KINDS[h.kind]+', sheet '+where(s),880,yy+3,500,18,DIM);if(h.doubt)text(x,'Reading not certain, check by eye',880,yy+31,600,18,'#8a4b00')
   text(x,stat(h),1420,y+38,600,21,h.st==='ok'?'#13734b':h.st==='q'?'#8a4b00':DIM);x.font='500 18px '+F;wrap(x,h.note,270,5).forEach((l,j)=>text(x,l,1420,y+68+j*24,500,18,'#2a3346'));y+=198}
  await add(c,842,595)}
 return build(pages)
}

// a small PDF with one picture per page. It carries no author, no file names and no program name.
function build(P){
 const E=new TextEncoder(),out=[],pos=[];let n=0;const w=b=>{const d=typeof b==='string'?E.encode(b):b;out.push(d);n+=d.length},obj=(i,f)=>{pos[i]=n;w(i+' 0 obj\n');f();w('\nendobj\n')}
 w('%PDF-1.4\n%\xe2\xe3\n');obj(1,()=>w('<</Type/Catalog/Pages 2 0 R>>'));obj(2,()=>w('<</Type/Pages/Count '+P.length+'/Kids['+P.map((_,i)=>(3+i*3)+' 0 R').join(' ')+']>>'))
 P.forEach((p,i)=>{const a=3+i*3,c='q '+p.pw.toFixed(1)+' 0 0 '+p.ph.toFixed(1)+' 0 0 cm /I Do Q'
  obj(a,()=>w('<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+p.pw.toFixed(1)+' '+p.ph.toFixed(1)+']/Resources<</XObject<</I '+(a+2)+' 0 R>>>>/Contents '+(a+1)+' 0 R>>'))
  obj(a+1,()=>w('<</Length '+c.length+'>>stream\n'+c+'\nendstream'))
  obj(a+2,()=>{w('<</Type/XObject/Subtype/Image/Width '+p.w+'/Height '+p.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+p.d.length+'>>stream\n');w(p.d);w('\nendstream')})})
 const x=n,N=3+P.length*3;w('xref\n0 '+N+'\n0000000000 65535 f \n');for(let i=1;i<N;i++)w(String(pos[i]).padStart(10,'0')+' 00000 n \n');w('trailer<</Size '+N+'/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF');return new Blob(out)
}
return {csv,pdf}
})()
