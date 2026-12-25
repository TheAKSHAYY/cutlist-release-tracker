/* Cutlist's release model. Calendar dates are local days, not UTC instants. */
const Cutlist = (() => {
  'use strict';
  const types = ['Single', 'EP', 'Album', 'Short film', 'Music video', 'Film'];
  const stages = ['Draft', 'In review', 'Scheduled', 'Released'];
  const channels = ['Spotify', 'Apple Music', 'YouTube', 'Vimeo', 'SoundCloud', 'Instagram', 'Bandcamp', 'Cinema'];
  const film = type => ['Short film', 'Music video', 'Film'].includes(type);
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${String(d.getFullYear()).padStart(4,'0')}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const localDate = key => new Date(key + 'T12:00:00');
  const today = () => iso(new Date());
  function plusDays(key, n) {
    const d = localDate(key);
    d.setDate(d.getDate() + n);
    return iso(d);
  }
  const daysAway = (key, now = today()) => Math.round((localDate(key) - localDate(now)) / 86400000);
  // Reuse the same formatter for every day in a calendar or catalog.
  const formats = new Map();
  function pretty(key, options = {month:'short', day:'numeric', year:'numeric'}) {
    const id = JSON.stringify(options);
    if (!formats.has(id)) formats.set(id, new Intl.DateTimeFormat('en-US', options));
    return formats.get(id).format(localDate(key));
  }

  function countdown(key) {
    const n = daysAway(key);
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n === -1) return 'Yesterday';
    return n > 0 ? `In ${n} days` : `${-n} days ago`;
  }

  function checklist(type, complete = 0) {
    return (film(type)
      ? ['Approve final cut', 'Export poster and thumbnail', 'Check credits and captions', 'Schedule premiere']
      : ['Approve final master', 'Export cover artwork', 'Verify credits and metadata', 'Schedule distribution']
    ).map((label,i) => ({ label, done: i < complete }));
  }

  // Each browser gets one dated sample project. Saved dates stay fixed after that.
  function examples(base = today()) {
    const rows = [
      ['Blue Hour', 'Mira Vale', 'Single', 6, 'Scheduled', 1, [0,1,2], 4, 'Use the blue portrait for the streaming cover. The vertical canvas is ready.'],
      ['Into the Pines', 'Ira Sen', 'Short film', 9, 'In review', 3, [2,3], 2, 'Check the sound mix on headphones and approve the final caption file.'],
      ['Soft Static', 'Noa Lane', 'EP', -2, 'Released', 2, [0,1,6], 4, 'Four tracks recorded live in a single room.'],
      ['Phase Shift', 'Lumen', 'Album', 16, 'Draft', 4, [0,1,4], 1, 'Test both track sequences before locking the vinyl master.'],
      ['Solar Drift', 'Arin Rao', 'Short film', 3, 'Scheduled', 0, [2,3], 3, 'A lone traveller follows the last light across a volcanic valley. Confirm the premiere with both platforms.'],
      ['Coastline', 'Jun & Ray', 'Music video', -6, 'Released', 5, [2,5], 4, 'A coastal drive filmed from above.'],
      ['After Hours', 'Sofia Reid', 'Single', 20, 'In review', 6, [0,1,2], 2, 'Review the credit spelling with the featured artist.'],
      ['Wild / Still', 'Cleo Rivers', 'Film', -12, 'Released', 7, [3,7], 4, 'Black and white festival cut.'],
      ['Bloom', 'Mira Vale', 'Single', 27, 'Draft', 8, [0,1], 0, 'Pair the final track with the poppy cover.'],
      ['Night Transit', 'Leo Park', 'Short film', -18, 'Released', 9, [2,3], 4, 'A late-night walk through a city in the rain.']
    ];
    const stamp = Date.now();
    return rows.map(([title, artist, type, delta, status, art, outlets, count, notes], i) => ({
      id: 'sample-' + art, title, artist, type, date: plusDays(base, delta), status, art,
      platforms: outlets.map(n => channels[n]), checks:checklist(type, count), notes,
      updated: stamp - i*7200000
    }));
  }

  const isReleased = r => r.status === 'Released';
  const pending = r => r.checks.filter(c => !c.done).length;
  function queue(rows, base=today()) {
    return rows.filter(r => !isReleased(r) && r.date >= base)
      .sort((a,b) => a.date.localeCompare(b.date) || b.updated-a.updated);
  }
  // Use the same local calendar boundaries in search, Insights and the launch queue.
  function inWindow(r, windowKey, base=today()) {
    switch (windowKey) {
      case 'week': return !isReleased(r) && r.date >= base && r.date < plusDays(base,7);
      case 'late': return !isReleased(r) && r.date < base;
      case 'open': return !isReleased(r) && pending(r)>0;
      default: return true;
    }
  }
  const defaultSort = tab => tab==='Released'?'latest':tab==='Upcoming'?'earliest':'updated';
  const sortKey = filter => !filter.sort || filter.sort==='auto' ? defaultSort(filter.tab) : filter.sort;
  function visibleRows(rows, filter, base=today()) {
    const terms = (filter.q || '').trim().toLowerCase().split(/\s+/);
    const comparators = {
      updated: (a,b) => b.updated - a.updated,
      earliest: (a,b) => a.date.localeCompare(b.date),
      latest: (a,b) => b.date.localeCompare(a.date),
      name: (a,b) => a.title.localeCompare(b.title, 'en', {numeric:true, sensitivity:'base'})
    };
    return rows.filter(r => {
      if (filter.tab === 'Upcoming' && (isReleased(r) || r.date < base)) return false;
      if (filter.tab === 'Released' && !isReleased(r)) return false;
      if (filter.type && filter.type !== r.type) return false;
      if (filter.status && filter.status !== r.status) return false;
      if (filter.channel && !r.platforms.includes(filter.channel)) return false;
      if (!inWindow(r,filter.windowKey,base)) return false;
      if (filter.from && r.date < filter.from || filter.to && r.date > filter.to) return false;
      const text = [r.title,r.artist,r.type,r.status,r.date,...r.platforms].join(' ').toLowerCase();
      return terms.every(t => text.includes(t));
    }).sort(comparators[sortKey(filter)] || comparators.updated);
  }
  function spotlight(rows, base=today()) {
    const next=queue(rows,base);
    if(next.length) return next.slice(0,3);
    // With no upcoming launch, surface missed dates before archived work.
    const late=rows.filter(r=>inWindow(r,'late',base));
    return (late.length?late:rows.filter(isReleased))
      .sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated).slice(0,3);
  }
  function monthDays(month) {
    const first = month.slice(0,7) + '-01';
    const start = plusDays(first, -((localDate(first).getDay()+6)%7));
    const dates = Array.from({length:42}, (_,i) => plusDays(start,i));
    return dates[35].slice(0,7) === first.slice(0,7) ? dates : dates.slice(0,35);
  }

  // Treat imported backups as untrusted. Copy only fields used by the UI.
  function validate(rows) {
    if (!Array.isArray(rows) || rows.length > 3000) throw Error('Invalid catalog');
    const ids = new Set();
    const string = (s,n) => typeof s === 'string' && s.length <= n;
    return rows.map(r => {
      if (!r || !string(r.id,80) || !/^[a-z0-9_-]+$/i.test(r.id) || ids.has(r.id)
        || !string(r.title,80) || !r.title.trim() || !string(r.artist,80) || !r.artist.trim()
        || !types.includes(r.type) || !stages.includes(r.status)
        || !string(r.date,10) || !/^(19|20|21)\d\d-\d\d-\d\d$/.test(r.date) || iso(localDate(r.date)) !== r.date
        || !(Number.isInteger(r.art) && r.art>=0 && r.art<=9 ||
          string(r.art,1400000) && /^data:image\/(webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(r.art))
        || !Array.isArray(r.platforms) || !r.platforms.every(p => channels.includes(p))
        || !Array.isArray(r.checks) || r.checks.length > 50 ||
          !r.checks.every(c => c && string(c.label,100) && c.label.trim() && typeof c.done === 'boolean')
        || !string(r.notes,1600) || !Number.isSafeInteger(r.updated)) throw Error('Invalid release');
      ids.add(r.id);
      const { id, title, artist, type, date, status, art, platforms, checks, notes, updated } = r;
      return { id, title, artist, type, date, status, art, platforms:[...new Set(platforms)],
        checks:checks.map(({label,done})=>({label,done})), notes, updated };
    });
  }

  function releaseBrief(r) {
    const todo = r.checks.filter(t => !t.done).map(t => '• ' + t.label);
    return [
      r.title + ' — ' + r.artist, [r.type, pretty(r.date), r.status].join(' · '),
      r.platforms.join(', '), '', todo.length ? 'Open tasks' : 'No open tasks', ...todo
    ].join('\n');
  }

  function calendarFile(rows, now=new Date()) {
    const stamp = now.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/, 'Z');
    const escape = s => s.replace(/\\/g,'\\\\').replace(/\r?\n|\r/g,'\\n').replace(/[,;]/g, x=>'\\'+x);
    // Fold by octet count rather than cutting a multi-byte character in half.
    const fold = s => {
      let out = '', size = 0;
      for (const ch of s) {
        const bytes = new TextEncoder().encode(ch).length;
        if (size + bytes > 75) { out += '\r\n '; size = 1; }
        out += ch;
        size += bytes;
      }
      return out;
    };
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Cutlist//Release planner//EN','CALSCALE:GREGORIAN'];
    for (const r of rows) lines.push(
      'BEGIN:VEVENT','UID:'+r.id+'@cutlist.local','DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+r.date.replace(/-/g,''),'DTEND;VALUE=DATE:'+plusDays(r.date,1).replace(/-/g,''),
      'SUMMARY:'+escape(r.title + ' — ' + r.artist),
      'DESCRIPTION:'+escape([r.type, r.status, ...r.platforms].join(' · ')), 'END:VEVENT'
    );
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n')+'\r\n';
  }
  return { types, stages, channels, film, iso, localDate, today, plusDays, daysAway, pretty,
    countdown, checklist, examples, isReleased, pending, queue, visibleRows, monthDays, validate, calendarFile, releaseBrief,
    inWindow, sortKey, spotlight };
})();
if (typeof module !== 'undefined') module.exports = Cutlist;

