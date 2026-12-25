// 브라우저 저장 한 곳. 저장 키 이름은 이 파일만 안다
// lineup: 대회 시뮬 편성(L) · deck: 덱 화면(K) · style: 레이스 보기 말 표시 · mapMode: 경기장 2D/2.5D
// plan: 저장한 육성 계획들 {cur, list:{이름: 계획}} (core/plan.js) · an2: 코스·각질 분석 표준 말 설정과 결과 (screens/analyze.js) · ms: 마신표 {mask: '직접 선택' 체크, own: 따로 고른 코스} (screens/mashin.js) · rk: 캐릭터 랭킹 {own: 따로 고른 코스, nu: 편성, sk: 비교할 스킬, top: 코스마다 각질별 상위 6} (screens/rank_calc.js) · lib: 프리셋 보관함 (core/lib.js) · dz: 덱 짜기 (screens/deckplan.js) · ih: 인자 설계 {st: 지금 설계도, name, lib: 부모 보관함, pick: 캐릭터 목록 보기 방식, zoom} (screens/inherit.js)
const KEYS={lineup:'umaLineup',deck:'umaDeck',style:'replayStyle',mapMode:'replayMapMode',plan:'umaPlan',an2:'umaCourseAnalysis',ms:'umaMashin',rk:'umaRank',lib:'umaLib',dz:'umaDeckPlan',ih:'umaInherit'};
const store={
 get(k){try{const v=localStorage[KEYS[k]];return v==null?undefined:JSON.parse(v)}catch{return undefined}},
 set(k,v){try{localStorage[KEYS[k]]=JSON.stringify(v)}catch{}},
 raw(k){try{return localStorage[KEYS[k]]}catch{return undefined}},
 setRaw(k,v){try{localStorage[KEYS[k]]=v}catch{}},
 key:k=>KEYS[k]};
// 저장한 편성·계획·랭킹은 대회를 D.events 의 번호로 적어 둔다. DB 가 바뀌거나 날짜가 지나 순서가 달라지면 같은 회차의 새 번호로 고친다
(()=>{const K='umaEvents',id=e=>e[0].match(/^\S+ \d+회/)?.[0]||e[0],now=D.events.map(id);let was;try{was=JSON.parse(localStorage[K])}catch{}
 if(was?.length&&was.join()!=now.join()){const to=v=>typeof v=='number'&&v>=0?now.indexOf(was[v]):v,fix=o=>{if(!o||typeof o!='object')return;if('ev'in o&&(o.course||'season'in o)){const v=to(o.ev);o.ev=v==-1&&o.course?null:v}Object.values(o).forEach(fix)};
  for(const k of['lineup','plan','rk','lib']){const v=store.get(k);if(v){fix(v);store.set(k,v)}}}
 try{localStorage[K]=JSON.stringify(now)}catch{}})();

// 큰 결과(마신표 idb, 캐릭터 랭킹 ridb)는 IndexedDB 에: localStorage 는 5MB 라 다른 저장이 밀려난다. 못 쓰는 환경이면 조용히 저장 없이 돈다
const mkIdb=name=>{let db;const open=()=>db??=new Promise((ok,no)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('r',{keyPath:'key'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}),
 run=async(mode,f)=>{const s=(await open()).transaction('r',mode).objectStore('r');return new Promise((ok,no)=>{const q=f(s);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})};
 return{keys:async()=>{try{return await run('readonly',s=>s.getAllKeys())}catch{}},
  get:async k=>{try{return await run('readonly',s=>s.get(k))}catch{}},
  del:async k=>{try{await run('readwrite',s=>s.delete(k));return true}catch{return false}},
  // keep 개만 남기고 오래된 것부터 지운다
  set:async(k,v,keep)=>{try{await run('readwrite',s=>s.put(v));const n=await run('readonly',s=>s.count());if(n>keep){const a=await run('readonly',s=>s.getAll());for(const x of a.sort((p,q)=>p.t-q.t).slice(0,n-keep))await run('readwrite',s=>s.delete(x.key))}}catch{}}}},idb=mkIdb('umaMashin'),ridb=mkIdb('umaRank');
