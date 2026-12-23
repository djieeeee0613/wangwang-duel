// 對戰途中連拍：node play.js 前綴 [寬 高] [自己的狗] [電腦難度]。一聲一聲叫，每 0.13 秒拍一張，存成一張長圖
const {open,page}=require('./lib');(async()=>{const [,,out='play',w=1280,h=720,dog=0,lv=2]=process.argv,b=await open();const p=await page(b,{viewport:{width:+w,height:+h}});
await p.evaluate(([d,l])=>{turn(d-me.dog);BOTS[l].lo=.7;$('bots').children[l].click()},[+dog,+lv]);await p.waitForFunction(()=>G.phase==='fight');
await p.evaluate(()=>{setInterval(()=>Mic.fake=Mic.fake>0?0:.95,260)});await p.waitForTimeout(1400);
for(let i=0;i<4;i++){await p.screenshot({path:`${out}-${i}.png`});await p.waitForTimeout(130)}await b.close()})();
