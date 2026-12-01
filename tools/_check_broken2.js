// 跑遊戲，枚舉所有動態產生的圖片路徑 + 檢查頁面上每張 img 是否破圖
const{execSync,spawn}=require('child_process');const http=require('http');
const CDP=9333;
const jget=u=>new Promise((res,rej)=>http.get(u,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const tabs=await jget('http://localhost:'+CDP+'/json/list').catch(()=>null);
  if(!tabs){console.log('需要 Chrome --remote-debugging-port=9333 開著');process.exit(1)}
  const tab=tabs.find(t=>t.url.includes('localhost:8765'))||tabs[0];
  const WebSocket=require('ws');const ws=new WebSocket(tab.webSocketDebuggerUrl,{perMessageDeflate:false});
  let id=0;const pend={};
  const send=(m,p={})=>new Promise((res,rej)=>{const i=++id;pend[i]={res,rej};ws.send(JSON.stringify({id:i,method:m,params:p}))});
  ws.on('message',d=>{const m=JSON.parse(d);if(m.id&&pend[m.id]){m.error?pend[m.id].rej(new Error(m.error.message)):pend[m.id].res(m.result);delete pend[m.id]}});
  await new Promise(r=>ws.on('open',r));
  const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.result?r.result.value:undefined};
  await send('Page.enable');
  if(!tab.url.includes('localhost:8765')){await send('Page.navigate',{url:'http://localhost:8765/index.html'});await sleep(3000)}
  // 收集所有會用到的路徑
  const paths=await ev(`(()=>{const P=new Set();
    // 已定義的資料表
    try{if(typeof MBI!=='undefined')for(const k in MBI)P.add('assets/mb/'+MBI[k].img+'.webp')}catch(e){}
    try{if(typeof XQ_NPCS!=='undefined')for(const k in XQ_NPCS)P.add('assets/mb/'+XQ_NPCS[k].img+'.webp')}catch(e){}
    try{if(typeof XQ_MAPS!=='undefined')for(const k in XQ_MAPS)P.add('assets/mb/xq_map_'+k+'.webp')}catch(e){}
    try{if(typeof XQ_ANIM!=='undefined'||typeof XQ_AN!=='undefined'){const A=(typeof XQ_AN!=='undefined')?XQ_AN:XQ_ANIM;for(const k in A)for(let i=1;i<=4;i++)P.add('assets/mb/xqan_'+k+'_0'+i+'.webp')}catch(e){}
    try{if(typeof CROPS!=='undefined')for(const k in CROPS){for(let s=1;s<=5;s++)P.add('assets/crop-'+k+'-'+s+'.webp');P.add('assets/crop-'+k+'-ripe.webp');P.add('assets/items/seed_'+k+'.webp')}}catch(e){}
    try{if(typeof FURN!=='undefined')for(const k in FURN){const f=FURN[k];if(f.img)P.add('assets/'+f.img+(/\.(webp|png|jpg)$/i.test(f.img)?'':'.webp'))}catch(e){}
    try{if(typeof BAGIC!=='undefined')for(const k in BAGIC)P.add('assets/items/'+BAGIC[k]+(/\.(webp|png)$/i.test(BAGIC[k])?'':'.webp'))}catch(e){}
    try{if(typeof MB_SCENES!=='undefined')for(const k in MB_SCENES)P.add('assets/mb/mb_'+(k==='market'?'market':'ball')+'.webp')}catch(e){}
    try{for(const k of['a','b'])P.add('assets/gacham-'+k+'.webp')}catch(e){}
    try{if(typeof OT_EGG!=='undefined')OT_EGG.forEach(k=>P.add('assets/eggc-'+k+'.webp'))}catch(e){}
    try{for(let g=3;g<=6;g++)P.add('assets/grade-wide-'+g+'.webp')}catch(e){}
    // 徽章條
    try{if(typeof BADGES!=='undefined')BADGES.forEach(b=>{if(b.img){P.add('assets/'+b.img+'.webp');P.add('assets/'+b.img+'-1.webp')}})}catch(e){}
    // 首頁地圖裝飾
    try{if(typeof nmDecoArt==='function')for(let i=0;i<30;i++){const a=nmDecoArt(i,{});if(a)P.add('assets/'+a+'.webp')}}catch(e){}
    return[...P]})()`);
  // 各檔案是否 200
  const check=await ev(`Promise.all(${JSON.stringify(paths)}.map(p=>fetch(p,{method:'HEAD'}).then(r=>p+':'+r.status).catch(()=>p+':ERR')))`);
  const bad=check.filter(c=>!c.endsWith(':200'));
  console.log('動態路徑檢查:',paths.length,'個, 問題:',bad.length);
  bad.forEach(b=>console.log(' ',b));
  // 頁面上實際 img 破圖
  const imgs=await ev(`[...document.images].map(i=>({src:i.src.split('/').slice(-2).join('/'),ok:i.complete&&i.naturalWidth>0})).filter(i=>!i.ok)`);
  console.log('目前 DOM 破圖:',imgs.length);imgs.forEach(i=>console.log(' ',i.src));
  ws.close();
})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
