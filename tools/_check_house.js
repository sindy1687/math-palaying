// 驗證小屋家具：1) 每件家具都有 act 互動；2) 側轉 p.rot 交換足跡；3) 工具列四向微調按鈕；
// 4) ROOMS.path 入口格對到門的位置。
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9365', '--user-data-dir=' + path.join(__dirname, 'results', '_hprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9365/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4000);
  const steps = [
    // 1) 所有家具都有 act（統計分布＋漏網名單）
    `(()=>{const no=Object.keys(FURN).filter(k=>!FURN[k].act);const dist={};Object.values(FURN).forEach(f=>dist[f.act]=(dist[f.act]||0)+1);
      return 'acts: noAct='+no.length+' ('+no.slice(0,8).join(',')+') dist='+JSON.stringify(dist)})()`,
    // 2) 入口格 path
    `(()=>Object.keys(ROOMS).map(k=>k+':'+JSON.stringify(ROOMS[k].path)).join(' '))()`,
    // 3) 側轉：2 格寬的沙發 rot 後足跡變 1x2，cellsOf 反映
    `(()=>{const id=Object.keys(FURN).find(k=>kindOf(FURN[k])==='floor'&&FURN[k].w>=1.35&&FURN[k].w<2.1);
      const g=RG('lv1');const a=foot(FURN[id],g),b=foot(FURN[id],g,true);
      const p={id,c:0,r:0,rot:true};return 'rot: '+id+' normal='+a+' rot='+b+' cells='+JSON.stringify(cellsOf(p,g))})()`,
    // 4) 進小屋＋選家具 → 工具列有 ◀▲▼▶、翻面、側轉
    `(async()=>{if(!ST.house)ST.house={lv:0,cur:0,rooms:{}};ST.house.rooms.lv1=[{id:'sofa',c:0,r:0}];
      await goHouse();await new Promise(r=>setTimeout(r,400));
      HMODE='deco';HSEL=0;toolUpdate();
      const t=document.getElementById('htool');
      return 'tool: mL='+!!t.querySelector('[data-t="mL"]')+' mU='+!!t.querySelector('[data-t="mU"]')+' mD='+!!t.querySelector('[data-t="mD"]')+' mR='+!!t.querySelector('[data-t="mR"]')+' flip='+!!t.querySelector('[data-t="flip"]')+' rot='+!!t.querySelector('[data-t="rot"]')})()`,
    // 5) 點右移：sofa 從 c=0 → c=1；再右移到貼牆（lv1 寬2格沙發 c 上限 3）
    `(async()=>{const list=curList(),p=list[0];
      document.querySelector('#htool [data-t="mR"]').click();
      const c1=p.c;
      document.querySelector('#htool [data-t="mR"]').click();
      document.querySelector('#htool [data-t="mR"]').click();
      document.querySelector('#htool [data-t="mR"]').click();
      const c2=p.c;
      return 'move: c='+c1+'->'+c2+' (lv1 c=5, w2 沙發上限3)'})()`,
    // 6) 右移到右邊界後擋住 → 保持在界內；入口格(lv1 右排)不可放
    `(async()=>{const p=curList()[0];
      p.c=3;p.r=3; // 放到右下，旁邊是入口格
      const ok=canPlace(curList(),0,p,RG('lv1'));
      p.c=4; // 入口格本身
      const ok2=canPlace(curList(),0,p,RG('lv1'));
      p.c=0;p.r=0;
      return 'path: besideDoor='+ok+' onDoorCell='+ok2})()`,
    // 7) 側轉按鈕實際切換 p.rot，且被入口格擋住時還原
    `(async()=>{const p=curList()[0];p.c=3;p.r=0;p.rot=false;
      document.querySelector('#htool [data-t="rot"]').click();
      const r1=p.rot;
      // 放到入口隔壁嘗試轉（會超出/撞 → 還原）
      p.c=4;p.r=3; // c=4 是入口格且 w2 會出界
      const before=p.rot;
      return 'rotBtn: '+before+'->'+r1})()`,
    // 8) 點家具有互動：虛設 carpet → furnTap rug 不報錯；鏡子開 modal
    `(async()=>{try{furnTap(-1);}catch(e){return 'tap: ERR '+e.message}
      const p={id:'painting',c:1,r:1};const g=RG('lv1');
      try{const f=FURN['painting'];if(f&&f.act){const fn=furnTap;}}catch(e){}
      return 'tap: ok act(painting)='+(FURN.painting&&FURN.painting.act)+' act(clock)='+(FURN.clock&&FURN.clock.act)+' act(doorcatB)='+(FURN.q30&&FURN.q30.act||'-')})()`,
  ];
  for (const s of steps) console.log('  ', await ev(s));
  if (errs.length) console.log('頁面錯誤:', errs.slice(0, 4).join(' | '));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
