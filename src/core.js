/* Domain logic shared by the studio and its dependency-free test suite. */
const Cutlist = (() => {
  'use strict';

  const FORMATS = {
    Film: ['Feature film', 'Short film', 'Documentary'],
    Music: ['Single', 'EP', 'Album']
  };
  const STEPS = {
    Film: ['Lock the final cut', 'Approve the colour grade', 'Sign off on sound', 'Check subtitles and credits', 'Approve key art', 'Confirm the screening or upload'],
    Music: ['Approve the master', 'Confirm credits and splits', 'Approve cover artwork', 'Deliver to distributor', 'Check the pre-save link', 'Schedule launch posts']
  };
  const ART_NAMES = ['Solar eclipse', 'Blue stage', 'Desert motel', 'Chrome rose', 'Misty coast', 'Jazz club', 'Neon rain'];
  const VERSION = 1;
  const pad = value => String(value).padStart(2, '0');
  const key = date => [String(date.getFullYear()).padStart(4, '0'), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  const day = value => new Date(value + 'T12:00:00');
  const offset = (date, n) => {
    const d = day(date);
    d.setDate(d.getDate() + n);
    return key(d);
  };
  const monthStart = (date, n = 0) => {
    const d = day(date);
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    return key(d);
  };
  function monthGrid(date) {
    const first = monthStart(date);
    const shift = (day(first).getDay() + 6) % 7;
    const end = day(first);
    end.setMonth(end.getMonth() + 1, 0);
    const count = end.getDate();
    return Array.from({ length: Math.ceil((count + shift) / 7) * 7 }, (_, i) => offset(first, i - shift));
  }
  const stamp = r => r.date + 'T' + r.time;
  const byDate = (a, b) => stamp(a).localeCompare(stamp(b)) || a.title.localeCompare(b.title);
  const dateTime = r => new Date(stamp(r) + ':00');
  const formatDay = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
    day(value).toLocaleDateString('en-GB', options);
  const formatTime = r => dateTime(r).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  function progress(r) {
    const total = r.tasks.length;
    const done = r.tasks.filter(t => t.done).length;
    return { total, done, percent: total ? Math.round(done / total * 100) : 0 };
  }
  function status(r, now = new Date()) {
    if (r.released) return 'Released';
    if (dateTime(r) < now) return 'Overdue';
    const { done, total } = progress(r);
    if (done === 0) return 'Planned';
    return done === total ? 'Ready' : 'In progress';
  }
  function filter(records, { type = 'All', query = '', stage = 'All' } = {}) {
    const q = query.trim().toLowerCase();
    return records.filter(r => {
      if (type !== 'All' && r.type !== type) return false;
      if (stage !== 'All' && r.released !== (stage === 'Released')) return false;
      return [r.title, r.creator, r.type, r.format, r.notes, r.date, ...r.tasks.map(t => t.label)]
        .some(value => value.toLowerCase().includes(q));
    }).sort(byDate);
  }
  const template = (type, completed = 0) =>
    STEPS[type].map((label, i) => ({ label, done: i < completed }));

  function samples(today = key(new Date())) {
    const data = [
      ['Sunfall', 'Mira Sen', 'Film', 0, 2, '19:30', 4, 'Confirm the final screening copy with the projection team.'],
      ['Blue Static', 'Naya', 'Music', 0, 5, '00:00', 6, 'Check the artist profile once the single is live.'],
      ['Palm Motel', 'Rehan Malik', 'Film', 1, 9, '18:00', 3, 'Send the festival cut with English captions.'],
      ['Chrome Bloom', 'Vale', 'Music', 1, 12, '10:00', 2, 'Use the metallic rose cover for the EP.'],
      ['The Quiet Coast', 'Ira Das', 'Film', 2, 16, '20:30', 0, 'Coordinate screening times with the documentary club.'],
      ['After Hours', 'The West Trio', 'Music', 2, -6, '12:00', 6, 'Live session recorded in one take.'],
      ['Rain Check', 'Sid Kapoor', 'Film', 1, -11, '21:00', 6, 'Online premiere.']
    ];
    return data.map(([title, creator, type, index, distance, time, done, notes], art) => ({
      id: 'sample-' + art, demo: true, title, creator, type, format: FORMATS[type][index],
      art, notes, date: offset(today, distance), time, released: distance < 0, tasks: template(type, done)
    }));
  }

  const validDate = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
    d >= '1000-01-01' && d <= '9999-12-31' && key(day(d)) === d;
  const validTime = t => typeof t === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
  const validArt = art => Number.isInteger(art) ? art >= 0 && art < ART_NAMES.length :
    (typeof art === 'string' && art.length < 600000 && /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/.test(art));
  function validate(records) {
    if (!Array.isArray(records) || records.length > 1000) throw new Error('Use a Cutlist backup with up to 1,000 releases.');
    const ids = new Set();
    const str = (s, max, required = false) => typeof s === 'string' && s.length <= max && (!required || !!s.trim());
    for (const r of records) {
      if (!r || !str(r.id, 80, true) || !/^[a-zA-Z0-9_-]+$/.test(r.id) || ids.has(r.id) ||
          !str(r.title, 80, true) || !str(r.creator, 80) || !str(r.notes, 2000) ||
          typeof r.type !== 'string' || !Object.hasOwn(FORMATS, r.type) || !FORMATS[r.type].includes(r.format) ||
          !validDate(r.date) || !validTime(r.time) || !validArt(r.art) ||
          typeof r.released !== 'boolean' || typeof r.demo !== 'boolean' ||
          !Array.isArray(r.tasks) || r.tasks.length > 60 ||
          r.tasks.some(t => !t || !str(t.label, 120, true) || typeof t.done !== 'boolean')) {
        throw new Error('Invalid release data. Check your Cutlist backup.');
      }
      ids.add(r.id);
    }
    return records;
  }
  function decode(text) {
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
    if (!data || data.version !== VERSION) throw new Error('Choose a backup made by Cutlist.');
    return validate(data.releases);
  }
  function encode(records) {
    return JSON.stringify({ version: VERSION, releases: validate(records) });
  }
  return { FORMATS, ART_NAMES, validDate, key, day, offset, monthStart, monthGrid, byDate, dateTime,
    formatDay, formatTime, progress, status, filter, template, samples, validate, decode, encode };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Cutlist;
