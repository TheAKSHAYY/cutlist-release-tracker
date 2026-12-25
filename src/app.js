(() => {
  'use strict';
  const C = Cutlist;
  const V = Studio;
  const $ = selector => document.querySelector(selector);
  const main = $('#main');
  const dialog = $('#dialog');
  const today = () => C.key(new Date());
  const activePage = () => Object.hasOwn(V.labels, location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
  const state = { page: activePage(), day: today(), stage: 'Upcoming', type: 'All', scope: 'All', layout: 'grid', feature: null };
  const storageKey = 'cutlist.studio.v1';
  let releases = [];
  let lastSaved = null;
  let volatile = false;
  let conflict = false;
  let editId, selectedArt, pending, toastTimer, imageRequest = 0;

  function warn(message) {
    $('#warning').hidden = false;
    $('#warning').textContent = message;
  }
  function notify(message) {
    const target = dialog.open ? $('#feedback') : $('#toast');
    clearTimeout(toastTimer);
    $('#toast').hidden = true;
    target.textContent = message;
    target.hidden = false;
    toastTimer = setTimeout(() => { target.hidden = true; }, 3500);
  }
  function stale() {
    conflict = true;
    warn('Another tab changed this studio. Reload before editing. Export this tab in Settings if you need a copy.');
  }
  function init() {
    try { lastSaved = localStorage.getItem(storageKey); }
    catch { volatile = true; }
    if (lastSaved !== null) {
      try { releases = C.decode(lastSaved); }
      catch {
        volatile = true;
        warn('Could not read the saved studio. Original data was left untouched. Export any changes before leaving.');
      }
    } else {
      releases = C.samples();
      if (!volatile) {
        try {
          const data = C.encode(releases);
          localStorage.setItem(storageKey, data);
          lastSaved = data;
        } catch { volatile = true; }
      }
      if (volatile) warn('Browser storage is unavailable. Export a backup from Settings before closing this tab.');
    }
    $('#actions').innerHTML = V.actions();
    draw();
  }
  function draw() {
    document.title = V.labels[state.page] + ' — Cutlist';
    $('#nav').innerHTML = V.nav(state.page);
    main.innerHTML = V.page(releases,state);
  }
  function commit(next) {
    try {
      const payload = C.encode(next);
      if (!volatile) {
        if (conflict || localStorage.getItem(storageKey) !== lastSaved) {
          stale();
          notify('Reload to get the latest studio before saving.');
          return false;
        }
        localStorage.setItem(storageKey,payload);
        lastSaved = payload;
      }
    } catch (e) {
      notify(e.name === 'QuotaExceededError' ? 'Storage is full. Try a smaller image or remove an unused upload.' : e.message);
      return false;
    }
    releases = next;
    draw();
    return true;
  }
  function saveRecord(record) {
    const r = { ...record, demo: false };
    const found = releases.some(item => item.id === r.id);
    return commit(found ? releases.map(item => item.id === r.id ? r : item) : [...releases, r]);
  }
  const find = id => releases.find(item => item.id === id);
  const recordFor = target => find(target.closest('[data-id]')?.dataset.id);
  const focus = selector => $(selector)?.focus({ preventScroll: true });
  function modal(html, kind, scroll = 0) {
    $('#toast').hidden = true;
    dialog.className = kind;
    dialog.innerHTML = html + '<p id="feedback" role="status" hidden></p>';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = scroll;
    (dialog.querySelector('[autofocus]') || dialog.querySelector('button'))?.focus({ preventScroll: true });
  }
  const details = (r, scroll = 0) => modal(V.details(r), 'release-modal', scroll);
  function ask(title, message, label, yes, no = () => dialog.close()) {
    pending = { yes, no };
    modal(V.confirm(title,message,label),'confirm-modal');
  }
  function edit(r, day = today()) {
    editId = r?.id;
    selectedArt = r?.art ?? 0;
    modal(V.editor(r,day), 'edit-modal');
  }
  function changeTasks(r, tasks, target) {
    const top = dialog.scrollTop;
    if (saveRecord({...r,tasks})) {
      if (dialog.open) details(find(r.id),top);
      if (target) focus(target);
      return true;
    }
    return false;
  }
  function resetFilters() {
    state.scope = 'All';
    state.type = 'All';
  }
  function moveFeature(delta) {
    const items = C.filter(releases,{stage:'Upcoming'});
    const i = Math.max(0,items.findIndex(r => r.id === state.feature));
    state.feature = items[(i + delta + items.length) % items.length].id;
  }
  function exportBackup() {
    const url = URL.createObjectURL(new Blob([C.encode(releases)], {type:'application/json'}));
    const a = document.createElement('a');
    a.download = 'cutlist-' + today() + '.json';
    a.href = url;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  async function restore(file) {
    if (!file) return;
    try {
      if (file.size > 10000000) throw new Error('Backup exceeds 10 MB.');
      const data = C.decode(await file.text());
      if (!dialog.open || dialog.className !== 'settings-modal') return;
      ask('Replace studio?', `Replace ${releases.length} releases with ${data.length} from this backup? This cannot be undone.`, 'Restore', () => {
        if (commit(data)) {
          resetFilters();
          state.stage = 'Upcoming';
          state.feature = null;
          draw();
          dialog.close();
          notify('Backup restored.');
        }
      });
    } catch (e) { notify(e.message); }
  }
  function chooseArt(art) {
    selectedArt = art;
    $('#preview').innerHTML = V.art(art);
    dialog.querySelectorAll('[data-action="art"]').forEach(button =>
      button.setAttribute('aria-pressed', String(Number(button.dataset.index) === art)));
  }
  async function upload(file) {
    if (!file) return;
    const request = ++imageRequest;
    const form = $('#editor');
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    const url = URL.createObjectURL(file);
    try {
      if (!['image/png','image/webp','image/jpeg'].includes(file.type) || file.size > 8000000)
        throw new Error('Choose a PNG, WebP or JPEG image up to 8 MB.');
      const img = new Image();
      img.src = url;
      try { await img.decode(); } catch { throw new Error('Could not open this image. Try another file.'); }
      if (request !== imageRequest || !form.isConnected) return;
      const canvas = document.createElement('canvas');
      const scale = Math.min(1,1400 / Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width = Math.max(1,Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1,Math.round(img.naturalHeight * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#121214';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(img,0,0,canvas.width,canvas.height);
      let value = canvas.toDataURL('image/jpeg',.83);
      if (value.length >= 600000) value = canvas.toDataURL('image/jpeg',.57);
      if (value.length >= 600000) throw new Error('Choose a smaller or less detailed image.');
      chooseArt(value);
    } catch (e) {
      if (request === imageRequest && form.isConnected) notify(e.message);
    } finally {
      URL.revokeObjectURL(url);
      if (request === imageRequest) submit.disabled = false;
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const { action, value, index } = button.dataset;
    const r = recordFor(button);
    switch (action) {
      case 'grid': case 'list': state.layout = action; break;
      case 'stage': state.stage = value; break;
      case 'scope': state.scope = value; break;
      case 'clear': resetFilters(); break;
      case 'upcoming': state.stage = 'Upcoming'; break;
      case 'next-feature': moveFeature(1); break;
      case 'prev-feature': moveFeature(-1); break;
      case 'today': state.day = today(); break;
      case 'day': state.day = value; break;
      case 'prev-month':
      case 'next-month': {
        const month = C.monthStart(state.day, action === 'prev-month' ? -1 : 1);
        if (!C.validDate(month)) return;
        state.day = month;
        break;
      }
      case 'on-date': return edit(null,state.day);
      case 'new': return edit(null,state.page === 'calendar' ? state.day : today());
      case 'open': return details(r);
      case 'zoom': return modal(V.zoom(r),'art-modal');
      case 'close': return dialog.close();
      case 'edit': return edit(r);
      case 'cancel-edit': return editId ? details(find(editId)) : dialog.close();
      case 'search': return modal(V.search(releases),'search-modal');
      case 'settings': return modal(V.settings(releases),'settings-modal');
      case 'export': return exportBackup();
      case 'restore': return $('#restore').click();
      case 'pick': return $('#imageFile').click();
      case 'art':
        ++imageRequest;
        $('#editor [type=submit]').disabled = false;
        return chooseArt(Number(index));
      case 'publish':
        if (saveRecord({...r,released:!r.released})) {
          state.feature = null;
          state.stage = r.released ? 'Upcoming' : 'Released';
          if (state.scope !== 'All') state.scope = state.stage;
          state.type = 'All';
          draw();
          dialog.close();
          notify(r.released ? 'Release reopened.' : 'Marked as released.');
        }
        return;
      case 'remove-task':
        return ask('Remove task?', r.tasks[Number(index)].label, 'Remove', () => {
          changeTasks(r,r.tasks.filter((_,i) => i !== Number(index)), '#addTask input');
        }, () => details(r));
      case 'delete':
        return ask('Delete release?', `“${r.title}” and its checklist will be removed permanently.`, 'Delete', () => {
          if (commit(releases.filter(item => item.id !== r.id))) {
            dialog.close();
            notify('Release deleted.');
          }
        },() => details(r));
      case 'clear-demo':
        return ask('Remove examples?', 'Only untouched demo releases will be removed. Your own work will stay.', 'Remove', () => {
          if (commit(releases.filter(item => !item.demo))) {
            dialog.close();
            notify('Demo releases removed.');
          }
        });
      case 'load-demo':
        if (!releases.length && commit(C.samples())) dialog.close();
        return;
      case 'cancel-confirm': return pending.no();
      case 'confirm': return pending.yes();
      default: return;
    }
    draw();
    const suffix = value ? `[data-value="${value}"]` : '';
    focus(`#main [data-action="${action}"]${suffix}`);
  });

  document.addEventListener('change', event => {
    const input = event.target;
    if (input.name === 'filter') {
      state.type = input.value;
      draw();
      focus('select[name=filter]');
    } else if (input.name === 'type') {
      $('#editor select[name=format]').parentElement.outerHTML = V.formatMenu(input.value);
    } else if (input.dataset.task !== undefined) {
      const r = recordFor(input);
      const n = Number(input.dataset.task);
      const selector = dialog.open ? '#dialog' : '#main';
      const target = `${selector} [data-id="${r.id}"] [data-task="${n}"]`;
      const tasks = r.tasks.map((t,i) => i === n ? {...t,done:input.checked} : t);
      if (!changeTasks(r,tasks,target)) input.checked = !input.checked;
    } else if (input.id === 'imageFile' || input.id === 'restore') {
      const file = input.files[0];
      input.value = '';
      if (input.id === 'imageFile') upload(file);
      else restore(file);
    }
  });
  dialog.addEventListener('input', event => {
    if (event.target.id === 'query') $('#results').innerHTML = V.searchResults(releases,event.target.value);
    else event.target.setCustomValidity?.('');
  });
  dialog.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const values = Object.fromEntries(new FormData(form));
    const field = form.elements.namedItem(form.id === 'addTask' ? 'task' : 'title');
    if (!field.value.trim()) {
      field.setCustomValidity('Enter a name.');
      field.reportValidity();
      return;
    }
    if (form.id === 'addTask') {
      const r = recordFor(form);
      if (r.tasks.length >= 60) return notify('A checklist can contain up to 60 tasks.');
      changeTasks(r,[...r.tasks,{label:values.task.trim(),done:false}], '#addTask input');
      return;
    }
    if (form.querySelector('[type=submit]').disabled) return;
    const old = find(editId);
    const record = {
      id: old?.id || globalThis.crypto?.randomUUID?.() || 'local-' + Date.now(),
      title: values.title.trim(), creator: values.creator.trim(), notes: values.notes.trim(),
      date: values.date, time: values.time, type: values.type, format: values.format, art: selectedArt,
      released: old?.released || false, tasks: old?.tasks || C.template(values.type)
    };
    if (saveRecord(record)) {
      state.day = record.date;
      state.feature = null;
      resetFilters();
      state.stage = record.released ? 'Released' : 'Upcoming';
      draw();
      details(find(record.id));
      notify(old ? 'Changes saved.' : 'Release created.');
    }
  });
  window.addEventListener('hashchange', () => {
    dialog.close();
    state.page = activePage();
    resetFilters();
    draw();
    window.scrollTo(0,0);
    focus('#main');
  });
  window.addEventListener('storage', event => {
    if (!volatile && (event.key === storageKey || event.key === null) && event.newValue !== lastSaved) stale();
  });
  document.addEventListener('keydown', event => {
    if (dialog.open || event.ctrlKey || event.metaKey || event.altKey || event.key !== '/') return;
    event.preventDefault();
    modal(V.search(releases),'search-modal');
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open) {
      dialog.replaceChildren();
      imageRequest++;
      pending = null;
    }
  });
  init();
})();
