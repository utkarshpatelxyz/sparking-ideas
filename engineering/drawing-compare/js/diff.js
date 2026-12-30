/* Laying one revision over the other: alignment, differences, grouping. Coordinates are pixels of the latest revision. */
const Diff=(()=>{
const yieldUI=()=>new Promise(r=>setTimeout(r,0))
// 0 paper, 1 ink, 2 coloured ink
function mask(d,N){const m=new Uint8Array(N);let col=0,ink=0;for(let i=0,j=0;i<N;i++,j+=4){const r=d[j],g=d[j+1],b=d[j+2],l=(r*77+g*150+b*29)>>8;if(l>232&&r>200&&g>200&&b>200)continue;const mx=r>g?r>b?r:b:g>b?g:b,mn=r<g?r<b?r:b:g<b?g:b;if(mx-mn>62){m[i]=2;col++}else if(l<186){m[i]=1;ink++}}return {m,col,ink}}
function grow(m,W,H,r){ // box around every inked point
 if(!r)return m;const t=new Uint8Array(W*H),o=new Uint8Array(W*H)
 for(let y=0;y<H;y++){let run=-1e9;const a=y*W;for(let x=0;x<W;x++){if(m[a+x])run=x;if(x-run<=r)t[a+x]=1}run=1e9;for(let x=W-1;x>=0;x--){if(m[a+x])run=x;if(run-x<=r)t[a+x]=1}}
 const last=new Int32Array(W).fill(-1e9);for(let y=0;y<H;y++)for(let x=0,a=y*W;x<W;x++,a++){if(t[a])last[x]=y;if(y-last[x]<=r)o[a]=1}last.fill(1e9);for(let y=H-1;y>=0;y--)for(let x=0,a=y*W;x<W;x++,a++){if(t[a])last[x]=y;if(last[x]-y<=r)o[a]=1}
 return o}
/* alignment */
function fft(re,im,n,inv){for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let l=2;l<=n;l<<=1){const a=2*Math.PI/l*(inv?-1:1),wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let k=0;k<l/2;k++){const p=i+k,q=p+l/2,xr=re[q]*cr-im[q]*ci,xi=re[q]*ci+im[q]*cr;re[q]=re[p]-xr;im[q]=im[p]-xi;re[p]+=xr;im[p]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
function fft2(re,im,n,inv){const r=new Float64Array(n),i=new Float64Array(n);for(let y=0;y<n;y++){const a=y*n;r.set(re.subarray(a,a+n));i.set(im.subarray(a,a+n));fft(r,i,n,inv);re.set(r,a);im.set(i,a)}for(let x=0;x<n;x++){for(let y=0;y<n;y++){r[y]=re[y*n+x];i[y]=im[y*n+x]}fft(r,i,n,inv);for(let y=0;y<n;y++){re[y*n+x]=r[y];im[y*n+x]=i[y]}}}
function density(m,W,H,s){const w=Math.ceil(W/s),h=Math.ceil(H/s),o=new Float32Array(w*h);for(let y=0;y<H;y++){const b=Math.floor(y/s)*w,a=y*W;for(let x=0;x<W;x++)if(m[a+x])o[b+Math.floor(x/s)]++}return {o,w,h}}
function shiftOf(A,B){const n=1024,f=d=>{const r=new Float64Array(n*n),i=new Float64Array(n*n);let e=0;for(let y=0;y<Math.min(d.h,n/2);y++)for(let x=0;x<Math.min(d.w,n/2);x++){const v=Math.min(1,d.o[y*d.w+x]/6);r[y*n+x]=v;e+=v*v}fft2(r,i,n,false);return {r,i,e}},a=f(A),b=f(B),r=new Float64Array(n*n),i=new Float64Array(n*n)
 for(let k=0;k<n*n;k++){r[k]=b.r[k]*a.r[k]+b.i[k]*a.i[k];i[k]=b.i[k]*a.r[k]-b.r[k]*a.i[k]}fft2(r,i,n,true);let best=-1,p=0;for(let k=0;k<n*n;k++)if(r[k]>best){best=r[k];p=k}let x=p%n,y=(p-x)/n;if(x>n/2)x-=n;if(y>n/2)y-=n;return {x,y,score:best/(n*n)/Math.sqrt(a.e*b.e+1)}}
const box=(m,W,H)=>{let x0=W,x1=0,y0=H,y1=0;const cx=new Uint32Array(W),cy=new Uint32Array(H);for(let y=0;y<H;y++)for(let x=0,a=y*W;x<W;x++,a++)if(m[a]){cx[x]++;cy[y]++}const tx=H*.25,ty=W*.25;for(let x=0;x<W;x++)if(cx[x]>tx){x0=Math.min(x0,x);x1=x}for(let y=0;y<H;y++)if(cy[y]>ty){y0=Math.min(y0,y);y1=y}return x1-x0>W*.4&&y1-y0>H*.4?{x0,x1,y0,y1}:null}
const mulT=(p,q)=>({a:p.a*q.a-p.b*q.b,b:p.b*q.a+p.a*q.b,x:p.a*q.x-p.b*q.y+p.x,y:p.b*q.x+p.a*q.y+p.y}) // p after q
const ap=(T,x,y)=>[T.a*x-T.b*y+T.x,T.b*x+T.a*y+T.y]
function fitSim(P){ // least squares similarity from pairs, dropping the ones that disagree
 let Q=P;for(let it=0;it<6;it++){let n=Q.length,sx=0,sy=0,tx=0,ty=0;for(const p of Q){sx+=p[0];sy+=p[1];tx+=p[2];ty+=p[3]}sx/=n;sy/=n;tx/=n;ty/=n;let sa=0,sb=0,d=0;for(const p of Q){const x=p[0]-sx,y=p[1]-sy,u=p[2]-tx,v=p[3]-ty;sa+=x*u+y*v;sb+=x*v-y*u;d+=x*x+y*y}const a=sa/d,b=sb/d,T={a,b,x:tx-a*sx+b*sy,y:ty-b*sx-a*sy};const e=P.map(p=>{const [u,v]=ap(T,p[0],p[1]);return Math.hypot(u-p[2],v-p[3])}),s=[...e].sort((x,y)=>x-y),m=Math.max(.35,s[s.length>>1]*2.5);const N=P.filter((_,i)=>e[i]<=m);T.err=s[s.length>>1];T.n=N.length;if(N.length<4||N.length===Q.length)return T;Q=N;var L=T}return L}
function patches(a,b,W,H,size,reach,step){ // small windows of the old sheet, found again on the new one
 const out=[],nx=8,ny=6;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const X=Math.round((i+.5)*W/nx-size/2),Y=Math.round((j+.5)*H/ny-size/2);if(X-reach<0||Y-reach<0||X+size+reach>=W||Y+size+reach>=H)continue
  const pts=[];for(let y=0;y<size;y+=step)for(let x=0;x<size;x+=step)if(a[(Y+y)*W+X+x])pts.push((Y+y)*W+X+x);if(pts.length<60)continue;while(pts.length>1400)for(let k=pts.length-1;k>=0;k-=2)pts.splice(k,1)
  let best=-1,bx=0,by=0;const S=2*reach+1,sc=new Float32Array(S*S);for(let dy=-reach;dy<=reach;dy++)for(let dx=-reach;dx<=reach;dx++){const o=dy*W+dx;let s=0;for(let k=0;k<pts.length;k++)s+=b[pts[k]+o]?1:0;sc[(dy+reach)*S+dx+reach]=s;if(s>best||(s===best&&Math.abs(dx)+Math.abs(dy)<Math.abs(bx)+Math.abs(by))){best=s;bx=dx;by=dy}}
  if(best<pts.length*.45||Math.abs(bx)===reach||Math.abs(by)===reach)continue
  const g=(x,y)=>sc[(y+reach)*S+x+reach],c=g(bx,by),px=(l,r)=>{const d=l-2*c+r;return d<-.5?.5*(l-r)/d:0};out.push([X+size/2,Y+size/2,X+size/2+bx+px(g(bx-1,by),g(bx+1,by)),Y+size/2+by+px(g(bx,by-1),g(bx,by+1)),best/pts.length])}
 return out}
// draw(T,scale) gives the old sheet drawn in the frame of the new one, as a canvas
async function align(draw,Bm,W,H,say){
 const s=Math.max(W,H)/500,B=density(Bm,W,H,s),get=async T=>{const c=await draw(T),m=mask(c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data,W*H).m;c.width=c.height=0;return m}
 const I={a:1,b:0,x:0,y:0};let m=await get(I),A=density(m,W,H,s),sh=shiftOf(A,B),cand=[{T:{a:1,b:0,x:sh.x*s,y:sh.y*s},v:sh.score}]
 const ba=box(m,W,H),bb=box(Bm,W,H);if(ba&&bb){const k=((bb.x1-bb.x0)/(ba.x1-ba.x0)+(bb.y1-bb.y0)/(ba.y1-ba.y0))/2;if(Math.abs(k-1)>.002&&k>.3&&k<3){const T={a:k,b:0,x:bb.x0-ba.x0*k,y:bb.y0-ba.y0*k},q=await get(T),z=shiftOf(density(q,W,H,s),B);cand.push({T:{...T,x:T.x+z.x*s,y:T.y+z.y*s},v:z.score})}}
 cand.sort((a,b)=>b.v-a.v);let T=cand[0].T,err=9;if(Math.abs(T.x)<s*.6&&Math.abs(T.y)<s*.6&&T.a===1)T=I
 for(const [reach,size,step] of [[34,420,2],[12,360,2],[5,360,1]]){say?.();await yieldUI();m=await get(T);const g=grow(Bm,W,H,reach>20?3:reach>8?1:0),p=patches(m,g,W,H,size,reach,step);if(p.length<4)continue;const F=fitSim(p);if(!F||Math.abs(F.a-1)>.06||Math.abs(F.b)>.06)continue;err=F.err
  if(Math.abs(F.a-1)*Math.max(W,H)<.35&&Math.abs(F.b)*Math.max(W,H)<.35&&Math.hypot(F.x,F.y)<.35)break;T=mulT(F,T)}
 return {T,err}}
/* differences */
function cells(D,W,H,k,min){ // connected groups of changed points on a coarse grid
 const w=Math.ceil(W/k),h=Math.ceil(H/k),n=new Uint16Array(w*h);for(let y=0;y<H;y++){const b=Math.floor(y/k)*w,a=y*W;for(let x=0;x<W;x++)if(D[a+x])n[b+Math.floor(x/k)]++}
 const lab=new Uint8Array(w*h),out=[],st=[];for(let i=0;i<w*h;i++){if(!n[i]||lab[i])continue;lab[i]=1;st.push(i);let x0=w,x1=0,y0=h,y1=0,c=0;while(st.length){const q=st.pop(),x=q%w,y=(q-x)/w;c+=n[q];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const X=x+u,Y=y+v;if(X<0||Y<0||X>=w||Y>=h)continue;const z=Y*w+X;if(n[z]&&!lab[z]){lab[z]=1;st.push(z)}}}
  if(c>=min)out.push({x0:x0*k,y0:y0*k,x1:Math.min(W,(x1+1)*k),y1:Math.min(H,(y1+1)*k),n:c})}
 return out}
const hits=(a,b,g=0)=>a.x0-g<b.x1&&b.x0-g<a.x1&&a.y0-g<b.y1&&b.y0-g<a.y1,join=(a,b)=>({x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)})
const area=b=>(b.x1-b.x0)*(b.y1-b.y0)
function gather(L,g,max=1e9){ // boxes closer than g become one
 let R=L.map(l=>({...l,of:[l]})),again=true;while(again){again=false;R.sort((a,b)=>a.x0-b.x0);const O=[];for(const r of R){let t=null;for(let i=O.length-1;i>=0;i--){if(hits(O[i],r,g)&&O[i].x1-O[i].x0<max&&O[i].y1-O[i].y0<max&&r.x1-r.x0<max&&r.y1-r.y0<max&&(j=>j.x1-j.x0<280&&j.y1-j.y0<280||area(j)<3.2*(area(O[i])+area(r))+9000)(join(O[i],r))){t=O[i];break}}if(t){Object.assign(t,join(t,r));t.of.push(...r.of);again=true}else O.push(r)}R=O}return R}
function compare(A,B,W,H,opt){ // A, B: masks. r: allowed wobble in pixels
 const a=A.m,b=B.m,N=W*H,colour=B.col>.03*(B.col+B.ink),gb=grow(b,W,H,opt.r),ga=grow(a,W,H,opt.r),old=new Uint8Array(N),neu=new Uint8Array(N),mark=new Uint8Array(N);let same=0,tot=0
 for(let i=0;i<N;i++){if(a[i]){tot++;if(gb[i])same++;else if(a[i]===2&&!colour)mark[i]=1;else old[i]=1}if(b[i]&&!ga[i])neu[i]=1}
 // single stray points along an edge are not a change: a real one is at least a small blob
 const tidy=M=>{const o=new Uint8Array(N);for(let y=1;y<H-1;y++)for(let i=y*W+1,e=i+W-2;i<e;i++)if(M[i]&&M[i-1]+M[i+1]+M[i-W]+M[i+W]+M[i-W-1]+M[i-W+1]+M[i+W-1]+M[i+W+1]>=3)o[i]=1;return grow(o,W,H,1).map((v,i)=>v&M[i])}
 if(opt.tidy)for(const M of [old,neu])M.set(tidy(M))
 // where a coloured mark crossed a line of the old sheet, the line itself is not a change
 const gm=grow(mark,W,H,3);for(let i=0;i<N;i++)if(gm[i]){if(old[i]){old[i]=0;mark[i]=1}neu[i]=0}
 const all=new Uint8Array(N);for(let i=0;i<N;i++)all[i]=old[i]|neu[i]
 return {old,neu,mark,all,same:tot?same/tot:0}}
function wobble(A,B,W,H){ // how well do the lines sit on each other
 const f=r=>{const g=grow(B.m,W,H,r);let s=0,t=0;for(let i=0;i<W*H;i+=3)if(A.m[i]===1){t++;if(g[i])s++}return s/(t||1)},z=f(0),q=[f(1),f(2),f(3)];return q[0]-z<.004?0:q[2]-q[0]<.012?1:q[2]-q[1]<.012?2:3}
/* characters: the same small window on both sheets, slid to its best fit, compared by shape */
function grey(d,W,H){const g=new Uint8Array(W*H);for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=255-((d[j]*77+d[j+1]*150+d[j+2]*29)>>8);return g}
function soft(g,W,H){const o=new Uint8Array(W*H);for(let y=1;y<H-1;y++)for(let i=y*W+1,e=i+W-2;i<e;i++)o[i]=(4*g[i]+2*(g[i-1]+g[i+1]+g[i-W]+g[i+W])+g[i-W-1]+g[i-W+1]+g[i+W-1]+g[i+W+1])>>4;return o}
function split(m,W,b,rot){ // ink separated by empty columns (rows when the text stands upright)
 const x0=Math.max(0,Math.floor(b.x0)-1),x1=Math.ceil(b.x1)+1,y0=Math.max(0,Math.floor(b.y0)-1),y1=Math.ceil(b.y1)+1,n=rot?y1-y0:x1-x0,c=new Uint8Array(n);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(m[y*W+x])c[rot?y-y0:x-x0]=1;const o=[];for(let i=0;i<n;i++)if(c[i]){let j=i;while(j<n&&c[j])j++;if(j-i>1)o.push(rot?{x0,x1,y0:y0+i,y1:y0+j}:{x0:x0+i,x1:x0+j,y0,y1});i=j}return o}
function like(ga,gb,W,H,b,s){ // 1 = same shape
 const x0=Math.max(s,b.x0-1),x1=Math.min(W-s,b.x1+1),y0=Math.max(s,b.y0),y1=Math.min(H-s,b.y1),n=(x1-x0)*(y1-y0);if(n<=0)return 1;let best=-1;let mb=0,vb=0;for(let y=y0;y<y1;y++)for(let x=x0,i=y*W+x;x<x1;x++,i++){mb+=gb[i];vb+=gb[i]*gb[i]}vb-=mb*mb/n
 for(let dy=-s;dy<=s;dy++)for(let dx=-s;dx<=s;dx++){let ma=0,va=0,ab=0;const o=dy*W+dx;for(let y=y0;y<y1;y++)for(let x=x0,i=y*W+x;x<x1;x++,i++){const a=ga[i+o];ma+=a;va+=a*a;ab+=a*gb[i]}va-=ma*ma/n;const c=va>1&&vb>1?(ab-ma*mb/n)/Math.sqrt(va*vb):va<=1&&vb<=1?1:0;if(c>best)best=c}return best}
return {grey,soft,split,like,mask,grow,align,compare,wobble,cells,gather,hits,join,ap,mulT,yieldUI}
})()
