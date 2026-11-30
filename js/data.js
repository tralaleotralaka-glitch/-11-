// Demo content for the prototype. No network calls, no tracking — everything
// lives in this file so the home screen works fully offline.

export const CATEGORIES = [
  { id: 'all', label: 'Все' },
  { id: 'social', label: 'Общение' },
  { id: 'work', label: 'Работа' },
  { id: 'media', label: 'Медиа' },
  { id: 'tools', label: 'Инструменты' },
  { id: 'games', label: 'Игры' },
  { id: 'system', label: 'Система' }
];

export const APPS = [
  { id: 'phone', name: 'Телефон', glyph: 'phone', a: '#34d399', b: '#047857', cat: 'system' },
  { id: 'messages', name: 'Сообщения', glyph: 'chat', a: '#60a5fa', b: '#1d4ed8', cat: 'social', badge: 3, distract: true },
  { id: 'camera', name: 'Камера', glyph: 'camera', a: '#a8b3c7', b: '#2b3446', cat: 'system' },
  { id: 'photos', name: 'Фото', glyph: 'image', a: '#f472b6', b: '#a855f7', cat: 'media' },
  { id: 'mail', name: 'Почта', glyph: 'mail', a: '#7dd3fc', b: '#1d4ed8', cat: 'work', badge: 4 },
  { id: 'calendar', name: 'Календарь', glyph: 'calendar', a: '#fb7185', b: '#be123c', cat: 'work' },
  { id: 'maps', name: 'Карты', glyph: 'map', a: '#4ade80', b: '#15803d', cat: 'tools' },
  { id: 'weather', name: 'Погода', glyph: 'weather', a: '#38bdf8', b: '#0369a1', cat: 'tools' },
  { id: 'notes', name: 'Заметки', glyph: 'note', a: '#fbbf24', b: '#b45309', cat: 'work' },
  { id: 'music', name: 'Музыка', glyph: 'music', a: '#f472b6', b: '#7c3aed', cat: 'media' },
  { id: 'browser', name: 'Браузер', glyph: 'globe', a: '#818cf8', b: '#3730a3', cat: 'tools' },
  { id: 'wallet', name: 'Кошелёк', glyph: 'wallet', a: '#2dd4bf', b: '#0f766e', cat: 'system' },
  { id: 'health', name: 'Здоровье', glyph: 'health', a: '#fb7185', b: '#9f1239', cat: 'tools' },
  { id: 'fitness', name: 'Фитнес', glyph: 'activity', a: '#a3e635', b: '#4d7c0f', cat: 'tools' },
  { id: 'bank', name: 'Банк', glyph: 'bank', a: '#93c5fd', b: '#1e3a8a', cat: 'system' },
  { id: 'taxi', name: 'Такси', glyph: 'car', a: '#fde047', b: '#b45309', cat: 'tools' },
  { id: 'delivery', name: 'Доставка', glyph: 'bag', a: '#fb923c', b: '#c2410c', cat: 'tools' },
  { id: 'cinema', name: 'Кино', glyph: 'film', a: '#e879f9', b: '#86198f', cat: 'media', distract: true },
  { id: 'podcasts', name: 'Подкасты', glyph: 'mic', a: '#c084fc', b: '#6b21a8', cat: 'media' },
  { id: 'books', name: 'Книги', glyph: 'book', a: '#fcd34d', b: '#92400e', cat: 'media' },
  { id: 'translate', name: 'Переводчик', glyph: 'translate', a: '#93c5fd', b: '#1d4ed8', cat: 'tools' },
  { id: 'files', name: 'Файлы', glyph: 'folder', a: '#fdba74', b: '#c2410c', cat: 'tools' },
  { id: 'clock', name: 'Часы', glyph: 'clock', a: '#cbd5e1', b: '#475569', cat: 'system' },
  { id: 'calculator', name: 'Калькулятор', glyph: 'calculator', a: '#a8a29e', b: '#44403c', cat: 'tools' },
  { id: 'settings', name: 'Настройки', glyph: 'settings', a: '#94a3b8', b: '#1e293b', cat: 'system' },
  { id: 'store', name: 'Магазин', glyph: 'store', a: '#60a5fa', b: '#1d4ed8', cat: 'system' },
  { id: 'work', name: 'Работа', glyph: 'brief', a: '#fbbf24', b: '#78350f', cat: 'work' },
  { id: 'study', name: 'Учёба', glyph: 'cap', a: '#a5b4fc', b: '#3730a3', cat: 'work' },
  { id: 'games', name: 'Игры', glyph: 'gamepad', a: '#a78bfa', b: '#5b21b6', cat: 'games', distract: true },
  { id: 'telegram', name: 'Telegram', glyph: 'plane', a: '#67e8f9', b: '#0284c7', cat: 'social', badge: 12, distract: true },
  { id: 'whatsapp', name: 'WhatsApp', glyph: 'chat', a: '#4ade80', b: '#15803d', cat: 'social', distract: true },
  { id: 'youtube', name: 'YouTube', glyph: 'play', a: '#fca5a5', b: '#dc2626', cat: 'media', distract: true },
  { id: 'vk', name: 'VK', glyph: 'users', a: '#93c5fd', b: '#1d4ed8', cat: 'social', distract: true },
  { id: 'instagram', name: 'Instagram', glyph: 'camera', a: '#fda4af', b: '#a21caf', cat: 'social', distract: true },
  { id: 'spotify', name: 'Spotify', glyph: 'wave', a: '#4ade80', b: '#15803d', cat: 'media' },
  { id: 'notion', name: 'Notion', glyph: 'note', a: '#e2e8f0', b: '#94a3b8', cat: 'work' },
  { id: 'github', name: 'GitHub', glyph: 'code', a: '#cbd5e1', b: '#1f2937', cat: 'work' },
  { id: 'figma', name: 'Figma', glyph: 'figma', a: '#f0abfc', b: '#7e22ce', cat: 'work' },
  { id: 'slack', name: 'Slack', glyph: 'hash', a: '#c4b5fd', b: '#6d28d9', cat: 'work', distract: true },
  { id: 'steam', name: 'Steam', glyph: 'gamepad', a: '#94a3b8', b: '#0f172a', cat: 'games', distract: true },
  { id: 'aura', name: 'Аура', glyph: 'sparkles', a: '#a7f3d0', b: '#0ea5e9', cat: 'system' }
];

export const APP_MAP = Object.fromEntries(APPS.map((a) => [a.id, a]));

export const DEFAULT_HOME = ['telegram', 'mail', 'calendar', 'weather', 'notes', 'music', 'photos', 'wallet'];
export const DEFAULT_DOCK = ['phone', 'messages', 'browser', 'camera'];

export const CONTACTS = [
  { id: 'c1', name: 'Аня Соколова', sub: 'Избранное · +7 916 240-18-02', glyph: 'user' },
  { id: 'c2', name: 'Мария Лебедева', sub: 'Команда «Атлас»', glyph: 'user' },
  { id: 'c3', name: 'Игорь Волков', sub: 'Работа · дизайн', glyph: 'user' },
  { id: 'c4', name: 'Папа', sub: 'Семья', glyph: 'user' }
];

export const QUICK_ACTIONS = [
  { id: 'focus', title: 'Включить фокус', sub: '25 минут без отвлечений', glyph: 'leaf' },
  { id: 'settings', title: 'Настройки Ауры', sub: 'Оформление, жесты, приватность', glyph: 'sparkles' },
  { id: 'wallpapers', title: 'Обои и стиль', sub: 'Сменить настроение экрана', glyph: 'image' },
  { id: 'shade', title: 'Уведомления', sub: '4 новых события', glyph: 'bell' },
  { id: 'feed', title: 'Лента дня', sub: 'Погода, встречи, экранное время', glyph: 'grid' },
  { id: 'theme', title: 'Сменить тему', sub: 'Тёмная и светлая', glyph: 'moon' }
];

export const TRACKS = [
  { title: 'Says', artist: 'Nils Frahm', duration: 252 },
  { title: 'Looped', artist: 'Kiasmos', duration: 304 },
  { title: 'Weightless', artist: 'Marconi Union', duration: 246 }
];

export const EVENTS = [
  { time: '09:40', title: 'Планёрка команды', sub: 'Meet · 12 минут', soft: true },
  { time: '15:30', title: 'Созвон с командой', sub: 'Google Meet · 6 человек', main: true },
  { time: '19:00', title: 'Тренировка', sub: 'Зал на Сретенке · 55 минут' },
  { time: '20:30', title: 'Ужин с Марией', sub: 'Café Nord · Кузнецкий мост', soft: true }
];

export const WEATHER = {
  city: 'Москва',
  temp: -3,
  feels: -7,
  condition: 'Снегопад',
  glyph: 'weather',
  high: -1,
  low: -6,
  wind: 3,
  humidity: 78,
  updated: '5 минут назад'
};

export const HOURLY_TEMPS = [-3, -4, -4, -5, -6, -6, -7, -7];
export const FORECAST = [
  { day: 'Пн', hi: -2, lo: -8, glyph: 'cloud' },
  { day: 'Вт', hi: 0, lo: -5, glyph: 'sun' },
  { day: 'Ср', hi: 1, lo: -3, glyph: 'cloud' },
  { day: 'Чт', hi: -1, lo: -6, glyph: 'weather' },
  { day: 'Пт', hi: -4, lo: -9, glyph: 'cloud' }
];

export const NOTIFICATIONS = [
  {
    id: 'n1', appId: 'telegram', app: 'Telegram', minutes: 0,
    title: 'Аня', text: 'Скинула фотки с прогулки — 12 штук. Посмотри, какая луна!'
  },
  {
    id: 'n2', appId: 'mail', app: 'Почта', minutes: 4,
    title: 'Дедлайн сегодня', text: 'Отчёт по проекту «Атлас» ждут до 18:00.'
  },
  {
    id: 'n3', appId: 'calendar', app: 'Календарь', minutes: 18,
    title: 'Созвон с командой', text: 'Через 40 минут · Google Meet · 6 человек.'
  },
  {
    id: 'n4', appId: 'bank', app: 'Банк', minutes: 52,
    title: 'Списание 349 ₽', text: 'Подписка «Кино» продлена. Баланс: 12 480 ₽.'
  }
];

export const TASKS = [
  { id: 't1', text: 'Ответить на письма по «Атласу»', tag: 'работа', done: false },
  { id: 't2', text: 'Собрать вещи в поездку', tag: 'дом', done: true },
  { id: 't3', text: 'Позвонить в сервис', tag: 'дела', done: false }
];

export const NEWS = [
  {
    id: 'news1', tag: 'Город', title: 'Центр становится тише: как города планируют улицы без машин',
    meta: '«Город» · 6 мин чтения', glyph: 'map', a: '#38bdf8', b: '#0c4a6e'
  },
  {
    id: 'news2', tag: 'Технологии', title: 'Новый стандарт зарядки: 80% за двенадцать минут',
    meta: '«Технологии» · 9 мин чтения', glyph: 'power', a: '#c4b5fd', b: '#4c1d95'
  },
  {
    id: 'news3', tag: 'Культура', title: 'Пять выставок недели, на которые стоит успеть',
    meta: '«Культура» · 4 мин чтения', glyph: 'image', a: '#fda4af', b: '#831843'
  },
  {
    id: 'news4', tag: 'Здоровье', title: 'Почему короткие прогулки работают лучше спортзала',
    meta: '«Здоровье» · 7 мин чтения', glyph: 'heart', a: '#86efac', b: '#166534'
  }
];

export const SCREEN_TIME = {
  total: '2 ч 14 мин',
  delta: 18,
  limit: 180,
  apps: [
    { name: 'Соцсети', value: 58, max: 90 },
    { name: 'Видео', value: 44, max: 90 },
    { name: 'Работа', value: 32, max: 90 }
  ]
};

export const QUOTE = {
  text: 'Внимание — единственный ресурс, который нельзя докупить. Начните с экрана.',
  author: 'Аура · принцип первый'
};

export const ACCENTS = [
  { id: 'mint', label: 'Мята', a: '#6ee7b7', b: '#38bdf8' },
  { id: 'violet', label: 'Лаванда', a: '#c4b5fd', b: '#818cf8' },
  { id: 'sunset', label: 'Закат', a: '#fcd34d', b: '#fb7185' },
  { id: 'ocean', label: 'Океан', a: '#7dd3fc', b: '#60a5fa' },
  { id: 'rose', label: 'Роза', a: '#fda4af', b: '#f472b6' },
  { id: 'lime', label: 'Лайм', a: '#d9f99d', b: '#34d399' }
];

export const WALLPAPERS = [
  { id: 'aurora', label: 'Сияние' },
  { id: 'dusk', label: 'Сумерки' },
  { id: 'paper', label: 'Бумага' },
  { id: 'grad-1', label: 'Ночь' },
  { id: 'grad-2', label: 'Слива' },
  { id: 'grad-3', label: 'Хвоя' },
  { id: 'grad-4', label: 'Дымка' }
];

export const TOGGLES = [
  { id: 'wifi', label: 'Wi-Fi', glyph: 'wifi' },
  { id: 'bt', label: 'Bluetooth', glyph: 'bluetooth' },
  { id: 'dnd', label: 'Тишина', glyph: 'moon' },
  { id: 'flashlight', label: 'Фонарик', glyph: 'flashlight' },
  { id: 'airplane', label: 'В самолёте', glyph: 'airplane' },
  { id: 'saver', label: 'Экономия', glyph: 'power' }
];

export const SUGGESTIONS = [
  'Созвон через 40 минут — открыть ссылку',
  'Вы обычно слушаете музыку в это время',
  'До встречи 25 минут пешком',
  'Пора сделать паузу: 48 минут экрана'
];
