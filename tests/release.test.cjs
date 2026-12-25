const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../docs/core.js');

const base = '2026-12-25';
const rows = C.examples(base);
const query = filter => C.visibleRows(rows,filter,base);

test('first run has ten valid, distinct samples and the next three in order', () => {
  assert.deepEqual(C.validate(rows),rows);
  assert.equal(rows.length,10);
  assert.deepEqual(C.queue(rows,base).slice(0,3).map(r=>r.title),['Solar Drift','Blue Hour','Into the Pines']);
});
test('upcoming and released are distinct even around midnight and New Year', () => {
  assert.equal(query({tab:'Upcoming'}).length,6);
  assert.equal(query({tab:'Released'}).length,4);
  assert.equal(C.plusDays(base,7),'2027-01-01');
  assert.equal(C.daysAway('2027-01-01',base),7);
});
test('a missed deadline stays in the catalog and out of the up-next queue', () => {
  const past = [{...rows[0],date:'2026-12-24'}];
  assert.equal(C.queue(past,base).length,0);
  assert.equal(C.visibleRows(past,{tab:'Upcoming'},base).length,0);
  assert.equal(C.visibleRows(past,{tab:'All'},base).length,1);
  assert.equal(C.visibleRows(past,{tab:'Released'},base).length,0);
});
test('combined type, status, and platform filters intersect', () => {
  const results = query({type:'Short film',channel:'YouTube',status:'In review'});
  assert.deepEqual(results.map(r=>r.title),['Into the Pines']);
  assert.equal(query({type:'EP',channel:'Cinema'}).length,0);
});
test('search can combine artist, channel and title in any case', () => {
  assert.equal(query({q:'  MIRA  '}).length,2);
  assert.equal(query({q:'MIRA SPOTIFY hour'})[0].title,'Blue Hour');
});
test('sorting by name or date never changes the source array', () => {
  const before = rows.map(r=>r.id);
  assert.equal(query({sort:'earliest'})[0].title,'Night Transit');
  assert.equal(query({sort:'latest'})[0].title,'Bloom');
  assert.equal(query({sort:'name'})[0].title,'After Hours');
  assert.deepEqual(rows.map(r=>r.id),before);
});
test('Monday-first month view includes all days, including leap day and six-week months', () => {
  for(let year=2024;year<=2029;year++) for(let m=0;m<12;m++) {
    const first=C.iso(new Date(year,m,1));
    const grid=C.monthDays(first);
    assert.equal(C.localDate(grid[0]).getDay(),1);
    assert.ok([35,42].includes(grid.length));
    assert.equal(grid.filter(d=>d.startsWith(first.slice(0,7))).length,new Date(year,m+1,0).getDate());
  }
  assert.ok(C.monthDays('2028-02-01').includes('2028-02-29'));
});
test('music and film use separate launch checklists', () => {
  assert.equal(C.checklist('EP')[0].label,'Approve final master');
  assert.equal(C.checklist('Music video')[0].label,'Approve final cut');
  assert.equal(C.pending(rows[4]),1);
});
test('brief includes only unfinished work, not private notes', () => {
  const brief = C.releaseBrief(rows[4]);
  assert.match(brief,/Schedule premiere/);
  assert.ok(!brief.includes('Approve final cut'));
  assert.ok(!brief.includes(rows[4].notes));
});
test('backup accepts empty catalogs, drops unknown fields and rejects damaged entries', () => {
  assert.deepEqual(C.validate([]),[]);
  assert.deepEqual(C.validate([{...rows[0],extra:1}]),[rows[0]]);
  assert.throws(()=>C.validate([rows[0],rows[0]]));
  for (const invalid of [{id:'a b'},{date:'2027-02-29'},{art:15},{art:'not an image'},{status:'bogus'},{title:'  '},{checks:[null]},{platforms:['Other']}]) {
    assert.throws(()=>C.validate([{...rows[0],...invalid}]));
  }
});
test('calendar export escapes punctuation, folds Unicode and uses an exclusive end date', () => {
  const event={...rows[0], title:'One, two; three '+ '🎬'.repeat(30)};
  const file=C.calendarFile([event]);
  const unfolded=file.replace(/\r\n /g,'');
  assert.match(file,/DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
  assert.ok(unfolded.includes('One\\, two\\; three '+ '🎬'.repeat(30)));
  assert.ok(file.split('\r\n').every(s=>Buffer.byteLength(s)<=75));
  assert.equal(C.calendarFile(rows).match(/BEGIN:VEVENT/g).length,rows.length);
  assert.ok(file.endsWith('END:VCALENDAR\r\n'));
});
test('non-ASCII release names round trip without extra dependencies', () => {
  const record = {...rows[0],title:'बादल · 夜 · 🎬'};
  assert.deepEqual(C.validate(JSON.parse(JSON.stringify([record]))),[record]);
});

test('automatic sorting shows the nearest launch and most recent archive entry first',()=>{
  const subset=[...rows].reverse();
  assert.equal(C.visibleRows(subset,{tab:'Upcoming',sort:'auto'},base)[0].title,'Solar Drift');
  assert.equal(C.visibleRows(subset,{tab:'Released',sort:'auto'},base)[0].title,'Soft Static');
  assert.equal(query({tab:'Released',sort:'earliest'})[0].title,'Night Transit');
});
test('next seven days includes today through day six, across a year boundary',()=>{
  const day='2026-12-29';
  const entries=[-1,0,6,7].map(n=>({...rows[0],date:C.plusDays(day,n)}));
  entries.push({...rows[2],date:day});
  assert.deepEqual(C.visibleRows(entries,{windowKey:'week'},day).map(r=>r.date),[day,'2027-01-04']);
  assert.deepEqual(C.visibleRows(entries,{windowKey:'late'},day).map(r=>r.date),['2026-12-28']);
});
test('release date filters are inclusive and work with platform and artist search',()=>{
  assert.deepEqual(query({from:'2026-12-28',to:'2026-12-31',sort:'earliest'}).map(r=>r.title),['Solar Drift','Blue Hour']);
  assert.equal(query({from:'2026-12-31',to:'2026-12-31',channel:'Spotify',q:'Mira'})[0].title,'Blue Hour');
  assert.equal(query({to:'2026-12-27',tab:'Upcoming'}).length,0);
  assert.equal(query({from:'2027-01-01',windowKey:'week'}).length,0);
});
test('open tasks excludes archived work, including unfinished older checklists',()=>{
  const entries=[{...rows[2],checks:C.checklist('EP')},rows[0],rows[4]];
  assert.deepEqual(C.visibleRows(entries,{windowKey:'open'},base),[rows[4]]);
});
test('the poster prefers the next launch, then a missed date, then a released title',()=>{
  const late={...rows[4],date:'2026-12-23'};
  assert.equal(C.spotlight([late,...rows],base)[0].title,'Solar Drift');
  assert.deepEqual(C.spotlight([...query({tab:'Released'}),late],base),[late]);
  assert.equal(C.spotlight(query({tab:'Released'}),base)[0].title,'Soft Static');
  assert.deepEqual(C.spotlight([],base),[]);
});
