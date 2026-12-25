// ── 발동 구간: 조건을 이 코스의 거리로 바꿔 시작·초반·중반·종반으로 나눈다 ──
const PHN=['시작','초반','중반','종반','구간 상관없음'],PHT=['출발 전이나 출발 순간에 켜지는 스킬','출발부터 전체의 1/6까지','1/6부터 2/3까지','2/3부터 결승선까지','앞지르기나 아무 코너·직선처럼 정해진 구간이 없는 스킬'],PB=[0,1/6,2/3,5/6,1];
function spanOf(text){const d=COURSE[L.course.id][2],cs=EV[L.course.id].courseParams.filter(e=>e._paramType==0).map(e=>[e._values[0],e._distance/d,(e._distance+e._values[1])/d]).sort((a,b)=>a[1]-b[1]),fc=cs.at(-1);let lo=0,hi=1,hit=false,rnd=false,acc=false;const set=(a,b)=>{hit=true;lo=Math.max(lo,a);hi=Math.min(hi,b)};
 for(const x of text.split('&')){const m=x.match(/^(\w+?)(==|!=|>=|<=|>|<)(-?\d+)$/);if(!m)continue;const[,k,op,v0]=m,v=+v0;if(/random/.test(k))rnd=true;
  if(k.startsWith('phase')){if(op=='!='||v>3)continue;let a=PB[v],b=PB[v+1];if(/first_?half/.test(k))b=(a+b)/2;else if(/latt?er_?half/.test(k))a=(a+b)/2;else if(/firstquarter/.test(k))b=a+(b-a)/4;op=='=='?set(a,b):op[0]=='>'?set(op=='>'?b:a,1):set(0,op=='<'?a:b)}
  else if(k=='distance_rate_after_random')set(v/100,1);else if(k=='distance_rate')op[0]=='>'?set(v/100,1):op[0]=='<'?set(0,v/100):set(v/100,v/100);
  else if(k=='remain_distance')op[0]=='<'?set(1-v/d,1):op[0]=='>'?set(0,1-v/d):set(1-v/d,1-v/d);else if(k=='accumulatetime'){set(v*20/d,1);acc=v>=10}
  else if(k.startsWith('is_finalcorner')){if(fc)v==0?set(0,fc[1]):/_/.test(k.slice(15))||/corner!=0/.test(text)?set(/later/.test(k)?(fc[1]+fc[2])/2:fc[1],fc[2]):set(fc[1],1)}
  else if(/last_straight/.test(k))set(fc?fc[2]:2/3,1);else if(/lastspurt/.test(k))set(2/3,1);
  else if(/^corner(_random)?$/.test(k)&&op=='=='&&v>0){const c=cs.filter(c=>c[0]==v).at(-1);if(c)set(c[1],c[2])}
  else if(k=='activate_count_start')set(0,1/6);else if(/_middle$/.test(k))set(1/6,1);else if(/end_after$/.test(k))set(2/3,1);else if(/later_half$/.test(k))set(.5,1);else if(/finalcorner_after$/.test(k))set(fc?fc[1]:2/3,1);else if(k=='compete_fight_count')set(fc?fc[2]:2/3,1)}
 // 코너에서만, 직선에서만 켜지면 그다음 코너나 직선까지 기다린다. 몇 초 뒤부터 열려 있는 조건은 대부분 중반에 켜진다
 if(hit&&!rnd){if(/(^|&)corner!=0/.test(text)){const c=cs.find(c=>c[2]>lo+.005);if(c)lo=Math.max(lo,c[1])}else if(/(^|&)corner==0/.test(text))for(const c of cs)if(c[1]<=lo+.001&&c[2]>lo)lo=c[2];if(acc&&hi>=2/3)lo=Math.max(lo,1/6)}
 return{lo,hi,hit,rnd}}
function phaseOf(s){const D1=D.ph[s]||[],one=([c,p,z])=>{const a=c.split('@').map(spanOf).filter(x=>x.lo<=x.hi+1e-9).sort((x,y)=>x.lo-y.lo)[0]||{lo:0,hi:1},b=spanOf(p.split('@')[0]);if(z&&!a.hit)return 0;if(!a.hit&&!b.hit)return 4;if(a.hit&&!a.rnd&&a.lo==0&&a.hi<=1/6&&!b.hit)return 0;let x=a.rnd&&a.hit?(a.lo+a.hi)/2:a.lo;x=Math.max(x,b.hit?b.lo:0)+1e-6;return x<1/6?1:x<2/3?2:3};return D1.length?one(D1[0]):4}
// ── 마신 단위 MA 는 core/base.js 에 있다 ──
const TIER={r6:0,r3:1,r2:1,r9:3,r1:2},tierOf=s=>rank(s)=='r1'&&D.rate[s]>1?1.5:TIER[rank(s)];
function gainText(g){const v=g[0]*MA,e=g[1]*2*MA;return Math.abs(v)<=e?{c:'same',t:(v<0?'−':'+')+Math.abs(v).toFixed(2)}:v>0?{c:'fast',t:'+'+v.toFixed(2)}:{c:'slow',t:'−'+(-v).toFixed(2)}}
