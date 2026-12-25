// 육성 계획 도구들이 같이 쓰는 '작업 중인 계획'
// 지금은 덱 화면의 K(캐릭터·각질·스탯·적성·컨디션·고유기 레벨·덱)와 공통 코스 L.course 를 그대로 계획으로 쓴다.
// 탭이 계획을 바꾸면 planChanged() 를 부른다. 열린 육성 계획 탭이 다시 그려진다
// 나중에 계획 저장·복제·A/B 비교를 넣을 때는 이 파일의 planGet/planSet 만 바꾼다 (store 키 'plan')
const planGet=()=>({course:{...L.course},card:K.card,st:K.st,stats:[...K.stats],apt:kApt(),mood:K.mood,ulv:K.ulv,skills:[...kOn]});
function planSet(p){if(p.card!==undefined)K.card=p.card;if(p.st)K.st=p.st;if(p.stats)K.stats=[...p.stats];if(p.apt)K.apt=p.apt;if(p.mood)K.mood=p.mood;if(p.ulv)K.ulv=p.ulv;kSave();planChanged()}
function planChanged(){const v=VIEWS[view0];if(v?.group=='plan')v.open?.();drawPlanBar()}
// 계획으로 출주자 하나를 만든다. o 로 각질·스탯·적성 등을 바꿔 볼 수 있다
function planRunner(o={}){const r=kRunner((o.skills??[...kOn]).filter(s=>s!=uniq(K.card)));if(o.st)r.strategy=o.st;if(o.stats)r.stats=[...o.stats];if(o.apt)r.apt=o.apt;r.tag='계획';return r}
// 0번 말만 바꾼 변형 목록을 같은 상대·같은 시드 묶음(50판씩)으로 돌린다. 결과: 변형마다 [묶음별 {raw,win,rk,empty,st,sk}]
// live(job번호) 는 '아직 이 계산이 살아 있나' 함수를 돌려준다(새 계산을 시작하면 앞의 것은 버린다)
let planJobNo=0;
async function planRun(list,n,{riv=[],live,prog=()=>{},seed=5000}){const me=++planJobNo,ok=live?live(me):()=>planJobNo==me,base=raceOf(),R0=list.map(x=>enc({...base,shuffle:true,horses:field([x,...riv])})),sz=50,T=[];for(let b=0;b<n/sz;b++)list.forEach((_,k)=>T.push({k,b,race:R0[k],seed:seed+b*sz,count:sz}));const out=list.map(()=>[]);let done=0;
 await runJobs(T,L.course.id,{live:ok,done:(at,r)=>{const a=r[0];out[at.k][at.b]={raw:a.raw/sz,win:a.rank[0]/sz,rk:a.rank.reduce((s,v,j)=>s+v*(j+1),0)/sz,empty:a.empty/sz,st:new Map(a.states.map(([k,v])=>[k,v/sz])),sk:new Map(a.skills.map(([k,v])=>[k,v/sz]))};prog(++done/T.length)}});return ok()?out:null}
// 기준(base)과의 차이를 마신으로. 같은 시드 묶음끼리 짝지어 평균과 95% 오차
function planGain(a,base){const d=a.map((x,i)=>(base[i].raw-x.raw)*MA),m=d.reduce((s,v)=>s+v,0)/d.length,se=d.length>1?Math.sqrt(d.reduce((s,v)=>s+(v-m)**2,0)/(d.length-1)/d.length):0;return[m,se*2]}

// ── 계획 저장·복제·A/B 비교 ──
// 저장: store 'plan' = {cur:이름, list:{이름: 계획}}. 계획 = planGet() 에 덱(K 의 서포트·인자·힌트 등)까지 담은 것
// 파일: {format:'umaeasyplay-plan', v:1, plans:[...]} . 예전 파이썬 프리셋(분석기·마신표·랭킹)도 불러오기에서 알아서 바꾼다
const PLAN_DECK=['sup','par','add','sp','hint','own','gh','ch','evo','man','scn','plg'];
const planFull=()=>({...planGet(),deck:Object.fromEntries(PLAN_DECK.filter(k=>K[k]!==undefined).map(k=>[k,JSON.parse(JSON.stringify(K[k]))]))});
const planDB=()=>{const p=store.get('plan');return p&&p.list?p:{cur:'',list:{}}};
function planApply(p){lxLk=null;if(p.course&&COURSE[p.course.id]){L.course={...L.course,...p.course};L.ev=p.ev??null;changed()}
 if(p.card!==undefined&&(p.card==null||CARD[p.card]))K.card=p.card;Object.assign(K,{plg:undefined},p.deck||{});K.apt=p.apt||null;planSet(p);kOn=new Set((p.skills||[]).map(Number).filter(s=>D.skills[s]));kHold([...kOn]);K.plg=p.deck?.plg;evoBad([...kOn],K.card).forEach(kKeep);kSave();planChanged();drawPlanBar()}
function planSaveAs(name){const db=planDB();db.list[name]={...planFull(),name,saved:new Date().toISOString().slice(0,16).replace('T',' ')};db.cur=name;store.set('plan',db);drawPlanBar()}
// 계획 하나로 출주자 하나 (지금 K 를 건드리지 않음)
function planHorse(p,tag){const r=blank();r.card=p.card;r.strategy=p.st;r.apt=p.apt||CARD[p.card]?.[3]||'AAAAAAAAAA';r.stats=[...p.stats];r.ulv=p.ulv||4;r.mood=p.mood||3;r.skills=[uniq(p.card),...(p.skills||[]).filter(s=>s!=uniq(p.card))];r.tag=tag;return tidy(r)}
function drawPlanBar(){const b=$('planBar');if(!b||b.hidden)return;const db=planDB(),names=Object.keys(db.list),cur=db.list[db.cur];
 opts($('pSel'),[['','(저장 안 한 계획)'],...names.map(n=>{const p=db.list[n],k=evoBad([...p.skills||[],...p.deck?.add||[]],p.card).length;return[n,n+(k?` (다른 캐릭터의 진화 스킬 ${k}개)`:'')]})]);$('pSel').value=cur?db.cur:'';opts($('pB'),names.map(n=>[n,n]));if(names.length>1)$('pB').value=names.find(n=>n!=db.cur)||names[0];
 const k=CARD[K.card];$('pNow').textContent=k?`${k[1]} ${k[2]} · ${STYLE[K.st]} · 스킬 ${kOn.size}개 · ${courseName(COURSE[L.course.id])}`:'캐릭터를 아직 고르지 않았습니다.';
 const dirty=cur&&JSON.stringify({...planFull(),name:0,saved:0})!=JSON.stringify({...cur,name:0,saved:0});$('pDirty').textContent=dirty?'· 저장 뒤 바뀜':'';$('pDel').disabled=!cur;$('pAB').disabled=names.length<1||!K.card}
// 예전 파이썬 프리셋 → 계획
const PY_ST={oonige:5,nige:1,senkou:2,sashi:3,oikomi:4};
function planFromPython(o,fname){const nm=fname.replace(/\.json$/i,'');
 const cardOf=ch=>{if(ch?.card_id&&CARD[ch.card_id])return ch.card_id;const t=(ch?.char_name||'').replace(/\s/g,'');const c=D.cards.find(c=>t&&(c[2]+c[1]).replace(/\s/g,'')==t)||D.cards.find(c=>t&&t.includes(c[1].replace(/\s/g,''))&&t.includes(c[2].replace(/\s/g,'')));return c?.[0]??null};
 const course=(cid,s)=>COURSE[cid]?{id:cid,season:(s?.season_idx??0)+1,weather:(s?.weather_idx??0)+1,ground:(s?.gc_idx??s?.ground_cond_idx??0)+1,time:2,nd:false}:null;
 const apt=(card,st,dA,gA,sA,cid)=>{const a=[...(CARD[card]?.[3]||'AAAAAAAAAA')],c=COURSE[cid]||COURSE[L.course.id];if(gA)a[c[3]==2?1:0]=gA;if(dA){const d=c[2];a[d<1401?2:d<1801?3:d<2401?4:5]=dA}if(sA)a[[,6,7,8,9,6][st]]=sA;return a.join('')};
 if(o.character&&o.course){const ch=o.character,card=cardOf(ch),st=PY_ST[ch.strategy]||2,c=course(o.course.course_id,o.course);return{name:nm,from:'파이썬 레이스 분석기',course:c,card,st,stats:[ch.speed,ch.stamina,ch.power,ch.guts,ch.wiz],apt:card?apt(card,st,ch.dist_apt,ch.ground_apt,ch.style_apt,o.course.course_id):null,mood:5-(ch.condition_idx||0),ulv:(o.skills||[]).find(s=>String(s.id).length==6&&String(s.id)[0]=='1')?.level||4,skills:(o.skills||[]).filter(s=>s.active!==false).map(s=>s.id),miss:card?'':'캐릭터를 찾지 못했습니다'}}
 if(o.settings&&o.settings.course_id){const s=o.settings,st=PY_ST[s.strategy]||2;return{name:o.name||nm,from:'파이썬 마신표',course:course(s.course_id,s),card:K.card,st,stats:[s.speed,s.stamina,s.power,s.guts,s.wiz],apt:K.card?apt(K.card,st,s.dist_apt,s.ground_apt,null,s.course_id):null,mood:5-(s.condition_idx||0),ulv:s.skill_lv||4,skills:(o.skills||[]).map(x=>x.id??x),miss:'마신표 프리셋에는 캐릭터가 없어 지금 캐릭터를 씁니다'}}
 if(o.settings&&o.settings.stats){const s=o.settings.stats;return{name:nm,from:'파이썬 캐릭터 랭킹',course:null,card:K.card,st:K.st,stats:[s.speed,s.stamina,s.power,s.guts,s.wiz],apt:null,mood:K.mood,ulv:K.ulv,skills:[...kOn],miss:'랭킹 프리셋의 코스는 목록 번호로만 저장돼 있어 옮기지 않았습니다. 스탯만 가져옵니다'}}
 return null}
async function planImport(files){const db=planDB(),msg=[];for(const f of files){let o;try{o=JSON.parse(await f.text())}catch{msg.push(`${f.name}: JSON 이 아닙니다`);continue}
  const list=o.format=='umaeasyplay-plan'?o.plans:[planFromPython(o,f.name)].filter(Boolean);if(!list.length){msg.push(`${f.name}: 알 수 없는 형식입니다`);continue}
  for(const p of list){let n=p.name||f.name,i=2;while(db.list[n])n=`${p.name||f.name} (${i++})`;db.list[n]={...p,name:n};msg.push(`${n}${p.from?` (${p.from})`:''}${p.miss?' — '+p.miss:''}`)}}
 store.set('plan',db);drawPlanBar();return msg}
function planExport(){const db=planDB(),plans=Object.values(db.list);if(!plans.length)plans.push({...planFull(),name:'지금 계획'});const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'umaeasyplay-plan',v:1,plans},null,1)],{type:'application/json'}));a.download='uma_plans.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
// A/B: 지금 계획(A)과 저장한 계획(B)을 같은 코스·같은 상대·같은 시드로
let abJob=0;async function planAB(){const db=planDB(),B=db.list[$('pB').value];if(!B||!K.card)return;const A=planFull(),n=+$('pN').value,me=++abJob;$('pAbGo').disabled=true;
 try{const out=await planRun([planHorse(A,'A'),planHorse(B,'B')],n,{riv:rivals(),live:()=>()=>abJob==me,prog:p=>$('pAbMsg').textContent=`비교 중 ${Math.round(p*100)}%`});if(!out)return;
  const g=planGain(out[1],out[0]),av=(a,f)=>a.reduce((x,b)=>x+f(b),0)/a.length,row=(nm,p,a)=>`<tr><td><b>${nm}</b> ${p.name||'지금 계획'}</td><td>${CARD[p.card]?.[1]||'-'} ${STYLE[p.st]}</td><td>${p.stats.join(' / ')}</td><td class="r">${(p.skills||[]).length}</td><td class="r">${(av(a,b=>b.win)*100).toFixed(1)}%</td><td class="r">${av(a,b=>b.rk).toFixed(2)}</td><td class="r">${(av(a,b=>b.empty)*100).toFixed(1)}%</td></tr>`;
  $('pAbRes').innerHTML=`<table class="atab"><thead><tr><th>계획</th><th>캐릭터</th><th>스탯</th><th class="r">스킬</th><th class="r">1착</th><th class="r">평균 착순</th><th class="r">HP 바닥</th></tr></thead><tbody>${row('A',A,out[0])}${row('B',B,out[1])}</tbody></table><p><b>B 가 A 보다 ${g[0]>=0?'빠름':'느림'}: ${Math.abs(g[0]).toFixed(2)}마신</b> <small>±${g[1].toFixed(2)} (95%), ${n}판씩, ${courseName(COURSE[L.course.id])}, 대회 인기 편성 상대. 코스는 지금 코스로 맞춥니다.</small></p>`;$('pAbMsg').textContent=''}finally{if(abJob==me)$('pAbGo').disabled=false}}
function initPlan(){$('pSel').onchange=()=>{const db=planDB(),p=db.list[$('pSel').value];if(!p)return;if(kOn.size&&!confirm(`'${p.name}' 계획을 엽니다. 지금 계획에서 저장하지 않은 것은 사라집니다.`)){drawPlanBar();return}db.cur=p.name;store.set('plan',db);planApply(p)};
 $('pSave').onclick=()=>{const db=planDB();if(db.cur&&db.list[db.cur])planSaveAs(db.cur);else $('pAs').click()};
 $('pAs').onclick=()=>{const k=CARD[K.card],n=prompt('계획 이름',k?`${k[1]} ${STYLE[K.st]} ${courseName(COURSE[L.course.id])}`:'새 계획');if(n&&n.trim())planSaveAs(n.trim())};
 $('pDel').onclick=()=>{const db=planDB();if(!db.list[db.cur]||!confirm(`'${db.cur}' 계획을 지웁니다. 되돌릴 수 없습니다.`))return;delete db.list[db.cur];db.cur='';store.set('plan',db);drawPlanBar()};
 $('pExp').onclick=planExport;$('pImp').onclick=()=>$('pFile').click();$('pFile').onchange=async()=>{const m=await planImport([...$('pFile').files]);$('pFile').value='';alert('불러온 계획\n\n'+m.join('\n'))};
 $('pDum').onclick=()=>{if(!K.card)return;const r=kRunner([...kOn]);if(add([r])){setView('setup');say(`계획을 더미 ${nm(r)}(으)로 대회 시뮬 편성에 넣었습니다. 스킬 ${r.skills.length}개.`)}};
 $('pAB').onclick=()=>{$('pAbRes').innerHTML='';$('pAbMsg').textContent='';$('dAB').showModal()};$('pAbGo').onclick=planAB;$('pAbNo').onclick=()=>{abJob++;$('dAB').close()};$('dAB').oncancel=()=>abJob++}
