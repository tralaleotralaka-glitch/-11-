// Aura launcher — bootstrap, state wiring, gestures and live system chrome.

import { APP_MAP, TRACKS } from './data.js';
import { loadState, saveState, resetState } from './store.js';
import {
  $, $$, closeAllLayers, formatSeconds, formatTime, pad2, toast, vibrate
} from './ui.js';
import { icon } from './icons.js';
import { initHome } from './home.js';
import { initDrawer } from './drawer.js';
import { initFeed } from './feed.js';
import { initSearch } from './search.js';
import { initPanels } from './panels.js';

const state = loadState();
let page = 0;
let panels = null;
let home = null;
let drawer = null;
let feed = null;
let search = null;
let brightnessEl = null;
let swipeStart = null;

/* -------------------------------------------------------------------------
   Ambient state
   ------------------------------------------------------------------------- */

const music = {
  playing: true,
  index: Math.min(Number(state.musicTrack) || 0, TRACKS.length - 1),
  progress: 0.34,
  track() { return TRACKS[this.index]; },
  toggle() {
    this.playing = !this.playing;
    home?.updateMusicDom();
    vibrate(5);
  },
  next() {
    this.index = (this.index + 1) % TRACKS.length;
    this.progress = 0;
    ctx.state.musicTrack = this.index;
    ctx.save();
    home?.updateMusicDom();
  },
  tick(seconds) {
    if (!this.playing) return;
    this.progress += seconds / this.track().duration;
    if (this.progress >= 1) this.next();
  }
};

const ctx = {
  state,
  music,
  save: () => saveState(ctx.state),

  toggle,
  openApp,
  setPage,
  updateSettings,
  applySettings,
  reset,
  toggleTheme,
  openFocus: () => panels.openFocus(),
  openSettings: (section) => panels.openSettings(section),
  openShade: () => panels.openShade(),
  openSearch: (query = '') => search.open(query),
  openDrawer: (options = {}) => drawer.open(options),
  openIntro: () => panels.openIntro(),
  enterEdit: () => home.enterEdit(),
  renderHome: () => home.renderHome(),
  renderDock: () => home.renderDock(),
  focusActive,
  focusRemaining,
  focusRemainingSeconds,
  startFocus,
  endFocus,
  extendFocus,
  getBrightness: () => Number(ctx.state.settings.brightness ?? 82),
  setBrightness
};

/* -------------------------------------------------------------------------
   Settings & theme
   ------------------------------------------------------------------------- */

function applySettings() {
  const s = ctx.state.settings;
  const root = document.documentElement;

  root.dataset.theme = s.theme === 'light' ? 'light' : 'dark';
  root.dataset.accent = s.accent;
  root.dataset.shape = s.shape;
  root.dataset.density = s.density;
  root.dataset.labels = s.labels ? 'on' : 'off';
  document.body.dataset.motion = s.motion ? 'on' : 'off';
  document.body.classList.toggle('no-blur', !s.blur);

  root.style.setProperty('--wall-blur', `${Math.round(Number(s.wallBlur) || 0)}px`);
  root.style.setProperty('--wall-dim', String((Number(s.wallDim) || 0) / 100));

  const wallpaper = $('#wallpaper');
  if (wallpaper) wallpaper.dataset.wall = s.wallpaper;

  applyBrightness();
}

function updateSettings(patch) {
  Object.assign(ctx.state.settings, patch);
  ctx.save();
  ctx.applySettings();
  if ('smart' in patch) home.renderHome();
}

function toggleTheme() {
  const next = ctx.state.settings.theme === 'dark' ? 'light' : 'dark';
  updateSettings({ theme: next });
  toast({
    title: next === 'dark' ? 'Тёмная тема' : 'Светлая тема',
    sub: 'Оформление применено мгновенно',
    glyph: next === 'dark' ? 'moon' : 'sun',
    accent: true
  });
  vibrate(6);
}

function applyBrightness() {
  if (!brightnessEl) return;
  const value = Number(ctx.state.settings.brightness ?? 82);
  const dim = Math.max(0, Math.min(1, (100 - value) / 100)) * 0.78;
  brightnessEl.style.opacity = dim.toFixed(3);
}

function setBrightness(value) {
  ctx.state.settings.brightness = Math.round(value);
  applyBrightness();
  ctx.save();
}

/* -------------------------------------------------------------------------
   Quick toggles
   ------------------------------------------------------------------------- */

const TOGGLE_TOASTS = {
  dnd: (on) => ({ title: on ? 'Не беспокоить' : 'Уведомления вернулись', glyph: 'moon' }),
  flashlight: (on) => ({ title: on ? 'Фонарик включён' : 'Фонарик выключен', glyph: 'flashlight' }),
  airplane: (on) => ({ title: on ? 'Режим полёта' : 'Режим полёта выключен', sub: on ? 'Wi-Fi и Bluetooth отключены' : '', glyph: 'airplane' }),
  saver: (on) => ({ title: on ? 'Экономия заряда' : 'Обычный режим', glyph: 'power' }),
  wifi: (on) => ({ title: on ? 'Wi-Fi подключён' : 'Wi-Fi выключен', sub: on ? 'Aura_5G' : '', glyph: 'wifi' }),
  bt: (on) => ({ title: on ? 'Bluetooth включён' : 'Bluetooth выключен', glyph: 'bluetooth' })
};

function toggle(key) {
  const toggles = ctx.state.toggles;
  const next = !toggles[key];

  if (key === 'airplane' && next) {
    toggles.wifi = false;
    toggles.bt = false;
  }
  if ((key === 'wifi' || key === 'bt') && next) {
    toggles.airplane = false;
  }

  toggles[key] = next;
  ctx.save();
  syncToggleDom();
  updateStatusChrome();
  vibrate(5);

  const message = TOGGLE_TOASTS[key]?.(next);
  if (message) toast(message);
}

function syncToggleDom() {
  $$('[data-toggle]').forEach((btn) => {
    const on = Boolean(ctx.state.toggles[btn.dataset.toggle]);
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  $$('[data-shade-toggle]').forEach((btn) => {
    const on = Boolean(ctx.state.toggles[btn.dataset.shadeToggle]);
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

/* -------------------------------------------------------------------------
   Focus mode
   ------------------------------------------------------------------------- */

function focusActive() {
  const focus = ctx.state.focus;
  return Boolean(focus && focus.endsAt > Date.now());
}

function focusRemainingSeconds() {
  const focus = ctx.state.focus;
  if (!focus) return 0;
  return Math.max(0, Math.round((focus.endsAt - Date.now()) / 1000));
}

function focusRemaining() {
  if (!focusActive()) return '';
  const seconds = focusRemainingSeconds();
  if (seconds >= 3600) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours} ч ${minutes} мин`;
  }
  return formatSeconds(seconds);
}

function startFocus(minutes) {
  const now = Date.now();
  ctx.state.focus = { startedAt: now, endsAt: now + minutes * 60000, minutes };
  ctx.save();
  home.renderHome();
  updateStatusChrome();
  vibrate([10, 60, 16]);
}

function extendFocus(minutes) {
  if (!ctx.state.focus) return;
  ctx.state.focus.endsAt += minutes * 60000;
  ctx.state.focus.minutes += minutes;
  ctx.save();
  home.renderHome();
  updateStatusChrome();
  toast({ title: `+${minutes} минут фокуса`, sub: 'Тишина продлена', glyph: 'leaf', accent: true });
}

function endFocus() {
  if (!ctx.state.focus) return;
  ctx.state.focus = null;
  ctx.save();
  home.renderHome();
  updateStatusChrome();
}

/* -------------------------------------------------------------------------
   Apps & pages
   ------------------------------------------------------------------------- */

function openApp(app) {
  if (typeof app === 'string') app = APP_MAP[app];
  if (!app) return;
  if (!app) return;
  if (app.id === 'aura') {
    panels.openSettings();
    return;
  }
  if (focusActive() && app.distract) {
    toast({
      title: `${app.name} скрыто в режиме фокуса`,
      sub: 'Завершите фокус, когда будете готовы',
      glyph: 'lock'
    });
    vibrate(4);
    return;
  }

  vibrate(6);
  panels.launchApp(app);
  window.setTimeout(() => {
    toast({
      title: `${app.name} · демо-запуск`,
      sub: 'На витрине приложение не установлено',
      glyph: app.glyph,
      tint: [app.a, app.b]
    });
  }, 1150);
}

function renderDots() {
  const host = $('#dots');
  if (!host) return;
  host.innerHTML = [0, 1].map((index) => `
    <button type="button" class="${index === 0 ? 'is-active' : ''}" data-page-dot="${index}"
            role="tab" aria-selected="${index === 0}" aria-label="${index === 0 ? 'Главный экран' : 'Лента дня'}"></button>
  `).join('');
  host.addEventListener('click', (event) => {
    const dot = event.target.closest('[data-page-dot]');
    if (dot) setPage(Number(dot.dataset.pageDot));
  });
}

function setPage(index) {
  const screen = $('#screen');
  if (screen) screen.dataset.page = String(index);
  page = Number(index) === 1 ? 1 : 0;
  $$('.page').forEach((el) => {
    const active = Number(el.dataset.page) === page;
    el.classList.toggle('is-active', active);
    el.setAttribute('aria-hidden', String(!active));
  });
  $$('#dots [data-page-dot]').forEach((dot, i) => {
    dot.classList.toggle('is-active', i === page);
    dot.setAttribute('aria-selected', String(i === page));
  });
}

/* -------------------------------------------------------------------------
   System chrome
   ------------------------------------------------------------------------- */

function initStatusBar() {
  const wifi = $('#statusbar .sb-icon[title="Wi-Fi"]');
  const cell = $('#statusbar .sb-icon--cell');
  const dnd = $('#sbDnd');
  if (wifi) wifi.innerHTML = icon('wifi', 15);
  if (cell) cell.innerHTML = icon('cell', 17);
  if (dnd) dnd.innerHTML = icon('moonFilled', 13);

  const applyBattery = (level) => {
    const pct = Math.round(level * 100);
    const fill = $('#batteryFill');
    const label = $('#batteryPct');
    if (fill) {
      fill.style.width = `${pct}%`;
      fill.style.background = pct <= 20 ? '#ff453a' : '#fff';
    }
    if (label) label.textContent = String(pct);
  };

  applyBattery(0.86);

  if (navigator.getBattery) {
    navigator.getBattery().then((battery) => {
      applyBattery(battery.level);
      battery.addEventListener('levelchange', () => applyBattery(battery.level));
    }).catch(() => {});
  }
}

function updateStatusChrome() {
  const dnd = $('#sbDnd');
  if (dnd) dnd.hidden = !(ctx.state.toggles.dnd || focusActive());
}

/* -------------------------------------------------------------------------
   Reset
   ------------------------------------------------------------------------- */

function reset() {
  ctx.state = resetState();
  page = 0;
  music.index = 0;
  music.progress = 0.3;
  music.playing = true;
  if (home.isEditing()) home.exitEdit();
  closeAllLayers();
  ctx.applySettings();
  home.renderHome();
  home.renderDock();
  feed.renderFeed();
  renderDots();
  setPage(0);
  syncToggleDom();
  updateStatusChrome();
  toast({
    title: 'Аура сброшена к исходному виду',
    sub: 'Все настройки вернулись по умолчанию',
    glyph: 'refresh',
    accent: true
  });
}

/* -------------------------------------------------------------------------
   Gestures
   ------------------------------------------------------------------------- */

function initGestures() {
  const screen = $('#screen');

  screen.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    if (event.target.closest('.layer, .edit-bar')) return;
    swipeStart = { x: event.clientX, y: event.clientY, t: Date.now() };
  });

  window.addEventListener('pointerup', (event) => {
    if (!swipeStart) return;
    const { x, y, t } = swipeStart;
    swipeStart = null;

    if (Date.now() - t > 900) return;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    const rect = screen.getBoundingClientRect();
    const startY = y - rect.top;
    const startX = x - rect.left;
    const onLayer = Boolean(event.target.closest('.layer'));

    if (onLayer) return;

    // Horizontal: switch between home and the daily feed.
    if (Math.abs(dx) > 62 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      setPage(page === 0 ? 1 : 0);
      vibrate(4);
      return;
    }

    // Up from the bottom edge: app drawer.
    if (dy < -62 && startY > rect.height - 210 && Math.abs(dy) > Math.abs(dx) * 1.15) {
      drawer.open();
      vibrate(5);
      return;
    }

    // Down from the very top: notification shade.
    if (dy > 66 && startY < 96 && Math.abs(dy) > Math.abs(dx) * 1.15) {
      panels.openShade();
      vibrate(5);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.matches('input, textarea') || target.isContentEditable);
    if (typing) return;

    const hasLayer = Boolean(document.querySelector('.layer.is-open'));

    switch (event.key) {
      case '/':
        event.preventDefault();
        search.open('');
        break;
      case 'd':
      case 'D':
        if (!hasLayer) { drawer.open(); event.preventDefault(); }
        break;
      case 'f':
      case 'F':
        panels.openFocus();
        event.preventDefault();
        break;
      case 's':
      case 'S':
      case ',':
        if (!hasLayer) { panels.openSettings(); event.preventDefault(); }
        break;
      case 'n':
      case 'N':
        if (!hasLayer) { panels.openShade(); event.preventDefault(); }
        break;
      case 't':
      case 'T':
        if (!hasLayer) { toggleTheme(); event.preventDefault(); }
        break;
      case 'e':
      case 'E':
        if (!hasLayer) { home.enterEdit(); event.preventDefault(); }
        break;
      case 'ArrowLeft':
        if (!hasLayer && !home.isEditing()) { setPage(0); event.preventDefault(); }
        break;
      case 'ArrowRight':
        if (!hasLayer && !home.isEditing()) { setPage(1); event.preventDefault(); }
        break;
      case 'Escape':
        if (home.isEditing() && !hasLayer) home.exitEdit();
        break;
      default:
        break;
    }
  });
}

/* -------------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------------- */

function boot() {
  // brightness veil sits above the wallpaper but under every overlay
  brightnessEl = document.createElement('div');
  brightnessEl.className = 'brightness-overlay';
  brightnessEl.setAttribute('aria-hidden', 'true');
  $('#screen').appendChild(brightnessEl);

  applySettings();

  panels = initPanels(ctx);
  home = initHome(ctx);
  feed = initFeed(ctx);
  drawer = initDrawer(ctx);
  search = initSearch(ctx);

  initStatusBar();
  updateStatusChrome();
  $$('[data-clock-time]').forEach((node) => { node.textContent = formatTime(); });
  renderDots();
  setPage(0);
  initGestures();

  $('#searchPill')?.addEventListener('click', () => search.open(''));
  $('#drawerHandle')?.addEventListener('click', () => drawer.open());

  $$('[data-cmd]').forEach((button) => {
    button.addEventListener('click', () => {
      const cmd = button.dataset.cmd;
      if (cmd === 'settings') panels.openSettings();
      if (cmd === 'focus') panels.openFocus();
      if (cmd === 'theme') toggleTheme();
    });
  });

  // Clocks, focus countdown, music progress.
  window.setInterval(() => {
    const now = new Date();
    $$('[data-clock-time]').forEach((node) => { node.textContent = formatTime(now); });
    panels.updateShadeTime();
    home.updateClock();
    home.updateMusicDom();

    if (ctx.state.focus && ctx.state.focus.endsAt <= Date.now()) {
      endFocus();
      toast({ title: 'Фокус завершён', sub: 'Можно вернуться к делам и людям', glyph: 'leaf', accent: true });
    } else if (ctx.state.focus) {
      const chip = $('[data-focus-countdown]');
      if (chip) chip.textContent = focusRemaining();
    }

    music.tick(1);
  }, 1000);

  if (!ctx.state.introSeen) {
    window.setTimeout(() => panels.openIntro(), 900);
  }

  // Manifest shortcuts (?focus=1, ?settings=1) open straight into a mode.
  if (ctx.state.introSeen) {
    const intent = new URLSearchParams(window.location.search);
    const shortcut = intent.has('focus') ? 'focus' : intent.has('settings') ? 'settings' : '';
    if (shortcut) {
      window.history.replaceState({}, '', window.location.pathname);
      window.setTimeout(() => {
        if (shortcut === 'focus') panels.openFocus();
        else panels.openSettings();
      }, 260);
    }
  }

  const nativeShell = document.documentElement.dataset.native === '1';
  if (!nativeShell && 'serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  // Expose for debugging / curious visitors.
  window.Aura = ctx;
  window.Aura.apps = APP_MAP;
  window.Aura.setPage = setPage;
  window.Aura.pad2 = pad2;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
