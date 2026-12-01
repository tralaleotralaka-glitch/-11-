import { APPS, APP_MAP, FILES, FOLDERS, PHOTOS, ACCENTS, WALLPAPERS } from './data.js';
import { icon } from './icons.js';
import { state, setSetting, startFocus, clearNotifications, addNote, update } from './store.js';
import {
  $, $$, closeLayer, escapeHtml, getLayer, openLayer, toast
} from './ui.js';
import { minimizeAllWindows, closeAllWindows, openWindow } from './windows.js';
import { openLockScreen, openWidgets, openNotifications, openQuickSettings } from './panels.js';

let inputValue = '';
let active = 0;
let flat = [];
let sections = [];
let suggestions = [];

export function openFlow(initial = '') {
  const current = getLayer();
  if (current?.el?.dataset.layer === 'search') {
    closeLayer();
    return;
  }
  inputValue = initial;
  active = 0;
  openLayer({
    id: 'search',
    className: 'layer--search',
    ariaLabel: 'Flow — поиск и команды',
    html: flowMarkup(),
    onMount: mountFlow,
    onClose: () => window.dispatchEvent(new CustomEvent('layer:change', { detail: { name: null } }))
  });
  window.dispatchEvent(new CustomEvent('layer:change', { detail: { name: 'search' } }));
}

function flowMarkup() {
  return `
    <div class="flow">
      <div class="flow__head">
        <span class="flow__mark">${icon('sparkles', 14)}</span>
        <b>Flow</b><span>· локально, без интернета</span>
        <kbd>Esc</kbd>
      </div>
      <div class="flow__field">
        ${icon('search', 21)}
        <input type="text" data-flow-input value="${escapeHtml(inputValue)}" placeholder="Найти приложение, файл или сказать, что сделать…" autocomplete="off" spellcheck="false" aria-label="Flow">
        <kbd>Enter</kbd>
      </div>
      <div class="flow__body" data-flow-body></div>
      <div class="flow__foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> выбор</span>
        <span><kbd>Enter</kbd> открыть</span>
        <span><kbd>Esc</kbd> закрыть</span>
        <span style="margin-left:auto">Flow понимает «тёмная тема», «фокус 25», «заметка …»</span>
      </div>
    </div>
  `;
}

function mountFlow(api) {
  const input = $('[data-flow-input]', api.panel);
  const body = $('[data-flow-body]', api.panel);
  input?.focus({ preventScroll: true });
  if (input) {
    const len = input.value.length;
    input.setSelectionRange(len, len);
  }
  render();

  api.panel.addEventListener('input', (event) => {
    if (!event.target.matches('[data-flow-input]')) return;
    inputValue = event.target.value;
    active = 0;
    render();
  });

  api.panel.addEventListener('keydown', (event) => {
    if (!event.target.matches('[data-flow-input]')) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (flat.length) {
        active = (active + 1) % flat.length;
        render();
        $('.flow-result.is-active', body)?.scrollIntoView({ block: 'nearest' });
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (flat.length) {
        active = (active - 1 + flat.length) % flat.length;
        render();
        $('.flow-result.is-active', body)?.scrollIntoView({ block: 'nearest' });
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = flat[active] || flat[0];
      if (item) execute(item);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeLayer();
    }
  });

  api.panel.addEventListener('click', (event) => {
    const row = event.target.closest('[data-flow-index]');
    if (row) {
      const item = flat[Number(row.dataset.flowIndex)];
      if (item) execute(item);
      return;
    }
    const chip = event.target.closest('[data-flow-chip]');
    if (chip) {
      const item = suggestions[Number(chip.dataset.flowChip)];
      if (item) {
        if (item.query !== undefined) {
          inputValue = item.query;
          if (input) input.value = item.query;
          active = 0;
          render();
          input?.focus();
        } else {
          execute(item);
        }
      }
    }
  });

  function render() {
    const query = inputValue.trim();
    const data = query ? buildSearch(query) : buildDefault();
    sections = data.sections;
    suggestions = data.suggestions || [];
    flat = sections.flatMap((section) => section.items);
    if (active >= flat.length) active = 0;
    body.innerHTML = sectionsMarkup(sections, suggestions);
  }
}

function sectionsMarkup(groups, chips) {
  const parts = [];
  let index = 0;
  if (chips.length) {
    parts.push(`<div class="flow__suggestions">${chips.map((chip, i) => `
      <button class="flow-chip" type="button" data-flow-chip="${i}">${icon(chip.icon, 12)}${escapeHtml(chip.label)}</button>
    `).join('')}</div>`);
  }
  groups.forEach((group) => {
    parts.push(`<div class="flow__group-label">${escapeHtml(group.label)}</div>`);
    group.items.forEach((item) => {
      const currentIndex = index++;
      parts.push(`
        <button class="flow-result${currentIndex === active ? ' is-active' : ''}" type="button" data-flow-index="${currentIndex}">
          <span class="flow-result__icon${item.action ? ' is-action' : ''}${
            item.tint ? '' : ''
          }" style="${item.tint ? `--ta:${item.tint[0]};--tb:${item.tint[1]}` : ''}">${icon(item.icon, 16)}</span>
          <span class="flow-result__text"><b>${escapeHtml(item.label)}</b><span>${escapeHtml(item.sub || '')}</span></span>
          <span class="flow-result__badge">${escapeHtml(item.type || '')}</span>
        </button>
      `);
    });
  });
  if (!groups.length) {
    parts.push(`<div class="flow__group-label">Flow</div>
      <div class="flow-result"><span class="flow-result__icon is-action">${icon('sparkles', 16)}</span>
      <span class="flow-result__text"><b>Ничего не нашлось</b><span>Попробуйте «открой проводник», «тёмная тема», «фокус 25» или «заметка …»</span></span></div>`);
  }
  return parts.join('');
}

function buildDefault() {
  const appItems = APPS.slice(0, 7).map(appItem);
  const actions = [
    actionItem('Открыть Проводник', 'Файлы и папки', 'folderOpen', () => { closeLayer(); openWindow('files'); }, 'приложение'),
    actionItem(state.theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему', 'Оформление', state.theme === 'dark' ? 'sun' : 'moon', () => toggleTheme(), 'команда'),
    actionItem('Запустить фокус на 25 минут', 'Таймер и тишина', 'focus', () => runFocus(25), 'команда'),
    actionItem('Сменить обои', 'Персонализация', 'wall', () => cycleWallpaper(), 'команда'),
    actionItem('Свернуть все окна', 'Показать рабочий стол', 'minimize', () => { closeLayer(); minimizeAllWindows(); }, 'команда'),
    actionItem('Виджеты', 'Погода, задачи и музыка', 'widgets', () => { closeLayer(); window.setTimeout(openWidgets, 60); }, 'приложение'),
    actionItem('Уведомления и календарь', 'Центр уведомлений', 'bell', () => { closeLayer(); window.setTimeout(openNotifications, 60); }, 'приложение'),
    actionItem('Заблокировать экран', 'Экран блокировки', 'lock', () => { closeLayer(); openLockScreen(); }, 'команда')
  ];
  return {
    sections: [
      { label: 'Приложения', items: appItems },
      { label: 'Быстрые действия', items: actions }
    ],
    suggestions: [
      { label: 'Тёмная тема', icon: 'moon', query: 'тёмная тема' },
      { label: 'Фокус 25', icon: 'focus', query: 'фокус 25' },
      { label: 'Проводник', icon: 'folderOpen', query: 'проводник' },
      { label: 'Погода', icon: 'weather', query: 'погода' }
    ]
  };
}

function buildSearch(query) {
  const q = normalize(query);
  const commands = parseCommands(query, q);
  const appMatches = APPS
    .filter((app) => normalize(`${app.name} ${app.id} ${app.desc} ${app.category}`).includes(q))
    .map(appItem);
  const fileMatches = FILES
    .filter((file) => normalize(file.name).includes(q))
    .slice(0, 7)
    .map(fileItem);
  const noteMatches = state.notes
    .filter((note) => normalize(`${note.title} ${note.body}`).includes(q))
    .slice(0, 3)
    .map((note) => ({
      label: note.title, sub: 'Заметка · ' + (note.body.split('\n')[0] || ''), type: 'заметка', icon: 'notes', action: true,
      run: () => { closeLayer(); openWindow('notes', { noteId: note.id }); }
    }));
  const actionMatches = defaultActions()
    .filter((action) => normalize(`${action.label} ${action.sub}`).includes(q))
    .slice(0, 5);

  const groups = [];
  if (commands.length) groups.push({ label: 'Flow', items: commands });
  if (appMatches.length) groups.push({ label: 'Приложения', items: appMatches });
  if (fileMatches.length) groups.push({ label: 'Файлы', items: fileMatches });
  if (noteMatches.length) groups.push({ label: 'Заметки', items: noteMatches });
  if (actionMatches.length) groups.push({ label: 'Действия', items: actionMatches });

  return {
    sections: groups,
    suggestions: [
      { label: 'Открыть проводник', icon: 'sparkles', query: 'открой проводник' },
      { label: 'Тёмная тема', icon: 'moon', query: 'тёмная тема' },
      { label: 'Фокус 25', icon: 'focus', query: 'фокус 25' },
      { label: 'Новая заметка', icon: 'notes', query: 'заметка купить хлеб' }
    ]
  };
}

function parseCommands(query, q) {
  const out = [];
  const push = (label, sub, iconName, run) => out.push({
    label, sub, icon: iconName, type: 'команда', action: true, run
  });

  const noteMatch = query.match(/^(?:заметка|запиши|note)\s+(.+)/i);
  if (noteMatch) {
    const text = noteMatch[1].trim();
    push(`Создать заметку «${text}»`, 'Сохранится на устройстве', 'notes', () => {
      const body = text;
      const note = addNote({ id: uidNote(), title: text.slice(0, 42), body, updated: Date.now() });
      closeLayer();
      openWindow('notes', { noteId: note.id });
      toast({ title: 'Заметка создана', body: text.slice(0, 48), iconName: 'notes', tone: 'amber' });
    });
  }

  const focusMatch = query.match(/^фокус(?:\s+(\d{1,3}))?/i);
  if (focusMatch) {
    const minutes = Math.min(480, Math.max(1, Number(focusMatch[1] || 25)));
    push(`Запустить фокус на ${minutes} мин`, 'Скрыть лишнее и сосредоточиться', 'focus', () => runFocus(minutes));
  }

  if (/^(?:тёмн|темн|dark)/i.test(q)) push('Включить тёмную тему', 'Оформление', 'moon', () => setTheme('dark'));
  if (/^(?:светл|light)/i.test(q)) push('Включить светлую тему', 'Оформление', 'sun', () => setTheme('light'));
  if (/^(?:обои|wallpaper)/i.test(q)) {
    const wall = WALLPAPERS.find((item) => q.includes(normalize(item.name))) || null;
    push(wall ? `Установить обои «${wall.name}»` : 'Сменить обои', 'Персонализация рабочего стола', 'wall', () => {
      if (wall) setWallpaper(wall.id); else cycleWallpaper();
    });
  }
  const accent = ACCENTS.find((item) => q.includes(normalize(item.name).slice(0, 5)));
  if (/^(?:акцент|accent)/i.test(q) && accent) {
    push(`Акцент «${accent.name}»`, 'Цвет системы', 'palette', () => setAccent(accent.id));
  }
  const openMatch = query.match(/^(?:открой|открыть|open)\s+(.+)/i);
  if (openMatch) {
    const target = normalize(openMatch[1]);
    const app = APPS.find((item) => normalize(`${item.name} ${item.id}`).includes(target))
      || APPS.find((item) => target.includes(normalize(item.name).split(' ')[0]));
    if (app) push(`Открыть «${app.name}»`, 'Приложение', app.icon, () => { closeLayer(); openWindow(app.id); });
  }
  const findMatch = query.match(/^(?:найди|найти|find)\s+(.+)/i);
  if (findMatch) {
    const target = findMatch[1].trim();
    push(`Найти «${target}» в Проводнике`, 'Файлы и папки', 'search', () => { closeLayer(); openWindow('files', { folder: 'root', search: target }); });
  }
  if (/^(?:сверни|свернуть|minimi[sz]e)/i.test(q)) push('Свернуть все окна', 'Показать рабочий стол', 'minimize', () => { closeLayer(); minimizeAllWindows(); });
  if (/(?:очисти|очистить).*(?:уведомлен|notif)/i.test(q)) push('Очистить уведомления', 'Центр уведомлений', 'bellOff', () => {
    clearNotifications();
    closeLayer();
    toast({ title: 'Уведомления очищены', iconName: 'bellOff', tone: 'green' });
  });
  if (/^(?:заблокируй|блокировка|lock)/i.test(q)) push('Заблокировать экран', 'Экран блокировки', 'lock', () => { closeLayer(); openLockScreen(); });
  if (/^(?:помощь|help|справка)/i.test(q)) push('Помощь и горячие клавиши', 'О проекте', 'help', () => { closeLayer(); openWindow('about'); });
  if (/^(?:виджет|widgets?)/i.test(q)) push('Открыть виджеты', 'Погода, задачи и музыка', 'widgets', () => { closeLayer(); window.setTimeout(openWidgets, 60); });
  if (/^(?:быстрые настройки|quick)/i.test(q)) push('Быстрые настройки', 'Wi-Fi, звук и яркость', 'settings', () => { closeLayer(); window.setTimeout(openQuickSettings, 60); });

  const brightness = q.match(/^яркость\s+(\d{1,3})/);
  if (brightness) push(`Яркость ${Math.min(100, Number(brightness[1]))}%`, 'Экран', 'sun', () => {
    update((s) => { s.brightness = Math.min(100, Number(brightness[1])); }, 'brightness');
    closeLayer();
    toast({ title: `Яркость ${Math.min(100, Number(brightness[1]))}%`, iconName: 'sun', tone: 'amber' });
  });
  const volume = q.match(/^громкость\s+(\d{1,3})/);
  if (volume) push(`Громкость ${Math.min(100, Number(volume[1]))}%`, 'Звук', 'volume', () => {
    update((s) => { s.volume = Math.min(100, Number(volume[1])); }, 'volume');
    closeLayer();
    toast({ title: `Громкость ${Math.min(100, Number(volume[1]))}%`, iconName: 'volume', tone: 'blue' });
  });

  return out;
}

function defaultActions() {
  return [
    actionItem('Проводник', 'Открыть файлы', 'folderOpen', () => { closeLayer(); openWindow('files'); }, 'приложение'),
    actionItem('Параметры', 'Система и персонализация', 'settings', () => { closeLayer(); openWindow('settings'); }, 'приложение'),
    actionItem('Терминал', 'Командная строка', 'terminal', () => { closeLayer(); openWindow('terminal'); }, 'приложение'),
    actionItem('Погода', 'Прогноз на пять дней', 'weather', () => { closeLayer(); openWindow('weather'); }, 'приложение'),
    actionItem('Календарь', 'Встречи и события', 'calendar', () => { closeLayer(); openWindow('calendar'); }, 'приложение'),
    actionItem('Заметки', 'Быстрые записи', 'notes', () => { closeLayer(); openWindow('notes'); }, 'приложение'),
    actionItem('Фотографии', 'Галерея концепта', 'photos', () => { closeLayer(); openWindow('photos'); }, 'приложение'),
    actionItem('Музыка', 'Плейлист и плеер', 'music', () => { closeLayer(); openWindow('music'); }, 'приложение'),
    actionItem('Виджеты', 'Погода, задачи и музыка', 'widgets', () => { closeLayer(); window.setTimeout(openWidgets, 60); }, 'приложение'),
    actionItem('Заблокировать экран', 'Экран блокировки', 'lock', () => { closeLayer(); openLockScreen(); }, 'команда')
  ];
}

function appItem(app) {
  return {
    label: app.name, sub: app.desc, type: 'приложение', icon: app.icon, tint: app.tint,
    run: () => { closeLayer(); openWindow(app.id); }
  };
}

function fileItem(file) {
  const folder = FOLDERS[file.parent];
  return {
    label: file.name,
    sub: `${folder?.name || 'Файлы'} · ${file.size}`,
    type: 'файл',
    icon: file.type === 'folder' ? 'folder' : file.type === 'image' ? 'image' : file.type === 'audio' ? 'music' : file.type === 'text' ? 'document' : file.type === 'code' ? 'code' : 'document',
    action: true,
    run: () => {
      closeLayer();
      if (file.type === 'folder' && file.target) openWindow('files', { folder: file.target });
      else openWindow('files', { folder: file.parent, select: file.id });
    }
  };
}

function actionItem(label, sub, iconName, run, type = 'действие') {
  return { label, sub, icon: iconName, run, type, action: true };
}

function execute(item) {
  try { item.run?.(); } catch (error) { console.error('[Flow]', error); }
}

function normalize(value) {
  return String(value).toLowerCase().replaceAll('ё', 'е').trim();
}

function uidNote() {
  return `n-${Date.now().toString(36)}`;
}

function setTheme(theme) {
  setSetting('theme', theme);
  closeLayer();
  toast({ title: theme === 'dark' ? 'Тёмная тема' : 'Светлая тема', iconName: theme === 'dark' ? 'moon' : 'sun', tone: theme === 'dark' ? 'violet' : 'amber' });
}
function toggleTheme() { setTheme(state.theme === 'dark' ? 'light' : 'dark'); }
function setWallpaper(id) {
  setSetting('wallpaper', id);
  closeLayer();
  toast({ title: `Обои «${WALLPAPERS.find((w) => w.id === id)?.name || id}»`, iconName: 'wall', tone: 'blue' });
}
function cycleWallpaper() {
  const index = WALLPAPERS.findIndex((w) => w.id === state.wallpaper);
  setWallpaper(WALLPAPERS[(index + 1) % WALLPAPERS.length].id);
}
function setAccent(id) {
  setSetting('accent', id);
  closeLayer();
  toast({ title: `Акцент «${ACCENTS.find((a) => a.id === id)?.name || id}»`, iconName: 'palette', tone: 'pink' });
}
function runFocus(minutes) {
  startFocus(minutes);
  closeLayer();
  toast({ title: `Фокус на ${minutes} мин`, body: 'Flow убрал лишнее. Вернитесь, когда будете готовы.', iconName: 'focus', tone: 'green', action: { label: 'Завершить', run: () => update((s) => { s.focus = null; s.toggles.focus = false; }, 'focus') } });
}
