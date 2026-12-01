import { icon } from './icons.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const escapeHtml = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const uid = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
export const debounce = (fn, delay = 180) => {
  let timer = 0;
  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };
};

export const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const todayISO = () => isoDate(new Date());

export function formatTime(date = new Date()) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatLongDate(date = new Date()) {
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

export function formatShortDate(date = new Date()) {
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

export function formatMonthYear(date = new Date()) {
  return new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(date);
}

export function formatRelative(ms) {
  const diff = Math.max(0, Date.now() - ms);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'только что';
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'вчера';
  return `${days} дн назад`;
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
}

export const isMobile = () => window.matchMedia('(max-width: 899px)').matches;
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --------------------------------------------------------------------------
   Toast
   -------------------------------------------------------------------------- */

export function toast({ title, body = '', iconName = 'info', tone = 'blue', action = null, timeout = 4200 } = {}) {
  const root = $('#toastRoot');
  if (!root) return null;
  const el = document.createElement('div');
  el.className = `toast toast--${tone}`;
  el.innerHTML = `
    <div class="toast__icon">${icon(iconName, 19)}</div>
    <div class="toast__text"><b>${escapeHtml(title)}</b>${body ? `<span>${escapeHtml(body)}</span>` : ''}</div>
    ${action ? `<button class="toast__action" type="button">${escapeHtml(action.label)}</button>` : ''}
    <button class="toast__close" type="button" aria-label="Закрыть">${icon('close', 13)}</button>
  `;
  root.appendChild(el);
  while (root.children.length > 3) root.firstElementChild.remove();
  requestAnimationFrame(() => el.classList.add('is-open'));

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    el.classList.remove('is-open');
    window.setTimeout(() => el.remove(), 220);
  };
  el.querySelector('.toast__close').addEventListener('click', close);
  if (action) {
    el.querySelector('.toast__action').addEventListener('click', () => {
      try { action.run?.(); } catch (error) { /* no-op */ }
      close();
    });
  }
  if (timeout) window.setTimeout(close, timeout);
  return { el, close };
}

/* --------------------------------------------------------------------------
   Layers / flyouts
   -------------------------------------------------------------------------- */

let currentLayer = null;

export function getLayer() {
  return currentLayer;
}

export function openLayer({
  id = 'layer',
  className = '',
  html = '',
  panelClass = '',
  onMount = null,
  onClose = null,
  dismissible = true,
  autofocus = null,
  ariaLabel = ''
} = {}) {
  closeLayer({ silent: true });
  const root = $('#layerRoot');
  if (!root) return null;

  const layer = document.createElement('div');
  layer.className = `layer ${className}`;
  layer.dataset.layer = id;
  layer.innerHTML = `
    <div class="layer__scrim" data-dismiss></div>
    <div class="layer__panel ${panelClass}" role="dialog" aria-modal="true"${ariaLabel ? ` aria-label="${escapeHtml(ariaLabel)}"` : ''}>
      ${html}
    </div>
  `;
  root.appendChild(layer);

  let closed = false;
  const api = {
    el: layer,
    panel: layer.querySelector('.layer__panel'),
    close,
    isOpen: () => !closed
  };

  function close({ silent = false } = {}) {
    if (closed) return;
    closed = true;
    if (currentLayer === api) currentLayer = null;
    layer.classList.add('is-closing');
    layer.classList.remove('is-open');
    window.setTimeout(() => {
      layer.remove();
    }, 190);
    // Cleanup must run even when a layer is replaced by another one.
    try { onClose?.(); } catch (error) { /* no-op */ }
  }

  layer.querySelector('[data-dismiss]').addEventListener('click', () => {
    if (dismissible) close();
  });
  layer.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-layer]')) close();
  });

  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-open')));
  currentLayer = api;
  onMount?.(api);

  const target = autofocus === false
    ? null
    : autofocus
      ? layer.querySelector(autofocus)
      : layer.querySelector('[data-autofocus]') || layer.querySelector('input, textarea, button');
  if (target) window.setTimeout(() => target.focus({ preventScroll: true }), 40);

  return api;
}

export function closeLayer({ silent = false } = {}) {
  if (!currentLayer) return false;
  currentLayer.close({ silent });
  return true;
}

export function closeAllLayers() {
  closeLayer();
}

/* --------------------------------------------------------------------------
   Misc
   -------------------------------------------------------------------------- */

export function focusElement(selector, root = document) {
  const el = root.querySelector(selector);
  if (!el) return;
  el.focus({ preventScroll: true });
}

export function scrollIntoViewSoft(el) {
  el?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export function announce(message) {
  const root = $('#toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'sr-only';
  el.setAttribute('role', 'status');
  el.textContent = message;
  root.appendChild(el);
  window.setTimeout(() => el.remove(), 1000);
}

export function timeGreeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
}
