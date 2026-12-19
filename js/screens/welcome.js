import { state, save } from '../store.js';
import { go } from '../nav.js';
import { MASCOT, PROGRESS_FILE_INPUT, bindProgressFile } from '../ui.js';
import { sfx } from '../fx.js';

export const GOALS = [
  [30, 'Лёгкая'],
  [50, 'Обычная'],
  [100, 'Серьёзная'],
];

export function goalSeg(current) {
  return `<div class="seg" data-seg="goal">${GOALS.map(
    ([xp, label]) => `<button class="${xp === current ? 'on' : ''}" data-goal="${xp}">${label}<small>${xp} XP в день</small></button>`,
  ).join('')}</div>`;
}

export function welcomeScreen(root) {
  let goal = state.dailyGoal;
  root.innerHTML = `
    <main class="welcome">
      <div class="welcome-mascot">${MASCOT}</div>
      <h1>Привет! Я Архибара</h1>
      <p class="muted">Однажды Архимед сел в ванну, понял, как проверить корону царя, и закричал: «Эврика!»
        Будем вместе решать хитрые олимпиадные задачи — понемногу, но каждый день.</p>
      <label class="field">
        <span>Как тебя зовут?</span>
        <input class="text-input" id="name" maxlength="20" autocomplete="off" placeholder="Твоё имя" />
      </label>
      <div class="field">
        <span>Цель на день</span>
        ${goalSeg(goal)}
      </div>
      <button class="btn big" id="start" disabled>Поехали!</button>
      <button class="btn ghost small" data-act="import">📂 У меня есть файл прогресса</button>
      ${PROGRESS_FILE_INPUT}
    </main>`;

  const name = root.querySelector('#name');
  const start = root.querySelector('#start');
  const begin = () => {
    const value = name.value.trim();
    if (!value) return;
    state.name = value;
    state.dailyGoal = goal;
    save();
    sfx('ok');
    go('home');
  };

  root.oninput = () => (start.disabled = !name.value.trim());
  root.onclick = e => {
    const g = e.target.closest('[data-goal]');
    if (g) {
      goal = Number(g.dataset.goal);
      root.querySelectorAll('[data-goal]').forEach(b => b.classList.toggle('on', b === g));
    } else if (e.target === start) begin();
    else if (e.target.closest('[data-act="import"]')) root.querySelector('#import-file').click();
  };
  // Загрузка файла прогресса без ввода имени: для переезда и для нового устройства
  bindProgressFile(root.querySelector('#import-file'), () => go(state.name ? 'home' : 'welcome'));
  name.onkeydown = e => {
    if (e.key === 'Enter') begin();
  };
  name.focus();
}
