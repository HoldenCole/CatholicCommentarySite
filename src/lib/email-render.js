// The daily email: what it can include, and how one is laid out. Shared by the site (the preview on #/email) and the
// email service (worker/), so what a reader sees in the preview is what arrives.
//
// A day's content (data/email/<form>/<date>.json, written by scripts/build-email.mjs) holds each section of
// "My daily reading" already cleaned for email: { date, form, title, sections: { id: { title, sub, html, short, text,
// shortText, link } } }. The html uses only plain tags (p, h3, blockquote, cite, sup, em, strong, a, ul, li, br) with
// no attributes but href, so it can be styled here, inline, as email clients need.
//
// The look is deliberately plain, like any newsletter: no crosses, no liturgical colours, no images, a neutral
// subject line, so it can be read at a desk without drawing attention.

export const EMAIL_SECTIONS = [
  ['gospel', 'The Gospel of the day', 'The full text of the day’s Gospel'],
  ['readings', 'The other readings', 'First reading, psalm and second reading (or the Epistle)'],
  ['father', 'A commentary on the Gospel', 'The best passage from the Fathers and saints on it'],
  ['more', 'Two more voices', 'Two more writers on the Gospel'],
  ['imitation', 'The Imitation of Christ', 'A chapter for the day'],
  ['saint', 'The saint of the day', 'A short life and a line in their own words'],
  ['psalm', 'A psalm', 'The Psalter in order, a psalm a day'],
  ['proverbs', 'A chapter of Proverbs', 'The chapter for the day of the month'],
  ['teaching', 'A teaching', 'One of the Church’s teachings, in turn'],
  ['rosary', 'A mystery of the Rosary', 'One of the day’s mysteries with its Scripture'],
  ['martyrology', 'The Roman Martyrology', 'The saints remembered today'],
  ['catechism', 'The Catechism on the readings', 'Sundays and holy days (current calendar)'],
  ['trent', 'The Catechism of Trent', 'Sundays and holy days'],
  ['matins', 'The homily at Matins', '1962 calendar only'],
  ['gueranger', 'Dom Guéranger', '1962 calendar only: The Liturgical Year'],
  ['goffine', 'Goffine on the Gospel', '1962 calendar only'],
];
export const SECTION_IDS = EMAIL_SECTIONS.map(([id]) => id);
export const DEFAULT_SECTIONS = ['gospel', 'father', 'saint'];
export const DEFAULT_SUBJECT = 'Daily reading';
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const weekday = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();

/** "Mon, Dec 14" and "Monday, December 14, 2026" */
export function shortDate(iso) {
  const [, m, d] = iso.split('-').map(Number);
  return `${WEEKDAYS[weekday(iso)]}, ${MONTHS[m - 1]} ${d}`;
}
export function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${LONG_DAYS[weekday(iso)]}, ${LONG_MONTHS[m - 1]} ${d}, ${y}`;
}

/** A subject line the reader chose, kept short and plain (no line breaks, no markup) */
export function cleanSubject(s) {
  const t = String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return t || DEFAULT_SUBJECT;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const C = { ink: '#1f2328', soft: '#57606a', faint: '#8c959f', line: '#e5e7eb', link: '#2f5d9f', bg: '#f6f7f9' };
// the section html carries plain tags only: each is given its style here
const STYLE = {
  p: `margin:0 0 12px;font-size:16px;line-height:1.6;color:${C.ink};`,
  h3: `margin:18px 0 6px;font-size:15px;line-height:1.4;font-weight:600;color:${C.ink};`,
  blockquote: `margin:12px 0;padding:0 0 0 14px;border-left:3px solid ${C.line};font-size:16px;line-height:1.6;color:${C.ink};`,
  cite: `display:block;margin-top:6px;font-style:normal;font-size:13px;color:${C.soft};`,
  sup: `font-size:11px;line-height:0;color:${C.faint};margin-right:2px;`,
  a: `color:${C.link};text-decoration:underline;`,
  ul: 'margin:0 0 12px;padding-left:20px;',
  ol: 'margin:0 0 12px;padding-left:20px;',
  li: `margin:0 0 6px;font-size:16px;line-height:1.6;color:${C.ink};`,
};
function styled(html) {
  return String(html || '').replace(/<(p|h3|blockquote|cite|sup|ul|ol|li)>/g, (m, t) => `<${t} style="${STYLE[t]}">`)
    .replace(/<a href="/g, `<a style="${STYLE.a}" href="`);
}

/**
 * One email. day: a day's content (above); opts: {
 *   sections: ids in the reader's order, brief: true for the opening of each with a link, subject: their subject,
 *   siteUrl: 'https://glossascripture.com', manageUrl, unsubscribeUrl (both optional: the preview has none) }.
 * Returns { subject, html, text, preheader, empty } (empty when none of the chosen sections has anything that day).
 */
export function renderEmail(day, opts = {}) {
  const site = (opts.siteUrl || 'https://glossascripture.com').replace(/\/+$/, '');
  const ids = (opts.sections?.length ? opts.sections : DEFAULT_SECTIONS).filter((id) => SECTION_IDS.includes(id));
  const brief = !!opts.brief;
  const dayUrl = `${site}/#/daily?date=${day.date}&form=${day.form === 'ef' ? 'ef' : 'of'}`;
  const secs = ids.map((id) => [id, day.sections?.[id]]).filter(([, s]) => s && (s.html || s.short));
  const subject = `${cleanSubject(opts.subject)} · ${shortDate(day.date)}`;
  const firstText = secs.map(([, s]) => s.shortText || s.text || '').find(Boolean) || '';
  const preheader = firstText.replace(/\[[\d:]+\]\s*/g, '').replace(/\s+/g, ' ').slice(0, 110);

  const sectionHtml = secs.map(([id, s], i) => {
    const body = brief ? (s.short || s.html) : (s.html || s.short);
    const cut = brief && s.short && s.short !== s.html;
    const more = cut ? `<p style="${STYLE.p}"><a style="${STYLE.a}" href="${esc(dayUrl)}">Continue reading</a></p>`
      : s.link ? `<p style="margin:0 0 4px;font-size:14px;line-height:1.5;"><a style="${STYLE.a}" href="${esc(s.link.href)}">${esc(s.link.label)}</a></p>` : '';
    return `<tr><td style="padding:${i ? '22px' : '6px'} 0 6px;${i ? `border-top:1px solid ${C.line};` : ''}">
      <h2 style="margin:0 0 4px;font-size:19px;line-height:1.35;font-weight:600;color:${C.ink};">${esc(s.title)}</h2>
      ${s.sub ? `<p style="margin:0 0 12px;font-size:13px;line-height:1.4;color:${C.soft};">${esc(s.sub)}</p>` : ''}
      ${styled(body)}${more}</td></tr>`;
  }).join('');

  const footer = [
    `You get this email because you signed up for it at <a style="color:${C.soft};" href="${esc(site)}">${esc(site.replace(/^https?:\/\//, ''))}</a>.`,
    [opts.manageUrl && `<a style="color:${C.soft};" href="${esc(opts.manageUrl)}">Change days, time or contents</a>`,
      opts.unsubscribeUrl && `<a style="color:${C.soft};" href="${esc(opts.unsubscribeUrl)}">Unsubscribe</a>`].filter(Boolean).join(' · '),
    'Scripture: Douay-Rheims. All texts are in the public domain.',
  ].filter(Boolean).map((x) => `<p style="margin:0 0 6px;font-size:12px;line-height:1.5;color:${C.faint};">${x}</p>`).join('');

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bg};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid ${C.line};border-radius:6px;font-family:${FONT};">
<tr><td style="padding:24px 28px 8px;">
  <p style="margin:0;font-size:13px;line-height:1.4;color:${C.soft};">${esc(longDate(day.date))}</p>
  ${day.title ? `<p style="margin:2px 0 0;font-size:13px;line-height:1.4;color:${C.faint};">${esc(day.title)}</p>` : ''}
</td></tr>
<tr><td style="padding:8px 28px 8px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${sectionHtml || `<tr><td><p style="${STYLE.p}">Nothing you chose has anything for today. <a style="${STYLE.a}" href="${esc(dayUrl)}">See the day’s reading</a>.</p></td></tr>`}</table></td></tr>
<tr><td style="padding:8px 28px 24px;"><p style="margin:0;font-size:14px;line-height:1.5;"><a style="${STYLE.a}" href="${esc(dayUrl)}">Open today’s reading on the site</a></p></td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;font-family:${FONT};"><tr><td style="padding:16px 28px;">${footer}</td></tr></table>
</td></tr></table></body></html>`;

  const text = [
    longDate(day.date), day.title || '', '',
    ...secs.map(([, s]) => [s.title + (s.sub ? ` (${s.sub})` : ''), '', (brief ? (s.shortText || s.text) : (s.text || s.shortText)) || '', brief && s.short && s.short !== s.html ? `Continue reading: ${dayUrl}` : (s.link ? `${s.link.label}: ${s.link.href}` : ''), ''].filter((x, k) => k !== 3 || x).join('\n')),
    `Open today’s reading on the site: ${dayUrl}`, '',
    '--',
    `You get this email because you signed up for it at ${site.replace(/^https?:\/\//, '')}.`,
    opts.manageUrl ? `Change days, time or contents: ${opts.manageUrl}` : '',
    opts.unsubscribeUrl ? `Unsubscribe: ${opts.unsubscribeUrl}` : '',
  ].filter((x, k, a) => !(x === '' && a[k - 1] === '')).join('\n').trim() + '\n';

  return { subject, html, text, preheader, empty: !secs.length };
}
