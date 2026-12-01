import { APPS, APP_MAP, WEATHER } from './data.js';
import { icon } from './icons.js';
import { state, endFocus } from './store.js';
import { $, $$, escapeHtml, formatTime, formatShortDate } from './ui.js';
import { closeWindow, getActiveWindow, getOpenWindows, isOpen, minimizeAllWindows, toggleWindow } from './windows.js';
import { showContextMenu } from './panels.js';
import { openStart } from './start.js';
import { openFlow } from './search.js';
import { openQuickSettings, openNotifications, openTaskView, openWidgets } from './panels.js';

let bound = false;
let signature = '';

export function renderTaskbar() {
  const bar = $('#taskbar');
  if (!bar) return;
  const openIds = getOpenWindows().map((win) => win.id);
  const pinned = APPS.filter((app) => app.taskbar);
  const extras = openIds
    .filter((id) => !pinned.some((app) => app.id === id))
    .map((id) => APP_MAP[id])
    .filter(Boolean);
  const appButtons = [...pinned, ...extras];
  const focus = state.focus
    ? `<button class="tb-focus" type="button" data-focus-chip title="Режим фокуса">${icon('focus', 14)}<span data-focus-time>${focusRemainingText()}</span></button>`
    : '';

  bar.className = `taskbar${state.align === 'left' ? ' is-left' : ''}`;
  bar.innerHTML = `
    <div class="taskbar__left">
      <button class="tb-weather" type="button" data-open-widgets title="Виджеты" aria-label="Открыть виджеты">
        <span class="tb-weather__icon">${icon(WEATHER.moscow.icon, 22)}</span>
        <b>${WEATHER.moscow.now}°</b>
        <span>${WEATHER.moscow.condition.toLowerCase()}</span>
      </button>
    </div>

    <div class="taskbar__center">
      <button class="tb-btn tb-start" type="button" data-start aria-label="Пуск" title="Пуск">${icon('start', 23)}</button>
      <button class="tb-btn tb-search" type="button" data-flow aria-label="Поиск" title="Flow · поиск и команды">${icon('search', 20)}</button>
      <button class="tb-btn tb-taskview" type="button" data-taskview aria-label="Обзор окон" title="Обзор окон">${icon('taskview', 21)}</button>
      ${appButtons.map((app) => `
        <button class="tb-app${isOpen(app.id) ? ' is-running' : ''}${getActiveWindow()?.id === app.id ? ' is-active' : ''}"
                type="button" data-app="${app.id}" data-taskbar-app="${app.id}" title="${escapeHtml(app.name)}" aria-label="${escapeHtml(app.name)}">
          <span class="tb-app__tile" style="--ta:${app.tint[0]};--tb:${app.tint[1]}">${icon(app.icon, 16)}</span>
        </button>
      `).join('')}
      ${focus}
    </div>

    <div class="taskbar__right">
      <button class="tb-tray" type="button" data-quick title="Быстрые настройки" aria-label="Быстрые настройки">
        <span class="tb-tray__icons">
          <span data-icon-wifi>${icon(state.toggles.wifi ? 'wifi' : 'wifiOff', 15)}</span>
          <span>${icon(state.volume > 0 ? 'volume' : 'volumeMute', 15)}</span>
          <span class="tb-tray__battery">${icon('battery', 16)}</span>
        </span>
      </button>
      <button class="tb-clock" type="button" data-notifications aria-label="Уведомления и календарь">
        <b data-clock>${formatTime()}</b>
        <span data-date>${formatShortDate()}</span>
      </button>
      <button class="tb-show-desktop" type="button" data-show-desktop aria-label="Свернуть все окна" title="Свернуть все окна"></button>
    </div>
  `;
  signature = `${openIds.sort().join(',')}|${getActiveWindow()?.id || ''}|${state.focus ? 'focus' : ''}`;
  if (!bound) {
    bar.addEventListener('click', handleClick);
    bar.addEventListener('contextmenu', handleContextMenu);
    bound = true;
  }
  updateTaskbarState();
}

function focusRemainingText() {
  if (!state.focus) return '';
  const ms = state.focus.endsAt - Date.now();
  if (ms <= 0) return '0:00';
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function updateTaskbarState() {
  const bar = $('#taskbar');
  if (!bar) return;
  const active = getActiveWindow()?.id;
  $$('[data-taskbar-app]', bar).forEach((button) => {
    const id = button.dataset.taskbarApp;
    button.classList.toggle('is-running', isOpen(id));
    button.classList.toggle('is-active', active === id);
  });
  const focusPill = $('.tb-focus', bar);
  if (focusPill) {
    const time = $('[data-focus-time]', focusPill);
    if (time) time.textContent = focusRemainingText();
  }
  const startBtn = $('[data-start]', bar);
  const flowBtn = $('[data-flow]', bar);
  const taskBtn = $('[data-taskview]', bar);
  if (startBtn) startBtn.classList.toggle('is-open', Boolean($('#layerRoot [data-layer="start"]:not(.is-closing)')));
  if (flowBtn) flowBtn.classList.toggle('is-open', Boolean($('#layerRoot [data-layer="search"]:not(.is-closing)')));
  if (taskBtn) taskBtn.classList.toggle('is-open', Boolean($('#layerRoot [data-layer="taskview"]:not(.is-closing)')));
}

export function tickTaskbar() {
  const bar = $('#taskbar');
  if (!bar) return;
  const clock = $('[data-clock]', bar);
  const date = $('[data-date]', bar);
  if (clock) clock.textContent = formatTime();
  if (date) date.textContent = formatShortDate();
  const focusPill = $('.tb-focus', bar);
  if (focusPill) {
    const time = $('[data-focus-time]', focusPill);
    if (time) time.textContent = focusRemainingText();
  }
  if (state.focus && state.focus.endsAt <= Date.now()) {
    endFocus();
    window.dispatchEvent(new CustomEvent('win:change'));
  }
}

export function refreshTaskbarForWindows() {
  const openIds = getOpenWindows().map((win) => win.id).sort().join(',');
  const next = `${openIds}|${getActiveWindow()?.id || ''}|${state.focus ? 'focus' : ''}`;
  if (next !== signature) renderTaskbar();
  else updateTaskbarState();
}

function handleClick(event) {
  const start = event.target.closest('[data-start]');
  if (start) { openStart(); return; }
  const flow = event.target.closest('[data-flow]');
  if (flow) { openFlow(); return; }
  const taskview = event.target.closest('[data-taskview]');
  if (taskview) { openTaskView(); return; }
  const quick = event.target.closest('[data-quick]');
  if (quick) { openQuickSettings(); return; }
  const notifications = event.target.closest('[data-notifications]');
  if (notifications) { openNotifications(); return; }
  const widgets = event.target.closest('[data-open-widgets]');
  if (widgets) { openWidgets(); return; }
  const focusChip = event.target.closest('[data-focus-chip]');
  if (focusChip) { openQuickSettings(); return; }
  const showDesktop = event.target.closest('[data-show-desktop]');
  if (showDesktop) { minimizeAllWindows(); return; }
  const app = event.target.closest('[data-app]');
  if (app) {
    const id = app.dataset.app;
    if (app.classList.contains('is-running') && getActiveWindow()?.id === id) {
      const win = getOpenWindows().find((entry) => entry.id === id);
      if (win) win.minimize();
    } else {
      toggleWindow(id);
    }
  }
}

function handleContextMenu(event) {
  const app = event.target.closest('[data-app]');
  if (!app) return;
  event.preventDefault();
  const id = app.dataset.app;
  const open = isOpen(id);
  showContextMenu(event.clientX, event.clientY, [
    { icon: 'folderOpen', label: open ? 'Показать окно' : 'Открыть', run: () => toggleWindow(id) },
    { icon: 'pin', label: 'Закрепить на панели задач', run: () => window.dispatchEvent(new CustomEvent('win:toast', { detail: { title: 'Уже закреплено', body: APP_MAP[id]?.name, iconName: 'pin' } })) },
    { separator: true },
    { icon: 'close', label: 'Закрыть окно', disabled: !open, run: () => closeWindow(id), danger: true }
  ]);
}
