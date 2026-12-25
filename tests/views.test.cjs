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
  assert.match(result,/href="#releases" data-page="releases">Start planning/);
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

