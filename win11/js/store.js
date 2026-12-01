import { APPS, DEFAULT_EVENTS, DEFAULT_NOTES, DEFAULT_NOTIFICATIONS, DEFAULT_TASKS, MUSIC } from './data.js';

const KEY = 'win11.launcher.v1';

const clone = (value) => JSON.parse(JSON.stringify(value));

export function defaults() {
  return {
    version: 1,
    seenIntro: false,
    seenHelp: false,
    theme: 'dark',
    accent: 'blue',
    wallpaper: 'bloom',
    align: 'center',
    animations: true,
    transparency: true,
    pinned: APPS.map((app) => app.id),
    toggles: {
      wifi: true,
      bluetooth: true,
      airplane: false,
      saver: false,
      night: false,
      focus: false
    },
    brightness: 100,
    volume: 68,
    notes: clone(DEFAULT_NOTES),
    events: clone(DEFAULT_EVENTS),
    tasks: clone(DEFAULT_TASKS),
    notifications: clone(DEFAULT_NOTIFICATIONS),
    music: { index: 0, playing: false, progress: 0.18, volume: 0.7, track: MUSIC[0].id },
    focus: null,
    lastFolder: 'root'
  };
}

function merge(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  const out = { ...base };
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      out[key] = value;
    } else if (typeof value === 'object' && typeof base[key] === 'object' && !Array.isArray(base[key])) {
      out[key] = { ...base[key], ...value };
    } else {
      out[key] = value;
    }
  }
  return out;
}

function load() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaults();
    return merge(defaults(), JSON.parse(raw));
  } catch (error) {
    return defaults();
  }
}

export let state = load();

const listeners = new Set();
let saveTimer = 0;

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notify(reason = 'change') {
  listeners.forEach((listener) => {
    try { listener(state, reason); } catch (error) { /* keep the launcher alive */ }
  });
}

export function save() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveNow, 120);
}

export function saveNow() {
  window.clearTimeout(saveTimer);
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (error) { /* storage may be full */ }
}

export function update(mutator, reason = 'change') {
  mutator(state);
  save();
  notify(reason);
}

export function setSetting(key, value) {
  update((s) => { s[key] = value; }, `setting:${key}`);
}

export function toggleSetting(key) {
  update((s) => { s[key] = !s[key]; }, `setting:${key}`);
}

export function reset() {
  state = defaults();
  try { window.localStorage.removeItem(KEY); } catch (error) { /* no-op */ }
  notify('reset');
  save();
  return state;
}

export function dismissNotification(id) {
  update((s) => { s.notifications = s.notifications.filter((n) => n.id !== id); }, 'notifications');
}

export function clearNotifications() {
  update((s) => { s.notifications = []; }, 'notifications');
}

export function addEvent(event) {
  update((s) => { s.events.push(event); }, 'events');
}

export function removeEvent(id) {
  update((s) => { s.events = s.events.filter((e) => e.id !== id); }, 'events');
}

export function addNote(note) {
  update((s) => { s.notes.unshift(note); }, 'notes');
  return note;
}

export function updateNote(id, patch) {
  update((s) => {
    const note = s.notes.find((n) => n.id === id);
    if (note) Object.assign(note, patch, { updated: Date.now() });
  }, 'notes');
}

export function removeNote(id) {
  update((s) => { s.notes = s.notes.filter((n) => n.id !== id); }, 'notes');
}

export function toggleTask(id) {
  update((s) => {
    const task = s.tasks.find((t) => t.id === id);
    if (task) task.done = !task.done;
  }, 'tasks');
}

export function toggleQuick(key) {
  update((s) => {
    s.toggles[key] = !s.toggles[key];
    if (key === 'airplane' && s.toggles.airplane) {
      s.toggles.wifi = false;
      s.toggles.bluetooth = false;
    }
    if (key === 'night') s.toggles.focus = false;
  }, 'toggles');
}

export function startFocus(minutes = 25) {
  update((s) => {
    s.focus = { endsAt: Date.now() + minutes * 60 * 1000, minutes };
    s.toggles.focus = true;
  }, 'focus');
}

export function endFocus() {
  update((s) => { s.focus = null; s.toggles.focus = false; }, 'focus');
}

export function focusRemaining() {
  if (!state.focus) return '';
  const ms = state.focus.endsAt - Date.now();
  if (ms <= 0) return '';
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}
