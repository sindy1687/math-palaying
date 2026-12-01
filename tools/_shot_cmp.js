const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port=9441','--window-size=1400,1700','--user-data-dir='+path.join(__dirname,'results','_sh'+Date.now()),'about:blank'],{stdio:'ignore'});
let tabs;for(let i=0;i<40;i++){try{tabs=await(await fetch('http://127.0.0.1:9441/json')).json();if(tabs.length)break}catch(e){}await sleep(250)}
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={};ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id]}};
const send=(m,pr={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method:m,params:pr}))});
await send('Page.enable');await send('Page.navigate',{url:'http://localhost:8765/tools/results/_cmp3.html'});await sleep(3000);
const shot=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync(path.join(__dirname,'results','_octo.png'),Buffer.from(shot.result.data,'base64'));
ws.close();p.kill();console.log('done')})();
