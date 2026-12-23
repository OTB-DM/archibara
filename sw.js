// Service worker версии для класса: офлайн и установка на телефон (история «Сборка для раздачи и установка
// на телефон…», docs/ARCHITECTURE.md, «Офлайн и обновления»). Только в сборке для класса: в проекте его
// нет, сервер ученика (tools/serve.py) его не отдаёт, дома js/offline.js его не регистрирует.
//
// - Установка скачивает все файлы сборки мимо HTTP-кэша браузера (cache: 'reload') и сверяет их отпечаток
//   с BUILD: sha256 по путям и байтам, как считает npm run dist (в js/edition.js отпечаток заменяется
//   обратно меткой). CDN GitHub Pages может минут десять после публикации отдавать часть старых файлов —
//   ни «?b=…», ни заголовки запроса его кэш не обходят. Смесь двух сборок не ставится: установка падает,
//   прежняя версия работает дальше, страница повторит попытку (js/offline.js). Файлы кладутся в кэш
//   только после сверки.
// - Новая версия ждёт: без skipWaiting при установке. Страница показывает полосу «Есть новая версия»,
//   и только кнопка «Обновить» присылает «skip-waiting»; после смены версии страница перезагружается один раз.
// - Активация удаляет только свои старые кэши (archibara-class-…): на адресе <логин>.github.io живут и
//   другие сайты владельца, их кэши не трогаем. Перехватываются только GET-запросы своего подпути;
//   переход по странице (открытие сайта, ярлык на телефоне) — index.html из кэша.
// FILES — ровно перечень сборки без sw.js (FILES в tools/dist.mjs): npm run dist сверяет и откажет, если нет.

const BUILD = 'b5c74ae95885';
const PREFIX = 'archibara-class-';
const CACHE = PREFIX + BUILD;
const BASE = new URL('./', self.location).href;
const FILES = [
  'content/class/counting.js', 'content/class/equalize.js', 'content/class/cells.js', 'content/class/tricks.js', 'content/class/arrange.js', 'content/class/space.js', 'content/class/measures.js', 'content/class/knights.js', 'content/class/motion.js', 'content/class/numbers.js',
  'content/class/parity.js', 'content/class/patterns.js', 'content/class/pigeonhole.js', 'content/class/sets.js',
  'content/course.js', 'content/grade2.js', 'content/grade2/counting.js', 'content/grade2/equalize.js', 'content/grade2/cells.js', 'content/grade2/cells-draw.js', 'content/grade2/cells-lessons.js',
  'content/grade2/tricks.js', 'content/grade2/tricks-draw.js', 'content/grade2/tricks-lessons.js', 'content/grade2/arrange.js', 'content/grade2/arrange-draw.js', 'content/grade2/arrange-lessons.js', 'content/grade2/space.js', 'content/grade2/space-draw.js', 'content/grade2/space-lessons.js', 'content/grade2/measures.js', 'content/grade2/measures-draw.js', 'content/grade2/measures-lessons.js', 'content/grade2/knights.js',
  'content/grade2/parity.js', 'content/grade2/pigeonhole.js', 'content/index.js', 'content/lib.js',
  'content/paper.js', 'content/rewards.js', 'content/scenes.js', 'content/scenes/arrange.js', 'content/scenes/cells.js', 'content/scenes/counting.js', 'content/scenes/draw.js', 'content/scenes/equalize.js', 'content/scenes/knights.js', 'content/scenes/measures.js', 'content/scenes/motion.js', 'content/scenes/numbers.js', 'content/scenes/parity.js', 'content/scenes/patterns.js', 'content/scenes/pigeonhole.js', 'content/scenes/sets.js', 'content/scenes/space.js', 'content/scenes/tricks.js', 'content/topics/counting.js', 'content/topics/knights.js', 'content/topics/motion.js',
  'content/topics/numbers.js', 'content/topics/parity.js', 'content/topics/patterns.js',
  'content/topics/pigeonhole.js', 'content/topics/sets.js', 'content/trials.js', 'css/style.css', 'icon.svg',
  'img/apple-touch-icon.png', 'img/icon-192-v2.png', 'img/icon-512-v2.png', 'img/icon-maskable-512-v2.png',
  'img/mascot-care.svg', 'img/mascot-head.svg', 'img/mascot-joy.svg', 'img/mascot-think.svg', 'img/mascot.svg', 'img/tub-empty.svg', 'index.html', 'js/app.js', 'js/back.js', 'js/chest.js', 'js/edition.js', 'js/flow.js', 'js/fx.js',
  'js/journal.js', 'js/mechanisms.js', 'js/nav.js', 'js/offline.js', 'js/paper.js', 'js/praise.js', 'js/quests.js', 'js/screens/home.js', 'js/screens/journal.js',
  'js/screens/lesson.js', 'js/screens/paper.js', 'js/screens/profile.js', 'js/screens/quests.js', 'js/screens/result.js',
  'js/screens/rewards.js', 'js/screens/scene.js', 'js/screens/shop.js', 'js/screens/welcome.js', 'js/screens/workshop.js', 'js/session.js', 'js/store.js', 'js/ui.js',
  'js/util.js', 'js/workshop.js', 'manifest.webmanifest',
];

self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const got = [];
      for (const file of [...FILES].sort()) {
        const res = await fetch(`${BASE}${file}?b=${BUILD}`, { cache: 'reload' });
        if (!res.ok) throw new Error(`${file}: ${res.status}`);
        got.push([file, res, new Uint8Array(await res.clone().arrayBuffer())]);
      }
      if ((await fingerprint(got)) !== BUILD) throw new Error('файлы разных сборок (CDN ещё отдаёт старые) — установка позже');
      const cache = await caches.open(CACHE);
      for (const [file, res] of got) await cache.put(BASE + file, res);
    })(),
  );
});

/** Отпечаток скачанных файлов — как в tools/dist.mjs: sha256 по «путь, 0, байты, 0», 12 знаков; в
 *  js/edition.js отпечаток заменяется обратно меткой. */
async function fingerprint(got) {
  const enc = new TextEncoder();
  const zero = new Uint8Array([0]);
  const parts = [];
  for (const [file, , bytes] of got) {
    const body = file === 'js/edition.js' ? enc.encode(new TextDecoder().decode(bytes).replace(BUILD, '__' + 'BUILD__')) : bytes;
    parts.push(enc.encode(file), zero, body, zero);
  }
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', all));
  return [...hash].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
}

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', event => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;
  const url = new URL(req.url);
  const key = req.mode === 'navigate' ? BASE + 'index.html' : url.origin + url.pathname;
  event.respondWith(
    (async () => {
      const hit = await (await caches.open(CACHE)).match(key);
      return hit ?? fetch(req);
    })(),
  );
});
