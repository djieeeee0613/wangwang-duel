// 麥克風 → 音量 0..1。只在本機分析，不錄音、不傳送。
const Mic={
 ctx:null,an:null,stream:null,buf:null,level:0,floor:-55,last:0,fake:null,
 localTest:['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('test'),
 async start(){
  const AC=window.AudioContext||window.webkitAudioContext;
  this.ctx=this.ctx||new AC();
  this.ctx.resume().catch(()=>{});
  Sfx.load(this.ctx);
  if(this.localTest){this.fake=this.fake??0;return}
  if(this.stream&&this.stream.getAudioTracks().some(t=>t.readyState==='live'))return;
  if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error(),{name:'Insecure'});
  this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  this.an=this.ctx.createAnalyser();this.an.fftSize=2048;
  this.buf=new Float32Array(2048);
  this.ctx.createMediaStreamSource(this.stream).connect(this.an);
  await this.calibrate();
 },
 stop(){this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.an=null;this.level=0},
 db(){this.an.getFloatTimeDomainData(this.buf);let s=0;for(const v of this.buf)s+=v*v;return 20*Math.log10(Math.sqrt(s/this.buf.length)+1e-7)},
 // 量環境噪音，讓不同麥克風有接近的起跑點
 async calibrate(){
  const a=[];
  for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,50));a.push(this.db())}
  a.sort((x,y)=>x-y);
  this.floor=Math.min(-32,Math.max(-62,a[10]+8));
 },
 read(){
  const now=performance.now(),dt=Math.min(.3,(now-this.last)/1000);this.last=now;
  let v=0;
  if(this.localTest)v=this.fake;
  else if(this.an){const top=Math.min(-6,this.floor+42);v=(this.db()-this.floor)/(top-this.floor)}
  v=Math.max(0,Math.min(1,v));
  // 立刻上升、慢慢下降，兩聲「汪」中間才不會歸零
  this.level=Math.max(v,this.level*Math.exp(-dt/.35));
  return this.level;
 }
};
const Sfx={
 b:{},loaded:false,
 async load(ctx){
  if(this.loaded)return;this.loaded=true;this.ctx=ctx;
  for(const [k,f] of [['bark','bark.wav'],['grunt','grunt.mp3']])
   try{this.b[k]=await ctx.decodeAudioData(await(await fetch('assets/sounds/'+f)).arrayBuffer())}catch(e){console.warn('sound',f,e)}
 },
 play(k,rate=1){if(!this.b[k])return;const s=this.ctx.createBufferSource();s.buffer=this.b[k];s.playbackRate.value=rate;const g=this.ctx.createGain();g.gain.value=.6;s.connect(g).connect(this.ctx.destination);s.start()}
};
