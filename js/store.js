// Tiny persistent store: one JSON blob in localStorage, merged over defaults.

import { DEFAULT_HOME, DEFAULT_DOCK, TASKS } from './data.js';

const KEY = 'aura.launcher.v1';

export const DEFAULTS = {
  version: 1,
  settings: {
    theme: 'dark',
    accent: 'mint',
    shape: 'squircle',
    density: 'cozy',
    labels: true,
    blur: true,
    motion: true,
    wallpaper: 'aurora',
    wallBlur: 0,
    wallDim: 10,
    brightness: 82,
    smart: true
  },
  home: {
    order: [...DEFAULT_HOME],
    hidden: [],
    dock: [...DEFAULT_DOCK]
  },
  toggles: {
    wifi: true,
    bt: true,
    dnd: false,
    flashlight: false,
    airplane: false,
    saver: false
  },
  tasks: TASKS.map((t) => ({ ...t })),
  dismissedNotifications: [],
  focus: null,
  introSeen: false,
  musicTrack: 0
};

function isObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

export function merge(base, override) {
  // Deep-clone the base first: DEFAULTS must never be mutated by the live state.
  const out = structuredClone(base);
  if (!isObject(override)) return out;
  for (const [key, value] of Object.entries(override)) {
    if (Array.isArray(value)) {
      out[key] = structuredClone(value);
    } else if (isObject(value) && isObject(out[key])) {
      out[key] = merge(out[key], value);
    } else if (value !== undefined) {
      out[key] = structuredClone(value);
    }
  }
  return out;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULTS);
    const parsed = JSON.parse(raw);
    const merged = merge(DEFAULTS, parsed);
    merged.settings.theme = merged.settings.theme === 'light' ? 'light' : 'dark';
    merged.settings.wallDim = Math.min(45, Math.max(0, Number(merged.settings.wallDim) || 0));
    merged.settings.wallBlur = Math.min(20, Math.max(0, Number(merged.settings.wallBlur) || 0));
    return merged;
  } catch (error) {
    console.warn('Aura: не удалось прочитать настройки, использую значения по умолчанию.', error);
    return structuredClone(DEFAULTS);
  }
}

let saveTimer = 0;

export function saveState(state, immediate = false) {
  const write = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Aura: не удалось сохранить настройки.', error);
    }
  };
  if (immediate) {
    clearTimeout(saveTimer);
    write();
    return;
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 160);
}

export function resetState() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
  return structuredClone(DEFAULTS);
}
