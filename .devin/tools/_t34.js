const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..', 'data', 'by-exams.json'), j = JSON.parse(fs.readFileSync(F, 'utf8'));
const it = (no, type, text, answer, points, concept, tip = '', options = []) => ({ no, type, text, tip, options, answer: String(answer), points, hand: false, concept, practice: '', ok: true, img: '' });
const S1 = '一、連連看（每線 2 分，共 12 分）\n把左邊的數字連到「奇數」或「偶數」：\nㄅ. 奇數　ㄆ. 偶數\n';
const OP = [{ k: 'ㄅ', t: '奇數' }, { k: 'ㄆ', t: '偶數' }];
const S2 = '二、填填看（每格 4 分，共 20 分）\n', S3 = '三、用直式算算看（每題 4 分，共 32 分）\n', S4 = '四、應用題（每題 6 分，共 36 分）\n';
const q1 = '1. 「13 ÷ 3 = 4…1」的算式中，除數是（　），被除數是（　），商是（　），餘數是（　）。';
const REM = '有餘數寫成「商…餘數」';
const items = [
  ...[['28', 'ㄆ'], ['15', 'ㄅ'], ['33', 'ㄅ'], ['42', 'ㄆ'], ['68', 'ㄆ'], ['87', 'ㄅ']]
    .map(([n, a], i) => it('一' + (i + 1), 'choice', `${S1}(${i + 1}) ${n}`, a, 2, '奇數偶數', '', OP)),
  it('二1-1', 'num', S2 + q1, 3, 4, '除法名詞', '這一格：除數'),
  it('二1-2', 'num', S2 + q1, 13, 4, '除法名詞', '這一格：被除數'),
  it('二1-3', 'num', S2 + q1, 4, 4, '除法名詞', '這一格：商'),
  it('二1-4', 'num', S2 + q1, 1, 4, '除法名詞', '這一格：餘數'),
  it('二2', 'num', S2 + '2. 小兔有 210 頂帽子，每 7 頂帽子放 1 個箱子，那麼小兔需要（　）個箱子來裝帽子。', 30, 4, '除法應用'),
  ...[['92 ÷ 2', '46'], ['24 ÷ 6', '4'], ['72 ÷ 5', '14…2'], ['64 ÷ 7', '9…1'], ['136 ÷ 8', '17'], ['155 ÷ 4', '38…3'], ['360 ÷ 9', '40'], ['246 ÷ 3', '82']]
    .map(([e, a], i) => it('三' + (i + 1), a.includes('…') ? 'text' : 'num', `${S3}${i + 1}. ${e} ＝`, a.includes('…') ? a + '|' + a.replace('…', '餘') : a, 4, '直式除法', REM)),
  it('四1', 'num', S4 + '1. 小云在分裝雞蛋，每個盒子放 6 顆，96 顆最多可以分裝成幾盒？', 16, 6, '除法應用'),
  it('四2', 'num', S4 + '2. 媽媽帶了 900 元買米，剛好可買 9 包米，請問 1 包米賣幾元？', 100, 6, '除法應用'),
  it('四3-1', 'num', S4 + '3. 美至花店進了 74 朵玫瑰花，每 4 朵綁成 1 束，請問最多可以綁成幾束？剩下幾朵玫瑰花？', 18, 3, '除法應用', '這一格：最多可以綁成幾束'),
  it('四3-2', 'num', S4 + '3. 美至花店進了 74 朵玫瑰花，每 4 朵綁成 1 束，請問最多可以綁成幾束？剩下幾朵玫瑰花？', 2, 3, '除法應用', '這一格：剩下幾朵玫瑰花'),
  it('四4-1', 'num', S4 + '4. 文具工廠生產 380 枝筆，每 7 枝裝成 1 盒，請問最多可以裝成幾盒？剩下幾枝筆？', 54, 3, '除法應用', '這一格：最多可以裝成幾盒'),
  it('四4-2', 'num', S4 + '4. 文具工廠生產 380 枝筆，每 7 枝裝成 1 盒，請問最多可以裝成幾盒？剩下幾枝筆？', 2, 3, '除法應用', '這一格：剩下幾枝筆'),
  it('四5', 'num', S4 + '5. 1 枝棒棒糖 8 元，姊姊花了 56 元買棒棒糖，請問姊姊總共買了幾枝棒棒糖？', 7, 6, '除法應用'),
  it('四6', 'num', S4 + '6. 一個禮盒可以裝 5 顆月餅，375 顆月餅可以裝滿幾個禮盒？', 75, 6, '除法應用')
];
const base = j.exams.find(x => x.id === 'EBY2-3-4');
const e = { id: 'EBY2-3-4-02', sid: 'SBY3-4-02', title: '02 博幼四則運算基礎檢測卷 3-4 直式除法', ver: 1, replaces: [], status: 'published', created: '2026-11-26 12:00', publishedAt: '2026-11-26 12:00', files: [], grade: 3, items,
  declTotal: '100', note: '一、連連看每線選一個選項代號（ㄅ～ㄆ）；有餘數寫成「商…餘數」；應用題系統只比對最後答案。', unit: '3-4', source: 'site', cfg: Object.assign({}, base.cfg) };
const tot = items.reduce((s, x) => s + x.points, 0); if (tot !== 100) throw new Error('總分 ' + tot);
j.exams = j.exams.filter(x => x.id !== e.id); j.exams.splice(j.exams.indexOf(base) + 1, 0, e); j.at = '2026-11-26 12:00';
fs.writeFileSync(F, JSON.stringify(j), 'utf8'); console.log('ok', items.length, '題，總分', tot);
