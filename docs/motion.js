/* Focus, scrolling and reading always take priority over decorative motion. */
const Motion = (() => {
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const limited=()=>preference.matches || !Element.prototype.animate;
  const ease='cubic-bezier(.22,1,.36,1)';
  function enter(el,delay=0) {
    if(!el||limited())return;
    el.animate([{opacity:.12,transform:'translateY(18px)'},{opacity:1,transform:'none'}],
      {duration:540,delay,easing:ease,fill:'backwards'});
  }
  const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    for(const e of entries) if(e.isIntersecting) {
      observer.unobserve(e.target);
      enter(e.target, e.target.previousElementSibling?72:0);
    }
  },{rootMargin:'0px 0px -4% 0px'}):null;

  // Cover the previous scene until the replacement has decoded, including rapid swipes.
  function wipe(container,prior) {
    const next=container.querySelector('.hero-art');
    if(!prior || !next || limited())return;
    prior.classList.add('outgoing');
    container.insertBefore(prior,next);
    const img=next.querySelector('img');
    next.style.visibility='hidden';
    const ready=()=>{
      if(!next.isConnected || next.classList.contains('outgoing'))return;
      next.style.visibility='';
      const anim=next.animate([
        {clipPath:'inset(0 100% 0 0)',opacity:.4},
        {clipPath:'inset(0 0 0 0)',opacity:1}
      ],{duration:720,easing:ease});
      anim.onfinish=anim.oncancel=()=>prior.remove();
    };
    if(img?.decode)img.decode().then(ready,ready);else ready();
  }
  function replaceArt(el,html) {
    const prior=el.querySelector('.hero-art:not(.outgoing)') || el.firstElementChild;
    el.innerHTML=html;
    prior.style.visibility='';
    prior.getAnimations().forEach(a=>a.cancel());
    wipe(el,prior);
  }

  const cards=()=>[...document.querySelectorAll('.card-open,.name-cell')].slice(0,36);
  function positions() {
    const rects=new Map();
    if(!limited())for(const b of cards())rects.set(b.dataset.id,b.parentElement.getBoundingClientRect());
    return rects;
  }
  function draw(previous,pageChanged) {
    observer?.disconnect();
    if(limited())return;
    document.querySelectorAll('[data-reveal]').forEach(el=>observer?.observe(el));
    if(pageChanged) {
      enter(document.querySelector('.catalog .heading,.other>.heading'));
      enter(document.querySelector('.toolbar,.month-bar'),65);
      document.querySelectorAll('.stats>div,.insight-grid>.box').forEach((el,i)=>enter(el,45*i));
      document.querySelectorAll('.break-row .meter i').forEach(el=>el.animate(
        [{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:650,delay:180,easing:ease,fill:'backwards'}));
    }
    // Animate reordering only when an item has actually moved, using its stable ID.
    const entries=cards().map(b=>[b.parentElement,previous.get(b.dataset.id),b.parentElement.getBoundingClientRect()]);
    let count=0;
    for(const [node,old,now] of entries) {
      if(now.top>innerHeight+120||now.bottom<-80) continue;
      if(!old || Math.abs(old.width-now.width)>20) {enter(node,Math.min(260,40*count++));continue;}
      const dx=old.left-now.left,dy=old.top-now.top;
      if(Math.abs(dx)+Math.abs(dy)<2) continue;
      if(Math.abs(dy)>innerHeight/2){enter(node);continue;}
      node.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:410,easing:ease});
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
  return {enter,limited,positions,draw,wipe,replaceArt,checklist,theme};
})();
