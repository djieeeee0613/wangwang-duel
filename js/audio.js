// 麥克風 → 音量 0..1。只在本機分析，不錄音、不傳送。
const SENS={quiet:24,normal:40,loud:50}; // 從環境音到滿格需要幾分貝；小聲模式用較少的音量就能滿格
const Mic={
 ctx:null,an:null,src:null,stream:null,buf:null,floor:-55,last:0,fake:0,sens:'normal',device:'',
 level:0,energy:0,air:1,barks:0,combo:0,onset:false,
 localTest:['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('test'),
 async start(){
  const AC=window.AudioContext||window.webkitAudioContext;
  this.ctx=this.ctx||new AC();this.ctx.resume().catch(()=>{});
  Sfx.load(this.ctx);
  if(this.localTest||this.live())return;
  if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error(),{name:'Insecure'});
  const a={echoCancellation:false,noiseSuppression:false,autoGainControl:false};
  if(this.device)a.deviceId={ideal:this.device};
  this.stream=await navigator.mediaDevices.getUserMedia({audio:a});
  this.an=this.ctx.createAnalyser();this.an.fftSize=2048;this.buf=new Float32Array(2048);
  this.src=this.ctx.createMediaStreamSource(this.stream);this.src.connect(this.an);
  await this.calibrate();
 },
 live(){return!!this.stream&&this.stream.getAudioTracks().some(t=>t.readyState==='live')},
 stop(){this.stream?.getTracks().forEach(t=>t.stop());this.src?.disconnect();this.stream=this.an=this.src=null;this.resetRound()},
 resetRound(){Object.assign(this,{level:0,energy:0,air:1,barks:0,combo:0,onset:false,last:performance.now(),_armed:true,_peak:0,_lastBark:-9e9})},
 db(){this.an.getFloatTimeDomainData(this.buf);let s=0;for(const v of this.buf)s+=v*v;return 20*Math.log10(Math.sqrt(s/this.buf.length)+1e-7)},
 async calibrate(){ // 量環境噪音，讓不同麥克風有接近的起跑點
  const a=[];
  for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,50));if(!this.an)return;a.push(this.db())}
  a.sort((x,y)=>x-y);this.floor=Math.min(-30,Math.max(-62,a[10]+8));
 },
 noisy(){return!this.localTest&&this.floor>-36},
 raw(){
  if(this.localTest)return Math.max(0,Math.min(1,this.fake));
  if(!this.an)return 0;
  const top=Math.min(-4,this.floor+SENS[this.sens]);
  return Math.max(0,Math.min(1,(this.db()-this.floor)/(top-this.floor)));
 },
 read(){
  const now=performance.now(),dt=Math.min(.3,(now-this.last)/1000);this.last=now;
  const v=this.raw();this.onset=false;
  // 一聲一聲數：音量掉下來過，再衝上去才算新的一聲
  if(this._armed&&v>.2){this._armed=false;this._peak=v;this.onset=true;this.barks++;this.combo=now-this._lastBark<1100?this.combo+1:1;this._lastBark=now}
  else if(!this._armed){this._peak=Math.max(v,this._peak);if(v<Math.max(.14,this._peak*.55))this._armed=true}
  if(now-this._lastBark>1400)this.combo=0;
  // 一口氣：連續長吼（或放音樂、吹電扇）會沒氣，斷句換氣就恢復
  this.air=Math.max(0,Math.min(1,this.air+(this._armed?dt*3.2:-dt/1.8)));
  this.level=Math.max(v,this.level*Math.exp(-dt/.35));
  this.energy=this.level*(.35+.65*Math.min(1,this.air/.4));
  return this.energy;
 }
};
Mic.resetRound();
// 狗叫聲。一個檔案是一種體型（s 小、m 中、l 大型犬），每 SLOT 秒一格：
// 0-11 小聲、一般、大聲、暴怒各 3 聲，12-13 低吼，14 起長嚎。體型不變，叫得再兇聽起來也是同一隻。
// 換聲音：照同樣的格子排好，蓋掉 assets/sounds/dog-*.mp3 就行
const SLOT=.8;
const Sfx={
 ctx:null,out:null,b:{},jobs:{},on:[],last:{},
 load(ctx){
  if(this.ctx)return;this.ctx=ctx;
  // 狗叫走同一條線，加一點巷子的回音
  const o=this.out=ctx.createGain(),d=ctx.createDelay(.3),f=ctx.createBiquadFilter(),e=ctx.createGain();
  d.delayTime.value=.12;f.frequency.value=1500;e.gain.value=.2;o.connect(ctx.destination);o.connect(d).connect(f).connect(e).connect(ctx.destination);
  this.fetch('grunt');
 },
 fetch(k){return this.jobs[k]||=(async()=>{
  try{this.b[k]=await this.ctx.decodeAudioData(await(await fetch(`assets/sounds/${k}.mp3`)).arrayBuffer())}catch(e){delete this.jobs[k];console.warn('sound',k,e)}
 })()},
 // 每一格真正有聲音的範圍。瀏覽器解 mp3 會在前面多墊幾十毫秒，長度又都不同，所以用量的
 async voice(size){
  const k='dog-'+size;await this.fetch(k);const b=this.b[k];if(!b||b.cuts)return;
  const x=b.getChannelData(0),r=b.sampleRate,n=Math.round(SLOT*r);b.cuts=[];
  for(let i=0;i<=14;i++){
   const from=i*n,to=i<14?from+n:x.length;let p=0,a=from,z;for(let j=from;j<to;j++)p=Math.max(p,Math.abs(x[j]));
   while(a<to&&Math.abs(x[a])<p*.05)a++;z=to-1;while(z>a&&Math.abs(x[z])<p*.01)z--;
   b.cuts.push(p&&[Math.max(0,a/r-.003),(z-a)/r+.01]);
  }
 },
 tone(b,rate,vol,at=0,off=0,len,pan=0){
  const c=this.ctx,t=c.currentTime+at,s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;
  let q=s.connect(g);if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;q=q.connect(p)}
  s.start(t,off,len);return{s,g,q,end:t+(len??b.duration)/rate};
 },
 play(k,rate=1,vol=.6){if(this.b[k])this.tone(this.b[k],rate,vol).q.connect(this.ctx.destination)},
 // k 力道、rage 怒氣、long 一直沒停。又氣又大聲才是暴怒，這樣看門狗多半停在大聲，巷口老大才真的兇
 bark([size,rate=1],k,{rage=0,long=false,pan=0}={}){
  const b=this.b['dog-'+size],t=this.ctx?.currentTime;if(!b?.cuts)return;
  const lv=long?(k>.6?5:4):rage>.6&&k>.85?3:k<.6?0:k<.75?1:2,busy=this.on.find(o=>o.lv===5&&o.end>t+.1);
  if(lv===5&&busy)return; // 還在嚎就讓牠嚎完
  this.hush(lv===4?.09:.012); // 嚎到沒氣，慢慢變成低吼
  const cut=(lv,vol,at=0)=>{const n=lv>4?1:lv>3?2:3;let i;do i=Math.floor(Math.random()*n);while(n>1&&i===this.last[lv]);this.last[lv]=i;const[off,len]=b.cuts[[0,3,6,9,12,14][lv]+i]||b.cuts[0],o=this.tone(b,rate*(.97+Math.random()*.06),vol,at,off,len,pan);o.q.connect(this.out);o.lv=lv;this.on.push(o);return o};
  const o=cut(lv,.75+.25*k);
  if(lv>1&&lv<4&&rage>.5&&Math.random()<rage*.6)cut(4,.5+.5*rage,o.end-t-.03); // 越氣越常在兩聲中間低吼
 },
 // 一隻狗只有一張嘴：下一聲出來時，上一聲讓開
 hush(k=.05,only){const t=this.ctx?.currentTime;for(const o of this.on)if(only===undefined||o.lv===only){o.g.gain.cancelScheduledValues(t);o.g.gain.setTargetAtTime(0,t,k);try{o.s.stop(t+k*6)}catch{}o.end=0}this.on=this.on.filter(o=>o.end>t)}
};
