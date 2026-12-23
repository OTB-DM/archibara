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

export const esc = s =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
