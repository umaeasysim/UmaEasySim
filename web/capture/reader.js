// ── 캡처 읽기: 페이지 쪽. 글자 읽기 묶음(capture_ocr.js)은 처음 쓸 때만 불러오고, Worker 몇 개로 나눠 읽는다 ──
const CAP=(()=>{let W=null,wait=new Map(),seq=0;
 const script=()=>window.UMA_OCR?Promise.resolve():new Promise((ok,no)=>{const s=el('script',{src:'capture_ocr.js'});s.onload=ok;s.onerror=()=>{s.remove();no(Error('글자 읽기 파일(capture_ocr.js)을 찾지 못했습니다. race_simulator.html 과 같은 폴더에 있어야 합니다.'))};document.head.append(s)});
 // 게임 자료는 시뮬레이터의 것(D)을 쓴다. 각질 제한은 도감용 조건 글에서 뽑는다
 function db(){const back=Object.fromEntries(Object.entries(D.inh).map(([k,v])=>[v,k])),inh={...D.inh};for(const i in D.skills)if(/^1\d{5}$/.test(i)&&D.skills[i][3]>=3&&D.skills[i][3]<=5&&!inh[i]&&D.skills['9'+i.slice(1)])inh[i]=+('9'+i.slice(1));
  const run={};for(const i in D.sk2){const s=new Set();for(const g of D.sk2[D.sk2[i][3].length?i:back[i]]?.[3]||[])for(const m of `${g[2]}@${g[3]}`.matchAll(/running_style==(\d)/g))s.add(+m[1]);if(s.size)run[i]=[...s].sort()}
  return{skills:Object.fromEntries(Object.entries(D.skills).map(([i,v])=>[i,[v[0],v[3],v[4]]])),cards:D.cards.map(c=>c.slice(0,6)),inh,run}}
 const call=(w,op,a,move=[])=>new Promise((ok,no)=>{const id=++seq;wait.set(id,[ok,no,w]);w.postMessage({id,op,a},move)});
 function stop(){W?.then?.(L=>L.forEach(w=>w.terminate()),()=>{});W=null;for(const[,no]of wait.values())no(Error('멈춤'));wait.clear()}
 function boot(){return W??=(async()=>{await script();const U=window.UMA_OCR,T=async k=>new TextDecoder().decode(await gun(U[k])),[ort,mjs,wasm,det,rec,chars,shapes]=await Promise.all([T('ort'),T('mjs'),gun(U.wasm),gun(U.det),gun(U.rec),T('chars'),gun(U.shapes)]);
   const src=URL.createObjectURL(new Blob([ort,'\n',D.capWorker],{type:'text/javascript'})),n=clamp(Math.floor((navigator.hardwareConcurrency||4)/2),1,4),a={db:db(),shapes,chars:JSON.parse(chars),mjs,wasm,det,rec},L=[];
   for(let i=0;i<n;i++){const w=new Worker(src);w.onmessage=e=>{const p=wait.get(e.data.id);if(!p)return;wait.delete(e.data.id);e.data.err?p[1](Error(e.data.err)):p[0](e.data.r)};w.onerror=e=>{for(const[k,p]of wait)if(p[2]==w){wait.delete(k);p[1](Error(e.message||'글자 읽기가 중간에 멈췄습니다'))}};L.push(w)}
   try{await Promise.all(L.map(w=>call(w,'init',a)))}catch(e){L.forEach(w=>w.terminate());throw e}return L})().catch(e=>{W=null;throw e})}
 async function pixels(file){const b=await createImageBitmap(file,{colorSpaceConversion:'none'}),c=document.createElement('canvas');c.width=b.width;c.height=b.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);b.close();return{canvas:c,w:c.width,h:c.height,px:x.getImageData(0,0,c.width,c.height).data}}
 const six=(L,key)=>{const o=L.map((l,i)=>[l[key].w/l[key].h,i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(v=>v[1]),out=[];for(let i=0;i<o.length;i+=6)out.push(o.slice(i,i+6));return out};
 // 한 번 읽은 장은 p.boxes 에 남겨 다시 읽지 않는다
 // pages: pixels() 결과들(같은 출주자, 넣은 순서) → 읽은 결과. tick(끝낸 양 0~1)
 async function read(pages,tick=()=>{}){const L=await boot(),free=[...L],q=[];let done=0,all=pages.length*8;
  const pump=()=>{while(free.length&&q.length){const w=free.pop(),[op,a,mv,ok,no]=q.shift();call(w,op,a,mv).then(ok,no).finally(()=>{free.push(w);pump()})}},job=(op,a,mv)=>new Promise((ok,no)=>{q.push([op,a,mv,ok,no]);pump()}),step=()=>tick(Math.min(1,++done/all));
  const lines=async(B,key,idx)=>{const S=idx.map(i=>B[i]),G=six(S,key);all+=G.length;await Promise.all(G.map(async g=>{const R=await job('read',g.map(i=>S[i][key]));g.forEach((i,k)=>S[i][key+'T']=R[k]);step()}))};
  const boxes=await Promise.all(pages.map(async p=>{if(p.boxes){all-=8;return p.boxes}const px=p.px.slice(),B=await job('find',{w:p.w,h:p.h,px},[px.buffer]);all-=8;done++;await lines(B,'line',B.map((_,i)=>i));let K=B.filter(b=>b.lineT[0].trim());await lines(K,'again',K.flatMap((b,i)=>b.lineT[1]<.98?[i]:[]));
   return p.boxes=K.map(b=>({b:b.box,t:b.againT&&b.againT[1]>=.5&&b.againT[0]&&b.againT[0]!=b.lineT[0]?[b.lineT[0],b.againT[0]]:[b.lineT[0]],s:b.lineT[1]}))}));
  const r=await job('match',pages.map((p,i)=>({w:p.w,h:p.h,px:p.px,boxes:boxes[i]})));tick(1);r.boxes=boxes;return r}
 return{boot,read,pixels,stop}})();
