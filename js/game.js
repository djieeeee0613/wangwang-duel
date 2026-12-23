const $=id=>document.getElementById(id);
const WIN=5,LIMIT=45,GATE=.12,EDGE=.05; // 領先幾秒獲勝、時間上限、最低音量、至少要大多少才算贏
const BOTS=[{n:'奶狗',d:3,v:['s',1.06],lo:.25,hi:.45,rest:900},{n:'看門狗',d:1,v:['m',1],lo:.4,hi:.7,rest:600},{n:'巷口老大',d:2,v:['l',.92],lo:.62,hi:.95,rest:380}];
const store={get(k,d){try{return JSON.parse(localStorage.getItem('gbkf-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('gbkf-'+k,JSON.stringify(v))}catch{}}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const me={dog:store.get('dog',0)%Scene.DOGS.length,name:store.get('name','')};
let rec=store.get('rec',{w:0,l:0,s:0,best:0});
Mic.sens=store.get('sens','normal') in SENS?store.get('sens','normal'):'normal';Mic.device=store.get('dev','');
let phones=store.get('phones',false);
const G={kind:null,warm:false,lv:1,phase:'home',run:0,tick:null,opp:{name:'',dog:1}};
const PANELS=['home','mic','wait','result'];
function show(id){for(const s of PANELS)$(s).hidden=s!==id;for(const s of ['hud','meters','foot'])$(s).hidden=!!id}
const clean=s=>String(s??'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,'').trim().slice(0,8);
const myName=()=>clean(me.name)||Scene.DOGS[me.dog].name;

/* ---------- 主頁 ---------- */
const lab=(id,s)=>$(id).querySelector('span').textContent=s;
function face(dog,a,flip){const c=document.createElement('canvas');Scene.portrait(c,dog,a,flip);return c}
Scene.DOGS.forEach((d,i)=>{const b=document.createElement('button');b.setAttribute('role','radio');b.setAttribute('aria-label',d.name);b.title=d.name;b.append(face(i,0));b.onclick=()=>turn(i-me.dog);$('dogs').append(b)});
$('dogs').onkeydown=e=>{const n={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(n){e.preventDefault();turn(n);$('dogs').children[me.dog].focus()}};
BOTS.forEach((o,i)=>{const b=document.createElement('button'),n=document.createElement('span'),p=document.createElement('em');b.dataset.lv=i;n.textContent=o.n;p.setAttribute('aria-label','難度 '+(i+1));for(let k=0;k<3;k++){const x=document.createElement('i');x.className=k<=i?'on':'';p.append(x)}b.append(face(o.d,i*.45,true),n,p);$('bots').append(b)});
function drawMe(){[...$('dogs').children].forEach((b,i)=>{b.setAttribute('aria-checked',i===me.dog);b.tabIndex=i===me.dog?0:-1});$('nick').placeholder=Scene.DOGS[me.dog].name;Scene.pick('L',me.dog);Scene.pick('R',(me.dog+1)%Scene.DOGS.length)}
function turn(n){me.dog=(me.dog+n+Scene.DOGS.length)%Scene.DOGS.length;store.set('dog',me.dog);drawMe()}
function drawRec(){$('record').textContent=rec.w+rec.l?`${rec.w} 勝 ${rec.l} 敗${rec.s>1?`，${rec.s} 連勝中`:''}`:''}
let secT=null;
function waiting(title,text,code){show('wait');$('waitTitle').textContent=title;$('waitText').textContent=text;$('plate').hidden=$('bCopy').hidden=!code;clearInterval(secT);$('waitSec').textContent='';$('roomCode').textContent=code||'';$('bWarm').hidden=true}
function goHome(msg=''){
 G.run++;clearInterval(G.tick);clearInterval(vuT);clearInterval(secT);Net.reset();Mic.stop();lock(false);
 Object.assign(G,{phase:'home',kind:null,warm:false});$('count').hidden=true;
 Scene.pick('L',me.dog);Scene.pick('R',(me.dog+1)%Scene.DOGS.length);Scene.mode('idle');drawRec();show('home');$('homeMsg').textContent=msg;
}
let wl=null;async function lock(on){try{if(on)wl=wl||await navigator.wakeLock?.request('screen');else{await wl?.release();wl=null}}catch{wl=null}}
const micErr=e=>({NotAllowedError:'麥克風被拒絕了。請在網址列旁的網站設定允許麥克風，再試一次。',NotFoundError:'找不到麥克風，請接上後再試一次。',NotReadableError:'麥克風正被其他程式使用，請關掉後再試一次。',Insecure:'這個網址不能使用麥克風，請用 https 開啟。'}[e.name]||'麥克風無法啟動，請再試一次。');
const netErr=e=>e.type==='peer-unavailable'?'找不到這個房間，請確認房號。':e.message==='timeout'?'連不上對方，可能是其中一方的網路擋住了連線。換個網路試試。':'連線伺服器沒有回應，請檢查網路後再試一次。';

/* ---------- 麥克風檢查：第一次玩一定會經過，之後可從主頁再開 ---------- */
let vuT=null,micDone=null;
function drawSens(){for(const b of $('sens').children)b.setAttribute('aria-checked',b.dataset.s===Mic.sens)}
function micCheck(){
 return new Promise(async ok=>{
  micDone=ok;show('mic');drawSens();$('phones').checked=phones;Mic.resetRound();
  let hit=false;$('vuMsg').textContent=Mic.noisy()?'你這邊有點吵，換個安靜的地方或用耳機麥克風會更準。':'叫到超過白線就算數。';
  clearInterval(vuT);vuT=setInterval(()=>{
   Mic.read();$('vu').style.clipPath=`inset(0 ${100-Mic.level*100}% 0 0)`;Scene.levels(Mic.level,demoLevel());
   if(demo&&Mic.onset&&performance.now()-demo.bark<300&&++demo.leak>1)$('vuMsg').textContent='麥克風收得到喇叭的狗叫，會算成你在叫。請戴上耳機。';
   if(!demo&&!hit&&Mic.level>.35){hit=true;$('vuMsg').textContent='聽到了，很兇！'}
  },50);
  const ds=Mic.localTest?[]:(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(d=>d.kind==='audioinput');
  $('devWrap').hidden=ds.length<2;$('dev').replaceChildren(...ds.map((d,i)=>new Option(d.label||'麥克風 '+(i+1),d.deviceId)));
  const cur=Mic.stream?.getAudioTracks()[0]?.getSettings().deviceId;if(cur)$('dev').value=cur;
 });
}
function endCheck(v){clearInterval(vuT);demo=null;Sfx.hush();if(v)store.set('checked',true);const f=micDone;micDone=null;f?.(v)}
$('sens').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;Mic.sens=b.dataset.s;store.set('sens',Mic.sens);drawSens()};
$('dev').onchange=async e=>{Mic.device=e.target.value;store.set('dev',Mic.device);Mic.stop();try{await Mic.start()}catch(x){endCheck(false);goHome(micErr(x))}};
$('phones').onchange=async e=>{
 phones=e.target.checked;store.set('phones',phones);demo=null;Sfx.hush();if(!phones)return;
 await Sfx.voice(next()[0]);if(phones&&!$('mic').hidden)demo={t:performance.now(),i:0,bark:0,leak:0};
};
$('bMicOk').onclick=()=>endCheck(true);$('bMicBack').onclick=()=>endCheck(false);
$('bMic').onclick=async()=>{if(await ready(true)!==null)goHome()};
// 回傳 run 編號；被取消時回傳 null
async function ready(force){
 const run=++G.run;G.phase='setup';
 waiting('準備麥克風','請允許使用麥克風，接著安靜一秒，讓我們量環境音。');
 try{await Mic.start()}catch(e){if(run===G.run)goHome(micErr(e));return null}
 if(run!==G.run){if(G.phase==='home')Mic.stop();return null}
 if(force||!store.get('checked',false)){if(!await micCheck()){if(run===G.run)goHome();return null}}
 return run===G.run?run:null;
}

/* ---------- 狗叫聲 ---------- */
// 左右兩隻的聲線：[體型, 快慢]。照品種，電腦對手另外指定
const voices=()=>[Scene.DOGS[me.dog].voice,G.opp.v||Scene.DOGS[G.opp.dog].voice],next=()=>Scene.DOGS[(me.dog+1)%Scene.DOGS.length].voice;
// 對手張嘴的那一刻出聲。對戰中戴耳機才播，不然會被自己的麥克風收進去，算成你在叫；倒數時不計分，大家都聽得到
Scene.onBark=(side,k,rage,long)=>{
 if(side!=='R')return;
 if(demo){demo.bark=performance.now();Sfx.bark(next(),k,{rage:demo.i/DEMO.length,pan:.35})}
 else if(G.phase==='count'||phones&&G.phase==='fight')Sfx.bark(voices()[1],k,{rage,long,pan:.35});
};
// 打開開關時，右邊那隻由小聲叫到暴怒給你聽
const DEMO=[.25,.4,.55,.75,.95,1];let demo=null;
function demoLevel(){
 if(!demo)return 0;
 const t=(performance.now()-demo.t)/520,i=demo.i=Math.floor(t);if(i>DEMO.length){demo=null;return 0}
 return(DEMO[i]||0)*Math.min(1,Math.exp((.35-t%1)*7));
}

/* ---------- 開局 ---------- */
async function begin(kind,arg){
 const run=await ready();if(run===null)return;
 Object.assign(G,{kind,warm:false,meReady:false,oppReady:false,gone:false});lock(true);
 if(kind==='bot'){startBot(arg);return}
 try{
  if(kind==='random'){queueUI();await Net.random()}
  else if(kind==='create'){waiting('正在開房間','');const c=await Net.openRoom();if(c&&run===G.run&&!Net.conn)waiting('房間開好了','把房號告訴朋友，對方加入就開始。',c)}
  else{waiting('正在加入房間','房號 '+arg);await Net.join(arg)}
 }catch(e){console.warn(e);if(G.phase!=='home'&&!Net.conn){if(G.warm){G.warm=false;note('配對斷線了，這場先練習')}else goHome(netErr(e))}}
}
function queueUI(){G.phase='setup';G.kind='random';waiting('正在找對手','配到人會自動開始。等的時候可以先暖身。');$('bWarm').hidden=false;const t0=Date.now();secT=setInterval(()=>$('waitSec').textContent=`已等 ${Math.round((Date.now()-t0)/1000)} 秒`,1000)}
function startBot(lv){G.kind='bot';G.lv=lv;G.gone=false;G.opp={name:BOTS[lv].n,dog:BOTS[lv].d,v:BOTS[lv].v};countdown()}
$('bWarm').onclick=()=>{G.warm=true;startBot(1)};
Net.onOpen=()=>{
 // 暖身打到一半配到人：丟掉那場，直接換真人
 G.run++;clearInterval(G.tick);$('count').hidden=true;
 Object.assign(G,{kind:'net',warm:false,phase:'paired',meReady:true,oppReady:false,gone:false,opp:{name:'對手',dog:1}});
 Scene.mode('idle');waiting('找到對手了','馬上開吵。');Net.send({t:'ready',n:myName(),d:me.dog});
};
Net.onClose=()=>{
 if(G.phase==='result'||G.phase==='ko'){G.gone=true;if(G.phase==='result')goneUI()}
 else if(G.phase!=='home')goHome('對手離線了，這場不算。');
};
function goneUI(){$('bAgain').disabled=true;$('emo').hidden=true;$('resMsg').textContent='對手已經離開了。'}
const num=(v,max)=>Math.max(0,Math.min(max,+v||0));
Net.onMsg=m=>{
 switch(m.t){
  case'full':if(!G.oppReady)goHome('這個房間已經滿了。');break;
  case'ready':G.opp={name:clean(m.n)||'對手',dog:Math.floor(num(m.d,Scene.DOGS.length-1))};if(G.opp.name===myName())G.opp.name='對面'+G.opp.name;G.oppReady=true;if(Net.isHost&&G.phase==='paired'){Net.send({t:'count'});countdown()}break;
  case'count':if(!Net.isHost&&(G.phase==='paired'||G.phase==='result'))countdown();break;
  case'lv':G.oB=num(m.b,999);G.o=num(m.v,1);break;
  case'state':if(!Net.isHost&&G.phase==='fight'){G.p=-num(m.p+WIN,2*WIN)+WIN;G.time=num(m.time,LIMIT)}break;
  case'end':if(!Net.isHost&&G.phase==='fight'){G.p=-num(m.p+WIN,2*WIN)+WIN;finish(-Math.sign(+m.w||0))}break;
  case'again':G.oppAgain=true;if(!G.meAgain&&G.phase==='result')$('resMsg').textContent=G.opp.name+'想再吵一次！';tryAgain();break;
  case'emo':{const e=$('emo').children[Math.floor(num(m.i,3))];if(G.phase==='result')toast(e.textContent);break}
 }
};
function tryAgain(){if(Net.isHost&&G.meAgain&&G.oppAgain&&G.phase==='result'){Net.send({t:'count'});countdown()}}
let toastT;function toast(s){const t=$('toast');t.hidden=true;void t.offsetWidth;t.textContent=s;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,1600)}
let noteT=0;function note(s,ms=1000){$('call').textContent=s;noteT=performance.now()+ms}

async function countdown(){
 const run=G.run;clearInterval(G.tick);
 Object.assign(G,{phase:'count',p:0,time:LIMIT,m:0,o:0,bestM:0,bestO:0,oB:0,leadM:0,leadO:0,side:0,meAgain:false,oppAgain:false});
 Mic.resetRound();pk.l=pk.r=0;$('nameL').textContent=myName();$('nameR').textContent=G.opp.name;
 Scene.pick('L',me.dog);Scene.pick('R',G.opp.dog);Scene.faces($('pL'),$('pR'));
 voices().forEach(v=>Sfx.voice(v[0]));show(null);Scene.mode('fight');note(G.warm?'暖身中，配到人會自動切換':'一聲一聲叫，記得換氣',4200);hud();
 const c=$('count');c.hidden=false;c.className='';
 for(const n of ['3','2','1']){c.textContent=n;if(n==='2')Scene.bark('R',...G.kind==='bot'?[[.5],[.72,.4],[1,.85]][G.lv]:[.8,.3]);else Sfx.play('grunt',1.2-n*.12);await wait(800);if(run!==G.run)return} // 對手先嗆一聲
 c.textContent='吵！';setTimeout(()=>{if(run===G.run&&G.phase==='fight')c.hidden=true},600);
 G.phase='fight';Mic.resetRound();Object.assign(bot,{v:0,until:0,on:false,n:0});let last=performance.now();
 G.tick=setInterval(()=>{const now=performance.now(),dt=Math.min(1,(now-last)/1000);last=now;step(dt)},50);
}
const bot={v:0,until:0,on:false,goal:0,n:0};
function botLevel(dt){
 const n=performance.now(),b=BOTS[G.lv];
 if(n>bot.until){bot.on=!bot.on;if(bot.on){bot.n++;bot.goal=b.lo+Math.random()*(b.hi-b.lo);bot.until=n+180+Math.random()*260;G.oB=bot.n}else bot.until=n+b.rest*(.35+Math.random())}
 if(bot.on)bot.v+=(bot.goal-bot.v)*Math.min(1,dt*18);else bot.v*=Math.exp(-dt/.35);
 return bot.v;
}
function step(dt){
 G.m=Mic.read();if(G.kind==='bot')G.o=botLevel(dt);else Net.send({t:'lv',v:+G.m.toFixed(3),b:Mic.barks});
 if(G.o<.3)Sfx.hush(.05,5);
 G.bestM=Math.max(G.bestM,G.m);G.bestO=Math.max(G.bestO,G.o);
 const d=G.m-G.o,s=Math.max(G.m,G.o)>GATE&&Math.abs(d)>EDGE?Math.sign(d):0;
 if(s>0)G.leadM+=dt;if(s<0)G.leadO+=dt;
 if(G.kind==='bot'||Net.isHost){ // 只有房主（或單機）計分，結果同步給對方
  G.p=Math.max(-WIN,Math.min(WIN,G.p+s*dt));G.time=Math.max(0,G.time-dt);
  let w=null;if(Math.abs(G.p)>=WIN)w=Math.sign(G.p);else if(G.time<=0)w=Math.abs(G.p)<.25?0:Math.sign(G.p);
  if(G.kind!=='bot')Net.send({t:'state',p:G.p,time:G.time});
  if(w!==null){if(G.kind!=='bot')Net.send({t:'end',p:G.p,w});hud();finish(w);return}
 }
 callout();hud();
}
function callout(){
 if(performance.now()<noteT)return;
 const side=G.p>.4?1:G.p<-.4?-1:0;
 if(Mic.air<.3)note('沒氣了，停一下再叫！',700);
 else if(G.p>WIN-1.2)note('就差一口！',400);
 else if(G.p<-WIN+1.2)note('快叫回去！',400);
 else if(side&&G.side&&side!==G.side){G.side=side;note(side>0?'逆轉！':'被反超了！',1200)}
 else if(Mic.combo>=4)note(`連吠 ${Mic.combo} 聲！`,300);
 else $('call').textContent='';
 if(side)G.side=side;
}
const pk={l:0,r:0};
function hud(){
 Scene.levels(G.m,G.o);
 const at=50+G.p/WIN*50; // 骨頭的位置：左邊的狗往右推，右邊的狗往左推
 $('tugL').style.width=at+'%';$('tugR').style.width=100-at+'%';$('bone').style.left=at+'%';
 $('hud').dataset.lead=G.p>.4?'L':G.p<-.4?'R':'';$('hud').classList.toggle('edge',Math.abs(G.p)>WIN-1.2);
 $('secL').textContent=`領先 ${Math.max(0,G.p).toFixed(1)} 秒`;$('secR').textContent=`領先 ${Math.max(0,-G.p).toFixed(1)} 秒`;
 $('secL').style.opacity=G.p>.05?1:0;$('secR').style.opacity=G.p<-.05?1:0;
 $('clockN').textContent=Math.ceil(G.time);$('clock').style.setProperty('--t',G.time/LIMIT);$('clock').classList.toggle('hot',G.time<=10);
 pk.l=Math.max(G.m,pk.l-.012);pk.r=Math.max(G.o,pk.r-.012);
 $('mL').style.clipPath=`inset(${100-G.m*100}% 0 0 0)`;$('mR').style.clipPath=`inset(${100-G.o*100}% 0 0 0)`;$('kL').style.bottom=pk.l*97+'%';$('kR').style.bottom=pk.r*97+'%';
 $('air').style.width=Mic.air*100+'%';$('air').classList.toggle('low',Mic.air<.4);
}
async function finish(w){
 const run=G.run;clearInterval(G.tick);G.phase='ko';w=w||0;const ko=Math.abs(G.p)>=WIN-.15;
 const c=$('count');c.className='word';c.textContent=w?(ko?'吠倒！':'時間到'):'平手';c.hidden=false;$('call').textContent='';
 Scene.mode(ko&&w?'ko':'end',w>0?'L':w<0?'R':null);
 // 贏的那隻補最後一聲。這時已經不計分，沒戴耳機也可以播
 if(w)Sfx.bark(voices()[w>0?0:1],1,{rage:+ko,pan:-w*.35});else{Sfx.hush();Sfx.play('grunt',.7)}
 if(navigator.vibrate)navigator.vibrate(ko?[120,60,200]:80);
 // 只有真人對戰算戰績
 if(G.kind==='net'&&w){if(w>0){rec.w++;rec.s++;rec.best=Math.max(rec.best,rec.s)}else{rec.l++;rec.s=0}store.set('rec',rec)}
 await wait(1500);if(run!==G.run)return;
 c.hidden=true;G.phase='result';G.w=w;Scene.mode('end',w>0?'L':w<0?'R':null);
 $('resTitle').textContent=w>0?(rec.s>1&&G.kind==='net'?`${rec.s} 連勝！`:'你吵贏了！'):w<0?'你吵輸了':'平手';
 $('slogan').textContent=pickSlogan(w>0?'win':w<0?'lose':'draw');
 const set=(k,l,r)=>{$(k+'L').textContent=l;$(k+'R').textContent=r};
 $('result').dataset.w=w;[[G.bestM,G.bestO],[Mic.barks,G.oB],[G.leadM,G.leadO]].forEach(([l,r],i)=>{$('c'+(i+1)).style.width=(l+r?l/(l+r)*100:50)+'%';$(`s${i+1}L`).className=l>r?'up':'';$(`s${i+1}R`).className=r>l?'up':''});
 set('t',myName(),G.opp.name);set('s1',Math.round(G.bestM*100),Math.round(G.bestO*100));set('s2',Mic.barks,G.oB);set('s3',G.leadM.toFixed(1),G.leadO.toFixed(1));
 $('resMsg').textContent=G.oppAgain?G.opp.name+'想再吵一次！':'';$('bAgain').disabled=false;$('emo').hidden=G.kind==='bot';
 lab('bAgain',G.kind==='bot'?(G.warm?'繼續暖身':'再吵一次'):'跟這隻再吵一次');
 show('result');if(G.gone)goneUI();$('bAgain').focus({preventScroll:true});
}

/* ---------- 按鈕 ---------- */
$('nick').value=me.name;$('nick').oninput=e=>{me.name=e.target.value;store.set('name',clean(me.name))};
$('bRandom').onclick=()=>begin('random');$('bCreate').onclick=()=>begin('create');
$('bots').onclick=e=>{const b=e.target.closest('[data-lv]');if(b)begin('bot',+b.dataset.lv)};
$('fJoin').onsubmit=e=>{e.preventDefault();begin('join',$('code').value)};
$('bCancel').onclick=$('bHome').onclick=$('bQuit').onclick=()=>goHome();
$('bAgain').onclick=()=>{if(G.kind==='bot')return countdown();G.meAgain=true;$('bAgain').disabled=true;$('resMsg').textContent='等對手答應…';Net.send({t:'again'});tryAgain()};
let emoAt=0;[...$('emo').children].forEach((b,i)=>b.onclick=()=>{if(Date.now()-emoAt<700)return;emoAt=Date.now();Net.send({t:'emo',i});toast(b.textContent)});
$('bCopy').onclick=async()=>{
 const url=location.origin+location.pathname+'?room='+$('roomCode').textContent;
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:'隔壁狂吠',text:'來吵架，吵架巷 '+$('roomCode').textContent,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(url);lab('bCopy','連結已複製')}catch{prompt('複製這個連結',url)}
 setTimeout(()=>lab('bCopy','傳邀請連結'),1500);
};
$('bShare').onclick=()=>{
 const c=Scene.card({title:$('resTitle').textContent,slogan:$('slogan').textContent,nameL:myName(),nameR:G.opp.name,win:G.w,sub:`最大聲 ${Math.round(G.bestM*100)}，叫了 ${Mic.barks} 聲`});
 c.toBlob(async b=>{
  const f=new File([b],'battle.png',{type:'image/png'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='隔壁狂吠戰報.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 });
};
const rc=new URLSearchParams(location.search).get('room');
goHome(/^\d{4}$/.test(rc||'')?'朋友找你吵架，按「加入」開始。':'');if(/^\d{4}$/.test(rc||''))$('code').value=rc;
drawMe();
