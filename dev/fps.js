// 對戰時的流暢度：node fps.js [寬] [高] [倍率]。分開印剛開打的一秒，和自動調整過之後
const {open,page}=require('./lib');(async()=>{const [w,h,k]=[+process.argv[2]||1280,+process.argv[3]||720,+process.argv[4]||1],b=await open();const p=await page(b,{viewport:{width:w,height:h},deviceScaleFactor:k});
await p.evaluate(()=>{const raf=window.requestAnimationFrame.bind(window);window.T=[];window.requestAnimationFrame=f=>raf(ms=>{T.push(ms);f(ms)})});
await p.evaluate(()=>{setInterval(()=>Mic.fake=Mic.fake>0?0:.95,230);$('bots').children[2].click()});await p.waitForFunction(()=>G.phase==='fight');
const go=(tag,ms)=>p.evaluate(async([tag,ms])=>{T=[];G.p=0;await wait(ms);const d=T.slice(1).map((x,i)=>x-T[i]).sort((a,b)=>a-b);return`${tag} ${(1000*d.length/d.reduce((a,b)=>a+b,0)).toFixed(1)} fps（95% 的間隔在 ${d[Math.floor(d.length*.95)].toFixed(0)}ms 以內）`},[tag,ms]);
const a=await go('剛開打',1000);await p.waitForTimeout(1200);console.log(w+'x'+h+'@'+k,a+'，'+await go('穩定後',3000));await b.close()})();
