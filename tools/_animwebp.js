// 把多張 webp 幀組成動畫 webp（RIFF VP8X+ANIM+ANMF），透明背景無限循環
// 用法: node tools/_animwebp.js out.webp dur_ms in1.webp in2.webp ...  (可用 inN@dur 指定單幀時長)
const fs = require('fs');
function u32(n){const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
function u24(n){const b=Buffer.alloc(3);b.writeUIntLE(n,0,3);return b}
function u16(n){const b=Buffer.alloc(2);b.writeUInt16LE(n);return b}
function chunk(fourcc,data){const p=Buffer.concat([Buffer.from(fourcc),u32(data.length),data]);return data.length%2?Buffer.concat([p,Buffer.alloc(1)]):p}
function extract(file){ // 取出影格資料 chunk（VP8L 或 ALPH+VP8）
  const b=fs.readFileSync(file);
  if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')throw new Error('not webp: '+file);
  let off=12,parts=[];
  while(off+8<=b.length){const cc=b.toString('ascii',off,off+4),sz=b.readUInt32LE(off+4),end=off+8+sz+(sz%2);
    if(cc==='VP8L'||cc==='VP8 '||cc==='ALPH')parts.push(b.slice(off,end));off=end}
  if(!parts.length)throw new Error('no frame data: '+file);
  return Buffer.concat(parts);
}
const [,,out,dur0,...ins]=process.argv;
const dur=+dur0||450;
const frames=ins.map(s=>{const m=s.match(/^(.*)@(\d+)$/);return m?{f:m[1],d:+m[2]}:{f:s,d:dur}});
// 讀第一張取得畫布尺寸（webp 檔頭 VP8L 內含尺寸；這裡全部假設同尺寸，由命令行略過——用第一張 VP8L 解析）
const first=fs.readFileSync(frames[0].f);
let off=12,W=0,H=0;
while(off+8<=first.length){const cc=first.toString('ascii',off,off+4),sz=first.readUInt32LE(off+4);
  if(cc==='VP8L'){const d=first.slice(off+9,off+9+4);const v=d.readUInt32LE(0);W=(v&0x3fff)+1;H=((v>>14)&0x3fff)+1;break}
  if(cc==='VP8X'){W=(first.readUIntLE(off+8+4,3))+1;H=(first.readUIntLE(off+8+7,3))+1;break}
  off+=8+sz+(sz%2)}
if(!W)throw new Error('cannot read canvas size');
const vp8x=Buffer.alloc(10);vp8x[0]=0x12;/*ANIM+ALPHA*/vp8x.writeUIntLE(W-1,4,3);vp8x.writeUIntLE(H-1,7,3);
const anim=Buffer.concat([u32(0x00000000),u16(0)]); // 透明背景、無限循環
const anmfs=frames.map(({f,d})=>{
  const hdr=Buffer.concat([u24(0),u24(0),u24(W-1),u24(H-1),u24(d),Buffer.from([1])]); // bit0=dispose回背景
  return chunk('ANMF',Buffer.concat([hdr,extract(f)]));
});
const body=Buffer.concat([chunk('VP8X',vp8x),chunk('ANIM',anim),...anmfs]);
fs.writeFileSync(out,Buffer.concat([Buffer.from('RIFF'),u32(body.length+4),Buffer.from('WEBP'),body]));
console.log('ok',out,'canvas',W+'x'+H,'frames',frames.length,'loops inf');
