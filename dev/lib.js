// PW_CHANNEL=msedge 或 chrome 可用系統瀏覽器；不設就用 Playwright 自己的 Chromium
const {chromium}=require('playwright-core');
exports.U='http://localhost:5181/';
exports.open=async(args=[])=>chromium.launch({channel:process.env.PW_CHANNEL||undefined,executablePath:process.env.PW_EXE||undefined,headless:true,args:['--autoplay-policy=no-user-gesture-required',...args]});
exports.page=async(b,o={},q='?test')=>{const c=await b.newContext(o);const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log('PAGEERROR',e.message));p.on('console',m=>m.type()==='error'&&console.log('CONSOLE',m.text()));await p.addInitScript(()=>localStorage.setItem('gbkf-checked','true'));await p.goto(exports.U+q);return p};
