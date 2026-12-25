/* Templates have no side effects. User-entered text is escaped at the boundary. */
const Views = (() => {
  'use strict';
  const C = Cutlist;
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels = ['Solar horizon','Blue portrait','Cotton clouds','Forest','Chrome loop','Coast road','Red spotlight','White horse','Poppy','Neon rain'];
  const periods = {week:'Next 7 days',late:'Past due',open:'Open tasks'};
  const sortLabels = {auto:'Automatic',updated:'Last updated',earliest:'Earliest first',latest:'Latest first',name:'Title A–Z'};
  const pages = {releases:'Releases',calendar:'Calendar',insights:'Insights'};
  const typeIcon = (r,n=16) => icon(C.film(r.type)?'film':'music',n);
  const button = (action, text, glyph, cls='btn', attrs='') =>
    `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${glyph?icon(glyph):''}${escape(text)}</button>`;
  const tool = (act,label,glyph,attrs='',cls='tool') =>
    `<button type="button" class="${cls}" data-action="${act}" title="${escape(label)}" aria-label="${escape(label)}" ${attrs}>${icon(glyph,20)}</button>`;
  const newButton = () => button('new','New release','add','btn primary');
  const idAttr = r => `data-id="${r.id}"`;
  const statusClass = s => 's'+C.stages.indexOf(s);
  const status = s => `<span class="status ${statusClass(s)}"><i></i>${s}</span>`;
  const pill = r => `<button type="button" class="status ${statusClass(r.status)}" data-action="status" ${idAttr(r)} aria-haspopup="true" aria-label="Change status of ${escape(r.title)}, ${r.status}"><i></i>${r.status}${icon('down',13)}</button>`;
  const more = r => tool('more','More options for '+r.title,'dots',idAttr(r)+' aria-haspopup="true"','tool more');
  const dateLabel = r => `<time datetime="${r.date}" class="${!C.isReleased(r)&&r.date<C.today()?'late':''}">${C.pretty(r.date)}</time>`;

  const landscapes={0:'assets/solar-drift.webp',1:'assets/blue-hour.webp',3:'assets/into-the-pines.webp'};
  function art(a, cls='') {
    const image = typeof a === 'string'
      ? `<img src="${escape(a)}" alt="">`
      : a === 0 || (cls==='hero-art' && landscapes[a]) ? `<img src="${landscapes[a]}" alt="">`
      : `<span class="tile" style="--x:${((a-1)%3)*50}%;--y:${Math.floor((a-1)/3)*50}%"></span>`;
    return `<span aria-hidden="true" class="art a${typeof a==='number'?a:'custom'} ${cls}">${image}</span>`;
  }

  function header(s) {
    const nav = Object.entries(pages).map(([id,name]) =>
      `<a href="#${id}" data-page="${id}" ${s.page===id?'aria-current="page"':''}>${icon(id==='insights'?'chart':id)}${name}</a>`
    ).join('');
    const utilities = `<div class="search ${s.q?'has-value':''}" role="search">
      ${icon('search')}<input id="find" type="search" aria-label="Search releases" placeholder="Search releases" value="${escape(s.q)}" autocomplete="off">
      <kbd>/</kbd>${tool('clear-q','Clear search','close')}
    </div>${tool('mobile-search','Search releases','search','','tool compact-search')}
    ${tool('theme',s.dark?'Use light mode':'Use dark mode',s.dark?'sun':'moon')}
    <button type="button" data-action="workspace" class="avatar" aria-label="Studio menu and backups" title="Studio menu" aria-haspopup="true"><span>AS</span>${icon('down',15)}</button>`;
    return {nav,utilities};
  }

  function completion(r) {
    const total=r.checks.length, done=total-C.pending(r);
    if(!total || C.isReleased(r))return '';
    return `<span class="readiness ${done===total?'ready':''}" title="${done} of ${total} tasks complete">
      <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
        <circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="8" pathLength="100" stroke-dasharray="${100*done/total} 100"/>
      </svg>${done}/${total}<span class="sr-only"> tasks complete</span></span>`;
  }

  function hero(rows, index=0) {
    const slides = C.spotlight(rows);
    if (!slides.length) return '';
    const i = index % slides.length, r=slides[i];
    const label=C.isReleased(r)?i?'Previously released':'Latest release':r.date<C.today()?'Past due':i?'Coming up':'Up next';
    return `<section id="hero" class="hero ${typeof r.art==='number' && landscapes[r.art]?'':'alt-hero'}" aria-label="${label}" aria-roledescription="carousel">
      ${art(r.art,'hero-art')}
      <div class="hero-copy" aria-live="polite" aria-atomic="true">
        <div class="eyebrow"><i></i> ${label} <span class="hero-when">${C.countdown(r.date)}</span></div>
        <h2 title="${escape(r.title)}">${escape(r.title)}</h2>
        <div class="hero-meta"><span>${typeIcon(r,17)}${r.type}</span><b></b><span class="hero-credit">${escape(r.artist)}</span><b></b><span>${icon('calendar',16)}${dateLabel(r)}</span></div>
        <div class="hero-tools">${button('detail','View details',null,'btn glass',idAttr(r))}
          ${button('poster','Make card','photo','btn glass make-card',idAttr(r))}
          ${completion(r)}</div>
      </div>
      ${slides.length>1?`<div class="hero-controls">
        <div class="markers">${slides.map((x,j) => `<button aria-label="Show ${escape(x.title)}" data-action="slide" data-index="${j}" aria-pressed="${i===j}"></button>`).join('')}</div>
        ${tool('prev-slide','Previous release','prev')}${tool('next-slide','Next release','next')}
      </div>`:''}
    </section>`;
  }

  function toolbar(s) {
    const filters={type:s.type,status:s.status,channel:s.channel,windowKey:periods[s.windowKey],
      from:s.from && 'From '+C.pretty(s.from),to:s.to && 'To '+C.pretty(s.to)};
    const active=Object.keys(filters).filter(k=>filters[k]);
    const n=active.length, sort=C.sortKey(s);
    const manual=s.sort && s.sort!=='auto';
    return `<div class="toolbar">
      <div class="tabs" role="group" aria-label="Release timeline">
        ${['All','Upcoming','Released'].map(t=>`<button type="button" data-action="tab" data-value="${t}" aria-pressed="${s.tab===t}">${t}</button>`).join('')}
      </div>
      <div class="controls">
        <button class="btn quiet ${n?'applied':''}" type="button" data-action="filter" aria-haspopup="true" aria-label="Filters${n?' ('+n+')':''}">${icon('filter',17)}<span>Filters</span>${n?`<strong>${n}</strong>`:''}</button>
        <button class="btn quiet ${manual?'applied':''}" type="button" data-action="sort" aria-haspopup="true" aria-label="Sort by ${sortLabels[sort]}">${icon('sort',17)}<span>${manual?sortLabels[sort]:'Sort'}</span></button>
        <div class="switch" role="group" aria-label="Layout">
          ${tool('grid','Grid view','grid',`aria-pressed="${s.layout==='grid'}"`)}${tool('list','List view','list',`aria-pressed="${s.layout==='list'}"`)}
        </div>
      </div>
    </div>
    <div class="chips">${active.map(k=>`<button data-action="clear-chip" data-value="${k}" aria-label="Remove ${escape(filters[k])} filter">${escape(filters[k])}${icon('close',14)}</button>`).join('')}${n>1?button('clear-filters','Clear filters',null,'link clear-chips'):''}</div>`;
  }

  function card(r) {
    return `<article class="card">
      <button class="card-open" type="button" data-action="detail" ${idAttr(r)} aria-label="Open ${escape(r.title)}" aria-describedby="meta-${r.id}">
        ${art(r.art,'jacket')}
        <span class="card-copy">
          <strong title="${escape(r.title)}">${escape(r.title)}</strong>
          <span id="meta-${r.id}" class="credits">
            <span class="credit-line">${typeIcon(r,15)}<span>${escape(r.artist)}</span><b></b>${r.type}</span>
            <span class="card-when">${dateLabel(r)}${completion(r)}</span>
          </span>
        </span>
      </button>${pill(r)}${more(r)}
    </article>`;
  }

  function row(r) {
    return `<div class="track-row">
      <button class="name-cell" data-action="detail" ${idAttr(r)}>${art(r.art,'thumb')}<span class="clip"><strong>${escape(r.title)}</strong><span>${escape(r.artist)}</span></span></button>
      <span class="type-cell">${typeIcon(r)}${r.type}</span>
      <span class="date-cell">${dateLabel(r)}</span>
      <span class="progress-cell" title="Completed tasks">${icon('tasks',16)}${r.checks.length-C.pending(r)} / ${r.checks.length}</span>
      ${pill(r)}${more(r)}
    </div>`;
  }

  function empty(title, help, action='', glyph='releases') {
    return `<div class="empty">${icon(glyph,32)}<h2>${escape(title)}</h2><p>${escape(help)}</p>${action}</div>`;
  }

  function catalog(s, matches=C.visibleRows(s.rows,s), banner=hero(matches,s.slide)) {
    const search = s.q.trim();
    const grid = s.layout==='grid';
    const content = !s.rows.length ? empty('Start your catalog','Add a film or music release to plan your first launch.',newButton())
      : !matches.length ? empty('No matching releases','Try another search or clear the selected filters.',button('reset','Clear all','reset'),'search')
      : grid ? `<div class="cards">${matches.map(card).join('')}</div>`
      : `<div class="track-list"><div class="track-labels" aria-hidden="true"><span>Release</span><span>Type</span><span>Release date</span><span>Checklist</span><span>Status</span></div>${matches.map(row).join('')}</div>`;
    return `${!search?banner:''}
      <section class="catalog" aria-label="Release catalog">
        <div class="heading"><h1>${search?'Results':'Releases'} <span class="count" aria-live="polite">${matches.length}</span></h1>${newButton()}</div>
        ${toolbar(s)}
        ${content}
      </section>`;
  }

  function mini(r, sub) {
    return `<button type="button" class="mini-row" data-action="detail" ${idAttr(r)}>
      ${art(r.art,'thumb')}<span class="clip"><strong>${escape(r.title)}</strong><span>${escape(sub||C.pretty(r.date))}</span></span>
      ${status(r.status)}${icon('next',16)}
    </button>`;
  }

  function calendar(s) {
    const days = C.monthDays(s.month);
    const now = C.today();
    const sorted = [...s.rows].sort((a,b)=>a.date.localeCompare(b.date));
    const focus = s.month.slice(0,7);
    const thisMonth = sorted.filter(r => r.date.startsWith(focus));
    const month = C.pretty(s.month,{year:'numeric',month:'long'});
    return `<section class="other"><div class="heading"><h1>Calendar</h1>${newButton()}</div>
      <div class="month-bar"><h2 aria-live="polite">${month}</h2>
        <div>${button('today','Today',null,'btn quiet')}${tool('prev-month','Previous month','prev')}${tool('next-month','Next month','next')}</div>
      </div>
      <div class="month">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<span class="weekday">${d}</span>`).join('')}
        ${days.map(d=>{
          const events=sorted.filter(r=>r.date===d);
          const aria=C.pretty(d)+', '+events.length+(events.length===1?' release':' releases');
          return `<div class="day ${d.startsWith(focus)?'':'outside'} ${d===now?'current':''}">
            <button type="button" data-action="day" data-date="${d}" aria-label="${aria}"><span>${Number(d.slice(8))}</span>
              <span class="day-dots">${events.slice(0,4).map(r=>`<i class="${statusClass(r.status)}"></i>`).join('')}</span>
            </button>
            ${events.slice(0,2).map(r=>`<button class="day-item ${statusClass(r.status)}" data-action="detail" ${idAttr(r)} title="${escape(r.title)} · ${r.status}">${escape(r.title)}</button>`).join('')}
            ${events.length>2?`<button class="day-item extra" data-action="day" data-date="${d}">+${events.length-2} more</button>`:''}
          </div>`;
        }).join('')}
      </div>
      <div class="cal-bottom"><div>${C.stages.map(status).join('')}</div>${button('export-ics','Export calendar','download','btn quiet',s.rows.length?'':'disabled')}</div>
      <h2 class="subhead">${month} releases</h2>
      <div class="box">${thisMonth.map(r=>mini(r)).join('')||empty('A clear month','Select any date above to add a release.','','calendar')}</div>
    </section>`;
  }

  function insights(s) {
    const n = s.rows.length;
    const queue = s.rows.filter(r=>!C.isReleased(r)).sort((a,b)=>a.date.localeCompare(b.date));
    const needs = queue.filter(r=>C.pending(r)||r.date<C.today());
    const due = queue.filter(r=>C.inWindow(r,'week'));
    const released = n-queue.length;
    const stats=[['Releases',n,'all'],['Next 7 days',due.length,'week'],['Released',released,'released'],['Tasks left',queue.reduce((a,r)=>a+C.pending(r),0),'open']];
    return `<section class="other"><div class="heading"><h1>Insights</h1>${newButton()}</div>
       ${!n?empty('No releases yet','Add a release to start tracking your progress.',newButton()):`
       <div class="stats">${stats.map(([l,v,key])=>`<button type="button" data-action="scope" data-value="${key}"><span>${l}${icon('outward',16)}</span><strong>${v}</strong></button>`).join('')}</div>
       <div class="insight-grid"><section class="box breakdown"><h2>Release status</h2>
          ${C.stages.map(stage=>{
            const count=s.rows.filter(r=>r.status===stage).length;
            return `<button data-action="status-filter" data-value="${stage}" class="break-row ${statusClass(stage)}">
              <span>${stage}</span><strong>${count}</strong><span class="meter"><i style="width:${count/n*100}%"></i></span></button>`;
          }).join('')}
       </section><section class="box attention"><h2>Needs attention</h2>
         ${needs.map(r=>mini(r, (r.date<C.today()?'Past due':C.countdown(r.date))+' · '+C.pending(r)+' open task'+(C.pending(r)===1?'':'s'))).join('')||empty('All caught up','Upcoming checklists are complete.','','check')}
       </section></div>`}
    </section>`;
  }

  function options(arr, current, blank) {
    return (blank?`<option value="">${blank}</option>`:'')+arr.map(t=>`<option ${t===current?'selected':''}>${escape(t)}</option>`).join('');
  }
  function popup(key,r,s) {
    if (key==='workspace') return `<div class="profile"><strong>Studio workspace</strong><small>Stored in this browser</small></div>
      ${button('backup','Download backup','download','item')}
      ${button('restore','Restore backup','upload','item')}
      ${button('export-ics','Export calendar','calendar','item',s.rows.length?'':'disabled')}
      <hr>${button('examples','Reset sample catalog','reset','item')}
      ${button('empty','Clear catalog','remove','item destructive')}`;
    if (key==='more') return [
      ['detail','View details','info'],['edit','Edit release','edit'],['duplicate','Duplicate','copy'],
      ['poster','Make release card','photo'],['event','Export event','calendar'],['delete','Delete','remove']
    ].map(([act,t,g])=>button(act,t,g,act==='delete'?'item destructive':'item',idAttr(r))).join('');
    if (key==='status') return `<h3>Change status</h3>${C.stages.map(x=>
      `<button class="item" data-action="change" ${idAttr(r)} data-value="${x}">${status(x)}${x===r.status?icon('check'):''}</button>`).join('')}`;
    if (key==='sort') return `<h3>Sort by</h3>${Object.entries(sortLabels).map(([k,v])=>
      `<button class="item" data-action="sort-by" data-value="${k}">${v}${s.sort===k?icon('check'):''}</button>`).join('')}`;
    if(key==='filter') return `<form id="filters"><div class="filter-title"><h3>Filters</h3>${button('clear-filters','Clear',null,'link')}</div>
      <label>Release type<select name="type">${options(C.types,s.type,'All types')}</select></label>
      <label>Status<select name="status">${options(C.stages,s.status,'All statuses')}</select></label>
      <label>Platform<select name="channel">${options(C.channels,s.channel,'All platforms')}</select></label>
      <label>Launch window<select name="windowKey">
        <option value="">Any time</option>${Object.entries(periods).map(([k,v])=>`<option value="${k}" ${s.windowKey===k?'selected':''}>${v}</option>`).join('')}
      </select></label>
      <div class="date-pair">${['from','to'].map((k,i)=>`<label>${i?'To':'From'}<input type="date" min="1900-01-01" max="2199-12-31" name="${k}" value="${escape(s[k]||'')}"></label>`).join('')}</div>
      <button type="submit" class="btn primary">Apply filters</button></form>`;
  }
  const closeButton = () => tool('dismiss','Close','close','','tool dismiss');
  const progress = r => `<div class="${r.checks.length && !C.pending(r)?'completed':''}"><div class="progress-heading"><h3>Launch checklist</h3><span>${r.checks.length-C.pending(r)} of ${r.checks.length} done</span></div>
    <div class="meter"><i style="width:${r.checks.length?(1-C.pending(r)/r.checks.length)*100:0}%"></i></div></div>`;
  const task = (c,i) => `<div class="task"><label><input type="checkbox" data-index="${i}" data-task ${c.done?'checked':''}><span>${escape(c.label)}</span></label>${tool('remove-task','Remove '+c.label,'close',`data-index="${i}"`)}</div>`;
  function details(r) {
    return `<div class="detail-art">${art(r.art)}${closeButton()}
      ${button('poster','Make card','photo','btn glass make-card',idAttr(r))}</div>
    <div class="detail-copy">
      <div class="spread">${pill(r)}${button('event','Export event','calendar','link export',idAttr(r))}</div>
      <h2 id="panel-title">${escape(r.title)}</h2><p class="byline">${escape(r.artist)}</p>
      <div class="facts"><span>${typeIcon(r,18)}${r.type}</span><button class="open-date" data-action="show-calendar" type="button" ${idAttr(r)} aria-label="View ${C.pretty(r.date)} in calendar">${icon('calendar')}${dateLabel(r)}</button><span>${C.countdown(r.date)}</span></div>
      ${r.platforms.length?`<div class="outlets">${r.platforms.map(v=>`<span>${v}</span>`).join('')}</div>`:''}
      <section class="checklist"><div id="progress" aria-live="polite">${progress(r)}</div>
        <div id="tasks">${r.checks.map(task).join('')}</div>
        <form id="add-task"><input name="task" aria-label="New checklist task" placeholder="Add a task" maxlength="100" required><button class="btn quiet" type="submit">${icon('add',16)}Add</button></form>
      </section>
      ${r.notes?`<div class="notes"><h3>Notes</h3><p>${escape(r.notes)}</p></div>`:''}
      <div class="brief-bar"><small>Share the date, platforms and open tasks.</small>${button('copy-brief','Copy brief','copy','btn quiet',idAttr(r))}</div>
      <textarea id="brief-fallback" aria-label="Release brief" readonly hidden></textarea>
    </div>
    <div class="actions">${tool('delete','Delete release','remove',idAttr(r),'tool destructive')}${button('duplicate','Duplicate','copy','btn',idAttr(r))}${button('edit','Edit release','edit','btn primary',idAttr(r))}</div>`;
  }

  function poster(r) {
    return `<div class="panel-head"><h2 id="panel-title">Release card</h2>${closeButton()}</div>
      <div class="poster-preview" aria-busy="true"><p role="status">Preparing artwork…</p></div>
      <div class="poster-options" role="group" aria-label="Card format">
        ${[['portrait','Portrait','4:5'],['square','Square','1:1'],['story','Story','9:16']].map(([value,label,ratio])=>
          `<button data-action="format" data-value="${value}" aria-pressed="${value==='portrait'}"><i></i>${label} <small>${ratio}</small></button>`).join('')}
      </div>
      <div class="actions"><small id="resolution" aria-live="polite"></small>
        ${button('save-card','Download PNG','download','btn primary',idAttr(r)+' disabled')}</div>`;
  }

  function editor(r,editing) {
    return `<form id="editor">
      <div class="panel-head"><h2 id="panel-title">${editing?'Edit release':'New release'}</h2>${closeButton()}</div>
      <div class="editor-fields">
        <label>Title<input name="title" value="${escape(r.title)}" maxlength="80" required placeholder="Release title" autofocus></label>
        <label>Artist or director<input name="artist" value="${escape(r.artist)}" maxlength="80" required placeholder="Artist, band or filmmaker"></label>
        <div class="field-pair">
          <label>Type<select name="type">${options(C.types,r.type)}</select></label>
          <label>Status<select name="status">${options(C.stages,r.status)}</select></label>
        </div>
        <div><label>Release date<input name="date" type="date" min="1900-01-01" max="2199-12-31" value="${r.date}" aria-describedby="date-note" required></label>
          <p id="date-note" role="status"></p></div>
        <fieldset><legend>Artwork</legend><div class="swatches">
          ${labels.map((v,i)=>`<button type="button" data-action="choose-art" data-index="${i}" class="swatch" aria-pressed="${r.art===i}" aria-label="${v}">${art(i)}</button>`).join('')}
          <button type="button" data-action="upload-art" class="swatch upload" aria-pressed="${typeof r.art==='string'}" aria-label="Upload cover image" title="Upload a cover">${typeof r.art==='string'?art(r.art):icon('upload',16)}</button>
          <input type="file" id="cover-file" accept="image/jpeg,image/png,image/webp" hidden>
        </div><small id="upload-note">Pick a cover or upload a JPG, PNG or WebP.</small></fieldset>
        <fieldset><legend>Platforms</legend><div class="choices">${C.channels.map(x=>`<label><input name="platforms" type="checkbox" value="${x}" ${r.platforms.includes(x)?'checked':''}><span>${x}</span></label>`).join('')}</div></fieldset>
        <label>Notes<textarea name="notes" rows="3" placeholder="Launch notes, credits or reminders" maxlength="1600">${escape(r.notes)}</textarea></label>
      </div>
      <div class="actions">${button('dismiss','Cancel')}<button class="btn primary" type="submit">${editing?'Save changes':'Create release'}</button></div>
    </form>`;
  }
  function day(rows,date) {
    const items = rows.filter(r=>r.date===date);
    return `<div class="panel-head"><h2 id="panel-title">${C.pretty(date)}</h2>${closeButton()}</div>
      <div class="day-list">${items.map(r=>mini(r,r.type)).join('')||'<p>No releases scheduled for this day.</p>'}</div>
      <div class="actions">${button('new','New release','add','btn primary',`data-date="${date}"`)}</div>`;
  }
  return { pages, escape, tool, button, header, catalog, hero, calendar, insights, popup,
    progress, task, details, poster, editor, art, day, pill };
})();
