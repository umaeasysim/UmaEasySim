// ── 코스 분석 7번: 디버프 말(역병) ── 이 파일의 이름은 모두 apg 로 시작한다. 계산 순서와 저장은 analyze.js 의 aqRun, aSave 를 쓴다
// 3마리 팀 셋이 달린다. 상대는 늘 같은 표준 말 6마리(도주1 선행2 선입2 추입1), 내 팀은 보고 있는 각질의 말 + 역병 또는 다른 에이스
// aR.qg = 각질과 상관없는 값: 스킬마다 상대가 늦어지는 거리, 추천 구성, 터지는 곳, 상대 스킬 수. aR['qr'+각질] = 팀 구성별 승률, 스태미나별 HP, 대책
// 계산 방식을 바꾸면 APG_V 를 올린다 (다른 항목의 저장 결과는 그대로 쓴다)
const APG_V=1,APG_FO=[1,2,3,2,3,4],APG_HP=/^지구력/,APG_MIN=.03,apgOk=k=>aR[k]?.v===APG_V;
const apgT=(h,t)=>({...h,team:t}),apgD=(sk,t)=>apgT(aHorse(3,{stats:[1200,1000,1000,1000,1500],skills:sk}),t);   // 역병 말: 선입, 달리는 힘은 약하다
// 이 칸의 에이스는 스태미나를 그 각질이 이 코스에서 쓰는 만큼(4번에서 잰 값) + 200 까지 채운다. 모자란 말을 세우면 지구력 역병이 실제보다 훨씬 세게 나온다
const apgSt=s=>{const v=[...aStd().stats],q=aR['qt'+s];v[1]=Math.min(2500,Math.max(v[1],q?(q.need||AQ_TA.at(-1))+200:0));return v},apgW=(s,o={})=>aqW(s,{stats:apgSt(s),...o});
const apgFoe=()=>APG_FO.map((s,i)=>apgT(apgW(s),i<3?2:3));
const apgGold=s=>[2,6].includes(D.skills[s]?.[3]),apgHit=s=>plgDeb(s).filter(([w,t])=>/감소$/.test(w)&&!/흥분한|막 회복한/.test(t));
const apgHpOnly=s=>apgHit(s).every(([w])=>APG_HP.test(w));
// 후보: nat = 이 코스에서 선입이 스스로 터뜨리는 것, off = 스스로는 못 터지고 골드 쉽 계승기로만 터지는 금색
function apgList(){const r={...blank(),strategy:3},c=COURSE[L.course.id],own=D.ban.filter(s=>D.skills[s]?.[4]&&String(s)[0]!='9'&&[1,2].includes(D.skills[s][3])&&engKnows(s)&&apgHit(s).length&&plgSrc(s).length),nat=own.filter(s=>fits(s,c,3)&&!never(s,r));
 return{nat,off:D.skills[PLG_INH]&&engKnows(PLG_INH)?own.filter(s=>!nat.includes(s)&&never(s,r)&&plgCan(s)&&!apgHpOnly(s)&&!limits(s)):[]}}
// 각질마다 하나씩 있는 흰색(주저·견제·긴장)은 넷을 한 번에 달아 재고, 상대 각질별로 나눠 읽는다
const apgSty=s=>{const m=apgHit(s).map(([,t])=>/^(도주|선행|선입|추입) 말 전체$/.exec(t)?.[1]);return m[0]&&m.every(x=>x==m[0])?STYLE.indexOf(m[0]):0},apgKind=s=>D.skills[s][0].replace(/^\S+ /,'');
const apgLate=(a,b,o=3)=>APG_FO.map((_,i)=>-aPair(a,o+i,b,o+i)[0]),apgAvg=a=>a.reduce((x,y)=>x+y,0)/a.length;
async function apgSkills(){if(L.course.nd)return;const n=4*+$('aN').value,{nat,off}=apgList(),st=aqBest()||3,G=[],grp={};
 for(const s of nat)if(apgSty(s)){const k=apgKind(s);(grp[k]??=(G.push({ids:[]}),G.at(-1))).ids.push(s)}else G.push({ids:[s]});for(const s of off)G.push({ids:[s],off:1});
 const team=(a,b=a)=>[apgT(apgW(st),1),apgD(a,1),apgD(b,1),...apgFoe()],sk=g=>g.off?[PLG_INH,...g.ids]:g.ids,o=await aBatch([team([]),...G.map(g=>team(sk(g)))],n,'역병 스킬마다 재는 중',{cs:25,seed:70000});if(!o)return null;
 // 두 마리가 단 값이라 절반이 한 마리의 값이다. f = 역병 말 하나의 발동률
 const v={},f={};G.forEach((g,j)=>{const l=apgLate(o[0],o[j+1]),a=aSum(o[j+1],1);for(const s of g.ids){const t=apgSty(s);v[s]=(t?l.reduce((p,x,i)=>p+(APG_FO[i]==t?x:0),0)/l.length:apgAvg(l))/2;f[s]=(a.sk.get(s)||0)/a.n}});
 // 추천: 계열마다 값이 가장 큰 것. 금색이 많으면 계승기가 엉뚱한 금색을 뽑으므로, 자연 금색은 계승기로 터뜨릴 금색의 값에 견줄 만할 때만 넣는다
 const top=off.filter(s=>v[s]>APG_MIN).sort((a,b)=>v[b]-v[a]).slice(0,2),fam=new Map;for(const s of[...nat].sort((a,b)=>v[b]-v[a]))if(v[s]>APG_MIN&&!(top[0]&&apgGold(s)&&v[s]<.3*v[top[0]])&&!fam.has(aqFam(s)))fam.set(aqFam(s),s);
 // 계승기로 터뜨릴 금색은 위 둘을 추천 구성에 넣어 보고 고른다: 이길 만한 상대가 늦어지는 쪽 (역병이 없을 때 1착률로 무게를 준다)
 const own=[...fam.values()],K=top.length?top.map(s=>[...own,PLG_INH,s]):[own],q=await aBatch([team(own),...K.flatMap(k=>[team(k),team(k,[])])],n,'역병 추천 구성 재는 중',{cs:25,seed:70000});if(!q)return null;
 const wt=APG_FO.map((_,i)=>aSum(o[0],3+i).win),sc=K.map((_,i)=>apgLate(o[0],q[1+2*i]).reduce((p,x,k)=>p+x*wt[k],0)),b0=sc[1]>sc[0]?1:0,d0=apgAvg(apgLate(o[0],q[0]))/2,wk=Object.fromEntries(top.map((s,i)=>[s,Math.max(0,apgAvg(apgLate(o[0],q[2+2*i]))-d0)])),to=top[b0]&&wk[top[b0]]>APG_MIN?top[b0]:0,kit=to?K[b0]:own,q2=to?q[1+2*b0]:q[0],l2=apgLate(o[0],q2),d2=apgAvg(l2),d1=to?apgAvg(apgLate(o[0],q[2+2*b0])):d0,hp=[];for(const s of[...nat].sort((a,b)=>D.skills[b][3]-D.skills[a][3]))if(apgHpOnly(s)&&!kit.includes(s)&&![...kit,...hp].some(x=>aqFam(x)==aqFam(s)))hp.push(s);
 // 터지는 곳
 const all=[...kit,...hp.filter(s=>!apgGold(s))],p=await aBatch([team(all)],200,'역병이 터지는 곳 재는 중',{cs:10,seed:71000,split:{grid:[0],h:1,sk:all}});if(!p)return null;const at={},m={};for(const x of p[0])for(const z of x[0].ska||[])for(const[s,d]of z)(m[s]??=[]).push(d);for(const s in m){const a=m[s].sort((x,y)=>x-y),k=z=>a[Math.min(a.length-1,z*a.length|0)];if(s!=PLG_INH)at[s]=[k(.05),k(.5),k(.95)]}
 // 상대가 한 판에 터뜨린 스킬 수: 역병이 없을 때 → 추천 구성 두 마리일 때 (각질별 평균), 가장 많이 바뀐 스킬
 const cnt=AQ.map(t=>{const ix=APG_FO.map((x,i)=>x==t?3+i:0).filter(Boolean),get=ch=>{const k={};for(const i of ix){const a=aSum(ch,i);for(const[s,c]of a.sk)k[s]=(k[s]||0)+c/a.n/ix.length}return k},a=get(o[0]),b=get(q2),sum=k=>Object.values(k).reduce((x,y)=>x+y,0),ch=Object.keys({...a,...b}).map(s=>[+s,a[s]||0,b[s]||0]).sort((x,y)=>Math.abs(y[2]-y[1])-Math.abs(x[2]-x[1]))[0];return[sum(a),sum(b),ch]});
 aSave('qg',{v:APG_V,n,nat,off,val:v,fire:f,kit,hp,to,wk,d1,d2,ds:AQ.map(t=>apgAvg(l2.filter((_,i)=>APG_FO[i]==t))),at,cnt})}
async function apgTeams(st){if(L.course.nd)return;const g=aR.qg,n=5*+$('aN').value,w=aR.q1.w,rk=[...AQ].sort((a,b)=>w[b-1].win-w[a-1].win),[o1,o2]=rk.filter(s=>s!=st),best=rk[0],A=(s,o)=>apgT(apgW(s,o),1),d=k=>apgD(k,1),K=g.kit,s0=apgSt(st),up=(i,x)=>s0.map((v,k)=>Math.min(2500,i<0||k==i?v+x:v));
 const C=[[st,0,0],[st,o1,0],[st,o1,o2],[o1,0,0]],mk=(c,o)=>c.map((s,i)=>s?A(s,i?{}:o):d(K)),bad=(k=K)=>[apgT(apgW(best),2),apgD(k,2),apgD(k,2),...APG_FO.slice(3).map(s=>apgT(apgW(s),3))],M=[['스태미나 +400',{stats:up(1,400)}],['파워 +200',{stats:up(2,200)}],['모든 능력치 +100',{stats:up(-1,100)}]];
 const F=[[A(st),d([]),d([])],[A(st),d(K),d([])]],o=await aBatch([...C.map(c=>[...mk(c),...apgFoe()]),...C.map(c=>[...mk(c),...bad()]),...F.map(x=>[...x,...apgFoe()]),...M.map(([,x])=>[...mk(C[2],x),...bad()])],n,`${STYLE[st]} 역병 팀 재는 중`,{cs:25,seed:72000});if(!o)return null;
 const tw=ch=>[0,1,2].reduce((p,i)=>p+aSum(ch,i).win,0),z=C.length,late=j=>apgAvg(apgLate(o[2*z],o[j])),need=aR['qt'+st]?.need||s0[1],SA=[-200,0,200,400,600].map(x=>clamp(need+x,300,2500)).filter((x,i,a)=>a.indexOf(x)==i),ns=+$('aN').value,HK=[...K,...g.hp];
 // 스태미나별: 상대 한 팀에 지구력 역병까지 단 말이 0, 1, 2마리
 const h=await aBatch(SA.flatMap(v=>[0,1,2].map(k=>[...mk(C[2],{stats:s0.map((x,i)=>i==1?v:x)}),apgT(apgW(best),2),apgD(k>0?HK:[],2),apgD(k>1?HK:[],2),...APG_FO.slice(3).map(s=>apgT(apgW(s),3))])),ns,`${STYLE[st]} 역병과 스태미나 재는 중`,{cs:25,seed:73000});if(!h)return null;
 aSave('qr'+st,{v:APG_V,n,ns,C,best,t0:C.map((_,i)=>tw(o[i])),t1:C.map((_,i)=>tw(o[z+i])),cv:[[0,aSum(o[2*z],0).win],[late(2*z+1),aSum(o[2*z+1],0).win],[late(0),aSum(o[0],0).win]],M:M.map(([t],i)=>[t,tw(o[2*z+2+i])]),SA,hp:SA.map((_,i)=>[0,1,2].map(k=>aSum(h[i*3+k],0).empty))})}

// ── 화면 ──
let apgOp=0,apgN=2,apgOn=null,apgFor='',apgAll=false;
const apgBar=(v,mx,c='')=>{const u=el('u',{className:c});u.style.width=clamp(v/mx,0,1)*100+'%';return el('i',{},u)},apgP=x=>x<.1&&x>0?(x*100).toFixed(1)+'%':Math.round(x*100)+'%';
const apgSeg=(id,a,cur,f)=>$(id).replaceChildren(...a.map(([v,t])=>{const e=el('button',{type:'button',textContent:t,className:v===cur?'on':''});e.setAttribute('aria-pressed',v===cur);e.onclick=()=>{f(v);drawApg();[...$(id).children].find(b=>b.textContent==t)?.focus()};return e}));
const apgQ=(t,a,b)=>`'${t}'`+aJo(t,a,b).slice(t.length),apgSrc=s=>{const a=[...new Set(plgSrc(s))];return a.slice(0,2).join(', ')+(a.length>2?` 외 ${a.length-2}곳`:'')};
const apgName=s=>D.skills[s][0]+(aR.qg.off.includes(s)?' + 골드 쉽 계승기':'');
// 고른 스킬로 상대가 늦어지는 거리: 스킬 값을 더하고, 실제로 잰 추천 구성에 맞춘다. 계승기로 터지는 금색은 다른 금색이 있으면 덜 터진다(w)
function apgSum(ids,k){const g=aR.qg,one=a=>a.reduce((p,s)=>p+(s==PLG_INH?0:g.off.includes(s)?a.some(x=>x!=s&&x!=PLG_INH&&apgGold(x))?g.wk[s]??g.val[s]*(g.to?g.wk[g.to]/g.val[g.to]:.7):g.val[s]:Math.max(0,g.val[s])),0),b=one(g.kit),m=k>1?g.d2:g.d1;return one(ids)*(b>.05?m/b:k)}
function apgWin(cv,x){const a=[...cv].sort((p,q)=>p[0]-q[0]);for(let i=1;i<a.length;i++)if(x<=a[i][0]||i==a.length-1){const[p,q]=[a[i-1],a[i]];return Math.min(1,q[0]-p[0]<.02?q[1]:p[1]+(q[1]-p[1])*(Math.min(x,q[0]*1.15)-p[0])/(q[0]-p[0]))}}
function drawApg(){const C=$('apg');C.hidden=!!L.course.nd;if(L.course.nd)return;const st=aqCurSt(),n=STYLE[st],g=apgOk('qg')?aR.qg:null,r=g&&apgOk('qr'+st)?aR['qr'+st]:null,wait=aX?'계산하고 있어요.':aCant()?'계산할 수 없어요.':'계산을 누르면 나와요.',set=(i,t)=>$(i).textContent=t;
 $('apgB').hidden=!g;set('apgW',g?'':wait);if(!g)return;const eff=g.d2>=.1;
 // 팀 비교
 $('apg1').hidden=!r;set('apg1W',r?'':wait);if(r){const W=apgOp?r.t1:r.t0,cn=c=>{const d=c.filter(x=>!x).length;return c.filter(Boolean).map(x=>STYLE[x]).join(' + ')+(d?` + 역병 ${d}마리`:'')},se=2*Math.sqrt(.5/r.n),ace=W[2],b=W[0]>=W[1]?0:1,near=Math.abs(W[0]-W[1])<se;
  apgSeg('apgOp',[[0,'상대에 역병이 없을 때'],[1,'상대 한 팀이 역병 2마리일 때']],apgOp,v=>apgOp=v);
  set('apgA1',W[b]-ace>se?`네. ${cn(r.C[b])} 팀은 ${apgP(W[b])}로, 에이스만 3마리인 팀(${apgP(ace)})보다 잘 이겨요.${near?' 역병은 1마리든 2마리든 비슷해요.':''}`:ace-W[b]>se?`아니요. 에이스만 3마리인 팀이 ${apgP(ace)}로 더 잘 이겨요.`:`큰 차이가 없어요. ${cn(r.C[b])} 팀은 ${apgP(W[b])}, 에이스만 3마리인 팀은 ${apgP(ace)}예요.`);
  const mx=Math.max(...r.t0,...r.t1);$('apgTm').replaceChildren(...r.C.map((c,i)=>[c,i]).sort((a,b)=>W[b[1]]-W[a[1]]).map(([c,i])=>el('div',{},el('span',{textContent:cn(c)}),apgBar(W[i],mx,c.includes(0)?'g':''),el('b',{textContent:apgP(W[i])}))));
  set('apgN1',`팀의 말 가운데 하나가 1착한 비율이에요. 세 팀이 달리므로 33%가 보통이에요. 기준 스킬을 단 표준 말로 구성마다 ${aqN(r.n)}판 달렸어요. ${(se*100).toFixed(0)}%포인트 안쪽 차이는 비슷한 것으로 봐 주세요. 스태미나는 각질마다 이 코스에 필요한 만큼보다 200 넉넉하게 맞췄어요. 내 말로 비교하려면 출주 설정에서 팀을 나눠 돌려 보세요.`)}
 // 스킬 고르기
 const key=aKey();if(apgFor!=key){apgFor=key;apgOn=null;apgAll=false}const on=new Set(apgOn||g.kit.filter(s=>s!=PLG_INH)),val=s=>g.val[s],all=[...g.nat,...g.off].sort((a,b)=>val(b)-val(a)),big=all.filter(s=>val(s)>=APG_MIN),small=all.filter(s=>val(s)<APG_MIN),mx=Math.max(...all.map(val),.05);
 const bestOf=f=>{const m=new Map;for(const s of all)if(g.nat.includes(s)&&f(s)&&!m.has(aqFam(s)))m.set(aqFam(s),s);return[...m.values()]},PS=[['추천',g.kit.filter(s=>s!=PLG_INH)],['흰색 스킬만',bestOf(s=>!apgGold(s)&&val(s)>=APG_MIN)],['지구력만',bestOf(apgHpOnly)],['비우기',[]]],same=a=>a.length==on.size&&a.every(s=>on.has(s));
 apgSeg('apgPs',PS.map(([t])=>[t,t]),PS.find(p=>same(p[1]))?.[0],t=>apgOn=PS.find(p=>p[0]==t)[1]);
 set('apgA2',eff?`${apgQ(apgName(big[0]),'이','가')} 가장 커요. 한 마리가 달면 상대 모두가 평균 ${val(big[0]).toFixed(2)}마신 늦어져요.${g.to&&g.to!=big[0]&&g.off.includes(big[0])?` 다만 이길 만한 상대를 늦추는 데는 ${apgQ(D.skills[g.to][0],'이','가')} 나아서 추천에는 그쪽을 넣었어요.`:''}`:'이 코스에서는 역병 스킬의 효과가 거의 없어요.');
 const row=s=>{const v=D.skills[s],off=g.off.includes(s),i=el('input',{type:'checkbox',checked:on.has(s)});i.dataset.s=s;i.onchange=()=>{if(i.checked){for(const x of[...on])if(aqFam(x)==aqFam(s)||off&&g.off.includes(x))on.delete(x);on.add(s)}else on.delete(s);apgOn=[...on];drawApg();$('apgSk').querySelector(`[data-s="${s}"]`)?.focus()};
  return el('label',{className:(on.has(s)?'on ':'')+(apgHpOnly(s)?'apgH':''),title:v[1]},i,D.icons[v[2]]?el('img',{src:D.icons[v[2]],alt:''}):el('span'),el('span',{},el('b',{textContent:apgName(s)}),el('small',{textContent:`${apgHit(s).map(([w,t])=>`${t} ${w}`).join(', ')} · 발동 ${aPct(g.fire[s])}`}),el('small',{textContent:'얻는 곳: '+apgSrc(s)})),el('span',{},val(s)<APG_MIN?'거의 0':val(s).toFixed(2)+'마신',apgBar(val(s),mx)))};
 $('apgSk').replaceChildren(...(apgAll?all:big).map(row));$('apgMore').hidden=!small.length;set('apgMore',apgAll?'효과가 거의 없는 스킬 숨기기':`효과가 거의 없는 스킬 ${small.length}개도 보기`);$('apgMore').onclick=()=>{apgAll=!apgAll;drawApg()};
 apgSeg('apgNn',[[1,'역병 1마리'],[2,'역병 2마리']],apgN,v=>apgN=v);const x=apgSum([...on],apgN);set('apgLg',(x<.05?'거의 0':x.toFixed(1)+'마신'));set('apgWn',r?apgP(apgWin(r.cv,x)):'–');set('apgW0',r?`역병이 없으면 ${apgP(r.cv[0][1])}`:'');set('apgWt',`내 ${aJo(n,'이','가')} 이기는 비율`);
 const of=[...on].find(s=>g.off.includes(s)),gold=[...on].filter(s=>s!=of&&apgGold(s));set('apgTip',of?gold.length?`계승기는 안 터진 금색 가운데 하나를 뽑아요. 다른 금색이 있으면 ${apgQ(D.skills[of][0],'이','가')} 덜 터져요.`+(g.wk[of]<g.val[of]?` 혼자일 때 ${g.val[of].toFixed(2)}마신, 같이 달면 ${g.wk[of].toFixed(2)}마신이에요.`:'')+' 디버프가 아닌 금색은 달지 마세요.':'금색이 하나라서 계승기가 거의 항상 이 스킬을 뽑아요. 다른 금색은 달지 마세요.':on.size&&[...on].every(apgHpOnly)&&x<.1?'이 코스는 HP가 남아서 지구력만 깎아서는 효과가 거의 없어요.':'');
 set('apgN2',`달리는 힘이 약한 선입 두 마리에 스킬을 하나씩 달아 ${aqN(g.n)}판씩 잰 값이에요. 고른 조합의 값은 스킬 값을 더해 어림했어요. ±0.03마신쯤은 흔들려요.`);
 // 터지는 곳
 const f=aShape?.f,len=COURSE[L.course.id][2],ph=f?.ph||[[0,len/6],[len/6,len*2/3],[len*2/3,len*5/6],[len*5/6,len]],pc=v=>v/len*100+'%',box=(c,a,b,t,y)=>{const e=el('div',{className:c,textContent:t,title:`${t} ${aqN(a)}~${aqN(b)}m`});e.style.left=pc(a);e.style.width=pc(Math.max(b-a,len*.004));if(y!=null)e.style.top=y+'px';return e};
 const P=Object.entries(g.at).map(([s,a])=>[+s,a]).filter(([s])=>D.skills[s]),mg=new Map;for(const[s,a]of P){const k=apgSty(s)?apgKind(s):s,e=mg.get(k)||mg.set(k,{t:apgSty(s)?apgKind(s)+' (각질별)':D.skills[s][0]+(g.off.includes(s)?' (계승기)':''),a:[1e9,0,0],hp:apgHpOnly(s)}).get(k);e.a[0]=Math.min(e.a[0],a[0]);e.a[2]=Math.max(e.a[2],a[2]);e.a[1]=(e.a[1]*(e.c||0)+a[1])/((e.c||0)+1);e.c=(e.c||0)+1}
 const R=[...mg.values()].sort((a,b)=>a.hp-b.hp||a.a[0]-b.a[0]),sp=P.filter(([s])=>!apgHpOnly(s));$('apgCo').hidden=!R.length;$('apgCo').style.height=30+R.length*30+'px';
 set('apgA3',sp.length?`속도를 깎는 역병은 주로 ${aqN(Math.min(...sp.map(x=>x[1][0])))}m부터 ${aqN(Math.max(...sp.map(x=>x[1][2])))}m 사이에 터져요.`:'속도를 깎는 역병이 없어요.');
 $('apgCo').replaceChildren(...ph.map(([a,b],i)=>box('p',a,b,['초반','중반','종반','마지막'][i])),...R.flatMap((e,i)=>{const y=32+i*30,b=box(e.hp?'z apgH':'z',e.a[0],e.a[2],'',y),t=el('span',{className:'nm',textContent:e.t}),mid=(e.a[0]+e.a[2])/2/len;t.style.top=y+'px';if(e.a[0]>len*.35)t.style.right=100-e.a[0]/len*100+'%';else t.style.left=pc(e.a[2]);b.title=`${e.t} ${aqN(e.a[0])}~${aqN(e.a[2])}m`;return[b,t]}));
 // 상대 스킬 수
 const q=g.cnt,tot=k=>q.reduce((p,x)=>p+x[k],0)/q.length,dv=tot(1)/tot(0)-1;set('apgA4',Math.abs(dv)<.03?'아니요. 한 판에 터지는 스킬 수가 거의 그대로예요. 역병은 스킬을 막는 게 아니라 속도나 HP를 깎아서 이겨요.':dv<0?`조금 줄어요. 한 판에 터지는 스킬 수가 ${Math.round(-dv*100)}% 적어져요.`:'아니요. 오히려 조금 더 터져요.');
 $('apgFx').replaceChildren(...q.map(([a,b,c],i)=>el('div',{},el('span',{textContent:STYLE[AQ[i]]}),el('b',{textContent:`${a.toFixed(1)} → ${b.toFixed(1)}개`}),el('small',{textContent:c&&Math.abs(c[2]-c[1])>=.04?`가장 바뀐 스킬: ${skillName(c[0])} ${apgP(c[1])} → ${apgP(c[2])}`:'크게 바뀐 스킬 없음'}))));
 // 버티기
 $('apg5').hidden=!r;set('apg5W',r?'':wait);if(r){const i=r.SA.findIndex((_,j)=>r.hp.slice(j).every(x=>x[2]<=.03)),j=r.SA.findIndex((_,k)=>r.hp.slice(k).every(x=>x[0]<=.03));
  set('apgA5',(i<0?`지구력 역병 2마리까지 맞으면 스태미나 ${aqN(r.SA.at(-1))}으로도 HP가 바닥날 수 있어요. 회복 스킬이 필요해요.`:i==j?`스태미나 ${aqN(r.SA[i])}이면 역병 2마리를 맞아도 HP는 충분해요.`:`역병 2마리를 맞을 때는 스태미나 ${aqN(r.SA[i])}이 안전해요.`)+(eff?' 속도를 깎는 역병은 스태미나로 막지 못해요.':''));
  $('apgHp').replaceChildren(...r.SA.map((v,k)=>el('tr',{},el('th',{textContent:aqN(v)}),...r.hp[k].map(x=>{const e=el('td',{textContent:apgP(x)});e.style.background=x<=.03?'var(--accbg)':`rgba(205,86,50,${.12+x*.45})`;return e}))));
  const cs=[['대책 없음',r.t1[2]],...r.M,['우리도 역병 1마리',r.t1[1]],['우리도 역병 2마리',r.t1[0]]],m2=Math.max(...cs.map(x=>x[1])),se=2*Math.sqrt(.5/r.n);$('apgCn').replaceChildren(...cs.map(([t,w],k)=>el('div',{},el('span',{textContent:t}),apgBar(w,m2,k&&w-cs[0][1]>se?'g':''),el('b',{textContent:apgP(w)}))));
  set('apgN5',`왼쪽은 지구력 역병까지 단 상대를 만나 골 전에 HP가 바닥난 판의 비율이에요 (${aqN(r.ns)}판씩). 오른쪽은 상대 한 팀에 역병이 2마리 있을 때 우리 팀이 이긴 비율이에요. 능력치는 ${n}만 올렸어요. 초록은 뚜렷하게 오른 것이에요.`)}
 // 되찾는 스킬(접혀 있다): 스킬 값은 역병이 있어도 없어도 거의 같아서, 6번과 같은 마신표 값을 그대로 쓴다
 const k=aSkRows(st),dl=g.ds[AQ.indexOf(st)],fam=new Set(aqKit(st).map(aqFam)),B=(k||[]).filter(x=>[1,2].includes(D.skills[x.id]?.[3])&&!fam.has(aqFam(x.id))&&plgSrc(x.id).length&&x.m>0).sort((a,b)=>b.m-a.m).filter(x=>!fam.has(aqFam(x.id))&&fam.add(aqFam(x.id))).slice(0,8),mb=B[0]?.m||1;
 set('apgA6',`상대 역병 2마리를 맞으면 ${aJo(n,'은','는')} 평균 ${dl.toFixed(1)}마신 늦어져요. 아래는 스킬 하나를 더했을 때 되찾는 거리예요.`);
 $('apgBk').replaceChildren(...B.map(x=>{const v=D.skills[x.id];return el('div',{title:v[1]},D.icons[v[2]]?el('img',{src:D.icons[v[2]],alt:''}):el('span'),el('span',{},v[0],el('small',{textContent:apgSrc(x.id)})),apgBar(x.m,mb,'g'),el('span',{textContent:x.m.toFixed(2)+'마신'}))}))}
