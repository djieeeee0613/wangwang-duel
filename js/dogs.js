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
function seg(N,i,closed=true){
 const n=N.length,tan=i=>{const c=N[i];if(c[2]||(!closed&&(i===0||i===n-1)))return null;const a=N[(i-1+n)%n],b=N[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[x/l,y/l]};
 const A=N[i],B=N[(i+1)%n],dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,u=[dx/d,dy/d],s=tan(i)||u,e=tan((i+1)%n)||u,k=d*.36;
 return[A,[A[0]+s[0]*k,A[1]+s[1]*k],[B[0]-e[0]*k,B[1]-e[1]*k],B];
}
function shape(N,closed=true){
 const p=new Path2D(),n=N.length;p.moveTo(N[0][0],N[0][1]);
 for(let i=0;i<(closed?n:n-1);i++){
  const [A,c1,c2,B]=seg(N,i,closed),f=A[3];
  if(f&&f.len>.1)tufts(p,A,c1,c2,B,f);else p.bezierCurveTo(c1[0],c1[1],c2[0],c2[1],B[0],B[1]);
 }
 if(closed)p.closePath();return p;
}
function tufts(p,A,c1,c2,B,{n,len,lean,seed}){
 const at=t=>bez(A,c1,c2,B,t),dir=t=>{const m=1-t,v=[0,1].map(i=>3*m*m*(c1[i]-A[i])+6*m*t*(c2[i]-c1[i])+3*t*t*(B[i]-c2[i])),l=Math.hypot(v[0],v[1])||1;return[v[0]/l,v[1]/l]};
 let b0=A;const o=lean>=0?.26:-.1,i=.16-o;
 for(let k=0;k<n;k++){
  const t0=k/n,t1=(k+1)/n,b1=at(t1),tm=lerp(t0,t1,.5+lean*.3),m=at(tm),T=dir(tm),x=T[1],y=-T[0],r=len*(.7+.55*rnd(seed*7.3+k*3.1)),dx=x*r+T[0]*lean*r*.9,dy=y*r+T[1]*lean*r*.9;
  // 控制點先取能貼住原曲線的位置，再往外推
  const u=at(lerp(t0,tm,.5)),v=at(lerp(tm,t1,.5));
  p.quadraticCurveTo(2*u[0]-(b0[0]+m[0]-dx)/2+x*r*o,2*u[1]-(b0[1]+m[1]-dy)/2+y*r*o,m[0]+dx,m[1]+dy);
  p.quadraticCurveTo(2*v[0]-(b1[0]+m[0]-dx)/2+x*r*i,2*v[1]-(b1[1]+m[1]-dy)/2+y*r*i,b1[0],b1[1]);b0=b1;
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
// 繞著 (px,py) 轉 A；curl 讓離得越遠的點轉得越多，耳朵才會彎
const rot=(N,px,py,A,curl=0)=>N.map(([x,y,c,f])=>{const dx=x-px,dy=y-py,T=A+curl*Math.hypot(dx,dy)/50,u=Math.cos(T),v=Math.sin(T);return[px+dx*u-dy*v,py+dx*v+dy*u,c,f]});
const bez=(A,c1,c2,B,t)=>{const m=1-t;return[0,1].map(i=>m*m*m*A[i]+3*m*m*t*c1[i]+3*m*t*t*c2[i]+t*t*t*B[i])};
// 取輪廓上的點：第幾段.比例，例如 2.5 是第 2 個節點到第 3 個節點的中間
const on=(N,...T)=>T.map(t=>{const n=N.length,i=Math.floor(t);return bez(...seg(N,(i%n+n)%n),t-i)});

/* ---------- 品種 ---------- */
// coat：身體花紋 [顏色, 節點, 跟著哪個部位]；b=身體 f=前腿 h=後腿
// face：頭上的花紋 [顏色, 節點, 位置]；s=頭骨 m=口鼻 j=下巴
// skull：[閉嘴, 張嘴]；muz：[平靜, 皺鼻]，前 9 點是鼻樑到嘴唇前端，後 5 點是上唇
const LIST=[
{name:'豆花',voice:['m',1.04],kind:'柴犬',fur:'#ea8f38',light:'#fff3dc',dark:'#c7681f',inner:'#f3b8a0',iris:'#6d3512',
 chest:6,fluff:0,
 tail:{a:[-128,-92,-52,-8,40,86],len:19,w:[9,13,15,14,11,7],under:1},
 skull:[[[4,-45],[27,-43],[43,-33],[50,-17],[49,0],[36,9],[20,24],[10,37,0,F(3,9,.5,2)],[-28,29,0,F(3,10,.5,5)],[-46,1],[-41,-25],[-21,-42]],
        [[4,-45],[27,-43],[43,-33],[50,-17],[47,-2],[28,10],[8,27],[2,43,0,F(3,9,.5,2)],[-30,33,0,F(3,10,.5,5)],[-46,1],[-41,-25],[-21,-42]]],
 ear:{n:{p:[-24,-32],up:[[-27,-80,1],[-13,-63],[-3,-42],[-14,-26],[-36,-19],[-45,-40],[-41,-62]],back:[[-78,-46,1],[-56,-54],[-24,-48],[-8,-32],[-28,-17],[-48,-20],[-64,-30]],down:[[-68,-8,1],[-52,-32],[-26,-46],[-8,-36],[-22,-18],[-42,-11],[-56,-4]]},
      f:{p:[32,-36],up:[[36,-79,1],[46,-61],[48,-40],[34,-30],[14,-39],[22,-62]],back:[[2,-68,1],[24,-70],[43,-54],[42,-34],[16,-36],[6,-50]],down:[[70,-24,1],[54,-19],[38,-25],[25,-34],[24,-47],[50,-51]]}},
 eyes:{n:[7,-11,11,12.5],f:[37,-15,8,11.5]},
 muz:[[[8,8],[18,0],[31,-3],[44,-4],[53,-7],[62,-5],[66,4],[62,15],[52,20],[38,19.5],[24,18.5],[11,18]],
      [[8,6],[18,-3],[31,-6],[44,-7],[54,-12],[64,-9],[68,0],[63,10],[53,13],[39,9],[25,10],[10,16]]],
 jaw:[[4,17],[23,19],[41,20],[53,18],[59,20],[59,29],[48,36],[30,38],[8,37],[-12,30],[-12,17]],hinge:[-4,8],gape:.66,
 nose:[60,-4,10,9],
 coat:[['light',[[88,-150,1],[110,-70,1],[70,-10,1],[-64,-10,1],[-64,-54],[-34,-56,0,F(3,4,.4,1)],[0,-51,0,F(3,5,.4,2)],[32,-56,0,F(3,6,.4,3)],[46,-82,0,F(3,6,.4,4)],[47,-112]],'b'],
  ['light',[[16,-17,0,F(4,4,.3,1)],[72,-17,1],[72,8,1],[16,8,1]],'f'],['light',[[-90,-17,0,F(4,4,.3,2)],[-20,-17,1],[-20,8,1],[-90,8,1]],'h']],
 face:[['light',[[-60,50,1],[-52,8],[-34,4,0,F(3,5,-.4,3)],[-14,11],[4,12],[15,5],[24,-3],[60,-3,1],[60,60,1]],'s'],
  ['light',[[0,2,1],[22,1],[40,0],[56,0],[90,-4,1],[90,60,1],[0,60,1]],'m'],['light',[[-40,-20,1],[90,-20,1],[90,70,1],[-40,70,1]],'j']],spots:1},
{name:'鐵灰',voice:['m',1.14],kind:'雪納瑞',fur:'#7d8b9b',light:'#e9edf1',dark:'#55616f',inner:'',iris:'#4b2f1b',earFur:'dark',shade:'rgba(38,28,84,.2)',
 chest:0,fluff:0,boot:5,hx:-6,hy:-9,
 sleek:1,
 tail:{a:[-112,-96,-84],len:10,w:[8,9.5,9],end:6,br:1.5,down:[168,146,124]},
 torso:(ch,fl,hk)=>[[24,-138],[50,-120],[60,-98],[65,-74],[55,-50],[34,-37,0,F(3,7,.3,3)],[4,-37,0,F(3,8,.3,4)],[-26,-42,0,F(2,6,.3,5)],[-50,-49],[-72,-62],[-81,-84],[-72,-105,0,F(3,hk*8,-.95,5)],[-44,-112,0,F(3,hk*10,-.95,6)],[-12,-115,0,F(2,hk*11,-.95,7)],[8,-123,0,F(1,hk*11,-.9,8)]],
 fore:bt=>[[14,-92],[42,-98],[56,-78],[54,-56],[52,-40,0,F(2,bt*.8,.3,1)],[56,-20],[65,-13],[66,-5],[60,0],[48,1],[32,1],[22,-2],[20,-12,0,F(2,bt,.3,2)],[22,-34,0,F(1,bt*.8,.3,3)],[22,-47],[14,-57],[8,-74]],
 hind:(bt,fl)=>[[-44,-100],[-28,-82],[-30,-62],[-43,-46],[-49,-28,0,F(1,bt*.7,.3,1)],[-45,-16],[-34,-11],[-32,-4],[-38,0],[-50,1],[-68,1],[-80,-3],[-82,-14,0,F(2,bt,.3,3)],[-86,-35,0,F(1,bt*.6,.3,4)],[-83,-49],[-84,-66],[-82,-85],[-68,-103]],
 skull:[[[2,-43],[26,-43],[42,-36],[48,-20],[47,-2],[36,9],[20,24],[8,33],[-26,27],[-41,6],[-41,-20],[-24,-40]],
        [[2,-43],[26,-43],[42,-36],[48,-20],[46,-3],[28,10],[8,27],[2,38],[-28,31],[-41,6],[-41,-20],[-24,-40]]],
 ear:{over:1,fold:1,n:{p:[-24,-34],up:[[9,-37,1],[-6,-41],[-14,-33],[-36,-24],[-42,-42],[-35,-66,1],[-14,-64]],back:[[-14,-38,1],[-22,-42],[-20,-32],[-39,-21],[-52,-36],[-58,-62,1],[-36,-63]],down:[[3,-13,1],[-11,-25],[-14,-33],[-36,-23],[-45,-36],[-45,-55,1],[-23,-56]]},
      f:{p:[36,-38],up:[[64,-38,1],[52,-42],[48,-32],[26,-40],[26,-54],[33,-68,1],[52,-63]],back:[[40,-46,1],[36,-50],[46,-34],[22,-40],[14,-52],[14,-70,1],[34,-68]],down:[[66,-8,1],[56,-22],[48,-30],[28,-42],[30,-52],[40,-58,1],[56,-48]]}},
 eyes:{n:[7,-10,10.5,12],f:[36,-15,8,11]},
 muz:[[[8,6],[18,-5],[31,-8],[45,-8],[54,-11],[63,-9],[67,1],[65,16],[54,21],[39,21],[24,20],[10,18]],
      [[8,4],[18,-7],[31,-10],[45,-10],[55,-15],[65,-12],[69,-3],[66,10],[54,13],[39,10],[25,11],[9,16]]],
 jaw:[[4,17],[23,19],[41,20],[53,18],[60,20],[63,30,0,F(2,8,.35,4)],[54,45,0,F(3,14,.3,5)],[31,49,0,F(3,12,.3,6)],[9,36,0,F(1,4,.3,7)],[0,28],[-10,24],[-12,17]],hinge:[-4,8],gape:.62,
 nose:[62,-7,10.5,9.5],
 coat:[['light',[[16,-46,0,F(3,5,.3,1)],[72,-46,1],[72,8,1],[10,8,1]],'f'],['light',[[-100,-48,0,F(4,5,.3,2)],[-14,-48,1],[-14,8,1],[-100,8,1]],'h'],['light',[[-60,-50],[-28,-54,0,F(3,5,.3,3)],[4,-50,0,F(3,5,.3,4)],[36,-50],[40,-20,1],[-60,-20,1]],'b'],['light',[[62,-104],[90,-100,1],[90,-40,1],[54,-46],[50,-66,0,F(2,5,.3,5)],[56,-88]],'b']],
 face:[['light',[[-20,50,1],[-12,30],[4,16],[14,4],[24,-6],[60,-8,1],[60,60,1]],'s'],['light',[[-10,-30,1],[90,-30,1],[90,60,1],[-10,60,1]],'m'],['light',[[-40,-20,1],[90,-20,1],[90,90,1],[-40,90,1]],'j']],
 // 鬍子：上唇的往前往下蓋住嘴，跟著皺鼻往上掀
 snout({g,p,line,fill,within,rim,C,SH,HI,lw,LN,tooth,up,tv}){
  const k=p.sn,o=p.open,q=shape([[13,4],[28,1],[45,2],[57,5-k*3],[70,8-k*6,0,F(2,6,.5,2)],[72,20-k*15,0,F(3,9-k*3,.5,3)],[50,26-k*16,0,F(3,9-k*3,.5,4)],[25,26-k*12,0,F(2,8-k*2,.5,5)],[8,21-k*3]]);
  line(q,lw*.75);if(tv>.03)for(const [u,w,h] of [[.97,8,12],[.73,11,20]]){const P=up(u);tooth([P[0],P[1]-1],w,h*tv,-1)}
  fill(q,C.light);within(q,()=>{rim(q,2,-7+k*2,SH);rim(q,-1,3,HI)});
  for(const [x,y] of [[30,9],[43,8],[56,10]])ink(g,[[x,y-k*4],[x-1,y+7-k*7],[x+2,y+13-k*10]],lw*.5,LN,0,0);
 },
 // 濃眉：一撮往前披的長毛，生氣時內側往下壓
 top({g,p,line,fill,within,rim,C,SH,HI,LN,lw}){
  if(p.eye==='dizzy')return;
  for(const [[cx,cy,rx,ry],s] of [[this.eyes.f,-1],[this.eyes.n,1]]){
   const A=(p.br>0?lerp(-.2,.4,p.br):-.2+p.br*.45)*s,up=p.br>0?-p.br*(s>0?1.5:3.5):-1.5,q=shape(rot([[-1.55,-1.35,1],[-.75,-2.0],[.35,-2.25],[1.3,-1.8],[1.7,-.85,0,F(2,s>0?5:3,.5*s,2)],[.75,-1.0,0,F(2,s>0?4.5:3,.5*s,3)],[-.4,-1.12]].map(n=>[cx+s*n[0]*rx,cy+n[1]*ry+up-(p.eye==='happy'?1:0),n[2],n[3]]),cx,cy-ry*1.4,A));
   line(q,lw*.65);fill(q,C.light);within(q,()=>{rim(q,2,-4,SH);rim(q,-1,2.4,HI)});
  }
 }},
{name:'黑糖',voice:['l'],kind:'台灣黑狗',fur:'#4a3c37',light:'#d0904f',tan:'#d0904f',dark:'#2f2521',inner:'#c98f78',iris:'#b46a18',line:'#1c110d',napc:'#75615a',shade:'rgba(18,6,30,.34)',glow:.4,
 chest:0,fluff:0,leg:1.2,size:.95,hx:-3,hy:-3,hs:.96,noridge:1,
 blush:.16,bridge:.5,happy:'#ffdfae',
 tail:{a:[-146,-122,-100,-78,-58,-40],len:17,w:[8,9.5,9.5,8.5,7,5],br:1.6},
 torso:(ch,fl,hk)=>[[26,-132],[52,-116],[62,-95],[65,-73],[53,-57],[30,-50],[2,-57],[-26,-69],[-50,-70],[-72,-72],[-83,-88],[-73,-104,0,F(3,hk*10,-.95,5)],[-44,-110,0,F(3,hk*12,-.95,6)],[-12,-110,0,F(2,hk*13,-.95,7)],[8,-118,0,F(1,hk*12,-.9,8)]],
 fore:bt=>[[14,-90],[40,-97],[54,-78],[50,-58],[45,-40],[44,-19],[53,-14],[60,-7],[57,-1],[48,1],[34,1],[27,-3],[28,-12],[29,-24],[26,-44],[17,-58],[9,-74]],
 hind:(bt,fl)=>[[-44,-100],[-28,-86],[-31,-68],[-49,-50],[-59,-34],[-56,-18],[-46,-14],[-38,-7],[-40,-1],[-50,1],[-66,1],[-75,-4],[-77,-16],[-88,-35],[-79,-50],[-85,-68],[-87,-87],[-73,-102]],
 marks:[[[[-41,-93],[-29,-82],[-32,-68],[-46,-53]],.95,.5],[[[20,-88],[9,-76],[15,-62],[25,-50]],.95,.6],[[[56,-74],[52,-62],[47,-50]],.8,.4]],
 skull:[[[4,-42],[25,-41],[40,-32],[46,-17],[45,-1],[34,8],[19,22],[8,31,0,F(2,5,.5,2)],[-24,23,0,F(2,6,.5,5)],[-37,0],[-36,-22],[-19,-39]],
        [[4,-42],[25,-41],[40,-32],[46,-17],[44,-3],[26,9],[7,25],[1,36,0,F(2,5,.5,2)],[-26,26,0,F(2,6,.5,5)],[-37,0],[-36,-22],[-19,-39]]],
 ear:{n:{p:[-22,-32],up:[[-32,-94,1],[-12,-70],[-1,-43],[-13,-26],[-33,-19],[-44,-44],[-43,-72]],back:[[-86,-50,1],[-58,-59],[-24,-48],[-8,-32],[-27,-17],[-48,-20],[-68,-32]],down:[[-74,-2,1],[-54,-30],[-26,-45],[-8,-35],[-22,-18],[-43,-9],[-60,0]]},
      f:{p:[30,-35],up:[[40,-91,1],[48,-68],[48,-42],[33,-29],[13,-38],[22,-66]],back:[[-6,-73,1],[22,-75],[42,-56],[41,-34],[15,-36],[4,-52]],down:[[73,-16,1],[54,-15],[38,-25],[25,-34],[24,-47],[51,-48]]}},
 eyes:{n:[6,-10,10.5,11.5],f:[34,-13,7.5,10.5]},
 muz:[[[8,7],[18,0],[32,-3],[48,-4],[59,-7],[69,-5],[73,3],[69,12],[58,17],[41,17],[25,17],[10,17]],
      [[8,5],[18,-3],[32,-6],[48,-7],[60,-12],[71,-9],[75,-1],[70,8],[59,10],[42,7],[26,9],[9,15]]],
 jaw:[[4,16],[24,18],[44,18],[59,16],[65,18],[65,26],[53,33],[32,35],[8,35],[-12,28],[-12,16]],hinge:[-4,7],gape:.66,
 nose:[67,-4,9.5,8.5],
 coat:[['tan',[[62,-106],[90,-100,1],[90,-50,1],[56,-56],[54,-70,0,F(2,5,.3,2)],[57,-90,0,F(2,5,.3,1)]],'b'],['tan',[[14,-32,0,F(3,5,.3,1)],[70,-32,1],[70,8,1],[14,8,1]],'f'],['tan',[[-60,-40],[-40,-50],[-20,-40,1],[-20,8,1],[-100,8,1],[-100,-16,1],[-76,-18,0,F(2,4,.3,2)]],'h']],
 face:[['tan',[[-34,60,1],[-22,22],[-8,10,0,F(2,5,-.4,3)],[6,10],[16,6],[26,0],[60,0,1],[60,60,1]],'s'],
  ['tan',[[0,8,1],[22,5],[42,4],[58,4],[90,2,1],[90,60,1],[0,60,1]],'m'],['tan',[[-40,-20,1],[90,-20,1],[90,70,1],[-40,70,1]],'j']],spots:'tan'},
{name:'饅頭',voice:['l',1.12],kind:'薩摩耶',fur:'#fbf6ea',light:'#fffdf6',dark:'#d9cfe0',inner:'#f0b9b4',iris:'#3a2416',line:'#8d80a6',napc:'#cfc4dc',shade:'rgba(92,84,176,.2)',glow:.6,flush:.16,smile:.9,noridge:1,
 chest:12,fluff:10,boot:4,hy:-2,
 tail:{a:[-132,-96,-46,4,56,112],len:20,w:[11,17,20,20,17,11],fur:8,end:4,at:[-78,-100],over:1,br:2},
 torso:(ch,fl,hk)=>[[24,-138],[60,-122,0,F(1,10,.7,1)],[76,-99,0,F(2,ch,.75,2)],[82,-69,0,F(2,ch,.75,3)],[66,-43,0,F(2,11,.75,4)],[34,-32,0,F(2,10,.75,5)],[0,-32,0,F(2,10,.75,6)],[-34,-38,0,F(1,9,.75,7)],[-60,-44],[-86,-58,0,F(1,10,-.7,8)],[-96,-83,0,F(1,10,-.7,9)],[-84,-107,0,F(2,7+hk*8,-.8,5)],[-48,-117,0,F(2,7+hk*9,-.8,6)],[-12,-119,0,F(2,7+hk*9,-.8,7)],[8,-126,0,F(1,7+hk*8,-.8,8)]],
 fore:bt=>[[10,-92],[46,-100],[64,-78],[62,-54],[56,-37,0,F(1,bt,.7,1)],[55,-19],[63,-15],[70,-8],[67,-1],[57,1],[36,1],[26,-3],[24,-12],[23,-26,0,F(2,bt*1.5,-.7,3)],[20,-46],[10,-58],[4,-74]],
 hind:(bt,fl)=>[[-44,-102],[-24,-82],[-27,-58],[-43,-42],[-50,-30],[-47,-18],[-37,-15],[-29,-8],[-31,-1],[-43,1],[-66,1],[-78,-4],[-82,-16],[-90,-32,0,F(1,8,-.7,5)],[-92,-50,0,F(1,10,-.7,6)],[-100,-69,0,F(1,10,-.7,7)],[-98,-87],[-78,-104]],
 marks:[[[[-40,-86],[-26,-76],[-29,-60],[-42,-45]],.8,.4],[[[20,-84],[8,-70],[13,-54],[21,-42]],.8,.4]],nap:[[-68,-74],[-58,-66],[-16,-72],[-6,-64],[36,-78],[46,-70],[60,-86]],
 skull:[[[4,-46],[28,-45],[45,-35],[54,-16],[52,3],[38,10],[20,25],[12,40,0,F(2,13,.6,2)],[-30,35,0,F(2,15,.25,5)],[-53,4,0,F(2,12,-.45,6)],[-48,-26],[-24,-44]],
        [[4,-46],[28,-45],[45,-35],[54,-16],[50,1],[30,10],[9,28],[4,45,0,F(2,13,.6,2)],[-32,39,0,F(2,15,.25,5)],[-53,4,0,F(2,12,-.45,6)],[-48,-26],[-24,-44]]],seam:[7,10],
 ear:{n:{p:[-28,-36],up:[[-36,-71],[-20,-62],[-8,-44],[-18,-30],[-40,-24],[-51,-42],[-49,-61]],back:[[-79,-52],[-62,-61],[-32,-53],[-16,-37],[-34,-21],[-55,-25],[-73,-36]],down:[[-74,-14],[-58,-36],[-34,-48],[-16,-38],[-28,-22],[-46,-14],[-63,-7]]},
      f:{p:[34,-38],up:[[42,-70],[53,-58],[54,-42],[38,-32],[20,-41],[28,-61]],back:[[8,-67],[28,-69],[46,-56],[46,-38],[22,-38],[10,-53]],down:[[68,-24],[52,-21],[38,-28],[28,-36],[30,-50],[53,-49]]}},
 eyes:{n:[6,-10,9.5,10.5],f:[34,-13,7,9.5]},
 muz:[[[8,8],[18,0],[30,-3],[42,-4],[51,-7],[60,-5],[64,4],[60,15],[50,20],[37,20],[24,19],[11,18]],
      [[8,6],[18,-3],[30,-6],[42,-7],[52,-12],[62,-9],[66,0],[61,10],[51,13],[38,9],[25,10],[10,16]]],
 jaw:[[4,17],[23,19],[40,20],[51,18],[57,20],[57,29],[46,37],[28,39,0,F(2,6,.7,2)],[8,39],[-12,30],[-12,17]],hinge:[-4,8],gape:.66,
 nose:[58,-4,10,9],coat:[],face:[],spots:0},
{name:'花捲',voice:['m',.94],kind:'米格魯',fur:'#a9673c',light:'#fff8ec',dark:'#7f4526',inner:'',iris:'#6b3c18',earFur:'#8f5130',noridge:1,sleek:1,
 chest:0,fluff:0,
 tail:{a:[-122,-106,-92,-80,-70],len:18,w:[8,10,9.5,9,8],tip:3,c:'#4b3a33',br:1.6},
 torso:(ch,fl,hk)=>[[26,-132],[56,-115],[66,-93],[70,-71],[58,-50],[34,-42],[2,-46],[-30,-54],[-56,-52],[-79,-62],[-87,-84],[-76,-102,0,F(3,hk*8,-.95,5)],[-45,-108,0,F(3,hk*10,-.95,6)],[-13,-109,0,F(2,hk*11,-.95,7)],[8,-117,0,F(1,hk*11,-.9,8)]],
 skull:[[[2,-47],[26,-45],[42,-35],[49,-17],[48,0],[36,9],[20,23],[10,33],[-26,27],[-41,3],[-39,-22],[-22,-42]],
        [[2,-47],[26,-45],[42,-35],[49,-17],[47,-2],[28,10],[8,27],[2,38],[-28,31],[-41,3],[-39,-22],[-22,-42]]],
 ear:{over:1,hang:1,n:{p:[-24,-34],up:[[-34,42],[-51,30],[-56,2],[-47,-26],[-28,-41],[-13,-29],[-12,2],[-18,30]],back:[[-70,20],[-79,0],[-69,-20],[-49,-35],[-28,-43],[-12,-31],[-24,-6],[-48,18]],down:[[-26,48],[-45,38],[-52,8],[-44,-24],[-26,-38],[-11,-28],[-7,6],[-10,36]]},
      f:{p:[40,-36],up:[[56,2],[47,-8],[43,-22],[36,-36],[48,-41],[58,-28],[61,-12]],back:[[52,-4],[45,-10],[41,-22],[34,-36],[45,-42],[54,-30],[57,-16]],down:[[58,10],[48,-2],[44,-20],[36,-36],[48,-41],[59,-27],[63,-6]]}},
 eyes:{n:[7,-10,11.5,13],f:[37,-14,8.5,12]},
 muz:[[[8,7],[18,-1],[31,-4],[44,-5],[53,-8],[62,-6],[66,4],[63,17],[52,23],[38,22],[24,20],[11,18]],
      [[8,5],[18,-4],[31,-7],[44,-8],[54,-13],[64,-10],[68,0],[64,12],[53,15],[39,10],[25,11],[10,16]]],
 jaw:[[4,17],[23,20],[41,21],[53,19],[59,21],[59,30],[48,37],[30,39],[8,38],[-12,30],[-12,17]],hinge:[-4,8],gape:.66,
 nose:[60,-5,10.5,9.5],
 coat:[['#4b3a33',[[-110,-140,1],[34,-160,1],[30,-116],[22,-88,0,F(3,5,.4,1)],[-8,-76,0,F(3,5,.4,2)],[-46,-74,0,F(3,5,.4,3)],[-74,-88],[-110,-92,1]],'b'],
  ['light',[[88,-150,1],[110,-70,1],[70,-10,1],[-64,-10,1],[-64,-50],[-34,-62,0,F(3,3,.4,1)],[0,-58,0,F(3,3,.4,2)],[28,-64,0,F(3,4,.4,3)],[42,-90,0,F(2,4,.4,4)],[46,-114]],'b'],
  ['light',[[-10,-62,0,F(4,4,.3,1)],[80,-66,1],[80,8,1],[-10,8,1]],'f'],['light',[[-110,-42,0,F(4,4,.3,2)],[-10,-46,1],[-10,8,1],[-110,8,1]],'h']],
 face:[['light',[[-8,60,1],[-2,26],[8,14],[17,4],[20,-10],[19,-28],[15,-50,1],[27,-50,1],[27,-28],[28,-12],[36,-2],[60,-2,1],[60,60,1]],'s'],['light',[[-10,-30,1],[90,-30,1],[90,60,1],[-10,60,1]],'m'],['light',[[-40,-20,1],[90,-20,1],[90,70,1],[-40,70,1]],'j']]},
{name:'芋頭',voice:['s',.82],kind:'法國鬥牛犬',fur:'#a391bd',light:'#e9e0f3',dark:'#7a6796',inner:'#e9b3c4',iris:'#59391f',shade:'rgba(58,20,92,.2)',noridge:1,sleek:1,
 chest:0,fluff:0,leg:.76,hx:0,hy:6,hs:1.12,bulk:.08,crop:[7,-19,176],
 tail:{a:[-156,-128],len:9,w:[9,8.5],end:5.5,br:0,at:[-70,-92],down:[172,140]},
 torso:(ch,fl,hk)=>[[26,-132],[64,-117],[80,-93],[83,-66],[67,-45],[36,-35],[2,-37],[-28,-45],[-50,-45],[-71,-57],[-80,-79],[-71,-99,0,F(3,hk*6,-.95,5)],[-42,-107,0,F(3,hk*8,-.95,6)],[-12,-111,0,F(2,hk*9,-.95,7)],[8,-121,0,F(1,hk*9,-.9,8)]],
 fore:bt=>[[12,-88],[52,-96],[71,-76],[67,-52],[59,-37],[58,-20],[68,-14],[75,-7],[71,-1],[59,1],[38,1],[28,-3],[28,-12],[29,-24],[23,-40],[11,-54],[4,-72]],
 hind:(bt,fl)=>[[-40,-96],[-22,-78],[-25,-56],[-41,-42],[-48,-30],[-45,-18],[-35,-14],[-27,-7],[-29,-1],[-41,1],[-60,1],[-70,-4],[-73,-16],[-81,-31],[-76,-44],[-83,-60],[-81,-80],[-64,-98]],
 marks:[[[[-38,-90],[-24,-77],[-27,-58],[-41,-44]],.95,.5],[[[18,-84],[6,-70],[12,-52],[22,-40]],.95,.6],[[[70,-68],[66,-54],[59,-42]],.8,.4]],
 skull:[[[2,-38],[26,-38],[45,-30],[55,-12],[56,8],[46,18],[24,27],[10,38],[-30,33],[-46,10],[-45,-16],[-26,-36]],
        [[2,-38],[26,-38],[45,-30],[55,-12],[54,6],[32,14],[8,29],[2,43],[-32,37],[-46,10],[-45,-16],[-26,-36]]],
 ear:{edge:1,n:{p:[-26,-30],up:[[-40,-84],[-22,-82],[-8,-60],[-4,-38],[-20,-24],[-44,-20],[-53,-46],[-52,-70]],back:[[-86,-46],[-74,-60],[-46,-58],[-20,-46],[-10,-30],[-28,-14],[-54,-18],[-76,-30]],down:[[-76,-4],[-68,-22],[-46,-40],[-22,-44],[-10,-34],[-24,-14],[-46,-4],[-64,4]]},
      f:{p:[36,-32],up:[[52,-83],[62,-69],[62,-46],[48,-25],[19,-33],[23,-58],[37,-79]],back:[[8,-74],[28,-74],[48,-58],[50,-32],[20,-34],[8,-48],[2,-62]],down:[[82,-14],[70,-8],[52,-14],[38,-24],[24,-38],[46,-48],[70,-34]]}},
 eyes:{n:[4,-12,11.5,12],f:[39,-17,8.5,11]},
 muz:[[[6,9],[15,3],[26,0],[36,-1],[45,-2],[54,1],[59,8],[57,16],[49,19],[36,29],[19,31],[5,23]],
      [[6,7],[15,0],[26,-3],[36,-4],[46,-6],[56,-2],[61,5],[58,12],[50,13],[37,19],[20,22],[5,20]]],
 jaw:[[2,20],[20,25],[37,26],[51,20],[59,17],[62,26],[54,36],[36,41],[10,40],[-12,33],[-14,18]],hinge:[-6,8],gape:.56,
 nose:[50,2.5,10,8],
 coat:[['light',[[60,-120],[110,-110,1],[110,-30,1],[50,-34],[48,-60],[56,-92]],'b'],['light',[[10,-14,0,F(3,3,.3,1)],[90,-14,1],[90,8,1],[10,8,1]],'f'],['light',[[-90,-14,0,F(3,3,.3,2)],[-10,-14,1],[-10,8,1],[-90,8,1]],'h']],
 face:[['light',[[14,60,1],[8,34],[2,24],[6,12],[18,2],[32,-3],[60,-4,1],[60,60,1]],'s'],['light',[[-10,-30,1],[90,-30,1],[90,60,1],[-10,60,1]],'m'],['light',[[20,-20,1],[90,-20,1],[90,70,1],[34,70,1],[30,40],[22,26]],'j']],
 // 額頭的皺褶，下排犬齒平常就露在外面
 snout({p,tooth,lo}){if(p.open<.12&&p.sn<.3&&p.eye!=='happy'){const P=lo(.5);tooth([P[0],P[1]+6.5],7.5,-14,1)}},
 top({g,p,lw,LN}){if(p.eye==='dizzy')return;const b=p.br>0?p.br*2:0;g.globalAlpha=1-.55*Math.max(0,p.br);for(const [P,w] of [[[[2,-31+b],[12,-33+b],[20,-28+b],[24,-20+b]],.7],[[[46,-32+b],[38,-32+b],[31,-27+b],[28,-20+b]],.6],[[[20,-37],[27,-35],[34,-37]],.5]])ink(g,P,lw*w,LN,0,0);g.globalAlpha=1}}
];

/* ---------- 預設的身體（柴犬），其他品種可以整組換掉 ---------- */
const BODY={
 torso:(ch,fl,hk)=>[[28,-130],[58,-114],[68,-92,0,F(3,ch,.4,1)],[72,-68,0,F(3,ch,.4,2)],[58,-48],[34,-37,0,F(4,fl*.7,.4,3)],[2,-41,0,F(3,fl*.7,.4,4)],[-30,-49],[-56,-48],[-80,-60],[-89,-82],[-77,-100,0,F(3,fl*.45+hk*9,-.95,5)],[-46,-108,0,F(3,fl*.45+hk*12,-.95,6)],[-14,-109,0,F(2,fl*.45+hk*13,-.95,7)],[8,-117,0,F(1,hk*12,-.9,8)]],
 fore:bt=>[[14,-90],[44,-97],[58,-77],[55,-55],[49,-37],[48,-20],[57,-15],[64,-8],[61,-1],[52,1],[36,1],[28,-3],[28,-10,0,F(1,bt,.3,1)],[29,-22,0,F(2,bt,.3,2)],[26,-41],[16,-54],[8,-72]],
 marks:[[[[-42,-92],[-31,-79],[-35,-61],[-49,-45]],.95,.5],[[[22,-86],[10,-72],[17,-54],[26,-42]],.95,.6],[[[59,-70],[55,-56],[50,-42]],.8,.4]],
 nap:[[-62,-86],[-54,-80],[36,-78],[43,-72]],
 hind:(bt,fl)=>[[-46,-99],[-30,-81],[-34,-60],[-50,-43],[-57,-30],[-54,-18],[-44,-15],[-36,-8],[-38,-1],[-48,1],[-66,1],[-75,-4],[-78,-16,0,F(1,bt,.3,3)],[-88,-31],[-83,-44,0,F(2,fl*.8,.3,4)],[-92,-63,0,F(2,fl*.8,.3,5)],[-91,-82],[-74,-101]]
};

/* ---------- 姿勢 ---------- */
// a 怒氣、open 張嘴、sn 皺鼻、br 眉（1 兇 -1 哀）、smile 嘴角、ear 後貼、droop 垂下、earV/wag/tag 彈簧
const REST={a:0,open:0,sn:0,br:0,smile:0,lid:0,look:[0,0],eye:'',ear:0,droop:0,earV:0,wag:0,tuck:0,lift:0,lean:0,crouch:0,hr:0,hx:0,hy:0,hs:1,bulk:0,bristle:0,tongue:0,tag:0,heat:0,t:0,feet:[[0,0],[0,0],[0,0],[0,0]]};
// 不會動的姿勢：大頭貼、戰報圖用
function still(a=0,mood='',t=1){
 const p={...REST,a,t};
 if(mood==='lose')return Object.assign(p,{br:-1,smile:-1,eye:'wet',droop:1,tuck:1,crouch:12,hr:.2,hy:14,hx:-2});
 if(mood==='win')return Object.assign(p,{eye:'happy',open:.5,smile:1,tongue:1,hr:-.12,hy:-4,lean:-2,wag:.2});
 if(mood==='ko')return Object.assign(p,{eye:'dizzy',open:.7,tongue:1,ear:.4,droop:.5,feet:[[14,-14],[26,-20],[-16,-12],[-6,-20]]});
 return Object.assign(p,{open:ss(a,.2,.95),sn:ss(a,.08,.5),br:ss(a,.05,.6),ear:ss(a,.2,.9),lean:a*9,crouch:a*5,hr:-ss(a,.3,1)*.2,hx:a*5,hs:1+a*.06,bulk:a*.14,bristle:ss(a,.15,.9),feet:[[a*7,0],[a*8,0],[-a*6,0],[-a*4,0]]});
}

/* ---------- 動作 ---------- */
// 彈簧：K 拉力、C 阻力。每一幀餵目標值和額外的推力，回傳現在的位置
const spring=(K,C)=>{let x=0,v=0;return(to,dt,kick=0)=>{v+=kick;const n=Math.ceil(dt/.008)||1,h=dt/n;for(let i=0;i<n;i++){v+=((to-x)*K-v*C)*h;x+=v*h}return x}};
const NUM=Object.keys(REST).filter(k=>typeof REST[k]==='number'&&!['a','t','heat'].includes(k));
// 一隻狗的動作狀態。step() 每一幀吃進音量和心情，吐出姿勢
// 音量突然升高就是叫了一聲：縮一下 → 往前撲（前腳離地、抬頭、張嘴）→ 落地壓扁 → 彈回來
function actor(seed=0){
 let t=seed*7.1,lv=0,low=0,rage=0,k=0,at=9,since=9,long=false,told=true,open=0,hop=9,mw=0,md='',blink=9,nBlink=1.2,duck=0,nEar=2.5,nLook=2,gaze=[0,0,0],eyes=[0,0,0],prev=null;
 const ear=spring(190,9),tail=spring(80,6),tag=spring(120,4.5),sq=spring(520,17);
 const bark=(s=1,from=0)=>{k=s;at=from;since=0;told=false;long=from>0};
 // d 品種、base 最低怒氣（對峙時互瞪）、quiet 減少動態
 function step(dt,v,mood='',{d=LIST[0],base=0,quiet=false}={}){
  t+=dt;at+=dt;since+=dt;hop+=dt;blink+=dt;
  const to=(x,y,r)=>x+(y-x)*(1-Math.exp(-dt*r)),s=cl(.3+v*.8),m=quiet?.3:1,live=!mood;
  lv=to(lv,v,28);
  // 聽音量：比剛才的低點高出一截就是新的一聲；一直沒停就隔一陣子補一聲長音
  if(since<.17){low=Math.max(low,v);if(at<.07)k=Math.max(k,s)}
  else if(live&&v>.16&&v-low>.11){bark(s);low=v;rage=cl(rage+.04+v*.08)}
  else{low=v<low?v:to(low,v,3);if(live&&v>.24&&since>lerp(.8,.6,v))bark(s*.7,.05)}
  // 怒氣：慢慢累積、慢慢消
  const goal=live?Math.max(base,cl(lv*1.3-.04)):0;rage=to(rage,goal,goal>rage?1.2:live?.55:3);
  const e=(a,b,c,z)=>ss(at,a,b)*(1-ss(at,c,z)),q=k*m,pre=e(0,.035,.045,.09)*q,go=e(.045,.1,.15,.35)*q,hit=e(.29,.34,.35,.5)*q,r=rage;
  // 嘴巴快開慢合，每一聲之前先閉起來
  const want=Math.max(e(.045,.085,.16,.44)*(.45+.55*k),since>.1?ss(lv,.14,.85)*.7:0)*(at<.05?.1:1);
  open=to(open,want,want>open?75:at<.05?60:16);
  const calm=(1-ss(r,.1,.5))*(1-mw),ph=t*(2.3+r*9);
  const p={...REST,t,a:r,open,sn:cl(ss(r,.08,.5)+go*.35),br:cl(ss(r,.05,.6)+go*.2),ear:cl(ss(r,.2,.9)+go*.25),bristle:ss(r,.15,.9),bulk:r*.14+go*.05,
   lean:r*9+go*25-pre*12,crouch:r*5+pre*13+hit*11,lift:go*21,hr:-ss(r,.3,1)*.05-go*.27+pre*.1+hit*.05,hx:r*5+go*9-pre*7,hy:pre*5-go*7+Math.sin(ph-.8)*(.9+r*.8)*m,hs:1+r*.06+go*.05,
   feet:[[r*7+go*16,-go*30],[r*8+go*23,-go*39],[-r*6-go*4,0],[-r*4-go*4,0]]};
  let dy=0,squash=go*.06-pre*.08-hit*.11+Math.sin(ph)*(.011+r*.007)*m,pop=0,flick=0,wag=Math.sin(t*(5+r*22))*lerp(.13,.035,r)*m;
  // 平常：眨眼、東看西看、耳朵抖一下
  if(t>nBlink){nBlink=t+1.6+Math.random()*3.6;if(calm>.3)blink=0}
  if(t>nLook){nLook=t+1.4+Math.random()*3.4;gaze=Math.random()<.4?[0,0,0]:[(Math.random()-.55)*4,(Math.random()-.4)*2,(Math.random()-.5)*.16*m]}
  if(t>nEar){nEar=t+2.5+Math.random()*5;if(calm>.5&&!quiet)flick=(Math.random()<.5?-1:1)*(5+Math.random()*4)}
  eyes=eyes.map((n,i)=>to(n,gaze[i],i<2?24:5));p.look=[eyes[0]*calm,eyes[1]*calm];p.hr+=eyes[2]*calm;
  p.lid=Math.max(blink<.06?blink/.06:blink<.17?1-(blink-.06)/.11:0,pre*.6);
  if(r>.55)p.hr+=Math.sin(t*41)*(r-.55)*.03*m;
  // 被對面吼到：瞇眼、往後仰，自己正在叫的話就不理
  duck*=Math.exp(-dt*9);{const u=duck*(1-cl(go*2+pre*2));p.lid=Math.max(p.lid,cl(u*1.3));p.lean-=u*13;p.hx-=u*6;p.hr-=u*.09;p.ear=cl(p.ear+u*.5);p.crouch+=u*5}
  // 換狗時跳一下
  if(hop<.42&&!quiet){const a=hop>.05&&hop<.37?Math.sin(Math.PI*(hop-.05)/.32):0;dy-=a*36;squash+=hop<.05?-.08:a*.05;if(hop>=.37&&hop-dt<.37)pop=-2.6;p.feet=[[4,3],[7,2],[-6,3],[-3,2]].map(f=>f.map(n=>n*a));p.hr-=a*.08}
  // 贏、輸、吠倒：從現在的姿勢慢慢變過去
  if(mood)md=mood;mw=to(mw,mood?1:0,mood==='ko'?40:mood?9:7);
  if(mw>.01){
   const M=still(0,md,t);for(const f of NUM)if(f!=='lid')p[f]=lerp(p[f],M[f],mw);p.feet=p.feet.map((f,i)=>f.map((n,j)=>lerp(n,M.feet[i][j],mw)));if(mw>.5)p.eye=M.eye;
   if(md==='win'){const j=Math.abs(Math.sin(t*6.3))*m;dy-=j*24*mw;squash-=Math.pow(1-j,5)*.09*mw*m;p.open+=Math.sin(t*15)*.09*mw;p.hr+=Math.sin(t*6.3)*.05*mw*m;wag=lerp(wag,Math.sin(t*17)*.5*(quiet?.4:1),mw)}
   if(md==='lose'){const sob=Math.pow(Math.max(0,Math.sin(t*3.1)),8);p.hy-=sob*4*mw*m;p.hx+=Math.sin(t*37)*.5*mw*m;p.look=[-.6*mw,1.6*mw];squash+=sob*.02*m;wag*=1-mw}
   if(md==='ko'){p.feet=p.feet.map((f,i)=>[f[0]+Math.sin(t*21+i*1.9)*6*m,f[1]+Math.cos(t*19+i*2.3)*5*m]);p.hr+=Math.sin(t*13)*.16*m}
  }
  // 耳朵、尾巴、吊牌：頭一動就慢半拍跟上；垂耳會被甩開
  const H=[p.lean*1.15+p.hx,(p.crouch-p.lift)*1.1+p.hy+dy,p.hr],V=prev&&dt?H.map((n,i)=>cl((n-prev[i])/dt,i<2?-900:-9,i<2?900:9)):[0,0,0],hang=d.ear.hang;prev=H;
  p.earV=cl(ear((cl((hang?V[0]*.0022+Math.max(0,V[1])*.003:-V[0]*.0006)-V[2]*.05,-1.2,1.2)-(hang?p.hr*.7:0))*m,dt,flick),-1.2,1.2);
  p.wag=wag+cl(tail(cl(-(V[0]+V[1])*.0007,-.6,.6)*m,dt),-.6,.6);p.tag=cl(tag(cl(-V[0]*.0016+V[1]*.0006,-.9,.9)*m,dt),-1.1,1.1);
  p.sq=cl(sq(squash,dt,pop),-.2,.2);p.dy=dy;p.long=long;
  // 事件：嘴巴張開的那一刻、前腳落地的那一刻
  p.bark=0;if(!told&&at>=.055){told=true;p.bark=k}p.land=live&&at>=.31&&at-dt<.31?q:0;
  return p;
 }
 return{step,bark,hop(){hop=0},flinch(s){duck=Math.max(duck,s)},get rage(){return rage},set rage(v){rage=v},reset(){lv=low=rage=open=0;at=since=9;told=true}};
}

/* ---------- 畫 ---------- */
const headAt=d=>[(58+(d.hx||0))*(d.len||1),-156+(d.hy||0)+44*(1-(d.leg||1))];
// 鼻尖離腳底中央多遠：面對面時用來保持距離，鼻子才不會疊在一起
const reach=(d,p)=>(d.size||1)*(headAt(d)[0]+p.lean*1.15+p.hx+(d.hs||1)*p.hs*((d.nose[0]+d.nose[2])*Math.cos(p.hr)-d.nose[1]*Math.sin(p.hr)))*(1-(p.sq||0));
// 原點在腳底中央、面向右；z 是畫到螢幕上的倍率，放大時外框不跟著等比變粗
// 回傳頭部中心和嘴巴位置
function draw(g,d,p,{collar='#c8322b',z=1,bust=false}={}){
 const a=p.a,t=p.t,lw=4.4*Math.pow(Math.max(.7,z),-.3),C={fur:d.fur,light:d.light,dark:d.dark,tan:d.tan},LN=d.line||mix(d.fur,INK,.62);
 const SH=d.shade||'rgba(84,30,60,.2)',HI=`rgba(255,${lerp(248,170,p.heat)|0},${lerp(232,66,p.heat)|0},${lerp(d.glow||.34,.62,p.heat)})`;
 const dim=c=>mix(c,'#3b2c55',.3);
 g.lineJoin=g.lineCap='round';
 // 外框往左下偏一點：受光的上緣細、下緣粗
 const line=(q,w=lw)=>{g.save();g.translate(-.1*w,.18*w);g.strokeStyle=INK;g.lineWidth=w*2;g.stroke(q);g.restore()},fill=(q,c)=>{g.fillStyle=c;g.fill(q)};
 const within=(q,fn)=>{g.save();g.clip(q);fn();g.restore()};
 const rim=(q,dx,dy,c)=>{const r=new Path2D();r.rect(-600,-600,1200,1200);r.addPath(q,new DOMMatrix([1,0,0,1,dx,dy]));g.fillStyle=c;g.fill(r,'evenodd')};
 const form=(q,k=1)=>{rim(q,3*k,-9*k,SH);rim(q,-1.5*k,3.6*k,HI)}; // 在 within 裡面用
 const lines=(Q,w)=>{const all=new Path2D();for(const q of Q)all.addPath(q);line(all,w)};

 const k0=d.size||1;g.save();g.scale(k0,k0);
 /* 身體：髖、肩、胸帶著附近的點一起動 */
 const lg=d.leg||1,bl=d.len||1,drop=44*(1-lg),shx=p.lean,shy=p.crouch-p.lift,hix=p.lean*.35,hiy=p.crouch*.55;
 const base=(x,y)=>[x*bl,y>-44?y*lg:y+drop];
 const D=(x,y)=>{const u=ss(x,-62,30),b=base(x,y),dx=x-38,dy=y+78,f=Math.exp(-(dx*dx+dy*dy)/2400)*(p.bulk+(d.bulk||0));return[b[0]+lerp(hix,shx,u)+dx*f,b[1]+lerp(hiy,shy,u)+dy*f]};
 const B=N=>N.map(q=>[...D(q[0],q[1]),q[2],q[3]]);
 // 腿：上端跟著身體，腳掌踩在地上
 const leg=(ox,oy,foot)=>N=>N.map(q=>{const x=q[0]+ox,y=q[1]+oy,w=ss(-q[1],6,60),b=base(x,y),r=D(x,y);return[lerp(b[0]+foot[0],r[0],w),lerp(b[1]+foot[1],r[1],w),q[2],q[3]]});
 const fl=d.fluff||0,ch=d.chest||0,hk=p.bristle,FORE=(d.fore||BODY.fore)(d.boot||0),HIND=(d.hind||BODY.hind)(d.boot||0,fl);
 const [nf,ff,nh,fh]=p.feet,Lnf=leg(0,0,nf),Lff=leg(25,-4,ff),Lnh=leg(0,0,nh),Lfh=leg(27,-4,fh);
 // 花紋：b 在身體上，h、f 只在後腿、前腿上
 const coatB=(d.coat||[]).filter(c=>c[2]==='b').map(([c,N])=>[shape(B(N)),C[c]||c]);
 const coat=(w,L,tone=c=>c)=>{for(const [c,N,v] of d.coat||[])if(v===w)fill(shape(L(N)),tone(C[c]||c))};
 const toes=(L,x0)=>{for(const x of [x0,x0+9])ink(g,L([[x-1,-9],[x+1,-4],[x,-.5]]),lw*.62,LN,.5,.3)};

 if(!bust){
 // 遠側兩條腿比較暗
 {const Q=[[shape(Lfh(HIND)),Lfh,'h'],[shape(Lff(FORE)),Lff,'f']];lines(Q.map(q=>q[0]));for(const [q,L,w] of Q){fill(q,dim(C.fur));within(q,()=>{coat(w,L,dim);form(q,.7)})}}
 toes(Lff,43);toes(Lfh,-55);
 // 尾巴：一節一節接起來，末端甩得比較大
 const T=d.tail,n=T.a.length,[ax,ay]=T.at||[-75,-97],K=[D(ax-(T.over?14*p.tuck:0),ay)],down=T.down||[142,112,88,60,28,4];
 for(let i=0;i<n;i++){const k=(i+1)/n,A=(lerp(T.a[i],down[i]??0,p.tuck)+p.wag*57*k)*Math.PI/180,s=T.len*(1-p.tuck*.12);K.push([K[i][0]+s*Math.cos(A),K[i][1]+s*Math.sin(A)])}
 const wd=T.w.concat(T.end||2).map((v,i)=>v*(1-p.tuck*.2)),[l,r]=tube(K,wd),tf=(T.fur||0)+p.bristle*(T.br??4),plume=()=>{
 const outer=l.slice(0,-1).map((q,i)=>[...q,0,i>0?F(2,tf,.7,i+3):0]),inner=r.slice(1).map((q,i)=>[...q,0,i<n-2&&!T.over?F(1,tf*.6,-.7,i+9):0]);
 const tq=shape(T.end?[...outer,[...l[n]],[...r[0]],...inner]:[...outer,[...K[n],1],...inner]);line(tq);fill(tq,C[T.c]||T.c||C.fur);
 within(tq,()=>{if(T.under&&p.tuck<.5){const u=tube(K,wd.map(v=>v*.1));fill(shape([...u[0].slice(1),...r]),C.light)}if(T.tip)fill(shape([...tube(K.slice(-T.tip),wd.slice(-T.tip).map(v=>v*2+6)).flat()]),C.light);form(tq,.8)});
  // 捲尾：補一條往內收的線，看得出是捲起來的
  if(T.over&&p.tuck<.5)ink(g,r.slice(1,n).reverse().map((q,i)=>[q[0]+1,q[1]+1]),lw*.75,LN,.6,0)};
 const ahead=T.over&&p.tuck<.5;if(!ahead)plume();
 // 近側：身體和兩條腿一起描外框、填底色、上花紋，重疊的地方才不會露出接縫
 const torso=shape(B((d.torso||BODY.torso)(ch,fl,hk))),hind=shape(Lnh(HIND)),fore=shape(Lnf(FORE));
 const body=new Path2D(),rest=new Path2D();for(const q of [torso,hind,fore])body.addPath(q);
 line(body);fill(body,C.fur);if(coatB.length)within(body,()=>{for(const [k,c] of coatB)fill(k,c)});
 // 身體的陰影避開兩條腿
 rest.rect(-600,-600,1200,1200);rest.addPath(hind);rest.addPath(fore);
 within(torso,()=>{g.clip(rest,'evenodd');
  // 炸毛時背上那條毛色變深
  if(hk>.05&&!d.noridge){g.globalAlpha=hk*.8;fill(shape(B([[-100,-130,1],[40,-150,1],[34,-118],[14,-104,0,F(3,7,.7,21)],[-14,-98,0,F(3,8,.7,22)],[-46,-97,0,F(3,8,.7,23)],[-78,-90]])),mix(C.fur,C.dark,.75));g.globalAlpha=1}
  form(torso,1.25)});
 within(hind,()=>{coat('h',Lnh);rim(hind,4,-7,SH)});
 within(fore,()=>{coat('f',Lnf);rim(fore,5,-4,SH)});
 if(ahead)plume();
 // 肌肉和毛流的線，只畫半截讓它收掉
 for(const [P,w,e] of d.marks||BODY.marks)ink(g,B(P),lw*w,LN,0,e);
 for(const [x,y] of d.nap||BODY.nap)ink(g,B([[x,y],[x-3,y+5],[x-9,y+9]]),lw*.6,d.napc||mix(C.fur,C.dark,.8),0,0);
 toes(Lnf,43);toes(Lnh,-55);
 }

 /* 頭 */
 const [h0,h1y]=headAt(d),hc=[h0+shx*1.15+p.hx,h1y+shy*1.1+p.hy],hs=(d.hs||1)*p.hs,co=Math.cos(p.hr),si=Math.sin(p.hr);
 const hp=(x,y)=>[hc[0]+hs*(x*co-y*si),hc[1]+hs*(x*si+y*co)];
 const local=fn=>{g.save();g.translate(hc[0],hc[1]);g.rotate(p.hr);g.scale(hs,hs);fn();g.restore()};
 // 口鼻固定在頭上，下巴繞著顎關節轉；嘴角跟著轉一半
 const [hx,hy]=d.hinge,gp=p.open*d.gape,Jw=N=>rot(N,hx,hy,gp),sm=p.smile+(d.smile||0)*(1-p.sn)*(p.smile<0?0:1);
 const U=LP(d.muz[0],d.muz[1],p.sn).map((q,i)=>i===11?rot([[q[0]-sm*4,q[1]-sm*6]],hx,hy,gp*.5)[0]:i===10?rot([[q[0]-sm*2,q[1]]],hx,hy,gp*.12)[0]:i===9?[q[0],q[1]+sm*1.5]:q);
 const muz=shape(U),J=Jw(d.jaw.map(q=>q[3]?[q[0],q[1],0,F(q[3].n,q[3].len,q[3].lean,q[3].seed)]:q)),jaw=shape(J),skull=shape(LP(d.skull[0],d.skull[1],p.open));
 // 耳朵有三種姿勢：平常、後貼、垂下；用角度和距離內插，中途才不會縮成一團
 const earN=(e,k)=>{const b=p.ear*(1-p.droop),w=p.droop,[X,Y]=e.p,pol=q=>[Math.hypot(q[0]-X,q[1]-Y),Math.atan2(q[1]-Y,q[0]-X)],near=(x,y)=>x-Math.round((x-y)/6.2832)*6.2832;
  return rot(e.up.map((q,i)=>{const u=pol(q),v=pol(e.back[i]),n=pol(e.down[i]),R=u[0]+(v[0]-u[0])*b+(n[0]-u[0])*w,A=u[1]+(near(v[1],u[1])-u[1])*b+(near(n[1],u[1])-u[1])*w;return[X+R*Math.cos(A),Y+R*Math.sin(A),q[2],q[3]]}),X,Y,p.earV*k*.6,p.earV*k*.5)};
 const En=earN(d.ear.n,1),Ef=earN(d.ear.f,.8),near=shape(En),far=shape(Ef);
 // 耳朵裡面：把外形往前縮一圈
 const innerOf=N=>{let x=0,y=0;for(const q of N){x+=q[0]/N.length;y+=q[1]/N.length}return shape(N.map(q=>[x+(q[0]-x)*.62+1.5,y+(q[1]-y)*.66+1,q[2]]))};

 // 脖子
 const nk=d.neck||{l:[8,-114],r:[67,-90],hl:[-41,6],hr:[34,10]},n1=D(...nk.l),n2=D(...nk.r),h1=hp(...nk.hl),h2=hp(...nk.hr);
 const n3=[lerp(n1[0],h1[0],.4),lerp(n1[1],h1[1],.4),0,F(2,fl*.5+hk*12,-.6,9)],NK=[hp(-10,-20),h2,n2,D(38,-86),n1,n3,h1],neck=shape(NK);
 line(shape([n1,n3,h1],false));line(shape(on(NK,1,1.3,1.6,1.86),false));local(()=>lines([far,skull,muz,jaw,...d.ear.over?[]:[near]]));
 fill(neck,C.fur);within(neck,()=>{for(const [k,c] of coatB)fill(k,c);local(()=>{g.translate(-3,15);fill(skull,SH);fill(jaw,SH)});rim(neck,5,-1,SH)});
 // 項圈：兩端貼著脖子的輪廓收進去，像繞到後面
 {const lr=(A,Z,k)=>[lerp(A[0],Z[0],k),lerp(A[1],Z[1],k)],A2=lr(n1,h1,-.02),A1=lr(n1,h1,.34),B2=lr(n2,h2,.03),B1=lr(n2,h2,.27),sag=(P,Q,k,s)=>{const m=lr(P,Q,k);return[m[0]-s*.3,m[1]+s]};
  A1[0]-=1.5;A2[0]-=1.5;B1[0]+=1.5;B2[0]+=1.5;
  const top=[A1,sag(A1,B1,.3,7),sag(A1,B1,.68,8),B1],bot=[B2,sag(A2,B2,.68,9),sag(A2,B2,.3,8),A2],q=shape([[...A1,1],top[1],top[2],[...B1,1],[...B2,1],bot[1],bot[2],[...A2,1]]);
  line(q,lw*.9);fill(q,collar);
  within(q,()=>{rim(q,1,-6,'rgba(43,8,24,.26)');rim(q,-.5,2.6,'rgba(255,255,255,.42)');
   for(let i=1;i<6;i++){const k=i/6,u=bez(top[0],top[1],top[2],top[3],k),v=bez(bot[3],bot[2],bot[1],bot[0],k),m=lr(u,v,.52);fill(ell(m[0]+.6,m[1]+1,2.5),'rgba(43,8,24,.4)');fill(ell(m[0],m[1],2.3),'#ffe9b0')}
   for(const [P,Q,s] of [[A1,A2,1],[B1,B2,-1]]){const e=shape([[P[0]-6*s,P[1]-9,1],[P[0]+5*s,P[1]-2],[Q[0]+5*s,Q[1]+1],[Q[0]-6*s,Q[1]+9,1]]);fill(e,'rgba(43,8,24,.3)')}});
  const T=lr(lr(A2,B2,.74),[0,0],0),tx=T[0]-2,ty=T[1]+8;
  g.save();g.translate(tx,ty);g.rotate(p.tag-p.hr*.2);const e=ell(0,1,3.6);line(e,lw*.9);g.strokeStyle='#e9b13a';g.lineWidth=2;g.stroke(e);
  const o=ell(0,12,8.6);line(o,lw*.75);fill(o,'#ffd35c');within(o,()=>rim(o,2,-4,'rgba(190,95,0,.45)'));fill(ell(-2.6,9,2.6,1.7,-.5),'rgba(255,255,255,.9)');g.restore()}

 local(()=>{
  // 遠側耳
  const ef=C[d.earFur]||d.earFur||C.fur;
  fill(far,dim(ef));within(far,()=>{if(d.inner){fill(innerOf(Ef),dim(d.inner))}rim(far,2,-5,SH)});if(d.ear.fold)crease(Ef,far);

  // 嘴巴裡面：前緣往內凹，才像臉頰肉而不是一片膜
  const lip=[U[11],U[10],U[9],U[8],U[7]],gap=p.open>.02||p.sn>.05,tv=ss(Math.max(p.open*1.4,p.sn),.06,.5)*(1-.55*cl(p.smile))*(1-.5*p.tongue),up=(u)=>{const f=u*4,i=Math.min(3,Math.floor(f)),k=f-i;return[lerp(lip[i][0],lip[i+1][0],k),lerp(lip[i][1],lip[i+1][1],k)]},lo=u=>{const f=u*4,i=Math.min(3,Math.floor(f)),k=f-i;return[lerp(J[i][0],J[i+1][0],k),lerp(J[i][1],J[i+1][1],k)]};
  const tooth=([x,y],w,h,k=0)=>{const q=new Path2D(),v=w*.5;q.moveTo(x-v,y);q.quadraticCurveTo(x-v*.9+k*.2,y+h*.55,x+k,y+h);q.quadraticCurveTo(x+v*1.1+k*.3,y+h*.45,x+v,y);q.closePath();line(q,lw*.4);fill(q,'#fffdf1');const e=new Path2D();e.moveTo(x-v,y);e.quadraticCurveTo(x-v*.9+k*.2,y+h*.55,x+k,y+h);e.quadraticCurveTo(x-v*.1,y+h*.5,x-v*.15,y);e.closePath();fill(e,'rgba(150,110,80,.32)')};
  const mouth=()=>{
   const f1=lip[4],f2=J[4],m=shape([[lip[0][0]-3,lip[0][1]-3],[lip[1][0],lip[1][1]-6],[lip[3][0],lip[3][1]-6],[f1[0]-1,f1[1]-3,1],[lerp(f1[0],f2[0],.5)-3-13*p.open,lerp(f1[1],f2[1],.52)],[f2[0]-1,f2[1]+2,1],[J[2][0],J[2][1]+6],[J[1][0]-4,J[1][1]+6],[J[0][0]-6,J[0][1]+4]]);
   line(m,lw*.8);fill(m,'#6d1424');
   within(m,()=>{fill(ell(lip[0][0]+8,lip[0][1]+8,26,12+p.open*16,.3),'#3a0812');
    const h=p.open*9,tq=shape(Jw([[4,30],[18,18-h*.7],[34,14-h],[48,14-h*.7],[56,20],[52,34],[26,40]]));
    fill(tq,'#ee7489');within(tq,()=>{rim(tq,2,-6,'rgba(150,20,60,.32)');rim(tq,-1,3.4,'rgba(255,214,214,.75)')});
    ink(g,Jw([[16,25-h*.5],[32,20-h*.7],[47,20-h*.4]]),2.4,'#b93a58',0,0)});
   if(tv>.05)for(const [u,w,hh,k] of [[.34,8,-7,0],[.5,8,-8,0],[.64,7,-7,0],[.92,6,-9,-1],[.84,10,-16,-2]]){const P=lo(u);tooth([P[0],P[1]+2],w,hh*tv*lerp(.55,1,p.open),k)}
  };
  // 下巴：從臉頰底下長出來
  line(jaw);if(gap)mouth();fill(jaw,C.fur);within(jaw,()=>{for(const [c,M,w] of d.face)if(w==='j')fill(shape(Jw(M)),C[c]||c);rim(jaw,3,-8,SH)});
  if(gap)ink(g,[[J[0][0]+4,J[0][1]+1],J[1],J[2],J[3],[J[4][0]+1,J[4][1]+1]],lw*1.25,INK,.3,.5);

  // 頭骨：只描臉頰那段外框，後腦和脖子連在一起
  const SK=LP(d.skull[0],d.skull[1],p.open),[c0,c1]=d.seam||[7,9];
  if(!d.sleek)line(shape(SK.slice(c0,c1+1),false),lw*.8);
  fill(skull,C.fur);
  within(skull,()=>{
   for(const [c,M,w] of d.face)if(w==='s')fill(shape(M),C[c]||c);
   // 發怒時眼窩變暗、臉漲紅
   if(a>.05){const r=g.createRadialGradient(24,-6,4,24,-6,44),o=a*(d.flush??.4);r.addColorStop(0,`rgba(214,30,20,${o})`);r.addColorStop(1,'rgba(214,30,20,0)');g.fillStyle=r;g.fillRect(-20,-50,88,88)}
   rim(skull,4,-11,SH);g.beginPath();g.rect(-80,-90,170,82);g.clip();rim(skull,-1,4,HI);
  });
  // 短毛狗的臉頰：一條收尾的線，從後腦繞到嘴角
  if(d.sleek)ink(g,on(SK,8.6,8.3,8,7.75,7.5,7.25,7,6.7,6.45),lw*1.1,INK,0,0);
  if(a<.35||p.eye==='happy'){g.globalAlpha=p.eye==='happy'?1:1-a/.35;fill(ell(-10,13,9,5.5),`rgba(240,96,84,${d.blush??.34})`);g.globalAlpha=1}

  eye(d.eyes.f,-1);eye(d.eyes.n,1);tear(d.eyes.f,.5);

  // 牙齦與上排牙
  if(gap&&tv>.03){
   g.strokeStyle='#8e2236';g.lineWidth=2+p.sn*8*(1-.7*cl(p.smile));g.lineCap='butt';g.stroke(shape([...lip.slice(1,4),[lerp(lip[3][0],lip[4][0],.72),lerp(lip[3][1],lip[4][1],.72)]],false));g.lineCap='round';
   for(const [u,w,hh,k] of [[.3,7,6,0],[.43,8,8,0],[.56,8,8,0],[.97,8,11,0],[.87,6,6,0],[.73,11,18,-1]]){const P=up(u);tooth([P[0],P[1]-2],w,hh*tv,k)}
  }
  // 口鼻
  fill(muz,C.fur);
  within(muz,()=>{for(const [c,M,w] of d.face)if(w==='m')fill(shape(M),C[c]||c);
   if(a>.05){const r=g.createRadialGradient(36,-10,2,36,-10,34),o=a*(d.flush??.4)*.85;r.addColorStop(0,`rgba(214,30,20,${o})`);r.addColorStop(1,'rgba(214,30,20,0)');g.fillStyle=r;g.fillRect(2,-44,68,68)}
   rim(muz,1,-6,SH);rim(muz,-1,3.2,HI)});
  // 鼻樑：裡面那段用毛色的深色，往前慢慢變粗接上外框
  ink(g,[[U[1][0]+4,U[1][1]-1.5],U[2],[U[3][0]-1,U[3][1]]],lw*(d.bridge||.7),LN,0,.6);
  {const [[x0,y0],[x1,y1]]=[U[2],U[3]],xm=lerp(x0,x1,.6),ym=lerp(y0,y1,.6),h=lw*.5,w=new Path2D();w.moveTo(lerp(x0,x1,-.1),lerp(y0,y1,-.1));w.quadraticCurveTo(xm,ym-h*.3,x1+1,y1-h);w.lineTo(x1+1,y1+h);w.quadraticCurveTo(xm,ym+h*.5,lerp(x0,x1,-.1),lerp(y0,y1,-.1));fill(w,INK)}
  line(shape(U.slice(3,9),false),lw*.5);
  ink(g,[...lip].reverse(),lw*1.45,INK,.7,.2);
  // 嘴角：閉嘴時往上勾一小筆，張嘴時接到下唇
  if(!gap||p.open<.15)ink(g,[[lip[0][0]+3,lip[0][1]],[lip[0][0]-3,lip[0][1]-2-sm*2],[lip[0][0]-6,lip[0][1]-6-sm*4]],lw*.8,INK,.7,0);
  // 皺鼻紋：順著口鼻的圓弧，一道暗一道亮，看起來是擠起來的皮
  if(p.sn>.08){g.globalAlpha=ss(p.sn,.08,.6);
   for(const [u,h] of [[.95,9],[.6,12],[.25,13]]){const x=lerp(U[2][0],U[4][0],u)-3,y=lerp(U[2][1],U[4][1],u)+2.5,P=[[x+1,y],[x-2.6,y+h*.45],[x-1.5,y+h]];ink(g,P.map(q=>[q[0]+2.4,q[1]+.3]),2.2,HI,0,0);ink(g,P,2.7,mix(C.fur,LN,.72),0,0)}
   g.globalAlpha=1}
  for(const [x,y] of [[-15,9],[-9,6],[-9,13]])fill(ell(d.nose[0]+x+p.sn*2,d.nose[1]+y-p.sn*4,1.6),LN);
  // 鼻子
  const [nx,ny0,nw,nh]=d.nose,ny=ny0-p.sn*4,nose=shape([[nx-nw*.85,ny-nh*.45],[nx,ny-nh],[nx+nw,ny-nh*.45],[nx+nw,ny+nh*.3],[nx+nw*.25,ny+nh],[nx-nw*.65,ny+nh*.4]]);line(nose,lw*.35);fill(nose,'#33211f');
  within(nose,()=>{fill(ell(nx-nw*.05,ny-nh*.55,nw*.6,nh*.28,-.1),'rgba(255,255,255,.55)');fill(ell(nx-nw*.35,ny+nh*.38,3,1.8,.5),'#120909');fill(ell(nx+nw*.75,ny+nh*.3,2.4,1.8,-.5),'#120909')});
  ink(g,[[nx+nw*.25,ny+nh],[nx+nw*.32,lerp(ny+nh,U[7][1],.55)],[nx+nw*.2,U[7][1]-1]],lw*.7,INK,.6,.3);
  d.snout?.({g,p,U,J,Jw,lw,LN,SH,HI,C,line,fill,within,rim,tooth,lo,up,lip,tv,gap});
  // 吐舌頭
  if(p.tongue>.05){const b=Math.sin(t*9)*2*p.tongue,k=p.tongue,q=shape(Jw([[39,17],[49,14],[61,18],[65,lerp(20,35,k)+b],[60,lerp(24,49,k)+b*1.5],[51,lerp(24,52,k)+b*1.5],[42,lerp(22,42,k)+b],[39,27]]));line(q,lw*.7);fill(q,'#f07c90');within(q,()=>{rim(q,3,-5,'rgba(160,20,60,.26)');rim(q,-2,3,'rgba(255,225,225,.6)')});ink(g,Jw([[50,19],[53,31+b],[54,lerp(22,43,k)+b]]),2.6,'#c2456a',0,0)}

  // 近側耳
  if(d.ear.over)line(near,lw*.9);fill(near,ef);within(near,()=>{if(d.inner)fill(innerOf(En),d.inner);rim(near,4,-5,SH);rim(near,-1.5,3.4,HI)});
  if(d.ear.fold)crease(En,near);
  if(!d.ear.over){const i=d.ear.edge||0;ink(g,on(En,i+.7,i+1,i+1.33,i+1.67,i+2,i+2.3,i+2.6),lw*1.1,INK,0,0)}

  brow();d.top?.({g,p,U,J,Jw,lw,LN,SH,HI,C,line,fill,within,rim});
  // 青筋：額頭上方，疊在耳朵上面
  const vn=ss(a,.62,.92);if(vn>.01){const [vx,vy]=d.vein||[-2,-53],k=Math.sqrt(vn)*1.1;g.save();g.translate(vx,vy);g.scale(k,k);g.rotate(.2+Math.sin(t*20)*.05);for(const [c,w] of [[INK,8],['#f0342a',4.6]])for(let i=0;i<4;i++){g.rotate(Math.PI/2);const q=new Path2D();q.moveTo(3.5,13);q.quadraticCurveTo(3.5,3.5,13,3.5);g.strokeStyle=c;g.lineWidth=w;g.stroke(q)}g.restore()}
  tear(d.eyes.n,0);
 });

 // 折耳：耳根那半比較暗，耳尖往前蓋下來
 function crease(N,q){const m=[[N[5][0]+2,N[5][1]+1],[lerp(N[5][0],N[2][0],.45)-3,lerp(N[5][1],N[2][1],.5)-1],[N[2][0]+1,N[2][1]-3]];within(q,()=>fill(shape([[...m[0],1],m[1],[...m[2],1],N[3],N[4]]),'rgba(24,16,52,.3)'));ink(g,m,lw*.8,INK,.7,.2)}
 function eye([cx,cy,rx,ry],s){ // s=1 近側眼（內眼角在右）、-1 遠側眼
  const at=(x,y)=>[cx+s*x*rx,cy+y*ry];
  if(p.eye==='happy'){ink(g,[at(-1.05,.42),at(-.55,-.42),at(0,-.68),at(.55,-.42),at(1.05,.42)],lw*1.5,d.happy||INK,.4,.4);return}
  if(p.eye==='dizzy'){const q=ell(cx,cy,rx+1,ry);line(q,lw*.6);fill(q,'#fff');const S=[];for(let k=0;k<26;k++){const A=k*.52+t*7*s,r=k/25*(rx-1);S.push([cx+Math.cos(A)*r,cy+Math.sin(A)*r*ry/rx])}g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();S.forEach((q,k)=>k?g.lineTo(...q):g.moveTo(...q));g.stroke();return}
  // 六個控制點：外眼角、上眼皮兩點、內眼角、下眼皮兩點
  const b=p.br,calm=[[-1,-.08],[-.72,-1.36],[.6,-1.3],[1,.12],[.62,1.2],[-.62,1.2]],to=b>=0?[[-1.02,-.62],[-.5,-1.12],[.3,-.42],[1.1,.44],[.56,1.16],[-.8,.84]]:[[-1,.26],[-.6,-.8],[.5,-1.42],[.96,-.14],[.66,1.2],[-.62,1.2]];
  let K=calm.map((q,i)=>at(lerp(q[0],to[i][0],Math.abs(b)),lerp(q[1],to[i][1],Math.abs(b))));
  const low=K.slice();for(const [i,j,m] of [[1,5,.92],[2,4,.92],[0,5,.45],[3,4,.45]])K[i]=[K[i][0],lerp(K[i][1],low[j][1],p.lid*m)];
  const lid=[0,.2,.4,.6,.8,1].map(k=>bez(K[0],K[1],K[2],K[3],k));
  const q=new Path2D();q.moveTo(...K[0]);q.bezierCurveTo(...K[1],...K[2],...K[3]);q.bezierCurveTo(...K[4],...K[5],...K[0]);
  if(p.lid<.9){
   line(q,lw*.32);fill(q,mix('#ffffff','#ffeeb4',a));
   within(q,()=>{
    const wet=p.eye==='wet',R=lerp(ry*.84,ry*.5,ss(a,.15,.8))*(wet?1.08:1),x=cx+lerp(s>0?2.5:.8,s>0?3:0,a)+p.look[0],y=cy+lerp(.6,1.6,a)+p.look[1],r=g.createRadialGradient(x,y+R*.4,R*.1,x,y,R);
    r.addColorStop(0,mix(mix(d.iris,'#ffffff',.32),'#ff7a1a',a));r.addColorStop(.72,mix(d.iris,'#d3190f',a));r.addColorStop(1,mix(mix(d.iris,INK,.75),'#6d0505',a));
    g.fillStyle=r;g.fill(ell(x,y,R,R*1.06));fill(ell(x,y,R*lerp(.56,.42,a),R*lerp(.6,.52,a)),'#150b0a');
    // 上眼皮的影子
    const e=new Path2D();e.moveTo(K[0][0],K[0][1]-30);e.lineTo(...K[0]);e.bezierCurveTo(K[1][0],K[1][1]+4.5,K[2][0],K[2][1]+4.5,...K[3]);e.lineTo(K[3][0],K[3][1]-30);e.closePath();fill(e,'rgba(60,20,50,.3)');
    fill(ell(x+R*.34,y-R*.42,R*.32,R*.36),'#fff');fill(ell(x-R*.38,y+R*.38,R*.16),'rgba(255,255,255,.85)');
    if(wet){fill(ell(x-R*.05,y+R*.62,R*.62,R*.3),'rgba(150,220,250,.8)');fill(ell(x-R*.3,y-R*.1,R*.18),'#fff')}
    if(a>.55){g.strokeStyle=`rgba(210,30,20,${ss(a,.55,.9)*.7})`;g.lineWidth=1;for(const k of [-1,0,1]){g.beginPath();g.moveTo(...at(-1,k*.2));g.lineTo(...at(-.68,k*.2+.06));g.lineTo(...at(-.5,k*.3+.02));g.stroke()}}
   });
  }
  ink(g,[at(lerp(-1.24,-1.12,cl(b)),lerp(-.18,-.78,cl(b))+(b<0?-.55*b:0)),...lid],lw*lerp(1.25,1.75,cl(b)),INK,.1,lerp(.4,.85,cl(b)));
  if(p.lid>.5)ink(g,[K[0],bez(K[0],K[5],K[4],K[3],.5),K[3]],lw,INK,.3,.3);
 }
 function tear([ex,ey,rx,ry],o){
  if(p.eye!=='wet')return;const k=(t*.8+o)%1,x=ex-rx*.7,y=ey+ry+(o?k*5-3:k*28),q=new Path2D();g.globalAlpha=1-k*k;q.moveTo(x,y-9);q.quadraticCurveTo(x-9,y+5,x,y+6);q.quadraticCurveTo(x+9,y+5,x,y-9);line(q,lw*.4);fill(q,'#7fd0f5');fill(ell(x-2,y+1,1.5,2.4),'#fff');g.globalAlpha=1;
 }
 function brow(){
  const b=p.br,m=Math.abs(b);if(p.eye==='dizzy')return;
  for(const [[cx,cy,rx,ry],s] of [[d.eyes.f,-1],[d.eyes.n,1]]){
   const at=(x,y)=>[cx+s*x*rx,cy+y*ry],N=LP([at(-.9,-1.5),at(0,-1.85),at(.8,-1.55)],b>=0?[at(-1.25,-1.62),at(-.1,-1.42),at(1.0,-.52)]:[at(-1.15,-1.05),at(.05,-1.75),at(1.05,-2.1)],m);
   if(d.spots&&p.eye!=='happy'){const c=N[1],o=s<0?1:0;fill(ell(c[0]-o*6.5,c[1]-1-cl(b)*3.5+o*1.5,5.2*rx/11-o*.4,3.6-o*.3,(b>=0?b*.5:b*.3)*s),C[d.spots]||C.light)}
   if(m>.04&&b>0)ink(g,N,lw*lerp(.4,.95,m),LN,0,.35);else if(b<0)ink(g,N,lw*1.1*m,INK,.4,.3);
  }
  // 眉間的皺紋
  if(b>.3){const [nx,ny,nr]=d.eyes.n,[fx,fy,fr]=d.eyes.f,m0=(nx+nr+fx-fr)/2,y=(ny+fy)/2;g.globalAlpha=ss(b,.3,.9);ink(g,[[m0-2.5,y-12],[m0-1,y-6],[m0-2,y-1]],lw*.6,LN,0,.2);ink(g,[[m0+3,y-12],[m0+1.8,y-7],[m0+2.2,y-3]],lw*.55,LN,0,.2);g.globalAlpha=1}
 }
 g.restore();const mo=hp(lerp(U[7][0],J[4][0],.5),lerp(U[7][1],J[4][1],.5));
 return{head:hc.map(v=>v*k0),mouth:mo.map(v=>v*k0),hs:hs*k0};
}

// 大頭貼：頭固定在框裡，只拿表情來用
function bust(c,i,p,collar,flip){
 const g=c.getContext('2d'),S=c.width,d=LIST[i],k=d.size||1,[x,y]=headAt(d),[ox,oy,w]=d.crop||[8,-18,160],z=S/w;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S,S);g.translate(S/2,S/2);g.scale(flip?-z:z,z);g.translate(-(x+ox)*k,-(y+oy)*k);
 draw(g,d,{...p,lean:0,crouch:0,lift:0,hx:0,hy:p.hy*.4,heat:0},{collar,z,bust:true});
}

return{LIST,draw,still,actor,bust,reach,mix,lerp,cl};
})();
