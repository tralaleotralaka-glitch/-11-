import { APPS, APP_MAP, RECOMMENDED, PHOTOS } from './data.js';
import { icon } from './icons.js';
import { state, setSetting, update } from './store.js';
import {
  $, $$, closeLayer, escapeHtml, getLayer, isMobile, openLayer, toast
} from './ui.js';
import { openWindow, minimizeAllWindows } from './windows.js';
import { openFlow } from './search.js';
import { openLockScreen, openWidgets, showContextMenu } from './panels.js';

let view = 'pinned';
let search = '';
let activeResult = 0;
let results = [];

export function openStart() {
  const current = getLayer();
  if (current?.el?.dataset.layer === 'start') {
    closeLayer();
    return;
  }
  view = 'pinned';
  search = '';
  activeResult = 0;
  openLayer({
    id: 'start',
    className: 'layer--start',
    ariaLabel: 'Меню «Пуск»',
    html: startMarkup(),
    // Typing in Start is a desktop gesture; on a phone the keyboard would
    // cover the app list the moment the menu opens.
    autofocus: isMobile() ? false : null,
    onMount: mountStart,
    onClose: () => dispatchLayer(null)
  });
  dispatchLayer('start');
}

function dispatchLayer(name) {
  window.dispatchEvent(new CustomEvent('layer:change', { detail: { name } }));
}

function startMarkup() {
  return `
    <div class="start">
      <div class="start__search">
        ${icon('search', 16)}
        <input type="text" data-start-search placeholder="Поиск приложений, файлов и действий" autocomplete="off" spellcheck="false" aria-label="Поиск">
        <kbd>/</kbd>
        <button class="icon-btn start__dismiss" type="button" data-close-layer aria-label="Закрыть">${icon('close', 14)}</button>
      </div>
      <div class="start__body" data-start-body>${bodyMarkup()}</div>
      <div class="start__footer">
        <button class="start__user" type="button" data-start-user>
          <span class="start__avatar">А</span>
          <span>Алекс</span>
        </button>
        <button class="start__power" type="button" data-start-power aria-label="Питание" title="Питание">${icon('power', 16)}</button>
      </div>
    </div>
  `;
}

function bodyMarkup() {
  if (search.trim()) return resultsMarkup();
  if (view === 'all') return allAppsMarkup();
  return `
    <div class="start__head">
      <span>Закреплено</span>
      <button type="button" data-start-all>Все приложения ${icon('chevronRight', 12)}</button>
    </div>
    <div class="start__grid">
      ${state.pinned.map((id) => APP_MAP[id]).filter(Boolean).map((app) => `
        <button class="start-app" type="button" data-app="${app.id}" title="${escapeHtml(app.name)}">
          <span class="start-app__tile" style="--ta:${app.tint[0]};--tb:${app.tint[1]}">${icon(app.icon, 20)}</span>
          <span class="start-app__name">${escapeHtml(app.name)}</span>
        </button>
      `).join('')}
    </div>
    <div class="start__head">
      <span>Рекомендуем</span>
      <button type="button" data-start-files>Проводник ${icon('chevronRight', 12)}</button>
    </div>
    <div class="start__recs">
      ${RECOMMENDED.map((item) => `
        <button class="start-rec" type="button" data-rec="${item.id}">
          <span class="start-rec__icon">${icon(item.icon, 15)}</span>
          <span class="start-rec__text"><b>${escapeHtml(item.name)}</b><span>${escapeHtml(item.sub)}</span></span>
        </button>
      `).join('')}
    </div>
  `;
}

function allAppsMarkup() {
  return `
    <div class="start__all-title">
      <h2>Все приложения</h2>
      <button class="btn btn--ghost btn--sm" type="button" data-start-back>${icon('chevronLeft', 13)} Назад</button>
    </div>
    <div class="start__all-grid">
      ${APPS.map((app) => `
        <button class="start-all-app" type="button" data-app="${app.id}">
          <span class="start-all-app__tile" style="--ta:${app.tint[0]};--tb:${app.tint[1]}">${icon(app.icon, 15)}</span>
          <span>${escapeHtml(app.name)}</span>
        </button>
      `).join('')}
    </div>
  `;
}

function resultsMarkup() {
  return `
    <div class="start__results">${resultsHtml()}</div>
  `;
}

function resultsHtml() {
  return results.length
    ? results.map((item, index) => `
        <button class="start-result${index === activeResult ? ' is-active' : ''}" type="button" data-start-result="${index}">
          <span class="start-result__icon" style="${item.tint ? `--ta:${item.tint[0]};--tb:${item.tint[1]}` : ''}">${icon(item.icon, 15)}</span>
          <span class="start-result__text"><b>${escapeHtml(item.label)}</b><span>${escapeHtml(item.sub || '')}</span></span>
          <span class="start-result__type">${escapeHtml(item.type || '')}</span>
        </button>
      `).join('')
    : `<div class="start__empty">Ничего не нашлось. Попробуйте <b>Flow</b> — он понимает команды.</div>`;
}

function computeResults(query) {
  const q = query.trim().toLowerCase();
  const appResults = APPS
    .filter((app) => `${app.name} ${app.id} ${app.desc}`.toLowerCase().includes(q))
    .map((app) => ({
      label: app.name, sub: app.desc, type: 'приложение', icon: app.icon, tint: app.tint,
      run: () => { closeLayer(); openWindow(app.id); }
    }));
  const fileResults = RECOMMENDED
    .filter((item) => item.name.toLowerCase().includes(q))
    .map((item) => ({
      label: item.name, sub: item.sub, type: 'файл', icon: item.icon,
      run: () => {
        closeLayer();
        if (item.note) openWindow('notes', { noteId: item.note });
        else if (item.photo) openWindow('photos', { photoId: item.photo });
        else openWindow('files', { folder: item.folder });
      }
    }));
  const actionResults = buildActions()
    .filter((action) => `${action.label} ${action.sub || ''}`.toLowerCase().includes(q))
    .map((action) => ({ ...action, type: 'действие', icon: action.icon, run: action.run }));
  return [...appResults, ...fileResults, ...actionResults].slice(0, 14);
}

function buildActions() {
  return [
    {
      label: state.theme === 'dark' ? 'Светлая тема' : 'Тёмная тема',
      sub: 'Оформление', icon: state.theme === 'dark' ? 'sun' : 'moon',
      run: () => {
        setSetting('theme', state.theme === 'dark' ? 'light' : 'dark');
        refreshBody();
        toast({ title: 'Тема изменена', body: state.theme === 'dark' ? 'Тёмная' : 'Светлая', iconName: state.theme === 'dark' ? 'moon' : 'sun' });
      }
    },
    {
      label: 'Открыть Flow', sub: 'Поиск и команды', icon: 'sparkles',
      run: () => { closeLayer(); window.setTimeout(openFlow, 60); }
    },
    {
      label: 'Открыть параметры', sub: 'Система и персонализация', icon: 'settings',
      run: () => { closeLayer(); openWindow('settings'); }
    },
    {
      label: 'Открыть виджеты', sub: 'Погода, задачи и музыка', icon: 'widgets',
      run: () => { closeLayer(); window.setTimeout(openWidgets, 60); }
    },
    {
      label: 'Свернуть все окна', sub: 'Показать рабочий стол', icon: 'minimize',
      run: () => { closeLayer(); minimizeAllWindows(); }
    },
    {
      label: 'Помощь и горячие клавиши', sub: 'О проекте', icon: 'help',
      run: () => { closeLayer(); openWindow('about'); }
    }
  ];
}

function mountStart(api) {
  const input = $('[data-start-search]', api.panel);
  const body = $('[data-start-body]', api.panel);
  // Keep the keyboard closed on phones so the app list stays visible.
  if (!isMobile()) input?.focus({ preventScroll: true });

  api.panel.addEventListener('input', (event) => {
    if (event.target.matches('[data-start-search]')) {
      search = event.target.value;
      activeResult = 0;
      results = search.trim() ? computeResults(search) : [];
      refreshBody();
    }
  });

  api.panel.addEventListener('keydown', (event) => {
    if (event.target.matches('[data-start-search]')) {
      if (event.key === 'ArrowDown' && results.length) {
        event.preventDefault();
        activeResult = (activeResult + 1) % results.length;
        if (body) body.innerHTML = bodyMarkup();
        $('.start-result.is-active', body)?.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'ArrowUp' && results.length) {
        event.preventDefault();
        activeResult = (activeResult - 1 + results.length) % results.length;
        if (body) body.innerHTML = bodyMarkup();
        $('.start-result.is-active', body)?.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (results.length) {
          const item = results[activeResult] || results[0];
          try { item.run(); } catch (error) { /* no-op */ }
        }
      } else if (event.key === 'Escape') {
        closeLayer();
      }
    }
  });

  api.panel.addEventListener('click', (event) => {
    const app = event.target.closest('[data-app]');
    if (app && !app.closest('[data-start-result]')) {
      closeLayer();
      openWindow(app.dataset.app);
      return;
    }
    const all = event.target.closest('[data-start-all]');
    if (all) { view = 'all'; search = ''; if (input) input.value = ''; refreshBody(); return; }
    const back = event.target.closest('[data-start-back]');
    if (back) { view = 'pinned'; refreshBody(); return; }
    const files = event.target.closest('[data-start-files]');
    if (files) { closeLayer(); openWindow('files', { folder: 'root' }); return; }
    const rec = event.target.closest('[data-rec]');
    if (rec) {
      const item = RECOMMENDED.find((entry) => entry.id === rec.dataset.rec);
      if (!item) return;
      closeLayer();
      if (item.note) openWindow('notes', { noteId: item.note });
      else if (item.photo) openWindow('photos', { photoId: item.photo });
      else openWindow('files', { folder: item.folder });
      return;
    }
    const result = event.target.closest('[data-start-result]');
    if (result) {
      const item = results[Number(result.dataset.startResult)];
      if (item) { try { item.run(); } catch (error) { /* no-op */ } }
      return;
    }
    const user = event.target.closest('[data-start-user]');
    if (user) { toast({ title: 'Алекс', body: 'Локальный профиль · данные на устройстве', iconName: 'user', tone: 'blue' }); return; }
    const power = event.target.closest('[data-start-power]');
    if (power) openPowerMenu(power);
  });

  function refreshBody() {
    if (!body) return;
    if (search.trim()) {
      results = computeResults(search);
      body.innerHTML = resultsMarkup();
    } else {
      body.innerHTML = bodyMarkup();
    }
  }
}

function openPowerMenu(anchor) {
  const rect = anchor.getBoundingClientRect();
  showContextMenu(rect.left - 120, rect.top - 160, [
    { icon: 'lock', label: 'Заблокировать', run: () => { closeLayer(); openLockScreen(); } },
    { icon: 'moon', label: 'Спящий режим', run: () => { closeLayer(); toast({ title: 'Спящий режим', body: 'В концепте экран просто гаснет', iconName: 'moon', tone: 'violet' }); } },
    { separator: true },
    { icon: 'refresh', label: 'Перезапустить', run: () => window.location.reload() },
    { icon: 'power', label: 'Завершить работу', danger: true, run: () => { closeLayer(); openLockScreen(); } }
  ]);
}
