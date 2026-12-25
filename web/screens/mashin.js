// ── 마신표 화면 (육성 계획 탭) ── 계산은 mashin_calc.js. 모양은 승인된 시안(own_engine docs/mashin/mock.html)을 따른다
const mMatch=(name,q)=>!q||name.includes(q)||!!norm(q)&&!!kMatch(name,norm(q));
const M_NAME={고유:'고유기',계승:'계승기',진화:'일반 · 진화',금색:'일반 · 금색',일반:'일반 · 흰색'},M_TAB={고유:'고유기',계승:'계승기',진화:'진화',금색:'금색',일반:'흰색'},M_HELP='스킬을 누르거나 여기로 끌어다 놓으면 더미에 담겨요.';
// mBy: 0 평균, 1 조건 다 충족, 2 직접 선택(mMask = 체크한 묶음)
let mSt=2,mBy=0,mMask=clamp(+(store.get('ms')?.mask)||0,0,M_ALL),mTab='요약',mPick=[],mPm=M_HELP,mAdd=null,mHit=0;
// 발동률 'mRate % 이상'만 순위에 보이기(0 = 전체). 이미 잰 결과를 거르기만 한다. 카드에 적는 발동률(mFi)과 같은 값을, 카드에 적힌 대로 반올림해서 견준다. mRoO = 걸러진 묶음을 펼쳤나
let mRate=clamp(Math.round(+store.get('ms')?.rate)||0,0,100),mRoO=false;const mFi=r=>mBy==2?r.x.f:r.a.f,mPass=r=>!mRate||Math.round(mFi(r)*100)>=mRate;
const mMode=()=>[0,M_ALL,mMask][mBy],esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'),mObj=(s,o='을(를)')=>{const c=s.charCodeAt(s.length-1)-44032;return s+(c>=0&&c<11172?(c%28?'을':'를'):o)};
const mImg=k=>`<img class="f" src="${imgUrl(D.faces,k)}" alt="" loading="lazy" draggable="false">`,mSup=k=>`<img class="f" src="${imgUrl(D.supi,k)}" alt="">`,mTitle=k=>String(CARD[k]?.[2]||'').replace(/^\[|\]$/g,'');

// ── 조건 표시 ── [모양, 글자, 조건 묶음 비트]. 순위는 이 표의 출전 수 기준
const mTagM=new Map;function mTags(i,st){const key=mKey()+i+'|'+st;if(mTagM.has(key))return mTagM.get(key);if(mTagM.size>6000)mTagM.clear();
 const N=mNum(),g0=mSkills()[i].g[0],alts=mAlts(g0.c),P=a=>a.map(mTerm).filter(Boolean).map(m=>[m[1],m[2],+m[3]]),tk=alts.flatMap(P),keys=new Set(tk.map(t=>t[0])),A=P(alts[0]),all=[...tk,...mAlts(g0.p).flatMap(P)],T=[],has=(...k)=>k.some(x=>keys.has(x)),any=r=>[...keys].some(k=>r.test(k)),add=(c,t,b=0)=>{if(!T.some(x=>x[1]==t))T.push([c,t,b])};
 const tr=mTrack(i,st);if(tr)add('k',D.tracks[COURSE[mC().id][1]]+(tr=='only'?' 전용':' 보너스'));
 if(any(/^random_lot/))add('r','확률 추첨',64);if([...keys].some(k=>/_random$|_after_random$/.test(k)))add('r','랜덤 위치');
 const v=(k,...op)=>A.filter(t=>t[0]==k&&op.includes(t[1])).map(t=>t[2]),lo=v('order_rate','>=','>'),hi=v('order_rate','<=','<'),a=v('order','>='),b=v('order','<='),e=v('order','==');
 if(lo.length||hi.length){const x=lo.length?Math.max(1,Math.round(Math.max(...lo)*N/100+.49)):1,y=hi.length?Math.min(N,Math.floor(Math.min(...hi)*N/100+.5)):N;add('o',x==y?`${x}위`:`${x}~${y}위`,1)}
 if(e.length)add('o',e[0]+'위',1);else if(!lo.length&&!hi.length&&(a.length||b.length)&&!(a[0]==1&&!b.length))add('o',`${a[0]??1}~${b[0]??N}위`,1);
 if(any(/^order_rate_(in|out)/))add('o','순위 유지',1);if(any(/^change_order_/))add('c','순위 변동',2);if(any(/^is_overtake$|^overtake_target/))add('c','추월 중',2);
 if(any(/near_lane_time|^near_count$|^near_infront_count$|^is_surrounded$/))add('c','근접',4);if(any(/^blocked_/))add('c','막힘',4);if(has('is_move_lane'))add('c','레인 이동 중',4);if(any(/^distance_diff_|^bashin_diff_/))add('c','앞뒤 간격',8);
 if(any(/^activate_count_|^is_activate_any|^is_activate_heal|^is_used_skill_id/))add('c','다른 스킬 필요',16);else if(has('is_activate_other_skill_detail'))add('c','다른 스킬 필요');if(has('popularity'))add('c','인기 순위',32);if(has('post_number'))add('c','게이트',32);
 for(const[r,n]of[[/^hp_per$|^is_hp_empty/,'체력'],[/temptation/,'흥분'],[/^running_style_count|^running_style_equal|^same_skill_horse/,'편성'],[/^compete_fight/,'경쟁'],[/^is_badstart$|^is_goodstart$/,'출발']])if(any(r))add('c',n,128);
 const s=new Set(tk.filter(t=>t[0]=='slope').map(t=>t[2]));if(s.has(2)||has('down_slope_random'))add('p','내리막');if(s.has(1)||any(/^up_slope_random/))add('p','오르막');
 if(all.some(t=>t[0]=='ground_type'))add('s',SUR[COURSE[mC().id][3]]);const d=new Set(all.filter(t=>t[0]=='distance_type'&&t[1]=='==').map(t=>t[2]));if(d.size==1)add('s',['','단거리','마일','중거리','장거리'][[...d][0]]);if(has('ground_condition','weather','season'))add('s','날씨·계절');
 const o=T.slice(0,6);mTagM.set(key,o);return o}

// ── 순위 ── 값이 오차보다 큰 스킬만, 등급 = 등급 첫 스킬과의 차이가 두 오차를 합친 값 안이면 같은 등급
function mBoard(S,st){const{ok,ex}=mList(st),md=mMode(),out={ex:ex.map(([id,c,g,w])=>({id,g,w})),wait:0,top:{},lost:{},mx:1};
 for(const c of M_TYPES){const top=[],lost=out.lost[c]=[];for(const it of ok)if(it.c==c){const a=mVal(S,st,it,0),h=mVal(S,st,it,M_ALL),x=mBy==0?a:mBy==1?h:mVal(S,st,it,md);if(!a||!x){out.wait++;continue}
   if(a.f==0&&h&&h.f==0){out.ex.push({id:it.id,g:'그 밖의 조건 (시간대, 코스 모양, 편성 등)',w:it.tag});continue}const r={it,a,h,x};if(x.v>x.e&&(x.f>0||mBy==1&&a.f>0))top.push(r);else lost.push(it)}
  top.sort((p,q)=>q.x.v-p.x.v||p.it.rid-q.it.rid);let n=0,l=null;for(const r of top){if(!l||l.x.v-r.x.v>Math.hypot(l.x.e,r.x.e)){n++;l=r}r.T=n;out.mx=Math.max(out.mx,r.x.v,r.h?.v||0)}
  if(mBy==0){const bar=top[Math.min(2,top.length-1)]?.a.v;top.forEach((r,i)=>r.j=i>9&&r.a.f<.5&&r.h?.v>=bar)}out.top[c]=top}return out}
const mPc=f=>{const p=Math.round(f*100);return p?p+'%':f>0?'0%에 가까움':'0%'};
function mRow(S,st,r,i,mx,pos=i){const{it,a,h,x}=r,s=it.id,p=it.ch,cc=pos>8,mask=mBy==2?mMask:0,tags=mTags(s,st),apt=p&&it.c!='계승'?mAptOf(p,st):null,dn=['','','단거리','마일','중거리','장거리'][dIdx(COURSE[mC().id])],desc=D.skills[s][1];
 return`<div class="rw"><button class="r ${cc?'c':''} ${p?'p':''} ${mPick.some(y=>y.rid==it.rid)?'on':''} ${mHit==s?'hit':''}" draggable="true" data-id="${it.rid}" data-c="${it.c}"><span>${i}</span>${p?mImg(p):''}<span><b>${esc(skillName(s))}</b>${it.tag?` <span class="t ${it.nl?'':'l'}">${esc(it.tag)}</span>`:''}${p?`<em>${esc(CARD[p][1])} ${esc(mTitle(p))}${apt?` · ${dn} ${apt[1]} ${M_ST[st]} ${apt[2]}`:''}</em><span class="ds">${esc(desc)}${it.c=='진화'?` <span class="pe">'${esc(skillName(it.src))}'에서 진화</span>`:''}</span>`:''}</span><span class="v">${x.v.toFixed(2)}</span><span class="b"><i style="width:${clamp((h?.v||0)/mx*100,0,100)}%"></i><i style="width:${clamp((mBy==2?x.v:a.v)/mx*100,0,100)}%"></i></span><span class="m">발동 ${mPc(mFi(r))} · ${mBy?'평균 '+a.v.toFixed(2):h?'다 맞으면 '+h.v.toFixed(2):'다 맞을 때는 재는 중'} · ±${x.e.toFixed(2)} ${tags.some(t=>t[0]=='r')?'':'<span class="t">확정 위치</span>'}${tags.map(t=>`<span class="t ${t[0]=='r'?'r1':t[0]=='k'?'k':''}">${t[2]&mask?`<s>${t[1]}</s>`:t[1]}</span>`).join('')}${r.j?'<span class="t j">조건 맞으면 좋음</span>':''}${mBy&&x.mid?'<span class="t">중반 시작에 터진 것으로 계산</span>':''}</span></button><button class="sd" data-s="${it.rid}" aria-label="${esc(skillName(s))} 보내기">보내기</button></div>`}

// ── 그리기 ──
function initMs(){const G=$('mG'),P=$('mPop');initMsCo();initMsSend();$('mGo').onclick=()=>mStart();$('mStop').onclick=()=>{clearTimeout(mAutoT);mOn=false;mEp++;mAdd=null;mSay('멈췄습니다. 계산 시작을 누르면 이어서 잽니다.')};
 $('mSts').onclick=e=>{const s=+e.target.dataset.s;if(!s||s==mSt)return;mSt=s;mPick=[];mPm='각질을 바꾸면 더미 목록을 새로 시작해요.';mAdd=null;mHit=0;mEp++;mHide();drawMsBody();mAuto(1)};
 for(const b of $('ms').querySelectorAll('[data-by]'))b.onclick=()=>{mBy=+b.dataset.by;mHide();drawMsBody();mAuto()};
 $('mChkL').innerHTML=M_COND.map((n,i)=>`<label><input type="checkbox" data-b="${1<<i}"> ${n} <small></small></label>`).join('')+'<button data-m="255">다 체크</button><button data-m="0">다 해제</button>';
 const set=m=>{mMask=m;mKeepMs();mHide();drawMsBody();mAuto()};$('mChkL').onchange=e=>set(mMask^+e.target.dataset.b);$('mChkL').onclick=e=>{if(e.target.dataset.m)set(+e.target.dataset.m)};
 $('mFind').oninput=()=>{mHit=0;drawMsBody()};
 const rate=v=>{mRate=clamp(Math.round(+v)||0,0,100);mKeepMs();mHide();drawMsBody()};$('mRn').value=mRate;$('mRn').oninput=e=>rate(e.target.value);$('mRn').onchange=e=>e.target.value=mRate;$('mRt').onclick=e=>{const v=e.target.dataset.r;if(v){$('mRn').value=+v;rate(v)}};
 const go=e=>{const b=e.target.closest('[data-t]');if(!b)return;mTab=b.dataset.t;mHide();drawMsBody();const y=$('mTb').parentElement.getBoundingClientRect().top;if(y<0)scrollBy(0,y);return 1};$('mTb').onclick=go;
 G.onclick=e=>{const s=e.target.closest('.sd');if(s){const it=mList(mSt).ok.find(x=>x.rid==s.dataset.s);if(it)mSendAsk([it],1);return}if(go(e))return;if(e.target.closest('#mRo>summary')){e.preventDefault();mRoO=!mRoO;mHide();drawMsBody();return}const r=e.target.closest('.r');if(r)mTog(+r.dataset.id)};$('mKr').onclick=e=>{if(e.target.closest('.go'))mToRk()};
 G.ondragstart=e=>{const r=e.target.closest('.r');if(r){mDrag=true;e.dataTransfer.setData('text/plain',r.dataset.id);mHide()}};G.ondragend=()=>mDrag=false;
 const B=$('mD');B.ondragover=e=>{e.preventDefault();B.classList.add('over')};B.ondragleave=()=>B.classList.remove('over');B.ondrop=e=>{e.preventDefault();mDrag=false;B.classList.remove('over');const i=+e.dataTransfer.getData('text/plain');if(i&&!mPick.some(p=>p.rid==i))mTog(i)};
 B.onclick=e=>{const x=e.target.dataset.x;if(x)mTog(+x);else if(e.target.id=='mRe')mAgain();else if(e.target.id=='mSend')mSendAsk([...mPick])};
 // 팝업(금색·흰색만): 시안의 움직임 그대로. 팝업 쪽으로 가면 유지, 다른 스킬로 가면 바로 교체, 카드(고유기 등) 위로 가면 닫기
 G.addEventListener('mousemove',e=>{const x=e.clientX,y=e.clientY,now=e.timeStamp;while(mTr.length&&now-mTr[0].t>80)mTr.shift();mTr.push({x,y,t:now});
  const r=e.target.closest('.r:not(.p)'),open=!P.hidden;if(!r&&e.target.closest('.r.p')&&open&&!mToward())return mHide();if(!r)return open&&!mWait&&(mWait=1,mLater(mHide,350));
  if(r==mCur){if(open){mWait=0;clearTimeout(mTm)}return}const go=()=>{mWait=0;mCur=r;if(r.isConnected)mShow(r,x)};
  if(!open){mCur=null;return mLater(go,150)}if(mToward()){if(mWait!=2){mWait=2;mLater(go,250)}return}clearTimeout(mTm);go()});
 G.addEventListener('mouseleave',()=>mLater(mHide,350));P.addEventListener('mouseenter',()=>{clearTimeout(mTm);mWait=0});P.addEventListener('mouseleave',()=>mLater(mHide,350));addEventListener('keydown',e=>{if(e.key=='Escape')mHide()});
 G.addEventListener('focusin',e=>{const r=e.target.closest('.r');if(r&&!r.matches('.p')&&r.matches(':focus-visible'))mShow(r,r.getBoundingClientRect().left+40)});G.addEventListener('focusout',()=>mHide());addEventListener('scroll',()=>mHide(),{passive:true});
 G.addEventListener('pointerdown',()=>mDown=true);for(const n of['pointerup','pointercancel','dragend'])addEventListener(n,()=>setTimeout(()=>mDown=false));new ResizeObserver(()=>{if(view0=='ms')mCourse()}).observe($('mCo'))}
let mCur=null,mTm=0,mWait=0,mDrag=false,mDown=false;const mTr=[],mLater=(f,ms)=>{clearTimeout(mTm);mTm=setTimeout(f,ms)},mHide=()=>{clearTimeout(mTm);mWait=0;mCur=null;$('mPop').hidden=true};
const mToward=()=>{const P=$('mPop').getBoundingClientRect(),n=mTr.at(-1),o=mTr[0],dx=n.x-o.x,dy=n.y-o.y,side=n.x<P.left?1:n.x>P.right?-1:0;return side!=0&&dx*side>1&&dx*side>=Math.abs(dy)*.5};
function mShow(el,x){const s=+el.dataset.id,P=$('mPop'),grp=(h,a,f,n)=>a.length?`<h4>${h} ${a.length}</h4><ul>${a.map(k=>`<li>${f(k)}${n(k)}</li>`).join('')}</ul>`:'',cn=k=>`${esc(CARD[k][1])}<br><small>${esc(mTitle(k))}</small>`,sn=k=>`${esc(SUP[k][1])}<br><small>${RAR[SUP[k][3]]} ${esc(TYPE[SUP[k][6]]||'')}</small>`;
 // CARD[6] 은 보유(초기·각성)와 이벤트를 이어 붙인 것이라, 이벤트(D.cev)에 있는 만큼 빼고 남으면 보유다
 const num=(a,v)=>(a||[]).filter(y=>y==v).length,C=D.cards.filter(c=>c[5]),own=C.filter(c=>num(c[6],s)>num(D.cev?.[c[0]],s)).map(c=>c[0]),evt=C.filter(c=>num(D.cev?.[c[0]],s)).map(c=>c[0]),se=D.sup.filter(y=>y[5].includes(s)).map(y=>y[0]),sh=D.sup.filter(y=>y[4].includes(s)).map(y=>y[0]);
 P.innerHTML=`<b>${esc(skillName(s))}</b><p>${esc(D.skills[s][1])}</p>`+(grp('보유 캐릭터',own,mImg,cn)+grp('캐릭터 이벤트',evt,mImg,cn)+grp('서포트 카드 이벤트',se,mSup,sn)+grp('서포트 카드 힌트',sh,mSup,sn)||'<p>한섭 자료에 얻는 곳이 없어요.</p>');P.hidden=false;P.scrollTop=0;const w=P.offsetWidth,H=P.offsetHeight;
 P.style.left=(x+18+w<=innerWidth-12||x-18-w<12?Math.max(12,Math.min(x+18,innerWidth-w-12)):x-18-w)+'px';P.style.top=Math.max(12,Math.min(el.getBoundingClientRect().top,innerHeight-H-12))+'px'}
// 직접 선택을 바꿨을 때: 빠르게 누른 것은 0.4초 모아서, 이미 잰 각질이면 그 조합에 필요한 것만 잰다. 전부 재는 중이었으면 그것부터 재고 이어서 한다. quiet = 새로 잴 것이 없어도 말하지 않는다
let mAutoT=0;const mAuto=quiet=>{clearTimeout(mAutoT);mAutoT=setTimeout(()=>mAutoGo(quiet),400)};
function mAutoGo(quiet){const S=mS;if(view0!='ms'||mAdd?.run||!S?.base||S.key!=mKey())return;const need=mBy==2&&mPlanMask(S,mSt,mMask);if(mOn){if(!mFull||need)mEp++;return}
 if(need)mStart(false);else if(mBy==2&&!quiet&&mList(mSt).ok.some(it=>mGet(S,mSt,it,0)))mSay('저장된 값이에요. 새로 잴 것이 없어요.',1)}
function mSay(t,p,main=true){$('mMsg').textContent=t+(p<1?` ${Math.floor(p*100)}%${main?'':' (쉬는 동안 계속, 지금 봐도 돼요)'}`:'');$('mBar').hidden=!(p<1);$('mBar').firstChild.style.width=(p||0)*100+'%';$('mGo').hidden=mOn;$('mStop').hidden=!mOn}
let mDirty=0;function mFresh(now){if(view0!='ms')return;if(!$('mPop').hidden||mDrag||mDown){clearTimeout(mDirty);mDirty=setTimeout(()=>mFresh(1),600);return}clearTimeout(mDirty);drawMsBody()}
async function drawMs(){const o=mC(),no='';$('mInfo').textContent=`${courseName(COURSE[o.id])} · ${SEA[o.season]} · ${WEA[o.weather]} · ${GRO[o.ground]} · ${TIM[o.time]}${o.nd?' · 디버프 금지':''}${mLoh()?' · LoH':''} · ${mNum()}마리 · 최대 ${M_N[2]}판 · 스킬을 갖춘 표준 말 기준`;$('mGo').disabled=!!no;mDrawCo();mCourse();if(no){$('mMsg').textContent=no;return}
 // 다른 코스 결과가 새 코스 것처럼 보이지 않게, 불러오기 전에 먼저 비운다
 const had=mS?.key;if(had!=mKey()){mHide();for(const i of['mG','mKr','mNo','mTb'])$(i).innerHTML='';$('mNote').textContent=''}
 mKrLoad();await mOld();const S=await mLoad();if(mGone=='new')mGone=S.key;if(had!=S.key){mPm=had&&mPick.length?'코스나 조건이 바뀌어 더미 목록을 새로 시작해요.':M_HELP;mPick=[];mAdd=null;mHide()}if(!mOn)mSay(S.base&&mList(mSt).ok.some(it=>mGet(S,mSt,it,0))?'저장된 결과입니다. 계산 시작을 누르면 남은 것을 이어서 잽니다.':S.bl?'기준 스킬을 고르다 멈춘 코스예요. 계산 시작을 누르면 이어서 해요.':mGone==S.key?'계산 방식이 고쳐져 새로 재야 해요. 계산 시작을 눌러 주세요.':'이 코스는 아직 재지 않았어요. 계산 시작을 누르면 잽니다.');if(view0=='ms'){drawMsBody();mDrawSaved()}}
// ── 코스·조건 고르기 ── 고르는 칸의 내용은 출주 설정(course.js)과 같다. 여기서 고른 것은 이 표에만 쓴다
const mKeepMs=()=>store.set('ms',{v:2,mask:mMask,own:mOwn,rate:mRate}),mCoName=o=>`${SUR[o[3]]} ${o[2]}m${INO[o[4]]?' '+INO[o[4]]:''}`;
// from: 다른 탭에서 넘어왔으면 그 탭 이름. 조건을 직접 바꾸면 이름표가 사라진다
let mFrom=null;const mGoSt=st=>{if(st==mSt)return;mSt=st;mPick=[];mPm=M_HELP;mAdd=null;mHit=0;mEp++};
function mSetOwn(own,from){if(own&&mPlanIs(own)&&(!own.n||own.n==mAsPlan(mNum)))own=null;const k=mKey();mOwn=own;mFrom=from?{t:from,key:mKey()}:null;mKeepMs();if(mKey()!=k){mHit=0;mAdd=null;if(mOn){mOn=false;mEp++}}drawMs().then(()=>mAuto(1))}
function initMsCo(){const T=new Set(D.courses.filter(c=>mCan(c[0])).map(c=>c[1])),now=()=>({...Object.fromEntries(M_F.map(k=>[k,mC()[k]])),n:mOwn?.n||0});   // n: 직접 고른 마릿수만 들고 다닌다. 안 골랐으면 0 = 그 코스의 기본(LoH 12, 그 밖 9)
 opts($('msT'),Object.entries(D.tracks).filter(x=>T.has(+x[0])).sort((a,b)=>a[0]-b[0]));opts($('msS'),SEA.map((n,i)=>[i,n]).slice(1));opts($('msW'),WEA.map((n,i)=>[i,n]));opts($('msG'),GRO.map((n,i)=>[i,n]));opts($('msH'),TIM.map((n,i)=>[i,n]).slice(1));
 // 경기장을 바꾸면 그 경기장에서 같은 마장·가장 가까운 거리로
 $('msT').onchange=e=>{const c=COURSE[mC().id],far=x=>(x[3]!=c[3])*1e5+Math.abs(x[2]-c[2]);mSetOwn({...now(),id:D.courses.filter(x=>x[1]==e.target.value&&mCan(x[0])).sort((a,b)=>far(a)-far(b))[0][0]})};
 for(const[i,k]of[['msC','id'],['msS','season'],['msW','weather'],['msG','ground'],['msH','time'],['msN','n']])$(i).onchange=e=>mSetOwn({...now(),...(k=='n'&&mOwn?.nd!=null?{nd:mOwn.nd}:{}),[k]:+e.target.value});
 $('msBack').onclick=()=>{mSetOwn(null);$('msT').focus()};$('msR').onchange=async e=>{const k=e.target.value,x=(await mSaved()).find(y=>y.key==k);if(x)mSetOwn(x.own);else mDrawSaved()}}
function mDrawCo(){const o=mC(),c=COURSE[o.id],d=mDiff(),fr=mFrom?.key==mKey()?mFrom.t+'에서 넘어온 코스':'';opts($('msN'),[...new Set([...M_RUN,mNum()])].sort((a,b)=>a-b).map(n=>[n,n+'마리']));$('msT').value=c[1];opts($('msC'),D.courses.filter(x=>x[1]==c[1]&&mCan(x[0])).map(x=>[x[0],mCoName(x)]));for(const[i,v]of[['msC',o.id],['msS',o.season],['msW',o.weather],['msG',o.ground],['msH',o.time],['msN',mNum()]])$(i).value=v;
 $('msNow').className=d?'df':'';$('msNow').textContent=d?fr||(mSame(o,L.course)?'이 표만 다른 출전 수':COURSE[L.course.id]===c?'이 표만 다른 조건':'이 표만 다른 코스'):fr||'계획 코스 따라가기';$('msWhy').textContent=d?`계획은 ${courseName(COURSE[L.course.id])}${mSame(o,L.course)?`, ${mAsPlan(mNum)}마리`:''} 그대로예요.`:fr?'그 탭과 같은 코스와 조건이에요. 여기서 바꾸면 이 표에만 적용돼요.':'여기서 바꾸면 이 표에만 적용돼요.';$('msBack').hidden=!d}
const mDefOf=o=>mUse(o,null,()=>/^LOH/i.test(D.events[evIdx()]?.[0]||''))?12:9;
// 저장된 결과 고르기: 계산해 둔 코스로 바로 옮겨 간다
async function mDrawSaved(){const a=await mSaved(),k=mKey(),s=$('msR'),plan=mAsPlan(mKey);if(document.activeElement==s&&s.dataset.n==a.length&&s.value==k)return;s.dataset.n=a.length;opts(s,[['',a.length?'고르기':'아직 없음'],...a.map(({key,own:o})=>[key,`${key==plan?'(계획) ':''}${courseName(COURSE[o.id])} · ${SEA[o.season]} ${WEA[o.weather]} ${GRO[o.ground]} ${TIM[o.time]}${o.n!=9||mDefOf(o)!=9?` · ${o.n}마리`:''}`])]);s.disabled=!a.length;s.value=a.some(x=>x.key==k)?k:''}
function drawMsBody(){const S=mS;if(!S||S.key!=mKey())return;const B=mBoard(S,mSt),st=mSt,q=$('mFind').value.trim(),fo=document.activeElement?.closest?.('#mG .r')?.dataset.id,fr=!!document.activeElement?.closest?.('#mRo>summary');
 $('mSts').innerHTML=Object.entries(M_ST).map(([k,v])=>`<button data-s="${k}" aria-pressed="${k==st}">${v}</button>`).join('');for(const b of $('ms').querySelectorAll('[data-by]'))b.setAttribute('aria-pressed',b.dataset.by==mBy);
 $('mEx').textContent=['안 터진 판은 0으로 넣은 평균이에요.','순위, 추월, 막힘 같은 레이스 중 조건은 맞았다고 치고, 마장·거리·각질·경기장은 실제로 맞아야 해요.','체크한 조건은 맞았다고 치고, 나머지 조건은 실제로 맞은 판만 세요.'][mBy];
 for(const b of $('mRt').querySelectorAll('[data-r]'))b.setAttribute('aria-pressed',b.dataset.r==mRate);$('mRw').textContent=mBy!=2?'실제 레이스 기준':mMask?'고른 조건이 맞았을 때 기준':'고른 조건이 없어 실제 레이스 기준';
 $('mChk').hidden=mBy!=2;if(mBy==2){const ok=mList(st).ok;$('mChkL').querySelectorAll('input').forEach(x=>{x.checked=!!(mMask&+x.dataset.b);x.parentElement.querySelector('small').textContent=ok.filter(it=>mCats(it.id,it.nl)&+x.dataset.b).length+'개'});$('mChkN').textContent=(mMask==M_ALL?"다 체크하면 '조건 다 충족 시'와 같아요. 지능 때문에 안 터진 판까지 터졌다고 치고 나눈 값이에요.":mMask?'조합을 바꾸면 그 조건을 가진 스킬만 다시 재고, 잰 조합은 저장해 둬요.':'아무것도 체크하지 않으면 평균 마신과 같아요.')+(B.wait?` 아직 재지 않은 스킬 ${B.wait}개는 빠져 있어요.`:'')}
 const hit=r=>mMatch(skillName(r.it.id),q)||r.it.ch&&mMatch(CARD[r.it.ch][1],q),V=c=>B.top[c].filter(r=>hit(r)&&mPass(r)),sum=mTab=='요약',cut=sum&&!q,any=M_TYPES.some(c=>B.top[c].length);
 // 캐릭터 순위: 캐릭터 랭킹 탭이 이 코스로 낸 결과. 어느 방식으로 언제 낸 것인지 같이 적고, 지금 조건과 다르면 예전 결과라고 알린다
 const R=mRank(st),when=t=>new Date(t).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});$('mKr').hidden=!sum||!!q;
 $('mKr').innerHTML=R?`<h2>${M_ST[st]} 캐릭터 순위<small>캐릭터 랭킹 탭의 1착률 · 비교할 스킬 ${R_KN[R.S.sk]||esc(R.S.sk)} · 편성 ${esc(R.nu)} (${R.n}마리) · ${when(R.S.t)}에 계산</small></h2>${R.why.length?`<p class="mKrOld"><b>예전 결과</b><span>${esc(R.why.join(', '))} 기준이 지금과 달라요.</span><button class="go">지금 조건으로 다시 계산하러 가기</button></p>`:R.more?`<p class="mKrMore">비교할 스킬이나 편성을 다르게 한 결과 ${R.more}개는 캐릭터 랭킹 탭에서 볼 수 있어요.</p>`:''}<ol>${R.rows.map((k,i)=>`<li>${mImg(k.c)}<span><strong>${i+1}위 ${(k.w*100).toFixed(1)}%</strong>${esc(CARD[k.c][1])}<br><small>${esc(mTitle(k.c))}</small></span></li>`).join('')}</ol>`:`<button class="go">이 코스의 ${M_ST[st]} 캐릭터 순위는 캐릭터 랭킹 탭에서 계산하기</button>`;
 $('mG').hidden=mTab=='뺀';$('mNo').hidden=mTab!='뺀';$('mG').className=sum?'':'one';
 // 발동률로 뺀 스킬: 이 탭에 보일 종류만. 순위 번호와 등급은 거르기 전 그대로다
 const no=M_TYPES.map(c=>[c,sum||mTab==c?B.top[c].filter(r=>hit(r)&&!mPass(r)):[]]).filter(x=>x[1].length),nn=no.reduce((s,x)=>s+x[1].length,0),left=M_TYPES.some(c=>(sum||mTab==c)&&V(c).length),none=`<p class="none">발동률 ${mRate}% 이상인 스킬이 없어요.${left?'':' 숫자를 낮추거나 전체를 눌러 보세요.'}</p>`;
 $('mG').innerHTML=!any?`<p>${mOn?'재는 중이에요. 첫 결과가 곧 나와요.':B.wait?'아직 재지 않았어요. 위의 계산 시작을 눌러 주세요.':'순위에 넣을 스킬이 없어요.'}</p>`:(nn&&!left?none:M_TYPES.map(c=>{if(!sum&&mTab!=c)return'';const s0=V(c),s=cut?s0.slice(0,8):s0;return`<section><h2>${M_NAME[c]}<small>${cut?'상위 8개':s0.length+'개'}</small></h2><div class="box">${s.map((r,i)=>(i&&r.T==s[i-1].T?'':`<p class="T">${r.T}등급</p>`)+mRow(S,st,r,B.top[c].indexOf(r)+1,B.mx,q?undefined:i+1)).join('')}</div>${!s0.length&&no.some(x=>x[0]==c)?none:''}${cut&&s0.length>8?`<button class="more" data-t="${c}">${M_NAME[c]} ${s0.length}개 모두 보기</button>`:''}</section>`}).join(''))+(nn?`<details id="mRo"${mRoO?' open':''}><summary>발동률 때문에 뺀 스킬 ${nn}개</summary>${mRoO?`<div class="box">${no.map(([c,a])=>(sum?`<p class="T">${M_NAME[c]} ${a.length}개</p>`:'')+a.map(r=>mRow(S,st,r,B.top[c].indexOf(r)+1,B.mx,99)).join('')).join('')}</div>`:''}</details>`:'');
 const lost=M_TYPES.map(c=>[c,B.lost[c]]).filter(x=>x[1].length),nl=lost.reduce((s,x)=>s+x[1].length,0),chips=a=>a.map(x=>`<span class="t">${esc(x)}</span>`).join(''),open=new Set([...$('mNo').querySelectorAll('details[open]')].map(d=>d.dataset.k)),dt=(k,t,h)=>`<details data-k="${esc(k)}"${open.has(k)?' open':''}><summary>${esc(t)}</summary>${h}</details>`,G={};for(const x of B.ex)(G[x.g]??=[]).push(x);
 $('mNo').innerHTML=`<h2>순위에서 뺀 스킬<small>눌러서 펼치기</small></h2>`+dt('ex',`이 코스에서 못 쓰는 스킬 ${B.ex.length}개`,Object.entries(G).sort((a,b)=>b[1].length-a[1].length).map(([g,a])=>dt('g'+g,`${g} ${a.length}개`,`<div class="ch">${chips(a.map(x=>skillName(x.id)+(x.w?` (${x.w})`:'')))}</div>`)).join(''))+dt('no',`${mBy==1?'조건이 다 맞아도 효과가 거의 없는':'안 터지거나 효과가 거의 없는'} 스킬 ${nl}개`,lost.map(([c,a])=>dt('l'+c,`${M_NAME[c]} ${a.length}개`,`<div class="ch">${chips(a.map(it=>skillName(it.id)+(it.tag?` (${it.tag})`:'')))}</div>`)).join(''));
 $('mTb').innerHTML=[['요약','한눈에 보기',''],...M_TYPES.map(c=>[c,M_TAB[c],V(c).length]),['뺀','순위에서 뺀 스킬',B.ex.length+nl]].map(([k,n,m])=>`<button data-t="${k}" aria-pressed="${k==mTab}">${n}${m===''?'':`<small>${m}</small>`}</button>`).join('');
 $('mNote').textContent=(S.base?`${M_ST[st]} 표준 말이 단 스킬: ${S.base[st].map(skillName).join(', ')}. `:'')+`재는 말은 그 각질에서 잘 터지는 금색·흰색 스킬 10개(가속은 1개만)를 이미 달고 있고, 상대 ${mNum()-1}마리(${{9:'각질별 2마리',12:'재는 말까지 각질별 3마리',18:'재는 말까지 각질별 4~5마리'}[mNum()]||[1,2,3,4].map(s=>[M_ST[s],mOpp(st).filter(x=>x==s).length]).filter(x=>x[1]).map(x=>x.join(' ')).join(', ')})도 똑같이 달고 있어요. 재려는 스킬이 그 10개와 같은 계열이면 바꿔 끼워서 비교해요. 스탯은 ${M_STAT.join('/')}, 고유기는 Lv5예요. 고유기와 진화는 주인 의상의 실제 적성으로 재고, 마장·거리·각질이 모두 B 이상인 것만 넣었어요. 같은 등급은 등급 첫 스킬과의 차이가 오차 안이라 사실상 비슷하다는 뜻이에요. ±는 95% 오차이고, 값이 오차보다 큰 스킬만 순위에 넣었어요. '충동'처럼 자기 다른 스킬과 이어진 스킬은 발동 시와 없을 때를 나눠서 각각 순위에 넣었어요.`;
 mBasket();if(fo){const e=$('mG').querySelector(`[data-id="${fo}"]`);if(e&&document.activeElement!=e)e.focus({preventScroll:true})}if(fr)$('mRo')?.firstChild.focus({preventScroll:true})}
// 캐릭터 랭킹이 저장해 둔 결과를 바로 읽는다. 이 경기장·거리의 것을 모두 읽어 두고(mKrS) 보여 줄 하나를 고른다
let mKrS={id:0,L:[]};
async function mKrLoad(){const id=mC().id,L2=[];for(const k of await ridb.keys()||[]){let a;try{a=JSON.parse(k)}catch{continue}if(a[0]!='r'||a[5]!=id)continue;const S=await ridb.get(k);if(S?.done&&S.rows?.length)L2.push({a,S})}if(mC().id!=id)return;mKrS={id,L:L2};mFresh(1)}
// 이 각질의 상위 6. 고르는 순서: 지금 조건과 같은 것 → 기본 방식(비교할 스킬 전체, 첫 번째 편성) → 최근 것. why = 지금과 다른 점(있으면 예전 결과)
function mRank(st){if(mKrS.id!=mC().id)return null;const o=mC(),n=mNum(),now=[R_VER,ENGINE,D.ours_ver||'',D.built,o.id,o.season,o.weather,o.ground,o.time,!!o.nd,$('a5').checked,n],N=['계산 방식','엔진','스킬 자료','스킬 자료','','계절','날씨','마장 상태','시간대','디버프 금지','5주년 규칙','마릿수'];
 const A=mKrS.L.map(({a,S})=>{const nu=S.nu.join(),ps=R_PS.map(([t,p])=>[t,rScale(p,a[12],a[10]).join()]),def=S.sk=='oec'&&nu==ps[0][1];return{S,n:a[12],def,nu:ps.find(x=>x[1]==nu)?.[0]||R_N0.map((t,i)=>S.nu[i]?t+' '+S.nu[i]:'').filter(Boolean).join(' '),why:[...new Set(N.filter((_,i)=>now[i]!==a[i+1]))],rows:S.rows.filter(r=>r.st==st&&CARD[r.c]).slice(0,6)}}).filter(x=>x.rows.length).sort((x,y)=>!!x.why.length-!!y.why.length||y.def-x.def||y.S.t-x.S.t);
 return A[0]?{...A[0],more:A.filter(x=>!x.why.length).length-1}:null}
// 이 표의 코스·조건·마릿수·각질 그대로 캐릭터 랭킹으로
function mToRk(){const o=mC(),n=mNum(),i=mUse(o,o===L.course?L.ev:null,evIdx),e=D.events[i],ok=e&&(/^LOH/i.test(e[0])?12:9)==n&&!!e[8]==!!o.nd;rSt.clear();rSt.add(mSt);rSetOwn({...Object.fromEntries(M_F.map(k=>[k,o[k]])),ev:ok?i:-1,n,...(ok?{}:{nd:!!o.nd})},'마신표');setView('rk')}
// 코스 단면: 언덕, 초반·중반·종반, 코너
function mCourse(){const c=COURSE[mC().id],W=$('mCo').clientWidth;if(!W||!EV)return;const d=c[2],p=EV[c[0]].courseParams,X=m=>m/d*W,sl=p.filter(e=>e._paramType==11).map(e=>({a:e._distance,b:Math.min(d,e._distance+e._values[1]),v:e._values[0]})).sort((x,y)=>x.a-y.a),co=p.filter(e=>e._paramType==0).map(e=>[e._distance,Math.min(d,e._distance+e._values[1])]);
 const pts=[[0,0]];let h=0;for(const s of sl){pts.push([s.a,h]);h+=s.v*(s.b-s.a);pts.push([s.b,h])}pts.push([d,h]);const lo=Math.min(...pts.map(q=>q[1])),hi=Math.max(...pts.map(q=>q[1])),Y=v=>hi>lo?44-(v-lo)/(hi-lo)*26:40,ph=[[0,d/6,'#ffffff30','초반'],[d/6,d*2/3,'#ffffff18','중반'],[d*2/3,d,'#c2410c','종반']];
 let last=-99;const lab=sl.map(s=>{const x=X((s.a+s.b)/2);if(x-last<44)return'';last=x;return`<text x="${clamp(x,22,W-22)}" y="13" font-size="13" text-anchor="middle" fill="#fff">${s.v>0?'오르막':'내리막'}</text>`}).join('');
 $('mCo').setAttribute('aria-label',`코스 단면. ${sl.map(s=>`${s.v>0?'오르막':'내리막'} ${Math.round(s.a)}~${Math.round(s.b)}m`).join(', ')||'언덕 없음'}. 종반은 ${Math.round(d*2/3)}m부터`);
 $('mCo').innerHTML=`<polygon points="0,56 ${pts.map(q=>X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)).join(' ')} ${W},56" fill="#ffffff40"/>${lab}`+ph.map(([a,b,f,t])=>`<rect x="${X(a)}" y="58" width="${X(b-a)-2}" height="20" fill="${f}"/><text x="${X(a)+5}" y="73" font-size="13" fill="#fff">${t}</text>`).join('')+co.map(([a,b])=>`<rect x="${X(a)}" y="82" width="${Math.max(1,X(b-a)-2)}" height="5" fill="#fff"/>`).join('')}

// ── 더미 목록 ── 같은 계열은 바꿔 담는다. 고유기는 한 말에 하나라 고유기끼리도 바꿔 담는다
const mFam=it=>it.c=='고유'?'u':mGid(it.src);
function mTog(id){const it=mList(mSt).ok.find(x=>x.rid==id);if(!it)return;const nm=p=>skillName(p.id)+(p.tag?` (${p.tag})`:''),i=mPick.findIndex(p=>p.rid==id),n=skillName(it.id);mAdd=null;
 if(i>=0){mPick.splice(i,1);mPm=mObj(n)+' 뺐어요.'}else{const f=mPick.findIndex(p=>mFam(p)==mFam(it));if(f>=0){mPm=`${it.c=='고유'?'고유기는 하나만 달 수 있어서':mPick[f].id==it.id?'같은 스킬이라':'같은 계열이라'} ${mPick[f].id==it.id?nm(mPick[f]):skillName(mPick[f].id)} 대신 ${it.tag?nm(it)+' 줄을':mObj(n)} 넣었어요.`;mPick.splice(f,1,it)}else{mPick.push(it);mPm='마신은 하나씩 잰 값이라 그대로 더하지 않고, 담은 묶음으로 다시 계산해요.'}}
 for(const e of $('mG').querySelectorAll('.r'))e.classList.toggle('on',mPick.some(p=>p.rid==e.dataset.id));mBasket()}
function mBasket(){$('mK').innerHTML=`<b>${M_ST[mSt]} 더미 ${mPick.length}개</b>`+mPick.map(p=>`<button data-x="${p.rid}" aria-label="${esc(skillName(p.id))} 빼기">${esc(skillName(p.id))}${mAdd?.each?` ${(mAdd.each.get(p.id)||0).toFixed(2)}`:''} ×</button>`).join('')+(mPick.length?`<button id="mRe"${mAdd?.run?' disabled':''}>묶음으로 다시 계산</button><button id="mSend">보내기</button>`:'');$('mPm').textContent=mPm}
async function mAgain(){const S=mS,st=mSt,its=[...mPick];if(!S?.base||!its.length||mAdd?.run)return;const me=mAdd={run:1},was=mOn;mOn=false;mEp++;if(mLoop)await mLoop;const live=()=>mAdd==me&&mKey()==S.key;
 try{mBasket();const r=await mBundle(S,st,its,400,p=>{if(live()){mPm=`묶음 ${its.length}개를 다시 달리는 중 ${Math.round(p*100)}%`;$('mPm').textContent=mPm}},live);if(!r)return;const one=its.reduce((s,x)=>s+(mVal(S,st,x,0)?.v||0),0);
  mAdd={each:r.each};mPm=`묶음 전체 ${r.m.toFixed(2)}마신 ±${r.e.toFixed(2)} (${r.n}판). 하나씩 잰 값을 더하면 ${one.toFixed(2)}이에요. 이름 옆 숫자는 이 묶음에서 그 스킬이 보태는 마신이에요.`}
 catch(e){mDrop();fail(e)}finally{if(mAdd==me)mAdd=null;if(was&&mKey()==S.key)mStart(mFull);else if(!mOn)mDrop();mBasket();mAuto(1)}}
// ── 보내기 ── 스킬 하나(카드의 '보내기')나 담은 묶음을 어디로 보낼지 묻는다. 더미 제작에 만들던 것이 있으면 더할지, 새로 만들지 한 번 더 묻는다
// btns: [글자, 할 일, 모양, 막기]. Esc 와 '취소'는 아무것도 바꾸지 않는다
function mAsk(title,body,btns){const d=$('mDlg');d.oncancel=null;d.className='';$('mDh').textContent=title;$('mDb').replaceChildren(...body.filter(Boolean).map(t=>typeof t=='string'?el('p',{textContent:t}):t));$('mDf').replaceChildren(...btns.map(([t,f,c,off])=>{const b=el('button',{textContent:t,className:c||'',disabled:!!off});b.onclick=f;return b}));if(!d.open)d.showModal();($('mDb').querySelector('input,button:not(:disabled)')||$('mDf').querySelector('button:not(:disabled)')).focus()}
const mShut=()=>$('mDlg').close(),mP=(t,c)=>el('p',{textContent:t,className:c}),mCName=k=>`${CARD[k][1]} ${CARD[k][2]}`,mCancel=['취소',mShut];
// 받침에 맞춘 조사: '도주로' '선행으로' '2400m로', '도주예요' '선행이에요'
const mJong=s=>{const c=s.charCodeAt(s.length-1)-44032;return c>=0&&c<11172?c%28:0},mRo=s=>s+([0,8].includes(mJong(s))?'로':'으로'),mYe=s=>s+(mJong(s)?'이에요':'예요');
function initMsSend(){$('mDlg').onkeydown=e=>{const i={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!i||e.target.tagName=='INPUT')return;e.preventDefault();if(mSlotKey(e.key))return;const a=[...$('mDlg').querySelectorAll('button:not(:disabled)')];a[(a.indexOf(document.activeElement)+i+a.length)%a.length].focus()}}
function mSendAsk(its,one){if(!its.length)return;mHide();const n=skillName(its[0].id),on=one&&mPick.some(p=>p.rid==its[0].rid);
 mAsk(one?`'${n}' 어디로 보낼까요?`:`담은 스킬 ${its.length}개를 어디로 보낼까요?`,[],[...(one?[[on?'마신표에 이미 담겨 있어요':'마신표에 담기',()=>{mShut();mTog(its[0].rid)},'',on]]:[]),['더미 제작으로',()=>mToDeck(its)],mCancel])}
// 만들던 것: 캐릭터, 고른 스킬, 덱, 부모, 직접 넣은 스킬 중 하나라도 있으면
const mBusy=()=>!!(K.card||kOn.size||K.sup.some(Boolean)||K.par.some(Boolean)||K.add.length);
// 새 더미의 캐릭터: 고유기 주인 → 지금 캐릭터의 진화가 있으면 그대로 → 진화 주인 → 지금 캐릭터
const mOwner=its=>its.find(p=>p.c=='고유')?.ch||(K.card&&its.some(p=>p.c=='진화'&&p.ch==K.card)?K.card:its.find(p=>p.c=='진화')?.ch)||K.card;
const mCoDiff=()=>mC()!==L.course&&`코스가 달라요. 이 표는 ${courseName(COURSE[mC().id])}, 더미 제작은 계획 코스인 ${mRo(courseName(COURSE[L.course.id]))} 계산해요. 계획 코스는 바꾸지 않아요.`;
function mToDeck(its){const own=mOwner(its),add=()=>mWho(its,K.card||own,mAddDeck),fresh=()=>mWho(its,own,mNewDeck);if(!mBusy())return fresh();const co=mCoDiff(),st=K.card&&(K.st==5?1:K.st)!=mSt,s=mSavedAs();
 mAsk('만들던 더미가 있어요',[mP(`지금 만들던 더미: ${K.card?`${mCName(K.card)} · ${STYLE[K.st]}`:'캐릭터 미정'} · 스킬 ${kOn.size}개`,'k'),st&&mP(`각질이 달라요. 이 표는 ${M_ST[mSt]}, 만들던 더미는 ${mYe(STYLE[K.st])}. 더하면 ${STYLE[K.st]} 그대로 두고, 새로 만들면 ${mRo(M_ST[mSt])} 시작해요.`,'w'),co&&mP(co,'w'),
  `새 더미는 ${own?mCName(own):'고른 캐릭터'} · ${mRo(M_ST[mSt])} 시작해요. ${s?`만들던 더미는 이미 '${s}' 계획으로 저장돼 있어요.`:'만들던 더미는 먼저 계획으로 저장해 둬요.'}`],
  [['만들던 더미에 더하기 (추천)',add,'main'],['새 더미로 만들기',fresh],mCancel])}
// 캐릭터를 알 수 없으면(금색·흰색만 담았고 더미 제작도 비어 있음) 여기서 고른다
function mWho(its,card,f){if(card)return f(its,card);mAsk('어느 캐릭터의 더미로 만들까요?',[search('캐릭터나 의상 이름으로 찾기',findU,id=>f(its,id))],[mCancel])}
// 지금 더미가 이미 저장된 계획과 똑같으면 그 이름
const mSavedAs=()=>{const db=planDB(),c=db.list[db.cur],z=p=>JSON.stringify({...p,name:0,saved:0});return c&&z(planFull())==z(c)?db.cur:''};
// 만들던 더미를 계획으로 남기고 그 이름을 돌려준다. 저장하지 못하면 null (캐릭터 랭킹도 쓴다)
function mStash(){let kept=mSavedAs();if(!kept){const d=new Date,t=x=>String(x).padStart(2,0),b=`${K.card?`${CARD[K.card][1]} ${STYLE[K.st]}`:'캐릭터 미정'} (만들던 것 ${d.getMonth()+1}/${d.getDate()} ${t(d.getHours())}:${t(d.getMinutes())})`;kept=b;for(let i=2;planDB().list[kept];i++)kept=`${b} ${i}`;planSaveAs(kept);if(!planDB().list[kept])return null}
 const db=planDB();db.cur='';store.set('plan',db);return kept}   // 새 더미에서 '저장'을 눌러도 방금 남긴 계획을 덮지 않게
function mNewDeck(its,card){const kept=mBusy()?mStash():'';if(kept===null)return mAsk('새 더미를 만들지 않았어요',['만들던 더미를 저장하지 못했어요. 브라우저 저장 공간이 꽉 찼을 수 있어요. 만들던 더미는 그대로 있어요.'],[['닫기',mShut]]);
 lxLk=null;K={...K,card,st:mSt,sup:K.sup.map(()=>0),par:K.par.map(()=>0),add:[],evo:{},apt:null,man:[],ulv:4,mood:5};kOn=new Set;autoStats(1);mPutAsk(mPutDeck(its),kept)}
function mAddDeck(its,card){if(!K.card){K.card=card;K.apt=null;K.st=mSt;autoStats(1)}const[ad,nt]=evoFix(K.add,K.card);if(!nt.length||kOn.size)return mPutAsk(mPutDeck(its),'');K.add=ad;const r=mPutDeck(its);r.note.push(...nt.map(t=>'직접 넣은 스킬 '+t));mPutAsk(r,'')}
// 고른 스킬에 더하기만 한다. 이미 있는 스킬과 같은 계열은 있던 것을 둔다. 주인이 다른 진화는 진화 전 스킬로 넣는다
// 계승기는 그 주인을 빈 인자 칸에 넣어서 얻는다. 들어갈 빈 칸이 없는 것은 need 로 돌려주고 mPutAsk 가 어느 칸을 바꿀지 묻는다
function mPutDeck(its){const own=K.card,had=[...kOn],P0=evoPick(poolRaw()),add=[],skip=[],note=[],need=[],put=new Set;
 for(const p of its){const n=skillName(p.id),evo=p.c=='진화'&&p.ch==own,s=p.c=='진화'&&!evo?p.src:p.id;
  if(p.c=='고유'){if(p.ch==own)note.push(`${n}: 이 캐릭터의 고유기라 이미 들어 있음`);else skip.push(`${n}: 다른 캐릭터의 고유기라 넣지 않음`);continue}
  if(p.c=='계승'&&p.id==inhOf(own)){skip.push(`${n}: 자기 고유기의 계승기라 넣지 않음`);continue}
  if(p.c=='계승'&&inhCard(p.id)){const c=inhCard(p.id),on=kOn.has(p.id);if(!K.par.includes(c)){const i=parFree(c);if(i<0){on?skip.push(`${n}: 이미 들어 있음`):need.push(p);continue}parPut(i,c);put.add(i);note.push(`${n}: ${PARN[i]} 칸에 ${mCName(c)} 넣음`)}else if(on){skip.push(`${n}: 이미 들어 있음`);continue}
   if(!on){kOn.add(p.id);add.push(p.id)}continue}
  const f=[...kOn].find(x=>gidOf(x)==gidOf(s));if(f!=null){skip.push(f==s?`${n}: 이미 들어 있음`:`${n}: 이미 '${skillName(f)}' 스킬이 있어 넣지 않음`);continue}
  const src=evo?p.src:s;kKeep(src);if(evo)K.evo={...K.evo,[src]:s};else if(evoList().has(s))K.evo={...K.evo,[s]:0};
  if(!poolOf().has(s)){skip.push(`${n}: 더미 제작에서 다루지 않는 스킬이라 넣지 않음`);K.add=K.add.filter(x=>x!=src);continue}
  kOn.add(s);add.push(s);if(s!=p.id)note.push(`${n}: 주인이 달라 진화 전 스킬인 '${skillName(s)}' 넣음`)}
 // 스킬이 늘면 진화 조건이 새로 맞아 원래 있던 스킬이 저절로 바뀔 수 있다. 있던 스킬은 그대로 묶어 둔다
 const P1=evoPick(poolRaw());for(const s of had){const o=BASE[s]||s;if((P0.get(o)||0)!=(P1.get(o)||0))K.evo={...K.evo,[o]:P0.get(o)||0}}
 kSave();return{add,skip,note,need,put}}
// 빈 인자 칸이 없는 계승기: 하나씩 어느 칸을 바꿀지 묻는다. 이번에 채운 칸은 고르지 못한다. Esc 는 '넣지 않기'와 같다
function mPutAsk(r,kept){const p=r.need.shift();if(!p)return r.done?r.done(r):mDone(r,kept);const c=inhCard(p.id),n=skillName(p.id),no=w=>{r.skip.push(`${n}: ${w}`);mPutAsk(r,kept)};
 const why=PARN.map((_,i)=>r.put.has(i)?'이번에 넣은 칸':parWhy(i,c));if(why.every(Boolean))return no('주인을 넣을 수 있는 인자 칸이 없어 넣지 않음');
 const go=i=>{const o=K.par[i],g=parPut(i,c);r.put.add(i);kOn.add(p.id);r.add=[...r.add.filter(s=>s!=g),p.id];r.note.push(`${n}: ${PARN[i]} 칸${o?`의 ${mCName(o)} 대신`:'에'} ${mCName(c)} 넣음${g?` ('${skillName(g)}' 계승기는 빠짐)`:''}`);kSave();mPutAsk(r,kept)};
 const tx=(t,c,s)=>el(t,{className:c,textContent:s}),cell=(i,role,fam)=>{const o=K.par[i],w=why[i],g=!w&&mSlotLose(i,c),b=el('button',{className:'mSlotCell',disabled:!!w,ariaLabel:`${fam} ${role}, ${o?mCName(o):'빈 칸'}. ${w?'넣을 수 없음: '+w:`${mCName(c)} 넣기${g?`, '${skillName(g)}' 계승기는 빠짐`:''}`}`},
   el('span',{className:'mSlotPic'},o?mSlotImg(o):tx('i','','+'),...(w?[]:[el('span',{className:'mSlotNew'},mSlotImg(c))])),tx('span','mSlotRole',role),tx('b','',o?CARD[o][1]:'빈 칸'),tx('small','',o?CARD[o][2]:''),...(g?[tx('span','mSlotLose',`'${skillName(g)}' 빠짐`)]:[]),tx('span',w?'mSlotWhy':'mSlotGo',w||(o?'이 칸 바꾸기':'여기에 넣기')));b.onclick=()=>go(i);return b};
 mAsk('인자 칸이 꽉 찼어요',[el('div',{className:'mSlotHead'},mSlotImg(c),el('div',{},tx('b','',CARD[c][1]),tx('small','',CARD[c][2]),tx('span','',`계승기 '${n}'`))),`'${n}' 계승기를 얻으려면 ${mCName(c)} 의상을 부모나 조부모로 넣어야 해요. 어느 칸을 바꿀까요?`,mP('바꾼 칸에 있던 캐릭터의 계승기는 더미에서 빠져요.','w'),
  el('div',{className:'mSlotFams'},...PAR_FAM.map(([t,p,g])=>el('section',{className:'mSlotFam',ariaLabel:t},tx('h3','',t),cell(p,'부모',t),el('div',{className:'mSlotGp'},...g.map((i,k)=>cell(i,`조부모 ${k+1}`,t))))))],[['이 계승기는 넣지 않기',()=>no('인자 칸이 꽉 차 넣지 않음')]]);
 $('mDlg').className='mSlotDlg';$('mDlg').scrollTop=0;$('mDlg').oncancel=()=>setTimeout(()=>no('인자 칸이 꽉 차 넣지 않음'))}
// 의상 그림. 그 의상 그림이 없으면 같은 캐릭터의 다른 의상 얼굴로 대신한다
const mSlotImg=k=>el('img',{src:imgUrl(D.faces,D.faces[k]?k:D.cards.find(x=>(x[0]/100|0)==(k/100|0)&&D.faces[x[0]])?.[0]),alt:'',draggable:false});
// i 번 칸을 c 로 바꾸면 고른 스킬에서 빠질 계승기 (없으면 0). parPut 과 같은 규칙으로 미리 보기만 한다
function mSlotLose(i,c){const g=K.par[i]&&+inhOf(K.par[i]);return g&&kOn.has(g)&&!asK({...K,par:PARN.map((_,k)=>k==i?c:K.par[k]||0),add:K.add.filter(x=>x!=+inhOf(c))},()=>poolRaw().has(g))?g:0}
// 화살표: 칸이 두 묶음으로 놓여 있으므로 그 방향에서 가장 가까운 단추로 간다. 옮길 곳이 없으면 그대로 둔다
function mSlotKey(k){const d=$('mDlg'),me=document.activeElement;if(d.className!='mSlotDlg')return false;const v=/Up|Down/.test(k),s=/Down|Right/.test(k)?1:-1,m=b=>{const q=b.getBoundingClientRect();return v?[q.top,q.bottom,q.left+q.width/2]:[q.left,q.right,q.top+q.height/2]},[p,q,z]=m(me);
 const a=[...d.querySelectorAll('button:not(:disabled)')].filter(b=>b!=me).map(b=>{const[f,g,h]=m(b),gap=s>0?f-q:p-g;return[b,gap,gap+Math.abs(h-z)*(v?.5:2)]}).filter(e=>e[1]>-4).sort((e,f)=>e[2]-f[2]);a[0]?.[0].focus();return true}
function mDone({add,skip,note},kept){
 // 보낸 스킬이 접힌 묶음 안에 숨지 않게 그 묶음을 펼친다
 for(const s of add)for(const x of chain(s))K.cat={...K.cat,[phaseOf(x)]:false,...(useful(s)?{}:{5:false})};kSave();
 const off=add.filter(s=>!useful(s)&&!plgK(s)).length,t=`${mCName(K.card)} · ${STYLE[K.st]} 더미에 ${add.length}개를 넣었어요. 지금 스킬 ${kOn.size}개, ${kCost()}Pt예요.`,co=mCoDiff(),li=[...skip,...note];mPm=t;mBasket();
 mAsk(add.length?'더미 제작에 넣었어요':'새로 넣은 스킬이 없어요',[t,kept&&mP(`만들던 더미는 '${kept}' 계획으로 저장돼 있어요. 위쪽 '계획'에서 다시 열 수 있어요.`,'k'),co&&mP(co,'w'),off&&mP(`넣은 스킬 중 ${off}개는 더미 제작의 코스와 각질에서는 안 터져요.`,'w'),li.length&&el('ul',{},...li.map(x=>el('li',{textContent:x})))],
  [['더미 제작 열기',()=>{mShut();setView('deck');$('kSum').textContent=`마신표에서 ${add.length}개를 넣었습니다. 고른 스킬 ${kOn.size}개, ${kCost()}Pt`},'main'],['닫기',mShut]])}

// ── 스킬 도감이 읽는 값 ── 도감은 계획 코스를 보므로, 마신표에서 다른 코스를 골라 두었어도 계획 코스 결과만 준다. 각질은 도감의 각질(K.st)
let mLibS=null;const mLibOld=()=>mLibS?.key!=mAsPlan(mKey),mLibLoad=async()=>{mLibS=await mOpen(mAsPlan(mKey))};
function mLib(s){if(!M_ST[K.st]||!mLibS||!mSkills()[s])return;return mAsPlan(()=>{if(mLibS.key!=mKey())return;const it=mList(K.st).ok.find(x=>x.id==s),x=it&&mVal(mLibS,K.st,it,0);return x&&{v:x.v,e:x.e,fire:x.f,from:'마신표, 표준 말 기준'}})}
// 도감의 '마신표에서 보기': 그 스킬을 찾아 보여 준다. 도감과 같은 값이 보이게 계획 코스로 돌아간다
function mGoto(s){s=+s;mFrom=null;if(mOwn){mOwn=null;mKeepMs();if(mOn){mOn=false;mEp++}}if(M_ST[K.st])mSt=K.st;mPick=[];mHit=s;mRoO=true;mTab='요약';setView('ms');$('mFind').value=skillName(s);mLoad().then(()=>drawMsBody())}
