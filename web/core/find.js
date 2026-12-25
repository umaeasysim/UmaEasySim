// 이름 찾기 공용 함수: 글자, 초성, 섞어 쓰기, 덜 친 글자. 검색칸은 모두 이것을 쓴다
// 예: 'ㅅㅌㅇㄹㅂ' '스틸ㅇㄹㅂ' '스티' '슽'(치는 중) → 스틸 인 러브. 띄어쓰기와 기호는 무시한다
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JONG=['',...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
// 겹받침 글자. 한글 입력기는 'ㄹㅂ'을 이어 치면 'ㄼ' 한 글자로 만든다
const JPAIR={ㄳ:'ㄱㅅ',ㄵ:'ㄴㅈ',ㄶ:'ㄴㅎ',ㄺ:'ㄹㄱ',ㄻ:'ㄹㅁ',ㄼ:'ㄹㅂ',ㄽ:'ㄹㅅ',ㄾ:'ㄹㅌ',ㄿ:'ㄹㅍ',ㅀ:'ㄹㅎ',ㅄ:'ㅂㅅ'},JUNG2={8:[9,10,11],13:[14,15,16],18:[19]};   // ㅗ→ㅘㅙㅚ, ㅜ→ㅝㅞㅟ, ㅡ→ㅢ
const kSyl=c=>{const k=c.charCodeAt(0)-44032;return k>=0&&k<11172?[k/588|0,(k%588)/28|0,k%28]:null},kBare=s=>s.replace(/[^\p{L}\p{N}]/gu,'');
// 이름마다 한 번만 만들어 둔다: [기호 뺀 이름, 글자별 {c, s: 초·중·종성}]
const kMemo=new Map;function kName(t){let m=kMemo.get(t);if(!m){const n=norm(t.normalize('NFC'));m=[n,[...kBare(n)].map(c=>({c,s:kSyl(c)}))];kMemo.set(t,m)}return m}
let kLast=['',[]];const kQuery=q=>{if(kLast[0]!=q)kLast=[q,[...kBare(q.normalize('NFC'))].flatMap(c=>JPAIR[c]?[...JPAIR[c]]:[c])];return kLast[1]};
// 글자 하나가 맞나. 마지막 글자는 치는 중일 수 있어 받침이 없거나 다음 글자의 초성이 받침 자리에 붙은 것도 맞는 것으로 본다
function kFit(a,q,next,last){if(!a)return false;if(a.c==q)return true;if(!a.s)return false;const i=CHO.indexOf(q);if(i>=0)return a.s[0]==i;if(!last)return false;const s=kSyl(q);if(!s||s[0]!=a.s[0])return false;const v=s[1]==a.s[1];if(!s[2])return v||!!JUNG2[s[1]]?.includes(a.s[1]);if(!v)return false;
 const j=JONG[s[2]],p=JPAIR[j];if(JPAIR[JONG[a.s[2]]]?.[0]==j)return true;return a.s[2]==(p?JONG.indexOf(p[0]):0)&&!!next?.s&&CHO[next.s[0]]==(p?p[1]:j)}
// 이름 t 가 검색어 q(norm 한 것)에 맞나: 2 글자 그대로, 1.5 초성·덜 친 글자가 이름 처음부터, 1 중간부터, 0 아님
function kMatch(t,q){if(!q)return 2;const[n,a]=kName(t);if(n.includes(q))return 2;const Q=kQuery(q),m=Q.length;if(!m)return 0;for(let i=0;i+m<=a.length;i++){let k=0;while(k<m&&kFit(a[i+k],Q[k],a[i+k+1],k==m-1))k++;if(k==m)return i?1:1.5}return 0}
// 목록에서 찾기. 글자 그대로 맞는 것이 먼저 오게 해서, 60개만 보이는 목록에서 예전에 나오던 것이 밀려나지 않는다
const kFind=(list,text,q)=>{if(!q)return[...list];const A=[],B=[],C=[];for(const x of list){const r=kMatch(text(x),q);if(r)(r==2?A:r>1?B:C).push(x)}return[...A,...B,...C]};
