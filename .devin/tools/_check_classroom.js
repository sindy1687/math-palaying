const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9357', '--user-data-dir=' + path.join(__dirname, 'results', '_cprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9357/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const s of [
    `(async function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;save();try{document.getElementById('mbox').classList.add('hidden')}catch(e){}await loadMod('exam-formal');classroomSetup();return 'h2='+document.querySelector('#mbox h2').textContent+' | paste='+(!!document.getElementById('clPaste'))+' | clok='+(!!document.querySelector('.clok'))})()`,
    `(function(){const t=document.getElementById('clPaste');t.value='🏫 動物派對・班級雲端 加入資訊\\n班級雲端網址：https://script.google.com/macros/s/AKfycbxTESTURL123/exec\\n邀請碼：AB12CD34EF56\\n（每個邀請碼限一位學生使用）';t.oninput();return 'url='+document.getElementById('clUrl').value+' | code='+document.getElementById('clCode').value+' | status='+document.getElementById('clStatus').textContent.slice(0,20)})()`,
    // 老師端邀請卡：mock teacher token + invite 回傳
    `(function(){CLASSROOM.teacher='pw';CLASSROOM.teacherUrl='https://script.google.com/macros/s/AKfycbxTESTURL123/exec';CLASSROOM.teacherPlayer=PL.cur;CLASSROOM.store({url:CLASSROOM.teacherUrl});const _c=CLASSROOM.call;CLASSROOM.call=async a=>a==='teacher.invite'?{ok:true,code:'FF00EE11DD22'}:{ok:true,submissions:[]};classroomTeacher();document.getElementById('clInvite').click();return 'invite clicked'})()`,
    `(async function(){await new Promise(r=>setTimeout(r,600));const t=document.getElementById('clInvTxt');return 'shareTxt='+(t?t.value.split('\\n')[1]:'NONE')+' | code='+((document.querySelector('.clcode')||{}).textContent||'')})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})();
