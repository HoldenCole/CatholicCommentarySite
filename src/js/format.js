// Display helpers that depend on reader preferences (Psalm numbering).
import { formatRange, WHOLE } from '../lib/reference.js';
import { fromCanonical } from '../lib/versification.js';
import { BOOK_BY_ID } from '../lib/books.js';
import { store } from './util.js';

/** 'modern' (Hebrew numbering, as in the NABRE/RSV and most English Bibles) or 'douay' (Vulgate). */
// Not chosen: the 1962 Missal's (Douay) numbering for someone following the 1962 calendar, else the modern
export const psalmMode = () => { const p = store('cc.psalms'); return p === 'douay' || (!p && store('cc.form') === 'ef') ? 'douay' : 'modern'; };
// "Modern" psalm numbers are the Lectionary's (NAB, counting the title as verse 1: Psalm 85:9 where the RSV has 85:8)
export const psalmScheme = () => (psalmMode() === 'douay' ? 'vulgate' : 'hebrew');

/** Human label for a canonical range, showing both Psalm numbers where they differ. */
export function fmtRange(r) {
  if (r.book !== 'PSA') return formatRange(r);
  const whole = r.end[1] === WHOLE;
  const [dc1, dv1] = fromCanonical('vulgate', 'PSA', r.start[0], r.start[1]);
  const [dc2, dv2] = fromCanonical('vulgate', 'PSA', r.end[0], whole ? 1 : r.end[1]);
  const [hc1, hv1] = fromCanonical('hebrew', 'PSA', r.start[0], r.start[1]);
  const [hc2, hv2] = whole ? [r.end[0], WHOLE] : fromCanonical('hebrew', 'PSA', r.end[0], r.end[1]);
  const modern = formatRange({ ...r, start: [hc1, hv1], end: [hc2, hv2] });
  if (dc1 === r.start[0] && dc2 === r.end[0] && (whole || (dv1 === r.start[1] && dv2 === r.end[1]))) return modern;
  if (psalmMode() === 'douay') {
    const d = whole ? (dc1 === dc2 ? `Psalm ${dc1}` : `Psalm ${dc1}–${dc2}`)
      : dc1 === dc2 ? (dv1 === dv2 ? `Psalm ${dc1}:${dv1}` : `Psalm ${dc1}:${dv1}–${dv2}`) : `Psalm ${dc1}:${dv1}–${dc2}:${dv2}`;
    return `${d} (Heb. ${r.start[0]}${r.end[0] !== r.start[0] ? `–${r.end[0]}` : ''})`;
  }
  return `${modern} (Douay ${dc1}${dc2 !== dc1 ? `–${dc2}` : ''})`;
}

/** Several ranges as one label, the book named once: "Matthew 7:21, 24–27", "Isaiah 2:1–5; 4:2",
 *  "Psalm 118:1, 8–9 (Douay 117)" */
export function fmtRanges(ranges) {
  const parts = []; // [text, note, range]
  for (const r of ranges) {
    const full = fmtRange(r);
    const m = full.match(/^(.*?)( \((?:Douay|Heb\.) [^)]*\))?$/);
    const [main, note = ''] = [m[1], m[2]];
    const last = parts[parts.length - 1];
    const prev = last?.[2];
    const name = main.match(/^(.*?) \d+(?::|$|–)/)?.[1];
    const prevName = last?.[3];
    if (!prev || prev.book !== r.book || note !== last[1] || r.end[1] === WHOLE || prev.end[1] === WHOLE || !name || name !== prevName) {
      parts.push([main, note, r, name]); continue;
    }
    const rest = main.slice(name.length + 1);
    last[0] += r.start[0] === prev.end[0] && r.end[0] === r.start[0] ? `, ${rest.replace(/^\d+:/, '')}` : `; ${rest}`;
    last[2] = r;
  }
  return parts.map(([t, n]) => t + n).join('; ');
}

/** A parseable canonical reference string for ranges (used in URLs). */
export function refString(ranges) {
  return ranges.map((r) => {
    const name = BOOK_BY_ID[r.book].name;
    const [c1, v1] = r.start, [c2, v2] = r.end;
    if (v2 === WHOLE) return c1 === c2 ? `${name} ${c1}` : `${name} ${c1}-${c2}`;
    if (c1 === c2) return v1 === v2 ? `${name} ${c1}:${v1}` : `${name} ${c1}:${v1}-${v2}`;
    return `${name} ${c1}:${v1}-${c2}:${v2}`;
  }).join('; ');
}
