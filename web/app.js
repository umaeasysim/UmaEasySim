// 시작
// ── 단추 연결 ──
// ── 시작 ──
(async()=>{try{EV=JSON.parse(new TextDecoder().decode(await gun(D.ev)));await loadEngine();engineSwitch();
 const n0=Object.entries(D.skills).filter(([,v])=>v[4]&&v.length>6&&!/카니발/.test(v[0]));$('miss').textContent=`코스 일부(${[...new Set(D.missing_courses.map(x=>x.replace(/ \d+m$/,'')))].join(', ')})는 엔진에 자료가 없어 고를 수 없습니다. 디버프 금지 대회에서는 한국 공지에 나온 디버프 스킬(일반·금색·계승)을 빼고 계산하며, 고유 스킬과 진화 스킬은 그대로 발동합니다. 흐리게 보이는 스킬은 지금 코스·계절·날씨·마장·각질에서 발동할 수 없는 스킬입니다. 시나리오 성과에 따라 커지는 스킬(해외 적성, U.A.F. 우승 수, 요리·연구·발전, 팬의 러브)은 최대치로 계산합니다. 노란 칸은 엔진이 일부만 계산하거나 계산하지 못하는 스킬인데, 한국에 나온 스킬에는 이제 없습니다.`;
 initCourse();initAn();initMs();initRk();initLb();initDz();initPlan();initSets();try{localStorage.removeItem('umaPresets')}catch{};let ok=false,fresh=false;try{const s=store.get('lineup');if(s&&COURSE[s.course?.id]){L={...L,course:s.course,ev:s.ev,scn:s.scn,anniv5:!!s.anniv5,runners:(s.runners||[]).map(valid)};L.course.nd??=!!evRule();ok=L.runners.length>0}}catch{}
 if(!ok){const s=D.sample;L.runners=s.horses.slice(0,1).map(h=>valid({card:h.card,strategy:h.style,mood:h.mood,ulv:h.skills.find(x=>x[1]>1)?.[1]||4,stats:[h.speed,h.stamina,h.power,h.guts,h.wiz],apt:[...h.ground,...h.dist,...h.styles].map(x=>GR[x-1]).join(''),skills:h.skills.map(x=>x[0]),tag:'캡처'})).map(tidy);fresh=true}$('a5').checked=L.anniv5;
 await loadArt();if(fresh){eventDummies();undo=null}const q=new URLSearchParams(location.hash.slice(1));style=store.raw('style')||style;style=q.get('style')||style;setView('setup');changed();if(!receive(!ok)&&!ok)say('처음이라 예시 편성을 넣어 두었습니다. 1번만 캡처에서 읽은 말이고 나머지 8명은 비슷한 대회 편성에서 고른 추정 더미입니다.');requestAnimationFrame(n=>{last=n;loop(n)});window.ready=true}catch(e){fail(e)}})();
// 묶음 메뉴(.tmenu): 하나를 고르거나 바깥을 누르거나 Esc 를 누르면 닫는다
document.addEventListener('click',e=>{for(const d of document.querySelectorAll('.tmenu[open]'))if(!d.contains(e.target)||e.target.closest('.tmenu>div button'))d.open=false});
document.addEventListener('keydown',e=>{if(e.key=='Escape')for(const d of document.querySelectorAll('.tmenu[open]')){d.open=false;d.querySelector('summary').focus()}});
