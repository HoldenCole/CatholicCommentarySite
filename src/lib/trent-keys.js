// Keys that match a day of the Parochial Course (Catechism of Trent for each Sunday) to a day of the 1962 Missal.
// Built on the Guéranger keys, with the days whose names differ between the two.
import { gKey } from './gueranger-keys.js';

export function tKey(label) {
  const t = String(label).toUpperCase().replace(/\s+/g, ' ').trim();
  if (/SUNDAY (?:AFTER|WITHIN THE OCTAVE OF|IN THE OCTAVE OF) CHRISTMAS/.test(t)) return 'sun:christmas';
  if (/SUNDAY AFTER (?:THE )?CIRCUMCISION|HOLY NAME/.test(t)) return 'feast:holy-name';
  if (/SUNDAY (?:AFTER|WITHIN THE OCTAVE OF) (?:THE )?ASCENSION|SIXTH SUNDAY AFTER EASTER|^VI SUNDAY AFTER EASTER/.test(t)) return 'sun:easter:6';
  if (/IMMACULATE CONCEPTION/.test(t)) return '12-08';
  if (/ASSUMPTION/.test(t)) return '08-15';
  if (/ALL SAINTS/.test(t)) return '11-01';
  if (/PETER AND PAUL/.test(t)) return '06-29';
  if (/PURIFICATION/.test(t)) return '02-02';
  if (/ANNUNCIATION/.test(t)) return '03-25';
  if (/NATIVITY OF (?:THE )?(?:BLESSED )?(?:VIRGIN|B\.? ?V\.? ?M|OUR LADY)/.test(t)) return '09-08';
  if (/^(?:FEAST OF )?(?:THE )?(?:NATIVITY OF OUR LORD|CHRISTMAS(?: DAY)?)$/.test(t)) return 'feast:christmas';
  return gKey(t);
}
