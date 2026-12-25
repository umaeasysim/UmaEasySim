// 정리 전후 같은 결과인지 보는 시험. 페이지 안에서 돌려 JSON 한 줄을 돌려준다 (node run.js golden)
(async()=>{try{
const H=async s=>{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')};
const out={},T=p=>new TextDecoder().decode(new Uint8Array(X.memory.buffer,p,X.out_len()).slice()),txt=i=>$(i).innerText.replace(/[\d.]+초 걸림/g,'').replace(/\s+/g,' ');
const ev=s=>{const e=$('cEv');e.value=D.events.findIndex(x=>x[0].startsWith(s));e.dispatchEvent(new Event('change',{bubbles:true}))};
const fixed=async f=>{const r=Math.random;let s=1;Math.random=()=>{s=s*16807%2147483647;return s/2147483647};try{return await f()}finally{Math.random=r}};
const one=async name=>{await prepare();const b=[];for(const sd of[1,7,1234])b.push(T(X.batch(sd,20)));const rp0=JSON.parse(T(X.replay(42)));for(const k of["vt","phase","spurt","sk","hp0"])delete rp0[k];rp0.path=rp0.path.map(p=>p.slice(0,4));const rp=JSON.stringify(rp0);// 자세히 보기용으로 더한 값은 빼고 비교한다
 await fixed(()=>many(200));const sum=acc.sum.map(a=>[a.rank,Math.round(a.raw*100),a.empty,a.won>0,[...a.skills].sort((x,y)=>x[0]-y[0]),[...a.states].sort((x,y)=>x[0]-y[0])]);
 out[name]={n:L.runners.length,race:await H(JSON.stringify(raceOf())),batch:await H(b.join()),replay:await H(rp),many:await H(JSON.stringify(sum)),setup:await H(txt('setup')),wins:JSON.parse(b[0]).map(a=>a.rank[0]).join(',')}};
await one('s9');
const keep=structuredClone(L.runners);L.runners=keep.slice(0,2);cur=0;changed();await one('s2');
ev('LOH 14회');L.loh={tier:0,seed:1};eventDummies();await one('loh12');
const tw=structuredClone(L.runners);L.runners=[...tw,...tw.slice(6,12).map(r=>({...structuredClone(r),name:r.name+'b'}))];changed();await one('s18');
ev('챔미 39회');eventDummies();L.runners[0].skills=[...L.runners[0].skills,201152,201151,200692,910301];changed();await one('nodebuff');
ev('챔미 42회');eventDummies();$('a5').checked=true;$('a5').onchange();await one('anniv5');$('a5').checked=false;$('a5').onchange();
L.course={...L.course,id:D.courses.find(c=>c[3]==2&&c[2]>=1600)[0],nd:false};L.ev=null;changed();eventDummies();await one('dirt');
// 레이스 보기
ev('챔미 42회');eventDummies();await show(42,20,true);draw(0);out.view={rank:await H(txt('rank')),log:await H(txt('log')),info:txt('info')};setView('setup');
// 덱: 스킬 효과 계산 (빠르게)
const r=L.runners.find(r=>r.tag=='더미');K={...K,card:r.card,st:r.strategy,sup:[...ALLSUP].slice(0,6).map(s=>s[0]),par:[0,0,0,0,0,0],evo:{},hint:3,own:3,gh:0,ch:false,add:[],sp:6000,fold:true};autoStats(1);setView('deck');drawDeck();$('kN').value=100;await kEval();
out.deck={on:[...kOn].sort().join(','),gain:await H(JSON.stringify([...gain].sort((a,b)=>a[0]-b[0]).map(([s,g])=>[s,...g.map(v=>v==null?null:Math.round(v*1e4))]))),text:await H(txt('deck'))};setView('setup');
return JSON.stringify(out)}catch(e){return'ERR '+String(e.stack).slice(0,900)}})()
