// Headless smoke test: boots the launcher inside JSDOM and exercises the main
// surfaces. Run with `node scripts/smoke.mjs`.

import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const dom = new JSDOM(html, {
  url: 'http://localhost:5173/',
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
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
globalThis.getComputedStyle = window.getComputedStyle.bind(window);
globalThis.Blob = window.Blob;
globalThis.URL = window.URL;

const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const $ = (sel) => window.document.querySelector(sel);
const $$ = (sel) => [...window.document.querySelectorAll(sel)];

let failures = 0;
function check(label, condition, extra = '') {
  if (condition) {
    console.log(`  ok   ${label}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${label}${extra ? ` — ${extra}` : ''}`);
  }
}

window.localStorage.setItem('aura.launcher.v1', JSON.stringify({ introSeen: true }));

await import('../js/app.js');
await sleep(120);

console.log('\nBoot');
check('app mounted', typeof window.Aura === 'object');
check('home grid rendered', $$('#homeGrid .app').length === 8, `found ${$$('#homeGrid .app').length}`);
check('dock rendered', $$('#dock .app').length === 4);
check('dots rendered', $$('#dots button').length === 2);
check('clock rendered', Boolean($('[data-clock-big]')));
check('smart card rendered', Boolean($('.smart-card')));
check('feed rendered', $$('#feedScroll .feed-card').length >= 4);

console.log('\nSearch');
$('#searchPill').click();
await sleep(80);
check('search layer open', Boolean($('.search-layer')));
check('search quick actions rendered', $$('[data-quick-action]').length === 4, `found ${$$('[data-quick-action]').length}`);
check('search quick apps', $$('.search-apps .app').length === 8, `found ${$$('.search-apps .app').length}`);
const input = $('.search-field input');
input.value = 'пого';
input.dispatchEvent(new window.Event('input', { bubbles: true }));
await sleep(30);
check('search results visible', $$('[data-sr]').length > 0, `found ${$$('[data-sr]').length}`);
$('.search-field .search-cancel').click();
await sleep(460);
check('search closed', !$('.search-layer'));

console.log('\nDrawer');
$('#drawerHandle').click();
await sleep(80);
check('drawer layer open', Boolean($('.drawer-layer')));
check('drawer grid rendered', $$('.drawer-grid .app').length > 30, `found ${$$('.drawer-grid .app').length}`);
$('[data-filter="games"]').click();
await sleep(30);
check('category filter works', $$('.drawer-grid .app').length === 2, `found ${$$('.drawer-grid .app').length}`);
$('.drawer-grid .app').click();
await sleep(500);
check('app launch layer', Boolean($('.launch-layer')));
await sleep(900);

console.log('\nSettings');
$('[data-cmd="settings"]').click();
await sleep(500);
check('settings open', Boolean($('.settings-layer')));
check('settings controls rendered', $$('.settings-layer [data-seg]').length >= 5, `found ${$$('.settings-layer [data-seg]').length}`);
$('[data-seg="theme"][data-value="light"]').click();
await sleep(30);
check('theme applied', window.document.documentElement.dataset.theme === 'light');
$('[data-accent="sunset"]').click();
check('accent applied', window.document.documentElement.dataset.accent === 'sunset');
$('[data-wall="dusk"]').click();
check('wallpaper applied', $('#wallpaper').dataset.wall === 'dusk');
$('[data-switch="labels"]').click();
check('labels switch applied', window.document.documentElement.dataset.labels === 'off');
$('.settings-layer .close-btn').click();
await sleep(450);
check('settings closed', !$('.settings-layer'));

console.log('\nShade');
window.Aura.openShade();
await sleep(80);
check('shade open', Boolean($('.shade-layer')));
const notifCount = $$('.notif').length;
$('[data-dismiss-notification]').click();
await sleep(500);
check('notification dismissed', $$('.notif').length === notifCount - 1, `${$$('.notif').length} left`);
$('.shade-layer .close-btn').click();
await sleep(450);

console.log('\nFocus');
window.Aura.openFocus();
await sleep(100);
check('focus open', Boolean($('.focus-layer')));
$('[data-action="focus-start"]').click();
await sleep(80);
check('focus active', Boolean(window.Aura.state.focus));
check('focus banner on home', Boolean($('.focus-banner')));
check('distracting apps dimmed', $$('.app.is-muted').length > 0);
window.Aura.endFocus();
await sleep(40);
check('focus ended', !window.Aura.state.focus);

console.log('\nFeed');
window.Aura.setPage(1);
await sleep(50);
check('feed page active', $('.page--feed').classList.contains('is-active'));
const before = window.Aura.state.tasks.filter((t) => t.done).length;
$('#feedScroll [data-task]').click();
await sleep(40);
check('task toggled', window.Aura.state.tasks.filter((t) => t.done).length !== before);
$('[data-feed-home]').click();
await sleep(40);
check('feed back to home', $('.page--home').classList.contains('is-active'));

console.log('\nMusic');
const titleBefore = $('[data-music-title]').textContent;
$('[data-music-toggle]').click();
await sleep(20);
check('music toggles', $('[data-music-title]').textContent === titleBefore);

console.log('\nReset');
window.Aura.openSettings();
await sleep(60);
const resetBtn = $('[data-action="reset"]');
resetBtn.click();
await sleep(20);
resetBtn.click();
await sleep(80);
check('settings reset', window.Aura.state.settings.theme === 'dark' && window.Aura.state.settings.accent === 'mint');

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
window.close();
process.exit(failures ? 1 : 0);
