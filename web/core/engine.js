// 엔진 연결부: 편성 → 엔진 입력(JSON) → 엔진. 엔진을 바꿀 때는 이 파일과 worker.js 만 바뀐다
// 엔진: UmaEasyPlay 레이스 엔진(own_engine, D.wasm2). 코스는 D.ecourses, 스킬은 D.eskills
// ENGINE 'ours' 는 저장한 마신표·캐릭터 랭킹·코스 분석의 키에 들어 있어 그대로 둔다 (바꾸면 저장 결과를 다시 계산해야 한다)
const ENGINE='ours';
function put(a){const p=X.alloc(a.length);new Uint8Array(X.memory.buffer).set(a,p);return[p,a.length]}
// 엔진을 띄운다. X 는 화면이 쓰는 함수 묶음(alloc, init, add, race, batch, replay, out_len, memory)이다
async function loadEngine(){const T=async z=>new TextDecoder().decode(await gun(z)),[w,c,s]=await Promise.all([gun(D.wasm2),T(D.ecourses),T(D.eskills)]);wasm=w;master=enc(`{"courses":${c},"skills":${s}}`);const x=(await WebAssembly.instantiate(wasm,{})).instance.exports;X=oursX(x);X.init(...put(master))}
// 아래 글귀에 엔진 이름과 버전
function engineSwitch(){if($('engName'))$('engName').textContent=`엔진: UmaEasyPlay 레이스 엔진 ${D.ours_ver||''}`;if($('dbMade'))$('dbMade').textContent=` (DB 기준 ${D.db_made})`}
// 엔진 함수를 화면이 쓰는 모양으로 맞춘다
// - race 가 받지 않으면(없는 코스 등) 0 이 아닌 값을 돌려주므로 오류로 바꾼다
// - replay 의 path(경기장 그림·높낮이용)는 엔진이 비워 두므로, 게임 코스 경로 자료로 여기서 채운다
// - replay 결과를 고친 뒤에는 그 바이트를 따로 들고 있다가 memory.buffer / out_len 으로 내준다 (alloc 하면 원래대로)
function oursX(x){let out=null,course=0;const dec=(p,n)=>new TextDecoder().decode(new Uint8Array(x.memory.buffer,p,n).slice());
 return{get memory(){return out?{buffer:out}:x.memory},alloc:n=>{out=null;return x.alloc(n)},out_len:()=>out?out.byteLength:x.out_len(),
  init:(p,n)=>{out=null;return x.init(p,n)},add:(p,n)=>{out=null;return x.add(p,n)},
  race:(p,n)=>{out=null;try{course=JSON.parse(dec(p,n)).course}catch{}if(x.race(p,n))throw Error(`우리 엔진이 이 레이스를 받지 않았습니다 (코스 ${course}${OURS_COURSES.has(+course)?'':': 엔진 코스 자료 없음'})`);return 0},
  batch:(s,c)=>{out=null;return x.batch(s,c)},warnings:()=>{out=null;return x.warnings()},eval:(p,n)=>{out=null;return x.eval(p,n)},...(x.eval_drop?{eval_drop:(p,n)=>{out=null;return x.eval_drop(p,n)}}:{}),
  replay:s=>{const p=x.replay(s),o=JSON.parse(dec(p,x.out_len()));if(!o.path?.length&&PATH[course])o.path=PATH[course];out=enc(o).buffer;return 0}}}
// 엔진을 바꿔도 저장해 둔 마신표와 코스 분석을 계속 쓸 수 있는 경우: {새 엔진: 결과가 같은 옛 엔진}. 팀과 골드 쉽 스킬(110071·910071)이 없는 레이스 60개의 출력이 글자까지 같음을 확인하고 넣었다
const ENG_SAME={'5128d27':'b8b9e36','7adfb40':'b8b9e36'},RES_VER=ENG_SAME[D.ours_ver]||D.ours_ver||'';
// 7adfb40: 대상 종류 4(시선·날카로운 눈빛 계열 6개)가 시야 안의 말에게만 걸린다. 이 스킬이 들어간 저장 결과만 다시 잰다(SIGHT)
const SIGHT=/(^|\D)(201441|201442|201511|201512|104401211|105901111)(\D|$)/;
const OURS_COURSES=new Set(D.ours_courses||[]),OURS_SKILLS=new Set(D.ours_skills||[]),PATH={};
// 코스 경로: 앱용은 파일 안에, 웹용(D.paths 가 폴더 이름)은 고른 코스 것만 받는다
const pathOf=async s=>typeof D.paths=='string'?(await fetch(D.paths+s+'.gz.b64')).text():D.paths[s];
// 엔진은 코스 자료를 처음에 다 받아서 코스마다 더 보낼 것이 없다(null). 코스 경로는 레이스 보기 그림에만 쓴다
async function courseData(id){return null}
async function ensure(id){if(loaded.has(id))return;const c=COURSE[id],J=async s=>JSON.parse(new TextDecoder().decode(await gun(await pathOf(s))));PATH[id]=coursePath(await J(c[6][0]),c[6][1]?await J(c[6][1]):null,c[2],c[5]);loaded.add(id)}
// 게임 코스 경로(an_pos_race…: 일정 간격의 위치 valueX/Y/Z 와 방향 rotation)를 화면용 path 로 바꾼다
// 5m 마다 [x, z, 레인 1 만큼 바깥으로의 이동 dx, dz, 높이 y]. 골 뒤 200m 는 한 바퀴 경로(…_01_0000…)에서 이어 간다
// 바깥 방향은 경로 방향의 옆(오른쪽) 축이고, 오른쪽 돌기 코스는 반대쪽이다. 레인 1 = 11.25m
function coursePath(a,b,len,turn){const W=11.25,sg=turn==1?-1:1,r=(v,k)=>Math.round(v*k)/k;
 const at=(o,f,loop)=>{const k=o.key,n=k.valueX.length;f=loop?((f%(n-1))+(n-1))%(n-1):Math.max(0,Math.min(n-1.000001,f));const j=Math.min(n-2,f|0),u=f-j,I=A=>A[j]+(A[j+1]-A[j])*u,Q=i=>{const q=k.rotation[i];return 2*Math.atan2(q.y,q.w)},t0=Q(j),dt=Q(j+1)-t0,t=t0+(dt-2*Math.PI*Math.round(dt/(2*Math.PI)))*u;
  return[r(I(k.valueX),100),r(I(k.valueZ),100),r(Math.cos(t)*W*sg,1000),r(-Math.sin(t)*W*sg,1000),r(I(k.valueY),100)]};
 const sa=len/(a.key.valueX.length-1),out=[];for(let d=0;d<=len;d+=5)out.push(at(a,d/sa,false));
 if(b){const k=b.key,n=k.valueX.length,sb=b.Distance/(n-1),g=out.at(-1),h=out.at(-2);let bi=0,bd=1e18;for(let i=0;i<n-1;i++){const e=(k.valueX[i]-g[0])**2+(k.valueZ[i]-g[1])**2;if(e<bd&&(k.valueX[i+1]-k.valueX[i])*(g[0]-h[0])+(k.valueZ[i+1]-k.valueZ[i])*(g[1]-h[1])>0){bd=e;bi=i}}
  for(let f=bi-1;f<=bi+1;f+=0.01){const p=at(b,f,true),e=(p[0]-g[0])**2+(p[1]-g[1])**2;if(e<bd){bd=e;bi=f}}for(let d=5;d<=200;d+=5)out.push(at(b,bi+d/sb,true))}
 else{const p=out.at(-1),q=out.at(-2);for(let i=1;i<=40;i++)out.push([r(p[0]+(p[0]-q[0])*i,100),r(p[1]+(p[1]-q[1])*i,100),p[2],p[3],p[4]])}
 return out}
// ── 편성 → 엔진 입력 ──
// 엔진은 게임 모브(LOH 모브 등) 표시 mob 을 받는다 (한국 기록에서 모브에만 다르게 쓰이는 규칙이 있다)
function horse(r){const g=[...r.apt].map(x=>GR.indexOf(x)+1),oo=r.strategy==5;let s=r.skills.filter(x=>D.skills[x]&&!banned(x));s=s.filter(x=>x!=OON);if(oo)s.push(OON);
 return{chara:r.card/100|0,card:r.card||0,name:nm(r),st:r.strategy,speed:r.stats[0],stamina:r.stats[1],power:r.stats[2],guts:r.stats[3],wiz:r.stats[4],style:oo?1:r.strategy,mood:r.mood,dist:g.slice(2,6),styles:g.slice(6,10),ground:g.slice(0,2),skills:s.map(x=>[x,isU(r,x)?r.ulv:1]),...(r.npc?{mob:true}:{}),...(r.team&&!r.npc?{team:r.team}:{})}}
// 팀(team)도 받는다. 팀을 정하지 않은 말은 넣지 않아 입력이 예전과 같다
// 인기 순위: 직접 정한 말은 그대로, 나머지는 능력치 합이 높은 순서로 채운다
function field(rs){const n=rs.length,pop=Array(n).fill(0),used=new Set;rs.forEach((r,i)=>{if(r.pop&&r.pop<=n&&!used.has(r.pop)){pop[i]=r.pop;used.add(r.pop)}});const free=Array.from({length:n},(_,i)=>i+1).filter(p=>!used.has(p)),sum=r=>r.stats.reduce((a,b)=>a+b);rs.map((r,i)=>i).filter(i=>!pop[i]).sort((a,b)=>sum(rs[b])-sum(rs[a])||a-b).forEach((i,k)=>pop[i]=free[k]);return rs.map((r,i)=>({...horse(r),pop:pop[i]}))}
const raceOf=()=>({seed:1,course:L.course.id,race:100901,condition:L.course.ground,weather:L.course.weather,season:L.course.season,time:L.course.time,horses:field(L.runners),shuffle:$('shuf').checked,anniv5:$('a5').checked});
