import { MUSIC, PHOTOS, WEATHER, WEATHER_CITIES } from '../data.js';
import { icon } from '../icons.js';
import { state, addEvent, removeEvent, update } from '../store.js';
import {
  $, escapeHtml, formatDuration, formatLongDate, formatMonthYear, formatTime, isoDate, todayISO, toast, uid
} from '../ui.js';

/* --------------------------------------------------------------------------
   Photos
   -------------------------------------------------------------------------- */

export function renderPhotos(win) {
  const initial = win.payload.photoId ? PHOTOS.findIndex((photo) => photo.id === win.payload.photoId) : -1;
  win.photoState = {
    index: initial >= 0 ? initial : 0,
    open: initial >= 0,
    favorites: new Set(),
    layout: 'masonry'
  };

  win.receive = (payload = {}) => {
    const index = PHOTOS.findIndex((photo) => photo.id === payload.photoId);
    if (index >= 0) {
      win.photoState.index = index;
      win.photoState.open = true;
      render();
    }
  };

  function shell() {
    const photo = PHOTOS[win.photoState.index] || PHOTOS[0];
    return `
      <div class="photos">
        <div class="photos__head">
          <div>
            <span class="photos__eyebrow">${icon('photos', 11)} Коллекция · локально</span>
            <h2>Октябрь в Москве</h2>
            <span class="photos__sub">${PHOTOS.length} кадров · демонстрационные градиентные сцены</span>
          </div>
          <div class="photos__tools">
            <span class="pill">${icon('lock', 10)} без облака</span>
            <button class="icon-btn" type="button" data-photo-layout aria-label="Сменить вид">${icon(win.photoState.layout === 'masonry' ? 'grid' : 'photos', 15)}</button>
          </div>
        </div>
        <div class="photos__grid${win.photoState.layout === 'masonry' ? ' is-masonry' : ''}">
          ${PHOTOS.map((item, index) => `
            <button class="photo-card${index === win.photoState.index ? ' is-active' : ''}" type="button" data-photo="${index}" style="background:${item.gradient}">
              <span class="photo-card__shade"></span>
              <span class="photo-card__meta"><b>${escapeHtml(item.title)}</b><span>${escapeHtml(item.place)} · ${escapeHtml(item.date)}</span></span>
              ${win.photoState.favorites.has(item.id) ? `<span class="photo-card__fav">${icon('heart', 12)}</span>` : ''}
            </button>
          `).join('')}
        </div>
        ${win.photoState.open ? lightbox(photo) : ''}
      </div>
    `;
  }

  function lightbox(photo) {
    return `
      <div class="photo-light">
        <div class="photo-light__bar">
          <span><b>${escapeHtml(photo.title)}</b><span>${escapeHtml(photo.place)} · ${escapeHtml(photo.date)}</span></span>
          <span class="photo-light__actions">
            <button class="icon-btn${win.photoState.favorites.has(photo.id) ? ' is-on' : ''}" type="button" data-photo-fav aria-label="${win.photoState.favorites.has(photo.id) ? 'Убрать из избранного' : 'В избранное'}">${icon('heart', 15)}</button>
            <button class="icon-btn" type="button" data-photo-close aria-label="Закрыть">${icon('close', 16)}</button>
          </span>
        </div>
        <div class="photo-light__stage" style="background:${photo.gradient}">
          <span class="photo-light__label">${escapeHtml(photo.title)}</span>
          <button class="photo-light__nav photo-light__nav--prev" type="button" data-photo-prev aria-label="Предыдущее">${icon('chevronLeft', 19)}</button>
          <button class="photo-light__nav photo-light__nav--next" type="button" data-photo-next aria-label="Следующее">${icon('chevronRight', 19)}</button>
        </div>
        <div class="photo-light__strip">
          ${PHOTOS.map((item, index) => `<button class="photo-light__thumb${index === win.photoState.index ? ' is-active' : ''}" type="button" data-photo="${index}" style="background:${item.gradient}" aria-label="${escapeHtml(item.title)}"></button>`).join('')}
        </div>
        <div class="photo-light__meta">
          <span>${icon('location', 11)} ${escapeHtml(photo.place)}</span>
          <span>${icon('camera', 11)} Fluent Camera · 24 мм</span>
          <span>${icon('image', 11)} 4032 × 3024</span>
          <span class="photo-light__counter">${win.photoState.index + 1} / ${PHOTOS.length}</span>
        </div>
      </div>
    `;
  }

  function render() {
    win.body.innerHTML = shell();
    win.setTitle('Фотографии');
  }

  win.body.addEventListener('click', (event) => {
    const card = event.target.closest('[data-photo]');
    if (card) {
      win.photoState.index = Number(card.dataset.photo);
      win.photoState.open = true;
      render();
      return;
    }
    if (event.target.closest('[data-photo-layout]')) {
      win.photoState.layout = win.photoState.layout === 'masonry' ? 'grid' : 'masonry';
      render();
      return;
    }
    if (event.target.closest('[data-photo-close]')) { win.photoState.open = false; render(); return; }
    if (event.target.closest('[data-photo-prev]')) {
      win.photoState.index = (win.photoState.index - 1 + PHOTOS.length) % PHOTOS.length;
      render();
      return;
    }
    if (event.target.closest('[data-photo-next]')) {
      win.photoState.index = (win.photoState.index + 1) % PHOTOS.length;
      render();
      return;
    }
    if (event.target.closest('[data-photo-fav]')) {
      const photo = PHOTOS[win.photoState.index];
      if (win.photoState.favorites.has(photo.id)) win.photoState.favorites.delete(photo.id);
      else win.photoState.favorites.add(photo.id);
      render();
    }
  });

  win.el.addEventListener('keydown', (event) => {
    if (!win.photoState.open) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); win.photoState.index = (win.photoState.index - 1 + PHOTOS.length) % PHOTOS.length; render(); }
    if (event.key === 'ArrowRight') { event.preventDefault(); win.photoState.index = (win.photoState.index + 1) % PHOTOS.length; render(); }
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); win.photoState.open = false; render(); }
  });

  render();
  return { html: '' };
}

/* --------------------------------------------------------------------------
   Weather
   -------------------------------------------------------------------------- */

export function renderWeather(win) {
  win.weatherCity = WEATHER[win.payload.city] ? win.payload.city : 'moscow';

  win.receive = (payload = {}) => {
    if (WEATHER[payload.city]) { win.weatherCity = payload.city; render(); }
  };

  function shell() {
    const city = WEATHER[win.weatherCity];
    const sunDay = city.sunset && city.sunrise ? sunProgress(city) : 55;
    return `
      <div class="weather">
        <div class="weather__hero">
          <div class="weather__hero-top">
            <div class="weather-cities">
              ${WEATHER_CITIES.map((id) => `<button class="weather-city${id === win.weatherCity ? ' is-active' : ''}" type="button" data-city="${id}">${escapeHtml(WEATHER[id].city)}</button>`).join('')}
            </div>
            <button class="icon-btn weather__refresh" type="button" data-weather-refresh aria-label="Обновить">${icon('refresh', 14)}</button>
          </div>
          <div class="weather__now">
            <span class="weather__icon">${icon(city.icon, 58)}</span>
            <div class="weather__temp">${city.now}<sup>°</sup></div>
            <div class="weather__condition"><b>${city.condition}</b><span>${city.city} · ощущается как ${city.feels}°</span></div>
          </div>
          <div class="weather__hours">
            ${city.hourly.map((hour) => `
              <div class="weather-hour"><span>${escapeHtml(hour.t)}</span>${icon(hour.icon, 17)}<b>${hour.temp}°</b></div>
            `).join('')}
          </div>
          <div class="weather__sun">
            <span>${icon('sun', 12)} ${city.sunrise}</span>
            <span class="weather__sunbar"><i style="left:${sunDay}%"></i></span>
            <span>${icon('moon', 12)} ${city.sunset}</span>
          </div>
        </div>

        <div class="weather__body">
          <section class="weather-section">
            <div class="weather-section__head"><h3>Прогноз на 5 дней</h3><span class="pill">демо</span></div>
            <div class="weather-days">
              ${city.daily.map((day, index) => `
                <div class="weather-day${index === 0 ? ' is-today' : ''}">
                  <span class="weather-day__name">${escapeHtml(day.d)}</span>
                  <span class="weather-day__icon">${icon(day.icon, 19)}</span>
                  <span class="weather-day__sub">${escapeHtml(day.sub || '')}</span>
                  <span class="weather-day__temp"><b>${day.hi}°</b><span>${day.lo}°</span></span>
                  <span class="weather-day__bar"><i style="left:${Math.max(4, Math.min(92, (day.lo + 10) * 3))}%;right:${Math.max(4, Math.min(92, 100 - (day.hi + 10) * 3))}%"></i></span>
                </div>
              `).join('')}
            </div>
          </section>

          <section class="weather-section">
            <div class="weather-section__head"><h3>Детали</h3><span class="weather__updated">Обновлено только что</span></div>
            <div class="weather-details">
              <div class="weather-detail"><span>${icon('humidity', 15)} Влажность</span><b>${city.humidity}%</b><span>${city.humidity > 80 ? 'Высокая' : 'Комфортная'}</span></div>
              <div class="weather-detail"><span>${icon('wind', 15)} Ветер</span><b>${city.wind} м/с</b><span>${city.wind > 5 ? 'Заметный' : 'Лёгкий'}</span></div>
              <div class="weather-detail"><span>${icon('activity', 15)} Давление</span><b>${city.pressure}</b><span>мм рт. ст.</span></div>
              <div class="weather-detail"><span>${icon('eye', 15)} Видимость</span><b>${city.visibility} км</b><span>${city.visibility >= 9 ? 'Отличная' : 'Ограничена'}</span></div>
            </div>
          </section>

          <section class="weather-section weather-section--muted">
            <span class="weather-note">${icon('info', 13)} Прогноз демонстрационный и не запрашивает сеть. Данные зашиты в лаунчер, чтобы всё работало офлайн.</span>
          </section>
        </div>
      </div>
    `;
  }

  function sunProgress(city) {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const [riseH, riseM] = city.sunrise.split(':').map(Number);
    const [setH, setM] = city.sunset.split(':').map(Number);
    const rise = riseH * 60 + riseM;
    const set = setH * 60 + setM;
    return Math.max(3, Math.min(97, ((minutes - rise) / (set - rise)) * 100));
  }

  function render() {
    win.body.innerHTML = shell();
    win.setTitle(`Погода · ${WEATHER[win.weatherCity].city}`);
  }

  win.body.addEventListener('click', (event) => {
    const city = event.target.closest('[data-city]');
    if (city) { win.weatherCity = city.dataset.city; render(); return; }
    const refresh = event.target.closest('[data-weather-refresh]');
    if (refresh) {
      refresh.classList.add('is-spinning');
      window.setTimeout(() => {
        if (refresh.isConnected) refresh.classList.remove('is-spinning');
        toast({ title: 'Прогноз обновлён', body: 'Демо-данные · без сети', iconName: 'refresh', tone: 'blue' });
      }, 620);
      return;
    }
  });

  render();
  return { html: '' };
}

/* --------------------------------------------------------------------------
   Calendar
   -------------------------------------------------------------------------- */

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

export function renderCalendar(win) {
  const now = new Date();
  win.calState = {
    year: now.getFullYear(),
    month: now.getMonth(),
    selected: todayISO(),
    adding: false
  };

  win.receive = (payload = {}) => {
    if (payload.date) {
      const date = new Date(`${payload.date}T12:00:00`);
      if (!Number.isNaN(date.getTime())) {
        win.calState.year = date.getFullYear();
        win.calState.month = date.getMonth();
        win.calState.selected = payload.date;
        render();
      }
    }
  };

  function daysGrid() {
    const { year, month } = win.calState;
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const total = new Date(year, month + 1, 0).getDate();
    const prevTotal = new Date(year, month, 0).getDate();
    const cells = [];
    for (let i = 0; i < offset; i += 1) cells.push({ day: prevTotal - offset + i + 1, out: true, iso: isoDate(new Date(year, month - 1, prevTotal - offset + i + 1)) });
    for (let d = 1; d <= total; d += 1) cells.push({ day: d, out: false, iso: isoDate(new Date(year, month, d)) });
    let next = 1;
    while (cells.length % 7 !== 0) {
      cells.push({ day: next, out: true, iso: isoDate(new Date(year, month + 1, next)) });
      next += 1;
    }
    return cells;
  }

  function shell() {
    const { year, month, selected } = win.calState;
    const cells = daysGrid();
    const selectedEvents = state.events.filter((event) => event.date === selected).sort((a, b) => a.time.localeCompare(b.time));
    const selectedDate = new Date(`${selected}T12:00:00`);
    const upcoming = state.events
      .filter((event) => event.date >= todayISO())
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .slice(0, 4);
    return `
      <div class="calendar">
        <div class="calendar__main">
          <div class="calendar__head">
            <div><span class="calendar__eyebrow">${icon('calendar', 11)} Календарь</span><h2>${MONTHS[month]} ${year}</h2></div>
            <div class="calendar__nav">
              <button class="icon-btn" type="button" data-cal-nav="-1" aria-label="Предыдущий месяц">${icon('chevronLeft', 15)}</button>
              <button class="btn btn--sm" type="button" data-cal-now>Сегодня</button>
              <button class="icon-btn" type="button" data-cal-nav="1" aria-label="Следующий месяц">${icon('chevronRight', 15)}</button>
            </div>
          </div>
          <div class="calendar__weekdays">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => `<span>${day}</span>`).join('')}</div>
          <div class="calendar__grid">
            ${cells.map((cell) => {
              const count = state.events.filter((event) => event.date === cell.iso).length;
              return `
                <button class="calendar__day${cell.out ? ' is-out' : ''}${cell.iso === todayISO() ? ' is-today' : ''}${cell.iso === selected ? ' is-selected' : ''}" type="button" data-cal-date="${cell.iso}">
                  <span>${cell.day}</span>
                  ${count ? `<span class="calendar__dots">${Array.from({ length: Math.min(3, count) }).map(() => '<i></i>').join('')}</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>
          <div class="calendar__legend"><span><i class="is-today"></i> сегодня</span><span><i class="is-event"></i> есть события</span></div>
        </div>

        <aside class="calendar__side">
          <div class="calendar__selected">
            <span class="calendar__selected-num">${selectedDate.getDate()}</span>
            <div><b>${formatLongDate(selectedDate)}</b><span>${selectedEvents.length ? `${selectedEvents.length} события` : 'Свободный день'}</span></div>
          </div>
          <div class="calendar__events">
            ${selectedEvents.length ? selectedEvents.map((event) => `
              <div class="cal-event-card cal-event-card--${event.color || 'blue'}">
                <span class="cal-event-card__time">${escapeHtml(event.time)}${event.end ? `–${escapeHtml(event.end)}` : ''}</span>
                <span class="cal-event-card__main"><b>${escapeHtml(event.title)}</b><span>${escapeHtml(event.place)}</span></span>
                <button class="icon-btn" type="button" data-cal-remove="${event.id}" aria-label="Удалить событие">${icon('close', 11)}</button>
              </div>
            `).join('') : `<div class="calendar__empty">${icon('calendar', 26)}<span>Ничего не запланировано</span><small>Оставьте вечер для себя.</small></div>`}
          </div>
          ${win.calState.adding ? `
            <form class="calendar__form" data-cal-form>
              <b>Новое событие · ${formatLongDate(selectedDate)}</b>
              <input type="text" name="title" placeholder="Название" required autocomplete="off" data-cal-title>
              <div class="calendar__form-row">
                <input type="time" name="time" value="12:00" required>
                <input type="time" name="end" value="13:00">
              </div>
              <div class="calendar__form-actions">
                <button class="btn btn--primary btn--sm" type="submit">Добавить</button>
                <button class="btn btn--ghost btn--sm" type="button" data-cal-cancel>Отмена</button>
              </div>
            </form>
          ` : `<button class="btn btn--block" type="button" data-cal-add>${icon('plus', 13)} Новое событие</button>`}
          <div class="calendar__upcoming">
            <span class="calendar__upcoming-title">Скоро</span>
            ${upcoming.length ? upcoming.map((event) => `
              <button class="upcoming-row" type="button" data-cal-date="${event.date}">
                <span class="upcoming-row__date">${formatDay(event.date)}</span>
                <span class="upcoming-row__text"><b>${escapeHtml(event.title)}</b><span>${escapeHtml(event.time)} · ${escapeHtml(event.place)}</span></span>
              </button>
            `).join('') : `<span class="cal-none">Пока ничего. Хороший знак.</span>`}
          </div>
        </aside>
      </div>
    `;
  }

  function formatDay(iso) {
    const date = new Date(`${iso}T12:00:00`);
    const today = todayISO();
    if (iso === today) return 'Сегодня';
    return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3).toLowerCase()}`;
  }

  function render() {
    win.body.innerHTML = shell();
    win.setTitle('Календарь');
    if (win.calState.adding) window.setTimeout(() => $('[data-cal-title]', win.body)?.focus({ preventScroll: true }), 20);
  }

  win.body.addEventListener('click', (event) => {
    const nav = event.target.closest('[data-cal-nav]');
    if (nav) {
      const delta = Number(nav.dataset.calNav);
      const date = new Date(win.calState.year, win.calState.month + delta, 1);
      win.calState.year = date.getFullYear();
      win.calState.month = date.getMonth();
      render();
      return;
    }
    if (event.target.closest('[data-cal-now]')) {
      const now = new Date();
      win.calState.year = now.getFullYear();
      win.calState.month = now.getMonth();
      win.calState.selected = todayISO();
      render();
      return;
    }
    const day = event.target.closest('[data-cal-date]');
    if (day) {
      const date = new Date(`${day.dataset.calDate}T12:00:00`);
      win.calState.selected = day.dataset.calDate;
      win.calState.year = date.getFullYear();
      win.calState.month = date.getMonth();
      win.calState.adding = false;
      render();
      return;
    }
    if (event.target.closest('[data-cal-add]')) { win.calState.adding = true; render(); return; }
    if (event.target.closest('[data-cal-cancel]')) { win.calState.adding = false; render(); return; }
    const remove = event.target.closest('[data-cal-remove]');
    if (remove) {
      removeEvent(remove.dataset.calRemove);
      render();
      toast({ title: 'Событие удалено', iconName: 'calendar', tone: 'rose' });
    }
  });

  win.body.addEventListener('submit', (event) => {
    if (!event.target.matches('[data-cal-form]')) return;
    event.preventDefault();
    const data = new FormData(event.target);
    const title = String(data.get('title') || '').trim();
    if (!title) return;
    addEvent({
      id: uid('event'),
      date: win.calState.selected,
      time: String(data.get('time') || '12:00'),
      end: String(data.get('end') || ''),
      title,
      place: 'Локальное событие',
      color: ['blue', 'violet', 'green', 'amber', 'pink'][state.events.length % 5]
    });
    win.calState.adding = false;
    render();
    toast({ title: 'Событие добавлено', body: `${title} · ${String(data.get('time') || '12:00')}`, iconName: 'calendar', tone: 'green' });
  });

  render();
  return { html: '' };
}

/* --------------------------------------------------------------------------
   Music
   -------------------------------------------------------------------------- */

export function renderMusic(win) {
  const startIndex = Number.isFinite(state.music.index) ? state.music.index % MUSIC.length : 0;
  win.musicState = {
    index: startIndex,
    playing: Boolean(state.music.playing),
    progress: Number(state.music.progress) || 0,
    volume: Number(state.music.volume) || 0.7,
    shuffle: false,
    repeat: false
  };
  let raf = 0;
  let last = 0;

  function track() { return MUSIC[win.musicState.index]; }
  function seconds() { return Math.round(track().duration * win.musicState.progress); }

  function shell() {
    const current = track();
    return `
      <div class="music">
        <div class="music__cover-wrap">
          <div class="music__cover" style="background:${current.gradient}">
            <span class="music__cover-glow"></span>
            <span class="music__cover-lines"></span>
            <span class="music__cover-label">${icon('music', 13)} Ambient session</span>
          </div>
          <div class="music__visual" data-music-visual>
            ${Array.from({ length: 28 }).map((_, index) => `<i style="--i:${index};--h:${18 + ((index * 37) % 62)}%"></i>`).join('')}
          </div>
        </div>

        <div class="music__panel">
          <div class="music__head">
            <div><span class="music__eyebrow">Сейчас играет</span><h2>${escapeHtml(current.title)}</h2><span class="music__artist">${escapeHtml(current.artist)} · ${escapeHtml(current.album)}</span></div>
            <span class="pill">${icon('heart', 10)} в коллекции</span>
          </div>

          <div class="music__timeline">
            <span data-music-current>${formatDuration(seconds())}</span>
            <input type="range" min="0" max="1000" value="${Math.round(win.musicState.progress * 1000)}" data-music-progress aria-label="Позиция трека">
            <span>${formatDuration(current.duration)}</span>
          </div>

          <div class="music__controls">
            <button class="icon-btn${win.musicState.shuffle ? ' is-on' : ''}" type="button" data-music-shuffle aria-label="Перемешать" aria-pressed="${win.musicState.shuffle}">${icon('shuffle', 15)}</button>
            <button class="icon-btn" type="button" data-music-prev aria-label="Предыдущий">${icon('prev', 18)}</button>
            <button class="music__play" type="button" data-music-toggle aria-label="${win.musicState.playing ? 'Пауза' : 'Играть'}">${icon(win.musicState.playing ? 'pause' : 'play', 20)}</button>
            <button class="icon-btn" type="button" data-music-next aria-label="Следующий">${icon('next', 18)}</button>
            <button class="icon-btn${win.musicState.repeat ? ' is-on' : ''}" type="button" data-music-repeat aria-label="Повтор" aria-pressed="${win.musicState.repeat}">${icon('repeat', 15)}</button>
          </div>

          <div class="music__volume">
            ${icon('volumeMute', 13)}
            <input type="range" min="0" max="100" value="${Math.round(win.musicState.volume * 100)}" data-music-volume aria-label="Громкость">
            ${icon('volume', 13)}
          </div>

          <div class="music__queue">
            <div class="music__queue-head"><b>Очередь</b><span>${MUSIC.length} треков · демо-плейлист</span></div>
            ${MUSIC.map((item, index) => `
              <button class="music-track${index === win.musicState.index ? ' is-active' : ''}" type="button" data-track="${index}">
                <span class="music-track__num">${index === win.musicState.index && win.musicState.playing ? `<span class="music-track__eq"><i></i><i></i><i></i></span>` : String(index + 1).padStart(2, '0')}</span>
                <span class="music-track__cover" style="background:${item.gradient}"></span>
                <span class="music-track__text"><b>${escapeHtml(item.title)}</b><span>${escapeHtml(item.artist)}</span></span>
                <span class="music-track__time">${formatDuration(item.duration)}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    win.body.innerHTML = shell();
    win.setTitle(`${track().title} · Музыка`);
    const visual = $('[data-music-visual]', win.body);
    if (visual) visual.classList.toggle('is-paused', !win.musicState.playing);
    ticker();
  }

  function updateProgressUI() {
    const input = $('[data-music-progress]', win.body);
    const label = $('[data-music-current]', win.body);
    if (input && document.activeElement !== input) input.value = String(Math.round(win.musicState.progress * 1000));
    if (label) label.textContent = formatDuration(seconds());
  }

  function ticker() {
    window.cancelAnimationFrame(raf);
    last = performance.now();
    const step = (now) => {
      if (!win.isOpen?.() && !win.el?.isConnected) return;
      const delta = now - last;
      last = now;
      if (win.musicState.playing) {
        win.musicState.progress += (delta / 1000) / track().duration;
        if (win.musicState.progress >= 1) {
          win.musicState.progress = 0;
          if (win.musicState.repeat) {
            /* stay on the same track */
          } else {
            win.musicState.index = win.musicState.shuffle
              ? Math.floor(Math.random() * MUSIC.length)
              : (win.musicState.index + 1) % MUSIC.length;
            render();
            return;
          }
        }
        updateProgressUI();
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
  }

  function persistMusic() {
    update((s) => {
      s.music.index = win.musicState.index;
      s.music.playing = win.musicState.playing;
      s.music.progress = win.musicState.progress;
      s.music.volume = win.musicState.volume;
      s.music.track = track().id;
    }, 'music');
  }

  function toggle() {
    win.musicState.playing = !win.musicState.playing;
    const button = $('[data-music-toggle]', win.body);
    if (button) button.innerHTML = icon(win.musicState.playing ? 'pause' : 'play', 20);
    const visual = $('[data-music-visual]', win.body);
    if (visual) visual.classList.toggle('is-paused', !win.musicState.playing);
    persistMusic();
  }

  win.body.addEventListener('click', (event) => {
    if (event.target.closest('[data-music-toggle]')) { toggle(); return; }
    if (event.target.closest('[data-music-prev]')) {
      win.musicState.index = (win.musicState.index - 1 + MUSIC.length) % MUSIC.length;
      win.musicState.progress = 0;
      persistMusic();
      render();
      return;
    }
    if (event.target.closest('[data-music-next]')) {
      win.musicState.index = (win.musicState.index + 1) % MUSIC.length;
      win.musicState.progress = 0;
      persistMusic();
      render();
      return;
    }
    const trackButton = event.target.closest('[data-track]');
    if (trackButton) {
      win.musicState.index = Number(trackButton.dataset.track);
      win.musicState.progress = 0;
      persistMusic();
      render();
      return;
    }
    if (event.target.closest('[data-music-shuffle]')) {
      win.musicState.shuffle = !win.musicState.shuffle;
      const button = event.target.closest('[data-music-shuffle]');
      button?.classList.toggle('is-on', win.musicState.shuffle);
      button?.setAttribute('aria-pressed', String(win.musicState.shuffle));
      return;
    }
    if (event.target.closest('[data-music-repeat]')) {
      win.musicState.repeat = !win.musicState.repeat;
      const button = event.target.closest('[data-music-repeat]');
      button?.classList.toggle('is-on', win.musicState.repeat);
      button?.setAttribute('aria-pressed', String(win.musicState.repeat));
    }
  });

  win.body.addEventListener('input', (event) => {
    if (event.target.matches('[data-music-progress]')) {
      win.musicState.progress = Number(event.target.value) / 1000;
      updateProgressUI();
    } else if (event.target.matches('[data-music-volume]')) {
      win.musicState.volume = Number(event.target.value) / 100;
      persistMusic();
    }
  });

  win.el.addEventListener('keydown', (event) => {
    if (event.target.matches('input, textarea')) return;
    if (event.code === 'Space' && !event.target.closest('button')) { event.preventDefault(); toggle(); }
    if (event.key === 'ArrowRight' && event.altKey) { event.preventDefault(); win.musicState.index = (win.musicState.index + 1) % MUSIC.length; win.musicState.progress = 0; persistMusic(); render(); }
    if (event.key === 'ArrowLeft' && event.altKey) { event.preventDefault(); win.musicState.index = (win.musicState.index - 1 + MUSIC.length) % MUSIC.length; win.musicState.progress = 0; persistMusic(); render(); }
  });

  win.cleanup = () => {
    window.cancelAnimationFrame(raf);
    persistMusic();
  };

  render();
  return { html: '' };
}
