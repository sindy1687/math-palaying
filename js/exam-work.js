'use strict';

const FM_WORK_COLS = 14;
<<<<<<< HEAD
const FM_PV_COLS = ['千億位','百億位','十億位','億位','千萬位','百萬位','十萬位','萬位','千位','百位','十位','個位'];
=======
>>>>>>> fd5dce69ea401860315e41a36b30fef571abf327
const FM_WORK_OPS = {
  add: { name:'加法', symbol:'＋', rows:['進位','第一個數','第二個數','答案'], line:3 },
  sub: { name:'減法', symbol:'−', rows:['借位','被減數','減數','答案'], line:3 },
  mul: { name:'乘法', symbol:'×', rows:['進位','被乘數','乘數','第 1 列積','第 2 列積','第 3 列積','第 4 列積','第 5 列積','第 6 列積','答案'], line:3, end:9 },
<<<<<<< HEAD
  div: { name:'除法', symbol:'÷', rows:['商','被除數','第 1 步乘積','第 1 步相減','第 2 步乘積','第 2 步相減','第 3 步乘積','第 3 步相減','第 4 步乘積','第 4 步相減','第 5 步乘積','第 5 步相減','第 6 步乘積','第 6 步相減','餘數'], line:1 },
  pv: { name:'定位板', symbol:'🧮', rows:['第 1 個數','第 2 個數','第 3 個數'], line:-1, cols: FM_PV_COLS.length }
=======
  div: { name:'除法', symbol:'÷', rows:['商','被除數','第 1 步乘積','第 1 步相減','第 2 步乘積','第 2 步相減','第 3 步乘積','第 3 步相減','第 4 步乘積','第 4 步相減','第 5 步乘積','第 5 步相減','第 6 步乘積','第 6 步相減','餘數'], line:1 }
>>>>>>> fd5dce69ea401860315e41a36b30fef571abf327
};
function fmWorkDefault(it) {
  const text = it.text || '';
  if (/除法|[÷]/.test(text)) return 'div';
  if (/乘法|[×]/.test(text)) return 'mul';
  return /減法|[−－]/.test(text) ? 'sub' : 'add';
}
function fmWorkUsed(work) {
  return !!work && Object.values(work.boards || {}).some(board =>
    board?.divisor || board?.cells?.some(row => row.some(Boolean)));
}
function fmWorkHtml(it, saved) {
  const selected = saved?.op || fmWorkDefault(it);
  return `<details class="fm-work" id="fmWork"${fmWorkUsed(saved) ? ' open' : ''}>
    <summary>直式草稿</summary>
    <p class="small">每格自行填一個數字或小數點。可以用方向鍵移動，進位、借位和答案都由你填寫。</p>
    <div class="fm-work-tabs" role="group" aria-label="直式運算種類">
      ${Object.entries(FM_WORK_OPS).map(([key, op]) => `<button class="btn sm" type="button" data-work-op="${key}" aria-pressed="${key === selected}">${op.symbol} ${op.name}</button>`).join('')}
    </div>
    <div id="fmWorkGrid"></div>
  </details>`;
}
function fmWorkBind(it, initial, save) {
  const details = $('#fmWork');
  if (!details) return;
  const state = { op:initial?.op || fmWorkDefault(it), boards:initial?.boards || {} };
  const root = $('#fmWorkGrid');
  const draw = () => {
<<<<<<< HEAD
    const op = FM_WORK_OPS[state.op], NC = op.cols || FM_WORK_COLS, board = state.boards[state.op] ||= { cells:[] };
    root.innerHTML = `<div class="fm-work-scroll"><table class="fm-work-grid" aria-label="${state.op === 'pv' ? '定位板' : op.name + '直式'}">
      ${state.op === 'pv' ? `<thead><tr><th scope="col">位值</th>${FM_PV_COLS.map(p => `<th scope="col">${p}</th>`).join('')}</tr></thead>` : ''}
=======
    const op = FM_WORK_OPS[state.op], board = state.boards[state.op] ||= { cells:[] };
    root.innerHTML = `<div class="fm-work-scroll"><table class="fm-work-grid" aria-label="${op.name}直式">
>>>>>>> fd5dce69ea401860315e41a36b30fef571abf327
      <tbody>${op.rows.map((name, row) => `<tr class="${row === op.line || row === op.end ? 'fm-work-rule' : ''}${state.op === 'div' && row > 2 && row % 2 === 1 ? ' fm-work-rule' : ''}">
        <th scope="row">${state.op === 'div' && row === 1 ? `<label class="fm-work-divisor">除數 <input data-work-divisor inputmode="decimal" maxlength="14" value="${fmEsc(board.divisor || '')}"></label><small>被除數 →</small>` : `${row === 2 && state.op !== 'div' ? op.symbol + ' ' : ''}${name}`}</th>
        ${Array.from({length:NC}, (_, col) => `<td><input type="text" inputmode="decimal" maxlength="1" autocomplete="off" aria-label="${name}第 ${col + 1} 格" data-work-cell="${row}:${col}" value="${fmEsc(board.cells[row]?.[col] || '')}"></td>`).join('')}
      </tr>`).join('')}</tbody></table></div>`;
    const setCell = (input, row, col, value) => {
      (board.cells[row] ||= Array(NC).fill(''))[col] = value;
      input.value = value;
      save(state);
    };
    const move = (row, col) => {
      const next = root.querySelector(`[data-work-cell="${row}:${col}"]`);
      if (next) { next.focus(); next.select(); }
    };
    root.querySelectorAll('[data-work-cell]').forEach(input => {
      const [row, col] = input.dataset.workCell.split(':').map(Number);
      input.onfocus = () => input.select();
      input.oninput = () => {
        const value = input.value.normalize('NFKC').replace(/[^0-9.−-]/g,'').slice(0,1);
        setCell(input, row, col, value);
        if (value) move(row,col + 1);
      };
      input.onkeydown = event => {
        const delta = { ArrowLeft:[0,-1], ArrowRight:[0,1], ArrowUp:[-1,0], ArrowDown:[1,0] }[event.key];
        if (!delta) return;
        event.preventDefault();
        move(row + delta[0], col + delta[1]);
      };
      input.onpaste = event => {
        const chars = event.clipboardData.getData('text').normalize('NFKC').replace(/[^0-9.−-]/g,'');
        if (!chars) return;
        event.preventDefault();
        for (let i = 0; i < chars.length && col + i < NC; i++) {
          const cell = root.querySelector(`[data-work-cell="${row}:${col + i}"]`);
          setCell(cell, row, col + i, chars[i]);
        }
        move(row, Math.min(NC - 1,col + chars.length));
      };
    });
    const divisor = root.querySelector('[data-work-divisor]');
    if (divisor) divisor.oninput = () => {
      board.divisor = divisor.value = divisor.value.normalize('NFKC').replace(/[^0-9.]/g,'');
      save(state);
    };
    const scroll = root.querySelector('.fm-work-scroll');
    if (state.op !== 'div') scroll.scrollLeft = scroll.scrollWidth;
  };
  details.querySelectorAll('[data-work-op]').forEach(button => button.onclick = () => {
    state.op = button.dataset.workOp;
    details.querySelectorAll('[data-work-op]').forEach(b => b.setAttribute('aria-pressed', b === button));
    draw(); save(state);
  });
  details.addEventListener('toggle', () => { if (details.open && !root.firstChild) draw(); });
  if (details.open) draw();
}
function fmWorkSummary(work) {
  if (!fmWorkUsed(work)) return '';
  return `<details class="fm-work-feedback" open><summary>學生直式草稿</summary>${Object.entries(FM_WORK_OPS).map(([key, op]) => {
    const board = work.boards[key];
    if (!board || !fmWorkUsed({ boards:{ [key]:board } })) return '';
    const rows = op.rows.flatMap((name,i) => {
      const row = board.cells?.[i] || [];
      return row.some(Boolean) ? [`<tr><th>${name}</th>${Array.from({length:op.cols || FM_WORK_COLS},(_,col) => `<td>${fmEsc(row[col] || '')}</td>`).join('')}</tr>`] : [];
    }).join('');
    return `<h4>${op.name}${board.divisor ? '・除數 ' + fmEsc(board.divisor) : ''}</h4><table class="fm-work-grid"><tbody>${rows}</tbody></table>`;
  }).join('')}</details>`;
}
