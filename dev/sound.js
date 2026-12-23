// 狗叫聲：錄下遊戲真正送到喇叭的聲音，跟畫面上張嘴的時間、力道對照。
// node sound.js 0|1|2 [輸出.wav]  跟那個難度的電腦打，戴耳機；  node sound.js off  沒戴耳機，對戰中要一片安靜；  node sound.js mic  設定面板的試聽；  node sound.js net  真人對手，小聲、中等、大聲、長嚎各來幾次（配對伺服器見 README）
const {open,page}=require('./lib'),fs=require('fs');(async()=>{const [,,what='1',out='']=process.argv,b=await open(['--disable-features=WebRtcHideLocalIpsWithMdns']),lv=+what||0,p=await page(b,{viewport:{width:640,height:420}});
await p.addInitScript(()=>{
 const C=AudioNode.prototype.connect,src=`registerProcessor('tap',class extends AudioWorkletProcessor{process([i]){const a=i[0]||new Float32Array(128),b=i[1]||a;this.port.postMessage([currentFrame,a.slice(),b.slice()]);return true}})`;
 window.tape=[];window.log=[];
 AudioNode.prototype.connect=function(d,...a){if(d instanceof AudioDestinationNode){const c=d.context;if(!c.bus){const g=c.bus=c.createGain();C.call(g,d);c.audioWorklet.addModule(URL.createObjectURL(new Blob([src],{type:'text/javascript'}))).then(()=>{const n=new AudioWorkletNode(c,'tap',{numberOfInputs:1,channelCount:2,channelCountMode:'explicit'});n.port.onmessage=e=>tape.push(e.data);C.call(g,n);C.call(n,d)})}d=c.bus}return C.call(this,d,...a)};
 addEventListener('load',()=>{const B=Sfx.bark;Sfx.bark=function(v,k,o={}){const t=this.ctx.currentTime,n=this.on.length;B.call(this,v,k,o);const L=this.on.filter(o=>o.end>t);log.push({t,k,rage:o.rage||0,long:!!o.long,lv:L.length?L[0].lv:-1,growl:L.length>1,phase:G.phase})}});
});
await p.evaluate(on=>localStorage.setItem('gbkf-phones',on),what!=='off');await p.reload();
if(what==='mic'){
 await p.evaluate(()=>localStorage.setItem('gbkf-phones',false));await p.reload();await p.click('#bMic');await p.waitForFunction(()=>!$('mic').hidden);await p.waitForTimeout(600);await p.evaluate(()=>$('phones').click());await p.waitForTimeout(4300);console.log('麥克風沒收到：',await p.textContent('#vuMsg'));
 // 假裝喇叭的聲音被麥克風收到
 await p.evaluate(()=>{$('phones').click();$('phones').click();const o=Scene.onBark;Scene.onBark=(...a)=>{o(...a);if(a[0]==='R'){Mic.fake=.6;setTimeout(()=>Mic.fake=0,160)}}});await p.waitForTimeout(3000);console.log('麥克風收到了：',await p.textContent('#vuMsg'));
}else if(what==='net'){
 const a=await page(b,{viewport:{width:400,height:300}});await a.evaluate(()=>{turn(2-me.dog);$('bCreate').click()});await a.waitForFunction(()=>/^\d{4}$/.test($('roomCode').textContent));
 await p.fill('#code',await a.textContent('#roomCode'));await p.click('#fJoin button');await Promise.all([a,p].map(q=>q.waitForFunction(()=>G.phase==='fight',null,{timeout:15000})));
 // 對方叫一聲，自己也回一聲，比分才不會太快分出來。自己的叫聲不會從喇叭出來
 for(const [v,on,off,n] of [[.25,160,420,4],[.5,180,420,4],[.9,200,300,6],[.95,2300,500,1]])for(let i=0;i<n;i++){await a.evaluate(v=>Mic.fake=v,v);await a.waitForTimeout(on);await a.evaluate(()=>Mic.fake=0);await p.evaluate(v=>Mic.fake=v,v);await p.waitForTimeout(off);await p.evaluate(()=>Mic.fake=0)}
}else{await p.click(`#bots button:nth-child(${lv+1})`);await p.waitForFunction(()=>G.phase==='fight');await p.waitForTimeout(8000)}
const r=await p.evaluate(()=>{const n=tape[0][0],N=tape[tape.length-1][0]+128-n,d=new Int16Array(N*2);for(const [f,l,r] of tape)for(let i=0;i<128;i++){d[(f-n+i)*2]=Math.max(-1,Math.min(1,l[i]))*32767;d[(f-n+i)*2+1]=Math.max(-1,Math.min(1,r[i]))*32767}
 let s='';const u=new Uint8Array(d.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return{rate:Sfx.ctx.sampleRate,start:n/Sfx.ctx.sampleRate,log,pcm:btoa(s),text:G.opp.name}});
await b.close();
const pcm=Buffer.from(r.pcm,'base64'),x=new Int16Array(pcm.buffer,pcm.byteOffset,pcm.length/2),R=r.rate,at=t=>Math.round((t-r.start)*R)*2,rms=(a,n)=>{let s=0;for(let i=a;i<a+n*2&&i<x.length;i++)s+=x[i]*x[i];return Math.sqrt(s/(n*2))/32768},db=v=>(20*Math.log10(v+1e-6)).toFixed(1);
let peak=0;for(const v of x)peak=Math.max(peak,Math.abs(v)/32768);
const N=['小聲','一般','大聲','暴怒','低吼','長嚎'];
for(const e of r.log){const a=at(e.t);let on=a;const top=Math.max(...Array.from({length:30},(_,i)=>rms(a+i*441*2,441)));while(on<a+R&&rms(on,64)<top*.12)on+=64*2;
 console.log(`${(e.t-r.start).toFixed(2).padStart(6)}s ${e.phase.padEnd(6)} 力道 ${e.k.toFixed(2)} 怒氣 ${e.rage.toFixed(2)}${e.long?' 長音':''} → ${N[e.lv]||'沒聲音'}${e.growl?'＋低吼':''}  響度 ${db(top)} dB  張嘴後 ${((on-a)/2/R*1000).toFixed(0)} ms 出聲`)}
const f0=r.log.findLast?.(e=>e.phase==='count')?.t;console.log(`${r.text||'試聽'}：${r.log.length} 聲，最高峰值 ${peak.toFixed(2)}，倒數結束後的平均響度 ${f0?db(rms(at(f0+1.7),Math.max(1,(x.length-at(f0+1.7))/2|0))):'-'} dB`);
if(out){const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(R,24);h.writeUInt32LE(R*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);fs.writeFileSync(out,Buffer.concat([h,pcm]))}
})();
