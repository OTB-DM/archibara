// Мастерская Архимеда: сборка механизма из полученных деталей, запуск готового и полка коллекции.
// Правила и подписи — js/workshop.js, рисунки и движение — js/mechanisms.js (грузится здесь по требованию).

import { workshopNow, placePart, questsNow, isDone } from '../store.js';
import { currentTrack } from '../flow.js';
import { PARTS, TEXTS, drawings, drawingsNow, mechToShow } from '../workshop.js';
import { go } from '../nav.js';
import { topbar, tabbar } from '../ui.js';
import { sfx, confetti } from '../fx.js';


export function workshopScreen(root, { mech: wanted } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let gone = false; // экран уже сменили: поздний ответ загрузки рисовать нельзя
  let frame = 0;
  let running = false;

  root.innerHTML = `${topbar()}<main class="page ws"></main>${tabbar('workshop')}`;
  const page = root.querySelector('.ws');

  function draw({ MECHANISMS, picture, mover }) {
    let now = workshopNow();
    const chestReady = questsNow().ready;
    const bossLeft = currentTrack().lessons.some(l => l.boss && !isDone(l.id)); // повтор испытания детали не даёт
    const id = now.mechs.some(m => m.id === wanted && m.open) ? wanted : mechToShow(now);
    const art = MECHANISMS.find(m => m.id === id);
    const mine = () => now.mechs.find(m => m.id === id);
    let phase = art.still;
    let choice = 1;
    let said = false;
    let move = () => {};

    page.innerHTML = `
      <h1 class="ws-title">Мастерская Архимеда</h1>
      <div class="ws-stage"></div>
      <h2 class="ws-name" tabindex="-1">${art.name}</h2>
      <p class="ws-phrase" hidden>${art.phrase}</p>
      <div class="ws-power" role="radiogroup" aria-label="Сила броска" hidden>
        ${(art.choices ?? []).map(c => `<button role="radio">${c}</button>`).join('')}
      </div>
      <button class="btn big ws-run" hidden></button>
      <p class="ws-say" role="status"></p>
      <button class="btn ghost ws-quests" hidden>${chestReady ? TEXTS.toChest : TEXTS.toQuests}</button>
      <div class="ws-tray"></div>
      <h2 class="ws-shelf-title">Коллекция</h2>
      <div class="ws-shelf"></div>`;
    const $ = cls => page.querySelector('.ws-' + cls);
    const [stage, power, run, say, tray] = ['stage', 'power', 'run', 'say', 'tray'].map($);

    function drawStage(landed) {
      const { built, placed } = mine();
      stage.innerHTML = built
        ? picture(art, { uid: 'ws-big', phase, choice, back: true })
        : picture(art, { uid: 'ws-big', phase: art.build, back: true, parts: placed.map(p => p.id) }); // чего ещё нет, того не видно: механизм — сюрприз
      move = mover(stage, art);
      // деталь опускается на место: обёртка, чтобы не трогать собственный сдвиг группы
      if (landed)
        stage.querySelectorAll(`[data-part="${landed}"]`).forEach(g => {
          const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          wrap.setAttribute('class', 'ws-land');
          g.replaceWith(wrap);
          wrap.append(g);
        });
    }

    function drawTray() {
      const m = mine();
      tray.hidden = m.built;
      tray.innerHTML = PARTS.filter(p => p.mech === id)
        .map(p => {
          if (!m.got.includes(p)) return `<div class="ws-part empty"><b aria-hidden="true">?</b><small>${bossLeft ? TEXTS.slot : TEXTS.slotChest}</small></div>`;
          const on = m.placed.includes(p);
          return `<button class="ws-part ${on ? 'on' : ''}" data-part-key="${p.key}" aria-pressed="${on}">
            <span class="ws-pic" aria-hidden="true">${picture(art, { uid: 'ws-' + p.key, view: p.id })}</span><span>${on ? '<i aria-hidden="true">✓</i> ' : ''}${p.name}</span></button>`;
        })
        .join('');
    }

    function drawShelf() {
      $('shelf').innerHTML = now.mechs
        .map(m => {
          const pic = picture(MECHANISMS.find(x => x.id === m.id), {
            uid: 'ws-shelf-' + m.id, view: 'icon', scene: m.built, parts: m.placed.map(p => p.id),
          });
          const body = `<span class="ws-pic" aria-hidden="true">${m.placed.length ? pic : '<span class="ws-secret">?</span>'}</span><b>${m.name}</b>`;
          return m.open
            ? `<button class="ws-item ${m.built ? 'built' : ''}" data-mech="${m.id}" aria-pressed="${m.id === id}">${body}<small>${m.built ? `✓ ${TEXTS.done}` : `${m.placed.length} из ${m.of}`}</small></button>`
            : `<div class="ws-item ahead">${body}<small>${TEXTS.ahead}</small></div>`;
        })
        .join('');
    }

    function drawControls() {
      const { built } = mine();
      run.hidden = !built;
      $('phrase').hidden = !built; // что делает механизм — когда он собран
      run.textContent = running ? 'Остановить' : calm.matches ? 'Следующий шаг' : art.choices ? 'Бросить' : 'Запустить';
      power.hidden = !built || !art.choices;
      [...power.children].forEach((b, i) => {
        b.setAttribute('aria-checked', i === choice);
        b.tabIndex = i === choice ? 0 : -1;
      });
      // ставить нечего — следующую деталь дадут на карте
      $('quests').hidden = now.waiting.length > 0 || now.got.length === PARTS.length;
    }

    const hint = () => {
      const waits = now.waiting.some(p => p.mech === id);
      if (mine().built) return now.mechs.every(m => m.built) ? TEXTS.all : '';
      if (waits) return TEXTS.place;
      if (chestReady) return TEXTS.chest;
      if (!bossLeft) return now.got.length ? TEXTS.nextChest : TEXTS.emptyChest;
      return now.got.length ? TEXTS.next : TEXTS.empty;
    };

    function stop() {
      running = false;
      cancelAnimationFrame(frame);
    }
    function report() {
      const p = art.pose(phase, choice);
      if (!art.choices || said || p.time < p.landed) return;
      said = true;
      say.textContent = art.results[choice];
    }
    function start() {
      running = true;
      if (art.choices && phase % 1 === 0) {
        said = false;
        say.textContent = '';
      }
      let last = performance.now();
      frame = requestAnimationFrame(function step(t) {
        if (!running) return;
        phase += Math.max(0, Math.min(0.1, (t - last) / 1000)) / art.period;
        last = t;
        if (art.choices && phase >= 1) {
          phase = 0; // один бросок — и катапульта снова заряжена
          move(phase, choice);
          stop();
          return drawControls();
        }
        move(phase, choice);
        report();
        frame = requestAnimationFrame(step);
      });
    }
    /** «Уменьшение движения»: вместо анимации — следующее неподвижное положение. */
    function nextStep() {
      if (art.choices) {
        const p = art.pose(phase, choice);
        const marks = [0, p.release, (p.release + p.landed) / 2, p.landed + 0.01].map(t => t / art.period);
        phase = marks.find(t => t > phase + 1e-6) ?? 0;
        if (!phase) {
          said = false;
          say.textContent = '';
        }
      } else phase += art.id === 'sphere' ? 0.75 : 1 / 6;
      move(phase, choice);
      report();
    }

    function setPower(i) {
      choice = i;
      stop();
      phase = 0;
      said = false;
      say.textContent = '';
      drawStage();
      drawControls();
    }

    function put(key) {
      if (!placePart(key)) return; // уже стоит: второй тап безвреден
      now = workshopNow();
      const { built } = mine();
      drawStage(PARTS.find(p => p.key === key).id);
      drawTray();
      drawShelf();
      drawControls();
      root.querySelector('.tabbar').outerHTML = tabbar('workshop');
      say.textContent = built && !now.mechs.every(m => m.built) ? TEXTS.built : hint();
      sfx(built ? 'win' : 'ok');
      if (built) confetti();
      (built ? run : (tray.querySelector('[aria-pressed="false"]') ?? tray.querySelector(`[data-part-key="${key}"]`))).focus({ preventScroll: true });
      if (built) stage.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    }

    page.onclick = e => {
      const at = sel => e.target.closest(sel);
      if (at('.ws-quests')) return go('home', { at: 'quests' });
      if (at('.ws-run')) {
        if (calm.matches && !running) return nextStep();
        if (running) stop();
        else start();
        return drawControls();
      }
      const level = at('.ws-power button');
      if (level) return setPower([...power.children].indexOf(level));
      const part = at('[data-part-key]');
      if (part) return put(part.dataset.partKey);
      const item = at('[data-mech]');
      if (item) {
        go('workshop', { mech: item.dataset.mech });
        document.querySelector('.ws-name')?.focus({ preventScroll: true });
      }
    };
    power.onkeydown = e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      setPower((choice + d + art.choices.length) % art.choices.length);
      power.children[choice].focus();
    };
    calm.onchange = () => {
      stop();
      drawControls();
    };

    say.textContent = hint();
    drawStage();
    drawTray();
    drawShelf();
    drawControls();
  }

  if (drawingsNow()) draw(drawingsNow());
  else {
    page.innerHTML = `<h1 class="ws-title">Мастерская Архимеда</h1><div class="ws-stage"></div><p class="ws-say"></p>`;
    drawings().then(
      M => gone || draw(M),
      () => {
        if (gone) return;
        page.innerHTML = `<h1 class="ws-title">Мастерская Архимеда</h1><p class="ws-say" role="status">${TEXTS.broken}</p><button class="btn ws-reload">Попробовать ещё раз</button>`;
        page.querySelector('.ws-reload').onclick = () => location.reload();
      },
    );
  }

  return () => {
    gone = true;
    running = false;
    cancelAnimationFrame(frame);
    calm.onchange = null;
  };
}
