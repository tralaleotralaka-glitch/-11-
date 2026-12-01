import { APPS, APP_MAP, DESKTOP_ICONS } from './data.js';
import { icon } from './icons.js';
import { $, $$, escapeHtml } from './ui.js';
import { openWindow } from './windows.js';
import { showContextMenu } from './panels.js';
import { toast } from './ui.js';

let selected = null;

export function renderDesktop() {
  const host = $('#desktopIcons');
  if (!host) return;
  host.innerHTML = DESKTOP_ICONS.map((item) => `
    <button class="desktop-icon" type="button" data-desktop="${item.id}" data-app="${item.app}"
            data-tone="${item.tone}" aria-label="${escapeHtml(item.name)}">
      <span class="desktop-icon__tile">${icon(item.icon, 26)}</span>
      <span class="desktop-icon__label">${escapeHtml(item.name)}</span>
    </button>
  `).join('');

  host.addEventListener('click', (event) => {
    const button = event.target.closest('[data-desktop]');
    if (!button) return;
    event.stopPropagation();
    select(button);
  });

  host.addEventListener('dblclick', (event) => {
    const button = event.target.closest('[data-desktop]');
    if (!button) return;
    event.preventDefault();
    openDesktopItem(button.dataset.desktop);
  });

  host.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const button = event.target.closest('[data-desktop]');
      if (button) {
        event.preventDefault();
        openDesktopItem(button.dataset.desktop);
      }
    }
  });

  host.addEventListener('contextmenu', (event) => {
    const button = event.target.closest('[data-desktop]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const item = DESKTOP_ICONS.find((entry) => entry.id === button.dataset.desktop);
    showContextMenu(event.clientX, event.clientY, [
      { icon: 'folderOpen', label: 'Открыть', run: () => openDesktopItem(item.id) },
      { icon: 'pin', label: 'Закрепить в меню «Пуск»', run: () => toast({ title: 'Уже закреплено', body: item.name, iconName: 'pin', tone: 'blue' }) },
      { separator: true },
      {
        icon: 'info', label: 'Свойства', run: () => toast({
          title: item.name,
          body: item.app === 'files' ? 'Системная папка · этот компьютер' : `${APP_MAP[item.app]?.desc || 'Ярлык концепта'}`,
          iconName: item.icon,
          tone: 'blue'
        })
      }
    ]);
  });
}

export function renderMobileApps() {
  const host = $('#mobileApps');
  if (!host) return;
  host.innerHTML = APPS.map((app) => `
    <button class="mobile-app" type="button" data-app="${app.id}" aria-label="${escapeHtml(app.name)}">
      <span class="mobile-app__tile" style="--ta:${app.tint[0]};--tb:${app.tint[1]}">${icon(app.icon, 27)}</span>
      <span class="mobile-app__label">${escapeHtml(app.name)}</span>
    </button>
  `).join('');
}

export function select(button) {
  if (selected) selected.classList.remove('is-selected');
  selected = button;
  button?.classList.add('is-selected');
}

export function clearSelection() {
  if (selected) selected.classList.remove('is-selected');
  selected = null;
}

export function openDesktopItem(id) {
  const item = DESKTOP_ICONS.find((entry) => entry.id === id);
  if (!item) return;
  if (item.id === 'pc') openWindow('files', { folder: 'root' });
  else if (item.id === 'bin') openWindow('files', { folder: 'bin' });
  else openWindow(item.app);
}

/* Keyboard navigation between desktop icons. */
export function bindDesktopKeyboard() {
  const host = $('#desktopIcons');
  if (!host) return;
  host.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const items = $$('.desktop-icon', host);
    const current = event.target.closest('.desktop-icon');
    if (!current) return;
    event.preventDefault();
    const index = items.indexOf(current);
    const next = event.key === 'ArrowDown' ? index + 1
      : event.key === 'ArrowUp' ? index - 1
      : event.key === 'ArrowRight' ? index + 3
      : index - 3;
    if (items[next]) {
      items[next].focus();
      select(items[next]);
    }
  });
}
