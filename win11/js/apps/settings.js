import { ACCENTS, APPS, WALLPAPERS } from '../data.js';
import { icon } from '../icons.js';
import {
  state, setSetting, update, reset as resetStore, startFocus, endFocus, focusRemaining
} from '../store.js';
import { $, escapeHtml, toast } from '../ui.js';
import { openWindow } from '../windows.js';

const SECTIONS = [
  ['personal', 'Персонализация', 'palette'],
  ['system', 'Система', 'sliders'],
  ['apps', 'Приложения', 'apps'],
  ['privacy', 'Конфиденциальность', 'shield'],
  ['about', 'О программе', 'info']
];

export function renderSettings(win) {
  win.settingsSection = 'personal';

  function shell() {
    const section = win.settingsSection;
    return `
      <div class="settings">
        <aside class="settings__nav">
          <div class="settings__user">
            <div class="settings__avatar">А</div>
            <b>Алекс</b><span>Локальный профиль</span>
          </div>
          <nav>
            ${SECTIONS.map(([id, label, iconName]) => `
              <button class="settings__navitem${section === id ? ' is-active' : ''}" type="button" data-settings-section="${id}">
                <span class="settings__navicon">${icon(iconName, 15)}</span>${label}
              </button>
            `).join('')}
          </nav>
          <div class="settings__navfoot">${icon('lock', 11)} Всё хранится на устройстве</div>
        </aside>
        <section class="settings__main">
          <div class="settings__head">
            <div>
              <span class="settings__eyebrow">Система · Win11 Launcher</span>
              <h2>${SECTIONS.find(([id]) => id === section)?.[1] || 'Параметры'}</h2>
            </div>
            <button class="settings__close" type="button" data-settings-close aria-label="Закрыть параметры">${icon('close', 15)}</button>
          </div>
          <div class="settings__scroll">${sectionMarkup(section)}</div>
        </section>
      </div>
    `;
  }

  function sectionMarkup(section) {
    if (section === 'system') return systemMarkup();
    if (section === 'apps') return appsMarkup();
    if (section === 'privacy') return privacyMarkup();
    if (section === 'about') return aboutMarkup();
    return personalMarkup();
  }

  function personalMarkup() {
    const wall = WALLPAPERS.find((item) => item.id === state.wallpaper) || WALLPAPERS[0];
    return `
      <div class="set-preview">
        <div class="set-preview__screen set-preview__screen--${wall.id}">
          <span class="set-preview__orb"></span>
          <span class="set-preview__taskbar"><i></i><i></i><i></i><i></i></span>
          <span class="set-preview__start"></span>
        </div>
        <div class="set-preview__meta">
          <b>${wall.name}</b><span>${state.theme === 'dark' ? 'Тёмная' : 'Светлая'} тема · акцент ${ACCENTS.find((a) => a.id === state.accent)?.name || ''}</span>
        </div>
      </div>

      <div class="set-card">
        <div class="set-card__head"><span>${icon('sun', 15)}</span><div><b>Цвет темы</b><span>Системные поверхности и контраст</span></div></div>
        <div class="set-choice-row">
          <button class="theme-choice${state.theme === 'light' ? ' is-active' : ''}" type="button" data-theme="light">
            <span class="theme-choice__screen theme-choice__screen--light"><i></i><i></i></span>
            <span>${icon('sun', 12)} Светлая</span>
          </button>
          <button class="theme-choice${state.theme === 'dark' ? ' is-active' : ''}" type="button" data-theme="dark">
            <span class="theme-choice__screen theme-choice__screen--dark"><i></i><i></i></span>
            <span>${icon('moon', 12)} Тёмная</span>
          </button>
        </div>
      </div>

      <div class="set-card">
        <div class="set-card__head"><span>${icon('palette', 15)}</span><div><b>Цвет акцента</b><span>Подсветка, кнопки и фокус</span></div></div>
        <div class="accent-row">
          ${ACCENTS.map((accent) => `
            <button class="accent-dot${state.accent === accent.id ? ' is-active' : ''}" type="button" data-accent="${accent.id}" style="--acc:${accent.color}" title="${accent.name}" aria-label="Акцент ${accent.name}"><span></span></button>
          `).join('')}
        </div>
        <span class="set-note">Все оттенки проверены на контраст в обеих темах.</span>
      </div>

      <div class="set-card">
        <div class="set-card__head"><span>${icon('wall', 15)}</span><div><b>Обои рабочего стола</b><span>Локальные градиентные сцены</span></div></div>
        <div class="wall-row">
          ${WALLPAPERS.map((wallpaper) => `
            <button class="wall-thumb wall-thumb--${wallpaper.id}${state.wallpaper === wallpaper.id ? ' is-active' : ''}" type="button" data-wallpaper="${wallpaper.id}" title="${wallpaper.name}">
              <span>${wallpaper.name}</span>${state.wallpaper === wallpaper.id ? `<i>${icon('check', 9)}</i>` : ''}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="set-card">
        <div class="set-card__head"><span>${icon('taskbar', 15)}</span><div><b>Панель задач</b><span>Расположение и поведение</span></div></div>
        <div class="set-row">
          <div><b>Выравнивание</b><span>Где живут значки</span></div>
          <div class="segmented" role="group" aria-label="Выравнивание панели задач">
            <button type="button" data-align="left" class="${state.align === 'left' ? 'is-active' : ''}">Слева</button>
            <button type="button" data-align="center" class="${state.align === 'center' ? 'is-active' : ''}">По центру</button>
          </div>
        </div>
        ${switchRow('Прозрачность Mica', 'Мягкое размытие за панелями и меню', 'transparency', state.transparency, 'layers')}
        ${switchRow('Анимации', 'Плавные переходы и появление окон', 'animations', state.animations, 'sparkles')}
      </div>

      <div class="set-card set-card--actions">
        <button class="btn" type="button" data-reset-design>${icon('restore', 13)} Сбросить оформление</button>
        <span class="set-note">Тема, акцент, обои и выравнивание вернутся к исходным.</span>
      </div>
    `;
  }

  function systemMarkup() {
    const focus = state.focus ? focusRemaining() : '';
    return `
      <div class="set-card">
        <div class="set-card__head"><span>${icon('monitor', 15)}</span><div><b>Экран</b><span>Яркость и ночной режим</span></div></div>
        <label class="set-slider">
          <span>${icon('sun', 14)} Яркость</span>
          <input type="range" min="15" max="100" value="${state.brightness}" data-setting-brightness aria-label="Яркость">
          <b data-brightness-value>${state.brightness}%</b>
        </label>
        ${switchRow('Ночной свет', 'Тёплые оттенки после заката', 'toggles.night', state.toggles.night, 'moon')}
        <div class="set-row set-row--muted">
          <div><b>Разрешение</b><span>Подстраивается под окно</span></div>
          <span class="pill">${window.innerWidth} × ${window.innerHeight}</span>
        </div>
      </div>

      <div class="set-card">
        <div class="set-card__head"><span>${icon('volume', 15)}</span><div><b>Звук</b><span>Динамики и уведомления</span></div></div>
        <label class="set-slider">
          <span>${icon('volume', 14)} Громкость</span>
          <input type="range" min="0" max="100" value="${state.volume}" data-setting-volume aria-label="Громкость">
          <b data-volume-value>${state.volume}%</b>
        </label>
        <div class="set-row set-row--muted"><div><b>Устройство вывода</b><span>Динамики · встроенные</span></div><span class="pill">${icon('volume', 11)} стерео</span></div>
      </div>

      <div class="set-card">
        <div class="set-card__head"><span>${icon('focus', 15)}</span><div><b>Фокус</b><span>Тишина и таймер на панели задач</span></div></div>
        ${state.focus ? `
          <div class="focus-live">
            <span class="focus-live__ring">${icon('focus', 22)}</span>
            <div><b>${focus || 'Фокус завершён'}</b><span>Уведомления не отвлекают</span></div>
            <button class="btn btn--sm" type="button" data-focus-end>${icon('pause', 12)} Завершить</button>
          </div>
        ` : `
          <div class="focus-start">
            <button class="btn btn--primary btn--sm" type="button" data-focus-start="25">${icon('play', 12)} 25 минут</button>
            <button class="btn btn--sm" type="button" data-focus-start="50">50 минут</button>
            <button class="btn btn--sm" type="button" data-focus-start="15">15 минут</button>
          </div>
        `}
      </div>

      <div class="set-card">
        <div class="set-card__head"><span>${icon('battery', 15)}</span><div><b>Питание</b><span>Демонстрационные данные</span></div></div>
        <div class="set-row"><div><b>Батарея</b><span>Сбалансированный режим</span></div><span class="pill">86% · 6 ч 40 м</span></div>
        ${switchRow('Экономия энергии', 'Снижает анимации и яркость', 'toggles.saver', state.toggles.saver, 'leaf')}
      </div>

      <div class="set-card set-card--danger">
        <div class="set-card__head"><span>${icon('restore', 15)}</span><div><b>Сброс системы</b><span>Локальные настройки, заметки и события</span></div></div>
        <p>Вернёт лаунчер к состоянию первого запуска. Это действие нельзя отменить.</p>
        <button class="btn btn--danger" type="button" data-reset-all>${icon('trash', 13)} Сбросить все данные</button>
      </div>
    `;
  }

  function appsMarkup() {
    return `
      <div class="set-card">
        <div class="set-card__head"><span>${icon('apps', 15)}</span><div><b>Закреплено в меню «Пуск»</b><span>${state.pinned.length} из ${APPS.length}</span></div></div>
        <div class="apps-list">
          ${APPS.map((app) => {
            const pinned = state.pinned.includes(app.id);
            return `
              <div class="apps-row">
                <span class="apps-row__icon" style="--ta:${app.tint[0]};--tb:${app.tint[1]}">${icon(app.icon, 17)}</span>
                <span class="apps-row__text"><b>${escapeHtml(app.name)}</b><span>${escapeHtml(app.desc)}</span></span>
                <button class="switch${pinned ? ' is-on' : ''}" type="button" role="switch" aria-checked="${pinned}" data-pin="${app.id}" aria-label="Закрепить ${escapeHtml(app.name)}"><span></span></button>
              </div>
            `;
          }).join('')}
        </div>
        <span class="set-note">Изменения сразу видны в меню «Пуск».</span>
      </div>
      <div class="set-card">
        <div class="set-card__head"><span>${icon('lifebuoy', 15)}</span><div><b>Возможности лаунчера</b><span>Всё работает офлайн</span></div></div>
        <div class="feature-grid feature-grid--compact">
          <span>${icon('window', 14)} Окна и снэп</span>
          <span>${icon('search', 14)} Flow-команды</span>
          <span>${icon('terminal', 14)} Терминал</span>
          <span>${icon('note', 14)} Автосохранение</span>
          <span>${icon('keyboard', 14)} Горячие клавиши</span>
          <span>${icon('lock', 14)} Локальные данные</span>
        </div>
      </div>
    `;
  }

  function privacyMarkup() {
    return `
      <div class="privacy-hero">
        <span class="privacy-hero__icon">${icon('shield', 34)}</span>
        <div><b>Никуда не отправляется</b><span>Win11 Launcher — полностью локальный концепт. Настройки, заметки и события лежат в localStorage этого браузера. Нет сетевых запросов, аналитики и аккаунтов.</span></div>
      </div>
      <div class="set-card">
        <div class="set-card__head"><span>${icon('database', 15)}</span><div><b>Данные на устройстве</b><span>Ключ win11.launcher.v1</span></div></div>
        <div class="data-grid">
          <span><b>${state.notes.length}</b> заметок</span>
          <span><b>${state.events.length}</b> событий</span>
          <span><b>${state.tasks.length}</b> задач</span>
          <span><b>${state.notifications.length}</b> уведомлений</span>
        </div>
        <div class="set-card__actions">
          <button class="btn btn--sm" type="button" data-export>${icon('download', 12)} Экспорт JSON</button>
          <button class="btn btn--sm btn--danger" type="button" data-reset-all>${icon('trash', 12)} Удалить всё</button>
        </div>
        <span class="set-note">Экспорт скачивает только локальный файл — без интернета.</span>
      </div>
      <div class="set-card">
        <div class="set-card__head"><span>${icon('eyeOff', 15)}</span><div><b>Что не собирается</b><span>Коротко и по делу</span></div></div>
        <ul class="privacy-list">
          <li>${icon('check', 13)} Нет аналитики, трекеров и телеметрии</li>
          <li>${icon('check', 13)} Нет аккаунтов и синхронизации</li>
          <li>${icon('check', 13)} Нет внешних шрифтов и картинок</li>
          <li>${icon('check', 13)} Все данные можно стереть одной кнопкой</li>
        </ul>
      </div>
    `;
  }

  function aboutMarkup() {
    return `
      <div class="about-inline">
        <div class="about-inline__logo">${icon('grid', 30)}</div>
        <div><b>Win11 Launcher</b><span>Версия 1.0.0 · Fluent concept · 2026</span></div>
      </div>
      <div class="set-card">
        <div class="set-card__head"><span>${icon('sparkles', 15)}</span><div><b>Горячие клавиши</b><span>Работают из любой точки лаунчера</span></div></div>
        <div class="shortcut-list">
          ${[
            ['Win / Ctrl+Esc', 'Меню «Пуск»'],
            ['Win + D', 'Свернуть все окна'],
            ['Win + E', 'Проводник'],
            ['Win + L', 'Экран блокировки'],
            ['Alt + Tab', 'Переключение окон'],
            ['Win + Space', 'Flow'],
            ['Alt + F4', 'Закрыть активное окно'],
            ['Win + ← / →', 'Прикрепить окно']
          ].map(([keys, label]) => `<div class="shortcut-row"><span>${escapeHtml(label)}</span><kbd>${escapeHtml(keys)}</kbd></div>`).join('')}
        </div>
      </div>
      <div class="set-card">
        <div class="set-card__head"><span>${icon('shield', 15)}</span><div><b>Границы концепта</b><span>Честно о том, что это</span></div></div>
        <p class="about-text">Это не Windows и не эмулятор. Это самостоятельный интерфейс-лаунчер, вдохновлённый Fluent Design: окна, снэп, команды, приложения и настройки работают в браузере и офлайн. Демо-данные (погода, рынок, батарея) помечены как демонстрационные.</p>
        <div class="set-card__actions">
          <button class="btn btn--primary btn--sm" type="button" data-open-about-app>${icon('info', 12)} Подробнее</button>
          <button class="btn btn--sm" type="button" data-open-shortcuts>${icon('keyboard', 12)} Все сочетания</button>
        </div>
      </div>
    `;
  }

  function switchRow(title, subtitle, key, value, iconName) {
    return `
      <div class="set-row">
        <div class="set-row__label"><span class="set-row__icon">${icon(iconName, 13)}</span><span><b>${title}</b><span>${subtitle}</span></span></div>
        <button class="switch${value ? ' is-on' : ''}" type="button" role="switch" aria-checked="${value}" data-toggle-key="${key}" aria-label="${title}"><span></span></button>
      </div>
    `;
  }

  function render() {
    win.body.innerHTML = shell();
  }

  win.body.addEventListener('click', (event) => {
    const section = event.target.closest('[data-settings-section]');
    if (section) { win.settingsSection = section.dataset.settingsSection; render(); return; }
    if (event.target.closest('[data-settings-close]')) { win.close(); return; }
    const theme = event.target.closest('.theme-choice[data-theme]');
    if (theme) { setSetting('theme', theme.dataset.theme); render(); return; }
    const accent = event.target.closest('.accent-dot[data-accent]');
    if (accent) { setSetting('accent', accent.dataset.accent); render(); return; }
    const wallpaper = event.target.closest('.wall-thumb[data-wallpaper]');
    if (wallpaper) { setSetting('wallpaper', wallpaper.dataset.wallpaper); render(); return; }
    const align = event.target.closest('.segmented [data-align]');
    if (align) { setSetting('align', align.dataset.align); render(); return; }

    const toggle = event.target.closest('[data-toggle-key]');
    if (toggle) {
      const key = toggle.dataset.toggleKey;
      if (key.startsWith('toggles.')) {
        const name = key.split('.')[1];
        update((s) => { s.toggles[name] = !s.toggles[name]; }, 'toggles');
      } else {
        update((s) => { s[key] = !s[key]; }, `setting:${key}`);
      }
      render();
      return;
    }

    const pin = event.target.closest('[data-pin]');
    if (pin) {
      const id = pin.dataset.pin;
      update((s) => {
        if (s.pinned.includes(id)) s.pinned = s.pinned.filter((entry) => entry !== id);
        else s.pinned.push(id);
      }, 'pinned');
      render();
      return;
    }

    if (event.target.closest('[data-reset-design]')) {
      update((s) => {
        s.theme = 'dark';
        s.accent = 'blue';
        s.wallpaper = 'bloom';
        s.align = 'center';
        s.transparency = true;
        s.animations = true;
      }, 'design-reset');
      render();
      toast({ title: 'Оформление сброшено', body: 'Bloom · синий акцент', iconName: 'restore', tone: 'blue' });
      return;
    }

    if (event.target.closest('[data-focus-start]')) {
      const minutes = Number(event.target.closest('[data-focus-start]').dataset.focusStart);
      startFocus(minutes);
      render();
      toast({ title: `Фокус на ${minutes} мин`, body: 'Уведомления подождут', iconName: 'focus', tone: 'green' });
      return;
    }
    if (event.target.closest('[data-focus-end]')) { endFocus(); render(); return; }

    if (event.target.closest('[data-reset-all]')) {
      const button = event.target.closest('[data-reset-all]');
      if (button.dataset.confirm !== '1') {
        button.dataset.confirm = '1';
        button.textContent = 'Нажмите ещё раз, чтобы подтвердить';
        window.setTimeout(() => {
          if (button.isConnected) {
            button.dataset.confirm = '';
            button.innerHTML = `${icon('trash', 13)} Сбросить все данные`;
          }
        }, 4000);
        return;
      }
      resetStore();
      win.settingsSection = 'personal';
      render();
      toast({ title: 'Лаунчер сброшен', body: 'Как после первого запуска', iconName: 'restore', tone: 'amber' });
      return;
    }

    if (event.target.closest('[data-export]')) {
      try {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'win11-launcher-data.json';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast({ title: 'Экспорт готов', body: 'win11-launcher-data.json', iconName: 'download', tone: 'green' });
      } catch (error) {
        toast({ title: 'Не удалось экспортировать', iconName: 'alert', tone: 'rose' });
      }
      return;
    }

    if (event.target.closest('[data-open-about-app]')) { win.close(); openWindow('about'); return; }
    if (event.target.closest('[data-open-shortcuts]')) { win.settingsSection = 'about'; render(); return; }
  });

  win.body.addEventListener('input', (event) => {
    if (event.target.matches('[data-setting-brightness]')) {
      update((s) => { s.brightness = Number(event.target.value); }, 'brightness');
      const label = $('[data-brightness-value]', win.body);
      if (label) label.textContent = `${event.target.value}%`;
    } else if (event.target.matches('[data-setting-volume]')) {
      update((s) => { s.volume = Number(event.target.value); }, 'volume');
      const label = $('[data-volume-value]', win.body);
      if (label) label.textContent = `${event.target.value}%`;
    }
  });

  render();
  return { html: '' };
}
