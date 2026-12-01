import { ACCENTS, MUSIC, PHOTOS, STOCKS, WEATHER, WALLPAPERS, QUOTES } from './data.js';
import { icon } from './icons.js';
import {
  state, update, toggleTask, toggleQuick, startFocus, endFocus, clearNotifications, dismissNotification,
  focusRemaining
} from './store.js';
import {
  $, $$, closeLayer, escapeHtml, formatDuration, formatLongDate, formatMonthYear, formatTime, getLayer,
  isoDate, openLayer, todayISO, toast
} from './ui.js';
import {
  closeWindow, focusWindow, getOpenWindows, minimizeAllWindows, openWindow, restoreWindow
} from './windows.js';

/* --------------------------------------------------------------------------
   Widgets
   -------------------------------------------------------------------------- */

export function openWidgets() {
  if (isLayer('widgets')) { closeLayer(); return; }
  openLayer({
    id: 'widgets',
    className: 'layer--widgets',
    ariaLabel: 'Виджеты',
    html: widgetsMarkup(),
    onMount: mountWidgets,
    onClose: () => dispatchLayer(null)
  });
  dispatchLayer('widgets');
}

function widgetsMarkup() {
  const today = todayISO();
  const events = state.events.filter((event) => event.date === today).slice(0, 2);
  const weather = WEATHER.moscow;
  const track = MUSIC[state.music.index % MUSIC.length];
  return `
    <div class="widgets">
      <div class="widgets__head">
        <span class="widgets__title"><h2>Виджеты</h2><span>Только то, что важно сейчас</span></span>
        <button class="icon-btn" type="button" data-widget-settings aria-label="Настроить виджеты">${icon('settings', 15)}</button>
        <button class="icon-btn" type="button" data-close-layer aria-label="Закрыть">${icon('close', 15)}</button>
      </div>
      <div class="widgets__body">
        <div class="widget-grid">
          <button class="widget widget--weather widget--wide" type="button" data-open-weather>
            <div class="widget__head">
              <span class="widget__label">${icon('location', 13)} ${weather.city}</span>
              <span class="widget__action">${icon('chevronRight', 13)}</span>
            </div>
            <div class="weather-now">
              <span class="weather-now__icon">${icon(weather.icon, 44)}</span>
              <div>
                <div class="weather-now__temp">${weather.now}<sup>°</sup></div>
              </div>
              <div class="weather-now__meta"><b>${weather.condition}</b><span>Ощущается как ${weather.feels}° · ветер ${weather.wind} м/с</span></div>
            </div>
            <div class="weather-hours">
              ${weather.hourly.slice(0, 6).map((hour) => `
                <span class="weather-hour">${icon(hour.icon, 15)}<b>${hour.temp}°</b><span>${hour.t}</span></span>
              `).join('')}
            </div>
          </button>

          <button class="widget widget-cal" type="button" data-open-calendar>
            <div class="widget__head">
              <span class="widget__label">${icon('calendar', 13)} Сегодня</span>
              <span class="widget__action">${icon('chevronRight', 13)}</span>
            </div>
            <div class="widget-cal__day"><b>${new Date().getDate()}</b><span>${formatLongDate().split(' ').slice(1).join(' ')}</span></div>
            ${events.length ? events.map((event) => `
              <span class="widget-event"><i style="background:${eventColor(event.color)}"></i><span class="widget-event__text"><b>${escapeHtml(event.title)}</b><span>${event.time} · ${escapeHtml(event.place)}</span></span></span>
            `).join('') : '<span class="cal-none">Свободный день. Берегите его.</span>'}
          </button>

          <section class="widget">
            <div class="widget__head">
              <span class="widget__label">${icon('check', 13)} Задачи</span>
              <span class="pill">${state.tasks.filter((task) => !task.done).length} осталось</span>
            </div>
            <div class="widget-tasks">
              ${state.tasks.slice(0, 4).map((task) => `
                <button class="widget-task${task.done ? ' is-done' : ''}" type="button" data-task="${task.id}">
                  <span class="widget-task__check">${icon('check', 10)}</span><span>${escapeHtml(task.title)}</span>
                </button>
              `).join('')}
            </div>
          </section>

          <section class="widget widget-music">
            <div class="widget__head">
              <span class="widget__label">${icon('music', 13)} Сейчас играет</span>
              <button class="widget__action" type="button" data-open-music>${icon('external', 12)}</button>
            </div>
            <div class="widget-music__cover" style="background:${track.gradient}">
              <button class="widget-music__play" type="button" data-widget-music-toggle aria-label="${state.music.playing ? 'Пауза' : 'Играть'}">${icon(state.music.playing ? 'pause' : 'play', 12)}</button>
              <span class="widget-music__title">${escapeHtml(track.title)}</span>
              <span class="widget-music__artist">${escapeHtml(track.artist)}</span>
            </div>
          </section>

          <button class="widget" type="button" data-open-photos>
            <div class="widget__head">
              <span class="widget__label">${icon('photos', 13)} Фотографии</span>
              <span class="widget__action">${icon('chevronRight', 13)}</span>
            </div>
            <div class="widget-photos">
              ${PHOTOS.slice(0, 3).map((photo) => `<span class="widget-photo" style="background:${photo.gradient}"></span>`).join('')}
            </div>
          </button>

          <section class="widget widget-stock">
            <div class="widget__head">
              <span class="widget__label">${icon('activity', 13)} Рынок</span>
              <span class="pill">демо</span>
            </div>
            ${STOCKS.map((row) => `
              <div class="widget-stock__row">
                <span><b>${row.ticker}</b> <span class="muted">${row.price}</span></span>
                <span class="${row.up ? 'widget-stock__up' : 'widget-stock__down'}">${row.delta}</span>
              </div>
              ${sparkline(row.data, row.up)}
            `).join('')}
          </section>

          <button class="widget widget-reading" type="button" data-open-about>
            <div class="widget__head">
              <span class="widget__label">${icon('sparkles', 13)} Идея дня</span>
              <span class="widget__action">${icon('chevronRight', 13)}</span>
            </div>
            <div class="widget-reading__art"></div>
            <b>«${QUOTES[0]}»</b>
            <span>Win11 Launcher · концепт</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function mountWidgets(api) {
  api.panel.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-layer]')) return;
    if (event.target.closest('[data-open-weather]')) { closeLayer(); openWindow('weather'); return; }
    if (event.target.closest('[data-open-calendar]')) { closeLayer(); openWindow('calendar'); return; }
    if (event.target.closest('[data-open-photos]')) { closeLayer(); openWindow('photos'); return; }
    if (event.target.closest('[data-open-music]')) { closeLayer(); openWindow('music'); return; }
    if (event.target.closest('[data-widget-music-toggle]')) {
      const track = MUSIC[state.music.index % MUSIC.length];
      update((s) => { s.music.playing = !s.music.playing; s.music.track = track.id; }, 'music');
      const btn = event.target.closest('[data-widget-music-toggle]');
      if (btn) btn.innerHTML = icon(state.music.playing ? 'pause' : 'play', 12);
      return;
    }
    if (event.target.closest('[data-open-about]')) { closeLayer(); openWindow('about'); return; }
    if (event.target.closest('[data-widget-settings]')) { closeLayer(); openWindow('settings'); return; }
    const task = event.target.closest('[data-task]');
    if (task) {
      toggleTask(task.dataset.task);
      task.classList.toggle('is-done');
      const count = state.tasks.filter((entry) => !entry.done).length;
      const pill = api.panel.querySelector('.widget .pill');
      if (pill) pill.textContent = `${count} осталось`;
    }
  });
}

function sparkline(data, up) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 24 - ((value - min) / Math.max(1, max - min)) * 21;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="widget-spark" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><polyline points="${points}" fill="none" stroke="${up ? '#65e0a3' : '#ff9aa7'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/></svg>`;
}

function eventColor(color) {
  return ({
    blue: '#60a5fa', violet: '#c084fc', green: '#6ee7b7', amber: '#fbbf24', pink: '#f472b6', teal: '#2dd4bf'
  })[color] || 'var(--accent)';
}

/* --------------------------------------------------------------------------
   Notification centre + calendar
   -------------------------------------------------------------------------- */

let calCursor = new Date();
let selectedDay = todayISO();

export function openNotifications() {
  if (isLayer('notifications')) { closeLayer(); return; }
  calCursor = new Date();
  selectedDay = todayISO();
  openLayer({
    id: 'notifications',
    className: 'layer--notifications',
    ariaLabel: 'Уведомления и календарь',
    html: notificationsMarkup(),
    onMount: mountNotifications,
    onClose: () => dispatchLayer(null)
  });
  dispatchLayer('notifications');
}

function notificationsMarkup() {
  return `
    <div class="notif-panel">
      <div class="notif-panel__head">
        <h2>Уведомления</h2>
        ${state.notifications.length ? '<button type="button" data-clear-notifs>Очистить всё</button>' : ''}
        <button class="icon-btn" type="button" data-close-layer aria-label="Закрыть">${icon('close', 15)}</button>
      </div>
      <div class="notif-list" data-notif-list>${notificationListMarkup()}</div>
      <div class="notif-sep"></div>
      <div class="calendar-panel" data-calendar-panel>${calendarMarkup()}</div>
    </div>
  `;
}

function notificationListMarkup() {
  if (!state.notifications.length) {
    return `<div class="notif-empty">${icon('bellOff', 26)}<b>Тишина</b><span>Ничего не отвлекает. Хороший момент, чтобы выдохнуть.</span></div>`;
  }
  return state.notifications.map((notification) => `
    <div class="notif notif--${notification.tone || 'blue'}" data-notification="${notification.id}">
      <span class="notif__icon">${icon(notification.icon, 15)}</span>
      <span class="notif__body">
        <b>${escapeHtml(notification.title)}</b>
        <span>${escapeHtml(notification.body)}</span>
        <time>${escapeHtml(notification.time)}</time>
      </span>
      <button class="notif__close" type="button" data-dismiss-notif="${notification.id}" aria-label="Убрать">${icon('close', 11)}</button>
    </div>
  `).join('');
}

function calendarMarkup() {
  const year = calCursor.getFullYear();
  const month = calCursor.getMonth();
  const first = new Date(year, month, 1);
  const start = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();
  const cells = [];
  for (let i = 0; i < start; i += 1) {
    cells.push({ day: prevDays - start + i + 1, out: true, iso: isoDate(new Date(year, month - 1, prevDays - start + i + 1)) });
  }
  for (let d = 1; d <= days; d += 1) {
    cells.push({ day: d, out: false, iso: isoDate(new Date(year, month, d)) });
  }
  while (cells.length % 7 !== 0) {
    const d = cells.length - start - days + 1;
    cells.push({ day: d, out: true, iso: isoDate(new Date(year, month + 1, d)) });
  }
  const dayEvents = state.events.filter((event) => event.date === selectedDay);
  return `
    <div class="calendar-head">
      <h3>${formatMonthYear(calCursor)}</h3>
      <button class="icon-btn" type="button" data-cal-prev aria-label="Предыдущий месяц">${icon('chevronLeft', 13)}</button>
      <button class="icon-btn" type="button" data-cal-next aria-label="Следующий месяц">${icon('chevronRight', 13)}</button>
      <button class="today-btn" type="button" data-cal-today>Сегодня</button>
    </div>
    <div class="cal-weekdays">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((d) => `<span>${d}</span>`).join('')}</div>
    <div class="cal-grid">
      ${cells.map((cell) => {
        const events = state.events.some((event) => event.date === cell.iso);
        return `<button class="cal-day${cell.out ? ' is-out' : ''}${cell.iso === todayISO() ? ' is-today' : ''}${cell.iso === selectedDay ? ' is-selected' : ''}${events ? ' has-event' : ''}" type="button" data-cal-day="${cell.iso}">${cell.day}</button>`;
      }).join('')}
    </div>
    <div class="cal-events">
      <div class="cal-events__title">${selectedDay === todayISO() ? 'Сегодня' : formatLongDate(new Date(`${selectedDay}T12:00:00`))}</div>
      ${dayEvents.length ? dayEvents.map((event) => `
        <div class="cal-event"><i style="background:${eventColor(event.color)}"></i><span class="cal-event__text"><b>${escapeHtml(event.title)}</b><span>${event.time}–${event.end || ''} · ${escapeHtml(event.place)}</span></span></div>
      `).join('') : `<div class="cal-none">Событий нет. Оставьте место для спонтанности.</div>`}
    </div>
  `;
}

function mountNotifications(api) {
  api.panel.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-layer]')) return;
    if (event.target.closest('[data-clear-notifs]')) {
      clearNotifications();
      api.panel.querySelector('[data-notif-list]').innerHTML = notificationListMarkup();
      const clear = api.panel.querySelector('[data-clear-notifs]');
      if (clear) clear.remove();
      return;
    }
    const dismiss = event.target.closest('[data-dismiss-notif]');
    if (dismiss) {
      dismissNotification(dismiss.dataset.dismissNotif);
      dismiss.closest('.notif')?.remove();
      if (!state.notifications.length) {
        api.panel.querySelector('[data-notif-list]').innerHTML = notificationListMarkup();
        api.panel.querySelector('[data-clear-notifs]')?.remove();
      }
      return;
    }
    const notification = event.target.closest('[data-notification]');
    if (notification) {
      const id = notification.dataset.notification;
      const item = state.notifications.find((n) => n.id === id);
      if (item?.app) { closeLayer(); openWindow(item.app); }
      return;
    }
    if (event.target.closest('[data-cal-prev]')) {
      calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
      api.panel.querySelector('[data-calendar-panel]').innerHTML = calendarMarkup();
      return;
    }
    if (event.target.closest('[data-cal-next]')) {
      calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
      api.panel.querySelector('[data-calendar-panel]').innerHTML = calendarMarkup();
      return;
    }
    if (event.target.closest('[data-cal-today]')) {
      calCursor = new Date();
      selectedDay = todayISO();
      api.panel.querySelector('[data-calendar-panel]').innerHTML = calendarMarkup();
      return;
    }
    const day = event.target.closest('[data-cal-day]');
    if (day) {
      selectedDay = day.dataset.calDay;
      const date = new Date(`${selectedDay}T12:00:00`);
      calCursor = date;
      api.panel.querySelector('[data-calendar-panel]').innerHTML = calendarMarkup();
    }
  });
}

/* --------------------------------------------------------------------------
   Quick settings
   -------------------------------------------------------------------------- */

export function openQuickSettings() {
  if (isLayer('quick')) { closeLayer(); return; }
  openLayer({
    id: 'quick',
    className: 'layer--quick',
    ariaLabel: 'Быстрые настройки',
    html: quickMarkup(),
    onMount: mountQuick,
    onClose: () => dispatchLayer(null)
  });
  dispatchLayer('quick');
}

function quickMarkup() {
  const toggles = [
    { key: 'wifi', label: 'Wi-Fi', icon: 'wifi' },
    { key: 'bluetooth', label: 'Bluetooth', icon: 'bluetooth' },
    { key: 'airplane', label: 'В самолёте', icon: 'airplane' },
    { key: 'saver', label: 'Экономия', icon: 'leaf' },
    { key: 'night', label: 'Ночной свет', icon: 'moon' },
    { key: 'focus', label: state.focus ? 'Фокус идёт' : 'Фокус', icon: 'focus' }
  ];
  return `
    <div class="quick">
      <div class="quick__head">
        <h2>Быстрые настройки</h2>
        <button class="icon-btn" type="button" data-open-settings aria-label="Все параметры">${icon('settings', 14)}</button>
        <button class="icon-btn" type="button" data-close-layer aria-label="Закрыть">${icon('close', 14)}</button>
      </div>
      <button class="quick-net" type="button" data-quick-net>
        <span class="quick-net__icon">${icon('wifi', 15)}</span>
        <span><b>Home_5G</b><span>Подключено · 5 ГГц · защищено</span></span>
        <span class="quick-net__bars"><i></i><i></i><i></i><i></i></span>
      </button>
      <div class="quick-grid">
        ${toggles.map((toggle) => `
          <button class="quick-toggle${state.toggles[toggle.key] ? ' is-on' : ''}" type="button" data-quick-toggle="${toggle.key}" aria-pressed="${state.toggles[toggle.key] ? 'true' : 'false'}">
            <span class="quick-toggle__icon">${icon(toggle.icon, 15)}</span>
            <span>${toggle.label}</span>
          </button>
        `).join('')}
      </div>
      <div class="quick-sliders">
        <label class="quick-slider">${icon('sun', 15)}<input type="range" min="15" max="100" value="${state.brightness}" data-brightness aria-label="Яркость"></label>
        <label class="quick-slider">${icon('volume', 15)}<input type="range" min="0" max="100" value="${state.volume}" data-volume aria-label="Громкость"></label>
      </div>
      <div class="quick-footer">
        <span class="quick-battery">${icon('battery', 16)} <span>86% · хватит до вечера</span></span>
        <button class="quick-theme" type="button" data-quick-theme>${icon(state.theme === 'dark' ? 'sun' : 'moon', 13)} ${state.theme === 'dark' ? 'Светлая' : 'Тёмная'}</button>
        <button class="icon-btn" type="button" data-quick-lock aria-label="Заблокировать">${icon('lock', 14)}</button>
      </div>
    </div>
  `;
}

function mountQuick(api) {
  api.panel.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-layer]')) return;
    const toggle = event.target.closest('[data-quick-toggle]');
    if (toggle) {
      const key = toggle.dataset.quickToggle;
      if (key === 'focus') {
        if (state.focus) endFocus(); else startFocus(25);
        toast({
          title: state.focus ? 'Фокус включён' : 'Фокус выключен',
          body: state.focus ? '25 минут без лишнего' : '',
          iconName: 'focus', tone: 'green'
        });
        closeLayer();
        return;
      }
      toggleQuick(key);
      api.panel.querySelectorAll('[data-quick-toggle]').forEach((button) => {
        const active = Boolean(state.toggles[button.dataset.quickToggle]);
        button.classList.toggle('is-on', active);
        button.setAttribute('aria-pressed', String(active));
      });
      return;
    }
    if (event.target.closest('[data-open-settings]')) { closeLayer(); openWindow('settings'); return; }
    if (event.target.closest('[data-quick-net]')) {
      toast({ title: 'Home_5G', body: 'Демо-сеть · интернет в концепте не используется', iconName: 'wifi', tone: 'blue' });
      return;
    }
    if (event.target.closest('[data-quick-theme]')) {
      update((s) => { s.theme = s.theme === 'dark' ? 'light' : 'dark'; }, 'theme');
      closeLayer();
      return;
    }
    if (event.target.closest('[data-quick-lock]')) { closeLayer(); openLockScreen(); }
  });

  api.panel.addEventListener('input', (event) => {
    if (event.target.matches('[data-brightness]')) {
      update((s) => { s.brightness = Number(event.target.value); }, 'brightness');
    } else if (event.target.matches('[data-volume]')) {
      update((s) => { s.volume = Number(event.target.value); }, 'volume');
    }
  });
}

/* --------------------------------------------------------------------------
   Task view
   -------------------------------------------------------------------------- */

export function openTaskView() {
  if (isLayer('taskview')) { closeLayer(); return; }
  openLayer({
    id: 'taskview',
    className: 'layer--taskview',
    ariaLabel: 'Обзор окон',
    html: taskViewMarkup(),
    onMount: mountTaskView,
    onClose: () => dispatchLayer(null)
  });
  dispatchLayer('taskview');
}

function taskViewMarkup() {
  const open = getOpenWindows();
  return `
    <div class="taskview">
      <div class="taskview__head">
        <h2>Обзор окон</h2>
        ${open.length ? `<button type="button" data-tv-minimize>${icon('minimize', 13)} Свернуть все</button>` : ''}
        <button type="button" data-close-layer>${icon('close', 13)} Закрыть</button>
      </div>
      ${open.length ? `
        <div class="tv-grid">
          ${open.map((win) => `
            <button class="tv-card" type="button" data-tv-app="${win.id}">
              <span class="tv-card__preview" style="background:linear-gradient(140deg, ${win.app.tint[0]}55, ${win.app.tint[1]}22 55%, rgba(4,8,16,.8))"></span>
              <span class="tv-card__shade"></span>
              <span class="tv-card__head">
                <span class="tv-card__icon" style="--ta:${win.app.tint[0]};--tb:${win.app.tint[1]}">${icon(win.app.icon, 14)}</span>
                <span class="tv-card__name">${escapeHtml(win.app.name)}</span>
                <span class="tv-card__close" data-tv-close="${win.id}" role="button" aria-label="Закрыть">${icon('close', 11)}</span>
              </span>
            </button>
          `).join('')}
        </div>
      ` : `<div class="tv-empty">${icon('taskview', 34)}<b>Пока пусто</b><span>Откройте приложение — оно появится здесь.<br>Flow и меню «Пуск» всегда под рукой.</span></div>`}
      <div class="tv-desktops">
        <span class="tv-desktop is-active"><span class="tv-desktop__thumb"></span>Рабочий стол 1</span>
        <span class="tv-desktop"><span class="tv-desktop__thumb"></span>Рабочий стол 2</span>
        <span class="tv-desktop tv-desktop--new"><span class="tv-desktop__thumb">${icon('plus', 18)}</span>Новый</span>
      </div>
    </div>
  `;
}

function mountTaskView(api) {
  api.panel.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-layer]')) return;
    if (event.target.closest('[data-tv-minimize]')) { minimizeAllWindows(); closeLayer(); return; }
    const close = event.target.closest('[data-tv-close]');
    if (close) {
      event.stopPropagation();
      closeWindow(close.dataset.tvClose);
      api.panel.innerHTML = taskViewMarkup();
      return;
    }
    const card = event.target.closest('[data-tv-app]');
    if (card) {
      const id = card.dataset.tvApp;
      closeLayer();
      const win = getOpenWindows().find((entry) => entry.id === id);
      if (win?.minimized) restoreWindow(id); else focusWindow(id);
    }
  });
}

/* --------------------------------------------------------------------------
   Lock screen
   -------------------------------------------------------------------------- */

let lockTimer = 0;

let lockKeyHandler = null;

export function openLockScreen() {
  if (isLayer('lock')) return;
  openLayer({
    id: 'lock',
    className: 'layer--lock',
    ariaLabel: 'Экран блокировки',
    dismissible: false,
    html: lockMarkup(),
    onMount: mountLock,
    onClose: () => {
      window.clearInterval(lockTimer);
      lockTimer = 0;
      if (lockKeyHandler) window.removeEventListener('keydown', lockKeyHandler, true);
      lockKeyHandler = null;
      dispatchLayer(null);
    }
  });
  dispatchLayer('lock');
}

function lockMarkup() {
  return `
    <div class="lock">
      <div class="lock__inner">
        <div class="lock__time" data-lock-time>${formatTime()}</div>
        <div class="lock__date">${formatLongDate()}</div>
        <div class="lock__weather">${icon('snow', 17)} −3° · снегопад · Москва</div>
        <div class="lock__user">
          <div class="lock__avatar">А</div>
          <b>Алекс</b>
          <span class="lock__hint">${icon('lock', 13)} Нажмите, чтобы вернуться</span>
        </div>
      </div>
    </div>
  `;
}

function mountLock(api) {
  const unlock = () => {
    if (lockKeyHandler) window.removeEventListener('keydown', lockKeyHandler, true);
    lockKeyHandler = null;
    closeLayer();
    toast({ title: 'С возвращением', body: 'Алекс', iconName: 'user', tone: 'blue' });
  };
  api.panel.addEventListener('click', (event) => {
    if (event.target.closest('.lock')) unlock();
  });
  const time = api.panel.querySelector('[data-lock-time]');
  lockTimer = window.setInterval(() => { if (time) time.textContent = formatTime(); }, 1000);
  api.el.addEventListener('click', (event) => {
    if (event.target === api.el || event.target.classList.contains('layer__scrim')) unlock();
  });
  lockKeyHandler = (event) => {
    if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      unlock();
    }
  };
  window.addEventListener('keydown', lockKeyHandler, true);
}

/* --------------------------------------------------------------------------
   Context menu
   -------------------------------------------------------------------------- */

let contextEl = null;

export function showContextMenu(x, y, items) {
  closeContextMenu();
  const root = $('#contextRoot');
  if (!root) return;
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.innerHTML = items.map((item, index) => {
    if (item.separator) return '<div class="context-sep"></div>';
    if (item.label && item.header) return `<div class="context-label">${escapeHtml(item.label)}</div>`;
    return `<button class="context-item${item.danger ? ' context-item--danger' : ''}" type="button" data-ctx="${index}" ${item.disabled ? 'disabled' : ''}>${icon(item.icon || 'chevronRight', 15)}<span>${escapeHtml(item.label)}</span></button>`;
  }).join('');
  root.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  const left = Math.min(x, window.innerWidth - rect.width - 8);
  const top = Math.min(y, window.innerHeight - rect.height - 8);
  menu.style.left = `${Math.max(8, left)}px`;
  menu.style.top = `${Math.max(8, top)}px`;
  contextEl = menu;

  menu.addEventListener('click', (event) => {
    const button = event.target.closest('[data-ctx]');
    if (!button) return;
    const item = items[Number(button.dataset.ctx)];
    closeContextMenu();
    if (item?.run) window.setTimeout(item.run, 10);
  });

  window.setTimeout(() => {
    const close = (event) => {
      if (contextEl && !contextEl.contains(event.target)) closeContextMenu();
    };
    document.addEventListener('pointerdown', close, { capture: true, once: true });
    document.addEventListener('scroll', closeContextMenu, { capture: true, once: true });
  }, 10);
}

export function closeContextMenu() {
  if (contextEl) { contextEl.remove(); contextEl = null; }
}

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */

function isLayer(name) {
  return getLayer()?.el?.dataset.layer === name;
}

function dispatchLayer(name) {
  window.dispatchEvent(new CustomEvent('layer:change', { detail: { name } }));
}
