// GIF → 透明背景動畫 webp：頁面內純 JS 解 GIF（LZW＋合成）、角落色鍵去背、裁切內容邊界、_animwebp 重組
// 用法: node tools/_gif2webp.js <in.gif> <out.webp> [tol]
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9490 + Math.floor(Math.random() * 40);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const [gif, out, tol0] = process.argv.slice(2); const TOL = +(tol0 || 55);
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=800,600', '--user-data-dir=' + path.join(__dirname, 'results', '_g2w' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tab = null;
  for (let i = 0; i < 50; i++) { try { tab = await (await fetch(`http://localhost:${PORT}/json`)).json().then(l => l.find(t => t.type === 'page')); if (tab) break } catch (e) { } await sleep(300) }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); let id = 0; const P = {};
  ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id] } };
  await new Promise(r => ws.onopen = r);
  const send = (m, pr) => { const i = ++id; ws.send(JSON.stringify({ id: i, method: m, params: pr })); return new Promise(r => P[i] = r) };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(1500);
  const ev = x => send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }).then(r => { if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text)); return r.result.result.value });

  const meta = await ev(`(async()=>{
    function lzw(minCode,data){const clear=1<<minCode,eoi=clear+1;let dict=[],next,codeSize,prev=null;const out=[];
      const reset=()=>{dict=[];for(let i=0;i<clear;i++)dict[i]=[i];next=eoi+1;codeSize=minCode+1};reset();
      let bit=0;const rc=()=>{let v=0;for(let i=0;i<codeSize;i++){const b=data[bit>>3]||0;v|=((b>>(bit&7))&1)<<i;bit++}return v};
      while(bit/8<data.length+2){const c=rc();if(c===clear){reset();prev=null;continue}if(c===eoi)break;
        let e;if(c<next&&dict[c])e=dict[c];else if(c===next&&prev)e=prev.concat(prev[0]);else break;
        out.push(...e);if(prev)dict[next++]=prev.concat(e[0]);if(next===(1<<codeSize)&&codeSize<12)codeSize++;prev=e}
      return out}
    const u8=new Uint8Array(await(await fetch('/${gif}')).arrayBuffer());let p=0;
    const s6=String.fromCharCode(...u8.slice(0,6));if(!/^GIF/.test(s6))throw new Error('not gif');
    p=6;const W=u8[p]|u8[p+1]<<8,H=u8[p+2]|u8[p+3]<<8,pk=u8[p+4];p+=7;
    const pal=pk&0x80?(p+=3*(2<<(pk&7)),u8.slice(p-3*(2<<(pk&7)),p)):null;
    const canvas=new Uint8ClampedArray(W*H*4);const frames=[];let gce={disp:0,delay:0,tIdx:-1};
    while(p<u8.length){const t=u8[p++];
      if(t===0x3B)break;
      if(t===0x21){const lb=u8[p++];
        if(lb===0xF9){const bs=u8[p++];const pk2=u8[p++];const dl=u8[p]|u8[p+1]<<8;p+=2;const ti=u8[p++];p++;
          gce={disp:(pk2>>2)&7,delay:dl*10,tIdx:(pk2&1)?ti:-1};continue}
        while(u8[p])p+=u8[p]+1;p++;continue}
      if(t===0x2C){
        const x0=u8[p]|u8[p+1]<<8,y0=u8[p+2]|u8[p+3]<<8,w=u8[p+4]|u8[p+5]<<8,h=u8[p+6]|u8[p+7]<<8,ip=u8[p+8];p+=9;
        let lp=null;if(ip&0x80){lp=u8.slice(p,p+3*(2<<(ip&7)));p+=3*(2<<(ip&7))}
        const min=u8[p++];const chunks=[];let tot=0;
        while(u8[p]){const n=u8[p];chunks.push(u8.slice(p+1,p+1+n));tot+=n;p+=n+1}p++;
        const dat=new Uint8Array(tot);let q=0;chunks.forEach(c=>{dat.set(c,q);q+=c.length});
        let idx=lzw(min,dat);
        if(ip&0x40){const o=new Uint8Array(w*h);const st=[0,4,2,1],sp=[8,8,4,2];let ii=0;
          for(let ps=0;ps<4;ps++)for(let y=st[ps];y<h;y+=sp[ps])for(let x=0;x<w;x++)o[y*w+x]=idx[ii++];idx=o}
        const cp=lp||pal;const saved=gce.disp===3?canvas.slice():null;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){const ci=idx[y*w+x];if(ci===gce.tIdx)continue;
          const o=((y0+y)*W+(x0+x))*4;canvas[o]=cp[ci*3];canvas[o+1]=cp[ci*3+1];canvas[o+2]=cp[ci*3+2];canvas[o+3]=255}
        frames.push({t:Math.max(gce.delay,20),data:canvas.slice().buffer});
        if(gce.disp===2)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=((y0+y)*W+(x0+x))*4;canvas[o+3]=0}
        else if(gce.disp===3&&saved)canvas.set(saved);
        gce={disp:0,delay:0,tIdx:-1};continue}
      p++}
    window.__F=frames;window.__W=W;window.__H=H;
    return JSON.stringify({n:frames.length,w:W,h:H})
  })()`);
  const info = JSON.parse(meta); console.log('解出', info.n, '幀', info.w + 'x' + info.h);

  const outdir = path.join(__dirname, 'results', '_g2w' + Date.now()); fs.mkdirSync(outdir, { recursive: true });
  const files = [];
  const BATCH = 6;
  for (let s = 0; s < info.n; s += BATCH) {
    const e = Math.min(s + BATCH, info.n);
    const chunk = await ev(`(()=>{const out=[];
      const bc=document.createElement('canvas');bc.width=__W;bc.height=__H;const bx=bc.getContext('2d');
      for(let i=${s};i<${e};i++){const f=__F[i];
        const id2=bx.createImageData(__W,__H);id2.data.set(new Uint8ClampedArray(f.data));
        const cs=[[2,2],[__W-3,2],[2,__H-3],[__W-3,__H-3]];let br=0,bgc=0,bb=0;
        cs.forEach(([cx,cy])=>{const o=(cy*__W+cx)*4;br+=id2.data[o];bgc+=id2.data[o+1];bb+=id2.data[o+2]});br/=4;bgc/=4;bb/=4;
        const d=id2.data;let x0=1e9,y0=1e9,x1=-1,y1=-1;
        for(let y=0;y<__H;y++)for(let x=0;x<__W;x++){const o=(y*__W+x)*4;if(d[o+3]<8)continue;
          const dr=d[o]-br,dg=d[o+1]-bgc,db=d[o+2]-bb,whiteish=Math.min(d[o],d[o+1],d[o+2])>238;
          if(Math.sqrt(dr*dr+dg*dg+db*db)<${TOL}||whiteish){d[o+3]=0;continue}
          if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
        if(x1<0){const t=document.createElement('canvas');t.width=t.height=1;out.push(t.toDataURL('image/webp'));continue}
        const m=Math.max(6,Math.round((x1-x0)*0.03));x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(__W-1,x1+m);y1=Math.min(__H-1,y1+m);
        const cw=x1-x0+1,chh=y1-y0+1;
        bx.putImageData(id2,0,0);
        const cc=document.createElement('canvas');cc.width=cw;cc.height=chh;
        cc.getContext('2d').drawImage(bc,x0,y0,cw,chh,0,0,cw,chh);
        out.push(cc.toDataURL('image/webp',0.92))}
      return out})()`);
    chunk.forEach((durl, j) => { const f = path.join(outdir, `f${s + j}.webp`); fs.writeFileSync(f, Buffer.from(durl.split(',')[1], 'base64')); files.push(f) });
    console.log('  幀', s + 1, '-', e, 'done');
  }

  const durs = await ev(`__F.map(f=>f.t)`);
  const args = [path.join(__dirname, '_animwebp.js'), out, '100', ...files.map((f, i) => f + '@' + (durs[i] || 100))];
  const r = spawn('node', args, { stdio: 'inherit' });
  await new Promise(res => r.on('exit', res));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
