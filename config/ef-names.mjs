// The 1962 propers from Missalemeum keep the Commons' "N." where the saint's name belongs
// ("by the intercession of blessed N. thy Sovereign Pontiff"). This fills in the names, in the
// right Latin case, for the Mass of the day and for each commemoration.
//
// Each saint: a pattern matched against the Mass title or commemoration heading, the English
// name, and the Latin nominative, genitive, accusative and ablative. Groups give the whole
// phrase ("Gervásii et Protásii") and are marked plural.

const S = (match, en, nom, gen, acc, abl, extra = {}) => ({ match, en, la: { nom, gen, acc, abl }, ...extra });
const G = (match, en, gen, abl, extra = {}) => ({ match, en, la: { gen, abl, nom: gen, acc: gen }, plural: true, ...extra });

export const SAINTS = [
  S(/Telesphorus/, 'Telesphorus', 'Telésphorus', 'Telésphori', 'Telésphorum', 'Telésphoro'),
  S(/Hyginus/, 'Hyginus', 'Hygínus', 'Hygíni', 'Hygínum', 'Hygíno'),
  S(/Canute/, 'Canute', 'Canútus', 'Canúti', 'Canútum', 'Canúto'),
  G(/Marius/, 'Marius, Martha, Audifax and Abachum', 'Márii, Marthæ, Audifácis et Ábachum', 'Mário, Martha, Audifáce et Ábachum'),
  G(/Fabian/, 'Fabian and Sebastian', 'Fabiáni et Sebastiáni', 'Fabiáno et Sebastiáno'),
  S(/Emerentiana/, 'Emerentiana', 'Emerentiána', 'Emerentiánæ', 'Emerentiánam', 'Emerentiána'),
  S(/Martina/, 'Martina', 'Martína', 'Martínæ', 'Martínam', 'Martína'),
  G(/Faustinus/, 'Faustinus and Jovita', 'Faustíni et Jovítæ', 'Faustíno et Jovíta'),
  S(/Lucius/, 'Lucius', 'Lúcius', 'Lúcii', 'Lúcium', 'Lúcio'),
  S(/Anicetus/, 'Anicetus', 'Anicétus', 'Anicéti', 'Anicétum', 'Anicéto'),
  S(/George/, 'George', 'Geórgius', 'Geórgii', 'Geórgium', 'Geórgio'),
  // a Capuchin priest, not a bishop: the Common's "and Bishop" is dropped
  S(/Fidelis/, 'Fidelis', 'Fidélis', 'Fidélis', 'Fidélem', 'Fidéle', { notBishop: true }),
  G(/Cletus/, 'Cletus and Marcellinus', 'Cleti et Marcellíni', 'Cleto et Marcellíno', { popes: true }),
  // a priest and Doctor, not a bishop
  S(/Canisius/, 'Peter', 'Petrus', 'Petri', 'Petrum', 'Petro', { notBishop: true }),
  S(/Ubaldus/, 'Ubaldus', 'Ubáldus', 'Ubáldi', 'Ubáldum', 'Ubáldo'),
  S(/Pudentiana/, 'Pudentiana', 'Pudentiána', 'Pudentiánæ', 'Pudentiánam', 'Pudentiána'),
  S(/Bede/, 'Bede', 'Beda', 'Bedæ', 'Bedam', 'Beda'),
  S(/John I\b/, 'John', 'Joánnes', 'Joánnis', 'Joánnem', 'Joánne'),
  S(/Eleutherius/, 'Eleutherius', 'Eleuthérius', 'Eleuthérii', 'Eleuthérium', 'Eleuthério'),
  S(/Petronilla/, 'Petronilla', 'Petronílla', 'Petroníllæ', 'Petroníllam', 'Petronílla'),
  S(/Boniface/, 'Boniface', 'Bonifátius', 'Bonifátii', 'Bonifátium', 'Bonifátio'),
  S(/Barbarigo/, 'Gregory', 'Gregórius', 'Gregórii', 'Gregórium', 'Gregório'),
  G(/Gervasius/, 'Gervasius and Protasius', 'Gervásii et Protásii', 'Gervásio et Protásio'),
  S(/Silverius/, 'Silverius', 'Silvérius', 'Silvérii', 'Silvérium', 'Silvério'),
  S(/Pius I\b/, 'Pius', 'Pius', 'Pii', 'Pium', 'Pio'),
  G(/Symphorosa/, 'Symphorosa and her seven sons', 'Symphorósæ et septem filiórum ejus', 'Symphorósa et septem fíliis ejus'),
  S(/Margaret/, 'Margaret', 'Margaríta', 'Margarítæ', 'Margarítam', 'Margaríta'),
  S(/Liborius/, 'Liborius', 'Libórius', 'Libórii', 'Libórium', 'Libório'),
  S(/Christina/, 'Christina', 'Christína', 'Christínæ', 'Christínam', 'Christína'),
  G(/Cyriacus/, 'Cyriacus, Largus and Smaragdus', 'Cyríaci, Largi et Smarágdi', 'Cyríaco, Largo et Smarágdo'),
  S(/Zephyrinus/, 'Zephyrinus', 'Zephyrínus', 'Zephyríni', 'Zephyrínum', 'Zephyríno'),
  S(/Sabina/, 'Sabina', 'Sabína', 'Sabínæ', 'Sabínam', 'Sabína'),
  S(/Tolentino/, 'Nicholas', 'Nicoláus', 'Nicolái', 'Nicoláum', 'Nicoláo'),
  S(/Felix I\b/, 'Felix', 'Felix', 'Felícis', 'Felícem', 'Felíce'),
  S(/Remigius/, 'Remigius', 'Remígius', 'Remígii', 'Remígium', 'Remígio'),
  G(/Placid/, 'Placid and his Companions', 'Plácidi et Sociórum ejus', 'Plácido et Sóciis ejus'),
  S(/Mark I\b/, 'Mark', 'Marcus', 'Marci', 'Marcum', 'Marco'),
  S(/Hilarion/, 'Hilarion', 'Hilárion', 'Hilariónis', 'Hilariónem', 'Hilarióne'),
  S(/Didacus/, 'Didacus', 'Dídacus', 'Dídaci', 'Dídacum', 'Dídaco'),
  S(/Pontian/, 'Pontian', 'Pontiánus', 'Pontiáni', 'Pontiánum', 'Pontiáno'),
  S(/Melchiades/, 'Melchiades', 'Melchíades', 'Melchíadis', 'Melchíadem', 'Melchíade'),
];

// A bare "N." (not "D.N." or the "Pope N." / "Bishop N." of the Canon and Good Friday, which the
// celebrant fills in himself).
const PH = /(?<![A-Za-z.])N\.(?!\s*[A-Z]\.)/;
const KEEP = /(Papa nostro|Pope|Antístite nostro|our Bishop) N\./;

const CASES = [
  ['acc', /^(Mártyrem|Summum|Pontíficem|Confessórem|Vírginem|Abbátem)$/],
  ['abl', /^(Mártyre|Pontífice|Confessóre|Vírgine|Abbáte)$/],
  ['gen', /^(Mártyris|Pontíficis|Confessóris|Vírginis|Abbátis)$/],
  ['nom', /^(Virgo|Martyr|Póntifex|Conféssor|Abbas)$/],
];

function latin(text, saint) {
  if (saint.popes) {
    text = text
      .replace(/per beátum N\. Summum Pontíficem/, `per beátos Mártyres tuos atque Summos Pontífices ${saint.la.acc.replace('Cleti et Marcellíni', 'Cletum et Marcellínum')}`)
      .replace(/quem totíus Ecclésiæ præstitísti esse pastórem/, 'quos totíus Ecclésiæ præstitísti esse pastóres');
  }
  if (saint.notBishop) {
    text = text.replace(/(N\. Mártyr\S*\s+tu[io])\s+atque\s+Pontífic(is|e)/g, '$1').replace(/N\. Pontíficis tui/, 'N. Confessóris tui').replace(/N\. Póntifex tuus/, 'N. Conféssor tuus');
  }
  // plural: "Mártyrum tuórum N. et N." (genitive), "Martýribus tuis N. et N." (ablative)
  text = text.replace(/(\S+)\s+N\. et N\./g, (all, before) => `${before} ${/^tuis$/.test(before) ? saint.la.abl : saint.la.gen}`);
  return text.replace(/(?<![A-Za-z.])N\.(\s+)(\S+)/g, (all, sp, next) => {
    const word = next.replace(/[,;:.]+$/, '');
    const c = CASES.find(([, re]) => re.test(word))?.[0] || 'gen';
    return `${saint.la[c]}${sp}${next}`;
  });
}

function english(text, saint) {
  const n = saint.en;
  if (saint.popes) {
    text = text
      .replace(/blessed N\. thy Sovereign Pontiff, whom thou didst constitute Shepherd/, `thy blessed Martyrs and Sovereign Pontiffs ${n}, whom thou didst constitute Shepherds`);
  }
  if (saint.notBishop) text = text.replace(/Martyr and Bishop/g, 'Martyr').replace(/thy Bishop and illustrious Doctor/g, 'thy Confessor and illustrious Doctor');
  if (saint.plural) {
    text = text
      .replace(/Your blessed Martyr and Bishop N\./g, `Your blessed Martyrs ${n}`)
      .replace(/blessed N\., Your Martyr(?: and Bishop)?\b/g, `Your blessed Martyrs ${n}`)
      .replace(/Martyrs,? N\. (?:and|et) N\./g, `Martyrs ${n}`)
      .replace(/, sustain us/, ' sustain us');
  }
  return text
    .replace(/blessed N\. Vírginis tuæ/, `blessed ${n} thy Virgin`)
    .replace(/witness N\. in whom/, `witness ${n}, in whom`)
    .replace(/thy blessed Martyr, N\. be/, `thy blessed Martyr ${n}, be`)
    .replace(new RegExp(PH.source, 'g'), n);
}

const heading = (text) => (text.match(/^\*(?:Commemorat(?:ion|io)\s+)?([^*\n]+)\*/) || [])[1] || '';

/** Fill in the names in one Mass's sections. Returns how many sections changed. */
export function fillNames(mass) {
  let n = 0;
  for (const s of mass.sections || []) {
    const all = (s.en || '') + '\n' + (s.la || '');
    if (!PH.test(all.replace(new RegExp(KEEP.source, 'g'), ''))) continue;
    const cands = /^Commemoratio/.test(s.id) ? [heading(s.en), heading(s.la), ...(mass.commemorations || [])] : [mass.title];
    const saint = cands.map((c) => SAINTS.find((x) => x.match.test(c))).find(Boolean);
    if (!saint) continue;
    s.en = english(s.en, saint);
    s.la = latin(s.la, saint);
    n++;
  }
  return n;
}

export const hasPlaceholder = (t) => PH.test(t.replace(new RegExp(KEEP.source, 'g'), ''));
