// Общее для сцен: рисунки собираются из строк. Без id и градиентов: одинаковых предметов на экране много.

export const svg = (box, body) => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
/** Рисунок с меткой места: по ней экран находит, откуда и куда перелетел предмет. */
export const placed = (at, picture) => picture.replace('<svg ', `<svg data-at="${at}" `);
export const shine = d => `<path d="${d}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>`;
export const stalk = d => `<path d="${d}" stroke="#7a4a28" stroke-width="5" fill="none" stroke-linecap="round"/>`;
export const PEAR = svg(
  '0 0 70 84',
  `<path d="M35 18c10 0 11 10 14 20 3 9 13 13 13 25 0 13-12 18-27 18S8 76 8 63c0-12 10-16 13-25 3-10 4-20 14-20z" fill="#c5d23f"/>${stalk('M35 19c0-7 2-11 6-15')}${shine('M19 56c1-5 5-8 8-12')}`,
);
export const APPLE = svg(
  '0 0 70 84',
  `<path d="M35 28c8-7 28-5 28 18 0 20-13 34-21 34-4 0-4-2-7-2s-3 2-7 2C20 80 7 66 7 46c0-23 20-25 28-18z" fill="#e5484d"/>${stalk('M35 28c0-8 2-13 6-18')}<path d="M41 18c5-9 14-9 19-7-3 8-11 12-19 7z" fill="#4fa83d"/>${shine('M17 45c1-6 4-9 8-10')}`,
);
export const sum = text => `<div class="scene-sum">${text}</div>`;

/** Кнопка, если на предмет можно нажать, иначе просто место с тем же видом. */
export const tap = (act, on, cls, label, inside, style = '') => {
  const css = style && ` style="${style}"`;
  return on ? `<button class="${cls}" data-act="${act}" aria-label="${label}"${css}>${inside}</button>` : `<div class="${cls}"${css}>${inside}</div>`;
};
/** Карточки с числами: неверное число после нажатия гаснет. */
export const numbers = (list, bad) =>
  `<div class="scene-nums">${list.map(n => tap(`num:${n}`, !bad.includes(n), `scene-num ${bad.includes(n) ? 'out' : ''}`, `Ответ ${n}`, n)).join('')}</div>`;

// ---------- звери и игрушки, которые нужны нескольким разделам ----------
export const INK = '#272042';
export const EYE = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#272042"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.35}" fill="#fff"/>`;
export const ELEPHANT = svg(
  '0 0 124 116',
  `<path d="M12 56C3 58 2 70 6 78" stroke="#7288b8" stroke-width="5" fill="none" stroke-linecap="round"/>
   <g fill="#7f95c4"><rect x="16" y="74" width="21" height="40" rx="9"/><rect x="55" y="74" width="21" height="40" rx="9"/></g>
   <path d="M10 66c0-22 17-34 38-34 24 0 38 14 38 36S72 98 48 98 10 88 10 66z" fill="#9db1dc"/>
   <path d="M100 52c13 4 15 18 13 32-1 8-10 8-11 1 0-12-3-18-14-20z" fill="#9db1dc"/><path d="M104 84c0 8 9 10 18 4" stroke="#9db1dc" stroke-width="10" fill="none" stroke-linecap="round"/>
   <circle cx="82" cy="42" r="28" fill="#9db1dc"/>
   <path d="M66 14C46 8 36 22 38 40c2 17 16 25 28 18 10-6 14-36 0-44z" fill="#7f95c4"/><path d="M62 23c-11-4-17 5-16 17 1 10 9 15 16 11 6-5 8-24 0-28z" fill="#f2b9c9"/>
   ${EYE(92, 38, 4)}<path d="M90 60c4 4 9 4 12 1" stroke="#5a6f9f" stroke-width="3" fill="none" stroke-linecap="round"/>
   <g fill="#eef2fb"><path d="M19 110h15M58 110h15" stroke="#eef2fb" stroke-width="5" stroke-linecap="round"/></g>`,
);
export const FISH = svg(
  '0 0 70 70',
  `<path d="M47 36c7-10 14-14 20-14-3 9-3 19 0 28-6 0-13-4-20-14z" fill="#e8602c"/><path d="M24 20c6-9 16-10 22-7-1 6-3 9-6 12z" fill="#e8602c"/>
   <ellipse cx="29" cy="37" rx="26" ry="18" fill="#ff8a4c"/><path d="M26 20c5 11 5 23 0 34M38 22c4 10 4 20 0 30" stroke="#fff" stroke-width="5" fill="none" opacity=".85"/>
   <circle cx="14" cy="33" r="5" fill="#fff"/><circle cx="13" cy="33" r="2.8" fill="#272042"/><path d="M7 43c3 3 7 3 9 1" stroke="#272042" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
);
export const DUCK = svg(
  '0 0 70 70',
  `<path d="M58 35c5-1 8-4 10-8 2 10-1 18-8 23z" fill="#6f5b4b"/><path d="M22 36c10 2 26 1 38-2 5 14-4 28-22 28-15 0-24-8-22-20z" fill="#b99f86"/>
   <path d="M31 42c9-5 19-5 27-2-2 10-9 15-17 15-6 0-10-6-10-13z" fill="#8a705b"/><path d="M36 45c6-2 11-2 16-1M38 50c4-1 8-1 11-1" stroke="#d9c7b4" stroke-width="2.4" fill="none" stroke-linecap="round"/>
   <path d="M13 34h18v7c-6 3-12 3-18 0z" fill="#fff"/><circle cx="22" cy="22" r="15" fill="#1f8a5b"/><path d="M10 21c-5 0-8 2-9 5 3 3 8 4 12 3z" fill="#ffb323"/>
   <circle cx="18" cy="18" r="3" fill="#fff"/><circle cx="17.4" cy="18" r="1.9" fill="#272042"/>`,
);
/** Пингвин; hat — в красной шапке. */
export const penguin = hat =>
  svg(
    '2 0 66 108',
    `<path d="M20 100c-7 0-12 3-12 6h24c0-4-5-6-12-6zM50 100c-7 0-12 2-12 6h24c0-3-5-6-12-6z" fill="#f08a3c"/>
     <path d="M12 62C3 70 1 82 4 90c7-2 12-9 13-17zM58 62c9 8 11 20 8 28-7-2-12-9-13-17z" fill="#2b3152"/>
     <path d="M35 22c15 0 21 11 21 23 0 6 6 15 6 32 0 18-11 26-27 26S8 95 8 77c0-17 6-26 6-32 0-12 6-23 21-23z" fill="#3a4270"/>
     <path d="M35 60c12 0 18 8 18 20s-7 20-18 20-18-8-18-20 6-20 18-20z" fill="#fff"/>
     <path d="M35 40c4-6 15-5 15 5 0 9-8 14-15 14s-15-5-15-14c0-10 11-11 15-5z" fill="#fff"/>
     <circle cx="28" cy="44" r="3" fill="${INK}"/><circle cx="42" cy="44" r="3" fill="${INK}"/><path d="M29 50h12l-6 8z" fill="#f9a13a"/>
     ${hat ? '<path d="M14 33c0-16 9-24 21-24s21 8 21 24z" fill="#e5484d"/><path d="M30 10c-3 7-4 15-4 22M41 10c3 7 4 15 4 22" stroke="#c2363c" stroke-width="2.5" fill="none"/><rect x="10" y="28" width="50" height="10" rx="5" fill="#fff" stroke="#f0c9cb" stroke-width="1.5"/><circle cx="35" cy="8" r="7" fill="#fff" stroke="#f0c9cb" stroke-width="1.5"/>' : ''}`,
  );
export const TOY_BALL = svg(
  '0 0 70 70',
  `<circle cx="35" cy="35" r="30" fill="#fff"/><path d="M35 5a30 30 0 0 1 26 15L35 35z" fill="#e5484d"/><path d="M61 50a30 30 0 0 1-26 15V35z" fill="#2f86d9"/><path d="M9 50a30 30 0 0 1 0-30l26 15z" fill="#ffb323"/>
   <circle cx="35" cy="35" r="30" fill="none" stroke="#3b3556" stroke-width="3"/><circle cx="35" cy="35" r="6" fill="#fff" stroke="#3b3556" stroke-width="2.5"/>${shine('M16 22c3-5 7-8 12-9')}`,
);
export const ROCKET = svg(
  '0 0 70 70',
  `<path d="M28 55c0 6 3 10 7 14 4-4 7-8 7-14z" fill="#ffb323"/><path d="M22 36L9 51v11l15-8zM48 36l13 15v11l-15-8z" fill="#e5484d"/>
   <path d="M35 2c11 9 15 21 15 32 0 9-3 16-6 22H26c-3-6-6-13-6-22C20 23 24 11 35 2z" fill="#e9ecf7" stroke="#3b3556" stroke-width="2.5"/>
   <path d="M35 2c6 5 10 11 12 17H23C25 13 29 7 35 2z" fill="#e5484d"/><circle cx="35" cy="33" r="8" fill="#7cc4f0" stroke="#3b3556" stroke-width="2.5"/>`,
);
