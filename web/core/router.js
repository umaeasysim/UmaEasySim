// 화면(탭) 전환. 화면마다 <main id=이름> 하나와 nav 단추(data-v=이름) 하나.
// 새 도구 탭: html/<이름>.html 에 <main id=이름 hidden>, nav 에 단추, VIEWS 에 {group, open} 을 더한다
// group: 'sim' 대회 시뮬 / 'plan' 육성 계획 도구 (코스·각질 분석, 마신표, 캐릭터 랭킹, 덱, 인자 설계). 순서를 강제하지 않는다
const VIEWS={setup:{group:'sim'},an:{group:'plan',open:()=>drawAn()},ms:{group:'plan',open:()=>drawMs()},rk:{group:'plan',open:()=>drawRk()},lb:{group:'plan',open:()=>drawLb()},dz:{group:'plan',open:()=>drawDz()},ih:{group:'plan',open:()=>IH.open()},deck:{group:'plan',open:()=>drawDeck()},race:{group:'sim',open:null}};
function setView(v){view0=v;$('planBar').hidden=VIEWS[v]?.group!='plan';for(const k of Object.keys(VIEWS))$(k).hidden=k!=v;VIEWS[v]?.open?.();$('again').hidden=$('stw').hidden=v!='race';if(v!='race'){$('info').textContent='';playing=false}for(const b of document.querySelectorAll('nav button'))b.className=b.dataset.v==v?'on':'';drawPlanBar();drawLx()}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>b.dataset.v!='race'?setView(b.dataset.v):R&&race&&JSON.stringify(raceOf())==JSON.stringify(race)?(setView('race'),layout(),draw(0)):show(seed);
