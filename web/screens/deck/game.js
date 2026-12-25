// ── 더미 제작: '인게임 순서' 보기와 이미지 저장 ──
// 순서 = 고유기 → 계승 고유기(9xxxxx) → 나머지는 게임의 표시 순서(DISP, 한국 게임 자료 disp_order). 진화 스킬은 원본 스킬 자리.
// 사용자 육성마 25명 화면 순서와 맞춰 봄(고유기 25/25, 계승 65/65, 나머지 978/980, 예외 2개는 대도주 스킬 = 표시 순서로 설명됨)
let EVO_ORIG=null;
const gEvoOrig=s=>{if(!EVO_ORIG){EVO_ORIG={};for(const v of Object.values(D.evo||{}))for(const[e,o]of v)EVO_ORIG[e]=o}return EVO_ORIG[s]};
const gDisp=s=>DISP[s]??DISP[gEvoOrig(s)]??(1e6+ +s);
// 고른 스킬만, 인게임 순서로. 고유기는 맨 앞(레벨 표시)
// 게임 목록처럼: 상위 스킬을 고르면 하위(○ → ◎ → 금색)는 목록에서 빠지고, 진화 스킬을 고르면 원래 스킬이 빠진다
function gTop(a,u){const on=[...a].filter(s=>D.skills[s]&&s!=u),gone=new Set;for(const t of on){(D.low[t]||[]).forEach(v=>gone.add(+v));const o=gEvoOrig(t);if(o)gone.add(+o)}return on.filter(s=>!gone.has(+s))}
function gameList(){if(!K.card)return[];const u=uniq(K.card),L1=gTop(kOn,u);
 L1.sort((a,b)=>(String(a)[0]=='9'?0:1)-(String(b)[0]=='9'?0:1)||gDisp(a)-gDisp(b)||a-b);return[...(u&&D.skills[u]?[u]:[]),...L1]}
// 판 색: 고유기 = 무지개, 금색 = 주황, 진화·시나리오 = 분홍, 나머지(흰색·계승) = 연보라 회색
const gKind=s=>s==uniq(K.card)?'u':String(s)[0]=='9'?'w':D.skills[s]?.[3]==6?'e':D.skills[s]?.[3]==2?'g':D.skills[s]?.[3]>2?'u':'w';
function drawGame(){const box=$('kGame');if(!box)return;const L1=gameList();
 box.replaceChildren(...(L1.length?L1.map(s=>{const v=D.skills[s],k=gKind(s);return el('div',{className:'gs '+k,title:v[1]},...(D.icons[v[2]]?[el('img',{src:D.icons[v[2]],alt:''})]:[el('span',{className:'gi'})]),el('b',{textContent:v[0]}),...(s==uniq(K.card)?[el('small',{textContent:'Lv '+(K.ulv||4)})]:[]))}):[el('p',{className:'why',textContent:K.card?'고른 스킬이 없습니다. 스킬을 고르거나 \'스킬 효과 계산\'을 눌러 주세요.':'왼쪽에서 육성할 캐릭터를 골라 주세요.'})]));
 const rt=gRating();$('kGameHead').replaceChildren(...(K.card?[gRankImg(rt,'추정','grk'),...K.stats.map((v,i)=>el('span',{className:'gst'},['스피드','스태미나','파워','근성','지능'][i]+' ',statImg(+v||1),String(v)))]:[]));
 $('kGameMsg').textContent=L1.length?`${L1.length}개 (고유기 포함). 게임 스킬 목록과 같은 순서입니다. 고르지 않은 스킬은 보이지 않습니다.`:''}
// 보기 전환: 'ph' = 초반·중반·종반(기본), 'game' = 인게임 순서
function setKView(v){K.view=v;kSave();$('kVPh').classList.toggle('on',v!='game');$('kVGame').classList.toggle('on',v=='game');$('kT').hidden=v=='game';$('kGameW').hidden=v!='game';if(v=='game')drawGame();else drawPool()}

// ── 평가점과 종합 랭크 ──
// 평가점 = 스탯 5개 점수 + 스킬 점수(게임 자료 점수 × 적성 배율: S·A 1.1, B·C 0.9, D·E·F 0.8, G 0.7, 거리·각질 조건이 있는 스킬만) + 고유기 레벨 × 170
// 스탯 점수는 꺾은선(RSTAT). 사용자 육성마 25명으로 확인: 평균 차이 약 100점, 종합 랭크 22/25 일치 (한 명씩 빼고 맞춘 값)
// 이미지 글꼴: 바꾸려면 이 줄만 고치면 된다 (넣은 글꼴이 있으면 그것, 없으면 맑은 고딕)
let G_FONT='"Malgun Gothic","Apple SD Gothic Neo",sans-serif',gFontOk=null;
async function gFont(){if(gFontOk===null){gFontOk=false;try{if(D.gfont){for(const[w,u]of D.gfont){const ff=new FontFace('SimGame',`url(${u})`,{weight:w});await ff.load();document.fonts.add(ff)}G_FONT='SimGame,'+G_FONT;gFontOk=true}}catch(e){console.warn('글꼴',e)}}return gFontOk}
const G_AR={S:1.1,A:1.1,B:0.9,C:0.9,D:0.8,E:0.8,F:0.8,G:0.7};
function gStatPt(v){const{K:k,V}=RSTAT;v=Math.max(0,Math.min(v,k[k.length-1]));for(let i=1;i<k.length;i++)if(v<=k[i])return V[i-1]+(V[i]-V[i-1])*(v-k[i-1])/(k[i]-k[i-1]);return V[V.length-1]}
const gRating=()=>gRate({card:K.card,stats:K.stats,ulv:K.ulv,apt:kApt(),skills:kOn});
function gRate(r){if(!r.card)return 0;const ap=r.apt;let t=r.stats.reduce((a,v)=>a+gStatPt(+v||0),0)+(r.ulv||4)*170;
 for(const s of gTop(r.skills,uniq(r.card))){const g=RGRADE[s];if(g==null)continue;t+=Array.isArray(g)?Math.round(g[0]*(G_AR[ap[g[1]]]||1)):g}return Math.round(t)}
const gRankNo=r=>Math.max(0,D.rmin.filter(m=>r>=m).length-1);
const gRankImg=(v,note,cls)=>{const n=gRankNo(v);return el('img',{src:D.rb[Math.min(n,D.rb.length-1)],className:cls,alt:rankName(n),title:`종합 랭크 ${rankName(n)} (평가점 ${note} ${v.toLocaleString()})`})};

// ── 이미지로 저장: 앱의 병합 캡처(세로로 이어 붙인 상세 화면)와 비슷한 한 장 ──
// 폭 1248(병합 캡처와 같음). 머리(캐릭터·스탯·적성) + 스킬 2열 + 왼쪽 위 '시뮬레이터로 만든 화면' 띠(끌 수 없음) + 오른쪽 아래 날짜·코스
const gImg=src=>new Promise(ok=>{if(!src)return ok(null);const i=new Image;i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
function gRound(x,X,Y,W,H,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
// 색·위치는 사용자 육성마 병합 캡처(b 중거리 첫 장, 1248 폭)에서 픽셀로 잰 값
const APT_C={S:'#f2b51c',A:'#f2862e',B:'#ef6fa0',C:'#5cbf3c',D:'#3f9be6',E:'#b463e0',F:'#7a73d6',G:'#9a9a9a'};
const G_WMA={'1':.03,'2':.02,'3':.05},G_WMT='시뮬레이션 · 실제 게임 아님';
function gWater(x,W,H){const a=G_WMA[K.wm]??G_WMA['1'];x.save();x.translate(W/2,H/2);x.rotate(-Math.PI/7);x.font=`24px ${G_FONT}`;x.textAlign='center';x.textBaseline='middle';
 const tw=x.measureText(G_WMT).width+120,R=Math.hypot(W,H)/2+200;for(let y=-R,i=0;y<R;y+=110,i++)for(let X=-R+(i%2)*tw/2;X<R;X+=tw){x.fillStyle=`rgba(70,60,120,${a})`;x.fillText(G_WMT,X,y)}x.restore()}
async function gameCanvas(){await gFont();const L1=gameList(),W=1248,X0=110,X1=1138,rows=Math.ceil(L1.length/2),CY=964,PIT=108,CH=84,areaB=CY+rows*PIT+12,H0=areaB+230,ex=gExtra(),H=H0+ex.h;   // ex: 아래에 붙이는 계승·서포트 카드 (game_extra.js)
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),F=G_FONT,BR='#6f4424';
 const T=(t,X,Y,sz,col,al='left',b=true)=>{x.font=`${b?'bold ':''}${sz}px ${F}`;x.fillStyle=col;x.textAlign=al;x.textBaseline='middle';x.fillText(t,X,Y)};
 const box=(X,Y,w,h,r,fill,stroke,lw=2)=>{gRound(x,X,Y,w,h,r);if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=lw;x.stroke()}};
 const lg=(X,Y,X2,Y2,st)=>{const g=x.createLinearGradient(X,Y,X2,Y2);st.forEach((s,i)=>g.addColorStop(i/(st.length-1),s));return g};
 // 하늘 배경
 x.fillStyle=lg(0,0,0,H0,['rgb(66,142,204)','rgb(118,167,207)']);x.fillRect(0,0,W,H);
 // 판(흰색), 초록 제목 띠
 box(X0,150,X1-X0,H0-210,18,'rgb(250,250,250)');x.save();gRound(x,X0,150,X1-X0,92,18);x.clip();x.fillStyle=lg(0,150,0,242,['rgb(145,214,9)','rgb(120,200,17)','rgb(107,195,12)']);x.fillRect(X0,150,X1-X0,92);x.restore();
 x.lineWidth=6;x.strokeStyle='rgba(60,120,0,.55)';x.font=`bold 42px ${F}`;x.textAlign='center';x.textBaseline='middle';x.strokeText('우마무스메 상세',W/2,196);T('우마무스메 상세',W/2,196,42,'#fff','center');
 // 캐릭터 칸
 x.fillStyle='rgb(239,236,229)';x.fillRect(X0,242,X1-X0,286);const k=CARD[K.card]||[0,'(캐릭터 없음)',''],face=await gImg(D.faces[K.card]);
 x.save();x.beginPath();x.arc(304,380,104,0,7);x.fillStyle='#fff';x.fill();x.clip();if(face)x.drawImage(face,200,276,208,208);x.restore();x.beginPath();x.arc(304,380,104,0,7);x.lineWidth=9;x.strokeStyle='rgb(232,196,106)';x.stroke();
 // 랭크 배지 자리(빈 자리)
 const rn=gRankNo(gRating()),rb=await gImg(D.rb[Math.min(rn,D.rb.length-1)]);if(rb)x.drawImage(rb,452,262,116,116);
 T(k[2]||'',800,296,30,'#5c4a3c','center',false);T(k[1],800,342,36,'#4a3a2c','center');T(`${STYLE[K.st]} · ${courseName(COURSE[L.course.id])}`,800,404,26,'#857565','center',false);
 // 스탯
 const srI=await Promise.all(K.stats.map(v=>gImg(D.sr[Math.min(statNo(+v||1),D.sr.length-1)]))),grI={};for(const g of 'GFEDCBAS')grI[g]=await gImg(D.gr[g]);
 const SN=['스피드','스태미나','파워','근성','지능'],sx=130,sw=988,cw5=sw/5;box(sx,548,sw,120,14,'#fff','rgb(121,214,38)',4);x.save();gRound(x,sx,548,sw,120,14);x.clip();x.fillStyle='rgb(121,214,38)';x.fillRect(sx,548,sw,42);x.restore();
 for(let i=0;i<5;i++){const X=sx+i*cw5;T(SN[i],X+cw5/2+16,569,28,'#fff','center');if(i){x.setLineDash([4,4]);x.strokeStyle='rgba(121,214,38,.9)';x.lineWidth=2;x.beginPath();x.moveTo(X,594);x.lineTo(X,664);x.stroke();x.setLineDash([])}
  const si=srI[i];if(si)x.drawImage(si,X+10,598,64,64);T(String(K.stats[i]),X+cw5-14,630,40,BR,'right',false)}
 // 적성
 const ap=kApt(),AR=[['경기장 적성',[['잔디',0],['더트',1]]],['거리 적성',[['단거리',2],['마일',3],['중거리',4],['장거리',5]]],['각질 적성',[['도주',6],['선행',7],['선입',8],['추입',9]]]];
 AR.forEach(([t,a],r)=>{const Y=712+r*59;T(t,222,Y,29,BR,'center');a.forEach(([n,j],q)=>{const X=330+q*194;box(X,Y-22,172,44,9,'rgb(254,248,242)','rgb(224,211,203)',3);T(n,X+70,Y,28,BR,'center',false);(grI[ap[j]]?x.drawImage(grI[ap[j]],X+122,Y-19,38,38):T(ap[j]||'-',X+140,Y+1,32,APT_C[ap[j]]||'#888','center'))})});
 // 탭
 box(128,881,992,54,27,'#fff','rgb(209,207,210)',3);x.save();gRound(x,128,881,992,54,27);x.clip();x.fillStyle=lg(0,881,0,935,['rgb(161,222,5)','rgb(139,211,5)','rgb(100,191,8)']);x.fillRect(128,881,330,54);x.fillStyle='rgb(209,207,210)';x.fillRect(789,885,2,46);x.restore();
 T('스 킬',293,908,34,'#fff','center');T('계 승',624,908,32,BR,'center');T('육성 정보',954,908,32,BR,'center');
 // 스킬 칸 배경과 카드
 box(112,941,1024,areaB-941,10,'rgb(242,242,242)');const ic=await Promise.all(L1.map(s=>gImg(D.icons[D.skills[s][2]])));
 const FILL={w:['rgb(240,239,245)','rgb(220,218,240)','rgb(190,188,212)'],g:['rgb(255,236,160)','rgb(255,210,90)','rgb(255,190,50)'],e:['rgb(255,214,234)','rgb(250,165,210)','rgb(238,132,186)'],u:['rgb(241,253,215)','rgb(194,244,243)','rgb(189,225,255)','rgb(215,195,254)','rgb(255,186,238)']};
 const EDGE={w:'rgb(160,156,189)',g:'rgb(229,160,40)',e:'rgb(222,110,170)',u:'rgb(216,152,212)'};
 L1.forEach((s,i)=>{const X=i%2?629:140,Y=CY+Math.floor(i/2)*PIT,kd=gKind(s);box(X+2,Y+4,472,CH,13,'rgb(180,178,189)');box(X,Y,472,CH,13,lg(X,0,X+472,0,FILL[kd]),EDGE[kd],2);
  x.save();gRound(x,X,Y,472,CH,13);x.clip();x.fillStyle='rgba(255,255,255,.55)';x.fillRect(X,Y,472,4);x.restore();
  box(X+10,Y+15,56,56,6,'rgba(255,255,255,.8)');if(ic[i])x.drawImage(ic[i],X+12,Y+17,52,52);
  let nm=D.skills[s][0];const isU=s==uniq(K.card),mx=472-(isU?190:100);x.font=`bold 28px ${F}`;while(x.measureText(nm).width>mx&&nm.length>2)nm=nm.slice(0,-2)+'…';T(nm,X+80,Y+CH/2+1,28,BR,'left');if(isU)T('Lv '+(K.ulv||4),X+456,Y+CH/2+1,28,BR,'right')});
 // 닫기 버튼
 box(W/2-140,areaB+28,280,70,16,lg(0,areaB+28,0,areaB+98,['#fff','rgb(226,226,232)']),'rgb(170,170,180)',3);T('닫 기',W/2,areaB+63,32,'#4a4a5a','center');
 await gExtraDraw(x,ex,H0,{T,box,lg});
 // 희미한 워터마크: 그림 전체(스킬 카드 위까지)에 비스듬히 반복. 잘라내도 남게. 진하기는 K.wm (1 = 3% 기본, 2 = 2% 더 옅게, 3 = 5%), 끌 수 없음
 gWater(x,W,H);
 // 시뮬레이터 표시(끌 수 없음): 왼쪽 위 띠 + 워터마크. 오른쪽 아래에는 날짜·코스만 작게
 const WM='시뮬레이터로 만든 화면 · 실제 게임 캡처 아님';box(14,14,800,84,14,'rgba(15,15,25,.78)','rgba(255,255,255,.9)',3);T('⚠ '+WM,34,57,36,'#fff');
 T(`${new Date().toISOString().slice(0,10)} · ${courseName(COURSE[L.course.id])} · 시뮬레이터`,W-24,H-24,20,'rgba(255,255,255,.85)','right',false);
 wmEmbed(c);   // 눈에 안 보이는 표시 (wm.js)
 return c}
// 이미지로 저장: 먼저 미리보기 창을 띄우고 [다운로드] [닫기]. 창 높이에 맞춰 줄여 보이고, 그림을 누르면 원래 크기(스크롤)
async function gameSave(){if(!K.card||!gameList().length)return;let c=await gameCanvas(),url=c.toDataURL('image/png'),no=0;const k=CARD[K.card],name=`시뮬_${k[1]}_${STYLE[K.st]}_${new Date().toISOString().slice(0,10)}.png`.replace(/[\\/:*?"<>|]/g,'_');
 const img=el('img',{src:url,alt:'미리보기',title:'누르면 원래 크기 / 화면 맞춤'}),box=el('div',{className:'gpvB'},img),dl=el('button',{className:'main',textContent:'다운로드'}),cl=el('button',{textContent:'닫기'}),tt=el('b',{textContent:`미리보기 ${c.width}×${c.height}`}),
  redo=async()=>{const n=++no;dl.disabled=true;const v=await gameCanvas();if(n!=no)return;c=v;img.src=url=c.toDataURL('image/png');tt.textContent=`미리보기 ${c.width}×${c.height}`;dl.disabled=false},
  ov=el('div',{className:'gpv',role:'dialog',ariaLabel:'이미지 미리보기'},el('div',{className:'gpvT'},tt,...gExtraOpts(redo),dl,cl),box);
 const close=()=>{ov.remove();document.removeEventListener('keydown',esc)},esc=e=>{if(e.key=='Escape')close()};img.onclick=()=>box.classList.toggle('full');
 dl.onclick=()=>{const a=document.createElement('a');a.download=name;a.href=url;a.click()};cl.onclick=close;ov.onclick=e=>{if(e.target==ov)close()};document.addEventListener('keydown',esc);document.body.append(ov);return ov}
$('kVPh').onclick=()=>setKView('ph');$('kVGame').onclick=()=>setKView('game');$('kGameSave').onclick=()=>gameSave();
if(!G_WMA[K.wm])K.wm='1';$('kWm').value=K.wm;$('kWm').onchange=()=>{K.wm=$('kWm').value;kSave()};
$('kWmChk').onclick=()=>$('kWmFile').click();$('kWmFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const o=$('kWmOut');o.textContent='검사 중… (5초쯤 걸립니다)';try{const r=await wmCheckFile(f);o.textContent=`${f.name}: 시뮬레이터 표시 ${r.verdict} (점수 ${r.z}, 7 이상 있음 · 5.5~7 불확실)`;o.dataset.v=r.verdict}catch(er){o.textContent='검사 실패: '+er.message}};
