// 레이스 보기: 자세히 보기. 전체 표(말마다 한 줄)와 한 마리 상세. 둘 다 state() 의 같은 값을 쓰고 재생과 같이 움직인다
let detailOn=false;const PH=['초반','중반','종반','스퍼트 구간'],AL=v=>'GFEDCBAS'[v-1]||'-';
const DCOL=[['순위',''],['말',''],['차이','r'],['속도','r'],['목표 속도','r'],['가속','r'],['HP','r'],['레인','r'],['앞 막힘',''],['구간',''],['상태',''],['발동 중 스킬',''],['남은 거리','r']];
function setDetail(on){detailOn=on;$('detail').hidden=!on;$('detailBtn').className=on?'on':'';if(on&&R){buildDetail();draw(0);$('detail').scrollIntoView({block:'nearest'})}}
function buildDetail(){$('dhead').replaceChildren(...DCOL.map(([n,c])=>{const th=document.createElement('th');th.textContent=n;th.className=c;return th}));$('dbody').replaceChildren();
 for(let j=0;j<N;j++){const r=$('dbody').insertRow();r.tabIndex=0;DCOL.forEach(([_,c])=>{r.insertCell().className=c});r.onclick=()=>pick(+r.dataset.i);r.onkeydown=e=>{if(e.key=='Enter')r.onclick()}}}
const na='<span class="na" title="엔진 기록에 없는 값">없음</span>';
const chip=(s,bg,fg)=>`<span class="chip" style="background:${bg};color:${fg}">${s}</span>`;
function drawDetail(o){if(!detailOn||!R)return;if($('dbody').rows.length!=N)buildDetail();const lead=o[0].d;
 o.forEach((q,j)=>{const r=$('dbody').rows[j],c=r.cells,z=R.results[q.i];r.dataset.i=q.i;r.className=q.i==sel?'sel':'';
  c[0].textContent=j+1;c[1].innerHTML=`<span class="no" style="background:${COL[q.i][0]};color:${COL[q.i][1]}">${q.i+1}</span>${H[q.i].name}`;
  c[2].textContent=q.done?fmt(z.time):j?'-'+(lead-q.d).toFixed(1)+'m':'선두';
  c[3].textContent=q.done?'':q.v.toFixed(2);c[4].innerHTML=q.done?'':q.vt==null?na:q.vt.toFixed(2);c[5].textContent=q.done?'':(q.acc>=0?'+':'')+q.acc.toFixed(2);
  c[6].textContent=Math.max(0,Math.round(q.hp))+' / '+Math.round(R.hp0[q.i]);c[6].style.color=q.hp<=0?'#c21f1f':'';
  c[7].textContent=q.lane.toFixed(3);c[8].textContent=q.front>=0?(q.front+1)+'번':'';
  c[9].innerHTML=q.done?'골인':q.ph==null?na:PH[q.ph]+(q.sp?' · <b>스퍼트</b>':'');
  c[10].innerHTML=states(q.i).map(s=>chip(ST[s][0],ST[s][1],'#fff')).join('');c[11].innerHTML=skills(q.i).map(s=>chip(skillName(s),'#fff3d6','#6b4700')).join('');
  c[12].textContent=q.done?'':Math.max(0,R.length-q.d).toFixed(0)+'m'});
 drawOne(o)}
// ── 한 마리 상세: 표에서 줄을 누르거나 경기장에서 말을 누르면 그 말 ──
function drawOne(o){const box=$('one');if(sel<0){box.dataset.k='';box.innerHTML='<p class="hint">표에서 줄을 누르면 그 말의 상세가 여기에 나옵니다.</p>';return}
 const q=o.find(x=>x.i==sel),h=H[sel],j=o.indexOf(q),z=R.results[sel],st=[['스피드',h.speed],['스태미나',h.stamina],['파워',h.power],['근성',h.guts],['지능',h.wiz]];
 const used=R.skills.filter(s=>s[0]==sel),act=new Set(skills(sel));
 if(box.dataset.k!=seed+'/'+sel){box.dataset.k=seed+'/'+sel;box.innerHTML=`<div class="oh"><span class="no" style="background:${COL[sel][0]};color:${COL[sel][1]}">${sel+1}</span><b>${h.name}</b> <small>${h.team?`팀 ${h.team} · `:''}${R.gate[sel]}번 게이트 · ${STYLE[h.st]} · ${MOOD[h.mood]||''} · 인기 ${h.pop||'-'}</small></div>
  <div class="ost">${st.map(([n,v])=>`<span><small>${n}</small>${v}</span>`).join('')}</div>
  <div class="oapt"><small>적성</small> 잔디 ${AL(h.ground[0])} 더트 ${AL(h.ground[1])} · 단 ${AL(h.dist[0])} 마 ${AL(h.dist[1])} 중 ${AL(h.dist[2])} 장 ${AL(h.dist[3])} · 도 ${AL(h.styles[0])} 선 ${AL(h.styles[1])} 입 ${AL(h.styles[2])} 추 ${AL(h.styles[3])}</div>
  <div class="onow"></div><canvas id="oneChart"></canvas><div class="osk"></div>`}
 box.querySelector('.onow').innerHTML=[['순위',q.done?(z.order+1)+'착':(j+1)+'위'],['속도',q.v.toFixed(2)+' m/s'],['목표 속도',q.vt==null?na:q.vt.toFixed(2)+' m/s'],['가속',(q.acc>=0?'+':'')+q.acc.toFixed(2)+' m/s²'],['HP',Math.max(0,Math.round(q.hp))+' / '+Math.round(R.hp0[sel])],['레인',q.lane.toFixed(3)],['구간',q.ph==null?na:PH[q.ph]],['라스트 스퍼트',q.sp==null?na:q.sp?'중':(z.spurt>0?Math.round(z.spurt)+'m 부터':'못 함')],['앞 막힘',q.front>=0?(q.front+1)+'번':'없음'],['남은 거리',Math.max(0,R.length-q.d).toFixed(0)+'m'],['상태',states(sel).map(s=>chip(ST[s][0],ST[s][1],'#fff')).join('')||'-']].map(([n,v])=>`<span><small>${n}</small>${v}</span>`).join('');
 // 지금 시각까지 켜진 횟수로 색: 0 번 색 없음, 1 번 채움(on1), 2 번 이상 다른 색(on2)+횟수. 출발 때 켜지는 패시브(s[4])는 아래 줄에 따로
 const skTag=id=>{const u=used.filter(s=>s[1]==id),k=u.filter(s=>s[2]<=t).length;return`<span class="sk ${k>=2?'on2':k?'on1':''}${act.has(id)?' now':''}" title="${u.length?'발동 '+u.length+'번':'이 판에서 안 켜짐'}">${skillName(id)}${k>=2?'<b>×'+k+'</b>':''}${u.length&&!u[0][4]?' <small>'+u.map(s=>fmt(s[2])).join(', ')+'</small>':u.length?'':' <small>미발동</small>'}</span>`};
 const pas=id=>used.some(s=>s[1]==id&&s[4]),ids=h.skills.map(([id])=>id),mainIds=ids.filter(id=>!pas(id)),pasIds=ids.filter(pas);
 box.querySelector('.osk').innerHTML='<small>스킬 (발동 시각) · <span class="sk on1">1번</span> <span class="sk on2">2번 이상</span> <span class="sk">안 켜짐</span></small>'+(mainIds.map(skTag).join('')||' 없음')+(pasIds.length?'<div class="opas"><small>출발 때 켜지는 스킬 '+pasIds.length+'개</small>'+pasIds.map(skTag).join('')+'</div>':'');
 drawOneChart()}
// 속도(초록), 목표 속도(점선), HP 비율(주황)을 시간축으로. 세로 선이 지금 시각
function drawOneChart(){const c=$('oneChart');if(!c)return;const[g,w,h]=ctx(c),T=R.time,n=T.length,v=R.v[sel],vt=R.vt?.[sel],hp=R.hp[sel],h0=R.hp0[sel];let lo=1e9,hi=-1e9;for(let k=0;k<n;k+=2){lo=Math.min(lo,v[k]);hi=Math.max(hi,v[k],vt?vt[k]:0)}lo=Math.max(0,Math.floor(lo-1));hi=Math.ceil(hi+.5);
 const X1=x=>28+x/R.end*(w-34),Y1=y=>h-14-(y-lo)/(hi-lo)*(h-24),Y2=p=>h-14-p*(h-22),end=Math.min(n,T.findIndex(x=>x>R.results[sel].raw)+1||n);
 const line=(a,f,col,dash)=>{g.beginPath();for(let k=0;k<end;k+=2)g.lineTo(X1(T[k]),f(a[k]));g.strokeStyle=col;g.lineWidth=1.4;g.setLineDash(dash||[]);g.stroke();g.setLineDash([])};
 for(const p of[0,1,2]){const a=timeAt(R.length*[0,1/6,2/3][p]);g.fillStyle=['#f4f8f2','#eef5eb','#fbf1df'][p];g.fillRect(X1(a),8,X1(p<2?timeAt(R.length*[1/6,2/3][p]):R.end)-X1(a),h-22)}
 line(hp.map(x=>x/h0),Y2,'#e09a1a');if(vt)line(vt,Y1,'#6b7f68',[4,3]);line(v,Y1,'#2f8f46');
 g.fillStyle='#637060';g.font='10px sans-serif';g.textAlign='right';g.fillText(hi,25,Y1(hi));g.fillText(lo,25,Y1(lo));g.textAlign='right';g.fillText('속도 ─  목표 속도 ┄  HP 비율 ─ (주황)',w-6,4);
 g.fillStyle='#1f2a1f';g.fillRect(X1(t)-1,8,2,h-22);g.font='12px "Malgun Gothic",sans-serif'}
