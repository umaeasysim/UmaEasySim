// ── 캐릭터 랭킹 계산 ── (화면은 rank.js)
// 고른 편성(대도주·도주·선행·선입·추입·디버프 마릿수)으로 강한 캐릭터끼리 겨룬 1착률을 낸다.
// 1) 공통 스킬: 각질마다 사용자가 고른 덱(서포트 카드 6장)의 스킬. 덱이 없으면 범용 스킬 몇 개만 단다. 계승기 순서만 재고 저장한다
// 2) 예선: 각질 적성 B 이상인 의상 전부 → 72줄 → 32줄 → 16줄 (각질마다). 진화 갈래가 여럿이면 각각 달려 보고 좋은 쪽 하나만 남긴다
// 3) 본선: 각질마다 16줄끼리 겨룬다. 같은 각질의 말은 모두 똑같은 공통 스킬을 단다(사용자 규칙)
// 편성마다 난수 시드를 다르게 쓴다. 같은 시드를 돌려 쓰면 운이 한쪽으로 쏠린다
// 계산은 이 탭만의 Worker 로 한다: 다른 탭의 계산(runJobs)과 섞이지 않는다.
const R_VER=2,R_N0=['대도주','도주','선행','선입','추입','디버프'],R_ST=[1,2,3,4],R_MAX=18,R_FIN=16;
// 자주 쓰는 편성 (9마리 기준). 다른 출전 수와 디버프 금지 대회는 비율을 맞춰 늘린다
const R_PS=[['대도주 견인',[1,1,1,2,2,2]],['고르게',[0,2,2,2,2,1]],['도주 없음',[0,0,3,3,3,0]],['선행 많이',[1,1,3,2,1,1]],['선입·추입 많이',[0,1,1,3,3,1]],['디버프 없이',[1,2,2,2,2,0]]];
function rScale(p,N,nd){p=[...p];if(nd)p[5]=0;if(p.reduce((a,b)=>a+b)==N)return p;const t=Math.min(p[0],Math.max(0,N-1)),rest=p.slice(1),S=rest.reduce((a,b)=>a+b),x=rest.map(v=>v*(N-t)/S),o=x.map(Math.floor);let left=N-t-o.reduce((a,b)=>a+b);
 for(const i of x.map((v,i)=>i).sort((a,b)=>(x[b]-o[b])-(x[a]-o[a])||a-b)){if(left<=0)break;if(rest[i]){o[i]++;left--}}return[t,...o]}
const rPresets=()=>R_PS.map(([n,p],i)=>[n,rScale(p,rNum(),rC().nd),i]).filter(x=>!(rC().nd&&x[2]==5));

// ── 이 탭의 코스와 설정 ── 보통은 계획 코스를 따라간다. 따로 고르면 rO.own 에만 두고 L.course 는 바꾸지 않는다
// rO = {own: {id,season,weather,ground,time,ev(대회 번호, 없으면 -1),n(사용자 코스의 출전 수), nd(마신표에서 넘어온 디버프 금지)} | null, nu: 편성 마릿수 6개, sk: 비교할 스킬 (o 보유, e 이벤트, c 공통)}
// cf = {코스 번호: {sc: 고른 시나리오(0 = 자동), d: {각질: 서포트 카드 6칸}, x: {각질: {스킬: 1 넣기 | 0 빼기}}, s: {각질: 직접 넣은 스탯 5개}}}. 추천 덱은 코스마다 다르므로 코스별로 기억한다
const rCfFix=a=>{const out={};for(const id in a||{})try{const o=a[id],st=(f)=>Object.fromEntries([1,2,3,4].map(s=>[s,f(o,s)]).filter(x=>x[1]));if(!COURSE[id])continue;out[id]={sc:D.scn.some(s=>s[0]==o.sc)?+o.sc:0,d:st((o,s)=>o.d?.[s]?.length==6&&o.d[s].map(x=>SUP[x]?+x:0)),x:st((o,s)=>o.x?.[s]&&Object.fromEntries(Object.entries(o.x[s]).filter(([k])=>D.skills[k]).map(([k,v])=>[k,+!!v]))),s:st((o,s)=>o.s?.[s]?.length==5&&o.s[s].map(v=>clamp(Math.round(+v)||0,1,2500)))}}catch{}return out};
let rO=(()=>{const s=store.get('rk')||{},o=s.own,n=(v,a,b)=>clamp(Math.round(+v)||0,a,b);return{own:o&&mCan(o.id)&&SEA[o.season]&&WEA[o.weather]&&GRO[o.ground]&&TIM[o.time]?{...Object.fromEntries(M_F.map(k=>[k,+o[k]])),ev:D.events[o.ev]?.[1]==o.id?+o.ev:-1,n:n(o.n||9,2,R_MAX),...(typeof o.nd=='boolean'?{nd:o.nd}:{})}:null,nu:Array.isArray(s.nu)&&s.nu.length==6?s.nu.map(v=>n(v,0,R_MAX)):null,sk:/^o?e?c?$/.test(s.sk||'')&&s.sk||'oec',cf:rCfFix(s.cf)}})();
const rKeep=()=>store.set('rk',{...(store.get('rk')||{}),own:rO.own,nu:rO.nu,sk:rO.sk,cf:rO.cf});
const rEv=()=>rO.own?rO.own.ev:evIdx(),rLoh=()=>/^LOH/i.test(D.events[rEv()]?.[0]||''),rNum=()=>rEv()>=0?(rLoh()?12:9):rO.own?.n||9,rKind=()=>rEv()<0?'사용자 코스':rLoh()?'LOH':'챔미';
let rCM=[null,null];const rC=()=>{const o=rO.own;if(!o)return L.course;if(rCM[0]!==o){const c=Object.fromEntries(M_F.map(k=>[k,o[k]]));c.nd=o.nd??!!D.events[o.ev]?.[8];rCM=[o,c]}return rCM[1]};
// 계산을 시작한 때의 코스. 도는 동안 화면에서 다른 코스나 편성을 골라도 하던 계산은 처음 것 그대로 간다
let rCtx=null;const rPin=()=>rCtx={c:{...rC()},ev:rEv()<0?null:rEv(),a5:$('a5').checked,cf:rCf()},rIn=f=>mUse(rCtx.c,rCtx.ev,f);   // 공용 함수(fits, never, raceOf)를 그 코스로 부른다. 기다림(await) 없이 바로 되돌린다
const rNu=()=>rO.nu??=rScale(R_PS[0][1],rNum(),rC().nd),rAces=nu=>nu.slice(1,5).reduce((a,b)=>a+b),rSum=nu=>nu.reduce((a,b)=>a+b);
// 결과 열쇠: 코스·조건·엔진·자료·편성·비교 스킬 중 하나라도 다르면 다른 결과다
const rBase=()=>{const o=rC();return[R_VER,ENGINE,D.ours_ver||'',D.built,o.id,o.season,o.weather,o.ground,o.time,!!o.nd,$('a5').checked,rNum()]};
const rKey=(sk=rO.sk,nu=rNu())=>JSON.stringify(['r',...rBase(),sk,nu,rCf().k]),rKitKey=()=>JSON.stringify(['kit',...rBase(),rCf().k]);

// ── 스킬 값과 묶음 ──
const rGrp=s=>D.skills[s][5]||s,rLow=s=>(D.low[s]||[]).map(Number),rAptIdx=st=>5+st,rDist=()=>dIdx(COURSE[rC().id]),rGround=()=>COURSE[rC().id][3]==2?1:0,rAptOf=(c,st)=>{const a=CARD[c][3];return[a[rGround()],a[rDist()],a[rAptIdx(st)]]};
// 필요 SP: 흰색 40%, 금색 30% 할인(힌트와 수완가), 금색은 하위 스킬 값까지
const rC1=s=>{const v=D.skills[s];return!v||v[3]>2||String(s)[0]=='9'?0:Math.ceil((D.cost[s]||0)*(v[3]==2?70:60)/100)},rCUp=s=>rC1(s)+rLow(s).reduce((a,w)=>a+rCUp(w),0),rOrig=(c,s)=>{const o=(D.evo[c]||[]).find(x=>x[0]==s);return o?+o[1]:s};

// ── 덱, 범용 스킬, 시나리오, 스탯 ── (사용자 규칙 2026-12-25)
// 시나리오만의 금색 스킬. 시나리오 진화(D.evoS)는 진화 전 금색을 가졌을 때 바뀐다
const R_SCG={5:[210261,210271,210281],6:[210291],7:[210301],8:[210321],9:[210341],10:[210351],11:[210361],12:[210371],13:[210381]};
// 대회 때 한국에 열려 있을 가장 새 시나리오. 한국 일정이 없는 대회는 일본 일정으로, 사용자 코스는 지금 시나리오로
function rScn0(){const e=D.events[rEv()];if(!e)return scn();const jp=!/^\d{4}/.test(e[6]),d=(/\d{4}-\d\d-\d\d/.exec(e[6])||[''])[0],i=jp?5:4;return D.scn.filter(s=>s[i]&&s[i]<=d).sort((a,b)=>a[i]<b[i]?1:-1)[0]||scn()}
const rCo=()=>rO.cf[rC().id]||{sc:0,d:{},x:{},s:{}},rScn=()=>D.scn.find(s=>s[0]==rCo().sc)||rScn0();
// 기본 스탯: 스피드·파워·지능은 시나리오 상한, 근성 1200, 스태미나는 거리마다. 중거리는 1200에서 시작해 2400m 에서 R_STM 이 되게 늘린다
// R_STM: 범용 스킬만 단 말을 1200~1700 으로 달려 봤을 때, 1700 보다 0.4마신 넘게 느려지지 않는 값. 2000m 는 네 각질 모두 1200 으로 충분했다
const R_STM={1:1600,2:1500,3:1500,4:1500};
const rStat0=st=>{const s=rScn()[2],d=COURSE[rC().id][2],sta=d<1401?1000:d<1801?1200:d<2401?Math.round((1200+(R_STM[st]-1200)*Math.max(0,d-2000)/400)/50)*50:1700;return[s[0],Math.min(sta,s[1]),s[2],Math.min(1200,s[3]),s[4]]},rStv=st=>rCo().s[st]||rStat0(st);
// 아래 넷은 그 코스로 부른다(rIn 또는 mUse 안)
const rCan=(s,st)=>!!D.skills[s]&&!limits(s)&&engKnows(s)&&fits(s,COURSE[L.course.id],st),rScE=(s,sc)=>(D.evoS[sc]||[]).find(x=>x[1]==s)?.[0],rUp=(s,st,sc)=>{const e=rScE(s,sc);return e&&rCan(s,st)&&rCan(e,st)?+e:s};
const R_DN=['','단거리','마일','중거리','장거리'],rGenW=st=>{const d=COURSE[L.course.id][2],n=R_DN[d<1401?1:d<1801?2:d<2401?3:4];return[n+' 코너○',n+' 직선○',STYLE[st]+' 코너○',STYLE[st]+' 직선○'].map(idOf)};
// 각질 하나에서 고를 수 있는 공통 스킬 [{s: 진화 전 번호, e: 다는 번호, w: 얻는 곳, on}]. 덱이 없으면 범용 스킬만, 덱이 있으면 덱 + 범용 흰색 + 시나리오 금색이 기본이다
// 카드 한 장의 금색은 기본으로 하나만 켠다: 시나리오 진화가 되는 것, 없으면 카드 자료에 먼저 나오는 것
function rItems(st,o=rCo(),sc=rScn()[0]){const dk=(o.d[st]||[]).filter(Boolean),X=o.x[st]||{},M=new Map,put=(s,w,on)=>{if(!s||s==OON||!rCan(s,st)&&!rCan(rUp(s,st,sc),st))return;const h=M.get(s);if(h){h.on||=on;return}M.set(s,{s,e:rUp(s,st,sc),w,on})},g=s=>D.skills[s]?.[3]==2;
 for(const i of dk){const c=SUP[i],a=[...new Set([...c[5],...c[4]].map(Number))].filter(s=>D.skills[s]&&D.skills[s][3]<3&&(rCan(s,st)||rCan(rUp(s,st,sc),st))),G=a.filter(g),G1=G.find(s=>rUp(s,st,sc)!=s)||G[0];for(const s of a)put(s,c[1],!g(s)||s==G1)}
 for(const s of['호선의 프로페서','한줄기 질풍'].map(idOf))put(s,'범용',!dk.length);for(const s of R_SCG[sc]||[])put(s,'시나리오',true);for(const[,s]of D.evoS[sc]||[])put(+s,'시나리오',!dk.length&&rCan(rScE(s,sc),st)&&!(st>2&&/중위권 그룹 이전|전방/.test(D.skills[s][1])));for(const s of rGenW(st))put(s,'범용',true);
 const A=[...M.values()];for(const x of A)if(X[x.s]!=null)x.on=!!X[x.s];return A}
// 켠 것 중 같은 계열은 등급이 높은 하나만
const rKit=(st,A=rItems(st))=>{const G=new Map;for(const{s,on}of A)if(on){const g=rGrp(s),o=G.get(g);if(!o||D.skills[s][3]>D.skills[o][3]||D.skills[s][3]==D.skills[o][3]&&rLow(s).includes(o))G.set(g,s)}return[...G.values()]};
// 지금 고른 덱·시나리오·스탯의 풀이. k 는 결과 열쇠에 들어간다: 달라진 것이 하나라도 있으면 다른 결과다
let rCfM=['',null];const rCf=()=>{const c=rC(),k0=JSON.stringify([c,rEv(),rCo(),scn()[0]]);if(rCfM[0]!=k0){const sc=rScn()[0],stat=Object.fromEntries(R_ST.map(s=>[s,rStv(s)])),kit=mUse(c,rEv()<0?null:rEv(),()=>Object.fromEntries(R_ST.map(s=>[s,rKit(s)]))),deck=Object.fromEntries(R_ST.map(s=>[s,[...(rCo().d[s]||[0,0,0,0,0,0])]]));rCfM=[k0,{sc,stat,kit,deck,k:JSON.stringify([sc,R_ST.map(s=>[stat[s],kit[s]])])}]}return rCfM[1]};

// ── 자체 스킬 ── CARD[6] 은 보유(초기·각성)와 이벤트를 이어 붙인 것이라, 이벤트(D.cev)에 있는 만큼 뒤에서 빼면 보유다
const rEvt=c=>(D.cev?.[c]||[]).map(Number),rOwn=c=>{const a=CARD[c][6].map(Number);for(const s of rEvt(c)){const i=a.lastIndexOf(s);if(i>=0)a.splice(i,1)}return a};
let rUpM=null;const rUps=s=>{if(!rUpM){rUpM=new Map;for(const k in D.low)if(D.skills[k]?.[4])for(const w of rLow(k))(rUpM.get(w)||rUpM.set(w,[]).get(w)).push(+k)}return rUpM.get(s)||[]};
// 금색은 고른 스킬 안에 실제로 있을 때만. ○ 는 ◎ 로 올린다
const rRaise=(s,set)=>{const u=rUps(s),g=u.filter(k=>set.includes(k)).sort((a,b)=>D.skills[b][3]-D.skills[a][3])[0];return g||u.find(k=>D.skills[k][3]==D.skills[s][3]&&D.skills[k][0].replace('◎','○')==D.skills[s][0])||s};
// 의상 하나의 자체 스킬 묶음들 (진화 갈래마다 하나). 진화는 보유 스킬을 고를 때만, 원래 금색 대신 단다
function rBases(c,st,sk){const co=COURSE[L.course.id],set=[...(sk.includes('o')?rOwn(c):[]),...(sk.includes('e')?rEvt(c):[])];if(!set.length)return[{sk:[],evs:[]}];const G=new Map;
 for(const s0 of set){const v0=D.skills[s0];if(!v0||!v0[4]||v0[3]!=1&&v0[3]!=2||String(s0)[0]=='9')continue;const s=rRaise(s0,set),g=rGrp(s),o=G.get(g);if(!o||D.skills[o][3]<D.skills[s][3])G.set(g,s)}
 const by=new Map;if(sk.includes('o'))for(const[e,o]of D.evo[c]||[])by.set(+o,[...(by.get(+o)||[]),+e]);let W=[new Map];for(const[o,es]of by)W=W.flatMap(m=>es.map(e=>new Map([...m,[o,e]])));
 const seen=new Set,out=[];for(const ev of W){const a=[],evs=[];for(const s of G.values()){if(s==OON)continue;const u=ev.get(s)||s;if(limits(u)&&!ev.has(s)||!engKnows(u)||!fits(u,co,st))continue;a.push(u);if(ev.has(s))evs.push(u)}const k=a.join();if(!seen.has(k)){seen.add(k);out.push({sk:a,evs})}}return out}
// 공통 스킬을 겹쳐 단다: 자체 스킬과 같은 계열이면 등급이 높은 쪽 하나만 남기고, 빈자리를 다른 스킬로 채우지 않는다
function rWear(c,own,C){const og=new Map(own.map(s=>[rGrp(rOrig(c,s)),s])),add=[],drop=new Set;let ov=0;for(const s of C){const o=og.get(rGrp(s))??[...og.values()].find(z=>rLow(rOrig(c,z)).includes(s)||rLow(s).includes(rOrig(c,z)));if(o==null){add.push(s);continue}ov++;if(rOrig(c,o)==o&&rLow(s).includes(o)){drop.add(o);add.push(s)}}return{kit:[...own.filter(s=>!drop.has(s)),...add],ov}}
let rInhM=null;const rInh=()=>rInhM??=new Map(D.cards.filter(c=>c[5]).map(c=>[+inhOf(c[0]),c[1]]).filter(([s])=>s&&D.skills[s]&&engKnows(s)));   // 계승기 번호 → 주인 이름
const rInhFor=(c,IH)=>IH.filter(s=>rInh().get(s)!=CARD[c][1]).slice(0,2);
// 겨룰 줄 전부: 마장·거리는 카드 그대로, 각질 적성은 B 이상
function rRows(sk,nu,K){const out=[];for(const st of R_ST)if(nu[st])for(const x of D.cards)if(x[5]&&'SAB'.includes(x[3][rAptIdx(st)])){const c=x[0];for(const b of rBases(c,st,sk)){const w=sk.includes('c')?rWear(c,b.sk,K[st].C):{kit:b.sk,ov:0};out.push({c,st,base:b.sk,evs:b.evs,kit:w.kit,ov:w.ov,inh:sk.includes('c')?rInhFor(c,K[st].IH):[]})}}
 if(sk.includes('c'))for(const x of out)x.kit=x.kit.map(s=>rUp(s,x.st,rCtx.cf.sc));return out}

// ── 말과 편성 ── 능력치는 각질마다 고른 값(rStv. 끌어 주는 대도주는 도주 + 스태미나 300), 컨디션 보통, 고유기 Lv5
const rHorse=(c,st,skills,apt)=>({...blank(),card:c,strategy:st,mood:3,ulv:5,stats:rCtx.cf.stat[st==5?1:st].map((v,i)=>st==5&&i==1?v+300:v),apt:apt||CARD[c][3],skills:[uniq(c),...skills].filter(Boolean).map(Number),tag:'랭킹'}),rRun=(x,kit=x.kit)=>rHorse(x.c,x.st,[...kit,...x.inh]);
// 앞에서 끄는 대도주(트윈 터보)와 디버프 말(나이스 네이처)은 순위에 넣지 않는 도우미라 어느 코스에서나 적성 A 로 둔다
const R_AA='AAAAAAAAAA',R_TOW=106601,R_DEB=[200691,201151,201161,200831,200861,200891,200921,200851,200881,200911,200941];
const rTow=(sk,C)=>{const b=rBases(R_TOW,1,sk)[0].sk;return rHorse(R_TOW,5,[...(C?rWear(R_TOW,b,C).kit.map(s=>rUp(s,1,rCtx.cf.sc)):b),OON],R_AA)},rDebH=()=>{const c=D.cards.find(c=>c[1]=='나이스 네이처')[0];return{...rHorse(c,4,R_DEB,R_AA),stats:[1000,1200,1000,800,1400]}};
const rRace=H=>enc({...raceOf(),shuffle:true,anniv5:rCtx.a5,horses:field(H)});   // rIn 안에서 부른다

// ── 이 탭의 Worker ── rEp 가 바뀌면(멈추기, 새 계산) 돌던 일을 바로 버린다
let rEp=0;const rP=mkPool(),rDrop=()=>poolDrop(rP),rStopAll=()=>{rEp++;rDrop()};
// jobs: {race, seed, count, ev?}. 끝까지 돌면 true, 멈췄으면 false
async function rJobs(jobs,done){const me=rEp;let i=0;await poolRun(rP,'캐릭터 랭킹',{live:()=>me==rEp,has:()=>i<jobs.length,race:()=>jobs[i].race,got:(at,q)=>done(at,q.r,q.n),
 next:w=>{const at=jobs[i++],m={job:1,seed:at.seed,count:at.count};if(at.ev)m.ev=at.ev;if(w.race!==at.race)m.race=w.race=at.race;return[at,m]}});return me==rEp}
// 스킬을 하나씩 더했을 때의 마신. sets: [{H: 편성(0번이 재는 말), c: 후보, seed}] → Map(스킬 → 여러 편성 평균)
async function rEval(sets,n,prog){const cs=10,B=60,T=[],acc=new Map;rIn(()=>{for(const x of sets){const race=rRace(x.H);for(let b=0;b<x.c.length;b+=B)for(let o=0;o<n;o+=cs)T.push({race,seed:x.seed+o,count:cs,ev:enc({horse:0,skills:x.c.slice(b,b+B).map(s=>[s,1]),seed:x.seed+o,min:cs,max:cs,se:0})})}});let k=0;
 const ok=await rJobs(T,(at,r)=>{for(const x of r){const a=acc.get(x.id)||acc.set(x.id,[0,0]).get(x.id);a[0]+=x.sum;a[1]+=x.n}prog(++k/T.length)});return ok?new Map([...acc].map(([s,a])=>[s,a[0]/a[1]])):null}

// ── 1) 계승기 ── 공통 스킬(rKit)을 단 각질 대표 말 둘(적성은 모두 A)에 계승기를 하나씩 달아 재고, 가장 좋은 것을 단 채로 상위 14개를 다시 잰다
const R_REP={1:[110401,103103],2:[113301,111002],3:[109701,113201],4:[111501,101201]};
async function rKits(prog){const key=rKitKey(),sh=rScale(R_PS[0][1],rNum(),rC().nd),old=await ridb.get(key);if(old)return old.K;const sc=rCtx.cf.sc,K=Object.fromEntries(R_ST.map(s=>[s,{C:rCtx.cf.kit[s]}]));let step=0;
 // 상대 편성: 기본 편성(대도주 견인)에서 자기 자리 하나를 뺀 것
 const riv=(st,rep,kit)=>{const n=sh.slice();n[n[st]?st:n[3]?3:4]--;const o=[];for(const s of R_ST)for(let i=0;i<n[s];i++){const c=R_REP[s][(i+(s==st&&rep==R_REP[s][0]?1:0))%2];o.push(rHorse(c,s,kit[s],R_AA))}if(n[0])o.push(rTow('',K[1].C));for(let i=0;i<n[5];i++)o.push(rDebH());return o};
 const kit=rIn(()=>Object.fromEntries(R_ST.map(s=>[s,K[s].C.map(x=>rUp(x,s,sc))]))),all=rIn(()=>[...rInh().keys()].filter(s=>!banned(s)&&!limits(s)));for(const st of R_ST){const H=(i,x)=>[rHorse(R_REP[st][i],st,[...kit[st],...x],R_AA),...riv(st,R_REP[st][i],kit)],by=r=>[...r].sort((a,b)=>b[1]-a[1]).map(x=>x[0]),q=p=>prog((step+p)/4);
  const a=await rEval(rIn(()=>[0,1].map(i=>({H:H(i,[]),c:all,seed:80000+i*500}))),20,p=>q(p*.6));if(!a)return null;const o=by(a),t=o[0],b=await rEval(rIn(()=>[0,1].map(i=>({H:H(i,[t]),c:o.slice(1,15),seed:82000+i*500}))),60,p=>q(.6+p*.4));if(!b)return null;step++;K[st].IH=[t,...by(b)]}
 await ridb.set(key,{key,t:Date.now(),K},60);return K}

// ── 2) 예선, 3) 본선 ── 1착률은 그 편성에 선 판만 센다
const rStat=()=>({n:0,w:0,t:0,rk:0}),rW=x=>x.r.n?x.r.w/x.r.n:0;
function rLineups(R,nu,races,ex,sd){const cs=5,q={},T=[];let g=(sd*7919)&0x7fffffff;const rnd=()=>{g=(Math.imul(g,1103515245)+12345)&0x7fffffff;return(g>>>8)/0x800000};
 // 모든 줄이 비슷한 판 수를 뛰도록 각질마다 섞은 줄에서 차례로 꺼낸다. 한 판에 같은 캐릭터는 하나만
 const next=(st,s)=>{for(let t=0;t<200;t++){if(!q[st]?.length){const a=R.filter(r=>r.st==st);for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}q[st]=a}const z=q[st].findIndex(x=>!s.has(CARD[x.c][1]));if(z>=0){const x=q[st].splice(z,1)[0];s.add(CARD[x.c][1]);return x}q[st]=[]}return null};
 for(const x of R)x.r=rStat();for(let i=0;i<races/cs;i++){const s=new Set,id=R_ST.flatMap(st=>Array.from({length:nu[st]},()=>next(st,s))).filter(Boolean);T.push({id,race:rRace([...id.map(x=>rRun(x)),...ex]),seed:sd*100003+i*cs,count:cs})}return T}
async function rPlay(R,nu,races,ex,sd,prog){const T=rIn(()=>rLineups(R,nu,races,ex,sd));let k=0;return rJobs(T,(at,r,c)=>{at.id.forEach((x,i)=>{const h=r[i].rank,z=x.r;z.n+=c;z.w+=h[0];z.t+=h[0]+(h[1]||0)+(h[2]||0);z.rk+=h.reduce((a,v,j)=>a+v*(j+1),0)});prog(++k/T.length)})}
function rCut(R,N,one,k){return R_ST.flatMap(st=>{const s=new Set,sc=x=>x.r.n?rW(x)-k*x.r.rk/x.r.n:-99;return R.filter(x=>x.st==st).sort((a,b)=>sc(b)-sc(a)).filter(x=>!one||!s.has(x.c)&&s.add(x.c)).slice(0,N)})}
// say(글, 0~1), show(결과, 끝났나). 멈추면 null
async function rCompute(say,show){rPin();const sk=rO.sk,nu=[...rNu()],key=rKey(),t0=performance.now(),need=sk.includes('c');
 const K=need?await rKits(p=>say('계승기 고르는 중 (이 덱은 처음이라 한 번만)',p,1)):null;if(need&&!K)return null;
 let R=rIn(()=>rRows(sk,nu,K));const all=[...new Set(R.map(x=>x.c+':'+x.st))],ex=rIn(()=>[...Array(nu[0]).fill(0).map(()=>rTow(sk,K?.[1].C)),...Array(nu[5]).fill(0).map(()=>rDebH())]);
 // 판 수: 줄마다 최소 몇 판은 뛰게. 자리가 적은 각질에 맞춘다
 const races=n=>Math.ceil(Math.max(...R_ST.filter(s=>nu[s]).map(s=>R.filter(x=>x.st==s).length*n/nu[s]))/5)*5,W=[150,170,280,1100],tot=[races(W[0]),0,0,0].map((x,i)=>i?Math.ceil(Math.max(...R_ST.filter(s=>nu[s]).map(s=>[0,72,32,R_FIN][i]*W[i]/nu[s]))):x),all4=tot.reduce((a,b)=>a+b);let past=0;
 for(const[i,N,one,k]of[[0,72,0,1],[1,32,1,.05],[2,R_FIN,1,.05]]){const n=Math.min(tot[i],races(W[i]));if(!await rPlay(R,nu,n,ex,40+i,p=>say(`예선 ${i+1}차 · ${new Set(R.map(x=>x.c+':'+x.st)).size}명`,(past+p*tot[i])/all4,2)))return null;past+=tot[i];R=rCut(R,N,one,k)}
 const fin=new Set(R.map(x=>x.c+':'+x.st)),S={key,t:0,sk,nu,sec:0,cf:rCtx.cf,com:K&&Object.fromEntries(R_ST.map(s=>[s,K[s].C])),rest:all.filter(x=>!fin.has(x)).map(x=>x.split(':').map(Number)),rows:[],done:false};
 const put=()=>{S.rows=R.filter(x=>x.r.n).map(x=>({c:x.c,st:x.st,n:x.r.n,w:rW(x),t:x.r.t/x.r.n,base:x.base,evs:x.evs,kit:x.kit,ov:x.ov,inh:x.inh})).sort((a,b)=>b.w-a.w)};let last=0;
 if(!await rPlay(R,nu,races(W[3]),ex,60,p=>{say(`본선 · 각질마다 ${R_FIN}명`,(past+p*tot[3])/all4,3);const t=performance.now();if(p<1&&p>.08&&t-last>1500){last=t;put();show(S,false)}}))return null;
 put();S.done=true;S.t=Date.now();S.sec=(performance.now()-t0)/1000;await ridb.set(key,S,60);return S}

// ── 무엇 때문에 강한가 ── 지금 편성의 본선 상위 말들과 달리며, 고유기나 진화를 뺐을 때(진화는 원래 금색으로) 같은 시드에서 느려진 마신
async function rWhy(S,x){rPin();const nu=[...S.nu];nu[x.st]--;const n=300,cs=20,ex=S.com?.[1],me=rRun(x).skills,u=+uniq(x.c),V=[['',me],[u,me.filter(s=>s!=u)],...x.evs.filter(e=>me.includes(e)).map(e=>[e,me.map(s=>s==e?rOrig(x.c,e):s)])];
 const T=rIn(()=>{const s=new Set([CARD[x.c][1]]),riv=R_ST.flatMap(st=>S.rows.filter(r=>r.st==st&&!s.has(CARD[r.c][1])).filter(r=>{const n=CARD[r.c][1];return!s.has(n)&&s.add(n)}).slice(0,nu[st]).map(r=>rRun(r)));for(let i=0;i<nu[0];i++)riv.push(rTow(S.sk,ex));for(let i=0;i<nu[5];i++)riv.push(rDebH());
  return V.flatMap(([id,sk])=>{const race=rRace([{...rRun(x),skills:sk},...riv]);return Array.from({length:n/cs},(_,b)=>({id,b,race,seed:70000+b*cs,count:cs}))})}),out={};
 if(!await rJobs(T,(at,r,c)=>{(out[at.id]??=[])[at.b]=r[0].raw/c}))return null;
 return V.slice(1).map(([id])=>{const d=out[id].map((v,b)=>(v-out[''][b])*MA),m=d.reduce((a,b)=>a+b)/d.length;return[id,m,1.96*Math.sqrt(d.reduce((a,v)=>a+(v-m)**2,0)/(d.length-1)/d.length)]}).sort((a,b)=>b[1]-a[1])}
