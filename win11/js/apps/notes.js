import { icon } from '../icons.js';
import { state, addNote, updateNote, removeNote } from '../store.js';
import { $, escapeHtml, formatShortDate, toast, uid } from '../ui.js';

export function renderNotes(win) {
  win.notesState = {
    selected: win.payload.noteId || state.notes[0]?.id || null,
    search: '',
    savedAt: 0
  };
  let saveTimer = 0;

  win.receive = (payload = {}) => {
    if (payload.noteId && state.notes.some((note) => note.id === payload.noteId)) {
      win.notesState.selected = payload.noteId;
      render();
    }
  };

  const selectedNote = () => state.notes.find((note) => note.id === win.notesState.selected) || null;

  function filtered() {
    const query = win.notesState.search.trim().toLowerCase();
    if (!query) return state.notes;
    return state.notes.filter((note) => `${note.title} ${note.body}`.toLowerCase().includes(query));
  }

  function listMarkup() {
    const notes = filtered();
    if (!notes.length) {
      return `<div class="notes-empty-list">${icon('search', 16)}<span>${win.notesState.search ? 'Ничего не найдено' : 'Пока нет заметок'}</span></div>`;
    }
    return notes.map((note) => `
      <button class="note-item${note.id === win.notesState.selected ? ' is-active' : ''}" type="button" data-note="${note.id}">
        <b>${escapeHtml(note.title || 'Без названия')}</b>
        <span>${escapeHtml((note.body || '').replace(/\s+/g, ' ').slice(0, 62) || 'Пустая заметка')}</span>
        <time>${formatShortDate(new Date(note.updated || Date.now()))}</time>
      </button>
    `).join('');
  }

  function editorMarkup() {
    const note = selectedNote();
    if (!note) {
      return `
        <div class="notes-empty-editor">
          ${icon('notes', 40)}
          <b>${state.notes.length ? 'Выберите заметку' : 'Чистый лист'}</b>
          <span>${state.notes.length ? 'Список слева — всё сохраняется автоматически.' : 'Создайте первую заметку: мысли, списки, идеи. Всё останется на устройстве.'}</span>
          <button class="btn btn--primary btn--sm" type="button" data-note-new>${icon('plus', 12)} Новая заметка</button>
        </div>
      `;
    }
    const words = (note.body || '').trim() ? (note.body.trim().split(/\s+/).length) : 0;
    return `
      <div class="note-editor">
        <div class="note-editor__bar">
          <span class="note-editor__saved" data-note-saved>${icon('check', 11)} Сохранено локально</span>
          <span class="note-editor__count" data-note-count>${words} слов</span>
          <button class="icon-btn" type="button" data-note-delete title="Удалить заметку" aria-label="Удалить заметку">${icon('trash', 14)}</button>
        </div>
        <input class="note-editor__title" type="text" value="${escapeHtml(note.title)}" placeholder="Заголовок" data-note-title aria-label="Заголовок заметки">
        <textarea class="note-editor__body" placeholder="Пишите свободно…" data-note-body aria-label="Текст заметки">${escapeHtml(note.body)}</textarea>
        <div class="note-editor__foot">
          <span>${icon('lock', 10)} Локально</span>
          <span>${formatShortDate(new Date(note.updated || Date.now()))}</span>
        </div>
      </div>
    `;
  }

  function shell() {
    return `
      <div class="notes">
        <aside class="notes__list">
          <div class="notes__head">
            <div><b>Заметки</b><span>${state.notes.length} заметок</span></div>
            <button class="btn btn--primary btn--icon" type="button" data-note-new aria-label="Новая заметка">${icon('plus', 14)}</button>
          </div>
          <label class="notes__search">${icon('search', 12)}<input type="text" value="${escapeHtml(win.notesState.search)}" placeholder="Поиск" data-note-search aria-label="Поиск заметок"></label>
          <div class="notes__items" data-note-items>${listMarkup()}</div>
          <div class="notes__foot">${icon('cloud', 11)} Автосохранение включено</div>
        </aside>
        <section class="notes__main" data-note-editor>${editorMarkup()}</section>
      </div>
    `;
  }

  function render() {
    win.body.innerHTML = shell();
  }

  function refreshList() {
    const items = $('[data-note-items]', win.body);
    if (items) items.innerHTML = listMarkup();
    const count = win.body.querySelector('.notes__head span');
    if (count) count.textContent = `${state.notes.length} заметок`;
  }

  function refreshMeta() {
    const note = selectedNote();
    const words = note?.body.trim() ? note.body.trim().split(/\s+/).length : 0;
    const count = $('[data-note-count]', win.body);
    if (count) count.textContent = `${words} слов`;
    const saved = $('[data-note-saved]', win.body);
    if (saved) saved.innerHTML = `${icon('check', 11)} Сохранено локально`;
    refreshList();
  }

  win.body.addEventListener('click', (event) => {
    if (event.target.closest('[data-note-new]')) {
      const note = addNote({
        id: uid('note'),
        title: 'Новая заметка',
        body: '',
        updated: Date.now()
      });
      win.notesState.selected = note.id;
      render();
      window.setTimeout(() => $('[data-note-title]', win.body)?.select?.(), 30);
      return;
    }
    const item = event.target.closest('[data-note]');
    if (item) {
      win.notesState.selected = item.dataset.note;
      render();
      return;
    }
    if (event.target.closest('[data-note-delete]')) {
      const note = selectedNote();
      if (!note) return;
      removeNote(note.id);
      win.notesState.selected = state.notes[0]?.id || null;
      render();
      toast({ title: 'Заметка удалена', body: note.title, iconName: 'trash', tone: 'rose' });
    }
  });

  win.body.addEventListener('input', (event) => {
    if (event.target.matches('[data-note-search]')) {
      win.notesState.search = event.target.value;
      refreshList();
      return;
    }
    if (!event.target.matches('[data-note-title], [data-note-body]')) return;
    const note = selectedNote();
    if (!note) return;
    const patch = event.target.matches('[data-note-title]')
      ? { title: event.target.value }
      : { body: event.target.value };
    updateNote(note.id, patch);
    const saved = $('[data-note-saved]', win.body);
    if (saved) saved.innerHTML = `${icon('refresh', 11)} Сохраняю…`;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      const current = $('[data-note-saved]', win.body);
      if (current) current.innerHTML = `${icon('check', 11)} Сохранено локально`;
      refreshMeta();
    }, 450);
    const count = $('[data-note-count]', win.body);
    const text = event.target.matches('[data-note-body]') ? event.target.value : note.body;
    if (count) count.textContent = `${text.trim() ? text.trim().split(/\s+/).length : 0} слов`;
  });

  win.cleanup = () => window.clearTimeout(saveTimer);

  render();
  return { html: '' };
}
