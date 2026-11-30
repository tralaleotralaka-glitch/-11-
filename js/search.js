// Universal search: apps, contacts, launcher actions and the web.

import { APPS, APP_MAP, CATEGORIES, CONTACTS, QUICK_ACTIONS } from './data.js';
import { icon } from './icons.js';
import { $, $$, highlight, openLayer, toast } from './ui.js';
import { appTile } from './home.js';

let ctx;
let layer = null;
let query = '';
let activeIndex = -1;
let results = [];

const catLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || 'Приложение';

const ACTION_RUNNERS = {
  focus: () => ctx.openFocus(),
  settings: () => ctx.openSettings(),
  wallpapers: () => ctx.openSettings('style'),
  shade: () => ctx.openShade(),
  feed: () => ctx.setPage(1),
  theme: () => ctx.toggleTheme()
};

function actionResults(q) {
  return QUICK_ACTIONS
    .filter((action) => action.title.toLowerCase().includes(q) || action.sub.toLowerCase().includes(q))
    .map((action) => ({
      kind: 'action',
      id: action.id,
      title: action.title,
      sub: action.sub,
      glyph: action.glyph,
      run: ACTION_RUNNERS[action.id]
    }));
}

function collect(q) {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  const out = [];

  APPS.filter((app) => app.name.toLowerCase().includes(term))
    .slice(0, 6)
    .forEach((app) => out.push({
      kind: 'app',
      id: app.id,
      title: app.name,
      sub: catLabel(app.cat),
      app
    }));

  actionResults(term).slice(0, 4).forEach((item) => out.push(item));

  CONTACTS.filter((person) => person.name.toLowerCase().includes(term) || person.sub.toLowerCase().includes(term))
    .slice(0, 4)
    .forEach((person) => out.push({
      kind: 'contact',
      id: person.id,
      title: person.name,
      sub: person.sub,
      glyph: 'user'
    }));

  if (term.length > 1) {
    out.push({
      kind: 'web',
      id: 'web',
      title: `Искать «${q.trim()}» в интернете`,
      sub: 'Браузер · поиск без слежки',
      glyph: 'globe'
    });
  }

  return out;
}

function rowMarkup(item, index) {
  const isApp = item.kind === 'app';
  const app = item.app;
  const iconStyle = isApp
    ? `style="--tint-a:${app.a};--tint-b:${app.b}"`
    : 'style="--tint-a:#475569;--tint-b:#1e293b"';
  const glyph = isApp ? app.glyph : item.glyph;
  return `
    <button class="sr-row" type="button" data-sr="${index}" data-kind="${item.kind}">
      <span class="sr-row__icon ${isApp ? '' : 'sr-row__icon--plain'}" ${isApp ? iconStyle : ''}>${icon(glyph, 18)}</span>
      <span class="sr-row__body">
        <span class="sr-row__title">${highlight(item.title, query)}</span>
        <span class="sr-row__sub">${highlight(item.sub || '', query)}</span>
      </span>
      <span class="sr-row__hint">${item.kind === 'app' ? 'Открыть' : item.kind === 'web' ? 'Веб' : item.kind === 'contact' ? 'Контакт' : 'Действие'}</span>
    </button>`;
}

function groupedMarkup() {
  const order = ['app', 'action', 'contact', 'web'];
  const labels = { app: 'Приложения', action: 'Действия', contact: 'Контакты', web: 'Интернет' };
  let index = 0;
  return order.map((kind) => {
    const items = results.filter((item) => item.kind === kind);
    if (!items.length) return '';
    return `
      <div class="sr-group">
        <h4>${labels[kind]}</h4>
        ${items.map((item) => {
          const html = rowMarkup(item, index);
          index += 1;
          return html;
        }).join('')}
      </div>`;
  }).join('');
}

function quickMarkup() {
  const frequentIds = [...ctx.state.home.dock, ...ctx.state.home.order]
    .filter((id, i, arr) => APP_MAP[id] && arr.indexOf(id) === i)
    .slice(0, 8);
  const frequent = frequentIds.map((id) => APP_MAP[id]);
  const actions = QUICK_ACTIONS.slice(0, 4);

  return `
    <div class="sr-group">
      <h4>Приложения</h4>
      <div class="app-grid search-apps">
        ${frequent.map((app, i) => appTile(app, { index: i })).join('')}
      </div>
    </div>
    <div class="sr-group">
      <h4>Быстрые действия</h4>
      <div class="sr-quick">
        ${actions.map((action) => `
          <button type="button" data-quick-action="${action.id}">
            ${icon(action.glyph, 16)}<span>${action.title}</span>
          </button>`).join('')}
      </div>
    </div>`;
}

function render(api = layer) {
  const host = api?.el.querySelector('[data-search-results]');
  if (!host) return;
  activeIndex = -1;

  if (!query.trim()) {
    host.innerHTML = quickMarkup();
    return;
  }

  results = collect(query);
  if (!results.length) {
    host.innerHTML = `
      <div class="sr-empty">
        ${icon('search', 34)}
        <div>Ничего не нашлось по запросу «${query.trim()}».</div>
        <div style="margin-top:6px;color:var(--faint)">Попробуйте «фокус», «погода» или «настройки».</div>
      </div>`;
    return;
  }
  host.innerHTML = groupedMarkup();
}

function activate(index) {
  const rows = $$('[data-sr]', layer.el);
  if (!rows.length) return;
  activeIndex = (index + rows.length) % rows.length;
  rows.forEach((row, i) => row.classList.toggle('is-active', i === activeIndex));
  rows[activeIndex].scrollIntoView?.({ block: 'nearest' });
}

function runRow(row) {
  const index = Number(row.dataset.sr);
  const item = results[index];
  if (!item) return;

  layer.close({ silent: true });
  layer = null;

  if (item.kind === 'app') {
    ctx.openApp(item.app);
  } else if (item.kind === 'action') {
    item.run?.();
  } else if (item.kind === 'contact') {
    toast({ title: `Звонок: ${item.title}`, sub: 'Демо-режим — звонок не выполняется', glyph: 'phone' });
  } else if (item.kind === 'web') {
    toast({ title: 'Поиск в интернете', sub: 'Демо-режим — браузер не запускается', glyph: 'globe' });
  }
}

export function openSearch(initial = '') {
  if (layer?.isOpen()) {
    layer.close({ silent: true });
    layer = null;
  }
  query = initial;

  layer = openLayer({
    variant: 'full',
    className: 'search-layer',
    panelClass: 'search-panel',
    html: `
        <div class="search-field">
          ${icon('search', 19)}
          <input type="text" inputmode="search" placeholder="Поиск по всему"
                 aria-label="Поиск" autocomplete="off" spellcheck="false" value="${initial.replaceAll('"', '&quot;')}">
          <button class="search-cancel" type="button" data-dismiss>Отмена</button>
        </div>
        <div class="panel-scroll search-scroll" data-search-results></div>
        <div class="search-foot">
          <span><b>↑ ↓</b> навигация</span><span><b>Enter</b> открыть</span><span><b>Esc</b> закрыть</span>
        </div>`,
    onClose: () => { layer = null; },
    onMount: (api) => {
      const input = api.panel.querySelector('input');
      render(api);

      // Focus after the slide-in begins; focusing too early can steal the animation.
      window.setTimeout(() => input.focus({ preventScroll: true }), 280);

      input.addEventListener('input', () => {
        query = input.value;
        render();
      });

      input.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          activate(activeIndex + 1);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          activate(activeIndex - 1);
        } else if (event.key === 'Enter') {
          event.preventDefault();
          const rows = $$('[data-sr]', api.panel);
          if (activeIndex >= 0 && rows[activeIndex]) runRow(rows[activeIndex]);
          else if (rows[0]) {
            const first = results[0];
            if (first) {
              api.close({ silent: true });
              layer = null;
              if (first.kind === 'app') ctx.openApp(first.app);
              else if (first.kind === 'action') first.run?.();
              else toast({ title: first.title, sub: 'Демо-режим', glyph: first.glyph || 'search' });
            }
          }
        }
      });

      api.panel.addEventListener('click', (event) => {
        const row = event.target.closest('[data-sr]');
        if (row) { runRow(row); return; }

        const quick = event.target.closest('[data-quick-action]');
        if (quick) {
          const runner = ACTION_RUNNERS[quick.dataset.quickAction];
          api.close({ silent: true });
          layer = null;
          runner?.();
          return;
        }

        const appEl = event.target.closest('[data-app]');
        if (appEl) {
          const app = APP_MAP[appEl.dataset.app];
          if (app) {
            api.close({ silent: true });
            layer = null;
            ctx.openApp(app);
          }
        }
      });
    }
  });
}

export function initSearch(context) {
  ctx = context;
  return { open: openSearch };
}
