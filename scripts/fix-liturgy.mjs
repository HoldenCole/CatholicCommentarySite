// Apply config/liturgy-fixes.mjs to the current-calendar data already in data/liturgy/of/.
// node scripts/fix-liturgy.mjs
import fs from 'node:fs';
import path from 'node:path';
import { DATA, writeJSON } from './lib/util.mjs';
import { fixCelebrations, MISSING_READINGS } from '../config/liturgy-fixes.mjs';
import { parseAlternatives } from '../src/lib/reference.js';

export function fixDay(date, day) {
  fixCelebrations(day.celebrations);
  for (const [key, text] of Object.entries(MISSING_READINGS[date] || {})) {
    if (!day.readings || day.readings[key]) continue;
    const ordered = {};
    for (const [k, v] of Object.entries(day.readings)) {
      if (key === 'responsorial_psalm' && k !== 'first_reading' && !(key in ordered)) ordered[key] = { text, alternatives: parseAlternatives(text, { scheme: 'hebrew' }) };
      ordered[k] = v;
    }
    if (!(key in ordered)) ordered[key] = { text, alternatives: parseAlternatives(text, { scheme: 'hebrew' }) };
    day.readings = ordered;
  }
  return day;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = path.join(DATA, 'liturgy', 'of');
  for (const f of fs.readdirSync(dir).filter((x) => /^\d{4}\.json$/.test(x))) {
    const p = path.join(dir, f);
    const data = JSON.parse(fs.readFileSync(p, 'utf8'));
    for (const [date, day] of Object.entries(data.days)) fixDay(date, day);
    writeJSON(p, data);
  }
  console.log('fixed');
}
