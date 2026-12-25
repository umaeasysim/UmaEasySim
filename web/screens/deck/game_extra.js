// ── 이미지 저장에 붙이는 부분: 계승 우마무스메, 서포트 카드 ── (game.js 의 gameCanvas·gameSave 가 부른다)
// 기존 판('닫 기' 버튼까지)은 그대로 두고 그 아래에 둘째 판으로 그린다. 캡처 읽기는 '닫기' 버튼에서 스킬 목록을 끝내므로 이 부분을 스킬로 읽지 않는다
// 틀·띠·선은 직접 그린다. 얼굴과 카드 그림은 원본(128px)보다 크게 늘리지 않는다. 카드 등급은 카드 그림에 들어 있고, 한계돌파 수는 자료에 없어 넣지 않는다
// 끄고 켜기는 K.noPar, K.noSup 에 남는다 (없으면 켬)
const GX={X0:110,X1:1138,GAP:24,PAD:20,BAR:46,FAM:228,CARD:128,CG:32,RG:20};
const gxHas={par:()=>K.par.some(p=>CARD[p]),sup:()=>K.sup.some(s=>SUP[s])};
// 무엇을 그릴지와 늘어나는 높이. 넣을 것이 없으면 h 는 0 (지금과 같은 그림)
function gExtra(){const par=!K.noPar&&gxHas.par(),sup=!K.noSup&&gxHas.sup(),n=K.sup.length,per=n>6?Math.ceil(n/2):6,rows=Math.ceil(n/per);
 const hp=par?GX.BAR+12+GX.FAM:0,hs=sup?GX.BAR+16+rows*GX.CARD+(rows-1)*GX.RG:0,ph=par||sup?GX.PAD+hp+(par&&sup?22:0)+hs+GX.PAD+4:0;
 return{par,sup,per,ph,h:ph?ph+GX.GAP:0}}
// H0 = 기존 그림의 높이. 기존 판의 아래 끝은 H0-60. d = gameCanvas 의 그리기 도구 {T, box, lg}
async function gExtraDraw(x,ex,H0,{T,box,lg}){if(!ex.h)return;const{X0,X1,PAD,BAR}=GX,L0=X0+PAD,R0=X1-PAD;let y=H0-60+GX.GAP;box(X0,y,X1-X0,ex.ph,18,'rgb(250,250,250)');y+=PAD;
 const bar=t=>{box(L0,y,R0-L0,BAR,8,lg(0,y,0,y+BAR,['rgb(145,214,9)','rgb(120,200,17)','rgb(107,195,12)']));x.lineWidth=5;x.lineJoin='round';x.strokeStyle='rgba(60,120,0,.55)';x.font=`bold 28px ${G_FONT}`;x.textAlign='left';x.textBaseline='middle';x.strokeText(t,L0+18,y+BAR/2+1);T(t,L0+18,y+BAR/2+1,28,'#fff');y+=BAR};
 const dash=f=>{x.save();x.setLineDash([9,7]);x.lineWidth=3;x.strokeStyle='rgb(190,188,205)';f();x.stroke();x.restore()};
 // 얼굴: 지름 d 인 원. 그림(가슴 위 모습)을 원본 크기로 두고 원으로 잘라 얼굴이 크게 보이게 한다. 귀가 잘리지 않게 조금 내려 그린다
 const face=(im,id,cx,cy,d)=>{const r=d/2;x.beginPath();x.arc(cx,cy,r,0,7);x.fillStyle=id?'rgb(240,239,248)':'rgb(245,245,247)';x.fill();if(!id)return dash(()=>{x.beginPath();x.arc(cx,cy,r-1,0,7)});
  if(im){const s=im.width;x.save();x.beginPath();x.arc(cx,cy,r,0,7);x.clip();x.drawImage(im,Math.round(cx-s/2),Math.round(cy-r+d*.07),s,s);x.restore()}
  x.beginPath();x.arc(cx,cy,r,0,7);x.lineWidth=6;x.strokeStyle='rgb(198,196,220)';x.stroke();x.beginPath();x.arc(cx,cy,r+3,0,7);x.lineWidth=1.5;x.strokeStyle='rgb(150,147,182)';x.stroke()};
 if(ex.par){bar('계승 우마무스메');y+=12;const w=(R0-L0-20)/2,im=await Promise.all(K.par.map(p=>gImg(D.faces[p])));
  PAR_FAM.forEach(([,p,g],k)=>{const X=L0+k*(w+20),C=k?'rgb(255,105,180)':'rgb(38,176,255)',px=X+132,py=y+114,gx=X+w-122,gy=[y+62,y+166],mx=(px+60+gx-46)/2;box(X+2,y+2,w-4,GX.FAM-4,12,'#fff',C,4);
   // 'N 명째' 꼬리표 (오른쪽 끝이 비스듬함)
   x.save();gRound(x,X,y,w,GX.FAM,14);x.clip();x.beginPath();x.moveTo(X,y);x.lineTo(X+136,y);x.lineTo(X+120,y+40);x.lineTo(X,y+40);x.closePath();x.fillStyle=C;x.fill();x.restore();T(`${k+1} 명째`,X+62,y+21,25,'#fff','center');
   x.strokeStyle='rgb(203,203,203)';x.lineWidth=5;x.lineJoin='miter';x.beginPath();x.moveTo(px,py);x.lineTo(mx,py);x.moveTo(gx,gy[0]);x.lineTo(mx,gy[0]);x.lineTo(mx,gy[1]);x.lineTo(gx,gy[1]);x.stroke();
   face(im[p],CARD[K.par[p]]&&K.par[p],px,py,120);g.forEach((i,q)=>face(im[i],CARD[K.par[i]]&&K.par[i],gx,gy[q],92))});y+=GX.FAM}
 if(ex.sup){if(ex.par)y+=22;bar('서포트 카드');y+=16;const S=GX.CARD,im=await Promise.all(K.sup.map(s=>gImg(D.supi?.[s]))),W=ex.per*S+(ex.per-1)*GX.CG,X=Math.round((X0+X1-W)/2);
  K.sup.forEach((s,i)=>{const c=SUP[s],cx=X+i%ex.per*(S+GX.CG),cy=y+Math.floor(i/ex.per)*(S+GX.RG);if(!c){box(cx,cy,S,S,14,'rgb(242,242,244)');return dash(()=>gRound(x,cx+2,cy+2,S-4,S-4,13))}
   if(im[i])x.drawImage(im[i],cx,cy,S,S);else{box(cx+2,cy+2,S-4,S-4,13,'#fff','rgb(190,188,205)',4);T(RAR[c[3]],cx+12,cy+24,24,'#6f4424');T(c[1].length>7?c[1].slice(0,6)+'…':c[1],cx+S/2,cy+76,17,'#6f4424','center')}
   // 종류 아이콘: 고르기 창과 같은 그림(TYC, 24×24 좌표)
   const t=TYC[c[6]];if(t){const z=36,ix=cx+S-z+3,iy=cy-3;box(ix,iy,z,z,9,t[0],'#fff',3);x.save();x.translate(ix+4,iy+4);x.scale((z-8)/24,(z-8)/24);x.lineWidth=2.4;x.lineCap=x.lineJoin='round';x.strokeStyle='#fff';x.stroke(new Path2D(t[1]));x.restore()}})}}
// 미리보기 창의 선택 둘. 바꾸면 기억하고 redo() 로 그림을 다시 만든다. 덱에 넣은 것이 없으면 누를 수 없다
function gExtraOpts(redo){return[['인자 계승 넣기','noPar','par','인자 계승'],['서포트 카드 넣기','noSup','sup','서포트 카드']].map(([t,k,h,n])=>{const has=gxHas[h](),b=el('input',{type:'checkbox',checked:has&&!K[k],disabled:!has});b.onchange=()=>{K[k]=!b.checked;kSave();redo()};
 return el('label',{className:'opt',title:has?`그림 아래에 ${n} 칸을 붙입니다.`:`더미 제작의 ${n} 칸이 비어 있습니다.`,style:'display:inline-flex;align-items:center;gap:4px'+(has?'':';opacity:.5')},b,' '+t)})}
