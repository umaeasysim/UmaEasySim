// 사용: node tests/run.js 이름 [html]  → tests/golden/이름.json 저장
const {execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const [name,html='race_simulator.html']=process.argv.slice(2),src=__dirname,shots=fs.mkdtempSync(path.join(os.tmpdir(),'shots')),prof=fs.mkdtempSync(path.join(os.tmpdir(),'prof'));
const o=execFileSync('node',[path.join(src,'shot.js'),shots,prof,`golden||@${path.join(__dirname,'golden.js')}|300`],{env:{...process.env,PAGE:html},encoding:'utf8',maxBuffer:1<<26});
const line=o.split('\n').find(l=>l.startsWith('golden js '));if(!line){console.log(o);process.exit(1)}const j=line.slice(10);if(j.startsWith('ERR')){console.log(j);process.exit(1)}
fs.writeFileSync(path.join(__dirname,'golden',name+'.json'),JSON.stringify(JSON.parse(j),null,1));console.log('saved',name,'shots',shots);
