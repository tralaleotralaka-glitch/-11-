// Shared UI plumbing: DOM helpers, overlays, toasts, Russian date/time helpers.

import { icon } from './icons.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function h(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export const pad2 = (n) => String(n).padStart(2, '0');

export function formatTime(date = new Date()) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatSeconds(total = 0) {
  const s = Math.max(0, Math.round(total));
  return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
}

export function formatDateLong(date = new Date()) {
  const text = date.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatDateShort(date = new Date()) {
  return date.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return 'Доброе утро';
  if (hour >= 11 && hour < 17) return 'Добрый день';
  if (hour >= 17 && hour < 23) return 'Добрый вечер';
  return 'Доброй ночи';
}

export function minutesFromNow(hhmm, now = new Date()) {
  const [hh, mm] = hhmm.split(':').map(Number);
  const target = new Date(now);
  target.setHours(hh, mm, 0, 0);
  return Math.round((target - now) / 60000);
}

export function humanDelta(minutes) {
  const m = Math.abs(minutes);
  if (m < 1) return 'меньше минуты';
  if (m < 60) return `${m} мин`;
  const hours = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${hours} ч ${rest} мин` : `${hours} ч`;
}

export function plural(n, forms) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
}

export function vibrate(pattern = 8) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* ignore */
  }
}

/* -------------------------------------------------------------------------
   Overlays
   ------------------------------------------------------------------------- */

const overlayRoot = () => $('#overlayRoot');
const stack = [];
let layerId = 0;

export function openLayer({
  variant = 'full',
  className = '',
  panelClass = '',
  html = '',
  dismissible = true,
  scrim = true,
  onMount,
  onClose,
  onDismiss
} = {}) {
  const root = overlayRoot();
  const id = `layer-${++layerId}`;
  const layer = h(`
    <div class="layer layer--${variant} ${className}" id="${id}">
      ${scrim ? '<div class="layer__scrim" data-dismiss></div>' : ''}
      <div class="layer__panel ${panelClass}" role="dialog" aria-modal="true">${html}</div>
    </div>
  `);
  root.appendChild(layer);
  $('#screen')?.classList.add('has-layer');

  // Two frames: let the browser paint the closed state before animating in.
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-open')));

  let closed = false;

  const api = {
    id,
    el: layer,
    panel: layer.querySelector('.layer__panel'),
    close,
    isOpen: () => !closed
  };

  function close({ silent = false } = {}) {
    if (closed) return;
    closed = true;
    const index = stack.indexOf(api);
    if (index >= 0) stack.splice(index, 1);
    layer.classList.add('is-closing');
    layer.classList.remove('is-open');
    if (!silent) onClose?.();
    window.setTimeout(() => {
      layer.remove();
      if (!root.querySelector('.layer')) $('#screen')?.classList.remove('has-layer');
    }, 380);
  }

  layer.addEventListener('click', (event) => {
    const dismissEl = event.target.closest('[data-dismiss]');
    if (!dismissEl) return;
    if (!dismissible) return;
    onDismiss?.();
    close();
  });

  stack.push(api);
  onMount?.(api);
  return api;
}

export function topLayer() {
  return stack[stack.length - 1] || null;
}

export function closeTopLayer() {
  const top = topLayer();
  if (!top) return false;
  top.close();
  return true;
}

export function closeAllLayers() {
  [...stack].forEach((layer) => layer.close({ silent: true }));
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const top = topLayer();
  if (top) {
    event.preventDefault();
    top.close();
  }
});

/* -------------------------------------------------------------------------
   Toasts
   ------------------------------------------------------------------------- */

export function toast({
  title = '',
  sub = '',
  glyph = 'check',
  tint,
  accent = false,
  duration = 2600
} = {}) {
  const root = $('#toastRoot');
  if (!root) return;
  const el = h(`
    <div class="toast">
      <div class="toast__icon ${accent ? 'toast__icon--accent' : ''}">
        ${glyph ? `<span data-toast-icon></span>` : ''}
      </div>
      <div class="toast__body">
        <div class="toast__title"></div>
        ${sub ? '<div class="toast__sub"></div>' : ''}
      </div>
    </div>
  `);
  if (tint && !accent) {
    el.querySelector('.toast__icon').style.setProperty('--tint-a', tint[0]);
    el.querySelector('.toast__icon').style.setProperty('--tint-b', tint[1]);
  }
  el.querySelector('.toast__title').textContent = title;
  if (sub) el.querySelector('.toast__sub').textContent = sub;
  if (glyph) {
    const slot = el.querySelector('[data-toast-icon]');
    if (slot) slot.innerHTML = icon(glyph, 15);
  }
  root.appendChild(el);

  while (root.children.length > 3) root.firstElementChild.remove();

  const kill = () => {
    if (!el.isConnected) return;
    el.classList.add('is-out');
    window.setTimeout(() => el.remove(), 320);
  };
  const timer = window.setTimeout(kill, duration);
  el.addEventListener('click', () => {
    clearTimeout(timer);
    kill();
  });
}

/* -------------------------------------------------------------------------
   Misc
   ------------------------------------------------------------------------- */

export function highlight(text, query) {
  if (!query) return escapeHtml(text);
  const source = String(text);
  const lower = source.toLowerCase();
  const q = query.toLowerCase().trim();
  if (!q) return escapeHtml(source);
  let index = lower.indexOf(q);
  if (index === -1) return escapeHtml(source);
  const before = source.slice(0, index);
  const match = source.slice(index, index + q.length);
  const after = source.slice(index + q.length);
  return `${escapeHtml(before)}<mark>${escapeHtml(match)}</mark>${escapeHtml(after)}`;
}

export function setRangeFill(input) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = Number(input.value || 0);
  const pct = ((value - min) / (max - min)) * 100;
  input.style.setProperty('--fill', `${pct}%`);
}
