// Журнал проб — экран родителя за PIN. Без параметра trial: список восьми проб, сводка, общий
// список задач на разбор и текст для отчёта. С параметром trial (id пробы): форма — по каждой
// задаче одна строка шкалы. Правила и расчёты — js/journal.js, каталог — content/trials.js.

import { trials } from '../../content/trials.js';
import { state, checkPin, journalSave, journalDelete, journalRedo, TRIAL_XP } from '../store.js';
import { scaleRows, rowOf, totals, filledCount, isComplete, planLabel, printLabel, solLabel, entryProblem, summary, redoList, reportText, dateRu, TASKS } from '../journal.js';
import { go } from '../nav.js';
import { confirmSheet } from '../ui.js';
import { toast } from '../fx.js';
import { esc, todayStr } from '../util.js';

// Черновик формы: выбранные, но ещё не сохранённые строки. Живёт вне состояния, поэтому переживает
// его замену другой вкладкой (js/app.js); в состояние попадает только по кнопке «Сохранить».
let draft = null; // { id, date, rows, note, dirty }

const entryOf = id => state.journal.trials[id];
const list = ns => (ns.length ? ns.join(', ') : 'нет');

/** Итоги пробы — на списке и в форме. */
function totalsHtml(trial, entry) {
  const t = totals(trial, entry);
  if (!t.filled) return '<p class="muted small">Строки шкалы ещё не выбраны.</p>';
  return `
    <div class="jtotals" data-filled="${t.filled}">
      ${t.complete ? '' : `<div class="jpartial">Внесено ${t.filled} из ${trial.tasks.length} — итоги неполные, в сводку проба пока не идёт</div>`}
      <div class="jtotal"><b>${t.total}</b> из ${t.max}</div>
      <div>За ответы: <b>${t.answer}</b> из ${t.maxAnswer} — <b class="jpct-answer">${t.pctAnswer}%</b></div>
      <div>За объяснения: <b>${t.explain}</b> из ${t.maxExplain} — <b class="jpct-explain">${t.pctExplain}%</b></div>
      <div>Верный ответ: <span class="jright">${list(t.right)}</span></div>
      <div>Не дошёл: <span class="jskipped">${list(t.skipped)}</span></div>
      <div>Что разобрать: <span class="jredo">${
        t.redo.length ? t.redo.map(x => `${x.n} (${esc(x.topic)}${x.row === 'skip' ? ', не дошёл' : ''})`).join(', ') : 'нечего'
      }</span></div>
    </div>`;
}

export function journalScreen(root, { pin, from, trial } = {}) {
  if (!checkPin(pin)) {
    queueMicrotask(() => go(from === 'profile' ? 'profile' : 'paper'));
    return;
  }
  const found = trial ? trials.find(t => t.id === trial) : null;
  if (found) return formView(root, found, { pin, from });
  draft = null;
  return listView(root, { pin, from });
}

// ---------- список проб, сводка, разбор, отчёт ----------

function listView(root, { pin, from }) {
  const journal = state.journal;
  const sum = summary(trials, journal);
  const redo = redoList(trials, journal);
  const report = reportText(trials, journal);

  const trialHtml = t => {
    const entry = entryOf(t.id);
    const n = filledCount(t, entry);
    const done = isComplete(t, entry);
    return `
      <section class="card jtrial ${done ? 'done' : n ? 'partial' : ''}" data-trial="${t.id}">
        <div class="jtrial-head">
          <h3>${esc(t.title)}</h3>
          <span class="muted small">${esc(planLabel(t))}</span>
        </div>
        <div class="muted small">Бланк: ${esc(printLabel(t))}</div>
        <div class="muted small">Решения: ${esc(solLabel(t))}</div>
        ${entry ? `<div class="muted small">Написана ${dateRu(entry.date)}${entry.note ? ` · ${esc(entry.note)}` : ''}</div>` : ''}
        ${n ? totalsHtml(t, entry) : ''}
        <button class="btn ${n ? 'ghost' : ''} small" data-act="open">${done ? 'Открыть или исправить' : n ? 'Продолжить ввод' : 'Внести результат'}</button>
      </section>`;
  };

  root.innerHTML = `
    <header class="paper-top">
      <button class="icon-btn" data-act="back" data-back aria-label="Назад">←</button>
      <div class="paper-top-title">Журнал проб</div>
    </header>
    <main class="page">
      <section class="card">
        <p class="muted">Проба пишется на распечатанном бланке, как на олимпиаде. После проверки по файлу решений выберите
        по каждой задаче одну строку шкалы — баллы и проценты приложение посчитает само. Спорный случай — в пользу более
        низкой строки. Когда проба внесена полностью, ученик получает +${TRIAL_XP} XP — за любой результат.
        Варианты проб до самой пробы ученику не показывайте.</p>
      </section>
      ${trials.map(trialHtml).join('')}
      <section class="card jsummary">
        <h3>Сводка</h3>
        ${
          sum.length
            ? `<div class="jtable">
                ${sum
                  .map(
                    ({ trial: t, entry, totals: x }) => `
                  <div class="jrow" data-sum="${t.id}">
                    <span class="jrow-what">${dateRu(entry.date)} · ${esc(t.title)}</span>
                    <span class="jrow-nums"><b>${x.total}</b> из ${x.max} · ответы <b>${x.pctAnswer}%</b> · объяснения <b>${x.pctExplain}%</b></span>
                  </div>`,
                  )
                  .join('')}
              </div>
              <p class="muted small">Пробы идут по датам. Оба процента рядом: растёт ли ответ, растёт ли запись решения.</p>`
            : '<p class="muted">Появится, когда хотя бы одна проба будет внесена полностью.</p>'
        }
      </section>
      <section class="card jredo-all">
        <h3>Что разобрать</h3>
        ${
          redo.length
            ? `<p class="muted small">Задачи, где выбрана не верхняя строка, по темам. Условие печатается заново: на бланке ученика уже есть его решение.</p>
               ${redo
                 .map(
                   g => `
                <div class="jtopic">
                  <div class="jtopic-name">${esc(g.topic)} <span class="muted">· ${g.items.length}</span></div>
                  ${g.items
                    .map(
                      x => `
                    <label class="mark-row jredo-row ${x.done ? 'done' : ''}">
                      <input type="checkbox" data-redo="${x.trial}" data-n="${x.n}" ${x.done ? 'checked' : ''} />
                      <span><b>${esc(x.label)}</b> — ${esc(x.short)}, ${x.points} из ${x.max}<small>${esc(x.print)} · страница ${x.page} · разобрано</small></span>
                    </label>`,
                    )
                    .join('')}
                </div>`,
                 )
                 .join('')}`
            : '<p class="muted">Пока пусто: список собирается из внесённых проб.</p>'
        }
      </section>
      <section class="card jreport-card">
        <h3>Текст для отчёта</h3>
        ${
          report
            ? `<textarea class="jreport" readonly rows="12" aria-label="Текст для отчёта">${esc(report)}</textarea>
               <button class="btn ghost small" data-act="copy">Скопировать</button>`
            : '<p class="muted">Появится, когда хотя бы одна проба будет внесена полностью.</p>'
        }
      </section>
    </main>`;

  root.onclick = e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') return from === 'parent' ? go('parent', { pin }) : go('profile');
    if (act === 'open') return go('journal', { pin, from, trial: e.target.closest('[data-trial]').dataset.trial });
    if (act === 'copy') copy(root.querySelector('.jreport'));
  };
  root.onchange = e => {
    const box = e.target.closest('[data-redo]');
    if (!box) return;
    journalRedo(box.dataset.redo, Number(box.dataset.n), box.checked);
    box.closest('.jredo-row').classList.toggle('done', box.checked);
  };
  return () => {
    root.onchange = null;
  };
}

async function copy(area) {
  try {
    await navigator.clipboard.writeText(area.value);
    toast('Скопировано');
  } catch {
    // Буфер обмена недоступен (не https и не localhost): выделяем текст, скопировать можно вручную
    area.focus();
    area.select();
    toast('Текст выделен — скопируйте его');
  }
}

// ---------- форма пробы ----------

function formView(root, trial, { pin, from }) {
  const saved = entryOf(trial.id);
  if (draft?.id !== trial.id) {
    draft = {
      id: trial.id,
      date: saved?.date ?? todayStr(),
      // строка, которой у задачи больше нет (шкалу поправили после записи), считается невыбранной
      rows: trial.tasks.map((t, i) => (rowOf(t, saved?.rows?.[i] ?? '') ? saved.rows[i] : '')),
      note: saved?.note ?? '',
      dirty: false,
    };
  }
  const lost = trial.tasks.filter((t, i) => saved?.rows?.[i] && !rowOf(t, saved.rows[i])).map(t => t.n);
  const back = () => {
    draft = null;
    go('journal', { pin, from });
  };

  const taskHtml = (t, i) => `
    <section class="card jtask" data-task="${t.n}">
      <div class="jtask-head">
        <h3>Задача ${t.n}</h3>
        <span class="muted small">до ${t.max} · ${esc(t.topic)}${t.field ? '' : ' · без поля «Решение»'}</span>
      </div>
      ${lost.includes(t.n) ? '<p class="paper-note bad">Шкала этой задачи изменилась — выберите строку заново.</p>' : ''}
      <div class="scale">
        ${scaleRows(t)
          .map(
            r => `
          <label class="scale-row">
            <input type="radio" name="task-${t.n}" value="${r.id}" ${draft.rows[i] === r.id ? 'checked' : ''} />
            <span class="scale-text">${esc(r.label)}${r.points ? `<small>за ответ ${r.answer}, за объяснение ${r.explain}</small>` : ''}</span>
            <span class="scale-pts">${r.points}</span>
          </label>`,
          )
          .join('')}
      </div>
    </section>`;

  root.innerHTML = `
    <header class="paper-top">
      <button class="icon-btn" data-act="back" data-back aria-label="К журналу">←</button>
      <div class="paper-top-title">${esc(trial.title)}</div>
    </header>
    <main class="page jform">
      <section class="card">
        <div class="muted small">${esc(planLabel(trial))}</div>
        <div class="muted small">Бланк: ${esc(printLabel(trial))}</div>
        <div class="muted small">Решения: ${esc(solLabel(trial))}</div>
        <div class="field"><span>Дата пробы</span><input class="text-input jdate" type="date" max="${todayStr()}" value="${esc(draft.date)}" aria-label="Дата пробы" /></div>
        <textarea class="text-input jnote" rows="2" maxlength="500" placeholder="Заметка: сколько минут ушло, что отвлекало" aria-label="Заметка">${esc(draft.note)}</textarea>
      </section>
      ${trial.tasks.map(taskHtml).join('')}
      <section class="card jlive">
        <h3>Итог</h3>
        <div class="jlive-body">${totalsHtml(trial, draft)}</div>
        <div class="paper-actions">
          <button class="btn" data-act="save">Сохранить</button>
          ${saved ? '<button class="btn ghost danger" data-act="delete">Удалить запись</button>' : ''}
        </div>
        <p class="muted small">Пробу можно сохранить частично — например после первой половины — и дописать позже.</p>
      </section>
    </main>`;

  root.onchange = e => {
    const radio = e.target.closest('.scale input[type="radio"]');
    if (!radio) return;
    const n = Number(radio.closest('[data-task]').dataset.task);
    draft.rows[trial.tasks.findIndex(t => t.n === n)] = radio.value;
    draft.dirty = true;
    root.querySelector('.jlive-body').innerHTML = totalsHtml(trial, draft);
  };
  root.oninput = e => {
    if (e.target.matches('.jdate')) draft.date = e.target.value;
    else if (e.target.matches('.jnote')) draft.note = e.target.value;
    else return;
    draft.dirty = true;
  };
  root.onclick = e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') {
      if (!draft.dirty) return back();
      confirmSheet({ title: 'Выйти без сохранения?', text: 'Выбранные строки шкалы не сохранены.', yes: 'Выйти', danger: true, onYes: back });
    } else if (act === 'save') {
      const problem = entryProblem(trial, draft, todayStr());
      if (problem) return toast(problem);
      const r = journalSave(trial, draft);
      if (!r) return toast('Не получилось сохранить запись');
      toast(r.complete ? 'Проба внесена' : `Сохранено: внесено ${filledCount(trial, draft)} из ${TASKS}`);
      if (r.gained) toast(`+${r.gained} XP ученику`);
      back();
    } else if (act === 'delete') {
      confirmSheet({
        title: 'Удалить запись пробы?',
        text: 'Выбранные строки шкалы и заметка будут удалены. Очки ученика остаются.',
        yes: 'Удалить',
        danger: true,
        onYes: () => {
          journalDelete(trial.id);
          toast('Запись удалена');
          back();
        },
      });
    }
  };
  return () => {
    root.onchange = null;
    root.oninput = null;
  };
}
