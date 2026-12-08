/* 驗證新品家具：NEW 分頁件數、圖檔載入、到期機制。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,1600', '--remote-debugging-port=9382', '--user-data-dir=' + path.resolve('tools/results/_sn' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9382/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => (await send('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true })).result.result.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(7000);
  const r = await ev(`(() => {
    const news = Object.keys(FURN).filter(k => FURN[k].price > 0 && furnIsNew(FURN[k]));
    const mine = news.filter(k => FURN[k].draw && FURN[k].draw().includes('assets/furn/'));
    return { newTotal: news.length, mine: mine.length, newsIds: news,
      newEnd: new Date(FURN_NEW_END).toISOString(), daysLeft: Math.round((FURN_NEW_END - Date.now()) / 864e5) };
  })()`);
  console.log(JSON.stringify(r, null, 1));
  // 開商店新品頁數卡片卡片＋驗圖
  await ev(`ST.leaves = 99999; openShop('NEW'); true`);
  await sleep(1200);
  const shop = await ev(`(() => {
    const cards = [...document.querySelectorAll('.shop-catalog .si')];
    const imgs = [...document.querySelectorAll('.shop-catalog image')];
    const bad = [];
    for (const im of imgs) {
      const href = im.getAttribute('href'); if (!href) continue;
      const probe = new Image(); probe.src = href;
      if (probe.complete && !probe.naturalWidth) bad.push(href);
    }
    return { cards: cards.length, imgs: imgs.length, names: cards.slice(0,6).map(c => c.querySelector('b').textContent) };
  })()`);
  console.log(JSON.stringify(shop, null, 1));
  // 實際載入測試（fetch HEAD 全部新品圖）
  const loads = await ev(`(async () => {
    const hrefs = new Set(); document.querySelectorAll('.shop-catalog image').forEach(im => hrefs.add(im.getAttribute('href')));
    const res = await Promise.all([...hrefs].map(async h => { try { const r = await fetch(h, {method:'HEAD'}); return h + ':' + r.status; } catch(e) { return h + ':ERR'; } }));
    return res.filter(x => !x.endsWith(':200'));
  })()`);
  console.log('bad images:', JSON.stringify(loads));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  require('fs').writeFileSync('tools/results/_shop_new.png', Buffer.from(shot.result.data, 'base64'));
  console.log('--done--'); ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });
