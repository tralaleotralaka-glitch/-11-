// Home screen: live clock, widgets, favourites grid, dock and edit mode.

import { APP_MAP, EVENTS, WEATHER } from './data.js';
import { icon } from './icons.js';
import {
  $, $$, h, formatDateLong, formatTime, pad2, greeting, minutesFromNow, humanDelta, vibrate, toast
} from './ui.js';

let ctx;
let pressTimer = 0;
let pressStart = null;
let editing = false;

export function appTile(app, { home = false, index = 0 } = {}) {
  if (!app) return '';
  const badge = app.badge
    ? `<span class="app__badge">${app.badge > 99 ? '99+' : app.badge}</span>`
    : '';
  return `
    <button class="app" data-app="${app.id}" type="button" style="--i:${index}" aria-label="${app.name}">
      <span class="app__icon" style="--tint-a:${app.a};--tint-b:${app.b}">
        ${icon(app.glyph, 27)}
        ${badge}
        ${home ? `<span class="app__remove" data-remove="${app.id}" role="button" aria-label="Убрать ${app.name}">${icon('minus', 10)}</span>` : ''}
      </span>
      <span class="app__label">${app.name}</span>
    </button>`;
}

/* -------------------------------------------------------------------------
   Render
   ------------------------------------------------------------------------- */

function nextEvent() {
  const now = new Date();
  const upcoming = EVENTS.map((event) => ({ ...event, delta: minutesFromNow(event.time, now) }))
    .filter((event) => event.delta > 0);
  if (upcoming.length) return { ...upcoming[0], tomorrow: false };
  const first = EVENTS[0];
  return { ...first, delta: minutesFromNow(first.time, now) + 24 * 60, tomorrow: true };
}

function musicMarkup() {
  const track = ctx.music.track();
  const playing = ctx.music.playing;
  const progress = Math.round(ctx.music.progress * 100);
  return `
    <section class="music-widget glass" aria-label="Музыка">
      <div class="music-widget__head">
        <span>${playing ? 'Сейчас играет' : 'Пауза'}</span>
        ${icon('wave', 15)}
      </div>
      <div class="music-widget__body">
        <div class="music-widget__art">${icon('music', 19)}</div>
        <div class="music-widget__meta">
          <div class="music-widget__title" data-music-title>${track.title}</div>
          <div class="music-widget__artist" data-music-artist>${track.artist}</div>
        </div>
        <button class="music-widget__play" data-music-toggle type="button"
                aria-label="${playing ? 'Пауза' : 'Воспроизвести'}">
          ${icon(playing ? 'pause' : 'play', 14)}
        </button>
      </div>
      <div class="music-widget__bar"><span class="music-widget__fill" data-music-fill style="width:${progress}%"></span></div>
    </section>`;
}

function togglesMarkup() {
  const items = [
    ['wifi', 'wifi', 'Wi-Fi'],
    ['bt', 'bluetooth', 'Bluetooth'],
    ['dnd', 'moon', 'Не беспокоить'],
    ['flashlight', 'flashlight', 'Фонарик']
  ];
  return `
    <section class="toggles glass" aria-label="Быстрые переключатели">
      ${items.map(([key, glyph, label]) => `
        <button class="toggle-btn ${ctx.state.toggles[key] ? 'is-on' : ''}" data-toggle="${key}"
                type="button" aria-label="${label}" aria-pressed="${ctx.state.toggles[key] ? 'true' : 'false'}">
          ${icon(glyph, 18)}
        </button>`).join('')}
    </section>`;
}

function smartMarkup() {
  if (!ctx.state.settings.smart) return '';
  const event = nextEvent();
  const kicker = event.tomorrow ? 'Завтра' : 'Дальше сегодня';
  const countdown = event.tomorrow ? 'Завтра' : (event.delta <= 1 ? 'сейчас' : `через ${humanDelta(event.delta)}`);
  return `
    <button class="smart-card glass" data-app="calendar" type="button">
      <span class="smart-card__icon">${icon('video', 20)}</span>
      <span class="smart-card__body">
        <span class="smart-card__kicker">${kicker}</span>
        <span class="smart-card__title">${event.title}</span>
        <span class="smart-card__sub">${event.sub}</span>
      </span>
      <span class="smart-card__time">${countdown}</span>
    </button>`;
}

function favoritesMarkup() {
  const ids = ctx.state.home.order.filter((id) => APP_MAP[id]);
  return ids
    .filter((id) => !ctx.state.home.hidden.includes(id))
    .map((id, index) => appTile(APP_MAP[id], { home: true, index }))
    .join('');
}

export function renderHome() {
  const host = $('#homeScroll');
  if (!host) return;
  const now = new Date();
  const focus = ctx.focusRemaining();
  const focusBanner = focus
    ? `<button class="focus-banner" data-focus-open type="button">
         ${icon('leaf', 13)} Фокус · <b data-focus-countdown>${focus}</b>
       </button>`
    : '';

  host.innerHTML = `
    <header class="home-head">
      <div class="home-date">${formatDateLong(now)}</div>
      <button class="weather-chip" data-open-feed type="button" aria-label="Погода и лента дня">
        ${icon('cloud', 15)} −3°
      </button>
    </header>

    <div class="clock-block">
      <div class="clock-big" data-clock-big>${formatTime(now)}<sup data-clock-sec>${pad2(now.getSeconds())}</sup></div>
      <div class="clock-sub">
        ${icon('cloud', 14)}
        <span>${greeting(now)}</span>
        <span class="sep">·</span>
        <span>${WEATHER.city}</span>
        <span class="sep">·</span>
        <span>${WEATHER.temp > 0 ? '+' : ''}${WEATHER.temp}°, ${WEATHER.condition.toLowerCase()}</span>
      </div>
      ${focusBanner}
    </div>

    ${smartMarkup()}

    <div class="widget-row">
      ${musicMarkup()}
      ${togglesMarkup()}
    </div>

    <div class="section-head">
      <h3>Избранное</h3>
      <button class="text-btn" data-edit-enter type="button">Изменить</button>
    </div>

    <div class="app-grid" id="homeGrid">
      ${favoritesMarkup()}
      <button class="app-add" data-add-app type="button" aria-label="Добавить приложение">${icon('plus', 22)}</button>
    </div>

    <button class="feed-teaser glass" data-open-feed type="button">
      <span class="feed-teaser__icon">${icon('grid', 16)}</span>
      <span class="feed-teaser__body">
        <b>Лента дня</b>
        <span>Погода, встречи и экранное время</span>
      </span>
      ${icon('chevronRight', 15)}
    </button>
  `;

  applyFocusMarks(host);
  attachPressHandlers(host);
}

function applyFocusMarks(host) {
  if (!ctx.focusActive()) return;
  $$('.app', host).forEach((node) => {
    const app = APP_MAP[node.dataset.app];
    if (!app?.distract) return;
    node.classList.add('is-muted');
    const iconEl = node.querySelector('.app__icon');
    if (iconEl && !iconEl.querySelector('.app__focus')) {
      iconEl.insertAdjacentHTML('beforeend', `<span class="app__focus">${icon('lock', 10)}</span>`);
    }
  });
}

export function renderDock() {
  const dock = $('#dock');
  if (!dock) return;
  const ids = ctx.state.home.dock.filter((id) => APP_MAP[id] && !ctx.state.home.hidden.includes(id));
  dock.innerHTML = ids.map((id, index) => appTile(APP_MAP[id], { home: true, index })).join('');
  attachPressHandlers(dock);
}

export function updateClock() {
  const now = new Date();
  $$('[data-clock-big]').forEach((node) => {
    const time = formatTime(now);
    const sec = node.querySelector('[data-clock-sec]');
    if (sec) {
      node.firstChild.textContent = time;
      sec.textContent = pad2(now.getSeconds());
    } else {
      node.textContent = time;
    }
  });
  $$('[data-clock-sec]').forEach((node) => { node.textContent = pad2(now.getSeconds()); });
}

export function updateMusicDom() {
  const track = ctx.music.track();
  const playing = ctx.music.playing;
  $$('[data-music-title]').forEach((node) => { node.textContent = track.title; });
  $$('[data-music-artist]').forEach((node) => { node.textContent = track.artist; });
  $$('[data-music-fill]').forEach((node) => {
    node.style.width = `${Math.round(ctx.music.progress * 100)}%`;
  });
  $$('[data-music-toggle]').forEach((node) => {
    node.innerHTML = icon(playing ? 'pause' : 'play', 14);
    node.setAttribute('aria-label', playing ? 'Пауза' : 'Воспроизвести');
  });
  $$('.music-widget__head span').forEach((node) => {
    node.textContent = playing ? 'Сейчас играет' : 'Пауза';
  });
}

/* -------------------------------------------------------------------------
   Edit mode
   ------------------------------------------------------------------------- */

export function isEditing() {
  return editing;
}

export function enterEdit() {
  if (editing) return;
  editing = true;
  $('#screen')?.classList.add('editing');
  document.body.classList.add('editing');
  renderHome();
  renderDock();
  ensureEditBar();
  vibrate(10);
}

export function exitEdit() {
  if (!editing) return;
  editing = false;
  $('#screen')?.classList.remove('editing');
  document.body.classList.remove('editing');
  renderHome();
  renderDock();
}

function ensureEditBar() {
  if ($('#editBar')) return;
  const bar = h(`
    <div class="edit-bar" id="editBar">
      <span>Перетащите иконки или уберите лишние</span>
      <button class="ghost" type="button" data-edit-add>Добавить</button>
      <button type="button" data-edit-done>Готово</button>
    </div>`);
  $('#screen').appendChild(bar);
  bar.addEventListener('click', (event) => {
    if (event.target.closest('[data-edit-done]')) exitEdit();
    if (event.target.closest('[data-edit-add]')) ctx.openDrawer({ picker: true });
  });
}

/* -------------------------------------------------------------------------
   Gestures: long press to edit, drag to reorder
   ------------------------------------------------------------------------- */

function attachPressHandlers(host) {
  if (host.dataset.pressBound === '1') return;
  host.dataset.pressBound = '1';

  host.addEventListener('pointerdown', (event) => {
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      event.preventDefault();
      event.stopPropagation();
      hideApp(remove.dataset.remove);
      return;
    }
    const appEl = event.target.closest('.app');
    if (!appEl || event.button === 2) return;

    if (editing) {
      startDrag(event, appEl);
      return;
    }

    pressStart = { x: event.clientX, y: event.clientY };
    clearTimeout(pressTimer);
    pressTimer = window.setTimeout(() => {
      if (!pressStart) return;
      pressStart = null;
      enterEdit();
    }, 520);
  });

  host.addEventListener('pointermove', (event) => {
    if (!pressStart) return;
    const dx = Math.abs(event.clientX - pressStart.x);
    const dy = Math.abs(event.clientY - pressStart.y);
    if (dx > 9 || dy > 9) {
      clearTimeout(pressTimer);
      pressStart = null;
    }
  });

  const cancel = () => {
    clearTimeout(pressTimer);
    pressStart = null;
  };
  host.addEventListener('pointerup', cancel);
  host.addEventListener('pointercancel', cancel);
  host.addEventListener('pointerleave', cancel);
}

function hideApp(id) {
  if (!id) return;
  if (ctx.state.home.hidden.includes(id)) return;
  if (!ctx.state.home.hidden.includes(id)) ctx.state.home.hidden.push(id);
  ctx.save();
  renderHome();
  renderDock();
  vibrate(6);
  toast({
    title: `${APP_MAP[id]?.name || 'Приложение'} скрыто`,
    sub: 'Вернуть можно в режиме редактирования',
    glyph: 'eye',
    accent: true
  });
}

function startDrag(event, appEl) {
  if (event.target.closest('[data-remove]')) return;
  event.preventDefault();
  const container = appEl.parentElement;
  if (!container) return;
  let started = false;

  const move = (ev) => {
    if (ev.pointerId !== event.pointerId) return;
    if (!started) {
      if (Math.abs(ev.clientX - event.clientX) < 3 && Math.abs(ev.clientY - event.clientY) < 3) return;
      started = true;
      appEl.classList.add('app--drag');
    }
    const under = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.app');
    if (!under || under === appEl || under.parentElement !== container) return;
    const rect = under.getBoundingClientRect();
    const after = ev.clientX > rect.left + rect.width / 2;
    container.insertBefore(appEl, after ? under.nextSibling : under);
    vibrate(3);
  };

  const end = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    if (started) {
      appEl.classList.remove('app--drag');
      persistOrder();
    }
  };

  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

export function persistOrder() {
  const grid = $('#homeGrid');
  const dock = $('#dock');
  const gridIds = grid ? $$('.app', grid).map((node) => node.dataset.app) : [];
  const hidden = ctx.state.home.hidden.filter((id) => !gridIds.includes(id));
  const allGrid = [...gridIds, ...hidden];

  if (gridIds.length) ctx.state.home.order = allGrid;
  if (dock) {
    const dockIds = $$('.app', dock).map((node) => node.dataset.app);
    if (dockIds.length) ctx.state.home.dock = dockIds;
  }
  ctx.save();
  renderHome();
  renderDock();
}

/* -------------------------------------------------------------------------
   Init
   ------------------------------------------------------------------------- */

export function initHome(context) {
  ctx = context;
  renderHome();
  renderDock();

  const screen = $('#screen');

  screen.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      event.preventDefault();
      event.stopPropagation();
      hideApp(remove.dataset.remove);
      return;
    }

    const appEl = event.target.closest('.app');
    if (appEl) {
      if (editing) return;
      const app = APP_MAP[appEl.dataset.app];
      if (app) ctx.openApp(app);
      return;
    }

    if (event.target.closest('[data-edit-enter]')) { enterEdit(); return; }
    if (event.target.closest('[data-add-app]')) { ctx.openDrawer({ picker: true }); return; }
    if (event.target.closest('[data-open-feed]')) { ctx.setPage(1); return; }
    if (event.target.closest('[data-focus-open]')) { ctx.openFocus(); return; }
    if (event.target.closest('[data-music-toggle]')) { ctx.music.toggle(); return; }
    if (event.target.closest('[data-toggle]')) {
      ctx.toggle(event.target.closest('[data-toggle]').dataset.toggle);
      return;
    }
  });

  return {
    renderHome,
    renderDock,
    updateClock,
    updateMusicDom,
    enterEdit,
    exitEdit,
    isEditing
  };
}
