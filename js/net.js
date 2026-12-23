// 連線：PeerJS（WebRTC）。房號就是 peer id；隨機配對用一個公開的「排隊」id，
// 先到的人佔住它，後到的人連上來後，兩人一起搬到一間私人房間。
const PRE='wangwang-duel-v2-';
// 連線一建立就開始收，處理函式掛上前到的訊息先排隊，否則對方的第一則會掉
const tap=c=>{const q=[];let h=null;c.on('data',m=>h?h(m):q.push(m));c.listen=f=>{h=f;for(const m of q.splice(0))f(m)};return c};
const Net={
 peer:null,qpeer:null,conn:null,isHost:false,gen:0,onOpen:null,onMsg:null,onClose:null,lastSeen:0,
 reset(){
  this.gen++;const c=this.conn;this.conn=null;
  try{c?.close()}catch{}
  this.peer?.destroy();this.qpeer?.destroy();this.peer=this.qpeer=null;clearInterval(this.hb);
 },
 send(m){if(this.conn?.open)this.conn.send(m)},
 newPeer(id){return new Promise((ok,no)=>{
  const p=id?new Peer(id):new Peer();
  const t=setTimeout(()=>{p.destroy();no(new Error('server'))},12000);
  p.on('open',()=>{clearTimeout(t);ok(p)});
  p.on('error',e=>{clearTimeout(t);if(!p.open){p.destroy();no(e)}});
 })},
 dial(p,id,ms=12000,quiet=0){return new Promise((ok,no)=>{
  const c=tap(p.connect(id,{reliable:true}));
  const t=setTimeout(()=>{c.close();no(new Error('timeout'))},ms);
  // quiet：這段時間內對方完全沒回應就放棄；有回應但連得慢則等到 ms
  if(quiet)setTimeout(()=>{if(!c.open&&!c.peerConnection?.remoteDescription){clearTimeout(t);c.close();no(new Error('timeout'))}},quiet);
  c.on('open',()=>{clearTimeout(t);ok(c)});
  p.on('error',e=>{clearTimeout(t);no(e)});
 })},
 use(c,host){
  this.conn=c;this.isHost=host;this.lastSeen=Date.now();
  const end=()=>{if(this.conn===c){this.conn=null;clearInterval(this.hb);this.onClose?.()}};
  const onData=m=>{if(this.conn!==c)return;this.lastSeen=Date.now();if(m&&m.t&&m.t!=='ping')this.onMsg?.(m)};
  c.on('close',end);c.on('error',end);
  clearInterval(this.hb);
  this.hb=setInterval(()=>{this.send({t:'ping'});if(Date.now()-this.lastSeen>9000){try{c.close()}catch{}end()}},1000);
  this.onOpen?.();c.listen(onData);
 },
 async openRoom(){
  const g=this.gen;
  for(let i=0;i<6;i++){
   const code=String(Math.floor(1000+Math.random()*9000));
   try{
    const p=await this.newPeer(PRE+'room-'+code);
    if(g!==this.gen){p.destroy();return null}
    this.peer=p;
    p.on('connection',c=>tap(c).on('open',()=>{
     if(this.conn===c)return;
     if(g===this.gen&&this.conn?.peer===c.peer){this.use(c,true);return} // 同一個對手重連，接手新連線
     if(this.conn||g!==this.gen){c.send({t:'full'});setTimeout(()=>c.close(),500);return}
     this.qpeer?.destroy();this.qpeer=null;this.use(c,true);
    }));
    return code;
   }catch(e){if(e.type!=='unavailable-id')throw e}
  }
  throw new Error('server');
 },
 async join(code){
  const g=this.gen,p=await this.newPeer();
  if(g!==this.gen){p.destroy();return}
  this.peer=p;
  const c=await this.dial(p,PRE+'room-'+code);
  if(g===this.gen)this.use(c,false);
 },
 async random(){
  const g=this.gen,Q=PRE+'queue',nap=ms=>new Promise(r=>setTimeout(r,ms));
  while(g===this.gen){
   // 1. 有人在排隊就連過去
   const p=await this.newPeer();
   if(g!==this.gen){p.destroy();return}
   this.qpeer=p;
   let empty=false;
   try{
    const c=await this.dial(p,Q,12000,2500);
    c.send({t:'hi'});
    const code=await new Promise(r=>{c.listen(m=>r(m.t==='go'?m.code:null));setTimeout(()=>r(null),8000)});
    p.destroy();this.qpeer=null;
    if(g!==this.gen)return;
    if(code){try{await this.join(code);return}catch{this.peer?.destroy();this.peer=null}}
   }catch(e){p.destroy();this.qpeer=null;empty=e.type==='peer-unavailable'}
   if(g!==this.gen)return;
   if(!empty){await nap(600+Math.random()*1200);continue}
   // 2. 沒人就自己排隊
   try{
    const q=await this.newPeer(Q);
    if(g!==this.gen){q.destroy();return}
    this.qpeer=q;let taken=false;
    const room=this.openRoom(); // 先掛接聽再等房間開好，才不會漏接剛好這時連進來的人
    // 要等對方說 hi：伺服器會補送已經放棄的人的連線，那種不能算
    q.on('connection',c=>tap(c).listen(async m=>{
     if(m.t!=='hi')return;
     if(taken){c.send({t:'busy'});return}
     taken=true;setTimeout(()=>{taken=false},6000); // 對方沒進來就繼續等下一個
     const code=await room.catch(()=>null);if(code)c.send({t:'go',code});
    }));
    if(!await room)return;
    return;
   }catch(e){if(e.type!=='unavailable-id')throw e;await nap(400+Math.random()*900)}
  }
 }
};
addEventListener('pagehide',()=>Net.reset()); // 關掉分頁就讓出排隊位置
