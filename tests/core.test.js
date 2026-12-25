/* Run with node tests/core.test.js. No packages or network needed. */
'use strict';
const C = require('../src/core.js');
const V = require('../src/views.js');
let passed = 0;
function check(name,result) {
  if (!result) throw new Error('Failed: ' + name);
  passed++;
}
function rejects(value) {
  try { C.decode(value); return false; } catch { return true; }
}
const date = '2026-12-25';
const now = C.day(date);
const records = C.samples(date);
const [film,music] = records;
const state = { day: date, page: 'overview', stage: 'Upcoming', scope: 'All', type: 'All', layout: 'grid' };
check('7 examples', records.length === 7);
check('local date rollover', C.offset('2026-12-31',1) === '2027-01-01');
check('leap year rollover', C.offset('2024-03-01',-1) === '2024-02-29');
check('previous month', C.monthStart('2027-01-31',-1) === '2026-12-01');
check('February uses whole weeks', C.monthGrid('2021-02-18').length === 28);
check('6-week month', C.monthGrid('2026-03-15').length === 42);
let validGrid = true;
for (let year = 2024; year < 2032; year++) {
  for (let i = 1; i <= 12; i++) {
    const first = year + '-' + String(i).padStart(2,'0') + '-01';
    const days = C.monthGrid(first);
    validGrid &&= C.day(days[0]).getDay() === 1 && C.day(days.at(-1)).getDay() === 0 &&
      days.length % 7 === 0 && days.includes(first) &&
      days.includes(C.offset(C.monthStart(first,1),-1)) &&
      days.every((d,n) => !n || d === C.offset(days[n-1],1));
  }
}
check('96 month grids, Monday through Sunday', validGrid);
check('task progress', C.progress(film).percent === 67 && C.progress(film).done === 4);
check('empty checklist', C.progress({...film,tasks:[]}).percent === 0);
check('separate starter lists', C.template('Film')[0].label !== C.template('Music')[0].label);
check('ready', C.status(music,now) === 'Ready');
check('ongoing', C.status(film,now) === 'In progress');
check('unstarted', C.status(records[4],now) === 'Planned');
check('overdue', C.status(film,C.day('2027-01-01')) === 'Overdue');
check('released', C.status(records[5],now) === 'Released');
check('artist search', C.filter(records,{query:'  nAyA '})[0].title === music.title);
check('task search', C.filter(records,{query:'subtitles',type:'Music'}).length === 0 &&
  C.filter(records,{query:'subtitles',type:'Film'}).length === 4);
check('released music', C.filter(records,{type:'Music',stage:'Released'}).length === 1);
check('upcoming order', C.filter(records,{stage:'Upcoming'})[0].id === film.id);
const other = {...music,date:film.date,time:'07:00'};
check('time ordering on the same date', C.filter([film,other])[0].id === other.id);
check('backups preserve tasks and art', C.encode(C.decode(C.encode(records))) === C.encode(records));
check('custom image survives restore', C.decode(C.encode([{...film,art:'data:image/jpeg;base64,/9j/2Q=='}]))[0].art.endsWith('Q=='));
check('empty studio survives restore', C.decode(C.encode([])).length === 0);
check('invalid JSON', rejects('partial'));
check('reject unknown format', rejects('{"version":2,"releases":[]}'));
check('duplicate IDs', rejects(JSON.stringify({version:1,releases:[film,film]})));
for (const bad of [
  {date:'2026-02-29'}, {time:'24:01'}, {art:'javascript:alert(1)'}, {id:'x" foo="y'},
  {type:'Music',format:'Short film'}, {tasks:[{done:'false',label:'x'}]}, {art:7},
  {title:'    '}, {creator:123}, {tasks:new Array(61).fill({label:'task',done:false})}
]) check('reject bad ' + Object.keys(bad)[0], rejects(JSON.stringify({version:1,releases:[{...film,...bad}]})));
for (const page of Object.keys(V.labels)) {
  const content = V.page(records,{...state,page});
  check('renders ' + page, content.length > 100 && !/undefined|Invalid Date|NaN/.test(content));
  check('empty ' + page, !!V.page([],{...state,page}));
}
const markup = V.page(records,state);
check('next release featured', markup.includes('Sunfall') && markup.includes('Next release'));
check('featured release not repeated', markup.split('data-id="sample-0"').length === 2);
check('four queued cards', markup.split('class="card"').length === 5);
check('two releases on selected day', V.page([film,other],{...state,page:'calendar',day:film.date}).split('class="row"').length === 3);
const payload = '"><img src=x onerror=alert(1)>';
const unsafe = {...film,title:payload,creator:payload,notes:payload,tasks:[{label:payload,done:false}]};
const rendered = [V.details(unsafe), V.editor(unsafe,date), V.zoom(unsafe), V.search([unsafe]),
  ...Object.keys(V.labels).map(page => V.page([unsafe],{...state,page,day:film.date}))];
check('plain text in every view', rendered.every(view => !view.includes('<img src=x') && view.includes('&lt;img')));
console.log(passed + ' checks passed');
