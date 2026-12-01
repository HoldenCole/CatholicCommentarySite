// Display helpers that depend on reader preferences (Psalm numbering).
import { formatRange, WHOLE } from '../lib/reference.js';
import { fromCanonical } from '../lib/versification.js';
import { BOOK_BY_ID } from '../lib/books.js';
import { store } from './util.js';

/** 'modern' (Hebrew numbering, as in the NABRE/RSV and most English Bibles) or 'douay' (Vulgate). */
export const psalmMode = () => (store('cc.psalms') === 'douay' ? 'douay' : 'modern');
export const psalmScheme = () => (psalmMode() === 'douay' ? 'vulgate' : null);

/** Human label for a canonical range, showing both Psalm numbers where they differ. */
export function fmtRange(r) {
  if (r.book !== 'PSA') return formatRange(r);
  const whole = r.end[1] === WHOLE;
  const [dc1, dv1] = fromCanonical('vulgate', 'PSA', r.start[0], r.start[1]);
  const [dc2, dv2] = fromCanonical('vulgate', 'PSA', r.end[0], whole ? 1 : r.end[1]);
  const modern = formatRange(r);
  if (dc1 === r.start[0] && dc2 === r.end[0] && (whole || (dv1 === r.start[1] && dv2 === r.end[1]))) return modern;
  if (psalmMode() === 'douay') {
    const d = whole ? (dc1 === dc2 ? `Psalm ${dc1}` : `Psalm ${dc1}–${dc2}`)
      : dc1 === dc2 ? (dv1 === dv2 ? `Psalm ${dc1}:${dv1}` : `Psalm ${dc1}:${dv1}–${dv2}`) : `Psalm ${dc1}:${dv1}–${dc2}:${dv2}`;
    return `${d} (Heb. ${r.start[0]}${r.end[0] !== r.start[0] ? `–${r.end[0]}` : ''})`;
  }
  return `${modern} (Douay ${dc1}${dc2 !== dc1 ? `–${dc2}` : ''})`;
}

export const fmtRanges = (ranges) => ranges.map(fmtRange).join('; ');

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
