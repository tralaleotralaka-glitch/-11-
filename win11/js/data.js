// All demo content lives here. Nothing is fetched: the launcher is a local concept.

const today = new Date();
const pad = (n) => String(n).padStart(2, '0');
const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const dayOffset = (n) => {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return iso(d);
};

export const APPS = [
  {
    id: 'files', name: 'Проводник', icon: 'files', category: 'Система',
    tint: ['#ffc857', '#e88b2e'], size: [940, 620], taskbar: true,
    desc: 'Файлы, папки и корзина — всё на месте.'
  },
  {
    id: 'terminal', name: 'Терминал', icon: 'terminal', category: 'Система',
    tint: ['#2dd4bf', '#0f766e'], size: [760, 500], taskbar: true,
    desc: 'Настоящая командная строка с командами и историей.'
  },
  {
    id: 'settings', name: 'Параметры', icon: 'settings', category: 'Система',
    tint: ['#94a3b8', '#475569'], size: [900, 640], taskbar: true,
    desc: 'Темы, акценты, обои, панель задач и данные.'
  },
  {
    id: 'notes', name: 'Заметки', icon: 'notes', category: 'Продуктивность',
    tint: ['#fbbf24', '#f59e0b'], size: [820, 560],
    desc: 'Быстрые заметки, которые сохраняются на устройстве.'
  },
  {
    id: 'photos', name: 'Фотографии', icon: 'photos', category: 'Медиа',
    tint: ['#f472b6', '#a855f7'], size: [900, 620], taskbar: true,
    desc: 'Галерея абстрактных обоев и снимков концепта.'
  },
  {
    id: 'weather', name: 'Погода', icon: 'weather', category: 'Медиа',
    tint: ['#38bdf8', '#2563eb'], size: [780, 580],
    desc: 'Сейчас, по часам и на пять дней — без рекламы.'
  },
  {
    id: 'calendar', name: 'Календарь', icon: 'calendar', category: 'Продуктивность',
    tint: ['#fb7185', '#e11d48'], size: [880, 600],
    desc: 'Месяц, встречи и добавление событий.'
  },
  {
    id: 'calculator', name: 'Калькулятор', icon: 'calculator', category: 'Система',
    tint: ['#34d399', '#0d9488'], size: [420, 580],
    desc: 'Быстрый калькулятор с клавиатурой.'
  },
  {
    id: 'music', name: 'Музыка', icon: 'music', category: 'Медиа',
    tint: ['#c084fc', '#7c3aed'], size: [860, 580],
    desc: 'Плейлист для фокуса и плеер с прогрессом.'
  },
  {
    id: 'about', name: 'О проекте', icon: 'about', category: 'Система',
    tint: ['#60a5fa', '#4f46e5'], size: [720, 560],
    desc: 'Что это, горячие клавиши и принципы.'
  }
];

export const APP_MAP = Object.fromEntries(APPS.map((app) => [app.id, app]));

export const DESKTOP_ICONS = [
  { id: 'pc', app: 'files', name: 'Этот компьютер', icon: 'pc', tone: 'system' },
  { id: 'bin', app: 'files', name: 'Корзина', icon: 'bin', tone: 'system' },
  { id: 'notes', app: 'notes', name: 'Заметки', icon: 'notes', tone: 'warm' },
  { id: 'photos', app: 'photos', name: 'Фотографии', icon: 'photos', tone: 'rose' },
  { id: 'terminal', app: 'terminal', name: 'Терминал', icon: 'terminal', tone: 'mint' },
  { id: 'about', app: 'about', name: 'О проекте', icon: 'about', tone: 'blue' }
];

export const WALLPAPERS = [
  { id: 'bloom', name: 'Bloom', sub: 'синий · фиолетовый' },
  { id: 'dusk', name: 'Dusk', sub: 'закат · янтарь' },
  { id: 'mint', name: 'Mint', sub: 'бирюза · мята' },
  { id: 'midnight', name: 'Midnight', sub: 'графит · ночь' }
];

export const ACCENTS = [
  { id: 'blue', name: 'Голубой', color: '#4cc2ff' },
  { id: 'violet', name: 'Фиолетовый', color: '#b69cff' },
  { id: 'teal', name: 'Бирюзовый', color: '#4fe0c1' },
  { id: 'pink', name: 'Розовый', color: '#ff8ac2' },
  { id: 'amber', name: 'Янтарный', color: '#ffc266' },
  { id: 'green', name: 'Зелёный', color: '#8ee08a' }
];

export const FOLDERS = {
  root: { id: 'root', name: 'Этот компьютер', parent: null, kind: 'root' },
  desktop: { id: 'desktop', name: 'Рабочий стол', parent: 'root', kind: 'folder' },
  documents: { id: 'documents', name: 'Документы', parent: 'root', kind: 'folder' },
  downloads: { id: 'downloads', name: 'Загрузки', parent: 'root', kind: 'folder' },
  pictures: { id: 'pictures', name: 'Изображения', parent: 'root', kind: 'folder' },
  music: { id: 'music', name: 'Музыка', parent: 'root', kind: 'folder' },
  projects: { id: 'projects', name: 'Проекты', parent: 'root', kind: 'folder' },
  win11: { id: 'win11', name: 'win11-launcher', parent: 'projects', kind: 'folder' },
  aura: { id: 'aura', name: 'aura-launcher', parent: 'projects', kind: 'folder' },
  bin: { id: 'bin', name: 'Корзина', parent: null, kind: 'bin' }
};

export const FILES = [
  // Desktop
  { id: 'd-desktop-1', parent: 'desktop', name: 'Идеи.txt', type: 'text', size: '2 КБ', modified: 'сегодня, 08:42', content: 'Win11 Launcher\n\n— окна, которые не мешают\n— Flow вместо поиска\n— виджеты, которые можно трогать\n— ни одной рекламы\n' },
  { id: 'd-desktop-2', parent: 'desktop', name: 'Смета.xlsx', type: 'sheet', size: '18 КБ', modified: 'вчера, 19:12' },
  { id: 'd-desktop-3', parent: 'desktop', name: 'win11-preview.png', type: 'image', size: '1,8 МБ', modified: 'вчера, 16:03', photo: 'p1' },

  // Documents
  { id: 'd-doc-1', parent: 'documents', name: 'Идеи для лаунчера.txt', type: 'text', size: '4 КБ', modified: 'сегодня, 09:18', content: 'Главная мысль\n\nЛаунчер не должен удерживать. Он должен возвращать время.\n\n1. Flow — одна строка, которая понимает намерение.\n2. Окна — привычная модель, но без визуального шума.\n3. Виджеты — только те, что отвечают на вопрос сейчас.\n4. Приватность — данные остаются на устройстве.\n\nСделано как концепт, без копирования кода и бренда Microsoft.\n' },
  { id: 'd-doc-2', parent: 'documents', name: 'Договор.pdf', type: 'pdf', size: '320 КБ', modified: '28 ноября, 14:40' },
  { id: 'd-doc-3', parent: 'documents', name: 'Смета проекта.xlsx', type: 'sheet', size: '42 КБ', modified: '27 ноября, 11:05' },
  { id: 'd-doc-4', parent: 'documents', name: 'Чек-лист релиза.md', type: 'code', size: '6 КБ', modified: '26 ноября, 18:31', content: '- [x] светлая и тёмная темы\n- [x] акценты и обои\n- [x] окна, снапы и task view\n- [x] Flow-команды\n- [ ] установить Ауру на настоящий телефон\n' },

  // Downloads
  { id: 'd-down-1', parent: 'downloads', name: 'Win11Launcher-1.0.0.apk', type: 'apk', size: '3,1 МБ', modified: 'сегодня, 09:40' },
  { id: 'd-down-2', parent: 'downloads', name: 'bloom-wallpaper.svg', type: 'image', size: '84 КБ', modified: 'вчера, 21:14', photo: 'p2' },
  { id: 'd-down-3', parent: 'downloads', name: 'focus-mix.mp3', type: 'audio', size: '8,4 МБ', modified: 'вчера, 20:02' },
  { id: 'd-down-4', parent: 'downloads', name: 'notes-backup.zip', type: 'archive', size: '1,2 МБ', modified: '25 ноября, 12:20' },

  // Pictures
  { id: 'd-pic-1', parent: 'pictures', name: 'bloom.jpg', type: 'image', size: '2,4 МБ', modified: 'сегодня, 07:55', photo: 'p1' },
  { id: 'd-pic-2', parent: 'pictures', name: 'dusk.jpg', type: 'image', size: '3,1 МБ', modified: 'вчера, 18:20', photo: 'p2' },
  { id: 'd-pic-3', parent: 'pictures', name: 'mint.jpg', type: 'image', size: '1,9 МБ', modified: 'вчера, 15:02', photo: 'p3' },
  { id: 'd-pic-4', parent: 'pictures', name: 'midnight.jpg', type: 'image', size: '2,8 МБ', modified: '29 ноября, 23:10', photo: 'p4' },

  // Music
  { id: 'd-mus-1', parent: 'music', name: 'Says — Nils Frahm.mp3', type: 'audio', size: '8,4 МБ', modified: 'вчера, 20:02' },
  { id: 'd-mus-2', parent: 'music', name: 'Weightless — Marconi Union.mp3', type: 'audio', size: '9,1 МБ', modified: '28 ноября, 21:40' },
  { id: 'd-mus-3', parent: 'music', name: 'Near Light — Ólafur Arnalds.mp3', type: 'audio', size: '7,8 МБ', modified: '27 ноября, 19:20' },

  // Projects
  { id: 'd-proj-1', parent: 'projects', name: 'win11-launcher', type: 'folder', target: 'win11', size: '—', modified: 'сегодня, 09:44' },
  { id: 'd-proj-2', parent: 'projects', name: 'aura-launcher', type: 'folder', target: 'aura', size: '—', modified: 'вчера, 22:15' },
  { id: 'd-proj-3', parent: 'projects', name: 'README.md', type: 'code', size: '8 КБ', modified: 'сегодня, 09:30', content: '# Win11 Launcher\n\nКонцепт лаунчера в духе Windows 11.\n\n- HTML, CSS, ES-модули\n- без сборщика и внешних запросов\n- APK через GitHub Actions\n' },

  // win11 folder
  { id: 'd-win-1', parent: 'win11', name: 'index.html', type: 'code', size: '4 КБ', modified: 'сегодня, 09:44', content: '<!doctype html>...' },
  { id: 'd-win-2', parent: 'win11', name: 'main.css', type: 'code', size: '64 КБ', modified: 'сегодня, 09:44' },
  { id: 'd-win-3', parent: 'win11', name: 'assets', type: 'folder', target: 'pictures', size: '—', modified: 'сегодня, 09:44' },

  // aura folder
  { id: 'd-aura-1', parent: 'aura', name: 'AuraLauncher.apk', type: 'apk', size: '2,6 МБ', modified: 'вчера, 22:15' },
  { id: 'd-aura-2', parent: 'aura', name: 'README.md', type: 'code', size: '6 КБ', modified: 'вчера, 22:15', content: '# Аура\n\nСпокойный домашний экран для Android.\n' }
];

export const RECYCLE = [
  { id: 'r1', name: 'старый-макет.fig', type: 'image', size: '12 МБ', deleted: 'вчера' },
  { id: 'r2', name: 'черновик.txt', type: 'text', size: '1 КБ', deleted: '28 ноября' }
];

export const PHOTOS = [
  { id: 'p1', title: 'Bloom', place: 'Москва', date: '1 декабря 2026', gradient: 'linear-gradient(140deg,#071329 0%,#1d4ed8 35%,#7c3aed 62%,#0ea5e9 100%)', tone: 'blue' },
  { id: 'p2', title: 'Dusk', place: 'Сочи', date: '30 ноября 2026', gradient: 'linear-gradient(135deg,#210b1f 0%,#7c2d12 35%,#db2777 68%,#f59e0b 100%)', tone: 'warm' },
  { id: 'p3', title: 'Mint', place: 'Санкт-Петербург', date: '29 ноября 2026', gradient: 'linear-gradient(135deg,#041b1a 0%,#0f766e 40%,#22d3ee 72%,#a7f3d0 100%)', tone: 'mint' },
  { id: 'p4', title: 'Midnight', place: 'Мурманск', date: '28 ноября 2026', gradient: 'linear-gradient(135deg,#030712 0%,#111827 40%,#1e3a8a 72%,#334155 100%)', tone: 'night' },
  { id: 'p5', title: 'Orbit', place: 'Казань', date: '27 ноября 2026', gradient: 'radial-gradient(circle at 30% 25%,#fef3c7,#fb923c 25%,#7c2d12 55%,#111827 100%)', tone: 'warm' },
  { id: 'p6', title: 'Tide', place: 'Владивосток', date: '26 ноября 2026', gradient: 'linear-gradient(160deg,#03121f,#0e7490 45%,#38bdf8 70%,#e0f2fe 100%)', tone: 'blue' },
  { id: 'p7', title: 'Petal', place: 'Тбилиси', date: '25 ноября 2026', gradient: 'radial-gradient(circle at 70% 30%,#fdf2f8,#f472b6 30%,#9d174d 60%,#1f0a17 100%)', tone: 'rose' },
  { id: 'p8', title: 'Field', place: 'Калининград', date: '24 ноября 2026', gradient: 'linear-gradient(150deg,#052e16,#16a34a 38%,#bef264 70%,#ecfccb 100%)', tone: 'green' },
  { id: 'p9', title: 'Steel', place: 'Екатеринбург', date: '23 ноября 2026', gradient: 'linear-gradient(135deg,#0f172a,#475569 45%,#94a3b8 72%,#e2e8f0 100%)', tone: 'steel' }
];

export const PHOTO_MAP = Object.fromEntries(PHOTOS.map((photo) => [photo.id, photo]));

export const WEATHER = {
  moscow: {
    id: 'moscow', city: 'Москва', now: -3, condition: 'Небольшой снег', icon: 'snow',
    feels: -7, humidity: 84, wind: 4.2, pressure: 744, visibility: 9, sunrise: '08:32', sunset: '16:57',
    hourly: [
      { t: 'Сейчас', temp: -3, icon: 'snow' }, { t: '10:00', temp: -3, icon: 'snow' },
      { t: '11:00', temp: -2, icon: 'cloud' }, { t: '12:00', temp: -2, icon: 'cloud' },
      { t: '13:00', temp: -1, icon: 'cloud' }, { t: '14:00', temp: -1, icon: 'snow' },
      { t: '15:00', temp: -2, icon: 'snow' }, { t: '16:00', temp: -3, icon: 'snow' }
    ],
    daily: [
      { d: 'Сегодня', hi: -1, lo: -5, icon: 'snow', sub: 'снег' },
      { d: 'Ср', hi: -2, lo: -6, icon: 'snow', sub: 'снег' },
      { d: 'Чт', hi: 0, lo: -4, icon: 'cloud', sub: 'облачно' },
      { d: 'Пт', hi: 1, lo: -3, icon: 'rain', sub: 'мокрый снег' },
      { d: 'Сб', hi: -2, lo: -7, icon: 'snow', sub: 'снег' }
    ]
  },
  spb: {
    id: 'spb', city: 'Санкт-Петербург', now: 1, condition: 'Дождь', icon: 'rain',
    feels: -2, humidity: 91, wind: 6.1, pressure: 748, visibility: 6, sunrise: '09:12', sunset: '16:41',
    hourly: [
      { t: 'Сейчас', temp: 1, icon: 'rain' }, { t: '10:00', temp: 1, icon: 'rain' },
      { t: '11:00', temp: 2, icon: 'rain' }, { t: '12:00', temp: 2, icon: 'cloud' },
      { t: '13:00', temp: 2, icon: 'cloud' }, { t: '14:00', temp: 1, icon: 'rain' },
      { t: '15:00', temp: 1, icon: 'rain' }, { t: '16:00', temp: 0, icon: 'snow' }
    ],
    daily: [
      { d: 'Сегодня', hi: 2, lo: -1, icon: 'rain', sub: 'дождь' },
      { d: 'Ср', hi: 2, lo: 0, icon: 'rain', sub: 'дождь' },
      { d: 'Чт', hi: 3, lo: 0, icon: 'cloud', sub: 'облачно' },
      { d: 'Пт', hi: 1, lo: -2, icon: 'snow', sub: 'снег' },
      { d: 'Сб', hi: 0, lo: -4, icon: 'snow', sub: 'снег' }
    ]
  },
  sochi: {
    id: 'sochi', city: 'Сочи', now: 12, condition: 'Переменная облачность', icon: 'weather',
    feels: 11, humidity: 62, wind: 2.8, pressure: 760, visibility: 10, sunrise: '07:38', sunset: '17:02',
    hourly: [
      { t: 'Сейчас', temp: 12, icon: 'weather' }, { t: '10:00', temp: 12, icon: 'weather' },
      { t: '11:00', temp: 13, icon: 'sun' }, { t: '12:00', temp: 14, icon: 'sun' },
      { t: '13:00', temp: 14, icon: 'weather' }, { t: '14:00', temp: 13, icon: 'weather' },
      { t: '15:00', temp: 12, icon: 'cloud' }, { t: '16:00', temp: 11, icon: 'cloud' }
    ],
    daily: [
      { d: 'Сегодня', hi: 14, lo: 8, icon: 'weather', sub: 'облачно' },
      { d: 'Ср', hi: 15, lo: 9, icon: 'sun', sub: 'солнечно' },
      { d: 'Чт', hi: 14, lo: 8, icon: 'weather', sub: 'облачно' },
      { d: 'Пт', hi: 13, lo: 7, icon: 'rain', sub: 'дождь' },
      { d: 'Сб', hi: 14, lo: 8, icon: 'sun', sub: 'солнечно' }
    ]
  }
};

export const DEFAULT_EVENTS = [
  { id: 'e1', date: iso(today), time: '10:00', end: '10:30', title: 'Планёрка команды', place: 'Meet · 12 минут', color: 'blue' },
  { id: 'e2', date: iso(today), time: '14:00', end: '15:00', title: 'Созвон по дизайну', place: 'Fluent · wireframes', color: 'violet' },
  { id: 'e3', date: iso(today), time: '18:30', end: '19:00', title: 'Прогулка без телефона', place: 'Парк', color: 'green' },
  { id: 'e4', date: dayOffset(1), time: '09:30', end: '10:00', title: 'Ретро спринта', place: 'Онлайн', color: 'amber' },
  { id: 'e5', date: dayOffset(2), time: '16:00', end: '17:00', title: 'Демо для команды', place: 'Сцена', color: 'pink' },
  { id: 'e6', date: dayOffset(-1), time: '12:00', end: '13:00', title: 'Обед с Аней', place: 'Кафе на Патриарших', color: 'teal' }
];

export const DEFAULT_NOTES = [
  { id: 'n1', title: 'Идеи для Flow', body: 'Flow должен понимать не команды, а намерения.\n\n— «сделай тише» → ночной режим\n— «мне нужен фокус» → таймер 25 минут\n— «открой то, что вчера» → последние файлы\n— «убери всё лишнее» → свернуть окна и очистить уведомления', updated: Date.now() - 1000 * 60 * 24 },
  { id: 'n2', title: 'Список покупок', body: '— молоко\n— хлеб\n— кофе в зёрнах\n— лампы для настольной\n— что-нибудь к чаю', updated: Date.now() - 1000 * 60 * 90 },
  { id: 'n3', title: 'Пятница', body: 'Созвон в 16:00.\nНе забыть отправить макет.\nВечером — без экрана хотя бы час.', updated: Date.now() - 1000 * 60 * 60 * 5 }
];

export const DEFAULT_TASKS = [
  { id: 't1', title: 'Собрать APK Win11', done: true },
  { id: 't2', title: 'Проверить Flow-команды', done: false },
  { id: 't3', title: 'Сделать светлую тему', done: true },
  { id: 't4', title: 'Прогулка в 18:30', done: false }
];

export const DEFAULT_NOTIFICATIONS = [
  { id: 'notif1', app: 'calendar', icon: 'calendar', title: 'Планёрка команды', body: 'Через 12 минут · Google Meet', time: 'сейчас', tone: 'blue' },
  { id: 'notif2', app: 'notes', icon: 'notes', title: 'Заметка обновлена', body: '«Идеи для Flow» · 2 минуты назад', time: '2 мин', tone: 'amber' },
  { id: 'notif3', app: 'music', icon: 'music', title: 'Nils Frahm — Says', body: 'Продолжить прослушивание', time: '8 мин', tone: 'violet' },
  { id: 'notif4', app: 'weather', icon: 'snow', title: 'Снег до вечера', body: '−3°, ощущается как −7°', time: '20 мин', tone: 'sky' }
];

export const NOTIFICATIONS = [];

export const MUSIC = [
  { id: 'm1', title: 'Says', artist: 'Nils Frahm', album: 'Spaces', duration: 513, gradient: 'linear-gradient(145deg,#312e81,#7c3aed 52%,#f0abfc)' },
  { id: 'm2', title: 'Weightless', artist: 'Marconi Union', album: 'Ambient Transmissions', duration: 480, gradient: 'linear-gradient(145deg,#042f2e,#0d9488 55%,#99f6e4)' },
  { id: 'm3', title: 'Near Light', artist: 'Ólafur Arnalds', album: 'Living Room Songs', duration: 208, gradient: 'linear-gradient(145deg,#1e1b4b,#4f46e5 50%,#a5b4fc)' },
  { id: 'm4', title: 'A Walk', artist: 'Tycho', album: 'Dive', duration: 308, gradient: 'linear-gradient(145deg,#3b0764,#db2777 55%,#fbcfe8)' },
  { id: 'm5', title: 'Kerala', artist: 'Bonobo', album: 'Migration', duration: 236, gradient: 'linear-gradient(145deg,#052e16,#16a34a 52%,#fde68a)' }
];

export const RECOMMENDED = [
  { id: 'rec1', app: 'notes', note: 'n1', name: 'Идеи для Flow', sub: 'Заметка · вчера', icon: 'notes' },
  { id: 'rec2', app: 'files', folder: 'documents', name: 'Идеи для лаунчера.txt', sub: 'Документы · сегодня', icon: 'document' },
  { id: 'rec3', app: 'photos', photo: 'p1', name: 'bloom.jpg', sub: 'Изображения · сегодня', icon: 'image' },
  { id: 'rec4', app: 'files', folder: 'downloads', name: 'Win11Launcher-1.0.0.apk', sub: 'Загрузки · сегодня', icon: 'download' }
];

export const STOCKS = [
  { ticker: 'MSFT', price: '427,14', delta: '+1,84', up: true, data: [18, 22, 20, 26, 24, 30, 28, 34, 33, 38] },
  { ticker: 'NVDA', price: '183,22', delta: '+3,12', up: true, data: [20, 18, 24, 22, 28, 32, 30, 36, 40, 42] },
  { ticker: 'YNDX', price: '4 812', delta: '−0,64', up: false, data: [34, 30, 32, 28, 30, 26, 24, 27, 22, 20] }
];

export const WEATHER_CITIES = Object.keys(WEATHER);

export const SHORTCUTS = [
  ['Win / Ctrl + Esc', 'Меню «Пуск»'],
  ['Ctrl + K', 'Flow — поиск и команды'],
  ['Win + E', 'Проводник'],
  ['Win + D', 'Свернуть все окна'],
  ['Win + L', 'Экран блокировки'],
  ['Alt + Tab', 'Переключение окон'],
  ['Win + ← / →', 'Прикрепить окно'],
  ['Alt + F4', 'Закрыть активное окно'],
  ['? / F1', 'О проекте'],
  ['Esc', 'Закрыть слой или меню']
];

export const QUOTES = [
  'Меньше шума — больше времени.',
  'Технология должна исчезать, оставляя результат.',
  'Один экран. Одна мысль. Один шаг.',
  'Сделано, чтобы возвращать внимание, а не забирать его.'
];
