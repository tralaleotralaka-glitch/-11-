// Phone pass: verifies the mobile home, one-app-at-a-time windows and the
// same offline surfaces at 390px.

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
for (const key of ['localStorage', 'HTMLElement', 'Element', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'KeyboardEvent', 'Blob', 'URL', 'FormData']) {
  globalThis[key] = window[key];
}
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
window.matchMedia = (query) => ({
  matches: query.includes('max-width: 899px'),
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() { return false; }
});
window.HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};

window.localStorage.setItem('win11.launcher.v1', JSON.stringify({ seenIntro: true }));

const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const $ = (selector) => window.document.querySelector(selector);
const $$ = (selector) => [...window.document.querySelectorAll(selector)];
const click = (element) => {
  if (!element) throw new Error('click target is null');
  element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
};

let failures = 0;
function check(label, condition, extra = '') {
  if (condition) console.log(`  ok   ${label}`);
  else { failures += 1; console.log(`  FAIL ${label}${extra ? ` — ${extra}` : ''}`); }
}
const errors = [];
const originalError = console.error;
console.error = (...args) => { errors.push(args.map(String).join(' ')); originalError(...args); };

await import('../js/app.js');
await sleep(1150);

console.log('\nMobile boot');
check('mobile home visible', Boolean($('#mobileHome')));
check('mobile apps rendered', $$('#mobileApps .mobile-app').length === 10, String($$('#mobileApps .mobile-app').length));
check('static icons hydrated', $('.mini-net svg') !== null && $('.mobile-weather__icon svg') !== null);
check('taskbar rendered', Boolean($('#taskbar .tb-start')));

console.log('\nMobile apps');
click($('#mobileApps [data-app="weather"]'));
await sleep(180);
check('weather opened full screen', Boolean($('.window[data-app="weather"]')));
check('weather no error', !$('.window[data-app="weather"] .app-error'));
check('weather layout stack', Boolean($('.window[data-app="weather"] .weather__hero')));
click($('#mobileApps [data-app="notes"]'));
await sleep(180);
check('notes replaces weather on phone', Boolean($('.window[data-app="notes"]')) && !$('.window[data-app="weather"]'));
check('phone notes list visible', Boolean($('.notes__list')));

console.log('\nMobile shell');
click($('#taskbar [data-start]'));
await sleep(90);
check('start opens on phone', Boolean($('.layer--start')));
check('start pinned', $$('.start__grid .start-app').length === 10);
click($('[data-close-layer]', $('.layer--start')));
await sleep(250);
click($('#mobileHome [data-flow]'));
await sleep(90);
check('flow opens on phone', Boolean($('.layer--search')));
click($('#taskbar [data-flow]'));
await sleep(250);
check('flow toggles closed on phone', !$('.layer--search'));
click($('#taskbar [data-taskview]'));
await sleep(90);
check('task view opens on phone', Boolean($('.layer--taskview')));
click($('[data-close-layer]', $('.layer--taskview')));
await sleep(250);

console.log('\nMobile reset');
click($('#mobileApps [data-app="settings"]'));
await sleep(180);
check('settings opens on phone', Boolean($('.window[data-app="settings"]')));
click($('[data-settings-section="privacy"]', $('.window[data-app="settings"]')));
await sleep(50);
click($('[data-reset-all]', $('.window[data-app="settings"]')));
await sleep(30);
click($('[data-reset-all]', $('.window[data-app="settings"]')));
await sleep(100);
check('reset works on phone', window.document.documentElement.dataset.wall === 'bloom');

console.log('\nErrors');
check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(failures ? `\n${failures} check(s) failed` : '\nAll mobile checks passed');
window.close();
process.exit(failures ? 1 : 0);
