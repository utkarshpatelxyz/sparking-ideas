/* Drawing Compare: is a difference relevant, or is it the same content that was only
   nudged, resized or drawn again? Works on shapes, so it does not depend on the text reader.
   A, B: ink of the previous and the latest sheet. A1, B1: the same, one pixel fatter. */
const Relevant=(A,B,A1,B1,W,H)=>{
const cx=b=>(b.x0+b.x1)/2,cy=b=>(b.y0+b.y1)/2
// shifts from the centre outwards, so that the usual case (no shift) is tried first
const rings=new Map(),spiral=r=>rings.get(r)||rings.set(r,Array.from({length:(2*r+1)**2},(_,i)=>[i%(2*r+1)-r,Math.floor(i/(2*r+1))-r]).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))).get(r)

/* One character: share of its ink that the other sheet does not have, and the other way round.
   0 = same shape. T maps this sheet to the other one. */
function glyph(g,to,T,reach){
 const [M,M1,O,O1]=to?[A,A1,B,B1]:[B,B1,A,A1],pad=Math.max(g.x1-g.x0,g.y1-g.y0)<9?3:1
 const x0=Math.max(0,Math.floor(g.x0)-pad),x1=Math.min(W,Math.ceil(g.x1)+pad),y0=Math.max(0,Math.floor(g.y0)-pad),y1=Math.min(H,Math.ceil(g.y1)+pad)
 const w=x1-x0,h=y1-y0,X=new Int32Array(w),Y=new Int32Array(h);let ink=0
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(M[y*W+x])ink++
 if(ink<2)return 0
 let best=9
 for(const [dx,dy] of spiral(reach)){
  for(let i=0;i<w;i++)X[i]=Math.round(T.cx+(x0+i+.5-T.ox)*T.s+dx-.5)
  for(let i=0;i<h;i++)Y[i]=Math.round(T.cy+(y0+i+.5-T.oy)*T.s+dy-.5)
  if(X[0]<0||Y[0]<0||X[w-1]>=W||Y[h-1]>=H)continue
  let bad=0;const stop=best*ink
  for(let j=0;j<h&&bad<stop;j++){const p=(y0+j)*W+x0,q=Y[j]*W;for(let i=0;i<w;i++){if(M[p+i]){if(!O1[q+X[i]])bad++}else if(O[q+X[i]]&&!M1[p+i])bad++}}
  if(bad/ink<best){best=bad/ink;if(best<=.012)break}
 }
 return best
}
const letterHeight=l=>{const v=(l.gf||[]).map(g=>l.rot?g.x1-g.x0:g.y1-g.y0).sort((a,b)=>b-a);if(v.length<2)return l.rot?l.f.x1-l.f.x0:l.f.y1-l.f.y0;return v[Math.floor(v.length*.3)]}

/* One line of text against the other sheet. Tries: same place, and laid on each text nearby (which may have another size). */
function line(l,to,near){
 const h=l.h,reach=Math.max(2,Math.min(5,Math.round(h*.14))),G=l.gf
 if(!G?.length||h<6)return null
 const Ts=[{s:1,ox:0,oy:0,cx:0,cy:0}]
 for(const m of near){
  let s=m.h/h;if(s<.55||s>1.8)continue;const sizes=Math.abs(s-1)<.07?[1,s]:[s]
  for(const s of sizes)for(const at of [0,1,.5]){ // same start, same end, same middle
   const f=(b,p,q)=>b[p]+(b[q]-b[p])*(l.rot?1-at:at)
   Ts.push(l.rot?{s,ox:cx(l.f),cx:cx(m.f),oy:f(l.f,'y0','y1'),cy:f(m.f,'y0','y1')}:{s,oy:cy(l.f),cy:cy(m.f),ox:f(l.f,'x0','x1'),cx:f(m.f,'x0','x1')})}
 }
 let win=null
 for(const T of Ts){
  const q=[];let worst=0,sum=0
  for(const g of G){const v=glyph(g,to,T,reach);q.push(v);sum+=Math.min(v,1);if(v>worst)worst=v;if(win&&sum>win.sum)break}
  if(q.length===G.length&&(!win||sum<win.sum)){win={q,sum,worst,T};if(worst<=.03)break}
 }
 if(!win)return null
 // how far it moved: a resized text stays put at its start, its middle or its end
 const T=win.T,off=(x,y)=>Math.hypot(T.cx+(x-T.ox)*T.s-x,T.cy+(y-T.oy)*T.s-y)/h,X=cx(l.f),Y=cy(l.f)
 return {...win,move:l.rot?Math.min(off(X,l.f.y0),off(X,Y),off(X,l.f.y1)):Math.min(off(l.f.x0,Y),off(X,Y),off(l.f.x1,Y))}
}

/* A piece of linework that differs: is it the old linework, moved by a few pixels or drawn thicker?
   dOld, dNew: what differs. dOldW: dOld made wider. */
function lines(c,dOld,dNew,near,max,r){
 const p=max+3,x0=Math.max(p,Math.floor(c.x0)-1),x1=Math.min(W-p,Math.ceil(c.x1)+1),y0=Math.max(p,Math.floor(c.y0)-1),y1=Math.min(H-p,Math.ceil(c.y1)+1),n=[],o=[]
 for(let y=y0;y<y1;y++)for(let i=y*W+x0,e=y*W+x1;i<e;i++){if(dNew[i])n.push(i);if(dOld[i])o.push(i)}
 if(!n.length&&!o.length)return true
 // only a thin edge along ink that is there on both sheets: another line thickness
 const edge=(L,M)=>{let k=0;for(const i of L){let hit=0;for(let d=-(r+2);d<=r+2&&!hit;d++)if(M[i+d]||M[i+d*W])hit=1;k+=hit}return k>=L.length*.97}
 const long=Math.max(x1-x0,y1-y0)>24
 if(long&&edge(n,A)&&edge(o,B))return true
 const thin=(L,m)=>{if(L.length<=m)return L;const s=L.length/m,q=[];for(let i=0;i<m;i++)q.push(L[Math.floor(i*s)]);return q},ns=thin(n,300),os=thin(o,300)
 const cand=[];for(const [dx,dy] of spiral(max)){if(!dx&&!dy)continue;const d=dy*W+dx;let k=0;for(const i of ns)k+=A1[i-d];for(const i of os)k+=B1[i+d];cand.push([k,d,Math.hypot(dx,dy)])}
 cand.sort((a,b)=>b[0]-a[0]||a[2]-b[2])
 for(const [k,d] of cand.slice(0,4)){
  if(k<(ns.length+os.length)*.95)break
  // what moved must have left its old place: otherwise it is a new line next to an old one
  let miss=0,left=0;for(const i of n){if(!A1[i-d])miss++;if(near.old(i-d))left++}let missO=0,leftO=0;for(const i of o){if(!B1[i+d])missO++;if(near.neu(i+d))leftO++}
  if(miss+missO<=Math.max(2,(n.length+o.length)*.03)&&left>=n.length*.8&&leftO>=o.length*.8)return true
 }
 return false
}
return {glyph,line,lines,letterHeight}
}
