// Экран урока: вопрос, ответ, мгновенная обратная связь.

import { lessonOrder } from '../../content/index.js';
import { parseNumber, parseNumbers } from '../session.js';
import { recordAnswer, finishLesson } from '../store.js';
import { go } from '../nav.js';
import { confirmSheet, sheetOpen, drops, MASCOT_HEAD } from '../ui.js';
import { sfx, toast } from '../fx.js';
import { shuffle, esc, plural } from '../util.js';

const PRAISE = ['Верно!', 'Эврика!', 'Отлично!', 'Точно!', 'Так держать!', 'Блестяще!', 'В яблочко!'];
const COMFORT = ['Не совсем…', 'Почти!', 'Давай разберёмся'];
const COMBO_MARKS = [5, 10, 15, 20];
const spilledText = left =>
  left ? `Капля пролилась. ${plural(left, 'Осталась', 'Осталось', 'Осталось')} ${left} ${plural(left, 'капля', 'капли', 'капель')}.` : 'Пролилась последняя капля.';
const anyOf = arr => arr[Math.floor(Math.random() * arr.length)];

export function lessonScreen(root, { session }) {
  let ui = freshUi();

  function freshUi() {
    const q = session.view;
    return {
      options: q.type === 'choice' ? (q.keepOrder ? [...q.options] : shuffle(q.options)) : null,
      selected: null,
      input: '',
      hints: [],
      fb: null, // результат проверки; пока его нет — ждём ответа
    };
  }

  const hasAnswer = () => (session.view.type === 'choice' ? ui.selected !== null : ui.input.trim() !== '');

  function topHtml() {
    let side = '';
    if (session.hearts !== null) {
      // Пролитая капля падает только в отрисовке сразу после ошибки: экран перерисовывается целиком.
      side = `<div class="hearts" role="img" aria-label="Осталось капель: ${session.hearts} из ${session.maxHearts}">${drops(session.hearts, session.maxHearts, ui.fb?.lostHeart)}</div>`;
    } else if (session.combo >= 2) {
      side = `<div class="combo">🔥 ${session.combo}</div>`;
    }
    return `
      <header class="lesson-top">
        <button class="icon-btn" data-act="quit" aria-label="Выйти из урока">✕</button>
        <div class="bar"><div class="bar-fill" style="width:${Math.round(session.progress * 100)}%"></div></div>
        ${side}
      </header>`;
  }

  function answerHtml(q) {
    const locked = !!ui.fb;
    if (q.type === 'choice') {
      return `<div class="options">${ui.options
        .map((o, i) => {
          let cls = i === ui.selected ? 'sel' : '';
          if (locked) cls = o === q.answer ? 'right' : i === ui.selected ? 'wrong' : 'dim';
          return `<button class="opt ${cls}" data-opt="${i}" ${locked ? 'disabled' : ''}><span class="key">${i + 1}</span><span>${o}</span></button>`;
        })
        .join('')}</div>`;
    }
    const mark = locked ? (ui.fb.ok ? 'right' : 'wrong') : '';
    const many = q.type === 'numbers';
    const field = `<input class="num-input ${mark}" type="text" inputmode="numeric" autocomplete="off" autocapitalize="off" spellcheck="false"
              placeholder="${many ? 'Числа через пробел' : 'Твой ответ'}" value="${esc(ui.input)}" ${locked ? 'disabled' : ''} />`;
    // На цифровой клавиатуре iPhone пробела нет, поэтому у ответа из нескольких чисел он есть на экране.
    return many ? `<div class="num-row">${field}<button class="btn ghost" type="button" data-act="space" ${locked ? 'disabled' : ''}>пробел</button></div>` : field;
  }

  function footHtml(q) {
    const fb = ui.fb;
    if (!fb) {
      const total = q.hints?.length ?? 0;
      const left = session.hintsLeft;
      return `
        <footer class="lesson-foot">
          ${total ? `<button class="btn ghost" data-act="hint" ${left ? '' : 'disabled'}>💡 Подсказка${left > 1 ? ` · ${left}` : ''}</button>` : '<span></span>'}
          <button class="btn" data-act="check" ${hasAnswer() ? '' : 'disabled'}>Проверить</button>
        </footer>`;
    }
    return `
      <footer class="lesson-foot ${fb.ok ? 'ok' : 'bad'}">
        <div class="fb">
          <div class="fb-title">${fb.ok ? '✓' : '✗'} ${fb.title}${fb.gained ? `<span class="fb-xp">+${fb.gained} XP</span>` : ''}</div>
          ${fb.ok ? '' : `<div class="fb-answer">Правильный ответ: <b>${fb.correct}</b></div>`}
          ${fb.solution ? `<div class="fb-text">${fb.solution}</div>` : ''}
          ${fb.outro ? `<div class="fb-text fb-outro">🎓 ${fb.outro}</div>` : ''}
          ${fb.lostHeart ? `<div class="fb-note">${spilledText(session.hearts)}</div>` : ''}
          ${fb.requeue ? '<div class="fb-note">Эта задача ещё вернётся в конце урока.</div>' : ''}
        </div>
        <button class="btn ${fb.ok ? 'ok' : 'bad'}" data-act="next">Дальше</button>
      </footer>`;
  }

  function render() {
    const q = session.view;
    root.innerHTML = `
      ${topHtml()}
      <main class="lesson-body">
        ${
          q.context
            ? `<div class="context"><div class="context-label">Задача по шагам</div>${q.context}</div>
               <div class="step-label">Шаг ${q.stepNo} из ${q.stepCount}</div>`
            : ''
        }
        <div class="question">
          <div class="mascot">${MASCOT_HEAD}</div>
          <div class="bubble">${q.q}</div>
        </div>
        ${session.item.task.written ? '<p class="written-note"><span aria-hidden="true">✍️</span><span>Реши письменно, с обоснованием: сначала на листе, потом впиши ответ.</span></p>' : ''}
        ${answerHtml(q)}
        <div class="hints">${ui.hints.map(h => `<div class="hint">💡 ${h}</div>`).join('')}</div>
      </main>
      ${footHtml(q)}`;
    const input = root.querySelector('.num-input:not([disabled])');
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    // mousedown отменяется, чтобы поле не теряло фокус: иначе на телефоне закроется клавиатура.
    const space = root.querySelector('[data-act="space"]:not([disabled])');
    if (space) space.onmousedown = e => e.preventDefault();
  }

  /** Кнопка «пробел»: вставить пробел на место курсора. */
  function addSpace() {
    const input = root.querySelector('.num-input:not([disabled])');
    if (!input) return;
    input.setRangeText(' ', input.selectionStart, input.selectionEnd, 'end');
    ui.input = input.value;
    input.focus();
  }

  /** Почему ввод — ещё не ответ; '' — можно проверять. Такая проверка попытку не тратит. */
  function inputProblem(q) {
    if (q.type === 'number' && parseNumber(ui.input) === null) return 'Здесь нужно ввести число';
    if (q.type === 'numbers' && (parseNumbers(ui.input)?.length ?? 0) < 2) return 'Впиши несколько чисел через пробел';
    return '';
  }

  function select(i) {
    if (ui.fb || i >= ui.options.length) return;
    ui.selected = i;
    root.querySelectorAll('.opt').forEach((b, j) => b.classList.toggle('sel', j === i));
    root.querySelector('[data-act="check"]').disabled = false;
    sfx('tap');
  }

  function check() {
    if (ui.fb || !hasAnswer()) return;
    const q = session.view;
    const problem = inputProblem(q);
    if (problem) {
      const input = root.querySelector('.num-input');
      input.classList.remove('shake');
      void input.offsetWidth; // перезапуск анимации
      input.classList.add('shake');
      toast(problem);
      return;
    }
    const r = session.answer(q.type === 'choice' ? ui.options[ui.selected] : ui.input);
    if (r.record) recordAnswer({ ...r.record, review: session.kind === 'review' });
    ui.fb = { ...r, title: anyOf(r.ok ? PRAISE : COMFORT) };
    sfx(r.ok ? 'ok' : 'bad');
    if (r.ok && COMBO_MARKS.includes(r.combo)) toast(`🔥 ${r.combo} подряд!`);
    render();
    root.querySelector('.lesson-foot').scrollIntoView({ block: 'end', behavior: 'smooth' });
  }

  function next() {
    if (!ui.fb) return;
    if (session.next() !== 'active') {
      const summary = session.summary();
      // «Весь курс» считается по урокам полного курса, какая бы линия ни была выбрана
      const reward = finishLesson(summary, { courseIds: lessonOrder });
      go('result', { summary, reward });
      return;
    }
    ui = freshUi();
    render();
    window.scrollTo(0, 0);
  }

  function hint() {
    const h = session.hint();
    if (!h) return;
    ui.hints.push(h);
    render();
    root.querySelector('.hint:last-child').scrollIntoView({ block: 'nearest' }); // не под нижней панелью
  }

  function quit() {
    confirmSheet({
      title: 'Выйти из урока?',
      text: 'Очки за этот урок не сохранятся.',
      yes: 'Выйти',
      no: 'Остаться',
      danger: true,
      onYes: () => go('home'),
    });
  }

  root.onclick = e => {
    const opt = e.target.closest('[data-opt]');
    if (opt) return select(Number(opt.dataset.opt));
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'check') check();
    else if (act === 'next') next();
    else if (act === 'hint') hint();
    else if (act === 'space') addSpace();
    else if (act === 'quit') quit();
  };

  root.oninput = e => {
    if (!e.target.matches('.num-input')) return;
    ui.input = e.target.value;
    root.querySelector('[data-act="check"]').disabled = !hasAnswer();
  };

  // Клавиатура: Enter — проверить / дальше, цифры 1–9 — выбрать вариант.
  const onKey = e => {
    if (sheetOpen() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (ui.fb) next();
      else check();
    } else if (!ui.fb && session.view?.type === 'choice' && /^[1-9]$/.test(e.key)) {
      e.preventDefault();
      select(Number(e.key) - 1);
    }
  };
  document.addEventListener('keydown', onKey);

  render();
  window.scrollTo(0, 0); // фокус в поле прокручивает страницу: условие читают с начала
  return () => document.removeEventListener('keydown', onKey);
}
