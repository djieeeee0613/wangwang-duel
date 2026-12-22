const $=id=>document.getElementById(id);
const WIN=5,LIMIT=45,GATE=.12,EDGE=.05; // 領先幾秒獲勝、時間上限、最低音量、至少要大多少才算贏
const G={kind:null,phase:'home',p:0,time:LIMIT,me:0,opp:0,meReady:false,oppReady:false,meAgain:false,oppAgain:false,tick:null,best:0,run:0};
function show(id){for(const s of ['home','wait','result'])$(s).hidden=s!==id;const f=!id;$('hud').hidden=$('meters').hidden=!f}
function waiting(title,text,code){show('wait');$('waitTitle').textContent=title;$('waitText').textContent=text;$('roomCode').hidden=$('bCopy').hidden=!code;$('roomCode').textContent=code||''}
function goHome(msg=''){G.run++;clearInterval(G.tick);Net.reset();Mic.stop();G.phase='home';G.kind=null;$('count').hidden=true;Scene.mode('idle');show('home');$('homeMsg').textContent=msg}
const micErr=e=>({NotAllowedError:'麥克風被拒絕了。請在網址列旁的網站設定允許麥克風，再試一次。',NotFoundError:'找不到麥克風，請接上後再試一次。',NotReadableError:'麥克風正被其他程式使用，請關掉後再試一次。',Insecure:'這個網址不能使用麥克風，請用 https 開啟。'}[e.name]||'麥克風無法啟動，請再試一次。');
const netErr=e=>e.type==='peer-unavailable'?'找不到這個房間，請確認房號。':e.message==='timeout'?'連不上對方，可能是其中一方的網路擋住了連線。換個網路試試。':'連線伺服器沒有回應，請檢查網路後再試一次。';

async function begin(kind,code){
 const run=++G.run;Object.assign(G,{kind,phase:'setup',meReady:false,oppReady:false});
 waiting('準備麥克風','請允許使用麥克風，接著安靜一秒，讓我們量環境音。');
 try{await Mic.start()}catch(e){if(run===G.run)goHome(micErr(e));return}
 if(run!==G.run){if(G.phase==='home')Mic.stop();return}
 if(kind==='bot'){countdown();return}
 try{
  if(kind==='random'){waiting('正在找對手','等另一隻狗上線。也可以取消後開房間，邀請朋友。');await Net.random()}
  else if(kind==='create'){waiting('正在開房間','');const c=await Net.openRoom();if(c&&run===G.run&&!Net.conn)waiting('房間開好了','把房號告訴朋友，對方加入就開始。',c)}
  else{waiting('正在加入房間','房號 '+code);await Net.join(code)}
 }catch(e){console.warn(e);if(run===G.run)goHome(netErr(e))}
}
Net.onOpen=()=>{G.phase='paired';waiting('找到對手了','馬上開吵。');Net.send({t:'ready'});G.meReady=true;tryStart()};
Net.onClose=()=>{
 if(G.phase==='result'){$('bAgain').disabled=true;$('resMsg').textContent='對手已經離開了。'}
 else if(G.phase!=='home')goHome('對手離線了，這場不算。');
};
Net.onMsg=m=>{
 switch(m.t){
  case'full':goHome('這個房間已經滿了。');break;
  case'ready':G.oppReady=true;tryStart();break;
  case'count':if(!Net.isHost)countdown();break;
  case'lv':G.opp=Math.max(0,Math.min(1,+m.v||0));break;
  case'state':if(!Net.isHost&&G.phase==='fight'){G.p=-m.p;G.time=m.time}break;
  case'end':if(!Net.isHost&&G.phase==='fight'){G.p=-m.p;finish(-m.w)}break;
  case'again':G.oppAgain=true;if(!G.meAgain)$('resMsg').textContent='對手想再吵一次！';tryAgain();break;
 }
};
function tryStart(){if(Net.isHost&&G.meReady&&G.oppReady&&G.phase==='paired'){Net.send({t:'count'});countdown()}}
function tryAgain(){if(Net.isHost&&G.meAgain&&G.oppAgain&&G.phase==='result'){Net.send({t:'count'});countdown()}}

async function countdown(){
 const run=G.run;G.phase='count';Object.assign(G,{p:0,time:LIMIT,me:0,opp:0,best:0,meAgain:false,oppAgain:false});
 $('nameR').textContent=G.kind==='bot'?'電腦狗':'對手';
 show(null);Scene.mode('fight');hud();$('count').hidden=false;
 for(const n of ['3','2','1']){$('count').textContent=n;Sfx.play('grunt',1.2-n*.12);await new Promise(r=>setTimeout(r,800));if(run!==G.run)return}
 $('count').textContent='吵！';setTimeout(()=>{if(run===G.run)$('count').hidden=true},600);
 G.phase='fight';let last=performance.now();Mic.last=last;Mic.level=0;clearInterval(G.tick);
 G.tick=setInterval(()=>{const now=performance.now(),dt=Math.min(1,(now-last)/1000);last=now;step(dt)},50);
}
const bot={v:0,until:0,target:0};
function botLevel(dt){const n=performance.now();if(n>bot.until){const bark=bot.target<.2;bot.target=bark?.35+Math.random()*.45:.05;bot.until=n+(bark?500+Math.random()*1100:250+Math.random()*700)}bot.v+=(bot.target-bot.v)*Math.min(1,dt*7);return bot.v}
function step(dt){
 G.me=Mic.read();G.best=Math.max(G.best,G.me);
 if(G.kind==='bot')G.opp=botLevel(dt);else Net.send({t:'lv',v:+G.me.toFixed(3)});
 if(G.kind==='bot'||Net.isHost){ // 只有房主（或單機）計分，結果同步給對方
  const d=G.me-G.opp;
  if(Math.max(G.me,G.opp)>GATE&&Math.abs(d)>EDGE)G.p=Math.max(-WIN,Math.min(WIN,G.p+Math.sign(d)*dt));
  G.time=Math.max(0,G.time-dt);
  let w=null;if(Math.abs(G.p)>=WIN)w=Math.sign(G.p);else if(G.time<=0)w=Math.abs(G.p)<.25?0:Math.sign(G.p);
  Net.send({t:'state',p:G.p,time:G.time});
  if(w!==null){Net.send({t:'end',p:G.p,w});hud();finish(w);return}
 }
 hud();
}
function hud(){
 Scene.levels(G.me,G.opp);
 // 往對手方向推：我領先時色塊往右長
 $('tugL').style.width=Math.max(0,G.p)/WIN*50+'%';$('tugR').style.width=Math.max(0,-G.p)/WIN*50+'%';
 $('secL').textContent=`${Math.max(0,G.p).toFixed(1)} / ${WIN} 秒`;$('secR').textContent=`${Math.max(0,-G.p).toFixed(1)} / ${WIN} 秒`;
 $('clock').textContent=Math.ceil(G.time);$('mL').style.height=G.me*100+'%';$('mR').style.height=G.opp*100+'%';
}
function finish(w){
 clearInterval(G.tick);G.phase='result';$('count').hidden=true;w=w||0;
 Scene.mode('end',w>0?'L':w<0?'R':null);Sfx.play(w<0?'grunt':'bark',w<0?.7:1);
 $('resTitle').textContent=w>0?'你吵贏了！':w<0?'你吵輸了':'平手';
 $('slogan').textContent=pickSlogan(w>0?'win':w<0?'lose':'draw');
 $('resStat').textContent=`你最兇的一聲：${Math.round(G.best*100)} 分`;
 $('resMsg').textContent='';$('bAgain').disabled=false;
 $('bAgain').textContent=G.kind==='bot'?'跟電腦再吵一次':'跟這隻再吵一次';
 show('result');
}
$('bRandom').onclick=()=>begin('random');$('bCreate').onclick=()=>begin('create');$('bBot').onclick=()=>begin('bot');
$('fJoin').onsubmit=e=>{e.preventDefault();begin('join',$('code').value)};
$('bCancel').onclick=$('bHome').onclick=()=>goHome();
$('bAgain').onclick=()=>{if(G.kind==='bot')return countdown();G.meAgain=true;$('bAgain').disabled=true;$('resMsg').textContent='等對手答應…';Net.send({t:'again'});tryAgain()};
$('bCopy').onclick=async()=>{const u=location.origin+location.pathname+'?room='+$('roomCode').textContent;try{await navigator.clipboard.writeText(u);$('bCopy').textContent='已複製'}catch{prompt('複製這個連結',u)}setTimeout(()=>$('bCopy').textContent='複製邀請連結',1500)};
const rc=new URLSearchParams(location.search).get('room');
if(/^\d{4}$/.test(rc||'')){$('code').value=rc;$('homeMsg').textContent='朋友邀你吵架，按「加入房間」開始。'}
