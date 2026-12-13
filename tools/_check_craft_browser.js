/* 工坊／廚房分類、搜尋、分頁與配方詳細流程檢查
   用法：先開 node _srv.js，再執行 node tools/_check_craft_browser.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9487;
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const profile = path.resolve(__dirname, 'results', '_cb' + Date.now());
  const chrome = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=1280,1000', '--user-data-dir=' + profile, 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tab;
  for (let i = 0; i < 50; i++) {
    try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page' && t.url.includes('index.html')); if (tab) break; } catch (e) {}
    await sleep(300);
  }
  if (!tab) throw new Error('Chrome page did not start');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(resolve => { ws.onopen = resolve; });
  let id = 0; const pending = {};
  ws.onmessage = event => { const data = JSON.parse(event.data); if (pending[data.id]) { pending[data.id](data); delete pending[data.id]; } };
  const send = (method, params = {}) => new Promise(resolve => { const n = ++id; pending[n] = resolve; ws.send(JSON.stringify({ id: n, method, params })); });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.result.exceptionDetails) throw new Error(result.result.exceptionDetails.exception?.description || result.result.exceptionDetails.text);
    return result.result.result.value;
  };
  await send('Page.enable');
  await sleep(4500);
  const output = await evaluate(`(() => {
    const out = [], ok = (name, value) => { out.push([name, !!value]); };
    const check = () => {
      ST.avatar = 'kid'; ST.items = {}; ST.clothes = { hat_sun: 1 };
      const F = farmData('farm'); F.lv = 3; F.deco = {}; F.barn = { sunflower: 1 };
      goWorkshop();
      ok('workshopFixedPage', document.querySelectorAll('[data-wsitem]').length === 8);
      ok('workshopHasPagination', document.querySelector('#wsNext') && WS_BROWSER.cat === 'all' && wsRows().length > 8);
      ok('workshopOwnedFirst', document.querySelector('[data-wsitem]').dataset.wsitem === 'wear:hat_sun');
      document.querySelector('[data-wscat="hat"]').click();
      ok('workshopCategory', WS_BROWSER.cat === 'hat' && [...document.querySelectorAll('[data-wsitem]')].every(b => b.dataset.wsitem.startsWith('wear:')));
      document.querySelector('[data-wscat="all"]').click();
      const search = document.querySelector('#wsSearch'); search.value = '粉紅'; search.dispatchEvent(new Event('input'));
      ok('workshopSearch', document.querySelectorAll('[data-wsitem]').length === 3);
      const noMatch = document.querySelector('#wsSearch'); noMatch.value = '沒有這項'; noMatch.dispatchEvent(new Event('input'));
      ok('workshopEmptySearch', document.body.innerText.includes('沒有符合的物品'));
      document.querySelector('#wsSearch').value = ''; document.querySelector('#wsSearch').dispatchEvent(new Event('input'));
      document.querySelector('[data-wscat="top"]').click();
      document.querySelector('[data-wsitem]').click();
      ok('workshopDetail', !!document.querySelector('.rcdetail .rcbook'));
      document.querySelector('#wsBackToGrid').click();
      document.querySelector('[data-wscat="dye"]').click();
      document.querySelector('[data-wsitem="dye:dye_yellow"]').click();
      document.querySelector('[data-dye="dye_yellow"]').click();
      ok('workshopCraftAction', ST.items.dye_yellow === 1 && WS_BROWSER.selected === 'dye:dye_yellow' && !!document.querySelector('.rcdetail'));
      closeModal(); goWorkshop();
      ok('workshopRemembersCategory', WS_BROWSER.cat === 'dye');

      ST.kitchen = { lv: 1, xp: 0, stoves: [null], dishes: {}, stall: [] };
      F.barn.spinach = 2; F.barn.cabbage = 1; ranchData().goods.milk = 1;
      recipePick(0);
      ok('kitchenFixedPage', document.querySelectorAll('[data-recipe]').length === 8);
      ok('kitchenHasPagination', !!document.querySelector('#recipeNext'));
      const firstPage = [...document.querySelectorAll('[data-recipe]')];
      ok('kitchenUnlockedSort', firstPage.slice(0, 4).every(b => b.dataset.locked === '0') && firstPage.slice(4).every(b => b.dataset.locked === '1'));
      ok('kitchenNewAndPrice', !!document.querySelector('[data-recipe="soup"] .rcitem-new') && document.querySelector('[data-recipe="soup"]').innerText.includes('Lv.1') && document.querySelector('[data-recipe="soup"]').innerText.includes('🍃'));
      document.querySelector('[data-recipecat="dessert"]').click();
      ok('kitchenCategory', RECIPE_BROWSER.cat === 'dessert' && document.querySelectorAll('[data-recipe]').length === 4);
      ok('lockedCardMask', document.querySelector('[data-recipe="pudding"] b').textContent === '？？？' && document.querySelector('[data-recipe="pudding"] small').textContent.includes('Lv.3 解鎖'));
      document.querySelector('#recipeSearch').value = '布丁'; document.querySelector('#recipeSearch').dispatchEvent(new Event('input'));
      ok('kitchenSearch', document.querySelectorAll('[data-recipe]').length === 2);
      document.querySelector('[data-recipe="pudding"]').click();
      ok('lockedRecipeBlocked', !RECIPE_BROWSER.selected && !document.querySelector('.rcdetail') && document.querySelector('#toast').innerText.includes('尚未達到等級'));
      document.querySelector('#recipeSearch').value = ''; document.querySelector('#recipeSearch').dispatchEvent(new Event('input'));
      closeModal(); recipePick(0);
      ok('kitchenRemembersCategory', RECIPE_BROWSER.cat === 'dessert');
      document.querySelector('[data-recipecat="all"]').click();
      document.querySelector('[data-recipe="soup"]').click();
      ok('unlockedRecipeDetails', !!document.querySelector('.rcdetail [data-cook]'));
      document.querySelector('[data-cook="soup"]').click();
      ok('kitchenCookAction', kitchenData().stoves[0].d === 'soup' && F.barn.spinach === 0 && ranchData().goods.milk === 0);
      kitchenData().stoves[0].t0 = Date.now() - RECIPES.soup.min * 60e3 - 1000;
      cookStove(0);
      recipePick(0);
      ok('madeCountRemovesNew', kitchenData().made.soup === 1 && !document.querySelector('[data-recipe="soup"] .rcitem-new'));
      return out;
    };
    return check();
  })()`);
  output.forEach(([name, passed]) => console.log((passed ? 'ok   ' : 'FAIL ') + name));
  if (process.argv.includes('--shot')) {
    await evaluate("(()=>{const b=document.getElementById('bootLoader');if(b)b.style.display='none';WS_BROWSER.cat='all';WS_BROWSER.page=0;WS_BROWSER.query='';WS_BROWSER.selected=null;goWorkshop()})()");
    await sleep(500);
    const workshopShot = await send('Page.captureScreenshot', { format: 'png' });
    require('fs').writeFileSync(path.join(__dirname, 'results', 'workshop-items.png'), Buffer.from(workshopShot.result.data, 'base64'));
    await evaluate("ST.kitchen={lv:1,xp:0,stoves:[null],dishes:{},stall:[]};RECIPE_BROWSER.cat='all';RECIPE_BROWSER.query='';RECIPE_BROWSER.selected=null;recipePick(0)");
    await sleep(500);
    const kitchenShot = await send('Page.captureScreenshot', { format: 'png' });
    require('fs').writeFileSync(path.join(__dirname, 'results', 'kitchen-items.png'), Buffer.from(kitchenShot.result.data, 'base64'));
  }
  ws.close(); chrome.kill();
  if (output.some(([, passed]) => !passed)) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
