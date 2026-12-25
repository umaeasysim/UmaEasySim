// 공통 상태: 편성(L)과 되돌리기. 저장은 store 를 거친다
let L={course:{id:10606,season:1,weather:1,ground:1,time:2},runners:[],anniv5:false},cur=0,EV,master,wasm,loaded=new Set;
let undo=null;function keepUndo(){undo=JSON.stringify(L)}
