// 공통: 데이터(D), 짧은 도구, 카드·코스 표
const D=/*DATA*/null;
const $=i=>document.getElementById(i),b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const COL=[['#fff','#111'],['#26282b','#fff'],['#e0362c','#fff'],['#2166d1','#fff'],['#f4d21f','#111'],['#1f9a4a','#fff'],['#f28a1a','#111'],['#f59ac0','#111'],['#8247c4','#fff'],['#8a5a33','#fff'],['#2bb7c4','#111'],['#9aa3ad','#111'],['#b9d94a','#111'],['#1b2f6b','#fff'],['#7a1230','#fff'],['#ffd9a8','#111'],['#c9b6f2','#111'],['#0d5c4a','#fff']];
let view0='setup';const ST=Object.fromEntries(Object.entries(D.terms).filter(([k])=>/^\d+$/.test(k)).map(([k,v])=>[k,[v.ko,v.color]])),BIG=k=>k<5||k>10;
const STYLE=['','도주','선행','선입','추입','대도주'];
const skillName=i=>D.skills[i]?.[0]||('스킬 '+i);
const enc=o=>new TextEncoder().encode(typeof o=='string'?o:JSON.stringify(o)),gun=async s=>new Uint8Array(await new Response(new Blob([b64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const SEA=['','봄','여름','가을','겨울','봄 (벚꽃)'],WEA=['무작위','맑음','흐림','비','눈'],GRO=['무작위','양호','다소 무거움','무거움','불량'],TIM=['','아침','낮','저녁','밤'],MOOD=['',...D.terms.mood.값],SUR=['','잔디','더트'],INO=['','','안쪽','바깥쪽','바깥→안쪽'],TURN=['','오른쪽','왼쪽','','직선'];
const APT=['잔디','더트','단거리','마일','중거리','장거리','도주','선행','선입','추입'],AK=['turf','dirt','short','mile','mid','long','nige','senkou','sashi','oikomi'],SK=['speed','stamina','power','guts','wisdom'],SN=['스피드','스태미나','파워','근성','지능'],GR='GFEDCBAS',OON=202051;
const CARD=Object.fromEntries(D.cards.map(c=>[c[0],c])),COURSE=Object.fromEntries(D.courses.map(c=>[c[0],c]));
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e},opts=(s,L)=>s.replaceChildren(...L.map(([v,n])=>new Option(n,v)));
const uniq=c=>{const u=CARD[c]?.[4]||[];return u.find(x=>String(x).length==6)||u[0]},isU=(r,s)=>(CARD[r.card]?.[4]||[]).includes(+s);
// 캐릭터 고유기의 계승기 번호 (없으면 0). 번호를 식으로 만들지 말고 자료의 짝(D.inh)을 쓴다
const inhOf=c=>D.inh[uniq(c)]||0;
const blank=()=>({card:null,strategy:2,mood:5,ulv:4,stats:[1200,1200,1200,1200,1200],apt:'AAAAAAAAAA',skills:[]});
const nm=r=>CARD[r.card]?.[1]||r.name||'캐릭터 미정';
const courseName=c=>`${D.tracks[c[1]]} ${SUR[c[3]]} ${c[2]}m${INO[c[4]]?' '+INO[c[4]]:''}`;
// 마신 단위: 엔진 시간 차이(초) × MA = 마신. 게임 착차와 같은 기준이다 (2026-12-21 사용자 결정)
// 게임은 표시 시간(엔진 시간 × FinishTimeCoef 1.18) 차이 × 15m/s ÷ 2.5m(1마신)로 착차를 낸다 → 엔진 시간 1초 = 15 × 1.18 ÷ 2.5 = 7.08마신
// 근거: 표시 시간 = 실제 시간 × 1.18, 1마신 = 2.5m 는 KuromiAK 'Uma Musume Race Mechanics'·GameTora·uma.guide. 착차의 15m/s 는 우리 측정
// 파이썬 마신표는 결승 속도(약 21.5m/s) ÷ 2.5 를 쓴다(1초 ≈ 8.6마신). 단위를 바꿀 때는 이 값 하나만 바꾼다
const MA=15*1.18/2.5;
