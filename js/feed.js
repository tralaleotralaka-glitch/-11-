// "Лента дня": weather, timeline, digital wellbeing, tasks and reading list.

import {
  EVENTS, FORECAST, HOURLY_TEMPS, NEWS, QUOTE, SCREEN_TIME, WEATHER, APP_MAP
} from './data.js';
import { icon } from './icons.js';
import { $, formatDateLong, formatTime, humanDelta, minutesFromNow, toast } from './ui.js';

let ctx;
let updatedLabel = '5 минут назад';
let tempShift = 0;

const hourFormatter = (offset) => {
  const date = new Date(Date.now() + offset * 3600 * 1000);
  return `${String(date.getHours()).padStart(2, '0')}:00`;
};

function weatherCard() {
  const temp = WEATHER.temp + tempShift;
  const feels = WEATHER.feels + tempShift;
  return `
    <section class="feed-card glass">
      <div class="feed-label">
        <span>Погода · ${WEATHER.city}</span>
        <span>${updatedLabel}</span>
      </div>
      <div class="weather-now">
        <div>
          <div class="weather-now__temp">${temp > 0 ? '+' : ''}${temp}<sup>°</sup></div>
          <div class="weather-now__meta">
            ${WEATHER.condition} · ощущается как ${feels}°<br>
            <b>${WEATHER.high > 0 ? '+' : ''}${WEATHER.high}°</b> днём · ${WEATHER.low}° ночью · ветер ${WEATHER.wind} м/с
          </div>
        </div>
        <div class="weather-now__art">${icon('weather', 32)}</div>
      </div>
      <div class="hourly">
        ${HOURLY_TEMPS.map((value, index) => `
          <div class="hourly__item ${index === 0 ? 'is-now' : ''}">
            <span>${index === 0 ? 'сейчас' : hourFormatter(index + 1)}</span>
            ${icon(index > 4 ? 'cloud' : 'weather', 15)}
            <b>${value + tempShift}°</b>
          </div>`).join('')}
      </div>
      <div class="forecast">
        ${FORECAST.map((day) => `
          <div class="forecast__day">
            <span>${day.day}</span>
            ${icon(day.glyph, 15)}
            <b>${day.hi > 0 ? '+' : ''}${day.hi}°</b>
            <i>${day.lo}°</i>
          </div>`).join('')}
      </div>
    </section>`;
}

function timelineCard() {
  const now = new Date();
  return `
    <section class="feed-card glass">
      <div class="feed-label">
        <span>Сегодня</span>
        <span>${EVENTS.length} события</span>
      </div>
      <div class="timeline">
        ${EVENTS.map((event) => {
          const delta = minutesFromNow(event.time, now);
          const past = delta < -20;
          return `
            <div class="timeline__item ${event.soft ? 'is-soft' : ''}" style="${past ? 'opacity:.42' : ''}">
              <div class="timeline__time">${event.time}</div>
              <div class="timeline__rail"><span class="timeline__dot"></span></div>
              <div class="timeline__body">
                <div class="timeline__title">${event.title}</div>
                <div class="timeline__sub">${event.sub}${delta > 0 && delta < 180 ? ` · через ${humanDelta(delta)}` : ''}</div>
              </div>
            </div>`;
        }).join('')}
      </div>
    </section>`;
}

function wellbeingCard() {
  const done = 134;
  const goal = SCREEN_TIME.limit;
  const ratio = Math.min(done / goal, 1);
  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  return `
    <section class="feed-card glass">
      <div class="feed-label">
        <span>Экранное время</span>
        <span>сегодня</span>
      </div>
      <div class="ring-row">
        <div class="ring">
          <svg viewBox="0 0 84 84" aria-hidden="true">
            <circle cx="42" cy="42" r="${radius}" fill="none" stroke="rgba(255,255,255,.13)" stroke-width="5"/>
            <circle cx="42" cy="42" r="${radius}" fill="none" stroke="var(--accent)" stroke-width="5"
              stroke-linecap="round" stroke-dasharray="${circumference.toFixed(1)}"
              stroke-dashoffset="${(circumference * (1 - ratio)).toFixed(1)}"/>
          </svg>
          <div class="ring__center"><b>${SCREEN_TIME.total}</b><span>из 3 часов</span></div>
        </div>
        <div class="bars">
          ${SCREEN_TIME.apps.map((app) => `
            <div class="bar">
              <span class="bar__name">${app.name}</span>
              <span class="bar__val">${app.value} мин</span>
              <span class="bar__track"><span class="bar__fill" style="width:${Math.round((app.value / app.max) * 100)}%"></span></span>
            </div>`).join('')}
        </div>
      </div>
      <div class="wellbeing-note">На <b>${SCREEN_TIME.delta}% меньше</b>, чем на прошлой неделе. Аура не считает ваши данные — только время.</div>
    </section>`;
}

function tasksCard() {
  const tasks = ctx.state.tasks;
  const left = tasks.filter((task) => !task.done).length;
  return `
    <section class="feed-card glass">
      <div class="feed-label">
        <span>Задачи</span>
        <span>${left} осталось</span>
      </div>
      <div class="tasks">
        ${tasks.map((task) => `
          <button class="task ${task.done ? 'is-done' : ''}" type="button" data-task="${task.id}">
            <span class="task__check">${icon('check', 11)}</span>
            <span class="task__text">${task.text}</span>
            <span class="task__tag">${task.tag}</span>
          </button>`).join('')}
      </div>
    </section>`;
}

function newsCard() {
  return `
    <section class="feed-card glass">
      <div class="feed-label">
        <span>Читать · подборка</span>
        <span>демо-лента</span>
      </div>
      <div class="news">
        ${NEWS.map((item) => `
          <button class="news-card" type="button" data-news="${item.id}" style="--tint-a:${item.a};--tint-b:${item.b}">
            <span class="news-card__art">${icon(item.glyph, 22)}</span>
            <span>
              <span class="news-card__tag">${item.tag}</span>
              <span class="news-card__title">${item.title}</span>
              <span class="news-card__meta">${item.meta}</span>
            </span>
          </button>`).join('')}
      </div>
    </section>`;
}

export function renderFeed() {
  const host = $('#feedScroll');
  if (!host) return;
  const scrollTop = host.scrollTop;
  host.innerHTML = `
    <header class="feed-head">
      <div>
        <h2>Лента дня</h2>
        <p>${formatDateLong(new Date())} · ${formatTime(new Date())}</p>
      </div>
      <div class="feed-head__actions">
        <button class="icon-btn" type="button" data-feed-home aria-label="Вернуться на главный экран">${icon('chevronLeft', 16)}</button>
        <button class="icon-btn" type="button" data-feed-refresh aria-label="Обновить ленту">${icon('refresh', 16)}</button>
      </div>
    </header>
    ${weatherCard()}
    ${timelineCard()}
    ${wellbeingCard()}
    ${tasksCard()}
    ${newsCard()}
    <section class="quote-card">
      <p>«${QUOTE.text}»</p>
      <span>${QUOTE.author}</span>
    </section>
    <div class="feed-foot">Демо-данные · Аура не отправляет их никуда</div>
  `;
  host.scrollTop = scrollTop;
}

function rerenderPreservingScroll() {
  const host = $('#feedScroll');
  if (!host) return;
  const top = host.scrollTop;
  renderFeed();
  host.scrollTop = top;
}

function refresh(button) {
  if (button.classList.contains('is-spinning')) return;
  button.classList.add('is-spinning');
  window.setTimeout(() => {
    button.classList.remove('is-spinning');
    tempShift = Math.round(Math.random() * 2) - 1;
    updatedLabel = 'только что';
    rerenderPreservingScroll();
    toast({ title: 'Лента обновлена', sub: 'Погода и события — в реальном времени', glyph: 'refresh', accent: true });
  }, 900);
}

export function initFeed(context) {
  ctx = context;
  renderFeed();

  const host = $('#feedScroll');
  host.addEventListener('click', (event) => {
    if (event.target.closest('[data-feed-home]')) { ctx.setPage(0); return; }

    const refreshBtn = event.target.closest('[data-feed-refresh]');
    if (refreshBtn) { refresh(refreshBtn); return; }

    const task = event.target.closest('[data-task]');
    if (task) {
      const item = ctx.state.tasks.find((t) => t.id === task.dataset.task);
      if (item) {
        item.done = !item.done;
        ctx.save();
        rerenderPreservingScroll();
        if (item.done) {
          const left = ctx.state.tasks.filter((t) => !t.done).length;
          toast({
            title: 'Готово',
            sub: left ? `Осталось ${left} — вы справитесь` : 'Все задачи на сегодня закрыты',
            glyph: 'check',
            accent: true
          });
        }
      }
      return;
    }

    const news = event.target.closest('[data-news]');
    if (news) {
      toast({ title: 'Статья открыта', sub: 'Демо-режим: контент не загружается', glyph: 'eye' });
      return;
    }

    if (event.target.closest('.weather-now__art') || event.target.closest('.weather-now__temp')) {
      ctx.openApp(APP_MAP.weather);
    }
  });

  return { renderFeed };
}
