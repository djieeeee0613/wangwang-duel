// 場景：巷弄、兩隻狗的站位、汪聲特效。狗本身的造型和動作在 dogs.js
// 全部用 Canvas 向量畫，才能讓大小和表情跟著音量連續變化
const Scene=(()=>{
const cv=document.getElementById('cv');let g=cv.getContext('2d');
const {LIST,mix,lerp,cl}=Dogs,INK='#2b1d14',calm=matchMedia('(prefers-reduced-motion: reduce)');
const L={i:0,collar:'#c8322b',v:0,s:1,x:0,act:Dogs.actor(1)},R={i:1,collar:'#3f7fc4',v:0,s:1,x:0,act:Dogs.actor(2)};
let koAt=0,now=0,faces=null,tick=0,jolt=0,yap=4;
let W=0,H=0,bits=[],mode='idle',winner=null,heat=0,off=0;
const st=(x,a,b)=>cl((x-a)/(b-a)),pickOne=a=>a[Math.floor(Math.random()*a.length)];
function size(){const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)}
addEventListener('resize',size);size();
function blob(fill,fn,w=5){g.beginPath();fn();g.fillStyle=fill;g.fill();if(w){g.lineWidth=w;g.strokeStyle=INK;g.stroke()}}
const ell=(x,y,a,b,r=0)=>g.ellipse(x,y,a,b,r,0,7);

// 把狗放到場景上，s 是倍率、dir 是面向；回傳嘴巴和頭在畫面上的位置
function put(d,x,y,s,dir,p,rot=0){
 p.heat=heat;const {sq=0,dy=0}=p,air=cl(-dy/90);
 if(!rot){g.fillStyle=`rgba(43,29,20,${.27*(1-air*.6)})`;g.beginPath();ell(x+dir*4*s,y+s,(98+p.lean)*s*(1-air*.35),12*s*(1-air*.35));g.fill()}
 const paint=(X,Y)=>{g.save();g.translate(X,Y);if(rot){g.translate(0,-80*s);g.rotate(rot);g.translate(0,80*s)}g.scale(dir*s*(1-sq),s*(1+sq));d.o=Dogs.draw(g,LIST[d.i],p,{collar:d.collar,z:s});g.restore()};
 if(lite===1&&!rot){ // 省電：輪到的那隻重畫在自己的畫布上，另一隻貼上一張
  const k=g.getTransform().a,c=d.pic||=document.createElement('canvas'),w=Math.ceil(420*s/40)*40,h=Math.ceil(380*s/40)*40,Y=y+dy*s;
  if(!d.o||c.at!==w||tick%2===(d===L?0:1)){c.at=w;if(c.width<w*k||c.height<h*k){c.width=w*k;c.height=h*k}const keep=g;g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(k,0,0,k,0,0);d.ox=w*.5-dir*20*s;d.oy=h*.88;try{paint(d.ox,d.oy)}finally{g=keep}}
  g.drawImage(c,Math.round((x-d.ox)*k)/k,Math.round((Y-d.oy)*k)/k,c.width/k,c.height/k);
 }else paint(x,y+dy*s);
 const at=([a,b])=>[x+dir*a*(1-sq)*s,y+(dy+b*(1+sq))*s];return{mouth:at(d.o.mouth),head:at(d.o.head),s};
}
// 巷弄：兩戶人家隔著一道籬笆。越吵天色越紅、鄰居開燈探頭、鳥飛走
let away=0,foot=innerWidth<700?1-20/innerHeight:.87,seat=null;
function box(c,x,y,w,h,r=0,l=3){blob(c,()=>g.roundRect(x,y,w,h,r),l)}
// 樓層尺寸 u、房子寬 hw、地面高度 y
const town=()=>{const u=Math.min(H*.17,130);return{y:H*.78,u,hw:Math.max(W*.24,Math.min(W*.3,u*2.2))}};
// 窗戶由巷子往外排：[x, y, 第幾扇, 樓層, 開燈的時機]
function windows(side){
 const {y,u,hw}=town(),top=y-u*3.1,E=side<0?hw:W-hw,vw=u*.72,o=[];
 for(let f=0;f<2;f++)for(let i=0;i<4;i++){const c=E+side*(u*.62+i*u*1.08);if(c<-vw||c>W+vw)break;o.push([c-vw/2,top+u*(.36+f*1.55),i,f,.18+((i*3+f*2+(side<0?0:1))%5)*.12])}
 return o;
}
// 玻璃裡面會動，每一格都畫；窗框、鐵窗在 street() 裡
function glass([x,y,i,f,on],h,t){
 const {u}=town(),w=u*.72,z=u*.68,lit=st(h,on,on+.22);g.fillStyle=lit>.05?mix('#7fa9ba','#ffe27a',lit):'#7fa9ba';g.fillRect(x,y,w,z);
 if((i+f)%2===0&&lit>.6){ // 被吵醒的鄰居
  const k=st(lit,.6,1),X=x+w/2,Y=y+z*(1.35-k*.62)+Math.sin(t*9)*1.5;g.fillStyle='#4a2a22';g.beginPath();ell(X,Y,w*.2,z*.23);g.fill();g.beginPath();g.ellipse(X,y+z,w*.36,Math.max(1,y+z*.82-Y),0,Math.PI,0);g.fill();
  g.fillStyle='#fff';g.beginPath();ell(x+w*.44,Y-z*.03,w*.045,z*.045);ell(x+w*.58,Y-z*.03,w*.045,z*.045);g.fill()}
 else{g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(x+w*.12,y+z*.6);g.lineTo(x+w*.42,y+4);g.lineTo(x+w*.6,y+4);g.lineTo(x+w*.12,y+z*.95);g.fill()}
}
// 左右兩棟用同一套畫法，side=-1 是左邊
function house(side,h){
 const {y,u,hw:w}=town(),wall=mix(side<0?'#f2cfa0':'#bcd6cf',side<0?'#8d3a26':'#5d2f3a',h),x=side<0?-60:W-w,ww=w+60,top=y-u*3.1,E=side<0?w:W-w;
 // 屋頂水塔
 const tx=side<0?w*.42:W-w*.42;g.strokeStyle=INK;g.lineWidth=3;g.beginPath();for(const k of [-.2,.2]){g.moveTo(tx+u*k,top);g.lineTo(tx+u*k,top-u*.3)}g.stroke();
 box(mix('#d5dde0','#8a4a3c',h),tx-u*.3,top-u*.82,u*.6,u*.55,u*.1);g.beginPath();g.moveTo(tx-u*.3,top-u*.62);g.lineTo(tx+u*.3,top-u*.62);g.moveTo(tx-u*.3,top-u*.46);g.lineTo(tx+u*.3,top-u*.46);g.lineWidth=2;g.stroke();
 box(wall,x,top,ww,y-top+4);
 // 磁磚縫
 g.save();g.beginPath();g.rect(x,top,ww,y-top);g.clip();g.strokeStyle='rgba(43,29,20,.1)';g.lineWidth=1.5;g.beginPath();const q=u*.17;for(let i=0,Y=top+q;Y<y;Y+=q,i++){g.moveTo(x,Y);g.lineTo(x+ww,Y);for(let X=x+(i%2)*q;X<x+ww;X+=q*2){g.moveTo(X,Y);g.lineTo(X,Y+q)}}g.stroke();
 g.fillStyle='rgba(43,29,20,.12)';g.fillRect(side<0?E-u*.14:E,top,u*.14,y-top);g.restore();
 box(mix('#fff3dc','#a5553c',h),x-4,top-u*.09,ww+8,u*.17,2);
 box(mix('#fff3dc','#a5553c',h),x-4,top+u*1.5,ww+8,u*.1,2,2.5);
 // 窗戶挖空，玻璃畫在這一層後面
 const vw=u*.72,vh=u*.68;for(const [X,Y,i,f] of windows(side)){const c=X+vw/2;
  g.clearRect(X,Y,vw,vh);g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.roundRect(X,Y,vw,vh,2);g.stroke();
  g.lineWidth=1.8;g.beginPath();for(let k=1;k<5;k++){g.moveTo(X+vw*k/5,Y);g.lineTo(X+vw*k/5,Y+vh)}g.moveTo(X,Y+vh*.5);g.lineTo(X+vw,Y+vh*.5);g.stroke();
  box('#b9a88c',X-4,Y+vh,vw+8,6,1,2.5);
  if(f===0&&i%2===1)box('#e8e6df',c-u*.2,top+u*1.17,u*.4,u*.25,2,2.5);
  if(f===1){const Y=top+u*1.78,aw=vw+u*.16;blob(side<0?'#d8573c':'#3f8f7c',()=>{g.moveTo(c-aw/2+5,Y-u*.08);g.lineTo(c+aw/2-5,Y-u*.08);g.lineTo(c+aw/2,Y+u*.12);g.lineTo(c-aw/2,Y+u*.12);g.closePath()},2.5)}}
}
function cloud(x,y,s,c){g.fillStyle=c;g.beginPath();ell(x,y,46*s,15*s);g.closePath();ell(x-14*s,y-12*s,20*s,17*s);g.closePath();ell(x+12*s,y-17*s,25*s,21*s);g.fill()}
// 不會動的那一層：房子、籬笆、路面。h 是天色有多紅
function street(h){
 const {y,u,hw}=town();house(-1,h);house(1,h);
 // 籬笆：木紋、釘子
 const fw=46,fh=Math.min(104,H*.145),wood=mix('#fffaf0','#8a3527',h),dark=mix('#e6d9c0','#6b241c',h);
 box(dark,-60,y-fh*.72,W+120,11,0,2.5);box(dark,-60,y-fh*.3,W+120,11,0,2.5);
 for(let x=-60,i=0;x<W+60;x+=fw,i++){const e=((i*7)%5-2)*1.6;blob(wood,()=>{g.moveTo(x+6,y);g.lineTo(x+6,y-fh+14+e);g.lineTo(x+fw/2,y-fh+e);g.lineTo(x+fw-6,y-fh+14+e);g.lineTo(x+fw-6,y);g.closePath()},3);
  g.fillStyle=dark;g.fillRect(x+fw-13,y-fh+18+e,5.5,fh-20-e);g.fillStyle=INK;for(const k of [.67,.25]){g.beginPath();g.arc(x+fw/2-2,y-fh*k,1.9,0,7);g.fill()}
  if(i%4===1){g.strokeStyle='rgba(43,29,20,.3)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+15,y-fh*.55);g.quadraticCurveTo(x+18,y-fh*.45,x+15,y-fh*.36);g.stroke()}}
 // 路面、水溝蓋、裂縫
 g.fillStyle=mix('#d9cdb4','#4a1d17',h);g.fillRect(-60,y,W+120,H-y+60);box(mix('#efe6d2','#6b2a20',h),-60,y,W+120,Math.max(7,H*.014),0,2.5);
 g.strokeStyle='rgba(43,29,20,.2)';g.lineWidth=2;const gy=y+(H-y)*.72,gx=W/2,gw=Math.min(54,W*.1);g.fillStyle='rgba(43,29,20,.16)';g.beginPath();ell(gx,gy,gw,gw*.26);g.fill();g.stroke();g.beginPath();for(let i=-2;i<3;i++){g.moveTo(gx+i*gw*.3-5,gy-gw*.13);g.lineTo(gx+i*gw*.3+5,gy+gw*.13)}g.stroke();
 g.beginPath();for(const X of [.13,.36,.7,.93]){g.moveTo(W*X,y+(H-y)*.45);g.lineTo(W*X+16,y+(H-y)*.53);g.lineTo(W*X+9,y+(H-y)*.63);g.lineTo(W*X+24,y+(H-y)*.72)}g.stroke();
}
// 街景只畫兩張存起來：白天和最紅的時候，中間的天色用疊的。四周多留一點，畫面震動才不會露邊
const EDGE=24;let sheets=null;
function layer(h){
 const d=g.getTransform().a,key=[W,H,d].join();
 if(sheets?.key!==key){sheets={key};for(const k of [0,1]){const c=document.createElement('canvas'),keep=g;c.width=(W+EDGE*2)*d;c.height=(H+EDGE*2)*d;g=c.getContext('2d');g.setTransform(d,0,0,d,EDGE*d,EDGE*d);try{street(k)}finally{g=keep}sheets[k]=c}}
 const put=k=>g.drawImage(sheets[k],-EDGE,-EDGE,sheets[k].width/d,sheets[k].height/d);
 if(h<.996)put(0);if(h>.004){g.globalAlpha=h;put(1);g.globalAlpha=1}
}
function background(t){
 const h=heat,{y,u,hw}=town(),q=Math.hypot(W,H),still=calm.matches?0:t;
 // 天空用一條條的純色疊出漸層，看起來一樣但快很多
 const two=(a,b,c)=>h<.4?mix(a,b,h/.4):mix(b,c,(h-.4)/.6),hi=two('#86cbe6','#f7a13c','#5c0d1a'),lo=two('#f3f4d8','#ffe08a','#ff6a26');for(let Y=0;Y<y+2;Y+=3){g.fillStyle=mix(hi,lo,Y/H/.8);g.fillRect(-60,Y?Y:-60,W+120,Y?3:63)}
 g.globalAlpha=1-h*.8;for(const [i,X,Y,z] of [[0,.2,.12,1.2],[1,.55,.07,.8],[2,.86,.2,1]])cloud(((X*W+still*(5+i*2)+120)%(W+240))-120,H*Y+20,z*Math.min(1.3,W/700+.4),'rgba(255,255,255,.85)');g.globalAlpha=1;
 // 遠方樓房剪影
 g.fillStyle=two('#a9d3d6','#eda650','#8c1f22');const n=Math.ceil(W/64)+1;for(let i=0;i<n;i++){const z=H*(.13+((i*37)%11)/70);g.fillRect(i*64-10,y-z-H*.1,58,z+H*.1);if(i%3===0)g.fillRect(i*64+14,y-z-H*.1-14,14,16)}
 // 放射狀速度線，中心留空；往下的會被籬笆和路面蓋住，不用畫
 if(h>.12&&lite!==1){const cx=W/2,cy=H*.55,G=g.createRadialGradient(cx,cy,q*.08,cx,cy,q*.6);G.addColorStop(0,'rgba(255,226,120,0)');G.addColorStop(1,`rgba(255,226,120,${h*.42})`);g.fillStyle=G;g.beginPath();for(let i=0;i<18;i++){const a=i*Math.PI/9+still*.25,k=i%2?.035:.075;if(Math.sin(a)>.42)continue;g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a-k)*q,cy+Math.sin(a-k)*q);g.lineTo(cx+Math.cos(a+k)*q,cy+Math.sin(a+k)*q);g.closePath()}g.fill()}
 // 電線與麻雀
 const wy=y-u*3.4;g.strokeStyle=INK;g.lineWidth=2;for(const k of [0,.13]){g.beginPath();g.moveTo(-60,wy+u*k);g.quadraticCurveTo(W/2,wy+u*(k+.55),W+60,wy+u*k);g.stroke()}
 away=h>.22?Math.min(3,away+.02):h<.05?Math.max(0,away-.03):away;
 for(let i=0;i<4;i++){const p=.4+i*.055+(i>1?.03:0),X=W*p+(i-1.5)*away*170,Y=wy+u*.55*2*p*(1-p)-6-away*away*130-away*60,f=away>0?Math.sin(t*26+i)*9:0;if(Y<-40)continue;
  g.fillStyle='#5b4334';g.beginPath();ell(X,Y,8,7);g.closePath();ell(X+5,Y-6,5,5);g.fill();g.strokeStyle='#5b4334';g.lineWidth=4;g.beginPath();g.moveTo(X-1,Y-2);g.lineTo(X-11,Y+(away>0?-f:4));g.stroke();g.fillStyle='#ffd35c';g.beginPath();g.moveTo(X+9,Y-7);g.lineTo(X+14,Y-5);g.lineTo(X+9,Y-4);g.fill()}
 for(const side of [-1,1])for(const w of windows(side))glass(w,h,t);
 layer(h);
 // 雜草、盆栽
 g.strokeStyle=mix('#5f9a48','#7a3a1c',h);g.lineWidth=3;g.lineCap='round';g.beginPath();for(let i=0;i<W/90;i++){const X=i*90+((i*53)%40),w=Math.sin(still*2+i)*2;for(const k of [-6,0,6]){g.moveTo(X+k*.5,y+3);g.lineTo(X+k+w,y-9-(k?0:5))}}g.stroke();
 for(const [X,c] of [[W/2-28,'#c8643c'],[W/2+32,'#4b7f9c']]){blob(mix('#6fae55','#8a4a24',h),()=>{for(let i=-2;i<3;i++){const Z=Math.sin(still*1.6+i)*1.5;g.moveTo(X,y-15);g.quadraticCurveTo(X+i*7-5,y-34,X+i*11+Z,y-42+Math.abs(i)*7);g.quadraticCurveTo(X+i*7+6,y-28,X,y-15)}},2.5);blob(mix(c,'#5b1f14',h*.6),()=>{g.moveTo(X-15,y-18);g.lineTo(X+15,y-18);g.lineTo(X+10,y+7);g.lineTo(X-10,y+7);g.closePath()},3)}
}
// 描邊的字很花時間，叫的那一刻畫成圖，之後每一格貼上去就好
function label(w,z,color){
 const d=g.getTransform().a,c=document.createElement('canvas'),p=c.getContext('2d');c.width=z*(w.length*1.06+.5)*d;c.height=z*1.65*d;p.scale(d,d);p.translate(c.width/d/2,z*1.15);
 p.font=`${z}px Huninn,"Microsoft JhengHei",sans-serif`;p.textAlign='center';p.lineJoin='round';p.lineWidth=z*.2;p.strokeStyle=INK;p.strokeText(w,0,z*.07);p.strokeText(w,0,0);p.fillStyle=color;p.fillText(w,0,0);
 return{c,w:c.width/d,h:c.height/d,y:-z*1.15};
}
// 叫一聲：聲波、口水從嘴巴噴出去，字放在後腦上方才不會擋到臉。long 是一直沒停的長音
function shout({mouth:[x,y],head:[hx,hy],s},dir,k,rage,long){
 const hot=rage>.6&&k>.7,w=long?(k>.6?'嗷嗚～～':'嗷～'):k<.5?'汪':hot?pickOne(['汪！！','汪！！','吼！']):'汪！',z=(20+k*38)*Math.min(1,W/700+.25,H/620);
 for(const b of bits)if(b.k==='t'&&b.dir===dir){b.life=Math.min(b.life,.2);b.vy-=120}
 bits.push({k:'t',img:label(w,z,hot?'#ff3b22':'#fff'),dir,x:hx-dir*(W<H?60:96)*s,y:Math.max(H<480?142:W<700?190:164,hy-(W<H?122:60)*s),vx:-dir*(10+Math.random()*20),vy:-(12+k*22),life:.75,max:.75,r:-dir*(.06+Math.random()*.16)});
 for(let i=0;i<1+k*2.6;i++)bits.push({k:'w',x:x+dir*4*s,y,dir,life:.3+i*.09,max:.3+i*.09,s:(18+i*13)*s,c:hot?'#ffd23d':'#fff'});
 if(!calm.matches)for(let i=0;i<k*9-1;i++)bits.push({k:'p',x,y:y+6*s,vx:dir*(130+Math.random()*340*k),vy:-(Math.random()*.9+.1)*260*k,life:.65,s:(1.8+Math.random()*3)*Math.min(1.5,s),c:'#d6f1ff'});
}
// 落地揚起的灰塵：幾個圓連成一朵小雲；被吠倒時噴出的星星
function dust(x,y,s,dir,k){for(const [o,v] of [[78,46],[8,-40]])bits.push({k:'d',x:x+dir*o*s,y:y+1,vx:dir*v*s,vy:-6,life:.34,max:.34,s:(7+k*5)*s,dir:Math.sign(dir*v)})}
function stars(x,y,s){for(let i=0;i<9;i++){const a=i*.7,v=220+Math.random()*200;bits.push({k:'s',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,life:.9,s:(8+Math.random()*7)*s,r:a})}}
// 背景動得慢，隔一格重畫一次，中間用上一張
const back=document.createElement('canvas').getContext('2d');let backOf='';
function backdrop(t){
 const d=g.getTransform().a,key=[W,H,d].join(),c=back.canvas,keep=g;
 if(key!==backOf||tick%(lite===1?3:2)===0){if(key!==backOf){backOf=key;c.width=(W+EDGE*2)*d;c.height=(H+EDGE*2)*d}g=back;g.setTransform(d,0,0,d,EDGE*d,EDGE*d);try{background(t)}finally{g=keep}}
 g.drawImage(c,-EDGE,-EDGE,c.width/d,c.height/d);
}
// 對戰時跑不動（一秒不到 55 格）就讓兩隻狗輪流重畫；試兩次都沒變快，代表是螢幕本來就慢，改回來
let lite=0,span=0,laps=0,before=0,fails=0;
function pace(dt){
 if(lite<0||dt>.2)return;span+=dt;if(++laps<36)return;const avg=span/laps;span=laps=0;
 if(!lite){if(avg>.0182){lite=1;before=avg}}else if(before){if(avg>.0182&&avg>before*.96)lite=++fails>1?-1:0;before=0}
}
let last=0;
function frame(ms){
 requestAnimationFrame(frame); // 先排下一格，萬一這格出錯畫面也不會停住
 now=ms/1000;const t=now,dt=Math.min(.05,t-last);if(mode==='fight')pace(t-last);last=t;tick++;
 const fight=mode==='fight',ko=mode==='ko',quiet=calm.matches,ease=r=>1-Math.exp(-dt*r);
 for(const d of [L,R]){d.x=lerp(d.x,0,ease(3.2))}
 heat=lerp(heat,fight?cl((L.v+R.v)*.42+Math.max(L.v,R.v)*.3):ko&&t-koAt<.7?heat:0,ease(3));jolt*=1-ease(13);
 // 主頁沒人叫的時候，偶爾互相嗆一聲
 if(mode==='idle'&&!quiet&&t>yap){yap=t+5+Math.random()*6;if(!L.v&&!R.v)pickOne([L,R]).act.bark(.42)}
 g.save();
 if(!quiet){const k=(fight?heat*heat*11:0)+jolt;const d=g.getTransform().a,q=()=>Math.round((Math.random()-.5)*k*d)/d;g.translate(q(),q())}
 backdrop(t);
 const unit=Math.min(W/(W<700?530:540),H/480,1.5),gap=W*(W<700?.335:.25);
 foot=lerp(foot,fight||ko||W>=700?.87:1-20/H,ease(7));const y=H*foot;
 // 有面板時臉不能被擋住：站在面板兩邊，太窄就縮小站到面板下面，都放不下就先在畫面外等
 if(tick%12===1){const e=document.querySelector('main>.panel:not([hidden])')?.getBoundingClientRect();seat=e&&!fight&&!ko?[e.left,e.bottom]:null}
 const near=Math.min(gap,270*unit),beside=seat?(seat[0]-10)/240:9,below=seat?(y-seat[1]-16)/236:9,best=Math.max(beside,below),fit=fight||ko?9:Math.max(.3,best);
 const far=best<.2?W/2+150*unit:below>beside?W*.255:Math.min(W/2-(seat?seat[0]/2-8*Math.min(unit,fit):105*unit),215+165*unit);
 off=lerp(off||far,fight||ko?near:far,ease(7));const xs=[W/2-off,W/2+off];
 // 叫得越大聲越大隻；頭不能頂到對戰列，兩張臉也不能疊在一起
 const cap=(y-(H<480?80:W<700?126:116))/272,size0=fight||ko?Math.min(unit*.9,cap/1.65):Math.min(unit*.9,mode==='end'?fit/1.13:fit),grow=fight?Math.min(.85,cap/size0-1):.15;
 const [wl,wr]=[L,R].map(d=>size0*(1+d.v*grow)),room=fight?Math.min(1,(2*off+W*.02)/156/(wl+wr)):1;
 const order=L.v<R.v?[[L,0],[R,1]]:[[R,1],[L,0]];
 for(const [d,i] of order){
  // 贏的那隻先補最後一聲再笑
  const won=winner&&(winner==='L')===(i===0),mood=d.mood=(mode==='end'||ko)&&winner?(won?(ko&&t-koAt<.45?'':'win'):ko?'ko':'lose'):'';
  d.p=d.act.step(dt,d.v,mood,{d:LIST[d.i],base:fight?.2:0,quiet});
  d.s=lerp(d.s,Math.min(fit,(i?wr:wl)*room*(mood==='win'?1.13:mood==='lose'?.82:1)),ease(9));
 }
 // 同時往前撲的時候各退一點，鼻子才不會疊在一起
 const nose=d=>Dogs.reach(LIST[d.i],d.p)*d.s,clash=ko?0:Math.max(0,nose(L)+nose(R)+10*unit-2*off-R.x+L.x)/2;xs[0]-=clash;xs[1]+=clash;
 for(const [d,i] of order){
  const dir=i?-1:1,k=ko?t-koAt:0,{p,s,mood}=d;
  if(mood==='ko'&&!quiet){ // 四腳朝天飛出去，轉圈
   const X=xs[i]-dir*k*W*.34,Y=y-Math.sin(Math.min(1,k/1.2)*Math.PI)*H*.34;d.x=-dir*W*.45;put(d,X,Y,s,dir,p,-dir*k*8.5);continue}
  const walk=mode==='end'&&Math.abs(d.x)>4,o=put(d,xs[i]+d.x,y-(walk?Math.abs(Math.sin(t*13))*7*unit:0),s,dir,p);
  if(p.bark){shout(o,dir,p.bark,d.act.rage,p.long);api.onBark?.(i?'R':'L',p.bark,d.act.rage,p.long);if(fight&&!quiet){const q=i?L:R;q.act.flinch(p.bark);q.x+=dir*p.bark*20*unit}if(!quiet)jolt=Math.max(jolt,p.bark*p.bark*(fight||ko?9:0))}
  if(p.land>.55&&!quiet)dust(xs[i],y,s,dir,p.land);
 }
 // 對戰列的大頭貼：兩邊輪流更新，每秒約 10 張，跟背景錯開
 if(faces&&(fight||ko)&&tick%6%4===1){const i=tick%6===1?0:1,d=i?R:L;if(d.p)Dogs.bust(faces[i],d.i,d.p,d.collar,!!i)}
 bits=bits.filter(b=>(b.life-=dt)>0).slice(-140);
 for(const b of bits){b.x+=b.vx*dt||0;b.y+=b.vy*dt||0;g.globalAlpha=cl(b.life*5);
  if(b.k==='t'){const m=b.img.w/2+(W<700?26:8);b.x=cl(b.x,m,W-m);const q=st(b.max-b.life,0,.09),z=q<1?.4+q*.8:1+.2*Math.exp(-(b.max-b.life-.09)*16);g.save();g.translate(b.x,b.y);g.rotate(b.r);g.scale(z,z);g.drawImage(b.img.c,-b.img.w/2,b.img.y,b.img.w,b.img.h);g.restore()}
  else if(b.k==='w'){const k=1-b.life/b.max,z=b.dir>0?0:Math.PI,q=b.s*(1+k*.8),w=q*.13*(1-k*.7);blob(b.c,()=>{g.arc(b.x,b.y,q,z-.5,z+.5);g.arc(b.x-b.dir*w*1.6,b.y,q,z+.47,z-.47,true);g.closePath()},4-k*2)}
  else if(b.k==='c'){b.vy=Math.min(170,b.vy+260*dt);g.save();g.translate(b.x+Math.sin(t*4+b.r)*8,b.y);g.rotate(b.r+t*3);g.scale(1,Math.cos(t*7+b.r));g.fillStyle=b.c;g.fillRect(-b.s,-b.s*.55,b.s*2,b.s*1.1);g.restore()}
  else if(b.k==='d'){const k=1-cl(b.life/b.max),q=b.s*(k<.2?.55+k*2.25:1-(k-.2)/.8)+.01;g.globalAlpha=1;g.beginPath();for(const [X,Y,z] of [[-1.1,-.35,.7],[0,-.75,1],[1,-.4,.75],[1.9,-.15,.45]]){const X1=b.x+b.dir*X*q,Y1=b.y+Y*q;g.moveTo(X1+z*q,Y1);g.arc(X1,Y1,z*q,0,7)}g.lineWidth=5;g.strokeStyle=INK;g.stroke();g.fillStyle=mix('#fffaf0','#e9b79a',heat);g.fill()}
  else if(b.k==='s'){b.vy+=700*dt;g.save();g.translate(b.x,b.y);g.rotate(b.r+t*6);blob('#ffd35c',()=>{for(let i=0;i<10;i++){const a=i*Math.PI/5,q=b.s*(i%2?.45:1);g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath()},3);g.restore()}
  else{b.vy+=640*dt;g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.vy,b.vx));blob(b.c,()=>ell(0,0,b.s*1.7,b.s),1.8);g.restore()}}
 g.globalAlpha=1;
 if(ko&&!quiet){g.fillStyle=`rgba(255,255,255,${cl(.8-(t-koAt)*4)})`;g.fillRect(-60,-60,W+120,H+120)}
 g.restore();
}
requestAnimationFrame(frame);
// 戰報圖：把畫布換成離屏的，沿用同一套畫法
function wrap(c,s,max){const o=[''];for(const ch of s){if(c.measureText(o[o.length-1]+ch).width>max)o.push('');o[o.length-1]+=ch}return o}
function card({title,slogan,nameL,nameR,win,sub}){
 const c=document.createElement('canvas');c.width=c.height=1080;
 const keep=[g,W,H,heat,lite];g=c.getContext('2d');W=H=1080;heat=.55;lite=0;
 try{
  background(1);
  const one=(d,x,dir,w)=>put(d,x,930,w<0?1.35:w?2.05:1.8,dir,Dogs.still(w>0?1:w<0?0:.7,w<0?'lose':''));
  if(win<0){one(L,215,1,win);one(R,735,-1,-win)}else{one(R,win?865:790,-1,-win);one(L,win?345:290,1,win)}
  const T=(s,x,y,z,f='#fff')=>{g.font=z+'px Huninn,"Microsoft JhengHei",sans-serif';g.textAlign='center';g.lineJoin='round';g.lineWidth=z*.22;g.strokeStyle=INK;g.strokeText(s,x,y);g.fillStyle=f;g.fillText(s,x,y)};
  T(title,540,130,96,'#ffd35c');g.font='52px Huninn,"Microsoft JhengHei",sans-serif';
  wrap(g,slogan,920).forEach((s,i)=>T(s,540,225+i*66,52));T(sub,540,385,36);
  T(nameL,270,1010,44);T(nameR,810,1010,44);T('隔壁狂吠',540,1055,30,'#ffd35c');
 }finally{[g,W,H,heat,lite]=keep}
 return c;
}
// 選角用的大頭貼，不會動。畫布大小跟著實際顯示的大小
function portrait(c,i,a=0,flip=false){c.width=c.height=Math.round((c.clientWidth||84)*Math.min(2,devicePixelRatio||1));Dogs.bust(c,i,Dogs.still(a),flip?R.collar:L.collar,flip)}
function confetti(){if(!calm.matches)for(let i=0;i<70;i++)bits.push({k:'c',x:Math.random()*W,y:-20-Math.random()*H*.5,vx:(Math.random()-.5)*50,vy:90+Math.random()*80,life:3+Math.random()*2.5,s:4+Math.random()*5,r:Math.random()*6,c:['#e8892b','#ffd35c','#3f7fc4','#d8573c','#59b95a'][i%5]})}
const api={DOGS:LIST,card,portrait,
 // 有狗張嘴的那一刻會呼叫 onBark(哪一邊, 力道, 怒氣, 是不是長音)；bark() 讓某一邊叫一聲
 onBark:null,bark(side,k,rage=0){const a=(side==='L'?L:R).act;a.rage=Math.max(a.rage,rage);a.bark(k)},
 // 對戰列的兩個大頭貼，之後會跟著音量即時變表情
 faces(l,r){faces=[l,r];portrait(l,L.i,.15);portrait(r,R.i,.15,true)},
 pick(side,i){const d=side==='L'?L:R,n=LIST[i]?i:0;if(n!==d.i&&mode==='idle')d.act.hop();d.i=n},
 levels(l,r){L.v=l;R.v=r},
 mode(m,w=null){
  const was=mode;mode=m;winner=w;
  if(m==='ko'){koAt=now;const [a,b]=w==='L'?[L,R]:[R,L];a.act.bark(1);jolt=16;if(!calm.matches)stars(W/2+(b===R?off:-off),H*foot-90,Math.min(1.4,W/700+.3))}
  if(m!=='fight'){L.v=R.v=0;if(m!=='ko')bits=[];if(m==='end'&&w==='L')confetti()}
  if(m!=='end')L.x=R.x=0;
 }};
return api;
})();
