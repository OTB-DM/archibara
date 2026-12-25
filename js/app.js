import { initNav, go, screenNow, refresh } from './nav.js';
import { state, watchOtherTabs } from './store.js';
import { dueCount } from './flow.js';
import { FEATURES } from './edition.js';
import { watchUpdates } from './offline.js';
import { sheetOpen, onSheetsClosed } from './ui.js';
import { todayStr } from './util.js';
import { watchBack } from './back.js';
import { welcomeScreen } from './screens/welcome.js';
import { homeScreen } from './screens/home.js';
import { sceneScreen } from './screens/scene.js';
import { lessonScreen } from './screens/lesson.js';
import { resultScreen } from './screens/result.js';
import { profileScreen } from './screens/profile.js';
import { shopScreen } from './screens/shop.js';
import { paperScreen, parentScreen } from './screens/paper.js';
import { journalScreen } from './screens/journal.js';
import { rewardsScreen } from './screens/rewards.js';
import { workshopScreen } from './screens/workshop.js';

initNav(document.getElementById('app'), {
  welcome: welcomeScreen,
  home: homeScreen,
  scene: sceneScreen, // сцена перед уроком
  lesson: lessonScreen,
  result: resultScreen,
  profile: profileScreen,
  shop: shopScreen,
  workshop: workshopScreen,
  // письменная часть и журнал проб — только в домашнем издании (js/edition.js)
  ...(FEATURES.paper && {
    paper: paperScreen,
    parent: parentScreen, // сам проверяет PIN: по ссылке data-go без PIN не открывается
  }),
  ...(FEATURES.journal && { journal: journalScreen }), // тоже за PIN
  ...(FEATURES.parentRewards && { rewards: rewardsScreen }), // награды и цены — за PIN
});

// Любой элемент с data-go="экран" работает как ссылка (нижняя панель и т.п.).
document.addEventListener('click', e => {
  const link = e.target.closest('[data-go]');
  if (link) go(link.dataset.go);
});

// Вторая вкладка. Когда другая вкладка сохраняет прогресс, js/store.js заменяет состояние в памяти
// сохранённым — иначе эта вкладка при следующем сохранении затёрла бы чужую запись (например пробу
// в журнале). Страница не перезагружается. Экраны-списки рисуются заново на месте; урок, итоги,
// карточка письменной задачи и форма пробы не трогаются: набранное в них живёт вне состояния.
// Скрытая вкладка перерисуется, когда на неё вернутся, открытая шторка — когда её закроют.
// Здесь нельзя вызывать save(): вкладки отвечали бы друг другу без конца. Главная сохраняет сама, но один раз в день —
// новый набор поручений, а вторая вкладка находит его готовым.
const LISTS = ['home', 'profile', 'shop', 'workshop', 'parent', 'rewards'];
const isList = s => !!s && (LISTS.includes(s.name) || (s.name === 'paper' && !s.params?.key) || (s.name === 'journal' && !s.params?.trial));
let stale = false;
function redraw() {
  if (!stale || document.hidden || sheetOpen()) return;
  stale = false;
  if (isList(screenNow())) refresh();
}
watchOtherTabs(() => {
  stale = true;
  redraw();
});
// Приложение на телефоне не закрывают: наутро на экране были бы вчерашние поручения и цель дня. А ошибки приходят на повторение среди дня.
const moment = () => `${todayStr()} ${dueCount()}`;
let seen = moment();
document.addEventListener('visibilitychange', () => {
  if (seen !== moment()) stale = true;
  seen = moment();
  redraw();
});
onSheetsClosed(redraw);

go(state.name ? 'home' : 'welcome');
watchBack();

// Офлайн и обновления — только версия для класса (дома service worker не появляется никогда).
if (FEATURES.serviceWorker) watchUpdates();
