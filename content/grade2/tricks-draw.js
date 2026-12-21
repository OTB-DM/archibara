// «Хитрый счёт»: рисунки темы — числовая пирамидка и цепочка машин. Пустая клетка — '', искомое число — '?'.
// tools/tricks-tasks.mjs решает задачи по готовому рисунку: читает data-cell, data-op и места клеток.

const say = v => (v === '?' ? 'вопросительный знак' : v === '' ? 'пусто' : String(v));
const svg = (w, h, kind, label, body) =>
  `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w + 40}px;display:block;margin:12px auto 0" ${kind} role="img" aria-label="${label}"><g fill="currentColor" text-anchor="middle">${body}</g></svg>`;
const cell = (x, y, w, h, v) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${v === '?' ? '#f2b632' : '#8a4fa3'}" fill-opacity="${v === '?' ? '.45' : '.2'}" stroke="currentColor" stroke-width="2"/>` +
  `<text data-cell x="${x + w / 2}" y="${y + h / 2 + 7}" font-size="20" font-weight="700">${v}</text>`;

/** Пирамидка: ряды сверху вниз — [[a], [b, c], [d, e, f]]. */
export function pyramid(rows) {
  const [W, H] = [64, 40];
  const body = rows.map((r, i) => r.map((v, j) => cell(120 - (r.length * W) / 2 + j * W + 2, 4 + i * (H + 4), W - 4, H, v)).join('')).join('');
  const names = ['наверху', 'в среднем ряду', 'внизу'];
  return svg(240, 136, 'data-pyramid', `Пирамидка: ${rows.map((r, i) => `${names[i]} — ${r.map(say).join(', ')}`).join('; ')}.`, body);
}

const opText = op => (op === 'x2' ? 'вдвое' : op.replace('-', '−'));
const opSay = op => (op === 'x2' ? 'увеличить вдвое' : op[0] === '+' ? `прибавить ${op.slice(1)}` : `вычесть ${op.slice(1)}`);

/** Цепочка машин: cells — числа в клетках, ops — действия над стрелками: '+7', '-4' или 'x2'. */
export function chain(cells, ops) {
  const [B, G] = [38, 40];
  const body = cells
    .map((v, i) => {
      const x = 3 + i * (B + G);
      const arrow =
        i < ops.length
          ? `<path d="M${x + B + 4} 45h${G - 9}m-7-6l7 6l-7 6" fill="none" stroke="currentColor" stroke-width="2"/><text data-op x="${x + B + G / 2}" y="17" font-size="16" font-weight="700">${opText(ops[i])}</text>`
          : '';
      return cell(x, 26, B, 38, v) + arrow;
    })
    .join('');
  const label = `Цепочка: ${cells.map((v, i) => say(v) + (i < ops.length ? `, ${opSay(ops[i])}` : '')).join(', ')}.`;
  return svg(cells.length * B + ops.length * G + 6, 70, 'data-chain', label, body);
}
