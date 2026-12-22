// Экран урока: вопрос, ответ, мгновенная обратная связь.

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
  let extraCoins = 0; // монеты за задачи, которые ушли из «работы над ошибками»: они уже начислены

  function freshUi() {
    const q = session.view;
    return {
      options: q.type === 'choice' ? (q.keepOrder ? [...q.options] : shuffle(q.options)) : null,
      selected: null,
      input: '',
      hints: [],
      fb: null, // результат проверки; пока его нет — ждём ответа
      left: 0, // сколько попыток осталось после ошибки; 0 — ошибок на этом вопросе не было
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
          const tried = session.wasTried(o);
          let cls = i === ui.selected ? 'sel' : tried ? 'dim tried' : '';
          if (locked) cls = o === q.answer ? 'right' : i === ui.selected ? 'wrong' : 'dim';
          return `<button class="opt ${cls}" data-opt="${i}" ${locked || tried ? 'disabled' : ''}><span class="key">${tried && !locked ? '✗' : i + 1}</span><span>${o}</span></button>`;
        })
        .join('')}</div>`;
    }
    const mark = locked ? (ui.fb.ok ? 'right' : 'wrong') : ui.left && session.wasTried(ui.input) ? 'wrong' : '';
    const many = q.type === 'numbers';
    const field = `<input class="num-input ${mark}" type="text" inputmode="numeric" autocomplete="off" autocapitalize="off" spellcheck="false"
              placeholder="${q.clock ? 'Часы : минуты' : many ? 'Числа через пробел' : 'Твой ответ'}" value="${esc(ui.input)}" ${locked ? 'disabled' : ''} />`;
    // На цифровой клавиатуре iPhone нет ни пробела, ни двоеточия, поэтому у ответа из нескольких чисел знак есть на экране.
    const sign = q.clock ? '<button class="btn ghost colon" aria-label="двоеточие"' : '<button class="btn ghost"';
    return many ? `<div class="num-row">${field}${sign} type="button" data-act="space" ${locked ? 'disabled' : ''}>${q.clock ? ':' : 'пробел'}</button></div>` : field;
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
          ${!fb.ok && !fb.lostHeart ? '<div class="fb-note">Задача придёт ещё раз в «Работе над ошибками».</div>' : ''}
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
        ${ui.left && !ui.fb ? `<p class="retry-note" role="alert">Не сошлось. Проверь решение — ${plural(ui.left, 'осталась', 'остались', 'осталось')} ${ui.left} ${plural(ui.left, 'попытка', 'попытки', 'попыток')}.</p>` : ''}
        ${answerHtml(q)}
        <div class="hints">${ui.hints.map(h => `<div class="hint">💡 ${h}</div>`).join('')}</div>
      </main>
      ${footHtml(q)}`;
    const input = root.querySelector('.num-input:not([disabled])');
    if (input) {
      input.focus();
      // Неверное число выделено: новая цифра его заменит. Несколько чисел не выделяем — «пробел» стёр бы всё.
      const replace = q.type === 'number' && session.wasTried(ui.input);
      input.setSelectionRange(replace ? 0 : input.value.length, input.value.length);
      // mousedown отменяется, чтобы поле не теряло фокус: иначе на телефоне закроется клавиатура.
      root.querySelectorAll('[data-act="space"], [data-act="check"], [data-act="hint"]').forEach(b => (b.onmousedown = e => e.preventDefault()));
    }
  }

  /** Кнопка «пробел» или «:»: вставить знак на место курсора. */
  function addSpace() {
    const input = root.querySelector('.num-input:not([disabled])');
    if (!input) return;
    input.setRangeText(session.view.clock ? ':' : ' ', input.selectionStart, input.selectionEnd, 'end');
    ui.input = input.value;
    input.focus();
  }

  /** Почему ввод — ещё не ответ; '' — можно проверять. Такая проверка попытку не тратит. */
  function inputProblem(q) {
    if (q.type === 'number' && parseNumber(ui.input) === null) return 'Здесь нужно ввести число';
    if (q.clock && parseNumbers(ui.input, true)?.length !== 2) return 'Впиши часы и минуты через двоеточие';
    if (q.type === 'numbers' && !q.clock && (parseNumbers(ui.input)?.length ?? 0) < 2) return 'Впиши несколько чисел через пробел';
    if (q.type !== 'choice' && session.wasTried(ui.input)) return 'Такой ответ уже был — он не подошёл';
    return '';
  }

  function select(i) {
    if (ui.fb || i >= ui.options.length || session.wasTried(ui.options[i])) return;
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
    if (r.record) {
      const coins = recordAnswer({ ...r.record, review: session.kind === 'review' });
      extraCoins += coins;
      if (coins) toast(`Задача усвоена! +${coins} ${plural(coins, 'монета', 'монеты', 'монет')}`);
    }
    sfx(r.ok ? 'ok' : 'bad');
    if (r.retry) {
      ui.left = r.left;
      ui.selected = null;
      render();
      root.querySelector('.retry-note').scrollIntoView({ block: 'nearest' });
      return;
    }
    ui.fb = { ...r, title: anyOf(r.ok ? PRAISE : COMFORT) };
    if (r.ok && COMBO_MARKS.includes(r.combo)) toast(`🔥 ${r.combo} подряд!`);
    render();
    root.querySelector('.lesson-foot').scrollIntoView({ block: 'end', behavior: 'smooth' });
  }

  function next() {
    if (!ui.fb) return;
    if (session.next() !== 'active') {
      const summary = session.summary();
      const reward = finishLesson(summary);
      go('result', { summary, reward: { ...reward, coins: reward.coins + extraCoins } });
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
    e.target.classList.remove('wrong');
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
