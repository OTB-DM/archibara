// Сцена перед уроком: реплика Архибары, рисунок, действие ребёнка. Что показать, решает сцена (content/scenes.js),
// а время, перелёт предметов, фокус и запись «досмотрел» — здесь.

import { sceneOf, cardsKey } from '../../content/scenes.js';
import { state, save } from '../store.js';
import { currentTrack, startLesson, sceneSeen } from '../flow.js';
import { go } from '../nav.js';
import { shade, MASCOT_HEAD } from '../ui.js';
import { sfx } from '../fx.js';
import { esc } from '../util.js';

// Пауза после смены реплики: быстрый второй тап не перескакивает экран. Укоротить её может только тест.
// HOLD — сколько главную реплику нельзя закрыть: иначе ребёнок закроет её не читая.
// AGAIN — сколько не считается повторный тап по тому же предмету там, где повтор — ошибка (once).
const { scene: PAUSE, flight: FLIGHT, hold: HOLD, again: AGAIN } = { scene: 700, flight: 600, hold: 3000, again: 500, ...globalThis.__archibaraTimers };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function sceneScreen(root, { lesson }) {
  const scene = sceneOf(lesson.id);
  const { color } = currentTrack().units.find(u => u.id === lesson.unit);
  let now = scene.start();
  let shown = null; // что сейчас на экране
  let lockedTill = 0;
  let tapped = { act: null, till: 0 }; // последний сделанный ход
  let keyTimer = 0; // главная реплика ждёт, пока предмет долетит, а потом — пока её прочтут
  let keyOpen = null; // главная реплика на экране

  // Каркас рисуется один раз: пересозданную область role="status" программы чтения с экрана не объявляют.
  root.style.setProperty('--c', color);
  root.innerHTML = `
    <header class="lesson-top">
      <button class="icon-btn" data-scene="quit" data-back aria-label="Выйти из урока">✕</button>
      <div class="bar"><div class="bar-fill"></div></div>
      ${sceneSeen(lesson.id) ? '<button class="link scene-skip" data-scene="skip">Пропустить</button>' : ''}
    </header>
    <main class="scene-body" aria-label="${esc(lesson.title)}">
      <div class="question">
        <div class="mascot">${MASCOT_HEAD}</div>
        <p class="bubble" role="status"></p>
      </div>
      <div class="scene-art"></div>
    </main>
    <footer class="scene-foot"><button class="btn big" data-act="go" style="--btn:${color}; --btn-d:${shade(color)}"></button></footer>`;
  const el = sel => root.querySelector(sel);
  const [say, art, next] = [el('.bubble'), el('.scene-art'), el('.scene-foot .btn')];
  const placeOf = at => art.querySelector(`[data-at="${at}"]`);

  function draw() {
    const v = scene.view(now);
    const from = v.fly && shown ? placeOf(v.fly.from)?.getBoundingClientRect() : null;
    const focused = document.activeElement?.closest?.('[data-act]')?.dataset.act;
    const fresh = v.say !== shown?.say;
    if (fresh) {
      say.textContent = v.say;
      lockedTill = performance.now() + PAUSE;
    }
    art.innerHTML = v.art;
    next.hidden = !v.go;
    next.textContent = v.go ?? '';
    el('.bar-fill').style.width = `${Math.round((100 * v.at) / v.of)}%`;
    shown = v;
    refocus(focused);
    const flying = !!from && fly(from, placeOf(v.fly.to));
    const turning = !!v.turn && turn(placeOf(v.turn));
    if (!fresh) return;
    const wait = flying || turning ? FLIGHT : 0;
    if (v.key) keyTimer = setTimeout(openKey, wait);
    else jump(wait);
  }

  function refocus(focused) {
    // нажатая кнопка исчезла вместе с рисунком — фокус остаётся на том же действии или переходит к доступному
    const target = (focused && root.querySelector(`[data-act="${focused}"]:not([disabled], [hidden])`)) || (shown.go ? next : art.querySelector('[data-act]:not([disabled])'));
    target?.focus({ preventScroll: true });
  }

  /** Обычная реплика сменилась — подпрыгивает, когда предмет уже долетел. */
  function jump(delay) {
    if (calm()) return;
    say.animate([{ transform: 'none' }, { transform: 'scale(1.04)', background: 'var(--gold-l)', borderColor: 'var(--gold)' }, { transform: 'none' }], { duration: 600, delay, easing: 'ease-in-out' });
  }

  /** Главная реплика: рисунок темнеет, Архибара говорит в центре экрана. Уходит только по нажатию. */
  function openKey() {
    keyTimer = 0;
    keyOpen = document.createElement('button');
    keyOpen.className = 'scene-key';
    keyOpen.dataset.scene = 'key';
    keyOpen.innerHTML = `<span class="scene-key-card"><span class="mascot">${MASCOT_HEAD}</span><span class="scene-key-say">${esc(shown.say)}</span><span class="btn big" style="--btn:${color}; --btn-d:${shade(color)}">Понятно!</span></span>`;
    // кнопка заполняется цветом: видно, что надо подождать
    keyOpen.style.setProperty('--hold', `${HOLD}ms`);
    keyOpen.setAttribute('aria-disabled', 'true');
    root.append(keyOpen);
    keyTimer = setTimeout(() => {
      keyTimer = 0;
      keyOpen.classList.add('ready');
      keyOpen.removeAttribute('aria-disabled');
    }, HOLD);
    keyOpen.focus({ preventScroll: true });
  }
  function closeKey() {
    keyOpen.remove();
    keyOpen = null;
    lockedTill = performance.now() + PAUSE / 2; // второй тап не должен попасть в рисунок под репликой
    refocus();
  }

  /** Предмет перелетает с прежнего места на новое. Правило reduced-motion из стилей на animate() не действует. */
  function fly(from, thing) {
    if (!thing || calm()) return false;
    const to = thing.getBoundingClientRect();
    if (!to.width) return false;
    thing.style.zIndex = 2;
    thing.animate(
      [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width})` }, { transform: 'none' }],
      { duration: FLIGHT, easing: 'ease-in-out' },
    );
    return true;
  }

  /** Предмет докручивается на месте: четверть оборота по часовой стрелке. Нарисован он уже в новом положении. */
  function turn(thing) {
    if (!thing || calm()) return false;
    const transformOrigin = '50% 50%'; // у рисунков сцены в стилях — левый верхний угол, он нужен перелёту
    thing.animate([{ transform: 'rotate(-90deg)', transformOrigin }, { transform: 'none', transformOrigin }], { duration: FLIGHT, easing: 'ease-in-out' });
    return true;
  }

  function toTasks() {
    // второй тап по «К задачам!» не должен нажать «Подсказку», которая окажется на том же месте
    const swallow = e => {
      e.stopPropagation();
      e.preventDefault();
    };
    document.addEventListener('click', swallow, true);
    setTimeout(() => document.removeEventListener('click', swallow, true), Math.min(PAUSE, 400));
    startLesson(lesson);
  }

  root.onclick = e => {
    const button = e.target.closest('button');
    if (button?.dataset.scene === 'quit') return go('home');
    if (button?.dataset.scene === 'skip') return toTasks();
    const act = button?.dataset.act;
    if (performance.now() < lockedTill) return;
    if (keyTimer) return;
    if (button?.dataset.scene === 'key') return closeKey();
    if (!act || keyOpen) return;
    if (act === 'go' && shown.last) {
      state.seenTheory[cardsKey(lesson.id)] = true;
      save();
      sfx('tap');
      return toTasks();
    }
    // палец сработал дважды: реплика та же, паузы нет, и второй тап вышел бы ошибкой, которой ребёнок не делал
    if (shown.once && act === tapped.act && performance.now() < tapped.till) return;
    const after = scene.next(now, act);
    if (!after) return;
    tapped = { act, till: performance.now() + AGAIN };
    now = after;
    sfx('tap');
    draw();
  };

  // удержанный Enter нажимал бы кнопку без конца
  const onKey = e => {
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
  };
  document.addEventListener('keydown', onKey);
  draw();
  return () => {
    clearTimeout(keyTimer);
    document.removeEventListener('keydown', onKey);
    root.style.removeProperty('--c');
  };
}
