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
const { scene: PAUSE } = { scene: 700, ...globalThis.__archibaraTimers };
const FLIGHT = 600;

export function sceneScreen(root, { lesson }) {
  const scene = sceneOf(lesson.id);
  const { color } = currentTrack().units.find(u => u.id === lesson.unit);
  let now = scene.start();
  let shown = null; // что сейчас на экране
  let lockedTill = 0;

  // Каркас рисуется один раз: пересозданную область role="status" программы чтения с экрана не объявляют.
  root.style.setProperty('--c', color);
  root.innerHTML = `
    <header class="lesson-top">
      <button class="icon-btn" data-scene="quit" aria-label="Выйти из урока">✕</button>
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
    if (v.say !== shown?.say) {
      say.textContent = v.say;
      lockedTill = performance.now() + PAUSE;
    }
    art.innerHTML = v.art;
    next.hidden = !v.go;
    next.textContent = v.go ?? '';
    el('.bar-fill').style.width = `${Math.round((100 * v.at) / v.of)}%`;
    shown = v;
    // нажатая кнопка исчезла вместе с рисунком — фокус остаётся на том же действии или переходит к доступному
    const target = (focused && root.querySelector(`[data-act="${focused}"]:not([disabled], [hidden])`)) || (v.go ? next : art.querySelector('[data-act]:not([disabled])'));
    target?.focus({ preventScroll: true });
    if (from) fly(from, placeOf(v.fly.to));
  }

  /** Предмет перелетает с прежнего места на новое. Правило reduced-motion из стилей на animate() не действует. */
  function fly(from, thing) {
    if (!thing || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = thing.getBoundingClientRect();
    if (!to.width) return;
    thing.style.zIndex = 2;
    thing.animate(
      [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width})` }, { transform: 'none' }],
      { duration: FLIGHT, easing: 'ease-in-out' },
    );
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
    if (!act || performance.now() < lockedTill) return;
    if (act === 'go' && shown.last) {
      state.seenTheory[cardsKey(lesson.id)] = true;
      save();
      sfx('tap');
      return toTasks();
    }
    const after = scene.next(now, act);
    if (!after) return;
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
    document.removeEventListener('keydown', onKey);
    root.style.removeProperty('--c');
  };
}
