// ── 팀 ── 출주자마다 r.team (1~6, 없으면 팀 없음). 엔진은 팀이 같은 말에게 디버프를 걸지 않고, '팀 전체' 효과는 같은 팀에도 준다
// LOH 모브(npc)는 팀이 없다. 팀을 하나도 정하지 않으면 예전처럼 모두 남남이다
const TMC=['','#2f6fd0','#d0452f','#2c8a4a','#8a56c2','#b7791f','#4b5563'],TM_MAX=6,TM_N=3;
const teamTag=t=>{const e=el('span',{className:'tmTag',textContent:'팀 '+t});e.style.setProperty('--tm',TMC[t]);return e};
const teamCnt=(t,rs=L.runners)=>rs.filter(r=>r.team==t).length,teamOn=(rs=L.runners)=>rs.some(r=>r.team);
const teamFree=(rs=L.runners)=>[1,2,3,4,5,6].find(t=>teamCnt(t,rs)<TM_N);
// 팀을 쓰는 편성에 새로 들어온 말: 팀이 없거나 그 팀이 찼으면 빈자리가 있는 팀에 넣는다. a 는 아직 L.runners 에 넣기 전의 말들
function teamJoin(a){if(teamOn())a.forEach((r,i)=>{if(r.npc){delete r.team;return}const rs=[...L.runners,...a.slice(0,i)];if(!r.team||teamCnt(r.team,rs)>=TM_N)r.team=teamFree(rs)});return a}
// 목록 순서대로 3마리씩. 게임이 넣는 상대 팀(LOH)은 내 말과 섞이지 않게 새 팀부터 시작한다
function teamAuto(){const g=L.runners.filter(r=>!r.npc),mine=g.filter(r=>r.tag!='게임'),game=g.filter(r=>r.tag=='게임');L.runners.forEach(r=>delete r.team);let t=0;for(const a of[mine,game]){a.forEach((r,i)=>r.team=t+1+(i/TM_N|0));t+=Math.ceil(a.length/TM_N)}}
function teamPick(r,i){if(r.npc)return el('small',{textContent:'없음',title:'LOH 모브는 팀이 없습니다'});const s=el('select',{className:'tmSel',ariaLabel:`${i+1}번 팀`,title:'같은 팀끼리는 디버프가 걸리지 않습니다'}),n=Math.min(TM_MAX,Math.max(3,Math.ceil(L.runners.length/TM_N),...L.runners.map(x=>x.team||0)));opts(s,[[0,'–'],...Array.from({length:n},(_,k)=>[k+1,k+1])]);s.value=r.team||0;if(r.team){s.style.setProperty('--tm',TMC[r.team]);s.classList.add('on')}
 s.onclick=s.onkeydown=e=>e.stopPropagation();s.onchange=()=>{if(+s.value)r.team=+s.value;else delete r.team;touched();$('lineup').tBodies[0].rows[i]?.querySelector('.tmSel')?.focus()};return s}
const teamDeb=()=>!L.course.nd&&L.runners.some(r=>r.skills.some(s=>D.ban.includes(s)));
function teamNote(){const e=$('teamNote'),on=teamOn(),g=L.runners.filter(r=>!r.npc),full=[1,2,3,4,5,6].filter(t=>teamCnt(t)>TM_N),no=g.filter(r=>!r.team).length;$('bTeamNo').hidden=!on;let w=false,t='';
 if(full.length)[w,t]=[true,`${full.map(x=>'팀 '+x).join(', ')}이(가) 3마리를 넘었습니다. 한 팀은 3마리까지로 맞춰 주세요.`];
 else if(on)t='디버프는 상대 팀에만 걸립니다.'+(no?` 팀이 없는 말이 ${no}마리 있습니다.`:'');
 else if(g.length>TM_N&&teamDeb())[w,t]=[true,'디버프 스킬을 가진 말이 있는데 팀이 없습니다. 지금은 디버프가 자기편에도 걸립니다.'];
 e.hidden=!t;e.textContent=t;e.className=w?'warn':'why'}
$('bTeam').onclick=()=>{if(L.runners.filter(r=>!r.npc).length<2)return say('말을 먼저 넣어 주세요.','bad');keepUndo();teamAuto();changed();say('목록 순서대로 3마리씩 팀으로 나눴습니다. 팀 칸에서 바꿀 수 있습니다.','',true)};
$('bTeamNo').onclick=()=>{keepUndo();L.runners.forEach(r=>delete r.team);changed();say('팀을 모두 없앴습니다.','',true)};
// 여러 판 결과의 팀 승률: 팀의 말 가운데 하나가 1착한 판의 비율. 여러 판을 돌릴 때의 팀(acc.names)을 쓴다
function drawTeamRes(){const{sum,n,names}=acc,b=$('teamRes'),T=[...new Set(names.map(h=>h.team).filter(Boolean))].map(t=>{const m=names.map((h,i)=>i).filter(i=>names[i].team==t),w=m.reduce((s,i)=>s+sum[i].rank[0],0)/n;return{t,m,w}}).sort((x,y)=>y.w-x.w||x.t-y.t);b.hidden=!T.length;
 b.replaceChildren(...T.map(({t,m,w})=>{const bar=el('i');bar.style.width=w*100+'%';bar.style.background=TMC[t];return el('div',{},teamTag(t),el('b',{textContent:(w*100).toFixed(1)+'%'}),el('span',{className:'tmBar'},bar),el('small',{textContent:m.map(i=>`${i+1}번 ${names[i].name} ${(sum[i].rank[0]/n*100).toFixed(1)}%`).join(' · ')}))}))}
