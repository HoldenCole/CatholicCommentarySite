-- Readers of the daily email and what each chose. A row is deleted when its reader unsubscribes, and an unconfirmed
-- sign-up is deleted after a week.
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,          -- lower case
  token TEXT NOT NULL UNIQUE,          -- in the links of every email: confirm, change settings, unsubscribe
  confirmed INTEGER NOT NULL DEFAULT 0,
  tz TEXT NOT NULL,                    -- IANA time zone, e.g. America/Chicago
  days TEXT NOT NULL,                  -- the weekdays to send, as digits 0 (Sunday) to 6, e.g. '12345'
  send_min INTEGER NOT NULL,           -- local time to send, in minutes after midnight (a multiple of 15)
  form TEXT NOT NULL,                  -- 'of' current calendar, 'ef' 1962 Missal
  sections TEXT NOT NULL,              -- section ids in the reader's order, comma-separated
  brief INTEGER NOT NULL DEFAULT 0,    -- 1: the opening of each section with a link
  subject TEXT NOT NULL,
  created_at TEXT NOT NULL,
  confirm_sent_at TEXT,
  last_sent TEXT,                      -- the reader's local date of the last email sent
  fails INTEGER NOT NULL DEFAULT 0
);
-- Requests counted to keep the forms from being used to send mail to strangers (kept a day)
CREATE TABLE IF NOT EXISTS hits (
  key TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS hits_key ON hits (key, at);
