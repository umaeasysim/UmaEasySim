// 계산 통로: 모든 탭의 계산을 여기서 나눠 준다. 워커 묶음(풀)은 셋이다. SIM 은 출주 설정·코스 분석·더미 제작·도감, 나머지는 마신표(mPl)와 캐릭터 랭킹(rP)
// 계산 하나가 RUNS 의 한 줄이다. 답은 그 일을 맡긴 줄로만 돌아가므로 여러 계산이 겹쳐도 서로의 답을 가로채지 않는다
// 한꺼번에 도는 일은 모든 풀을 합쳐 workerCount() 개까지다. 계산이 겹치면 지금 도는 일이 적은 쪽부터 줘서 코어를 고르게 나눈다
const workerCount=()=>clamp((navigator.hardwareConcurrency||4)-1,1,32);   // 코어 하나는 화면용으로 남긴다
const POOLS=[],RUNS=new Set,mkPool=()=>{const P={all:[],idle:[],ep:0,open:null,t:0};POOLS.push(P);return P},SIM=mkPool();
let nBusy=0,turning=false,runTm=0;
const newWorker=()=>new Promise((ok,no)=>{const u=URL.createObjectURL(new Blob([D.worker],{type:'text/javascript'})),w=new Worker(u);w.has=new Set;w.cp=new Set;w.onmessage=e=>{URL.revokeObjectURL(u);e.data.err?no(e.data.err):ok(w)};w.onerror=e=>no(e.message);w.postMessage({wasm,master})});
const poolUsed=P=>[...RUNS].some(r=>r.P==P);
// 풀을 버린다. 그 풀에서 돌던 계산은 그 자리에서 끝난다 (부른 쪽이 live 로 멈춘 것을 안다)
function poolDrop(P){P.ep++;P.open=null;for(const w of P.all){w.terminate();if(w.run){nBusy--;w.run.n--;w.run=null}}P.all=[];P.idle=[];for(const r of[...RUNS])if(r.P==P)runEnd(r);turn()}
const poolIdle=P=>{if(!poolUsed(P))poolDrop(P)};   // 쓰는 계산이 없을 때만 버린다
// 풀을 연다. 다른 풀이 2초 넘게 놀고 있으면 먼저 버린다: 워커가 풀마다 쌓여 메모리를 차지하지 않게
async function poolOpen(P){if(P.all.length)return;if(!P.open){for(const q of POOLS)if(q!=P&&q.all.length&&!poolUsed(q)&&performance.now()-q.t>2000)poolDrop(q);const ep=P.ep,p=P.open=Promise.all(Array.from({length:workerCount()},newWorker)).then(a=>{if(P.ep!=ep){a.forEach(w=>w.terminate());return}P.all=a;P.idle=[...a];P.t=performance.now()}).finally(()=>{if(P.open==p)P.open=null})}return P.open}
// 계산 하나. has(): 줄 일이 남았나, next(워커): 다음 일을 꺼내 [일, 워커에 보낼 것], got(일, 답): 답이 왔을 때, race: 다음 일의 레이스(같은 레이스를 들고 있는 워커에 먼저 준다)
// live() 가 거짓이 되면 새 일을 주지 않고 바로 끝낸다. drain 이면 맡긴 일의 답까지 받고 끝낸다. max: 한꺼번에 돌 일의 상한
async function poolRun(P,name,{live=()=>true,has,next,got,race=()=>null,drain=false,max=1e9}){while(live()&&!P.all.length)await poolOpen(P);if(!live())return;
 return new Promise((ok,no)=>{RUNS.add({P,name,live,has,next,got,race,drain,max,n:0,ok,no});runTm||=setInterval(turn,100);turn();runShow()})}
function runEnd(r,err){if(!RUNS.delete(r))return;r.P.t=performance.now();if(!RUNS.size){clearInterval(runTm);runTm=0}runShow();err===undefined?r.ok():r.no(err)}
function turn(){if(turning)return;turning=true;try{for(;;){let b=null;
  for(const r of[...RUNS]){const on=r.live();if(!on&&!r.drain||!r.n&&(!on||!r.has())){runEnd(r);continue}if(on&&nBusy<workerCount()&&r.n<r.max&&r.P.idle.length&&r.has()&&(!b||r.n<b.n))b=r}
  if(!b)break;try{runStep(b)}catch(e){runEnd(b,e)}}}finally{turning=false}}
function runStep(r){const I=r.P.idle,k=r.race(),i=Math.max(0,I.findIndex(w=>w.race===k)),w=I[i],P=r.P,ep=P.ep,[at,m]=r.next(w);I.splice(i,1);w.run=r;r.n++;nBusy++;
 const back=()=>{if(w.run!=r)return false;w.run=null;r.n--;nBusy--;return true};
 // 오류가 난 워커는 상태를 믿을 수 없어 새것으로 바꾼다. 다른 계산은 그대로 돈다
 const bad=e=>{if(!back())return;w.terminate();P.all.splice(P.all.indexOf(w),1);newWorker().then(x=>{if(P.ep!=ep)return x.terminate();P.all.push(x);P.idle.push(x);turn()}).catch(()=>{if(!P.all.length&&P.ep==ep)poolDrop(P)});runEnd(r,e);turn()};
 w.onerror=e=>bad(e.message);w.onmessage=({data:q})=>{if(q.err)return bad(q.err);if(!back())return;P.idle.push(w);if(RUNS.has(r))try{r.got(at,q)}catch(e){runEnd(r,e)}turn()};w.postMessage(m)}
// 두 가지 이상을 함께 계산할 때 화면 아래에 알린다. 앞 계산은 멈추지 않는다
let runMsgT=0;function runShow(){clearTimeout(runMsgT);runMsgT=setTimeout(()=>{const a=[...new Set([...RUNS].map(r=>r.name))],e=$('runNow');if(a.length>1)e.textContent=`${a.join(', ')} 계산을 함께 하고 있어요. 앞 계산은 멈추지 않고, 코어를 나눠 써서 조금 느려요.`;e.hidden=a.length<2},a2ms())}
const a2ms=()=>new Set([...RUNS].map(r=>r.name)).size>1?150:700;   // 단계 사이의 짧은 틈에 깜빡이지 않게

// ── SIM 풀을 쓰는 공용 함수 ── 여러 판 돌리기, 코스 분석, 스킬 효과 계산, 더미 스킬 채우기가 모두 runJobs 를 쓴다
// 일 = {race: 엔진 입력(Uint8Array), seed, count, ...}. 같은 race 는 Worker 마다 한 번만, 코스 자료도 Worker 마다 한 번만 보낸다
// live(): false 면 새 일을 주지 않는다 (중지 단추). done(일, 결과, 판 수): 결과가 올 때마다. 오류가 나면 reject 한다. name: 화면에 알릴 이름
async function runJobs(jobs,course,{live=()=>true,done,name='더미 스킬 효과',drain=false}){const cd=await courseData(course);let i=0;
 return poolRun(SIM,name,{live,drain,has:()=>i<jobs.length,race:()=>jobs[i].race,got:(at,q)=>done(at,q.r,q.n),next:w=>{const at=jobs[i++],m={seed:at.seed,count:at.count};if(at.ev)m.ev=at.ev;if(at.trace)m.trace=1;if(at.split)m.split=at.split;if(w.race!==at.race){m.race=at.race;w.race=at.race}if(!w.has.has(course)){m.add=[cd];w.has.add(course)}return[at,m]}})}
const dropPool=()=>poolIdle(SIM);
