// The rules of the daily email, apart from storage and sending: what a valid set of choices is, the reader's local
// time, and when an email is due.
import { SECTION_IDS, DEFAULT_SECTIONS, cleanSubject } from '../../src/lib/email-render.js';

const EMAIL = /^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[A-Za-z]{2,}$/;

export function validTimeZone(tz) {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

/** The reader's email address, tidied, or null */
export function cleanEmail(s) {
  const e = String(s ?? '').trim().toLowerCase();
  return e.length <= 254 && EMAIL.test(e) ? e : null;
}

/**
 * The choices sent by the form, checked. Returns { prefs } or { error }. prefs: { tz, days: '0123456',
 * send_min, form, sections: 'a,b', brief: 0|1, subject }.
 */
export function cleanPrefs(b = {}) {
  if (!validTimeZone(b.tz)) return { error: 'Choose a time zone.' };
  const days = [...new Set((Array.isArray(b.days) ? b.days : []).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
  if (!days.length) return { error: 'Choose at least one day.' };
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(b.time ?? ''));
  const send_min = m ? +m[1] * 60 + +m[2] : -1;
  if (!m || +m[1] > 23 || +m[2] > 59 || send_min % 15) return { error: 'Choose a time.' };
  const form = b.form === 'ef' ? 'ef' : b.form === 'of' ? 'of' : null;
  if (!form) return { error: 'Choose a calendar.' };
  const sections = [...new Set((Array.isArray(b.sections) ? b.sections : []).map(String))].filter((s) => SECTION_IDS.includes(s));
  if (!sections.length) return { error: 'Choose at least one thing to include.' };
  return { prefs: { tz: b.tz, days: days.join(''), send_min, form, sections: sections.join(','), brief: b.brief ? 1 : 0, subject: cleanSubject(b.subject) } };
}

/** A stored row as the form shows it (the address partly hidden: the link may be forwarded) */
export function publicPrefs(row) {
  const [user, domain] = row.email.split('@');
  return {
    email: `${user.slice(0, 2)}${'•'.repeat(Math.max(1, Math.min(6, user.length - 2)))}@${domain}`,
    confirmed: !!row.confirmed,
    tz: row.tz,
    days: row.days.split('').map(Number),
    time: `${String(Math.floor(row.send_min / 60)).padStart(2, '0')}:${String(row.send_min % 60).padStart(2, '0')}`,
    form: row.form,
    sections: row.sections ? row.sections.split(',') : DEFAULT_SECTIONS,
    brief: !!row.brief,
    subject: row.subject,
  };
}

const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
/** The date, weekday and minutes after midnight in a time zone at an instant */
export function localNow(at, tz) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(at).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, weekday: WD[parts.weekday], minutes: +parts.hour * 60 + +parts.minute };
}

// How late an email may still go out after its time, if the service was down or busy when it was due
export const LATE_LIMIT = 120;

/** Whether a reader's email is due at an instant, and for which of their local dates */
export function due(row, at) {
  if (!row.confirmed) return null;
  let now;
  try { now = localNow(at, row.tz); } catch { return null; }
  if (!row.days.includes(String(now.weekday))) return null;
  if (now.minutes < row.send_min || now.minutes >= row.send_min + LATE_LIMIT) return null;
  if (row.last_sent === now.date) return null;
  return now.date;
}

/** A random token for a reader's links (32 bytes, URL-safe) */
export function newToken() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export const validToken = (t) => typeof t === 'string' && /^[A-Za-z0-9_-]{40,64}$/.test(t);
