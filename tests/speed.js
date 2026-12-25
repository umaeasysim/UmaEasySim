// 속도 재기: 9·12·18명 1000판, 스킬 효과 계산(빠르게). node tests/shot.js 로 돌린다
(async()=>{try{const o=[],T=()=>performance.now(),ev=s=>{const e=$('cEv');e.value=D.events.findIndex(x=>x[0].startsWith(s));e.dispatchEvent(new Event('change',{bubbles:true}))};
const run=async n=>{const t=T();await many(n);while(busy)await new Promise(r=>setTimeout(r,50));return(T()-t)/1000};
ev('LOH 14회');L.loh={tier:0,seed:1};eventDummies();const tw=structuredClone(L.runners);await run(100);o.push('워커 '+pool.length);
for(const[n,rs]of[['9명',tw.slice(0,9)],['12명',tw],['18명',[...tw,...tw.slice(6,12).map(r=>({...structuredClone(r),name:r.name+'b'}))]]]){L.runners=structuredClone(rs);changed();o.push(`${n} 1000판 ${(await run(1000)).toFixed(2)}초`)}
ev('챔미 42회');eventDummies();const r=L.runners.find(r=>r.tag=='더미');K={...K,card:r.card,st:r.strategy,sup:[...ALLSUP].slice(0,6).map(s=>s[0]),par:[0,0,0,0,0,0],evo:{},hint:3,own:3,gh:0,ch:false,add:[],sp:6000,fold:true};autoStats(1);setView('deck');drawDeck();$('kN').value=300;const t=T();await kEval();o.push(`스킬 효과 계산(300판) ${((T()-t)/1000).toFixed(1)}초`);
return o.join(' | ')}catch(e){return'ERR '+e.stack}})()
