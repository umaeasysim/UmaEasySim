// 레이스 보기: 한 판의 기록(R)과 시점 t 의 말 상태
let race=null,H=[],N=0,corners=[],slopes=[];
let X,R,t=0,playing=false,speed=1,sel=-1,cam=null,span=70,style='num',last=0,seed=1;
function run(s){seed=s;const p=X.replay(s);R=JSON.parse(new TextDecoder().decode(new Uint8Array(X.memory.buffer,p,X.out_len()).slice()));
 R.end=R.time.at(-1);R.hp0=R.hp0||R.hp.map(a=>a[0]);R.hasH=R.path[0].length>4;R.maxLane=Math.max(...R.lane.flat());
 // 짧게 끊긴 같은 상태는 이어서 보여 준다
 const m=[];for(const q of [...R.spans].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])){const l=m.at(-1);if(l&&l[0]==q[0]&&l[1]==q[1]&&q[2]-l[3]<.5)l[3]=Math.max(l[3],q[3]);else m.push([...q])}R.spans=m;
 const g=R.path,k=Math.round(R.length/5),a=Math.atan2(-(g[k][1]-g[k-2][1]),g[k][0]-g[k-2][0]);R.rot=-a;
 // 골인 순간 속도(엔진 기록에서 골인 시각으로 보간). 골인 뒤 위치는 기록 대신 after() 로 그린다
 R.v0=R.results.map((r,i)=>{const[l,f]=at(r.raw);return lerp(R.v[i][l],R.v[i][l+1],f)});
 $('info').textContent=raceTitle(s);buildLog();setMode3(mode3);layout()}
const at=x=>{const a=R.time;let l=0,h=a.length-1;if(x>=a[h])return[h-1,1];while(h-l>1){const m=l+h>>1;a[m]<=x?l=m:h=m}return[l,(x-a[l])/(a[h]-a[l])]};
const val=(k,i)=>{const[l,f]=R.pos;return lerp(R[k][i][l],R[k][i][l+1],f)};
// 골인 뒤 s초의 [결승선 너머 거리 m, 속도 m/s]. 한국 서버 팀 레이스 기록 220경주(1411마리)에서 잰 모양:
// 1.0초 동안 골인 속도 그대로, 그 뒤 4.05m/s² 로 줄다가 5m/s 에서 유지. 화면용이며 엔진·결과와는 상관없다
const G_HOLD=1.0,G_DEC=4.05,G_MIN=5;
function after(v0,s){if(s<=G_HOLD)return[v0*s,v0];const u=s-G_HOLD,T=Math.max(0,(v0-G_MIN)/G_DEC),w=Math.min(u,T),d=v0*G_HOLD+v0*w-G_DEC*w*w/2;return u<=T?[d,v0-G_DEC*u]:[d+G_MIN*(u-T),Math.min(v0,G_MIN)]}
// 코스 높이(m). 엔진 기록의 path 5번째 값. 없으면 0
const height=d=>{if(!R.hasH)return 0;const g=R.path,x=clamp(d/5,0,g.length-1.001),i=x|0;return lerp(g[i][4],g[i+1][4],x-i)};
// 자세히 보기용 값: 목표 속도(vt), 구간(ph 0 초반 1 중반 2 종반 3 스퍼트 구간), 라스트 스퍼트 중(sp), 가속(acc, 속도 차분). 엔진 기록에 없으면 null
const extra=i=>{const[l]=R.pos,f=R.time,k=Math.min(l+1,f.length-1);return{vt:R.vt?val('vt',i):null,ph:R.phase?R.phase[i][l]:null,sp:R.spurt?!!R.spurt[i][l]:null,acc:k>l?(R.v[i][k]-R.v[i][l])/(f[k]-f[l]):0}};
const timeAt=d=>{let i=R.time.findIndex((_,k)=>R.d.some(h=>h[k]>=d));return i<0?R.end:R.time[i]};
function state(){R.pos=at(t);const o=H.map((h,i)=>{const g=t>R.results[i].raw?after(R.v0[i],t-R.results[i].raw):null;return{i,d:g?R.length+g[0]:val('d',i),lane:val('lane',i),v:g?g[1]:val('v',i),hp:val('hp',i),front:R.front[i][R.pos[0]],done:t>=R.results[i].raw,...extra(i)}});
 o.sort((a,b)=>(b.done-a.done)||(a.done?R.results[a.i].order-R.results[b.i].order:b.d-a.d));return o}
const states=i=>R.spans.filter(s=>s[0]==i&&s[2]<=t&&t<=Math.max(s[3],s[2]+.6)).map(s=>s[1]);
const skills=i=>R.skills.filter(s=>s[0]==i&&!s[4]&&s[2]<=t&&t<=Math.max(s[3]??R.end,s[2]+2)).map(s=>s[1]);
