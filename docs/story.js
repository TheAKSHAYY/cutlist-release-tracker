/* The homepage walkthrough has its own state so trying it leaves the catalog untouched. */
const Story = (() => {
  'use strict';
  const C = Cutlist, V = Views;
  const films = C.examples().filter(r=>[0,1,3].includes(r.art)).sort((a,b)=>a.art-b.art);
  const chapters = ['home','workflow','cards','faq'];
  const sections = ['Overview','How it works','Cards','FAQ'];
  const steps = [
    ['Pick a project', 'Start with a film or a record. Keep the cover, credits and release details together. Try switching covers in the preview.'],
    ['Choose a date', 'Pick a day in the preview. In the studio, you can see every release on a monthly calendar and export the dates.'],
    ['Finish the checklist', 'Tick off the last tasks to see when you’re ready. The studio builds a different checklist for film and music.']
  ];
  const questions = [
    ['Do I need an account?', 'Open the studio and start right away. The ten sample releases are fictional. You can edit them, add your own or clear the catalog from the studio menu.'],
    ['What can I track?', 'Singles, EPs, albums, music videos, short films and feature films. Each release has a date, artwork, credits, platforms, notes and its own checklist.'],
    ['Where is my work saved?', 'Your catalog lives in this browser on this device. From the AS menu, download a backup to keep a copy. Restore the file in another browser to move your work.'],
    ['Will Cutlist publish my work?', 'You handle distribution. Cutlist helps you prepare, copy a release brief and export dates to your calendar. Set a release to Released when it goes live.']
  ];
  let scene=0, step=0, preview=1, reel=films;
  const projects=films.map((r,i)=>({...r,date:C.plusDays(C.today(),i+3),checks:C.checklist(r.type,2)}));
  const $ = sel=>document.querySelector(sel);
  const link = (label,cls='story-cta',glyph='arrow') => `<a class="${cls}" href="#releases" data-page="releases">${label} ${icon(glyph,19)}</a>`;
  const jump = (id,label,cls='') => `<a href="#${id}" class="${cls}" data-chapter="${id}">${label}</a>`;
  const two = n=>String(n).padStart(2,'0');
  const header = () => ({
    nav: chapters.map((id,i)=>jump(id,sections[i])).join(''),
    utilities: `<a class="studio-link" href="#calendar" data-page="calendar">${icon('calendar',16)} Calendar</a>`+V.tool('menu','Toggle navigation','menu','aria-controls="pages" aria-expanded="false"')
  });
  const selector = index => `<div class="stills" role="group" aria-label="Sample releases">${films.map((r,i)=>
    `<button type="button" data-action="preview" data-index="${i}" aria-label="Choose ${r.title}" aria-pressed="${index===i}">${V.art(r.art,'still')}</button>`
  ).join('')}</div>`;

  // The poster follows the actual catalog. Only the interactive tour uses sample data.
  function schedule() {
    if(!reel.length)return `<div class="blank-reel">${icon('calendar')} Your calendar is clear. ${V.button('plan','Plan a release','add','link')}</div>`;
    const title=C.isReleased(reel[0])?'Released':reel[0].date<C.today()?'Past due':'Up next';
    const arrow=(delta,label,glyph)=>reel.length>1?V.tool('scene-step',label,glyph,`data-index="${delta}"`,'tool scene-step'):'';
    return `<div class="reel-label"><span class="mono">${title}</span>
        <a href="#releases" data-page="releases">All releases ${icon('arrow',15)}</a></div>
      ${arrow(-1,'Previous release','prev')}
      <div class="reel-tracks" style="--length:${reel.length}" role="group" aria-label="${title}">
        ${reel.map((r,i)=>`<div class="reel-item">
          <button type="button" data-action="scene" data-index="${i}" aria-pressed="${i===scene}" aria-label="Show ${V.escape(r.title)}, ${C.pretty(r.date)}, ${r.status}">
            ${V.art(r.art,'still')}
            <span class="reel-copy"><strong>${V.escape(r.title)}</strong>
              <span>${C.pretty(r.date,{month:'short',day:'numeric'})} <i class="s${C.stages.indexOf(r.status)}"></i> ${r.status}</span>
            </span></button>
          ${V.tool('spotlight','Open '+r.title,'outward',`data-id="${r.id}"`,'tool open-track')}
        </div>`).join('')}
      </div>${arrow(1,'Next release','next')}`;
  }
  function sync(rows) {
    const id=reel[scene]?.id;
    reel=C.spotlight(rows);
    scene=Math.max(0,reel.findIndex(r=>r.id===id));
    $('.scene-bar').innerHTML=schedule();
    $('.scene').innerHTML=V.art(reel[scene]?.art??0,'hero-art');
    $('#cards').innerHTML=cardSection();
    Motion.watchSections();
    watchPosters();
  }
  const stepList = () => steps.map(([title,subtitle],i)=>`<div class="step">
      <button type="button" data-action="step" data-index="${i}" aria-expanded="${step===i}" aria-controls="step-${i}"><span class="mono">${two(i+1)}</span>${title}${icon('arrow',21)}</button>
      <div class="hint" id="step-${i}" ${step===i?'':'hidden'}><p>${subtitle}</p></div></div>`).join('');
  const completion = r=> `<div class="try-meter">${V.progress(r)}</div>`;

  function previewPanel() {
    const r=projects[preview], done=C.pending(r)===0;
    const day=d=>C.pretty(d,{weekday:'short'});
    let content;
    if(step===0) {
      content=`<div class="try-select"><span>Sample releases</span>${selector(preview)}</div>`;
    } else if(step===1) {
      content=`<div class="try-date"><div class="spread"><strong>Release date</strong><span>${C.pretty(r.date)}</span></div><div class="week">
        ${Array.from({length:7},(_,i)=>{
          const d=C.plusDays(C.today(),i+1);
          return `<button type="button" data-action="pick-day" data-date="${d}" aria-label="${C.pretty(d)}" aria-pressed="${d===r.date}">${day(d)}<strong>${Number(d.slice(-2))}</strong></button>`;
        }).join('')}</div></div>`;
    } else {
      content=completion(r)+`<div class="try-tasks">${r.checks.map((c,i)=>`<label><input type="checkbox" data-preview-check="${i}" ${c.done?'checked':''}><span>${c.label}</span></label>`).join('')}</div>`;
    }
    return `<div class="try-art">${V.art(r.art,'hero-art')}
      <div><span>${r.type}  /  ${r.artist}</span><strong>${r.title}</strong></div></div>
      <div class="try-body">${content}
      <div class="try-controls"><span class="mono">${done && step===2?'Ready for release':'Preview &nbsp; '+two(step+1)+' / 03'}</span>
      ${step<2?`<button type="button" class="story-cta" data-action="step" data-index="${step+1}">${step===0?'Choose date':'See checklist'} ${icon('arrow',16)}</button>`:link('Open studio')}
      </div></div>`;
  }

  function cardSection() {
    const selection=reel.length?reel:films;
    return `<div class="print-stack" data-reveal="prints" aria-hidden="true">
      ${selection.map((r,i)=>`<div class="print" data-cover="${i}">${V.art(r.art,'jacket')}</div>`).join('')}
    </div><div class="print-copy" data-reveal="right"><div class="story-kicker mono">Release cards</div>
      <h2 id="card-heading">Ready to <br>share<em>.</em></h2>
      <p>Turn your cover, credits and release date into a poster. Save a square, portrait or story PNG. Your notes and tasks stay private.</p>
      ${reel.length?V.button('home-card','Make a card','photo','story-cta',`data-id="${reel[0].id}"`):V.button('plan','Plan a release','add','story-cta')}
    </div>`;
  }
  let lazyPrint;
  function watchPosters() {
    lazyPrint?.disconnect();
    const stack=$('.print-stack');
    if(!stack || typeof Poster==='undefined')return;
    async function paint() {
      lazyPrint?.disconnect();
      const rows=reel.length?reel:films;
      // Let scroll and input run between preview renders. Exports stay full size.
      const scale=Math.min(.45,Math.max(.28,stack.clientWidth/1080));
      for(const tile of stack.querySelectorAll('[data-cover]')) {
        await new Promise(resolve=>{
          if(window.requestIdleCallback)window.requestIdleCallback(resolve,{timeout:180});
          else requestAnimationFrame(resolve);
        });
        if(!stack.isConnected)return;
        const {title,artist,type,art,date,platforms}=rows[Number(tile.dataset.cover)];
        const canvas=document.createElement('canvas');
        try {
          await Poster.paint(canvas,{title,artist,type,art,date,platforms},'portrait',scale);
          tile.replaceChildren(canvas);
        } catch { /* Leave the cover visible if rendering is unavailable. */ }
      }
    }
    if(!('IntersectionObserver' in window)){paint();return;}
    lazyPrint=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting))paint();
    },{rootMargin:'480px 0px'});
    lazyPrint.observe(stack);
  }
  function render(rows=films) {
    reel=C.spotlight(rows);
    scene=0;
    return `<section class="opening" aria-labelledby="pitch">
      <div class="scene">${V.art(reel[scene]?.art??0,'hero-art')}</div>
      <div class="wrap pitch">
        <div class="story-kicker mono">Film &amp; music release tracker</div>
        <h1 id="pitch"><span><b>Own your</b></span> <span><b>release day<em>.</em></b></span></h1>
        <p>See what’s coming out, what’s live and what still needs work across your films and music.</p>
        <div class="story-actions">${link('Open tracker')}${jump('workflow','<span>'+icon('play',15)+'</span> How it works','tour-link')}</div>
      </div>
      <div class="wrap scene-bar" aria-label="Release schedule" role="region">${schedule()}</div>
    </section>
    <section class="wrap workflow" id="workflow" aria-labelledby="walk-heading">
      <div class="step-copy" data-reveal="left">
        <div class="story-kicker mono">How it works</div>
        <h2 id="walk-heading">From draft <br>to debut<em>.</em></h2>
        <div class="steps">${stepList()}</div>
      </div>
      <div class="try-box" data-reveal="right"><div class="try-inner" data-stage="${step}">${previewPanel()}</div></div>
    </section>
    <section class="wrap card-tour" id="cards" aria-labelledby="card-heading">${cardSection()}</section>
    <section class="wrap questions" id="faq" aria-labelledby="faq-heading">
      <div data-reveal="left"><div class="story-kicker mono">FAQ</div><h2 id="faq-heading">Questions<em>?</em></h2></div>
      <div data-reveal="right">${questions.map(([q,a])=>`<details><summary>${q}${icon('add',20)}</summary><p>${a}</p></details>`).join('')}</div>
    </section>
    <section class="wrap finale" data-reveal="left">
      ${V.art(1,'hero-art')}
      <h2>Set your date<em>.</em></h2>
      <button type="button" data-action="plan" class="story-cta">Plan a release ${icon('arrow',19)}</button>
    </section>`;
  }

  const foot = () => `${jump('home','<img src="assets/cutlist.svg" width="25" height="25" alt=""> Cutlist','brand')}
    <div>${jump('home','Back to top '+icon('slideDown',17),'to-top')} ${link('Open studio','studio-link','outward')}</div>`;
  function menu(show) {
    const b=$('[data-action="menu"]');
    if(!b) return;
    $('#pages').classList.toggle('nav-open',show);
    b.setAttribute('aria-expanded',String(show));
    b.innerHTML=icon(show?'close':'menu',21);
  }
  function goTo(id,smooth=true) {
    menu(false);
    const top=id==='home'?0:Math.round($('#'+id).getBoundingClientRect().top+scrollY);
    window.scrollTo({top,behavior:smooth && !Motion.limited()?'smooth':'instant'});
    for (const a of document.querySelectorAll('#pages a')) {
      if(a.dataset.chapter===id) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  function showScene(index) {
    if(!reel.length) return;
    const next=(index+reel.length)%reel.length;
    if(next===scene)return;
    scene=next;
    Motion.replaceArt($('.scene'),V.art(reel[scene].art,'hero-art'));
    document.querySelectorAll('[data-action="scene"]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===scene)));
    Motion.enter($('.reel-item [aria-pressed=true] .reel-copy'));
  }
  function handle(action,el) {
    const i=Number(el.dataset.index);
    if(action==='menu') { menu(el.getAttribute('aria-expanded')==='false'); return; }
    if(action==='scene-step') { showScene(scene+i); return; }
    if(action==='scene') {
      if(scene===i) el.nextElementSibling.click();
      else showScene(i);
      return;
    }
    if(!['step','preview','pick-day'].includes(action)) return;
    const fromList=el.closest('.steps');
    if(action==='step') {
      step=i;
      document.querySelectorAll('.step').forEach((box,j)=>{
        box.firstElementChild.setAttribute('aria-expanded',String(step===j));
        box.lastElementChild.hidden=step!==j;
      });
    }
    if(action==='preview') preview=i;
    if(action==='pick-day') projects[preview].date=el.dataset.date;
    const panel=$('.try-inner');
    panel.dataset.stage=step;
    panel.innerHTML=previewPanel();
    Motion.enter(action==='pick-day'?$('.try-date .spread span'):action==='preview'?$('.try-art'):panel);
    if(!fromList) {
      const focus=action==='step'?panel.querySelector('button,input,a'):panel.querySelector('[aria-pressed=true]');
      focus?.focus({preventScroll:true});
    }
    if(action==='step' && matchMedia('(max-width:820px)').matches) {
      $('.try-box').scrollIntoView({block:'center',behavior:Motion.limited()?'instant':'smooth'});
    }
  }
  function check(input) {
    const r=projects[preview];
    const before=C.pending(r);
    r.checks[Number(input.dataset.previewCheck)].done=input.checked;
    $('.try-meter').innerHTML=V.progress(r);
    $('.try-controls .mono').textContent=C.pending(r)?'Preview   03 / 03':'Ready for release';
    Motion.checklist($('.try-meter'),before,r);
  }
  return {header,render,sync,watchPosters,foot,chapters,goTo,handle,check,menu,swipe:delta=>showScene(scene+delta)};
})();
