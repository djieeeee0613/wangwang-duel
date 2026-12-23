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
const Sfx={
 b:{},loaded:false,
 async load(ctx){
  if(this.loaded)return;this.loaded=true;this.ctx=ctx;
  for(const [k,f] of [['bark','bark.wav'],['grunt','grunt.mp3']])
   try{this.b[k]=await ctx.decodeAudioData(await(await fetch('assets/sounds/'+f)).arrayBuffer())}catch(e){console.warn('sound',f,e)}
 },
 play(k,rate=1,vol=.6,len){if(!this.b[k])return;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=this.b[k];s.playbackRate.value=rate;g.gain.value=vol;s.connect(g).connect(this.ctx.destination);s.start(0,0,len)}
};
