// Corrections to the current (US) calendar as the sources give it, applied by scripts/import-liturgy.mjs
// to every year it writes (and by scripts/fix-liturgy.mjs to the data already committed).
// Each fix is small and named; when a source is corrected upstream, its line can go.

/** Readings a source leaves out on one day: date -> { key: citation text } */
export const MISSING_READINGS = {
  // Monday, 4th week in Ordinary Time, Year I (Lectionary 323)
  '2027-02-01': { responsorial_psalm: 'Psalm 31:20, 21, 22, 23, 24' },
};

/** Fix one day's celebrations in place */
export function fixCelebrations(list) {
  for (const c of list || []) {
    const color = c.color || [];
    // the source lists "white, red" for martyrs; red is the colour of the day and the one shown
    if (color[0] === 'white' && color.includes('red') && /martyr/i.test(c.name)) c.color = ['red', ...color.filter((x) => x !== 'red')];
    if (c.key === 'StAndrewKimTaegon') c.color = ['red'];
    // a Feast since 2016 (decree of the Congregation for Divine Worship, 3 June 2016)
    if (c.key === 'StMaryMagdalene' && c.grade < 4) { c.grade = 4; c.gradeLabel = 'Feast'; }
    // canonized 21 October 2012
    if (c.key === 'KateriTekakwitha') c.name = c.name.replace(/\bBlessed\b/, 'Saint');
    // observances, not memorials
    if (c.key === 'IndependenceDay' || c.key === 'ThanksgivingDay') c.gradeLabel = 'National observance';
    if (c.key === 'PrayerUnborn') c.gradeLabel = 'Day of prayer';
  }
  return list;
}
