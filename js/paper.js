// Письменные задачи: правила без DOM и без хранилища — их можно целиком проверять в node
// (tools/check.mjs). Данные карточек — в content/paper.js, записи ученика — в js/store.js.

import { parseNumber } from './session.js';

/** Сколько попыток даётся на ответ. У задач, которые проверяет родитель, ответа в приложении нет. */
export const TRIES = { number: 2, choice: 1 };

/** Открытые недели: первая открыта всегда, остальные открывает родитель. */
export const openWeeks = (weeks, opened) => weeks.filter((w, i) => i === 0 || opened.includes(w.id));

/** Неделя, которую родитель может открыть следующей, — первая закрытая по порядку. */
export const nextWeek = (weeks, opened) => weeks.find((w, i) => i > 0 && !opened.includes(w.id)) ?? null;

/** Сколько карточек открытых недель ученик ещё не сдал. */
export const pendingCount = (weeks, opened, cards) =>
  openWeeks(weeks, opened)
    .flatMap(w => w.cards)
    .filter(c => !cards[c.key]?.date).length;

export function findCard(weeks, key) {
  for (const w of weeks) {
    const i = w.cards.findIndex(c => c.key === key);
    if (i >= 0) return { week: w, card: w.cards[i], no: i + 1 };
  }
  return null;
}

export function checkAnswer(card, value) {
  if (card.type === 'number') return parseNumber(value) === card.answer;
  if (card.type === 'choice') return value === card.answer;
  return false;
}

export const cardImage = key => `content/olymp/${key}.png`;
/** Текст условия: пустой файл значит «текста нет или он не сверен» — тогда показывается вырезка. */
export const cardText = key => `content/olymp/${key}.txt`;
export const cardFigure = key => `content/olymp/${key}-figure.png`;

/** Текст условия → абзацы (по строкам файла). */
export const textBlocks = text =>
  String(text ?? '')
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);

/**
 * Неразрывные пробелы при показе (в файл текста они не пишутся): число не отрывается от слова
 * после него («8 спичек», «5 км»), выражение «4+4+1 = 9» не рвётся, тире не начинает строку, короткие
 * предлоги и союзы не висят в конце строки, последнее короткое слово абзаца не остаётся одно.
 */
export function nbsp(text) {
  const N = '\u00a0';
  let t = String(text)
    .replace(/(\d) (?=\p{L})/gu, `$1${N}`)
    .replace(/(\d) (?=[=+×−] ?\d)/g, `$1${N}`)
    .replace(/([=+×−]) (?=\d)/g, `$1${N}`)
    .replace(/ (?=—)/g, N);
  for (let i = 0; i < 2; i++) t = t.replace(/(^|[\s(«\u00a0])([\p{L}]{1,2}) /gu, `$1$2${N}`);
  return t.replace(/ (\S{1,3})$/u, `${N}$1`);
}

/** Слово в начале абзаца, которое на бланке выделено жирным: «Примечание.» и подобные. */
export const LEAD = /^(Примечание|Указание|Пояснение|Замечание|Подсказка)[.:]/;

const ROUND = { otb: 'отборочный тур', osn: 'основной тур' };

/** «ГГГГ-otb-2-N» → «ГГГГ, отборочный тур, задача N» — подпись для родителя. */
export function keyLabel(key) {
  const m = /^(\d{4})-(otb|osn)-(\d)([AB]?)-(\d+)$/.exec(key);
  if (!m) return key;
  const variant = m[4] ? `, вариант ${m[4] === 'A' ? 'А' : 'Б'}` : '';
  return `${m[1]}, ${ROUND[m[2]]}${variant}, задача ${m[5]}`;
}
