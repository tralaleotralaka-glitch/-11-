// App drawer: categories, alphabetical grid, picker mode for the home screen.

import { APPS, APP_MAP, CATEGORIES } from './data.js';
import { icon } from './icons.js';
import { $, $$, h, openLayer, plural, toast } from './ui.js';
import { appTile } from './home.js';

let ctx;
let layer = null;
let filter = 'all';
let picker = false;

function isPicked(id) {
  return ctx.state.home.order.includes(id) || ctx.state.home.dock.includes(id);
}

function visibleApps() {
  return APPS
    .filter((app) => filter === 'all' || app.cat === filter)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

function gridMarkup() {
  return visibleApps().map((app, index) => {
    const picked = picker && isPicked(app.id);
    return `<div class="app-cell ${picked ? 'is-picked' : ''}" data-pick-wrap="${app.id}">
      ${appTile(app, { index })}
    </div>`;
  }).join('');
}

function panelMarkup() {
  return `
      <div class="drawer-top">
        <div>
          <h2>${picker ? 'Добавить на экран' : 'Все приложения'}</h2>
          <p>${picker ? 'Отметьте приложения для главного экрана' : `${APPS.length} ${plural(APPS.length, ['приложение', 'приложения', 'приложений'])} · по алфавиту`}</p>
        </div>
        <button class="close-btn" type="button" data-dismiss aria-label="Закрыть">${icon('close', 15)}</button>
      </div>
      <button class="drawer-search" type="button" data-drawer-search>
        ${icon('search', 16)}
        <span>Поиск приложений и действий</span>
        <kbd>/</kbd>
      </button>
      <div class="chips-row" role="tablist" aria-label="Категории">
        ${CATEGORIES.map((cat) => `
          <button class="filter-chip ${cat.id === filter ? 'is-active' : ''}" type="button"
                  data-filter="${cat.id}" role="tab" aria-selected="${cat.id === filter}">${cat.label}</button>`).join('')}
      </div>
      <div class="panel-scroll panel-scroll--drawer drawer-scroll" data-drawer-scroll>
        <div class="drawer-grid" data-drawer-grid>${gridMarkup()}</div>
      </div>
      <div class="drawer-foot">
        <button type="button" data-drawer-action="edit" ${picker ? 'hidden' : ''}>${icon('grid', 15)} Изменить экран</button>
        <button type="button" data-drawer-action="settings">${icon('sparkles', 15)} Настройки</button>
      </div>`;
}

function rerenderGrid() {
  const host = layer?.el.querySelector('[data-drawer-grid]');
  if (host) host.innerHTML = gridMarkup();
}

function open({ picker: pickerMode = false } = {}) {
  if (layer?.isOpen()) {
    layer.close();
    layer = null;
    return;
  }
  picker = pickerMode;
  layer = openLayer({
    variant: 'full',
    className: 'drawer-layer',
    panelClass: 'drawer-panel',
    html: panelMarkup(),
    onClose: () => { layer = null; },
    onMount: (api) => {
      const panel = api.panel;

      panel.addEventListener('click', (event) => {
        const filterBtn = event.target.closest('[data-filter]');
        if (filterBtn) {
          filter = filterBtn.dataset.filter;
          $$('[data-filter]', panel).forEach((btn) => {
            const active = btn.dataset.filter === filter;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', String(active));
          });
          rerenderGrid();
          panel.querySelector('[data-drawer-scroll]')?.scrollTo?.({ top: 0, behavior: 'smooth' });
          return;
        }

        if (event.target.closest('[data-drawer-search]')) {
          api.close({ silent: true });
          layer = null;
          ctx.openSearch('');
          return;
        }

        const actionBtn = event.target.closest('[data-drawer-action]');
        if (actionBtn) {
          api.close({ silent: true });
          layer = null;
          if (actionBtn.dataset.drawerAction === 'settings') ctx.openSettings();
          if (actionBtn.dataset.drawerAction === 'edit') ctx.enterEdit();
          return;
        }

        const appEl = event.target.closest('[data-app]');
        if (appEl) {
          const app = APP_MAP[appEl.dataset.app];
          if (!app) return;

          if (picker) {
            const picked = isPicked(app.id);
            if (picked) {
              ctx.state.home.order = ctx.state.home.order.filter((id) => id !== app.id);
              ctx.state.home.dock = ctx.state.home.dock.filter((id) => id !== app.id);
              toast({ title: `${app.name} убрано с экрана`, glyph: 'minus', tint: [app.a, app.b] });
            } else if (!ctx.state.home.order.includes(app.id)) {
              ctx.state.home.order.push(app.id);
              toast({ title: `${app.name} на главном экране`, glyph: 'check', accent: true });
            }
            ctx.state.home.hidden = ctx.state.home.hidden.filter((id) => id !== app.id);
            ctx.save();
            ctx.renderHome();
            rerenderGrid();
            return;
          }

          api.close({ silent: true });
          layer = null;
          ctx.openApp(app);
        }
      });
    }
  });
}

export function initDrawer(context) {
  ctx = context;
  return {
    open,
    close: () => { layer?.close(); layer = null; }
  };
}
