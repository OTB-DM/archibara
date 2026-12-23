// Сундучок за поручения: дубовый, окован латунью, вместо замка — шестерёнка, на крышке три огонька, по одному за
// поручение. Рисунок — строка SVG, без обращений к странице. Свет слева сверху, как у механизмов мастерской, но файл
// отдельный: мастерская грузится по требованию, а сундучок нужен сразу на главной.

const INK = '#4e2811';
const grad = (id, stops, box = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="~${id}" ${box}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const ball = (id, stops) =>
  `<radialGradient id="~${id}" cx=".36" cy=".3" r=".75">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
const DEFS = [
  grad('wood', [[0, '#d79a5e'], [0.45, '#b5713f'], [1, '#7b4526']]),
  grad('lid', [[0, '#f3cc98'], [0.35, '#d99f63'], [1, '#9c5f34']]),
  grad('inside', [[0, '#6b3a1c'], [1, '#8d5530']]),
  grad('velvet', [[0, '#7d63f0'], [1, '#3f28ab']]),
  grad('brass', [[0, '#ffe79a'], [0.45, '#e8ae3e'], [1, '#9c620f']]),
  grad('strap', [[0, '#c98a2c'], [0.3, '#ffe28c'], [1, '#a96d14']], 'x1="0" y1="0" x2="1" y2="0"'),
  ball('gear', [[0, '#fff0b8'], [0.45, '#eeb748'], [1, '#95590d']]),
  ball('off', [[0, '#a79fc4'], [0.6, '#6d6590'], [1, '#48406a']]),
  ball('lit', [[0, '#fffdf0'], [0.4, '#ffe25e'], [1, '#ff9d1c']]),
  `<radialGradient id="~halo"><stop offset="0" stop-color="#ffe88a" stop-opacity=".95"/><stop offset="1" stop-color="#ffd34d" stop-opacity="0"/></radialGradient>`,
].join('');

const bolts = pts => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.500" fill="url(#~gear)" stroke="#7a4a0c" stroke-width=".6"/>`).join('');

/** Зубчатое колесо: n зубцов, наружный радиус r. */
function gear(cx, cy, r, n) {
  const pts = [];
  for (let i = 0; i < n; i++)
    for (const [k, q] of [[-0.3, 0.8], [-0.19, 1], [0.19, 1], [0.3, 0.8]]) {
      const a = ((i + k) / n) * 2 * Math.PI;
      pts.push(`${(cx + r * q * Math.sin(a)).toFixed(1)} ${(cy - r * q * Math.cos(a)).toFixed(1)}`);
    }
  return `M${pts.join('L')}Z`;
}

/** Меандр по нижней доске — греческий узор, как на вазах времён Архимеда. */
const MEANDER = Array.from({ length: 5 }, (_, i) => `M${40.5 + i * 8} 94.500v-6h6v4.200h-3.400v-1.800`).join('');

const SHADOW = '<ellipse cx="60" cy="104" rx="47" ry="4" fill="#1d1238" opacity=".18"/>';

/** Нижняя половина: стоит на месте всегда. */
const BODY = `
  <g fill="url(#~gear)" stroke="#7a4a0c" stroke-width=".8"><circle cx="29" cy="101" r="4"/><circle cx="91" cy="101" r="4"/></g>
  <path d="M14.500 54H105.500L101 96.500Q100.600 100 97 100H23Q19.400 100 19 96.500Z" fill="url(#~wood)" stroke="${INK}" stroke-width="1.600"/>
  <path d="M17.500 69.500H102.500M19 84.500H101" stroke="#5e341a" stroke-width="1.300" opacity=".75"/>
  <path d="M17.700 71H102.300M19.200 86H100.800" stroke="#f6d3a2" stroke-width=".8" opacity=".55"/>
  <path d="M38 61.500q9-1.500 14 .5M70 64q8 1.500 13-.5M39 77.500q12 2 18-.5M66 76q9-1.500 17 1" stroke="#5e341a" stroke-width=".9" opacity=".5"/>
  <path d="${MEANDER}" stroke="#ffd98a" stroke-width="1.200" stroke-linejoin="miter" opacity=".9"/>
  <path d="M25 54h9.500l1.300 46h-8.200ZM95 54h-9.500l-1.300 46h8.200Z" fill="url(#~strap)" stroke="#7a4a0c" stroke-width=".9"/>
  ${bolts([[30, 65], [31, 77.5], [31.6, 92], [90, 65], [89, 77.5], [88.4, 92]])}
  <rect x="12.500" y="51.500" width="95" height="6.500" rx="2.200" fill="url(#~brass)" stroke="#7a4a0c" stroke-width=".9"/>`;

const LOCK = `
  <g class="chest-lock"><path d="${gear(60, 58, 12.5, 10)}" fill="url(#~gear)" stroke="#7a4a0c" stroke-width="1"/>
  <circle cx="60" cy="58" r="7.200" fill="none" stroke="#95590d" stroke-width="1" opacity=".7"/></g>
  <path d="M60 53.800a2.700 2.700 0 0 1 1.500 4.900l1 4.300h-5l1-4.300a2.700 2.700 0 0 1 1.500-4.900Z" fill="#3a1f0e"/>`;

/** Крышка закрыта; lit — сколько огоньков горит. */
const lid = lit => `
  <g class="chest-lid">
    <path d="M12.500 52V40Q12.500 15 38 13.500H82Q107.500 15 107.500 40V52Z" fill="url(#~lid)" stroke="${INK}" stroke-width="1.600"/>
    <path d="M13.800 39.500H106.200M17 25.500H103" stroke="#5e341a" stroke-width="1.300" opacity=".7"/>
    <path d="M14 41H106M16.500 27H103.500" stroke="#fff0d6" stroke-width=".9" opacity=".6"/>
    <path d="M38 44.500q8 1.500 13-.5M71 45q7-1.500 12 .3M40 19.500q10-1.500 16 0" stroke="#5e341a" stroke-width=".9" opacity=".45"/>
    <path d="M24.500 52V18.500Q29 15 34.500 14V52ZM95.500 52V18.500Q91 15 85.500 14V52Z" fill="url(#~strap)" stroke="#7a4a0c" stroke-width=".9"/>
    ${bolts([[29.6, 21], [29.6, 33], [90.4, 21], [90.4, 33]])}
    <path d="M18 36Q19 23.500 23.500 20.500" stroke="#fff" stroke-width="2.200" opacity=".55"/>
    <rect x="11" y="45.500" width="98" height="6.800" rx="2.400" fill="url(#~brass)" stroke="#7a4a0c" stroke-width=".9"/>
    ${[44, 60, 76]
      .map((x, i) => {
        const on = i < lit;
        return `${on ? `<circle class="chest-halo" cx="${x}" cy="32.500" r="12" fill="url(#~halo)"/>` : ''}<circle cx="${x}" cy="32.500" r="6.600" fill="url(#~gear)" stroke="#7a4a0c" stroke-width=".9"/><circle cx="${x}" cy="32.500" r="4.700" fill="url(#~${on ? 'lit' : 'off'})" stroke="#5a3608" stroke-width=".7"/><circle cx="${x - 1.6}" cy="30.800" r="1.200" fill="#fff" opacity="${on ? 0.95 : 0.6}"/>`;
      })
      .join('')}
  </g>`;

/** Крышка откинута назад: видна бархатная изнанка. */
const BACK = `
  <g class="chest-lid-up">
    <path d="M14 52L20.500 12.500Q21.600 5.500 29 5H91Q98.400 5.500 99.500 12.500L106 52Z" fill="url(#~inside)" stroke="${INK}" stroke-width="1.600"/>
    <path d="M22.500 49L28 15.500Q28.700 11.500 33 11.300H87Q91.300 11.500 92 15.500L97.500 49Z" fill="url(#~velvet)" stroke="#d79a3a" stroke-width="1.300"/>
    <g fill="#ffe28c"><path d="M60 19l1.900 4.300 4.700.5-3.500 3.100 1 4.600-4.100-2.400-4.100 2.400 1-4.600-3.500-3.100 4.700-.5Z"/><circle cx="40" cy="22" r="1.300"/><circle cx="80" cy="22" r="1.300"/><circle cx="36" cy="34" r="1.100"/><circle cx="84" cy="34" r="1.100"/><circle cx="47" cy="32" r=".9"/><circle cx="73" cy="32" r=".9"/></g>
  </g>
  <path d="M13.500 53L20 42.500H100L106.500 53Z" fill="#2a140a" stroke="${INK}" stroke-width="1.200"/>`;
/** Свет изнутри: у откинутой крышки и в щели под приподнятой. */
const GLOW = '<path d="M16.500 53L22 44H98L103.500 53Z" fill="#ffdf6b"/>';
const GAP = '<path d="M14 43h92v11H14Z" fill="#fff0a3"/>';

let count = 0;
const svg = body => {
  const uid = `chest${++count}`; // сундучков на экране бывает несколько: у каждого свои имена градиентов
  return `<svg class="chest" viewBox="0 0 120 108" aria-hidden="true"><defs>${DEFS}</defs><g fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`.replaceAll('~', uid + '-');
};

/** Сундучок целиком. state: 'closed', 'ready' (крышка приподнята, изнутри свет) или 'open' (уже пуст); lit — огоньков на крышке. */
export function chest(state, lit = 0) {
  if (state === 'open') return svg(SHADOW + BACK + BODY + LOCK);
  if (state === 'ready') return svg(`${SHADOW}${GAP}${BODY}<g transform="translate(0 -6)">${lid(3)}</g>${LOCK}`);
  return svg(SHADOW + BODY + lid(lit) + LOCK);
}
/** Он же двумя слоями: между ними поднимается то, что лежит внутри. На переднем слое — ещё и закрытая крышка. */
export const chestLayers = () => [svg(SHADOW + BACK + GLOW), svg(BODY + lid(3) + LOCK)];
