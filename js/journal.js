// Журнал проб: правила без DOM и без хранилища — их можно целиком проверять в node (tools/check.mjs).
// Каталог проб — content/trials.js, записи родителя — js/store.js (state.journal), экран — js/screens/journal.js.
//
// Родитель по каждой задаче пробы выбирает одну строку шкалы; балл и его деление на «за ответ»
// и «за объяснение» считаются отсюда и в состоянии не хранятся. Источник шкалы — исследование
// «Темы 2 класса…», раздел «Диагностика ученика» (таблица «Строки шкалы для журнала»).

import { keyLabel } from './paper.js';
import { addDays } from './util.js';
import { ARCHIVE_DIR } from '../content/trials.js';

/** Идентификаторы строк шкалы. По ним хранятся записи — после выкладки не менять. */
export const ROW_IDS = ['right', 'full', 'table', 'gap1', 'answer', 'allnowhy', 'miss1', 'half', 'few', 'partfull', 'partgap', 'part', 'way', 'idea', 'draw1', 'none', 'skip'];

export const KINDS = { start: 'стартовая', full: 'полная', halves: 'по половинам', control: 'контрольная' };

export const TASKS = 8;

/** Ключ задачи пробы — как у карточек письменных задач: «ГГГГ-osn-2-N». */
export const taskKey = (trial, n) => `${trial.id}-${n}`;

/**
 * Предел «за ответ»: сколько задача даёт за верный ответ без единого слова объяснения.
 * Без поля «Решение» — весь максимум. С полем: при максимуме 2 — 2; у задачи «найти все» —
 * 4 при максимуме 7, иначе 2; у остальных — 1 при максимуме 4, иначе 2.
 */
export function answerCap(task) {
  if (!task.field || task.max === 2) return task.max;
  if (task.all) return task.max === 7 ? 4 : 2;
  return task.max === 4 ? 1 : 2;
}

// Подписи строк: [полная, краткая]. Краткая идёт в текст отчёта.
const LABELS = {
  right: ['Верный ответ', 'верно'],
  full: ['Верный ответ и полное объяснение', 'верно, объяснение полное'],
  table: ['Верный ответ; все случаи разобраны таблицей или схемой либо выписаны по порядку, без слов', 'верно, случаи без слов'],
  gap1: ['Верный ответ, в объяснении один пропуск', 'верно, один пропуск'],
  answer: ['Только верный ответ или в объяснении два пропуска и больше', 'только ответ'],
  allnowhy: ['Найдены все варианты (в любом порядке), но не сказано, почему других нет, или в объяснении пропуски', 'все варианты, без «почему»'],
  miss1: ['Перебор по порядку, пропущен один вариант', 'пропущен один вариант'],
  half: ['Найдена примерно половина вариантов', 'половина вариантов'],
  few: ['Найдены один-два варианта', 'один-два варианта'],
  partfull: ['Дана и верна только часть ответа, объяснение полное', 'часть ответа, объяснение полное'],
  partgap: ['Дана и верна только часть ответа, в объяснении один пропуск; или часть ответа неверна при полном объяснении', 'часть ответа, один пропуск'],
  part: ['Верна часть ответа, объяснения нет или в нём два пропуска и больше', 'часть ответа'],
  way: ['Неверный ответ при верном ходе решения', 'ход верный, ответ нет'],
  idea: ['Неверный ответ, но есть верная мысль', 'верная мысль'],
  draw1: ['Рисунок с одной ошибкой', 'рисунок с ошибкой'],
  none: ['Ничего верного', 'ничего верного'],
  skip: ['Не дошёл', 'не дошёл'],
};

/** Подпись строки зависит от задачи: одна и та же строка у составного ответа и у рисунка звучит по-разному. */
function labelOf(id, task) {
  const [label, short] = LABELS[id];
  const scored = task.field && task.max > 2; // оценивается ли объяснение
  if (id === 'full' && !scored) return LABELS.right;
  if (id === 'allnowhy' && task.max < 7) return ['Найдены все варианты (в любом порядке), но не сказано, почему других нет, или в объяснении два пропуска и больше', short];
  if (id === 'part' && !scored) return ['Верна часть ответа', short];
  if (id === 'way' && task.parts) return [task.max === 4 ? 'Ответ верен не полностью, ход решения верный' : 'Ни одна часть ответа не верна, ход решения верный', short];
  if (id === 'way' && task.draw) return ['Объяснение верное, рисунка нет', 'объяснение без рисунка'];
  if (id === 'draw1' && task.field) return ['Рисунок с ошибкой (одной или несколькими), объяснение верное', short];
  return [label, short];
}

/**
 * Строки шкалы задачи — по убыванию балла; последние — «Ничего верного» и «Не дошёл».
 * У каждой строки: id, label, short, points, answer («за ответ»), explain («за объяснение»), right (ответ верный).
 * answer + explain = points; answer ≤ answerCap(task); explain ≤ max − answerCap(task) — поэтому проценты не выходят за 100.
 */
export function scaleRows(task) {
  const { max: m, field, all, draw, parts } = task;
  const cap = answerCap(task);
  const half = m === 7 ? 2 : 1; // «найдена примерно половина»
  const gap = m === 7 ? 4 : m - 2; // «один пропуск в объяснении»
  const rows = [];
  const add = (id, points, answer, right = false) => {
    const [label, short] = labelOf(id, task);
    rows.push({ id, label, short, points, answer, explain: points - answer, right });
  };

  if (!field) {
    add('right', m, m, true);
    if (all) {
      const v = Math.min(m - 1, m === 7 ? 4 : 2);
      add('miss1', v, v);
      add('half', half, half);
      if (m === 7) add('few', 1, 1);
    }
    if (parts) add('part', 1, 1);
    if (draw) add('draw1', 1, 1);
  } else {
    add('full', m, cap, true);
    if (m >= 4) {
      if (!all) add('table', m - 1, cap, true);
      if (!all || m < 7) add('gap1', gap, cap, true);
      if (!all) add('answer', cap, cap, true);
      if (all) {
        add('allnowhy', cap, cap, true);
        add('miss1', cap, half);
        add('half', half, half);
        if (m === 7) add('few', 1, 1);
      }
      if (parts && m >= 5) {
        add('partfull', m - 2, 1);
        add('partgap', gap - 1, 1);
        add('part', 1, 1);
      }
      if (!all) {
        add('way', 2, 0);
        add('idea', 1, 0);
      }
      if (draw) add('draw1', 1, 0);
    } else if (parts) {
      add('part', 1, 1);
    }
  }
  add('none', 0, 0);
  add('skip', 0, 0);
  // Сортировка устойчивая: при равном балле строки остаются в порядке шкалы.
  return rows.sort((a, b) => b.points - a.points);
}

/** Строка шкалы задачи по идентификатору; null — у задачи такой строки нет. */
export const rowOf = (task, id) => scaleRows(task).find(r => r.id === id) ?? null;

/** Возможное по варианту: всего, за ответы и за объяснения. */
export function maxima(trial) {
  const total = trial.tasks.reduce((s, t) => s + t.max, 0);
  const answer = trial.tasks.reduce((s, t) => s + answerCap(t), 0);
  return { total, answer, explain: total - answer };
}

/** Процент, округлённый до целого. */
export const pct = (got, max) => (max > 0 ? Math.round((100 * got) / max) : 0);

/** Строки записи, которые у задач пробы есть: остальное считается невыбранным. */
const chosen = (trial, entry) => trial.tasks.map((t, i) => rowOf(t, entry?.rows?.[i] ?? ''));

export const filledCount = (trial, entry) => chosen(trial, entry).filter(Boolean).length;

/** Проба внесена, когда строка выбрана у всех восьми задач. */
export const isComplete = (trial, entry) => !!entry && filledCount(trial, entry) === trial.tasks.length;

/**
 * Итоги пробы по записи. redo — «что разобрать»: задачи, у которых выбрана не верхняя строка
 * (в том числе «не дошёл»); done — отметка родителя «разобрано».
 */
export function totals(trial, entry) {
  const rows = chosen(trial, entry);
  const max = maxima(trial);
  const sum = f => rows.reduce((s, r) => s + (r ? f(r) : 0), 0);
  const answer = sum(r => r.answer);
  const explain = sum(r => r.explain);
  const filled = rows.filter(Boolean).length;
  const numbers = test => trial.tasks.filter((t, i) => rows[i] && test(rows[i], t)).map(t => t.n);
  return {
    filled,
    complete: filled === trial.tasks.length,
    total: answer + explain,
    max: max.total,
    answer,
    maxAnswer: max.answer,
    explain,
    maxExplain: max.explain,
    pctAnswer: pct(answer, max.answer),
    pctExplain: pct(explain, max.explain),
    right: numbers(r => r.right),
    skipped: numbers(r => r.id === 'skip'),
    redo: trial.tasks
      .map((t, i) => ({ t, r: rows[i] }))
      .filter(({ t, r }) => r && r.points < t.max)
      .map(({ t, r }) => ({ n: t.n, topic: t.topic, row: r.id, short: r.short, points: r.points, max: t.max, page: t.page, done: (entry?.redo ?? []).includes(t.n) })),
  };
}

const ddmm = date => `${date.slice(8, 10)}.${date.slice(5, 7)}`;

/** «2026-12-12» → «12.12.2026». */
export const dateRu = date => `${ddmm(date)}.${date.slice(0, 4)}`;

/** Подпись пробы по плану: «12.12 · стартовая», «02–03.01 · по половинам». */
export function planLabel(trial) {
  const days = trial.kind === 'halves' ? `${trial.date.slice(8, 10)}–${ddmm(addDays(trial.date, 1))}` : ddmm(trial.date);
  return `${days} · ${KINDS[trial.kind] ?? trial.kind}`;
}

/** Что печатать и где решения — строками для родителя. */
export const printLabel = trial => `${ARCHIVE_DIR}${trial.print}${trial.printPages ? `, ${trial.printPages}` : ''}`;
export const solLabel = trial => (trial.sol ? `${ARCHIVE_DIR}${trial.sol}${trial.solNote ? `, ${trial.solNote}` : ''}` : trial.solNote);

/** Что не так с записью перед сохранением; null — всё в порядке. */
export function entryProblem(trial, entry, today) {
  const date = String(entry?.date ?? '');
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m || addDays(date, 0) !== date) return 'Укажите дату пробы';
  if (date > today) return 'Дата пробы не может быть позже сегодняшней';
  const rows = entry.rows;
  if (!Array.isArray(rows) || rows.length !== trial.tasks.length) return 'Запись пробы повреждена';
  for (let i = 0; i < rows.length; i++) if (rows[i] !== '' && !rowOf(trial.tasks[i], rows[i])) return `У задачи ${trial.tasks[i].n} выбрана строка, которой у неё нет`;
  if (!rows.some(Boolean)) return 'Выберите строку шкалы хотя бы у одной задачи';
  return null;
}

/** Сколько проб внесено полностью — это число видит ученик. */
export const doneCount = (trials, journal) => trials.filter(t => isComplete(t, journal?.trials?.[t.id])).length;

/** Сводка: полностью внесённые пробы в порядке введённых дат (при равных — в порядке плана). */
export function summary(trials, journal) {
  return trials
    .map((trial, i) => ({ trial, i, entry: journal?.trials?.[trial.id] }))
    .filter(x => isComplete(x.trial, x.entry))
    .sort((a, b) => (a.entry.date < b.entry.date ? -1 : a.entry.date > b.entry.date ? 1 : a.i - b.i))
    .map(({ trial, entry }) => ({ trial, entry, totals: totals(trial, entry) }));
}

/**
 * Общий список задач на разбор по темам — из всех записей, в том числе внесённых частично.
 * Темы — по убыванию числа задач, при равенстве по алфавиту; задачи темы — в порядке плана.
 */
export function redoList(trials, journal) {
  const byTopic = new Map();
  for (const trial of trials) {
    const entry = journal?.trials?.[trial.id];
    if (!entry) continue;
    for (const item of totals(trial, entry).redo) {
      const key = taskKey(trial, item.n);
      const list = byTopic.get(item.topic) ?? byTopic.set(item.topic, []).get(item.topic);
      list.push({ ...item, trial: trial.id, key, label: keyLabel(key), print: printLabel(trial) });
    }
  }
  return [...byTopic]
    .map(([topic, items]) => ({ topic, items }))
    .sort((a, b) => b.items.length - a.items.length || a.topic.localeCompare(b.topic, 'ru'));
}

const list = ns => (ns.length ? ns.join(', ') : 'нет');

/** Текст для отчёта: по каждой полностью внесённой пробе — всё, что просит раздел «Что сообщать и когда». */
export function reportText(trials, journal) {
  const blocks = summary(trials, journal).map(({ trial, entry, totals: t }) => {
    const lines = [`${dateRu(entry.date)} — ${trial.title} (${KINDS[trial.kind]}; по плану ${planLabel(trial).split(' · ')[0]})`];
    trial.tasks.forEach((task, i) => {
      const r = rowOf(task, entry.rows[i]);
      lines.push(`${task.n}. ${r.points} из ${task.max} (ответ ${r.answer}, объяснение ${r.explain}) — ${r.short}`);
    });
    lines.push(`Всего: ${t.total} из ${t.max}`);
    lines.push(`За ответы: ${t.answer} из ${t.maxAnswer} — ${t.pctAnswer}%`);
    lines.push(`За объяснения: ${t.explain} из ${t.maxExplain} — ${t.pctExplain}%`);
    lines.push(`Верный ответ: ${list(t.right)}`);
    lines.push(`Не дошёл: ${list(t.skipped)}`);
    lines.push(`Что разобрать: ${t.redo.length ? t.redo.map(x => `${x.n} (${x.topic})`).join(', ') : 'нечего'}`);
    if (entry.note) lines.push(`Заметка: ${entry.note}`);
    return lines.join('\n');
  });
  const partial = trials
    .map(trial => ({ trial, n: filledCount(trial, journal?.trials?.[trial.id]) }))
    .filter(x => x.n > 0 && x.n < x.trial.tasks.length)
    .map(x => `Внесена не до конца и в отчёт не входит: ${x.trial.title} — ${x.n} из ${x.trial.tasks.length}`);
  return [...blocks, ...(partial.length ? [partial.join('\n')] : [])].join('\n\n');
}
