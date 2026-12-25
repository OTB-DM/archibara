// Экран урока: вопрос, ответ, мгновенная обратная связь.

import { parseNumber, parseNumbers } from '../session.js';
import { recordAnswer, countFixed } from '../store.js';
import { ensureQuests, endSession } from '../flow.js';
import { go } from '../nav.js';
import { confirmSheet, sheetOpen, drops, mascotMood, preloadMoods, focusAnswer, typingAnswer, MASCOT_JOY } from '../ui.js';
import { sfx, toast, confetti } from '../fx.js';
import { pickPraise, GIVE_UP, WARMUP_TEXTS, comeBack } from '../praise.js';
import { shuffle, esc, plural, splitAsk } from '../util.js';

const PRAISE = ['Верно!', 'Эврика!', 'Отлично!', 'Точно!', 'Так держать!', 'Блестяще!', 'В яблочко!'];
const COMFORT = ['Не совсем…', 'Давай разберёмся'];
// Сколько большую похвалу нельзя закрыть: иначе ребёнок закроет её не читая. Укоротить может только тест.
const { cheer: CHEER } = { cheer: 1500, ...globalThis.__archibaraTimers };
const COMBO_MARKS = [5, 10, 15, 20];
const spilledText = left =>
  left ? `Капля пролилась. ${plural(left, 'Осталась', 'Осталось', 'Осталось')} ${left} ${plural(left, 'капля', 'капли', 'капель')}.` : 'Пролилась последняя капля.';
const anyOf = arr => arr[Math.floor(Math.random() * arr.length)];
/** Условие, где вопрос стоит своей строкой. Текст тот же: вопрос только обёрнут. */
function questionHtml(html) {
  const parts = splitAsk(html);
  if (!parts) return html;
  const [before, ask, after] = parts;
  return `${before}<span class="ask ${before.trim() ? '' : 'first'}">${ask}</span>${after}`;
}

export function lessonScreen(root, { session }) {
  let ui = freshUi();
  let extraCoins = 0; // монеты за задачи, которые ушли из «работы над ошибками»: они уже начислены

  const moved = { quests: [], chest: false }; // что исправленные ошибки уже сделали в поручениях

  const cheers = []; // какие большие похвалы в этом занятии уже были
  let cheer = null; // большая похвала на экране
  let cheerTimer = 0; // пока идёт, закрыть её нельзя
  let lockedTill = 0; // второй тап после закрытия не должен попасть в «Дальше»

  function freshUi() {
    const q = session.view;
    return {
      options: q.type === 'choice' ? (q.keepOrder ? [...q.options] : shuffle(q.options)) : null,
      selected: null,
      input: '',
      hints: [],
      fb: null, // результат проверки или «Пока не знаю»; пока его нет — ждём ответа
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
        <button class="icon-btn" data-act="quit" data-back aria-label="${{ review: 'Закончить', warmup: 'Выйти из разминки' }[session.kind] ?? 'Выйти из урока'}">✕</button>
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
    const mark = locked ? (ui.fb.ok ? 'right' : ui.fb.gaveUp ? '' : 'wrong') : ui.left && session.wasTried(ui.input) ? 'wrong' : '';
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
      // «Пока не знаю» — отдельной строкой над кнопками: второй тап по ним или по «Дальше» на неё не попадёт
      const mayGiveUp = session.canGiveUp;
      return `
        <footer class="lesson-foot ${mayGiveUp ? 'two-rows' : ''}">
          ${mayGiveUp ? `<button class="btn give-up" data-act="giveup">${GIVE_UP.button}</button>` : ''}
          ${total ? `<button class="btn ghost" data-act="hint" ${left ? '' : 'disabled'}>💡 Подсказка${left > 1 ? ` · ${left}` : ''}</button>` : '<span></span>'}
          <button class="btn" data-act="check" ${hasAnswer() ? '' : 'disabled'}>Проверить</button>
        </footer>`;
    }
    const look = fb.ok ? 'ok' : fb.gaveUp ? 'calm' : 'bad';
    return `
      <footer class="lesson-foot ${look}">
        <div class="fb">
          <div class="fb-title">${{ ok: '✓', bad: '✗', calm: '🔎' }[look]} ${fb.title}${fb.gained ? `<span class="fb-xp">+${fb.gained} XP</span>` : ''}</div>
          ${fb.ok ? '' : `<div class="fb-answer">Правильный ответ: <b>${fb.correct}</b></div>`}
          ${fb.solution ? `<div class="fb-text">${fb.solution}</div>` : ''}
          ${fb.outro ? `<div class="fb-text fb-outro">🎓 ${fb.outro}</div>` : ''}
          ${fb.lostHeart ? `<div class="fb-note">${spilledText(session.hearts)}</div>` : ''}
          ${!fb.ok && !fb.lostHeart ? `<div class="fb-note">${comeBack(1)}</div>` : ''}
        </div>
        <button class="btn ${look}" data-act="next">Дальше</button>
      </footer>`;
  }

  function render() {
    const q = session.view;
    const { task } = session.item;
    const typing = typingAnswer();
    // После ошибки в выборе подсказки стоят над вариантами: под длинным списком их было бы не видно. Поле ответа короткое,
    // а с открытой клавиатурой оно должно остаться на экране — там подсказка всегда под ним.
    const hintsFirst = q.type === 'choice' && ui.left > 0;
    const hints = `<div class="hints ${hintsFirst ? 'first' : ''}">${ui.hints.map(h => `<div class="hint">💡 ${h}</div>`).join('')}</div>`;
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
          <div class="mascot">${mascotMood(ui.fb ? (ui.fb.ok ? 'joy' : 'care') : ui.left ? 'care' : 'think')}</div>
          <div class="bubble">${questionHtml(q.q)}</div>
        </div>
        ${
          task.written
            ? '<p class="written-note"><span aria-hidden="true">✍️</span><span>Реши письменно, с обоснованием: сначала на листе, потом впиши ответ.</span></p>'
            : task.level === 3
              ? '<p class="hard-note"><span aria-hidden="true">⛰️</span><span>Не спеши, возьми листок</span></p>'
              : ''
        }
        ${ui.left && !ui.fb ? `<p class="retry-note" role="alert">Не сошлось. Проверь решение — ${plural(ui.left, 'осталась', 'остались', 'осталось')} ${ui.left} ${plural(ui.left, 'попытка', 'попытки', 'попыток')}.</p>` : ''}
        ${hintsFirst ? hints + answerHtml(q) : answerHtml(q) + hints}
      </main>
      ${footHtml(q)}`;
    const input = root.querySelector('.num-input:not([disabled])');
    if (input) {
      if (focusAnswer(typing)) {
        input.focus();
        // Неверное число выделено: новая цифра его заменит. Несколько чисел не выделяем — «пробел» стёр бы всё.
        const replace = q.type === 'number' && session.wasTried(ui.input);
        input.setSelectionRange(replace ? 0 : input.value.length, input.value.length);
      }
      // mousedown отменяется, чтобы поле не теряло фокус: иначе на телефоне закроется клавиатура.
      root.querySelectorAll('[data-act="space"], [data-act="check"], [data-act="hint"], [data-act="giveup"]').forEach(b => (b.onmousedown = e => e.preventDefault()));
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
    take(session.answer(q.type === 'choice' ? ui.options[ui.selected] : ui.input));
  }

  /** «Пока не знаю»: сразу ответ и разбор. Набранное и выбранное, но не проверенное, ответом не считается. */
  function giveUp() {
    const r = session.giveUp();
    if (!r) return;
    ui.selected = null;
    ui.input = r.correct;
    take(r);
  }

  /** Записать результат и показать его: следующую попытку, разбор или похвалу. */
  function take(r) {
    let gone = false;
    let mastered = '';
    if (r.record) {
      const coins = recordAnswer({ ...r.record, review: session.kind === 'review' });
      extraCoins += coins;
      gone = coins > 0; // монету даёт только задача, ушедшая из очереди насовсем
      if (coins) mastered = `Задача усвоена! +${coins} ${plural(coins, 'монета', 'монеты', 'монет')}`;
    }
    if (session.kind === 'review' && r.feat && !r.feat.guessed) {
      ensureQuests();
      const now = countFixed(session.item.key);
      moved.quests.push(...now.quests);
      moved.chest ||= now.chest;
    }
    const praise = pickPraise({ kind: session.kind, feat: r.feat, gone, given: cheers });
    // на большой похвале это отметка: всплывашка легла бы на рисунок
    if (mastered && !praise?.slot) toast(mastered);
    sfx(praise?.slot ? 'win' : r.ok ? 'ok' : r.gaveUp ? 'tap' : 'bad');
    if (r.retry) {
      ui.left = r.left;
      ui.selected = null;
      if (r.hint) ui.hints.push(r.hint);
      render();
      root.querySelector('.hint:last-child')?.scrollIntoView({ block: 'nearest' });
      root.querySelector('.retry-note').scrollIntoView({ block: 'nearest' }); // не помещается всё — важнее строка о попытках и поле под ней
      return;
    }
    ui.fb = { ...r, title: praise?.title ?? (r.gaveUp ? GIVE_UP.title : anyOf(r.ok ? PRAISE : COMFORT)) };
    if (r.ok && !praise?.slot && COMBO_MARKS.includes(r.combo)) toast(`🔥 ${r.combo} подряд!`);
    render();
    root.querySelector('.lesson-foot').scrollIntoView({ block: 'end', behavior: 'smooth' });
    if (praise?.slot) openCheer({ ...praise, chips: mastered ? [mastered, ...praise.chips] : praise.chips }, r.gained);
  }

  /** Большая похвала поверх урока. Под ней остаётся разбор задачи: к нему ребёнок вернётся, закрыв похвалу. */
  function openCheer({ slot, title, text, chips }, gained) {
    cheers.push(slot);
    cheer = document.createElement('div');
    cheer.className = 'cheer';
    cheer.setAttribute('role', 'dialog');
    cheer.setAttribute('aria-modal', 'true');
    cheer.setAttribute('aria-labelledby', 'cheer-title');
    cheer.setAttribute('aria-describedby', 'cheer-text');
    cheer.style.setProperty('--hold', `${CHEER}ms`);
    cheer.innerHTML = `
      <div class="cheer-rays" aria-hidden="true"></div>
      <div class="cheer-card">
        <div class="cheer-mascot">${MASCOT_JOY}</div>
        <h2 id="cheer-title">${title}</h2>
        <p id="cheer-text">${text}</p>
        <div class="cheer-chips">${chips.map(c => `<span>${c}</span>`).join('')}<span class="xp">+${gained} XP</span></div>
        <button class="btn big" data-act="cheer" aria-disabled="true">Ура, дальше!</button>
      </div>`;
    root.append(cheer);
    const button = cheer.querySelector('.btn');
    cheerTimer = setTimeout(() => {
      cheerTimer = 0;
      cheer.classList.add('ready');
      button.removeAttribute('aria-disabled');
    }, CHEER);
    button.focus({ preventScroll: true });
    confetti();
  }
  function closeCheer() {
    if (cheerTimer) return;
    cheer.remove();
    cheer = null;
    lockedTill = performance.now() + Math.min(CHEER, 350);
    root.querySelector('[data-act="next"]').focus({ preventScroll: true });
  }

  function next() {
    if (!ui.fb || performance.now() < lockedTill) return;
    if (session.next() !== 'active') return finish();
    ui = freshUi();
    render();
    window.scrollTo(0, 0);
  }

  function finish() {
    const summary = session.summary();
    const reward = endSession(summary);
    go('result', {
      summary,
      reward: {
        ...reward,
        coins: reward.coins + extraCoins,
        quests: [...new Set([...moved.quests, ...reward.quests])],
        chest: moved.chest || reward.chest,
      },
    });
  }

  function hint() {
    const h = session.hint();
    if (!h) return;
    ui.hints.push(h);
    render();
    root.querySelector('.hint:last-child').scrollIntoView({ block: 'nearest' }); // не под нижней панелью
  }

  function quit() {
    // Ответы «работы над ошибками» уже записаны, терять нечего — и спрашивать не о чем.
    if (session.kind === 'review') return session.leave() ? finish() : go('home');
    const warmup = session.kind === 'warmup';
    confirmSheet({
      title: warmup ? WARMUP_TEXTS.quit : 'Выйти из урока?',
      text: warmup ? WARMUP_TEXTS.quitText : 'Очки за этот урок не сохранятся.',
      yes: 'Выйти',
      no: 'Остаться',
      danger: true,
      onYes: () => go('home'),
    });
  }

  root.onclick = e => {
    if (cheer) return closeCheer();
    const opt = e.target.closest('[data-opt]');
    if (opt) return select(Number(opt.dataset.opt));
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'check') check();
    else if (act === 'next') next();
    else if (act === 'hint') hint();
    else if (act === 'giveup') giveUp();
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
    if (e.key === 'Enter' && e.repeat) e.preventDefault(); // удержанный Enter нажимал бы кнопку в фокусе без конца
    if (cheer) {
      if (!['Enter', ' ', 'Escape', 'Tab'].includes(e.key)) return;
      e.preventDefault(); // и фокус не уходит под похвалу
      if (e.key !== 'Tab' && !e.repeat) closeCheer();
      return;
    }
    if (sheetOpen() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter') {
      if (e.target.closest?.('[data-act="giveup"]')) return; // Enter на самой кнопке её и нажимает
      e.preventDefault();
      if (ui.fb) next();
      else check();
    } else if (!ui.fb && session.view?.type === 'choice' && /^[1-9]$/.test(e.key)) {
      e.preventDefault();
      select(Number(e.key) - 1);
    }
  };
  document.addEventListener('keydown', onKey);

  preloadMoods();
  render();
  window.scrollTo(0, 0); // фокус в поле прокручивает страницу: условие читают с начала
  return () => {
    clearTimeout(cheerTimer);
    document.removeEventListener('keydown', onKey);
  };
}
