// Headless smoke test for the Win11 launcher. JSDOM boots the real modules and
// exercises the desktop, windows, apps, panels and keyboard shortcuts.

import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const dom = new JSDOM(html, {
  url: 'http://localhost:5173/win11/',
  pretendToBeVisual: true,
  runScripts: 'outside-only'
});

const { window } = dom;
globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });
globalThis.localStorage = window.localStorage;
globalThis.HTMLElement = window.HTMLElement;
globalThis.Element = window.Element;
globalThis.Node = window.Node;
globalThis.Event = window.Event;
globalThis.CustomEvent = window.CustomEvent;
globalThis.MouseEvent = window.MouseEvent;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.PointerEvent = window.PointerEvent || window.MouseEvent;
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.Blob = window.Blob;
globalThis.URL = window.URL;
globalThis.FormData = window.FormData;

// JSDOM lacks matchMedia and scrollIntoView. The launcher only needs the
// desktop branch (max-width: 899px -> false).
window.matchMedia = (query) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() { return false; }
});
window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
window.HTMLElement.prototype.setPointerCapture = function setPointerCapture() {};
window.HTMLElement.prototype.releasePointerCapture = function releasePointerCapture() {};

window.localStorage.setItem('win11.launcher.v1', JSON.stringify({}));

const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const $ = (selector) => window.document.querySelector(selector);
const $$ = (selector) => [...window.document.querySelectorAll(selector)];
const click = (element) => {
  if (!element) throw new Error('click target is null');
  element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
};
const dblclick = (element) => {
  element.dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true, cancelable: true }));
};
const key = (keyName, options = {}) => {
  window.dispatchEvent(new window.KeyboardEvent('keydown', { key: keyName, bubbles: true, cancelable: true, ...options }));
};
const input = (element, value) => {
  element.value = value;
  element.dispatchEvent(new window.Event('input', { bubbles: true }));
};

let failures = 0;
function check(label, condition, extra = '') {
  if (condition) console.log(`  ok   ${label}`);
  else {
    failures += 1;
    console.log(`  FAIL ${label}${extra ? ` — ${extra}` : ''}`);
  }
}

const errors = [];
const originalError = console.error;
console.error = (...args) => {
  errors.push(args.map(String).join(' '));
  originalError(...args);
};

await import('../js/app.js');
await sleep(1750);

console.log('\nFirst run');
check('intro shown on first run', Boolean($('.layer--intro')));
click($('[data-intro-start]'));
await sleep(260);
check('intro dismissed', !$('.layer--intro'));

console.log('\nBoot');
check('desktop icons rendered', $$('#desktopIcons .desktop-icon').length === 6, String($$('#desktopIcons .desktop-icon').length));
check('taskbar rendered', $$('#taskbar .tb-btn').length >= 3);
check('clock rendered', Boolean($('#taskbar [data-clock]')));
check('wallpaper root attribute', window.document.documentElement.dataset.wall === 'bloom');
check('splash auto-hides', Boolean($('#splash.is-done')) || !$('#splash'));
check('no app errors on boot', $$('.app-error').length === 0);

console.log('\nStart menu');
click($('#taskbar [data-start]'));
await sleep(80);
check('start layer open', Boolean($('.layer--start')));
check('pinned apps rendered', $$('.start__grid .start-app').length === 10, String($$('.start__grid .start-app').length));
const startSearch = $('[data-start-search]');
input(startSearch, 'пого');
await sleep(40);
check('start search results', $$('.start-result').length > 0, String($$('.start-result').length));
click($('[data-close-layer]', $('.layer--start')));
await sleep(250);
check('start closed', !$('.layer--start'));

console.log('\nFlow');
click($('#taskbar [data-flow]'));
await sleep(80);
check('flow open', Boolean($('.layer--search')));
const flowInput = $('[data-flow-input]');
input(flowInput, 'светлая тема');
await sleep(30);
check('flow command rendered', $$('.flow-result').length > 0);
flowInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
await sleep(260);
check('flow theme command applied', window.document.documentElement.dataset.theme === 'light');
click($('#taskbar [data-flow]'));
await sleep(80);
input($('[data-flow-input]'), 'заметка smoke test');
await sleep(30);
check('flow note command rendered', $('.flow-result') !== null);
click($('.flow-result'));
await sleep(400);
check('flow note command created window', Boolean($('.window[data-app="notes"]')));
check('notes window not an error', !$('.window[data-app="notes"] .app-error'));
click($('.window[data-app="notes"] [data-win-close]'));
await sleep(260);

console.log('\nFiles');
click($('#taskbar [data-taskbar-app="files"]'));
await sleep(80);
check('files window open', Boolean($('.window[data-app="files"]')));
check('files sidebar rendered', $$('.window[data-app="files"] .files__navitem').length >= 7);
check('files grid rendered', $$('.window[data-app="files"] .file-item').length > 0);
click($('[data-go="documents"]', $('.window[data-app="files"]')));
await sleep(60);
check('files navigated to documents', $$('.window[data-app="files"] .file-item').length > 0);
let file = $('.window[data-app="files"] .file-item[data-file]');
if (file) {
  click(file);
  await sleep(60);
  check('file selected in place', $('.window[data-app="files"] .file-item[data-selected="true"]') !== null);
}
file = $('.window[data-app="files"] .file-item[data-file]');
dblclick(file);
await sleep(80);
check('file preview opens', Boolean($('.window[data-app="files"] .file-preview')));

console.log('\nSettings');
key('/', { metaKey: false });
key('Escape');
key('Escape');
await sleep(120);
click($('#taskbar [data-start]'));
await sleep(60);
click($('.start__grid [data-app="settings"]'));
await sleep(120);
check('settings window open', Boolean($('.window[data-app="settings"]')));
check('settings sections rendered', $$('.window[data-app="settings"] [data-settings-section]').length === 5);
click($('[data-theme="dark"]', $('.window[data-app="settings"]')));
await sleep(60);
check('settings theme applied', window.document.documentElement.dataset.theme === 'dark');
click($('[data-accent="pink"]', $('.window[data-app="settings"]')));
await sleep(60);
check('settings accent applied', window.document.documentElement.dataset.accent === 'pink');
click($('[data-wallpaper="mint"]', $('.window[data-app="settings"]')));
await sleep(60);
check('settings wallpaper applied', window.document.documentElement.dataset.wall === 'mint');
click($('[data-align="left"]', $('.window[data-app="settings"]')));
await sleep(60);
check('taskbar alignment applied', $('#taskbar').classList.contains('is-left'));
click($('[data-align="center"]', $('.window[data-app="settings"]')));
await sleep(60);
check('taskbar alignment restored', !$('#taskbar').classList.contains('is-left'));
click($('[data-settings-section="system"]', $('.window[data-app="settings"]')));
await sleep(60);
check('settings system section', Boolean($('[data-setting-brightness]')));
click($('[data-focus-start="25"]', $('.window[data-app="settings"]')));
await sleep(60);
check('focus started from settings', Boolean($('#taskbar .tb-focus')));

console.log('\nTerminal');
click($('#taskbar [data-start]'));
await sleep(60);
$('.start__grid') && click($('.start__grid [data-app="terminal"]'));
await sleep(120);
check('terminal window open', Boolean($('.window[data-app="terminal"]')));
const termInput = $('.window[data-app="terminal"] [data-term-input]');
input(termInput, 'neofetch');
termInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
await sleep(80);
check('terminal command output', $('.window[data-app="terminal"] .term-line--accent') !== null);
check('terminal no error', !$('.window[data-app="terminal"] .app-error'));

console.log('\nCalculator');
click($('#taskbar [data-start]'));
await sleep(60);
click($('.start__grid [data-app="calculator"]'));
await sleep(120);
check('calculator open', Boolean($('.window[data-app="calculator"]')));
const calc = $('.window[data-app="calculator"]');
click($('[data-calc="7"]', calc));
click($('[data-calc="+"]', calc));
click($('[data-calc="8"]', calc));
click($('[data-calc="="]', calc));
await sleep(40);
check('calculator result 15', $('[data-calc-result]', calc)?.textContent.trim() === '15', $('[data-calc-result]', calc)?.textContent);

console.log('\nPhotos / Weather / Calendar / Music');
for (const app of ['photos', 'weather', 'calendar', 'music']) {
  click($('#taskbar [data-start]'));
  await sleep(50);
  click($(`.start__grid [data-app="${app}"]`));
  await sleep(100);
  check(`${app} window`, Boolean($(`.window[data-app="${app}"]`)));
  check(`${app} no error`, !$(`.window[data-app="${app}"] .app-error`));
}
click($('.window[data-app="photos"] .photo-card'));
await sleep(60);
check('photo lightbox', Boolean($('.window[data-app="photos"] .photo-light')));
click($('.window[data-app="weather"] [data-city="sochi"]'));
await sleep(60);
check('weather city switches', $('.window[data-app="weather"] .weather__condition b')?.textContent.includes('Переменная'));
click($('.window[data-app="music"] [data-music-toggle]'));
await sleep(60);
check('music toggles', $('.window[data-app="music"] [data-music-toggle]') !== null);

console.log('\nPanels');
click($('#taskbar [data-taskview]'));
await sleep(80);
check('task view open', Boolean($('.layer--taskview')));
check('task view cards', $$('.tv-card').length >= 4, String($$('.tv-card').length));
click($('[data-close-layer]', $('.layer--taskview')));
await sleep(220);
click($('#taskbar [data-quick]'));
await sleep(80);
check('quick settings open', Boolean($('.layer--quick')));
click($('[data-quick-toggle="wifi"]'));
await sleep(40);
check('quick toggle works', Boolean($('.layer--quick [data-quick-toggle="wifi"]')));
click($('[data-close-layer]', $('.layer--quick')));
await sleep(220);
click($('#taskbar [data-notifications]'));
await sleep(80);
check('notification centre open', Boolean($('.layer--notifications')));
check('calendar in notification centre', Boolean($('.layer--notifications .cal-grid')));
click($('[data-close-layer]', $('.layer--notifications')));
await sleep(220);
click($('#taskbar [data-open-widgets]'));
await sleep(80);
check('widgets open', Boolean($('.layer--widgets')));
check('widgets rendered', $$('.layer--widgets .widget').length >= 6);
click($('[data-close-layer]', $('.layer--widgets')));
await sleep(220);

console.log('\nWindows');
const before = $$('.window').length;
key('d', { metaKey: true });
await sleep(80);
check('win+d minimizes windows', $$('.window.is-minimized').length === before, String($$('.window.is-minimized').length));
key('e', { metaKey: true });
await sleep(120);
check('win+e opens explorer', Boolean($('.window[data-app="files"]')));

console.log('\nLock');
key('l', { metaKey: true });
await sleep(120);
check('lock screen open', Boolean($('.layer--lock')));
click($('.lock'));
await sleep(260);
check('lock screen unlocked', !$('.layer--lock'));

console.log('\nReset');
key('i', { metaKey: true });
await sleep(120);
check('settings reopened', Boolean($('.window[data-app="settings"]')));
click($('[data-settings-section="privacy"]', $('.window[data-app="settings"]')));
await sleep(50);
const reset = $('[data-reset-all]', $('.window[data-app="settings"]'));
click(reset);
await sleep(30);
click($('[data-reset-all]', $('.window[data-app="settings"]')));
await sleep(120);
check('store reset', window.document.documentElement.dataset.theme === 'dark' && window.document.documentElement.dataset.wall === 'bloom');

console.log('\nDesktop context menu');
const desktopArea = $('#desktopArea');
desktopArea.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 240, clientY: 180 }));
await sleep(60);
check('desktop context menu opens', Boolean($('.context-menu')));
check('desktop menu has personalize', $$('.context-menu .context-item').length >= 4, String($$('.context-menu .context-item').length));
key('Escape');
await sleep(60);
check('context menu closes', !$('.context-menu'));

console.log('\nErrors');
check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
window.close();
process.exit(failures ? 1 : 0);
