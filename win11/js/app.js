import { WALLPAPERS } from './data.js';
import { icon } from './icons.js';
import { state, subscribe, save, saveNow, update } from './store.js';
import {
  $, closeLayer, getLayer, isMobile, openLayer, prefersReducedMotion, timeGreeting, toast, todayISO
} from './ui.js';
import {
  registerApp, openWindow, getActiveWindow, getOpenWindows, minimizeAllWindows, closeWindow,
  snapWindow, restoreBounds, focusWindow, restoreWindow, toggleMaximize
} from './windows.js';
import { renderDesktop, renderMobileApps, clearSelection, bindDesktopKeyboard } from './desktop.js';
import {
  renderTaskbar, refreshTaskbarForWindows, updateTaskbarState, tickTaskbar
} from './taskbar.js';
import { openStart } from './start.js';
import { openFlow } from './search.js';
import {
  openWidgets, openTaskView, openLockScreen, closeContextMenu, showContextMenu
} from './panels.js';
import { renderFiles } from './apps/files.js';
import { renderSettings } from './apps/settings.js';
import { renderNotes } from './apps/notes.js';
import { renderPhotos, renderWeather, renderCalendar, renderMusic } from './apps/media.js';
import { renderTerminal, renderCalculator, renderAbout } from './apps/tools.js';

const appRenderers = {
  files: renderFiles,
  terminal: renderTerminal,
  settings: renderSettings,
  notes: renderNotes,
  photos: renderPhotos,
  weather: renderWeather,
  calendar: renderCalendar,
  calculator: renderCalculator,
  music: renderMusic,
  about: renderAbout
};

let metaDownAt = 0;
let metaCombined = false;
let tickTimer = 0;

function registerApps() {
  Object.entries(appRenderers).forEach(([id, renderer]) => registerApp(id, renderer));
}

function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = state.theme;
  root.dataset.accent = state.accent;
  root.dataset.wall = state.wallpaper;
  root.dataset.transparency = state.transparency ? 'on' : 'off';
  root.dataset.animations = state.animations ? 'on' : 'off';
  root.dataset.align = state.align;
  root.dataset.focus = state.focus ? 'on' : 'off';

  const brightness = $('#brightnessLayer');
  const effectiveBrightness = Math.max(10, state.brightness - (state.toggles.saver ? 20 : 0));
  if (brightness) brightness.style.opacity = String(Math.max(0, (100 - effectiveBrightness) / 100) * 0.62);
  const night = $('#nightLayer');
  if (night) night.style.opacity = state.toggles.night ? '0.34' : '0';

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#07101f' : '#eef3fb');
  document.body.classList.toggle('is-mobile', isMobile());
  document.body.classList.toggle('is-focus', Boolean(state.focus));
  document.body.classList.toggle('no-animations', !state.animations || prefersReducedMotion());
  hydrateMobileEvent();
}

function hydrateMobileEvent() {
  const node = $('[data-mobile-event]');
  if (!node) return;
  const next = [...state.events]
    .filter((event) => event.date >= todayISO())
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
  node.textContent = next ? `${next.title} · ${next.time}` : 'Свободный день';
}

function onStoreChange(reason) {
  applySettings();
  if (['pinned', 'toggles', 'focus', 'volume', 'setting:volume', 'reset', 'design-reset', 'setting:align'].includes(reason)) {
    renderTaskbar();
  } else {
    refreshTaskbarForWindows();
  }
}

function bindMobileHome() {
  $('#mobileHome')?.addEventListener('click', (event) => {
    const flow = event.target.closest('[data-flow]');
    if (flow) { openFlow(); return; }
    const app = event.target.closest('[data-app]');
    if (app) openWindow(app.dataset.app);
  });
}

function bindDesktop() {
  $('#desktopArea')?.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.desktop-icon')) return;
    clearSelection();
  });
  $('#desktopArea')?.addEventListener('click', (event) => {
    if (event.target.closest('.desktop-icon')) return;
    closeContextMenu();
  });
  $('#desktopArea')?.addEventListener('contextmenu', (event) => {
    if (event.target.closest('.desktop-icon') || event.target.closest('.mobile-home')) return;
    event.preventDefault();
    showDesktopContextMenu(event.clientX, event.clientY);
  });
}

function bindWindowEvents() {
  window.addEventListener('win:change', () => {
    refreshTaskbarForWindows();
  });
  window.addEventListener('win:taskview', () => openTaskView());
  window.addEventListener('win:toast', (event) => {
    if (event.detail) toast(event.detail);
  });
  window.addEventListener('layer:change', () => {
    updateTaskbarState();
    closeContextMenu();
  });
  window.addEventListener('resize', () => {
    document.body.classList.toggle('is-mobile', isMobile());
    refreshTaskbarForWindows();
  });
}

function showDesktopContextMenu(x, y) {
  showContextMenu(x, y, [
    { icon: 'settings', label: 'Персонализировать', run: () => openWindow('settings') },
    { icon: 'wall', label: 'Сменить обои', run: () => {
      const index = WALLPAPERS.findIndex((wall) => wall.id === state.wallpaper);
      update((s) => { s.wallpaper = WALLPAPERS[(index + 1) % WALLPAPERS.length].id; }, 'wallpaper');
    } },
    { icon: 'widgets', label: 'Виджеты', run: () => openWidgets() },
    { separator: true },
    { icon: 'minimize', label: 'Свернуть все окна', run: () => minimizeAllWindows() },
    { icon: 'taskview', label: 'Обзор окон', run: () => openTaskView() }
  ]);
}

function cycleWindows() {
  const list = getOpenWindows();
  if (!list.length) return;
  const active = getActiveWindow();
  const index = active ? list.findIndex((win) => win.id === active.id) : -1;
  const next = list[(index + 1) % list.length];
  if (!next) return;
  if (next.minimized) restoreWindow(next.id);
  focusWindow(next.id);
}

function bindKeyboard() {
  window.addEventListener('keydown', (event) => {
    metaCombined = false;
    const target = event.target;
    const editable = target instanceof Element && Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
    const key = event.key;
    const lower = key.toLowerCase();

    if (key === 'Meta') {
      metaDownAt = Date.now();
      return;
    }
    if (event.metaKey) {
      metaCombined = true;
      if (lower === 'd') { event.preventDefault(); minimizeAllWindows(); return; }
      if (lower === 'e') { event.preventDefault(); openWindow('files', { folder: 'root' }); return; }
      if (lower === 'l') { event.preventDefault(); openLockScreen(); return; }
      if (lower === 'i') { event.preventDefault(); openWindow('settings'); return; }
      if (key === ' ') { event.preventDefault(); openFlow(); return; }
      if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp') {
        const active = getActiveWindow();
        if (!active) return;
        event.preventDefault();
        if (key === 'ArrowUp') toggleMaximize(active.id);
        else snapWindow(active.id, key === 'ArrowLeft' ? 'left' : 'right');
        return;
      }
      if (key === 'ArrowDown') {
        const active = getActiveWindow();
        if (active) { event.preventDefault(); restoreBounds(active.id); }
        return;
      }
    }

    if (event.ctrlKey && lower === 'escape') { event.preventDefault(); openStart(); return; }
    if (event.ctrlKey && lower === 'k') { event.preventDefault(); openFlow(); return; }
    if (event.ctrlKey && key === ',') { event.preventDefault(); openWindow('settings'); return; }
    if (event.ctrlKey && lower === 'e') { event.preventDefault(); openWindow('files', { folder: 'root' }); return; }

    if (event.altKey && key === 'Tab') {
      event.preventDefault();
      cycleWindows();
      return;
    }
    if (event.altKey && key === 'F4') {
      const active = getActiveWindow();
      if (active) { event.preventDefault(); closeWindow(active.id); }
      return;
    }

    if (editable) {
      if (key === 'Escape') {
        target.blur();
      }
      return;
    }

    if (key === 'Escape') {
      closeContextMenu();
      if (getLayer()) { closeLayer(); return; }
      clearSelection();
      return;
    }
    if (key === '/') { event.preventDefault(); openFlow(); return; }
    if (key === '?' || key === 'F1') { event.preventDefault(); openWindow('about'); return; }
    if (key === 'F2') {
      const active = getActiveWindow();
      if (active) { event.preventDefault(); toast({ title: active.app.name, body: 'Переименование недоступно в концепте', iconName: 'edit', tone: 'blue' }); }
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key !== 'Meta') return;
    const held = Date.now() - metaDownAt;
    if (!metaCombined && held < 420 && !event.repeat) {
      const target = event.target;
      const editable = target instanceof Element && Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
      if (!editable) openStart();
    }
    metaDownAt = 0;
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Meta') { metaCombined = false; }
  }, true);
}

function startClock() {
  window.clearInterval(tickTimer);
  const tick = () => {
    tickTaskbar();
    const clock = $('[data-mobile-clock]');
    const date = $('[data-mobile-longdate]');
    const short = $('[data-mobile-date]');
    const now = new Date();
    if (clock) clock.textContent = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    if (date) date.textContent = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
    if (short) short.textContent = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  };
  tick();
  tickTimer = window.setInterval(tick, 1000);
}

function registerServiceWorker() {
  // Assets already ship inside the APK; a SW only adds startup work on WebView.
  // Also clean up a worker left behind by an earlier build of the app.
  if (document.documentElement.dataset.native === '1') {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations?.().then((workers) => {
        workers.forEach((worker) => worker.unregister());
      }).catch(() => {});
    }
    if ('caches' in window) {
      caches.keys().then((keys) => keys.forEach((key) => caches.delete(key))).catch(() => {});
    }
    return;
  }
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  window.setTimeout(() => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }, 900);
}

function hydrateStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach((node) => {
    if (!node.innerHTML.trim()) node.innerHTML = icon(node.dataset.icon, 16);
  });
}

function hideSplash() {
  const splash = $('#splash');
  if (!splash) return;
  window.setTimeout(() => splash.classList.add('is-done'), 760);
  window.setTimeout(() => splash.remove(), 1500);
}

function showIntro() {
  if (state.seenIntro) return;
  window.setTimeout(() => {
    const html = `
      <div class="intro">
        <div class="intro__glow"></div>
        <div class="intro__badge">${timeGreeting()}</div>
        <div class="intro__marks"><span></span><span></span><span></span><span></span></div>
        <h2>Win11 Launcher</h2>
        <p>Рабочий стол в духе Windows 11: окна, снэп, Flow-команды и десять приложений. Всё локально и офлайн.</p>
        <div class="intro__features">
          <span>${'&#9670;'} Окна и снэп</span>
          <span>${'&#9670;'} Flow-поиск</span>
          <span>${'&#9670;'} Темы и обои</span>
          <span>${'&#9670;'} Без сети</span>
        </div>
        <button class="btn btn--primary intro__start" type="button" data-intro-start>Начать работу ${'&#8594;'}</button>
        <div class="intro__hint"><kbd>Win</kbd> — меню «Пуск» · <kbd>Ctrl K</kbd> — Flow · <kbd>?</kbd> — подсказки</div>
      </div>
    `;
    const api = openLayer({
      id: 'intro',
      className: 'layer--intro',
      ariaLabel: 'Добро пожаловать в Win11 Launcher',
      html,
      onClose: () => {
        state.seenIntro = true;
        save();
        window.dispatchEvent(new CustomEvent('layer:change', { detail: { name: null } }));
      }
    });
    api?.panel.querySelector('[data-intro-start]')?.addEventListener('click', () => {
      state.seenIntro = true;
      save();
      closeLayer();
      toast({ title: 'Добро пожаловать', body: 'Начните с меню «Пуск» или Flow', iconName: 'sparkles', tone: 'blue' });
    });
  }, 1500);
}

function boot() {
  registerApps();
  hydrateStaticIcons();
  applySettings();
  renderDesktop();
  renderMobileApps();
  bindDesktopKeyboard();
  renderTaskbar();
  bindDesktop();
  bindMobileHome();
  bindWindowEvents();
  bindKeyboard();
  startClock();
  hideSplash();
  showIntro();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveNow();
    else tickTaskbar();
  });
  window.addEventListener('beforeunload', saveNow);
  window.addEventListener('pagehide', saveNow);
  registerServiceWorker();

  subscribe((_, reason) => onStoreChange(reason));
  $('#splash')?.addEventListener('click', () => $('#splash')?.remove());

  // A friendly first toast after the splash settles.
  window.setTimeout(() => {
    if (state.seenIntro) {
      toast({ title: timeGreeting(), body: 'Flow — Ctrl K · Параметры — Win I', iconName: 'sparkles', tone: 'blue', timeout: 5200 });
    }
  }, 2600);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
