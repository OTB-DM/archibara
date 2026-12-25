// Мелкие утилиты без зависимостей от DOM — используются и в браузере, и в node-проверках.

/** Детерминированный генератор случайных чисел: один seed — одна и та же задача. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
export const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Локальная дата в виде YYYY-MM-DD (такие строки можно сравнивать как строки). */
export function todayStr(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return todayStr(new Date(y, m - 1, d + n));
}

/** Русские окончания: plural(3, 'задача', 'задачи', 'задач') → 'задачи'. */
export function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b > 1 && b < 5) return few;
  return many;
}

/** Начало условия одной строкой: без рисунков и разметки, не длиннее n знаков, обрезано по слову.
 *  Условие — свой HTML из content/, его сущности (&nbsp;, &lt;) остаются как есть: результат — тоже HTML. */
export function plainStart(html, n = 90) {
  const text = html.replace(/<(svg|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,:;!?…])/g, '$1').trim();
  if (text.length <= n) return text;
  return text.slice(0, text.lastIndexOf(' ', n - 1)).replace(/[\s.,:;–—-]+$/, '') + '…';
}

/** Отделить вопрос от условия, чтобы показать его своей строкой: [до, вопрос, после], вместе — ровно html.
 *  Вопрос — от последнего «?» видимого текста влево до конца прошлого предложения, рисунка, <br> или блока; вопросы подряд
 *  остаются вместе, а то, что после них («Запиши через пробел…»), в вопрос не входит. Внутри скобок и кавычек текст не режется.
 *  null — вопроса нет или тег начат внутри него, а закрыт снаружи: такое условие показывают целиком. */
export function splitAsk(html) {
  // Копия той же длины, по которой ищутся границы: рисунки и блоки — \n, прочие теги — \0, текст в скобках и кавычках — x.
  let deep = 0;
  let last = '';
  const text = html.replace(/<(svg|style|table)\b[\s\S]*?<\/\1>|<[^>]*>|[\s\S]/g, (s, block) => {
    if (block || /^<\/?(?:br|div|p|ul|ol|li)\b/.test(s)) {
      deep = 0;
      return '\n'.repeat(s.length);
    }
    if (s.length > 1) return '\0'.repeat(s.length);
    const inside = deep > 0;
    if ('(«'.includes(s)) deep++;
    if (')»'.includes(s)) deep = Math.max(0, deep - 1);
    const closed = inside && !deep;
    const stop = closed && '.!?…'.includes(last); // «…как 12321.)» — тоже конец предложения
    last = s;
    return stop ? '.' : inside ? 'x' : s;
  });
  const ask = [...text.matchAll(/[^\s,\0]\0*\?[?!]*/g)].at(-1); // «?» после пробела или запятой — место числа в ряду, а не вопрос
  if (!ask) return null;
  let end = ask.index + ask[0].length;
  let from = 0;
  for (const m of text.slice(0, end).matchAll(/\n\s*|[.!…]+\0*\s+(?=\0*[А-ЯЁA-Z\d«(—])/g)) from = m.index + m[0].length;
  const unclosed = () => [...html.slice(from, end).matchAll(/<(\/?)\w[^>]*>/g)].reduce((n, t) => (n < 0 ? n : n + (t[1] ? -1 : 1)), 0);
  for (let t; unclosed() > 0 && (t = /^<\/\w+>/.exec(html.slice(end))); ) end += t[0].length;
  return unclosed() ? null : [html.slice(0, from), html.slice(from, end), html.slice(end)];
}

export const esc = s =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
