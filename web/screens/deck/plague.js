// ── 역병 도우미 ── 골드 쉽 [RUN! 럼블! 런처!!]의 고유기(본인 110071, 계승 910071)는 레이스 후반에 가진 금색·진화 스킬 중 아직 안 터진 것을 조건을 무시하고 터뜨린다(계승 1개, 본인 2개)
// 그래서 코스·각질에 안 맞는 디버프 금색도 쓸 수 있다. 우리 엔진(효과 37)에서만 된다. 이 파일의 이름은 모두 plg 로 시작한다
// K.plg = 역병으로 고른 스킬(디버프와 계승기). '스킬 효과 계산'이 이 스킬들을 빼지 않는다(kChoose). 비면 undefined 로 두어 예전 저장과 모양이 같다
const PLG_CARD=100702,PLG_OWN=110071,PLG_INH=910071,PLG_N=400,plgDb=mkIdb('umaPlague'),plgMem=new Map;
let plgOn=null,plgMsg='';   // plgOn = 도는 계산 {key, p, t}
// 골드 쉽 고유기가 터뜨릴 수 있는 스킬: 금색·진화 중 패시브와 출발 때 스킬이 아닌 것 (엔진의 후보 규칙과 같다)
const plgStat=e=>e[0]>=1&&e[0]<=5||e[0]==32,plgGate=e=>plgStat(e)||[10,14,29].includes(e[0]),plgCanM=new Map;
function plgCan(s){if(![2,6].includes(D.skills[s]?.[3]))return false;let v=plgCanM.get(s);if(v==null){const g=mSkills()[s]?.g||[];v=g.length>0&&!g.every(x=>x.e.every(plgStat))&&!g.every(x=>x.e.some(plgGate))&&!(/is_activate_other_skill_detail/.test(JSON.stringify(g))&&g.some(x=>x.e.every(plgGate)));plgCanM.set(s,v)}return v}
const plgHas=a=>a.some(s=>s==PLG_OWN||s==PLG_INH);
// 이 말의 이 스킬이 코스·각질에 안 맞아도 골드 쉽 고유기로 터질 수 있나
const plgHit=(s,r)=>plgHas(r.skills)&&plgCan(s)&&!banned(s)&&!limits(s)&&!!never(s,r);
const plgWhy=(s,r)=>plgHit(s,r)?'':never(s,r);   // 못 쓰는 까닭. 골드 쉽 고유기로 터질 수 있으면 못 쓰는 스킬로 세지 않는다
const plgMe=()=>({...blank(),card:K.card,strategy:K.st,mood:K.mood,skills:[uniq(K.card),...kOn]}),plgK=s=>kOn.has(s)&&plgHit(s,plgMe()),plgBy=()=>uniq(K.card)==PLG_OWN?'고유기로 터짐':'계승기로 터짐';
// ── 디버프 ── 상대에게 주는 나쁜 효과가 있으면 [[무엇을, 누구에게]], 없으면 []
const PLG_WHAT={21:'속도 감소',22:'속도 감소',27:'속도 감소',31:'가속 감소',48:'가속 감소',9:'지구력 감소',8:'시야 좁아짐',13:'흥분이 길어짐',29:'흥분하기 쉬워짐'};
function plgWho(t,n){const k=n>0&&n<18?` ${n}마리`:' 전체';return{4:'다른 말'+k,7:'앞의 말'+k,9:'앞의 말'+k,10:'뒤의 말'+k,18:`${STYLE[n]||'그 각질'} 말 전체`,19:'앞의 흥분한 말',20:'뒤의 흥분한 말',21:`흥분한 ${STYLE[n]||''} 말`,23:'막 회복한 말'}[t]||'다른 말'}
const plgDebM=new Map;function plgDeb(s){let v=plgDebM.get(s);if(!v){const m=new Map;for(const g of mSkills()[s]?.g||[])for(const e of g.e)if(e[2]!=1&&PLG_WHAT[e[0]]&&([13,29].includes(e[0])?e[1]>0:e[1]<0)){const w=PLG_WHAT[e[0]],a=m.get(w)||m.set(w,[]).get(w),t=plgWho(e[2],e[5]);if(!a.includes(t))a.push(t)}v=[...m].map(([w,a])=>[w,a.join(', ')]);plgDebM.set(s,v)}return v}
// 얻는 곳 (한국에 나온 서포트 카드와 캐릭터)
const plgSrcM=new Map;function plgSrc(s){let v=plgSrcM.get(s);if(!v){v=[...D.sup.filter(c=>c[4].includes(s)||c[5].includes(s)).map(c=>`${RAR[c[3]]} ${c[1]} 카드`),...D.cards.filter(c=>c[5]&&c[6].includes(s)).map(c=>`${c[1]} ${c[2]}`)];plgSrcM.set(s,v)}return v}
// 후보: 디버프 금색 + 이 캐릭터의 진화 중 원래 금색이 디버프가 아닌 것. lost = 얻는 곳이 자료에 없는 것
let plgGoldM=null;function plgList(){plgGoldM??=Object.keys(D.skills).map(Number).filter(s=>D.skills[s][3]==2&&D.skills[s][4]&&engKnows(s)&&plgCan(s)&&plgDeb(s).length);const ev=(D.evo[K.card]||[]).filter(([e,o])=>D.skills[e]&&engKnows(e)&&plgCan(e)&&plgDeb(e).length&&!plgGoldM.includes(+o)).map(x=>+x[0]);
 return{all:[...plgGoldM.filter(s=>plgSrc(s).length),...ev],lost:plgGoldM.filter(s=>!plgSrc(s).length)}}
const plgIn=s=>kOn.has(s)?s:[...kOn].find(x=>BASE[x]==s)||0;   // 고른 것(진화로 바뀌었으면 그 진화)
const plgPick=()=>[...kOn].filter(s=>(K.plg||[]).includes(s)&&plgDeb(s).length);
// 고른 스킬이 바뀐 뒤 K.plg 를 맞춘다: 빠진 것은 빼고, 진화로 바뀐 것은 따라가고, 계승기로만 터지는 디버프는 저절로 역병 스킬로 본다
function plgSync(){if(busy)return;const a=new Set((K.plg||[]).map(s=>s==PLG_INH?kOn.has(s)&&s:plgIn(s)).filter(Boolean));for(const s of kOn)if(plgDeb(s).length&&plgK(s))a.add(s);if([...a].some(s=>s!=PLG_INH)&&kOn.has(PLG_INH))a.add(PLG_INH);K.plg=a.size?[...a]:undefined}
// 저장한 말을 다시 열 때: 골드 쉽 고유기가 있으면 디버프 금색·진화를 역병 스킬로 본다
const plgOpen=()=>{K.plg=plgHas([uniq(K.card),...kOn])?[...kOn].filter(s=>s==PLG_INH||plgCan(s)&&plgDeb(s).length):undefined};
function plgSay(t){plgMsg=t;drawPlg()}
function plgTog(s){const x=plgIn(s);if(x)kOn.delete(x);else{const o=BASE[s],b=o||s;for(const y of[...kOn])if(gidOf(y)==gidOf(s))kOn.delete(y);kKeep(+b);if(o)K.evo={...K.evo,[o]:s};kOn.add(s);K.plg=[...(K.plg||[]),s]}
 plgMsg='';kSave();drawDeck();$('kSum').textContent=`고른 스킬 ${kOn.size}개, ${kCost()}Pt${kCost()>K.sp?` (가진 Pt보다 ${kCost()-K.sp} 많음)`:''}`}
// 계승기 넣기: 빈 칸 → 없으면 마신표와 같은 '인자 칸이 꽉 찼어요' 창
function plgPut(){const c=PLG_CARD,end=t=>{K.plg=[...(K.plg||[]),PLG_INH];plgMsg=t;drawDeck()};if(K.par.includes(c)){kOn.add(PLG_INH);return end('계승기를 골랐어요.')}
 const i=parFree(c);if(i>=0){parPut(i,c);kOn.add(PLG_INH);return end(`${PARN[i]} 칸에 골드 쉽을 넣고 계승기를 골랐어요.`)}
 mPutAsk({need:[{id:PLG_INH}],add:[],skip:[],note:[],put:new Set,done:r=>{mShut();r.add.length?end(r.note.join(' ')):plgSay(r.skip.join(' '))}},'')}

// ── 확률 재기 ── 지금 더미와 스킬 효과 계산의 상대(rivals)로 엔진을 PLG_N 판 돌린다. 계승기로 터진 것 = 골드 쉽 고유기가 터진 바로 그 순간 그 뒤에 터진 것
// 열쇠는 엔진에 보내는 레이스 전체라서, 무엇이든 바뀌면 다시 재고 그대로면 저장된 값을 쓴다
const plgRace=sk=>({...raceOf(),shuffle:true,horses:field(withTeam(kRunner([...sk].sort((a,b)=>a-b)),rivals())).map(h=>({...h,name:''}))}),plgKey=r=>JSON.stringify([1,D.ours_ver||'',PLG_N,r]);
const plgGet=async k=>{if(!plgMem.has(k)){const v=await plgDb.get(k);if(v&&!plgMem.has(k))plgMem.set(k,v)}return plgMem.get(k)};
// lists: 스킬 묶음들. 결과: 묶음마다 {gs: 골드 쉽 고유기가 터진 판, sk: {스킬: [터진 판, 계승기로 터진 판]}, any: 역병 스킬이 하나라도 계승기로 터진 판, n}
async function plgRun(lists,deb,me){const J=[],out=lists.map(()=>({gs:0,sk:{},any:0,n:0})),live=()=>plgOn==me,cid=L.course.id,ds=new Set(deb);const R=lists.map(l=>plgRace(l)),sz=10;
 for(let b=0;b<PLG_N/sz;b++)lists.forEach((l,k)=>J.push({k,race:me.enc[k]??=enc(R[k]),seed:8000+b*sz,count:sz,split:{grid:[0],h:0,sk:[uniq(K.card),...l].filter(s=>s==PLG_OWN||s==PLG_INH||plgCan(s))}}));let done=0;
 await runJobs(J,cid,{live,name:'역병 도우미',done:(at,r,c)=>{const o=out[at.k];o.n+=c;for(const run of r[0].ska||[]){const i=run.findIndex(x=>x[0]==PLG_OWN||x[0]==PLG_INH),seen=new Set;let hit=false;if(i>=0)o.gs++;run.forEach(([s,d],j)=>{if(s==PLG_OWN||s==PLG_INH)return;const a=o.sk[s]??=[0,0];if(!seen.has(s)){seen.add(s);a[0]++}if(i>=0&&j>i&&d==run[i][1]){a[1]++;if(ds.has(s))hit=true}});if(hit)o.any++}me.p=++done/J.length;plgBar()}});
 return live()?out:null}
function plgBar(){const b=$('plgProg');if(!b)return;b.hidden=!plgOn;if(plgOn){b.firstChild.style.width=plgOn.p*100+'%';$('plgSay').textContent=`${plgOn.t} ${Math.round(plgOn.p*100)}%`}}
const plgBase=()=>plgKey(plgRace([...kOn])),plgPin=()=>JSON.stringify([kPinKey(),[...kOn].sort()]);
// what: 'p' 확률, 'b' 방해되는 스킬을 하나씩 뺀 것과 모두 뺀 것
async function plgGo(what){if(!K.card||plgOn)return;const pin=plgPin(),me=plgOn={p:0,t:what=='p'?'터질 확률을 재는 중이에요.':'방해되는 스킬을 하나씩 빼 보는 중이에요.',enc:{}},all=[...kOn],deb=plgPick(),bk=plgBase();plgMsg='';drawPlg();
 // 재는 도중에 코스·편성·스킬이 바뀌면 멈춘다
 me.tm=setInterval(()=>{if(plgOn==me&&plgPin()!=pin){plgOn=null;turn();plgSay('코스나 스킬이 바뀌어 멈췄어요. 다시 눌러 주세요.')}},300);
 try{let o=await plgGet(bk);if(!o||what=='p'){const r=await plgRun([all],deb,me);if(!r)return;o={key:bk,t:Date.now(),...r[0]}}
  if(what=='b'){const bl=plgBlock(o).map(x=>x[0]);if(bl.length){const V=[...bl.map(b=>all.filter(s=>s!=b)),...(bl.length>1?[all.filter(s=>!bl.includes(s))]:[])];me.enc={};const r=await plgRun(V,deb,me);if(!r)return;o={...o,t:Date.now(),un:Object.fromEntries(bl.map((b,i)=>[b,r[i].any])),un0:bl.length>1?r.at(-1).any:null}}else o={...o,un:{},un0:null}}
  plgMem.set(bk,o);await plgDb.set(bk,o,60)}catch(e){dropPool();fail(e)}finally{clearInterval(me.tm);if(plgOn==me)plgOn=null;drawPlg()}}
// 방해되는 스킬: 역병 스킬이 아닌데 골드 쉽 고유기가 대신 뽑은 적이 있는 것. 많이 뽑힌 순서로 8개까지
const plgBlock=o=>Object.entries(o.sk).filter(([s,a])=>a[1]>0&&!(K.plg||[]).includes(+s)&&kOn.has(+s)).map(([s,a])=>[+s,a[1]]).sort((a,b)=>b[1]-a[1]).slice(0,8);

// ── 화면 ──
const plgP=(c,n)=>n?(c/n*100).toFixed(0)+'%':'–',plgTx=(t,c,s)=>el(t,{className:c,textContent:s});
(()=>{const s=el('section',{className:'card plgCard',id:'plgC'});s.innerHTML='<div class="cap"><b>역병 도우미</b><small id="plgHead"></small><span class="sp"></span><button id="plgF" aria-controls="plgB" aria-expanded="false">열기</button></div><div id="plgB" hidden></div>';$('kRun').closest('section').before(s);$('plgF').onclick=()=>{K.plgUp=K.plgUp?undefined:1;kSave();drawPlg()}})();
function plgRow(s,o,nat,raw){const x=plgIn(s),v=D.skills[x||s],by=(raw.get(BASE[s]||s)||[]).filter(w=>w!='직접 넣음'),src=plgSrc(BASE[s]||s),on=!!x,a=on&&o?.sk[x]||null,ban=banned(s),b=el('button',{className:'plgSk'+(on?' plgSel':''),ariaPressed:String(on),disabled:ban&&!on,title:v[1]});b.onclick=()=>plgTog(s);
 b.append(el('span',{className:'plgTop'},plate(x||s),plgTx('span','plgChk',on?'✓ 넣음':'+ 넣기')),
  el('span',{className:'plgEff'},...plgDeb(x||s).map(([w,t])=>el('span',{},el('b',{textContent:w}),' '+t))),
  ...(plgDeb(x||s).every(([,t])=>/흥분한|막 회복한/.test(t))?[plgTx('span','plgSrc','터지는 순간에 그런 말이 있어야 효과가 있어요.')]:[]),
  ...(nat?[]:[plgTx('span','plgNo',never(s,{...blank(),strategy:K.st})+'이라 스스로는 안 터짐')]),
  plgTx('span',by.length?'plgGot':'plgSrc',by.length?`지금 덱에서 얻음: ${by.slice(0,2).join(', ')}`:`지금 덱에는 없음. 얻는 곳: ${src.slice(0,2).join(', ')}${src.length>2?` 외 ${src.length-2}곳`:''}`),
  ...(on&&o?[el('span',{className:'plgPr'},el('span',{},'터질 확률 ',el('b',{textContent:plgP(a?.[0]||0,o.n)})),el('span',{},`${uniq(K.card)==PLG_OWN?'고유기':'계승기'}로 터질 확률 `,el('b',{textContent:plgP(a?.[1]||0,o.n)})))]:[]));return b}
let plgAsk=0;function drawPlg(){const open=!!K.plgUp,B=$('plgB'),n=plgPick().length;$('plgF').textContent=open?'줄이기':'열기';$('plgF').ariaExpanded=String(open);B.hidden=!open;$('plgHead').textContent=n?`디버프 ${n}개 고름`:'상대를 방해하는 디버프 말을 만들 때 써요.';if(!open)return;
 if(!K.card)return B.replaceChildren(plgTx('p','why','왼쪽에서 육성할 캐릭터를 먼저 골라 주세요.'));
 const own=uniq(K.card)==PLG_OWN,inh=kOn.has(PLG_INH),gs=own||inh,raw=poolRaw(),{all,lost}=plgList(),me={...blank(),strategy:K.st,mood:K.mood},deckIn=s=>raw.get(BASE[s]||s)?.some(w=>w!='직접 넣음')?0:1,sorted=[...all].sort((a,b)=>deckIn(a)-deckIn(b)),nat=sorted.filter(s=>!never(s,me)),off=sorted.filter(s=>never(s,me)&&!banned(s)),ban=all.filter(s=>banned(s)),key=plgBase(),o=plgMem.get(key),at=K.par.indexOf(PLG_CARD),pick=plgPick();
 if(!o){const t=++plgAsk;plgGet(key).then(v=>{if(v&&t==plgAsk&&K.plgUp)drawPlg()})}
 const go=el('button',{className:own||inh?'':'main',textContent:inh?'계승기 빼기':'골드 쉽 계승기 넣기'});go.onclick=()=>{if(inh){kOn.delete(PLG_INH);plgMsg='계승기를 뺐어요. 인자 칸의 골드 쉽은 그대로예요.';drawDeck()}else plgPut()};
 const box=el('div',{className:'plgGs'+(gs?' plgYes':'')},mSlotImg(PLG_CARD),el('div',{},el('b',{textContent:own?"본인 고유기 'Adventure of 564'":inh?"골드 쉽 계승기 'Adventure of 564'":'골드 쉽 [RUN! 럼블! 런처!!] 계승기'}),
  plgTx('span','',own?'레이스 후반에 금색·진화 스킬 2개를 조건과 상관없이 터뜨려요. 자기 고유기의 계승기는 넣을 수 없어요.':`레이스 후반에 금색·진화 스킬 1개를 조건과 상관없이 터뜨려요.${inh&&at>=0?` ${PARN[at]} 칸에 있어요.`:''}`)),...(own?[]:[go]));
 const grp=(t,d,a,f)=>el('div',{className:'plgGrp'},el('h3',{},t,plgTx('small','',` ${a.length}개`)),plgTx('p','why',d),a.length?el('div',{className:'plgGrid'},...a.map(s=>plgRow(s,o,f,raw))):plgTx('p','why','없어요.'));
 const run=el('button',{className:'main',id:'plgGoP',disabled:!!plgOn||!pick.length&&!gs,textContent:o?'다시 재기':'터질 확률 재기'}),stop=el('button',{textContent:'멈추기',hidden:!plgOn});run.onclick=()=>plgGo('p');stop.onclick=()=>{plgOn=null;turn();plgSay('멈췄어요.')};
 const sum=o?`${o.n}판을 달려 잰 값이에요. ${gs?`${own?'고유기':'계승기'} 발동률 ${plgP(o.gs,o.n)}`:'골드 쉽 고유기가 없어요'}${gs&&pick.length?`, 고른 디버프가 ${own?'고유기':'계승기'}로 하나라도 터질 확률 ${plgP(o.any,o.n)}`:''}.`:gs||pick.length?`지금 더미와 출주 설정의 상대로 ${PLG_N}판을 달려서 재요.`:'계승기나 디버프를 고르면 확률을 잴 수 있어요.';
 B.replaceChildren(box,...(ban.length?[plgTx('p','warn',`디버프 금지 대회라서 디버프 스킬 ${ban.length}개는 쓸 수 없어요.`)]:[]),
  grp('이 코스에서 스스로 터지는 것','코스와 각질이 맞아서 계승기 없이도 터질 수 있어요.',nat,true),
  grp('계승기로만 터지는 것',gs?'코스·거리·각질·마장이 안 맞지만 골드 쉽 고유기가 뽑으면 터져요.':'코스·거리·각질·마장이 안 맞아요. 골드 쉽 계승기를 넣어야 터져요.',off,false),
  ...(lost.length?[plgTx('p','why',`얻는 곳이 자료에 없어 뺀 스킬: ${lost.map(skillName).join(', ')}`)]:[]),
  el('div',{className:'plgSum'},el('div',{className:'tools'},run,stop),el('div',{id:'plgProg',hidden:!plgOn},el('div',{})),el('p',{id:'plgSay',role:'status',textContent:plgMsg||sum}),...(plgMsg&&o?[plgTx('p','why',sum)]:[]),...(o&&gs&&pick.length?plgBad(o):[])));plgBar()}
// 방해되는 스킬 알림: 하나씩 빼고 잰 값과 견준다. 차이가 오차 안이면 그렇게 말한다
function plgBad(o){const bl=plgBlock(o),w=uniq(K.card)==PLG_OWN?'고유기':'계승기';if(!bl.length)return[plgTx('p','why',`${w}가 다른 스킬을 대신 뽑은 판은 없었어요.`)];
 const se=(a,b)=>Math.sqrt((a/o.n*(1-a/o.n)+b/o.n*(1-b/o.n))/o.n)*1.96,b=el('button',{textContent:o.un?'방해되는 정도 다시 재기':'얼마나 방해되는지 재기',disabled:!!plgOn});b.onclick=()=>plgGo('b');
 return[el('div',{className:'plgBad'},el('h3',{textContent:`방해되는 스킬 ${bl.length}개`}),plgTx('p','why',`${w}는 아직 안 터진 금색·진화 스킬 중에서 무작위로 뽑아요. 아래 스킬이 디버프 대신 뽑힌 적이 있어요.`),
  ...bl.map(([s,c])=>{const m=o.un?.[s],d=m-o.any,x=el('button',{textContent:'빼기',ariaLabel:skillName(s)+' 빼기'});x.onclick=()=>{kToggle(s)};return el('div',{className:'plgBl'},plate(s),el('span',{textContent:m==null?`${w}가 이 스킬을 뽑은 판 ${plgP(c,o.n)}`:d/o.n>se(m,o.any)?`이 스킬이 있으면 디버프가 터질 확률이 ${plgP(m,o.n)}에서 ${plgP(o.any,o.n)}로 내려가요.`:`이 스킬을 빼도 확률이 거의 같아요 (${plgP(m,o.n)}, 지금 ${plgP(o.any,o.n)}).`}),x)}),
  ...(o.un0!=null?[plgTx('p','plgAll',`위 스킬을 모두 빼면 디버프가 터질 확률은 ${plgP(o.un0,o.n)}예요 (지금 ${plgP(o.any,o.n)}).`)]:[]),el('div',{className:'tools'},b))]}
// 출주 설정 목록의 작은 표시: 골드 쉽 고유기와 디버프 금색·진화가 같이 있는 말
const plgTag=r=>plgHas(r.skills)&&r.skills.some(s=>plgCan(s)&&plgDeb(s).length&&!banned(s))?[el('span',{className:'tag',textContent:'역병',title:'골드 쉽 고유기로 디버프를 터뜨리는 말'})]:[];
