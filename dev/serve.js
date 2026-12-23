// 本機預覽：node dev/serve.js，開 http://localhost:5181
const http=require('http'),fs=require('fs'),path=require('path'),R=path.resolve(__dirname,'..');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wav':'audio/wav','.mp3':'audio/mpeg'};
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';const f=path.join(R,path.normalize(u));if(!f.startsWith(R)){r.writeHead(403);return r.end()}
 fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(e?'':d)})}).listen(5181,'127.0.0.1');
