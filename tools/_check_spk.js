const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const PORT = 9391;
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + path.join(__dirname, 'results', '_prof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  const out = await ev(`(async function(){
    var r={};
    try{ ST.name='測試'; ST.nameLocked=true; }catch(e){}
    if (typeof loadMod==='function') await loadMod('exam-formal'); else return 'no loadMod';
    r.speakText1 = fmSpeakText({text:'小華有 1又1/2 公斤的麵粉，每袋裝 1/4 公斤，可以裝幾袋？', type:'num'});
    r.speakText2 = fmSpeakText({text:'下面的圖形中，哪一個是三角形？', type:'choice', options:[{k:'A',t:'正方形'},{k:'B',t:'三角形'},{k:'C',t:'圓形'}]});
    r.speakText3 = fmSpeakText({text:'承上題，〔表格〕中的數字總和是多少？', type:'num'}, {items:[{no:'3',text:'表格：小明有 5 顆糖'},{no:'4',text:'承上題，〔表格〕中的數字總和是多少？'}]}, 1);
    try{ await fmSiteLoad(); }catch(e){ r.siteErr=e.message; }
    ST.name='測試'; ST.nameLocked=true;
    await fmOpen('list');
    var b = document.querySelector('[data-fmgo]');
    if(!b) { r.noExam=true; return JSON.stringify(r); }
    r.examId = b.dataset.fmgo;
    await fmIntro(b.dataset.fmgo);
    await new Promise(r2=>setTimeout(r2,300));
    var st=document.getElementById('fmStart'); if(!st){ r.noStart=true; return JSON.stringify(r); }
    st.click();
    await new Promise(r2=>setTimeout(r2,600));
    var spk=document.getElementById('fmSpeak');
    r.btnFound = !!spk;
    r.instructionsShown = !!document.querySelector('#fmStart');
    if(spk){
      window.__calls=[];
      try{ speechSynthesis.speak = function(u){ window.__calls.push(u.text); }; }catch(e){ r.spkOverride='FAIL '+e.message; }
      soundOn = true;
      spk.click();
      await new Promise(r2=>setTimeout(r2,300));
      r.btnTextWhile = spk.textContent;
      r.uttered = window.__calls[0] || null;
      spk.click();
      await new Promise(r2=>setTimeout(r2,200));
      r.btnTextAfter = document.getElementById('fmSpeak') ? document.getElementById('fmSpeak').textContent : 'gone';
      var nx=document.getElementById('fmNext'); if(nx){ nx.click(); await new Promise(r2=>setTimeout(r2,400)); var s2=document.getElementById('fmSpeak'); r.btnAfterNav = s2 ? s2.textContent : 'gone'; }
    }
    return JSON.stringify(r);
  })()`);
  console.log(out);
  ws.close(); p.kill(); process.exit(0);
})();
