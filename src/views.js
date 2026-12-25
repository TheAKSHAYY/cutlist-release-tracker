/* Pure view functions. Render user-provided text only through esc(). */
const Studio = (() => {
  'use strict';
  const C = typeof module !== 'undefined' && module.exports ? require('./core.js') : Cutlist;
  const esc = s => String(s).replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const paths = {
    overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
    checklist: 'm3 6 2 2 4-4m3 2h9M3 13l2 2 4-4m3 2h9M3 20l2 2 4-4m3 2h9',
    artwork: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 4-5 5 6M13 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    music: 'M9 17V5l12-2v12M9 9l12-2M9 17a3.25 3 0 1 1-6.5 0A3.25 3 0 1 1 9 17Zm12-2a3.25 3 0 1 1-6.5 0 3.25 3 0 1 1 6.5 0Z',
    film: 'M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10 2 6l18-4 1 4zM7 5l3 3m3-4 3 3',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
    list: 'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    close: 'm6 6 12 12M6 18 18 6',
    edit: 'M14 5l5 5M3 21l1-5L17 3a2.2 2.2 0 0 1 3 0l1 1a2.2 2.2 0 0 1 0 3L8 20z',
    bin: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
    next: 'm9 6 6 6-6 6',
    prev: 'm15 6-6 6 6 6',
    down: 'm6 9 6 6 6-6',
    tick: 'm4 12 5 5L20 6',
    settings: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    save: 'M4 4h14l3 3v13H4ZM8 4v6h8V4M8 20v-6h9v6',
    upload: 'M4 15v5h16v-5M12 16V4m-5 5 5-5 5 5',
    zoom: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
  };
  const icon = (name, size = 18) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const action = (cmd, glyph, text, extra = '', attr = '') =>
    `<button type="button" class="btn ${extra}" data-action="${cmd}" ${attr}>${glyph ? icon(glyph) : ''}${esc(text)}</button>`;
  const tool = (cmd, glyph, label, attr = '') =>
    `<button type="button" class="tool" data-action="${cmd}" title="${esc(label)}" aria-label="${esc(label)}" ${attr}>${icon(glyph, 20)}</button>`;
  const labels = { overview: 'Overview', calendar: 'Calendar', checklist: 'Checklists', artwork: 'Artwork' };
  const nav = page => Object.entries(labels).map(([name, title]) =>
    `<a href="#${name}" ${page === name ? 'aria-current="page"' : ''}>${icon(name)}${title}</a>`).join('');
  const actions = () => `${tool('search','search','Search releases (/)')}${tool('settings','settings','Studio settings')}
    <button class="btn primary" data-action="new">${icon('plus',20)}<span>New release</span></button>`;

  // The artwork sheet is cropped by the SVG viewport, so the seven scenes share a single download.
  const frames = ['745 2 642 337', '2 344 506 336', '513 344 510 336', '1027 344 507 336',
    '2 685 506 337', '513 685 510 337', '1027 685 507 337'];
  function art(id, wide = false) {
    if (typeof id === 'string') return `<img class="art" src="${esc(id)}" alt="">`;
    const frame = wide && id === 0 ? '2 2 1532 337' : frames[id];
    return `<svg class="art scene-${id}" viewBox="${frame}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image href="assets/stills.png" width="1536" height="1024"/></svg>`;
  }
  const media = r => `<span class="media">${icon(r.type.toLowerCase(),16)}${esc(r.format)}</span>`;
  const badge = r => {
    const status = C.status(r);
    return `<span class="status ${status.toLowerCase().replace(' ','-')}">${status}</span>`;
  };
  function progress(r) {
    const { done, total, percent } = C.progress(r);
    return `<span class="progress"><span class="track"><span style="width:${percent}%"></span></span>
      <span>${done}/${total} tasks</span></span>`;
  }
  const date = r => `<time datetime="${r.date}T${r.time}">${C.formatDay(r.date)}</time>`;
  const select = (name, list, current, label) => `<span class="select">
    <select aria-label="${label}" name="${name}">${list.map(([value, text]) => `<option value="${esc(value)}" ${current === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>
    ${icon('down',16)}</span>`;
  const formats = value => select('filter', [['All','All types'],['Film','Films'],['Music','Music']], value, 'Filter by type');
  const layout = view => `<div class="switch" role="group" aria-label="Layout">
    ${tool('grid','overview','Grid view',`aria-pressed="${view === 'grid'}"`)}
    ${tool('list','list','List view',`aria-pressed="${view === 'list'}"`)}</div>`;
  const group = (arr, chosen, actionName) => `<div class="segments">${arr.map(([v,s]) =>
    action(actionName, '', s, '', `data-value="${v}" aria-pressed="${v === chosen}"`)).join('')}</div>`;
  const empty = (msg, cmd = 'new', label = 'New release') =>
    `<div class="empty"><p>${esc(msg)}</p>${action(cmd,cmd === 'new' ? 'plus' : '',label,'outline')}</div>`;

  function spotlight(r, count, index) {
    const p = C.progress(r);
    const caption = index === 0 ? (C.status(r) === 'Overdue' ? 'Needs attention' : 'Next release') : 'In the queue';
    const small = r.title.length > 15 ? 'long' : r.title.length > 10 ? 'medium' : '';
    return `<section class="hero" data-id="${r.id}" aria-label="Featured release">
      <div class="backdrop">${art(r.art,true)}</div>
      <div class="hero-copy">
        <div class="eyebrow"><span class="signal"></span>${caption}</div>
        <h1 class="${small}" title="${esc(r.title)}">${esc(r.title)}</h1>
        <div class="metadata">${media(r)}<span>${icon('calendar',16)}${date(r)}</span><span>${icon('clock',16)}${C.formatTime(r)}</span></div>
        <div class="hero-tools">${action('open','checklist','Open release','paper')}
          <span class="count">${p.done} of ${p.total} tasks done<span class="track"><span style="width:${p.percent}%"></span></span></span>
        </div>
      </div>
      ${count > 1 ? `<div class="carousel">
        <span aria-live="polite">${String(index+1).padStart(2,'0')} <span>/ ${String(count).padStart(2,'0')}</span></span>
        ${tool('prev-feature','prev','Previous release')}${tool('next-feature','next','Next release')}</div>` : ''}
    </section>`;
  }
  function card(r) {
    return `<button class="card" data-action="open" data-id="${r.id}">
      <span class="cover">${art(r.art)}${media(r)}</span>
      <span class="card-info">
        <span class="name">${esc(r.title)}</span>
        <span class="card-meta">${date(r)}${badge(r)}</span>
        ${progress(r)}
      </span></button>`;
  }
  function row(r) {
    return `<button class="row" data-id="${r.id}" data-action="open">
      <span class="thumb">${art(r.art)}</span>
      <span class="summary"><span class="name">${esc(r.title)}</span><span class="muted">${esc(r.creator || r.format)} · ${date(r)} · ${C.formatTime(r)}</span></span>
      ${media(r)}${progress(r)}${badge(r)}</button>`;
  }
  function overview(records,s) {
    const active = C.filter(records,{stage:'Upcoming'});
    const live = C.filter(records,{stage:'Released'}).reverse();
    const index = Math.max(0,active.findIndex(r => r.id === s.feature));
    const current = active[index];
    const queue = active.filter(r => r !== current);
    const list = s.stage === 'Released' ? live : queue;
    const visible = list.filter(r => s.type === 'All' || r.type === s.type);
    return `${current ? spotlight(current,active.length,index) : `<h1 class="heading">Release studio</h1>${empty('Your schedule is clear. Plan your next film or music release.') }`}
      <section class="board" aria-label="Release queue">
        <div class="toolbar">
          <div class="tabs">
            ${[['Upcoming','In queue',queue.length],['Released','Released',live.length]].map(([v,l,n]) =>
              `<button data-action="stage" data-value="${v}" aria-pressed="${v === s.stage}">${l}<span>${n}</span></button>`).join('')}
          </div>
          <div class="controls">${formats(s.type)}${layout(s.layout)}</div>
        </div>
        ${visible.length ? `<div class="${s.layout}">${visible.map(s.layout === 'grid' ? card : row).join('')}</div>` :
          s.type !== 'All' ? empty('No matching releases here.','clear','Clear filter') :
          s.stage === 'Released' ? empty('Mark a release as released to show it here.', 'upcoming', 'View queue') :
          (current ? empty('No other releases in the queue.') : '')}
      </section>`;
  }

  function heading(title, tools) {
    return `<div class="toolbar"><h1 class="heading">${title}</h1><div class="controls">${tools}</div></div>`;
  }
  function calendar(records,s) {
    const today = C.key(new Date());
    const items = C.filter(records,{type:s.type});
    const onDay = items.filter(r => r.date === s.day);
    const month = C.monthStart(s.day);
    const dates = C.monthGrid(s.day);
    const weekday = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const title = C.formatDay(s.day,{month:'long',year:'numeric'});
    const dayTitle = C.formatDay(s.day,{weekday:'short',day:'numeric',month:'long'});
    return `${heading('Studio calendar',formats(s.type))}
      <div class="monthbar">
        <h2 aria-live="polite">${title}</h2>
        <div class="controls">${action('today','','Today','outline')}${tool('prev-month','prev','Previous month')}${tool('next-month','next','Next month')}</div>
      </div>
      <div class="calendar">
        ${weekday.map(d => `<span class="weekday">${d}</span>`).join('')}
        ${dates.map(d => {
          if (!C.validDate(d)) return '<span class="outside day"></span>';
          const matches = items.filter(r => r.date === d);
          const summary = matches.map(r => r.title).join(', ');
          return `<button class="day ${d === today ? 'today' : ''} ${C.monthStart(d) !== month ? 'outside' : ''}"
            data-action="day" data-value="${d}" aria-pressed="${d === s.day}"
            aria-label="${C.formatDay(d)}${matches.length ? ', ' + esc(summary) : ''}">
            <span>${Number(d.slice(-2))}</span><span class="events">
              ${matches.slice(0,2).map(r => `<span class="event ${r.type}">${esc(r.title)}</span>`).join('')}
              ${matches.length > 2 ? `<span class="more">+${matches.length - 2}</span>` : ''}
            </span></button>`;
        }).join('')}
      </div>
      <div class="legend"><span class="Film">Film</span><span class="Music">Music</span></div>
      <div class="monthbar"><h2>${dayTitle}</h2>${action('on-date','plus','Add release','outline')}</div>
      <div class="list" aria-live="polite">${onDay.length ? onDay.map(row).join('') : '<p class="muted">No matching releases on this date.</p>'}</div>`;
  }
  const releaseGroups = stage => group([['Upcoming','Upcoming'],['Released','Released'],['All','All']],stage,'scope');
  function gallery(records,s) {
    const items = C.filter(records,{type:s.type,stage:s.scope});
    return `${heading('Artwork',formats(s.type))}
      ${releaseGroups(s.scope)}
      <div class="gallery">${items.map(r => `<button class="poster" data-id="${r.id}" data-action="zoom">
        ${art(r.art)}<span class="zoom">${icon('zoom')}</span>
        <span class="poster-info">${media(r)}<span class="name">${esc(r.title)}</span></span>
      </button>`).join('')}</div>${!items.length ? noMatches(records) : ''}`;
  }
  function tasks(r, editable) {
    return `<div class="tasks">${r.tasks.map((t,i) =>
      `<div class="task"><label><input data-task="${i}" type="checkbox" ${t.done ? 'checked' : ''}><span>${esc(t.label)}</span></label>
      ${editable ? tool('remove-task','minus','Remove ' + t.label, `data-index="${i}"`) : ''}</div>`).join('') ||
      '<p class="muted">No tasks yet.</p>'}</div>`;
  }
  const noMatches = records => records.length ? empty('No releases match this view.','clear','Clear filters') : empty('Add a release to get started.');
  function checklist(records,s) {
    const items = C.filter(records,{type:s.type,stage:s.scope});
    return `${heading('Launch checklists',formats(s.type))}
      ${releaseGroups(s.scope)}
      <div class="check-grid">${items.map(r => `<section class="sheet" data-id="${r.id}">
        ${row(r)}${progress(r)}${tasks(r,false)}
        ${action('open','edit','Manage checklist','outline')}</section>`).join('')}</div>
      ${!items.length ? noMatches(records) : ''}`;
  }
  const page = (records,s) => ({overview, calendar, artwork:gallery, checklist})[s.page](records,s);
  const modalHead = title => `<div class="modal-head"><h2 id="dialogTitle">${esc(title)}</h2>${tool('close','close','Close')}</div>`;
  function details(r) {
    return `<div data-id="${r.id}" class="details">${modalHead(r.title)}
      <button class="detail-art" data-action="zoom" aria-label="Enlarge artwork">${art(r.art)}<span class="zoom">${icon('zoom')}</span></button>
      <div class="subhead">${media(r)} ${badge(r)}</div>
      ${r.creator ? `<p class="credit">${esc(r.creator)}</p>` : ''}
      <p class="when">${date(r)} · ${C.formatTime(r)}${r.demo ? ' · Demo' : ''}</p>
      ${r.notes ? `<p class="notes">${esc(r.notes)}</p>` : ''}
      <h3>Launch checklist</h3>${progress(r)}${tasks(r,true)}
      <form id="addTask" class="add-task">
        <input name="task" placeholder="Add a task" aria-label="New task" required maxlength="120">
        <button class="btn outline" type="submit">${icon('plus')}Add</button>
      </form>
      <div class="foot">${tool('delete','bin','Delete release')}
        ${action('edit','edit','Edit','outline')}
        ${action('publish',r.released ? 'calendar' : 'tick',r.released ? 'Reopen' : 'Mark released','primary')}</div></div>`;
  }
  const menu = name => C.FORMATS[name].map(f => [f,f]);
  function editor(r,day) {
    const type = r?.type || 'Film';
    const selected = r?.art ?? 0;
    return `${modalHead(r ? 'Edit release' : 'New release')}
      <form id="editor">
        <label>Release title<input name="title" required maxlength="80" value="${esc(r?.title || '')}" placeholder="Title" autofocus></label>
        <div class="pair">
          <label>Type${select('type',[['Film','Film'],['Music','Music']],type,'Release type')}</label>
          <label>Format${select('format',menu(type),r?.format,'Release format')}</label>
        </div>
        <label>Director or artist<input name="creator" maxlength="80" value="${esc(r?.creator || '')}" placeholder="Name (optional)"></label>
        <div class="pair">
          <label>Release date<input type="date" name="date" required min="1000-01-01" max="9999-12-31" value="${r?.date || day}"></label>
          <label>Local time<input type="time" name="time" required value="${r?.time || '18:00'}"></label>
        </div>
        <fieldset><legend>Artwork</legend>
          <div class="swatches">${C.ART_NAMES.map((name,i) =>
            `<button type="button" data-action="art" data-index="${i}" aria-label="${name}" aria-pressed="${i === selected}">${art(i)}</button>`).join('')}
          </div>
          <div class="upload"><span id="preview">${art(selected)}</span>
            ${action('pick','upload','Upload image','outline')}<input id="imageFile" type="file" accept="image/png,image/jpeg,image/webp" hidden></div>
        </fieldset>
        <label>Notes<textarea name="notes" rows="2" maxlength="2000" placeholder="Links, credits or launch notes">${esc(r?.notes || '')}</textarea></label>
        <p class="hint">${r ? 'Your checklist will be kept.' : 'A starter checklist will be added for this release.'} Saved in this browser.</p>
        <div class="foot">${action('cancel-edit','','Cancel','outline')}
          <button type="submit" class="btn primary">${r ? 'Save changes' : 'Create release'}</button></div>
      </form>`;
  }
  const formatMenu = type => select('format',menu(type),'','Release format');
  const searchResults = (records,q) => C.filter(records,{query:q}).map(row).join('') || '<p class="muted">No matching releases.</p>';
  const search = records => `${modalHead('Search releases')}
      <input type="search" aria-label="Search releases" placeholder="Title, artist, format or task" id="query" autofocus>
      <div id="results" class="list">${searchResults(records,'')}</div>`;
  const zoom = r => `<div data-id="${r.id}">${modalHead(r.title)}<div class="lightbox ${r.art === 0 ? 'wide' : ''}">${art(r.art,true)}</div>
    <div class="foot">${action('edit','edit','Edit artwork','outline')}${action('open','checklist','Open release','primary')}</div></div>`;
  const settings = records => `${modalHead('Studio settings')}
    <p>Releases, tasks and uploaded artwork are saved in this browser on this device. Dates use your local time.</p>
    <h3>Backups</h3><p class="muted">Export a JSON file to move your studio to another device. Restoring a backup replaces this studio.</p>
    <div class="controls">${action('export','save','Export','outline')}${action('restore','upload','Restore','outline')}</div>
    ${records.some(r => r.demo) ? `<h3>Demo content</h3><p class="muted">This removes only untouched sample releases. Edited examples will stay in your studio.</p>${action('clear-demo','bin','Remove demos','outline')}` :
    records.length === 0 ? `<h3>Demo content</h3>${action('load-demo','artwork','Load examples','outline')}` : ''}`;
  const confirm = (title,message,label) => `${modalHead(title)}<p>${esc(message)}</p>
    <div class="foot">${action('cancel-confirm','','Cancel','outline','autofocus')}${action('confirm','',label,'primary')}</div>`;
  return { nav, actions, labels, page, details, editor, formatMenu, art, search, searchResults, settings, confirm, zoom };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Studio;
