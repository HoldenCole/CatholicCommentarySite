// The daily email (#/email): sign up, confirm, change settings or unsubscribe, with a live preview of the email.
// The links in the emails come here: ?confirm=<token>, ?manage=<token>, ?unsubscribe=<token>.
// The service itself is worker/; the email's look is src/lib/email-render.js, shared with it.
import { EMAIL_SECTIONS, DEFAULT_SECTIONS, DEFAULT_SUBJECT, WEEKDAYS, renderEmail } from '../lib/email-render.js';
import { EMAIL_API } from './config.js';
import { esc, store, isoDate } from './util.js';
import { getJSON } from './data.js';
import { pref } from './prefs.js';

const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ALL_IDS = EMAIL_SECTIONS.map(([id]) => id);
const DRAFT = 'cc.email.draft';
// the service's address; a browser can be pointed at another for testing (cc.emailApi)
const api = () => (store('cc.emailApi') || EMAIL_API).replace(/\/+$/, '');

function detectTz() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; }
}
function zones(current) {
  let list = [];
  try { list = Intl.supportedValuesOf('timeZone'); } catch { /* older browsers */ }
  if (!list.length) list = ['UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Australia/Sydney'];
  return [...new Set([current, ...list])].sort();
}
const timeLabel = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${(h % 12) || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`);

function blank() {
  return {
    email: '', days: [0, 1, 2, 3, 4, 5, 6], time: '06:30', tz: detectTz(), form: pref('form') === 'ef' ? 'ef' : 'of',
    order: [...DEFAULT_SECTIONS, ...ALL_IDS.filter((id) => !DEFAULT_SECTIONS.includes(id))], on: [...DEFAULT_SECTIONS],
    brief: false, subject: DEFAULT_SUBJECT,
  };
}
// settings from the service (or a saved draft) as the form holds them
function fromPrefs(p) {
  const s = blank();
  const on = (p.sections || []).filter((id) => ALL_IDS.includes(id));
  return {
    ...s, ...p,
    days: Array.isArray(p.days) ? p.days.filter((d) => d >= 0 && d <= 6) : s.days,
    time: TIMES.includes(p.time) ? p.time : s.time,
    form: p.form === 'ef' ? 'ef' : 'of',
    order: [...on, ...ALL_IDS.filter((id) => !on.includes(id))],
    on: on.length ? on : s.on,
    brief: !!p.brief,
    subject: p.subject || DEFAULT_SUBJECT,
  };
}
const body = (s) => ({ tz: s.tz, days: s.days, time: s.time, form: s.form, sections: s.order.filter((id) => s.on.includes(id)), brief: s.brief, subject: s.subject });

async function call(path, opts = {}) {
  let res;
  try {
    res = await fetch(`${api()}${path}`, { ...opts, headers: opts.body ? { 'content-type': 'application/json' } : undefined });
  } catch {
    throw new Error(navigator.onLine ? 'The email service could not be reached. Please try again in a moment.' : 'You’re offline. Connect to the internet and try again.');
  }
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok || !data?.ok) throw new Error(data?.error || 'Something went wrong. Please try again.');
  return data;
}
const post = (path, data) => call(path, { method: 'POST', body: JSON.stringify(data) });

export async function renderEmailPage(view, params) {
  view.classList.add('wide', 'email-page');
  const confirmT = params.get('confirm'), manageT = params.get('manage'), unsubT = params.get('unsubscribe');
  const head = (title, lede) => `<div class="crumbs"><a href="#/library">Library</a> ›</div><h1 class="page-title">${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}`;

  if (!api()) {
    view.innerHTML = `${head('Daily email', 'The day’s Gospel and readings, a commentary and more, in your inbox each morning: on the days you choose, at the time you choose.')}
      <p>The email service is still being set up. Until then, <a href="#/daily">My daily reading</a> has everything the email will hold.</p>`;
    return;
  }

  if (unsubT) {
    view.innerHTML = `${head('Unsubscribe')}
      <p>Stop the daily email? Your address and settings will be deleted.</p>
      <p class="email-actions"><button class="btn primary" data-unsub>Unsubscribe</button> <a class="btn" href="#/email?manage=${encodeURIComponent(unsubT)}">Change settings instead</a></p>
      <p class="email-msg" role="status"></p>`;
    const msg = view.querySelector('.email-msg');
    view.querySelector('[data-unsub]').onclick = async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await post(`/unsubscribe?token=${encodeURIComponent(unsubT)}`, {});
        view.querySelector('.email-actions').remove();
        view.querySelector('p').textContent = 'You’re unsubscribed, and your address has been deleted. You won’t get the daily email again.';
        msg.innerHTML = 'Changed your mind? <a href="#/email">Sign up again</a>.';
      } catch (err) { msg.textContent = err.message; msg.classList.add('error'); btn.disabled = false; }
    };
    return;
  }

  // the settings of someone signed up (from their link), or a new sign-up
  let token = confirmT || manageT || null;
  let s = blank();
  let note = '';
  if (token) {
    view.innerHTML = `${head('Daily email')}<div class="loading">Loading your settings…</div>`;
    try {
      const data = confirmT ? await post('/confirm', { token }) : await call(`/prefs?token=${encodeURIComponent(token)}`);
      s = fromPrefs(data.prefs);
      note = confirmT ? `<p class="email-ok" role="status"><strong>You’re signed up.</strong> The first email comes on the next day you chose, at ${esc(timeLabel(s.time))}. You can change anything below at any time.</p>` : '';
      // the confirm link has done its work: the page is now the reader's settings (a reload must not re-confirm)
      if (confirmT) history.replaceState(history.state, '', `#/email?manage=${encodeURIComponent(token)}`);
      try { localStorage.removeItem(DRAFT); } catch { /* none */ }
    } catch (err) {
      view.innerHTML = `${head('Daily email')}<p class="error">${esc(err.message)}</p><p><a href="#/email">Sign up</a> or <a href="#/email" data-get-link>get a new link</a>.</p>`;
      return;
    }
  } else {
    try { const d = JSON.parse(store(DRAFT) || 'null'); if (d) s = fromPrefs(d); } catch { /* none */ }
  }

  view.innerHTML = `${head(token ? 'Your daily email' : 'Daily email', token ? `Sent to <strong>${esc(s.email)}</strong>.` : 'The day’s Gospel and readings, a commentary and more, in your inbox: on the days you choose, at the time you choose. It looks like an ordinary newsletter, so it is easy to read at work.')}
    ${note}
    <div class="email-layout">
      <form class="email-form" novalidate>
        ${token ? '' : `<label class="email-field"><span class="email-label">Your email address</span><input type="email" name="email" autocomplete="email" required placeholder="you@example.com" value="${esc(s.email)}"></label>`}
        <fieldset><legend class="email-label">Days</legend>
          <div class="email-days" role="group" aria-label="Days">${WEEKDAYS.map((d, i) => `<button type="button" data-day="${i}" aria-pressed="${s.days.includes(i)}" aria-label="${LONG_DAYS[i]}">${d}</button>`).join('')}</div>
          <p class="email-quick"><button type="button" class="linklike" data-days="0123456">Every day</button> · <button type="button" class="linklike" data-days="12345">Weekdays</button> · <button type="button" class="linklike" data-days="06">Weekends</button> · <button type="button" class="linklike" data-days="0">Sundays</button></p>
        </fieldset>
        <div class="email-row">
          <label class="email-field"><span class="email-label">Time</span><select name="time">${TIMES.map((t) => `<option value="${t}" ${t === s.time ? 'selected' : ''}>${timeLabel(t)}</option>`).join('')}</select></label>
          <label class="email-field grow"><span class="email-label">Time zone</span><select name="tz">${zones(s.tz).map((z) => `<option ${z === s.tz ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select></label>
        </div>
        <fieldset><legend class="email-label">Calendar</legend>
          <div class="segmented" role="group" aria-label="Calendar"><button type="button" data-form="of" aria-pressed="${s.form === 'of'}">Current calendar</button><button type="button" data-form="ef" aria-pressed="${s.form === 'ef'}">1962 Missal</button></div>
        </fieldset>
        <fieldset><legend class="email-label">What to include</legend>
          <ol class="custom-list email-sections"></ol>
        </fieldset>
        <fieldset><legend class="email-label">Length</legend>
          <div class="segmented" role="group" aria-label="Length"><button type="button" data-brief="0" aria-pressed="${!s.brief}">The full texts</button><button type="button" data-brief="1" aria-pressed="${s.brief}">The opening of each, with a link</button></div>
        </fieldset>
        <label class="email-field"><span class="email-label">Subject line</span><input type="text" name="subject" maxlength="60" value="${esc(s.subject)}"><span class="muted small">The date is added: “<span data-subj></span>”</span></label>
        <p class="email-actions"><button class="btn primary" type="submit">${token ? 'Save changes' : 'Sign up'}</button>${token ? ` <button type="button" class="btn" data-unsub>Unsubscribe</button>` : ''}</p>
        <p class="email-msg" role="status" aria-live="polite"></p>
        ${token ? '' : `<p class="muted small">We’ll send one email to confirm the address. Your address is used only to send this email and is deleted when you unsubscribe; every email has a one-click unsubscribe link. <a href="#/legal#privacy">Privacy</a></p>
        <details class="email-have"><summary>Already signed up?</summary><p>Enter your address above and we’ll email you a link to change your settings or unsubscribe.</p><p><button type="button" class="btn" data-link>Email me my link</button></p></details>`}
      </form>
      <div class="email-preview">
        <div class="email-preview-head"><span class="email-label">Preview</span><span class="muted small" data-pv-note></span></div>
        <iframe title="Preview of the email" sandbox="allow-popups allow-popups-to-escape-sandbox" loading="lazy"></iframe>
      </div>
    </div>`;

  const form = view.querySelector('form');
  const msg = view.querySelector('.email-msg');
  const say = (text, bad = false) => { msg.textContent = text; msg.classList.toggle('error', bad); };
  const saveDraft = () => { if (!token) store(DRAFT, JSON.stringify({ ...body(s), email: s.email })); };

  const drawSections = () => {
    view.querySelector('.email-sections').innerHTML = s.order.map((id, i) => {
      const [, label, sub] = EMAIL_SECTIONS.find((x) => x[0] === id);
      return `<li><label><input type="checkbox" data-sec="${id}" ${s.on.includes(id) ? 'checked' : ''}><span><b>${esc(label)}</b> <span class="muted small">${esc(sub)}</span></span></label>
        <span class="custom-move"><button type="button" class="btn icon" data-up="${i}" aria-label="Move ${esc(label)} up" ${i ? '' : 'disabled'}>↑</button><button type="button" class="btn icon" data-down="${i}" aria-label="Move ${esc(label)} down" ${i < s.order.length - 1 ? '' : 'disabled'}>↓</button></span></li>`;
    }).join('');
  };
  drawSections();

  // the preview: today's email as the reader has set it up (or the nearest day that has been prepared)
  const frame = view.querySelector('iframe');
  const pvNote = view.querySelector('[data-pv-note]');
  const days = {};
  let pvSeq = 0;
  async function dayFor(f) {
    if (!days[f]) {
      days[f] = (async () => {
        const today = isoDate(new Date());
        try { return await getJSON(`email/${f}/${today}.json`); } catch { /* not prepared */ }
        // today not prepared (the build is behind, or the clock is off): the nearest day that is
        const { from, to } = await getJSON('email/index.json');
        const near = today < from ? from : to;
        return near ? getJSON(`email/${f}/${near}.json`) : null;
      })().catch(() => null);
    }
    return days[f];
  }
  async function preview() {
    const seq = ++pvSeq;
    view.querySelector('[data-subj]').textContent = renderEmail({ date: isoDate(new Date()), form: s.form, sections: {} }, { subject: s.subject }).subject;
    const day = await dayFor(s.form);
    if (seq !== pvSeq) return;
    if (!day) { pvNote.textContent = navigator.onLine ? 'Not available' : 'Not available offline'; frame.srcdoc = ''; return; }
    const out = renderEmail(day, { sections: body(s).sections, brief: s.brief, subject: s.subject, siteUrl: location.origin + location.pathname.replace(/[^/]*$/, ''), manageUrl: '#', unsubscribeUrl: '#' });
    pvNote.textContent = `Subject: ${out.subject}`;
    // links open outside the preview
    frame.srcdoc = out.html.replace('<head>', '<head><base target="_blank">');
  }
  preview();

  const changed = () => { saveDraft(); preview(); };
  form.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.day != null) { const d = +t.dataset.day; s.days = s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort(); }
    else if (t.dataset.days) s.days = t.dataset.days.split('').map(Number);
    else if (t.dataset.form) s.form = t.dataset.form;
    else if (t.dataset.brief) s.brief = t.dataset.brief === '1';
    else if (t.dataset.up || t.dataset.down) {
      const i = +(t.dataset.up ?? t.dataset.down), j = t.dataset.up ? i - 1 : i + 1;
      [s.order[i], s.order[j]] = [s.order[j], s.order[i]];
      drawSections();
      view.querySelector(`[data-${t.dataset.up ? 'up' : 'down'}="${j}"]`)?.focus();
    } else return;
    view.querySelectorAll('[data-day]').forEach((b) => b.setAttribute('aria-pressed', String(s.days.includes(+b.dataset.day))));
    view.querySelectorAll('[data-form]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === s.form)));
    view.querySelectorAll('[data-brief]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.brief === '1') === s.brief)));
    changed();
  });
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.sec) s.on = t.checked ? [...new Set([...s.on, t.dataset.sec])] : s.on.filter((x) => x !== t.dataset.sec);
    else if (t.name === 'time') s.time = t.value;
    else if (t.name === 'tz') s.tz = t.value;
    changed();
  });
  form.addEventListener('input', (e) => {
    if (e.target.name === 'subject') { s.subject = e.target.value; changed(); }
    if (e.target.name === 'email') { s.email = e.target.value.trim(); saveDraft(); }
  });

  const check = () => {
    if (!token && !/^\S+@\S+\.\S+$/.test(s.email)) return 'Enter your email address.';
    if (!s.days.length) return 'Choose at least one day.';
    if (!s.on.length) return 'Choose at least one thing to include.';
    return '';
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const problem = check();
    if (problem) { say(problem, true); return; }
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    say(token ? 'Saving…' : 'Signing you up…');
    try {
      if (token) {
        const data = await post('/prefs', { token, ...body(s) });
        s = { ...s, ...fromPrefs(data.prefs), order: s.order };
        say('Saved. The next email follows these settings.');
      } else {
        await post('/subscribe', { email: s.email, ...body(s) });
        try { localStorage.removeItem(DRAFT); } catch { /* none */ }
        form.innerHTML = `<div class="email-ok" role="status"><p><strong>Check your inbox.</strong> We’ve sent an email to <strong>${esc(s.email)}</strong>. Open the link in it to start the daily email (or, if you’re already signed up, to change your settings).</p>
          <p class="muted small">Nothing there after a few minutes? Look in your spam or promotions folder, or <a href="#/email" data-again>try again</a>.</p></div>`;
        form.querySelector('[data-again]').onclick = (ev) => { ev.preventDefault(); renderEmailPage(view, new URLSearchParams()); };
        return;
      }
    } catch (err) { say(err.message, true); }
    btn.disabled = false;
  });

  view.querySelector('[data-unsub]')?.addEventListener('click', () => { location.hash = `#/email?unsubscribe=${encodeURIComponent(token)}`; });
  view.querySelector('[data-link]')?.addEventListener('click', async (e) => {
    if (!/^\S+@\S+\.\S+$/.test(s.email)) { say('Enter your email address above first.', true); form.querySelector('[name=email]').focus(); return; }
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      await post('/link', { email: s.email });
      say(`If ${s.email} is signed up, a link is on its way to it.`);
    } catch (err) { say(err.message, true); }
    btn.disabled = false;
  });
}
