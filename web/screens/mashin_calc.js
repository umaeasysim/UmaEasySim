// ── 마신표 계산 ── (화면은 mashin.js)
// 표준 말(1800/1300/1500/1250/1450, 절호조, 적성 A)이 그 각질의 기준 스킬 10개를 달고, 각질별 2마리(똑같이 기준 스킬 10개)와 달린다.
// 스킬 하나를 더했을 때(같은 계열의 기준 스킬은 빼고) 같은 시드에서 빨라진 마신을 엔진 eval 로 잰다.
// '조건 다 충족 시'와 '직접 선택'은 스킬 자료에서 레이스 중 조건을 뺀 복사본을 엔진에 add 로 더해서 잰다. 엔진은 그대로다.
// 일은 이 탭만의 Worker 로 한다: 다른 탭의 계산(runJobs)과 섞이지 않고, 복사본도 다른 탭에 보이지 않는다
// ── 이 표의 코스 ── 보통은 계획 코스(L.course)를 따라간다. 따로 고르면 mOwn 에만 두고 L.course 는 바꾸지 않는다. 마신표 코드는 L.course 대신 mC() 를 읽는다
// mOwn = {id,season,weather,ground,time,n(직접 고른 출전 수, 0 = 대회 기본: LoH 12, 그 밖 9),nd(랭킹에서 넘어온 디버프 금지. 없으면 대회 규칙)}. 계획과 조건이 같으면 대회 규칙(디버프 금지, LoH)도 계획 것을, 다르면 그 조건에 맞는 대회 자료의 규칙을 쓴다
const M_F=['id','season','weather','ground','time'],M_RUN=[9,12,18],mSame=(a,b)=>M_F.every(k=>a[k]==b[k]),mCan=i=>!!COURSE[i]&&(!OURS_COURSES.size||OURS_COURSES.has(+i));
const mClean=o=>o&&mCan(o.id)&&SEA[o.season]&&WEA[o.weather]&&GRO[o.ground]&&TIM[o.time]?{...Object.fromEntries(M_F.map(k=>[k,+o[k]])),n:Number.isInteger(+o.n)&&o.n>1&&o.n<=18?+o.n:0,...(typeof o.nd=='boolean'?{nd:o.nd}:{})}:null;
// 예전 저장(v 없음)의 9마리는 직접 고른 것인지 알 수 없어 기본값으로 본다
let mOwn=(s=>mClean(s?.own&&{...s.own,n:s.v||s.own.n!=9?s.own.n:0}))(store.get('ms')),mPlanOnly=false,mOwnC=[null,null];
const mUse=(c,ev,f)=>{const a=L.course,b=L.ev;L.course=c;L.ev=ev;try{return f()}finally{L.course=a;L.ev=b}};   // 공용 함수(fact, evIdx)를 이 표의 코스로 부른다. 기다림(await) 없이 바로 되돌린다
const mPlanIs=o=>mSame(o,L.course)&&(o.nd==null||o.nd==!!L.course.nd);
const mC=()=>{const o=mPlanOnly?null:mOwn;if(!o||mPlanIs(o))return L.course;if(mOwnC[0]!==o){const c=Object.fromEntries(M_F.map(k=>[k,o[k]]));c.nd=o.nd??!!mUse(c,null,evRule);mOwnC=[o,c]}return mOwnC[1]},mIn=f=>{const c=mC();return mUse(c,c===L.course?L.ev:null,f)};
const mNum=()=>!mPlanOnly&&mOwn?.n||mDefN(),mDefN=()=>mLoh()?12:9,mDiff=()=>mC()!==L.course||mNum()!=mAsPlan(mNum),mAsPlan=f=>{const b=mPlanOnly;mPlanOnly=true;try{return f()}finally{mPlanOnly=b}},mBan=i=>!!mC().nd&&BAN.has(+i);
const M_ST={1:'도주',2:'선행',3:'선입',4:'추입'},M_STAT=[1800,1300,1500,1250,1450],M_TYPES=['고유','계승','진화','금색','일반'],M_ALL=255;
// 풀 수 있는 조건 묶음. 번호 = 비트 (1번 = 1, 2번 = 2, 3번 = 4 …)
const M_COND=['순위','순위 변동·추월','근접·막힘','앞뒤 간격','다른 스킬 발동','인기·게이트','확률 추첨','그 밖 (체력, 흥분, 각질 수 등)'];
const M_CRE=[/^order(_rate.*)?$/,/^change_order_|^is_overtake$|^overtake_target_/,/near_lane_time|^near_count$|^near_infront_count$|^is_surrounded$|^blocked_|^is_move_lane$/,/^distance_diff_|^bashin_diff_/,/^activate_count_|^is_activate_any_skill$|^is_activate_heal_skill$|^is_used_skill_id/,/^popularity$|^post_number$/,/^random_lot/];
// 항상 지키는 조건: 레이스 전에 정해지는 것과 위치
const M_KEEP=/^(always|phase.*|distance_rate.*|distance_type|ground_.*|track_id|course_distance|running_style|corner.*|straight.*|slope|remain_distance.*|is_finalcorner.*|is_last.*|lastspurt|last_straight.*|season|weather|time|rotation|is_basis_distance|is_tight_track|is_dirtgrade|all_corner.*|up_slope.*|down_slope.*|furlong|accumulatetime|grade|base_.*|run_at_full.*|is_run_at_full.*|is_activate_other_skill_detail|motivation|is_abroad)$/;
const mBit=k=>M_KEEP.test(k)?0:1<<(i=>i<0?7:i)(M_CRE.findIndex(r=>r.test(k)));
const mTerm=t=>/^(\w+?)(==|!=|>=|<=|>|<)(-?\d+)$/.exec(t),mAlts=s=>(s||'').split('@').map(a=>a.split('&').filter(Boolean));
let mTab0=null;const mSkills=()=>mTab0??=JSON.parse(new TextDecoder().decode(master)).skills;   // 엔진 스킬표 (조건 원문)
// 스킬이 가진 풀 수 있는 조건 묶음 (비트 합)
// nl(연결 스킬 없이)이면 연결 조건 is_used_skill_id 는 풀지 않는다 = 안 맞은 것으로 남는다
const M_USED=/^is_used_skill_id/,mBitOf=(k,nl)=>nl&&M_USED.test(k)?0:mBit(k),mCatM=new Map;function mCats(i,nl){const k=(nl?'w':'')+i;let b=mCatM.get(k);if(b==null){b=0;for(const g of mSkills()[i]?.g||[])for(const a of[...mAlts(g.c),...mAlts(g.p)])for(const t of a){const m=mTerm(t);if(m)b|=mBitOf(m[1],nl)}mCatM.set(k,b)}return b}
// mask 묶음의 조건을 뺀 복사본. 갈래의 조건이 하나도 안 남으면 중반 시작(phase>=1). 모든 효과 묶음을 남긴다
function mStrip(i,mask,nl){const d=mSkills()[i];let mid=false;const cut=s=>mAlts(s).map(a=>a.filter(t=>{const m=mTerm(t);return!m||!(mBitOf(m[1],nl)&mask)}).join('&'));
 const g=d.g.map(x=>{const c=cut(x.c),p=x.p?cut(x.p):[''];if(c.includes(''))mid=true;return{...x,c:[...new Set(c.map(y=>y||'phase>=1'))].join('@'),p:p.includes('')?'':[...new Set(p)].join('@')}});return{def:{...d,g},mid}}
// 복사본 번호: 같은 스킬·같은 묶음이면 늘 같다(엔진이 번호로 난수를 뽑는다). 1억 이상(진화)만 1억 이상에 두어 진화 보정이 그대로 붙게 한다
const mIdx=new Map((D.ours_skills||[]).map((s,k)=>[s,k])),mCopy=(i,m,nl)=>m?(i>=1e8?6e8:4e7)+mIdx.get(i)*512+(nl?256:0)+m:i;

// ── 후보 ──
const mLoh=()=>mIn(()=>/^LOH/i.test(D.events[evIdx()]?.[0]||'')),mGid=s=>gidOf(+s);
// 레이스 전에 정해지는 조건만 본 값 (null = 모름, 맞는 것으로 친다)
const M_PRE=new Set(['distance_type','course_distance','ground_type','ground_condition','rotation','weather','season','track_id','time','running_style','is_basis_distance','corner_count','is_dirtgrade','up_slope_random','up_slope_random_later_half','down_slope_random']);
const mBad=(a,st)=>mIn(()=>a.map(mTerm).filter(m=>{if(!m||!M_PRE.has(m[1]))return false;const x=fact(m[1],+m[3],{...blank(),strategy:st});return x!=null&&!OPS[m[2]](x,+m[3])}));
// 효과 묶음마다 [이 코스에서 터질 수 있나, 터지는 갈래에 경기장·정확한 거리 조건이 있나]
const mSide=(i,st)=>mSkills()[i].g.map(g=>{const f=s=>{if(!s)return[true,false];const ok=mAlts(s).filter(a=>!mBad(a,st).length);return[ok.length>0,ok.some(a=>a.some(t=>/^(track_id|course_distance)\b/.test(t)))]},c=f(g.c),p=f(g.p);return[c[0]&&p[0],c[1]||p[1]]});
const mUsable=(i,st)=>mSide(i,st).some(x=>x[0]);
const mTrack=(i,st)=>{const s=mSide(i,st).filter(x=>x[0]);return!s.some(x=>x[1])?'':s.every(x=>x[1])?'only':'bonus'};
// 못 쓰는 까닭: 안 맞는 조건이 가장 적은 갈래로 말한다 → [묶음, 설명]
function mWhy(i,st){if(mBan(i))return['디버프 금지 대회','디버프 금지'];const L2=mSkills()[i].g.flatMap(g=>mAlts(g.c).flatMap(c=>mAlts(g.p).map(p=>mBad([...p,...c],st)))).sort((a,b)=>a.length-b.length)[0]||[];
 const N={track_id:v=>[`${D.tracks[v]||'다른'} 경기장`,1],course_distance:v=>[`${v}m`,3],distance_type:v=>[['','단거리','마일','중거리','장거리'][v],3],running_style:v=>[STYLE[v]||'다른 각질',2],is_basis_distance:v=>[v?'근간 거리':'비근간 거리',3],ground_type:v=>[SUR[v],5],season:v=>[SEA[v]?.split(' ')[0],4],weather:v=>[WEA[v],4],ground_condition:v=>['마장 '+GRO[v],4],rotation:v=>[TURN[v]+' 방향',4],time:v=>[TIM[v],6],corner_count:()=>['코너 수',6],is_dirtgrade:()=>['더트 교류 중상',6],up_slope_random:()=>['오르막 없음',6],up_slope_random_later_half:()=>['후반 오르막 없음',6],down_slope_random:()=>['내리막 없음',6]};
 const x=L2.map(m=>N[m[1]](+m[3])),g=Math.min(...x.map(y=>y[1]),9);return[{1:'다른 경기장 전용',2:'다른 각질 전용',3:'다른 거리 전용',4:'계절·날씨·마장 상태·방향이 다름',5:COURSE[mC().id][3]==2?'잔디 전용':'더트 전용'}[g]||'그 밖의 조건 (시간대, 코스 모양, 편성 등)',[...new Set(x.map(y=>y[0]))].join(' · ')]}
// 자기 스킬이 먼저 터져야 하는 스킬(is_used_skill_id): 주인이 가진 그 스킬을 양쪽에 달고 잰다
const mLinks=(i,k)=>{const own=new Set([...CARD[k][4],...CARD[k][6],...(D.evo[k]||[]).map(x=>x[0])]),o=new Set;for(const m of JSON.stringify(mSkills()[i].g).matchAll(/is_used_skill_id\w*==(\d+)/g)){const s=+m[1];if(s!=OON&&s!=i&&own.has(s)&&engKnows(s))o.add(s)}return[...o].sort((a,b)=>a-b)};
// 개수로 커지는 스킬과 다른 스킬을 억지로 터뜨리는 스킬은 엔진의 공유 계산을 꺼서, 따로 부른다
const M_SOLO=new Set([210261,210262,210271,210272,210281,210282,110071,910071,201632,110502211]);
const mAptOf=(k,st)=>{const c=COURSE[mC().id],a=CARD[k][3];return[a[c[3]-1],a[dIdx(c)],a[5+st]]};
// LoH 히어로 스킬 7개: 자료의 한국 출시 표시는 비어 있지만(얻는 의상·카드가 없어서) 미출시 목록에는 영문판만 있다. LoH 에서만 넣는다
const mHero=i=>i>=1300001&&i<=1399999,M_HERO=new Set([1300011,1300021,1300031,1300041,1300051,1300061,1300071]),mReal=i=>D.skills[i]&&(mHero(i)?mLoh()&&(D.skills[i][4]||M_HERO.has(+i)):D.skills[i][4])&&engKnows(i)&&i!=OON;
// 각질 하나의 후보 전부: {ok:[{id,rid,c,lv,src,ch,links,nl,tag}], ex:[[id, 묶음, 까닭]]}. rid = 줄 번호('없을 때' 줄은 -id)
// 연결 스킬이 있으면 두 줄: 양쪽에 달고 잰 '발동 시'와 달지 않고 잰 '없을 때'. 연결 스킬이 이 코스·각질에서 못 터지면 '없을 때' 한 줄만
function mCands(st){const ok=[],ex=[],put=(id,c,o={})=>{if(!mReal(id))return;if(mBan(id)||!mUsable(id,st)){ex.push([id,c,...mWhy(id,st)]);return}const it={id,rid:id,c,lv:1,src:id,ch:0,links:[],nl:false,tag:'',...o},L1=it.links,can=L1.filter(l=>mUsable(l,st)&&!mBan(l)),nm=a=>"'"+a.map(skillName).join(', ')+"'";
  if(!L1.length)return void ok.push(it);if(can.length)ok.push({...it,links:can,tag:nm(can)+' 발동 시'});ok.push({...it,rid:-id,links:[],nl:true,tag:can.length?nm(can)+' 없을 때':`${nm(L1)} 못 씀 (${mWhy(L1[0],st)[0].replace(/ 전용$|의 조건.*$|이 다름$/,'')})`})},seen=new Set;
 for(const s in D.skills){const v=D.skills[s];if(s[0]=='9'||v[3]>2||D.rate[s]<0||String(v[0]).endsWith('×'))continue;put(+s,v[3]==2?'금색':'일반')}
 for(const c of D.cards)if(c[5]){const k=c[0],u=uniq(k),g=inhOf(k);if(g&&!seen.has(g)){seen.add(g);put(g,'계승',{ch:k})}
  if(mAptOf(k,st).some(x=>!'SAB'.includes(x)))continue;if(u&&!seen.has(u)){seen.add(u);put(u,'고유',{ch:k,lv:5,links:mSkills()[u]?mLinks(u,k):[]})}
  for(const[e,o]of D.evo[k]||[])if(!seen.has(e)){seen.add(e);put(e,'진화',{ch:k,src:o,links:mSkills()[e]?mLinks(e,k):[]})}}
 return{ok,ex}}

// ── 상태와 저장 ── 코스·계절·날씨·마장·시간대·디버프 금지·5주년·LoH·엔진·자료가 하나라도 바뀌면 다른 결과다
// M_VER: 재는 방식이 바뀌어 예전 결과를 못 쓰게 되면 올린다. 3 = 같은 판을 두 번 더하던 것을 고침, 4 = 기준 스킬을 고르는 판 수 4배
const M_VER=4,mKey=()=>{const o=mC(),n=mNum();return JSON.stringify([M_VER,ENGINE,RES_VER,D.built,(D.ours_skills||[]).length,o.id,o.season,o.weather,o.ground,o.time,!!o.nd,$('a5').checked,mLoh(),...(n!=9?[n]:[])])};
// S = {key, base:{각질:[10개]}, b:{각질:Map}, acc:{각질:Map('스킬:묶음', 연결 없이는 'w스킬:묶음' → {n,s,s2,f})}}. 판은 늘 시드 1번부터 이어서 센다
let mS=null;const mNew=key=>({key,t:0,base:null,b:{1:new Map,2:new Map,3:new Map,4:new Map},acc:{1:new Map,2:new Map,3:new Map,4:new Map}});
// 최근에 본 코스 몇 개는 들고 있는다: 계산을 멈추고 저장하는 사이에 그 코스로 돌아와도 같은 것을 이어 쓴다
// 골드 쉽 스킬의 계산이 5128d27 엔진에서 바뀌었다. 그 전에 저장한 결과(gs 표시 없음)에서는 이 두 스킬만 지워 다시 재게 한다
const mDropGs=S=>{for(const st in S.acc)for(const k of[...S.acc[st].keys()])if(/^w?(110071|910071):/.test(k))S.acc[st].delete(k)};
// 시선 계열(SIGHT)의 계산이 7adfb40 엔진에서 바뀌었다. 표준 말이 그 스킬을 달았으면 전부, 아니면 그 스킬 값만 지워 다시 잰다
const mDropSight=S=>{if(Object.values(S.base||{}).some(b=>b.some(i=>SIGHT.test(String(i)))))return mNew(S.key);for(const m of[S.b,S.acc])for(const st in m)for(const k of[...m[st].keys()])if(SIGHT.test(String(k).split(':')[0]))m[st].delete(k);return S};
const mHave=new Map;async function mOpen(key){let S=mHave.get(key);if(!S){const o=await idb.get(key);S=mHave.get(key)||(o&&o.key==key?o:mNew(key));if(!S.gs){if(o)mDropGs(S);S.gs=1}if(!S.sg){if(o)S=mDropSight(S);S.gs=1;S.sg=1}}mHave.delete(key);mHave.set(key,S);if(mHave.size>6)mHave.delete(mHave.keys().next().value);return S}
async function mLoad(){const key=mKey();if(mS?.key==key)return mS;const S=await mOpen(key);if(mKey()!=key)return mLoad();if(mS!==S){mS=S;mMemo.clear()}return mS}
// 저장된 결과가 있는 코스 목록 [{key, own}]. 지금 엔진·자료·규칙으로 다시 볼 수 있는 것만
async function mSaved(){const out=[];for(const key of await idb.keys()||[]){try{const k=JSON.parse(key),own=mClean({id:k[5],season:k[6],weather:k[7],ground:k[8],time:k[9],n:k[13]||9});if(!own)continue;const cur=mOwn;mOwn=own;try{if(mKey()==key)out.push({key,own})}finally{mOwn=cur}}catch{}}return out}
// 예전 버전으로 잰 마신표 결과만 지운다(마신표 화면을 처음 열 때 한 번). 지운 것이 있으면 mGone = 안내할 차례. 다른 저장은 localStorage 라 건드리지 않는다
let mGone='',mOldP=null;const mOld=()=>mOldP??=(async()=>{for(const key of await idb.keys()||[]){let v;try{v=JSON.parse(key)[0]}catch{}if(typeof v=='number'&&v<M_VER&&await idb.del(key))mGone='new'}})();
const mSave=S=>{S.t=Date.now();return idb.set(S.key,S,80)};   // 코스 분석이 잰 코스도 들어오므로 80개까지 둔다
const mMemo=new Map,mList=st=>{const k=mKey()+st;return mMemo.get(k)||(mMemo.set(k,mCands(st)),mMemo.get(k))};
const mAk=(it,m)=>(it.nl?'w':'')+it.id+':'+m,mGet=(S,st,it,m)=>S.acc[st].get(mAk(it,m)),mMean=x=>x.s/x.n,mFire=x=>x.f/x.n,mSe=x=>x.n>1?Math.sqrt(Math.max(0,(x.s2-x.s*x.s/x.n)/(x.n-1))/x.n):9;
// 한 스킬의 값. mode: 0 평균, 255 조건 다 충족, 그 사이 = 직접 선택(체크한 묶음만 푼 평균). 결과 {v 마신, e 95% 오차, f 발동률, n 판 수, mid 중반 시작으로 침}
// 다 충족 = 복사본 평균 ÷ 발동률(최소 30%). 실제로 30% 이상 터지는 스킬은 평균 ÷ 발동률보다 작아지지 않는다
function mVal(S,st,it,mode){const a=mGet(S,st,it,0),cat=mCats(it.id,it.nl),em=mode&cat,x=em?mGet(S,st,it,em):a;if(!x?.n)return null;const f=mFire(x),q=1.96;
 if(mode!=M_ALL)return{v:mMean(x),e:mSe(x)*q,f,n:x.n,mid:em?mStripMid(it,em):false};
 let v=mMean(x)/Math.max(f,.3),e=mSe(x)*q/Math.max(f,.3),mid=em?mStripMid(it,em):false;if(em&&a?.n){const fa=mFire(a);if(fa>=.3&&mMean(a)/fa>v){v=mMean(a)/fa;e=mSe(a)*q/fa;mid=false}}return{v,e,f,n:x.n,mid}}
const mMidM=new Map,mStripMid=(it,m)=>{const k=mAk(it,m);if(!mMidM.has(k))mMidM.set(k,mStrip(it.id,m,it.nl).mid);return mMidM.get(k)};

// ── 레이스 입력 ──
const mStd=(st,sk=[],ch=0,apt=null,d=0)=>{const c=COURSE[mC().id],g=x=>GR.indexOf(x)+1,G=[7,7],Di=[7,7,7,7],Sy=[7,7,7,7];if(apt){G[c[3]-1]=g(apt[0]);Di[dIdx(c)-2]=g(apt[1]);Sy[st-1]=g(apt[2])}
 return{chara:ch/100|0,card:ch,name:'',st,style:st,mood:5,speed:M_STAT[0],stamina:M_STAT[1],power:M_STAT[2],guts:M_STAT[3],wiz:M_STAT[4],ground:G,dist:Di,styles:Sy,skills:sk}};
// 상대 각질: 9마리는 각질별 2마리, 12마리는 재는 말까지 네 각질이 3마리씩, 18마리는 4~5마리씩. 그 밖의 마릿수는 고르게 나누고 남는 자리는 선행, 선입, 도주, 추입 순서로(재는 각질은 빼고) 넣는다
const mOpp=(st,n=mNum())=>![9,12,18].includes(n)?[...[1,2,3,4].flatMap(s=>Array((n-1)/4|0).fill(s)),...[2,3,1,4].filter(s=>s!=st).slice(0,(n-1)%4)].sort():n==9?[1,1,2,2,3,3,4,4]:[...[1,2,3,4].flatMap(s=>Array((n==12?3:4)-(n==12&&s==st)).fill(s)),...(n==18?[st==2?3:2]:[])];
const mRace=(me,base)=>{const o=mC();return enc({seed:1,course:o.id,race:100901,condition:o.ground,weather:o.weather,season:o.season,time:o.time,shuffle:true,anniv5:$('a5').checked,horses:[me,...mOpp(me.st).map(s=>mStd(s,(base?.[s]||[]).map(i=>[i,1])))]})};

// ── 이 탭의 Worker ──
let mEp=0;const mPl=mkPool(),mDrop=()=>poolIdle(mPl);   // 코스 분석도 이 풀로 스킬 값을 재므로, 쓰는 계산이 없을 때만 버린다
// tasks: {race, acc, k, id, m(뺄 묶음), lv, swap, to, p(먼저 할 것부터)}. 판 수가 같은 것끼리 묶어 M_B 개 × M_C 판씩 나눠 돌린다. 묶음마다 시드 순서대로만 더하므로 언제 멈춰도 이어서 할 수 있다
const M_B=40,M_C=20;
async function mExec(tasks,{live,W=99,tick=()=>{},name='마신표',mb=M_B}){const G=new Map,B=[],rid=new Map,dup=new Map;
 // 같은 스킬·같은 묶음이 두 번 들어오면(조건 다 충족 = 직접 선택일 때) 먼저 할 것 하나만: 같은 시드를 두 번 더하지 않는다
 for(const t of[...tasks].sort((x,y)=>(x.p||0)-(y.p||0))){const z=dup.get(t.acc)||dup.set(t.acc,new Set).get(t.acc);if(z.has(t.k))continue;z.add(t.k);const n0=t.acc.get(t.k)?.n||0;if(n0>=t.to)continue;if(!rid.has(t.race))rid.set(t.race,rid.size);const k=[t.p||0,rid.get(t.race),n0,t.to].join();(G.get(k)||G.set(k,[]).get(k)).push(t)}
 for(const a of G.values())for(let i=0;i<a.length;i+=mb){const T=a.slice(i,i+mb),n0=T[0].acc.get(T[0].k)?.n||0;B.push({T,n0,to:T[0].to,p:T[0].p||0,race:T[0].race,next:n0,pend:new Map})}
 const J=[];for(const b of B)for(let o=b.n0,r=0;o<b.to;o+=M_C,r++)J.push({b,o,c:Math.min(M_C,b.to-o),r});J.sort((x,y)=>x.b.p-y.b.p||x.r-y.r||y.b.T.length-x.b.T.length);const all=J.reduce((s,j)=>s+j.c*j.b.T.length,0);let i=0,done=0;
 const put=(b,o,c,r)=>{b.pend.set(o,[c,r]);while(b.pend.has(b.next)){const[c2,r2]=b.pend.get(b.next);b.pend.delete(b.next);b.next+=c2;const by=new Map(r2.map(x=>[x.id,x]));for(const t of b.T){const x=by.get(mCopy(t.id,t.m,t.nl)),a=t.acc.get(t.k)||{n:0,s:0,s2:0,f:0};t.acc.set(t.k,{n:a.n+x.n,s:a.s+x.sum,s2:a.s2+x.sum2,f:a.f+Math.round(x.fired*x.n)})}}};
 if(J.length)await poolRun(mPl,name,{live,drain:true,max:Math.max(1,W),has:()=>i<J.length,race:()=>J[i].b.race,next:w=>{const at=J[i++],{b,o,c}=at,m={job:o,count:c},add={};for(const t of b.T)if(t.m){const x=mCopy(t.id,t.m,t.nl);if(!w.cp.has(x)){w.cp.add(x);add[x]=mStrip(t.id,t.m,t.nl).def}}
   if(Object.keys(add).length)m.add=[enc({skills:add})];if(w.race!==b.race){m.race=b.race;w.race=b.race}const sw=b.T.filter(t=>t.swap?.length).map(t=>[mCopy(t.id,t.m,t.nl),t.swap]);
   m.ev=enc({horse:0,skills:b.T.map(t=>[mCopy(t.id,t.m,t.nl),t.lv||1]),seed:1+o,min:c,max:c,se:0,...(sw.length?{swap:sw}:{})});return[at,m]},
  got:(at,q)=>{put(at.b,at.o,at.c,q.r);done+=at.c*at.b.T.length;if(live())tick(done/all)}})}

// ── 기준 스킬 10개 ── 스킬 없는 말(상대도 스킬 없음)에서 금색·흰색을 하나씩 재고, 발동률 60% 이상을 평균 순서로. 같은 계열은 하나, 가속(효과 31)은 최대 1개
const mAcc=i=>mSkills()[i].g.some(g=>g.e.some(e=>e[0]==31));
const mRank0=(S,st)=>[...S.b[st]].map(([i,x])=>({i:+i,m:mMean(x),f:mFire(x),n:x.n})).filter(x=>x.f>=.6&&x.m>0).sort((a,b)=>b.m-a.m||a.i-b.i);
function mPick10(S,st){const o=[],g=new Set;let n=0;for(const{i}of mRank0(S,st)){if(S.bo?.[st].has(i)||g.has(mGid(i))||M_SOLO.has(i)||mHero(i))continue;if(mAcc(i)){if(n)continue;n++}g.add(mGid(i));o.push(i);if(o.length==10)break}return o}
const mBaseTasks=(S,st,ids,to)=>{const race=S['r0'+st]??=mRace(mStd(st),null);return ids.map(i=>({race,acc:S.b[st],k:i,id:i,m:0,to}))};
// ── 한 스킬을 재는 일 ── m: 뺄 묶음
let mRaces=new Map;function mTask(S,st,it,m,to,p=0){const links=it.links,apt=it.ch&&it.c!='계승'?mAptOf(it.ch,st):null,who=/is_exist_chara_id/.test(JSON.stringify(mSkills()[it.id].g)),lg=new Set(links.map(mGid)),base=S.base[st].filter(b=>!lg.has(mGid(b)));
 const key=[S.key,st,apt?.join('')||'std',links,who?it.ch:'',M_SOLO.has(it.id)?'solo':''].join('|');if(!mRaces.has(key)){if(mRaces.size>400)mRaces.clear();mRaces.set(key,mRace(mStd(st,[...links,...base].map(i=>[i,1]),who?it.ch:0,apt),S.base))}
 return{race:mRaces.get(key),acc:S.acc[st],k:mAk(it,m),id:it.id,m,nl:it.nl,lv:it.lv,swap:base.filter(b=>mGid(b)==mGid(it.src)&&b!=mCopy(it.id,m,it.nl)),to,p}}
// 9위 안에 들 수 있는 것: 값 + 2SE 가 그 종류 9위 값 이상
function mLead(S,st,mode,types=M_TYPES){const out=[];for(const c of types){const a=mList(st).ok.filter(x=>x.c==c).map(it=>({it,x:mVal(S,st,it,mode)})).filter(y=>y.x),b=a.map(y=>y.x.v).sort((p,q)=>q-p)[Math.min(8,a.length-1)];for(const y of a)if(y.x.f>0&&y.x.v+y.x.e/1.96*2>=b)out.push(y.it)}return out}
// 다음에 할 일. 보고 있는 각질부터: 60판 전부 → 9위 안 후보 200판 → 500판 → (쉬는 동안) 나머지 250판 → 다른 각질
const M_N=[60,200,500,250];
// '직접 선택' 조합 하나에 필요한 것만: 평균을 이미 잰 스킬 중 이 조합을 안 잰 것 60판 → 9위 안 후보 200판 → 500판. 없으면 null
function mPlanMask(S,st,mask){if(!S.base||!mask)return null;const n=(it,m)=>mGet(S,st,it,m)?.n||0,cut=it=>mask&mCats(it.id,it.nl),A=mList(st).ok.filter(it=>n(it,0)&&cut(it)&&n(it,cut(it))<M_N[0]);
 if(A.length)return{T:A.map(it=>mTask(S,st,it,cut(it),M_N[0])),msg:`바뀐 조건에 맞는 스킬 ${A.length}개 재는 중`,main:true,st};
 for(const to of[M_N[1],M_N[2]]){const T=mLead(S,st,mask).filter(it=>n(it,cut(it))<to).map(it=>mTask(S,st,it,cut(it),to));if(T.length)return{T,msg:`바뀐 조건의 상위 후보 ${T.length}개를 ${to}판까지 재는 중`,main:true,st}}
 return null}
// 기준 스킬 고르기(마신표와 코스 분석이 같이 쓴다). 끝났으면 null. 후보마다 960판까지 재되, 결판난 후보는 일찍 멈춘다
// 고른 열 개 가운데 꼴찌, 같은 계열의 1등, 가속 1등 중 하나보다 표준오차 M_BZ 배 넘게 처지면 뺀다(S.bo). 남은 경쟁자 모두보다 그만큼 앞선 것은 뽑힌 채로 그만 잰다
// S.bk = 지금 단계, S.bl = 이 단계에서 잴 것. 단계가 끝날 때만 바꾸고 S 와 함께 저장하므로, 언제 멈추거나 새로고침해도 이어서 재고 고르는 스킬도 같다
const M_BS=[40,80,160,240,480,960],M_BP=[0,.26,.35,.47,.55,.74,1],M_BZ=2;
function mCut(S,st){const out=S.bo[st],A=[...S.b[st]].map(([i,x])=>({i:+i,m:mMean(x),f:mFire(x),e:mSe(x),n:x.n})).filter(x=>!out.has(x.i)),sl=x=>M_BZ*Math.sqrt(Math.max(x.f*(1-x.f),.02)/x.n),gt=(a,b)=>a.m-b.m>M_BZ*Math.hypot(a.e,b.e),sure=x=>x.f-sl(x)>=.6;
 const by=new Map(A.map(x=>[x.i,x])),K=mPick10(S,st).map(i=>by.get(i)),ks=new Set(K),fam=new Map,acc=K.find(x=>mAcc(x.i));for(const{i}of mRank0(S,st))if(by.has(i)&&!fam.has(mGid(i)))fam.set(mGid(i),by.get(i));const lose=(b,x)=>b&&b!=x&&sure(b)&&gt(b,x);
 for(const x of A)if(!ks.has(x)&&(x.m+M_BZ*x.e<=0||x.f+sl(x)<.6||K[9]&&gt(K[9],x)||lose(fam.get(mGid(x.i)),x)||mAcc(x.i)&&lose(acc,x)))out.add(x.i);
 const rest=A.filter(x=>!out.has(x.i)&&!ks.has(x));return A.filter(x=>!out.has(x.i)&&!(ks.has(x)&&sure(x)&&rest.every(y=>gt(x,y)))).map(x=>x.i)}
function mPlanBase(S){if(S.base)return null;const Q=[1,2,3,4],of=f=>Object.fromEntries(Q.map(st=>[st,f(st)]));
 if(!S.bl){S.bk=0;S.bo=of(()=>new Set);S.bl=of(st=>mList(st).ok.filter(x=>M_PL.includes(x.c)&&!M_SOLO.has(x.id)&&!mHero(x.id)).map(x=>x.id))}
 for(;S.bk<M_BS.length;S.bk++,S.bl=of(st=>mCut(S,st))){const to=M_BS[S.bk],n=t=>S.b[t.st].get(t.k)?.n||0,A=Q.flatMap(st=>mBaseTasks(S,st,S.bl[st],to).map(t=>({...t,st}))),T=A.filter(t=>n(t)<to);if(!T.length)continue;
  const step=to-(M_BS[S.bk-1]||0),a=M_BP[S.bk],b=M_BP[S.bk+1],left=T.reduce((s,t)=>s+to-n(t),0)/(A.length*step);
  return{T,msg:'기준 스킬 고르는 중 (이 코스는 처음이라 한 번만)',main:true,part:[b-(b-a)*left,b],mb:clamp(Math.ceil(T.length*step/M_C/workerCount()/4),8,20)}}
 S.base=of(st=>mPick10(S,st));return null}
function mPlan(S,view,mask){const sts=[view,...[1,2,3,4].filter(s=>s!=view)],B=mPlanBase(S);if(B)return B;
 // 보고 있는 각질을 한 번 다 쟀으면 고른 조합에 필요한 것부터
 if(mask&&mList(view).ok.every(it=>mGet(S,view,it,0)?.n>=M_N[0])){const P=mPlanMask(S,view,mask);if(P)return P}
 for(const[k,st]of sts.entries()){const ok=mList(st).ok,modes=[0,M_ALL,...(mask&&mask!=M_ALL&&!k?[mask]:[])],main=!k,nm=M_ST[st],n=(it,m)=>mGet(S,st,it,m)?.n||0,
   need=(its,md,to,p)=>its.map(it=>[it,md&mCats(it.id,it.nl)]).filter(([it,m])=>(m||md==0)&&n(it,m)<to).map(([it,m])=>mTask(S,st,it,m,to,p));
  const A=modes.flatMap((md,j)=>need(ok,md,M_N[0],md&&md==mask?0:j+1));if(A.length)return{T:A,msg:`${nm} 스킬 ${ok.length}개를 60판씩 재는 중`,main,st,step:0};
  for(const[j,to]of[[1,M_N[1]],[2,M_N[2]]]){const T=new Map;for(const md of modes)for(const it of mLead(S,st,md)){const m=md&mCats(it.id,it.nl);if(n(it,m)<to)T.set(mAk(it,m),mTask(S,st,it,m,to))}if(T.size)return{T:[...T.values()],msg:`${nm} 상위 후보 ${T.size}개를 ${to}판까지 재는 중`,main,st,step:j}}
  const Z=modes.flatMap(md=>need(ok.filter(it=>mVal(S,st,it,md)?.f>0),md,M_N[3],0));if(Z.length)return{T:Z,msg:`${nm} 나머지 스킬 ${new Set(Z.map(t=>t.id)).size}개를 250판까지 재는 중`,main:false,st,step:3}}
 return null}
// 계산 돌리기. mOn 이 꺼지거나 코스가 바뀌면 멈춘다. 각질·직접 선택이 바뀌면(mEp) 그때까지 더한 것은 두고 일을 다시 짠다
// mFull: 계산 시작을 눌러 전부 재는 중. 아니면 '직접 선택'에서 바뀐 조합에 필요한 것만 재고 멈춘다
let mOn=false,mLoop=null,mRunKey='',mFull=false;
function mStart(full=true){mFull=full;mOn=true;mEp++;mRunKey=mKey();return mLoop??=(async()=>{const t0=performance.now();mTime={};try{while(mOn){if(mKey()!=mRunKey){mOn=false;break}const S=await mLoad(),ep=mEp,mk=mBy==2?mMask:0;if(mLock.has(S.key))mSay('코스 분석이 같은 스킬을 재고 있어요. 끝나면 이어서 재요.');
   const go=await mHold(S.key,async()=>{if(!mOn||mEp!=ep||mKey()!=S.key)return;const P=mFull?mPlan(S,mSt,mk):mPlanMask(S,mSt,mk);if(!P)return'end';
   // 쉬는 동안 하는 일은 Worker 절반으로, 이 탭을 보고 있을 때만
   if(!P.main&&view0!='ms')return'wait';
   if(!P.main)mTime.main??=(performance.now()-t0)/1000;let last=performance.now(),sv=last,busy=false;const pr=P.part||[0,1];
   await mExec(P.T,{live:()=>mOn&&mEp==ep&&mKey()==S.key&&(P.main||view0=='ms'),W:P.main?99:Math.ceil(workerCount()/2),mb:P.mb,tick:p=>{mSay(P.msg,pr[0]+(pr[1]-pr[0])*p,P.main);if(performance.now()-last>900){last=performance.now();mFresh()}if(!busy&&performance.now()-sv>4000){busy=true;mSave(S).finally(()=>{busy=false;sv=performance.now()})}}});
   await mSave(S);mFresh(1)});
   if(go=='end'){mOn=false;mSay(mFull?'다 쟀습니다.':'저장된 값이에요. 새로 잴 것이 없어요.',1);break}if(go=='wait'){await new Promise(r=>setTimeout(r,500));if(mKey()!=S.key)mOn=false}}}   // 코스가 바뀌었어도 그때까지 잰 것은 그 코스 이름으로 저장한다
  catch(e){mOn=false;mDrop();fail(e)}finally{mLoop=null;if(view0=='ms')mDrawSaved();mTime.all=(performance.now()-t0)/1000;if(!mOn)mDrop();mFresh(1)}})()}
let mTime={};
// 같은 저장 칸(key)은 한 번에 한 쪽만 잰다: 마신표와 코스 분석이 같은 판을 두 번 더하지 않게. 먼저 온 순서대로 돌아간다
const mLock=new Map;async function mHold(key,f){const p=mLock.get(key);let end;const me=new Promise(r=>end=r),q=(p||Promise.resolve()).then(()=>me);mLock.set(key,q);await p;try{return await f()}finally{end();if(mLock.get(key)===q)mLock.delete(key)}}

// ── 코스 분석이 쓰는 스킬 값 ── 계획 코스에서 마신표와 같은 말, 같은 상대, 같은 시드로 잰 금색·흰색 스킬의 평균 마신. 마신표와 같은 저장 칸에 쌓으므로 두 탭의 값이 늘 같고 두 번 재지 않는다
const M_PL=['금색','일반'],mPlain=st=>mList(st).ok.filter(it=>M_PL.includes(it.c));
function mPlanPlain(S,sts){const B=mPlanBase(S);if(B)return B;const n=(st,it)=>mGet(S,st,it,0)?.n||0;
 for(const st of sts){const A=mPlain(st).filter(it=>n(st,it)<M_N[0]);if(A.length)return{T:A.map(it=>mTask(S,st,it,0,M_N[0])),msg:`${M_ST[st]} 스킬 ${A.length}개를 재는 중`};
  for(const to of[M_N[1],M_N[2]]){const T=mLead(S,st,0,M_PL).filter(it=>n(st,it)<to);if(T.length)return{T:T.map(it=>mTask(S,st,it,0,to)),msg:`${M_ST[st]} 상위 스킬 ${T.length}개를 ${to}판까지 재는 중`}}}
 return null}
// 끝까지 쟀으면 저장 칸(S), 멈췄으면 null. 멈춰도 그때까지 잰 것은 그 코스 이름으로 남는다
async function mMeasure(sts,{live,say}){await mOld();const key=mAsPlan(mKey),ok=()=>live()&&mAsPlan(mKey)==key;if(mOn&&mS?.key==key)mEp++;   // 마신표가 같은 코스를 재는 중이면 지금 단계만 끊고 번갈아 잰다
 for(;;){if(!ok())return null;const S=await mOpen(key),r=await mHold(key,async()=>{if(!ok())return;const P=mAsPlan(()=>mPlanPlain(S,sts));if(!P)return'end';let sv=performance.now(),busy=false;const pr=P.part||[0,1];await mExec(P.T,{live:ok,name:'코스 분석',mb:P.mb,tick:p=>{say(P.msg,pr[0]+(pr[1]-pr[0])*p);if(!busy&&performance.now()-sv>4000){busy=true;mSave(S).finally(()=>{busy=false;sv=performance.now()})}}});await mSave(S);if(mS===S)mFresh(1)});if(r=='end')return ok()?S:null}}
// 잰 값을 마신표와 같은 순서로. 순위에 드는 것(값이 오차보다 크고 한 번이라도 터진 것)만. 아직 다 재지 않았으면 null
function mPlainRows(S,st){return mAsPlan(()=>{if(!S?.base||S.key!=mKey())return null;const a=mPlain(st).map(it=>({it,x:mVal(S,st,it,0)}));if(!a.length||a.some(y=>!y.x))return null;return a.filter(({x})=>x.v>x.e&&x.f>0).sort((p,q)=>q.x.v-p.x.v||p.it.rid-q.it.rid).map(({it,x})=>({id:it.id,rid:it.rid,tag:it.tag,m:x.v,e:x.e,f:x.f,n:x.n}))})}

// ── 담은 묶음 ── 기준 말(담은 것과 같은 계열의 기준 스킬은 뺌)에 담은 스킬을 모두 달았을 때. 스킬마다의 값은 묶음에서 그 하나만 뺐을 때의 차이
async function mBundle(S,st,its,n,prog,live){const own=its.find(x=>x.c=='고유')||its.find(x=>x.c=='진화'),apt=own?mAptOf(own.ch,st):null,g=new Set(its.map(x=>mGid(x.src))),links=[...new Set(its.flatMap(x=>x.links))].filter(l=>!its.some(x=>x.id==l)),lg=new Set(links.map(mGid)),b=[...links,...S.base[st].filter(i=>!g.has(mGid(i))&&!lg.has(mGid(i)))].map(i=>[i,1]);
 const R=[mRace(mStd(st,b,own?.ch||0,apt),S.base),mRace(mStd(st,[...b,...its.map(x=>[x.id,x.lv])],own?.ch||0,apt),S.base)],J=[],A=[[],[]],each=new Map;for(let o=0;o<n;o+=10)J.push([0,o],[1,o],[2,o]);let i=0,d=0;
 await poolRun(mPl,'마신표',{live,has:()=>i<J.length,race:()=>R[J[i][0]?1:0],next:w=>{const at=J[i++],race=R[at[0]?1:0],m={job:0,seed:9001+at[1],count:10};if(w.race!==race){m.race=race;w.race=race}if(at[0]==2)m.ev=enc({horse:0,skills:its.map(x=>[x.id,x.lv]),seed:9001+at[1],min:10,max:10,se:0});return[at,m]},
  got:(at,q)=>{if(at[0]==2)for(const x of q.r)each.set(x.id,(each.get(x.id)||0)+x.sum);else A[at[0]][at[1]/10]=q.r[0].raw/10;prog(++d/J.length)}});
 if(!live())return null;const x=A[0].map((v,k)=>(v-A[1][k])*MA),m=x.reduce((s,v)=>s+v,0)/x.length;return{m,e:1.96*Math.sqrt(x.reduce((s,v)=>s+(v-m)**2,0)/(x.length-1)/x.length),each:new Map([...each].map(([k,v])=>[k,v/n])),n}}
