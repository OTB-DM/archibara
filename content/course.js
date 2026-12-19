// Карта курса: разделы и уроки в том порядке, в каком их проходит ученик.
//
// Урок не перечисляет задачи поимённо — он берёт их из темы по уровню сложности:
//   levels — задачи каких уровней годятся для урока
//   size   — сколько задач в одном прохождении
//   boss   — «испытание» в конце раздела: 3 капли воды, ошибка проливает каплю
//
// Поэтому, чтобы добавить задачу, достаточно дописать её в файл темы в content/topics/.

export const course = [
  {
    id: 'parity',
    topic: 'parity',
    title: 'Чётность',
    subtitle: 'Чёт и нечет — простая идея, которая решает трудные задачи',
    icon: '🎲',
    color: '#6c4cf1',
    lessons: [
      { id: 'parity-1', title: 'Чёт и нечет', levels: [1], size: 5 },
      { id: 'parity-2', title: 'Чередование', levels: [1, 2], size: 6 },
      { id: 'parity-3', title: 'Что не меняется?', levels: [2, 3], size: 6 },
      { id: 'parity-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7 },
    ],
  },
  {
    id: 'pigeonhole',
    topic: 'pigeonhole',
    title: 'Принцип Дирихле',
    subtitle: 'Кролики, клетки и самый невезучий случай',
    icon: '🐇',
    color: '#0fa89a',
    lessons: [
      { id: 'pigeonhole-1', title: 'Кролики и клетки', levels: [1], size: 5 },
      { id: 'pigeonhole-2', title: 'Худший случай', levels: [1, 2], size: 6 },
      { id: 'pigeonhole-3', title: 'Придумай клетки', levels: [2, 3], size: 6 },
      { id: 'pigeonhole-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7 },
    ],
  },
  {
    id: 'knights',
    topic: 'knights',
    title: 'Рыцари и лжецы',
    subtitle: 'Логика: кто говорит правду?',
    icon: '🛡️',
    color: '#f2762e',
    lessons: [
      { id: 'knights-1', title: 'Остров правды и лжи', levels: [1], size: 5 },
      { id: 'knights-2', title: 'Перебор случаев', levels: [1, 2], size: 6 },
      { id: 'knights-3', title: 'Хитрые компании', levels: [2, 3], size: 6 },
      { id: 'knights-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7 },
    ],
  },
  {
    id: 'counting',
    topic: 'counting',
    title: 'Считаем варианты',
    subtitle: 'Комбинаторика: правило умножения и перестановки',
    icon: '🧮',
    color: '#d6457f',
    lessons: [
      { id: 'counting-1', title: 'Правило умножения', levels: [1], size: 5 },
      { id: 'counting-2', title: 'Числа и очереди', levels: [1, 2], size: 6 },
      { id: 'counting-3', title: 'Важен ли порядок?', levels: [2, 3], size: 6 },
      { id: 'counting-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7 },
    ],
  },
  {
    id: 'numbers',
    topic: 'numbers',
    title: 'Числа и цифры',
    subtitle: 'Для 2 класса: десятки и единицы, сумма цифр, ребусы',
    icon: '🔢',
    color: '#2f7fd6',
    lessons: [
      { id: 'numbers-1', title: 'Цифры и числа', levels: [1], size: 5 },
      { id: 'numbers-2', title: 'Сумма цифр и ребусы', levels: [1, 2], size: 6 },
      { id: 'numbers-3', title: 'Хитрые числа', levels: [2, 3], size: 6 },
      { id: 'numbers-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7 },
    ],
  },
  {
    id: 'motion',
    topic: 'motion',
    title: 'Движение и работа',
    subtitle: 'Для 2 класса: скорость, встречи и погони, работа вдвоём',
    icon: '🚲',
    color: '#3a9d5d',
    lessons: [
      { id: 'motion-1', title: 'Шаг за шагом', levels: [1], size: 5 },
      { id: 'motion-2', title: 'В пути и за работой', levels: [1, 2], size: 6 },
      { id: 'motion-3', title: 'Задачи со звёздочкой', levels: [2, 3], size: 6 },
      { id: 'motion-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7 },
    ],
  },
  {
    id: 'patterns',
    topic: 'patterns',
    title: 'Закономерности и циклы',
    subtitle: 'Для 2 класса: правило ряда, счёт группами и по кругу, промежутки',
    icon: '🔁',
    color: '#b5527a',
    lessons: [
      { id: 'patterns-1', title: 'Найди правило', levels: [1], size: 5 },
      { id: 'patterns-2', title: 'Группы и круги', levels: [1, 2], size: 6 },
      { id: 'patterns-3', title: 'Задачи со звёздочкой', levels: [2, 3], size: 6 },
      { id: 'patterns-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7 },
    ],
  },
  {
    id: 'sets',
    topic: 'sets',
    title: 'Множества',
    subtitle: 'Для 2 класса: два круга, общая часть, «ни то ни другое»',
    icon: '⭕',
    color: '#c7861a',
    lessons: [
      { id: 'sets-1', title: 'Два круга', levels: [1], size: 5 },
      { id: 'sets-2', title: 'Кто в обоих?', levels: [1, 2], size: 6 },
      { id: 'sets-3', title: 'Задачи со звёздочкой', levels: [2, 3], size: 6 },
      { id: 'sets-boss', title: 'Испытание', boss: true, levels: [2, 3], size: 7 },
    ],
  },
];
