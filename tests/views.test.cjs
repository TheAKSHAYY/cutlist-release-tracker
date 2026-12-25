const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../docs/core.js');

const code = ['icons.js','views.js'].map(f=>fs.readFileSync(path.join(__dirname,'../docs',f),'utf8')).join('\n');
const view = vm.runInNewContext(code + '\nViews;', {Cutlist:C});
const state = {rows:C.examples(),slide:0,layout:'grid',q:'',type:'',tab:'All',sort:'updated'};

test('each cover card has a release status and opens a real record', () => {
  const html=view.catalog(state);
  assert.equal((html.match(/data-action="status"/g)||[]).length,10);
  assert.equal((html.match(/class="card"/g)||[]).length,10);
  assert.match(html,/Open Blue Hour/);
});
test('the latest status and title appear consistently in details and agenda', () => {
  const record={...state.rows[0],title:'Sound & Light',status:'In review'};
  for(const html of [view.details(record),view.day([record],record.date)]) {
    assert.match(html,/Sound &amp; Light/);assert.match(html,/In review/);
  }
});
test('imported metadata displays as text, even inside attributes', () => {
  const release={...state.rows[0],title:'" <a> & text',notes:'</textarea> A&B'};
  for(const html of [view.details(release),view.editor(release,true),view.catalog({...state,rows:[release]})]) {
    assert.ok(html.includes('&lt;a&gt;'));
    assert.ok(!html.includes('</textarea> A&B'));
  }
});
test('empty results and a new catalog have distinct recovery actions', () => {
  assert.match(view.catalog({...state,rows:[]}),/Start your catalog/);
  assert.match(view.catalog({...state,q:'missing'}),/Clear all/);
  assert.match(view.insights({...state,rows:[]}),/No releases yet/);
});


test('the landing page offers direct entry and an independent interactive preview', () => {
  const story=fs.readFileSync(path.join(__dirname,'../docs/story.js'),'utf8');
  const result=vm.runInNewContext(code+'\n'+story+'\nStory.render();',{Cutlist:C});
  assert.match(result,/href="#releases" data-page="releases">Open tracker/);
  assert.equal((result.match(/data-action="scene"/g)||[]).length,3);
  assert.equal((result.match(/data-action="preview"/g)||[]).length,3);
  assert.match(result,/id="workflow"/);
  assert.match(result,/data-action="plan"/);
});
test('each featured release has a matching panoramic image and a real detail target', () => {
  const samples=C.queue(state.rows);
  ['solar-drift','blue-hour','into-the-pines'].forEach((name,i)=>{
    const slide=view.hero(state.rows,i);
    assert.ok(slide.includes('assets/'+name+'.webp'));
    assert.ok(slide.includes('data-id="'+samples[i].id+'"'));
    assert.ok(view.details(samples[i]).includes('data-action="show-calendar"'));
  });
});
test('completion styling requires at least one task and no open tasks',()=>{
  const record=state.rows[0];
  assert.doesNotMatch(view.progress({...record,checks:[]}),/completed/);
  assert.doesNotMatch(view.progress({...record,checks:C.checklist('Film',3)}),/completed/);
  assert.match(view.progress({...record,checks:C.checklist('Film',4)}),/completed/);
});
test('a custom cover is left intact in a featured slide',()=>{
  const art='data:image/png;base64,YQ==';
  const row={...C.queue(state.rows)[0],art};
  const banner=view.hero([row],0);
  assert.ok(banner.includes(art));
  assert.match(banner,/alt-hero/);
  assert.doesNotMatch(banner,/Next release/);
});

test('filtered posters, slide controls, counts and grid use the same results',()=>{
  const archive=view.catalog({...state,tab:'Released'});
  assert.match(archive,/Latest release/);
  assert.doesNotMatch(archive,/Solar Drift|Up next/);
  assert.match(archive,/Show Soft Static/);
  assert.match(archive,/class="count" aria-live="polite">4/);
  const filtered=view.catalog({...state,type:'Short film',status:'In review'});
  assert.match(filtered,/Into the Pines/);
  assert.doesNotMatch(filtered,/Solar Drift|Next release/);
  assert.doesNotMatch(view.catalog({...state,type:'EP',channel:'Cinema'}),/id="hero"/);
  assert.doesNotMatch(view.catalog({...state,q:'Mira'}),/id="hero"/);
});
test('release cards show artist credit and checklist completion without hover',()=>{
  const html=view.catalog({...state,tab:'Upcoming'});
  assert.match(html,/Arin Rao/);
  assert.match(html,/3 of 4 tasks complete/);
  assert.match(html,/4 of 4 tasks complete/);
  assert.doesNotMatch(view.catalog({...state,tab:'Released'}),/class="readiness/);
});
test('the home queue opens live records and leaves the tour independent',()=>{
  const story=fs.readFileSync(path.join(__dirname,'../docs/story.js'),'utf8');
  const home=vm.runInNewContext(code+'\n'+story+'\nStory;', {Cutlist:C});
  const custom={...state.rows[4],id:'custom-film',title:'A & B <film>'};
  const html=home.render([custom]);
  assert.match(html,/data-action="spotlight"[^>]*data-id="custom-film"/);
  assert.match(html,/A &amp; B &lt;film&gt;/);
  assert.doesNotMatch(html,/<film>/);
  assert.equal((html.match(/data-action="preview"/g)||[]).length,3);
  const empty=home.render([]);
  assert.match(empty,/Your calendar is clear/);
  assert.doesNotMatch(empty,/data-action="spotlight"/);
});
test('insights has shortcuts to filtered results and filter menu accepts both dates',()=>{
  const html=view.insights(state);
  assert.equal((html.match(/data-action="scope"/g)||[]).length,4);
  const inputs=view.popup('filter',null,{...state,from:'2026-12-23',to:'2026-12-31'});
  assert.match(inputs,/name="from" value="2026-12-23"/);
  assert.match(inputs,/name="to" value="2026-12-31"/);
});
test('the PNG renderer accepts only the six visible fields and exact export sizes', async()=>{
  const code=fs.readFileSync(path.join(__dirname,'../docs/poster.js'),'utf8');
  const labels=[];
  class Image {naturalWidth=2172;naturalHeight=724;async decode(){}}
  const ctx={measureText:s=>({width:s.length*11}),createLinearGradient:()=>({addColorStop(){}}),
    save(){},restore(){},translate(){},transform(){},scale(){},beginPath(){},arc(){},fill(){},
    drawImage(){},fillRect(){},fillText:s=>labels.push(s)};
  const canvas={getContext:()=>ctx};
  const poster=vm.runInNewContext(code+'\nPoster;', {Cutlist:C,Image,document:{fonts:{load:async()=>{}}}});
  const row=state.rows[4];
  for(const [format,height] of Object.entries({portrait:1350,square:1080,story:1920})){
    labels.length=0;
    await poster.paint(canvas,row,format);
    assert.equal(canvas.width,1080);
    assert.equal(canvas.height,height);
    const visible=labels.join(' ');
    for(const value of [row.title.toUpperCase(),row.artist,row.type.toUpperCase(),C.pretty(row.date).toUpperCase(),...row.platforms])assert.ok(visible.includes(value));
    for(const value of [row.notes,row.status,...row.checks.map(c=>c.label)])assert.ok(!visible.includes(value));
  }
});
