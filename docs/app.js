/* UI state and user actions. The catalog stays on this device. */
(() => {
  'use strict';
  const C = Cutlist, V = Views;
  const $ = selector => document.querySelector(selector);
  const panel = $('#panel'), confirmBox = $('#confirm'), main = $('#main');
  const pop = $('#pop'), notice = $('#notice');
  const keys = { data:'cutlist.catalog.v1', dark:'cutlist.dark', layout:'cutlist.layout' };
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  function save(key, data) {
    try { localStorage.setItem(key,data); return true; }
    catch { return false; }
  }
  const filterFields={status:'',type:'',channel:'',windowKey:'',from:'',to:''};
  const cleanFilter = {tab:'All',...filterFields,q:''};
  const pageId = () => Object.hasOwn(V.pages,location.hash.slice(1))?location.hash.slice(1):'home';
  const chapter = () => Story.chapters.includes(location.hash.slice(1))?location.hash.slice(1):'home';
  const state = {
    ...cleanFilter, rows:[], page:pageId(), slide:0, sort:'auto', month:C.today().slice(0,7)+'-01',
    layout:read(keys.layout)==='list'?'list':'grid', dark:read(keys.dark)!=='false'
  };
  let temporary = false, corrupted = false;
  const data = read(keys.data);
  if (data === null) {
    state.rows = C.examples();
    temporary = !save(keys.data,JSON.stringify(state.rows));
  } else {
    try { state.rows = C.validate(JSON.parse(data)); }
    catch { corrupted = true; temporary = true; }
  }

  const find = id => state.rows.find(r => r.id === id);
  const hideFloat = el => {
    if (el.hidePopover && el.matches(':popover-open')) el.hidePopover();
    el.classList.remove('shown');
  };
  const showFloat = el => {
    if (el.showPopover) el.showPopover();
    el.classList.add('shown');
  };
  let timer, undo;
  function toast(text, undoHandler, isError=false) {
    clearTimeout(timer);
    hideFloat(notice);
    (panel.open ? panel : document.body).append(notice);
    undo = undoHandler;
    notice.innerHTML=icon(isError?'alert':'check',17)+`<span>${V.escape(text)}</span>`+
      (undo?V.button('undo','Undo',null,'link'):'')+V.tool('hide-notice','Dismiss message','close');
    showFloat(notice);
    timer=setTimeout(()=>hideFloat(notice),undo?7000:3600);
  }

  function footer() {
    const actions=state.page==='home'?Story.foot():`<span>${icon(temporary?'alert':'laptop',16)}${corrupted?'Could not read this catalog. Restore a backup or reset it from the studio menu.':temporary?'Session only. Download a backup before closing.':'Saved in this browser'}</span>
      ${V.button('backup','Download backup','download','link')}`;
    $('#footer').innerHTML=actions+'<p class="maker">Made by <strong>Akshay Sharma</strong></p>';
  }

  // Commit to storage before updating a persisted catalog, so a full quota never
  // silently drops changes. A blocked storage API falls back to a session.
  function commit(rows, force=false) {
    if (corrupted && !force) { toast('Restore a backup or reset the catalog first.',null,true); return false; }
    let checked;
    try { checked=C.validate(rows); }
    catch { toast('Check the title, date and artwork, then try again.',null,true); return false; }
    const ok=save(keys.data,JSON.stringify(checked));
    if (!ok && (!temporary || corrupted)) {
      toast('Storage is full. Try a smaller cover or remove a release.',null,true);
      return false;
    }
    state.rows=checked;
    temporary=!ok;
    corrupted=false;
    footer();
    return true;
  }
  function update(id, fields) {
    return commit(state.rows.map(r=>r.id===id?{...r,...fields,updated:Date.now()}:r));
  }

  let popupOwner, popupKey;
  function closePop(restore=false) {
    const owner = popupOwner;
    if (!owner) return;
    hideFloat(pop);
    owner.setAttribute('aria-expanded','false');
    popupOwner=null;
    pop.replaceChildren();
    document.body.append(pop);
    if (restore && owner.isConnected) owner.focus({preventScroll:true});
  }
  function openPop(owner, key, r) {
    const same=owner===popupOwner;
    closePop();
    if (same) return;
    popupOwner=owner;
    popupKey=key;
    owner.setAttribute('aria-expanded','true');
    (panel.open?panel:document.body).append(pop);
    pop.className='menu '+key+'-menu';
    pop.innerHTML=V.popup(key,r,state);
    showFloat(pop);
    const a=owner.getBoundingClientRect(), w=pop.offsetWidth, h=pop.offsetHeight;
    let x=key==='status'?a.left:a.right-w;
    const y=innerHeight-a.bottom>=h+16?a.bottom+7:a.top>h+15?a.top-h-7:innerHeight-h-12;
    pop.style.left=Math.max(12,Math.min(innerWidth-w-12,x))+'px';
    pop.style.top=Math.max(12,y)+'px';
    (pop.querySelector('select') || pop.querySelector('button'))?.focus({preventScroll:true});
  }

  let selected, draft, editorDirty, sourceFocus, returnId, confirmAction, editorConflict;
  function preparePanel(kind,html) {
    closePop();
    hideFloat(notice);
    document.body.append(notice);
    if (!panel.open) sourceFocus=document.activeElement;
    panel.className=kind;
    panel.innerHTML=html;
    if (!panel.open) panel.showModal();
    panel.scrollTop=0;
    document.body.classList.add('modal-open');
    (panel.querySelector('[autofocus]') || panel.querySelector('button'))?.focus({preventScroll:true});
  }
  function closePanel() {
    closePop();
    hideFloat(notice);
    document.body.append(notice);
    if (panel.open) panel.close();
    panel.replaceChildren();
    document.body.classList.remove('modal-open');
    if (sourceFocus?.isConnected) sourceFocus.focus({preventScroll:true});
    selected=null; draft=null; editorDirty=false; returnId=null;
  }
  function dismiss() {
    const leave=()=>returnId && find(returnId)?detail(find(returnId)):closePanel();
    if (editorDirty) ask('Discard your changes?','Your unsaved edits will be lost.','Discard',leave);
    else leave();
  }
  function ask(title,desc,ok,fn,danger=true) {
    closePop();
    confirmAction=fn;
    confirmBox.innerHTML=`<h2 id="confirm-title">${V.escape(title)}</h2><p>${V.escape(desc)}</p><div>${V.button('cancel-confirm','Cancel')}${V.button('confirm',ok,null,danger?'btn danger':'btn primary')}</div>`;
    confirmBox.showModal();
  }
  function detail(r) {
    if (!r) return;
    selected=r.id; draft=null; returnId=null; editorDirty=false;
    preparePanel('details',V.details(r));
  }
  function edit(existing, date, copy=false) {
    const original=panel.open?selected:null;
    if(existing) {
      draft=structuredClone(existing);
      if(copy) {
        draft.id=null;
        draft.title=existing.title.slice(0,73)+' (copy)';
        draft.status='Draft'; draft.date=C.plusDays(C.today(),7);
        draft.checks.forEach(c=>c.done=false);
      }
    } else {
      draft={title:'',artist:'',type:'Single',date:date||C.plusDays(C.today(),7),
        status:date && date<C.today()?'Released':'Draft',art:1,platforms:[],notes:''};
    }
    selected=null; returnId=original; editorDirty=false; editorConflict=false;
    preparePanel('edit-panel',V.editor(draft,Boolean(existing&&!copy)));
    scheduleNote();
  }
  // Let the editor keep a double bill. A shared release date is not an error.
  function scheduleNote() {
    const date=$('#editor').elements.date.value;
    const sameDay=state.rows.filter(r=>r.id!==draft.id && r.date===date);
    const names=sameDay.slice(0,2).map(r=>r.title).join(' and ');
    const other=sameDay.length>2?' and '+(sameDay.length-2)+' more':'';
    $('#date-note').textContent=sameDay.length?'Also on this date — '+names+other+'.':'';
  }
  let drawnPage='', heroKey='';
  function refresh() {
    closePop();
    const changed=drawnPage!==state.page;
    if(!changed && state.page==='home') { Story.sync(state.rows); return; }
    const animate=!panel.open && !state.q.trim();
    const old=animate && !changed?Motion.positions():new Map();
    const previous=$('#hero');
    const matches=state.page==='releases'?C.visibleRows(state.rows,state):[];
    const nextKey=state.page==='releases' && !state.q.trim()?V.hero(matches,state.slide):'';
    const focus=main.contains(document.activeElement)?document.activeElement.dataset:null;
    main.innerHTML=state.page==='home'?Story.render(state.rows):state.page==='calendar'?V.calendar(state):
      state.page==='insights'?V.insights(state):V.catalog(state,matches,nextKey);
    const hero=$('#hero');
    if(hero && previous && nextKey===heroKey)hero.replaceWith(previous);
    else if(hero) {
      const prior=Motion.visibleCover(previous);
      const next=Motion.visibleCover(hero);
      const artChanged=prior && (prior.classList[1]!==next.classList[1] ||
        prior.querySelector('img')?.src!==next.querySelector('img')?.src);
      if(artChanged || !previous)hero.classList.add('reveal');
      if(artChanged) Motion.dissolve(hero,prior);
    }
    heroKey=nextKey;
    drawnPage=state.page;
    if(changed)Motion.watchSections();
    if(animate)Motion.draw(old,changed);
    if(state.page==='home')Story.watchPosters();
    if(focus?.action && !changed) {
      const target=[...main.querySelectorAll('[data-action]')].find(el=>
        ['action','id','value','index','date'].every(k=>el.dataset[k]===focus[k]));
      target?.focus({preventScroll:true});
    }
  }
  function paintHeader() {
    const home=state.page==='home', dark=home||state.dark;
    document.body.dataset.page=state.page;
    const h=home?Story.header():V.header(state);
    $('#pages').classList.remove('nav-open');
    $('#pages').setAttribute('aria-label',home?'Main navigation':'Workspace');
    $('#pages').innerHTML=h.nav;
    $('#utilities').innerHTML=h.utilities;
    document.documentElement.dataset.theme=dark?'dark':'light';
    document.querySelector('meta[name=theme-color]').content=dark?'#111112':'#fbfbfa';
    document.title='Cutlist — '+(home?'Film and music release tracker':V.pages[state.page]);
  }
  function navigate(page,filters={}) {
    if(panel.open) closePanel();
    state.page=page;
    Object.assign(state,cleanFilter,{slide:0},filters);
    $('#utilities').classList.remove('expanded');
    hideFloat(notice);
    paintHeader(); refresh(); footer();
    if(page==='home') Story.goTo(chapter(),false);
    else window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }
  function go(page,filters) {
    if (location.hash!=='#'+page) history.pushState(null,'','#'+page);
    navigate(page,filters);
  }
  window.addEventListener('popstate',()=>navigate(pageId()));
  function resetFilters() {
    Object.assign(state,cleanFilter,{slide:0});
    paintHeader();
    refresh();
  }
  function setSlide(delta, absolute) {
    const matches=C.visibleRows(state.rows,state);
    const n=C.spotlight(matches).length;
    if (n<=1) return;
    state.slide=absolute??((state.slide+delta+n)%n);
    const old=$('#hero');
    if (!old) return;
    const focus = document.activeElement.closest('#hero button');
    const prior=Motion.visibleCover(old);
    heroKey=V.hero(matches,state.slide);
    old.outerHTML=heroKey;
    $('#hero').classList.add('reveal');
    Motion.dissolve($('#hero'),prior);
    if (focus) $('#hero [data-action="'+focus.dataset.action+'"]'+(focus.dataset.index?'[data-index="'+focus.dataset.index+'"]':''))?.focus({preventScroll:true});
  }
  function changeStatus(r,status) {
    if (r.status===status) return;
    const future=status==='Released' && r.date>C.today();
    const apply=()=>{
      if(!update(r.id,{status, date:future?C.today():r.date})) return;
      state.slide=0;
      if(state.tab!=='All' && (state.tab==='Released')!==(status==='Released')) state.tab='All';
      if(state.status && state.status!==status) state.status='';
      if(status==='Released') state.windowKey='';
      refresh();
      if(panel.open) {
        $('.detail-copy .status')?.replaceWith(document.createRange().createContextualFragment(V.pill(find(r.id))));
        if(future || r.date<C.today()) detail(find(r.id));
      }
      toast('Marked as '+status.toLowerCase());
    };
    if(future) ask('Release it today?','The scheduled date will change from '+C.pretty(r.date)+' to today.','Mark released',apply,false);
    else apply();
  }
  function remove(r) {
    ask('Delete “'+r.title+'”?','This will remove the release and its launch checklist from this browser.','Delete',()=>{
      if (!commit(state.rows.filter(x=>x.id!==r.id))) return;
      closePanel(); state.slide=0; refresh();
      toast('Release deleted',()=>{
        if(find(r.id)) return;
        if(commit([...state.rows,r])) { refresh(); toast('Release restored'); }
      });
    });
  }

  function saveEditor(form) {
    if (editorConflict) {
      ask('Save as a new release?', 'Another tab changed this release. Save your edits as a separate copy to keep both versions.', 'Save copy', () => {
        draft.id=null;
        editorConflict=false;
        saveEditor(form);
      },false);
      return;
    }
    const data=new FormData(form);
    const values=Object.fromEntries(data);
    for(const name of ['title','artist']) {
      const input=form.elements[name];
      if (!input.value.trim()) {
        input.setCustomValidity('Please enter a value.');
        input.reportValidity(); return;
      }
      values[name]=input.value.trim();
    }
    if (values.status==='Released' && values.date>C.today()) {
      form.elements.date.setCustomValidity('Choose today or an earlier date, or use Scheduled.');
      form.elements.date.reportValidity(); return;
    }
    const editing=Boolean(draft.id);
    const id=draft.id||('r-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10));
    const checks=draft.checks||C.checklist(values.type,values.status==='Released'?4:0);
    const record={...values,id,checks,platforms:data.getAll('platforms'),art:draft.art,updated:Date.now()};
    const rows=editing?state.rows.map(r=>r.id===id?record:r):[record,...state.rows];
    if(!commit(rows)) return;
    const returnDetail=editing&&returnId;
    closePanel(); state.slide=0;
    if(state.page==='releases') {
      if(!editing) state.sort='auto';
      if(!C.visibleRows([record],state).length) Object.assign(state,cleanFilter);
    }
    if(state.page==='calendar') state.month=record.date.slice(0,7)+'-01';
    paintHeader(); refresh();
    if(returnDetail || !editing) detail(find(id));
    toast(editing?'Changes saved':'Release created');
  }
  function changeChecks(checks, action) {
    const before=C.pending(find(selected));
    if(!update(selected,{checks})) return false;
    const r = find(selected);
    $('#progress').innerHTML=V.progress(r);
    if(action==='tick') {
      Motion.checklist($('#progress'),before,r);
      if(before && !C.pending(r))toast('Launch checklist complete');
      else hideFloat(notice);
    }
    if(action!=='tick') $('#tasks').innerHTML=checks.map(V.task).join('');
    refresh();
    return true;
  }

  async function uploadCover(input) {
    const f=input.files[0]; if(!f) return;
    const note=$('#upload-note'), form=$('#editor'), submit=form.querySelector('[type=submit]');
    const message='Choose a JPG, PNG or WebP image up to 10 MB.';
    if (!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>10*1024*1024) {
      note.textContent=message; input.value=''; return;
    }
    const url=URL.createObjectURL(f);
    try {
      submit.disabled=true; note.textContent='Preparing cover…';
      const img=new Image();
      img.src=url;
      await img.decode();
      if (!form.isConnected) return;
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,1024/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*scale)); canvas.height=Math.max(1,Math.round(img.height*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      const file=canvas.toDataURL('image/webp',0.82);
      if(file.length>1400000) throw Error();
      draft.art=file; editorDirty=true;
      document.querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',b.classList.contains('upload')));
      $('.swatch.upload').innerHTML=V.art(file);
      note.textContent='Custom artwork selected. Click it to replace.';
    } catch { note.textContent=message; }
    finally { submit.disabled=false; input.value=''; URL.revokeObjectURL(url); }
  }
  async function copyBrief(r) {
    const text=C.releaseBrief(r);
    try {
      await navigator.clipboard.writeText(text);
      toast('Release brief copied');
    } catch {
      const area=$('#brief-fallback');
      if(!area) return;
      area.value=text;
      area.hidden=false;
      area.select();
      toast('Select and copy the brief below.');
    }
  }

  function openCard(r) {
    if(!r)return;
    returnId=panel.open?selected:null;
    selected=r.id;
    preparePanel('poster-panel',V.poster(r));
    drawCard('portrait');
  }
  async function drawCard(format) {
    const r=find(selected), preview=$('.poster-preview');
    const saveBtn=$('[data-action="save-card"]');
    const canvas=document.createElement('canvas');
    const label=[r.title,r.artist,r.type,C.pretty(r.date),...r.platforms].join(', ');
    canvas.setAttribute('aria-label',label);
    canvas.setAttribute('role','img');
    const {title,artist,type,art,date,platforms}=r;
    saveBtn.disabled=true;
    preview.setAttribute('aria-busy','true');
    preview.dataset.format=format;
    $('#resolution').textContent='1080 × '+Poster.formats[format]+' px';
    for(const el of panel.querySelectorAll('[data-action="format"]'))el.setAttribute('aria-pressed',String(el.dataset.value===format));
    // Ignore a pending decode after closing the panel or choosing another ratio.
    const active=()=>preview.isConnected && preview.dataset.format===format;
    try {
      await Poster.paint(canvas,{title,artist,type,art,date,platforms},format);
      if(!active())return;
      preview.replaceChildren(canvas);
      saveBtn.disabled=false;
    } catch {
      if(active()) preview.textContent='Could not prepare this cover. Choose another artwork and try again.';
    } finally { if(active())preview.setAttribute('aria-busy','false'); }
  }
  function saveCard(r) {
    const canvas=$('.poster-preview canvas');
    if(!canvas || !r)return;
    const stem=r.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'release';
    const filename=stem+'-'+canvas.width+'x'+canvas.height+'.png';
    try {
      canvas.toBlob(blob=>{
        if(blob)download(blob,'image/png',filename);
        else toast('Could not save this card. Try again.',null,true);
      },'image/png');
    } catch {
      toast('Use the hosted demo or a local web server to download cards.',null,true);
    }
  }
  function download(text,mime,filename) {
    const link=document.createElement('a');
    link.download=filename; link.href=URL.createObjectURL(new Blob([text],{type:mime}));
    document.body.append(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  async function importBackup(input) {
    const file=input.files[0]; input.value='';
    if(!file) return;
    try {
      if(file.size>8*1024*1024) throw Error();
      const b=JSON.parse(await file.text());
      if (b.version!==1 || b.app!=='Cutlist') throw Error();
      const rows=C.validate(b.releases);
      ask('Restore '+rows.length+' releases?','This will replace the current catalog in this browser.','Restore',()=>replaceCatalog(rows));
    } catch { toast('Choose a valid Cutlist JSON backup under 8 MB.',null,true); }
  }
  function replaceCatalog(rows) {
    if(!commit(rows,true)) return;
    state.sort='auto'; state.month=C.today().slice(0,7)+'-01';
    go('releases'); toast('Catalog updated');
  }
  function moveMonth(step) {
    const d=C.localDate(state.month);
    d.setMonth(d.getMonth()+step);
    if(d.getFullYear()<1900||d.getFullYear()>2199) return;
    state.month=C.iso(d); refresh();
    $('.month').classList.add('shift');
    $(step>0?'[data-action=next-month]':'[data-action=prev-month]')?.focus({preventScroll:true});
  }

  function search(input) {
    state.q=input.value;
    state.slide=0;
    input.parentElement.classList.toggle('has-value',!!state.q);
    if (state.page!=='releases') {
      history.pushState(null,'','#releases'); state.page='releases';
      document.body.dataset.page=state.page;
      $('#pages').innerHTML=V.header(state).nav;
      document.title='Cutlist — Releases';
    }
    window.scrollTo(0,0); refresh();
  }
  function focusSearch() {
    if (innerWidth<=820) $('#utilities').classList.add('expanded');
    $('#find').focus(); $('#find').select();
  }
  function clearSearch() {
    const input=$('#find'); input.value=''; search(input);
    $('#utilities').classList.remove('expanded');
    if (innerWidth>820) input.focus();
  }

  document.addEventListener('submit',e=>{
    e.preventDefault();
    const form=e.target;
    if (form.id==='editor') saveEditor(form);
    if (form.id==='filters') {
      const filters=Object.fromEntries(new FormData(form));
      if(filters.from && filters.to && filters.from>filters.to) {
        form.elements.to.setCustomValidity('End date must be on or after the start date.');
        form.elements.to.reportValidity();
        return;
      }
      Object.assign(state,filters,{slide:0});
      if(state.windowKey && (state.tab==='Released'||state.windowKey==='late'))state.tab='All';
      if(state.status && state.tab!=='All' && (state.status==='Released')!==(state.tab==='Released')) state.tab='All';
      refresh();
      $('[data-action="filter"]').focus({preventScroll:true});
    }
    if (form.id==='add-task') {
      const label=form.elements.task.value.trim();
      if (!label) return;
      const checks=find(selected).checks;
      if(checks.length>=50) { toast('This checklist has reached 50 tasks.',null,true); return; }
      if(changeChecks([...checks,{label,done:false}],'add')) { form.reset(); form.elements.task.focus(); }
    }
  });
  document.addEventListener('input',e=>{
    const el=e.target;
    if(el.id==='find') search(el);
    const filters=el.closest('#filters');
    if(filters){
      filters.elements.to.setCustomValidity('');
      if(el.name==='windowKey' && el.value && filters.elements.status.value==='Released')filters.elements.status.value='';
      if(el.name==='status' && el.value==='Released')filters.elements.windowKey.value='';
    }
    if(el.closest('#editor')) {
      if(el.name==='date') scheduleNote();
      el.setCustomValidity?.('');
      $('#editor').elements.date.setCustomValidity('');
      editorDirty=true;
    }
  });
  document.addEventListener('change',e=>{
    const el=e.target;
    if(el.matches('[data-preview-check]')) Story.check(el);
    if(el.matches('[data-task]')) {
      const checks=structuredClone(find(selected).checks);
      checks[Number(el.dataset.index)].done=el.checked;
      if(!changeChecks(checks,'tick')) el.checked=!el.checked;
    }
    if(el.id==='cover-file') uploadCover(el);
    if(el.id==='restore-file') importBackup(el);
  });

  document.addEventListener('click',e=>{
    if (e.target.closest('.skip')) { e.preventDefault(); main.focus(); return; }
    if (e.target.closest('[data-chapter]')) {
      if(e.metaKey||e.ctrlKey||e.shiftKey) return;
      const id=e.target.closest('[data-chapter]').dataset.chapter;
      e.preventDefault();
      if (location.hash!=='#'+id)history.pushState(null,'','#'+id);
      Story.goTo(id); return;
    }
    if (e.target.closest('a[data-page]')) {
      if(e.metaKey||e.ctrlKey||e.shiftKey) return;
      e.preventDefault(); go(e.target.closest('a[data-page]').dataset.page); return;
    }
    const el=e.target.closest('[data-action]');
    if(state.page==='home' && !e.target.closest('.site-header'))Story.menu(false);
    if (!el) {
      if (!pop.contains(e.target)) closePop();
      if(e.target===panel || e.target===confirmBox) {
        const b=e.target.getBoundingClientRect();
        if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) {
          if (e.target===panel) dismiss(); else confirmBox.close();
        }
      }
      return;
    }
    const {action,id,value,index,date}=el.dataset;
    const r=find(id);
    if(['filter','sort','workspace','more','status'].includes(action)) { openPop(el,action,r); return; }
    closePop();
    switch(action) {
      case 'home': e.preventDefault(); go('home'); break;
      case 'scene': case 'scene-step': case 'preview': case 'menu': case 'step': case 'pick-day':
        Story.handle(action,el); break;
      case 'plan': go('releases'); edit(); break;
      case 'spotlight': go('releases'); if(r) detail(r); break;
      case 'scope':
        go('releases',{tab:value==='released'?'Released':'All',
          windowKey:value==='week'||value==='open'?value:'',sort:'auto'});
        break;
      case 'show-calendar': {
        if(!r)break;
        state.month=r.date.slice(0,7)+'-01';
        go('calendar');
        const day=$('[data-action="day"][data-date="'+r.date+'"]');
        day?.focus({preventScroll:true});
        day?.scrollIntoView({block:'nearest'});
        break;
      }
      case 'mobile-search': focusSearch(); break;
      case 'clear-q': clearSearch(); break;
      case 'theme':
        Motion.theme(()=>{
          state.dark=!state.dark; save(keys.dark,String(state.dark)); paintHeader();
          $('[data-action=theme]')?.focus({preventScroll:true});
        });break;
      case 'slide': setSlide(0,Number(index)); break;
      case 'next-slide': setSlide(1); break;
      case 'prev-slide': setSlide(-1); break;
      case 'new': edit(null,date); break;
      case 'edit': edit(r); break;
      case 'duplicate': edit(r,null,true); break;
      case 'delete': remove(r); break;
      case 'detail': detail(r); break;
      case 'dismiss': dismiss(); break;
      case 'confirm': confirmBox.close(); confirmAction?.(); break;
      case 'cancel-confirm': confirmBox.close(); break;
      case 'undo': { const cb=undo; undo=null; cb?.(); break; }
      case 'hide-notice': hideFloat(notice); break;
      case 'tab':
        state.tab=value; state.slide=0;
        if(value==='Released'||(value==='Upcoming' && state.windowKey==='late'))state.windowKey='';
        if(state.status && value!=='All' && (value==='Released')!==(state.status==='Released')) state.status='';
        refresh(); break;
      case 'sort-by': state.sort=value; refresh(); $('[data-action="sort"]').focus({preventScroll:true}); break;
      case 'grid': case 'list': state.layout=action; save(keys.layout,action); refresh(); break;
      case 'clear-filters': Object.assign(state,filterFields,{slide:0}); refresh(); break;
      case 'clear-chip': state[value]=''; state.slide=0; refresh(); break;
      case 'reset': resetFilters(); break;
      case 'change': changeStatus(r,value); break;
      case 'choose-art':
        draft.art=Number(index); editorDirty=true;
        document.querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',b===el));
        $('#upload-note').textContent='Pick a cover or upload a JPG, PNG or WebP.'; break;
      case 'upload-art': $('#cover-file').click(); break;
      case 'remove-task': {
        const before=find(selected), next=before.checks.filter((c,i)=>i!==Number(index));
        if(changeChecks(next,'remove')) toast('Task removed',()=>{
          if(selected!==before.id) return;
          const list=[...find(selected).checks];
          list.splice(Number(index),0,before.checks[Number(index)]);
          if(changeChecks(list,'restore')) toast('Task restored');
        });
        break;
      }
      case 'prev-month': moveMonth(-1); break;
      case 'next-month': moveMonth(1); break;
      case 'today': state.month=C.today().slice(0,7)+'-01'; refresh(); break;
      case 'day': selected=null; preparePanel('day-panel',V.day(state.rows,date)); break;
      case 'status-filter': go('releases',{status:value}); break;
      case 'home-card': go('releases'); openCard(r); break;
      case 'poster': openCard(r); break;
      case 'format': drawCard(value); break;
      case 'save-card': saveCard(r); break;
      case 'copy-brief': copyBrief(r); break;
      case 'event': case 'export-ics':
        download(C.calendarFile(r?[r]:state.rows),'text/calendar;charset=utf-8',r?'cutlist-'+r.date+'.ics':'cutlist-calendar.ics'); break;
      case 'backup':
        download(JSON.stringify({app:'Cutlist',version:1,releases:state.rows},null,2),'application/json','cutlist-'+C.today()+'.json'); break;
      case 'restore': $('#restore-file').click(); break;
      case 'examples':
        ask('Reset sample catalog?','This replaces all current releases with the ten samples. Download a backup first if you want to keep your work.','Reset',()=>replaceCatalog(C.examples())); break;
      case 'empty':
        ask('Clear this catalog?','All releases and tasks in this browser will be removed. Save a backup first if you need to keep them.','Clear catalog',()=>replaceCatalog([])); break;
    }
  });

  panel.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  window.addEventListener('resize',()=>closePop());
  document.addEventListener('scroll',e=>{if(popupOwner&&!pop.contains(e.target))closePop();},true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && popupOwner) {e.preventDefault();closePop(true);return;}
    if(e.key==='Tab' && popupOwner) {
      const list=[...pop.querySelectorAll('select, input, button:not([disabled])')];
      if((e.shiftKey && document.activeElement===list[0]) || (!e.shiftKey && document.activeElement===list.at(-1))) {
        e.preventDefault(); (e.shiftKey?list.at(-1):list[0]).focus();
      }
      return;
    }
    if(panel.open||confirmBox.open||popupOwner) return;
    if(state.page==='home'){
      if(e.key==='Escape') Story.menu(false);
      if(['ArrowRight','ArrowLeft'].includes(e.key) && e.target.closest('.opening')) {
        e.preventDefault();
        Story.swipe(e.key==='ArrowRight'?1:-1);
        if(!e.target.closest('.scene-step')) $('.opening [data-action=scene][aria-pressed=true]')?.focus({preventScroll:true});
      }
      return;
    }
    if(e.key==='Escape' && (e.target.id==='find'||state.q||$('#utilities').classList.contains('expanded'))) {
      e.preventDefault(); clearSearch(); return;
    }
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select')) return;
    if(['ArrowRight','ArrowLeft'].includes(e.key)&&e.target.closest('#hero')){
      e.preventDefault(); setSlide(e.key==='ArrowRight'?1:-1); return;
    }
    if(e.key==='/') {e.preventDefault(); focusSearch();}
    if(e.key.toLowerCase()==='n') {e.preventDefault(); edit();}
  });
  let touch;
  main.addEventListener('touchstart',e=>{
    touch=e.target.closest('#hero,.opening')?e.touches[0]:null;
  },{passive:true});
  main.addEventListener('touchend',e=>{
    if (!touch) return;
    const d=e.changedTouches[0].clientX-touch.clientX;
    if (Math.abs(d)>55 && Math.abs(d)>Math.abs(e.changedTouches[0].clientY-touch.clientY)*1.5) {
      if(state.page==='home')Story.swipe(d>0?-1:1);
      else setSlide(d>0?-1:1);
    }
    touch=null;
  },{passive:true});

  // Synchronize a second tab unless it is in the middle of an edit.
  window.addEventListener('storage',e=>{
    if (e.key!==keys.data || !e.newValue) return;
    try {
      const incoming=C.validate(JSON.parse(e.newValue));
      if (confirmBox.open) confirmBox.close();
      const conflict = draft?.id && JSON.stringify(find(draft.id)) !== JSON.stringify(incoming.find(x=>x.id===draft.id));
      if (conflict) editorConflict=true;
      const id=selected;
      if (panel.open && !draft) closePanel();
      state.rows=incoming;
      if(draft) scheduleNote();
      refresh();
      if (id && find(id)) detail(find(id));
      toast(conflict?'This release changed in another tab. Your draft is safe.':'Catalog updated in another tab.');
    } catch { toast('Unable to read changes from the other tab.',null,true); }
  });
  let lastDay=C.today();
  window.addEventListener('focus',()=>{
    if(lastDay!==C.today()){ lastDay=C.today(); state.slide=0; refresh(); }
  });
  paintHeader(); refresh(); footer();
  if(state.page==='home') Story.goTo(chapter(),false);
})();
