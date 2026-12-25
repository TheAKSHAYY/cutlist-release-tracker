/* The preview and download share one canvas. Only public-facing release data is passed in. */
const Poster = (() => {
  'use strict';
  const formats = {portrait:1350, square:1080, story:1920};
  const assets = ['assets/solar-drift.webp','assets/sleeves.webp'];
  const split = text => typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(x=>x.segment)
    : Array.from(text);

  // Preserve entire titles, including unbroken words and non-Latin scripts.
  function wrap(ctx,text,width) {
    const lines=[];
    let line='';
    for(const word of text.split(/\s+/)) {
      const test=line?line+' '+word:word;
      if(ctx.measureText(test).width<=width) { line=test; continue; }
      if(line) lines.push(line);
      line='';
      for(const char of split(word)) {
        if(line && ctx.measureText(line+char).width>width) { lines.push(line); line=''; }
        line+=char;
      }
    }
    if(line)lines.push(line);
    return lines;
  }
  function fit(ctx,text,width,height,size,font,lineHeight) {
    let lines;
    for(;size>12;size-=2) {
      ctx.font=font(size);
      lines=wrap(ctx,text,width);
      if(lines.length*size*lineHeight<=height)break;
    }
    return {lines,font:ctx.font,step:size*lineHeight};
  }
  function write(ctx,block,x,bottom) {
    ctx.font=block.font;
    const top=bottom-block.lines.length*block.step;
    block.lines.forEach((line,i)=>ctx.fillText(line,x,top+(i+.5)*block.step));
    return top;
  }
  function crop(ctx,image,art,w,h) {
    const tile=Number.isInteger(art)&&art>0;
    const width=image.naturalWidth/(tile?3:1),height=image.naturalHeight/(tile?3:1);
    const x=tile?(art-1)%3*width:0, y=tile?Math.floor((art-1)/3)*height:0;
    const scale=Math.max(w/(width-2),h/(height-2));
    const sw=w/scale,sh=h/scale;
    // Solar Drift is a panoramic still with its subject right of center.
    const dx=art===0?Math.min(width-sw,Math.max(0,width*.694-sw*.48)):(width-sw)/2;
    ctx.drawImage(image,x+dx,y+(height-sh)/2,sw,sh,0,0,w,h);
  }
  async function paint(canvas,{title,artist,type,art,date,platforms},format,scale=1) {
    const image=new Image();
    image.src=typeof art==='string'?art:assets[art===0?0:1];
    await Promise.all([image.decode(),document.fonts.load('400 130px Bebas'),
      document.fonts.load('700 44px Grotesk'),document.fonts.load('700 28px Inter')]);
    const w=1080,h=formats[format],x=64,width=w-x*2;
    canvas.width=w*scale;canvas.height=h*scale;
    const ctx=canvas.getContext('2d');
    ctx.scale(scale,scale);
    ctx.fillStyle='#151313';ctx.fillRect(0,0,w,h);
    crop(ctx,image,art,w,h);
    const wash=ctx.createLinearGradient(0,0,0,h);
    for(const [stop,opacity] of [[0,.66],[.20,.04],[.40,.03],[.64,.62],[.86,.94],[1,.99]])
      wash.addColorStop(stop,'rgba(9,9,10,'+opacity+')');
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
    const cream='#fffaf0',accent='#ff6934',safe=format==='story'?174:0;
    ctx.textBaseline='middle';ctx.fillStyle=cream;
    ctx.font='700 28px Inter, sans-serif';
    ctx.letterSpacing='4px';
    const top=80+safe;
    ctx.save();ctx.translate(x+10,top);ctx.transform(1,0,-.45,1,0,0);
    ctx.fillStyle=accent;
    for(let i=0;i<3;i++)ctx.fillRect(i*15,-17,9,34);
    ctx.restore();
    ctx.fillText(type.toUpperCase(),x+80,top);
    ctx.letterSpacing='0px';
    ctx.fillStyle=accent;
    ctx.beginPath();ctx.arc(w-x-9,top,9,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffffff75';
    const line=h-162-safe;
    ctx.fillRect(x,line,width,2);
    const latin=/^[\u0020-\u007E]+$/.test(title);
    const heading=fit(ctx,title.toUpperCase(),width,Math.min(h*.245,332),204,
      n=>latin?n+'px Bebas, sans-serif':'700 '+n+'px Grotesk, sans-serif',latin ? .97 : 1.28);
    const credit=fit(ctx,artist,width,100,42,n=>'700 '+n+'px Grotesk, sans-serif',1.2);
    ctx.fillStyle=cream;
    const titleTop=write(ctx,heading,x,line-26);
    write(ctx,credit,x+3,titleTop-20);
    const stamp=Cutlist.pretty(date,{day:'numeric',month:'short',year:'numeric'}).toUpperCase();
    ctx.font='700 40px Grotesk, sans-serif';
    ctx.fillText(stamp,x,line+77);
    if(platforms.length) {
      ctx.textAlign='right';
      const outlets=fit(ctx,platforms.join('  ·  '),width-315,106,30,n=>'700 '+n+'px Inter, sans-serif',1.32);
      write(ctx,outlets,w-x,line+77+outlets.lines.length*outlets.step/2);
    }
  }
  return {paint,formats};
})();
