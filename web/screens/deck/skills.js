// ── 덱으로 더미 만들기 ──
const SUP=Object.fromEntries(D.sup.map(s=>[s[0],s])),TYPE={speed:'스피드',stamina:'스태미나',power:'파워',guts:'근성',intelligence:'지능',friend:'친구',group:'그룹'},RAR=['','R','SR','SSR'];
let K={card:null,st:2,sup:[0,0,0,0,0,0],par:[0,0,0,0,0,0],add:[],stats:[1800,1300,1500,1250,1450],sp:5000,hint:3,own:3,gh:0,ulv:4,mood:5,apt:null,ch:false,man:[],evo:{}},gain=new Map,kOn=new Set,kJob=0;
const OFF=[0,.1,.2,.3,.35,.4],costOf=s=>Math.ceil((D.cost[s]??(String(s)[0]=='9'?200:0))*(100-offOf(hintOf(s)[0]))/100),offOf=(h=K.hint)=>Math.round(OFF[h]*100)+(K.ch?10:0);
// 스킬마다 힌트 레벨과 그 근거. 얻는 곳이 여럿이면 가장 높은 레벨: 캐릭터 보유 = K.own, 카드 이벤트 금색 = 최소나 최대, 나머지 = K.hint
let hKey='',hMap=null;function hintOf(s){const k=[K.card,K.sup,K.par,K.add,K.hint,K.own,K.gh].join('|');if(k!=hKey){hKey=k;hMap=new Map;const put=(x,v)=>{const o=hMap.get(x);if(!o||v[0]>o[0])hMap.set(x,v)},low=x=>[x,...(D.low[x]||[])],any=x=>low(x).forEach(y=>put(y,[K.hint,'']));
 const sum=new Map;for(const i of K.sup)if(SUP[i]){for(const x of SUP[i][4])any(x);for(const x of SUP[i][5]){const g=D.gh[i]?.[x];if(g){const a=sum.get(x)||[0,0];sum.set(x,[a[0]+g[0],a[1]+g[1]]);(D.low[x]||[]).forEach(y=>put(y,[K.hint,'']))}else any(x)}}
 for(const[x,a]of sum)put(x,[Math.min(5,a[K.gh]),'이벤트',Math.min(5,a[0]),Math.min(5,a[1])]);K.add.forEach(any);if(K.card)for(const x of CARD[K.card][6])low(x).forEach(y=>put(y,[K.own,'보유']))}
 return hMap.get(s)||[K.hint,'']}
const hintText=s=>{const[h,w]=hintOf(BASE[s]||s);return`${w?w+' ':''}Lv${h}`},hintTip=s=>chain(s).map(x=>{const[h,w,a,b]=hintOf(x);return`${skillName(x)}: ${costOf(x)}Pt (${w?w+' ':''}힌트 Lv${h}${a!=null&&a!=b?`, 이벤트에 따라 Lv${a}~${b}`:''}, ${offOf(h)}% 할인)`}).join('\n');
const gidOf=s=>String(s)[0]=='9'?'g'+s:'n'+D.skills[BASE[s]||s][5];
// 진화: K.evo = {원본: 고른 진화 또는 0}. 고르지 않은 것은 조건과 코스를 보고 정한다
const evoList=()=>{const m=new Map;for(const[a,w]of[[D.evo[K.card],'캐릭터'],[D.evoS[scn()[0]],'시나리오']])for(const[n,o]of a||[])(m.get(o)||m.set(o,[]).get(o)).push([n,w]);return m};
const kindN=(S,c)=>S.filter(s=>(D.kind[s]||[]).includes(c[0]=='e_skill'?c[1]:{strat:'s',dist:'d',trn:'t'}[c[1]]+c[2])).length,needN=c=>c[0]=='a_skill'?c[3]:c[2];
const oneEach=m=>{const g=new Map;for(const s of m.keys())if(String(s)[0]!='9'&&useful(s))g.set(gidOf(s),s);return[...g.values()]};
// 조건 하나: true 만족, false 모자람, null 육성을 해 봐야 아는 것
function condOk(c,S){return!c?null:c[0]=='stat'?K.stats[c[1]-1]>=c[2]:c[0]=='cond_e'?K.ch||null:c[0]=='skill'?c[1]==OON?K.st==5:S.includes(c[1]):kindN(S,c)>=needN(c)}
function evoOk(n,S){const C=D.evoC[n]||[];if(!C.length)return null;let all=true;for(const g of C){const r=g.map(([c])=>condOk(c,S));if(r.includes(true))continue;if(r.includes(null))all=null;else return false}return all}
function evoPick(m,S=oneEach(m)){const out=new Map;for(const[o,L2]of evoList()){if(!m.has(o))continue;const u=K.evo[o];if(u!=null){if(L2.some(e=>e[0]==u))out.set(o,u);continue}const e=L2.find(e=>evoOk(e[0],S)&&(useful(e[0])||!useful(o)));if(e)out.set(o,e[0])}return out}
// 얻을 수 있는 스킬: 스킬 → 얻는 곳
function poolOf(){const m=poolRaw();for(const[o,n]of evoPick(m)){m.set(n,[`진화 ← ${D.skills[o][0]}`]);m.delete(o)}return m}
function poolRaw(){const m=new Map,c=COURSE[L.course.id],u=uniq(K.card),put=(s,w)=>{s=+s;if(!D.skills[s]||D.rate[s]<0||s==u||s==OON)return;m.set(s,[...new Set([...(m.get(s)||[]),w])])};if(!K.card)return m;
 for(const s of CARD[K.card][6])put(s,'육성 캐릭터');for(const i of K.sup)if(i){const x=SUP[i];for(const s of x[4])put(s,x[1]+' 힌트');for(const s of x[5])put(s,x[1]+' 이벤트')}
 K.par.forEach((p,i)=>{if(p){const g=inhOf(p);if(g&&g!=inhOf(K.card))put(g,(i<2?'부모 ':'조부모 ')+CARD[p][1])}});for(const s of K.add)put(s,'직접 넣음');
 // 같은 계열의 아래 단계(○, 일반)는 위 단계를 얻으면 함께 살 수 있다
 for(const[s,w]of[...m])for(const v of D.low[s]||[])if(!m.has(v)&&D.rate[v]>0)m.set(v,w.map(x=>x));return m}
const useful=s=>!limits(s)&&fits(s,COURSE[L.course.id],K.st);
// ── 계승기의 주인을 인자 칸에 ── 번호는 K.par 의 자리
const PARN=['인자 A 부모','인자 B 부모','인자 A 조부모 1','인자 A 조부모 2','인자 B 조부모 1','인자 B 조부모 2'];let inhM=null;const inhCard=s=>(inhM??=new Map(D.cards.filter(c=>c[5]).map(c=>[+inhOf(c[0]),c[0]]))).get(+s);
// 이 의상이 그 칸에 들어갈 수 없는 까닭(없으면 ''). 게임처럼 부모는 육성 캐릭터와도 서로도 다른 캐릭터이고, 한 인자 안의 셋도 서로 다른 캐릭터다
function parWhy(i,c){const n=x=>x/100|0,p=K.par,f=i<2?[2+i*2,3+i*2]:i<4?[0,5-i]:[1,9-i];return i<2&&n(K.card)==n(c)?'육성 캐릭터와 같은 캐릭터':i<2&&n(p[1-i])==n(c)?'다른 쪽 부모와 같은 캐릭터':f.some(j=>n(p[j])==n(c))?'같은 인자 안에 같은 캐릭터':''}
const parFree=c=>PARN.findIndex((_,i)=>!K.par[i]&&!parWhy(i,c));
// i 번 칸에 넣는다. 원래 있던 의상의 계승기는 다른 데서 얻지 못하면 고른 스킬에서도 빠진다 → 빠진 계승기 (없으면 0)
function parPut(i,c){const old=K.par[i]||0,g=old&&+inhOf(old),s=+inhOf(c);K.par=PARN.map((_,k)=>k==i?c:K.par[k]||0);K.add=K.add.filter(x=>x!=s);return g&&!poolRaw().has(g)&&kOn.delete(g)?g:0}
// 고르면 실제로 드는 Pt: 금색은 일반까지, ◎는 ○까지 사야 한다. 진화는 원래 금색 값
function chain(s){if(BASE[s])return chain(BASE[s]);return[s,...(D.low[s]||[]).filter(v=>D.rate[v]>0)]}
const full=s=>chain(s).reduce((a,x)=>a+costOf(x),0);
const asK=(k,f)=>{const o=K;K={...K,par:[0,0],add:[],sup:[],evo:{},plg:undefined,...k};try{return f()}finally{K=o}};
try{const s=store.get('deck');K={...K,...s,own:Math.min(3,s.own??3),ulv:clamp(+s.ulv||4,1,6),mood:clamp(+s.mood||5,1,5),apt:/^[SA-G]{10}$/.test(s.apt)?s.apt:null,man:s.man||[],evo:s.evo||{},card:CARD[s.card]?s.card:null,sup:s.sup.map(x=>SUP[x]?x:0),par:s.par.map(x=>CARD[x]?x:0)};kOn=new Set((s.on||[]).map(Number).filter(x=>D.skills[x]));delete K.on}catch{}
