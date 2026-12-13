const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9463;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async()=>{
  const p = spawn(CH, ['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--user-data-dir='+path.join(__dirname,'results','_bb'+Date.now()),'http://localhost:8765/tools/_alpha_bbox.html'], {stdio:'ignore'});
  let tab=null;
  for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes('_alpha_bbox')));if(tab)break}catch(e){}await sleep(400)}
  const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
  ws.onmessage=e=>{const d=JSON.parse(e.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};
  await new Promise(r=>ws.onopen=r);
  const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
  for(let i=0;i<60;i++){const t=(await send('Runtime.evaluate',{expression:'document.title',returnByValue:true})).result.result.value;if(t&&t.startsWith('DONE'))break;await sleep(500)}
  const t=(await send('Runtime.evaluate',{expression:'document.title',returnByValue:true})).result.result.value;
  const arr=JSON.parse(t.slice(4));
  arr.forEach(r=>console.log(String(r.fw+"|"+r.fh).padStart(7)+'% '+r.f));
  p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
