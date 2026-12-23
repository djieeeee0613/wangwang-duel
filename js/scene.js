// 全部用 Canvas 向量畫，才能讓大小和表情跟著音量連續變化
const Scene=(()=>{
const cv=document.getElementById('cv');let g=cv.getContext('2d');
const INK='#2b1d14',calm=matchMedia('(prefers-reduced-motion: reduce)');
// 每隻狗：毛色、淺色處、耳朵色、立耳或垂耳、花紋
const DOGS=[
 {name:'豆花',fur:'#e8892b',light:'#ffe0b0',ear:'#a85414',up:0},
 {name:'鐵灰',fur:'#8fa3b8',light:'#eef3f8',ear:'#4d5f75',up:0},
 {name:'黑糖',fur:'#4a3a35',light:'#d9995a',ear:'#2f2421',up:1,brow:'#d9995a'},
 {name:'饅頭',fur:'#f6efe2',light:'#ffffff',ear:'#e3cfae',up:1},
 {name:'花捲',fur:'#f3ede4',light:'#ffffff',ear:'#8a5130',up:0,patch:'#8a5130'},
 {name:'芋頭',fur:'#9a86b8',light:'#eee6f7',ear:'#66527f',up:1,patch:'#7b669b'}];
const L={...DOGS[0],collar:'#c8322b',v:0,s:1,next:0},R={...DOGS[1],collar:'#3f7fc4',v:0,s:1,next:0};
let koAt=0,now=0;
let W=0,H=0,bits=[],mode='idle',winner=null,heat=0,off=0;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),st=(x,a,b)=>cl((x-a)/(b-a));
function size(){const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)}
addEventListener('resize',size);size();
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));a=p(a);b=p(b);return`#${a.map((v,i)=>Math.round(lerp(v,b[i],t)).toString(16).padStart(2,'0')).join('')}`};
function blob(fill,fn,w=5){g.beginPath();fn();g.fillStyle=fill;g.fill();if(w){g.lineWidth=w;g.strokeStyle=INK;g.stroke()}}
const ell=(x,y,a,b,r=0)=>g.ellipse(x,y,a,b,r,0,7);

// a = 兇的程度 0..1；原點在腳底、面向右
function dog(d,x,y,scale,face,a,t,mood){
 const open=mood==='lose'?0:st(a,.12,.8),rage=st(a,.6,.95),mad=st(a,.2,.7),sad=mood==='lose';
 const pump=Math.sin(t*(4+a*22))*(.012+a*.035);
 const fur=mix(d.fur,"#e0301e",rage*.15),far=mix(fur,INK,.2);
 g.save();g.translate(x,y);g.scale(face*scale*(1-pump),scale*(1+pump));g.lineJoin=g.lineCap='round';
 g.fillStyle='rgba(43,29,20,.25)';g.beginPath();ell(-10,2,105,14);g.fill();
 // 尾巴
 g.save();g.translate(-78,-70);g.rotate(sad?-1.9:mood==='win'?Math.sin(t*18)*.5:Math.sin(t*6)*.18*(1-mad)-mad*.1);
 blob(fur,()=>{g.moveTo(8,10);g.quadraticCurveTo(-45,-5,-36,-62);g.quadraticCurveTo(-10,-40,14,-14);g.closePath()});g.restore();
 // 後腿、身體、前腿
 blob(far,()=>g.roundRect(-74,-46,28,46,10));blob(far,()=>g.roundRect(18,-46,26,46,10));
 const body=()=>{g.moveTo(-88,-58);g.bezierCurveTo(-90,-112-mad*14,-10,-112-mad*10,38,-120);g.bezierCurveTo(72,-90,56,-30,20,-28);g.lineTo(-62,-28);g.quadraticCurveTo(-86,-34,-88,-58)};
 blob(fur,body);
 // 肚子的陰影
 g.save();g.beginPath();body();g.clip();blob('rgba(43,29,20,.13)',()=>ell(-24,-24,84,20),0);g.restore();
 if(d.patch)blob(d.patch,()=>ell(-34,-86,26,17,-.2),0);
 blob(d.light,()=>{g.moveTo(52,-92);g.quadraticCurveTo(58,-48,24,-34);g.quadraticCurveTo(14,-66,52,-92)},0);
 for(const [X,Y,w] of [[-52,-42,28],[38,-44,26]]){blob(fur,()=>g.roundRect(X,Y,w,2-Y,10));g.lineWidth=3;g.strokeStyle=INK;g.beginPath();for(const q of [.36,.66]){g.moveTo(X+w*q,-7);g.lineTo(X+w*q,-1)}g.stroke()}
 // 炸毛
 if(mad>.15)blob(mix(d.fur,d.ear,.45),()=>{g.moveTo(-76,-88);for(let i=0;i<6;i++){const X=-70+i*15;g.quadraticCurveTo(X-2,-98-mad*12,X-9,-102-mad*(22+(i%2)*7));g.quadraticCurveTo(X+8,-104-mad*8,X+12,-97)}g.closePath()},4);
 // 頭
 g.translate(44,-132+(sad?22:0));g.rotate(sad?.22:-open*.16+Math.sin(t*30)*rage*.03);
 blob(d.collar,()=>g.roundRect(-34,32,62,16,8));blob('#ffd35c',()=>ell(2,54+Math.sin(t*(5+a*20))*1.5,8,8),3.5);
 const ear=sad?.7:lerp(.1,-.75,mad);
 g.save();g.translate(-34,-34);g.rotate(ear);if(d.up)blob(d.ear,()=>{g.moveTo(-18,4);g.quadraticCurveTo(-34,-34,-20,-56);g.quadraticCurveTo(8,-40,20,-8);g.closePath()}),blob('#e79a90',()=>{g.moveTo(-9,-6);g.quadraticCurveTo(-21,-28,-15,-42);g.quadraticCurveTo(1,-30,7,-12);g.closePath()},0);else blob(d.ear,()=>{g.moveTo(-10,-6);g.quadraticCurveTo(-46,8,-34,56);g.quadraticCurveTo(-6,54,14,6);g.closePath()});g.restore();
 // 下顎與嘴巴內部
 if(open>.03){
  const o=open*48;
  blob(d.light,()=>{g.moveTo(-4,16);g.lineTo(66,18+o*.55);g.quadraticCurveTo(74,34+o*.8,50,36+o);g.quadraticCurveTo(10,42+o*.7,-12,26);g.closePath()});
  blob('#7a1420',()=>{g.moveTo(2,12);g.lineTo(68,12);g.lineTo(62,18+o*.6);g.quadraticCurveTo(40,28+o*.8,6,24);g.closePath()},4);
  blob('#f2788a',()=>ell(36,20+o*.48,20,5+o*.13,.2+open*.2),0);
  g.fillStyle='#fff';for(let i=0;i<3;i++){const X=30+i*12;g.beginPath();g.moveTo(X,17+o*.62);g.lineTo(X+5,17+o*.62-5-9*mad);g.lineTo(X+10,17+o*.62);g.fill()}
 }
 blob(fur,()=>ell(-2,-14,46,44));
 if(d.patch)blob(d.patch,()=>ell(-10,-30,24,20,.2),0);
 blob(d.light,()=>{g.moveTo(8,-14);g.quadraticCurveTo(40,-28,72,-16);g.quadraticCurveTo(88,-4,76,12);g.quadraticCurveTo(40,24,6,16);g.quadraticCurveTo(-4,0,8,-14)});
 // 上排牙齒
 if(mad>.1){g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=2.5;for(let i=0;i<4;i++){const X=22+i*13,l=(i===3||i===0?20:11)*mad;g.beginPath();g.moveTo(X,14);g.lineTo(X+5,15+l);g.lineTo(X+11,13);g.closePath();g.fill();g.stroke()}
  g.lineWidth=3;g.beginPath();for(let i=0;i<3;i++){g.moveTo(34+i*11,-12);g.lineTo(30+i*11,-3)}g.stroke()}
 else{g.lineWidth=4;g.strokeStyle=INK;g.beginPath();g.moveTo(70,8);g.quadraticCurveTo(48,sad?2:22,28,sad?18:8);g.stroke()}
 blob(INK,()=>ell(77,-14,11,9),0);g.fillStyle='rgba(255,255,255,.6)';g.beginPath();ell(74,-18,4,2.5);g.fill();
 // 鬍鬚點、腮紅、眨眼
 if(mad<.3){g.fillStyle=INK;for(const [X,Y] of [[44,-4],[52,1],[42,4]]){g.beginPath();ell(X,Y,1.7,1.7);g.fill()}blob('rgba(232,96,80,.32)',()=>ell(-14,-6,9,6),0)}
 const blink=a<.1&&!sad&&t%3.7<.13;
 // 眼睛
 for(const [ex,r] of [[-6,12],[28,11]]){
  if(blink){g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.arc(ex,-32,r*.8,.4,2.74);g.stroke();continue}
  blob(mix('#ffffff','#ffd23d',rage),()=>ell(ex,-28,r,r*(1-mad*.25)),3.5);
  blob(rage>.5?'#c00d0d':INK,()=>ell(ex+4,-27,lerp(7,3.4,mad),lerp(8,3.4,mad)),0);
  if(mad<.6){g.fillStyle='#fff';g.beginPath();ell(ex+6,-31,2.6,2.6);g.fill()}
  // 眉毛：壓低、向鼻子傾斜
  const dy=sad?-46:lerp(-47,-37,mad),k=sad?(ex<0?-6:-6):mad*11;
  g.strokeStyle=d.brow||INK;g.lineWidth=5+mad*4;g.beginPath();g.moveTo(ex-10-mad*3,dy-k);g.quadraticCurveTo(ex,dy-k*.2-(1-mad)*5,ex+10+mad*3,dy+k*.6);g.stroke();
 }
 if(sad)blob('#6fc3f0',()=>{const y=-10+(t*30%34);g.moveTo(-10,y-9);g.quadraticCurveTo(-20,y+7,-10,y+8);g.quadraticCurveTo(0,y+7,-10,y-9)},2.5);
 // 青筋
 if(rage>0){g.save();g.translate(-24,-52);g.scale(rage,rage);g.strokeStyle='#c00d0d';g.lineWidth=5;for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(4,13);g.quadraticCurveTo(4,4,13,4);g.stroke()}g.restore()}
 g.restore();
}
// 巷弄：兩戶人家隔著一道籬笆。越吵天色越紅、鄰居開燈探頭、鳥飛走
let away=0,foot=innerWidth<700?.955:.87;
function box(c,x,y,w,h,r=0,l=3){blob(c,()=>g.roundRect(x,y,w,h,r),l)}
function win(x,y,w,h,lit,who,t){
 box(lit>.05?mix('#7fa9ba','#ffe27a',lit):'#7fa9ba',x,y,w,h,2);
 if(who&&lit>.6){ // 被吵醒的鄰居
  g.save();g.beginPath();g.rect(x+2,y+2,w-4,h-4);g.clip();const k=st(lit,.6,1),Y=y+h*(1.35-k*.62)+Math.sin(t*9)*1.5;g.fillStyle='#4a2a22';g.beginPath();ell(x+w/2,Y,w*.2,h*.23);g.fill();g.beginPath();ell(x+w/2,Y+h*.5,w*.36,h*.3);g.fill();
  g.fillStyle='#fff';g.beginPath();ell(x+w*.44,Y-h*.03,w*.045,h*.045);ell(x+w*.58,Y-h*.03,w*.045,h*.045);g.fill();g.restore()}
 else{g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(x+w*.12,y+h*.6);g.lineTo(x+w*.42,y+4);g.lineTo(x+w*.6,y+4);g.lineTo(x+w*.12,y+h*.95);g.fill()}
 // 鐵窗
 g.strokeStyle=INK;g.lineWidth=1.8;g.beginPath();for(let i=1;i<5;i++){g.moveTo(x+w*i/5,y);g.lineTo(x+w*i/5,y+h)}g.moveTo(x,y+h*.5);g.lineTo(x+w,y+h*.5);g.stroke();
 box('#b9a88c',x-4,y+h,w+8,6,1,2.5);
}
// 左右兩棟用同一套畫法，side=-1 是左邊；u 是樓層尺寸
function house(side,w,y,u,h,t){
 const wall=mix(side<0?'#f2cfa0':'#bcd6cf',side<0?'#8d3a26':'#5d2f3a',h),x=side<0?-60:W-w,ww=w+60,top=y-u*3.1,E=side<0?w:W-w;
 // 屋頂水塔
 const tx=side<0?w*.42:W-w*.42;g.strokeStyle=INK;g.lineWidth=3;g.beginPath();for(const k of [-.2,.2]){g.moveTo(tx+u*k,top);g.lineTo(tx+u*k,top-u*.3)}g.stroke();
 box(mix('#d5dde0','#8a4a3c',h),tx-u*.3,top-u*.82,u*.6,u*.55,u*.1);g.beginPath();g.moveTo(tx-u*.3,top-u*.62);g.lineTo(tx+u*.3,top-u*.62);g.moveTo(tx-u*.3,top-u*.46);g.lineTo(tx+u*.3,top-u*.46);g.lineWidth=2;g.stroke();
 box(wall,x,top,ww,y-top+4);
 // 磁磚縫
 g.save();g.beginPath();g.rect(x,top,ww,y-top);g.clip();g.strokeStyle='rgba(43,29,20,.1)';g.lineWidth=1.5;g.beginPath();const q=u*.17;for(let i=0,Y=top+q;Y<y;Y+=q,i++){g.moveTo(x,Y);g.lineTo(x+ww,Y);for(let X=x+(i%2)*q;X<x+ww;X+=q*2){g.moveTo(X,Y);g.lineTo(X,Y+q)}}g.stroke();
 g.fillStyle='rgba(43,29,20,.12)';g.fillRect(side<0?E-u*.14:E,top,u*.14,y-top);g.restore();
 box(mix('#fff3dc','#a5553c',h),x-4,top-u*.09,ww+8,u*.17,2);
 box(mix('#fff3dc','#a5553c',h),x-4,top+u*1.5,ww+8,u*.1,2,2.5);
 // 窗戶由巷子往外排
 const vw=u*.72,vh=u*.68;for(let f=0;f<2;f++)for(let i=0;i<4;i++){const c=E+side*(u*.62+i*u*1.08);if(c<-vw||c>W+vw)break;const k=st(h,.18+((i*3+f*2+(side<0?0:1))%5)*.12,.4+((i*3+f*2+(side<0?0:1))%5)*.12);win(c-vw/2,top+u*(.36+f*1.55),vw,vh,k,(i+f)%2===0,t);
  if(f===0&&i%2===1)box('#e8e6df',c-u*.2,top+u*1.17,u*.4,u*.25,2,2.5);
  if(f===1){const Y=top+u*1.78,aw=vw+u*.16;blob(side<0?'#d8573c':'#3f8f7c',()=>{g.moveTo(c-aw/2+5,Y-u*.08);g.lineTo(c+aw/2-5,Y-u*.08);g.lineTo(c+aw/2,Y+u*.12);g.lineTo(c-aw/2,Y+u*.12);g.closePath()},2.5)}}
}
function cloud(x,y,s,c){g.fillStyle=c;g.beginPath();ell(x,y,46*s,15*s);g.closePath();ell(x-14*s,y-12*s,20*s,17*s);g.closePath();ell(x+12*s,y-17*s,25*s,21*s);g.fill()}
function background(t){
 const h=heat,y=H*.78,q=Math.hypot(W,H),still=calm.matches?0:t;
 const s=g.createLinearGradient(0,0,0,H);const two=(a,b,c)=>h<.4?mix(a,b,h/.4):mix(b,c,(h-.4)/.6);s.addColorStop(0,two('#86cbe6','#f7a13c','#5c0d1a'));s.addColorStop(.8,two('#f3f4d8','#ffe08a','#ff6a26'));g.fillStyle=s;g.fillRect(-60,-60,W+120,H+120);
 g.globalAlpha=1-h*.8;for(const [i,X,Y,z] of [[0,.2,.12,1.2],[1,.55,.07,.8],[2,.86,.2,1]])cloud(((X*W+still*(5+i*2)+120)%(W+240))-120,H*Y+20,z*Math.min(1.3,W/700+.4),'rgba(255,255,255,.85)');g.globalAlpha=1;
 // 遠方樓房剪影
 g.fillStyle=two('#a9d3d6','#eda650','#8c1f22');const n=Math.ceil(W/64)+1;for(let i=0;i<n;i++){const z=H*(.13+((i*37)%11)/70);g.fillRect(i*64-10,y-z-H*.1,58,z+H*.1);if(i%3===0)g.fillRect(i*64+14,y-z-H*.1-14,14,16)}
 // 放射狀速度線，中心留空
 if(h>.12){const cy=H*.55,G=g.createRadialGradient(W/2,cy,q*.08,W/2,cy,q*.6);G.addColorStop(0,'rgba(255,226,120,0)');G.addColorStop(1,`rgba(255,226,120,${h*.42})`);g.save();g.translate(W/2,cy);g.rotate(still*.25);g.translate(-W/2,-cy);g.fillStyle=G;for(let i=0;i<18;i++){const a=i*Math.PI/9,k=i%2?.035:.075;g.beginPath();g.moveTo(W/2,cy);g.lineTo(W/2+Math.cos(a-k)*q,cy+Math.sin(a-k)*q);g.lineTo(W/2+Math.cos(a+k)*q,cy+Math.sin(a+k)*q);g.fill()}g.restore()}
 const u=Math.min(H*.17,130),hw=Math.max(W*.24,Math.min(W*.3,u*2.2));
 // 電線與麻雀
 const wy=y-u*3.4;g.strokeStyle=INK;g.lineWidth=2;for(const k of [0,.13]){g.beginPath();g.moveTo(-60,wy+u*k);g.quadraticCurveTo(W/2,wy+u*(k+.55),W+60,wy+u*k);g.stroke()}
 away=h>.22?Math.min(3,away+.02):h<.05?Math.max(0,away-.03):away;
 for(let i=0;i<4;i++){const p=.4+i*.055+(i>1?.03:0),X=W*p+(i-1.5)*away*170,Y=wy+u*.55*2*p*(1-p)-6-away*away*130-away*60,f=away>0?Math.sin(t*26+i)*9:0;if(Y<-40)continue;
  g.fillStyle='#5b4334';g.beginPath();ell(X,Y,8,7);g.closePath();ell(X+5,Y-6,5,5);g.fill();g.strokeStyle='#5b4334';g.lineWidth=4;g.beginPath();g.moveTo(X-1,Y-2);g.lineTo(X-11,Y+(away>0?-f:4));g.stroke();g.fillStyle='#ffd35c';g.beginPath();g.moveTo(X+9,Y-7);g.lineTo(X+14,Y-5);g.lineTo(X+9,Y-4);g.fill()}
 house(-1,hw,y,u,h,t);house(1,hw,y,u,h,t);
 // 籬笆：木紋、釘子
 const fw=46,fh=Math.min(104,H*.145),wood=mix('#fffaf0','#8a3527',h),dark=mix('#e6d9c0','#6b241c',h);
 box(dark,-60,y-fh*.72,W+120,11,0,2.5);box(dark,-60,y-fh*.3,W+120,11,0,2.5);
 for(let x=-60,i=0;x<W+60;x+=fw,i++){const e=((i*7)%5-2)*1.6;blob(wood,()=>{g.moveTo(x+6,y);g.lineTo(x+6,y-fh+14+e);g.lineTo(x+fw/2,y-fh+e);g.lineTo(x+fw-6,y-fh+14+e);g.lineTo(x+fw-6,y);g.closePath()},3);
  g.fillStyle=dark;g.fillRect(x+fw-13,y-fh+18+e,5.500,fh-20-e);g.fillStyle=INK;for(const k of [.67,.25]){g.beginPath();g.arc(x+fw/2-2,y-fh*k,1.9,0,7);g.fill()}
  if(i%4===1){g.strokeStyle='rgba(43,29,20,.3)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+15,y-fh*.55);g.quadraticCurveTo(x+18,y-fh*.45,x+15,y-fh*.36);g.stroke()}}
 // 路面、水溝蓋、裂縫、雜草
 g.fillStyle=mix('#d9cdb4','#4a1d17',h);g.fillRect(-60,y,W+120,H-y+60);box(mix('#efe6d2','#6b2a20',h),-60,y,W+120,Math.max(7,H*.014),0,2.5);
 g.strokeStyle='rgba(43,29,20,.2)';g.lineWidth=2;const gy=y+(H-y)*.72,gx=W/2,gw=Math.min(54,W*.1);g.fillStyle='rgba(43,29,20,.16)';g.beginPath();ell(gx,gy,gw,gw*.26);g.fill();g.stroke();g.beginPath();for(let i=-2;i<3;i++){g.moveTo(gx+i*gw*.3-5,gy-gw*.13);g.lineTo(gx+i*gw*.3+5,gy+gw*.13)}g.stroke();
 g.beginPath();for(const X of [.13,.36,.7,.93]){g.moveTo(W*X,y+(H-y)*.45);g.lineTo(W*X+16,y+(H-y)*.53);g.lineTo(W*X+9,y+(H-y)*.63);g.lineTo(W*X+24,y+(H-y)*.72)}g.stroke();
 g.strokeStyle=mix('#5f9a48','#7a3a1c',h);g.lineWidth=3;g.lineCap='round';g.beginPath();for(let i=0;i<W/90;i++){const X=i*90+((i*53)%40),w=Math.sin(still*2+i)*2;for(const k of [-6,0,6]){g.moveTo(X+k*.5,y+3);g.lineTo(X+k+w,y-9-(k?0:5))}}g.stroke();
 // 盆栽
 for(const [X,c] of [[W/2-fw*.6,'#c8643c'],[W/2+fw*.7,'#4b7f9c']]){blob(mix('#6fae55','#8a4a24',h),()=>{for(let i=-2;i<3;i++){const Z=Math.sin(still*1.6+i)*1.5;g.moveTo(X,y-15);g.quadraticCurveTo(X+i*7-5,y-34,X+i*11+Z,y-42+Math.abs(i)*7);g.quadraticCurveTo(X+i*7+6,y-28,X,y-15)}},2.5);blob(mix(c,'#5b1f14',h*.6),()=>{g.moveTo(X-15,y-18);g.lineTo(X+15,y-18);g.lineTo(X+10,y+7);g.lineTo(X-10,y+7);g.closePath()},3)}
}
function shout(d,x,y,dir,a){
 const w=a>.8?'汪汪汪！':a>.5?'汪汪！':'汪！';
 bits.push({k:'t',w,x:x-dir*(H<480?130:62)*d.u,y:Math.max(H<480?128:178,y-105*d.u),vx:dir*(Math.random()*30-10),vy:-(8+Math.random()*28*a),life:.8,s:(20+a*36)*Math.min(1,W/700+.25,H/620),c:a>.7?'#ff3b22':'#fff',r:(Math.random()-.5)*.5});
 for(let i=0;i<1+a*3;i++)bits.push({k:'w',x,y,dir,life:.45+i*.07,max:.45+i*.07,s:(26+i*20)*d.u,c:a>.7?'#ffd23d':'#fff'});
 for(let i=0;i<a*9;i++)bits.push({k:'p',x,y,vx:dir*(120+Math.random()*360*a),vy:(Math.random()-.65)*300,life:.7,s:3+Math.random()*6,c:a>.6?'#ffd23d':'#d6f1ff'});
}
let last=0;
function frame(ms){
 now=ms/1000;const t=now,dt=Math.min(.05,t-last);last=t;
 const fight=mode==='fight';
 for(const d of [L,R]){d.s=lerp(d.s,fight?1+d.v*.85:1,1-Math.exp(-dt*9))}
 heat=lerp(heat,fight?cl((L.v+R.v)*.42+Math.max(L.v,R.v)*.3):0,1-Math.exp(-dt*3));
 g.save();
 if(fight&&!calm.matches){const k=Math.pow(heat,2)*20;g.translate((Math.random()-.5)*k,(Math.random()-.5)*k)}
 background(t);
 const unit=Math.min(W/(W<700?530:540),H/480,1.5),gap=W*(W<700?.335:.25);
 // 有面板時兩隻狗往外站，臉才不會被擋住
 const near=Math.min(gap,270*unit),far=Math.max(near,Math.min(W/2-105*unit,215+165*unit));
 off=lerp(off||far,fight||mode==='ko'?near:far,1-Math.exp(-dt*7));
 foot=lerp(foot,fight||mode==='ko'||W>=700?.87:.955,1-Math.exp(-dt*7));const y=H*foot,xs=[W/2-off,W/2+off];
 const order=L.v<R.v?[[L,0],[R,1]]:[[R,1],[L,0]];
 for(const [d,i] of order){
  const dir=i?-1:1,a=fight?d.v:0,mood=(mode==='end'||mode==='ko')&&winner?((winner==='L')===(i===0)?'win':'lose'):'';
  const k=mode==='ko'&&mood==='lose'?t-koAt:0;
  if(k){g.save();const X=xs[i]-dir*k*W*.3,Y=y-70*unit-Math.sin(Math.min(1,k/1.2)*Math.PI)*H*.3;g.translate(X,Y);g.rotate(-dir*k*9);dog(d,0,70*unit,unit*.92*d.s,dir,0,t,'lose');g.restore();continue}
  const hop=mood==='win'?Math.abs(Math.sin(t*7))*26:0,lunge=fight?Math.sin(t*18)*a*9*dir:0;
  dog(d,xs[i]+lunge,y-hop,unit*.92*d.s*(mood==='win'?1.25:mood==='lose'?.8:1),dir,a,t+i*1.7,mood);
  if(fight&&a>.18&&t>d.next){d.next=t+lerp(.75,.45,a);d.u=unit*d.s;shout(d,xs[i]+dir*105*unit*d.s,y-125*unit*d.s,dir,a)}
 }
 bits=bits.filter(b=>(b.life-=dt)>0).slice(-140);
 for(const b of bits){b.x+=b.vx*dt;b.y+=b.vy*dt;g.globalAlpha=cl(b.life*2);
  if(b.k==='t'){g.save();g.translate(b.x,b.y);g.rotate(b.r);g.font=`${b.s}px Huninn,"Microsoft JhengHei",sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=b.s*.2;g.strokeStyle=INK;g.strokeText(b.w,0,0);g.strokeText(b.w,0,b.s*.07);g.fillStyle=b.c;g.fillText(b.w,0,0);g.restore()}
  else if(b.k==='w'){const k=1-b.life/b.max;g.lineCap='round';for(const [z,c] of [[9,INK],[4.5,b.c]]){g.strokeStyle=c;g.lineWidth=z;g.beginPath();g.arc(b.x,b.y,b.s*(1+k*.9),b.dir>0?-.55:Math.PI-.55,b.dir>0?.55:Math.PI+.55);g.stroke()}}
  else if(b.k==='c'){b.vy=Math.min(170,b.vy+260*dt);g.save();g.translate(b.x+Math.sin(t*4+b.r)*8,b.y);g.rotate(b.r+t*3);g.scale(1,Math.cos(t*7+b.r));g.fillStyle=b.c;g.fillRect(-b.s,-b.s*.55,b.s*2,b.s*1.1);g.restore()}
  else{b.vy+=600*dt;g.fillStyle=b.c;g.beginPath();g.arc(b.x,b.y,b.s,0,7);g.fill()}}
 g.globalAlpha=1;
 if(mode==='ko'&&!calm.matches){g.fillStyle=`rgba(255,255,255,${cl(.8-(t-koAt)*4)})`;g.fillRect(-60,-60,W+120,H+120)}
 g.restore();
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// 戰報圖：把畫布換成離屏的，沿用同一套畫法
function wrap(c,s,max){const o=[''];for(const ch of s){if(c.measureText(o[o.length-1]+ch).width>max)o.push('');o[o.length-1]+=ch}return o}
function card({title,slogan,nameL,nameR,win,sub}){
 const c=document.createElement('canvas');c.width=c.height=1080;
 const keep=[g,W,H,heat];g=c.getContext('2d');W=H=1080;heat=.55;
 try{
  background(1);
  dog(L,290,930,win>=0?2.1:1.3,1,win>0?1:win?0:.6,1,win<0?'lose':'');dog(R,800,930,win<=0?2.1:1.3,-1,win<0?1:win?0:.6,1,win>0?'lose':'');
  const T=(s,x,y,z,f='#fff')=>{g.font=z+'px Huninn,"Microsoft JhengHei",sans-serif';g.textAlign='center';g.lineJoin='round';g.lineWidth=z*.22;g.strokeStyle=INK;g.strokeText(s,x,y);g.fillStyle=f;g.fillText(s,x,y)};
  T(title,540,130,96,'#ffd35c');g.font='52px Huninn,"Microsoft JhengHei",sans-serif';
  wrap(g,slogan,920).forEach((s,i)=>T(s,540,225+i*66,52));T(sub,540,385,36);
  T(nameL,270,1010,44);T(nameR,810,1010,44);T('隔壁狂吠',540,1055,30,'#ffd35c');
 }finally{[g,W,H,heat]=keep}
 return c;
}
// 選角與對戰列用的大頭貼
function portrait(c,i,a=0,flip=false){
 const S=c.width=c.height=168,z=S/152,keep=g;g=c.getContext('2d');
 try{dog({...DOGS[i],collar:flip?'#3f7fc4':'#c8322b'},flip?S/2+58*z:S/2-58*z,S/2+139*z,z,flip?-1:1,a,1,'')}finally{g=keep}
}
function confetti(){if(!calm.matches)for(let i=0;i<70;i++)bits.push({k:'c',x:Math.random()*W,y:-20-Math.random()*H*.5,vx:(Math.random()-.5)*50,vy:90+Math.random()*80,life:3+Math.random()*2.5,s:4+Math.random()*5,r:Math.random()*6,c:['#e8892b','#ffd35c','#3f7fc4','#d8573c','#59b95a'][i%5]})}
return{DOGS,card,portrait,pick(side,i){Object.assign(side==='L'?L:R,{brow:0,patch:0},DOGS[i]||DOGS[0])},levels(l,r){L.v=l;R.v=r},
 mode(m,w=null){mode=m;winner=w;if(m==='ko')koAt=now;if(m!=='fight'){L.v=R.v=0;if(m!=='ko')bits=[];if(m==='end'&&w==='L')confetti()}}};
})();
