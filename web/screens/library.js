// ── 스킬 도감 (육성 계획 탭) ──
// 파이썬 스킬 도감에서 옮긴 것: 이름 검색(한·일·영·초성), 가진 캐릭터 검색, 종류·분류 태그·효과 거르기, 패시브/액티브, 진화 빼기, 미출시 넣기
// 자세히: 설명, 효과와 지속 시간, 조건(엔진 원문), 구간, 하위·상위 스킬, 가진 캐릭터·서포트(힌트/이벤트)·진화
// 계획 연결: 줄의 '계획'을 누르면 계획 스킬에 넣거나 뺀다. '이 코스 마신'은 마신표 결과가 있으면 그 값, 없으면 '재기'로 그 자리에서 잰다
const LB_TAGS=[['거리',[['sho','단거리'],['mil','마일'],['med','중거리'],['lng','장거리']]],['마장',[['tur','잔디'],['dir','더트']]],['각질',[['run','도주'],['ldr','선행'],['btw','선입'],['cha','추입']]],
 ['구간',[['l_0','초반'],['l_1','중반'],['l_2','종반'],['l_3','라스트'],['cor','코너'],['str','직선'],['f_c','최종 코너'],['f_s','최종 직선'],['slo','언덕']]],
 ['효과',[['e:27','목표 속도'],['e:22','가속'],['e:31','현재 속도'],['e:9','회복'],['e:21','감속(디버프)'],['e:stat','능력치'],['e:28','레인 이동'],['pas','패시브'],['act','액티브']]]];
const EFN={1:'스피드',2:'스태미나',3:'파워',4:'근성',5:'지능',9:'지구력 회복',21:'현재 속도 감소',22:'가속',27:'목표 속도',28:'레인 이동 속도',31:'현재 속도',35:'목표 레인',8:'시야',10:'출발 지연',13:'흥분 시간',14:'흥분 확률'};
const efText=(t,v)=>{const n=EFN[t]||'효과 '+t;return t<=5?`${n} ${v>0?'+':''}${v/10000|0}`:t==9?`${n} ${(v/100).toFixed(1)}%`:`${n} ${(v/10000).toFixed(2)}`};
let lbOn=new Set,lbSel=null,lbMa=new Map,lbJob=0;
const lbKind=s=>String(s)[0]=='9'?9:D.skills[s][3]==6?6:D.skills[s][3]>=3?5:D.skills[s][3];
const LBK={1:'일반',2:'금색',5:'고유기',9:'계승',6:'진화'};
// 가진 곳: 캐릭터(보유), 진화(캐릭터·원본), 서포트 힌트/이벤트
let LBOWN=null;function lbOwners(){if(LBOWN)return LBOWN;const m=new Map,seen=new Set,add=(s,x)=>{s=String(s);const k=s+'|'+x[1];if(seen.has(k))return;seen.add(k);(m.get(s)||m.set(s,[]).get(s)).push(x)};
 for(const c of D.cards){for(const s of c[6])add(s,['c',c[0]]);for(const s of c[4])add(s,['u',c[0]]);for(const[e,o]of D.evo[c[0]]||[])add(e,['v',c[0],o])}
 for(const s of D.sup){for(const x of s[4])add(x,['h',s[0]]);for(const x of s[5])add(x,['e',s[0]])}return LBOWN=m}
const lbOwnName=o=>o[0]=='h'||o[0]=='e'?SUP[o[1]][1]+' '+SUP[o[1]][2]:CARD[o[1]][1]+' '+CARD[o[1]][2];
function initLb(){$('lbTags').replaceChildren(...LB_TAGS.map(([t,L2])=>el('span',{},el('b',{textContent:t}),...L2.map(([k,n])=>{const b=el('button',{textContent:n});b.onclick=()=>{lbOn.has(k)?lbOn.delete(k):lbOn.add(k);b.className=lbOn.has(k)?'on':'';drawLbList()};return b}))));
 for(const id of['lbQ','lbChar'])$(id).oninput=()=>drawLbList();for(const id of['lbRar','lbFut','lbCourse','lbPlan'])$(id).onchange=()=>drawLbList();
 $('lbReset').onclick=()=>{$('lbQ').value=$('lbChar').value=$('lbRar').value='';$('lbFut').checked=$('lbCourse').checked=$('lbPlan').checked=false;lbOn.clear();$('lbTags').querySelectorAll('button').forEach(b=>b.className='');drawLbList()}}
function drawLb(){if(mLibOld())mLibLoad().then(()=>{if(view0=='lb'){drawLbList();drawLbOne()}});drawLbList();drawLbOne();drawLbCov()}
function lbMatch(s){const v=D.skills[s],x=D.sk2[s]||['','','',[]],q=$('lbQ').value.replace(/\s/g,'').toLowerCase();
 if(!v[4]&&!$('lbFut').checked)return false;const r=$('lbRar').value;if(r&&lbKind(s)!=r)return false;if($('lbPlan').checked&&!kOn.has(+s))return false;
 if(q){const hit=[v[0],x[0],x[1]].some(n=>n&&n.replace(/\s/g,'').toLowerCase().includes(q))||[v[0],x[0],x[1]].some(n=>n&&norm(q)&&kMatch(n,norm(q)));if(!hit)return false}
 const qc=$('lbChar').value.replace(/\s/g,''),qn=norm(qc);if(qc&&!(lbOwners().get(String(s))||[]).some(o=>{const n=lbOwnName(o);return n.replace(/\s/g,'').includes(qc)||qn&&kMatch(n,qn)}))return false;
 if(lbOn.size){const tg=new Set(x[2].split(' ')),ef=new Set(x[3].flatMap(c=>c[1].map(e=>e[0]))),pas=(D.kind[s]||[]).includes('green');
  // 같은 묶음 안에서는 하나라도(또는), 묶음끼리는 모두(그리고)
  for(const[,L2]of LB_TAGS){const on=L2.filter(([k])=>lbOn.has(k));if(!on.length)continue;if(!on.some(([k])=>k=='pas'?pas:k=='act'?!pas:k=='e:stat'?[1,2,3,4,5].some(t=>ef.has(t)):k.startsWith('e:')?ef.has(+k.slice(2)):tg.has(k)))return false}}
 if($('lbCourse').checked&&(!D.rate[s]||!fits(+s,COURSE[L.course.id],K.st)))return false;return true}
function lbMaOf(s){return mLib(s)||lbMa.get(lbMaKey(s))}
const lbMaKey=s=>[s,L.course.id,L.course.season,L.course.weather,L.course.ground,L.course.time,!!L.course.nd,$('a5').checked,K.card,K.st,K.stats.join()].join('|');
function drawLbList(){const all=Object.keys(D.skills).filter(lbMatch).sort((a,b)=>[1,2,5,9,6].indexOf(lbKind(a))-[1,2,5,9,6].indexOf(lbKind(b))||D.skills[a][0].localeCompare(D.skills[b][0],'ko'));$('lbCnt').textContent=`${all.length}개${all.length>400?' (위 400개만 보입니다)':''}`;
 $('lbBody').replaceChildren(...all.slice(0,400).map(s=>{const v=D.skills[s],x=D.sk2[s],tr=document.createElement('tr'),ma=lbMaOf(s),k=lbKind(s);tr.className=(kOn.has(+s)?'cur ':'')+(lbSel==s?'sel':'');
  const ef=x?.[3]?.[0]?.[1]?.map(([t,vv])=>efText(t,vv)).join(', ')||'';tr.innerHTML=`<td></td><td><small>${LBK[k]||''}${v[4]?'':' · 미출시'}</small></td><td><small>${PHN[phaseOf(s)]}</small></td><td><small>${ef}</small></td><td class="r">${D.cost[s]??''}</td><td class="r">${ma?`${ma.v.toFixed(2)}<small> ±${ma.e.toFixed(2)}</small>`:''}</td><td>${kOn.has(+s)?'✓ 빼기':lbWhy(s)?'<small>못 넣음</small>':'넣기'}</td>`;
  tr.firstChild.append(plate(+s));tr.onclick=e=>{if(tr.lastChild.contains(e.target)){lbToggle(s);return}lbSel=s;drawLbList();drawLbOne()};return tr}))}
// 계획에 넣을 수 없는 까닭 (없으면 '')
const lbWhy=s=>kOn.has(+s)?'':evoNo(s,K.card)?`${evoWho(s)} 전용 진화 스킬이라 ${K.card?mCName(K.card)+'에게는':'캐릭터를 고르기 전에는'} 넣을 수 없습니다.`:K.card&&s==inhOf(K.card)?'육성 캐릭터 자신의 고유기라 계승기로는 넣을 수 없습니다.':'';
// 넣기: 자기 진화는 진화 전 스킬을 얻은 것으로 하고, 계승기는 주인을 빈 인자 칸에 넣는다(빈 칸이 없으면 '직접 넣을 스킬')
let lbPut=null;function lbToggle(s){s=+s;lbPut=null;if(kOn.has(s))kOn.delete(s);else if(lbWhy(s)){lbSel=s;drawLb();return}else{const o=BASE[s],c=K.card&&inhCard(s);if(o&&evoList().get(o)?.some(e=>e[0]==s)){for(const x of[...kOn])if(gidOf(x)==gidOf(s))kOn.delete(x);kKeep(o);K.evo={...K.evo,[o]:s}}
  else if(c&&!K.par.includes(c)){const i=parFree(c);if(i>=0){parPut(i,c);lbPut={s,t:`${PARN[i]} 칸에 ${mCName(c)} 의상을 넣었습니다.`}}else{kKeep(s);lbPut={s,t:"빈 인자 칸이 없어 '직접 넣을 스킬'로 넣었습니다."}}lbSel=s}else kKeep(s);kOn.add(s)}kSave();drawLb()}
function drawLbOne(){const s=lbSel,box=$('lbOne');if(!s){box.innerHTML='<div class="why">스킬을 고르면 여기에 나옵니다.</div>';return}const v=D.skills[s],x=D.sk2[s]||['','','',[]],own=lbOwners().get(String(s))||[],ma=lbMaOf(s);
 const low=D.low[s]||[],up=Object.keys(D.low).filter(k=>D.low[k].includes(+s)),grp=(...g)=>{const L2=own.filter(o=>g.includes(o[0])).sort((a,b)=>(a[0]=='h'||a[0]=='e'?SUP[b[1]][3]-SUP[a[1]][3]:0));if(!L2.length)return'<small>없음</small>';const one=o=>`<span>${lbOwnName(o)}${o[0]=='v'?` <small>← ${D.skills[o[2]]?.[0]||''}</small>`:o[0]=='h'||o[0]=='e'?` <small>${TYPE[SUP[o[1]][6]]||''} ${RAR[SUP[o[1]][3]]}</small>`:''}</span>`;return L2.slice(0,12).map(one).join('')+(L2.length>12?`<details><summary><small>${L2.length-12}개 더</small></summary>${L2.slice(12).map(one).join('')}</details>`:'')};
 box.innerHTML=`<h3>${D.icons[v[2]]?`<img src="${D.icons[v[2]]}" alt="">`:''}${v[0]}</h3><div class="sub">${[x[0],x[1]].filter(Boolean).join(' · ')} · ${LBK[lbKind(s)]}${v[4]?'':' · 한국 미출시'} · ID ${s}</div><p>${v[1]}</p>
 <dl><dt>Pt</dt><dd>${D.cost[s]??'-'}</dd><dt>구간</dt><dd>${PHN[phaseOf(s)]}</dd>${x[3].map((c,i)=>`<dt>효과${x[3].length>1?' '+(i+1):''}</dt><dd>${c[1].map(([t,vv])=>efText(t,vv)).join(', ')||'-'}${c[0]>0?` · 지속 ${(c[0]/10000).toFixed(1)}초 × 거리 보정`:''}</dd>`).join('')}
 <dt>조건</dt><dd>${x[3].map(c=>`${c[3]?`<small>미리 조건</small> <code>${c[3]}</code><br>`:''}<code>${c[2]||'-'}</code>`).join('<br>')||'-'}<br><small>엔진 원문입니다. @ 는 '또는', &amp; 는 '그리고'.</small></dd>
 ${low.length?`<dt>하위</dt><dd>${low.map(i=>D.skills[i]?.[0]).join(', ')}</dd>`:''}${up.length?`<dt>상위</dt><dd>${up.map(i=>D.skills[i]?.[0]).join(', ')}</dd>`:''}
 <dt>이 코스</dt><dd id="lbMa">${ma?`<b>${ma.v.toFixed(2)}마신</b> <small>±${ma.e.toFixed(2)}${ma.fire!=null?`, 발동 ${(ma.fire*100).toFixed(0)}%`:''} (${ma.from})</small>`:'<small>아직 재지 않았습니다.</small>'} <button id="lbGo">재기</button></dd></dl>
 <div class="own"><b>가진 캐릭터</b><div>${grp('u','c')}</div><b>진화</b><div>${grp('v')}</div><b>서포트 힌트</b><div>${grp('h')}</div><b>서포트 이벤트</b><div>${grp('e')}</div></div>
 ${lbWhy(s)||lbPut?.s==s?`<p class="why warn" role="status">${lbWhy(s)||lbPut.t}</p>`:''}<div class="row" style="margin-top:10px">${lbWhy(s)&&!(K.card&&evoNo(s,K.card)&&BASE[s])?'':`<button id="lbAdd" class="main">${kOn.has(+s)?'계획에서 빼기':lbWhy(s)?kOn.has(+BASE[s])?`진화 전 '${skillName(BASE[s])}' 빼기`:`진화 전 '${skillName(BASE[s])}' 넣기`:'계획 스킬에 넣기'}</button>`}<button id="lbMs">마신표에서 보기</button></div>`;
 if($('lbAdd'))$('lbAdd').onclick=()=>lbToggle(lbWhy(s)?BASE[s]:s);$('lbMs').onclick=()=>{mGoto(s)};$('lbGo').onclick=()=>lbMeasure(s)}
// 이 코스 마신: 계획 캐릭터(스킬 없음)와 이 스킬 하나를 단 말을 같은 상대·같은 시드로 200판
async function lbMeasure(s){if(!K.card){$('lbMa').innerHTML='<small>더미 제작 탭에서 육성할 캐릭터를 먼저 고르세요.</small>';return}const me=++lbJob,st=K.st,mk=lbMaKey(s);$('lbGo').disabled=true;
 if(canEval()){const e=await evalSets([{run:planRunner({st,skills:[]}),cands:[+s]}],200,p=>{const x=$('lbMa');if(x&&lbSel==s)x.firstChild.textContent=`재는 중 ${Math.round(p*100)}% `},rivals(),5000,()=>lbJob==me);$('lbGo').disabled=false;if(!e)return;const v=e[0].get(+s)||[0,0,0];
  lbMa.set(mk,{v:v[0]*MA,e:v[1]*2*MA,fire:v[2],from:'200판, 대회 인기 편성 상대'});if(lbSel==s)drawLbOne();drawLbList();return}
 const out=await planRun([planRunner({st,skills:[]}),planRunner({st,skills:[+s]})],200,{riv:rivals(),live:()=>()=>lbJob==me,prog:p=>{const e=$('lbMa');if(e&&lbSel==s)e.firstChild.textContent=`재는 중 ${Math.round(p*100)}% `}});if(!out)return;
 const g=planGain(out[1],out[0]);lbMa.set(mk,{v:g[0],e:g[1],fire:out[1].reduce((a,b)=>a+(b.sk.get(+s)||0),0)/out[1].length,from:'200판, 대회 인기 편성 상대'});if(lbSel==s)drawLbOne();drawLbList()}
function drawLbCov(){const tg=[...kOn];if(!tg.length){$('lbCov').textContent='계획 스킬이 없습니다. 목록에서 넣기를 누르세요.';return}const cnt=new Map;for(const s of tg)for(const o of lbOwners().get(String(s))||[]){const k=(o[0]=='h'||o[0]=='e'?'s':'c')+o[1];cnt.set(k,(cnt.get(k)||new Set).add(s))}
 const top=p=>[...cnt].filter(([k])=>k[0]==p&&(p=='c'?CARD[k.slice(1)][5]:true)).sort((a,b)=>b[1].size-a[1].size).slice(0,10).map(([k,v])=>`<span>${p=='c'?CARD[k.slice(1)][1]+' <small>'+CARD[k.slice(1)][2]+'</small>':SUP[k.slice(1)][1]+' <small>'+(TYPE[SUP[k.slice(1)][6]]||'')+' '+RAR[SUP[k.slice(1)][3]]+'</small>'} <b>${v.size}</b></span>`).join('');
 $('lbCov').innerHTML=`<div>계획 스킬 ${tg.length}개</div><b>서포트</b><div>${top('s')||'-'}</div><b>캐릭터</b><div>${top('c')||'-'}</div>`}
