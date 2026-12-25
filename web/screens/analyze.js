// ── 코스·각질 분석 (v2): 캐릭터 없이 코스만 본다 ──
// 코스는 출주 설정과 같은 L.course 를 쓴다(이 탭에서 바꾸면 출주 설정 코스도 같이 바뀐다. 바꾸는 규칙은 출주 설정과 같다)
// 말은 '표준 말': 같은 능력치, 적성 모두 A, 스킬 없음, 각질만 다르다. 상대가 필요한 항목은 rivals()(출주 설정 편성 → 없으면 대회 인기 편성)
// 계산은 모두 같은 시드 짝 비교: 같은 조각(시드 seed+o … seed+o+cs-1)끼리 빼서 평균과 오차를 낸다
let aShape=null,aC2=null,aR={};const A_ST=[5,1,2,3,4],aStIdx=s=>s==5?6:s+5,A_DEF=[1800,1300,1500,1250,1450];
const aptText=a=>`${a[0]}${a[1]} / ${a.slice(2,6)} / ${a.slice(6,10)}`;   // 마신표·랭킹도 쓴다
const aStd=()=>({stats:[0,1,2,3,4].map(i=>clamp(Math.round(+$('aS'+i).value)||A_DEF[i],1,2500)),mood:+$('aMo').value||3});
const aHorse=(st,o={})=>{const s=aStd();return{...blank(),card:0,strategy:st,mood:s.mood,stats:o.stats||s.stats,apt:'AAAAAAAAAA',skills:o.skills||[],name:'표준 '+STYLE[st]}};
const aPct=x=>(x*100).toFixed(x<.1&&x>0?1:0)+'%',aMa=([m,se])=>`${m>=0?'+':''}${m.toFixed(2)}<small> ±${(se*2).toFixed(2)}</small>`;
// ── 도는 계산 ── aX = {key: 시작한 때의 코스·조건·능력치·판 수, riv: 시작한 때의 상대 편성}. 결과는 늘 이 이름으로만 저장한다
// 코스나 조건이 바뀌면 aWatch 가 바로 멈춘다(그때까지 잰 항목은 앞 코스 이름으로 남아 있다). 도는 함수는 기다림(await) 뒤에 aX 가 그대로인지 보고, 다르면 아무것도 저장하지 않고 null 로 끝낸다
let aX=null;
// 결과 이름: 마신표의 저장 이름(엔진·스킬 자료·코스·조건·디버프 금지·5주년·LoH·마릿수가 다 들어 있다) + 분석 방식 번호(A_VER) + 표준 말 + 판 수 + 1착률 판 수(AQ_W). 방식을 바꾸면 A_VER 를 올린다
const A_VER='a52',AQ_W=5000,aKey=()=>JSON.stringify([A_VER,JSON.parse(mAsPlan(mKey)),aStd(),+$('aN').value,AQ_W]);
// 출주 설정의 편성을 상대로 쓰는 항목(q 로 시작하지 않는 것)은 그 편성의 짧은 표시(rv)도 같이 저장하고, 편성이 다르면 보여 주지 않는다
const aRivKey=()=>{let h=5381;for(const c of enc(rivals().map(r=>({...r,name:0,tag:0,deck:0}))))h=(h*33^c)>>>0;return h.toString(36)+(rivals().some(r=>r.skills.some(s=>s==110071||s==910071))?'g':'')};
const aOwnRiv=k=>k[0]!='q';let aNote='';
function aSave(item,v){const k=aX?.key??aKey(),now=k==aKey();if(aOwnRiv(item))v={...v,rv:aX?.riv??aRivKey()};if(now){aR[item]=v;if(/다시 재 주세요/.test(aNote))aNote=''}const db=store.get('an2')||{};if(now){db.std=aStd();db.n=+$('aN').value}db.res=db.res||{};db.res[k]={...(db.res[k]||{}),[item]:v,sg:1,t:Date.now()};const ks=Object.keys(db.res).sort((a,b)=>db.res[b].t-db.res[a].t);for(const x of ks.slice(20))delete db.res[x];store.set('an2',db)}
// 시선 계열(SIGHT) 계산이 7adfb40 엔진에서 바뀌었다. 저장 결과 중 그 스킬이 들어간 항목만 한 번 지운다
function aDropSight(db){let n=0;for(const r of Object.values(db.res||{})){if(r.sg)continue;for(const[i,v]of Object.entries(r))if(i!='t'&&SIGHT.test(JSON.stringify(v))){delete r[i];n++}r.sg=1}return n}
function aLoad(){const db=store.get('an2')||{},sg=aDropSight(db);if(sg)store.set('an2',db);const k=aKey(),r=(db.res||{})[k],rv=aRivKey();aR={};let old=0;for(const[i,v]of Object.entries(r||{}))if(i!='t'&&i!='sg'){if(aOwnRiv(i)&&v.rv!=rv)old++;else aR[i]=v}aNote=r?old?`출주 설정의 편성이 달라져서 '더 자세히 볼 때' 결과 ${old}개는 다시 재야 해요.`:'':aOldWhy(db.res||{},k);aMsLoad()}
// 이 코스의 예전 결과는 있는데 지금 조건과 다를 때: 무엇이 달라서 다시 재야 하는지
function aParse(k){try{const a=JSON.parse(k);if(a[0]=='h50')return{v:a[0],eng:a[1],dat:a[2],c:a.slice(3,8),nd:a[8],std:JSON.stringify(a[9]),n:a[10],a5:a[11]};const m=a[1];return{v:a[0]+m[0],eng:m[1],dat:m.slice(2,5).join(),c:m.slice(5,10),nd:m[10],a5:m[11],loh:m.slice(12).join(),std:JSON.stringify(a[2]),n:a[3]+'/'+(a[4]||1000)}}catch{return null}}
function aOldWhy(res,k){const w=aParse(k),l=Object.keys(res).sort((a,b)=>res[b].t-res[a].t).map(aParse).filter(o=>o&&o.c[0]==w.c[0]).map(o=>[o.v!=w.v&&'계산 방식',o.eng!=w.eng&&'엔진',o.v==w.v&&o.dat!=w.dat&&'스킬 자료',...['계절','날씨','마장','시간대'].map((n,i)=>o.c[i+1]!=w.c[i+1]&&n),!!o.nd!=!!w.nd&&'디버프 금지',o.a5!=w.a5&&'5주년 규칙',o.v==w.v&&o.loh!=w.loh&&'마릿수',o.std!=w.std&&'능력치·컨디션',o.n!=w.n&&'판 수'].filter(Boolean)).sort((a,b)=>a.length-b.length)[0];
 return l?.length?`이 코스의 예전 결과는 ${aJo(l.join(', '),'이','가')} 달라서 보여 주지 않아요. 계산을 눌러 다시 재 주세요.`:''}
// 왜 계산할 수 없나 (있으면 그 까닭)
const aCant=()=>!mCan(L.course.id)?'이 코스는 엔진에 코스 자료가 없어서 계산할 수 없어요. 다른 코스를 골라 주세요.':'';
function aEnd(msg){if(!aX)return;aX=null;turn();$('aMsg').textContent=msg;aBtns()}
function aWatch(){if(!aX)return;if(aX.key!=aKey())aEnd('코스나 조건이 바뀌어 앞 계산을 멈췄어요. 앞 코스에서 다 잰 것은 앞 코스 결과로 저장해 뒀어요.');else if(aX.det&&aX.riv!=aRivKey())aEnd('출주 설정의 편성이 바뀌어 계산을 멈췄어요. 다시 눌러 주세요.')}

// ── 스킬 값 ── 마신표와 같은 값을 쓴다. 마신표의 저장 칸(aMs)을 그대로 읽으므로 두 탭이 늘 같고, 이미 잰 스킬은 다시 재지 않는다
let aMs=null;async function aMsLoad(){const key=mAsPlan(mKey);if(aMs&&aMs.key!=key)aMs=null;const S=await mOpen(key);if(mAsPlan(mKey)!=key||aMs===S)return;aMs=S;if(!$('an').hidden)drawAnResults()}
const aSkSt=st=>st==5?1:st,aSkRows=st=>mPlainRows(aMs,aSkSt(st))||aR['qk'+aSkSt(st)]?.rows||null;   // 대도주는 도주로 잰 값
async function aMeasure(st){const x=aX,S=await mMeasure([aSkSt(st)],{live:()=>x&&aX===x,say:(t,p)=>{if(aX===x)$('aMsg').textContent=`${t} ${Math.floor(p*100)}%`}});if(!S||aX!==x)return null;aMs=S;return mPlainRows(S,aSkSt(st))||[]}
const aSkBasis=()=>{const n=mAsPlan(mNum);return`마신표와 같은 값이에요. ${M_STAT.join('/')}, 절호조, 그 각질의 기준 스킬 10개를 단 말이 ${n==9?'각질별 2마리':n-1+'마리'}(똑같이 스킬 10개)와 달릴 때, 스킬 하나를 더해서 빨라지는 거리예요.`+(aStd().mood!=5||aStd().stats.join()!=M_STAT.join()?' 위에서 고른 능력치와 컨디션은 여기에 쓰지 않아요.':'')};

// ━━ 질문 7개 화면 ━━
// 스킬을 갖춘 표준 말끼리 같은 조건으로 겨룬다: 도주·선행·선입·추입 2마리씩, 능력치 같음, 각질마다 마신표의 기준 스킬 10개
// aR.q0 = 스킬 없이 먼저 낸 임시 1착률, q1 = 스킬을 단 1착률, qm = 거리별 차이, qk{각질} = 스킬 순위, qs = 능력치 +100, qt = 스태미나, qp = 파워와 다릿심 충분, qg·qr = 디버프 말(analyze_plague.js)
const AQ=[1,2,3,4],AQ_F=[1,1,2,2,3,3,4,4];let aqSt=0;
const aqFam=s=>D.skills[s]?.[5]||s;
const aqKit=st=>aR['qk'+(st==5?1:st)]?.kit||[],aqW=(st,o={})=>aHorse(st,{...o,skills:[...aqKit(st),...(o.add||[])]});
// 같은 조건의 편성에서 대상 말을 맨 앞에 둔다
const aqField=(st,o)=>{const f=[...AQ_F];f.splice(f.indexOf(st),1);return[aqW(st,o),...f.map(s=>aqW(s))]};
// 시험 말의 스킬: 마신표의 표준 말이 다는 그 각질의 기준 스킬 10개. 스킬 값은 이 10개를 단 말에서 잰 것이라, 값이 큰 순서로 새로 고르면 서로 겹치는 스킬이 빠져 약한 묶음이 된다
async function aqSkills(st){const rows=await aMeasure(st);if(!rows)return null;aSave('qk'+st,{rows:rows.slice(0,30),kit:[...aMs.base[st]]})}
const aqWins=(ch,sts)=>[1,2,3,4,5].map(st=>{const ix=sts.map((s,i)=>[s,i]).filter(x=>x[0]==st).map(x=>x[1]);if(!ix.length)return null;const a=ix.map(i=>aSum(ch,i));return{win:a.reduce((p,x)=>p+x.win,0),rk:a.reduce((p,x)=>p+x.rk,0)/a.length}});
async function aqEqual(kit){const n=kit?AQ_W:1000,A=[AQ_F.map(st=>kit?aqW(st):aHorse(st))];if(kit)A.push([...AQ_F,5].map(st=>st==5?aHorse(5,{skills:[...new Set([OON,...aqKit(1)])]}):aqW(st)));const o=await aBatch(A,n,kit?`각질끼리 ${aqN(n)}판 겨루는 중`:'먼저 스킬 없이 겨루는 중',{cs:25,seed:50000});if(!o)return null;
 aSave(kit?'q1':'q0',{n,w:aqWins(o[0],AQ_F),oo:kit?aqWins(o[1],[...AQ_F,5])[4].win:null})}
async function aqMapRun(){const x=aX,c=await aCourse2(L.course.id);if(aX!==x)return null;const f=aFacts(c),len=f.len,g=[...Array(40)].map((_,i)=>i==39?len:Math.round((i+1)*len/4)/10),H=AQ_F.map(st=>aqW(st)),n=Math.min(500,Math.max(300,+$('aN').value)),o=await aBatch(AQ.map(()=>H),n,'거리별 위치 재는 중',{cs:25,seed:50000,split:{grid:g,hs:[0,2,4,6]}});if(!o)return null;
 const t=o.map(ch=>{const a=ch.map(x=>x[0]),N=a.reduce((p,x)=>p+x.c,0);return g.map((_,i)=>a.reduce((p,x)=>p+x.t[i],0)/N)}),lead=g.map((_,i)=>Math.min(...t.map(x=>x[i])));aSave('qm',{n,g,len,gap:t.map(x=>x.map((v,i)=>-(v-lead[i])*MA))})}
async function aqStats(st){const n=2*+$('aN').value,s0=aStd().stats,LS=[aqField(st)];for(let i=0;i<5;i++){const s=[...s0];s[i]=Math.min(2500,s[i]+100);LS.push(aqField(st,{stats:s}))}const o=await aBatch(LS,n,`${STYLE[st]} 능력치 재는 중`,{seed:9000});if(!o)return null;aSave('qs'+st,{n,s0,g:[0,1,2,3,4].map(i=>aPair(o[0],0,o[1+i],0))})}
const AQ_TA=[...Array(18)].map((_,i)=>500+i*100);   // 500~2200
async function aqStamina(st){const n=+$('aN').value,LS=AQ_TA.map(v=>{const s=[...aStd().stats];s[1]=v;return aqField(st,{stats:s})}),o=await aBatch(LS,n,`${STYLE[st]} 스태미나 재는 중`,{seed:61000});if(!o)return null;
 const z=AQ_TA.length-1,l=AQ_TA.map((v,i)=>i==z?0:aPair(o[i],0,o[z],0)[0]),ei=aSum(o[z],0).empty>.1?null:l.findIndex((_,i)=>l.slice(i).every(x=>x<=.5));aSave('qt'+st,{n,l,need:ei==null||ei<0?null:AQ_TA[ei]})}
// 파워와 '다릿심 충분'(엔진 상태 4: 파워 1200 초과로 힘을 모았다가 라스트 스퍼트에서 가속). f = 터진 판의 비율
const AQ_PA=[...Array(11)].map((_,i)=>900+i*100);   // 900~1900
async function aqPower(st){const n=2*+$('aN').value,LS=AQ_PA.map(v=>{const s=[...aStd().stats];s[2]=v;return aqField(st,{stats:s})}),o=await aBatch(LS,n,`${STYLE[st]} 파워 재는 중`,{seed:83000});if(!o)return null;
 const fr=ch=>{let c=0,k=0;for(const x of ch){c+=x[0].c;k+=(x[0].states||[]).find(s=>s[0]==4)?.[1]||0}return k/c};aSave('qp'+st,{n,r:o.map((ch,i)=>{const[m,se]=i?aPair(o[0],0,ch,0):[0,0];return{m,se,f:fr(ch)}})})}
// 시험 말이 단 스킬 가운데 파워를 올려 주는 패시브 스킬 [id, 오르는 파워]
const aqPas=st=>aqKit(st).map(s=>[s,Math.max(0,...(D.sk2?.[s]?.[3]||[]).map(g=>g[0]==-1?g[1].reduce((p,e)=>p+(e[0]==3&&e[1]>0?e[1]/1e4:0),0):0))]).filter(x=>x[1]>0);
// 순서: 스킬 없이 임시 답 → 각질별 스킬 → 같은 조건 1착률 → 거리별 위치 → 보고 있는 각질부터 능력치·스태미나·파워·디버프. 이미 잰 것은 건너뛴다
async function aqRun(all=true){const no=aCant(),x=aX;if(no)return no;
 const need=async(k,f,v)=>{if(aX!==x)return null;if(aR[k]&&aR[k].v===v)return;const r=await f();if(r===null||aX!==x)return null;drawQ()};
 if(!aR.q1&&await need('q0',()=>aqEqual(false))===null)return null;
 for(const st of AQ)if(await need('qk'+st,()=>aqSkills(st))===null)return null;
 if(await need('q1',()=>aqEqual(true))===null||await need('qm',aqMapRun)===null)return null;
 const done=new Set;for(;;){const st=[aqCurSt(),...AQ].find(s=>s&&!done.has(s));if(!st||(!all&&done.size))break;done.add(st);for(const[k,f]of[['qs',aqStats],['qt',aqStamina],['qp',aqPower]])if(await need(k+st,()=>f(st))===null)return null;
  for(const t of AQ)if(!L.course.nd&&await need('qt'+t,()=>aqStamina(t))===null)return null;
  if(await need('qg',apgSkills,APG_V)===null||await need('qr'+st,()=>apgTeams(st),APG_V)===null)return null}}
// 기준 스킬을 고르는 난수만 바꿔 다시 재면 1착률의 1위와 2위 차이가 이만큼까지 흔들린다(2026-12-25, 코스 3개에서 잼). 차이가 이보다 작으면 비슷하다고 말한다
const AQ_SW=.15;
const aqBest=()=>{const w=(aR.q1||aR.q0)?.w;return w?AQ.reduce((b,s)=>w[s-1].win>w[b-1].win?s:b,1):0},aqCurSt=()=>aqSt||aqBest()||2;
const aqM=v=>v.toFixed(1),aqJ=(s,a,b)=>aJo(s,a,b),aqN=v=>Math.round(v).toLocaleString();
function drawQ(){const st=aqCurSt(),n=STYLE[st],c=COURSE[L.course.id],no=aCant(),wait=k=>aR[k]?'':aX?'계산하고 있어요.':no?'계산할 수 없어요.':'계산을 누르면 나와요.',set=(i,t)=>$(i).textContent=t;
 set('aqTitle',courseName(c));set('aqOld',no||aNote);$('aqOld').hidden=!(no||aNote);
 // 1
 const q=aR.q1||aR.q0;if(!q){set('aq1',wait('q1'));$('aqWin').replaceChildren();set('aqN1','')}else{const ord=[...AQ].sort((a,b)=>q.w[b-1].win-q.w[a-1].win),[a,b]=ord,wa=q.w[a-1].win,wb=q.w[b-1].win,se=2*Math.sqrt((wa+wb-(wa-wb)**2)/q.n),tie=wa-wb<Math.max(aR.q1?AQ_SW:.03,se),mx=Math.max(...AQ.map(s=>q.w[s-1].win));
  set('aq1',(aR.q1?'':'임시 결과예요. ')+(tie?`${aqJ(STYLE[a],'과','와')} ${aqJ(STYLE[b],'이','가')} 비슷하게 강해요. 이긴 비율은 ${aPct(wa)}와 ${aPct(wb)}예요.`:`${aqJ(STYLE[a],'이','가')} 가장 유리해요. 100판을 달리면 ${wa<.1?(wa*100).toFixed(1):Math.round(wa*100)}판을 이겨요.`));
  $('aqWin').replaceChildren(...AQ.map(s=>{const w=q.w[s-1].win,e=el('button',{type:'button',className:s==st?'on':''});e.setAttribute('aria-pressed',s==st);const u=el('u');u.style.width=w/mx*88+'%';e.append(el('b',{textContent:STYLE[s]}),el('i',{},u),el('b',{textContent:w>0&&w<.1?(w*100).toFixed(1)+'%':Math.round(w*100)+'%'}));e.onclick=()=>{aqSt=s;drawQ()};return e}));
  set('aqN1',aR.q1?`능력치가 같고 마신표의 기준 스킬 ${Math.max(...AQ.map(s=>aqKit(s).length))}개를 단 말을 각질마다 2마리씩 세워 ${aqN(q.n)}판 달렸어요. ${q.oo<=0?'대도주를 한 마리 넣어 보면 한 번도 이기지 못했어요.':`대도주를 한 마리 넣어 보면 그 말이 ${aPct(q.oo)} 이겨요.`} 고유기는 뺐어요. 단 스킬이 조금만 달라도 1착률이 바뀌어서, 두 각질의 차이가 ${Math.round(AQ_SW*100)}%포인트보다 작으면 비슷하다고 봐 주세요.`:'스킬 없이 먼저 달려 본 결과예요. 각질에 맞는 스킬을 단 결과로 곧 바뀌어요.')}
 const cur=$('aqCur');cur.replaceChildren(el('b',{textContent:n}),' 기준으로 보고 있어요. 위에서 각질을 누르면 아래가 모두 바뀌어요.');
 // 2
 const m=aR.qm;if(!m){set('aq2',wait('qm'));ctx($('aqMap'))}else{const g=m.gap[st-1],L1=g.length-1,end=g[L1],wi=g.indexOf(Math.min(...g)),near=i=>g[i]>-.3;let t;
  if(near(3)&&end<-.5){let i=L1;while(i>0&&!near(i))i--;t=`초반에는 앞서지만 ${aqN(m.g[i])}m쯤부터 뒤처져요. 골에서는 ${aqM(-end)}마신 뒤예요.`}
  else if(g[wi]<-1&&wi<L1-2)t=`${aqN(m.g[wi])}m에서는 가장 앞선 각질보다 ${aqM(-g[wi])}마신 뒤예요. `+(end>-.05?'계속 좁혀서 골에서는 맨 앞이에요.':end>-.3?'계속 좁혀서 골에서는 맨 앞과 거의 나란해요.':`골에서도 ${aqM(-end)}마신 뒤예요.`);
  else t=end>-.3?'처음부터 끝까지 선두 가까이에서 달려요.':`뒤로 갈수록 벌어져서 골에서는 ${aqM(-end)}마신 뒤예요.`;set('aq2',t);drawQMap(m,st)}
 // 3
 const s=aR['qs'+st];if(!s){set('aq3',wait('qs'+st));$('aqStat').replaceChildren();set('aqN3','')}else{const v=s.g.map(x=>x[0]),mx=Math.max(...v,.05),good=v.map((x,i)=>[x,i]).filter(([x,i])=>x>=mx*.7&&x>2*s.g[i][1]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]),nm=good.map(i=>A_SN[i]);
  set('aq3',(nm.length?`${nm.length>1?nm.slice(0,-1).map((x,i)=>i==nm.length-2?aqJ(x,'과','와'):x+',').join(' ')+' '+aqJ(nm.at(-1),'이','가'):aqJ(nm[0],'이','가')} 가장 좋아요.`:'어느 능력치도 뚜렷한 차이가 없어요.')+(v[1]<.05?` 스태미나는 ${aqN(s.s0[1])}에서 더 올려도 빨라지지 않아요.`:''));
  $('aqStat').replaceChildren(...v.map((x,i)=>{const u=el('u',{className:good.includes(i)?'g':''});u.style.width=Math.max(0,x)/mx*100+'%';return el('div',{title:`오차 ±${(2*s.g[i][1]).toFixed(2)}마신`},el('span',{textContent:A_SN[i]}),el('i',{},u),el('span',{textContent:x<.05?'거의 없음':x.toFixed(2)+'마신'}))}));
  set('aqN3',`한 능력치만 100 올렸을 때 빨라지는 정도예요. 오차가 ±${Math.max(...s.g.map(x=>2*x[1])).toFixed(1)}마신까지 있어서 작은 차이는 같다고 보면 돼요.`)}
 // 4
 const t=aR['qt'+st];if(!t){set('aq4',wait('qt'+st));$('aqSta').replaceChildren();set('aqN4','')}else{const z=AQ_TA.length,ni=t.need?AQ_TA.indexOf(t.need):z-1,a=clamp(ni-4,0,z-7),ix=[...Array(7)].map((_,i)=>a+i),mx=Math.max(...ix.map(i=>t.l[i]),.5),lo=ni-3;
  set('aq4',!t.need?`${aqN(AQ_TA[z-1])}으로도 모자라요. 회복 스킬이 필요해요.`:ni==0?`${aqN(t.need)}이면 충분해요.`:`${aqN(t.need)}이면 충분해요. ${lo>=0?`${aqN(AQ_TA[lo])}이면 ${aqM(t.l[lo])}마신 늦어요.`:''}`);
  $('aqSta').replaceChildren(...ix.map(i=>{const u=el('u');u.style.height=Math.max(2,t.l[i]/mx*115)+'px';return el('div',{className:(t.need&&i>=ni?'ok':'')+(t.need&&i==ni?' need':'')},el('span',{textContent:aqM(Math.max(0,t.l[i]))}),u,el('span',{textContent:aqN(AQ_TA[i])}))}));
  set('aqN4','스태미나별로 늦어지는 마신이에요. 초록은 0.5마신 안쪽이라 충분한 값이에요. 디버프가 없고 회복 스킬을 따로 달지 않은 경우예요.')}
 // 5
 const pw=aR['qp'+st];if(!pw){set('aqP',wait('qp'+st));$('aqPow').replaceChildren();$('aqPas').replaceChildren();set('aqNP','')}else{const R=pw.r,fi=R.findIndex(x=>x.f>=.5),z=R.length-1,mx=Math.max(...R.map(x=>x.m),.5),at=v=>R[AQ_PA.indexOf(v)],up=at(1500).m-at(1200).m;
  set('aqP',fi<0?`이 각질은 '다릿심 충분'이 거의 터지지 않아요. 가장 자주 터져도 ${aPct(Math.max(...R.map(x=>x.f)))}예요.`:`파워 ${aqN(AQ_PA[fi])}부터 '다릿심 충분'이 ${R[fi].f>=.95?'거의 매번':`100판에 ${Math.round(R[fi].f*100)}판`} 터져요. `+(AQ_PA[fi]<=1200?'아래 패시브 스킬이 파워를 올려 줘서 1,200보다 낮아도 돼요. ':'')+(up>2*Math.hypot(at(1500).se,at(1200).se)?`1,500이면 1,200보다 ${aqM(up)}마신 빨라요.`:'1,200과 1,500의 빠르기는 거의 같아요.'));
  $('aqPow').replaceChildren(...R.map((x,i)=>{const u=el('u');u.style.height=Math.max(2,x.m/mx*105)+'px';return el('div',{className:x.f>=.5?'ok':'',title:`오차 ±${(2*x.se).toFixed(2)}마신`},el('span',{textContent:i?(x.m<0?'':'+')+aqM(x.m):'기준'}),u,el('span',{textContent:aqN(AQ_PA[i])}),el('small',{textContent:'다릿심 '+aPct(x.f)}))}));
  const ps=aqPas(st);$('aqPas').replaceChildren(...(ps.length?[el('b',{textContent:'시험 말의 패시브 스킬'}),...ps.map(([s,v])=>{const k=D.skills[s],e=el('span',{title:k[1]});if(D.icons[k[2]])e.append(el('img',{src:D.icons[k[2]],alt:''}));e.append(`${k[0]} +${v}`);return e}),el('b',{textContent:`파워 합계 +${ps.reduce((p,x)=>p+x[1],0)}`})]:[el('span',{textContent:'시험 말에 파워를 올려 주는 패시브 스킬은 없어요.'})]));
  set('aqNP',`막대는 파워 ${aqN(AQ_PA[0])}일 때보다 빨라지는 마신이에요. 초록은 '다릿심 충분'이 절반 넘게 터지는 파워예요. '다릿심 충분'은 기분과 패시브 스킬까지 더한 파워가 1,200을 넘는 말이 초반과 중반에 힘을 모았다가 라스트 스퍼트에서 더 빨리 가속하는 상태예요. 파워가 높을수록 가속이 커지고, 흥분하거나 앞으로 나가려고 다투면 덜 모여요.`)}
 // 6
 // 마신표에서 이미 다 쟀으면 계산을 누르지 않아도 나온다
 const k=aSkRows(st);set('aqN5',k?aSkBasis():'');if(!k){set('aq5',wait('qk'+st));$('aqSk').replaceChildren()}else{const fam=new Set,R=k.filter(r=>!fam.has(aqFam(r.id))&&fam.add(aqFam(r.id))).slice(0,8),mx=R[0]?.m||1;
  set('aq5',R[0]?`'${skillName(R[0].id)}' 스킬이 가장 좋아요. 이 스킬을 더하면 ${aqM(R[0].m)}마신 빨라져요.`:'이 코스에서 빨라지는 스킬을 찾지 못했어요.');
  $('aqSk').replaceChildren(...R.map(r=>{const v=D.skills[r.id],u=el('u',{className:'g'});u.style.width=r.m/mx*100+'%';return el('div',{title:`${v[1]} · 발동 ${aPct(r.f)} · 오차 ±${r.e.toFixed(2)}`},D.icons[v[2]]?el('img',{src:D.icons[v[2]],alt:''}):el('span'),el('span',{textContent:v[0]}),el('i',{},u),el('span',{textContent:r.m.toFixed(2)+'마신'}))}))}
 set('aqRk',n+' 캐릭터 랭킹 보기');set('aqMs',n+' 마신표 보기');
 // 7 (analyze_plague.js)
 drawApg()}
function drawQMap(m,st){const[g,w,h]=ctx($('aqMap')),f=aShape?.f,X1=d=>52+d/m.len*(w-66),all=m.gap.flat(),lo=Math.min(-1,...all),top=26,bot=h-(f?62:26),Y1=v=>top+(-v)/(-lo)*(bot-top-6),step=-lo>12?5:-lo>5?4:-lo>2?2:1;
 if(f)f.ph.forEach(([a,b],i)=>{g.fillStyle=['#f1f5ee','#fff','#f1f5ee','#e6eee2'][i];g.fillRect(X1(a),8,X1(b)-X1(a),bot-8);g.fillStyle='#55624f';g.textAlign='left';g.fillText(['초반','중반','종반','마지막 구간'][i],X1(a)+5,16)});
 g.strokeStyle='#dbe3d6';g.fillStyle='#55624f';g.textAlign='right';for(let v=0;v<=-lo;v+=step){g.beginPath();g.moveTo(52,Y1(-v));g.lineTo(w-14,Y1(-v));g.stroke();g.fillText(v?v+'마신':'맨 앞',46,Y1(-v))}
 const ord=[...AQ].sort((a,b)=>(a==st)-(b==st));g.lineJoin='round';for(const s of ord){g.beginPath();g.moveTo(X1(0),Y1(0));m.g.forEach((d,i)=>g.lineTo(X1(d),Y1(m.gap[s-1][i])));g.strokeStyle=s==st?'#2f8f46':'#a9b5a3';g.lineWidth=s==st?3.5:1.8;g.stroke()}g.lineWidth=1;
 // 이름은 선이 가장 벌어진 곳에, 겹치지 않게 위에서부터 14px 씩
 const at=m.g.reduce((b,_,i)=>{const s=j=>{const v=m.gap.map(x=>x[j]).sort((p,q)=>p-q);return Math.min(...v.slice(1).map((x,k)=>x-v[k]))};return i>5&&i<34&&s(i)>s(b)?i:b},6);let py=-99;for(const s of[...AQ].sort((a,b)=>m.gap[b-1][at]-m.gap[a-1][at])){let v=Y1(m.gap[s-1][at]),y=Math.max(v<top+14?v+12:v-10,py+14);py=y;g.font=(s==st?'bold ':'')+'13px "Malgun Gothic",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#fff';g.strokeText(STYLE[s],X1(m.g[at]),y);g.lineWidth=1;g.fillStyle=s==st?'#1d6a31':'#55624f';g.fillText(STYLE[s],X1(m.g[at]),y)}
 g.font='12px "Malgun Gothic",sans-serif';if(f){const bar=(a,b,y,col,t)=>{g.fillStyle=col;g.fillRect(X1(a),y,Math.max(1,X1(b)-X1(a)),15);if(t&&X1(b)-X1(a)>g.measureText(t).width+4){g.fillStyle='#1f2a1f';g.textAlign='center';g.fillText(t,(X1(a)+X1(b))/2,y+8)}};f.cs.forEach(k=>bar(k.a,k.b,bot+5,'#cfd9ca',k.n+'코너'));if(f.fin)bar(f.fin.a,f.fin.b,bot+5,'#e3e9df','마지막 직선');f.sl.forEach(s=>bar(s.a,s.b,bot+22,s.p>0?'#e3b98d':'#a9c8e6',s.p>0?'오르막':'내리막'))}
 g.fillStyle='#55624f';for(let d=0;d<=m.len;d+=m.len>2400?500:m.len>1400?400:200){g.textAlign=d==0?'left':d>m.len*.97?'right':'center';g.fillText(aqN(d)+'m',d>m.len*.97?w-4:X1(d),h-8)}}

function initAn(){opts($('aEv'),[['','직접 고르기'],...D.events.map((e,i)=>[i,`${e[0]} · ${courseName(COURSE[e[1]])}`])]);opts($('aTr'),Object.entries(D.tracks).sort((a,b)=>a[0]-b[0]));opts($('aWe'),WEA.map((n,i)=>[i,n]));opts($('aGr'),GRO.map((n,i)=>[i,n]));opts($('aMo'),MOOD.map((n,i)=>[i,n]).slice(1).reverse());opts($('aSkSt'),A_ST.map(s=>[s,STYLE[s]]));opts($('aCvSt'),A_ST.map(s=>[s,STYLE[s]]));$('aCvSt').onchange=()=>drawAnCurve();
 opts($('aZone'),AZ.map((z,i)=>[i,z[0]]));const db=store.get('an2')||{};[0,1,2,3,4].forEach(i=>$('aS'+i).value=db.std?.stats?.[i]||A_DEF[i]);$('aMo').value=db.std?.mood||3;if(db.n)$('aN').value=db.n;$('aSkSt').value=2;
 // 코스 바꾸기: 출주 설정과 같은 규칙(대회를 고르면 대회 조건 그대로, 경기장·코스·날씨·마장을 바꾸면 디버프 금지는 그 조건의 대회 규칙을 따른다)
 $('aEv').onchange=e=>{const v=D.events[e.target.value];if(!v)return;L.ev=+e.target.value;L.course={id:v[1],season:v[2],weather:v[3],ground:v[4],time:v[7],nd:!!v[8]};aChanged()};
 $('aTr').onchange=e=>{L.course.id=D.courses.find(c=>c[1]==e.target.value)[0];L.course.nd=!!evRule();aChanged()};$('aCo').onchange=e=>{L.course.id=+e.target.value;L.course.nd=!!evRule();aChanged()};
 for(const[k,f]of[['aWe','weather'],['aGr','ground']])$(k).onchange=e=>{L.course[f]=+e.target.value;L.course.nd=!!evRule();aChanged()};
 const re=()=>{aWatch();aLoad();drawAnResults()};for(const k of['aMo','aN','aS0','aS1','aS2','aS3','aS4'])$(k).onchange=re;$('aStdReset').onclick=()=>{[0,1,2,3,4].forEach(i=>$('aS'+i).value=A_DEF[i]);$('aMo').value=3;re()};
 $('aZone').onchange=()=>drawCourseShape();$('aSkSt').onchange=()=>{drawAnSkills();drawAnBundle()};
 // det: 출주 설정 편성을 상대로 쓰는 항목인가. f 가 글을 돌려주면 계산할 수 없는 까닭이다
 const go=(f,det=true)=>async()=>{if(aX)return;aLoad();const x=aX={key:aKey(),riv:aRivKey(),det},t=performance.now();$('aMsg').textContent='';aBtns();let m;try{m=await f()}catch(e){if(aX===x){m='계산하지 못했어요.';fail(e)}}
  if(aX!==x)return;aX=null;aBtns();$('aMsg').textContent=typeof m=='string'?m:`끝 (${((performance.now()-t)/1000).toFixed(1)}초)`;drawAnSummary()};
 $('aGoSt').onclick=go(anStyles);$('aGoStat').onclick=go(anStats);$('aGoSta').onclick=go(anStamina);$('aGoSk').onclick=go(()=>anSkills(+$('aSkSt').value));$('aGoGate').onclick=go(anGates);$('aGoMix').onclick=go(anMix);$('aGoMap').onclick=go(anMap);$('aGoCv').onclick=go(()=>anCurve(+$('aCvSt').value));$('aGoSp').onclick=go(anSpurt);$('aGoBl').onclick=go(anBlock);$('aGoGw').onclick=go(anGround);$('aGoBd').onclick=go(()=>anBundle(+$('aSkSt').value));
 $('aAll').onclick=go(async()=>{for(const f of[anStyles,anMix,anMap,anSpurt,anStats,anGates,anBlock,anGround,anStamina]){if(await f()===null)return}const b=aBestStyle();if(b){$('aCvSt').value=b;if(await anCurve(b)===null)return;$('aSkSt').value=b;const r=await anSkills(b);if(r===null)return;if(typeof r=='string')return`스킬 순위와 스킬 묶음은 빼고 끝났어요. ${r}`;return anBundle(b)}});
 $('aStop').onclick=()=>aEnd('멈췄습니다.');
 $('aSkAdd').onclick=()=>{const st=+$('aSkSt').value,r=aSkRows(st);if(!r)return;const ids=r.slice(0,10).map(x=>x.id);K.add=[...new Set([...(K.add||[]),...ids])];kSave();$('aSkMsg').textContent=`${ids.length}개를 더미 제작의 '직접 넣을 스킬'에 넣었습니다.`};
 $('aSkMs').onclick=()=>aTo('ms',+$('aSkSt').value);
 // 질문 7개 화면
 $('aqGo').onclick=go(()=>aqRun(),false);$('aqRk').onclick=()=>aTo('rk',aqCurSt());$('aqMs').onclick=()=>aTo('ms',aqCurSt());
 $('aqMore').ontoggle=()=>{if($('aqMore').open)drawAnOld()};addEventListener('resize',()=>{if(!$('an').hidden)drawAnResults()})}
const aBtns=()=>{const b=!!aX;for(const k of['aqGo','aAll','aGoSt','aGoStat','aGoSta','aGoSk','aGoGate','aGoMix','aGoMap','aGoBd','aGoCv','aGoSp','aGoBl','aGoGw'])$(k).disabled=b;$('aStop').hidden=!b;drawQ()};
// 랭킹·마신표 보기: 그 탭에서 따로 고른 코스가 있어도 이 분석의 코스와 조건(계획 코스)으로 연다
function aTo(v,st){if(v=='ms'){mGoSt(aSkSt(st));mSetOwn(null,'코스 분석')}else{rSt.clear();rSt.add(st);rSetOwn(null,'코스 분석')}setView(v)}
function aChanged(){changed();aShape=null;aqSt=0;aLoad();drawAn()}
function drawAn(){const c=COURSE[L.course.id],o=L.course,i=evIdx();$('aEv').value=i<0?'':i;$('aTr').value=c[1];opts($('aCo'),D.courses.filter(x=>x[1]==c[1]&&EV[x[0]]).map(x=>[x[0],`${SUR[x[3]]} ${x[2]}m${INO[x[4]]?' '+INO[x[4]]:''}`]));$('aCo').value=o.id;$('aWe').value=o.weather;$('aGr').value=o.ground;
 $('aInfo').textContent=`${courseName(c)} · ${SEA[o.season]} ${WEA[o.weather]} ${GRO[o.ground]} ${TIM[o.time]}${o.nd?' · 디버프 금지':''}`;
 aLoad();drawCourseShape();drawAnResults()}
function drawAnResults(){drawQ();if($('aqMore').open)drawAnOld()}
function drawAnOld(){drawCourseShape();drawAnKr();drawAnStyles();drawAnMix();drawAnMap();drawAnBundle();drawAnCurve();drawAnSpurt();drawAnBlock();drawAnGround();drawAnStats();drawAnSta();drawAnSkills();drawAnGates();drawAnSummary()}

// ── 엔진 코스 자료(우리 엔진 형식). 없으면 게임 코스 이벤트 자료로 대신한다 ──
async function aCourse2(id){if(!aC2&&D.master2){try{const m=JSON.parse(new TextDecoder().decode(await gun(D.master2)));aC2=m.courses?.courses||m.courses||{}}catch{aC2={}}}const c=aC2?.[id];if(c)return c;
 const ev=EV[id].courseParams,len=COURSE[id][2],cs=ev.filter(e=>e._paramType==0).map(e=>[e._distance,Math.min(len,e._distance+e._values[1]),e._values[0]]),sl=ev.filter(e=>e._paramType==11).map(e=>[e._distance,Math.min(len,e._distance+e._values[1]),e._values[0]]);
 return{length:len,phases:[[0,len/6],[len/6,len*2/3],[len*2/3,len*5/6],[len*5/6,len]],corners:cs,straights:[],slopes:sl,position_keep_end:len*10/24,spurt_start:len*2/3,lane_max:null,fallback:true}}
// 코스에서 읽는 사실들. 구간은 24등분(엔진과 같음): 자리 다툼은 150m 부터 9구간 시작 전까지(7구간 전에 모여야 생김), 위치 조정·지구력 온존·리드 확보는 11~15구간
function aFacts(c){const len=c.length,sec=len/24,cs=c.corners.map(([a,b,n])=>({a,b,n})),st=(c.straights||[]).map(([a,b,t])=>({a,b,t})),sl=c.slopes.map(([a,b,p])=>({a,b,p:p/10000})),fin=st.find(s=>s.b>=len-1),lastC=cs.at(-1);
 return{len,sec,cs,st,sl,fin,lastC,ph:c.phases,pk:c.position_keep_end??len*10/24,spurt:c.spurt_start??len*2/3,lane:c.lane_max,lead:[150,8*sec],leadForm:6*sec,mode:[10*sec,15*sec],fb:!!c.fallback}}
// 스킬 발동 구간(겹쳐 보기). 각 항목은 [이름, f(코스 사실) → [[시작,끝],...]]
const AZ=[['없음',f=>[]],['코너 전부',f=>f.cs.map(k=>[k.a,k.b])],['마지막 코너',f=>f.lastC?[[f.lastC.a,f.lastC.b]]:[]],['직선 전부',f=>f.st.map(s=>[s.a,s.b])],['마지막 직선',f=>f.fin?[[f.fin.a,f.fin.b]]:[]],['오르막',f=>f.sl.filter(s=>s.p>0).map(s=>[s.a,s.b])],['내리막',f=>f.sl.filter(s=>s.p<0).map(s=>[s.a,s.b])],
 ['초반 랜덤 (초반 구간)',f=>[f.ph[0]]],['중반 랜덤 (중반 구간)',f=>[f.ph[1]]],['종반 랜덤 (종반 구간)',f=>[[f.ph[2][0],f.len]]],['후반 랜덤 (코스 뒤쪽 절반)',f=>[[f.len/2,f.len]]],['스퍼트 (종반 시작부터)',f=>[[f.spurt,f.len]]],['자리 다툼 구간',f=>[f.lead]],['위치 조정·리드 확보 (11~15구간)',f=>[f.mode]]];
async function drawCourseShape(){const id=L.course.id,cv=$('aCourse');if(!aShape||aShape.id!=id){aShape={id,busy:true};try{const c=await aCourse2(id),f=aFacts(c);let h=null;
  try{await ensure(id);X.race(...put(enc({...raceOf(),course:id,horses:field([aHorse(2)]),shuffle:false})));const p=X.replay(1),q=JSON.parse(new TextDecoder().decode(new Uint8Array(X.memory.buffer,p,X.out_len()).slice()));h=q.path?.map(x=>x[4]??0)||null}catch{}
  if(aShape.id!=id)return;aShape={id,f,h}}catch(e){if(aShape.id!=id)return;aShape={id,err:String(e)}}}
 if(aShape.busy||aShape.id!=L.course.id)return;if(aR.qm&&aShape.f)drawQMap(aR.qm,aqCurSt());if(aShape.err){$('aFacts').textContent='코스 자료를 읽지 못했습니다: '+aShape.err;return}
 const f=aShape.f,len=f.len,[g,w,h]=ctx(cv),X1=d=>70+d/len*(w-80),rows=[['구간',8],['코너',26],['직선',44],['경사',62],['자리',80],['모드',98]],RH=14;
 g.fillStyle='#637060';g.textAlign='right';for(const[n,y]of rows)g.fillText(n,64,y+11);
 const bar=(a,b,y,col,t)=>{g.fillStyle=col;g.fillRect(X1(a),y,Math.max(1,X1(b)-X1(a)),RH);if(t){g.fillStyle='#24331f';g.textAlign='center';const x=(X1(a)+X1(b))/2;if(X1(b)-X1(a)>g.measureText(t).width+4)g.fillText(t,x,y+11)}};
 const PC=['#cfe3f7','#d9ecd4','#fbe3c4','#f6c9c9'],PN=['초반','중반','종반','마지막'];f.ph.forEach(([a,b],i)=>bar(a,b,8,PC[i],PN[i]));
 f.cs.forEach(k=>bar(k.a,k.b,26,'#86c07b',k.n+'코너'));f.st.forEach(s=>bar(s.a,s.b,44,s==f.fin?'#7aa7d9':'#b9d0ea',s==f.fin?'최종 직선':''));f.sl.forEach(s=>bar(s.a,s.b,62,s.p>0?'#d98a4b':'#6fa3d8',(s.p>0?'↑':'↓')+Math.abs(s.p).toFixed(1)+'%'));
 bar(0,f.pk,80,'#e7e0f5','포지션 유지');bar(f.lead[0],f.lead[1],80,'#c9b8ec','자리 다툼');bar(f.mode[0],f.mode[1],98,'#f3d3e6','위치 조정·온존·리드 확보');
 // 높이
 const top=118,bot=h-20;if(aShape.h&&aShape.h.length>1){const a=aShape.h,H=d=>{const x=clamp(d/5,0,a.length-1.001),i=x|0;return lerp(a[i],a[i+1],x-i)};let lo=1e9,hi=-1e9;for(let d=0;d<=len;d+=5){lo=Math.min(lo,H(d));hi=Math.max(hi,H(d))}const rg=Math.max(hi-lo,1),Y1=y=>bot-(y-lo)/rg*(bot-top-6);
  g.beginPath();g.moveTo(X1(0),bot);for(let d=0;d<=len;d+=5)g.lineTo(X1(d),Y1(H(d)));g.lineTo(X1(len),bot);g.closePath();g.fillStyle='#e8f2e4';g.fill();g.beginPath();for(let d=0;d<=len;d+=5)g.lineTo(X1(d),Y1(H(d)));g.strokeStyle='#4b5a48';g.lineWidth=1.5;g.stroke();
  g.fillStyle='#637060';g.textAlign='right';g.fillText('높이 '+(hi-lo).toFixed(1)+'m',64,(top+bot)/2)}
 else{g.fillStyle='#637060';g.textAlign='left';g.fillText('높이 자료 없음',X1(0),(top+bot)/2)}
 // 겹쳐 보기
 const z=AZ[+$('aZone').value||0][1](f);g.fillStyle='rgba(226,60,90,.16)';for(const[a,b]of z)g.fillRect(X1(a),4,Math.max(2,X1(b)-X1(a)),bot-4);g.strokeStyle='rgba(226,60,90,.7)';for(const[a,b]of z){g.strokeRect(X1(a)+.5,4.5,Math.max(2,X1(b)-X1(a))-1,bot-5)}
 g.fillStyle='#637060';g.textAlign='center';for(let d=0;d<=len;d+=len>2000?400:200)g.fillText(d+'m',X1(d),h-6);
 const up=f.sl.filter(s=>s.p>0),dn=f.sl.filter(s=>s.p<0),sp=s=>`${Math.round(s.a)}~${Math.round(s.b)}m (${Math.round(s.b-s.a)}m, ${Math.abs(s.p).toFixed(1)}%)`,m=x=>Math.round(x)+'m';
 $('aFacts').innerHTML=[['거리',`${len}m (${len<1401?'단거리':len<1801?'마일':len<2401?'중거리':'장거리'})`],['구간 시작',`중반 ${m(f.ph[1][0])} · 종반 ${m(f.ph[2][0])} · 마지막 ${m(f.ph[3][0])}`],['스퍼트 시작',m(f.spurt)],['첫 코너까지',f.cs[0]?m(f.cs[0].a):'코너 없음'],
  ['코너',`${f.cs.length}개`],['최종 직선',f.fin?`${m(f.fin.b-f.fin.a)} (${m(f.fin.a)}부터)`:f.lastC?m(len-f.lastC.b):m(len)],['포지션 유지',`0~${m(f.pk)}`],['자리 다툼',`${m(f.lead[0])}~${m(f.lead[1])} (${m(f.leadForm)} 전에 모여야)`],
  ['위치 조정·리드 확보',`${m(f.mode[0])}~${m(f.mode[1])} (11~15구간)`],['레인 폭',f.lane?`바깥 한계 ${f.lane}칸 = ${(f.lane*11.25).toFixed(1)}m`:'자료 없음'],['오르막',up.map(sp).join(', ')||'없음'],['내리막',dn.map(sp).join(', ')||'없음']].map(([a,b])=>`<span><small>${a}</small>${b}</span>`).join('')+(f.fb?'<span><small>주의</small>엔진 코스 자료가 없어 게임 이벤트 자료로 대신했습니다(직선·레인 없음)</span>':'');
 $('aCorners').innerHTML=f.cs.map(k=>`<tr${k==f.lastC?' class="best"':''}><td>${k.n}코너${k==f.lastC?' (마지막)':''}</td><td class="r">${m(k.a)}</td><td class="r">${m(k.b)}</td><td class="r">${m(k.b-k.a)}</td></tr>`).join('')||'<tr><td colspan="4">코너 없음</td></tr>'}

// ── 공통 계산: 편성 목록을 같은 시드 조각으로 batch. 결과 out[편성][조각] = 말마다 {rank,raw,time,hp,empty,skills,c} ──
// trace: HP 가 0 이 된 자리(골까지 남은 m)도 받는다. 우리 엔진은 batch 가 empty50·empty_left 를 주므로 그대로 쓰고,
// self.__aTrace = true 면 바닥 난 판만 replay(기록 0.2초 간격)해서 찾는다 (비교 확인용)
// split: {grid:[거리...]} 이면 판마다 replay 해서 거리별 시각·순위·HP·레인 합을 받는다(말 0)
// course: 이 코스·조건으로 달린다 (마장·날씨별 비교). 레이스 입력은 기다리기 전에 모두 만들어 둔다
async function aBatch(lineups,n,label,{cs=10,seed=7000,shuffle=true,trace=false,split=null,course=L.course}={}){trace=trace&&!!self.__aTrace;const x=aX,R=mUse(course,L.ev,()=>{const base=raceOf();return lineups.map(h=>enc({...base,shuffle,horses:field(h),...(trace||split?{options:{frame_step:self.__aStep||(split?2:3)}}:{})}))}),T=[];
 for(let o=0;o<n;o+=cs)lineups.forEach((_,k)=>T.push({k,b:o/cs|0,race:R[k],seed:seed+o,count:Math.min(cs,n-o),trace,split:split&&{...split,h:split.hs?split.hs[k]:split.h}}));const out=lineups.map(()=>[]);let done=0;
 await runJobs(T,course.id,{name:'코스 분석',live:()=>x&&aX===x,done:(at,r,c)=>{out[at.k][at.b]=r.map(e=>({...e,c:c||at.count}));if(++done%8==0||done==T.length)$('aMsg').textContent=`${label} ${Math.round(done/T.length*100)}%`}});
 return x&&aX===x?out:null}
// 말 i 의 합계
// HP 바닥: empty = 골인 전 HP 0 전부, e50 = 골 앞 50m 안에서 0, early = 그보다 앞에서 0, at = 0 이 된 자리의 평균(골 몇 m 전). ept 가 없으면(trace 안 함) early·e50·at 은 null
const A_LATE=50;
function aSum(ch,i){let n=0,w=0,rk=0,t=0,e=0,hp=0,tr=true,en=true,e5=0,el=0;const sk=new Map,ep=[];for(const x of ch){const h=x[i];n+=h.c;w+=h.rank[0];rk+=h.rank.reduce((a,v,k)=>a+v*(k+1),0);t+=h.time;e+=h.empty;hp+=h.hp;if(h.ept)ep.push(...h.ept);else tr=false;if(h.empty50!=null){e5+=h.empty50;el+=h.empty_left}else en=false;for(const[s,c]of h.skills)sk.set(s,(sk.get(s)||0)+c)}
 const o={n,win:w/n,rk:rk/n,time:t/n,empty:e/n,hp:hp/n,sk,e50:null,early:null,at:null};
 // 엔진 값: empty50 = 골 50m 이상 전에 바닥, empty_left = 바닥났을 때 남은 거리 합
 if(tr){const late=ep.filter(d=>d<A_LATE).length;Object.assign(o,{e50:late/n,early:(ep.length-late)/n,at:ep.length?ep.reduce((a,b)=>a+b,0)/ep.length:null})}
 else if(en)Object.assign(o,{early:e5/n,e50:(e-e5)/n,at:e?el/e:null});return o}
const aPctN=x=>x==null?'-':aPct(x),aAt=x=>x==null?'-':Math.round(x)+'m';
// 짝 비교: (A 의 말 i) − (B 의 말 j) 평균 시간 차를 마신으로. 양수 = B 가 빠름
function aPair(A,i,B,j){const d=A.map((x,k)=>(x[i].raw/x[i].c-B[k][j].raw/B[k][j].c)*MA),n=d.length,m=d.reduce((a,b)=>a+b,0)/n,se=n>1?Math.sqrt(d.reduce((a,v)=>a+(v-m)**2,0)/(n-1)/n):0;return[m,se]}
const aRiv=()=>rivals();
const aJo=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-44032;return w+(c>=0&&c<11172&&c%28?a:b)};
const aTime=t=>{const m=Math.floor(t/60);return`${m}:${(t-m*60).toFixed(2).padStart(5,'0')}`};

// ── 2. 각질 강약 ──
async function anStyles(){const n=+$('aN').value,riv=aRiv(),L1=[A_ST.map(st=>aHorse(st))],L2=riv.length?A_ST.map(st=>[aHorse(st),...riv]):[];const out=await aBatch([...L1,...L2],n,'2. 각질 강약',{trace:true});if(!out)return null;
 const same=A_ST.map((st,i)=>aSum(out[0],i)),fld=L2.length?A_ST.map((st,k)=>aSum(out[1+k],0)):null,bi=fld?fld.reduce((b,x,i,a)=>x.win>a[b].win||x.win==a[b].win&&x.rk<a[b].rk?i:b,0):0,gap=fld?A_ST.map((st,k)=>aPair(out[1+k],0,out[1+bi],0)):null;
 aSave('st',{n,riv:riv.length,rivSt:riv.map(r=>r.strategy),same,fld,gap,best:fld?A_ST[bi]:A_ST[same.reduce((b,x,i,a)=>x.win>a[b].win?i:b,0)]});drawAnStyles()}
function drawAnStyles(){const r=aR.st;if(!r){$('aStyles').innerHTML='<tr><td colspan="11" class="why">계산을 누르면 나옵니다.</td></tr>';$('aRivNote').innerHTML='';return}
 $('aStyles').innerHTML=A_ST.map((st,k)=>{const s=r.same[k],f=r.fld?.[k];return`<tr${st==r.best?' class="best"':''}><td>${STYLE[st]}</td><td class="r">${aPct(s.win)}</td><td class="r">${s.rk.toFixed(2)}</td><td class="r">${aTime(s.time)}</td><td class="r">${f?aPct(f.win):'-'}</td><td class="r">${f?f.rk.toFixed(2):'-'}</td><td class="r">${r.gap?(st==r.best?'기준':aMa([-r.gap[k][0],r.gap[k][1]])):'-'}</td><td class="r" title="골인 전 HP 0 전부 ${aPct((f||s).empty)}">${aPctN((f||s).early)}</td><td class="r">${aPctN((f||s).e50)}</td><td class="r">${aAt((f||s).at)}</td><td><button data-st="${st}">랭킹 보기</button></td></tr>`}).join('');
 for(const b of $('aStyles').querySelectorAll('button'))b.onclick=()=>aTo('rk',+b.dataset.st);
 $('aStyleNote').textContent=`${r.n}판. '같은 판'은 표준 말 5마리만 달린 결과, '인기 편성'은 상대 ${r.riv}명 사이에 표준 말 한 마리씩 넣은 결과입니다. 시간 차는 인기 편성에서 가장 강한 각질(초록)보다 빠른 마신(음수 = 느림, ±는 95% 오차). '랭킹 보기'는 이 코스·각질로 캐릭터 랭킹을 엽니다. HP 바닥은 골 앞 ${A_LATE}m 전에 HP 0(마우스를 올리면 골인 전 전부), '골 앞 ${A_LATE}m'는 그 안에서 0, '바닥 위치'는 0 이 된 자리의 평균(골 몇 m 전).`;
 $('aRivNote').innerHTML=aRivMemo(r.rivSt)}
// 인기 편성의 각질 수. 도주·대도주는 같은 각질이 2명 이상이면 초반 자리 다툼(HP 를 많이 씀)이 생길 수 있다
function aRivMemo(rs){if(!rs||!rs.length)return'';const c=A_ST.map(st=>rs.filter(x=>x==st).length),risk=[5,1].filter(st=>c[A_ST.indexOf(st)]>=1).map(st=>`${STYLE[st]} ${c[A_ST.indexOf(st)]}명 → 표준 ${STYLE[st]}까지 ${c[A_ST.indexOf(st)]+1}명이라 초반 자리 다툼(HP 를 많이 씀) 위험`);
 return`인기 편성(${rs.length}명): ${A_ST.map((st,k)=>`${STYLE[st]} ${c[k]}`).join(', ')}.${risk.length?' <b>'+risk.join('; ')+'.</b>':''}`}
const aBestStyle=()=>aR.st?.best;

// ── 7. 상대 구성별 각질 강약: 인기 편성의 대도주·도주 수를 0·1·2명으로 바꿔 본다 ──
// 남는 대도주·도주는 선행으로, 모자라면 선행(없으면 선입·추입) 중 앞에서부터 바꾼다. 바뀐 말은 자기 각질 적성 그대로라 약해질 수 있다
const A_MIX=[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]];
function aRivMix(riv,k,m){const r=riv.map(x=>({...x}));const pick=st=>r.filter(x=>x.strategy==st);for(const[st,want]of[[5,k],[1,m]]){const a=pick(st);while(a.length>want)a.pop().strategy=2}
 for(const[st,want]of[[5,k],[1,m]]){let have=pick(st).length;for(const from of[2,3,4])for(const x of r)if(have<want&&x.strategy==from&&!x._mx){x.strategy=st;x._mx=1;have++}}return r.map(({_mx,...x})=>x)}
async function anMix(){const n=+$('aN').value,riv=aRiv();if(!riv.length){aSave('mix',{none:true});drawAnMix();return}const LS=[];for(const[k,m]of A_MIX){const mx=aRivMix(riv,k,m);for(const st of A_ST)LS.push([aHorse(st),...mx])}
 const out=await aBatch(LS,n,'7. 상대 구성별 각질',{seed:17000});if(!out)return null;
 const R=A_MIX.map(([k,m],i)=>{const sm=A_ST.map((st,j)=>aSum(out[i*5+j],0)),b=sm.reduce((b,x,j,a)=>x.rk<a[b].rk?j:b,0),wb=sm.reduce((b,x,j,a)=>x.win>a[b].win?j:b,0);return{k,m,s:sm.map(x=>({win:x.win,rk:x.rk,early:x.early})),best:A_ST[b],bestWin:A_ST[wb],gap:A_ST.map((st,j)=>aPair(out[i*5+j],0,out[i*5+b],0))}});
 const real=[5,1].map(st=>riv.filter(x=>x.strategy==st).length);aSave('mix',{n,R,real});drawAnMix()}
function drawAnMix(){const r=aR.mix;if(!r){$('aMix').innerHTML='<tr><td colspan="7" class="why">계산을 누르면 나옵니다.</td></tr>';return}if(r.none){$('aMix').innerHTML='<tr><td colspan="7" class="why">상대(인기 편성·출주 설정 편성)가 없어 계산하지 않았습니다.</td></tr>';return}
 $('aMix').innerHTML=r.R.map(x=>`<tr${x.k==r.real[0]&&x.m==r.real[1]?' class="cur"':''}><td>대도주 ${x.k} · 도주 ${x.m}${x.k==r.real[0]&&x.m==r.real[1]?' <small>(지금 편성)</small>':''}</td>${A_ST.map((st,j)=>{const y=x.s[j];return`<td class="r${st==x.best?' ahi':''}" title="평균 ${y.rk.toFixed(2)}착 · 초록 각질과 ${(-x.gap[j][0]).toFixed(2)}마신(±${(2*x.gap[j][1]).toFixed(2)}) · HP 바닥(골 50m 전) ${aPctN(y.early)}">${aPct(y.win)}<small> ${y.rk.toFixed(1)}착</small></td>`}).join('')}<td>${STYLE[x.best]}${x.bestWin!=x.best?`<small> (1착률은 ${STYLE[x.bestWin]})</small>`:''}</td></tr>`).join('');
 $('aMixNote').textContent=`${r.n}판씩. 인기 편성에서 대도주·도주 수만 바꾸고(남는 말은 선행으로, 모자라면 선행·선입·추입에서 바꿈, 바뀐 말은 자기 각질 적성 그대로) 각질마다 표준 말 한 마리를 넣었습니다. 칸 = 1착률과 평균 착순, 초록 = 평균 착순이 가장 좋은 각질(상대가 강해 1착률이 몇 %뿐이라 1착률은 판 수에 따라 쉽게 흔들립니다). 마우스를 올리면 초록 각질과의 마신 차와 HP 바닥.`}

// ── 8. 거리별 이기고 지는 지도: 각질마다 표준 말을 인기 편성에 넣어, 거리마다 '가장 빠른 각질'보다 몇 마신 뒤인지(같은 시드) ──
async function anMap(){const x0=aX,n=+$('aN').value,riv=aRiv(),c=await aCourse2(L.course.id);if(aX!==x0)return null;const f=aFacts(c),len=f.len,step=len/32,grid=[...Array(32)].map((_,i)=>Math.round((i+1)*step*10)/10);grid[31]=len;
 const out=await aBatch(A_ST.map(st=>[aHorse(st),...riv]),n,'8. 거리별 지도',{seed:19000,split:{grid,h:0}});if(!out)return null;
 const S=out.map(ch=>{const a=ch.map(x=>x[0]),N=a.reduce((p,x)=>p+x.c,0),sum=k=>grid.map((_,g)=>a.reduce((p,x)=>p+x[k][g],0)/N);return{N,t:sum('t'),o:sum('o'),hp:sum('hp'),ln:sum('ln'),raw:a.reduce((p,x)=>p+x.raw,0)/N}}),best=S.reduce((b,x,i,A)=>x.raw<A[b].raw?i:b,0);
 // 거리마다 (각질 시각 − 가장 빠른 각질 시각) × MA, 조각(10판)마다 평균 내서 오차
 const gap=A_ST.map((st,i)=>grid.map((_,g)=>{const d=out[i].map((x,b)=>(x[0].t[g]-out[best][b][0].t[g])/x[0].c*MA),m=d.reduce((p,v)=>p+v,0)/d.length,se=d.length>1?Math.sqrt(d.reduce((p,v)=>p+(v-m)**2,0)/(d.length-1)/d.length):0;return[m,se]}));
 aSave('map',{n,grid,len,best:A_ST[best],gap,S:S.map(x=>({o:x.o,hp:x.hp,ln:x.ln})),ph:f.ph.map(p=>p[0]),fin:f.fin?f.fin.a:null,last:f.lastC?f.lastC.a:null});drawAnMap()}
const A_COL={5:'#8a5fd0',1:'#e0533d',2:'#e0a400',3:'#2f8f46',4:'#3f8fdc'};
function drawAnMap(){const r=aR.map,cv=$('aMapC');if(!r){$('aMapT').innerHTML='<tr><td colspan="8" class="why">계산을 누르면 나옵니다.</td></tr>';ctx(cv);return}
 const[g,w,h]=ctx(cv),X1=d=>44+d/r.len*(w-54),all=r.gap.flat().map(x=>-x[0]),lo=Math.min(0,...all),hi=Math.max(0,...all),Y1=v=>12+(hi-v)/((hi-lo)||1)*(h-36);
 g.strokeStyle='#e4e9e1';g.fillStyle='#637060';g.textAlign='right';for(let v=Math.ceil(lo);v<=hi;v+=Math.max(1,Math.round((hi-lo)/5))){g.beginPath();g.moveTo(44,Y1(v));g.lineTo(w-10,Y1(v));g.stroke();g.fillText(v+'',40,Y1(v)+4)}
 g.setLineDash([4,3]);g.strokeStyle='#b9c3b5';for(const x of[...r.ph.slice(1),r.fin].filter(x=>x!=null)){g.beginPath();g.moveTo(X1(x),8);g.lineTo(X1(x),h-22);g.stroke()}g.setLineDash([]);
 g.textAlign='center';for(let d=0;d<=r.len;d+=r.len>2000?400:200)g.fillText(d+'m',X1(d),h-6);
 A_ST.forEach((st,i)=>{g.beginPath();g.moveTo(X1(0),Y1(0));r.grid.forEach((d,k)=>g.lineTo(X1(d),Y1(-r.gap[i][k][0])));g.strokeStyle=A_COL[st];g.lineWidth=st==r.best?2.6:1.6;g.stroke();g.fillStyle=A_COL[st];g.textAlign='left';g.fillText(STYLE[st],X1(r.len)-38,Y1(-r.gap[i].at(-1)[0])-4)});g.lineWidth=1;
 // 구간별: 그 구간에서 가장 빠른 각질보다 줄인(+)/벌어진(−) 마신, 구간 끝 평균 순위
 const at=d=>{let k=r.grid.findIndex(x=>x>=d-1e-6);return k<0?r.grid.length-1:k},cut=[0,...r.ph.slice(1),...(r.fin!=null&&r.fin>r.ph.at(-1)?[r.fin]:[]),r.len].sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>1),nm=d=>d==r.fin?'최종 직선':d==r.ph[1]?'중반':d==r.ph[2]?'종반':d==r.ph[3]?'마지막':'초반';
 const segs=cut.slice(0,-1).map((a,i)=>[a,cut[i+1],nm(a)]);
 $('aMapH').innerHTML=`<tr><th>각질</th>${segs.map(([a,b,n])=>`<th class="r">${n}<small> ${Math.round(a)}~${Math.round(b)}m</small></th>`).join('')}<th class="r">골</th></tr>`;
 $('aMapT').innerHTML=A_ST.map((st,i)=>{const G=d=>d<=0?0:r.gap[i][at(d)][0];return`<tr${st==r.best?' class="best"':''}><td><span style="color:${A_COL[st]}">●</span> ${STYLE[st]}</td>${segs.map(([a,b])=>{const v=-(G(b)-G(a)),k=at(b);return`<td class="r" title="구간 끝 평균 ${r.S[i].o[k].toFixed(1)}위 · HP ${Math.round(r.S[i].hp[k])} · 레인 ${(r.S[i].ln[k]*11.25).toFixed(1)}m">${v>=0?'+':''}${v.toFixed(2)}<small> ${r.S[i].o[k].toFixed(1)}위</small></td>`}).join('')}<td class="r">${(-G(r.len)).toFixed(2)}</td></tr>`}).join('');
 $('aMapNote').textContent=`${r.n}판씩, 인기 편성 안. 선은 골 시간이 가장 빠른 각질(${STYLE[r.best]}, 굵은 선)보다 거리마다 몇 마신 앞(+)·뒤(−)인지, 점선은 중반·종반·마지막·최종 직선 시작. 표는 그 구간에서 ${STYLE[r.best]}보다 줄인(+) 또는 벌어진(−) 마신과 구간 끝 평균 순위(마우스: HP·레인). 골 칸은 골에서의 차이.`}

// ── 3-2. 스탯 곡선: 한 능력치만 600~2000으로 바꿔 가며(나머지는 표준) 표준 말보다 빠른 마신. 꺾이는 곳 = 100당 이득이 처음 기울기의 1/3 아래로 떨어지고 그 뒤로도 회복하지 않는 첫 값 ──
const A_CV=[600,800,1000,1200,1400,1600,1800,2000],A_SN=['스피드','스태미나','파워','근성','지능'];
async function anCurve(st){const n=+$('aN').value,riv=aRiv(),sd=aStd().stats,LS=[[aHorse(st),...riv]];for(let k=0;k<5;k++)for(const v of A_CV){const x=[...sd];x[k]=v;LS.push([aHorse(st,{stats:x}),...riv])}
 const out=await aBatch(LS,n,`3-2. 스탯 곡선(${STYLE[st]})`,{seed:25000});if(!out)return null;
 const R=[0,1,2,3,4].map(k=>{const P=A_CV.map((v,i)=>{const[m,se]=aPair(out[1+k*A_CV.length+i],0,out[0],0);return{v,m:-m,se}}),em=P.map((_,i)=>out[1+k*A_CV.length+i].map(c=>c[0]).reduce((a,x)=>a+x.empty,0)/n);
  const sl=P.slice(1).map((p,i)=>(p.m-P[i].m)/((p.v-P[i].v)/100)),s0=Math.max(...sl.slice(0,2)),knee=s0<=0.05?null:(()=>{for(let i=0;i<sl.length;i++)if(sl.slice(i).every(x=>x<s0/3))return P[i].v;return null})();return{k,P,sl,knee,em}});
 aSave('cv'+st,{n,st,sd,R});drawAnCurve()}
const A_SC=['#e0533d','#3f8fdc','#e0a400','#8a5fd0','#2f8f46'];
function drawAnCurve(){const st=+$('aCvSt').value,r=aR['cv'+st],cv=$('aCvC');if(!r){$('aCv').innerHTML='<tr><td colspan="10" class="why">계산을 누르면 나옵니다.</td></tr>';ctx(cv);return}
 const[g,w,h]=ctx(cv),all=r.R.flatMap(x=>x.P.map(p=>p.m)),lo=Math.min(0,...all),hi=Math.max(0,...all),X1=v=>44+(v-600)/1400*(w-60),Y1=v=>10+(hi-v)/((hi-lo)||1)*(h-34);
 g.strokeStyle='#e4e9e1';g.fillStyle='#637060';g.textAlign='right';const stp=Math.max(1,Math.round((hi-lo)/6));for(let v=Math.ceil(lo/stp)*stp;v<=hi;v+=stp){g.beginPath();g.moveTo(44,Y1(v));g.lineTo(w-10,Y1(v));g.stroke();g.fillText(v+'',40,Y1(v)+4)}g.textAlign='center';for(const v of A_CV)g.fillText(v+'',X1(v),h-8);
 r.R.forEach(x=>{g.beginPath();x.P.forEach((p,i)=>i?g.lineTo(X1(p.v),Y1(p.m)):g.moveTo(X1(p.v),Y1(p.m)));g.strokeStyle=A_SC[x.k];g.lineWidth=1.8;g.stroke();if(x.knee!=null){const p=x.P.find(p=>p.v==x.knee);g.fillStyle=A_SC[x.k];g.beginPath();g.arc(X1(p.v),Y1(p.m),4,0,7);g.fill()}});g.lineWidth=1;
 $('aCvH').innerHTML=`<tr><th>능력치</th>${A_CV.map(v=>`<th class="r">${v}</th>`).join('')}<th>꺾이는 곳</th></tr>`;
 $('aCv').innerHTML=r.R.map(x=>`<tr><td><span style="color:${A_SC[x.k]}">●</span> ${A_SN[x.k]} <small>(표준 ${r.sd[x.k]})</small></td>${x.P.map((p,i)=>`<td class="r${p.v==x.knee?' ahi':''}" title="±${(2*p.se).toFixed(2)}${i?` · 앞 칸보다 100당 ${x.sl[i-1].toFixed(2)}마신`:''}${x.k==1?` · HP 바닥 ${aPct(x.em[i])}`:''}">${p.m>=0?'+':''}${p.m.toFixed(2)}</td>`).join('')}<td>${x.knee!=null?x.knee+'<small> 부터 완만</small>':'<small>끝까지 오름(또는 효과 작음)</small>'}</td></tr>`).join('');
 $('aCvNote').textContent=`${STYLE[r.st]}, ${r.n}판씩, 인기 편성 안. 한 능력치만 바꾸고 나머지는 표준 말과 같게 두어, 표준 말보다 빠른 마신(같은 시드 짝 비교). 꺾이는 곳(초록·점) = 100당 이득이 처음 기울기의 1/3 아래로 떨어지고 그 뒤로도 그대로인 첫 값 — 그 위로는 같은 100을 다른 능력치에 쓰는 편이 낫습니다. 마우스를 올리면 오차·100당 이득(스태미나는 HP 바닥).`}

// ── 9. 스퍼트: 각질 × 스태미나(700·1000·표준)마다 종반 시작에서 바로 전력 스퍼트한 비율과, 늦게 시작하면 어디서 시작했는지 ──
async function anSpurt(){const x0=aX,n=+$('aN').value,riv=aRiv(),sd=aStd().stats,c=await aCourse2(L.course.id);if(aX!==x0)return null;const f=aFacts(c),late=f.ph[2][0],len=f.len,SV=[...new Set([700,1000,sd[1]])].sort((a,b)=>a-b),LS=[];
 for(const st of A_ST)for(const v of SV){const x=[...sd];x[1]=v;LS.push([aHorse(st,{stats:x}),...riv])}
 const out=await aBatch(LS,n,'9. 스퍼트',{seed:27000,split:{grid:[len],h:0}});if(!out)return null;
 const R=LS.map((_,i)=>{const sp=out[i].flatMap(ch=>ch[0].sp),N=sp.length,full=sp.filter(([d])=>d>=0&&d<=late+5).length,lt=sp.filter(([d])=>d>late+5).map(([d])=>d),none=sp.filter(([d])=>d<0).length,em=sp.filter(x=>x[1]).length,q=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null};
  return{st:A_ST[Math.floor(i/SV.length)],sta:SV[i%SV.length],N,full:full/N,late:lt.length/N,none:none/N,med:q(lt),left:lt.length?lt.reduce((a,d)=>a+(len-d),0)/lt.length:null,empty:em/N,time:out[i].reduce((a,ch)=>a+ch[0].raw,0)/N}});
 aSave('sp',{n,late,len,SV,R});drawAnSpurt()}
function drawAnSpurt(){const r=aR.sp;if(!r){$('aSp').innerHTML='<tr><td colspan="8" class="why">계산을 누르면 나옵니다.</td></tr>';return}
 $('aSp').innerHTML=r.R.map((x,i)=>`<tr${i%r.SV.length==0?' class="sep"':''}><td>${i%r.SV.length==0?STYLE[x.st]:''}</td><td class="r">${x.sta}</td><td class="r${x.full>=0.9?' ahi':''}"><b>${aPct(x.full)}</b></td><td class="r">${aPct(x.late)}</td><td class="r">${x.med!=null?Math.round(x.med)+'m':'-'}<small>${x.left!=null?` (골 ${Math.round(x.left)}m 전)`:''}</small></td><td class="r">${aPct(x.none)}</td><td class="r">${aPct(x.empty)}</td></tr>`).join('');
 $('aSpNote').textContent=`${r.n}판씩, 인기 편성 안. 종반은 ${Math.round(r.late)}m부터. 바로 전력 = 종반 시작(+5m 안)에서 스퍼트 시작 — HP가 충분하다고 계산했을 때. 늦게 = HP가 모자라 속도를 줄인 계획으로 시작했다가, 남은 거리가 줄어 전력이 가능해진 곳(중앙값)에서 시작. 스퍼트 없음 = 끝까지 시작 못 함. 스태미나만 700·1000·표준으로 바꿨습니다.`}

// ── 10. 막힘·바깥 손해: 각질 × 게이트(안쪽·가운데·바깥)마다 앞이 막힌 시간, 코너에서 달린 레인(바깥일수록 먼 길), 안쪽 대비 시간 손해 ──
async function anBlock(){const n=+$('aN').value,riv=aRiv(),N=riv.length+1,G=[[1,2],[Math.floor(N/2),Math.floor(N/2)+1],[N-1,N]],x0=aX,c=await aCourse2(L.course.id);if(aX!==x0)return null;const f=aFacts(c),LS=[],key=[];
 for(const st of A_ST)G.forEach((gs,gi)=>gs.forEach(g=>{const a=[...riv];a.splice(g-1,0,aHorse(st));LS.push(a);key.push([st,gi,g-1])}));
 const out=await aBatch(LS,n,'10. 막힘·바깥',{seed:29000,shuffle:false,split:{grid:[f.len],hs:key.map(x=>x[2]),corners:f.cs.map(x=>[x.a,x.b])}});if(!out)return null;
 const R=A_ST.map(st=>[0,1,2].map(gi=>{const ks=key.map((x,k)=>[x,k]).filter(([x])=>x[0]==st&&x[1]==gi),A=ks.flatMap(([x,k])=>out[k].map(ch=>ch[0])),N=A.reduce((a,x)=>a+x.c,0),cn=A.reduce((a,x)=>a+x.cn,0);
  return{blk:A.reduce((a,x)=>a+x.blk,0)/N,blkN:A.reduce((a,x)=>a+x.blkN,0)/N,lane:cn?A.reduce((a,x)=>a+x.cl,0)/cn*11.25:null,raw:A.reduce((a,x)=>a+x.raw,0)/N,
   d:out[ks[0][1]].map((_,b)=>ks.reduce((a,[x,k])=>a+out[k][b][0].raw/out[k][b][0].c,0)/ks.length)}}));
 const R2=R.map(row=>row.map(y=>{const d=y.d.map((v,b)=>(v-row[0].d[b])*MA),m=d.reduce((a,v)=>a+v,0)/d.length,se=d.length>1?Math.sqrt(d.reduce((a,v)=>a+(v-m)**2,0)/(d.length-1)/d.length):0;return{blk:y.blk,blkN:y.blkN,lane:y.lane,loss:m,se}}));
 aSave('blk',{n,N,G,R:R2,corners:f.cs.length});drawAnBlock()}
function drawAnBlock(){const r=aR.blk;if(!r){$('aBl').innerHTML='<tr><td colspan="11" class="why">계산을 누르면 나옵니다.</td></tr>';return}
 $('aBl').innerHTML=r.R.map((row,i)=>`<tr><td>${STYLE[A_ST[i]]}</td>${row.map((y,gi)=>`<td class="r" title="막힌 판 ${aPct(y.blkN)}">${y.blk.toFixed(2)}초<small> ${aPct(y.blkN)}</small></td>`).join('')}${row.map(y=>`<td class="r">${y.lane!=null?y.lane.toFixed(1)+'m':'-'}</td>`).join('')}${row.slice(1).map(y=>`<td class="r ${y.loss>0.3?'bad':''}" title="±${(2*y.se).toFixed(2)}">${y.loss>=0?'+':''}${y.loss.toFixed(2)}</td>`).join('')}</tr>`).join('');
 $('aBlNote').textContent=`${r.n}판씩, 상대 = 인기 편성(${r.N}마리), 게이트 고정: 안쪽 ${r.G[0].join('·')}번, 가운데 ${r.G[1].join('·')}번, 바깥 ${r.G[2].join('·')}번. 막힘 = 앞이 막혀 속도가 깎인 시간(판 평균)과 한 번이라도 막힌 판 비율. 코너 레인 = 코너 ${r.corners}개에서 안쪽 펜스로부터 평균 거리(멀수록 먼 길). 손해 = 같은 시드에서 안쪽 게이트보다 늦은 마신(+ = 손해).`}

// ── 11. 마장·날씨별: 마장 4가지(날씨는 맑음·흐림·비·비) × 각질, 같은 시드. 양호 대비 늦어진 마신, 그 마장에서 가장 강한 각질 ──
const A_GW=[[1,1],[2,2],[3,3],[4,3]];
async function anGround(){const n=+$('aN').value,riv=aRiv(),c0={...L.course},LS=A_ST.map(st=>[aHorse(st),...riv]),O=[];
 for(const[gi,[g,w]]of A_GW.entries()){const out=await aBatch(LS,n,`11. 마장·날씨 ${GRO[g]}(${gi+1}/4)`,{seed:33000,course:{...c0,ground:g,weather:w}});if(!out)return null;O.push(out)}
 const R=A_GW.map(([g,w],gi)=>{const sm=A_ST.map((_,j)=>aSum(O[gi][j],0)),b=sm.reduce((b,x,j,a)=>x.rk<a[b].rk?j:b,0);return{g,w,s:sm.map((x,j)=>({win:x.win,rk:x.rk,early:x.early,slow:gi?-aPair(O[0][j],0,O[gi][j],0)[0]:0})),best:A_ST[b]}});
 aSave('gw',{n,R});drawAnGround()}
function drawAnGround(){const r=aR.gw;if(!r){$('aGw').innerHTML='<tr><td colspan="7" class="why">계산을 누르면 나옵니다.</td></tr>';return}
 $('aGw').innerHTML=r.R.map(x=>`<tr><td>${GRO[x.g]} · ${WEA[x.w]}</td>${x.s.map((y,j)=>`<td class="r${A_ST[j]==x.best?' ahi':''}" title="1착 ${aPct(y.win)} · HP 바닥(골 50m 전) ${aPctN(y.early)}">${y.rk.toFixed(2)}착<small>${x.g>1?` ${y.slow>=0?'+':''}${y.slow.toFixed(2)}`:''}</small></td>`).join('')}<td>${STYLE[x.best]}</td></tr>`).join('');
 $('aGwNote').textContent=`${r.n}판씩, 인기 편성 안(상대도 같은 마장). 칸 = 평균 착순, 작은 숫자 = 같은 말이 양호·맑음보다 늦어진 마신(같은 시드). 초록 = 그 마장에서 평균 착순이 가장 좋은 각질. 날씨는 스킬 조건에만 쓰입니다.`}

// ── 12. 한국 기록 대조: 한국 팀 레이스 기록과, 같은 입력(말·스킬·코스·마장)으로 돌린 우리 엔진의 집계값(미리 계산해 둔 값) ──
function drawAnKr(){if(typeof A_KR=='undefined'){$('aKr').innerHTML='<tr><td class="why">자료가 없습니다.</td></tr>';return}const v=A_KR.v,S=['대도주','도주','선행','선입','추입'],P=x=>x==null?'-':(x*100).toFixed(1)+'%',M=x=>x==null?'-':(x*11.25).toFixed(2)+'m',N=(x,d=1)=>x==null?'-':x.toFixed(d);
 const row=(t,k,f)=>`<tr><td>${t}</td>${S.map(s=>{const a=v['kr '+k+' '+s],b=v['ours '+k+' '+s];return`<td class="r">${f(a)}</td><td class="r">${f(b)}</td>`}).join('')}</tr>`;
 $('aKrH').innerHTML=`<tr><th rowspan="2">항목</th>${S.map(s=>`<th colspan="2" class="r">${s}</th>`).join('')}</tr><tr>${S.map(()=>'<th class="r">기록</th><th class="r">엔진</th>').join('')}</tr>`;
 $('aKr').innerHTML=row('1착 비율','1착 비율',P)+row('종반 시작에서 바로 전력 스퍼트','전력 스퍼트',P)+row('스퍼트 시작(종반 시작 뒤)','스퍼트 위치(종반 뒤 m)',x=>N(x)+'m')+row('골 전에 HP 바닥','골 HP 바닥',P)+row('코너 레인(안쪽에서)','코너 레인',M)+row('직선 레인(안쪽에서)','직선 레인',M);
 $('aKr2').innerHTML=[['착순 상관(1 = 완전히 같음)',N(v['착순 상관(스피어만)'],2)],['기록 1착 말이 엔진 평균 시간 3위 안',P(v['기록 1착이 엔진 평균 시간 3위 안'])],['기록 1착 말의 엔진 1착률',P(v['기록 1착의 엔진 1착률'])],['말별 시간 차 평균(엔진 − 기록)',N(v['말별 시간 차(엔진−기록, 초)'],3)+'초'],['말별 시간 차 절대값 평균',N(v['말별 시간 차 절대값'],3)+'초'],['판당 말 한 마리 스킬 발동 수',N(v['kr 스킬 발동 수'])+' / '+N(v['ours 스킬 발동 수'])+' (기록 / 엔진)']].map(([a,b])=>`<tr><td>${a}</td><td class="r"><b>${b}</b></td></tr>`).join('');
 $('aKrNote').textContent=`한국 팀 레이스 기록 ${A_KR.races}판(단거리~장거리·더트)을 같은 입력으로 우리 엔진(${A_KR.engine})에 ${A_KR.seeds}번씩 돌린 집계값입니다(${A_KR.made} 계산, 원본 기록은 이 PC에만 있음). 이 코스만의 값이 아니라 전체 평균입니다. 레인은 코스 폭 단위 × 11.25m.`}

// ── 3. 스탯 우선순위 ──
async function anStats(){const n=+$('aN').value,riv=aRiv(),s0=aStd().stats,LS=[];for(const st of A_ST){LS.push([aHorse(st),...riv]);for(let i=0;i<5;i++){const s=[...s0];s[i]=Math.min(2500,s[i]+100);LS.push([aHorse(st,{stats:s}),...riv])}}
 const out=await aBatch(LS,n,'3. 스탯 우선순위',{seed:9000});if(!out)return null;const g=A_ST.map((st,k)=>[0,1,2,3,4].map(i=>aPair(out[k*6],0,out[k*6+1+i],0)));aSave('stat',{n,g});drawAnStats()}
function drawAnStats(){const r=aR.stat;if(!r){$('aStat').innerHTML='<tr><td colspan="6" class="why">계산을 누르면 나옵니다.</td></tr>';return}
 $('aStat').innerHTML=A_ST.map((st,k)=>{const b=r.g[k].reduce((b,x,i,a)=>x[0]>a[b][0]?i:b,0);return`<tr><td>${STYLE[st]}</td>${r.g[k].map((x,i)=>`<td class="r${i==b?' ahi':''}">${aMa(x)}</td>`).join('')}</tr>`}).join('');
 $('aStatNote').textContent=`${r.n}판, 기준 ${aStd().stats.join('/')}. 한 능력치만 +100 했을 때 빨라지는 마신(같은 시드 짝 비교, ±는 95% 오차). 초록이 그 각질에서 가장 효과가 큰 능력치입니다.`}

// ── 4. 스태미나 기준 ──
// 회복 스킬: 한국 출시 금색 회복 중 이 코스에서 쓸 수 있는 각질이 가장 많은 것 2개(같으면 D.rate 순)
function aHeals(){const c=COURSE[L.course.id];return(D.heal||[]).map(Number).filter(s=>D.skills[s]&&D.skills[s][3]==2&&D.skills[s][4]&&!limits(s)&&(!D.ours_skills||OURS_SKILLS.has(s))).map(s=>[s,A_ST.filter(st=>fits(s,c,st)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]||(D.rate[b[0]]||0)-(D.rate[a[0]]||0)).slice(0,2).map(x=>x[0])}
const A_STA=[300,400,500,600,700,800,900,1000,1100,1200,1300,1400,1500];
async function anStamina(){const n=Math.min(+$('aN').value,300),riv=aRiv(),H=aHeals(),s0=aStd().stats,LS=[],key=[];for(const st of A_ST)for(let h=0;h<=H.length;h++)for(const v of A_STA){const s=[...s0];s[1]=v;LS.push([aHorse(st,{stats:s,skills:H.slice(0,h)}),...riv]);key.push([st,h,v])}
 const out=await aBatch(LS,n,'4. 스태미나 기준',{cs:25,seed:11000,trace:true});if(!out)return null;const R=key.map(([st,h,v],k)=>{const a=aSum(out[k],0);return{st,h,v,e:a.empty,e2:a.early,e50:a.e50,at:a.at,f:H.slice(0,h).map(s=>(a.sk.get(s)||0)/a.n)}});aSave('sta',{n,H,R});drawAnSta()}
function drawAnSta(){const r=aR.sta;if(!r){$('aStaH').innerHTML='';$('aStaT').innerHTML='<tr><td class="why">계산을 누르면 나옵니다.</td></tr>';return}
 $('aStaH').innerHTML=`<tr><th>각질</th><th>회복</th><th class="r">기준선</th>${A_STA.map(v=>`<th class="r">${v}</th>`).join('')}</tr>`;
 const rows=[];for(const st of A_ST)for(let h=0;h<=r.H.length;h++){const xs=r.R.filter(x=>x.st==st&&x.h==h),line=aLine(xs,'e2'),old=aLine(xs,'e'),fr=xs.at(-1)?.f||[];
  rows.push(`<tr><td>${h?'':STYLE[st]}</td><td>${h}개${h?`<small> 발동 ${fr.map(x=>aPct(x)).join('·')}</small>`:''}</td><td class="r ahi" title="원래 기준(골인 전 HP 0 전부 10% 이하): ${aLineTxt(xs,old)}">${aLineTxt(xs,line)}${old!=line?`<small> (전부 ${aLineTxt(xs,old)})</small>`:''}</td>${xs.map(x=>`<td class="r${x==line?' ahi':''}" title="골인 전 HP 0 전부 ${aPct(x.e)} · 골 앞 ${A_LATE}m 안 ${aPctN(x.e50)} · 바닥 위치 평균 ${aAt(x.at)}" style="color:${x.e2>.5?'#c21f1f':x.e2>.1?'#b86e00':'#2f8f46'}">${aPct(x.e2)}</td>`).join('')}</tr>`)}
 $('aStaT').innerHTML=rows.join('');$('aStaNote').textContent=`${r.n}판씩, 상대는 인기 편성. 칸은 골 앞 ${A_LATE}m 전에 HP 0 이 된 비율(마우스를 올리면 골인 전 전부·골 앞 ${A_LATE}m 안·바닥 위치 평균). 회복 스킬: ${r.H.map(s=>D.skills[s][0]).join(', ')||'쓸 수 있는 금색 회복 없음'} (1개 = 앞의 것, 2개 = 둘 다). 기준선 = 그 값부터 위로 모두 10% 이하인 가장 낮은 스태미나(괄호 = 골 앞에서 0 이 된 판까지 센 원래 기준). 골 앞 ${A_LATE}m 안의 바닥은 스퍼트를 HP 에 딱 맞춰 쓰다 생기는 것이라 시간 손해가 작아 기준에서 뺐습니다.`}
const aLine=(xs,k)=>xs.find((x,i)=>xs.slice(i).every(y=>y[k]<=.1)),aLineTxt=(xs,l)=>l?(l==xs[0]?'≤':'')+l.v:'1500 넘음';

// ── 5. 코스 스킬 순위 ── 마신표와 같은 값
async function anSkills(st){const no=aCant();if(no)return no;if(!await aMeasure(st))return null;drawAnSkills()}
// ── 5-2. 스킬 묶음: 개수 상한 없이 하나씩 더해 가며(지금 묶음 위에 각 후보를 더한 마신을 같은 시드로 비교) 가장 좋은 것을 고른다 ──
// 후보 = 위 스킬 순위 상위 30개 + 발동 수·가진 스킬 수·패시브 수에 걸린 스킬(혼자서는 0이라 순위에선 밀림). 같은 계열(금색/흰색)은 하나만.
const A_CNT={all:'전체',start:'초반',middle:'중반',end_after:'종반',later_half:'후반',heal:'회복',all_team:'팀 전체',param_skill:'능력 스킬'};
function aCntOf(s){const g=D.sk2?.[s]?.[3]||[],c=g.map(x=>x[2]||'').join('@'),m=[...c.matchAll(/activate_count_(\w+?)(>=|==)(\d+)/g)].map(x=>(A_CNT[x[1]]||x[1])+' 스킬 '+x[3]+'개'+(x[2]=='=='?'(정확히)':' 이상'));if(m.length)return[...new Set(m)].join(' / ');if([210261,210262,210271,210272,210281,210282].includes(s))return'가진 스킬 수만큼(최대 20개) 효과 증가';if(s==100981)return'패시브 스킬 3개부터 효과(5개 ×2, 6개 ×3)';return''}
async function aEvalOn(run,riv,cand,n,top,seed,tag){const x0=aX,cid=L.course.id,race=enc({...raceOf(),shuffle:true,horses:field([run,...riv])}),W=workerCount(),acc=new Map(cand.map(s=>[s,{n:0,s:0,s2:0,f:0,g:[]}])),drop=new Set,useTop=!!X.eval_drop&&cand.length>top,R=useTop?50:n;let done=0,tot=0;
 for(let o0=0;o0<n;o0+=R){const o1=Math.min(n,o0+R),keep=cand.filter(s=>!drop.has(s)),m=o1-o0,cs=[5,10,25,50].reverse().find(x=>m/x>=3*W)||5,T=[];for(let o=o0;o<o1;o+=cs){const cnt=Math.min(cs,o1-o);T.push({race,seed:seed+o,count:cnt,ev:enc({horse:0,skills:keep.map(s=>[s,1]),seed:seed+o,min:cnt,max:cnt,se:0,...(useTop?{gains:true}:{})})})}tot+=T.length;
  await runJobs(T,cid,{name:'코스 분석',live:()=>x0&&aX===x0,done:(at,r)=>{for(const x of r){const a=acc.get(x.id);if(!a)continue;a.n+=x.n;a.s+=x.sum;a.s2+=x.sum2;a.f+=x.fired*x.n;if(x.gains)a.g.push([at.seed,x.gains])}$('aMsg').textContent=tag+` ${Math.round((o0+(o1-o0)*(++done/tot))/n*100)}%`}});
  if(!x0||aX!==x0)return null;done=0;tot=0;
  if(useTop&&o1<n){const g=cand.map(s=>acc.get(s).g.sort((a,b)=>a[0]-b[0]).flatMap(x=>x[1])),q=X.eval_drop(...put(enc({gains:g,dropped:cand.map(s=>drop.has(s)),top,z:2}))),d=JSON.parse(new TextDecoder().decode(new Uint8Array(X.memory.buffer,q,X.out_len()).slice()));if(Array.isArray(d))cand.forEach((s,k)=>d[k]&&drop.add(s))}}
 return cand.map(s=>{const a=acc.get(s),se=a.n>1?Math.sqrt(Math.max(0,(a.s2-a.s*a.s/a.n)/(a.n-1))/a.n):0;return{id:s,m:a.n?a.s/a.n:0,se,f:a.n?a.f/a.n:0,n:a.n,drop:drop.has(s)}})}
async function anBundle(st){const no=aCant();if(no)return no;const x0=aX,sk=await aMeasure(st);if(!sk||aX!==x0)return null;drawAnSkills();const n=+$('aN').value,max=+$('aBdMax').value,riv=aRiv(),c=COURSE[L.course.id],base=aHorse(st);
 const okC=s=>{const v=D.skills[s];return v&&v[4]&&String(s)[0]!='9'&&(v[3]==1||v[3]==2)&&s!=OON&&!limits(s)&&engKnows(s)&&fits(s,c,st)&&!never(s,{...base,strategy:st})};
 const cnt=Object.keys(D.skills).map(Number).filter(s=>aCntOf(s)&&okC(s)),pool0=[...new Set([...sk.map(r=>r.id).filter(okC).slice(0,30),...cnt])];
 const grp=s=>D.skills[s][5]||s,pick=[],steps=[],trace=new Map(cnt.map(s=>[s,[]]));let tot=0;
 for(let k=0;k<max;k++){const cand=pool0.filter(s=>!pick.includes(s)&&!pick.some(p=>grp(p)==grp(s)));if(!cand.length)break;
  const rows=await aEvalOn({...base,skills:[...pick]},riv,cand,n,3,23000+k*1000,`5-2. 스킬 묶음(${STYLE[st]}) ${k+1}번째 고르는 중`);if(!rows)return null;
  for(const r of rows)if(trace.has(r.id))trace.get(r.id).push([k,r.m,r.f]);
  const b=rows.filter(r=>!r.drop).sort((a,b)=>b.m-a.m)[0];if(!b||b.m<=0)break;pick.push(b.id);tot+=b.m;steps.push({id:b.id,m:b.m,se:b.se,f:b.f,tot});aSave('bd'+st,{n,st,max,steps,cnt:[...trace].map(([s,t])=>[s,t]),done:false});drawAnBundle()}
 aSave('bd'+st,{n,st,max,steps,cnt:[...trace].map(([s,t])=>[s,t]),done:true});drawAnBundle()}
function drawAnBundle(){const st=+$('aSkSt').value,r=aR['bd'+st],cv=$('aBdC');if(!r){$('aBd').innerHTML=`<tr><td colspan="6" class="why">계산을 누르면 나옵니다(스킬 순위가 없으면 먼저 계산).</td></tr>`;$('aBdCnt').innerHTML='';ctx(cv);return}
 const[g,w,h]=ctx(cv),S=r.steps,N=Math.max(5,S.length),top=Math.max(1,...S.map(x=>x.tot)),X1=i=>40+i/N*(w-56),Y1=v=>10+(1-v/top)*(h-34);g.strokeStyle='#e4e9e1';g.fillStyle='#637060';g.textAlign='right';for(let v=0;v<=top;v+=Math.max(1,Math.round(top/5))){g.beginPath();g.moveTo(40,Y1(v));g.lineTo(w-10,Y1(v));g.stroke();g.fillText(v+'',34,Y1(v)+4)}
 g.textAlign='center';for(let i=0;i<=N;i++)g.fillText(i+'',X1(i),h-8);g.beginPath();g.moveTo(X1(0),Y1(0));S.forEach((x,i)=>g.lineTo(X1(i+1),Y1(x.tot)));g.strokeStyle='#2f8f46';g.lineWidth=2;g.stroke();g.lineWidth=1;g.fillStyle='#2f8f46';S.forEach((x,i)=>{g.beginPath();g.arc(X1(i+1),Y1(x.tot),3,0,7);g.fill()});
 $('aBd').innerHTML=S.map((x,i)=>{const cn=aCntOf(x.id);return`<tr><td>${i+1}</td><td>${D.skills[x.id][0]}${cn?` <small class="why">(${cn})</small>`:''}</td><td class="r">+${x.m.toFixed(2)}<small> ±${(2*x.se).toFixed(2)}</small></td><td class="r"><b>${x.tot.toFixed(2)}</b></td><td class="r">${aPct(x.f)}</td></tr>`}).join('')+(r.done?`<tr><td colspan="5" class="why">${S.length<r.max?'더 달아도 빨라지지 않아 멈췄습니다.':'최대 개수까지 골랐습니다.'}</td></tr>`:'<tr><td colspan="5" class="why">계산 중…</td></tr>');
 // 개수 조건 스킬: 묶음이 k개일 때 그 스킬을 더하면 얼마나 빨라지는지
 const C=r.cnt.filter(([s,t])=>t.length);$('aBdCnt').innerHTML=C.length?`<tr><th>개수 조건 스킬</th><th>조건</th><th class="r">묶음 개수별 더한 마신 (발동률)</th><th>처음 0.3마신 넘는 개수</th></tr>`+C.map(([s,t])=>{const k=t.find(x=>x[1]>=0.3);return`<tr><td>${D.skills[s][0]}</td><td><small>${aCntOf(s)}</small></td><td class="r"><small>${t.map(([k,m,f])=>`${k}개 ${m.toFixed(2)}(${Math.round(f*100)}%)`).join(' · ')}</small></td><td>${k?k[0]+'개 위':'—'}</td></tr>`}).join(''):'<tr><td class="why">이 코스·각질에 맞는 개수 조건 스킬(한국 출시)이 없습니다.</td></tr>';
 $('aBdNote').textContent=`${STYLE[r.st]}, ${r.n}판씩. 빈 말에서 시작해 '지금 묶음 + 후보 하나'를 같은 시드로 달려 가장 빨라지는 것을 하나씩 더합니다. 후보 = 스킬 순위 상위 30개 + 발동 수·가진 스킬 수·패시브 수 조건 스킬. 누적은 스킬 없는 말보다 빠른 마신. 같은 계열(금색·흰색)은 하나만.`}
function drawAnSkills(){const st=+$('aSkSt').value,r=aSkRows(st);$('aSkAdd').disabled=!r;$('aSkNote').textContent=aSkBasis()+(st==5?' 대도주는 도주로 잰 값이에요.':'')+' 고유기와 진화 스킬은 마신표에 있어요.';if(!r){$('aSk').innerHTML=`<tr><td colspan="6" class="why">계산을 누르면 나옵니다.</td></tr>`;return}
 $('aSk').innerHTML=r.slice(0,80).map((x,i)=>{const v=D.skills[x.id];return`<tr><td>${i+1}</td><td title="${(v[1]||'').replace(/"/g,'')}">${D.icons[v[2]]?`<img src="${D.icons[v[2]]}" alt="" style="width:18px;vertical-align:middle"> `:''}${v[0]}</td><td><small>${v[3]==2?'금색':'일반'}</small></td><td class="r">${aMa([x.m,x.e/2])}</td><td class="r">${aPct(x.f)}</td><td class="r">${x.n}</td></tr>`}).join('')+(r.length>80?`<tr><td colspan="6" class="why">외 ${r.length-80}개</td></tr>`:'')}

// ── 6. 게이트 영향: 셔플 없이 입력 순서 = 게이트 순서. 안쪽 1·2번, 가운데 2개, 바깥 마지막 2개 ──
async function anGates(){const n=+$('aN').value,riv=aRiv(),N=riv.length+1,G=[[1,2],[Math.floor(N/2),Math.floor(N/2)+1],[N-1,N]],LS=[],key=[];for(const st of A_ST)G.forEach((gs,gi)=>gs.forEach(g=>{const a=[...riv];a.splice(g-1,0,aHorse(st));LS.push(a);key.push([st,gi,g-1])}));
 const out=await aBatch(LS,n,'6. 게이트 영향',{seed:15000,shuffle:false});if(!out)return null;
 const R=A_ST.map(st=>[0,1,2].map(gi=>{const ks=key.map((x,k)=>[x,k]).filter(([x])=>x[0]==st&&x[1]==gi),s=ks.map(([x,k])=>aSum(out[k],x[2]));return{win:s.reduce((a,x)=>a+x.win,0)/s.length,rk:s.reduce((a,x)=>a+x.rk,0)/s.length,ks}}));
 // 안쪽 − 바깥: 같은 시드 짝(안쪽 2개 평균 vs 바깥 2개 평균)
 const io=A_ST.map((st,i)=>{const I=R[i][0].ks,O=R[i][2].ks,nb=out[I[0][1]].length,d=[];for(let b=0;b<nb;b++){const t=ks=>ks.reduce((a,[x,k])=>a+out[k][b][x[2]].raw/out[k][b][x[2]].c,0)/ks.length;d.push((t(O)-t(I))*MA)}const m=d.reduce((a,b)=>a+b,0)/d.length,se=d.length>1?Math.sqrt(d.reduce((a,v)=>a+(v-m)**2,0)/(d.length-1)/d.length):0;return[m,se]});
 aSave('gate',{n,N,G,R:R.map(x=>x.map(y=>({win:y.win,rk:y.rk}))),io});drawAnGates()}
function drawAnGates(){const r=aR.gate;if(!r){$('aGate').innerHTML='<tr><td colspan="8" class="why">계산을 누르면 나옵니다.</td></tr>';return}
 $('aGate').innerHTML=A_ST.map((st,i)=>`<tr><td>${STYLE[st]}</td>${r.R[i].map(x=>`<td class="r">${aPct(x.win)}</td>`).join('')}${r.R[i].map(x=>`<td class="r">${x.rk.toFixed(2)}</td>`).join('')}<td class="r">${aMa(r.io[i])}</td></tr>`).join('');
 $('aGateNote').textContent=`${r.n}판씩, ${r.N}마리. 안쪽 = ${r.G[0].join('·')}번, 가운데 = ${r.G[1].join('·')}번, 바깥 = ${r.G[2].join('·')}번 게이트(각 게이트 결과의 평균). 상대 게이트는 섞지 않고 고정입니다. 마지막 칸은 안쪽이 바깥보다 빠른 마신(±는 95% 오차).`}

// ── 맨 위 요약 ──
function drawAnSummary(){const t=[],c=COURSE[L.course.id],f=aShape?.f;
 if(f)t.push(`${courseName(c)}: 코너 ${f.cs.length}개, 첫 코너까지 ${Math.round(f.cs[0]?.a??f.len)}m, 최종 직선 ${Math.round(f.fin?f.fin.b-f.fin.a:f.lastC?f.len-f.lastC.b:f.len)}m${f.sl.some(s=>s.p>0&&s.a>=f.ph[2][0])?', 종반에 오르막이 있습니다':''}.`);
 const s=aR.st;if(s){const k=A_ST.indexOf(s.best),x=s.fld?.[k]||s.same[k];t.push(`가장 강한 각질은 ${STYLE[s.best]}(${s.fld?'인기 편성 안에서':'표준 말끼리'} 1착 ${aPct(x.win)}, 평균 ${x.rk.toFixed(2)}착).`)}
 const st=aR.stat;if(st&&s){const k=A_ST.indexOf(s.best),g=st.g[k],o=[0,1,2,3,4].sort((a,b)=>g[b][0]-g[a][0]),N=['스피드','스태미나','파워','근성','지능'];t.push(`${aJo(STYLE[s.best],'은','는')} +100 기준 ${N[o[0]]}(${g[o[0]][0].toFixed(2)}마신) > ${N[o[1]]}(${g[o[1]][0].toFixed(2)}) > ${N[o[2]]}(${g[o[2]][0].toFixed(2)}) 순으로 효과가 큽니다.`)}
 const sa=aR.sta;if(sa&&s){const xs=h=>sa.R.filter(x=>x.st==s.best&&x.h==h),line=h=>{const a=xs(h),x=aLine(a,'e2');return x?aLineTxt(a,x):null};t.push(`골 앞 ${A_LATE}m 전 HP 바닥 10% 이하 스태미나: 회복 0개 ${line(0)??'1500 넘음'}${sa.H.length?`, 1개 ${line(1)??'1500 넘음'}`:''}${sa.H.length>1?`, 2개 ${line(2)??'1500 넘음'}`:''}.`)}
 const sk=s&&aSkRows(s.best);if(sk?.length)t.push(`${STYLE[s.best]} 상위 스킬: ${sk.slice(0,3).map(x=>`${D.skills[x.id][0]} ${x.m.toFixed(2)}`).join(', ')}마신.`);
 const mx=aR.mix;if(mx&&mx.R){const bs=[...new Set(mx.R.map(x=>x.best))];const cnt=bs.map(b=>[b,mx.R.filter(x=>x.best==b).length]).sort((p,q)=>q[1]-p[1]),main=cnt[0][0],ex=mx.R.filter(x=>x.best!=main);t.push(ex.length?`상대 대도주·도주 0~2명 9가지 중 ${cnt[0][1]}가지에서 ${aJo(STYLE[main],'이','가')} 가장 강하고, ${ex.map(x=>`대도주 ${x.k}·도주 ${x.m}명`).join(', ')}일 때는 ${[...new Set(ex.map(x=>STYLE[x.best]))].join('·')}입니다.`:`상대 대도주·도주 수(0~2명)와 상관없이 ${aJo(STYLE[main],'이','가')} 가장 강합니다.`)}
 const g=aR.gate;if(g&&s){const k=A_ST.indexOf(s.best),io=g.io[k];t.push(Math.abs(io[0])<=2*io[1]?`${aJo(STYLE[s.best],'은','는')} 게이트 차이가 오차 안입니다.`:`${aJo(STYLE[s.best],'은','는')} ${io[0]>0?'안쪽':'바깥'} 게이트가 ${Math.abs(io[0]).toFixed(2)}마신 유리합니다.`)}
 $('aSum').textContent=t.join(' ')}
