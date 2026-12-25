// 레이스 보기: 2.5D 그리기(비스듬히 내려다본 경기장, 높이만큼 올림)와 높낮이 그래프
// 2D 와 같은 그리기 함수를 쓰고 좌표 바꾸기(TILT, HK)만 다르다. 완전한 3D 는 아니다
const VIEWS3={'2d':{name:'2D',tilt:1,hk:0},'25d':{name:'2.5D',tilt:.55,hk:14}};
let mode3=store.raw('mapMode')||'2d';
const renderer2d=renderer;
function setMode3(k){mode3=VIEWS3[k]?k:'2d';const v=VIEWS3[mode3];TILT=v.tilt;HK=R&&R.hasH?v.hk:0;store.setRaw('mapMode',mode3);
 renderer={...renderer2d,elev:drawElev};$('mapMode').replaceChildren(...Object.entries(VIEWS3).map(([k,x])=>{const b=document.createElement('button');b.textContent=x.name;b.className=k==mode3?'on':'';b.style.marginLeft='4px';b.onclick=()=>{setMode3(k);if(R){layout();draw(0)}};return b}))}
// ── 높낮이 그래프: 가로 거리, 세로 높이. 오르막·내리막 구간 색, 코너, 말 위치 ──
function drawElev(o){const c=$('elev');if(!R.hasH){c.hidden=true;return}c.hidden=false;const[g,w,h]=ctx(c),L=R.length,pad=[30,8,14,16];let lo=1e9,hi=-1e9;for(let d=0;d<=L;d+=5){const y=height(d);lo=Math.min(lo,y);hi=Math.max(hi,y)}
 const rg=Math.max(hi-lo,1),X1=d=>pad[0]+d/L*(w-pad[0]-pad[1]),Y1=y=>h-pad[3]-(y-lo)/rg*(h-pad[2]-pad[3]);
 for(const c2 of corners){g.fillStyle='#eef5eb';g.fillRect(X1(c2.a),pad[2]-6,X1(Math.min(c2.b,L))-X1(c2.a),h-pad[2]-pad[3]+6)}
 const area=(a,b,col)=>{g.beginPath();g.moveTo(X1(a),h-pad[3]);for(let d=a;d<=b;d+=5)g.lineTo(X1(d),Y1(height(d)));g.lineTo(X1(b),Y1(height(b)));g.lineTo(X1(b),h-pad[3]);g.closePath();g.fillStyle=col;g.fill()};
 area(0,L,'#cfe3c8');for(const s of slopes)area(s.a,Math.min(s.b,L),s.up?'#e9b48a':'#a9c8ea');
 g.beginPath();for(let d=0;d<=L;d+=5)g.lineTo(X1(d),Y1(height(d)));g.strokeStyle='#4b5a48';g.lineWidth=1.5;g.stroke();
 g.fillStyle='#637060';g.font='11px "Malgun Gothic",sans-serif';g.textAlign='right';g.fillText(hi.toFixed(1)+'m',pad[0]-3,Y1(hi));g.fillText(lo.toFixed(1)+'m',pad[0]-3,Y1(lo));g.textAlign='center';
 for(let d=0;d<=L;d+=L>2000?400:200)g.fillText(d+'m',X1(d),h-5);
 for(const s of slopes){const a=s.a,b=Math.min(s.b,L);g.fillStyle=s.up?'#a3541c':'#2b62a3';g.fillText(s.up?'▲':'▼',(X1(a)+X1(b))/2,pad[2]-4)}
 g.strokeStyle='#c21f1f';g.lineWidth=2;g.beginPath();g.moveTo(X1(L),pad[2]-6);g.lineTo(X1(L),h-pad[3]);g.stroke();
 for(const q of[...o].reverse().sort((a,b)=>(a.i==sel)-(b.i==sel))){const d=clamp(q.d,0,L);mark(g,q.i,X1(d),Y1(height(d))-7,q.i==sel?8:6.5)}
 g.font='12px "Malgun Gothic",sans-serif'}
