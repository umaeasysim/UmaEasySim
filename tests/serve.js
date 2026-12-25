// 웹용 시험 서버: node tests/serve.js [폴더] [포트]
const http=require('http'),fs=require('fs'),path=require('path'),[dir=path.join(__dirname,'..','dist_web'),port=8765]=process.argv.slice(2);
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.json':'application/json','.txt':'text/plain'};
http.createServer((q,s)=>{const f=path.join(dir,decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/^\/+/,'')||'index.html');if(!f.startsWith(path.resolve(dir))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(s)}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
