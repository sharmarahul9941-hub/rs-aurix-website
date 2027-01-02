/* The website copy of the RS AURIX student app (rsaurix.live/learn): what the browser does instead of Android, and the pages that only the website has.
   web0 runs before the app, web1 after all its files. */
const APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent), SITE = 'https://rsaurix.live';
// on a wide screen the menu stays at the side on every page except a running test
const WIDE = matchMedia('(min-width:1000px) and (min-height:520px)');
const webNative = o => {
  switch (o.do) {
    case 'open': { const u = o.url; if (u.replace(/\/$/, '') === SITE) { location.href = '../'; return 'ok'; } window.open(u, '_blank', 'noopener'); return 'ok'; }
    case 'copy': navigator.clipboard?.writeText(o.text).catch(() => 0); return 'ok';
    case 'night': return matchMedia('(prefers-color-scheme: dark)').matches ? 'yes' : 'no';
    case 'bars': { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = o.light ? '#F7F3E9' : '#0A1022'; return 'ok'; }
    case 'calendar': { // iPhone, iPad and Mac open a calendar file; others get Google Calendar
      const z = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
      if (!APPLE) { window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.title) + '&dates=' + z(o.start) + '/' + z(o.end) + '&details=' + encodeURIComponent(o.text), '_blank', 'noopener'); return 'ok'; }
      const q = s => String(s).replace(/([\\,;])/g, '\\$1').replace(/\n/g, '\\n'), f = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RS AURIX//EN', 'BEGIN:VEVENT', 'UID:' + o.start + '@rsaurix.live', 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(o.start), 'DTEND:' + z(o.end), 'SUMMARY:' + q(o.title), 'DESCRIPTION:' + q(o.text), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + q(o.title), 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'), u = URL.createObjectURL(new Blob([f], { type: 'text/calendar' })); a.href = u; a.download = 'RS AURIX class.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return 'ok'; }
  }
  return '';
};
