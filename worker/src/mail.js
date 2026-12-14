// Sending through Resend (https://resend.com): one message, or up to 100 in a batch. With MAIL_MODE = 'log' nothing is
// sent: messages are kept in env.OUTBOX (tests) or written to the log (local development).
const API = 'https://api.resend.com';

function capture(env, list) {
  if (Array.isArray(env.OUTBOX)) env.OUTBOX.push(...list);
  else for (const m of list) console.log(`[mail] to ${m.to} · ${m.subject}`);
  return { ok: true };
}

async function post(env, path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) return { ok: false, status: res.status, error: (await res.text().catch(() => '')).slice(0, 300) };
  return { ok: true };
}

const shape = (env, m) => ({ from: env.MAIL_FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, ...(m.headers ? { headers: m.headers } : {}), ...(env.REPLY_TO ? { reply_to: env.REPLY_TO } : {}) });

export async function sendOne(env, m) {
  if (env.MAIL_MODE === 'log') return capture(env, [m]);
  return post(env, '/emails', shape(env, m));
}

/** Up to 100 messages in one request */
export async function sendBatch(env, list) {
  if (!list.length) return { ok: true };
  if (env.MAIL_MODE === 'log') return capture(env, list);
  return post(env, '/emails/batch', list.map((m) => shape(env, m)));
}
