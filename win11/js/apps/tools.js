import { ACCENTS, APPS, FILES, FOLDERS, SHORTCUTS, WALLPAPERS } from '../data.js';
import { icon } from '../icons.js';
import {
  state, setSetting, startFocus, update
} from '../store.js';
import { $, escapeHtml, formatTime, toast, uid } from '../ui.js';
import { openWindow } from '../windows.js';
import { openLockScreen } from '../panels.js';

/* --------------------------------------------------------------------------
   Terminal
   -------------------------------------------------------------------------- */

const TERM_COMMANDS = [
  'help', 'ls', 'cd', 'pwd', 'cat', 'open', 'theme', 'wall', 'accent', 'focus',
  'notify', 'clear', 'date', 'whoami', 'echo', 'neofetch', 'about', 'exit'
];

export function renderTerminal(win) {
  win.termState = {
    lines: [
      { type: 'muted', text: 'Win11 Launcher · Terminal 1.0' },
      { type: 'muted', text: 'Введите help, чтобы увидеть команды.' },
      { type: 'blank', text: '' }
    ],
    cwd: 'root',
    history: [],
    historyIndex: -1
  };

  function pathOf(id) {
    const chain = [];
    let current = FOLDERS[id];
    while (current) { chain.unshift(current.name); current = current.parent ? FOLDERS[current.parent] : null; }
    return `/${chain.join('/')}`;
  }

  function promptPath() {
    const p = pathOf(win.termState.cwd);
    return p === '/' ? '~' : `~${p}`;
  }

  function shell() {
    return `
      <div class="terminal">
        <div class="terminal__tabs">
          <span class="terminal__tab is-active">${icon('terminal', 11)} PowerShell</span>
          <span class="terminal__tab">${icon('terminal', 11)} cmd</span>
          <span class="terminal__spacer"></span>
          <span class="terminal__badge">localhost · офлайн</span>
        </div>
        <div class="terminal__screen" data-term-screen>
          ${win.termState.lines.map((line) => lineMarkup(line)).join('')}
          <div class="term-prompt">
            <span class="term-prompt__user">alex@win11</span><span class="term-prompt__sep">:</span><span class="term-prompt__path">${escapeHtml(promptPath())}</span><span class="term-prompt__sep">$</span>
            <input class="term-input" type="text" data-term-input autocomplete="off" spellcheck="false" aria-label="Команда терминала">
          </div>
        </div>
        <div class="terminal__foot"><span>${icon('keyboard', 11)} help · Tab · ↑↓ история</span><span>UTF-8 · LF</span></div>
      </div>
    `;
  }

  function lineMarkup(line) {
    if (line.type === 'blank') return '<div class="term-line term-line--blank"></div>';
    if (line.type === 'command') {
      return `<div class="term-line term-line--cmd"><span class="term-prompt__user">alex@win11</span><span class="term-prompt__sep">:</span><span class="term-prompt__path">${escapeHtml(line.path)}</span><span class="term-prompt__sep">$</span> ${escapeHtml(line.text)}</div>`;
    }
    return `<div class="term-line term-line--${line.type || 'out'}">${escapeHtml(line.text)}</div>`;
  }

  function scrollBottom() {
    const screen = $('[data-term-screen]', win.body);
    if (screen) screen.scrollTop = screen.scrollHeight;
  }

  function render() {
    win.body.innerHTML = shell();
    const input = $('[data-term-input]', win.body);
    input?.focus({ preventScroll: true });
    scrollBottom();
  }

  function push(...lines) {
    win.termState.lines.push(...lines);
  }

  function out(text, type = 'out') {
    push({ type, text });
  }

  function findFolder(token) {
    const normalized = token.replace(/^\.\//, '').replace(/\/$/, '').toLowerCase();
    if (!normalized) return null;
    const folder = Object.values(FOLDERS).find((entry) =>
      entry.id === normalized || entry.name.toLowerCase() === normalized || entry.name.toLowerCase().startsWith(normalized)
    );
    return folder || null;
  }

  function execute(raw) {
    const line = raw.trim();
    const path = promptPath();
    push({ type: 'command', text: line, path });
    if (!line) return;

    const [command, ...rest] = line.split(/\s+/);
    const arg = rest.join(' ');
    const cmd = command.toLowerCase();
    win.termState.history.push(line);
    win.termState.historyIndex = win.termState.history.length;

    if (cmd === 'help') {
      out('Доступные команды:');
      out('  ls                — содержимое папки');
      out('  cd <папка|..|~>   — перейти');
      out('  pwd               — текущий путь');
      out('  cat <файл>        — прочитать текстовый файл');
      out('  open <приложение> — запустить приложение');
      out('  theme dark|light  — сменить тему');
      out('  wall <обои>       — сменить обои');
      out('  accent <цвет>     — сменить акцент');
      out('  focus <минуты>    — запустить фокус');
      out('  notify <текст>    — добавить уведомление');
      out('  neofetch          — о системе');
      out('  clear             — очистить экран');
      out('  exit              — закрыть терминал');
    } else if (cmd === 'ls' || cmd === 'dir') {
      const folders = Object.values(FOLDERS).filter((folder) => folder.parent === win.termState.cwd);
      const files = FILES.filter((file) => file.parent === win.termState.cwd);
      if (!folders.length && !files.length) out('  (пусто)');
      folders.forEach((folder) => out(`  ${folder.name}/`, 'dir'));
      files.forEach((file) => out(`  ${file.name}${file.size ? `   ${file.size}` : ''}`));
    } else if (cmd === 'cd') {
      if (!arg || arg === '~' || arg === '/') win.termState.cwd = 'root';
      else if (arg === '..') {
        const parent = FOLDERS[win.termState.cwd]?.parent;
        if (parent) win.termState.cwd = parent; else out('Уже в корне.', 'error');
      } else {
        const folder = findFolder(arg);
        if (folder) win.termState.cwd = folder.id;
        else out(`cd: ${arg}: папка не найдена`, 'error');
      }
    } else if (cmd === 'pwd') {
      out(pathOf(win.termState.cwd));
    } else if (cmd === 'cat' || cmd === 'type') {
      const file = FILES.find((entry) => entry.name.toLowerCase() === arg.toLowerCase());
      if (!file) out(`cat: ${arg || '?'}: файл не найден`, 'error');
      else if (file.type !== 'text' && file.type !== 'code') out(`cat: ${file.name}: бинарный файл`, 'error');
      else out(file.content || '(пусто)');
    } else if (cmd === 'open' || cmd === 'start') {
      const needle = arg.toLowerCase();
      if (!needle) {
        out('open: укажите приложение, например open файлы', 'error');
      } else {
        const app = APPS.find((entry) => entry.name.toLowerCase().includes(needle) || entry.id === needle);
        if (!app) out(`open: ${arg}: приложение не найдено`, 'error');
        else { out(`Запускаю ${app.name}…`, 'ok'); openWindow(app.id); }
      }
    } else if (cmd === 'theme') {
      if (arg === 'dark' || arg === 'light') { setSetting('theme', arg); out(`Тема: ${arg === 'dark' ? 'тёмная' : 'светлая'}`, 'ok'); }
      else out('Использование: theme dark|light', 'error');
    } else if (cmd === 'wall' || cmd === 'wallpaper') {
      const target = WALLPAPERS.find((wall) => wall.id === arg || wall.name.toLowerCase() === arg.toLowerCase())
        || WALLPAPERS[Number(arg) - 1];
      if (target) { setSetting('wallpaper', target.id); out(`Обои: ${target.name}`, 'ok'); }
      else out(`Обои: ${WALLPAPERS.map((wall) => wall.name).join(', ')}`, 'error');
    } else if (cmd === 'accent') {
      const accent = ACCENTS.find((entry) => entry.id === arg || entry.name.toLowerCase().startsWith(arg.toLowerCase()));
      if (accent) { setSetting('accent', accent.id); out(`Акцент: ${accent.name}`, 'ok'); }
      else out(`Акцент: ${ACCENTS.map((entry) => entry.name).join(', ')}`, 'error');
    } else if (cmd === 'focus') {
      const minutes = Math.max(1, Math.min(480, Number(arg) || 25));
      startFocus(minutes);
      out(`Фокус на ${minutes} мин. Уведомления подождут.`, 'ok');
    } else if (cmd === 'notify') {
      if (!arg) out('notify: нужен текст', 'error');
      else {
        update((s) => {
          s.notifications.unshift({ id: uid('notif'), title: 'Терминал', body: arg, time: formatTime(), icon: 'terminal', tone: 'blue' });
        }, 'notifications');
        out('Уведомление отправлено.', 'ok');
      }
    } else if (cmd === 'clear' || cmd === 'cls') {
      win.termState.lines = [];
    } else if (cmd === 'date') {
      out(new Date().toLocaleString('ru-RU'));
    } else if (cmd === 'whoami') {
      out('alex · локальный пользователь · без аккаунта');
    } else if (cmd === 'echo') {
      out(arg);
    } else if (cmd === 'neofetch') {
      out('        ▄▄▄▄▄▄▄▄        alex@win11', 'accent');
      out('     ▄██████████████▄     ----------', 'accent');
      out('   ████████████████████   OS: Win11 Launcher 1.0', 'accent');
      out('  ████████      ████████  Shell: PowerShell (concept)', 'accent');
      out('  ████████      ████████  Theme: Fluent / ' + state.theme, 'accent');
      out('   ████████████████████   Accent: ' + state.accent, 'accent');
      out('     ▀██████████████▀     Res: ' + window.innerWidth + '×' + window.innerHeight, 'accent');
      out('        ▀▀▀▀▀▀▀▀        Uptime: этот сеанс', 'accent');
    } else if (cmd === 'about') {
      out('Win11 Launcher · концепт Fluent Design. Полностью офлайн, без аккаунтов.', 'ok');
    } else if (cmd === 'exit') {
      win.close();
      return;
    } else {
      out(`${command}: команда не найдена. Введите help.`, 'error');
    }
    push({ type: 'blank', text: '' });
  }

  win.body.addEventListener('keydown', (event) => {
    if (!event.target.matches('[data-term-input]')) return;
    const input = event.target;
    if (event.key === 'Enter') {
      event.preventDefault();
      execute(input.value);
      render();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const { history, historyIndex } = win.termState;
      if (!history.length) return;
      win.termState.historyIndex = Math.max(0, historyIndex - 1);
      input.value = history[win.termState.historyIndex] || '';
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const { history } = win.termState;
      win.termState.historyIndex = Math.min(history.length, win.termState.historyIndex + 1);
      input.value = history[win.termState.historyIndex] || '';
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const value = input.value.trim();
      if (!value.includes(' ')) {
        const match = TERM_COMMANDS.find((command) => command.startsWith(value));
        if (match) input.value = `${match} `;
      } else {
        const [command, ...rest] = value.split(/\s+/);
        const partial = rest.join(' ');
        if (command === 'cd' || command === 'open') {
          const pool = command === 'cd'
            ? Object.values(FOLDERS).map((folder) => folder.name)
            : APPS.map((app) => app.name);
          const match = pool.find((name) => name.toLowerCase().startsWith(partial.toLowerCase()));
          if (match) input.value = `${command} ${match}`;
        }
      }
      return;
    }
    if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      win.termState.lines = [];
      render();
    }
  });

  win.body.addEventListener('click', () => {
    $('[data-term-input]', win.body)?.focus({ preventScroll: true });
  });

  render();
  return { html: '' };
}

/* --------------------------------------------------------------------------
   Calculator
   -------------------------------------------------------------------------- */

export function renderCalculator(win) {
  win.calcState = { expression: '', result: '0', history: [], evaluated: false };

  function shell() {
    return `
      <div class="calc">
        <div class="calc__display">
          <span class="calc__expression" data-calc-expression>${escapeHtml(win.calcState.expression || ' ')}</span>
          <span class="calc__result" data-calc-result>${escapeHtml(win.calcState.result)}</span>
        </div>
        <div class="calc__keys">
          <button class="calc-key calc-key--fn" type="button" data-calc="AC">AC</button>
          <button class="calc-key calc-key--fn" type="button" data-calc="back">${icon('arrowLeft', 15)}</button>
          <button class="calc-key calc-key--fn" type="button" data-calc="%">%</button>
          <button class="calc-key calc-key--op" type="button" data-calc="÷">÷</button>
          <button class="calc-key" type="button" data-calc="7">7</button>
          <button class="calc-key" type="button" data-calc="8">8</button>
          <button class="calc-key" type="button" data-calc="9">9</button>
          <button class="calc-key calc-key--op" type="button" data-calc="×">×</button>
          <button class="calc-key" type="button" data-calc="4">4</button>
          <button class="calc-key" type="button" data-calc="5">5</button>
          <button class="calc-key" type="button" data-calc="6">6</button>
          <button class="calc-key calc-key--op" type="button" data-calc="−">−</button>
          <button class="calc-key" type="button" data-calc="1">1</button>
          <button class="calc-key" type="button" data-calc="2">2</button>
          <button class="calc-key" type="button" data-calc="3">3</button>
          <button class="calc-key calc-key--op" type="button" data-calc="+">+</button>
          <button class="calc-key" type="button" data-calc="±">±</button>
          <button class="calc-key" type="button" data-calc="0">0</button>
          <button class="calc-key" type="button" data-calc=".">,</button>
          <button class="calc-key calc-key--equals" type="button" data-calc="=">=</button>
        </div>
        <div class="calc__history">
          <span class="calc__history-title">История</span>
          ${win.calcState.history.length ? win.calcState.history.slice(0, 4).map((entry) => `
            <button class="calc-history-row" type="button" data-calc-reuse="${escapeHtml(entry.expression)}">
              <span>${escapeHtml(entry.expression)}</span><b>= ${escapeHtml(entry.result)}</b>
            </button>
          `).join('') : '<span class="calc__history-empty">Пока пусто</span>'}
        </div>
      </div>
    `;
  }

  function evaluate(expression) {
    const cleaned = expression
      .replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').replace(/,(?=\d)/g, '.')
      .replace(/%/g, '/100');
    if (!cleaned.trim()) return null;
    if (!/^[0-9+\-*/().\s]+$/.test(cleaned)) throw new Error('bad expression');
    if (/[+\-*/.]$/.test(cleaned)) throw new Error('incomplete');
    // eslint-disable-next-line no-new-func
    const value = Function(`"use strict"; return (${cleaned});`)();
    if (!Number.isFinite(value)) throw new Error('not finite');
    return value;
  }

  function formatNumber(value) {
    const rounded = Math.round(value * 1e10) / 1e10;
    const text = String(rounded);
    if (text.length > 14) return rounded.toExponential(7).replace('.', ',');
    return text.replace('.', ',');
  }

  function updateDisplay() {
    const expression = $('[data-calc-expression]', win.body);
    const result = $('[data-calc-result]', win.body);
    if (expression) expression.textContent = (win.calcState.expression || ' ').replaceAll('.', ',');
    if (result) result.textContent = win.calcState.result;
  }

  function press(key) {
    const s = win.calcState;
    if (key === 'AC') { s.expression = ''; s.result = '0'; s.evaluated = false; updateDisplay(); return; }
    if (key === 'back') { s.expression = s.expression.slice(0, -1); s.evaluated = false; preview(); return; }
    if (key === '=') {
      try {
        const value = evaluate(s.expression);
        if (value === null) return;
        const formatted = formatNumber(value);
        s.history.unshift({ expression: s.expression, result: formatted });
        s.result = formatted;
        s.evaluated = true;
        updateDisplay();
        refreshHistory();
      } catch (error) {
        s.result = 'Ошибка';
        updateDisplay();
      }
      return;
    }
    if (key === '±') {
      if (s.expression.startsWith('-')) s.expression = s.expression.slice(1);
      else if (s.expression) s.expression = `-${s.expression}`;
      preview();
      return;
    }
    if (s.evaluated && /[0-9.]/.test(key)) { s.expression = ''; s.result = '0'; s.evaluated = false; }
    if (s.evaluated && /[+\-×÷%]/.test(key)) s.evaluated = false;
    const last = s.expression.slice(-1);
    if (/[+\-×÷/%]/.test(key) && /[+\-×÷/%]/.test(last)) s.expression = s.expression.slice(0, -1);
    if (key === '.' || key === ',') {
      const tail = s.expression.split(/[+\-×÷/%]/).pop();
      if (tail.includes('.')) return;
      s.expression += tail === '' ? '0.' : '.';
    } else {
      s.expression += key;
    }
    preview();
  }

  function preview() {
    const s = win.calcState;
    try {
      const value = evaluate(s.expression);
      s.result = value === null ? '0' : formatNumber(value);
    } catch (error) {
      s.result = '…';
    }
    updateDisplay();
  }

  function refreshHistory() {
    const box = $('.calc__history', win.body);
    if (box) box.outerHTML = `
      <div class="calc__history">
        <span class="calc__history-title">История</span>
        ${win.calcState.history.slice(0, 4).map((entry) => `
          <button class="calc-history-row" type="button" data-calc-reuse="${escapeHtml(entry.expression)}">
            <span>${escapeHtml(entry.expression)}</span><b>= ${escapeHtml(entry.result)}</b>
          </button>
        `).join('') || '<span class="calc__history-empty">Пока пусто</span>'}
      </div>`;
  }

  win.body.addEventListener('click', (event) => {
    const key = event.target.closest('[data-calc]');
    if (key) { press(key.dataset.calc); return; }
    const reuse = event.target.closest('[data-calc-reuse]');
    if (reuse) {
      win.calcState.expression = reuse.dataset.calcReuse;
      win.calcState.evaluated = false;
      preview();
    }
  });

  win.el.addEventListener('keydown', (event) => {
    if (event.target.matches('input, textarea')) return;
    const map = { Enter: '=', '=': '=', Backspace: 'back', Escape: 'AC', Delete: 'AC', ',': '.', '.': '.', '/': '÷', '*': '×', '-': '−', '+': '+' };
    if (/^[0-9]$/.test(event.key)) { event.preventDefault(); event.stopPropagation(); press(event.key); return; }
    if (map[event.key]) { event.preventDefault(); event.stopPropagation(); press(map[event.key]); }
  });

  win.body.innerHTML = shell();
  win.el.setAttribute('tabindex', '-1');
  window.setTimeout(() => win.el.focus({ preventScroll: true }), 30);
  win.el.addEventListener('pointerdown', () => {
    window.setTimeout(() => win.el.focus({ preventScroll: true }), 0);
  });
  return { html: '' };
}

/* --------------------------------------------------------------------------
   About
   -------------------------------------------------------------------------- */

export function renderAbout(win) {
  function shell() {
    return `
      <div class="about">
        <div class="about__hero">
          <div class="about__logo">${icon('grid', 40)}</div>
          <span class="about__eyebrow">Fluent concept · 2026</span>
          <h2>Win11 Launcher</h2>
          <p>Рабочий стол, окна, Flow-команды и приложения — в браузере, без сети и аккаунтов. Не эмулятор Windows, а самостоятельный лаунчер, вдохновлённый Fluent Design.</p>
          <div class="about__badges"><span class="pill">v1.0.0</span><span class="pill">офлайн</span><span class="pill">local-first</span><span class="pill">open concept</span></div>
          <div class="about__actions">
            <button class="btn btn--primary" type="button" data-about-settings>${icon('settings', 13)} Настроить</button>
            <button class="btn" type="button" data-about-terminal>${icon('terminal', 13)} Терминал</button>
            <button class="btn" type="button" data-about-lock>${icon('lock', 13)} Заблокировать</button>
          </div>
        </div>

        <div class="about__stats">
          <div><b>${APPS.length}</b><span>приложений</span></div>
          <div><b>${SHORTCUTS.length}</b><span>горячих клавиш</span></div>
          <div><b>0</b><span>сетевых запросов</span></div>
          <div><b>100%</b><span>локально</span></div>
        </div>

        <div class="about__grid">
          <section class="about__card">
            <h3>${icon('sparkles', 14)} Что внутри</h3>
            <ul class="about__list">
              <li>${icon('window', 13)} Окна: перетаскивание, ресайз, снэп, максимизация</li>
              <li>${icon('search', 13)} Flow: поиск и команды на естественном языке</li>
              <li>${icon('taskview', 13)} Обзор окон и виртуальные рабочие столы</li>
              <li>${icon('files', 13)} Проводник, заметки, календарь и терминал</li>
              <li>${icon('palette', 13)} Темы, акценты, обои и Mica-прозрачность</li>
              <li>${icon('shield', 13)} Всё хранится в localStorage, без аналитики</li>
            </ul>
          </section>
          <section class="about__card">
            <h3>${icon('keyboard', 14)} Горячие клавиши</h3>
            <div class="about__shortcuts">
              ${SHORTCUTS.slice(0, 7).map(([keys, label]) => `<div><span>${escapeHtml(label)}</span><kbd>${escapeHtml(keys)}</kbd></div>`).join('')}
            </div>
            <p class="about__note">Полный список — в Параметрах → О программе.</p>
          </section>
        </div>

        <div class="about__fine">
          <span>${icon('info', 12)} Демо-данные: погода, рынок и батарея — иллюстративные.</span>
          <span>Не связано с Microsoft. Название используется как обозначение концепта.</span>
        </div>
      </div>
    `;
  }

  win.body.innerHTML = shell();

  win.body.addEventListener('click', (event) => {
    if (event.target.closest('[data-about-settings]')) { win.close(); openWindow('settings'); return; }
    if (event.target.closest('[data-about-terminal]')) { openWindow('terminal'); return; }
    if (event.target.closest('[data-about-lock]')) { openLockScreen(); }
  });

  return { html: '' };
}
