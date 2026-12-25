// ── 인자 설계 (육성 계획 탭) ── 6세대 가계도, 적성 개조 확률, 유전자 인자, 말마다의 카드 덱, 역설계
// 안의 짧은 이름이 다른 화면과 겹치지 않게 통째로 IH 하나에 넣는다. 바깥과 이름이 겹치는 것만 g 로 받는다. 화면 id 는 모두 ih_ 로 시작하고, 안의 $('tree') 는 #ih_tree 다
// 칸 번호: 1 육성마, 2~3 부모, 4~7 조부모, 8~15 증조, 16~31 고조, 32~63 현조. i 의 부모는 2i, 2i+1. 칸 2~7 은 더미 제작의 K.par[0..5] 와 같다
// st = {n:{칸:{c 의상, r 적색 인자 적성, s 별, g[유전자 적성], aff 직접 넣은 상성, w 공통 우승}}, t[적성마다 목표 등급], go[자동 목표], R[발동률], sk[목표 스킬], mx 별 상한, keep, hg{적성:가진 유전자}, gx,
//       d{칸:[카드 6]}, pl{칸:[후보 4]}, lk{칸:[꼭 넣을 카드]}, ow{칸:[따로 얻는 스킬]}}
// 카드 덱 계산은 덱 짜기(deckplan.js)의 dzFill·dzGain·dzRank·dzCombos 를 그대로 쓴다(asDz). 마신은 계획 코스의 마신표 값, 없는 카드 목록도 덱 짜기와 함께 쓴다
// 상성 자료(IH_REL, IH_MEM)는 inherit_data.js. 게임 규칙의 근거: 시작 적성은 별 1·4·7·10개에 1~4단계(A까지), 4월 계승은 발동마다 1단계(S까지), 유전자 인자는 조상 별 12개 확정, 6개 이상 약 40%
const IH=(g=>{
const $=i=>g.$('ih_'+i),roots=[g.$('ih'),...document.querySelectorAll('dialog.ihd')],qa=q=>roots.flatMap(r=>[...r.querySelectorAll(q)]),on=(k,f)=>roots.forEach(r=>r.addEventListener(k,f)),GR=['G','F','E','D','C','B','A','S'],A=6,S=7;
const APT=['잔디','더트','단거리','마일','중거리','장거리','도주','선행','선입','추입'],SH=['잔','더','단','마','중','장','도','선','입','추'],ROWS=[['바',[0,1]],['거리',[2,3,4,5]],['각질',[6,7,8,9]]];
const GCOL=['#8d8477','#8d7355','#a8603a','#b85a1a','#8a6d00','#1f73b8','#c93a72','#7a3fc0'];
const GEN=['육성마','부모','조부모','증조','고조','현조'],gen=i=>31-Math.clz32(i),label=i=>i==1?'육성마':`${GEN[gen(i)]} ${i-(1<<gen(i))+1}`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),clone=x=>JSON.parse(JSON.stringify(x));
// 한국에 나온 의상만 [의상, 캐릭터, 의상 이름, 적성 10칸]
const CARDS=D.cards.filter(c=>c[5]).map(c=>[c[0],c[0]/100|0,c[2].replace(/^\[|\]$/g,''),c[3]]),CARD=Object.fromEntries(CARDS.map(c=>[c[0],c])),CH=Object.fromEntries(D.cards.filter(c=>c[5]).map(c=>[c[0]/100|0,c[1]])),REL=IH_REL,MEM=IH_MEM,GRP=Object.fromEntries(Object.entries(MEM).map(([k,v])=>[k,new Set(v)]));
const goCo=()=>{const c=COURSE[L.course.id];return[c[3]-1,dIdx(c)]}; // 계획 코스의 마장과 거리
// 조상(부모~현조)이 뛸 적성의 가장 낮은 등급. 잔디, 더트, 단, 마, 중, 장 순서이고 -1 은 보지 않는다. G1 을 여러 거리에서 이겨야 하므로 더트는 D, 마일은 C 까지 봐준다
const RUN0=[5,3,-1,4,5,5];
const node=()=>({c:0,r:-1,s:0,g:[],aff:null,w:0}),blank=()=>({n:{},t:Array(10).fill(-1),go:[...goCo(),7,6],R:[1,3,5,.5],run:[...RUN0]});
let st=blank(),name='',lib=[],past=[],tab=0;
const N=i=>st.n[i]||node(),chOf=i=>CARD[N(i).c]?.[1]||0,nm=c=>CH[CARD[c]?.[1]]||'',edit=i=>st.n[i]??=node();

// ── 상성 ──
const memo=new Map;
function common(a,b,c){if(!a||!b||a==b||a==c||b==c)return 0;c||=0;let x=a,y=b,z=c,w;if(x>y){w=x;x=y;y=w}if(y>z){w=y;y=z;z=w}if(x>y){w=x;x=y;y=w}const k=(z*1e5+y)*1e5+x;let v=memo.get(k);if(v==null){v=0;for(const t of MEM[a]||[])if(GRP[b]?.has(t)&&(!c||GRP[c]?.has(t)))v+=REL[t]||0;memo.set(k,v)}return v}
const pair=(a,b)=>common(a,b),triple=(a,b,c)=>c&&b&&a?common(a,b,c):0;
function score(ch=chOf){const[t,p,q]=[1,2,3].map(ch);let v=pair(t,p)+pair(t,q)+pair(p,q);for(let i=4;i<8;i++)v+=triple(t,ch(i>>1),ch(i))+(ch(i)?3*N(i).w:0);return v}
function affAuto(i,ch=chOf){const t=ch(1);if(!ch(i))return 0;if(i>7)return pair(ch(i>>1),ch(i));if(i>3)return triple(t,ch(i>>1),ch(i))+3*N(i).w;return pair(t,ch(i))+pair(ch(2),ch(3))+[2*i,2*i+1].reduce((s,g)=>s+triple(t,ch(i),ch(g))+(ch(g)?3*N(g).w:0),0)}
const aff=i=>N(i).aff??affAuto(i);
const clash=(i,c)=>{const u=[i^1];for(let k=i>>1;k;k>>=1)u.push(k);return i>1&&u.some(k=>k>1||i<8?chOf(k)==c:0)};

// ── 적성 ──
const up=n=>n>=10?4:n>=7?3:n>=4?2:n>=1?1:0,lift=(b,n)=>b>=A?b:Math.min(A,b+up(n));
const six=i=>[2*i,2*i+1,4*i,4*i+1,4*i+2,4*i+3].filter(k=>k<64);
const starsOf=(i,a)=>six(i).reduce((s,k)=>s+(N(k).r==a?N(k).s:0),0);
const base=(i,a)=>{const c=CARD[N(i).c];return c?Math.min(A,GR.indexOf(c[3][a])):0},start=(i,a)=>lift(base(i,a),starsOf(i,a));
const rate=(i,r,s,a)=>r!=a||!s?0:Math.min(1,st.R[s-1]/100*(1+aff(i)/100)*(i>3?st.R[3]:1));
// 인자 배치 reds=[[적성,별]×6] 에서 목표 t 이상이 될 확률
function chance(a,t,gene,reds,af,b0=base(1,a)){let n=0,d=[1];reds.forEach(([r,s])=>{if(r==a)n+=s});const s0=lift(b0,n);for(let e=0;e<2;e++)reds.forEach(([r,s],k)=>{if(r!=a||!s)return;const p=Math.min(1,st.R[s-1]/100*(1+af[k]/100)*(k>1?st.R[3]:1)),m=Array(d.length+1).fill(0);d.forEach((q,i)=>{m[i]+=q*(1-p);m[i+1]+=q*p});d=m});return Math.min(1,d.reduce((x,q,i)=>x+(Math.min(S,s0+i+gene)>=t?q:0),0))}
const reds=()=>[2,3,4,5,6,7].map(i=>[N(i).r,N(i).r<0?0:N(i).s]),affs=()=>[2,3,4,5,6,7].map(aff);
const genes=a=>[2,3,4,5,6,7].reduce((s,i)=>s+N(i).g.filter(g=>g==a).length,0),goals=()=>st.t.map((t,a)=>[a,t]).filter(x=>x[1]>=0),lack=()=>goals().filter(([a,t])=>base(1,a)<t);
const pc=p=>p>1-1e-9?'100%':p<=0?'0%':p<.001?'0.1% 미만':(p*100).toFixed(p<.1?1:0)+'%',tier=p=>p>1-1e-9?'편하게':p>=.5?'보통':p>0?'쥐어짜기':'불가';

// ── 저장 ──
const DB=g.store.get('ih')||{},store=(k,v)=>{if(v===undefined)return DB[k];DB[k]=v;g.store.set('ih',DB)};
const mem1=()=>JSON.stringify([st,name,dzZ.no]),back1=s=>{let no;[st,name,no]=JSON.parse(s);dzZ.no=no;dzKeep()};
function commit(f){past.push(mem1());if(past.length>60)past.shift();f();draw()}
// 알림: 창이 열려 있으면 그 안에, 아니면 화면 아래에
const say=s=>{const d=roots.find(x=>x.open);if(!d)return lxToast(s);let p=d.querySelector('.ihSay');if(!p)d.querySelector('.cap').after(p=el('p',{className:'ihSay',role:'status'}));p.textContent=s;clearTimeout(tm);tm=setTimeout(()=>p.remove(),4000)};let tm;

// ── 그리기 ──
const face=(c,k='')=>c&&D.faces[c]?`<img class="f ${k}" src="${imgUrl(D.faces,c)}" alt="" loading="lazy" draggable="false">`:`<i class="f ${k}"></i>`;
const mini=(get,b)=>`<span class="mini">${APT.map((x,a)=>{const g=get(a);return`<span class="${g>b(a)?'up':''}" title="${x}">${SH[a]}<b style="color:${GCOL[g]}">${GR[g]}</b></span>`}).join('')}</span>`;
function spark(i){const n=N(i),g=gen(i),has=n.r>=0&&n.s;return`<button class="sk ${has?'has':''}" data-spark="${i}" aria-label="${label(i)} 인자" title="${label(i)} ${esc(nm(n.c))}">${g>4&&n.c?face(n.c):''}${has?(g>3?SH[n.r]+' ★'+n.s:APT[n.r]+' '+'★'.repeat(n.s)):g>4?'☆':g>3?'+':'인자 넣기'}${n.g.map(x=>`<span class="ge" title="유전자 인자">${SH[x]}유전</span>`).join('')}</button>`}
function card(i){const n=N(i),g=gen(i),c=CARD[n.c],low=c&&n.r>=0&&n.s&&start(i,n.r)<A;
 return`<div class="n ${c?'':'none'}" data-n="${i}" draggable="${!!c}"><button class="who" data-pick="${i}" title="${c?esc(nm(n.c)+' '+c[2]):label(i)}">${face(n.c)}<span><b>${c?esc(nm(n.c)):g>2?GEN[g]:label(i)+' 고르기'}</b>${c&&g<3?`<small>${esc(c[2])}</small>`:''}</span>${c&&g<3?`<u title="상성(추정)">♡ ${aff(i)}</u>`:''}</button>${g<4?mini(a=>c?start(i,a):0,a=>c?base(i,a):0):''}${spark(i)}${low?`<span class="need" title="적성 인자는 그 적성이 A 이상으로 끝나야 붙어요. 지금 가계에서는 ${GR[start(i,n.r)]}로 시작해요">${g>3?'A 부족':`${SH[n.r]} ${GR[start(i,n.r)]} 시작, A 필요`}</span>`:''}</div>`}
function goHtml(){const o=(k,L)=>`<select data-go="${k}" aria-label="목표 조건">${L.map(([v,t])=>`<option value="${v}" ${v==st.go[k]?'selected':''}>${t}</option>`).join('')}</select>`,z=x=>x.map(a=>[a,APT[a]]);return`<label class="evs">대회 <select data-ev><option value="">직접 고른 코스</option>${D.events.map((e,i)=>`<option value="${i}" ${i==evIdx()?'selected':''}>${esc(e[0])} (${esc(e[6])})</option>`).join('')}</select></label><small>계획 코스: ${esc(courseName(COURSE[L.course.id]))}</small><button data-fit>목표를 이 코스에 맞추기</button><b>목표 자동으로 정하기</b>${o(0,z([0,1]))}${o(1,z([2,3,4,5]))}${o(2,z([6,7,8,9]))}${o(3,[[6,'모두 A'],[7,'거리 S'],[10,'마장·거리 S'],[9,'모두 S']])}`}
function draw(){store('st',st);store('name',name);if(view0!='ih')return;vc();
 $('vTree').hidden=rev;$('vRev').hidden=!rev;$('mTree').className=rev?'':'on';$('mRev').className=rev?'on':'';$('mTree').ariaPressed=!rev;$('mRev').ariaPressed=rev;$('tree').style.zoom=Z;$('zN').textContent=Math.round(Z*100)+'%';if(rev)drawRev();
 const c=CARD[N(1).c],v=score(),any=chOf(1)&&(chOf(2)||chOf(3));
 $('tr').innerHTML=face(N(1).c)+`<span><small>육성마</small><b>${c?esc(nm(c[0])):'눌러서 고르기'}</b><small>${c?esc(c[2]):''}</small></span>`;
 $('compat').className='compat '+(any?v>150?'g2':v>50?'g1':'g0':'');$('compat').innerHTML=any&&!MEM[chOf(1)]?'<span>이 캐릭터의 상성 자료가 아직 없어요</span>':any?`<span>전체 상성</span>${v>150?'◎':v>50?'○':'△'} ${v}`:'<span>전체 상성</span>-';
 $('apts').innerHTML=ROWS.map(([r,x])=>`<div><i>${r}</i>${x.map(a=>{const b=base(1,a),s=start(1,a);return`<label class="apt ${st.t[a]>=0?'goal':''}">${APT[a]}<b style="color:${GCOL[b]}">${c?GR[b]:'-'}</b>${s>b&&c?`<em>→<b style="color:${GCOL[s]}">${GR[s]}</b></em>`:''}<select data-goal="${a}" aria-label="${APT[a]} 목표"><option value="-1">목표</option>${GR.map((g,k)=>`<option value="${k}" ${k==st.t[a]?'selected':''}>${g}</option>`).slice(1).reverse().join('')}</select></label>`}).join('')}</div>`).join('');
 $('auto').innerHTML=goHtml();
 $('tree').innerHTML=[1,2,3,4].map(g=>`<div class="gen g${g}" style="grid-template-columns:repeat(${1<<g},minmax(0,1fr))">${Array.from({length:1<<g},(_,k)=>card((1<<g)+k)).join('')}</div>`).join('')+`<div class="gen g5" style="grid-template-columns:repeat(16,minmax(0,1fr));margin-top:-8px">${Array.from({length:16},(_,k)=>`<div class="pr">${spark(32+2*k)}${spark(33+2*k)}</div>`).join('')}</div>`;
 drawGuide();drawRes();drawList();drawDeep();drawDeck();if(!rev)drawAnc();
 $('cur').textContent=name||(st.ex?'예시':'이름 없는 설계도');$('undo').disabled=!past.length;
 $('rules').innerHTML=['적성 ★1 발동률 %','적성 ★2 발동률 %','적성 ★3 발동률 %','조부모 배수'].map((l,k)=>`<label>${l}<input type="number" step="0.1" min="0" data-rule="${k}" value="${st.R[k]}"></label>`).join('');}
// ── 적성 개조 안내: 적색 인자를 어떤 적성으로 별 몇 개 받아야 하는지. 유전자는 하나가 4월 계승에서 한 번 발동해 1단계 오른다고 본다 ──
const hold=a=>st.hg?.[a]??genes(a),holdP=a=>st.hg?.[a]??(st.keep?genes(a):0),gSel=(a,v)=>`<label class="gl2">${APT[a]} <select data-hg="${a}" aria-label="${APT[a]} 유전자 인자 수">${[0,1,2,3,4,5,6].map(k=>`<option value="${k}" ${k==v?'selected':''}>${k}개</option>`).join('')}</select></label>`,TH=[0,1,4,7,10];
const split=(n,m)=>Array.from({length:6},(_,k)=>Math.max(0,Math.min(m,n-k*m)));// 확률이 두 배인 부모 칸부터 큰 별로
const sTxt=(n,m)=>{const x=split(n,m).filter(Boolean),o=[];for(const s of[3,2,1]){const c=x.filter(v=>v==s).length;if(c)o.push(`★${s} ${c}명`)}return o.join(' + ')||'없음'};
function guide(a,t,now,gnow){const b=base(1,a),m=st.mx==2?2:3,f=affs(),d=t-b,best=[10,7,4,1,0].find(n=>n==0||up(n)>up(n-1)&&b+up(n)<=A)||0,left=Math.max(0,t-lift(b,best)),cols=[...new Set([0,1,2,...(left>2?[left]:[]),Math.min(gnow,d)])].sort((x,y)=>x-y).slice(0,5);
 let ns=[0,...TH.slice(1).filter(n=>n<=best)];if(left)ns.push(...[12,15,18].filter(n=>n>best&&n<=6*m));ns=ns.filter(n=>n<=6*m);const at=[...ns].reverse().find(n=>n<=now)??0;
 const P=(n,g)=>chance(a,t,g,split(n,m).map(s=>[s?a:-1,s]),f);
 const sureL=[];for(let g=0;g<=6&&sureL.length<4;g++){const n=TH.find(n=>Math.min(S,lift(b,n)+g)>=t);if(n!=null){sureL.push([g,n]);if(!n)break}}
 return`<div class="gd"><h3>${APT[a]} <b style="color:${GCOL[b]}">${GR[b]}</b> → <b style="color:${GCOL[t]}">${GR[t]}</b> <small>${d}단계 올려야 해요. ${left?`적색 인자는 ★${best}개면 ${GR[lift(b,best)]}로 시작하고(최대), 남은 ${left}단계는 4월 계승이나 유전자 인자로 올려요.`:`적색 인자 ★${best}개면 시작부터 ${GR[t]}예요.`}</small></h3>
 <div class="scroll"><table><thead><tr><th>${APT[a]} 별 합계</th><th>받는 법</th><th>시작</th>${cols.map(g=>`<th class="${g?'gn':''}">${g?`유전자 ${g}개 발동`:'유전자 없이'}</th>`).join('')}</tr></thead><tbody>${ns.map(n=>`<tr class="${n==at?'on':''}"><td><b>★ ${n}개</b>${n==at?`<small>지금 ${now}개</small>`:''}</td><td>${sTxt(n,m)}</td><td><b style="color:${GCOL[lift(b,n)]}">${GR[lift(b,n)]}</b></td>${cols.map(g=>{const p=P(n,g);return`<td class="${p>1-1e-9?'ok':p<.001?'zero':''}">${pc(p)}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>
 <p>${sureL.length?`<b>확정 조건</b> ${sureL.map(([g,n])=>`<span class="ck">${g?`유전자 ${g}개 발동 + `:''}${n?`별 ${n}개`:'적색 인자 없이'}</span>`).join('')}`:''}</p></div>`}
function drawGuide(){const c=CARD[N(1).c],m=st.mx==2?2:3;if(!c){$('gdB').innerHTML='<p class="hint">육성마를 먼저 골라 주세요.</p>';return}
 const W=lack();
 let h=`<div class="gdT"><small>목표 (누를 때마다 A, S)</small>${[1,3,0,2,4,5,6,7,8,9].map(a=>{const b=base(1,a),on=st.t[a]>b;return`<button data-ga="${a}" class="${on?'on':''}">${APT[a]} ${GR[b]}${on?` → ${GR[st.t[a]]}`:''}</button>`}).join('')}<span class="sp"></span><label class="gl2">받을 별 <select data-mx><option value="3">★3까지</option><option value="2" ${m==2?'selected':''}>★2까지</option></select></label></div>`;
 if(!W.length){$('gdB').innerHTML=h+'<p class="hint">올리고 싶은 적성을 누르면 적색 인자 별과 유전자 인자가 몇 개 필요한지 나와요.</p>';return}
 h+=planHtml(W,m)+`<details class="gdD" ${GO?'open':''}><summary>적성마다 별 수와 확률 자세히 보기</summary>${W.map(([a,t])=>guide(a,t,starsOf(1,a),hold(a))).join('')}`;
 const o=GP=autoStar(m,hold),f=affs(),q=W.reduce((p,[a,t])=>p*chance(a,t,0,o.r,f),1),any=W.some(([a])=>hold(a));
 h+=`<div class="gdP"><div class="hd2"><b>${W.length>1?`${W.map(x=>APT[x[0]]).join(' + ')} 유전자가 모자랄 때의 배치`:'유전자가 모자랄 때의 배치'}</b><small>가진 유전자 수를 고르면 확률이 가장 높게 나눠요</small><span class="sp"></span><button class="main" id="ih_gdPut">이 배치를 가계도에 넣기</button></div>
 <div class="cks"><small>가진 유전자 인자</small>${W.map(([a])=>gSel(a,hold(a))).join('')}</div>
 <div class="six">${o.r.map(([a,s],k)=>`<div><small>${POS[k]}${chOf(k+2)?` ${esc(nm(N(k+2).c))}`:''}</small><span class="sk ${s?'has':''}">${s?`${APT[a]} ${'★'.repeat(s)}`:'자유'}</span></div>`).join('')}</div>
 <p>${W.map(([a,t])=>{const n=o.r.reduce((x,y)=>x+(y[0]==a?y[1]:0),0);return`<b>${APT[a]} 별 ${n}개</b> → ${GR[lift(base(1,a),n)]}로 시작`}).join(', ')}. ${W.length>1?'모두 달성할':'달성할'} 확률은 ${any?`<b>유전자가 모두 발동하면 ${pc(o.p)}</b>, 하나도 발동하지 않으면 ${pc(q)}`:`<b>${pc(o.p)}</b>`}예요.</p>${any?'<p class="hint">유전자 인자의 발동 확률은 공개된 값이 없어서 발동했을 때와 아닐 때를 나눠 보여 드려요. 유전자 인자는 그 말의 부모·조부모에 같은 적성 별이 12개면 확정, 6~11개면 확률(약 40%)로 붙어요.</p>':''}</div></details>`;
 $('gdB').innerHTML=h;$('gdB').querySelector('.gdD').ontoggle=e=>GO=e.target.open}
let GP=null,GN=null,GO=false;
// 유전자 인자가 있다고 보고, 목표를 확정하는 데 필요한 가장 적은 유전자 수
const perG=g=>g<=0?'유전자 인자가 없어도 돼요.':g<=6?'한 마리에 하나씩이면 돼요. 그 말의 조상 6칸에 같은 적성 별을 12개 모으면 유전자가 확정으로 붙어요.':g<=12?'한 마리에 2개씩 가진 말이 필요해요. 조상 별을 12개 + 6개로 나누면 첫 번째는 확정, 두 번째는 약 40%라서 여러 번 키워야 해요.':g<=18?'한 마리에 3개씩 가진 말까지 필요한 극한 조건이에요. 조상 별을 6개씩 나누면 셋 다 붙을 확률은 약 6%예요.':'6칸으로는 다 채울 수 없어요. 목표를 낮춰야 해요.';
function planHtml(W,m){const o=GN=genePlan(W,m),z=[3,2,0].map(x=>[x,genePlan(W,x)]),f=affs(),q=W.reduce((p,[a,t])=>p*chance(a,t,0,o.r,f),1);
 return`<div class="gdP"><div class="hd2"><b class="big">유전자 인자 ${o.g}개${o.n?` + 적색 인자 별 ${o.n}개`:''}</b><small>모두 발동하면 목표 확정</small><span class="sp"></span><button class="main" id="ih_gnPut" ${o.over?'disabled':''}>이 배치를 가계도에 넣기</button></div>
 <p>${perG(o.over?99:o.g)}</p>
 <div class="scroll"><table class="gt"><thead><tr><th>적성</th><th>적색 인자</th><th>시작</th><th class="gn">유전자 인자</th></tr></thead><tbody>${o.need.map(x=>`<tr><td><b>${APT[x.a]}</b> ${GR[x.b]} → ${GR[x.t]}</td><td>${x.n?`★ ${x.n}개 <small>${sTxt(x.n,m)}</small>`:'없어도 돼요'}</td><td><b style="color:${GCOL[x.s]}">${GR[x.s]}</b></td><td>${x.g?`<b class="ge">${x.g}개 발동</b> <small>${GR[x.s]} → ${GR[x.t]}${o.ex.get(x.a)?`, 여유 ${o.ex.get(x.a)}개 더`:''}</small>`:'없어도 돼요'}</td></tr>`).join('')}</tbody></table></div>
 <div class="six">${o.r.map(([a,s],k)=>`<div><small>${POS[k]}${chOf(k+2)?` ${esc(nm(N(k+2).c))}`:''}</small><span class="sk ${s?'has':''}">${s?`${APT[a]} ${'★'.repeat(s)}`:'적색 자유'}</span>${o.G[k].map(x=>`<span class="ge">${APT[x]} 유전자</span>`).join('')}${o.X[k].map(x=>`<span class="ge sp1">${APT[x]} 유전자 (여유)</span><small class="wr">조상 별: ${APT[x]} 12개</small>`).join('')}${o.G[k].length?`<small class="wr">조상 별: ${o.G[k].map((x,j)=>`${APT[x]} ${o.G[k].length>2||j?6:12}개`).join(' + ')}</small>`:''}</div>`).join('')}</div>
 <label class="gl2"><input type="checkbox" data-gx ${st.gx?'':'checked'}> 빈 말에도 유전자를 하나씩 더 넣기 (다 발동하지 않을 때의 여유)</label>
 <div class="cks"><small>적색 인자에 따라 필요한 유전자</small>${z.map(([x,y])=>`<span class="ck ${x==m?'on':''}">${x?`★${x}까지 받으면`:'적색 인자 없이'} ${y.g>18||y.need.some(x=>x.g>6)?'불가':y.g+'개'}</span>`).join('')}</div>
 <p class="hint">유전자가 하나도 발동하지 않으면 목표를 모두 달성할 확률은 ${pc(q)}예요. 발동 확률은 공개된 값이 없어서, 하나가 발동하면 1단계 오른다고 보고 가장 적은 수를 계산했어요.${W.some(x=>x[1]>A)?' S는 적색 인자 별로 시작할 때 올릴 수 없어서, 유전자나 4월 계승이 적어도 한 번 발동해야 해요.':''}</p></div>`}
function drawRes(){const G=goals();if(!CARD[N(1).c]||!G.length){$('res').innerHTML='<p class="hint">육성마와 목표 적성을 고르면 확률이 나와요.</p>';return}
 const r=reds(),f=affs();let j=1,k=1,h='';const cell=(on,l,p)=>`<div class="cell ${on?'on1':''}"><small>${l}</small><b>${pc(p)}</b><small>${tier(p)}</small></div>`;
 for(const[a,t]of G){const b=base(1,a),n=starsOf(1,a),g=genes(a),p=chance(a,t,0,r,f),q=chance(a,t,g,r,f),d=t-b,need=d<=0?0:t>A||d>4?null:[0,1,4,7,10][d];j*=p;k*=q;
  h+=`<div class="goal1"><h3><span>${APT[a]} ${GR[b]} → ${GR[t]}</span><small>시작 ${GR[start(1,a)]}</small></h3>${need===0?'<p class="hint">원래 적성이 이미 목표 이상이에요.</p>':`${need?`<div class="pips" title="별 ${n}/${need}">${Array.from({length:need},(_,x)=>`<i class="${x<n?'f1':''}"></i>`).join('')}</div>`:''}<div class="pair">${cell(0,g?'유전자 미발동':'확률',p)}${g?cell(1,`유전자 발동 +${g}`,q):`<div class="cell"><small>같은 적성 별</small><b>${n}개</b><small>${need?(n>=need?'시작부터 확정':`확정까지 ${need-n}개`):t>A?'S는 4월 계승으로만':'별만으로는 부족'}</small></div>`}</div>`}</div>`}
 $('res').innerHTML=(G.length>1?`<div class="joint"><b>목표 ${G.length}개 모두 달성</b><div class="pair" style="${k==j?'grid-template-columns:1fr':''}">${cell(0,k==j?'확률':'유전자 미발동',j)}${k==j?'':cell(1,'유전자 발동',k)}</div></div>`:'')+h}
function drawList(){$('t0').className=tab?'':'on';$('t1').className=tab?'on':'';
 $('list').innerHTML=tab?(lib.map((x,k)=>`<div class="it"><button data-lib="${k}">${face(x.n[1]?.c)}<span><b>${esc(x.name)}</b><small>${esc(redSum(x.n))}</small></span></button><button class="x" data-dl="${k}" aria-label="지우기">지우기</button></div>`).join('')||'<p class="hint">아직 비어 있어요. 가계도에서 분홍 칸을 누르고 "이 말 보관하기"를 누르면, 실제로 가진 부모를 가계까지 저장해 두고 다시 쓸 수 있어요.</p>')
 :(lxAll().filter(x=>lxHas(x.p,'inh')&&x.kind=='inh').slice(0,12).map(x=>`<div class="it"><button data-lg="${esc(x.id)}" class="${x.name==name?'on':''}">${face(x.p.card)}<span><b>${esc(x.name)}</b><small>부모 ${x.p.inh.par.slice(0,2).filter(c=>CARD[c]).map(nm).map(esc).join(', ')||'없음'}</small></span></button></div>`).join('')||'<p class="hint">위쪽 "지금 것 저장"을 누르면 여기에도 보여요.</p>')+'<button id="ih_lxo">보관함 모두 보기</button>'}
const redSum=n=>{const s={};for(let i=1;i<8;i++){const x=n[i];if(x?.r>=0&&x.s)s[x.r]=(s[x.r]||0)+x.s}return Object.keys(s).map(a=>`${APT[a]} ★${s[a]}`).join(', ')||'적성 인자 없음'};

// ── 가계째 옮기기 ──
function sub(i){const o={};const go=(k,r)=>{if(k>63)return;if(st.n[k])o[r]=clone(st.n[k]);go(2*k,2*r);go(2*k+1,2*r+1)};go(i,1);return o}
function put(i,o){const go=(k,r)=>{if(k>63)return;delete st.n[k];if(o[r]){st.n[k]=clone(o[r]);st.n[k].aff=null;if(k>7){st.n[k].g=[];delete st.n[k].auto}if(k<4||k>7)st.n[k].w=0}go(2*k,2*r);go(2*k+1,2*r+1)};go(i,1)}

// ── 캐릭터 고르기 ──
const hit=(s,q)=>!norm(q)||kMatch(s,norm(q));
// 앱과 같이 보기 방식, 열 순서, 적성 조건을 기억한다
let P={i:1,q:'',sort:'v',up:0,cond:Array(10).fill(-1),view:'icon',lib:false,cols:null,...store('pick')},Z=store('zoom')||1;P.lib=false;
const keepP=()=>store('pick',{sort:P.sort,up:P.up,cond:P.cond,view:P.view,cols:P.cols});
// 목록의 열: t 의상, k0.. 위 세대마다의 상성(가까운 쪽부터), v 이 자리의 상성, a0..a9 적성
const upOf=i=>{const u=[];if(i==1)u.push(2,3);else for(let k=i>>1;k;k>>=1)u.push(k);return u.filter(chOf)};
function colsOf(i){const d=['t',...upOf(i).map((_,k)=>'k'+k),'v',...APT.map((_,a)=>'a'+a)],o=(P.cols||[]).filter(x=>d.includes(x));if(!o.length)return d;d.forEach((x,k)=>{if(!o.includes(x)){const p=o.indexOf(d[k-1]);o.splice(p+1,0,x)}});return o}
function openPick(i){P.i=i;P.q='';P.lib=false;$('pT').textContent=label(i);
 $('pBar').innerHTML=`<input type="search" id="ih_pq" placeholder="이름, 의상, 초성(ㅎㄹㅇㄹ)" aria-label="이름 찾기"><button data-ps="n">가나다</button><button data-ps="v">♡ 상성</button><button id="ih_pv"></button>${i>1?'<button id="ih_pl">보관한 부모</button>':''}
 <div class="cond"><b>적성 조건</b>${APT.map((x,a)=>`<select data-cond="${a}" aria-label="${x} 조건" class="${P.cond[a]>=0?'set':''}"><option value="-1">${SH[a]} -</option>${[6,5,4,3,2,1].map(g=>`<option value="${g}" ${P.cond[a]==g?'selected':''}>${SH[a]} ${GR[g]}↑</option>`).join('')}</select>`).join('')}<button id="ih_pcx">조건 해제</button></div>`;
 $('pq').oninput=e=>{P.q=e.target.value;drawPick()};$('pv').onclick=()=>{P.view=P.view=='icon'?'rows':'icon';keepP();drawPick()};if($('pl'))$('pl').onclick=()=>{P.lib=!P.lib;drawPick()};
 $('pcx').onclick=()=>{P.cond.fill(-1);keepP();const q=P.q;openPick(i);$('pq').value=P.q=q;drawPick()};
 drawPick();if(!$('pick').open)$('pick').showModal();$('pq').focus()}
function drawPick(){const i=P.i,U=upOf(i);$('pv').textContent=P.view=='icon'?'목록으로 보기':'그림으로 보기';if($('pl'))$('pl').className=P.lib?'on':'';qa('[data-ps]').forEach(b=>b.className=b.dataset.ps==P.sort?'on':'');
 if(P.lib){$('plist').className='rows list';$('pH').textContent='';$('plist').innerHTML=lib.map((x,k)=>`<div class="it"><button data-puts="${k}">${face(x.n[1]?.c)}<span><b>${esc(x.name)}</b><small>${esc(redSum(x.n))}</small></span></button></div>`).join('')||'<p class="hint">보관한 부모가 없어요.</p>';return}
 const val=c=>{const ch=k=>k==i?c[1]:chOf(k);return i>7?pair(chOf(i>>1),c[1]):i>1?affAuto(i,ch):pair(c[1],chOf(2))+pair(c[1],chOf(3))},g=(c,a)=>Math.min(A,GR.indexOf(c[3][a]));
 const get=(x,k)=>k=='v'?x[1]:k[0]=='k'?x[2][k[1]]:g(x[0],k[1]),ko=(x,y)=>CH[x[0][1]].localeCompare(CH[y[0][1]],'ko')||x[0][0]-y[0][0],sg=P.up?-1:1;
 let so=P.sort;if(so[0]=='k'&&!U[so[1]])so='v';
 const L=CARDS.filter(c=>hit(CH[c[1]]+c[2],P.q)&&P.cond.every((q,a)=>q<0||g(c,a)>=q)).map(c=>[c,val(c),U.map(k=>pair(chOf(k),c[1]))]).sort((x,y)=>so=='n'?sg*ko(x,y):so=='t'?sg*x[0][2].localeCompare(y[0][2],'ko'):sg*(get(y,so)-get(x,so))||ko(x,y));
 $('pH').textContent=`${L.length}개`+(P.view=='rows'?' · 열 제목을 끌면 순서가 바뀌고, 누르면 그 열로 정렬돼요':'');
 if(P.view=='icon'){$('plist').className='icon';$('plist').innerHTML=L.map(([c,v])=>`<button class="pk ${clash(i,c[1])?'used':''}" data-c="${c[0]}" title="${esc(APT.map((x,a)=>SH[a]+GR[g(c,a)]).join(' '))}">${face(c[0])}<span><b>${esc(CH[c[1]])}</b><br><small>${esc(c[2])}</small></span><u>♡ ${v}</u></button>`).join('')||'<p class="hint">맞는 캐릭터가 없어요.</p>';return}
 const C=colsOf(i),head=k=>k=='t'?'의상':k=='v'?'상성':k[0]=='k'?esc(CH[chOf(U[k[1]])].slice(0,4)):SH[k[1]],tip=k=>k[0]=='k'?`${CH[chOf(U[k[1]])]}와의 상성`:k=='v'?'이 자리의 상성':k=='t'?'의상':APT[k[1]];
 $('plist').className='tb';$('plist').innerHTML=`<table><thead><tr><th><button data-ps="n">이름${so=='n'?(P.up?' ▲':' ▼'):''}</button></th>${C.map(k=>`<th draggable="true" data-col="${k}" title="${esc(tip(k))}" class="${so==k?'on':''}"><button data-ps="${k}">${head(k)}${so==k?(P.up?' ▲':' ▼'):''}</button></th>`).join('')}</tr></thead><tbody>${L.map(x=>`<tr class="${clash(i,x[0][1])?'used':''}"><td><button data-c="${x[0][0]}">${face(x[0][0])}${esc(CH[x[0][1]])}</button></td>${C.map(k=>k=='t'?`<td class="tt">${esc(x[0][2])}</td>`:k[0]=='a'?`<td style="color:${GCOL[g(x[0],k[1])]};font-weight:${g(x[0],k[1])>4?700:400}">${GR[g(x[0],k[1])]}</td>`:`<td class="${k=='v'?'vv':''}">${get(x,k)}</td>`).join('')}</tr>`).join('')}</tbody></table>`+(L.length?'':'<p class="hint">맞는 캐릭터가 없어요.</p>')}
let col='';const thAt=e=>e.target.closest?.('th[data-col]');
$('plist').addEventListener('dragstart',e=>{const t=thAt(e);if(t){col=t.dataset.col;e.dataTransfer.setData('text/plain',col);e.dataTransfer.effectAllowed='move'}});
$('plist').addEventListener('dragover',e=>{const t=thAt(e);qa('th.l,th.r').forEach(x=>x.classList.remove('l','r'));if(!col||!t||t.dataset.col==col)return;e.preventDefault();const b=t.getBoundingClientRect();t.classList.add(e.clientX<b.x+b.width/2?'l':'r')});
$('plist').addEventListener('drop',e=>{const t=thAt(e);if(!col||!t)return;e.preventDefault();const C=colsOf(P.i).filter(x=>x!=col),b=t.getBoundingClientRect();if(t.dataset.col!=col){C.splice(C.indexOf(t.dataset.col)+(e.clientX<b.x+b.width/2?0:1),0,col);P.cols=C;keepP();drawPick()}col=''});
$('plist').addEventListener('dragend',()=>{col='';qa('th.l,th.r').forEach(x=>x.classList.remove('l','r'))});

// ── 인자 넣기 ──
let SI=2;
function openSpark(i){SI=i;$('sT').textContent=`${label(i)} ${nm(N(i).c)}`;drawSpark();if(!$('spark').open)$('spark').showModal()}
function drawSpark(){const i=SI,n=N(i),g=gen(i),op=v=>`<option value="-1">없음</option>${APT.map((x,a)=>`<option value="${a}" ${a==v?'selected':''}>${x}</option>`).join('')}`;
 $('sB').innerHTML=`${ROWS.map(([r,x])=>`<div class="seg"><span>${r}</span>${x.map(a=>`<button data-r="${a}" class="${n.r==a?'on':''}">${APT[a]}</button>`).join('')}</div>`).join('')}<div class="stars">${[0,1,2,3].map(s=>`<button data-s="${s}" class="${(n.r<0?0:n.s)==s?'on':''}">${s?'★'.repeat(s):'없음'}</button>`).join('')}</div>
 ${g<3?[0,1,2].map(k=>`<label class="gl"><span>유전자 ${k+1}</span><select data-ge="${k}">${op(n.g[k]??-1)}</select></label>`).join('')+`<label class="gl"><span>상성 ♡</span><input type="number" min="0" id="ih_sA" value="${aff(i)}"><button data-aa ${n.aff==null?'disabled':''}>자동</button></label>`:''}
 ${g==2?`<label class="gl"><span>공통 우승</span><input type="number" min="0" max="40" id="ih_sW" value="${n.w}"><small>1번에 +3</small></label><p class="hint">이 조부모와 그 자식인 부모가 함께 우승한 G1 수예요.</p>`:''}
 <div class="foot">${g>4?`<button data-pick="${i}">캐릭터 ${n.c?'바꾸기':'고르기'}</button>`:''}${chOf(i)&&g<4?'<button data-keep>이 말 보관하기</button>':''}<button class="main" data-close>확인</button></div>`}

// ── 추천과 자동 배치 ──
function bestGP(t,p,skip){return Object.keys(CH).map(Number).filter(g=>g!=t&&g!=p&&!skip.includes(g)).map(g=>[g,triple(t,p,g)]).sort((a,b)=>b[1]-a[1])}
const cardFor=(ch,want)=>{const L=CARDS.filter(c=>c[1]==ch);return(L.find(c=>want.some(a=>'SA'.includes(c[3][a])))||L[0])[0]};
function drawRec(){const t=chOf(1),W=lack().map(x=>x[0]);$('recO').hidden=!W.length;$('recT').textContent=`올려야 하는 적성(${W.map(a=>APT[a]).join(', ')})이 A인 말만 부모로`;
 let L=Object.keys(CH).map(Number).filter(c=>c!=t);if($('recA').checked&&W.length)L=L.filter(c=>CARDS.some(k=>k[1]==c&&W.some(a=>'SA'.includes(k[3][a]))));
 const B={};for(const p of L){const g=bestGP(t,p,[]).slice(0,2);B[p]=[g,pair(t,p)+g.reduce((s,x)=>s+x[1],0)]}
 const R=[];for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++)R.push([L[a],L[b],B[L[a]][1]+B[L[b]][1]+pair(L[a],L[b])]);R.sort((x,y)=>y[2]-x[2]);REC=R.slice(0,15).map(([p,q,v])=>({v,c:[p,q,...B[p][0].map(x=>x[0]),...B[q][0].map(x=>x[0])].map(c=>cardFor(c,W))}));
 $('recL').innerHTML=REC.map((r,k)=>{const f=(p,x,y)=>`<span>${face(r.c[p])}<b>${esc(nm(r.c[p]))}</b><small>조부모 ${esc(nm(r.c[x]))}, ${esc(nm(r.c[y]))}</small></span>`;return`<button class="rc" data-rec="${k}"><b>${r.v>150?'◎':r.v>50?'○':'△'} ${r.v}</b>${f(0,2,3)}${f(1,4,5)}</button>`}).join('')}
let REC=[];
function fill(){const t=chOf(1),W=lack().map(x=>x[0]);let n=0;for(let i=2;i<8;i++){if(chOf(i)||i>1&&!chOf(i>>1))continue;let b=0,bv=-1;for(const c of Object.keys(CH).map(Number)){if(clash(i,c)||c==t&&i<8)continue;const ch=k=>k==i?c:chOf(k),v=i<8?score(ch)+(i<4?bestGP(t,c,[]).slice(0,2).reduce((s,x)=>s+x[1],0):0):pair(chOf(i>>1),c);if(v>bv){bv=v;b=c}}if(b){edit(i).c=cardFor(b,i<4?W:[]);n++}}return n}
// 같은 별 묶음을 6칸 중 어디에 둘지: 그 인자를 만들 수 있는 말이 많고, 유전자 없이도 확률이 가장 높은 순서
function arrange(r,W,f){const bad=(i,a)=>chOf(i+2)&&start(i+2,a)<A,nb=r=>r.reduce((s,[a,v],i)=>s+(v&&bad(i,a)?1:0),0),q=r=>{let p=1,z=0;for(const[a,t]of W){const c=chance(a,t,0,r,f);p*=c;z+=c}return p+z*1e-3};
 let b=null,bn=9,bq=-1;const go=(x,l)=>{if(!l.length){const n=nb(x);if(n<=bn){const v=q(x);if(n<bn||v>bq+1e-12){bn=n;bq=v;b=x}}return}const seen=new Set;l.forEach((y,k)=>{const id=y[1]?y.join():'-';if(!seen.has(id)){seen.add(id);go([...x,y],l.filter((_,z)=>z!=k))}})};go([],r);return b}
// 유전자 인자를 가장 적게 쓰는 배치: 적색 인자로 시작 적성을 올리고(A까지), 모자란 단계는 유전자가 한 번씩 발동해 채운다
function genePlan(W,m){let D=[{u:0,g:0,v:0,n:0,k:[]}];for(const[a,t]of W){const b=base(1,a),M=new Map;for(const d of D)for(let k=0;k<5;k++){if(k&&(!m||b+k>A))break;const u=d.u+(k?Math.ceil(TH[k]/m):0);if(u>6)break;const g=t-Math.min(A,b+k),x={u,g:d.g+g,v:d.v+(g>6?1e6:0)+g*1000+g*g,n:d.n+TH[k],k:[...d.k,k]},o=M.get(u);if(!o||x.v<o.v||x.v==o.v&&x.n<o.n)M.set(u,x)}D=[...M.values()]}
 const p=D.sort((x,y)=>x.v-y.v||x.n-y.n)[0],need=W.map(([a,t],w)=>({a,t,b:base(1,a),n:TH[p.k[w]],s:Math.min(A,base(1,a)+p.k[w]),g:t-Math.min(A,base(1,a)+p.k[w])}));
 let L=[];for(const x of need)for(let n=x.n;n>0;n-=m)L.push([x.a,Math.min(m,n)]);while(L.length<6)L.push([-1,0]);
 const o={need,g:p.g,n:p.n};if(!m)return o;o.r=arrange(L,W,affs());
 // 유전자 나누기: 한 마리에 같은 종류는 하나. 적색 인자와 같은 적성 먼저(그 말의 조상 별을 같이 쓴다)
 const rem=new Map(need.map(x=>[x.a,x.g])),G=[[],[],[],[],[],[]];for(let z=0;z<3;z++)for(let k=0;k<6;k++){const c=[...rem].filter(([a,v])=>v>0&&!G[k].includes(a)).sort((x,y)=>(y[0]==o.r[k][0]&&o.r[k][1]?9:0)+y[1]-(x[0]==o.r[k][0]&&o.r[k][1]?9:0)-x[1])[0];if(c){G[k].push(c[0]);rem.set(c[0],c[1]-1)}}
 // 남은 말에도 유전자를 하나씩 더(여유). 필요한 수에 비해 여유가 적은 적성부터
 o.X=[[],[],[],[],[],[]];const ex=new Map(need.filter(x=>x.g).map(x=>[x.a,0]));if(ex.size&&!st.gx)for(let k=0;k<6;k++)if(!G[k].length){const c=[...ex].sort((x,y)=>x[1]-y[1]||(y[0]==o.r[k][0])-(x[0]==o.r[k][0]))[0];o.X[k].push(c[0]);ex.set(c[0],c[1]+1)}o.ex=ex;
 o.G=G;o.over=[...rem.values()].reduce((s,v)=>s+v,0);return o}
function autoStar(max,gn=()=>0){const W=lack();if(!W.length)return null;const f=affs(),k=W.length,P0=r=>W.reduce((p,[a,t])=>p*chance(a,t,gn(a),r,f),1);let bp=-1,br=null;
 // 목표 하나하나의 확률을 배치(6칸 비트)마다 미리 구한 뒤 조합한다
 const bad=(i,a)=>chOf(i+2)&&start(i+2,a)<A; // 그 인자를 만들 수 없는 말은 되도록 피한다
 const T=W.map(([a,t])=>Array.from({length:64},(_,m)=>chance(a,t,gn(a),[0,1,2,3,4,5].map(i=>m>>i&1?[a,max]:[-1,0]),f)));
 for(let x=0,e=k**6;x<e;x++){let y=x,m=Array(k).fill(0);for(let i=0;i<6;i++){m[y%k]|=1<<i;y=y/k|0}let p=1;for(let w=0;w<k;w++)p*=T[w][m[w]];for(let i=0;i<6;i++)if(bad(i,W[m.findIndex(v=>v>>i&1)][0]))p-=1e-7;if(p>bp+1e-12){bp=p;br=x}}
 let r=[],y=br;for(let i=0;i<6;i++){r.push([W[y%k][0],max]);y=y/k|0}
 bp=P0(r);if(bp>1-1e-9)for(const i of[5,4,3,2,1,0].sort((x,y)=>bad(y,r[y][0])-bad(x,r[x][0])))while(r[i][1]>0){r[i][1]--;if(P0(r)<1-1e-9){r[i][1]++;break}}
 // 유전자를 믿고 별을 줄였으면, 같은 별을 유전자가 발동하지 않아도 가장 잘 되는 칸에 둔다
 if(bp>1-1e-9&&W.some(x=>gn(x[0])))r=arrange(r,W,f);
 return{p:bp,r}}

// ── 공유 코드: 앱의 UEP1 코드와 같은 형식. 목표와 유전자는 x 에 더 담는다(앱은 무시한다) ──
const KEY=['target','p','gp','ggp','gggp','ggggp'],keyOf=i=>i==1?'target':KEY[gen(i)]+(i-(1<<gen(i))+1),idOf=k=>{if(k=='target')return 1;const m=/^(g*p)(\d+)$/.exec(k);return m?(1<<KEY.indexOf(m[1]))+ +m[2]-1:0};
const zip=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
const codeOf=()=>{const r=[],q={};for(const i in st.n){const n=st.n[i];if(n.c||n.s)r.push([keyOf(+i),CARD[n.c]?.[1]||0,n.c,n.r,n.r<0?0:n.s]);if(n.g.length||n.w)q[i]=[n.g,n.w]}
 return new TextEncoder().encode(JSON.stringify({v:1,n:name,r,x:{t:st.t,go:st.go,g:q,sk:st.sk||[],d:st.d||{},pl:st.pl||{},lk:st.lk||{},ow:st.ow||{},hg:st.hg||{},mx:st.mx||3,rn:st.run,au:Object.keys(st.n).filter(i=>i>7&&st.n[i].auto).map(Number),ra:Object.keys(st.n).filter(i=>st.n[i].ra).map(Number),sb:Object.keys(st.n).filter(i=>st.n[i].b).map(i=>[+i,st.n[i].b]),keep:st.keep?1:0,gx:st.gx?1:0}}))},b64u=b=>{let s='';b.forEach(x=>s+=String.fromCharCode(x));return'UEP1:'+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const encode=async()=>b64u(await zip(codeOf(),new CompressionStream('deflate')));
// 압축 없는 zlib (머리 2바이트, 64KB 이하 묶음, adler32). 앱과 decode 가 똑같이 읽는다
function encode0(){const b=codeOf(),o=[0x78,1];for(let i=0;i<b.length;i+=65535){const p=b.subarray(i,i+65535),n=p.length;o.push(+(i+n>=b.length),n&255,n>>8,~n&255,~n>>8&255,...p)}let x=1,y=0;for(const v of b){x=(x+v)%65521;y=(y+x)%65521}o.push(y>>8,y&255,x>>8,x&255);return b64u(o)}
async function decode(s){const o=blank();let rows,nmv='',x;const m=/UEP1:([\w-]+)/.exec(s);if(m){const d=JSON.parse(new TextDecoder().decode(await zip(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),new DecompressionStream('deflate'))));rows=d.r;nmv=d.n;x=d.x}
 else{const d=JSON.parse(s),t=d.tree||d;if(!t.target)throw 0;nmv=d.name||'';rows=Object.keys(t).map(k=>[k,t[k].char_id,t[k].card_id,t[k].factor_apt??-1,t[k].factor_stars||0])}
 for(const[k,ch,c,r,q]of rows){const i=idOf(k);if(!(i>0&&i<64))continue;const n=node();n.c=CARD[c]?+c:CARDS.find(z=>z[1]==ch)?.[0]||0;n.r=r>=0&&r<10&&q?+r:-1;n.s=n.r<0?0:Math.max(1,Math.min(3,q|0));o.n[i]=n}
 if(Array.isArray(x?.t)&&x.t.length==10)o.t=x.t.map(v=>v>=0&&v<8?v|0:-1);if(Array.isArray(x?.go)&&x.go.length==4)o.go=x.go.map(v=>v|0);if(x?.d)for(let i=1;i<8;i++)if(Array.isArray(x.d[i]))(o.d??={})[i]=x.d[i].slice(0,6).map(v=>+v||0);for(const k of['pl','lk','ow'])if(x?.[k])for(let i=1;i<8;i++)if(Array.isArray(x[k][i]))(o[k]??={})[i]=x[k][i].slice(0,k=='ow'?99:6).map(Number).filter(Boolean);if(x?.hg)for(const k in x.hg)if(+k>=0&&+k<10)(o.hg??={})[+k]=Math.max(0,Math.min(6,x.hg[k]|0));if(x?.mx==2)o.mx=2;if(Array.isArray(x?.au))for(const i of x.au)if(i>7&&o.n[i])o.n[i].auto=1;if(Array.isArray(x?.sb))for(const[i,b]of x.sb)if(o.n[i]?.s&&b>o.n[i].s&&b<4)o.n[i].b=b;if(Array.isArray(x?.ra))for(const i of x.ra)if(o.n[i])o.n[i].ra=1;if(Array.isArray(x?.rn)&&x.rn.length==6)o.run=x.rn.map(v=>v>=0&&v<7?v|0:-1);if(x?.keep)o.keep=1;if(x?.gx)o.gx=1;if(Array.isArray(x?.sk))o.sk=x.sk.map(Number).filter(i=>SK.has(i)).slice(0,60);for(const i in x?.g||{})if(i>1&&i<8){const n=o.n[i]??=node();n.g=(x.g[i][0]||[]).filter(v=>v>=0&&v<10).slice(0,3);n.w=Math.max(0,x.g[i][1]|0)}
 return[o,String(nmv).slice(0,40)]}

// ── 조작 ──
const setGoals=()=>{const[a,b,c,l]=st.go;st.t.fill(-1);st.t[a]=l==9||l==10?S:A;st.t[b]=l==7||l==9||l==10?S:A;st.t[c]=l==9?S:A},oldGo=()=>{if(st.go[3]==8){st.go[3]=7;setGoals()}};
let ioDo=null;function openIO(t,h,x,go,f,file){$('ioT').textContent=t;$('ioH').textContent=h;$('ioX').hidden=x==null;$('ioX').value=x||'';$('ioF').hidden=!file;$('ioGo').textContent=go;ioDo=f;$('io').showModal()}
const put1=k=>{lxPut();lxD.querySelector(`[value=${k}]`)?.click()}; // 보관함의 저장 창을 그 종류로 연다
const onClick=async e=>{const b=e.target.closest('button');if(!b){if(e.target.tagName=='DIALOG')e.target.close();return}const d=b.dataset;
 if('close'in d)return b.closest('dialog').close();
 if(d.ps){if(P.sort==d.ps&&b.closest('th'))P.up=!P.up;else P.up=0;P.sort=d.ps;keepP();return drawPick()}
 if(d.sadd)return commit(()=>st.sk=[...(st.sk||[]),+d.sadd]);if(d.sdel)return commit(()=>st.sk=st.sk.filter(i=>i!=d.sdel));if(d.no)return commit(()=>{dzZ.no=[...dzZ.no,+d.no];dzKeep()});
 if(d.pick){if($('spark').open)$('spark').close();return openPick(+d.pick)}if(d.spark)return openSpark(+d.spark);
 if(d.c){commit(()=>{const n=edit(P.i);n.c=+d.c;n.aff=null;if(P.i>7)delete n.auto;if(P.i==1&&!goals().length)setGoals()});$('pick').close();return}
 if(d.puts){commit(()=>put(P.i,lib[d.puts].n));$('pick').close();return}
 if(d.lib)return say('가계도에서 넣을 칸을 누르고 "보관한 부모"를 고르면 들어가요.');
 if(d.dl){lib.splice(+d.dl,1);store('lib',lib);return drawList()}
 if(d.lg){const it=lxAll().find(x=>x.id==d.lg);return it&&lxUse(it,'ih','inh')}if('fit'in d)return commit(fitCo);
 if(d.ad){const u=lxSnap();dzOpen({deck:d.ads.split(',').filter(Boolean).map(Number),goal:wantOf(2),own:[],st:sty(),card:+d.ad});return lxToast(`${nm(d.ad)}의 덱을 덱 짜기에 열었어요.`,u)}
 if(d.ds){DS=+d.ds;return drawDeck()}if(d.cp)return openCards(+d.cp);if(d.cty!=null){CP.ty=d.cty;return drawCards()}
if(d.ga)return commit(()=>{const a=+d.ga,b=base(1,a),t=st.t[a];st.t[a]=t>b?(t<A?A:t==A?S:-1):b<A?A:S});if(d.sq)return addSkill(+d.sq);if(d.ow)return commit(()=>{const g=+d.ow,O=owAt(DS);(st.ow??={})[DS]=O.some(x=>reach([x]).has(g))?O.filter(x=>!reach([x]).has(g)):[...O,g]});
 if(d.cu)return commit(()=>useCombo(+d.cu));if(d.ex)return commit(()=>{(st.pl??={})[DS]=extAt(DS).filter(x=>x!=d.ex)});
 if(d.lk)return commit(()=>{const l=lockAt(DS),id=+d.lk;if(l.includes(id))l.splice(l.indexOf(id),1);else{const same=l.findIndex(x=>cardOf(x).n==cardOf(id)?.n);if(same>=0)l.splice(same,1);else if(l.length>=6)l.pop();l.push(id)}(st.lk??={})[DS]=l});
 if(d.cset){commit(()=>{if(CP.k>5){const e=extAt(DS);e[Math.min(CP.k-6,e.length)]=+d.cset;(st.pl??={})[DS]=e;return}const x=deckAt(DS);x[CP.k]=+d.cset;(st.d??={})[DS]=x});$('cards').close();return}
 if(d.r!=null){commit(()=>{const n=edit(SI);delete n.ra;delete n.b;n.r=+d.r;n.s||=3;if(SI>7)delete n.auto});return drawSpark()}
 if(d.s!=null){if(N(SI).r<0&&+d.s)return say('먼저 적성을 골라 주세요.');commit(()=>{const n=edit(SI);delete n.ra;delete n.b;n.s=+d.s;if(!n.s)n.r=-1;if(SI>7)delete n.auto});return drawSpark()}
 if('aa'in d){commit(()=>edit(SI).aff=null);return drawSpark()}
 if('keep'in d){lib.unshift({name:nm(N(SI).c),n:sub(SI)});store('lib',lib);tab=1;drawList();$('spark').close();return say('부모 보관함에 넣었어요.')}
 if(d.rec){commit(()=>REC[d.rec].c.forEach((c,k)=>{const n=edit(k+2);if(n.c!=c)[2*(k+2),2*(k+2)+1].filter(z=>z>7).forEach(z=>{wipe(z);delete st.n[z]});n.c=c;n.aff=null;n.w=0}));$('rec').close();return say('부모와 조부모를 넣었어요. 넣어 둔 인자는 그대로예요.')}
 switch(b.id.slice(3)){
 case'mTree':rev=false;draw();break;case'mRev':rev=true;draw();break;
 case'zM':case'zP':Z=Math.max(.7,Math.min(1.3,Math.round((Z+(b.id=='zP'?.1:-.1))*10)/10));store('zoom',Z);draw();break;
 case'sTop':{if(!chOf(1))return say('육성마를 먼저 골라 주세요.');const x=topSkills();if(!x.length)return say(`이 코스의 ${M_ST[sty()]} 마신을 아직 재지 않았어요. '마신 재기'를 먼저 눌러 주세요.`);commit(()=>st.sk=x);break}case'mGo':measure();break;case'mStop':dzRun=0;draw();break;case'sClr':commit(()=>st.sk=[]);break;case'noClr':commit(()=>{dzZ.no=[];dzKeep()});break;
 case'sDum':{const x=toG([...kOn]);if(!x.length)return say('더미 제작에서 고른 스킬이 없어요.');commit(()=>st.sk=[...new Set([...(st.sk||[]),...x])]);say(`더미 제작에서 고른 스킬 ${x.length}개를 담았어요.`);break}case'rDeck':openDz(1,PL.deck.map(c=>c.id),[]);break;
 case'rPut':{const p=PL;rev=false;commit(()=>{st.n=clone(p.st.n);st.d={1:[0,1,2,3,4,5].map(k=>p.deck[k]?.id||0)};[2,3,4,5,6,7].filter(chOf).forEach(autoDeck)});say('부모부터 현조까지, 말마다의 덱도 함께 넣었어요.');break}
 case'bDeep':case'bDeep2':if(!chOf(2)&&!chOf(3))return say('부모를 먼저 골라 주세요.');commit(()=>deep($('dK').checked,$('dG').checked));$('deepC').scrollIntoView({behavior:'smooth',block:'nearest'});say('증조부터 현조까지 정했어요.');break;
 case'gnPut':if(!GN)return;commit(()=>{GN.r.forEach(([a,s],k)=>{const n=edit(k+2);delete n.ra;delete n.b;n.r=s?a:-1;n.s=s;n.g=[...GN.G[k],...GN.X[k]];delete n.auto});st.hg={};for(let k=8;k<64;k++)delete st.n[k];deep(1,1)});say('적색 인자와 유전자를 6칸에 넣고, 그 유전자를 만드는 조상도 다시 채웠어요. 되돌리기로 돌아갈 수 있어요.');break;case'gdPut':if(!GP)return;commit(()=>GP.r.forEach(([a,s],k)=>{const n=edit(k+2);delete n.ra;delete n.b;n.r=s?a:-1;n.s=s}));say('부모와 조부모 6칸에 적색 인자를 넣었어요. 유전자는 분홍 칸을 눌러 넣어 주세요.');break;case'skAdd':openSkills();break;case'exAuto':if(!goalsS().length)return say('역설계에서 목표 스킬을 먼저 담아 주세요.');commit(()=>{if(deckAt(DS).includes(0))autoDeck(DS);autoExt(DS)});break;case'exClr':commit(()=>{(st.pl??={})[DS]=[]});break;case'cNone':commit(()=>{if(CP.k>5){(st.pl??={})[DS]=extAt(DS).filter((_,k)=>k!=CP.k-6);return}const x=deckAt(DS);x[CP.k]=0;(st.d??={})[DS]=x});$('cards').close();break;
 case'dkAuto':if(!goalsS().length)return say('역설계에서 목표 스킬을 먼저 담아 주세요.');commit(()=>autoDeck(DS));break;
 case'dkAll':if(!goalsS().length)return say('역설계에서 목표 스킬을 먼저 담아 주세요.');commit(()=>[1,2,3,4,5,6,7].filter(chOf).forEach(autoDeck));say('넣어 둔 카드는 두고 빈칸을 모두 채웠어요.');break;
 case'dkClr':commit(()=>{(st.d??={})[DS]=[0,0,0,0,0,0]});break;case'dkSave':put1('deck');break;
 case'gSave':put1('goal');break;case'lxo':lxOpen();break;case'fDum':fromDummy();break;
 case'dkOpen':openDz(DS,deckAt(DS),extAt(DS));break;
 case'cFile':fileOut();break;
 case'undo':{const p=past.pop();if(p){back1(p);draw()}break}
 case't0':tab=0;drawList();break;case't1':tab=1;drawList();break;
 case'pNone':commit(()=>{const n=edit(P.i);n.c=0;n.aff=null});$('pick').close();break;
 case'clear':commit(()=>{st=blank();name=''});break;case'ex':commit(()=>{example();name=''});break;
 case'bRec':if(!chOf(1))return say('육성마를 먼저 골라 주세요.');$('recA').checked=lack().length>0;drawRec();$('rec').showModal();break;
 case'bFill':if(!chOf(1))return say('육성마를 먼저 골라 주세요.');{let n;commit(()=>n=fill());say(n?`부모·조부모 빈칸 ${n}개를 상성이 높은 말로 채웠어요.`:'채울 빈칸이 없어요.')}break;
 case'bStar':{if(!chOf(1)||!goals().length)return say('육성마와 목표 적성을 먼저 골라 주세요.');const o=autoStar(3);if(!o)return say('원래 적성이 이미 목표 이상이라 인자가 없어도 돼요.');commit(()=>o.r.forEach(([a,s],k)=>{const n=edit(k+2);delete n.ra;delete n.b;n.r=s?a:-1;n.s=s}));say(o.p>1-1e-9?`별 ${o.r.reduce((s,x)=>s+x[1],0)}개로 모든 목표가 확정되는 배치예요.`:`★3 여섯 개로 가능한 가장 높은 배치예요: ${pc(o.p)}`);break}
 case'cCopy':{const s=await encode();try{await navigator.clipboard.writeText(s);say('공유 코드를 복사했어요.')}catch(x){openIO('공유 코드','아래 코드를 복사해 주세요.',s,'닫기',()=>$('io').close())}break}
 case'cPaste':openIO('코드·앱 프리셋 불러오기','앱의 인자 설계도에서 복사한 코드(UEP1:…)를 붙여넣거나, 앱 프리셋 파일이나 여기서 내보낸 파일(json)을 고르세요.','','불러오기',async()=>{try{const f=$('ioF').files[0],[o,n]=await decode($('ioX').value.trim()||(f?await f.text():''));commit(()=>{st=o;name=n;oldGo()});$('io').close();say('불러왔어요.')}catch(x){say('인자 설계도 코드나 파일이 아니에요.')}},1);break;
 case'ioGo':ioDo?.();break;
 case'send':toDummy();break}};on('click',onClick);
on('change',e=>{const t=e.target,d=t.dataset;
 if(d.cond){P.cond[d.cond]=+t.value;t.className=+t.value>=0?'set':'';keepP();drawPick()}else if('mx'in d)commit(()=>st.mx=+t.value);else if(d.run)commit(()=>{st.run[d.run]=+t.value;let au=0;for(let k=8;k<64;k++)au|=st.n[k]?.auto|0;if(au&&!rev)deep(1,$('dG').checked)});else if('keep2'in d)commit(()=>st.keep=t.checked);
 else if(d.goal)commit(()=>st.t[d.goal]=+t.value);else if('ev'in d){const v=D.events[t.value];if(v){L.course={id:v[1],season:v[2],weather:v[3],ground:v[4],time:v[7],nd:!!v[8]};L.ev=+t.value;changed();drawPlanBar();commit(fitCo);load()}}else if(d.gx!=null)commit(()=>{st.gx=t.checked?0:1});else if(d.hg)commit(()=>{(st.hg??={})[d.hg]=+t.value});else if(d.go)commit(()=>{st.go[d.go]=+t.value;setGoals()});else if(d.rule)commit(()=>st.R[d.rule]=Math.max(0,+t.value||0));
 else if(d.ge){commit(()=>{const n=edit(SI),g=[n.g[0]??-1,n.g[1]??-1,n.g[2]??-1];g[d.ge]=+t.value;n.g=g.filter(x=>x>=0);delete n.auto});drawSpark()}
 else if(t.id=='ih_sA'){commit(()=>edit(SI).aff=Math.max(0,+t.value||0));drawSpark()}
 else if(t.id=='ih_sW'){commit(()=>edit(SI).w=Math.max(0,Math.min(40,t.value|0)));drawSpark()}
 else if(t.id=='ih_recA')drawRec()});
let from=0;const at=e=>e.target.closest?.('[data-n]');
on('dragstart',e=>{const n=at(e);if(n){from=+n.dataset.n;e.dataTransfer.setData('text/plain',label(from))}});
on('dragover',e=>{const n=at(e);qa('.drop').forEach(x=>x!=n&&x.classList.remove('drop'));if(from&&n&&+n.dataset.n!=from){e.preventDefault();n.classList.add('drop')}});
on('drop',e=>{const n=at(e);if(!from||!n)return;e.preventDefault();const to=+n.dataset.n,f=from;from=0;if(to!=f)commit(()=>put(to,sub(f)))});
on('dragend',()=>{from=0;qa('.drop').forEach(x=>x.classList.remove('drop'))});
// ── 조상 세팅: 부모·조부모가 정해지면 그 아래 세대(증조 8~15, 고조 16~31, 현조 32~63)를 정한다 ──
// 규칙 1) 적성 인자를 붙일 말은 그 적성이 A 여야 한다. 모자란 만큼 그 말의 부모·조부모(6칸)에 같은 적성 별을 모은다
//      2) 별이 남는 칸은 부모·조부모에게 유전자 인자가 붙도록 목표 적성으로 채운다 (같은 적성 별 6개 확률, 12개 확정)
//      3) 부모부터 현조까지는 모두 뛸 적성(st.run)을 갖춰야 한다. 모자라면 그 말의 부모·조부모에 같은 적색 인자를 모아 시작 적성을 올린다
//      4) 고조·현조는 목표 마장·거리·각질이 A 인 말을 먼저 보고, 나머지는 모두 상성이 높은 말을 고른다
// 네 가지를 벌점 하나로 합쳐(deep 의 W), 칸마다 말과 적색 인자를 함께 바꿔 보며 벌점이 가장 작은 배치를 찾는다
// ra=1 은 이 계산이 저절로 넣은 적색 인자(말은 직접 고른 칸이나 조부모에도 붙는다)
// 저절로 고른 조상 칸(8~63)은 auto=1. '넣어 둔 조상은 그대로'는 직접 고른 칸만 지킨다
const ROOTS=i=>[2*i,2*i+1,4*i,4*i+1,4*i+2,4*i+3];
// i 를 육성할 때 그 조상 6칸의 상성(추정). 육성마의 affAuto 와 같은 식을 i 를 기준으로 쓴다
function affIn(i){const t=chOf(i),K=ROOTS(i),c=K.map(k=>k<64?chOf(k):0);return c.map((x,k)=>!x?0:k<2?pair(t,x)+pair(c[0],c[1])+triple(t,x,c[2+2*k])+triple(t,x,c[3+2*k]):triple(t,c[(k-2)>>1],x))}
const scoreIn=(i,ch=chOf)=>{const a=ROOTS(i).map(k=>k<64?ch(k):0),t=ch(i);return pair(t,a[0])+pair(t,a[1])+pair(a[0],a[1])+[2,3,4,5].reduce((s,k)=>s+triple(t,a[(k-2)>>1],a[k]),0)};
const chanceIn=(i,a,t)=>chance(a,t,0,ROOTS(i).map(k=>k<64&&N(k).r>=0?[N(k).r,N(k).s]:[-1,0]),affIn(i),base(i,a));
const fitOf=c=>[0,1,2].filter(k=>'SA'.includes(CARD[c][3][st.go[k]])).length,AUTO=8;
const hasRed=i=>N(i).r>=0&&N(i).s>0;
function wipe(i){for(let g=1;(i<<g)<64;g++)for(let k=i<<g;k<(i+1)<<g;k++)delete st.n[k]}
function geneApt(){const W=lack().sort((x,y)=>(y[1]-base(1,y[0]))-(x[1]-base(1,x[0])));return W.length?W[0][0]:st.go[1]}
const runLack=(i,f=start)=>st.run.reduce((s,m,a)=>s+(m<0?0:Math.max(0,m-f(i,a))),0);
function deep(keep,gene,share=1){const mx=st.mx||3;for(let k=2;k<64;k++){const n=st.n[k];if(!n)continue;if(k>=AUTO&&(!keep||n.auto)){delete st.n[k];continue}if(n.ra){n.r=-1;n.s=0;delete n.ra}delete n.b;if(k<AUTO&&n.auto){n.g=[];delete n.auto}}
 // 벌점: 인자를 붙일 말이 A 가 아님, 뛸 적성이 모자람(1단계마다, 먼 세대는 조상이 다 보이지 않아 작게), A 보다 낮음, 유전자 별이 모자람, 목표 적성이 안 맞음, 상성
 const W={red:4000,run:[0,1000,1000,1000,500,150],low:1,fit:[0,0,0,2,250,250]},RA=st.run.map((m,a)=>[a,m]).filter(x=>x[1]>=0),ga=geneApt(),need=lack().length;
 let wr=1;const LV=share?[0,.02,.05,.1,.2,.4,1]:[0,.1,1],cnt=Array.from({length:64},()=>Array(10).fill(0)),kids=k=>[k>>1,k>>2].filter(x=>x>0),add=(k,z)=>{const n=N(k);if(n.r>=0&&n.s)for(const x of kids(k))cnt[x][n.r]+=z*n.s};for(let k=2;k<64;k++)add(k,1);
 const B=new Map(CARDS.map(c=>[c[0],[...c[3]].map(x=>Math.min(A,GR.indexOf(x)))]));
 const GW=[];for(let k=2;k<8;k++){const own=N(k).g;GW[k]=own.length?own.map((a,z)=>[a,own.length>2||z?6:12,150]):gene&&need?[[ga,12,20]]:gene?[[ga,12,3]]:[]}
 const runC=(k,b)=>{let s=0,c=cnt[k];for(const[a,m]of RA){const g=lift(b[a],c[a]);if(g<m)s+=(m-g)*W.run[gen(k)]*wr;s+=(A-g)*W.low}return s},redC=(k,b,a,s)=>a<0||!s?0:W.red*(A-lift(b[a],cnt[k][a])),geneC=k=>k<8?GW[k].reduce((s,[a,w,p])=>s+p*Math.max(0,w-cnt[k][a]),0):0;
 const kidC=k=>{let s=0;for(const x of kids(k))if(x>1&&chOf(x)){const b=B.get(N(x).c);s+=runC(x,b)+redC(x,b,N(x).r,N(x).s)+geneC(x)}return s};
 const val=(i,c)=>{const ch=k=>k==i?c:chOf(k);return scoreIn(i>>1,ch)+scoreIn(i>>2,ch)+(i<32&&chOf(2*i)?scoreIn(i,ch):0)};
 // 적색 인자로 쓸 만한 적성: 뛸 적성과 유전자로 모을 적성, 이미 자손이 맡은 적성
 const auto=[],free=[];for(let i=4;i<64;i++){if(i>7&&!chOf(i)&&!chOf(i>>1)&&!auto.includes(i>>1))continue;if(i>7&&!chOf(i))auto.push(i);if(!hasRed(i)&&(chOf(i)||auto.includes(i)))free.push(i)}
 const F=new Set(free),AU=new Set(auto),used=new Map,use=(c,z)=>used.set(c,(used.get(c)||0)+z);
 const step=i=>{const n=edit(i),was=[n.c,n.r,n.s].join();if(AU.has(i)&&n.c)use(n.c,-1);
  const R=[];if(F.has(i)){const r0=[n.r,n.s];add(i,-1);const kinds=new Set([...RA.map(x=>x[0]),ga]);for(const x of kids(i)){if(x>1&&hasRed(x))kinds.add(N(x).r);if(x>1&&x<8)GW[x].forEach(y=>kinds.add(y[0]))}n.r=-1;n.s=0;R.push([-1,0,kidC(i)]);
   for(const a of kinds)for(let s=1;s<=mx;s++){n.r=a;n.s=s;add(i,1);R.push([a,s,kidC(i)+s*.5]);add(i,-1)}[n.r,n.s]=r0;add(i,1)}else R.push([n.r,n.s,0]);
  let L=[CARD[n.c]];if(AU.has(i)){const no=[i>>1,i^1,2*i,2*i+1].map(k=>k<64?chOf(k):0);L=CARDS.filter(c=>!no.includes(c[1]))}
  const V1=new Map,g=gen(i);let bv=1e18,b=null;for(const c of L){let v=V1.get(c[1]);if(v==null)V1.set(c[1],v=AU.has(i)?val(i,c[1]):0);const bb=B.get(c[0]),w=runC(i,bb)+W.fit[g]*(3-fitOf(c[0]))-v-(used.get(c[0])?.3:0);if(w+R[0][2]-1e4>bv)continue;for(const[a,s,q]of R){const z=w+q+redC(i,bb,a,s);if(z<bv-1e-9){bv=z;b=[c[0],a,s]}}}
  if(b){add(i,-1);n.c=b[0];n.r=b[1];n.s=b[2];add(i,1)}if(AU.has(i)){n.auto=1;use(n.c,1)}return[n.c,n.r,n.s].join()!=was};
 const all=[...new Set([...free,...auto])].sort((x,y)=>x-y);// 상성만 보는 배치에서 시작해 뛸 적성의 무게를 조금씩 올린다. 처음부터 무겁게 보면 상성이 낮은 배치에 갇힌다
 for(const w of LV){wr=w;for(let z=0;z<(w<1?2:8);z++){let ch=0;for(const i of all)if(step(i))ch=1;if(!ch)break}}
 // 돌려쓰기: 같은 세대의 다른 말을 그 윗세대째 베껴 와도 벌점이 거의 그대로면(상성 10 안쪽) 그렇게 한다. 키울 말의 수가 줄어든다
 if(share){const tot=()=>{let s=0;for(let k=2;k<64;k++)if(chOf(k)){const b=B.get(N(k).c),n=N(k);s+=runC(k,b)+redC(k,b,n.r,n.s)+geneC(k)+W.fit[gen(k)]*(3-fitOf(n.c))+(F.has(k)?n.s*.5:0)-(k<32?scoreIn(k):0)}return s};
  const own=k=>AU.has(k)&&F.has(k)&&(k>31||own(2*k)&&own(2*k+1)),tree=k=>{const o=[];for(let d=0;(k<<d)<64;d++)for(let z=0;z<1<<d;z++)o.push([d,z]);return o},sig=k=>tree(k).map(([d,z])=>{const n=N((k<<d)+z);return[n.c,n.r,n.s].join()}).join('|');
  const set=(k,c,a,s)=>{const n=edit(k);add(k,-1);n.c=c;n.r=a;n.s=s;add(k,1)};let cur=tot();
  for(const[lo,hi]of[[8,16],[16,32],[32,64]])for(let j=lo;j<hi;j++){if(!own(j))continue;const T=tree(j),me=sig(j),old=T.map(([d,z])=>{const n=N((j<<d)+z);return[n.c,n.r,n.s]}),C=new Map;for(let i=lo;i<hi;i++)if(i!=j&&chOf(i)){const q=sig(i);if(q!=me){const x=C.get(q)||{i,n:0};x.n++;C.set(q,x)}}
   let same=0;for(let i=lo;i<hi;i++)if(i!=j&&sig(i)==me)same++;let best=null,bv=cur+(same?-1e-6:10);
   for(const{i,n}of C.values()){if(n<=same||chOf(i)==chOf(j>>1)||chOf(i)==chOf(j^1))continue;T.forEach(([d,z])=>{const n=N((i<<d)+z);set((j<<d)+z,n.c,n.r,n.s)});const v=tot();if(v<bv){bv=v;best=T.map(([d,z])=>{const n=N((j<<d)+z);return[n.c,n.r,n.s]})}T.forEach(([d,z],x)=>set((j<<d)+z,...old[x]))}
   if(best){T.forEach(([d,z],x)=>set((j<<d)+z,...best[x]));cur=bv}}}
 // 별 줄이기: 꼭 필요한 별(s)과 있으면 더 좋은 별(b)을 나눈다. 꼭 필요한 것은 인자를 붙일 말의 A, 뛸 적성의 기준, 목표를 확정하지 못했을 때의 유전자 인자뿐이다
 const gMust=goals().some(([a,m])=>start(1,a)<m),must=k=>{let s=0;for(const x of kids(k))if(x>1&&chOf(x)){const b=B.get(N(x).c);for(const[a,m]of RA)s+=Math.max(0,m-lift(b[a],cnt[x][a]));s+=redC(x,b,N(x).r,N(x).s);if(x<8)for(const[a,w,p]of GW[x])if(p>=150||gMust)s+=Math.max(0,Math.min(w,start0G.get(x+','+a))-cnt[x][a])}return s},start0G=new Map;for(let x=2;x<8;x++)for(const[a,w]of GW[x])start0G.set(x+','+a,cnt[x][a]>=w?w:cnt[x][a]>=6?6:0);
 for(const i of free){const n=st.n[i];if(!n||!hasRed(i))continue;const b=n.s,m0=must(i);while(n.s>1){add(i,-1);n.s--;add(i,1);if(must(i)>m0){add(i,-1);n.s++;add(i,1);break}}if(b>n.s)n.b=b}
 for(const i of free)if(hasRed(i))edit(i).ra=1;
 if(gene)for(let i=2;i<8;i++)if(chOf(i)&&starsOf(i,ga)>=12&&!N(i).g.length){const n=edit(i);n.g=[ga];n.auto=1}}
// 부모나 조부모만 들어왔을 때 그 위를 채운다. 적색 인자가 하나도 없으면 목표에 맞춰 함께 놓는다
function grow(){if(!chOf(2)&&!chOf(3))return'';if(![2,3,4,5,6,7].some(i=>hasRed(i)&&!N(i).ra)){const o=autoStar(st.mx||3);o?.r.forEach(([a,s],k)=>{if(!s||!chOf(k+2))return;const n=edit(k+2);n.r=a;n.s=s})}deep(1,1);return' 현조부모까지 이어서 채웠어요.'}
// 키우는 순서: 가장 오래된 세대부터. 적성 인자를 맡은 말만 자세히 적는다
const goN=()=>[0,1,2].map(k=>APT[st.go[k]]),fitTag=c=>{const f=fitOf(c),a=[0,1,2].filter(k=>'SA'.includes(CARD[c][3][st.go[k]])).map(k=>APT[st.go[k]]);return`<span class="fit f${f}" title="원래 적성이 A인 것">${f==3?'셋 다 A':f?a.join('·')+' A':'맞는 적성 없음'}</span>`};
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0,mk=v=>v>150?'◎':v>50?'○':'△';
const runOn=()=>st.run.map((m,a)=>[a,m]).filter(x=>x[1]>=0),runTag=i=>runOn().map(([a,m])=>{const s=start(i,a),b=base(i,a);return`<span class="rn ${s<m?'ihLow':s>b?'up':''}" title="${APT[a]} ${GR[b]}${s>b?` → ${GR[s]} (조상 별 ${starsOf(i,a)}개)`:''}">${SH[a]}<b>${GR[s]}</b></span>`}).join('');
// 조상이 뛸 적성의 기준 고르기
const runHtml=()=>`<div class="runB"><b>조상이 뛸 적성</b><small>이보다 낮으면 윗세대의 적색 인자로 올려요</small><div>${st.run.map((m,a)=>`<label class="gl2">${APT[a]} <select data-run="${a}" aria-label="조상의 ${APT[a]} 최소 등급">${[-1,6,5,4,3,2].map(g=>`<option value="${g}" ${g==m?'selected':''}>${g<0?'안 봐요':g==6?'A':GR[g]+' 이상'}</option>`).join('')}</select></label>`).join('')}</div></div>`;
function fitHtml(){const row=g=>{const L=Array.from({length:1<<g},(_,k)=>(1<<g)+k).filter(chOf);if(!L.length)return'';const c=[3,2,1,0].map(f=>L.filter(i=>fitOf(N(i).c)==f).length),v=g<5?L.map(i=>scoreIn(i)):[],lo=v.filter(x=>x<=50).length,rn=L.filter(i=>!runLack(i)).length;
  return`<tr><td><b>${g<3?GEN[g]:GEN[g]+'부모'}</b> ${L.length}칸</td><td><span class="fit ${rn==L.length?'f3':''}">${rn}/${L.length}칸</span></td><td>${c.map((n,k)=>n?`<span class="fit f${3-k}">${['셋 다 A','둘이 A','하나만 A','없음'][k]} ${n}칸</span>`:'').join('')}</td><td>${g<4?`${mk(avg(v))} 평균 ${avg(v)}${lo?`<small> △ ${lo}칸</small>`:''}`:g<5?`평균 ${avg(v)} <small>현조부모 2마리만 센 값</small>`:'<small>맨 위 세대</small>'}</td></tr>`};
 return`<div class="scroll"><table class="fitT"><thead><tr><th></th><th>${runOn().map(([a])=>SH[a]).join('·')} 모두 뛸 수 있음</th><th>${goN().join('·')} 적성</th><th>그 말을 키울 때의 상성</th></tr></thead><tbody>${[1,2,3,4,5].map(row).join('')}</tbody></table></div><p class="hint">조상이 뛸 적성을 먼저 맞추고, 그 안에서 상성이 높은 말을 골라요. 고조·현조부모는 ${goN().join('·')} 적성도 함께 봐요. 현조부모는 그 위 세대가 화면에 없어서 원래 적성으로만 세고, 고조부모도 현조부모 2마리의 별만 세요.</p>${!rev&&[2,3,4,5,6,7].some(i=>chOf(i)&&runLack(i))?'<p class="hint warnH">부모·조부모 중에 별을 모아도 기준에 못 미치는 말이 있어요. 가계도에서 고른 부모·조부모는 바꾸지 않아요. 역설계에서는 기준에 맞는 부모·조부모를 먼저 찾아 줘요.</p>':''}`}
function drawDeep(){$('deep').innerHTML=runHtml()+(chOf(2)||chOf(3)?fitHtml()+deepHtml():'<p class="hint">부모와 조부모를 먼저 정하면, 그 위 증조·고조·현조를 어떻게 준비할지 알려 줘요.</p>')}
function deepHtml(){const ga0=geneApt(),gl=i=>N(i).g.length?N(i).g:[ga0];let step=0;
 return[5,4,3,2,1].map(g=>{const all=Array.from({length:1<<g},(_,k)=>(1<<g)+k).filter(chOf);if(!all.length)return'';step++;
  // 같은 말·같은 인자는 한 줄로 묶는다 (한 마리를 여러 칸에 쓸 수 있다)
  const R=new Map,F=new Map;for(const i of all){const n=N(i);if(!hasRed(i)&&!(g<3&&gl(i).some(a=>starsOf(i,a)>=6||N(i).g.length))){if(!runLack(i)||g>4){const f=F.get(n.c);F.set(n.c,(f||0)+1);continue}}const st0=hasRed(i)?start(i,n.r):A,key=[n.c,n.r,n.s,st0,g<3?i:runOn().map(([a])=>start(i,a)).join('')].join();(R.get(key)||R.set(key,[]).get(key)).push(i)}
  const rows=[...R.values()].map(L=>{const i=L[0],n=N(i),r=hasRed(i),s0=r?start(i,n.r):A,b=r?base(i,n.r):A,gt=g<3?gl(i).map(a=>[a,starsOf(i,a)]).filter(x=>x[1]>=6||N(i).g.length):[],c=r&&s0<A?chanceIn(i,n.r,A):1;
   const mo=r?more3(i):[];const how=!r?'':b>=A?`원래 A라서 바로 노릴 수 있어요`:s0>=A?`${GR[b]}지만 조상의 별 ${starsOf(i,n.r)}개로 시작부터 A가 돼요`:`${GR[b]}라서 ${GR[s0]}로 시작해요. 4월 계승까지 가서 A가 될 확률은 ${pc(c)}`;
   return`<div class="dr ${r&&s0<A?'warnr':''}">${face(n.c)}<div><b>${esc(nm(n.c))}</b><small>${L.length>1?`${GEN[g]} ${L.length}칸`:label(i)}${g<4&&L.length==1?`, 키울 때 상성 ${scoreIn(i)}`:''}</small></div><div>${r?`<span class="sk has">${APT[n.r]} ${'★'.repeat(n.s)}</span>`:'<span class="sk">적성 인자는 자유</span>'}</div><div class="hw"><div>${runTag(i)}</div>${mo.length?`<div class="m3"><q>★3 추천</q> 3성이면 ${mo.join(', ')}</div>`:''}${how}${gt.map(([a,v],j)=>`${how||j?'<br>':''}<span class="ge">${APT[a]} 유전자 인자 ${v>=12?'확정':v>=6?'약 40%':'별 부족'} (조상 별 ${v}개)</span>`).join('')}${g>2?' '+fitTag(n.c):''}</div></div>`}).join('');
  return`<section><h3>${step}. ${GEN[g]}${g>1?` ${all.length}칸`:''}</h3>${rows}${F.size?`<p class="fr">${rows?'나머지는':'모두'} 적성 인자가 없어도 돼요: ${[...F].map(([c,n])=>`<span>${face(c)}${esc(nm(c))}${n>1?' ×'+n:''}${g>2?fitTag(c):''}</span>`).join('')}</p>`:''}</section>`}).join('')}

// ── 역설계: 만들고 싶은 말(목표 적성 + 목표 스킬) → 카드 덱, 부모·조부모, 적성 인자 ──
// 순서: 육성마가 가진 스킬 → 카드 덱 6장 → 남은 일반 스킬은 흰 인자, 계승 고유기는 그 캐릭터를 부모·조부모로
// SK: 번호 → {n 이름, g 금색, k 효과, f 계열, low 아래 단계, ch 계승기 주인}. SC: 서포트 카드 {id,n,t,r,ty,h 힌트로 얻는 스킬,e 이벤트로 얻는 스킬}
const SK=new Map,UP=dzUni().up,KIT=Object.fromEntries(D.cards.map(c=>[c[0],c[6]]));for(const i of dzUni().ok)SK.set(i,{id:i,n:skillName(i),g:dzGold(i),k:dzKind(i),f:D.skills[i][5]||i,low:dzLow(i).map(Number),ch:0});for(const i of dzUni().inh)SK.set(i,{id:i,n:skillName(i),g:false,k:dzKind(i),f:'i'+i,low:[],ch:inhCard(i)||0});
let rev=false,rq='',PL=null,PK='',VC=null,VS=null,VK=0;
const sty=()=>Math.max(1,st.go[2]-5),V=i=>VC?.v.get(i)?.v??0,sure=i=>{const v=VC?.v.get(i);return!!v&&v.v>v.e},vt=i=>VC?.v.has(i)?V(i).toFixed(2)+'마신':'값 없음',okS=i=>{let w=VC?.x.get(i);return!w&&!limits(i)},XK=()=>VK+'|'+dzZ.one;
// 덱 짜기의 계산을 이 탭의 목표와 각질로 돌린다. 덱 짜기 탭의 내용은 그대로 둔다
function asDz(G,own,f){const z=dzZ,c=dzC,s=sty();dzZ={st:s,one:z.one,no:z.no,m:{[s]:{goal:G,own,d:[dzOne(),dzOne()]}}};dzC=VC;try{return f()}finally{dzZ=z;dzC=c}}
function vc(){if(VS!==dzS0){VS=dzS0;VC=null}const C=asDz([],[],dzCo);if(C!=VC){VC=C;VK++;DM.clear();CM.clear()}}const DM=new Map,CM=new Map;
async function load(){const s=dzS0;await dzLoad();if(dzS0!==s&&view0=='ih')draw()}
let mMsg='';async function measure(){if(dzRun)return;const me=dzRun=Date.now(),s=sty(),c=JSON.stringify(L.course),put=x=>{mMsg=x;if($('mMsg'))$('mMsg').textContent=x};put('재는 중이에요.');draw();try{const R=await mMeasure([s],{live:()=>dzRun==me&&JSON.stringify(L.course)==c,say:(x,p)=>put(`${x.startsWith(M_ST[s])?'':M_ST[s]+' '}${x} ${Math.floor(p*100)}%`)});if(R)dzS0=R}catch(e){fail(e)}finally{if(dzRun==me)dzRun=0;dzC=null;VC=null;if(!mOn)mDrop();draw()}}
const msHtml=()=>{const q=M_ST[sty()];return`<p class="hint">${VC.n>100?`오른쪽 숫자는 계획 코스(${esc(courseName(COURSE[L.course.id]))})의 ${q} 마신이에요.`:dzRun?`<span id="ih_mMsg">${esc(mMsg||dzMsg)}</span> <button id="ih_mStop">멈추기</button>`:`이 코스의 ${q} 마신을 아직 재지 않아서 지금은 스킬 개수로만 골라요. <button id="ih_mGo">${q} 마신 재기</button>`}</p>`};
// 이 스킬들을 얻으면 살 수 있는 스킬 모두(하위, ○ → ◎)
const reach=a=>{const o=new Set;for(const i of a){const s=SK.get(i);if(s)for(const j of[i,...s.low,...(UP.get(i)||[])])if(SK.has(j))o.add(j)}return o};
const SC=D.sup.map(x=>({id:x[0],n:x[1],t:x[2].replace(/^\[|\]$/g,''),r:x[3],ty:x[6],h:reach(x[4].map(Number)),e:reach(x[5].map(Number))})),SCI=new Map(SC.map(c=>[c.id,c])),cardOf=id=>SCI.get(+id),TYN=TYPE;
const sicon=i=>{const k=D.skills[i][2];return D.icons[k]?`<img class="si" src="${imgUrl(D.icons,k)}" alt="">`:''},cimg=id=>`<img class="ci" src="${imgUrl(D.supi,id)}" alt="" loading="lazy">`;
const goalsS=()=>(st.sk||[]).filter(i=>SK.has(i)).sort((a,b)=>V(b)-V(a));
function topSkills(){const t=CARD[N(1).c],own=reach(KIT[N(1).c]||[]),can=new Set(own);SC.forEach(c=>{c.h.forEach(i=>can.add(i));c.e.forEach(i=>can.add(i))});
 const f=new Set,o=[],lim={g:6,w:5};let inh=0;for(const s of[...SK.values()].filter(s=>okS(s.id)&&sure(s.id)&&V(s.id)>0&&s.k!='방해').sort((a,b)=>V(b.id)-V(a.id))){if(f.has(s.f))continue;if(s.ch?inh>=2||CARD[s.ch]?.[1]==t?.[1]:!lim[s.g?'g':'w']||!can.has(s.id))continue;f.add(s.f);if(s.ch)inh++;else lim[s.g?'g':'w']--;o.push(s.id);if(o.length>=13)break}return o}
// 칸 i 의 말이 카드 s(6칸)로 목표 G 를 얻는 곳: Map(스킬 → 'own' 또는 카드)
const owG=(i,G)=>{const o=reach(owAt(i));return G.filter(x=>o.has(x))},dkOf=(i,s,pool=[],lk=[])=>({c:N(i).c,s:lxPad(s,6),pool,lk});
function gotOf(i,G,s){const o=new Set(owG(i,G)),m=asDz(G,[...o],()=>dzGain(dkOf(i,s))).m,r=new Map;for(const x of G){const a=m.get(x);if(o.has(x)||a?.includes('h'))r.set(x,'own');else if(a)r.set(x,cardOf(a[0]))}return r}
const fillOf=(i,G,s,re)=>asDz(G,owG(i,G),()=>dzFill(dkOf(i,s),re).s);
const RUNL=[[0,0],[1,14],[2,11],[3,9],[3,7],[1,4],[1,1],[8,7]];
function makePlan(){const t=N(1).c,tch=chOf(1),G=goalsS(),W=lack(),own=ownAt(1),o={G,W,src:new Map,note:[]};
 const white=G.filter(i=>!SK.get(i).ch),inh=G.filter(i=>SK.get(i).ch&&CARD[SK.get(i).ch]?.[1]!=tch);
 white.forEach(i=>own.has(i)&&o.src.set(i,['own']));const dk=white.length?fillOf(1,white,[],1).filter(Boolean):[];o.deck=dk.map(cardOf);gotOf(1,white,dk).forEach((c,i)=>c!='own'&&o.src.set(i,['card',c]));
 const left=white.filter(i=>!o.src.has(i));o.left=left;
 // 부모·조부모: 상성 + 목표 계승 고유기 + 만들 수 있는 적성 인자 + 남은 일반 스킬을 원래 가진 말
 const keep=st.keep,fix=[2,3,4,5,6,7].map(i=>keep?N(i).c:0),want=inh.slice(0,6).map(i=>SK.get(i).ch),lw=left.map(i=>SK.get(i).g?SK.get(i).low.find(k=>SK.has(k)&&!SK.get(k).g):i);
 const need=W.map(([a,tg])=>{const d=Math.min(tg,A)-base(1,a);return[a,Math.ceil([0,1,4,7,10][Math.max(0,Math.min(4,d))]/(st.mx||3))]});
 const kit={};for(const c of CARDS)kit[c[0]]=reach(KIT[c[0]]||[]);
 let RL=[0,0];const nd=new Map(CARDS.map(c=>{const n=st.run.reduce((s,m,a)=>s+(m<0?0:[0,1,4,7,10,20,30][Math.max(0,m-GR.indexOf(c[3][a]))]),0);return[c[0],n]})),runN={get:c=>RL[0]*Math.max(0,nd.get(c)-RL[1])};
 const val=s=>{const ch=k=>k==1?tch:CARD[s[k-2]]?.[1]||0;let v=score(ch);want.forEach((c,k)=>{const at=s.indexOf(c);if(at>=0)v+=90-k*3+(at<2?6:0)});lw.forEach(i=>{if(i&&s.some(c=>kit[c]?.has(i)))v+=14});
  const use=new Set;for(const[a,n]of need){let m=0;for(let k=0;k<6&&m<n;k++)if(!use.has(k)&&s[k]&&'SA'.includes(CARD[s[k]][3][a])){use.add(k);m++}v-=(n-m)*60}for(const c of s)if(c)v-=runN.get(c);return v};
 const bad=(s,k,c)=>{const ch=j=>CARD[s[j]]?.[1],x=CARD[c][1];if(x==tch)return true;if(k<2)return ch(1-k)==x||ch(2+2*k)==x||ch(3+2*k)==x;const p=(k-2)>>1;return ch(p)==x||ch(k^1)==x};
 const seeds=[[],...['중','A'].map((_,z)=>CARDS.filter(c=>c[1]!=tch).map(c=>[c[0],pair(tch,c[1])]).sort((a,b)=>b[1]-a[1]).slice(z*4,z*4+3).map(x=>x[0]))];
 const solve=()=>{let bs=null,bv=-1e9;for(const sd of seeds){const s=[...fix];want.forEach(c=>{const k=[0,1,2,3,4,5].find(k=>!s[k]&&!s.includes(c)&&!bad(s,k,c));if(k!=null)s[k]=c});sd.forEach(c=>{const k=s.findIndex((x,k)=>!x&&!bad(s,k,c));if(k>=0&&!s.includes(c))s[k]=c});
  let v=val(s);for(let r=0;r<5;r++){let ch=0;for(let k=0;k<6;k++){if(fix[k])continue;let b=s[k],m=v;for(const c of CARDS){if(c[0]==s[k]||bad(s,k,c[0]))continue;const q=[...s];q[k]=c[0];const z=val(q);if(z>m+1e-9){m=z;b=c[0]}}if(b!=s[k]){s[k]=b;v=m;ch=1}}if(!ch)break}
  if(v>bv){bv=v;bs=s}}return bs};
 // 상성만 보고 고른 부모·조부모부터 해 보고, 그 가계로 증조까지 다 뛸 수 있게 만들 수 없으면 별이 덜 드는 말 쪽으로 조금씩 옮긴다
 const old=st;let bs=null,bl=1e9;const seen=new Set;for(const x of RUNL){RL=x;const s=solve(),k=s.join();if(seen.has(k))continue;seen.add(k);const l=grown(s,0).l;if(l<bl){bl=l;bs=s}if(!l)break}Object.assign(o,grown(bs,1).o);
 o.anc=bs;inh.forEach(i=>{const k=bs.indexOf(SK.get(i).ch);if(k>=0)o.src.set(i,['inh',k])});
 // 적성 인자는 지금 가계도의 자동 배치와 같은 계산
 lw.forEach((l,k)=>{if(!l)return;const at=bs.findIndex(c=>kit[c]?.has(l));o.src.set(left[k],['white',at,l])});return o
 function grown(bs,share){const o={};st={...clone(old),n:{1:clone(old.n[1])}};bs.forEach((c,k)=>{if(!c)return;const h=old.n[k+2];st.n[k+2]=keep&&h?clone(h):h?.c==c?{...clone(h),r:-1,s:0,ra:0,...(h.auto?{g:[],auto:0}:{})}:{...node(),c}});if(keep)for(const k in old.n)if(k>7)st.n[k]=clone(old.n[k]);
 try{o.score=score();const a=W.length?autoStar(old.mx||3,holdP):null;o.red=a?a.r:Array(6).fill([-1,0]);o.p=a?a.p:1;o.apt=W.map(([a,tg])=>({a,tg,b:base(1,a),n:o.red.reduce((s,x)=>s+(x[0]==a?x[1]:0),0),p:chance(a,tg,holdP(a),o.red,affs()),q:chance(a,tg,0,o.red,affs())}));o.low=o.red.map(([a,s],k)=>s>0&&start(k+2,a)<A?start(k+2,a):-1);o.aff=affs();o.red.forEach(([a,s],k)=>{const n=st.n[k+2];if(n){delete n.ra;delete n.b;n.r=s?a:-1;n.s=s;delete n.auto}});deep(keep?1:0,1,share);o.red=o.red.map(([a,s],k)=>s?[a,s]:N(k+2).ra?[N(k+2).r,N(k+2).s,1]:[a,s]);o.st=st;let l=0;for(let k=2;k<16;k++)if(chOf(k))l+=runLack(k);return{o,l}}finally{st=old}}}
const POS=['부모 1','부모 2','조부모 1','조부모 2','조부모 3','조부모 4'];
const chip=(i,x='')=>{const s=SK.get(i);return`<span class="ck ${s.g?'gold':''} ${s.ch?'inh':''}">${sicon(i)}${esc(s.n)}${x}</span>`};
function drawFind(){const el=$('rFind');if(!el)return;const has=new Set(st.sk||[]);let L=[...SK.values()].filter(s=>okS(s.id)&&s.k!='방해'&&hit(s.n+(s.ch?' '+nm(s.ch):''),rq)&&!has.has(s.id)).sort((a,b)=>V(b.id)-V(a.id)||b.g-a.g).slice(0,40);
 el.innerHTML=L.map(s=>`<button data-sadd="${s.id}">${sicon(s.id)}<span><b>${esc(s.n)}</b><small>${s.ch?'계승 고유기, '+esc(nm(s.ch)):s.g?'금색':'일반'}</small></span><em>${VC.v.has(s.id)?V(s.id).toFixed(2):'–'}</em></button>`).join('')||'<p class="hint">맞는 스킬이 없어요.</p>'}
const withSt=(s,f)=>{const o=st;st=s;try{return f()}finally{st=o}};
// 한 마리로 돌려쓸 수 있는 칸끼리 묶는다: 같은 의상, 같은 적색 인자(자유인 칸은 아무 것이나), 화면에 보이는 부모도 같아야 한다.
// 자기 조상이 될 수는 없으므로, 묶음끼리 서로의 조상이 되면 묶지 않는다. 칸 번호 → 묶음 {c,a,s,L[칸],k 색 번호}
function shareOf(){const G=[],of={},fit=(i,q)=>chOf(i)&&N(i).c==N(q).c&&(!hasRed(i)||!hasRed(q)||N(i).r==N(q).r)&&(i>31||fit(2*i,2*q)&&fit(2*i+1,2*q+1)||fit(2*i,2*q+1)&&fit(2*i+1,2*q));
 const above=(x,y,seen=new Set)=>x==y||!seen.has(x)&&(seen.add(x),[...x.up].some(z=>above(z,y,seen)));
 for(let i=2;i<64;i++){if(!chOf(i))continue;const kid=of[i>>1],a=hasRed(i)?N(i).r:-1;const C=G.filter(x=>x.c==N(i).c&&(a<0||x.a<0||x.a==a)&&fit(i,x.L[0])&&!(kid&&above(x,kid))).sort((x,y)=>(y.a==a)-(x.a==a)||y.L.length-x.L.length);let x=C[0];if(!x)G.push(x={c:N(i).c,a,s:0,L:[],up:new Set});x.L.push(i);if(a>=0){x.a=a;x.s=Math.max(x.s,N(i).s)}of[i]=x;if(kid)kid.up.add(x)}
 G.filter(x=>x.L.length>1).sort((x,y)=>y.L.length-x.L.length).forEach((x,k)=>x.k=k+1);for(const x of G)x.m=x.L.some(i=>more3(i,x.s).length);return{G,of}}
const NC=12,shC=x=>x?.k?` sh sh${(x.k-1)%NC}`:'',shN=x=>x?.k?`<i class="shN">${x.k}</i>`:'';
// 게임의 랭크 그림. 뛸 적성과 목표 적성 가운데 시작할 때 A 가 아닌 것만 보여 준다
const gIm=g=>D.gr?.[GR[g]]?`<img src="${imgUrl(D.gr,GR[g])}" alt="${GR[g]}">`:`<b style="color:${GCOL[g]}">${GR[g]}</b>`;
const notA=i=>[...new Set([...runOn().map(x=>x[0]),...st.go.slice(0,3)])].sort((x,y)=>x-y).filter(a=>start(i,a)<A).map(a=>{const s=start(i,a),b=base(i,a),low=st.run[a]>s;return`<u class="${low?'ihLow':''}" title="${APT[a]} ${GR[b]}${s>b?`, 조상의 별로 ${GR[s]}에서 시작`:''}${low?' (기준보다 낮아요)':''}">${SH[a]}${gIm(s)}</u>`}).join('');
// 적힌 별(s)로도 되지만 3성이면 더 좋아지는 점(다른 칸은 추천한 별을 받은 것으로 본다). 없으면 빈 배열: 적힌 별로 충분하다
function more3(i,s=N(i).s){const o=[],a=N(i).r;if(!hasRed(i)||s>2)return o;const at=(x,z)=>six(x).reduce((v,k)=>v+(k!=i&&N(k).r==a?Math.max(N(k).s,N(k).b||0):0),0)+z,who=x=>x==1?'육성마':`${label(x)} ${nm(N(x).c)}`;
 for(const x of[i>>1,i>>2]){if(!chOf(x))continue;const p=at(x,s),q=at(x,3),b=base(x,a),g=lift(b,p),h=lift(b,q);if(h>g&&(x>1||st.t[a]>g))o.push(`${who(x)}의 ${APT[a]}가 ${GR[g]} 대신 ${GR[h]}로 시작해요`);
  if(x>1&&x<8&&(N(x).g.length?N(x).g:lack().length?[geneApt()]:[]).includes(a)){if(p<12&&q>=12)o.push(`${who(x)}의 ${APT[a]} 유전자 인자가 확정돼요`);else if(p<6&&q>=6)o.push(`${who(x)}에게 ${APT[a]} 유전자 인자가 약 40%로 붙을 수 있어요`)}
  if(x==1&&st.t[a]>h){const f=v=>chance(a,st.t[a],0,reds().map((y,k)=>k==i-2?[a,v]:y),affs()),u=f(s),w=f(3);if(w>u+5e-4)o.push(`육성마의 ${APT[a]}가 ${GR[st.t[a]]}가 될 확률이 ${pc(u)}에서 ${pc(w)}로 올라요`)}}return o}
const redTag=(i,s=N(i).s,m=more3(i,s))=>hasRed(i)?`<em title="${APT[N(i).r]} 적색 인자가 ${s}성 이상이면 돼요${m.length?`. 3성이면 ${m.join(', ')}`:''}">${APT[N(i).r]} ★${s}</em>${m.length?`<q title="${m.join(', ')}">★3 추천</q>`:''}`:'<em class="free" title="적색 인자는 무엇이든 괜찮아요">인자 자유</em>';
// 조부모 넷마다 그 위 세 세대를 얼굴로 보여 준다
const upTree=({G,of})=>{const M=G.filter(x=>x.k).sort((x,y)=>x.k-y.k),cell=i=>chOf(i)?`<span class="upC${shC(of[i])}" title="${esc(nm(N(i).c)+' '+CARD[N(i).c][2])}">${shN(of[i])}${face(N(i).c)}<b>${esc(nm(N(i).c))}</b>${redTag(i,of[i].s)}<span class="gA">${notA(i)}</span></span>`:'<span></span>';
 return`<div class="shB"><b>실제로 키울 말은 ${G.length}마리예요</b><small>${G.reduce((s,x)=>s+x.L.length,0)}칸 가운데 색과 번호가 같은 칸은 한 마리만 키워서 돌려쓸 수 있어요. 흰 칸은 한 번만 쓰는 말이에요.</small><div>${M.map(x=>`<span class="shI${shC(x)}">${shN(x)}${face(x.c)}<span><b>${esc(nm(x.c))}</b><small>${x.a>=0?`${APT[x.a]} ★${x.s}${x.m?' (★3 추천)':''}`:'인자 자유'}, ${x.L.length}칸</small></span></span>`).join('')}</div></div>
 <p class="hint lgd"><span class="upR"><em>마일 ★1</em></span> 마일 적색 인자가 1성 이상이면 충분해요 <span class="upR"><q>★3 추천</q></span> 적힌 별로도 되지만 3성이면 아랫세대가 더 좋아져요 <span class="upR"><em class="free">인자 자유</em></span> 적색 인자는 무엇이든 괜찮아요 <span class="gA"><u>더${gIm(3)}</u></span> 시작할 때 A가 아닌 적성이에요. 표시가 없으면 모두 A예요</p>
 <div class="upT">${[4,5,6,7].filter(chOf).map(q=>`<div class="upF"><div class="upH">${face(N(q).c)}<b>${esc(nm(N(q).c))}</b><small>${POS[q-2]}의 가계</small></div>${[1,2,3].map(d=>`<div class="upR u${d}"><i>${GEN[2+d]}</i>${Array.from({length:1<<d},(_,k)=>cell((q<<d)+k)).join('')}</div>`).join('')}</div>`).join('')}</div>`};
function drawRev(){const c=CARD[N(1).c],G=goalsS();
 $('rL').innerHTML=`<section class="card"><div class="cap"><b>만들 말</b></div><div class="body"><button class="trainee" data-pick="1">${face(N(1).c)}<span><small>육성마</small><b>${c?esc(nm(c[0])):'눌러서 고르기'}</b><small>${c?esc(c[2]):''}</small></span></button><div class="auto">${goHtml()}</div>
  <div class="lk">${goals().map(([a,t])=>`<span class="${base(1,a)<t?'ihNo':''}">${APT[a]} ${c?GR[base(1,a)]:'-'}${base(1,a)<t?` → ${GR[t]}`:''}</span>`).join('')}</div>
  <label class="gl2">적성 인자 별 <select data-mx><option value="3">★3까지</option><option value="2" ${st.mx==2?'selected':''}>★2까지</option></select></label><label class="gl2"><input type="checkbox" data-keep2 ${st.keep?'checked':''}> 가계도에 넣어 둔 부모는 그대로 두기</label>${runHtml()}</div></section>
 <section class="card"><div class="cap"><b>목표 스킬 ${G.length}개</b><span class="sp"></span><button id="ih_sTop">마신 높은 순으로 담기</button><button id="ih_gSave">저장</button><button id="ih_sClr">비우기</button></div><div class="body"><div class="cks">${G.map(i=>`<button class="ckb" data-sdel="${i}" title="빼기">${chip(i,' ×')}</button>`).join('')||'<p class="hint">아래에서 스킬을 찾아 담아 주세요.</p>'}</div>
  <button id="ih_sDum" class="wide">더미 제작에서 고른 스킬 가져오기</button><input type="search" id="ih_rq" value="${esc(rq)}" placeholder="스킬 이름, 캐릭터 이름, 초성" aria-label="스킬 찾기"><div id="ih_rFind"></div>${msHtml()}</div></section>`;
 $('rq').oninput=e=>{rq=e.target.value;drawFind()};drawFind();
 if(!c||!goals().length&&!G.length){$('rR').innerHTML='<section class="card"><div class="body"><p class="hint">육성마와 목표를 고르면 필요한 인자, 부모, 카드 덱이 나와요.</p></div></section>';return}
 const key=JSON.stringify([st,XK(),dzZ.no]);if(PK!=key){PL=makePlan();PK=key}const P=PL,SG=withSt(P.st,shareOf),cnt=k=>P.G.filter(i=>P.src.get(i)?.[0]==k).length,none=P.G.filter(i=>!P.src.has(i)),sureN=P.W.length?P.p:1;
 const s0=P.W.length?P.apt.reduce((p,x)=>p*x.q,1):1,verdict=s0<sureN-1e-9?[sureN>1-1e-9||s0>=.5?'g1':'g0',`유전자가 모두 발동하면 개조 확률 ${pc(sureN)}, 하나도 발동하지 않으면 ${pc(s0)}`]:sureN>1-1e-9?['g2',P.W.length?'적성 개조가 시작부터 확정돼요':'적성 개조가 필요 없어요']:sureN>=.5?['g1',`4월 계승까지 가면 개조될 수 있어요 (확률 ${pc(sureN)})`]:sureN>0?['g0',`개조는 어려워요 (확률 ${pc(sureN)})`]:['g0','부모·조부모의 인자만으로는 개조할 수 없어요'];
 const inh=[0,1,2,3,4,5].map(k=>P.G.filter(i=>{const s=P.src.get(i);return s?.[0]=='inh'&&s[1]==k})),wh=[0,1,2,3,4,5].map(k=>P.G.filter(i=>{const s=P.src.get(i);return s?.[0]=='white'&&s[1]==k}).map(i=>P.src.get(i)[2]));
 const anc=k=>{const c=P.anc[k],[a,s]=P.red[k];return c?`<div class="n ra${shC(SG.of[k+2])}"><div class="who">${shN(SG.of[k+2])}${face(c)}<span><small>${POS[k]}</small><b>${esc(nm(c))}</b><small>${esc(CARD[c][2])}</small></span><u>♡ ${P.aff[k]}</u></div><span class="gA">${withSt(P.st,()=>notA(k+2))}</span>${s?`<span class="sk has">${APT[a]} ${'★'.repeat(s)}${withSt(P.st,()=>more3(k+2)).length?` <q title="${withSt(P.st,()=>more3(k+2)).join(', ')}">★3 추천</q>`:''}${P.red[k][2]?' <small>부모를 키울 때 필요</small>':''}</span>${P.low[k]>=0?`<span class="need">원래 ${APT[a]} ${GR[P.low[k]]}라서 이 말도 A로 올려야 인자가 붙어요</span>`:''}`:'<span class="sk">적성 인자는 자유</span>'}${inh[k].map(i=>chip(i)).join('')}${wh[k].map(i=>chip(i,' <small>흰 인자</small>')).join('')}</div>`:''};
 const src=i=>{const s=P.src.get(i),x=SK.get(i);if(!s)return['ihNo',x.ch?(CARD[x.ch]?.[1]==chOf(1)?'육성마 본인의 고유기예요':'부모·조부모 6칸에 다 못 넣었어요'):'지금 나온 카드와 인자로는 얻을 곳이 없어요'];
  if(s[0]=='own')return['',reach(KIT[N(1).c]||[]).has(i)?'육성마가 원래 가진 스킬':'따로 얻는 스킬로 표시했어요'];if(s[0]=='card'){const c=s[1],h=[c.e.has(i)&&'이벤트',c.h.has(i)&&'힌트'].filter(Boolean).join(', ');return['',`${esc(c.n)} 카드 ${h}`]}
  if(s[0]=='inh')return['maybe',`${POS[s[1]]} ${esc(nm(P.anc[s[1]]))}의 고유 인자`];return['maybe',(x.g?`금색은 못 얻어요. 아래 단계 '${esc(SK.get(s[2]).n)}'만 흰 인자로 `:'흰 인자로 ')+(s[1]>=0?`(${POS[s[1]]} ${esc(nm(P.anc[s[1]]))}의 보유 스킬)`:'(부모를 키울 때 이 스킬을 배워 두기)')]};
 $('rR').innerHTML=`<section class="verd ${verdict[0]}"><b>${verdict[1]}</b><span>목표 스킬 ${P.G.length}개 중 육성마·카드로 ${cnt('own')+cnt('card')}개, 인자로 ${cnt('inh')+cnt('white')}개${none.length?`, 얻을 곳 없음 ${none.length}개`:''}</span><span class="sp"></span><button id="ih_rPut">가계도에 넣기</button><button id="ih_rDeck">덱 짜기로 보내기</button></section>
 ${P.W.length?`<section class="card"><div class="cap"><b>1. 적성 개조</b><small>부모와 조부모 6명의 같은 적성 별을 모아요</small></div><div class="body aptR">${P.apt.map(x=>{const d=x.tg-x.b,need=x.tg>A||d>4?0:[0,1,4,7,10][d];return`<div><b>${APT[x.a]} <span style="color:${GCOL[x.b]}">${GR[x.b]}</span> → <span style="color:${GCOL[x.tg]}">${GR[x.tg]}</span></b><span>${P.red.map((r,k)=>r[0]==x.a&&r[1]?`${POS[k]} ★${r[1]}`:'').filter(Boolean).join(', ')||'인자 없음'}</span><span>별 ${x.n}개로 시작 ${GR[lift(x.b,x.n)]}<small>${need?(x.n>=need?'':` (확정은 ${need}개)`):x.tg>A?' (S는 4월 계승으로만)':' (별로는 4단계까지)'}</small></span><b class="p">${pc(x.p)}${x.q<x.p-1e-9?`<small>유전자 미발동 ${pc(x.q)}</small>`:''}</b></div>`}).join('')}</div><div class="body gdR"><div class="gdT"><small>가진 유전자 인자</small>${P.apt.map(x=>gSel(x.a,holdP(x.a))).join('')}<small>고르면 유전자가 발동하는 것으로 보고 배치를 다시 정해요.</small></div>${(o=>`<p class="hint"><b>유전자로 확정하려면 모두 ${o.g}개:</b> ${o.need.map(x=>`${APT[x.a]} ${[x.n?`★${x.n}개`:'',x.g?`유전자 ${x.g}개`:''].filter(Boolean).join(' + ')}`).join(', ')}</p>`)(genePlan(P.W,st.mx==2?2:3))}${P.apt.map(x=>guide(x.a,x.tg,x.n,holdP(x.a))).join('')}</div></section>`:''}
 <section class="card"><div class="cap"><b>2. 부모와 조부모</b><small>전체 상성 ${P.score>150?'◎':P.score>50?'○':'△'} ${P.score}</small></div><div class="body"><div class="ihR2">${[0,1].map(p=>`<div class="fam">${anc(p)}<div class="ihR2">${anc(2+2*p)}${anc(3+2*p)}</div></div>`).join('')}</div></div></section>
 <section class="card"><div class="cap"><b>3. 증조부모부터 현조부모까지</b><small>색과 번호가 같으면 한 마리로 돌려써요</small></div><div class="body">${withSt(P.st,()=>fitHtml()+upTree(SG)+`<details class="gdD" id="ih_upD" ${UO?'open':''}><summary>키우는 순서와 인자 자세히 보기</summary><div id="ih_deepR">${deepHtml()}</div></details>`)}</div></section>
 <section class="card"><div class="cap"><b>4. 육성마의 카드 덱</b><small>목표 스킬을 가장 많이 채우는 순서예요</small>${dzZ.no.length?`<span class="sp"></span><button id="ih_noClr">없는 카드 ${dzZ.no.length}장 되돌리기</button>`:''}</div><div class="body deck">${P.deck.map(c=>`<div class="dc">${cimg(c.id)}<div><b>${esc(c.n)}</b><small>${'R,SR,SSR'.split(',')[c.r-1]} ${TYN[c.ty]||''}, ${esc(c.t)}</small><div class="cks">${P.G.filter(i=>P.src.get(i)?.[1]==c).map(i=>chip(i)).join('')}</div></div><button class="x" data-no="${c.id}" title="이 카드 없이 다시 찾기">없어요</button></div>`).join('')}${P.deck.length<6?`<div class="dc free"><p>${P.deck.length?'나머지 ':''}${6-P.deck.length}칸은 자유예요. ${P.G.length?'더 넣어도 목표 스킬이 늘지 않아요.':'목표 스킬을 담으면 카드가 나와요.'}</p></div>`:''}</div></section>
 <section class="card"><div class="cap"><b>5. 부모부터 현조부모까지의 카드 덱</b><small>같은 덱을 쓰는 말끼리 묶었어요</small></div><div class="body" id="ih_adR"></div></section>
 <section class="card"><div class="cap"><b>6. 스킬마다 얻는 곳</b></div><div class="body srcs">${P.G.map(i=>{const[k,t]=src(i);return`<div class="${k}">${chip(i)}<span>${t}</span><em>${vt(i)}</em></div>`}).join('')||'<p class="hint">담은 스킬이 없어요.</p>'}<p class="hint">인자로 얻는 스킬은 육성할 때마다 확률로 들어와요. 카드도 힌트나 이벤트가 나와야 얻어요. ${dzZ.one?'금색 스킬은 카드마다 하나만 센 결과예요.':''}</p></div></section>`;const u=$('upD');if(u)u.ontoggle=e=>UO=e.target.open;drawAnc()}
let UO=false;

// ── 말마다 카드 덱 ── st.d[칸 번호 1~7] = 카드 번호 6개(0 빈칸). 육성마는 목표 스킬, 부모·조부모는 흰 인자로 넘길 일반 스킬을 배우는 덱
let DS=1,CP={k:0,q:'',ty:''};
const deckAt=i=>{const d=st.d?.[i]||[];return[0,1,2,3,4,5].map(k=>d[k]||0)};
const whiteOf=i=>{const s=SK.get(i);if(!s||s.ch)return 0;return s.g?s.low.find(k=>SK.has(k)&&!SK.get(k).g)||0:i};
const wantOf=i=>i==1?goalsS().filter(g=>!SK.get(g).ch):[...new Set(goalsS().map(whiteOf).filter(Boolean))];
// 지금 덱으로 얻는 목표: Map(스킬 → 'own' 또는 카드)
function deckGot(i){const c=N(i).c,key=[c,deckAt(i),wantOf(i),owAt(i),XK()].join('|');let r=DM.get(key);if(!r){if(DM.size>200)DM.clear();r=gotOf(i,wantOf(i),deckAt(i));DM.set(key,r)}return r}
function autoDeck(i){(st.d??={})[i]=fillOf(i,wantOf(i),deckAt(i))}
// 조상(8~63칸, 역설계에서는 2칸부터)의 덱은 저장하지 않고 그때그때 계산한다. 배울 스킬이 모두 같아서, 원래 가진 스킬과 본인 카드가 같으면 덱도 같다
// 한 번에 다 구하면 화면이 멈춰서, 0.12초씩 나눠 구하고 그 칸만 다시 그린다
const AD=new Map;let adT=0;
const adKey=(i,G)=>[(KIT[N(i).c]||[]).join(),CNM.has(CH[chOf(i)])?chOf(i):0,owAt(i),G,XK(),dzZ.no].join('|'),CNM=new Set(SC.map(c=>c.n));
function ancFill(i,G,t0){const k=adKey(i,G);let r=AD.get(k);if(!r&&performance.now()-t0<120){if(AD.size>400)AD.clear();AD.set(k,r=fillOf(i,G,[]))}return r}
// 조상 덱을 그 칸에 그린다. 역설계는 정한 가계(PL.st)로 계산한다
function drawAnc(){clearTimeout(adT);const el=$(rev?'adR':'adB');if(!el)return;const o=rev?withSt(PL.st,()=>ancDk(2)):ancDk(8);el.innerHTML=o.h;if(o.left)adT=setTimeout(()=>{if(view0=='ih'&&el.isConnected)drawAnc()},15)}
function ancDk(from){const G=wantOf(2),U=new Map;for(let i=from;i<64;i++)if(chOf(i)){const c=N(i).c;(U.get(c)||U.set(c,[]).get(c)).push(i)}if(!U.size)return{h:'<p class="hint">조상을 먼저 정하면 말마다의 덱이 나와요.</p>'};if(!G.length)return{h:'<p class="hint">목표 스킬을 담으면 말마다의 덱이 나와요.</p>'};
 const R=new Map,t0=performance.now();let left=0;for(const[c,L]of U){const i=L[L.length-1],f=ancFill(i,G,t0);if(!f){left++;continue}const s=f.filter(Boolean),k=[...s].sort().join();(R.get(k)||R.set(k,{s,m:[]}).get(k)).m.push({c,L,i,got:gotOf(i,G,s)})}
 const where=L=>[1,2,3,4,5].map(g=>[g,L.filter(i=>gen(i)==g).length]).filter(x=>x[1]).map(([g,n])=>`${GEN[g]} ${n}칸`).join(', ');
 return{left,h:`<p class="hint">흰 인자로 넘길 목표 스킬 ${G.length}개를 배우기 좋은 덱이에요. 인자로 넘어가는 건 확률이고, 스탯과 훈련 효율은 계산에 넣지 않았어요.${left?` <b>말 ${left}마리의 덱을 더 계산하고 있어요.</b>`:''}</p>`+[...R.values()].sort((a,b)=>b.m.length-a.m.length).map(({s,m},k)=>{const g0=m[0].got,by=id=>G.filter(g=>m.some(x=>x.got.get(g)?.id==id)),miss=G.filter(g=>!g0.has(g)&&m.every(x=>!x.got.has(g)));
  return`<div class="adk"><div class="hd2"><b>덱 ${k+1}</b><small>말 ${m.length}마리</small><span class="sp"></span><button data-ad="${m[0].c}" data-ads="${s.join()}">덱 짜기에서 열기</button></div>
  <div class="slots">${s.map(id=>{const c=cardOf(id);return`<div class="slt"><div class="adC">${cimg(id)}<b>${esc(c.n)}</b><small>${TYN[c.ty]||''}</small></div><div class="cks">${by(id).map(g=>chip(g)).join('')}</div></div>`}).join('')}${s.length<6?`<div class="slt free"><p class="hint">${s.length?'나머지 ':''}${6-s.length}칸은 자유예요.</p></div>`:''}</div>
  <div class="adM">${m.map(x=>{const own=G.filter(g=>x.got.get(g)=='own');return`<span>${face(x.c)}<span><b>${esc(nm(x.c))}</b><small>${where(x.L)}, 목표 ${x.got.size}/${G.length}${own.length?`<br>원래 가진 스킬: ${own.map(g=>esc(SK.get(g).n)).join(', ')}`:''}</small></span></span>`}).join('')}</div>${miss.length?`<div class="mis"><b>이 덱으로 못 얻는 스킬</b>${miss.map(g=>chip(g)).join('')}</div>`:''}</div>`}).join('')}}
// 후보 카드: st.pl[칸] = 덱 밖 후보 4장까지, st.lk[칸] = 꼭 넣을 카드. 덱과 후보에서 6장을 고르는 조합(최대 210가지)을 모두 비교한다
const owAt=i=>(st.ow?.[i]||[]).filter(g=>SK.has(g)),ownAt=i=>reach([...(KIT[N(i).c]||[]),...owAt(i)]);// 원래 가진 스킬 + 사용자가 따로 얻는다고 표시한 스킬(이벤트, 시나리오, 인자 등)
let NCS=null;const noCard=g=>{if(!NCS){NCS=new Set;for(const c of SC){c.h.forEach(x=>NCS.add(x));c.e.forEach(x=>NCS.add(x))}}return!NCS.has(g)};
let SA={q:'',ow:0};function openSkills(){SA.q='';$('skT').textContent='스킬 추가';$('skB').innerHTML=`<input type="search" id="ih_skq" placeholder="스킬 이름, 캐릭터 이름, 초성" aria-label="스킬 찾기"><label class="gl2"><input type="checkbox" id="ih_skO" ${SA.ow?'checked':''}> ${DS==1?'육성마':label(DS)}가 카드 말고 따로 얻는 스킬로 담기</label>`;$('skq').oninput=e=>{SA.q=e.target.value;drawSkills()};$('skO').onchange=e=>{SA.ow=e.target.checked;drawSkills()};drawSkills();$('skl').showModal();$('skq').focus()}
function drawSkills(){const G=new Set(goalsS()),O=new Set(owAt(DS)),L=[...SK.values()].filter(s=>hit(s.n+(s.ch?' '+nm(s.ch):''),SA.q)).sort((a,b)=>!okS(b.id)-!okS(a.id)?!okS(a.id)-!okS(b.id):V(b.id)-V(a.id)||b.g-a.g).slice(0,80);
 $('skL').innerHTML=L.map(s=>{const on=G.has(s.id)&&(!SA.ow||O.has(s.id));return`<button data-sq="${s.id}" class="${on?'on':''}">${sicon(s.id)}<span><b>${esc(s.n)}</b><small>${[s.ch?'계승 고유기, '+esc(nm(s.ch)):s.g?'금색':'일반',!s.ch&&noCard(s.id)?'카드에 없음':'',!okS(s.id)?'이 코스·각질에서는 발동 안 함':''].filter(Boolean).join(' · ')}</small></span><em>${on?'담음':vt(s.id)}</em></button>`}).join('')||'<p class="hint">맞는 스킬이 없어요.</p>'}
function addSkill(g){const G=(st.sk||[]).includes(g),O=owAt(DS);commit(()=>{if(SA.ow){if(O.includes(g))(st.ow??={})[DS]=O.filter(x=>x!=g);else{(st.ow??={})[DS]=[...O,g];if(!G)st.sk=[...(st.sk||[]),g]}}else st.sk=G?st.sk.filter(x=>x!=g):[...(st.sk||[]),g]});drawSkills()}
const extAt=i=>(st.pl?.[i]||[]).filter(id=>SCI.has(id)&&!deckAt(i).includes(id)).slice(0,4),lockAt=i=>(st.lk?.[i]||[]).filter(id=>deckAt(i).includes(id)||extAt(i).includes(id));
function combos(i){const G=wantOf(i),d=dkOf(i,deckAt(i),extAt(i),lockAt(i)),key=[JSON.stringify(d),G,owAt(i),XK()].join('|');if(!CM.has(key)){if(CM.size>60)CM.clear();CM.set(key,asDz(G,owG(i,G),()=>dzCombos(d)))}return CM.get(key)}
function useCombo(k){const a=combos(DS)[k].a,d=deckAt(DS),P=[...d.filter(Boolean),...extAt(DS)],nd=d.map(x=>a.includes(x)?x:0);a.filter(x=>!d.includes(x)).forEach(x=>nd[nd.indexOf(0)]=x);(st.d??={})[DS]=nd;(st.pl??={})[DS]=P.filter(x=>!a.includes(x))}
// 후보 추천: 지금 못 얻는 목표를 주는 카드 먼저, 그다음 목표를 많이 주는 카드
function autoExt(i){const G=wantOf(i),own=ownAt(i),got=deckGot(i),d=deckAt(i),e=extAt(i),no=[...dzZ.no,...d,...e],L=SC.filter(c=>c.n!=CH[chOf(i)]&&!no.includes(c.id)).map(c=>[c,G.reduce((s,g)=>own.has(g)||!(c.h.has(g)||c.e.has(g))?s:s+Math.max(0,V(g))+.25+(got.has(g)?0:5),0)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]||b[0].r-a[0].r);
 for(const[c]of L){if(e.length>=4)break;if(!e.some(id=>cardOf(id).n==c.n))e.push(c.id)}(st.pl??={})[i]=e}
function drawCombo(){const e=extAt(DS),L=lockAt(DS),d=deckAt(DS).filter(Boolean),G=wantOf(DS),pool=[...d,...e],R=e.length&&pool.length>6&&G.length?combos(DS):null,cur=R?.find(x=>x.a.length==d.length&&x.a.every(id=>d.includes(id)));
 const ty=a=>Object.keys(TYN).map(t=>[TYN[t],a.filter(id=>cardOf(id).ty==t).length]).filter(x=>x[1]).map(x=>x.join(' ')).join(', ');
 const row=(x,k)=>{const now=x==cur,got=gotOf(DS,G,x.a),miss=G.filter(g=>!got.has(g));return`<div class="cmb ${now?'on':''}"><b class="ihNo">${k+1}</b><div class="cc">${[...x.a].map(id=>`<span class="${d.includes(id)?'':'new'}" title="${esc(cardOf(id).n)}">${cimg(id)}</span>`).join('')}<small>${ty(x.a)}</small></div><div class="ci2"><b>목표 ${got.size}/${G.length}</b><div class="cks">${miss.length?'<small>못 얻음</small>'+miss.map(g=>chip(g)).join(''):'<small>모두 얻어요</small>'}</div></div>${now?'<em>지금 덱</em>':`<button data-cu="${k}">이 조합 쓰기</button>`}</div>`};
 let top=R?R.slice(0,6).map((x,k)=>[x,k]):[];if(cur&&!top.some(x=>x[0]==cur))top.push([cur,R.indexOf(cur)]);
 return`<div class="ext"><div class="hd2"><b>후보 카드</b><small>덱 6장에 4장까지 더 담아 10장에서 6장을 골라요</small><span class="sp"></span><button id="ih_exAuto">후보 추천</button><button id="ih_exClr" ${e.length?'':'disabled'}>후보 비우기</button></div>
 <div class="exs">${[0,1,2,3].map(k=>{const c=cardOf(e[k]);return c?`<div class="exc"><button data-cp="${6+k}" aria-label="후보 ${k+1} 바꾸기">${cimg(c.id)}<span><b>${esc(c.n)}</b><small>${TYN[c.ty]||''}</small></span></button><button class="x" data-ex="${c.id}" aria-label="${esc(c.n)} 후보에서 빼기">빼기</button></div>`:k==e.length?`<button class="exc free" data-cp="${6+k}">+ 후보 담기</button>`:'<div class="exc free"></div>'}).join('')}</div>
 ${pool.length?`<div class="cks lk"><small>꼭 넣을 카드</small>${pool.map(id=>`<button data-lk="${id}" class="${L.includes(id)?'on':''}" aria-pressed="${L.includes(id)}">${esc(cardOf(id)?.n||id)}</button>`).join('')}</div>`:''}
 ${R?`<p class="hint">가능한 조합 ${R.length}가지를 모두 비교했어요. 목표 스킬을 많이 채우는 순서예요. 초록 테두리는 지금 덱에 없는 카드예요.</p>${top.map(x=>row(...x)).join('')||'<p class="hint">꼭 넣을 카드 때문에 만들 수 있는 조합이 없어요. 같은 캐릭터 카드는 한 장만 들어가요.</p>'}`:`<p class="hint">${!G.length?'목표 스킬을 담고, ':''}${d.length<6?'덱 6장을 먼저 채우고 ':''}후보를 담으면 6장 조합을 비교해 드려요.</p>`}</div>`}
function drawDeck(){if(!chOf(DS))DS=1;const G=wantOf(DS),got=deckGot(DS),d=deckAt(DS),miss=G.filter(g=>!got.has(g)),base0=reach(KIT[N(DS).c]||[]),kit=G.filter(g=>base0.has(g)),ow=G.filter(g=>got.get(g)=='own'&&!base0.has(g)),tn=i=>i==1?'육성마':label(i);
 $('dkB').innerHTML=`<div class="dtab">${[1,2,3,4,5,6,7].filter(chOf).map(i=>`<button data-ds="${i}" class="${i==DS?'on':''}">${face(N(i).c)}<span><small>${tn(i)}</small><b>${esc(nm(N(i).c))}</b></span><em>${deckGot(i).size}/${wantOf(i).length}</em></button>`).join('')||'<p class="hint">육성마를 먼저 골라 주세요.</p>'}</div>
 ${chOf(DS)?`<p class="hint">${DS==1?'목표 스킬을 얻는 덱이에요.':'이 말이 배워 두면 흰 인자로 넘어갈 수 있는 스킬을 얻는 덱이에요. 넘어가는 건 확률이에요.'} 목표 스킬 ${G.length}개 중 ${got.size}개를 얻을 수 있어요.</p>
 <div class="slots">${d.map((id,k)=>{const c=cardOf(id);return`<div class="slt ${id?'':'free'}"><button data-cp="${k}" aria-label="${k+1}번째 카드 고르기">${c?`${cimg(id)}<b>${esc(c.n)}</b><small>${TYN[c.ty]||''}</small>`:id?`<b>모르는 카드</b><small>${id}</small>`:'<i class="ihPl">+</i><small>카드 고르기</small>'}</button><div class="cks">${G.filter(g=>got.get(g)?.id==id&&id).map(g=>chip(g)).join('')}</div></div>`}).join('')}</div>
 ${kit.length?`<div class="mis"><b>원래 가진 스킬</b>${kit.map(g=>chip(g)).join('')}</div>`:''}${ow.length?`<div class="mis"><b>따로 얻는 스킬</b>${ow.map(g=>`<button class="ckb" data-ow="${g}" title="표시 지우기">${chip(g,' ×')}</button>`).join('')}</div>`:''}<div class="mis">${miss.length?`<b>이 덱으로 못 얻는 스킬</b>${miss.map(g=>`<button class="ckb" data-ow="${g}" title="따로 얻는 스킬로 표시">${chip(g,noCard(g)?' (카드에 없음)':'')}</button>`).join('')}`:''}<button id="ih_skAdd">+ 스킬 추가</button></div>${miss.length?'<p class="hint">이벤트나 인자로 따로 얻을 스킬은 눌러서 표시해 두세요. 그러면 카드 계산에서 빠져요.</p>':''}
 ${drawCombo()}
 <div class="foot"><button id="ih_dkAuto">빈칸 채우기</button><button id="ih_dkAll">부모·조부모까지 모두 채우기</button><button id="ih_dkClr">비우기</button><button id="ih_dkSave">이 덱 저장</button><button id="ih_dkOpen">덱 짜기에서 열기</button></div>`:''}`}
function openCards(k){CP.k=k;CP.q='';$('cT').textContent=`${DS==1?'육성마':label(DS)} ${nm(N(DS).c)}, ${k>5?`후보 ${k-5}`:`${k+1}번째 카드`}`;$('cB').innerHTML=`<input type="search" id="ih_cq" placeholder="카드 이름, 초성, 스킬 이름" aria-label="카드 찾기">${['',...Object.keys(TYN)].map(t=>`<button data-cty="${t}">${TYN[t]||'전체'}</button>`).join('')}`;$('cq').oninput=e=>{CP.q=e.target.value;drawCards()};drawCards();$('cards').showModal();$('cq').focus()}
function drawCards(){qa('[data-cty]').forEach(b=>b.className=b.dataset.cty==CP.ty?'on':'');const ex=CP.k>5,rest=deckAt(DS).map((x,k)=>k==CP.k?0:x).filter(Boolean),names=new Set([CH[chOf(DS)],...(ex?[]:rest.map(id=>cardOf(id)?.n))]),inP=ex?[...rest,...extAt(DS)]:[],G=wantOf(DS),g0=gotOf(DS,G,deckAt(DS).map((x,k)=>k==CP.k?0:x)),need=G.filter(g=>g0.get(g)!='own'),rk=ex?null:new Map(asDz(G,owG(DS,G),()=>dzRank(dkOf(DS,deckAt(DS)),CP.k)).map(x=>[x.c.id,x]));
 const L=SC.filter(c=>!names.has(c.n)&&!inP.includes(c.id)&&(!CP.ty||c.ty==CP.ty)&&(hit(c.n+c.t,CP.q)||CP.q.trim().length>1&&[...c.h,...c.e].some(s=>hit(SK.get(s).n,CP.q)))).map(c=>{const no=dzZ.no.includes(c.id);if(!ex){const x=rk.get(c.id);return[c,x?.nw||[],x?.w||0,no]}const nw=need.filter(g=>c.h.has(g)||c.e.has(g)).sort((a,b)=>g0.has(a)-g0.has(b));return[c,nw,nw.reduce((s,g)=>s+Math.max(0,V(g))+.25+(g0.has(g)?0:5),0),no]}).sort((a,b)=>a[3]-b[3]||b[2]-a[2]||b[0].r-a[0].r||b[0].id-a[0].id).slice(0,80);
 $('cL').innerHTML=L.map(([c,nw,,no])=>`<button class="crd ${no?'used':''}" data-cset="${c.id}">${cimg(c.id)}<span><b>${esc(c.n)}</b><small>${['','R','SR','SSR'][c.r]} ${TYN[c.ty]||''}, ${esc(c.t)}${no?' (없는 카드)':''}</small><span class="cks">${nw.map(g=>chip(g)).join('')||`<small>${ex?'주는 목표 스킬 없음':'새로 채우는 목표 스킬 없음'}</small>`}</span></span></button>`).join('')||'<p class="hint">맞는 카드가 없어요.</p>'}

// ── 보관함, 덱 짜기, 더미 제작과 주고받기 ──
const toG=a=>[...new Set(a.map(s=>+(BASE[s]||s)))].filter(s=>SK.has(s)),PAR=[2,3,4,5,6,7],owPut=(i,own)=>(st.ow??={})[i]=toG(own||[]).filter(s=>!SK.get(s).ch);
const fitCo=()=>{const[a,b]=goCo();st.go[0]=a;st.go[1]=b;setGoals()},putPar=a=>{for(let k=8;k<64;k++)delete st.n[k];PAR.forEach((i,k)=>{delete st.n[i];if(CARD[a?.[k]])edit(i).c=+a[k]})},putDeck=(i,a,pool)=>{const A=(a||[]).filter(x=>SUP[x]),s=lxPad((a||[]).slice(0,6),6).map(x=>SUP[x]?x:0);(st.d??={})[i]=s;(st.pl??={})[i]=[...new Set([...(a||[]).slice(6),...(pool||[])])].filter(x=>SUP[x]&&!s.includes(x)).slice(0,4);(st.lk??={})[i]=[];return A.length},putGoal=x=>{if(x.st)st.go[2]=5+(x.st==5?1:x.st);st.sk=toG(x.skills);owPut(1,x.own)};
const tab1={n:'인자 설계',get:['inh','deck','goal','dummy','course'],extra(){if(view0=='ih')drawList();return[]},
 now(){const d=deckAt(DS),G=DS==1?goalsS():wantOf(DS),goal=G.length?{goal:{st:sty(),skills:G,own:owG(DS,G)}}:null,dk=i=>deckAt(i).some(Boolean)?{deck:deckAt(i),...(extAt(i).length?{pool:extAt(i)}:{})}:{};
  return{inh:PAR.some(i=>CARD[N(i).c])?{...(N(1).c?{card:N(1).c}:{}),inh:{par:PAR.map(i=>N(i).c),code:encode0()},...dk(1),...(goalsS().length?{goal:{st:sty(),skills:goalsS(),own:owG(1,goalsS())}}:{})}:null,deck:d.some(Boolean)?{...(N(DS).c?{card:N(DS).c}:{}),...dk(DS),...(goal||{})}:null,goal,dummy:null,course:{course:L.course}}},
 async use(k,p,it){if(k=='course'){const m=lxPlanCo(p.course);commit(fitCo);return m+' 목표 적성도 이 코스에 맞췄어요.'}
  if(k=='goal'){const x=lxGoal(p);commit(()=>putGoal(x));return`${M_ST[sty()]} 목표 스킬 ${st.sk.length}개를 꺼냈어요.`+lxMiss(x.skills,D.skills)}
  if(k=='deck'){commit(()=>putDeck(DS,p.deck,p.pool));return`${DS==1?'육성마':label(DS)} ${nm(N(DS).c)}의 덱으로 넣었어요.`+lxMiss(p.deck,SUP)}
  if(k=='dummy'){let g1='';commit(()=>{const x=lxGoal(p);if(p.st)st.go[2]=5+(p.st==5?1:p.st);edit(1).c=p.card;if(lxHas(p,'inh'))putPar(p.inh.par);if(lxHas(p,'deck'))putDeck(1,p.deck,p.pool);if(x)putGoal({...x,st:p.st});setGoals();if(lxHas(p,'inh'))g1=grow();name=''});return`'${it.name}'의 캐릭터, 인자, 덱, 스킬을 꺼냈어요.`+g1+lxMiss(p.deck,SUP)}
  let o=null,g1='';if(p.inh.code)try{[o]=await decode(p.inh.code)}catch{}commit(()=>{if(o){st=o;oldGo()}else{if(CARD[p.card])edit(1).c=p.card;putPar(p.inh.par);if(!goals().length&&chOf(1))setGoals()}if(p.deck&&!st.d?.[1]?.some(Boolean))putDeck(1,p.deck,p.pool);if(p.goal&&!st.sk?.length)putGoal(p.goal);if(!o)g1=grow();DS=1;name=it.kind=='inh'?it.name:''});return`'${it.name}'의 가계를 꺼냈어요.`+g1+lxMiss(p.inh.par,CARD)}};
// 덱 짜기에서 열기: '인자 설계에 넣기'를 누르면 그 말의 덱으로 돌아온다
function openDz(i,deck,pool){const G=i==1?goalsS():wantOf(i),u=lxSnap(),w=i==1?'육성마':label(i);dzOpen({deck,pool,goal:G,own:owG(i,G),st:sty(),card:N(i).c,slot:i,label:`인자 설계의 ${w}`,done(r){const u=lxSnap(),same=r.st==sty();rev=false;DS=i;commit(()=>{putDeck(i,r.deck,r.pool);if(i==1&&same)putGoal({st:r.st,skills:r.goal,own:r.own});else if(same)owPut(i,r.own)});setView('ih');$('dkB').scrollIntoView({block:'center'});lxToast(`${w}의 덱으로 넣었어요.${same?'':' 각질이 달라서 목표 스킬은 바꾸지 않았어요.'}`,u)}});lxToast(`${w}의 덱과 목표 스킬을 덱 짜기에 열었어요.`,u)}
// 더미 제작의 같은 칸으로: 육성마, 각질, 서포트 카드, 부모·조부모, 고른 스킬. 적성은 목표를 이룬 것으로 넣는다
function toDummy(){const c=N(1).c;if(!c)return say('육성마를 먼저 골라 주세요.');const u=lxSnap(),a=g.CARD[c][3],b=[...a].map((x,k)=>st.t[k]>GR.indexOf(x)?GR[st.t[k]]:x).join(''),par=PAR.map(i=>N(i).c),d=deckAt(1),G=goalsS(),T=LX_T.deck,no=[];
 if(K.card!=c){K.card=c;kOn=new Set;autoStats(1);K.add=evoFix(K.add,c)[0]}K.st=sty();K.apt=b==a?null:b;const it={kind:'inh',name},go=(k,p)=>{const m=T.use(k,p,it);if(m?.no)no.push(m.no)};if(d.some(Boolean))go('deck',{deck:d});if(par.some(Boolean))go('inh',{card:c,inh:{par}});if(G.length)go('goal',{goal:{st:sty(),skills:G,own:[]}});
 setView('deck');scrollTo(0,0);lxToast(`${nm(c)} ${M_ST[sty()]}에 ${[d.some(Boolean)&&'덱',par.some(Boolean)&&'부모·조부모',G.length&&'목표 스킬'].filter(Boolean).join(', ')||'캐릭터만'}${G.length||par.some(Boolean)||d.some(Boolean)?'까지':''} 넣었어요.${b==a?'':' 적성은 목표를 이룬 것으로 넣었어요.'} ${no.join(' ')}`,u)}
function fromDummy(){if(!K.card)return say('더미 제작에서 고른 캐릭터가 없어요.');let g1='';commit(()=>{edit(1).c=K.card;edit(1).aff=null;if(K.par.some(Boolean))putPar(K.par);if(K.sup.some(Boolean))putDeck(1,K.sup);st.go[2]=5+(K.st==5?1:K.st);if(kOn.size)st.sk=toG([...kOn]);fitCo();g1=grow();name=''});say('더미 제작의 캐릭터, 인자, 덱, 고른 스킬을 가져왔어요.'+g1)}
// 파일: 앱 프리셋과 같은 tree 에, 이 화면의 나머지를 담은 코드를 더한다
async function fileOut(){const tree={};for(const i in st.n){const n=st.n[i];if(n.c||n.s)tree[keyOf(+i)]={char_id:CARD[n.c]?.[1]||0,card_id:n.c,factor_apt:n.r,factor_stars:n.r<0?0:n.s}}const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify({name:name||'인자 설계',tree,code:await encode()},null,1)],{type:'application/json'})),download:'uma_inherit.json'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}

function example(){vc();st=blank();edit(1).c=EX;setGoals();const W=lack().map(x=>x[0]);$('recA').checked=true;drawRec();REC[0].c.forEach((c,k)=>edit(k+2).c=c);const o=autoStar(3);o.r.forEach(([a,s],k)=>{const n=edit(k+2);delete n.ra;delete n.b;n.r=s?a:-1;n.s=s});st.sk=topSkills();const last=[7,6,5,4].find(i=>N(i).s);if(last){edit(last).r=-1;edit(last).s=0}st.ex=1;deep(0,1);[1,2,3,4,5,6,7].forEach(autoDeck);autoExt(1)}
const EX=CARD[108501]?108501:CARDS[0][0];
// ── 처음 ── 저장한 것이 없으면 더미 제작에서 고른 캐릭터와 인자로 시작한다
let ready=0;function start0(){ready=1;lib=store('lib')||[];st={...blank(),...store('st')};oldGo();name=store('name')||'';if(!store('st')&&K.card){edit(1).c=K.card;putPar(K.par);if(K.sup.some(Boolean))putDeck(1,K.sup);st.go[2]=5+(K.st==5?1:K.st);setGoals();if(kOn.size)st.sk=toG([...kOn])}}
const open=()=>{if(!ready)start0();draw();load()};
return{open,tab:tab1,sty:()=>sty(),deckOf:()=>DS==1?'육성마의 덱':`${label(DS)}의 덱`,name:()=>name,snap:()=>{if(!ready)start0();return mem1()},back:s=>{back1(s);draw()}}
})({$,CARD,store,blank});
