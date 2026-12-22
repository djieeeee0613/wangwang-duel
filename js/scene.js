// 全部用 Canvas 向量畫，才能讓大小和表情跟著音量連續變化
const Scene=(()=>{
const cv=document.getElementById('cv'),g=cv.getContext('2d');
const INK='#2b1d14',calm=matchMedia('(prefers-reduced-motion: reduce)');
const L={fur:'#e8892b',light:'#ffe0b0',ear:'#a85414',collar:'#c8322b',v:0,s:1,next:0};
const R={fur:'#8fa3b8',light:'#eef3f8',ear:'#4d5f75',collar:'#3f7fc4',v:0,s:1,next:0};
let W=0,H=0,bits=[],mode='idle',winner=null,heat=0,off=0;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),st=(x,a,b)=>cl((x-a)/(b-a));
function size(){const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)}
addEventListener('resize',size);size();
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));a=p(a);b=p(b);return`rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],t)))})`};
function blob(fill,fn,w=5){g.beginPath();fn();g.fillStyle=fill;g.fill();if(w){g.lineWidth=w;g.strokeStyle=INK;g.stroke()}}
const ell=(x,y,a,b,r=0)=>g.ellipse(x,y,a,b,r,0,7);

// a = 兇的程度 0..1；原點在腳底、面向右
function dog(d,x,y,scale,face,a,t,mood){
 const open=mood==='lose'?0:st(a,.12,.8),rage=st(a,.6,.95),mad=st(a,.2,.7),sad=mood==='lose';
 const pump=Math.sin(t*(4+a*22))*(.012+a*.035);
 const fur=mix(d.fur,'#e0301e',rage*.55);
 g.save();g.translate(x,y);g.scale(face*scale*(1-pump),scale*(1+pump));g.lineJoin=g.lineCap='round';
 g.fillStyle='rgba(43,29,20,.25)';g.beginPath();ell(-10,2,105,14);g.fill();
 // 尾巴
 g.save();g.translate(-78,-70);g.rotate(sad?-1.9:mood==='win'?Math.sin(t*18)*.5:Math.sin(t*6)*.18*(1-mad)-mad*.1);
 blob(fur,()=>{g.moveTo(8,10);g.quadraticCurveTo(-45,-5,-36,-62);g.quadraticCurveTo(-10,-40,14,-14);g.closePath()});g.restore();
 // 後腿、身體、前腿
 blob(fur,()=>g.roundRect(-74,-46,28,48,10));blob(fur,()=>g.roundRect(18,-46,26,48,10));
 blob(fur,()=>{g.moveTo(-88,-58);g.bezierCurveTo(-90,-112-mad*14,-10,-112-mad*10,38,-120);g.bezierCurveTo(72,-90,56,-30,20,-28);g.lineTo(-62,-28);g.quadraticCurveTo(-86,-34,-88,-58)});
 blob(d.light,()=>{g.moveTo(52,-92);g.quadraticCurveTo(58,-48,24,-34);g.quadraticCurveTo(14,-66,52,-92)},0);
 blob(fur,()=>g.roundRect(-52,-42,28,44,10));blob(fur,()=>g.roundRect(38,-44,26,46,10));
 // 炸毛
 if(mad>.15)blob(d.ear,()=>{g.moveTo(-72,-92);for(let i=0;i<5;i++){g.lineTo(-62+i*18,-100-mad*34-(i%2)*8);g.lineTo(-54+i*18,-100)}g.closePath()},4);
 // 頭
 g.translate(44,-132+(sad?22:0));g.rotate(sad?.22:-open*.16+Math.sin(t*30)*rage*.03);
 blob(d.collar,()=>g.roundRect(-34,32,62,16,8));
 const ear=sad?.7:lerp(.1,-.75,mad);
 g.save();g.translate(-34,-34);g.rotate(ear);blob(d.ear,()=>{g.moveTo(-10,-6);g.quadraticCurveTo(-46,8,-34,56);g.quadraticCurveTo(-6,54,14,6);g.closePath()});g.restore();
 // 下顎與嘴巴內部
 if(open>.03){
  const o=open*48;
  blob(d.light,()=>{g.moveTo(-4,16);g.lineTo(66,18+o*.55);g.quadraticCurveTo(74,34+o*.8,50,36+o);g.quadraticCurveTo(10,42+o*.7,-12,26);g.closePath()});
  blob('#7a1420',()=>{g.moveTo(2,12);g.lineTo(68,12);g.lineTo(62,18+o*.6);g.quadraticCurveTo(40,28+o*.8,6,24);g.closePath()},4);
  blob('#f2788a',()=>ell(36,20+o*.48,20,5+o*.13,.2+open*.2),0);
  g.fillStyle='#fff';for(let i=0;i<3;i++){const X=30+i*12;g.beginPath();g.moveTo(X,17+o*.62);g.lineTo(X+5,17+o*.62-5-9*mad);g.lineTo(X+10,17+o*.62);g.fill()}
 }
 blob(fur,()=>ell(-2,-14,46,44));
 blob(d.light,()=>{g.moveTo(8,-14);g.quadraticCurveTo(40,-28,72,-16);g.quadraticCurveTo(88,-4,76,12);g.quadraticCurveTo(40,24,6,16);g.quadraticCurveTo(-4,0,8,-14)});
 // 上排牙齒
 if(mad>.1){g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=2.5;for(let i=0;i<4;i++){const X=22+i*13,l=(i===3||i===0?20:11)*mad;g.beginPath();g.moveTo(X,14);g.lineTo(X+5,15+l);g.lineTo(X+11,13);g.closePath();g.fill();g.stroke()}
  g.lineWidth=3;g.beginPath();for(let i=0;i<3;i++){g.moveTo(34+i*11,-12);g.lineTo(30+i*11,-3)}g.stroke()}
 else{g.lineWidth=4;g.strokeStyle=INK;g.beginPath();g.moveTo(70,8);g.quadraticCurveTo(48,sad?2:22,28,sad?18:8);g.stroke()}
 blob(INK,()=>ell(77,-14,11,9),0);g.fillStyle='rgba(255,255,255,.6)';g.beginPath();ell(74,-18,4,2.5);g.fill();
 // 眼睛
 for(const [ex,r] of [[-6,12],[28,11]]){
  blob(mix('#ffffff','#ffd23d',rage),()=>ell(ex,-28,r,r*(1-mad*.25)),3.5);
  blob(rage>.5?'#c00d0d':INK,()=>ell(ex+4,-27,lerp(7,3.4,mad),lerp(8,3.4,mad)),0);
  if(mad<.6){g.fillStyle='#fff';g.beginPath();ell(ex+6,-31,2.6,2.6);g.fill()}
  // 眉毛：壓低、向鼻子傾斜
  const dy=sad?-46:lerp(-47,-37,mad),k=sad?(ex<0?-6:-6):mad*11;
  g.strokeStyle=INK;g.lineWidth=5+mad*4;g.beginPath();g.moveTo(ex-13,dy-k);g.lineTo(ex+13,dy+k*.6);g.stroke();
 }
 if(sad)blob('#6fc3f0',()=>{const y=-10+(t*30%34);g.moveTo(-10,y-9);g.quadraticCurveTo(-20,y+7,-10,y+8);g.quadraticCurveTo(0,y+7,-10,y-9)},2.5);
 // 青筋
 if(rage>0){g.save();g.translate(-24,-52);g.scale(rage,rage);g.strokeStyle='#c00d0d';g.lineWidth=5;for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(4,13);g.quadraticCurveTo(4,4,13,4);g.stroke()}g.restore()}
 g.restore();
}
function background(t){
 const h=heat;
 const s=g.createLinearGradient(0,0,0,H);const two=(a,b,c)=>h<.4?mix(a,b,h/.4):mix(b,c,(h-.4)/.6);s.addColorStop(0,two('#8fd0e8','#f7a13c','#6b0f1c'));s.addColorStop(1,two('#e9f6e0','#ffe08a','#ff6a26'));g.fillStyle=s;g.fillRect(-60,-60,W+120,H+120);
 // 放射狀速度線
 if(h>.12){g.save();g.translate(W/2,H*.55);g.rotate(calm.matches?0:t*.25);g.fillStyle=`rgba(255,226,120,${h*.3})`;const q=Math.hypot(W,H);for(let i=0;i<18;i++){g.rotate(Math.PI/9);g.beginPath();g.moveTo(0,0);g.lineTo(q,-q*.07);g.lineTo(q,q*.07);g.fill()}g.restore()}
 // 籬笆與地面
 const y=H*.78,fw=46,fh=Math.min(120,H*.17);g.strokeStyle=INK;g.lineWidth=3;
 g.fillStyle=mix('#fffaf0','#7d2a22',h);
 g.fillRect(-60,y-fh*.6,W+120,12);
 for(let x=-60;x<W+60;x+=fw){g.beginPath();g.moveTo(x+5,y);g.lineTo(x+5,y-fh+14);g.lineTo(x+fw/2,y-fh);g.lineTo(x+fw-5,y-fh+14);g.lineTo(x+fw-5,y);g.fill();g.stroke()}
 g.fillStyle=mix('#7cbf5a','#5b1f14',h);g.fillRect(-60,y,W+120,H-y+60);g.beginPath();g.moveTo(-60,y);g.lineTo(W+60,y);g.stroke();
}
function shout(d,x,y,dir,a){
 const w=a>.8?'汪汪汪！':a>.5?'汪汪！':'汪！';
 bits.push({k:'t',w,x,y,vx:dir*(60+a*240),vy:-(40+Math.random()*420*a),life:.85,s:(20+a*40)*Math.min(1,W/700+.25),c:a>.7?'#ff3b22':'#fff',r:(Math.random()-.5)*.5});
 for(let i=0;i<a*9;i++)bits.push({k:'p',x,y,vx:dir*(120+Math.random()*360*a),vy:(Math.random()-.65)*300,life:.7,s:3+Math.random()*6,c:a>.6?'#ffd23d':'#d6f1ff'});
}
let last=0;
function frame(ms){
 const t=ms/1000,dt=Math.min(.05,t-last);last=t;
 const fight=mode==='fight';
 for(const d of [L,R]){d.s=lerp(d.s,fight?1+d.v*.85:1,1-Math.exp(-dt*9))}
 heat=lerp(heat,fight?cl((L.v+R.v)*.42+Math.max(L.v,R.v)*.3):0,1-Math.exp(-dt*3));
 g.save();
 if(fight&&!calm.matches){const k=Math.pow(heat,2)*20;g.translate((Math.random()-.5)*k,(Math.random()-.5)*k)}
 background(t);
 const unit=Math.min(W/540,H/480,1.5),y=H*.87,gap=Math.max(W*.25,Math.min(W*.3,0));
 // 有面板時兩隻狗往外站，臉才不會被擋住
 const near=Math.min(gap,270*unit),far=Math.max(near,Math.min(W/2-105*unit,215+165*unit));
 off=lerp(off||far,fight?near:far,1-Math.exp(-dt*7));
 const xs=[W/2-off,W/2+off];
 const order=L.v<R.v?[[L,0],[R,1]]:[[R,1],[L,0]];
 for(const [d,i] of order){
  const dir=i?-1:1,a=fight?d.v:0,mood=mode==='end'&&winner?((winner==='L')===(i===0)?'win':'lose'):'';
  const hop=mood==='win'?Math.abs(Math.sin(t*7))*26:0,lunge=fight?Math.sin(t*18)*a*9*dir:0;
  dog(d,xs[i]+lunge,y-hop,unit*.92*d.s*(mood==='win'?1.25:mood==='lose'?.8:1),dir,a,t+i*1.7,mood);
  if(fight&&a>.18&&t>d.next){d.next=t+lerp(.7,.36,a);shout(d,xs[i]+dir*105*unit*d.s,y-125*unit*d.s,dir,a)}
 }
 bits=bits.filter(b=>(b.life-=dt)>0).slice(-140);
 for(const b of bits){b.x+=b.vx*dt;b.y+=b.vy*dt;g.globalAlpha=cl(b.life*2);
  if(b.k==='t'){g.save();g.translate(b.x,b.y);g.rotate(b.r);g.font=`${b.s}px Huninn,"Microsoft JhengHei",sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=b.s*.2;g.strokeStyle=INK;g.strokeText(b.w,0,0);g.fillStyle=b.c;g.fillText(b.w,0,0);g.restore()}
  else{b.vy+=600*dt;g.fillStyle=b.c;g.beginPath();g.arc(b.x,b.y,b.s,0,7);g.fill()}}
 g.globalAlpha=1;
 g.restore();
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
return{levels(l,r){L.v=l;R.v=r},mode(m,w=null){mode=m;winner=w;if(m!=='fight'){L.v=R.v=0;bits=[]}}};
})();
