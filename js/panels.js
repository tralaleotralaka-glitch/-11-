// System surfaces: notification shade, settings, focus mode, onboarding and the
// app-launch animation.

import {
  ACCENTS, APP_MAP, NOTIFICATIONS, TOGGLES, WALLPAPERS, WEATHER
} from './data.js';
import { icon } from './icons.js';
import {
  $, $$, escapeHtml, formatDateLong, formatSeconds, formatTime, openLayer, setRangeFill, toast
} from './ui.js';

let ctx;
let shadeLayer = null;
let settingsLayer = null;
let focusLayer = null;
let introLayer = null;
let launchLayer = null;
let focusTimer = 0;
let focusPreset = 25;
let resetArmed = false;

/* -------------------------------------------------------------------------
   Notification shade
   ------------------------------------------------------------------------- */

function notifications() {
  return NOTIFICATIONS.filter((n) => !ctx.state.dismissedNotifications.includes(n.id));
}

function shadeMarkup() {
  const list = notifications();
  return `
      <div class="shade-head">
        <div>
          <div class="shade-time" data-shade-time>${formatTime()}</div>
          <div class="shade-date">${formatDateLong(new Date())} · ${WEATHER.city}</div>
        </div>
        <div class="shade-actions">
          <button class="icon-btn" type="button" data-shade-settings aria-label="Настройки">${icon('settings', 16)}</button>
          <button class="close-btn" type="button" data-dismiss aria-label="Закрыть шторку">${icon('chevronUp', 15)}</button>
        </div>
      </div>

      <div class="brightness">
        ${icon('sun', 15)}
        <input type="range" min="35" max="100" value="${ctx.getBrightness()}" data-brightness aria-label="Яркость">
      </div>

      <div class="toggle-grid">
        ${TOGGLES.map((toggle) => `
          <button class="toggle-tile ${ctx.state.toggles[toggle.id] ? 'is-on' : ''}" type="button"
                  data-shade-toggle="${toggle.id}" aria-pressed="${ctx.state.toggles[toggle.id]}">
            ${icon(toggle.glyph, 16)}<span>${toggle.label}</span>
          </button>`).join('')}
      </div>

      <div class="shade-section-title">
        <span>Уведомления · ${list.length}</span>
        ${list.length ? '<button type="button" data-clear-notifications>Очистить</button>' : ''}
      </div>

      <div class="notif-list">
        ${list.length ? list.map((note) => {
          const app = APP_MAP[note.appId];
          return `
            <div class="notif" role="group">
              <span class="notif__icon" style="--tint-a:${app?.a || '#64748b'};--tint-b:${app?.b || '#334155'}">
                ${icon(app?.glyph || 'bell', 16)}
              </span>
              <div class="notif__body">
                <div class="notif__top">
                  <span class="notif__app">${escapeHtml(note.app)}</span>
                  <span class="notif__time">${note.minutes === 0 ? 'сейчас' : `${note.minutes} мин`}</span>
                </div>
                <div class="notif__title">${escapeHtml(note.title)}</div>
                <div class="notif__text">${escapeHtml(note.text)}</div>
              </div>
              <button class="notif__dismiss" type="button" data-dismiss-notification="${note.id}" aria-label="Убрать уведомление">
                ${icon('close', 9)}
              </button>
            </div>`;
        }).join('') : `<div class="shade-empty">${icon('bell', 24)}<div>Тишина. Ни одного уведомления.</div></div>`}
      </div>

      <div class="shade-foot">
        <button type="button" data-shade-focus>${icon('leaf', 14)} Фокус</button>
        <button type="button" data-shade-settings>${icon('sparkles', 14)} Все настройки</button>
      </div>`;
}

function openShade() {
  if (shadeLayer?.isOpen()) { shadeLayer.close(); shadeLayer = null; return; }
  shadeLayer = openLayer({
    variant: 'shade',
    className: 'shade-layer',
    panelClass: 'shade-panel',
    html: shadeMarkup(),
    onClose: () => { shadeLayer = null; },
    onMount: (api) => {
      const slider = api.panel.querySelector('[data-brightness]');
      if (slider) {
        setRangeFill(slider);
        slider.addEventListener('input', () => {
          setRangeFill(slider);
          ctx.setBrightness(Number(slider.value));
        });
      }

      api.panel.addEventListener('click', (event) => {
        const toggle = event.target.closest('[data-shade-toggle]');
        if (toggle) {
          ctx.toggle(toggle.dataset.shadeToggle);
          toggle.classList.toggle('is-on', ctx.state.toggles[toggle.dataset.shadeToggle]);
          toggle.setAttribute('aria-pressed', String(ctx.state.toggles[toggle.dataset.shadeToggle]));
          return;
        }

        if (event.target.closest('[data-dismiss-notification]')) {
          const id = event.target.closest('[data-dismiss-notification]').dataset.dismissNotification;
          ctx.state.dismissedNotifications.push(id);
          ctx.save();
          api.close({ silent: true });
          shadeLayer = null;
          window.setTimeout(() => openShade(), 60);
          return;
        }

        if (event.target.closest('[data-clear-notifications]')) {
          ctx.state.dismissedNotifications = NOTIFICATIONS.map((n) => n.id);
          ctx.save();
          api.close({ silent: true });
          shadeLayer = null;
          window.setTimeout(() => openShade(), 60);
          toast({ title: 'Уведомления очищены', glyph: 'check', accent: true });
          return;
        }

        if (event.target.closest('[data-shade-settings]')) {
          api.close({ silent: true });
          shadeLayer = null;
          openSettings();
          return;
        }

        if (event.target.closest('[data-shade-focus]')) {
          api.close({ silent: true });
          shadeLayer = null;
          openFocus();
        }
      });
    }
  });
}

/* -------------------------------------------------------------------------
   Settings
   ------------------------------------------------------------------------- */

function seg(key, options, current) {
  return `
    <div class="seg" role="group">
      ${options.map((option) => `
        <button type="button" class="${option.value === current ? 'is-active' : ''}"
                data-seg="${key}" data-value="${option.value}">${option.label}</button>`).join('')}
    </div>`;
}

function switchRow(key, on, title, sub) {
  return `
    <div class="srow">
      <div class="srow__label">
        <div class="srow__title">${title}</div>
        ${sub ? `<div class="srow__sub">${sub}</div>` : ''}
      </div>
      <button class="switch ${on ? 'is-on' : ''}" type="button" role="switch" aria-checked="${on}"
              data-switch="${key}" aria-label="${title}"></button>
    </div>`;
}

function settingsMarkup() {
  const s = ctx.state.settings;
  return `
      <div class="sheet-grabber"></div>
      <div class="panel-head">
        <div>
          <h2>Настройки Ауры</h2>
          <p>Применяется сразу · только на этом устройстве</p>
        </div>
        <button class="close-btn" type="button" data-dismiss aria-label="Закрыть настройки">${icon('close', 15)}</button>
      </div>
      <div class="panel-scroll settings-scroll">

        <div class="sgroup">
          <div class="sgroup__title">Оформление</div>
          <div class="scard">
            <div class="srow">
              <div class="srow__label"><div class="srow__title">Тема</div></div>
              ${seg('theme', [{ value: 'dark', label: 'Тёмная' }, { value: 'light', label: 'Светлая' }], s.theme)}
            </div>
            <div class="srow srow--stack">
              <div class="srow__label">
                <div class="srow__title">Акцент</div>
                <div class="srow__sub">Подсветка, виджеты и кнопки</div>
              </div>
              <div class="swatches">
                ${ACCENTS.map((accent) => `
                  <button class="swatch ${accent.id === s.accent ? 'is-active' : ''}" type="button"
                          data-accent="${accent.id}" title="${accent.label}" aria-label="${accent.label}"
                          style="background:linear-gradient(145deg,${accent.a},${accent.b})"></button>`).join('')}
              </div>
            </div>
            <div class="srow">
              <div class="srow__label">
                <div class="srow__title">Форма иконок</div>
                <div class="srow__sub">Как выглядит сетка приложений</div>
              </div>
              ${seg('shape', [
                { value: 'squircle', label: 'Сквиркл' },
                { value: 'rounded', label: 'Классика' },
                { value: 'circle', label: 'Круг' }
              ], s.shape)}
            </div>
            <div class="srow">
              <div class="srow__label">
                <div class="srow__title">Плотность</div>
                <div class="srow__sub">Сколько приложений на экране</div>
              </div>
              ${seg('density', [
                { value: 'cozy', label: '4×5' },
                { value: 'compact', label: '5×6' }
              ], s.density)}
            </div>
            ${switchRow('labels', s.labels, 'Подписи приложений', 'Показывать названия под иконками')}
            ${switchRow('blur', s.blur, 'Размытие стекла', 'Эффект матового стекла в виджетах')}
            ${switchRow('motion', s.motion, 'Анимации', 'Плавные переходы и пружины')}
          </div>
        </div>

        <div class="sgroup" data-section="style">
          <div class="sgroup__title">Обои</div>
          <div class="scard">
            <div class="srow srow--stack">
              <div class="srow__label">
                <div class="srow__title">Обои экрана</div>
                <div class="srow__sub">${WALLPAPERS.find((w) => w.id === s.wallpaper)?.label || ''} · подстраиваются под акцент</div>
              </div>
              <div class="wall-grid">
                ${WALLPAPERS.map((wall) => `
                  <button class="wall-thumb ${wall.id === s.wallpaper ? 'is-active' : ''}" type="button"
                          data-wall="${wall.id}" title="${wall.label}" aria-label="${wall.label}"></button>`).join('')}
              </div>
            </div>
            <div class="srow srow--stack">
              <div class="srow__label">
                <div class="srow__title">Размытие обоев</div>
                <div class="srow__sub">Мягкий фон для виджетов и иконок</div>
              </div>
              <input type="range" min="0" max="20" step="1" value="${s.wallBlur}" data-slider="wallBlur" aria-label="Размытие обоев">
            </div>
            <div class="srow srow--stack">
              <div class="srow__label">
                <div class="srow__title">Затемнение</div>
                <div class="srow__sub">Контраст текста поверх обоев</div>
              </div>
              <input type="range" min="0" max="45" step="1" value="${s.wallDim}" data-slider="wallDim" aria-label="Затемнение обоев">
            </div>
          </div>
        </div>

        <div class="sgroup">
          <div class="sgroup__title">Умные функции</div>
          <div class="scard">
            ${switchRow('smart', s.smart, 'Умная строка', 'Подсказка о следующей встрече на главном экране')}
            <div class="srow">
              <div class="srow__label">
                <div class="srow__title">Режим фокуса</div>
                <div class="srow__sub">Скрыть отвлекающие приложения и уведомления</div>
              </div>
              <button class="pill-btn" type="button" data-action="focus-open">${icon('leaf', 14)} Настроить</button>
            </div>
            <div class="srow">
              <div class="srow__label">
                <div class="srow__title">Экранное время</div>
                <div class="srow__sub">Считается локально · 2 ч 14 мин сегодня</div>
              </div>
              <span class="srow__value">демо</span>
            </div>
          </div>
        </div>

        <div class="sgroup">
          <div class="sgroup__title">Приватность</div>
          <div class="scard">
            <div class="srow">
              <div class="srow__label">
                <div class="srow__title">Локальная обработка <span class="srow__badge">вкл</span></div>
                <div class="srow__sub">Поиск и виджеты работают без сети</div>
              </div>
              <span class="close-btn" aria-hidden="true" style="background:transparent;border:0;color:var(--accent)">${icon('shield', 18)}</span>
            </div>
            <div class="srow">
              <div class="srow__label">
                <div class="srow__title">Без рекламы и трекеров <span class="srow__badge">всегда</span></div>
                <div class="srow__sub">Аура не собирает телеметрию и не показывает баннеры</div>
              </div>
              <span class="switch is-on" aria-hidden="true" style="pointer-events:none"></span>
            </div>
          </div>
          <div class="settings-actions" style="margin-top:8px">
            <button type="button" data-action="export">${icon('download', 14)} Экспорт настроек</button>
            <button type="button" data-action="reset" data-reset>${icon('trash', 14)} <span>Сбросить</span></button>
          </div>
        </div>

        <div class="about-card">
          <h3>Аура 1.0 · концепт</h3>
          <p>Домашний экран, который уважает внимание: умные подсказки вместо бесконечной ленты, живые виджеты вместо рекламных блоков и полный контроль над оформлением.</p>
          <span class="ver">Сделано независимо · не связано с Microsoft</span>
        </div>
      </div>`;
}

function openSettings(section = '') {
  if (settingsLayer?.isOpen()) {
    settingsLayer.close({ silent: true });
    settingsLayer = null;
  }

  settingsLayer = openLayer({
    variant: 'sheet',
    className: 'settings-layer',
    panelClass: 'settings-panel',
    html: settingsMarkup(),
    onClose: () => { settingsLayer = null; },
    onMount: (api) => {
      const panel = api.panel;
      const scroller = panel.querySelector('.settings-scroll');

      const bindSliders = () => {
        $$('input[type="range"]', panel).forEach((input) => {
          setRangeFill(input);
          input.oninput = () => {
            setRangeFill(input);
            ctx.updateSettings({ [input.dataset.slider]: Number(input.value) });
          };
        });
      };
      bindSliders();

      const repaint = () => {
        const top = scroller.scrollTop;
        const holder = document.createElement('div');
        holder.innerHTML = settingsMarkup();
        const fresh = holder.querySelector('.settings-scroll');
        if (fresh) scroller.innerHTML = fresh.innerHTML;
        scroller.scrollTop = top;
        bindSliders();
      };

      if (section === 'style') {
        window.setTimeout(() => {
          panel.querySelector('[data-section="style"]')?.scrollIntoView({ block: 'start' });
        }, 460);
      }

      panel.addEventListener('click', (event) => {
        const segBtn = event.target.closest('[data-seg]');
        if (segBtn) {
          ctx.updateSettings({ [segBtn.dataset.seg]: segBtn.dataset.value });
          repaint();
          return;
        }

        const swatch = event.target.closest('.swatch[data-accent]');
        if (swatch) {
          ctx.updateSettings({ accent: swatch.dataset.accent });
          repaint();
          return;
        }

        const wall = event.target.closest('.wall-thumb[data-wall]');
        if (wall) {
          ctx.updateSettings({ wallpaper: wall.dataset.wall });
          repaint();
          return;
        }

        const toggle = event.target.closest('.switch[data-switch]');
        if (toggle) {
          const key = toggle.dataset.switch;
          ctx.updateSettings({ [key]: !ctx.state.settings[key] });
          repaint();
          return;
        }

        if (event.target.closest('[data-action="focus-open"]')) {
          api.close({ silent: true });
          settingsLayer = null;
          openFocus();
          return;
        }

        if (event.target.closest('[data-action="export"]')) {
          try {
            const blob = new Blob([JSON.stringify(ctx.state, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'aura-settings.json';
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 2000);
            toast({ title: 'Настройки экспортированы', sub: 'aura-settings.json', glyph: 'download', accent: true });
          } catch {
            toast({ title: 'Не удалось выгрузить файл', glyph: 'close' });
          }
          return;
        }

        const resetBtn = event.target.closest('[data-action="reset"]');
        if (resetBtn) {
          if (!resetArmed) {
            resetArmed = true;
            resetBtn.querySelector('span').textContent = 'Точно?';
            resetBtn.classList.add('is-armed');
            window.setTimeout(() => {
              resetArmed = false;
              const label = resetBtn.querySelector('span');
              if (label) label.textContent = 'Сбросить';
              resetBtn.classList.remove('is-armed');
            }, 3200);
          } else {
            resetArmed = false;
            api.close({ silent: true });
            settingsLayer = null;
            ctx.reset();
          }
        }
      });
    }
  });
}

/* -------------------------------------------------------------------------
   Focus mode
   ------------------------------------------------------------------------- */

function focusMarkup(active) {
  const remaining = ctx.focusRemainingSeconds();
  const setupSeconds = focusPreset * 60;
  const total = active ? Math.max(remaining, ctx.state.focus?.minutes * 60 || focusPreset * 60) : setupSeconds;
  const ratio = active ? Math.min(remaining / total, 1) : 1;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const label = active ? 'осталось' : 'выбрано';

  return `
      <div class="focus-inner">
        <div style="width:100%;display:flex;justify-content:space-between;align-items:center">
          <span class="focus-badge">${icon('leaf', 13)} ${active ? 'Фокус идёт' : 'Режим фокуса'}</span>
          <button class="close-btn" type="button" data-dismiss aria-label="Закрыть">${icon('close', 15)}</button>
        </div>

        <h2>${active ? 'Тишина включена' : 'Время для важного'}</h2>
        <p>${active
          ? 'Отвлекающие приложения приглушены, уведомления ждут. Вернётесь к ним после.'
          : 'Уведомления замолчат, отвлекающие приложения спрячутся. Всё считается только на этом устройстве.'}</p>

        <div class="focus-ring">
          <svg viewBox="0 0 176 176" aria-hidden="true">
            <circle cx="88" cy="88" r="${radius}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="3"/>
            <circle cx="88" cy="88" r="${radius}" fill="none" stroke="var(--accent)" stroke-width="3"
              stroke-linecap="round" stroke-dasharray="${circumference.toFixed(1)}"
              stroke-dashoffset="${(circumference * (1 - ratio)).toFixed(1)}"/>
          </svg>
          <div class="focus-ring__center">
            <span class="focus-ring__time" data-focus-time>${formatSeconds(active ? remaining : setupSeconds)}</span>
            <span class="focus-ring__label">${label}</span>
          </div>
        </div>

        ${active ? `
          <div class="focus-hint">Начато в ${ctx.state.focus ? formatTime(new Date(ctx.state.focus.startedAt)) : '—'} · <b>${ctx.state.focus?.minutes || 25} минут</b></div>
          <button class="focus-primary" type="button" data-action="focus-extend">Продолжить ещё 10 минут</button>
          <button class="focus-secondary" type="button" data-action="focus-stop">Завершить фокус</button>
        ` : `
          <div class="focus-presets">
            ${[25, 45, 90].map((minutes) => `
              <button type="button" data-preset="${minutes}" class="${focusPreset === minutes ? 'is-active' : ''}">${minutes} мин</button>`).join('')}
            <button type="button" data-preset="480" class="${focusPreset === 480 ? 'is-active' : ''}">До утра</button>
          </div>
          <button class="focus-primary" type="button" data-action="focus-start">Начать фокус</button>
          <div class="focus-hint">Фокус можно прервать в любой момент. <b>Аура не отправляет уведомления</b> — они просто ждут.</div>
        `}
      </div>`;
}

function paintFocus(api) {
  api.panel.innerHTML = focusMarkup(ctx.focusActive());
}

function openFocus() {
  if (focusLayer?.isOpen()) { focusLayer.close(); focusLayer = null; return; }
  clearInterval(focusTimer);
  focusLayer = openLayer({
    variant: 'modal',
    className: 'focus-layer',
    html: focusMarkup(ctx.focusActive()),
    onClose: () => {
      clearInterval(focusTimer);
      focusTimer = 0;
      focusLayer = null;
    },
    onMount: (api) => {
      api.el.addEventListener('click', (event) => {
        const preset = event.target.closest('[data-preset]');
        if (preset) {
          focusPreset = Number(preset.dataset.preset);
          paintFocus(api);
          return;
        }

        if (event.target.closest('[data-action="focus-start"]')) {
          ctx.startFocus(focusPreset);
          api.close({ silent: true });
          focusLayer = null;
          toast({
            title: focusPreset === 480 ? 'Фокус до утра' : `Фокус на ${focusPreset} минут`,
            sub: 'Уведомления ждут, отвлекающие приложения скрыты',
            glyph: 'leaf',
            accent: true
          });
          return;
        }

        if (event.target.closest('[data-action="focus-extend"]')) {
          ctx.extendFocus(10);
          paintFocus(api);
          return;
        }

        if (event.target.closest('[data-action="focus-stop"]')) {
          ctx.endFocus();
          api.close({ silent: true });
          focusLayer = null;
          toast({ title: 'Фокус завершён', sub: 'Хорошая работа. Сделайте паузу.', glyph: 'check' });
        }
      });

      const tick = () => {
        if (!api.isOpen()) return;
        const time = api.el.querySelector('[data-focus-time]');
        if (!time) return;
        if (ctx.focusActive()) {
          time.textContent = formatSeconds(ctx.focusRemainingSeconds());
        } else if (api.el.querySelector('[data-action="focus-stop"]')) {
          paintFocus(api);
        }
      };
      focusTimer = window.setInterval(tick, 1000);
    }
  });
}

/* -------------------------------------------------------------------------
   Onboarding
   ------------------------------------------------------------------------- */

function openIntro() {
  if (introLayer?.isOpen()) return;
  introLayer = openLayer({
    variant: 'modal',
    className: 'onboarding',
    html: `
        <div class="onb-inner">
          <div class="onb-mark">${icon('sparkles', 26)}</div>
          <span class="onb-kicker">Аура · концепт домашнего экрана</span>
          <h2>Экран, который<br>не отвлекает</h2>
          <p>Мы пересобрали домашний экран с нуля: меньше шума, больше смысла. Всё работает офлайн и не собирает данные.</p>
          <div class="onb-list">
            <div class="onb-item">${icon('sparkles', 16)}<span><b>Умная строка</b> подсказывает следующую встречу, а не рекламу.</span></div>
            <div class="onb-item">${icon('leaf', 16)}<span><b>Фокус</b> прячет отвлекающие приложения по вашей команде.</span></div>
            <div class="onb-item">${icon('shield', 16)}<span><b>Приватность</b> по умолчанию: никаких трекеров и телеметрии.</span></div>
          </div>
          <div class="onb-actions">
            <button class="onb-primary" type="button" data-intro-start>Попробовать</button>
            <button class="onb-skip" type="button" data-intro-skip>Сначала посмотреть</button>
          </div>
        </div>`,
    onClose: () => {
      if (!ctx.state.introSeen) {
        ctx.state.introSeen = true;
        ctx.save();
      }
      introLayer = null;
    },
    onMount: (api) => {
      api.el.addEventListener('click', (event) => {
        if (event.target.closest('[data-intro-start], [data-intro-skip]')) api.close();
      });
    }
  });
}

/* -------------------------------------------------------------------------
   App launch animation
   ------------------------------------------------------------------------- */

export function launchApp(app) {
  if (launchLayer?.isOpen()) launchLayer.close({ silent: true });
  launchLayer = openLayer({
    variant: 'full',
    className: 'launch-layer',
    scrim: false,
    html: `
        <div class="launch-inner">
          <div class="launch-icon">${icon(app.glyph, 44)}</div>
          <div class="launch-name">${escapeHtml(app.name)}</div>
          <div class="launch-note">Демо-запуск · на устройстве откроется приложение</div>
          <div class="launch-loader"><i></i></div>
        </div>`,
    onClose: () => { launchLayer = null; },
    onMount: (api) => {
      api.panel.style.setProperty('--tint-a', app.a);
      api.panel.style.setProperty('--tint-b', app.b);
    },
    dismissible: true
  });

  const current = launchLayer;
  window.setTimeout(() => {
    if (current?.isOpen()) current.close({ silent: true });
  }, 820);
}

/* -------------------------------------------------------------------------
   Init
   ------------------------------------------------------------------------- */

export function initPanels(context) {
  ctx = context;

  return {
    openShade,
    openSettings,
    openFocus,
    openIntro,
    launchApp,
    closeShade: () => { shadeLayer?.close(); shadeLayer = null; },
    updateShadeTime: () => {
      const node = document.querySelector('[data-shade-time]');
      if (node) node.textContent = formatTime();
    }
  };
}
