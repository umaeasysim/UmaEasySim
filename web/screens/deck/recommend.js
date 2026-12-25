// ── 덱 추천: 파이썬 '덱 최적화'를 옮긴 것 ──
// 세 방식으로 서포트 카드를 한 장씩 고른다. 같은 캐릭터 카드는 한 장만, 육성 캐릭터와 같은 캐릭터 카드는 뺀다
//  마신 기준: 이 코스에서 잰 스킬 효과(styleGain)를 가장 많이 보태는 카드부터 (더미 스킬 채우기의 bestDeck 과 같은 셈)
//  계획 스킬 덮기: 계획에 고른 스킬 중 캐릭터가 갖지 않은 것을 가장 많이 주는 카드부터 (파이썬 '최적 자유')
//  금색 먼저: 그 스킬 중 금색을 먼저 덮고 남는 칸은 나머지로 (파이썬 '레어→일반')
// 타입 구성을 고르면 그 장수대로 타입별로 고른다 (파이썬 타입 프리셋)
const REC_WAYS=[['ma','마신 기준'],['cov','계획 스킬 덮기'],['rare','금색 먼저']];
const REC_TC=[['','타입 상관없음'],['speed:2,power:1,guts:1,intelligence:1,group:1','스2 파1 근1 지1 그1'],['speed:2,power:1,guts:1,intelligence:1,friend:1','스2 파1 근1 지1 친1'],['speed:2,power:2,guts:1,intelligence:1','스2 파2 근1 지1'],['speed:2,power:2,intelligence:1,group:1','스2 파2 지1 그1'],['speed:3,power:1,intelligence:1,group:1','스3 파1 지1 그1'],['power:2,guts:2,intelligence:1,group:1','파2 근2 지1 그1'],['speed:1,power:1,guts:1,intelligence:1,friend:1,group:1','스1 파1 근1 지1 친1 그1']];
let recG=null,recJob=0;
const supSkills=s=>[...s[4],...s[5]].map(Number);
function recDeck(way,n,card,g,target,tc,sr){
 const val=s=>{const x=g?.get(+s);return x?Math.max(0,x[0]-x[1]*.5):0},grp=s=>String(s)[0]=='9'?'g'+s:'n'+D.skills[s]?.[5],got=new Map,take=L2=>L2.forEach(s=>got.set(grp(s),Math.max(got.get(grp(s))||0,val(s)))),more=L2=>{const t=new Map;for(const s of L2)t.set(grp(s),Math.max(t.get(grp(s))||0,val(s)));return[...t].reduce((a,[k,v])=>a+Math.max(0,v-(got.get(k)||0)),0)};
 const own=new Set([...CARD[card][6].map(Number),...(D.evo[card]||[]).map(e=>e[0])]),tg=new Set([...target].filter(s=>!own.has(s))),cov=new Set,gold=s=>D.skills[s]?.[3]==2;take(CARD[card][6]);const ma0=[...got.values()].reduce((a,b)=>a+b,0);
 const slots=tc?tc.split(',').flatMap(x=>{const[t,k]=x.split(':');return Array(+k).fill(t)}):Array(n).fill('');const pool=D.sup.filter(s=>s[3]==3||(sr&&s[3]==2)),sup=[],ch=new Set([CARD[card][1]]);
 const score=s=>{const sk=supSkills(s),nw=sk.filter(x=>tg.has(x)&&!cov.has(x)),m=more(sk);return way=='ma'?[m,nw.length]:way=='cov'?[nw.length,m]:[nw.filter(gold).length,nw.length,m]},better=(a,b)=>{for(let i=0;i<a.length;i++){if(a[i]>b[i]+1e-9)return true;if(a[i]<b[i]-1e-9)return false}return false};
 for(const t of slots.slice(0,n)){let b=null,bv=null;for(const s of pool)if(!ch.has(s[1])&&(!t||s[6]==t)){const v=score(s);if(!b||better(v,bv)){b=s;bv=v}}if(!b)continue;sup.push(b[0]);ch.add(b[1]);take(supSkills(b));supSkills(b).forEach(x=>tg.has(x)&&cov.add(x))}
 return{sup,cov:cov.size,need:tg.size,ownCov:[...target].filter(s=>own.has(s)).length,ma:[...got.values()].reduce((a,b)=>a+b,0)-ma0}}
function drawRec(){const n=K.sup.length||6,tc=$('rcTc').value,sr=$('rcSr').checked,tgt=new Set([...kOn].map(Number));
 $('rcBody').replaceChildren(...REC_WAYS.map(([w,name])=>{const d=recDeck(w,n,K.card,recG,tgt,tc,sr),tr=document.createElement('tr');
  tr.innerHTML=`<td><b>${name}</b></td><td class="rcs">${d.sup.map(i=>{const s=SUP[i];return`<span>${s[1]} <small>${TYPE[s[6]]||''} ${RAR[s[3]]}</small></span>`}).join('')}</td><td class="r">${tgt.size?`${d.cov+d.ownCov}/${tgt.size}<small> (캐릭터 ${d.ownCov})</small>`:'-'}</td><td class="r">${recG?'+'+(d.ma*MA).toFixed(2):'-'}</td><td><button>이 덱 쓰기</button></td>`;
  tr.querySelector('button').onclick=()=>{K.sup=Array.from({length:n},(_,i)=>d.sup[i]||0);kSave();drawDeck();$('dRec').close();say?.(`${name} 덱을 넣었습니다.`)};return tr}));
 $('rcNote').textContent=`${n}장. 계획 스킬 ${tgt.size}개${tgt.size?'':' (더미 제작 탭이나 마신표에서 스킬을 고르면 덮는 개수가 나옵니다)'}. 마신은 덱 카드가 주는 스킬을 모두 얻었다고 볼 때 캐릭터 보유 스킬 위에 보태는 효과의 합이라, 실제로 Pt 안에서 살 수 있는 양보다 큽니다.`}
async function recRun(){if(!K.card)return;if(busy){$('rcMsg').textContent='다른 스킬 효과 계산이 돌고 있어요. 그 계산이 끝나거나 멈춘 뒤에 눌러 주세요.';return}recOn=true;const me=++recJob,bar=p=>$('rcProg').firstChild.style.width=p*100+'%';$('rcGo').disabled=true;$('rcMsg').textContent='이 코스에서 스킬 효과를 재는 중입니다. 몇십 초 걸립니다.';
 try{const g=await styleGain(K.st,[planRunner({skills:[]})],bar);if(me!=recJob)return;if(!g){$('rcMsg').textContent='멈췄습니다.';return}recG=g;$('rcMsg').textContent='';drawRec()}finally{if(me==recJob){recOn=false;$('rcGo').disabled=false;bar(0)}}}
let recOn=false;const recStop=()=>{recJob++;if(recOn){kJob++;recOn=false;$('rcGo').disabled=false}};   // 덱 추천이 돌리던 것만 멈춘다
$('kRec').onclick=()=>{if(!K.card)return say?.('육성할 캐릭터를 먼저 고르세요.','bad');opts($('rcTc'),REC_TC);recG=null;$('rcMsg').textContent="'마신 기준'은 스킬 효과를 잰 뒤에 나옵니다. 계산을 누르세요.";drawRec();$('dRec').showModal()};
$('rcGo').onclick=recRun;$('rcTc').onchange=$('rcSr').onchange=drawRec;$('rcNo').onclick=()=>{recStop();$('dRec').close()};$('dRec').oncancel=recStop;
