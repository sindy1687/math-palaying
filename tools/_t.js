const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..', 'data', 'by-exams.json'), j = JSON.parse(fs.readFileSync(F, 'utf8'));
const it = (no, type, text, answer, points, concept, tip = '', options = []) => ({ no, type, text, tip, options, answer: String(answer), points, hand: false, concept, practice: '', ok: true, img: '' });
const S1 = '一、配合題（每格 3 分，共 12 分）\n將正確答案的選項代號填入下列各題：\nㄅ. 5 − 3 = 2　ㄆ. 100 − 75 = 25　ㄇ. 15 × 5 = 75　ㄈ. 15 × 2 = 30\n';
const OP = ['ㄅ', 'ㄆ', 'ㄇ', 'ㄈ'].map((k, i) => ({ k, t: ['5 − 3 = 2', '100 − 75 = 25', '15 × 5 = 75', '15 × 2 = 30'][i] }));
const q1 = '1. 1 罐果汁 15 元，小家買了 5 罐，小柏買了 3 罐，請問小家比小柏多付多少元？\n先算：（　　）　再算：（　　）';
const q2 = '2. 1 枝鉛筆 15 元，買了 5 枝，用 100 元付錢，可以找回多少元？\n先算：（　　）　再算：（　　）';
const S2 = '二、用直式算算看（每題 4 分，共 40 分）\n', S3 = '三、填填看（每格 4 分，共 12 分）\n', S4 = '四、應用題（每題 6 分，共 36 分）\n';
const items = [
  it('一1-1', 'choice', S1 + q1, 'ㄅ', 3, '兩步驟解題', '這一格：先算', OP), it('一1-2', 'choice', S1 + q1, 'ㄈ', 3, '兩步驟解題', '這一格：再算', OP),
  it('一2-1', 'choice', S1 + q2, 'ㄇ', 3, '兩步驟解題', '這一格：先算', OP), it('一2-2', 'choice', S1 + q2, 'ㄆ', 3, '兩步驟解題', '這一格：再算', OP),
  ...[['23 × 15', 345], ['200 × 3', 600], ['150 × 4', 600], ['11 × 231', 2541], ['60 × 50', 3000], ['68 × 7', 476], ['70 × 9', 630], ['5 × 155', 775], ['7 × 52', 364], ['203 × 5', 1015]]
    .map(([e, a], i) => it('二' + (i + 1), 'num', `${S2}${i + 1}. ${e} ＝`, a, 4, '直式乘法')),
  it('三1', 'num', S3 + '1. 5 × 15 比 5 × 11 多（　　）個 5。', 4, 4, '乘法意義'),
  it('三2', 'text', S3 + '2. 「42 + 42 + 42 + 42 + 42 = 210」用乘法算式寫成（　　）。', '42×5=210|42×5|5×42=210|5×42', 4, '乘法意義'),
  it('三3', 'num', S3 + '3. 12 的 15 倍是（　　）。', 180, 4, '乘法意義'),
  it('四1', 'num', S4 + '1. 水果行 1 顆柳丁 8 元，小美買了 123 顆，共要多少元？', 984, 6, '乘法應用'),
  it('四2', 'num', S4 + '2. 每個便當 65 元，三年甲班訂了 28 個便當，共要多少元？', 1820, 6, '乘法應用'),
  it('四3', 'num', S4 + '3. 1 盒原子筆有 40 枝，希望公司買了 60 盒，共有幾枝原子筆？', 2400, 6, '乘法應用'),
  it('四4', 'num', S4 + '4. 媽媽到全家便利商店買了 7 包 68 元的洗衣精，媽媽有全家便利商店的折價券 150 元，請問媽媽還要付多少元？', 326, 6, '乘法應用'),
  it('四5', 'num', S4 + '5. 1 盒巧克力有 18 顆，小海買了 6 盒，小山買了 4 盒，請問二人共買了幾顆巧克力？', 180, 6, '乘法應用'),
  it('四6', 'num', S4 + '6. 1 包糖果有 25 顆，1 箱有 15 包，3 箱共有多少顆糖果？', 1125, 6, '乘法應用')
];
const base = j.exams.find(x => x.id === 'EBY2-3-3');
const e = { id: 'EBY2-3-3-02', sid: 'SBY3-3-02', title: '02 博幼四則運算基礎檢測卷 3-3 二、三位數直式乘法', ver: 1, replaces: [], status: 'published', created: '2026-11-26 12:00', publishedAt: '2026-11-26 12:00', files: [], grade: 3, items,
  declTotal: '100', note: '一、配合題每格選一個選項代號（ㄅ～ㄈ）；應用題系統只比對最後答案。', unit: '3-3', source: 'site', cfg: Object.assign({}, base.cfg) };
const tot = items.reduce((s, x) => s + x.points, 0); if (tot !== 100) throw new Error('總分 ' + tot);
j.exams = j.exams.filter(x => x.id !== e.id); j.exams.splice(j.exams.indexOf(base) + 1, 0, e); j.at = '2026-11-26 12:00';
fs.writeFileSync(F, JSON.stringify(j), 'utf8'); console.log('ok', items.length, '題，總分', tot);
