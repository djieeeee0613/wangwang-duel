// 狗的造型、表情和動作，全部用 Canvas 向量畫。
// 做法：1) 每個部位是一串控制點，先整組描外框再填色，部位之間不會有接縫
//       2) 表情和姿勢是控制點之間的內插，所以能跟著音量連續變化
//       3) 陰影、亮邊用同一條輪廓平移後裁切，形狀會貼著身體走
//       4) 耳朵、尾巴、吊牌掛在彈簧上，會慢半拍跟著晃
const Dogs=(()=>{
const INK='#2b1d14';
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(x,a,b)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
const rnd=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const mix=(a,b,t)=>{if(t<=0)return a;const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),u=p(a),v=p(b);return'#'+u.map((n,i)=>Math.round(lerp(n,v[i],cl(t))).toString(16).padStart(2,'0')).join('')};
const LP=(A,B,t)=>A.map((p,i)=>[lerp(p[0],B[i][0],t),lerp(p[1],B[i][1],t),p[2],p[3]]);
const F=(n,len,lean=.5,seed=1)=>({n,len,lean,seed});

/* ---------- 曲線工具 ---------- */
// 節點 [x,y,尖角?,毛?]，順時針排列；毛是從這一點到下一點之間的毛束
function shape(N,closed=true){
 const p=new Path2D(),n=N.length;
 const tan=i=>{const c=N[i];if(c[2]||(!closed&&(i===0||i===n-1)))return null;const a=N[(i-1+n)%n],b=N[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[x/l,y/l]};
 p.moveTo(N[0][0],N[0][1]);
 for(let i=0;i<(closed?n:n-1);i++){
  const A=N[i],B=N[(i+1)%n],dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,u=[dx/d,dy/d],s=tan(i)||u,e=tan((i+1)%n)||u,k=d*.36;
  const c1=[A[0]+s[0]*k,A[1]+s[1]*k],c2=[B[0]-e[0]*k,B[1]-e[1]*k],f=A[3];
  if(f&&f.len>.6)tufts(p,A,c1,c2,B,f);else p.bezierCurveTo(c1[0],c1[1],c2[0],c2[1],B[0],B[1]);
 }
 if(closed)p.closePath();return p;
}
function tufts(p,A,c1,c2,B,{n,len,lean,seed}){
 const at=t=>{const m=1-t;return[0,1].map(i=>m*m*m*A[i]+3*m*m*t*c1[i]+3*m*t*t*c2[i]+t*t*t*B[i])};
 const dir=t=>{const m=1-t,v=[0,1].map(i=>3*m*m*(c1[i]-A[i])+6*m*t*(c2[i]-c1[i])+3*t*t*(B[i]-c2[i])),l=Math.hypot(v[0],v[1])||1;return[v[0]/l,v[1]/l]};
 let b0=A;const s=lean>=0;
 for(let k=0;k<n;k++){
  const t0=k/n,t1=(k+1)/n,b1=at(t1),tm=lerp(t0,t1,.5+lean*.3),m=at(tm),T=dir(tm),x=T[1],y=-T[0],r=len*(.7+.55*rnd(seed*7.3+k*3.1));
  const q=[m[0]+x*r+T[0]*lean*r*.9,m[1]+y*r+T[1]*lean*r*.9],o=s?.26:-.1,i=s?-.1:.26;
  p.quadraticCurveTo((b0[0]+q[0])/2+x*r*o,(b0[1]+q[1])/2+y*r*o,q[0],q[1]);
  p.quadraticCurveTo((b1[0]+q[0])/2+x*r*i,(b1[1]+q[1])/2+y*r*i,b1[0],b1[1]);b0=b1;
 }
}
// 有粗細的線：a、b 是頭尾相對中段的粗細
function ink(g,P,w,c=INK,a=.1,b=.1){
 const S=[],n=P.length;
 for(let i=0;i<n-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(n-1,i+2)];
  for(let k=0;k<6+(i===n-2);k++){const t=k/6,t2=t*t,t3=t2*t;S.push([0,1].map(j=>.5*(2*p1[j]+(p2[j]-p0[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(3*p1[j]-p0[j]-3*p2[j]+p3[j])*t3)))}}
 const m=S.length,L=[],R=[];
 for(let i=0;i<m;i++){const u=S[Math.max(0,i-1)],v=S[Math.min(m-1,i+1)],x=v[0]-u[0],y=v[1]-u[1],l=Math.hypot(x,y)||1,t=i/(m-1),h=w/2*lerp(t<.5?a:b,1,Math.pow(Math.sin(Math.PI*t),.7));L.push([S[i][0]+y/l*h,S[i][1]-x/l*h]);R.push([S[i][0]-y/l*h,S[i][1]+x/l*h])}
 g.fillStyle=c;g.beginPath();g.moveTo(L[0][0],L[0][1]);for(const q of L)g.lineTo(q[0],q[1]);for(const q of R.reverse())g.lineTo(q[0],q[1]);g.closePath();g.fill();
}
// 中心線加寬度變成外形，尾巴用
function tube(C,W){
 const n=C.length,L=[],R=[];
 for(let i=0;i<n;i++){const a=C[Math.max(0,i-1)],b=C[Math.min(n-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;L.push([C[i][0]+y/l*W[i],C[i][1]-x/l*W[i]]);R.unshift([C[i][0]-y/l*W[i],C[i][1]+x/l*W[i]])}
 return[L,R];
}
const ell=(x,y,a,b=a,r=0)=>{const p=new Path2D();p.ellipse(x,y,a,b,r,0,7);return p};
const moved=(q,dx,dy)=>{const p=new Path2D();p.addPath(q,new DOMMatrix([1,0,0,1,dx,dy]));return p};

/* ---------- 品種 ---------- */
// coat：身體花紋 [顏色, 節點, 跟著哪個部位]；b=身體 f=前腿 h=後腿
// face：頭上的花紋 [顏色, 節點, 位置]；s=頭骨 m=口鼻 j=下巴
const LIST=[
{name:'豆花',kind:'柴犬',fur:'#ea8f38',light:'#fff3dc',dark:'#c7681f',inner:'#f3b8a0',iris:'#6d3512',
 ear:'prick',muz:{l:1,d:1},chest:6,fluff:0,
 tail:{a:[-128,-92,-52,-8,40,86],len:19,w:[9,13,15,14,11,7],under:1},
 skull:[[2,-44],[26,-42],[42,-31],[49,-13],[48,4],[42,17],[26,31],[8,38,0,F(3,9,.5,2)],[-32,28,0,F(3,9,.5,5)],[-44,-4],[-37,-28],[-19,-41]],
 coat:[['light',[[70,-130,1],[95,-70,1],[70,-10,1],[-64,-10,1],[-64,-54],[-34,-56,0,F(3,4,.4,1)],[0,-51,0,F(3,5,.4,2)],[32,-56,0,F(3,6,.4,3)],[46,-82,0,F(3,6,.4,4)],[47,-112]],'b'],
  ['light',[[16,-17,0,F(4,4,.3,1)],[72,-17,1],[72,8,1],[16,8,1]],'f'],['light',[[-90,-17,0,F(4,4,.3,2)],[-20,-17,1],[-20,8,1],[-90,8,1]],'h']],
 face:[['light',[[-60,50,1],[-52,8],[-34,4,0,F(3,5,-.4,3)],[-14,11],[4,12],[17,3],[24,-6],[60,-6,1],[60,60,1]],'s'],
  ['light',[[0,-4,1],[22,-1],[40,-4],[56,-3],[90,-6,1],[90,60,1],[0,60,1]],'m'],['light',[[-40,-20,1],[90,-20,1],[90,70,1],[-40,70,1]],'j']],spots:1}
];

/* ---------- 姿勢 ---------- */
const REST={a:0,open:0,sn:0,br:0,lid:0,look:[0,0],eye:'',ear:0,droop:0,wag:0,tuck:0,lift:0,lean:0,crouch:0,hr:0,hx:0,hy:0,hs:1,bulk:0,bristle:0,tongue:0,heat:0,t:0,feet:[[0,0],[0,0],[0,0],[0,0]]};
// 不會動的姿勢：大頭貼、戰報圖用
function still(a=0,mood='',t=1){
 const p={...REST,a,t};
 if(mood==='lose')return Object.assign(p,{br:-1,eye:'wet',ear:1,droop:1,tuck:1,crouch:12,hr:.2,hy:14,hx:-2,sn:0});
 if(mood==='win')return Object.assign(p,{eye:'happy',open:.5,tongue:1,hr:-.12,hy:-4,lean:-2,wag:.2});
 if(mood==='ko')return Object.assign(p,{eye:'dizzy',open:.7,tongue:1,ear:.7,droop:.6,feet:[[14,-14],[26,-20],[-16,-12],[-6,-20]]});
 return Object.assign(p,{open:ss(a,.2,.95),sn:ss(a,.08,.5),br:ss(a,.05,.6),ear:ss(a,.2,.9),lean:a*9,crouch:a*5,hr:-ss(a,.3,1)*.2,hx:a*5,hs:1+a*.06,bulk:a*.14,bristle:ss(a,.15,.9)});
}

/* ---------- 畫 ---------- */
// 原點在腳底中央、面向右；回傳頭部中心和嘴巴位置
function draw(g,d,p,{collar='#c8322b',lw=4.2,bust=false}={}){
 const a=p.a,t=p.t,C={fur:d.fur,light:d.light,dark:d.dark},LN=d.line||mix(d.fur,INK,.66);
 const SH=d.shadow||'rgba(84,30,60,.2)',W=(r,o)=>`rgba(255,${Math.round(lerp(255,176,r))},${Math.round(lerp(255,72,r))},${o})`,HI=W(p.heat,lerp(.32,.6,p.heat));
 const dim=c=>mix(c,'#3b2c55',.3);
 g.lineJoin=g.lineCap='round';
 const line=(q,w=lw)=>{g.strokeStyle=INK;g.lineWidth=w*2;g.stroke(q)},fill=(q,c)=>{g.fillStyle=c;g.fill(q)};
 const within=(q,fn)=>{g.save();g.clip(q);fn();g.restore()};
 const rim=(q,dx,dy,c)=>{const r=new Path2D();r.rect(-600,-600,1200,1200);r.addPath(q,new DOMMatrix([1,0,0,1,dx,dy]));g.fillStyle=c;g.fill(r,'evenodd')};
 const form=(q,k=1)=>within(q,()=>{rim(q,3*k,-9*k,SH);rim(q,-1.5*k,3.6*k,HI)});

 /* 身體：髖、肩、胸帶著附近的點一起動 */
 const lg=d.leg||1,bl=d.len||1,drop=44*(1-lg),shx=p.lean,shy=p.crouch-p.lift,hix=p.lean*.35,hiy=p.crouch*.55;
 const base=(x,y)=>[x*bl,y>-44?y*lg:y+drop];
 const D=(x,y)=>{const u=ss(x,-62,30),b=base(x,y),dx=x-38,dy=y+78,f=Math.exp(-(dx*dx+dy*dy)/2400)*(p.bulk+(d.bulk||0));return[b[0]+lerp(hix,shx,u)+dx*f,b[1]+lerp(hiy,shy,u)+dy*f]};
 const B=N=>N.map(q=>[...D(q[0],q[1]),q[2],q[3]]);
 // 腿：上端跟著身體，腳掌踩在地上
 const leg=(ox,oy,foot)=>N=>N.map(q=>{const x=q[0]+ox,y=q[1]+oy,w=ss(-q[1],6,60),b=base(x,y),r=D(x,y);return[lerp(b[0]+foot[0],r[0],w),lerp(b[1]+foot[1],r[1],w),q[2],q[3]]});
 const bt=d.boot||0,FORE=[[14,-90],[44,-97],[58,-77],[55,-55],[49,-37],[48,-20],[57,-15],[64,-8],[61,-1],[52,1],[36,1],[28,-3],[28,-10,0,F(1,bt,.3,1)],[29,-22,0,F(2,bt,.3,2)],[26,-41],[16,-54],[8,-72]];
 const HIND=[[-46,-99],[-30,-81],[-34,-60],[-50,-43],[-57,-30],[-54,-18],[-44,-15],[-36,-8],[-38,-1],[-48,1],[-66,1],[-74,-4],[-76,-16,0,F(1,bt,.3,3)],[-84,-29],[-81,-43,0,F(2,d.fluff*.8,.3,4)],[-91,-62,0,F(2,d.fluff*.8,.3,5)],[-90,-82],[-74,-101]];
 const [nf,ff,nh,fh]=p.feet,Lnf=leg(0,0,nf),Lff=leg(25,-4,ff),Lnh=leg(0,0,nh),Lfh=leg(27,-4,fh);
 const paint=(q,where,map,tone=c=>c)=>{fill(q,tone(C.fur));within(q,()=>{for(const [c,N,w] of d.coat||[])if(where.includes(w))fill(shape(map[w](N)),tone(C[c]||c))})};
 const toes=(L,x0)=>{for(const x of [x0,x0+9])ink(g,L([[x-1,-9],[x+1,-4],[x,-.5]]),lw*.62,LN,.5,.3)};

 if(!bust){
 // 遠側兩條腿
 for(const [N,L,w] of [[HIND,Lfh,'h'],[FORE,Lff,'f']]){const q=shape(L(N));line(q);paint(q,w,{[w]:L},dim);form(q,.7)}
 toes(Lff,43);toes(Lfh,-55);
 // 尾巴：一節一節接起來，末端甩得比較大
 const T=d.tail,n=T.a.length,K=[D(-75,-97)],down=[118,100,84,66,48,36];
 for(let i=0;i<n;i++){const k=(i+1)/n,A=(lerp(T.a[i],down[i],p.tuck)+p.wag*57*k)*Math.PI/180;K.push([K[i][0]+T.len*Math.cos(A),K[i][1]+T.len*Math.sin(A)])}
 const wd=T.w.concat(2),[l,r]=tube(K,wd),tf=(d.fluff||0)*1.1+(T.fur||0)+p.bristle*3;
 const outer=l.slice(0,-1).map((q,i)=>[...q,0,i>0?F(2,tf,.7,i+3):0]),inner=r.slice(1).map((q,i)=>[...q,0,i<n-2?F(1,tf*.6,-.7,i+9):0]);
 const tq=shape([...outer,[...K[n],1],...inner]);line(tq);fill(tq,C.fur);
 within(tq,()=>{if(T.under){const u=tube(K,wd.map(v=>v*.1));fill(shape([...u[0].slice(1),...r.map(q=>[q[0]+(q[0]-K[2][0])*.0,q[1]])]),C.light)}if(T.tip)fill(shape([...tube(K.slice(-T.tip),wd.slice(-T.tip).map(v=>v*2+6)).flat()]),C.light)});
 form(tq,.8);
 // 近側：身體和兩條腿先一起描外框，再各自填色
 const hk=p.bristle,fl=d.fluff||0,ch=d.chest||0;
 const torso=shape(B([[28,-130],[58,-114],[68,-92,0,F(3,ch,.4,1)],[72,-68,0,F(3,ch,.4,2)],[58,-48],[34,-37,0,F(4,fl*.7,.4,3)],[2,-41,0,F(3,fl*.7,.4,4)],[-30,-49],[-56,-48],[-80,-60],[-88,-82],[-76,-100,0,F(4,fl*.45+hk*12,-.6,5)],[-46,-108,0,F(4,fl*.45+hk*16,-.6,6)],[-14,-109,0,F(3,fl*.45+hk*19,-.6,7)],[8,-117,0,F(2,hk*19,-.6,8)]]));
 const hind=shape(Lnh(HIND)),fore=shape(Lnf(FORE));
 for(const q of [torso,hind,fore])line(q);
 paint(torso,'b',{b:B});form(torso,1.25);
 paint(hind,'bh',{b:B,h:Lnh});within(hind,()=>rim(hind,4,-7,SH));
 paint(fore,'bf',{b:B,f:Lnf});within(fore,()=>rim(fore,5,-4,SH));
 // 肌肉和毛流的線，只畫半截讓它收掉
 ink(g,B([[-42,-92],[-31,-79],[-35,-61],[-49,-45]]),lw*.95,LN,0,.5);
 ink(g,B([[22,-86],[10,-72],[17,-54],[26,-42]]),lw*.95,LN,0,.6);
 ink(g,B([[59,-70],[55,-56],[50,-42]]),lw*.8,LN,0,.4);
 for(const [x,y] of [[-62,-86],[-54,-80],[36,-78],[43,-72]])ink(g,B([[x,y],[x-3,y+5],[x-9,y+9]]),lw*.6,mix(C.fur,C.dark,.8),0,0);
 toes(Lnf,43);toes(Lnh,-55);
 }

 /* 頭 */
 const hc=[(58+(d.hx||0))*bl+shx*1.15+p.hx,-156+(d.hy||0)+drop+shy*1.1+p.hy],hs=(d.hs||1)*p.hs,co=Math.cos(p.hr),si=Math.sin(p.hr);
 const hp=(x,y)=>[hc[0]+hs*(x*co-y*si),hc[1]+hs*(x*si+y*co)];
 const local=fn=>{g.save();g.translate(hc[0],hc[1]);g.rotate(p.hr);g.scale(hs,hs);fn();g.restore()};
 const rot=(N,px,py,A,curl=0,sy=1)=>N.map(([x,y,c,f])=>{const dx=x-px,dy=(y-py)*sy,r=Math.hypot(dx,dy),T=A+curl*r/50,u=Math.cos(T),v=Math.sin(T);return[px+dx*u-dy*v,py+dx*v+dy*u,c,f]});
 // 口鼻：上半部固定在頭上，下巴繞著顎關節轉
 const z=d.muz,mv=(x,y)=>[20+(x-20)*z.l+(z.x||0),6+(y-6)*z.d+(z.y||0)],Mz=N=>N.map(q=>[...mv(q[0],q[1]),q[2],q[3]]);
 const h0=mv(2,12),Jw=N=>rot(Mz(N),h0[0],h0[1],p.open*.66);
 const U=Mz(LP([[10,10],[20,-3],[34,-9],[50,-8],[62,-10],[72,-6],[76,4],[71,16],[58,22],[42,20],[27,18],[13,21]],[[10,8],[20,-7],[34,-15],[50,-13],[62,-15],[73,-10],[77,0],[72,11],[59,14],[43,10],[28,11],[13,20]],p.sn));
 const muz=shape(U),jawN=Jw([[6,20],[26,23],[46,24],[60,20],[68,22],[67,32],[54,40],[33,43,0,F(5,d.beard||0,.3,4)],[8,41,0,F(2,(d.beard||0)*.5,.3,5)],[-10,33],[-12,20]]),jaw=shape(jawN);
 const skull=shape(d.skull);
 const E=EARS[d.ear],er=lerp(0,E.back,p.ear)+p.droop*E.droop+(p.earV||0),near=shape(rot(E.near,...E.np,er,E.curl*(p.ear+p.droop*1.5)+(p.earV||0))),farE=shape(rot(E.far,...E.fp,er*.8,E.curl*(p.ear+p.droop*1.5)));
 const nIn=shape(rot(E.nin,...E.np,er,E.curl*(p.ear+p.droop*1.5)+(p.earV||0))),fIn=shape(rot(E.fin,...E.fp,er*.8,E.curl*(p.ear+p.droop*1.5)));
 const n1=D(8,-113),n2=D(67,-90),neck=shape([hp(-16,-30),hp(34,10),[...n2],[...D(38,-93)],[...n1,0,F(3,(d.fluff||0)*.5+p.bristle*15,-.6,9)],hp(-41,6)]);
 line(neck);local(()=>{for(const q of [farE,skull,muz])line(q);if(!E.over)line(near)});
 // 脖子、頭投在脖子上的影子、項圈
 fill(neck,C.fur);within(neck,()=>{for(const [c,N,w] of d.coat||[])if(w==='b')fill(shape(B(N)),C[c]||c);local(()=>{g.translate(-3,15);fill(skull,SH);fill(jaw,SH)})});
 if(!bust||1){const c0=D(7,-114),c1=D(30,-97),c2=D(55,-91),c3=D(69,-92),path=new Path2D();path.moveTo(...c0);path.bezierCurveTo(...c1,...c2,...c3);
  g.lineCap='butt';g.strokeStyle=INK;g.lineWidth=13+lw*2;g.stroke(path);g.strokeStyle=collar;g.lineWidth=13;g.stroke(path);
  g.strokeStyle='rgba(43,12,20,.22)';g.lineWidth=5;g.stroke(moved(path,0,4));g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=2.4;g.stroke(moved(path,0,-3.4));g.lineCap='round';
  g.save();g.translate(...D(47,-86));g.rotate((p.tag||0)-p.hr*.2);const o=ell(0,9,8.5);line(o,lw*.75);fill(o,'#ffd35c');within(o,()=>{rim(o,2,-4,'rgba(190,95,0,.45)')});fill(ell(-2.5,6,2.6,1.7,-.5),'rgba(255,255,255,.9)');const e=ell(0,-1,3.4);g.strokeStyle=INK;g.lineWidth=2.2;g.stroke(e);g.restore();}

 local(()=>{
  // 遠側耳
  fill(farE,dim(C.earc||(d.earFur||C.fur)));within(farE,()=>{fill(fIn,dim(d.inner));rim(farE,2,-5,SH)});
  // 頭骨：只描臉頰那段外框，後腦和脖子連在一起
  const N=d.skull,ci=d.cheek||[6,10];g.save();line(shape(N.slice(ci[0],ci[1]),false),lw*.8);g.restore();
  fill(skull,C.fur);
  within(skull,()=>{
   for(const [c,M,w] of d.face)if(w==='s')fill(shape(M),C[c]||c);
   // 發怒時眼窩變暗、臉漲紅
   if(a>.05){const r=g.createRadialGradient(24,-4,4,24,-4,46);r.addColorStop(0,`rgba(214,30,20,${a*.4})`);r.addColorStop(1,'rgba(214,30,20,0)');g.fillStyle=r;g.fillRect(-70,-70,150,150)}
   rim(skull,4,-11,SH);rim(skull,-2,4,HI);
  });
  if(a<.35||p.eye==='happy'){g.globalAlpha=p.eye==='happy'?1:1-a/.35;fill(ell(-10,13,9,5.5),'rgba(240,96,84,.34)');g.globalAlpha=1}

  eye(38,-10,8,11.5,-1);eye(6,-8,10.5,13,1);

  // 嘴巴內部
  const lip=[U[11],U[10],U[9],U[8],U[7]],gap=p.open>.02||p.sn>.05,tv=ss(Math.max(p.open*1.4,p.sn),.06,.5);
  const tooth=(P,w,h,k=0)=>{const [x,y]=P,q=new Path2D();w*=.5;q.moveTo(x-w,y);q.quadraticCurveTo(x-w*.9+k*.2,y+h*.55,x+k,y+h);q.quadraticCurveTo(x+w*1.1+k*.3,y+h*.45,x+w,y);q.closePath();line(q,lw*.42);fill(q,'#fffdf1');within(q,()=>rim(q,-w*.7,0,'rgba(150,110,80,.32)'))};
  const jr=(x,y)=>Jw([[x,y]])[0],lipAt=u=>{const f=u*4,i=Math.min(3,Math.floor(f)),k=f-i;return[lerp(lip[i][0],lip[i+1][0],k),lerp(lip[i][1],lip[i+1][1],k)]};
  if(gap){
   const j=jawN,c=lip[0],m=shape([[c[0]-p.open*5,c[1]+p.open*5],lip[1],lip[2],lip[3],[lip[4][0],lip[4][1]-3,1],[...j[4].slice(0,2),1],[j[2][0],j[2][1]+3],[j[1][0],j[1][1]+3]]);
   line(m,lw*.8);fill(m,'#5a0f1c');
   within(m,()=>{fill(ell(c[0]+10,c[1]+8,24,20+p.open*8),'#2f070f');
    // 舌頭
    const h=p.open*9,tq=shape(Jw([[12,34],[24,21-h*.8],[40,17-h],[54,18-h*.6],[61,23],[56,36],[30,40]]));fill(tq,'#ee7489');rim(tq,2,-5,'rgba(150,20,60,.3)');
    const q=shape(Jw([[12,34],[24,21-h*.8],[40,17-h],[54,18-h*.6],[61,23],[56,36],[30,40]]));within(q,()=>{rim(q,-1,4,'rgba(255,214,214,.75)')});
    ink(g,Jw([[22,27-h*.5],[38,23-h*.7],[52,23-h*.4]]),2.6,'#b93a58',0,0)});
   // 下排牙
   if(tv>.05)for(const [x,w,hh,k] of [[33,8,-7,0],[42,7,-7,0],[66,7,-11,-1],[60,5,-5,0],[52,10,-16,-2]])tooth(jr(x,25),w,hh*tv*lerp(.6,1,p.open),k);
  }
  // 下巴
  const jo=jawN;line(shape([jo[3],jo[4],jo[5],jo[6],jo[7],jo[8],[lerp(jo[8][0],jo[9][0],.5),lerp(jo[8][1],jo[9][1],.5)]],false),lw*.95);
  fill(jaw,C.fur);within(jaw,()=>{for(const [c,M,w] of d.face)if(w==='j')fill(shape(Jw(M)),C[c]||c);rim(jaw,3,-8,SH)});
  // 牙齦與上排牙
  if(gap&&tv>.03){
   g.strokeStyle='#8e2236';g.lineWidth=(2+p.sn*8)*z.d;g.stroke(shape(lip.slice(1),false));
   for(const [u,w,hh,k] of [[.3,7,6,0],[.43,8,8,0],[.56,8,8,0],[.99,8,12,0],[.89,6,6,0],[.76,11,18,-1]]){const P=lipAt(u);tooth([P[0],P[1]-2],w,hh*tv,k)}
  }
  // 口鼻
  fill(muz,C.fur);
  within(muz,()=>{for(const [c,M,w] of d.face)if(w==='m')fill(shape(Mz(M)),C[c]||c);
   if(a>.05){const r=g.createRadialGradient(40,-10,2,40,-10,34);r.addColorStop(0,`rgba(214,30,20,${a*.34})`);r.addColorStop(1,'rgba(214,30,20,0)');g.fillStyle=r;g.fillRect(-10,-50,120,120)}
   rim(muz,1,-6,SH);rim(muz,-1,3.4,HI)});
  line(shape(U.slice(3,9),false),lw*.5);
  ink(g,[...lip].reverse(),lw*1.5,INK,.7,.15);
  if(!gap){const c=lip[0];ink(g,[[c[0]+3,c[1]-1],[c[0]-3,c[1]-5],[c[0]-5,c[1]-10]],lw*.8,INK,.6,0)}
  ink(g,Mz([[30,-13-p.sn*5],[40,-10-p.sn*5],[51,-8.5-p.sn*5]]),lw*.8,LN,0,.6);
  // 皺鼻紋、鬍鬚點
  if(p.sn>.1){g.globalAlpha=ss(p.sn,.1,.6);for(const [x,y,k] of [[46,-9,1],[38,-8,1.1],[30,-5,1]])ink(g,Mz([[x+4,y-7],[x+1,y-1],[x-3*k,y+6*k]]),lw*.85,LN,.1,.1);g.globalAlpha=1}
  for(const [x,y] of [[50,7],[57,4],[56,11]]){const m=mv(x,y-p.sn*5);fill(ell(...m,1.6),LN)}
  // 鼻子
  const ny=-p.sn*4,nose=shape(Mz([[56,-9+ny],[65,-14+ny],[75,-9+ny],[75,-2+ny],[67,4+ny],[58,-1+ny]]));line(nose,lw*.35);fill(nose,'#33211f');
  within(nose,()=>{fill(ell(...mv(64,-10+ny),6,2.6,-.1),'rgba(255,255,255,.55)');fill(ell(...mv(61,-1+ny),3,1.8,.5),'#120909');fill(ell(...mv(73,-2+ny),2.4,1.8,-.5),'#120909')});
  ink(g,Mz([[67,4+ny],[67.5,9-p.sn*5],[66,14-p.sn*6]]),lw*.7,INK,.6,.3);
  // 吐舌頭
  if(p.tongue>.05){const b=Math.sin(t*9)*2*p.tongue,q=shape(Jw([[42,20],[52,17],[63,20],[67,38+b],[62,52+b*1.5],[53,54+b*1.5],[45,44+b],[42,30]]));line(q,lw*.7);fill(q,'#f07c90');within(q,()=>{rim(q,3,-5,'rgba(160,20,60,.26)');rim(q,-2,3,'rgba(255,225,225,.6)')});ink(g,Jw([[52,22],[55,34+b],[56,46+b]]),2.6,'#c2456a',0,0)}

  // 近側耳
  const ef=d.earFur||C.fur;if(E.over)line(near,lw*.9);fill(near,ef);within(near,()=>{if(E.nin)fill(nIn,d.inner);rim(near,4,-5,SH);rim(near,-1.5,3.4,HI)});
  if(!E.over){ink(g,rot(E.edge,...E.np,er,E.curl*p.ear+(p.earV||0)),lw*.95,INK,.6,0)}

  brow();
  // 青筋
  const vn=ss(a,.62,.92);if(vn>0){g.save();g.translate(-22,-34);g.scale(vn,vn);g.rotate(.2+Math.sin(t*20)*.05);for(let i=0;i<4;i++){g.rotate(Math.PI/2);const q=new Path2D();q.moveTo(3.5,13);q.quadraticCurveTo(3.5,3.500,13,3.5);g.strokeStyle=INK;g.lineWidth=8;g.stroke(q);g.strokeStyle='#f0342a';g.lineWidth=4.6;g.stroke(q)}g.restore()}
  if(p.eye==='wet')for(const [x,o] of [[-3,0],[45,.5]]){const k=(t*.8+o)%1,y=4+k*30,q=new Path2D();g.globalAlpha=1-k*k;q.moveTo(x,y-9);q.quadraticCurveTo(x-9,y+5,x,y+6);q.quadraticCurveTo(x+9,y+5,x,y-9);line(q,lw*.4);fill(q,'#7fd0f5');fill(ell(x-2,y+1,1.5,2.4),'#fff');g.globalAlpha=1}
 });

 function eye(cx,cy,rx,ry,s){ // s=1 近側眼（內眼角在右）、-1 遠側眼
  const o=cx-s*rx,i=cx+s*rx;
  if(p.eye==='happy'){ink(g,[[cx-rx,cy+4],[cx,cy-7],[cx+rx,cy+4]],lw*1.7,INK,.5,.5);return}
  if(p.eye==='dizzy'){const q=ell(cx,cy,rx+1,ry);line(q,lw*.6);fill(q,'#fff');const S=[];for(let k=0;k<26;k++){const A=k*.52+t*7*s,r=k/25*(rx-1);S.push([cx+Math.cos(A)*r,cy+Math.sin(A)*r*ry/rx])}g.strokeStyle=INK;g.lineWidth=2.6;g.beginPath();S.forEach((q,k)=>k?g.lineTo(...q):g.moveTo(...q));g.stroke();return}
  const b=p.br,calm=[[o,cy+1],[cx,cy-ry],[i,cy+1.5],[cx,cy+ry*.86]],to=b>=0?[[o-s,cy-ry*.62],[cx-s,cy-ry*.36],[i+s*2,cy+ry*.4],[cx+s,cy+ry*.66]]:[[o,cy+ry*.3],[cx+s*2,cy-ry*.82],[i,cy-ry*.2],[cx,cy+ry*.9]];
  let N=LP(calm,to,Math.abs(b));N[1]=[N[1][0],lerp(N[1][1],N[3][1],p.lid)];N[0]=[N[0][0],lerp(N[0][1],N[3][1],p.lid*.6),1];N[2]=[N[2][0],lerp(N[2][1],N[3][1],p.lid*.6),1];
  const up=[N[0],N[1],N[2]],q=shape(s>0?N:[N[2],N[1],N[0],N[3]]);
  if(p.lid<.85){
   line(q,lw*.35);fill(q,mix('#ffffff','#ffe9a8',a));
   within(q,()=>{
    const wet=p.eye==='wet',R=lerp(ry*.8,ry*.42,ss(a,.15,.8))*(wet?1.12:1),x=cx+s*1.5+lerp(3,2,a)+p.look[0],y=cy+lerp(1,2.4,a)+p.look[1],r=g.createRadialGradient(x,y+R*.4,R*.1,x,y,R);
    r.addColorStop(0,mix(mix(d.iris,'#ffffff',.28),'#ff6a1a',a));r.addColorStop(.75,mix(d.iris,'#d3190f',a));r.addColorStop(1,mix(mix(d.iris,INK,.7),'#7a0505',a));
    g.fillStyle=r;g.fill(ell(x,y,R,R*1.06));fill(ell(x,y,R*lerp(.58,.4,a),R*lerp(.62,.5,a)),'#150b0a');
    g.fillStyle='rgba(60,20,50,.28)';g.fill(moved(shape([[cx-rx-6,cy-ry-14,1],[cx+rx+6,cy-ry-14,1],[N[s>0?2:0][0]+3,N[s>0?2:0][1]+3],[N[1][0],N[1][1]+4],[N[s>0?0:2][0]-3,N[s>0?0:2][1]+3]]),0,0));
    fill(ell(x-R*.32,y-R*.42,R*.3,R*.34),'#fff');fill(ell(x+R*.36,y+R*.36,R*.14),'rgba(255,255,255,.85)');
    if(wet){fill(ell(x+R*.1,y+R*.62,R*.6,R*.28),'rgba(150,220,250,.75)');fill(ell(x+R*.3,y-R*.05,R*.2),'#fff')}
    if(a>.55){g.strokeStyle=`rgba(210,30,20,${ss(a,.55,.9)*.8})`;g.lineWidth=1;for(const k of [-1,0,1]){g.beginPath();g.moveTo(o,cy+k*3);g.lineTo(o+s*4,cy+k*2.4+1);g.lineTo(o+s*6,cy+k*3.4);g.stroke()}}
   });
  }
  ink(g,[[up[0][0]-s*3,up[0][1]+lerp(2,-2,cl(b))],...up.slice(1)],lw*lerp(1.35,1.5,a),INK,.15,.5);
  if(p.lid>.5)ink(g,[N[0],N[3],N[2]],lw,INK,.3,.3);
 }
 function brow(){
  const b=p.br,m=Math.abs(b);if(p.eye==='dizzy')return;
  const near=LP([[-5,-23],[5,-27],[16,-24]],b>=0?[[-13,-21],[6,-16],[23,-3]]:[[-10,-17],[5,-26],[18,-31]],m),farB=LP([[31,-25],[38,-28],[45,-25]],b>=0?[[26,-3],[38,-17],[50,-24]]:[[29,-31],[38,-27],[46,-19]],m);
  if(d.spots&&p.eye!=='happy')for(const N of [near,farB]){const c=N[1];fill(ell(c[0],c[1]-2-m*3,5.2,3.6,b*(N===near?.4:-.4)),C.light)}
  if(m>.04){const w=lw*lerp(.7,b>0?2.5:1.3,m);ink(g,near,w,INK,.25,.5);ink(g,farB,w*.9,INK,.5,.25)}
  if(b>.3){g.globalAlpha=ss(b,.3,.9);ink(g,[[22,-20],[24,-13],[23,-6]],lw*.7,LN,0,.2);ink(g,[[30,-20],[28,-14],[28,-8]],lw*.6,LN,0,.2);ink(g,[[-14,-28],[4,-25],[18,-14]],lw*.55,LN,0,0);g.globalAlpha=1}
 }
 const mouth=hp(...mv(74,24));return{head:hc,mouth,hs};
}

/* ---------- 耳朵 ---------- */
const EARS={
 prick:{np:[-22,-32],fp:[30,-36],back:-.85,droop:-.75,curl:-.25,
  near:[[-30,-80,1],[-15,-64],[-3,-41],[-14,-24],[-36,-18],[-43,-42],[-40,-62]],nin:[[-29,-71,1],[-17,-56],[-12,-38],[-24,-29],[-34,-40]],edge:[[-30,-80],[-15,-64],[-3,-41],[-2,-34]],
  far:[[34,-78,1],[43,-60],[46,-38],[34,-30],[14,-40],[21,-62]],fin:[[34,-70,1],[39,-56],[40,-40],[24,-42],[27,-58]]}
};
return{LIST,draw,still,shape,ink,mix,lerp,cl,ss,rnd};
})();
