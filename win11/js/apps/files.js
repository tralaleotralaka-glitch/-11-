import { FILES, FOLDERS, PHOTO_MAP, RECYCLE } from '../data.js';
import { icon } from '../icons.js';
import { $, $$, escapeHtml, isMobile, toast, uid } from '../ui.js';
import { showContextMenu } from '../panels.js';

const SIDEBAR = [
  ['root', 'Этот компьютер', 'pc'],
  ['desktop', 'Рабочий стол', 'desktop'],
  ['documents', 'Документы', 'document'],
  ['downloads', 'Загрузки', 'download'],
  ['pictures', 'Изображения', 'image'],
  ['music', 'Музыка', 'music'],
  ['projects', 'Проекты', 'folder'],
  ['bin', 'Корзина', 'bin']
];

export function renderFiles(win) {
  const initial = win.payload.select
    ? FILES.find((file) => file.id === win.payload.select || file.name === win.payload.select)
    : null;
  win.fs = {
    folder: win.payload.folder && FOLDERS[win.payload.folder] ? win.payload.folder : 'root',
    history: [],
    future: [],
    search: win.payload.search || '',
    view: 'grid',
    sort: 'name',
    selected: initial?.name || null,
    preview: initial && initial.type !== 'folder' ? initial : null,
    newFolder: false
  };

  win.receive = (payload = {}) => {
    if (payload.folder && FOLDERS[payload.folder]) navigate(payload.folder, { push: true });
    if (payload.select) {
      const item = findItem(payload.select);
      if (item) {
        fs().selected = item.name;
        fs().preview = item.type === 'folder' ? null : item;
        render();
      }
    }
    if (payload.search !== undefined) {
      fs().search = payload.search;
      render();
    } else if (!payload.folder && !payload.select) render();
  };

  const fs = () => win.fs;

  function navigate(folder, { push = true } = {}) {
    const state = fs();
    if (!FOLDERS[folder]) return;
    if (push && state.folder !== folder) {
      state.history.push(state.folder);
      state.future = [];
    }
    state.folder = folder;
    state.selected = null;
    state.preview = null;
    state.newFolder = false;
    state.search = '';
    render();
  }

  function back() {
    const state = fs();
    if (!state.history.length) return;
    state.future.push(state.folder);
    state.folder = state.history.pop();
    state.selected = null;
    state.preview = null;
    state.search = '';
    render();
  }

  function forward() {
    const state = fs();
    if (!state.future.length) return;
    state.history.push(state.folder);
    state.folder = state.future.pop();
    state.selected = null;
    state.preview = null;
    state.search = '';
    render();
  }

  function up() {
    const state = fs();
    const parent = FOLDERS[state.folder]?.parent;
    if (parent) navigate(parent);
    else if (state.folder !== 'root') navigate('root');
  }

  function chain(folderId) {
    const out = [];
    let current = FOLDERS[folderId];
    while (current) {
      out.unshift(current);
      current = current.parent ? FOLDERS[current.parent] : null;
    }
    return out;
  }

  function items() {
    const state = fs();
    if (state.folder === 'bin') return [];
    const query = state.search.trim().toLowerCase();
    const childFolders = Object.values(FOLDERS)
      .filter((folder) => folder.parent === state.folder && folder.id !== 'bin')
      .map((folder) => ({ ...folder, isFolder: true }));
    const childFiles = FILES.filter((file) => file.parent === state.folder);
    let all = [...childFolders, ...childFiles];
    if (query) {
      const pool = state.folder === 'root' ? FILES : childFiles;
      all = pool.filter((file) => file.name.toLowerCase().includes(query) || folderName(file.parent).toLowerCase().includes(query));
    }
    all.sort((a, b) => {
      const aFolder = a.isFolder || a.type === 'folder';
      const bFolder = b.isFolder || b.type === 'folder';
      if (aFolder !== bFolder) return aFolder ? -1 : 1;
      if (state.sort === 'date') {
        return String(a.modified || '').localeCompare(String(b.modified || ''), 'ru');
      }
      return a.name.localeCompare(b.name, 'ru');
    });
    return all;
  }

  function folderName(id) {
    return FOLDERS[id]?.name || '';
  }

  function shell() {
    const state = fs();
    const isBin = state.folder === 'bin';
    const crumbs = isBin ? [{ id: 'bin', name: 'Корзина' }] : chain(state.folder);
    const list = items();
    return `
      <div class="files">
        <aside class="files__nav">
          <div class="files__nav-group">
            ${SIDEBAR.slice(0, 1).map(([id, name, iconName]) => navItem(id, name, iconName, state)).join('')}
          </div>
          <div class="files__nav-label">Быстрый доступ</div>
          <div class="files__nav-group">
            ${SIDEBAR.slice(1, -1).map(([id, name, iconName]) => navItem(id, name, iconName, state)).join('')}
          </div>
          <div class="files__nav-sep"></div>
          <div class="files__nav-group">
            ${SIDEBAR.slice(-1).map(([id, name, iconName]) => navItem(id, name, iconName, state)).join('')}
          </div>
          <div class="files__storage">
            <div class="files__storage-head"><span>Диск C:</span><b>74 ГБ свободно</b></div>
            <div class="files__storage-bar"><i></i></div>
            <span>128 ГБ · занято 54 ГБ</span>
          </div>
        </aside>

        <section class="files__main">
          <div class="files__toolbar">
            <div class="files__navbtns">
              <button class="icon-btn" type="button" data-fs-back aria-label="Назад" ${state.history.length ? '' : 'disabled'}>${icon('arrowLeft', 15)}</button>
              <button class="icon-btn" type="button" data-fs-forward aria-label="Вперёд" ${state.future.length ? '' : 'disabled'}>${icon('arrowRight', 15)}</button>
              <button class="icon-btn" type="button" data-fs-up aria-label="Вверх" ${state.folder === 'root' || isBin ? 'disabled' : ''}>${icon('arrowUp', 15)}</button>
            </div>
            <div class="files__crumbs">
              ${crumbs.map((folder, index) => `
                <button type="button" data-crumb="${folder.id}" ${index === crumbs.length - 1 ? 'class="is-current"' : ''}>${escapeHtml(folder.name)}</button>
                ${index < crumbs.length - 1 ? `<span>${icon('chevronRight', 10)}</span>` : ''}
              `).join('')}
            </div>
            <label class="files__search">
              ${icon('search', 13)}
              <input type="text" data-fs-search value="${escapeHtml(state.search)}" placeholder="Поиск" aria-label="Поиск в папке">
            </label>
            <div class="files__actions">
              <button class="icon-btn" type="button" data-fs-view title="${state.view === 'grid' ? 'Списком' : 'Плиткой'}" aria-label="Вид">${icon(state.view === 'grid' ? 'list' : 'grid', 15)}</button>
              <button class="icon-btn" type="button" data-fs-sort title="Сортировка" aria-label="Сортировка">${icon('sort', 15)}</button>
              <button class="btn btn--sm" type="button" data-fs-new ${isBin ? 'disabled' : ''}>${icon('plus', 12)} Создать</button>
            </div>
          </div>

          ${state.newFolder ? `
            <form class="files__new" data-fs-new-form>
              ${icon('folder', 14)}
              <input type="text" name="name" placeholder="Имя папки" data-fs-new-input autocomplete="off">
              <button class="btn btn--primary btn--sm" type="submit">Создать</button>
              <button class="btn btn--ghost btn--sm" type="button" data-fs-new-cancel>Отмена</button>
            </form>
          ` : ''}

          <div class="files__content" data-fs-content>
            ${contentMarkup(list, isBin)}
          </div>
          <div class="files__status">
            <span>${isBin ? `${RECYCLE.length} элементов` : `${list.length} элементов`}</span>
            ${state.selected ? `<span>Выбрано: ${escapeHtml(state.selected)}</span>` : `<span>${state.view === 'grid' ? 'Плитка' : 'Список'} · по ${state.sort === 'name' ? 'имени' : 'дате'}</span>`}
          </div>
        </section>
        ${state.preview ? previewMarkup(state.preview) : ''}
      </div>
    `;
  }

  function navItem(id, name, iconName, state) {
    return `
      <button class="files__navitem${state.folder === id ? ' is-active' : ''}" type="button" data-go="${id}">
        ${icon(iconName, 15)}<span>${escapeHtml(name)}</span>
      </button>
    `;
  }

  function contentMarkup(list, isBin) {
    const state = fs();
    if (isBin) return recycleMarkup();
    if (!list.length) {
      return `<div class="files__empty">${icon('folderOpen', 38)}<b>${state.search ? 'Ничего не найдено' : 'Здесь пока пусто'}</b><span>${state.search ? 'Попробуйте другой запрос.' : 'Создайте папку или перейдите в другой раздел.'}</span></div>`;
    }
    if (state.view === 'list') {
      return `
        <div class="files__listhead"><span>Имя</span><span>Дата изменения</span><span>Тип</span><span>Размер</span></div>
        <div class="files__list">
          ${list.map((item) => listRow(item)).join('')}
        </div>
      `;
    }
    return `<div class="files__grid">${list.map((item) => gridCard(item)).join('')}</div>`;
  }

  function itemIcon(item) {
    if (item.isFolder || item.type === 'folder') return { icon: 'folder', color: '#f3b64b' };
    return fileType(item.type);
  }

  function gridCard(item) {
    const meta = itemIcon(item);
    const isFolder = item.isFolder || item.type === 'folder';
    const photo = item.photo ? PHOTO_MAP[item.photo] : null;
    return `
      <button class="file-item${isFolder ? ' is-folder' : ''}" type="button"
        ${isFolder ? `data-go="${item.target || item.id}"` : `data-file="${item.id}"`}
        ${stateSelected(item)} title="${escapeHtml(item.name)}">
        <span class="file-item__icon" style="color:${meta.color};${photo ? `background:${photo.gradient};border-color:transparent;` : ''}">
          ${photo ? '' : icon(meta.icon, 30)}
        </span>
        <span class="file-item__name">${escapeHtml(item.name)}</span>
        <span class="file-item__meta">${isFolder ? 'Папка' : `${item.modified || ''}${item.size ? ' · ' + item.size : ''}`}</span>
      </button>
    `;
  }

  function listRow(item) {
    const meta = itemIcon(item);
    const isFolder = item.isFolder || item.type === 'folder';
    return `
      <button class="file-row${isFolder ? ' is-folder' : ''}" type="button"
        ${isFolder ? `data-go="${item.target || item.id}"` : `data-file="${item.id}"`}
        ${stateSelected(item)}>
        <span class="file-row__name"><span style="color:${meta.color}">${icon(meta.icon, 17)}</span>${escapeHtml(item.name)}</span>
        <span>${escapeHtml(item.modified || '')}</span>
        <span>${isFolder ? 'Папка' : fileTypeName(item.type)}</span>
        <span>${escapeHtml(item.size || '—')}</span>
      </button>
    `;
  }

  function stateSelected(item) {
    return fs().selected === item.name ? 'aria-selected="true" data-selected="true"' : '';
  }

  function fileType(type) {
    return ({
      text: { icon: 'document', color: '#7dd3fc' },
      code: { icon: 'code', color: '#5eead4' },
      sheet: { icon: 'grid', color: '#86efac' },
      pdf: { icon: 'document', color: '#fda4af' },
      image: { icon: 'image', color: '#f9a8d4' },
      audio: { icon: 'music', color: '#c4b5fd' },
      apk: { icon: 'download', color: '#86efac' },
      archive: { icon: 'folder', color: '#cbd5e1' }
    })[type] || { icon: 'document', color: '#cbd5e1' };
  }

  function fileTypeName(type) {
    return ({
      text: 'Текстовый документ', code: 'Код', sheet: 'Таблица', pdf: 'PDF',
      image: 'Изображение', audio: 'Аудио', apk: 'Приложение', archive: 'Архив'
    })[type] || 'Файл';
  }

  function recycleMarkup() {
    return `
      <div class="files__binbar">
        <span>${RECYCLE.length ? 'Элементы можно восстановить или удалить навсегда.' : 'Корзина пуста.'}</span>
        ${RECYCLE.length ? `<button class="btn btn--sm btn--danger" type="button" data-empty-bin>${icon('trash', 12)} Очистить корзину</button>` : ''}
      </div>
      <div class="files__grid">
        ${RECYCLE.map((item) => {
          const meta = fileType(item.type);
          return `
            <div class="file-item is-bin">
              <span class="file-item__icon" style="color:${meta.color}">${icon(meta.icon, 30)}</span>
              <span class="file-item__name">${escapeHtml(item.name)}</span>
              <span class="file-item__meta">Удалено ${escapeHtml(item.deleted)}</span>
              <button class="btn btn--sm" type="button" data-restore="${item.id}">${icon('restore', 12)} Восстановить</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function previewMarkup(file) {
    if (file.type === 'image') {
      const photo = file.photo ? PHOTO_MAP[file.photo] : null;
      return `
        <div class="file-preview">
          <div class="file-preview__bar"><b>${escapeHtml(file.name)}</b><button class="icon-btn" type="button" data-preview-close aria-label="Закрыть">${icon('close', 15)}</button></div>
          <div class="file-preview__image" style="background:${photo?.gradient || 'linear-gradient(140deg,#0f172a,#334155)'}">
            <span>${escapeHtml(photo?.title || file.name)}</span>
          </div>
          <div class="file-preview__meta"><span>${escapeHtml(file.size)}</span><span>Изменён ${escapeHtml(file.modified)}</span><span>${photo?.place || 'Изображения'}</span></div>
        </div>
      `;
    }
    if (file.type === 'text' || file.type === 'code') {
      return `
        <div class="file-preview file-preview--text">
          <div class="file-preview__bar"><b>${escapeHtml(file.name)}</b><button class="icon-btn" type="button" data-preview-close aria-label="Закрыть">${icon('close', 15)}</button></div>
          <pre class="file-preview__text">${escapeHtml(file.content || 'Пустой файл.')}</pre>
          <div class="file-preview__meta"><span>${escapeHtml(file.size)}</span><span>Изменён ${escapeHtml(file.modified)}</span><span>Локальный файл</span></div>
        </div>
      `;
    }
    return `
      <div class="file-preview file-preview--empty">
        <div class="file-preview__bar"><b>${escapeHtml(file.name)}</b><button class="icon-btn" type="button" data-preview-close aria-label="Закрыть">${icon('close', 15)}</button></div>
        <div class="file-preview__placeholder">${icon(fileType(file.type).icon, 46)}<b>${escapeHtml(file.name)}</b><span>Предпросмотр этого типа файлов не поддерживается в концепте.</span></div>
        <div class="file-preview__meta"><span>${escapeHtml(file.size || '—')}</span><span>${escapeHtml(file.modified || '')}</span></div>
      </div>
    `;
  }

  function openItem(item) {
    if (!item) return;
    if (item.isFolder || item.type === 'folder') {
      navigate(item.target || item.id);
      return;
    }
    if (item.type === 'text' || item.type === 'code' || item.type === 'image' || item.type === 'pdf' || item.type === 'sheet' || item.type === 'audio' || item.type === 'apk' || item.type === 'archive') {
      fs().preview = item;
      fs().selected = item.name;
      render();
    }
  }

  function findItem(value) {
    return FILES.find((file) => file.id === value || file.name === value);
  }

  function render() {
    win.body.innerHTML = shell();
    const folder = FOLDERS[fs().folder];
    win.setTitle(fs().folder === 'root' ? 'Этот компьютер' : (folder?.name || 'Проводник'));
    if (fs().newFolder) {
      window.setTimeout(() => $('[data-fs-new-input]', win.body)?.focus({ preventScroll: true }), 20);
    }
  }

  function refreshContent() {
    const content = $('[data-fs-content]', win.body);
    if (content) content.innerHTML = contentMarkup(items(), fs().folder === 'bin');
  }

  win.body.addEventListener('click', (event) => {
    const go = event.target.closest('[data-go]');
    if (go) { navigate(go.dataset.go); return; }
    if (event.target.closest('[data-fs-back]')) { back(); return; }
    if (event.target.closest('[data-fs-forward]')) { forward(); return; }
    if (event.target.closest('[data-fs-up]')) { up(); return; }
    const crumb = event.target.closest('[data-crumb]');
    if (crumb) { navigate(crumb.dataset.crumb); return; }
    if (event.target.closest('[data-fs-view]')) { fs().view = fs().view === 'grid' ? 'list' : 'grid'; render(); return; }
    if (event.target.closest('[data-fs-sort]')) { fs().sort = fs().sort === 'name' ? 'date' : 'name'; render(); return; }
    if (event.target.closest('[data-fs-new]')) { fs().newFolder = true; render(); return; }
    if (event.target.closest('[data-fs-new-cancel]')) { fs().newFolder = false; render(); return; }
    if (event.target.closest('[data-preview-close]')) { fs().preview = null; render(); return; }
    if (event.target.closest('[data-empty-bin]')) {
      RECYCLE.length = 0;
      render();
      toast({ title: 'Корзина очищена', iconName: 'trash', tone: 'rose' });
      return;
    }
    const restore = event.target.closest('[data-restore]');
    if (restore) {
      const index = RECYCLE.findIndex((item) => item.id === restore.dataset.restore);
      if (index >= 0) {
        const [item] = RECYCLE.splice(index, 1);
        FILES.push({ ...item, id: `restored-${Date.now()}`, parent: 'documents', modified: 'только что' });
        render();
        toast({ title: 'Файл восстановлен', body: item.name, iconName: 'restore', tone: 'green' });
      }
      return;
    }
    const fileButton = event.target.closest('[data-file]');
    if (fileButton) {
      const item = findItem(fileButton.dataset.file);
      fs().selected = item?.name || null;
      if (isMobile()) { openItem(item); return; }
      $$('[data-file][data-selected]', win.body).forEach((node) => node.removeAttribute('data-selected'));
      fileButton.setAttribute('data-selected', 'true');
      const status = $('.files__status span:last-child', win.body);
      if (status) status.textContent = `Выбрано: ${item?.name || ''}`;
      return;
    }
  });

  win.body.addEventListener('dblclick', (event) => {
    const go = event.target.closest('[data-go]');
    if (go) {
      event.preventDefault();
      const folder = FOLDERS[go.dataset.go];
      if (folder) navigate(go.dataset.go);
      return;
    }
    const fileButton = event.target.closest('[data-file]');
    if (fileButton) openItem(findItem(fileButton.dataset.file));
  });

  win.body.addEventListener('input', (event) => {
    if (event.target.matches('[data-fs-search]')) {
      fs().search = event.target.value;
      refreshContent();
    }
  });

  win.body.addEventListener('submit', (event) => {
    if (!event.target.matches('[data-fs-new-form]')) return;
    event.preventDefault();
    const input = $('[data-fs-new-input]', event.target);
    const name = input?.value.trim();
    if (!name) return;
    const id = uid('folder');
    FOLDERS[id] = { id, name, parent: fs().folder, kind: 'folder' };
    fs().newFolder = false;
    render();
    toast({ title: 'Папка создана', body: name, iconName: 'folder', tone: 'amber' });
  });

  win.body.addEventListener('contextmenu', (event) => {
    const fileButton = event.target.closest('[data-file]');
    if (!fileButton) return;
    event.preventDefault();
    const item = findItem(fileButton.dataset.file);
    if (!item) return;
    showContextMenu(event.clientX, event.clientY, [
      { icon: 'folderOpen', label: 'Открыть', run: () => openItem(item) },
      { icon: 'copy', label: 'Скопировать имя', run: () => { try { navigator.clipboard?.writeText(item.name)?.catch?.(() => {}); } catch (error) { /* no clipboard */ } toast({ title: 'Имя скопировано', body: item.name, iconName: 'copy', tone: 'blue' }); } },
      { separator: true },
      {
        icon: 'trash', label: 'Удалить', danger: true, run: () => {
          const index = FILES.findIndex((file) => file.id === item.id);
          if (index >= 0) {
            const [removed] = FILES.splice(index, 1);
            RECYCLE.unshift({ id: uid('bin'), name: removed.name, type: removed.type, size: removed.size, deleted: 'только что' });
            fs().selected = null;
            fs().preview = null;
            render();
            toast({ title: 'Перемещено в корзину', body: removed.name, iconName: 'trash', tone: 'rose' });
          }
        }
      }
    ]);
  });

  render();
  return { html: '' };
}
