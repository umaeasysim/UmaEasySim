const kApt=()=>K.apt||CARD[K.card]?.[3]||'AAAAAAAAAA';
// 인자(par)는 자리마다 뜻이 있어(0·1 부모, 2~5 조부모) 빈 칸을 0 으로 남긴다. 끝의 빈 칸만 뺀다. 예전 저장은 빈 칸 없이 당겨져 있다
function kRunner(extra){const r=blank();r.card=K.card;r.strategy=K.st;r.apt=kApt();r.stats=[...K.stats];r.ulv=K.ulv;r.mood=K.mood;r.skills=[uniq(K.card),...extra];r.tag='더미';r.deck={sup:K.sup.filter(Boolean),par:K.par.slice(0,K.par.findLastIndex(Boolean)+1).map(p=>p||0),sp:K.sp,hint:K.hint,own:K.own,gh:K.gh,ch:K.ch,evo:{...K.evo}};return tidy(r)}
function rivals(){const npc=L.runners.filter(r=>r.npc).slice(0,8),T=npc.length?11:8,a=[...L.runners.filter(r=>r.card).slice(0,T-npc.length),...npc],seen=new Set(a.map(r=>r.card));if(a.length<T){const c=COURSE[L.course.id],x=[...SETS].sort((p,q)=>score(q)-score(p))[0];function score(p){const k=COURSE[p.s.course.id];return(k[0]==c[0])*4+(dIdx(k)==dIdx(c))*2+(k[3]==c[3])}for(const i of nine(itemsOf(x.s),seen,T-a.length))a.push(fromSet(itemsOf(x.s)[i],'상위'))}return a}
// 팀을 쓰는 편성이면 재는 말(run)도 팀에 넣는다. 출주 설정에 같은 말(의상·각질)이 있으면 그 말의 자리와 팀을 대신하고(그 자리에는 상대에서 빠졌던 말이 들어온다), 없으면 3마리가 안 찬 팀에 들어간다
function withTeam(run,riv){if(!riv.some(r=>r.team))return[run,...riv];const k=riv.findIndex(r=>r.card==run.card&&r.strategy==run.strategy&&r.team&&(!run.team||r.team==run.team));let a=riv,t=run.team;
 if(k>=0){t=riv[k].team;const out=L.runners.find(r=>r.card&&!riv.includes(r));a=riv.filter((_,i)=>i!=k);if(out)a.push(out)}return[{...run,team:t||[1,2,3,4,5,6].find(x=>{const n=teamCnt(x,riv);return n&&n<TM_N})},...a]}
// 여러 편성을 같은 난수로 돌려 0번 말의 평균 시간을 비교한다
// 같은 편성이 목록에 두 번 있으면(예: 다시 고른 세트가 A 와 같음) 한 번만 돌리고 결과를 나눠 쓴다(같은 시드라 결과가 같다)
// kPin: 스킬 효과 계산을 시작한 때의 코스·편성·육성 값이 그대로인가. 바뀌면 남은 단계를 새 조건으로 섞어 돌리지 않고 멈춘다
let kPin=null;const kPinOK=()=>!kPin||kPin();
async function evalMany(list,n,prog,riv0=rivals(),seed0=1000){if(!kPinOK())return null;const me=++kJob,base=raceOf(),R1=list.map(x=>enc({...base,shuffle:true,horses:field(withTeam(x,riv0))})),key=R1.map(a=>new TextDecoder().decode(a)),first=key.map((k,i)=>key.indexOf(k)),U=[...new Set(first)],R0=R1,sz=50,T=[];self.__dup=(self.__dup||0)+list.length-U.length;for(let b=0;b<n/sz;b++)for(const k of U)T.push({k,b,race:R0[k],seed:seed0+b*sz,count:Math.min(sz,n-b*sz)});const out=list.map(()=>[]);let done=0;
 await runJobs(T,L.course.id,{live:()=>kJob==me&&kPinOK(),done:(at,r,cnt)=>{const a=r[0],c=cnt||at.count;out[at.k][at.b]=[a.raw/c,a.rank[0]/c,a.empty/c,new Map(a.skills),c];prog(++done/T.length)}});return kJob==me&&kPinOK()?out.map((_,i)=>out[first[i]]):null}
// 엔진 eval 로 스킬 효과: specs=[{run:출주자, cands:[스킬]}]. 출주자에 이미 있는 스킬은 뺐을 때, 없는 스킬은 넣었을 때의 차이(같은 시드).
// 결과: spec 마다 Map(스킬 → [평균 초, 표준오차 초, 발동률]). 조각(cs 판, 시드 seed0+o 부터) 결과는 n·sum·sum2 로 정확히 합친다 → 워커 수·조각 크기와 무관하게 같은 값.
// 출주자가 이미 가진 스킬은 eval 이 뺐을 때를 잰다(엔진이 기준 레이스를 나눠 써서 빠름). 엔진이 모르는 스킬(D.ours_skills 에 없음)만 예전 방식(넣은/뺀 편성을 같은 시드로 batch)으로 잰다. 우리 엔진이 아니면 undefined 를 돌려 부른 쪽이 예전 방식으로 간다
const canEval=()=>!!X.eval,engKnows=s=>!D.ours_skills||OURS_SKILLS.has(+s);
// top>0 (엔진에 eval_drop 이 있을 때): 50판마다 확실히 top 등 아래인 후보를 빼고(dropped) 남은 후보만 다음 50판을 돈다. 상위만 필요한 곳(더미 스킬 채우기)에서 쓴다
async function evalSets(specs,n,prog,riv0=rivals(),seed0=1000,live,top=0){if(!canEval())return undefined;if(!live&&!kPinOK())return null;const me=live?0:++kJob,alive=live||(()=>kJob==me&&kPinOK()),base=raceOf(),cid=L.course.id,W=workerCount(),ok=s=>D.skills[s]&&!banned(s)&&s!=OON;
 const parts=[],olds=[];specs.forEach((sp,i)=>{const all=[...new Set(sp.cands)].filter(ok),own=s=>sp.run.skills.includes(s),c=all.filter(engKnows),u=all.filter(s=>!engKnows(s));if(c.length)parts.push({i,run:sp.run,swap:sp.swap||[],race:enc({...base,shuffle:true,horses:field(withTeam(sp.run,riv0))}),c,drop:new Set});if(u.length)olds.push({i,run:sp.run,u})});
 const lv=(r,s)=>isU(r,s)?r.ulv:1,useTop=top>0&&!!X.eval_drop&&parts.some(p=>p.c.length>top),R=useTop?50:n;
 // 조각 크기: 일 수가 워커 수의 약 3배가 되게. 보통 10~50판, top 이면 50판 한 바퀴를 5·10·25·50판으로. 후보가 많으면 후보 묶음으로도 나눠 워커가 놀지 않게 한다
 const jobs=(o0,o1)=>{const L2=parts.map(p=>p.c.filter(s=>!p.drop.has(s))),S=Math.max(1,L2.filter(c=>c.length).length),m=o1-o0,wt=L2.reduce((a,c)=>a+(c.length?c.length+1:0),0),T=[];
  // 편성마다 조각 크기: 일(후보 수+기준 1)이 무거운 편성은 잘게(최소 5판), 가벼운 편성은 크게(최대 50판). 한 편성 후보는 되도록 한 번에 보내 엔진이 기준 레이스를 나눠 쓰게 한다
  const csOf=c=>useTop?([50,25,10,5].find(x=>m/x*S>=3*W)||5):Math.max(5,Math.min(50,Math.ceil(m*wt/(3*W*(c.length+1))))),nj=L2.reduce((a,c)=>a+(c.length?Math.ceil(m/csOf(c)):0),0),G=1;
  parts.forEach((p,j)=>{const c=L2[j];if(!c.length)return;const cs=csOf(c),g=Math.min(G,c.length),sz=Math.ceil(c.length/g);for(let k=0;k<c.length;k+=sz){const ids=c.slice(k,k+sz);for(let o=o0;o<o1;o+=cs){const cnt=Math.min(cs,o1-o);T.push({p,race:p.race,seed:seed0+o,count:cnt,ev:enc({horse:0,skills:ids.map(s=>[s,lv(p.run,s)]),seed:seed0+o,min:cnt,max:cnt,se:0,...(useTop?{gains:true}:{}),...(p.swap.some(w=>ids.includes(w[0]))?{swap:p.swap.filter(w=>ids.includes(w[0]))}:{})})})}}});return T};
 // 예전 방식 후보: 기준 편성과 (넣은/뺀) 편성을 같은 시드 50판 조각으로 batch (표준오차가 조각 단위라 워커 수와 무관하게 50판 고정)
 const O=[];for(const q of olds){const vr=[q.run,...q.u.map(s=>({...q.run,skills:q.run.skills.includes(s)?q.run.skills.filter(x=>x!=s):[...q.run.skills,s]}))];q.R=vr.map(x=>enc({...base,shuffle:true,horses:field(withTeam(x,riv0))}));q.out=vr.map(()=>[]);for(let o=0,b=0;o<n;o+=50,b++)vr.forEach((_,k)=>O.push({q,k,b,race:q.R[k],seed:seed0+o,count:Math.min(50,n-o)}))}
 const acc=specs.map(()=>new Map);
 for(let o0=0;o0<n;o0+=R){const o1=Math.min(n,o0+R),T=[...jobs(o0,o1),...(o0?[]:O)];let done=0;
  await runJobs(T,cid,{live:alive,done:(at,r,cnt)=>{if(at.ev){const m=acc[at.p.i];for(const x of r){const a=m.get(x.id)||{n:0,s:0,s2:0,f:0,g:[]};a.n+=x.n;a.s+=x.sum;a.s2+=x.sum2;a.f+=x.fired*x.n;if(x.gains)a.g.push([at.seed,x.gains]);m.set(x.id,a)}}else{const a=r[0];at.q.out[at.k][at.b]=[a.raw/cnt,0,0,new Map(a.skills),cnt]}prog(useTop?(o0+(o1-o0)*++done/T.length)/n:++done/T.length)}});if(!alive())return null;
  // 한 바퀴(50판)가 끝나면 엔진에 빠질 후보를 묻는다. 이득은 후보마다 시드 순으로 이어 붙인다
  if(useTop&&o1<n)for(const p of parts){const m=acc[p.i],g=p.c.map(s=>(m.get(s)?.g||[]).sort((a,b)=>a[0]-b[0]).flatMap(x=>x[1])),q=X.eval_drop(...put(enc({gains:g,dropped:p.c.map(s=>p.drop.has(s)),top,z:2}))),d=JSON.parse(new TextDecoder().decode(new Uint8Array(X.memory.buffer,q,X.out_len()).slice()));if(Array.isArray(d))p.c.forEach((s,k)=>d[k]&&p.drop.add(s))}}
 // 결과: [평균 초, 표준오차 초, 발동률, 판 수, 중간에 빠졌나]
 const res=acc.map((m,i)=>new Map([...m].map(([id,a])=>{const se=a.n>1?Math.sqrt(Math.max(0,(a.s2-a.s*a.s/a.n)/(a.n-1))/a.n):0;return[id,[a.s/a.n/MA,se/MA,a.f/a.n,a.n,!!parts.find(p=>p.i==i)?.drop.has(id)]]})));
 for(const q of olds){const b0=q.out[0];q.u.forEach((s,j)=>{const x=q.out[j+1],has=q.run.skills.includes(s),d=has?diff(x,b0):diff(b0,x),src=has?b0:x,rt=src.reduce((t,c)=>t+(c[3].get(s)||0),0)/src.reduce((t,c)=>t+c[4],0);res[q.i].set(s,[d[0],d[1],rt,n,false])})}
 return res}
const avg=(a,i)=>a.reduce((s,x)=>s+x[i],0)/a.length;
function diff(b,x){const d=x.map((v,i)=>b[i][0]-v[0]),m=d.reduce((s,v)=>s+v,0)/d.length,se=d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0;return[m,se]}
const kKey=()=>JSON.stringify([[...evoPick(poolRaw())],K.card,K.st,K.ulv,K.mood,kApt(),K.stats,L.course,L.runners,$('a5').checked]);let gKey='',gBase=null;
const CNT={start:'초반에 스킬',middle:'중반에 스킬',end_after:'종반부터 스킬',later_half:'후반에 스킬',all:'스킬',heal:'회복 스킬'},depText=s=>`${CNT[D.dep[s][0]]} ${D.dep[s][1]}개 발동해야 켜짐`,EARLY=new Set(D.early);
const rateOf=(a,s)=>{const f=a.reduce((n,x)=>n+(x[3].get(s)||0),0);return a.every(x=>(x[4]||50)==50)?f/a.length/50:f/a.reduce((n,x)=>n+x[4],0)};
// 세트 A 안에서 본 효과: 고른 스킬은 뺐을 때, 안 고른 스킬은 (같은 계열을 빼고) 넣었을 때의 차이. 다른 스킬 발동 수가 필요한 스킬도 여기서는 제값이 나온다
const NUL=()=>{const r={...blank(),strategy:K.st};return D.nul.filter(s=>never(s,r)).slice(0,2)};
// inSet 를 eval 로: 고른 스킬은 A 에서 빼 보고, 같은 계열이 A 에 없는 후보는 A 에 넣어 본다. 같은 계열 o 가 A 에 있으면 A−o 에 넣어 본다 (= 예전 d + m(o) 와 같은 양)
// 엔진이 swap(가진 스킬 대신 넣어 보기)을 아는지: 5판으로 "A 에서 swap" 이 "A−o 에 넣기" 와 같고, 그냥 "A 에 넣기" 와는 다른 후보가 있는지 본다(모르는 엔진은 swap 을 무시한다). 페이지당 한 번
let swapOK;async function swapProbe(A,mate,mk,riv,seed){if(swapOK!==undefined)return swapOK;const S=[...mate].flatMap(([o,ss])=>ss),sw=[...mate].flatMap(([o,ss])=>ss.map(s=>[s,[o]])),r=await evalSets([{run:mk(A),cands:S,swap:sw},{run:mk(A),cands:S},...[...mate].map(([o,ss])=>({run:mk(A.filter(x=>x!=o)),cands:ss}))],5,()=>{},riv,seed);if(!r)return null;
 let same=true,diff=false;[...mate].forEach(([o,ss],k)=>ss.forEach(s=>{const a=r[0].get(s)?.[0],p=r[1].get(s)?.[0],b=r[2+k].get(s)?.[0];if(a!==b)same=false;if(b!==p)diff=true}));return swapOK=same&&diff?true:same&&!diff?undefined:false}
async function inSetEval(A,cand,mk,n,prog,riv,seed){if(!canEval())return undefined;const sp=[{run:mk(A),cands:[...A],swap:[]}],mate=new Map;for(const s of cand)if(!A.includes(s)){const o=A.find(y=>gidOf(y)==gidOf(s));if(!o)sp[0].cands.push(s);else(mate.get(o)||mate.set(o,[]).get(o)).push(s)}
 const m0=[...mate][0],ok=m0?await swapProbe(A,mate,mk,riv,seed):true;if(ok===null)return null;
 // 같은 계열 후보: swap 을 알면 A 한 편성 안에서(같은 기준 레이스), 모르면 예전처럼 A−o 편성마다 따로
 for(const[o,ss]of mate)if(ok){for(const s of ss){sp[0].cands.push(s);sp[0].swap.push([s,[o]])}}else sp.push({run:mk(A.filter(x=>x!=o)),cands:ss});
 const r=await evalSets(sp,n,prog,riv,seed);if(!r)return r;const m=new Map;for(const g of r)for(const[s,v]of g)m.set(s,v);for(const s of[...A,...cand])if(!m.has(s))m.set(s,[0,0,0]);return m}
async function inSet(A,cand,mk,n,prog,riv,seed){{const e=await inSetEval(A,cand,mk,n,prog,riv,seed);if(e!==undefined)return e}const[z,y]=NUL(),V=[[...A,z]],at=new Map;const put=x=>{V.push(x);return V.length-1};for(const s of A)at.set(s,put([...A.map(x=>x==s?y:x),z]));for(const s of cand)if(!A.includes(s))at.set(s,put([...A.map(x=>gidOf(x)==gidOf(s)?y:x),s]));
 const r=await evalMany(V.map(mk),n,prog,riv,seed);if(!r)return null;const m=new Map;for(const s of A){const d=diff(r[at.get(s)],r[0]);m.set(s,[...d,rateOf(r[0],s)])}
 for(const s of cand)if(!A.includes(s)){const x=r[at.get(s)],d=diff(r[0],x),o=A.find(y=>gidOf(y)==gidOf(s));m.set(s,[d[0]+(o?m.get(o)[0]:0),d[1],rateOf(x,s)])}return m}
// 개수 조건 스킬을 꼭 넣은 세트들. 초반 개수가 모자라면 초반에 발동하는 스킬을 같이 넣는다
function depSets(cand){const out=[];for(const d of cand)if(D.dep[d]){const A=kChoose([d]),[k,n]=D.dep[d];out.push(A);if(k=='start'||k=='heal'){const ok=s=>k=='start'?EARLY.has(s):D.heal.includes(s),have=A.filter(s=>s!=d&&ok(s)).length,more=cand.filter(s=>ok(s)&&!D.dep[s]&&!A.some(x=>gidOf(x)==gidOf(s))).sort((a,b)=>(gain.get(b)?.[0]||0)/full(b)-(gain.get(a)?.[0]||0)/full(a)||full(a)-full(b)),seen=new Set,pick=more.filter(s=>!seen.has(gidOf(s))&&seen.add(gidOf(s)));for(const x of[0,1]){const need=n-have+x;if(need>0&&pick.length>=need)out.push(kChoose([d,...A.filter(s=>ok(s)&&s!=d),...pick.slice(0,need)]))}}}
 const key=new Set,B=K.sp;return out.filter(a=>{const k=[...a].sort().join();kOn=new Set(a);return!key.has(k)&&key.add(k)&&kCost()<=B})}
// 판 수: 고른 판 수를 모든 단계에 그대로(하나씩 달기는 절반, 최소 1판). 1판이면 표준오차가 없어 0 으로 두고, 판정은 평균 차이만으로 된다(화면 오차는 –)
const NH=n=>Math.max(1,Math.ceil(n/2));let kOne=false;
const kPinKey=()=>JSON.stringify([L.course,L.runners,$('a5').checked,K.card,K.st,K.stats,kApt(),K.mood,K.ulv]);
async function kEval(){if(busy||!K.card)return;busy=true;$('kRun').disabled=$('bMany').disabled=true;$('kStop').hidden=$('kProg').hidden=false;const t0=performance.now(),bar=p=>$('kProg').firstChild.style.width=p*100+'%',part=(a,b)=>p=>bar(a+(b-a)*p),old=[gain,kOn];let done=false;const p0=kPinKey();kPin=()=>kPinKey()==p0;try{const key=kKey();
 const n=+$('kN').value,c=[...poolOf().keys()].filter(s=>useful(s)&&!evoNo(s,K.card)),mk=kRunner,msg=t=>$('kSum').textContent=t;gain=new Map;
 msg(`1/4 ${c.length}개 스킬을 하나씩 달아 보는 중입니다.`);kOne=n<2;let alone;{const e=await evalSets([{run:mk([]),cands:c}],NH(n),part(0,.2));if(e===null)return;if(e)alone=new Map(c.map(s=>[s,(e[0].get(s)||[0,0]).slice(0,2)]))}
 if(!alone){const r=await evalMany([[NUL()[0]],...c.map(s=>[s])].map(mk),NH(n),part(0,.2));if(!r)return;alone=new Map(c.map((s,i)=>[s,diff(r[0],r[i+1])]))}c.forEach(s=>gain.set(s,alone.get(s)));let A=kChoose();
 for(const k of[0,1]){msg(`${k+2}/4 고른 ${A.length}개 세트 안에서 스킬마다 보태는 값을 재는 중입니다.`);const m=await inSet(A,c,mk,n,part(.2+.35*k,.5+.35*k),undefined,3000+k*3000);if(!m)return;gain=m;
  const L2=[A,kChoose(),...depSets(c)];msg(`${k+2}/4 세트 ${L2.length}개를 서로 비교하는 중입니다.`);const v=await evalMany(L2.map(mk),n,part(.5+.35*k,.55+.35*k),undefined,20000+k*20000);if(!v)return;let b=0;L2.forEach((_,i)=>{const d=diff(v[b],v[i]);if(i&&d[0]>d[1])b=i});
  if(k&&b&&L2[b].join()!=A.join()){A=L2[b];const z=await inSet(A,c,mk,n,part(.9,.97),undefined,9000);if(!z)return;gain=z}else A=L2[b]}
 {const F=kChoose();if([...F].sort().join()!=[...A].sort().join()){const v=await evalMany([A,F].map(mk),n,part(.97,.98),undefined,50000);if(!v)return;if(diff(v[0],v[1])[0]>=0)A=F}}
 if($('kAll').checked){const F=fillUp(A);if(F.length>A.length){const v=await evalMany([A,F].map(mk),n,part(.98,.99),undefined,60000);if(!v)return;const d=diff(v[0],v[1]);if(d[0]>-2*d[1])A=F}}
 for(const[s,g]of gain)g[3]=alone.get(s)?.[0];gKey=key;kOn=new Set(A);done=true;drawPool();msg('4/4 고른 세트를 확인하는 중입니다.');const v=await evalMany([[],A].map(mk),n,part(.98,1),undefined,70000);if(v){const d=diff(v[0],v[1]);$('kSum').textContent=`고른 스킬 ${A.length}개, ${kCost()}Pt${whyLeft()} 스킬이 고유기뿐일 때보다 평균 ${(d[0]*MA).toFixed(1)}마신(${d[0].toFixed(2)}초) 빠르고, 지금 상대들과 달리면 승률 ${(avg(v[1],1)*100).toFixed(0)}%, HP 바닥 ${(avg(v[1],2)*100).toFixed(0)}% 입니다. (${((performance.now()-t0)/1000).toFixed(0)}초 걸림)`}}
 catch(e){dropPool();fail(e)}finally{const same=kPin();kPin=null;if(!done){[gain,kOn]=old;$('kSum').textContent=same?'멈췄습니다.':'코스·편성이나 육성 값이 바뀌어 멈췄어요. 스킬 효과 계산을 다시 눌러 주세요.'}busy=false;$('kRun').disabled=$('bMany').disabled=false;$('kStop').hidden=$('kProg').hidden=true}}
// 계열마다 하나만 고르는 배낭 문제. force 는 꼭 넣고 ban 은 뺀다
function kChoose(force=[],ban=[]){const pin=(K.plg||[]).filter(s=>poolOf().has(s)&&!ban.includes(s));if(pin.length){force=[...pin,...force.filter(s=>!pin.some(x=>gidOf(x)==gidOf(s)))];if(pin.reduce((a,s)=>a+Math.ceil(full(s)/5),0)>Math.floor(K.sp/5)){kOn=new Set(pin);return pin}}const B=Math.floor(K.sp/5),G={};for(const s of poolOf().keys()){const g=gain.get(s),f=force.includes(s);if(ban.includes(s)||!f&&(!g||g[0]<=0||force.some(x=>gidOf(x)==gidOf(s))))continue;(G[gidOf(s)]??=[]).push([s,Math.ceil(full(s)/5),f?1e3:g[0]])}let best=new Float64Array(B+1),from=[];for(const a of Object.values(G)){const nx=best.slice(),f=new Int32Array(B+1).fill(-1);a.forEach(([,w,v],k)=>{for(let b=w;b<=B;b++)if(best[b-w]+v>nx[b]){nx[b]=best[b-w]+v;f[b]=k}});from.push([a,f]);best=nx}
 kOn=new Set;let b=B;for(const[a,f]of from.reverse())if(f[b]>=0){const x=a[f[b]];kOn.add(x[0]);b-=x[1]}return[...kOn]}
// 남은 Pt로 아직 안 산 계열을 효과가 큰 것부터 마저 산다. 뚜렷하게 느려지거나 이 세트에서 한 번도 안 켜지는 것은 뺀다
const dull=s=>{const g=gain.get(s);return!g||g[0]<-2*(g[1]||0)||g[2]===0};
function fillUp(A){const out=[...A],have=new Set(A.map(gidOf));for(const s of[...poolOf().keys()].filter(s=>useful(s)&&!dull(s)).sort((a,b)=>gain.get(b)[0]-gain.get(a)[0])){if(have.has(gidOf(s)))continue;kOn=new Set([...out,s]);if(kCost()<=K.sp){out.push(s);have.add(gidOf(s))}}kOn=new Set(out);return out}
// Pt가 왜 남았는지
function whyLeft(){const left=K.sp-kCost();if(left<0)return` (가진 Pt보다 ${-left} 많음)`;const P=[...poolOf().keys()],have=new Set([...kOn].map(gidOf)),rest=P.filter(s=>useful(s)&&!have.has(gidOf(s))),slow=rest.filter(dull).length,no=P.filter(s=>!useful(s)&&!plgK(s)).length,buy=rest.filter(s=>!dull(s)&&full(s)<=left).length;
 return`. 남은 Pt ${left}${left<100?'.':buy?`: 아직 살 수 있는 스킬이 ${buy}개 있습니다.`:`: 이 덱에서 살 만한 스킬이 더 없습니다.${no?` 코스·각질에 안 맞는 것 ${no}개`:''}${slow?`${no?', ':' '}효과가 없거나 느려지는 것 ${slow}개`:''}${no||slow?'는 뺐습니다.':''} 인자나 시나리오로 얻는 스킬은 '직접 넣을 스킬'에 더하세요.`}`}
const kCost=()=>{const u=new Set([...kOn].flatMap(chain));return[...u].reduce((a,s)=>a+costOf(s),0)};
function kToggle(s){if(kOn.has(s))kOn.delete(s);else{for(const x of[...kOn])if(gidOf(x)==gidOf(s))kOn.delete(x);kOn.add(s)}drawPool();$('kSum').textContent=`고른 스킬 ${kOn.size}개, ${kCost()}Pt`+(gain.size?whyLeft():kCost()>K.sp?` (가진 Pt보다 ${kCost()-K.sp} 많음)`:'')}
