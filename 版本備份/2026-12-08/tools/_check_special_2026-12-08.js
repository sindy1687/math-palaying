/* 特教生檢測卷 EBY3-3-1-01-SP 端到端驗證。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,900', '--remote-debugging-port=9378', '--user-data-dir=' + path.resolve('tools/results/_sp' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9378/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + ((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  console.log('== 載入考卷 ==');
  console.log(await ev(`(async function(){
    ST.avatar='fox';ST.name='t';ST.grade=3;ST.lbCode='X';ST.nameLocked=1;
    await loadMod('exam-formal');
    await fmSiteLoad();
    const e = await fmGet('exams','EBY3-3-1-01-SP');
    if (!e) return 'exam NOT FOUND';
    return 'exam='+e.id+' special='+!!e.special+' items='+e.items.length+' total='+fmTotal(e)+' status='+e.status;
  })()`));
  console.log('== 開始預覽並逐題掛工具 ==');
  console.log(await ev(`(async function(){
    await fmIntro('EBY3-3-1-01-SP', true);
    document.getElementById('fmStart').click();
    await new Promise(r=>setTimeout(r,400));
    return 'fm-sp='+!!document.querySelector('.fm-sp')+' say='+!!document.getElementById('fmSay')+' tool='+(document.querySelector('.fmsp-tool')||{}).className;
  })()`));
  const shots = { 3: 'q3_cn', 5: 'q5_place', 9: 'q9_bills', 11: 'q11_cmp', 13: 'q13_apples', 14: 'q14_pack', 15: 'q15_mixed', 16: 'q16_money', 17: 'q17_money' };
  for (const no of Object.keys(shots)) {
    const n = +no;
    const r = await ev(`(async function(){
      FM_PREVIEW.idx=${n - 1}; await fmRun(true); await new Promise(r=>setTimeout(r,350));
      const t=document.querySelector('.fmsp-tool');
      return 'q${n}: screen='+SCREEN+' say='+!!document.getElementById('fmSay')+' tool='+(t?t.className.replace('fmsp-tool ',''):'(none/money)')+' children='+(t?t.children.length:'-')+' money='+(document.querySelector('.fmmoney')?1:0)+' err='+(window.__lastErr||'-');
    })()`);
    console.log(r);
    const shot = await send('Page.captureScreenshot');
    if (shot.result && shot.result.data) fs.writeFileSync('tools/results/_sp_' + shots[no] + '.png', Buffer.from(shot.result.data, 'base64'));
  }
  console.log('== 判分：正確答案應得 100 ==');
  console.log(await ev(`(async function(){
    const e = await fmGet('exams','EBY3-3-1-01-SP');
    const moneySel = { sel: [0,1,2,3,7,8,9,10,15,16,17,18,19], cnt:{}, pen: [] };   // 3000+100+40+5=3145
    const moneyPlace = { sel: [], cnt: {1000:7,100:8,10:8,1:8}, pen: [] };           // 7888
    const ans = ['1307','6037','三千一百一十三','九千八百','5842','7','3','5','3200','9500','A','A','5300','6','2634',moneySel,moneyPlace];
    const g = fmGradeAll(e, ans, null, []);
    return 'score='+g.score+'/'+g.total+' pts='+JSON.stringify(g.pts);
  })()`));
  console.log('== 錯誤答案判零抽檢 ==');
  console.log(await ev(`(async function(){
    const e = await fmGet('exams','EBY3-3-1-01-SP');
    const bad = e.items.map(()=>null); bad[0]='9999';
    const g = fmGradeAll(e, bad, null, []);
    const wrongMoney = { sel:[0,1,2], cnt:{}, pen:[] }; bad[15]=wrongMoney;
    const g2 = fmGradeAll(e, bad, null, []);
    return 'blank+wrong1='+g.score+' wrongMoney='+g2.pts[15]+'/'+e.items[15].points;
  })()`));
  ws.close(); p.kill(); process.exit(0);
})();
