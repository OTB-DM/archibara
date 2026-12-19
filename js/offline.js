// Офлайн и обновления версии для класса (docs/ARCHITECTURE.md, «Офлайн и обновления»). Модуль подключает
// js/app.js только при FEATURES.serviceWorker: дома service worker не регистрируется никогда.
//
// Регистрация — sw.js своего подпути (на Pages это /<репозиторий>/). Новая версия, скачанная в фоне, сама
// не включается: внизу экрана появляется полоса «Есть новая версия» с кнопкой «Обновить», и страница
// перезагружается только после нажатия. Полоса видна только на экранах с нижней панелью (карта, профиль,
// магазин): на уроке занятие живёт только в памяти, его нельзя обрывать, а на экране итогов и в теории
// она закрывала бы кнопки. Она ниже шторок и окон (z-index меньше, чем у затемнения).
// Новая версия проверяется при запуске, при возвращении на вкладку (не чаще раза в час: приложение на
// телефоне может неделями не перезагружаться) и после неудачной установки (например, CDN ещё отдавал
// часть старых файлов — sw.js такую смесь не ставит): через две минуты, затем с удвоением паузы до часа.
// Аварийная сборка (BUILD = «off-…») не регистрирует worker, а снимает регистрацию своего подпути.

import { BUILD } from './edition.js';

// Паузы можно укоротить только из теста: e2e задаёт globalThis.__archibaraTimers до загрузки страницы.
const { hour: HOUR, retry: RETRY } = { hour: 3600e3, retry: 120e3, ...globalThis.__archibaraTimers };

export function watchUpdates() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  if (BUILD.startsWith('off-')) {
    sw.getRegistrations()
      .then(regs => regs.filter(r => r.scope === new URL('./', location.href).href).forEach(r => r.unregister()))
      .catch(() => {});
    return;
  }
  let reg = null;
  let pressed = false;
  let reloading = false;
  let checked = Date.now();
  let retry = RETRY;
  sw.addEventListener('controllerchange', () => {
    if (!pressed || reloading) return;
    reloading = true;
    location.reload();
  });
  const onTabScreen = () => !!document.querySelector('.tabbar');
  const bar = document.createElement('div');
  bar.className = 'update-bar';
  bar.setAttribute('role', 'status');
  bar.hidden = true;
  bar.innerHTML = '<span>Есть новая версия</span><button class="btn small" type="button">Обновить</button>';
  // Кнопка берёт ждущую версию в момент нажатия: пока полоса висела, её могла сменить ещё более новая.
  // Ждущей нет — значит, новую версию уже включила другая вкладка: тогда просто перезагрузиться.
  bar.querySelector('button').addEventListener('click', () => {
    bar.querySelector('button').disabled = true;
    const waiting = reg?.waiting;
    if (waiting) {
      pressed = true;
      waiting.postMessage('skip-waiting');
    } else {
      reloading = true;
      location.reload();
    }
  });
  let offered = false;
  const sync = () => (bar.hidden = !offered || !onTabScreen());
  const offer = () => {
    offered = true;
    if (!bar.isConnected) document.body.append(bar);
    sync();
  };
  new MutationObserver(sync).observe(document.getElementById('app') ?? document.body, { childList: true });
  const check = () => {
    checked = Date.now();
    reg?.update().catch(() => {});
  };
  const track = w => {
    w?.addEventListener('statechange', () => {
      if (w.state === 'installed') {
        retry = RETRY;
        if (sw.controller) offer();
      }
      if (w.state === 'redundant' && !reg?.waiting && !reg?.installing) {
        setTimeout(check, retry);
        retry = Math.min(retry * 2, HOUR);
      }
    });
  };
  sw.register('sw.js', { scope: './', updateViaCache: 'none' })
    .then(r => {
      reg = r;
      if (reg.waiting && sw.controller) offer();
      track(reg.installing);
      reg.addEventListener('updatefound', () => track(reg.installing));
      // своя проверка сразу после регистрации: браузер проверяет sw.js и сам, но его попытка могла начаться
      // и упасть раньше, чем страница успела подписаться, — тогда повтора не было бы
      check();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && Date.now() - checked > HOUR) check();
      });
    })
    .catch(() => {});
}
