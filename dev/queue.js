const {open,page}=require('./lib');(async()=>{const b=await open(['--disable-features=WebRtcHideLocalIpsWithMdns']);const A=await page(b),B=await page(b);
for(const [p,n] of [[A,'HOST'],[B,'GUEST']])await p.evaluate(n=>{me.name=n},n);
for(const lag of [0,300,900,1800,150]){const go=(p,d)=>p.evaluate(async d=>{await wait(d);const t=Date.now();$('bRandom').click();while(Date.now()-t<14000&&G.phase!=='fight')await wait(50);return[G.phase,G.opp.name,Net.isHost,Date.now()-t,$('homeMsg').textContent]},d);
console.log('lag',lag,JSON.stringify(await Promise.all([go(A,0),go(B,lag)])));await A.evaluate(()=>goHome());await B.waitForTimeout(500);console.log('  other side:',await B.evaluate(()=>[G.phase,$('homeMsg').textContent].join(' ')));await B.evaluate(()=>goHome())}
await b.close()})();
