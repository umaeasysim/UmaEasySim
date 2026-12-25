// 레이스 보기: 2D 그리기 (경기장 전체, 무리 확대, 시간 막대)
function ctx(c){const r=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(c.width!=Math.round(w*r)||c.height!=Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);g.font='12px "Malgun Gothic",sans-serif';g.textBaseline='middle';return[g,w,h]}
// ── 경기장 전체 ──
function P(d,lane){const g=R.path,x=clamp(d/5,0,g.length-1.001),i=x|0,f=x-i,a=g[i],b=g[i+1],u=lerp(a[0],b[0],f)+lane*lerp(a[2],b[2],f),v=-(lerp(a[1],b[1],f)+lane*lerp(a[3],b[3],f)),c=Math.cos(R.rot),s=Math.sin(R.rot);return[u*c-v*s,u*s+v*c]}
// 화면 좌표로 옮기기 전의 평면 좌표. 2.5D 는 세로를 눌러 비스듬히 보이게 하고 높이만큼 올린다(TILT, HK 는 render25.js 가 바꾼다)
let TILT=1,HK=0;const W=(d,l)=>{const[x,y]=P(d,l);return HK?[x,y*TILT-height(d)*HK]:[x,y*TILT]};
let M;function layout(){const c=$('map'),w=c.clientWidth,h=c.clientHeight;let a=1e9,b=-1e9,e=1e9,f=-1e9;for(let d=0;d<=R.length;d+=10)for(const l of[0,R.laneMax]){const[x,y]=W(d,l);a=Math.min(a,x);b=Math.max(b,x);e=Math.min(e,y);f=Math.max(f,y)}
 const k=Math.min((w-60)/(b-a),(h-56)/(f-e));M={k,x:w/2-(a+b)/2*k,y:h/2-(e+f)/2*k}}
const S=(d,l)=>{const[x,y]=W(d,l);return[x*M.k+M.x,y*M.k+M.y]};
function band(g,a,b,l0,l1,fill){g.beginPath();for(let d=a;d<b;d+=5)g.lineTo(...S(d,l0));g.lineTo(...S(b,l0));for(let d=b;d>a;d-=5)g.lineTo(...S(d,l1));g.lineTo(...S(a,l1));g.closePath();g.fillStyle=fill;g.fill()}
function cross(g,d,c,w){g.beginPath();g.moveTo(...S(d,-.25));g.lineTo(...S(d,R.laneMax+.25));g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function lab(g,d,l,s,c='#4b5a48'){const[x,y]=S(d,l);g.fillStyle=c;g.textAlign='center';g.fillText(s,x,y)}
const FACE={},ART={};function loadFace(c){if(D.faces[c]&&!FACE[c]){const m=new Image;m.onload=()=>R&&view0=='race'&&draw(0);m.src=D.faces[c];FACE[c]=m}}
const art=i=>ART[H[i].card]||ART[H[i].chara],face=i=>FACE[H[i].card];
const ready=m=>m&&m.complete&&m.naturalWidth;
// 얼굴은 원형으로, 테두리는 번호 색으로 그리고 번호를 작게 붙인다
function drawFace(g,i,x,y,r){g.save();g.beginPath();g.arc(x,y,r,0,7);g.fillStyle='#fff';g.fill();g.clip();g.drawImage(face(i),x-r,y-r,r*2,r*2);g.restore();g.beginPath();g.arc(x,y,r,0,7);g.lineWidth=i==sel?5:4;g.strokeStyle=i==sel?'#ffb300':'#222';g.stroke();g.lineWidth=2.2;g.strokeStyle=COL[i][0];g.stroke();badge(g,i,x+r*.75,y+r*.75)}
function badge(g,i,x,y){g.beginPath();g.arc(x,y,7,0,7);g.fillStyle=COL[i][0];g.fill();g.lineWidth=1;g.strokeStyle='#222';g.stroke();g.fillStyle=COL[i][1];g.textAlign='center';g.font='bold 10px sans-serif';g.fillText(i+1,x,y+.5);g.font='12px "Malgun Gothic",sans-serif'}
// 직접 만든 그림: 가로로 프레임이 이어진 한 장. 발 위치가 레인에 오도록 그린다
function drawArt(g,i,x,y){const a=art(i),n=a.frames||1,m=a.img,fw=m.naturalWidth/n,h=a.height||56,w=fw/m.naturalHeight*h,k=Math.floor((t+i*.13)*(a.fps||10))%n;g.beginPath();g.ellipse(x,y+9,w*.32,5,0,0,7);g.fillStyle=i==sel?'#ffb300cc':'#0003';g.fill();g.save();g.translate(x,0);if(a.flip)g.scale(-1,1);g.imageSmoothingEnabled=!a.pixel;g.drawImage(m,k*fw,0,fw,m.naturalHeight,-w/2,y+11-h,w,h);g.restore();badge(g,i,x-w*.32,y+6);return[w/2,h]}
function mark(g,i,x,y,r){if(style!='num'&&ready(face(i)))return drawFace(g,i,x,y,r+4);g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=COL[i][0];g.fill();g.lineWidth=i==sel?3:1.4;g.strokeStyle=i==sel?'#ffb300':'#222';g.stroke();g.fillStyle=COL[i][1];g.textAlign='center';g.font='bold 11px sans-serif';g.fillText(i+1,x,y+.5);g.font='12px "Malgun Gothic",sans-serif'}
function drawMap(o){const[g]=ctx($('map')),L=R.length,m=R.laneMax;if(TILT<1){g.save();g.translate(0,8);band(g,0,L,-.12,m+.12,'#8aa384');g.restore()}band(g,0,L,-.12,m+.12,'#fff');band(g,0,L,0,m,'#9ccf92');for(const c of corners)band(g,c.a,Math.min(c.b,L),0,m,'#86c07b');for(const s of slopes)band(g,s.a,Math.min(s.b,L),m,m+.35,s.up?'#d98a4b':'#6fa3d8');
 cross(g,0,'#4b5a48',2);cross(g,L,'#c21f1f',3);lab(g,0,-1.9,'출발');lab(g,L,m+1.9,'골','#c21f1f');for(const c of corners)lab(g,(c.a+Math.min(c.b,L))/2,-2.2,c.n+'코너');
 const w=$('map').clientWidth;g.textAlign='left';let y=$('map').clientHeight-8;g.fillStyle='#d98a4b';g.fillRect(6,y-4,14,6);g.fillStyle='#637060';g.fillText('오르막',24,y);g.fillStyle='#6fa3d8';g.fillRect(70,y-4,14,6);g.fillStyle='#637060';g.fillText('내리막',88,y);
 hit.map=[];for(const q of[...o].reverse().sort((a,b)=>(a.i==sel)-(b.i==sel))){const[x,yy]=S(q.d,q.lane);mark(g,q.i,x,yy,9);hit.map.push([q.i,x,yy])}}
// ── 무리 확대 ──
const hit={map:[],zoom:[]};let off=[0,0];
function view(o,f){const d=o.map(q=>q.d),hi=Math.max(...d),lo=Math.min(...d);let a=lo,b=hi;if(f){a=f.d-18;b=f.d+18;if(hi-f.d<60)b=Math.max(b,hi)}
 const w=Math.max(b-a,14)*1.12+8,ahead=w*.07;return[(a+b)/2+ahead,w+ahead*2]}
function drawZoom(o,dt){const[g,w,h]=ctx($('zoom')),ds=o.map(q=>q.d),f=sel>=0?o.find(q=>q.i==sel):null;
 const[wc,ws]=view(o,f);if(cam===null)off=[0,0];else{const e=Math.exp(-dt*9);off=[off[0]*e,off[1]*e]}span=ws+off[1];cam=wc+off[0];
 const k=w/span,X0=d=>(d-cam)*k+w/2,top=62,bot=h-26,LM=Math.max(R.maxLane+.06,.35),left=R.turn==2||R.turn==4,Y=l=>left?lerp(top,bot,(l+.03)/LM):lerp(bot,top,(l+.03)/LM),a=cam-span/2,b=cam+span/2;
 g.fillStyle='#d9ecd4';g.fillRect(0,top-14,w,bot-top+28);for(const c of corners){g.fillStyle='#c8e2c1';g.fillRect(X0(c.a),top-14,(c.b-c.a)*k,bot-top+28)}
 g.save();g.beginPath();g.rect(0,top-14,w,bot-top+28);g.clip();for(let l=0;l<LM;l+=1/18){g.strokeStyle='#ffffff90';g.lineWidth=1;g.beginPath();g.moveTo(0,Y(l+1/36));g.lineTo(w,Y(l+1/36));g.stroke()}g.restore();
 const st=span>150?50:span>70?20:10;g.textAlign='center';for(let d=Math.ceil(a/st)*st;d<=b;d+=st)if(d>=0){g.strokeStyle='#8fae87';g.beginPath();g.moveTo(X0(d),top-14);g.lineTo(X0(d),bot+14);g.stroke();g.fillStyle='#637060';g.fillText(d<=R.length?d+'m':'',X0(d),h-5)}
 if(b>R.length){g.strokeStyle='#c21f1f';g.lineWidth=4;g.beginPath();g.moveTo(X0(R.length),top-14);g.lineTo(X0(R.length),bot+14);g.stroke()}
 const ry=left?top-14:bot+14;g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.moveTo(0,ry);g.lineTo(w,ry);g.stroke();g.fillStyle='#4b5a48';g.textAlign='left';g.fillText('안쪽',6,left?ry+10:ry-10);g.fillText('바깥쪽',6,left?bot+6:top-6);
 hit.zoom=[];const at={},box=[];for(const q of o)at[q.i]=[X0(q.d),Y(q.lane)];
 for(const q of o)if(q.front>=0&&states(q.i).includes(3)&&at[q.front]){g.strokeStyle='#c21f1f';g.lineWidth=2.5;g.setLineDash([5,3]);g.beginPath();g.moveTo(...at[q.i]);g.lineTo(...at[q.front]);g.stroke();g.setLineDash([])}
 for(const q of[...o].sort((a,b)=>style=='art'?at[a.i][1]-at[b.i][1]:(a.i==sel)-(b.i==sel)||a.d-b.d)){const[x,y]=at[q.i];if(x<-20||x>w+20)continue;if(style=='art'&&art(q.i)){const[aw,ah]=drawArt(g,q.i,x,y);hit.zoom.push([q.i,x,y-ah/3]);box.push([x-aw*.7,y+11-ah,x+aw*.7,y+11]);continue}if(style!='num'&&ready(face(q.i))){drawFace(g,q.i,x,y,16);hit.zoom.push([q.i,x,y]);box.push([x-18,y-18,x+20,y+20]);continue}const L=Math.max(13,2.4*k/2);g.beginPath();g.ellipse(x,y,L,11,0,0,7);g.fillStyle=COL[q.i][0];g.fill();g.lineWidth=q.i==sel?3.5:1.5;g.strokeStyle=q.i==sel?'#ffb300':'#222';g.stroke();g.fillStyle=COL[q.i][1];g.textAlign='center';g.font='bold 13px sans-serif';g.fillText(q.i+1,x,y+.5);g.font='12px "Malgun Gothic",sans-serif';hit.zoom.push([q.i,x,y]);box.push([x-L,y-11,x+L,y+11])}
 for(const[s,c]of[[-1,6],[1,w-6]]){const z=o.filter(q=>s<0?at[q.i][0]<-20:at[q.i][0]>w+20);z.forEach((q,j)=>{const x=c-s*(12+j*26);mark(g,q.i,x,20,10);hit.zoom.push([q.i,x,20])});if(z.length){g.fillStyle='#637060';g.textAlign=s<0?'left':'right';g.fillText(s<0?'◀ 뒤쪽':'앞쪽 ▶',c,38)}}
 const chips=[];for(const q of o){const[x,y]=at[q.i];if(x<0||x>w)continue;const c=states(q.i).filter(BIG).map(s=>[ST[s][0],ST[s][1],'#fff']),k2=skills(q.i);k2.slice(0,2).forEach(s=>c.push([skillName(s),'#fff3d6','#6b4700']));if(k2.length>2)c.push(['+'+(k2.length-2),'#fff3d6','#6b4700']);if(c.length)chips.push([q,x,y,c])}
 for(const[q,x,y,c]of chips){const ws=c.map(z=>g.measureText(z[0]).width+12),W=ws.reduce((a,b)=>a+b+3,-3);let X1=clamp(x-W/2,4,w-W-4),bx=null;
  for(let j=0;j<12&&!bx;j++)for(const y1 of style=='num'?[y-32-j*10,y+14+j*10]:[y-38-j*10,y+22+j*10]){if(y1<2||y1>h-36)continue;const r=[X1,y1,X1+W,y1+18];if(!box.some(z=>r[0]<z[2]+3&&r[2]>z[0]-3&&r[1]<z[3]+1&&r[3]>z[1]-1)){bx=r;break}}
  if(!bx)continue;if(Math.abs(bx[1]+9-y)>(style=='num'?26:34)){const n=q.i+1+'번',e=g.measureText(n).width+12;c.unshift([n,COL[q.i][0],COL[q.i][1]]);ws.unshift(e);bx[0]=Math.max(4,bx[0]-e-3)}box.push(bx);if(Math.abs(bx[1]+9-y)>36){g.strokeStyle='#5559';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x,bx[1]>y?bx[1]:bx[3]);g.stroke()}
  let p=bx[0];c.forEach((z,j)=>{g.fillStyle=z[1];g.beginPath();g.roundRect(p,bx[1],ws[j],18,5);g.fill();if(z[2]!='#fff'){g.strokeStyle='#d9a441';g.lineWidth=1;g.stroke()}g.fillStyle=z[2];g.textAlign='left';g.fillText(z[0],p+6,bx[1]+9.5);p+=ws[j]+3})}
 $('ztitle').textContent=f?`${sel+1}번 ${H[sel].name} 따라가기`:'무리 확대'}
// ── 시간 막대 ──
const PAD=8,tx=(x,w)=>PAD+x/R.end*(w-2*PAD);
function drawTl(){const[g,w,h]=ctx($('tl')),L=R.length,T=[0,timeAt(L/6),timeAt(L*2/3),R.end],C=['#dcebd8','#c3ddbb','#f3d6a4'],nm=['초반','중반','종반'];for(let i=0;i<3;i++){const a=tx(T[i],w),b=tx(T[i+1],w);g.fillStyle=C[i];g.fillRect(a,20,b-a-1,20);g.fillStyle='#3d4b3a';g.textAlign='left';g.fillText(nm[i],a+6,30.5)}
 g.textAlign='left';g.fillStyle='#637060';for(const c of corners){const a=tx(timeAt(c.a),w),b=tx(timeAt(Math.min(c.b,L)),w);g.fillStyle='#86c07b';g.fillRect(a,44,b-a-1,5);g.fillStyle='#637060';g.textAlign='center';g.fillText(c.n+'코너',(a+b)/2,60)}
 for(const s of R.skills)if(!s[4]&&(sel<0||s[0]==sel)){g.fillStyle=sel<0?'#b8860b88':'#b8860b';g.fillRect(tx(s[2],w)-1,8,2,10)}
 const x=tx(t,w);g.fillStyle='#1f2a1f';g.fillRect(x-1,4,2,46);g.beginPath();g.arc(x,6,5,0,7);g.fill()}
// 그리는 쪽을 바꿀 수 있게 한 곳에 모은다. 입체(2.5D) 그리기를 만들면 같은 모양의 객체로 바꿔 끼운다
let renderer={map:drawMap,zoom:drawZoom,timeline:drawTl};
