// Письменные задачи: список карточек, экран одной карточки и экран родителя (за PIN).
// Задача решается на листе; приложение проверяет только ответ и не показывает ученику правильный.

import { weeks, NO_IMAGE } from '../../content/paper.js';
import { trials, ARCHIVE_DIR } from '../../content/trials.js';
import { TEXTS, FEATURES } from '../edition.js';
import { state, paperTry, paperSheet, paperMark, hasPin, checkPin, setPin, removePin, forgetPin, openWeek, PAPER_XP, COINS } from '../store.js';
import { TRIES, openWeeks, nextWeek, pendingCount, findCard, checkAnswer, cardImage, cardText, cardFigure, textBlocks, LEAD, nbsp, keyLabel } from '../paper.js';
import { doneCount } from '../journal.js';
import { parseNumber } from '../session.js';
import { go } from '../nav.js';
import { topbar, tabbar, openSheet, confirmSheet, focusAnswer, typingAnswer } from '../ui.js';
import { toast, sfx } from '../fx.js';
import { esc, plural } from '../util.js';

const weekNo = w => weeks.indexOf(w) + 1;
const opened = () => openWeeks(weeks, state.paper.weeks);
const record = key => state.paper.cards[key];
const MARKS = [
  ['order', 'Варианты выписаны по порядку'],
  ['because', 'Есть объяснение: «потому что…»'],
  ['check', 'Ответ подставлен в условие и проверен'],
];
const marked = rec => MARKS.filter(([id]) => rec?.marks?.[id]).length;

// ---------- условие задачи ----------

// Тексты условий: ключ → строка (сверенный текст) или null (текста нет — показывается вырезка).
// Загружаются один раз за загрузку страницы; список недель прогревает их заранее, поэтому карточка
// обычно рисуется сразу, без мигания.
const texts = new Map();
const loading = new Map();
function loadText(key) {
  if (texts.has(key)) return Promise.resolve(texts.get(key));
  if (!loading.has(key))
    loading.set(
      key,
      fetch(cardText(key))
        .then(r => (r.ok ? r.text() : ''))
        .catch(() => '')
        .then(t => {
          const text = t.trim() ? t : null;
          texts.set(key, text);
          loading.delete(key);
          return text;
        }),
    );
  return loading.get(key);
}
const warm = cards => cards.forEach(c => loadText(c.key));

const paragraph = p => {
  const m = LEAD.exec(p);
  return `<p>${m ? `<b>${esc(m[0])}</b>${esc(nbsp(p.slice(m[0].length)))}` : esc(nbsp(p))}</p>`;
};
const noteHtml = card => (card.note ? `<p class="cond-note"><span aria-hidden="true">✏️</span> ${esc(card.note)}</p>` : '');
// Рисунок нарисован втрое плотнее вырезки: с пометкой 3x браузер показывает его в треть ширины картинки,
// и на телефоне он остаётся чётким.
// Только srcset с пометкой 3x, без src: при src браузер добавил бы неявный вариант 1x и на экране
// обычной плотности показал бы рисунок втрое крупнее задуманного.
const figureHtml = (card, lazy = false) =>
  `<img class="cond-figure" srcset="${cardFigure(card.key)} 3x" alt="Рисунок к задаче"${lazy ? ' loading="lazy"' : ''} />`;

/** Условие для ученика: текст абзацами и рисунок или, пока текста нет, прежняя вырезка. */
function conditionHtml(card) {
  const key = esc(card.key);
  if (!texts.has(card.key)) return `<section class="card cond" data-cond="${key}" aria-busy="true"><p class="muted">Загружаю условие…</p></section>`;
  const text = texts.get(card.key);
  if (!text) return `<div data-cond="${key}"><img class="paper-img" src="${cardImage(card.key)}" alt="Условие задачи" />${noteHtml(card)}</div>`;
  return `
    <div data-cond="${key}">
      <section class="card cond">
        <div class="cond-text">${textBlocks(text).map(paragraph).join('')}</div>
        ${card.figure ? figureHtml(card) : ''}
        <p class="cond-src">${esc(keyLabel(card.key))}</p>
      </section>
      ${noteHtml(card)}
    </div>`;
}

/** Условие для родителя: текст и свёрнутый бланк или, пока текста нет, вырезка. */
function parentConditionHtml(card) {
  const key = esc(card.key);
  if (!texts.has(card.key)) return `<div class="pcond" data-cond="${key}" aria-busy="true"><p class="muted small">Загружаю условие…</p></div>`;
  const text = texts.get(card.key);
  const img = `<img class="pcard-img" src="${cardImage(card.key)}" alt="Бланк задачи" loading="lazy" />`;
  if (!text) return `<div class="pcond" data-cond="${key}">${img}${noteHtml(card)}</div>`;
  return `
    <div class="pcond" data-cond="${key}">
      <div class="cond-text">${textBlocks(text).map(paragraph).join('')}</div>
      ${card.figure ? figureHtml(card, true) : ''}
      ${noteHtml(card)}
      <details class="pcard-sheet"><summary>Показать бланк</summary>${img}</details>
    </div>`;
}

/** Картинка условия не загрузилась — понятное сообщение вместо битой картинки. */
function wireImages(root) {
  for (const img of root.querySelectorAll('img.paper-img, img.pcard-img, img.cond-figure')) {
    if (img.dataset.wired) continue;
    img.dataset.wired = '1';
    const fail = () => {
      // Без рисунка задачу не решить: вместо условия текстом — прежняя вырезка целиком.
      const box = img.classList.contains('cond-figure') && img.closest('[data-cond]');
      if (box) {
        const crop = Object.assign(document.createElement('img'), { className: box.classList.contains('pcond') ? 'pcard-img' : 'paper-img', alt: 'Условие задачи' });
        crop.src = cardImage(box.dataset.cond);
        box.replaceChildren(...[crop, box.querySelector('.cond-note')].filter(Boolean)); // пояснение остаётся
        return wireImages(root);
      }
      img.replaceWith(Object.assign(document.createElement('p'), { className: 'paper-note bad', textContent: NO_IMAGE }));
    };
    if (img.complete && img.naturalWidth === 0 && (img.getAttribute('src') || img.getAttribute('srcset'))) fail();
    else img.onerror = fail;
  }
}

/** Когда текст пришёл, заменить только контейнер условия: набранный ответ и прокрутка остаются. */
function fillCondition(root, card, html, alive) {
  loadText(card.key).then(() => {
    if (!alive()) return;
    const box = root.querySelector(`[data-cond="${CSS.escape(card.key)}"]`);
    if (!box || !box.hasAttribute('aria-busy')) return;
    box.outerHTML = html(card);
    wireImages(root);
  });
}

/** Карточка «Письменные задачи» на главном экране. */
export function paperCardHtml() {
  if (!weeks.length) return '';
  const left = pendingCount(weeks, state.paper.weeks, state.paper.cards);
  const text = left ? `${left} ${plural(left, 'задача ждёт', 'задачи ждут', 'задач ждут')} решения на листе` : 'Все задачи сданы — покажи листы родителю';
  return `
    <button class="review-card paper-card" data-go="paper">
      <span class="review-icon">✍️</span>
      <span class="review-text"><b>Письменные задачи</b><small>${text}</small></span>
      <span class="review-go">▶</span>
    </button>`;
}

function statusText(card, rec) {
  if (!rec?.tries.length && !rec?.date) return 'Не решена';
  if (!rec.date) return 'Не сошлось — осталась одна попытка';
  const sheet = `Запись решения: ${marked(rec)} из ${MARKS.length}`;
  if (rec.ok === true || rec.marks?.right) return `Ответ верный · ${sheet}`;
  if (rec.ok === false) return `Ответ не сошёлся — разберите с родителем · ${sheet}`;
  return `Сдана, ответ проверит родитель · ${sheet}`;
}

export function paperScreen(root, { key } = {}) {
  const found = key ? findCard(opened(), key) : null;
  if (found) return cardView(root, found);
  warm(opened().flatMap(w => w.cards));

  root.innerHTML = `
    ${topbar()}
    <main class="page">
      <section class="card">
        <h3>✍️ Письменные задачи</h3>
        <p class="muted">Реши задачу на листе и запиши решение. Потом введи ответ здесь и покажи лист родителю.</p>
        <p class="trials-count">🏁 Пробные туры: <b>${doneCount(trials, state.journal)}</b> из ${trials.length}</p>
      </section>
      ${opened()
        .map(
          w => `
        <section class="card">
          <h3>Неделя ${weekNo(w)} · ${esc(w.title)}</h3>
          <div class="paper-list">
            ${w.cards
              .map((c, i) => {
                const rec = record(c.key);
                const cls = rec?.date ? (rec.ok === false && !rec.marks?.right ? 'missed' : 'done') : '';
                return `
              <button class="paper-row ${cls}" data-card="${c.key}">
                <span class="paper-no">${rec?.date ? '✓' : i + 1}</span>
                <span class="paper-row-text"><b>Задача ${i + 1}</b><small>${statusText(c, rec)}</small></span>
                <span class="paper-row-go">▶</span>
              </button>`;
              })
              .join('')}
          </div>
        </section>`,
        )
        .join('')}
      <button class="btn ghost paper-parent" data-act="parent">🔑 Проверка родителя</button>
    </main>
    ${tabbar('home')}`;

  root.onclick = e => {
    const row = e.target.closest('[data-card]');
    if (row) return go('paper', { key: row.dataset.card });
    if (e.target.closest('[data-act="parent"]')) askPin(pin => go('parent', { pin }));
  };
}

function cardView(root, { week, card, no }) {
  let selected = null;
  let alive = true;

  const answerHtml = rec => {
    if (rec?.date) {
      const line =
        rec.ok === true
          ? `<p class="paper-note ok">✅ Ответ верный! +${rec.xp} XP</p>`
          : rec.ok === false
            ? '<p class="paper-note bad">Ответ не сошёлся. Правильный ответ знает родитель — разберите задачу вместе.</p>'
            : `<p class="paper-note ok">✅ Сдано! +${rec.xp} XP</p>`;
      return `
        ${line}
        <p class="muted">Покажи лист родителю: за запись решения он поставит отметки — это ещё очки.</p>
        <div class="paper-actions">
          <button class="btn ghost" data-act="back">К списку задач</button>
          <button class="btn" data-act="parent">🔑 Родитель проверяет</button>
        </div>`;
    }
    if (card.type === 'parent')
      return `
        <p class="muted">Ответ этой задачи проверит родитель. Реши её на листе до конца и нажми кнопку.</p>
        <div class="paper-actions"><button class="btn" data-act="sheet">Я решил на листе</button></div>`;
    const retry = rec?.tries.length
      ? '<p class="paper-note bad">Не сошлось. Проверь решение по условию — осталась одна попытка.</p>'
      : `<p class="muted">${card.type === 'number' ? 'На ответ две попытки.' : 'На ответ одна попытка.'} Сначала реши на листе.</p>`;
    const field =
      card.type === 'choice'
        ? `<div class="options">${card.options
            .map((o, i) => `<button class="opt ${i === selected ? 'sel' : ''}" data-opt="${i}"><span class="key">${i + 1}</span><span>${esc(o)}</span></button>`)
            .join('')}</div>`
        : `${card.label ? `<label class="paper-label" for="paper-answer">${esc(card.label)}</label>` : ''}<input id="paper-answer" class="num-input" type="text" inputmode="numeric" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Твой ответ" aria-label="${esc(card.label ?? 'Твой ответ')}" />`;
    return `
      ${retry}
      ${field}
      <div class="paper-actions"><button class="btn" data-act="answer">Проверить ответ</button></div>`;
  };

  function draw() {
    const rec = record(card.key);
    const typing = typingAnswer();
    root.innerHTML = `
      <header class="paper-top">
        <button class="icon-btn" data-act="back" data-back aria-label="К списку задач">←</button>
        <div class="paper-top-title">Неделя ${weekNo(week)} · Задача ${no}</div>
      </header>
      <main class="page paper-page">
        ${conditionHtml(card)}
        <section class="card memo">
          <h3>Запиши решение на листе</h3>
          <ol>
            <li>Выпиши варианты по порядку.</li>
            <li>Объясни: «потому что…».</li>
            <li>Подставь ответ в условие и проверь.</li>
          </ol>
        </section>
        <section class="card paper-answer">${answerHtml(rec)}</section>
      </main>`;
    wireImages(root);
    if (!texts.has(card.key)) fillCondition(root, card, conditionHtml, () => alive);
    const input = root.querySelector('.num-input');
    if (input) {
      input.onkeydown = e => {
        if (e.key === 'Enter') submit();
      };
      if (focusAnswer(typing)) input.focus();
    }
  }

  function celebrate(r) {
    sfx(r.ok === false ? 'bad' : 'ok');
    if (r.goalReached) toast(`🎯 Цель дня выполнена! +${COINS.dailyGoal} монет`);
    if (r.streakGrew) toast(`🔥 Серия: ${r.streak} ${plural(r.streak, 'день', 'дня', 'дней')} подряд`);
    for (const a of r.newAchievements ?? []) toast(`${a.icon} Достижение: ${esc(a.title)}`);
  }

  function submit() {
    if (record(card.key)?.date) return;
    let value;
    if (card.type === 'choice') {
      if (selected === null) return toast('Выбери вариант ответа');
      value = card.options[selected];
    } else {
      value = root.querySelector('.num-input').value.trim();
      if (!value) return toast('Введи ответ');
      // «7 сусликов» или «2102 год» — не ответ: попытка не тратится, как и в обычном уроке
      if (parseNumber(value) === null) return toast('Здесь нужно ввести только число');
    }
    const r = paperTry(card.key, value, checkAnswer(card, value), TRIES[card.type]);
    if (!r) return draw();
    if (r.done) celebrate(r);
    else sfx('bad');
    draw();
  }

  root.onclick = e => {
    const opt = e.target.closest('[data-opt]');
    if (opt) {
      selected = Number(opt.dataset.opt);
      return draw();
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') go('paper');
    else if (act === 'answer') submit();
    else if (act === 'sheet') {
      const r = paperSheet(card.key);
      if (r) celebrate(r);
      draw();
    } else if (act === 'parent') askPin(pin => go('parent', { pin }));
  };

  draw();
  return () => {
    alive = false;
  };
}

// ---------- родитель ----------

/** Спросить PIN и, если он верный, выполнить then(pin). Пока PIN не задан, экран родителя не открывается. */
export function askPin(then) {
  if (!hasPin()) {
    openSheet(`
      <h3>Позови родителя</h3>
      <p class="muted">PIN родителя ещё не задан. Родитель задаёт его в «Профиль → Для родителей».</p>
      <div class="sheet-actions"><button class="btn" data-close>Понятно</button></div>`);
    return;
  }
  const sheet = openSheet(`
    <h3>PIN родителя</h3>
    <input class="text-input pin-input" type="text" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN родителя" />
    ${forgotLink()}
    <div class="sheet-actions">
      <button class="btn ghost" data-close>Отмена</button>
      <button class="btn" data-ok>Открыть</button>
    </div>`);
  bindForgot(sheet);
  const input = sheet.el.querySelector('input');
  const apply = () => {
    const pin = input.value;
    if (!checkPin(pin)) {
      input.value = '';
      input.focus();
      return toast('Неверный PIN');
    }
    sheet.close();
    then(pin);
  };
  sheet.el.querySelector('[data-ok]').onclick = apply;
  input.onkeydown = e => {
    if (e.key === 'Enter') apply();
  };
  input.focus();
}

/** Войти за PIN родителя; пока PIN не задан, сначала задаётся он (журнал проб, «Награды и цены»). */
export const withPin = then => (hasPin() ? askPin(then) : pinSheet(then));

// «Забыли PIN?» — только в версии для класса (FEATURES.pinReset): дома PIN закрывает ответы письменных задач.
const forgotLink = () => (FEATURES.pinReset ? '<button class="link-btn" data-forgot>Забыли PIN?</button>' : '');
function bindForgot(sheet) {
  const link = sheet.el.querySelector('[data-forgot]');
  if (!link) return;
  link.onclick = () => {
    sheet.close(true); // то, ради чего спрашивали PIN, не выполняется
    confirmSheet({
      title: 'Сбросить PIN и награды?',
      text: `PIN и список наград будут удалены — родитель задаст их заново. Уроки, монеты и полученные награды останутся.${
        FEATURES.pinGuardsSettings ? ' До нового PIN «Открыть все уроки», сброс прогресса и загрузка файла будут открыты.' : ''
      }`,
      yes: 'Сбросить',
      danger: true,
      onYes: () => {
        if (!forgetPin()) return;
        toast('PIN и список наград сброшены');
        go('profile');
      },
    });
  };
}

/** Задать или сменить PIN родителя — из «Профиль → Для родителей». */
export function pinSheet(onDone) {
  const has = hasPin();
  const field = (attr, label) =>
    `<input class="text-input pin-input" ${attr} type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="${label}" aria-label="${label}" />`;
  const sheet = openSheet(`
    <h3>${has ? 'Сменить PIN родителя' : 'PIN родителя'}</h3>
    <p class="muted">${esc(TEXTS.pin)}</p>
    ${has ? field('data-prev', 'Прежний PIN') : ''}
    ${field('data-next', 'Новый PIN')}
    ${has ? `<div class="pin-extra"><button class="link-btn" data-remove>Убрать PIN</button>${forgotLink()}</div>` : ''}
    <div class="sheet-actions">
      <button class="btn ghost" data-close>Отмена</button>
      <button class="btn" data-ok>Сохранить</button>
    </div>`);
  bindForgot(sheet);
  const next = sheet.el.querySelector('[data-next]');
  const prev = sheet.el.querySelector('[data-prev]');
  const remove = sheet.el.querySelector('[data-remove]');
  if (remove)
    remove.onclick = () => {
      const was = prev.value;
      if (!checkPin(was)) {
        prev.focus();
        return toast(was ? 'Прежний PIN неверный' : 'Чтобы убрать PIN, введите прежний');
      }
      sheet.close(true);
      confirmSheet({
        title: 'Убрать PIN?',
        text: esc(TEXTS.pinRemove),
        yes: 'Убрать',
        danger: true,
        onYes: () => {
          if (!removePin(was)) return;
          toast('PIN убран');
          go('profile');
        },
      });
    };
  const apply = () => {
    if (!/^\d{4}$/.test(next.value)) return toast('PIN — ровно четыре цифры');
    if (!setPin(next.value, prev?.value ?? '')) return toast('Прежний PIN неверный');
    const pin = next.value;
    sheet.close();
    toast('🔑 PIN сохранён');
    onDone?.(pin);
  };
  sheet.el.querySelector('[data-ok]').onclick = apply;
  for (const input of [prev, next])
    if (input)
      input.onkeydown = e => {
        if (e.key === 'Enter') apply();
      };
  (prev ?? next).focus();
}

function triesText(card, rec) {
  if (!rec?.tries.length && !rec?.date) return 'ещё не решал';
  const typed = rec.tries.map(t => `«${esc(t)}»`).join(', ');
  if (!rec.date) return `ввёл ${typed} — неверно, осталась одна попытка`;
  if (card.type === 'parent') return 'решил на листе';
  return rec.ok ? `ввёл ${typed} — верно${rec.tries.length > 1 ? ' со второй попытки' : ''}` : `ввёл ${typed} — неверно`;
}

/** Экран родителя: правильные ответы и отметки. Открывается только с верным PIN. */
export function parentScreen(root, { pin } = {}) {
  if (!checkPin(pin)) {
    queueMicrotask(() => go('paper'));
    return;
  }
  const next = nextWeek(weeks, state.paper.weeks);
  let alive = true;

  const cardHtml = (c, i) => {
    const rec = record(c.key);
    const marks = [...MARKS];
    // «Ответ верный» нужен, когда приложение ответ не проверяло или ученик ошибся при вводе.
    if (rec?.date && rec.ok !== true) marks.push(['right', c.type === 'parent' ? 'Ответ верный' : 'Ответ на листе верный (ошибся при вводе)']);
    return `
      <div class="pcard" data-key="${c.key}">
        <div class="pcard-head"><b>Задача ${i + 1}</b><span class="muted small">${esc(keyLabel(c.key))} · ${esc(c.topic)}</span></div>
        ${parentConditionHtml(c)}
        <div class="pcard-facts">
          <div>Правильный ответ: <b>${esc(c.answer)}</b></div>
          <div>Ученик: ${triesText(c, rec)}</div>
          <div class="muted small">Решение: ${esc(ARCHIVE_DIR + c.sol)}</div>
        </div>
        ${
          rec?.date
            ? `<div class="marks">${marks
                .map(([id, label]) => `<label class="mark-row"><input type="checkbox" data-mark="${id}" ${rec.marks?.[id] ? 'checked' : ''} /><span>${label}</span></label>`)
                .join('')}</div>`
            : '<p class="muted small">Отметки появятся, когда ученик сдаст задачу.</p>'
        }
      </div>`;
  };

  root.innerHTML = `
    <header class="paper-top">
      <button class="icon-btn" data-act="back" data-back aria-label="К списку задач">←</button>
      <div class="paper-top-title">Проверка родителя</div>
    </header>
    <main class="page">
      <section class="card">
        <p class="muted">Посмотрите лист ученика и отметьте, что есть в записи решения. Каждая отметка — +${PAPER_XP.mark} XP ученику;
        отметку можно снять или поставить позже. Правильные ответы видны только здесь.</p>
      </section>
      <section class="card">
        <h3>Пробные туры</h3>
        <p class="muted">Результат пробы по субботам: по каждой задаче — одна строка шкалы, баллы и проценты считает приложение.</p>
        <button class="btn ghost" data-act="journal">📒 Журнал проб</button>
      </section>
      ${opened()
        .map(w => `<section class="card"><h3>Неделя ${weekNo(w)} · ${esc(w.title)}</h3>${w.cards.map(cardHtml).join('')}</section>`)
        .join('')}
      <section class="card">
        <h3>Следующая неделя</h3>
        ${
          next
            ? `<p class="muted">Откройте, когда задачи этой недели решены или пришло время новых.</p>
               <button class="btn" data-act="open-week">Открыть неделю ${weekNo(next)}: ${esc(next.title)}</button>`
            : `<p class="muted">Все недели, для которых готовы карточки, открыты. Новые карточки добавляются по мере плана.</p>
               <button class="btn" data-act="open-week" disabled>Открыть следующую неделю</button>`
        }
      </section>
    </main>`;

  wireImages(root);
  for (const c of opened().flatMap(w => w.cards)) if (!texts.has(c.key)) fillCondition(root, c, parentConditionHtml, () => alive);

  root.onclick = e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') go('paper');
    else if (act === 'journal') go('journal', { pin, from: 'parent' });
    else if (act === 'open-week' && next) {
      openWeek(next.id);
      toast(`Неделя ${weekNo(next)} открыта`);
      go('parent', { pin });
    }
  };
  root.onchange = e => {
    const box = e.target.closest('[data-mark]');
    if (!box) return;
    const gained = paperMark(box.closest('[data-key]').dataset.key, box.dataset.mark, box.checked);
    if (gained) toast(`+${gained} XP ученику`);
  };
  return () => {
    alive = false;
    root.onchange = null;
  };
}
