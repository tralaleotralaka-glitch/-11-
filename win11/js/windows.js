import { APP_MAP } from './data.js';
import { icon } from './icons.js';
import { $, clamp, isMobile } from './ui.js';

const renderers = new Map();
const windows = new Map();
let zCounter = 30;
let cascade = 0;
let activeId = null;
let drag = null;
let resize = null;

export function registerApp(id, descriptor) {
  renderers.set(id, descriptor);
}

export function isOpen(id) {
  return windows.has(id);
}

export function getActiveWindow() {
  return activeId ? windows.get(activeId) : null;
}

export function getOpenWindows() {
  return [...windows.values()];
}

export function openWindow(id, payload = {}) {
  const app = APP_MAP[id];
  const renderer = renderers.get(id);
  if (!app || !renderer) return null;

  const existing = windows.get(id);
  if (existing) {
    if (existing.minimized) restoreWindow(id);
    if (payload && Object.keys(payload).length) {
      try { existing.receive?.(payload); } catch (error) { /* no-op */ }
    }
    focusWindow(id);
    return existing;
  }

  if (isMobile()) {
    // A phone shows one app at a time, like a real launcher.
    [...windows.keys()].forEach((key) => closeWindow(key, { instant: true, silent: true }));
  }

  const layer = $('#windowLayer');
  if (!layer) return null;

  const area = layer.getBoundingClientRect();
  const desktop = !isMobile();
  const [prefW, prefH] = app.size || [840, 580];
  const width = Math.min(prefW, Math.max(340, area.width - 28));
  const height = Math.min(prefH, Math.max(230, area.height - 28));
  const offset = desktop ? (cascade % 6) * 26 : 0;
  cascade += 1;
  const left = desktop
    ? clamp((area.width - width) / 2 + offset - 65, 12, Math.max(12, area.width - width - 12))
    : 0;
  const top = desktop
    ? clamp((area.height - height) / 2 + offset - 40, 12, Math.max(12, area.height - height - 12))
    : 0;

  const el = document.createElement('section');
  el.className = 'window';
  el.dataset.app = id;
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;
  el.style.zIndex = String(++zCounter);
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', app.name);
  el.innerHTML = `
    <header class="window__titlebar" data-titlebar>
      <div class="window__app">
        <span class="window__app-icon" style="--ta:${app.tint[0]};--tb:${app.tint[1]}">${icon(app.icon, 12)}</span>
        <span data-win-title>${app.name}</span>
      </div>
      <div class="window__controls">
        <button class="window__ctl window__ctl--min" type="button" data-win-min aria-label="Свернуть">${icon('minimize', 13)}</button>
        <button class="window__ctl window__ctl--max" type="button" data-win-max aria-label="Развернуть">${icon('maximize', 12)}</button>
        <button class="window__ctl window__ctl--close" type="button" data-win-close aria-label="Закрыть">${icon('close', 12)}</button>
      </div>
    </header>
    <div class="window__body" data-win-body></div>
    <div class="window__resize" data-win-resize aria-hidden="true"></div>
  `;
  layer.appendChild(el);

  const body = el.querySelector('[data-win-body]');
  const record = {
    id,
    app,
    el,
    body,
    payload,
    minimized: false,
    maximized: false,
    snapped: null,
    bounds: { left, top, width, height },
    prev: null,
    receive: null,
    cleanup: null,
    onClose: null,
    setTitle(title) {
      const node = el.querySelector('[data-win-title]');
      if (node) node.textContent = title;
      el.setAttribute('aria-label', title);
    },
    close: (options) => closeWindow(id, options),
    focus: () => focusWindow(id),
    minimize: () => minimizeWindow(id),
    maximize: () => maximizeWindow(id),
    toast: null
  };
  windows.set(id, record);

  // Render the app body.
  try {
    const result = renderer(record);
    if (typeof result === 'string') body.innerHTML = result;
    else if (result?.html) body.innerHTML = result.html;
    if (result?.mount) result.mount(record);
  } catch (error) {
    console.error(`[Win11] ${id} failed to render`, error);
    body.innerHTML = `<div class="app-error"><b>Не удалось открыть приложение</b><span>Попробуйте закрыть и открыть его снова.</span></div>`;
  }

  // Controls.
  el.querySelector('[data-win-close]').addEventListener('click', (event) => {
    event.stopPropagation();
    closeWindow(id);
  });
  el.querySelector('[data-win-min]').addEventListener('click', (event) => {
    event.stopPropagation();
    minimizeWindow(id);
  });
  el.querySelector('[data-win-max]').addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMaximize(id);
  });
  el.addEventListener('pointerdown', () => focusWindow(id), true);
  el.querySelector('[data-titlebar]').addEventListener('dblclick', (event) => {
    if (event.target.closest('.window__controls')) return;
    toggleMaximize(id);
  });

  bindDrag(record);
  bindResize(record);
  focusWindow(id);
  emit();
  return record;
}

export function focusWindow(id) {
  const record = windows.get(id);
  if (!record) return;
  activeId = id;
  record.el.style.zIndex = String(++zCounter);
  windows.forEach((win, key) => win.el.classList.toggle('is-active', key === id));
  emit();
}

export function minimizeWindow(id) {
  const record = windows.get(id);
  if (!record) return;
  record.minimized = true;
  record.el.classList.add('is-minimized');
  if (activeId === id) {
    activeId = null;
    const next = [...windows.values()]
      .filter((win) => !win.minimized)
      .sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex))[0];
    if (next) focusWindow(next.id);
  }
  emit();
}

export function restoreWindow(id) {
  const record = windows.get(id);
  if (!record) return;
  record.minimized = false;
  record.el.classList.remove('is-minimized');
  focusWindow(id);
  emit();
}

export function closeWindow(id, { instant = false, silent = false } = {}) {
  const record = windows.get(id);
  if (!record) return;
  windows.delete(id);
  if (activeId === id) activeId = null;
  try { record.cleanup?.(); } catch (error) { /* no-op */ }
  try { record.onClose?.(); } catch (error) { /* no-op */ }
  const remove = () => record.el.remove();
  if (instant) remove();
  else {
    record.el.classList.add('is-closing');
    window.setTimeout(remove, 170);
  }
  if (!silent) {
    const next = [...windows.values()].sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex))[0];
    if (next) focusWindow(next.id);
    emit();
  }
}

export function closeAllWindows(options = {}) {
  [...windows.keys()].forEach((id) => closeWindow(id, { instant: true, silent: true, ...options }));
  activeId = null;
  emit();
}

export function minimizeAllWindows() {
  windows.forEach((win) => {
    win.minimized = true;
    win.el.classList.add('is-minimized');
  });
  activeId = null;
  emit();
}

export function toggleWindow(id) {
  const record = windows.get(id);
  if (!record) {
    openWindow(id);
    return;
  }
  if (record.minimized) {
    restoreWindow(id);
    return;
  }
  if (activeId === id) minimizeWindow(id);
  else focusWindow(id);
}

export function openTaskView() {
  window.dispatchEvent(new CustomEvent('win:taskview'));
}

/* --------------------------------------------------------------------------
   Maximise / snap
   -------------------------------------------------------------------------- */

function layerRect() {
  const layer = $('#windowLayer');
  return layer ? layer.getBoundingClientRect() : { width: innerWidth, height: innerHeight };
}

export function maximizeWindow(id) {
  const record = windows.get(id);
  if (!record || record.maximized) return;
  const rect = layerRect();
  record.prev = { ...record.bounds };
  record.maximized = true;
  record.snapped = null;
  record.el.classList.add('is-maximized');
  record.el.style.left = '0px';
  record.el.style.top = '0px';
  record.el.style.width = `${rect.width}px`;
  record.el.style.height = `${rect.height}px`;
  const btn = record.el.querySelector('[data-win-max]');
  if (btn) btn.innerHTML = icon('restore', 12);
  focusWindow(id);
}

export function restoreBounds(id) {
  const record = windows.get(id);
  if (!record) return;
  record.maximized = false;
  record.snapped = null;
  record.el.classList.remove('is-maximized');
  const b = record.prev || record.bounds;
  Object.assign(record.el.style, {
    left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`
  });
  record.bounds = { ...b };
  record.prev = null;
  const btn = record.el.querySelector('[data-win-max]');
  if (btn) btn.innerHTML = icon('maximize', 12);
  focusWindow(id);
}

export function toggleMaximize(id) {
  const record = windows.get(id);
  if (!record) return;
  if (record.maximized || record.snapped) restoreBounds(id);
  else maximizeWindow(id);
}

export function snapWindow(id, zone) {
  const record = windows.get(id);
  if (!record || isMobile()) return;
  const rect = layerRect();
  const gap = 6;
  if (!record.maximized && !record.snapped) record.prev = { ...record.bounds };
  record.maximized = false;
  record.snapped = zone;
  record.el.classList.remove('is-maximized');
  if (zone === 'left' || zone === 'right') {
    record.el.style.top = '0px';
    record.el.style.height = `${rect.height - gap}px`;
    record.el.style.width = `${rect.width / 2 - gap}px`;
    record.el.style.left = zone === 'left' ? '0px' : `${rect.width / 2 + gap / 2}px`;
  } else if (zone === 'top') {
    record.el.style.left = '0px';
    record.el.style.top = '0px';
    record.el.style.width = `${rect.width}px`;
    record.el.style.height = `${rect.height}px`;
    record.maximized = true;
    record.el.classList.add('is-maximized');
  }
  const btn = record.el.querySelector('[data-win-max]');
  if (btn) btn.innerHTML = icon('restore', 12);
  focusWindow(id);
}

function showSnapPreview(zone) {
  const preview = $('#snapPreview');
  if (!preview) return;
  if (!zone) {
    preview.classList.remove('is-on');
    return;
  }
  const rect = layerRect();
  const gap = 6;
  preview.style.opacity = '1';
  preview.classList.add('is-on');
  if (zone === 'left') {
    preview.style.left = '0px';
    preview.style.top = '0px';
    preview.style.width = `${rect.width / 2 - gap}px`;
    preview.style.height = `${rect.height - gap}px`;
  } else if (zone === 'right') {
    preview.style.left = `${rect.width / 2 + gap / 2}px`;
    preview.style.top = '0px';
    preview.style.width = `${rect.width / 2 - gap}px`;
    preview.style.height = `${rect.height - gap}px`;
  } else {
    preview.style.left = '0px';
    preview.style.top = '0px';
    preview.style.width = `${rect.width}px`;
    preview.style.height = `${rect.height}px`;
  }
}

/* --------------------------------------------------------------------------
   Pointer interactions
   -------------------------------------------------------------------------- */

function bindDrag(record) {
  const bar = record.el.querySelector('[data-titlebar]');
  if (!bar) return;
  bar.addEventListener('pointerdown', (event) => {
    if (isMobile()) return;
    if (event.button !== 0) return;
    if (event.target.closest('.window__controls')) return;
    focusWindow(record.id);

    let startLeft = record.el.offsetLeft;
    let startTop = record.el.offsetTop;
    let width = record.el.offsetWidth;
    let height = record.el.offsetHeight;
    let wasMax = record.maximized || Boolean(record.snapped);

    if (wasMax) {
      const ratio = event.clientX / Math.max(1, layerRect().width);
      const prev = record.prev || { width: 840, height: 560 };
      width = Math.min(prev.width, layerRect().width - 24);
      height = Math.min(prev.height, layerRect().height - 24);
      startLeft = event.clientX - width * clamp(ratio, .15, .85);
      startTop = 12;
      restoreBounds(record.id);
      record.el.style.width = `${width}px`;
      record.el.style.height = `${height}px`;
      record.el.style.left = `${startLeft}px`;
      record.el.style.top = `${startTop}px`;
    }

    const originX = event.clientX;
    const originY = event.clientY;
    let moved = false;
    let zone = null;
    drag = { id: record.id, zone };

    record.el.classList.add('is-dragging');
    bar.setPointerCapture?.(event.pointerId);

    const onMove = (moveEvent) => {
      const dx = moveEvent.clientX - originX;
      const dy = moveEvent.clientY - originY;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      moved = true;
      const rect = layerRect();
      const left = clamp(startLeft + dx, -width + 100, rect.width - 100);
      const top = clamp(startTop + dy, 0, rect.height - 40);
      record.el.style.left = `${left}px`;
      record.el.style.top = `${top}px`;
      record.bounds = { left, top, width, height };
      zone = moveEvent.clientX <= 18 ? 'left'
        : moveEvent.clientX >= rect.width - 18 ? 'right'
        : moveEvent.clientY <= 10 ? 'top' : null;
      if (zone !== drag.zone) {
        drag.zone = zone;
        showSnapPreview(zone);
      }
    };

    const onUp = () => {
      bar.releasePointerCapture?.(event.pointerId);
      record.el.classList.remove('is-dragging');
      showSnapPreview(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      const finalZone = drag?.zone;
      drag = null;
      if (moved && finalZone) snapWindow(record.id, finalZone);
      else if (moved) {
        record.bounds = {
          left: record.el.offsetLeft,
          top: record.el.offsetTop,
          width,
          height
        };
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}

function bindResize(record) {
  const handle = record.el.querySelector('[data-win-resize]');
  if (!handle) return;
  handle.addEventListener('pointerdown', (event) => {
    if (isMobile() || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    focusWindow(record.id);
    const startX = event.clientX;
    const startY = event.clientY;
    const startW = record.el.offsetWidth;
    const startH = record.el.offsetHeight;
    const rect = layerRect();
    resize = record.id;
    record.el.classList.add('is-dragging');
    handle.setPointerCapture?.(event.pointerId);

    const onMove = (moveEvent) => {
      const width = clamp(startW + moveEvent.clientX - startX, 340, rect.width - record.el.offsetLeft);
      const height = clamp(startH + moveEvent.clientY - startY, 230, rect.height - record.el.offsetTop);
      record.el.style.width = `${width}px`;
      record.el.style.height = `${height}px`;
      record.bounds = { left: record.el.offsetLeft, top: record.el.offsetTop, width, height };
    };
    const onUp = () => {
      handle.releasePointerCapture?.(event.pointerId);
      record.el.classList.remove('is-dragging');
      resize = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
}

function emit() {
  window.dispatchEvent(new CustomEvent('win:change'));
}

/* Keep windows usable when the viewport changes. */
window.addEventListener('resize', () => {
  if (isMobile()) return;
  const rect = layerRect();
  windows.forEach((record) => {
    if (record.maximized) {
      record.el.style.width = `${rect.width}px`;
      record.el.style.height = `${rect.height}px`;
      return;
    }
    const width = Math.min(record.el.offsetWidth, rect.width - 24);
    const height = Math.min(record.el.offsetHeight, rect.height - 24);
    const left = clamp(record.el.offsetLeft, 0, Math.max(0, rect.width - width));
    const top = clamp(record.el.offsetTop, 0, Math.max(0, rect.height - height));
    record.el.style.width = `${width}px`;
    record.el.style.height = `${height}px`;
    record.el.style.left = `${left}px`;
    record.el.style.top = `${top}px`;
    record.bounds = { left, top, width, height };
  });
  if (activeId) focusWindow(activeId);
});
