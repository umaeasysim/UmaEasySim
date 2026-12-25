// ── 프리셋 보관함: 형식과 저장 ── 화면은 screens/lib.js. 모든 탭이 이 보관함 하나를 쓴다
// store 'lib' = {v:1, items:[항목], pf:[즐겨찾기한 계획 이름]}. 항목 = {id,kind,name,t,fav,from,p}
// p 는 조각 모음이고 있는 것만 담는다: course{id,season,weather,ground,time,nd,n} · card,st,stats,apt,mood,ulv,skills · deck[카드 번호, 0 은 빈칸] · pool[덱 밖 후보 카드 4장까지]
//   · opt{add,sp,hint,own,gh,ch,evo,man,scn,plg} · inh{par[부모 2, 조부모 4], code(인자 설계가 쓰는 전체 설계도)} · goal{st,skills,own(카드가 아니라 따로 얻는 스킬)} · runners[출주자]
// kind 는 이름표일 뿐이다. 탭은 자기가 쓰는 조각이 있는 항목을 모두 보여 준다. 꺼내면 복사본이라 보관함의 것은 그대로다
// 위쪽 '계획' 줄에 저장한 계획은 옮기지 않고 '더미'로 함께 보여 준다(lxPlans). 그래서 새로 저장한 계획도 바로 보이고, 예전 저장도 그대로 남는다
// 모르는 카드나 스킬은 저장에서 지우지 않고, 꺼낼 때만 건너뛴다(lxP 는 읽을 때만 쓴다)
const LX_K={course:'코스',deck:'덱',inh:'인자',goal:'목표 스킬',dummy:'더미',lineup:'편성'},lxCp=x=>JSON.parse(JSON.stringify(x));
const lxRead=()=>{const o=store.get('lib');return o&&Array.isArray(o.items)?{pf:[],...o}:{v:1,items:[],pf:[]}};
// 저장 공간이 꽉 차면 store.set 이 조용히 지나가므로 다시 읽어 확인한다
const lxWrite=o=>{store.set('lib',o);return store.raw('lib')==JSON.stringify(o)};
const lxId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const lxNums=a=>Array.isArray(a)?a.map(x=>Math.round(+x)||0):undefined,lxPad=(a,n)=>Array.from({length:n},(_,i)=>a?.[i]||0);
const lxCo=c=>COURSE[c?.id]?{id:+c.id,season:clamp(+c.season||1,1,5),weather:clamp(+c.weather||0,0,4),ground:clamp(+c.ground||0,0,4),time:clamp(+c.time||2,1,4),nd:!!c.nd,...(+c.n>1?{n:clamp(Math.round(+c.n),2,18)}:{})}:undefined;
// 저장된 조각을 화면이 믿고 쓸 수 있는 모양으로 읽는다
function lxP(p){p=p&&typeof p=='object'?p:{};const o={},put=(k,v)=>{if(v!==undefined)o[k]=v},N=lxNums,O=x=>x&&typeof x=='object'?x:{};put('course',lxCo(p.course));if(+p.card)o.card=+p.card;if(+p.st)o.st=clamp(Math.round(+p.st),1,5);const s=N(p.stats);if(s?.length==5)o.stats=s.map(v=>clamp(v,1,2500));
 if(/^[SA-G]{10}$/.test(p.apt))o.apt=p.apt;if(+p.mood)o.mood=clamp(+p.mood,1,5);if(+p.ulv)o.ulv=clamp(+p.ulv,1,6);put('skills',N(p.skills)?.filter(Boolean));put('deck',N(p.deck)?.slice(0,10));put('pool',N(p.pool)?.filter(Boolean).slice(0,4));if(p.opt){const q=O(p.opt),n=(k,a,b)=>q[k]==null?{}:{[k]:clamp(Math.round(+q[k])||0,a,b)};o.opt={add:N(q.add)?.filter(x=>D.skills[x])||[],evo:Object.fromEntries(Object.entries(O(q.evo)).map(([k,v])=>[k,+v||0])),man:N(q.man)||[],...n('sp',0,20000),...n('hint',0,5),...n('own',0,3),...n('gh',0,1),...(q.ch==null?{}:{ch:!!q.ch}),...(q.scn==null?{}:{scn:+q.scn||0}),...(N(q.plg)?.length?{plg:N(q.plg)}:{})}}
 if(p.inh)o.inh={par:lxPad(N(O(p.inh).par),6),...(typeof p.inh.code=='string'?{code:p.inh.code}:{})};if(p.goal)o.goal={st:clamp(Math.round(+O(p.goal).st)||2,1,5),skills:N(p.goal.skills)?.filter(Boolean)||[],own:N(p.goal.own)?.filter(Boolean)||[]};if(Array.isArray(p.runners))o.runners=p.runners.slice(0,18).map(r=>valid(O(r)));return o}
// 계획(core/plan.js) ↔ 조각
function lxFromPlan(p){const{sup,par,...opt}=p.deck||{};return{...(p.course?{course:p.course}:{}),card:p.card,st:p.st,stats:p.stats,...(p.apt?{apt:p.apt}:{}),mood:p.mood,ulv:p.ulv,skills:p.skills||[],...(sup?{deck:sup}:{}),...(par?{inh:{par}}:{}),opt}}
function lxToPlan(p){const n=p.deck?.length>8?10:p.deck?.length>6?8:6;return{course:p.course,card:CARD[p.card]?p.card:null,st:p.st||2,stats:p.stats,apt:p.apt||null,mood:p.mood||5,ulv:p.ulv||4,skills:p.skills||lxGoal(p)?.skills||[],deck:{sup:lxPad(p.deck,n).map(x=>SUP[x]?x:0),par:lxPad(p.inh?.par,6).map(x=>CARD[x]?x:0),add:[],evo:{},man:[1,1,1,1,1],...lxCp(p.opt||{})}}}
const lxPlans=()=>{const pf=lxRead().pf;return Object.entries(planDB().list).map(([n,p])=>({id:'plan:'+n,plan:n,kind:'dummy',name:n,t:Date.parse(String(p.saved||'').replace(' ','T')+'Z')||0,fav:pf.includes(n),from:'계획',p:lxFromPlan(p)}))};
const lxRaw=()=>[...lxRead().items.filter(i=>i&&i.id&&LX_K[i.kind]&&i.p),...lxPlans()];
const lxAll=()=>lxRaw().map(i=>({...i,name:String(i.name||'이름 없음'),p:lxP(i.p)}));
// 목표 스킬: 따로 없으면 더미가 고른 스킬을 목표로 본다. 계승기는 카드로 못 얻으니 '따로 얻는 스킬'이다
const lxGoal=p=>p.goal?.skills.length?p.goal:p.skills?.length&&p.st?{st:p.st,skills:p.skills.filter(s=>s!=OON&&s!=uniq(p.card)),own:p.skills.filter(s=>String(s)[0]=='9')}:null;
const lxHas=(p,k)=>k=='course'?!!p.course:k=='deck'?!!p.deck?.some(x=>SUP[x]):k=='inh'?!!p.inh?.par.some(x=>CARD[x]):k=='goal'?!!lxGoal(p)?.skills.length:k=='dummy'?!!(CARD[p.card]&&p.st&&p.stats):!!p.runners?.length;
// 저장. 같은 종류·같은 이름이면 바꾼다. 저장하지 못하면 false
function lxSave(kind,name,p,from){const o=lxRead(),i=o.items.find(x=>x.kind==kind&&x.name==name),v={p:lxCp(p),t:Date.now(),from};if(i)Object.assign(i,v);else o.items.unshift({id:lxId(),kind,name,fav:false,...v});return lxWrite(o)}
const lxFree=(kind,name)=>{const has=new Set(lxRead().items.filter(i=>i.kind==kind).map(i=>i.name));let n=name;for(let k=2;has.has(n);k++)n=`${name} (${k})`;return n};
function lxEdit(id,f){const o=lxRead(),i=o.items.find(x=>x.id==id);if(!i)return false;f(i,o);return lxWrite(o)}
// 파일: 보관함, 계획, 편성, 예전 파이썬 프리셋을 알아서 읽는다
function lxExport(){const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify({format:'umaeasyplay-lib',v:1,items:lxRaw().map(({plan,...i})=>plan?{...i,id:lxId()}:i)},null,1)],{type:'application/json'})),download:'uma_presets.json'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function lxImport(files){const o=lxRead(),msg=[];let n=0;for(const f of files){let x;try{x=JSON.parse(await f.text())}catch{msg.push(`${f.name}: JSON 형식이 아니에요.`);continue}const pl=p=>({kind:'dummy',name:p.name||f.name.replace(/\.json$/i,''),from:p.from||'계획',p:lxFromPlan(p)});let L2;
  try{L2=x?.format=='umaeasyplay-lib'?x.items:x?.format=='umaeasyplay-plan'?x.plans.map(pl):x?.format=='umaeasyplay-lineup'?[{kind:'lineup',name:f.name.replace(/\.json$/i,''),from:'편성 파일',p:{course:x.course,runners:x.runners}}]:[planFromPython(x,f.name)].filter(Boolean).map(pl)}catch{}
  if(!Array.isArray(L2)||!L2.length){msg.push(`${f.name}: 알 수 없는 형식이에요.`);continue}
  let same=0;for(const i of L2){if(!LX_K[i?.kind]||!i.p||typeof i.p!='object')continue;const name=String(i.name||'이름 없음').slice(0,60),z=JSON.stringify(i.p);if(o.items.some(y=>y.kind==i.kind&&JSON.stringify(y.p)==z)){same++;continue}let nm2=name;for(let k=2;o.items.some(y=>y.kind==i.kind&&y.name==nm2);k++)nm2=`${name} (${k})`;o.items.unshift({id:lxId(),kind:i.kind,name:nm2,t:+i.t||Date.now(),fav:!!i.fav,from:String(i.from||'파일').slice(0,30),p:i.p});n++}if(same)msg.push(`이미 있는 프리셋 ${same}개는 건너뛰었어요.`)}
 if(n&&!lxWrite(o))return['저장 공간이 꽉 차서 넣지 못했어요.'];return[n?`프리셋 ${n}개를 넣었어요.`:'새로 넣은 프리셋이 없어요.',...msg]}
