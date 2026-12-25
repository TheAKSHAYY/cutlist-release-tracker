/* The homepage walkthrough has its own state so trying it leaves the catalog untouched. */
const Story = (() => {
  'use strict';
  const C = Cutlist, V = Views;
  const films = C.examples().filter(r=>[0,1,3].includes(r.art)).sort((a,b)=>a.art-b.art);
  const chapters = ['home','workflow','faq'];
  const sections = ['Overview','How it works','FAQ'];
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
  let scene=0, step=0, preview=1;
  const projects=films.map((r,i)=>({...r,date:C.plusDays(C.today(),i+3),checks:C.checklist(r.type,2)}));
  const $ = sel=>document.querySelector(sel);
  const link = (label,cls='story-cta',glyph='arrow') => `<a class="${cls}" href="#releases" data-page="releases">${label} ${icon(glyph,19)}</a>`;
  const jump = (id,label,cls='') => `<a href="#${id}" class="${cls}" data-chapter="${id}">${label}</a>`;
  const two = n=>String(n).padStart(2,'0');
  const header = () => ({
    nav: chapters.map((id,i)=>jump(id,sections[i])).join(''),
    utilities: link('Open studio','studio-link','outward')+V.tool('menu','Toggle navigation','menu','aria-controls="pages" aria-expanded="false"')
  });
  const selector = (index,action) => `<div class="stills" role="group" aria-label="${action==='scene'?'Featured artwork':'Sample releases'}">${films.map((r,i)=>
    `<button type="button" data-action="${action}" data-index="${i}" aria-label="${action==='scene'?'Show':'Choose'} ${r.title}" aria-pressed="${index===i}">${V.art(r.art,'still')}</button>`
  ).join('')}</div>`;
  const caption = () => `<strong>${films[scene].title}</strong><span>${films[scene].type} <i></i> ${films[scene].artist}</span>`;
  const stepList = () => steps.map(([title,subtitle],i)=>`<div class="step">
      <button type="button" data-action="step" data-index="${i}" aria-expanded="${step===i}" aria-controls="step-${i}"><span class="mono">${two(i+1)}</span>${title}${icon('arrow',21)}</button>
      <div class="hint" id="step-${i}" ${step===i?'':'hidden'}><p>${subtitle}</p></div></div>`).join('');
  const completion = r=> `<div class="try-meter">${V.progress(r)}</div>`;

  function previewPanel() {
    const r=projects[preview], done=C.pending(r)===0;
    const day=d=>C.pretty(d,{weekday:'short'});
    let content;
    if(step===0) {
      content=`<div class="try-select"><span>Sample releases</span>${selector(preview,'preview')}</div>`;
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

  function render() {
    return `<section class="opening" aria-labelledby="pitch">
      <div class="scene">${V.art(films[scene].art,'hero-art')}</div>
      <div class="wrap pitch">
        <div class="story-kicker mono">Film &amp; music release tracker</div>
        <h1 id="pitch"><span><b>Own your</b></span> <span><b>release day<em>.</em></b></span></h1>
        <p>Plan your premieres, track launch tasks and keep every film and music release on one calendar.</p>
        <div class="story-actions">${link('Start planning')}${jump('workflow','<span>'+icon('play',15)+'</span> How it works','tour-link')}</div>
      </div>
      <div class="wrap scene-bar">
        ${jump('workflow',icon('slideDown',17)+' Scroll to explore','scroll-link mono')}
        <div class="scene-switch">
          <div class="now-showing" aria-live="polite" aria-atomic="true">${caption()}</div>
          ${selector(scene,'scene')}
        </div>
      </div>
    </section>
    <section class="wrap workflow" id="workflow" aria-labelledby="walk-heading">
      <div class="step-copy" data-reveal>
        <div class="story-kicker mono">How it works</div>
        <h2 id="walk-heading">From draft <br>to debut<em>.</em></h2>
        <div class="steps">${stepList()}</div>
      </div>
      <div class="try-box" data-reveal><div class="try-inner" data-stage="${step}">${previewPanel()}</div></div>
    </section>
    <section class="wrap questions" id="faq" aria-labelledby="faq-heading">
      <div data-reveal><div class="story-kicker mono">FAQ</div><h2 id="faq-heading">Questions<em>?</em></h2></div>
      <div data-reveal>${questions.map(([q,a])=>`<details><summary>${q}${icon('add',20)}</summary><p>${a}</p></details>`).join('')}</div>
    </section>
    <section class="wrap finale" data-reveal>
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
    if (index===scene) return;
    scene=(index+films.length)%films.length;
    Motion.replaceArt($('.scene'),V.art(films[scene].art,'hero-art'));
    $('.now-showing').innerHTML=caption();
    Motion.enter($('.now-showing'));
    document.querySelectorAll('[data-action="scene"]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===scene)));
  }
  function handle(action,el) {
    const i=Number(el.dataset.index);
    if(action==='menu') { menu(el.getAttribute('aria-expanded')==='false'); return; }
    if(action==='scene') { showScene(i); return; }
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
  return {header,render,foot,chapters,goTo,handle,check,menu,swipe:delta=>showScene(scene+delta)};
})();
