// How the Matins reading is introduced: a homily on the day's Gospel, or (the Triduum, All Souls) the Fathers'
// reading of the second nocturn; and, when the day's own Office has none, the day it is borrowed from.
import { esc } from './util.js';

export const matinsLabel = (h) => (h?.kind === 'reading' ? 'From the Fathers at Matins' : 'Homily at Matins');

export function matinsMeta(h, from) {
  const parts = [];
  if (h.work) parts.push(esc(h.work));
  if (h.gospel) parts.push(`on ${esc(h.gospel)}`);
  parts.push(from ? `Roman Breviary: the homily on this Gospel for ${esc(from)}` : 'Roman Breviary');
  return parts.join(' · ');
}
