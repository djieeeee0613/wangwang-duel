// 對戰時的流暢度：node fps.js [寬] [高] [倍率]。印出每秒幾格、最慢 5% 的間隔、每格花在畫圖的時間
const {open,page}=require('./lib');(async()=>{const [w,h,k]=[+process.argv[2]||1280,+process.argv[3]||720,+process.argv[4]||1],b=await open();const p=await page(b,{viewport:{width:w,height:h},deviceScaleFactor:k});
await p.evaluate(()=>{const raf=window.requestAnimationFrame.bind(window);window.T={js:[],at:[]};window.requestAnimationFrame=f=>raf(ms=>{const a=performance.now();f(ms);T.js.push(performance.now()-a);T.at.push(ms)})});
await p.evaluate(()=>{setInterval(()=>Mic.fake=Mic.fake>0?0:.95,230);$('bots').children[2].click()});await p.waitForFunction(()=>G.phase==='fight');await p.waitForTimeout(700);
await p.evaluate(()=>{T.js=[];T.at=[];G.p=0});await p.waitForTimeout(4000);
console.log(w+'x'+h+'@'+k,await p.evaluate(()=>{const s=a=>[...a].sort((x,y)=>x-y),q=(a,k)=>s(a)[Math.floor(a.length*k)].toFixed(1),d=T.at.slice(1).map((x,i)=>x-T.at[i]);return`${(1000*d.length/(T.at.at(-1)-T.at[0])).toFixed(1)} fps，間隔中位 ${q(d,.5)}ms、95% ${q(d,.95)}ms；畫圖中位 ${q(T.js,.5)}ms、95% ${q(T.js,.95)}ms`}));await b.close()})();
