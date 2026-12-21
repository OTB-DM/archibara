// Профиль: статистика, достижения, настройки и раздел для родителей.

import { units, tracks } from '../../content/index.js';
import { state, save, level, currentStreak, lastDays, isDone, ACHIEVEMENTS, resetAll, exportData, hasPin } from '../store.js';
import { currentTrack } from '../flow.js';
import { go } from '../nav.js';
import { topbar, tabbar, openSheet, confirmSheet, PROGRESS_FILE_INPUT, bindProgressFile } from '../ui.js';
import { esc, plural, todayStr } from '../util.js';
import { goalSeg } from './welcome.js';
import { pinSheet, askPin, withPin } from './paper.js';
import { FEATURES, BUILD } from '../edition.js';

const WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const weekday = date => {
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
};

export function profileScreen(root) {
  // Состояние читается и пишется только через state.…: другая вкладка может заменить его целиком (js/app.js),
  // и ссылка, снятая при отрисовке, писала бы в прежний объект.
  const lvl = level();
  // Уроки считаются по выбранной линии — и пройденные, и все.
  const track = currentTrack();
  const done = track.order.filter(isDone).length;
  const acc = state.stats.answers ? Math.round((100 * state.stats.correct) / state.stats.answers) : 0;
  const days = lastDays(7);
  const top = Math.max(state.dailyGoal, ...days.map(d => d.xp));
  const today = todayStr();

  // Точность ведётся по темам, а не по линиям: темы полного курса, затем темы, которые есть только в линии 2 класса;
  // каждая один раз.
  const seen = new Set();
  const topicRows = [...units, ...tracks.grade2.units]
    .filter(u => !seen.has(u.topic) && seen.add(u.topic))
    .map(u => {
      const t = state.topics[u.topic];
      const pct = t?.n ? Math.round((100 * t.ok) / t.n) : null;
      return `
        <div class="topic-row">
          <div class="topic-name">${u.icon} ${esc(u.title)}</div>
          <div class="topic-bar"><div style="width:${pct ?? 0}%; background:${u.color}"></div></div>
          <div class="topic-pct">${pct === null ? '—' : `${pct}%`}</div>
        </div>`;
    })
    .join('');

  const switchHtml = (key, label, hint = '') => `
    <label class="switch-row">
      <span>${label}${hint ? `<small>${hint}</small>` : ''}</span>
      <input type="checkbox" data-setting="${key}" ${state.settings[key] ? 'checked' : ''} />
      <span class="switch"></span>
    </label>`;

  root.innerHTML = `
    ${topbar()}
    <main class="page">
      <section class="card profile-head">
        <div class="avatar">${esc((state.name || '?')[0].toUpperCase())}</div>
        <div class="profile-id">
          <div class="profile-name">${esc(state.name)} <button class="link" data-act="rename" aria-label="Изменить имя">✏️</button></div>
          <div class="muted">Уровень ${lvl}</div>
          <div class="level-bar"><div style="width:${state.xp % 100}%"></div></div>
          <div class="muted small">${100 - (state.xp % 100)} XP до уровня ${lvl + 1}</div>
        </div>
      </section>

      <section class="stat-grid">
        <div class="stat"><b>🔥 ${currentStreak()}</b><span>${plural(currentStreak(), 'день', 'дня', 'дней')} подряд<br>рекорд: ${state.streak.best}</span></div>
        <div class="stat"><b>⭐ ${state.xp}</b><span>очков опыта<br>всего</span></div>
        <div class="stat lessons-stat"><b>📚 ${done}/${track.order.length}</b><span>${plural(done, 'урок пройден', 'урока пройдено', 'уроков пройдено')}</span></div>
        <div class="stat"><b>🎯 ${acc}%</b><span>точность<br>ответов: ${state.stats.answers}</span></div>
      </section>

      <section class="card">
        <h3>Последние 7 дней</h3>
        <div class="week">
          ${days
            .map(
              d => `
            <div class="week-day ${d.date === today ? 'today' : ''}">
              <div class="week-val">${d.xp || ''}</div>
              <div class="week-col"><div class="${d.xp >= state.dailyGoal ? 'hit' : ''}" style="height:${Math.round((100 * d.xp) / top)}%"></div></div>
              <div class="week-label">${weekday(d.date)}</div>
            </div>`,
            )
            .join('')}
        </div>
        <div class="muted small">Зелёный столбик — дневная цель (${state.dailyGoal} XP) выполнена.</div>
      </section>

      <section class="card">
        <h3>Точность по темам</h3>
        ${topicRows}
      </section>

      <section class="card">
        <h3>Достижения <span class="muted">${Object.keys(state.achievements).length}/${ACHIEVEMENTS.length}</span></h3>
        <div class="ach-grid">
          ${ACHIEVEMENTS.map(
            a => `
            <div class="ach-item ${state.achievements[a.id] ? 'got' : ''}">
              <div class="ach-icon">${a.icon}</div>
              <div><b>${a.title}</b><small>${a.desc}</small></div>
            </div>`,
          ).join('')}
        </div>
      </section>

      <section class="card">
        <h3>Настройки</h3>
        <div class="field"><span>Цель на день</span>${goalSeg(state.dailyGoal)}</div>
        ${switchHtml('sound', 'Звуки')}
      </section>

      <section class="card parent">
        <h3>Для родителей</h3>
        ${switchHtml('unlockAll', 'Открыть все уроки', 'Можно проходить в любом порядке')}
        <div class="field">
          <span>Линия уроков</span>
          <div class="seg track-seg">${Object.values(tracks)
            .map(t => `<button data-track="${t.id}" class="${t.id === track.id ? 'on' : ''}">${esc(t.title)}</button>`)
            .join('')}</div>
        </div>
        <div class="parent-actions">
          ${FEATURES.parentRewards ? '<button class="btn ghost small" data-act="rewards">🎁 Награды и цены</button>' : ''}
          <button class="btn ghost small" data-act="export">⬇️ Сохранить прогресс в файл</button>
          <button class="btn ghost small" data-act="import">⬆️ Загрузить из файла</button>
          <button class="btn ghost small" data-act="pin">🔑 ${hasPin() ? 'Сменить PIN родителя' : 'Задать PIN родителя'}</button>
          ${FEATURES.journal ? '<button class="btn ghost small" data-act="journal">📒 Журнал проб</button>' : ''}
          <button class="btn ghost small danger" data-act="reset">Сбросить прогресс</button>
        </div>
        ${PROGRESS_FILE_INPUT}
        <p class="muted small">Прогресс хранится в этом браузере. Чтобы перенести его на другое устройство, сохраните файл здесь и загрузите там.</p>
        ${FEATURES.buildNumber ? `<p class="muted small build-line">Сборка ${esc(BUILD)}</p>` : ''}
      </section>
    </main>
    ${tabbar('profile')}`;

  root.onclick = e => {
    const goal = e.target.closest('[data-goal]');
    if (goal) {
      state.dailyGoal = Number(goal.dataset.goal);
      save();
      return go('profile');
    }
    // Линия уроков — своим обработчиком: общий обработчик переключателей пишет в настройку true или false.
    const line = e.target.closest('[data-track]');
    if (line)
      return guarded(() => {
        state.settings.track = line.dataset.track;
        save();
        go('profile');
      });
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'rename') rename();
    else if (act === 'export') download();
    // файл заменяет прогресс, PIN и настройки целиком: в версии для класса — за PIN (с приветствия — без:
    // там нечего терять)
    else if (act === 'import') guarded(() => root.querySelector('#import-file').click());
    else if (act === 'pin') pinSheet(() => go('profile'));
    else if (act === 'journal') withPin(pin => go('journal', { pin, from: 'profile' })); // за PIN; пока его нет — сначала задаётся он
    else if (act === 'rewards') withPin(pin => go('rewards', { pin })); // так же
    else if (act === 'reset')
      guarded(() => confirmSheet({
        title: 'Сбросить весь прогресс?',
        text: `Очки, серия, монеты, пройденные уроки${FEATURES.paper ? ', письменные задачи' : ''}${FEATURES.journal ? ', журнал проб' : ''}${FEATURES.parentRewards ? ', список наград и PIN родителя' : ''} будут удалены. Это нельзя отменить.`,
        yes: 'Сбросить',
        danger: true,
        onYes: () => {
          resetAll();
          go('welcome');
        },
      }));
  };

  root.querySelectorAll('[data-setting]').forEach(box => {
    box.onchange = () => {
      const want = box.checked;
      const apply = () => {
        state.settings[box.dataset.setting] = want;
        save();
      };
      if (box.dataset.setting !== 'unlockAll') return apply(); // «Звуки» — без PIN
      if (!locked()) return apply(); // дома и без PIN — как прежде: сразу, без перерисовки
      // браузер уже переставил переключатель: до верного PIN он стоит как был
      box.checked = !want;
      askPin(() => {
        apply();
        box.checked = want;
      });
    };
  });

  bindProgressFile(root.querySelector('#import-file'), () => go(state.name ? 'profile' : 'welcome'));
}

/** В версии для класса «Открыть все уроки», линия, сброс и загрузка файла — за PIN родителя, если он задан:
 *  от случайных нажатий ребёнка. Дома PIN закрывает письменную часть, журнал и награды, а эти настройки — сразу. */
const locked = () => FEATURES.pinGuardsSettings && hasPin();
function guarded(then) {
  if (locked()) askPin(() => then());
  else then();
}

function rename() {
  const sheet = openSheet(`
    <h3>Как тебя зовут?</h3>
    <input class="text-input" maxlength="20" autocomplete="off" value="${esc(state.name)}" />
    <div class="sheet-actions">
      <button class="btn ghost" data-close>Отмена</button>
      <button class="btn" data-ok>Сохранить</button>
    </div>`);
  const input = sheet.el.querySelector('input');
  const apply = () => {
    const name = input.value.trim();
    if (!name) return;
    state.name = name;
    save();
    go('profile');
  };
  sheet.el.querySelector('[data-ok]').onclick = apply;
  input.onkeydown = e => {
    if (e.key === 'Enter') apply();
  };
  input.focus();
  input.select();
}

function download() {
  const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `archibara-${todayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
