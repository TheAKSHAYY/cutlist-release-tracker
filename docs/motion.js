/* Focus, scrolling and reading always take priority over decorative motion. */
const Motion = (() => {
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const limited=()=>preference.matches || !Element.prototype.animate;
  const ease='cubic-bezier(.22,1,.36,1)';
  function enter(el,delay=0) {
    if(!el||limited())return;
    el.animate([{opacity:.12,transform:'translateY(18px)'},{opacity:1,transform:'none'}],
      {duration:360,delay,easing:ease,fill:'backwards'});
  }
  // Native scrolling controls when each group starts. Never hide content before
  // first paint, or move a control when a user has already focused it.
  const revealed=new WeakSet();
  function reveal(group) {
    const small=innerWidth<=680;
    const side=group.dataset.reveal==='right'?1:-1;
    const distance=small?28:Math.min(innerWidth*.066,100);
    const targets=group.matches('.try-box,.print-stack')?[group]:
      [...group.querySelectorAll('.story-kicker,h2,.step,details,p:not(.step p,details p),.story-cta')];
    targets.forEach((el,i)=>{
      if(el.matches(':focus-within'))return;
      const heading=el.matches('h2,.story-kicker');
      const start={opacity:0,transform:`translate3d(${side*distance}px,${small?-6:-12}px,0)`};
      const end={opacity:1,transform:'translate3d(0,0,0)'};
      if(heading) { start.filter='blur(4px)';end.filter='blur(0)'; }
      const run=el.animate([start,end],{duration:small?620:820,delay:Math.min(i*74,260),
        easing:'cubic-bezier(.19,.82,.25,1)',fill:'backwards'});
      run.id='side-entry';
    });
    if(group.matches('.print-stack'))group.classList.add('spread-prints');
  }
  const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    for(const e of entries) {
      if(limited()||!e.target.isConnected)continue;
      if(e.isIntersecting && !revealed.has(e.target)){
        revealed.add(e.target);
        reveal(e.target);
      } else if(!e.isIntersecting && e.boundingClientRect.top>=innerHeight*.9) {
        // Replay only when returning from above, never on every small scroll.
        revealed.delete(e.target);
        e.target.classList.remove('spread-prints');
      }
    }
  },{rootMargin:'0px 0px -32px 0px'}):null;
  function watchSections(){
    observer?.disconnect();
    if(!limited())document.querySelectorAll('[data-reveal]').forEach(el=>observer?.observe(el));
  }
  preference.addEventListener?.('change',()=>{
    if(limited())document.getAnimations?.().forEach(a=>{if(a.id==='side-entry')a.cancel()});
    watchSections();
  });
  document.addEventListener('focusin',event=>{
    if(!event.target.matches(':focus-visible'))return;
    const group=event.target.closest('[data-reveal]');
    group?.getAnimations({subtree:true}).forEach(a=>{if(a.id==='side-entry')a.finish()});
  });

  // Keep one decoded cover visible while the next one loads, even on rapid swipes.
  function visibleCover(container) {
    const current=container?.querySelector('.hero-art:not(.outgoing)');
    if(current?.style.visibility==='hidden')return container.querySelector('.outgoing') || current;
    return current;
  }
  function dissolve(container,prior) {
    const next=container.querySelector('.hero-art');
    if(!prior || !next || limited())return;
    prior.style.visibility='';
    prior.getAnimations().forEach(animation=>animation.cancel());
    prior.classList.add('outgoing');
    container.insertBefore(prior,next);
    next.style.visibility='hidden';
    const ready=()=>{
      if(!next.isConnected || next.classList.contains('outgoing'))return;
      next.style.visibility='';
      if(limited()){prior.remove();return;}
      const animation=next.animate([
        {opacity:0,transform:'scale(1.025)'},
        {opacity:1,transform:'scale(1)'}
      ],{duration:480,easing:ease});
      animation.onfinish=animation.oncancel=()=>prior.remove();
    };
    const img=next.querySelector('img');
    if(img?.decode)img.decode().then(ready,ready);else ready();
  }
  function replaceArt(el,html) {
    const prior=visibleCover(el);
    el.innerHTML=html;
    dissolve(el,prior);
  }

  const cards=()=>[...document.querySelectorAll('.card-open,.name-cell')].slice(0,36);
  function positions() {
    const rects=new Map();
    if(!limited())for(const b of cards())rects.set(b.dataset.id,b.parentElement.getBoundingClientRect());
    return rects;
  }
  function draw(previous,pageChanged) {
    watchSections();
    if(limited())return;
    if(pageChanged) {
      enter(document.querySelector('.catalog .heading,.other>.heading'));
      enter(document.querySelector('.toolbar,.month-bar'),65);
      document.querySelectorAll('.stats>button,.insight-grid>.box').forEach((el,i)=>enter(el,45*i));
      document.querySelectorAll('.break-row .meter i').forEach(el=>el.animate(
        [{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:650,delay:180,easing:ease,fill:'backwards'}));
    }
    // Animate reordering only when an item has actually moved, using its stable ID.
    const entries=cards().map(b=>[b.parentElement,previous.get(b.dataset.id),b.parentElement.getBoundingClientRect()]);
    let count=0;
    for(const [node,old,now] of entries) {
      if(now.top>innerHeight+120||now.bottom<-80) continue;
      if(!old || Math.abs(old.width-now.width)>20) {enter(node,Math.min(140,30*count++));continue;}
      const dx=old.left-now.left,dy=old.top-now.top;
      if(Math.abs(dx)+Math.abs(dy)<2) continue;
      if(Math.abs(dy)>innerHeight/2){enter(node);continue;}
      node.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:305,easing:ease});
    }
  }
  function checklist(el,before,r) {
    const total=r.checks.length;
    if(!el || limited() || !total)return;
    const bar=el.querySelector('.meter i');
    bar.animate([{width:(1-before/total)*100+'%'},{width:bar.style.width}],{duration:420,easing:ease});
    if(before && !Cutlist.pending(r)){
      const count=el.querySelector('.progress-heading span');
      count.animate([{transform:'scale(.82)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:390,easing:'ease-out'});
      for(let i=0;i<12;i++) {
        const mote=document.createElement('i');
        mote.className='spark';
        el.append(mote);
        const a=i*Math.PI/6, d=i%2?30:48;
        const run=mote.animate([{transform:'translate(0,0)',opacity:1},
          {transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) rotate(140deg)`,opacity:0}],
          {duration:630,easing:'ease-out'});
        run.onfinish=run.oncancel=()=>mote.remove();
      }
    }
  }
  const theme=apply=>{
    if(limited()||!document.startViewTransition){apply();return;}
    document.startViewTransition(apply);
  };
  return {enter,limited,watchSections,positions,draw,visibleCover,dissolve,replaceArt,checklist,theme};
})();
