const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9469;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const target=process.argv[2]||'sheep';
const p=spawn(CH,['--headless=new','--disable-gpu','--remote-debugging-port='+PORT,'--window-size=300,300','--user-data-dir='+path.join(__dirname,'results','_an'+Date.now()),`http://localhost:8765/assets/anim/${target}.webp`],{stdio:'ignore'});
let tab=null;
for(let i=0;i<50;i++){try{tab=await(await fetch(`http://localhost:${PORT}/json`)).json().then(l=>l.find(t=>t.type==='page'&&t.url.includes(target)));if(tab)break}catch(e){}await sleep(300)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
ws.onmessage=e=>{const d=JSON.parse(e.data);if(P[d.id]){P[d.id](d);delete P[d.id]}};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
await send('Page.enable');
await sleep(1400); // 前幾幀
const s1=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/anim_'+target+'_a.png',Buffer.from(s1.result.data,'base64'));
await sleep(900); // 第4幀附近
const s2=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('tools/results/anim_'+target+'_b.png',Buffer.from(s2.result.data,'base64'));
console.log('ok');p.kill();process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
