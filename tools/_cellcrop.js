// 從原圖指定像素區塊切出一塊，再餵給 _linecut（避免切到鄰格殘影）
// node tools/_cellcrop.js <src> <x> <y> <w> <h> <outpng>
const{spawn}=require('child_process');const path=require('path'),fs=require('fs');
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PORT=9481;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const[,,src,x,y,w,h,out]=process.argv;
const p=spawn(CH,['--headless=new','--remote-debugging-port='+PORT,'--user-data-dir='+path.join(__dirname,'results','_im'+Date.now()),'about:blank'],{stdio:'ignore'});
let tab=null;
for(let i=0;i<80;i++){try{const l=await(await fetch(`http://localhost:${PORT}/json`)).json();tab=l.find(t=>t.type==='page');if(tab&&tab.webSocketDebuggerUrl)break;tab=null}catch(e){}await sleep(400)}
const ws=new WebSocket(tab.webSocketDebuggerUrl);let id=0;const P={};
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&P[d.id]){P[d.id](d);delete P[d.id]}};
await new Promise(r=>ws.onopen=r);
const send=(m,pr)=>{const i=++id;ws.send(JSON.stringify({id:i,method:m,params:pr}));return new Promise(r=>P[i]=r)};
const b64=fs.readFileSync(src).toString('base64');
const mime=/\.png$/i.test(src)?'image/png':'image/jpeg';
const r=await send('Runtime.evaluate',{expression:
`(async()=>{const im=new Image();im.src="data:${mime};base64,${b64}";await im.decode();`+
`const c=document.createElement("canvas");c.width=${w};c.height=${h};const x=c.getContext("2d");`+
`x.drawImage(im,${x},${y},${w},${h},0,0,${w},${h});return c.toDataURL("image/png")})()`,awaitPromise:true,returnByValue:true});
fs.writeFileSync(out,Buffer.from(r.result.result.value.split(',')[1],'base64'));
console.log('ok',out);p.kill();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
