// Curation of the authors in the HistoricalChristianFaith commentary database.
//
// Every upstream folder is classified here so the site can show the Catholic
// tradition by default and let readers opt in to other voices.
//
//   tradition:
//     catholic    – Fathers, Doctors, Popes, saints and Catholic writers (shown by default)
//     eastern     – Eastern Orthodox / Oriental Orthodox / Church of the East writers after their
//                   communities separated from Rome (opt-in)
//     heterodox   – authors condemned or outside the Church (Arius, Pelagius, Gnostics…) (opt-in)
//     protestant  – Reformation and later Protestant writers (opt-in)
//     jewish      – Philo, Josephus (opt-in)
//     apocryphal  – non-canonical/pseudepigraphal writings (opt-in)
//     scripture   – a New Testament book quoting the Old Testament (shown as cross-references)
//
//   roles: doctor | pope | saint | blessed – used for filters and badges
//   caution: true – orthodox writers with some later-censured opinions (Origen, Tertullian…)
//
// This list is a best-effort first pass and should be reviewed. Anything not listed
// defaults to tradition "catholic" with no roles.

const list = (s) => s.split('|').map((x) => x.trim()).filter(Boolean);

export const DOCTORS = list(`Jerome|Thomas Aquinas|Augustine of Hippo|John Chrysostom|Bede|Bonaventure|Ambrose of Milan|
  Gregory the Dialogist|Cyril of Alexandria|Basil of Caesarea|Ephrem the Syrian|Hilary of Poitiers|Athanasius of Alexandria|
  Gregory of Nazianzus|Leo the Great|John Damascene|Isidore of Seville|Peter Chrysologus|Cyril of Jerusalem|
  Anselm of Canterbury|Bernard of Clairvaux|John of the Cross|Irenaeus`);

export const POPES = list(`Gregory the Dialogist|Leo the Great|Clement of Rome|Callistus I of Rome|Fabian of Rome|
  Pope Anterus|Pope Dionysius|Pope Pontian|Pope Urban I|Pope Zephyrinus`);

export const SAINTS = list(`Abba Poemen|Asterius of Amasea|Alexander of Alexandria|Alexander of Jerusalem|Amphilochius of Iconium|
  Anastasius of Sinai|Andrew of Crete|Anthony the Great|Benedict of Nursia|Braulio of Zaragoza|Caesarius of Arles|
  Chromatius of Aquileia|Cyprian|Diadochos of Photiki|Dionysius of Alexandria|Dionysius of Corinth|Dorotheos of Gaza|
  Epiphanius of Salamis|Eucherius of Lyon|Eusebius of Vercelli|Eustathius of Antioch|Fructuosus of Braga|
  Fulgentius of Ruspe|Gaudentius of Brescia|Gregory of Nyssa|Gregory of Neocaesarea|Gregory of Elvira|Hegesippus|
  Hilary of Arles|Hippolytus of Rome|Ignatius of Antioch|Ildefonsus of Toledo|Isidore of Pelusium|John Cassian|
  John of Karpathos|Julian of Toledo|Justin Martyr|Leander of Seville|Macarius of Egypt|Macrina the Younger|
  Marcus Eremita|Martin of Braga|Maximus of Turin|Maximus the Confessor|Melito of Sardis|Methodius of Olympus|
  Nicetas of Remesiana|Nilus of Sinai|Optatus of Milevis|Pachomius the Great|Pacian of Barcelona|Pamphilus of Caesarea|
  Papias of Hierapolis|Paschasius Radbertus|Patrick of Ireland|Paulinus of Nola|Peter of Alexandria|Phileas of Thmuis|
  Philastrius of Brescia|Polycarp of Smyrna|Possidius|Proclus of Constantinople|Prosper of Aquitaine|Quodvultdeus|
  Remigius of Rheims|Romanos the Melodist|Sophronius of Jerusalem|Syncletica of Alexandria|Theodorus of Tabennese|
  Theophilus of Antioch|Valerian of Cimiez|Venantius Fortunatus|Venerable Barsanuphius and John the Prophet|
  Victorinus of Pettau|Vincent of Lérins|Adamnán of Iona|Hesychius of Jerusalem|Symeon the New Theologian|
  Aphrahat the Persian Sage|Theodotus of Ancyra|Eusebius of Gaul|Germanus of Constantinople|Andrew of Caesarea|
  Theophilus of Alexandria|Lanfranc of Canterbury|Clement of Rome|Callistus I of Rome|Fabian of Rome|
  Pope Anterus|Pope Dionysius|Pope Pontian|Pope Urban I|Pope Zephyrinus|Gregory the Dialogist|Leo the Great`);

export const BLESSED = list(`Rabanus Maurus`);

export const TRADITION = {
  // Eastern Orthodox writers after the schism (Photios: schism-era patriarch, venerated only in the East)
  orthodox: list(`Theophylact of Ohrid|Gregory Palamas|Photios I of Constantinople`),
  // Oriental Orthodox (Miaphysite) and Church of the East writers
  oriental: list(`Severus of Antioch|Philoxenus of Mabbug|Dionysius bar Salibi|Jacob of Edessa|Nerses of Lambron|Ishodad of Merv|
    John of Dalyatha|Sahdona the Syrian|Abraham of Nathpar|John the Solitary|Shenoute the Archimandrite|Besa The Copt|
    Timothy I of Baghdad|Abu al-Khayr ibn al-Tayyib|Abu al-Majdalus`),
  heterodox: list(`Arius|Pelagius|Julian of Eclanum|Valentinus|Heracleon|Theodore of Mopsuestia|Novatian|Tatian the Assyrian|
    Apollinaris of Laodicea|Ticonius|Lucifer of Cagliari|Pseudo-Clement|Asterius of Cappadocia|Acacius of Caesarea|Theodore of Heraclea`),
  protestant: list(`Ulrich Zwingli|Martin Luther|John Calvin|John Wesley|JB Lightfoot|CS Lewis|Douglas Wilson`),
  jewish: list(`Philo of Alexandria|Josephus`),
  apocryphal: list(`Book of Enoch|Book of Jubilees|Book of Biblical Antiquities|Odes of Solomon|Gospel of the Hebrews|
    Acts of Peter|Acts of Peter and Paul|Sibylline Oracles|Testaments of the Twelve Patriarchs|The Passing of Mary|
    Protoevangelium of James`),
};

export const CAUTION = list(`Origen of Alexandria|Tertullian|Eusebius of Caesarea|Evagrius Ponticus|Didymus the Blind|
  Diodorus of Tarsus|Theodoret of Cyrus|Peter Olivi|Erasmus of Rotterdam|Pseudo-Origen|Faustus of Riez|Gennadius of Massilia|
  Arnobius the Younger|Tyrannius Rufinus|Potamius of Lisbon|Cosmas Indicopleustes|Faustinus of Lyon|Apostolic Constitutions`);

/** Display-name overrides for folder names that are unfamiliar to Catholic readers. */
export const DISPLAY_NAMES = {
  'Gregory the Dialogist': 'Gregory the Great',
  'Gregory of Neocaesarea': 'Gregory Thaumaturgus',
  'Marcus Eremita': 'Mark the Ascetic',
  'Lucius Caecilius Firmianus Lactantius': 'Lactantius',
  'Thomas Aquinas': 'Thomas Aquinas',
  'Venerable Barsanuphius and John the Prophet': 'Barsanuphius and John',
  'Pope Anterus': 'Anterus',
  'Pope Dionysius': 'Dionysius',
  'Pope Pontian': 'Pontian',
  'Pope Urban I': 'Urban I',
  'Pope Zephyrinus': 'Zephyrinus',
  'Callistus I of Rome': 'Callistus I',
  'Fabian of Rome': 'Fabian',
};

// small words in the upstream folder names lower-cased: "Polycrates Of Ephesus" -> "Polycrates of Ephesus"
export const nameCase = (n) => n.replace(/(?<=\S )(Of|The|And|In|On|To|For|A|An|De|Da|Di|Del|Von|Van|Le|La)\b(?= )/g, (w) => w.toLowerCase());

export function classifyAuthor(folder, meta) {
  const roles = [];
  if (DOCTORS.includes(folder)) roles.push('doctor');
  if (POPES.includes(folder)) roles.push('pope');
  if (SAINTS.includes(folder) || DOCTORS.includes(folder)) roles.push('saint');
  if (BLESSED.includes(folder)) roles.push('blessed');
  let tradition = 'catholic';
  if (meta.father_category === 'Canonical Scriptures' || folder === 'Codex Veronensis') tradition = 'scripture';
  for (const [t, names] of Object.entries(TRADITION)) if (names.includes(folder)) tradition = t;
  const base = DISPLAY_NAMES[folder] || nameCase(folder);
  let display = base;
  if (tradition === 'catholic') {
    if (roles.includes('pope')) display = `Pope ${roles.includes('saint') ? 'St. ' : ''}${base}`;
    else if (roles.includes('saint')) display = `St. ${base}`;
    else if (roles.includes('blessed')) display = `Bl. ${base}`;
  }
  return {
    name: display,
    folder,
    year: meta.default_year ?? null,
    era: meta.father_category ?? null,
    wiki: meta.wiki ?? null,
    tradition,
    roles,
    caution: CAUTION.includes(folder) || undefined,
  };
}

/** Writers not in the commentaries database whose homilies come from the Roman Breviary. */
export const EXTRA_AUTHORS = [
  { id: 'robert-bellarmine', name: 'St. Robert Bellarmine', year: 1621, roles: ['doctor', 'saint'], wiki: 'https://en.wikipedia.org/wiki/Robert_Bellarmine' },
  { id: 'francis-de-sales', name: 'St. Francis de Sales', year: 1622, roles: ['doctor', 'saint'], wiki: 'https://en.wikipedia.org/wiki/Francis_de_Sales' },
  { id: 'peter-canisius', name: 'St. Peter Canisius', year: 1597, roles: ['doctor', 'saint'], wiki: 'https://en.wikipedia.org/wiki/Peter_Canisius' },
  { id: 'albert-the-great', name: 'St. Albert the Great', year: 1280, roles: ['doctor', 'saint'], wiki: 'https://en.wikipedia.org/wiki/Albertus_Magnus' },
  { id: 'germanus-of-constantinople', name: 'St. Germanus of Constantinople', year: 733, roles: ['saint'], wiki: 'https://en.wikipedia.org/wiki/Germanus_I_of_Constantinople' },
  // the mystics (scripts/import-mystics.mjs)
  { id: 'teresa-of-avila', name: 'St. Teresa of Ávila', year: 1582, roles: ['doctor', 'saint'], wiki: 'https://en.wikipedia.org/wiki/Teresa_of_%C3%81vila' },
  { id: 'catherine-of-siena', name: 'St. Catherine of Siena', year: 1380, roles: ['doctor', 'saint'], wiki: 'https://en.wikipedia.org/wiki/Catherine_of_Siena' },
  { id: 'henry-suso', name: 'Bl. Henry Suso', year: 1366, roles: ['blessed'], wiki: 'https://en.wikipedia.org/wiki/Henry_Suso' },
  { id: 'john-ruysbroeck', name: 'Bl. John Ruysbroeck', year: 1381, roles: ['blessed'], wiki: 'https://en.wikipedia.org/wiki/John_of_Ruusbroec' },
  { id: 'julian-of-norwich', name: 'Julian of Norwich', year: 1416, roles: [], wiki: 'https://en.wikipedia.org/wiki/Julian_of_Norwich' },
  { id: 'walter-hilton', name: 'Walter Hilton', year: 1396, roles: [], wiki: 'https://en.wikipedia.org/wiki/Walter_Hilton' },
  { id: 'thomas-a-kempis', name: 'Thomas à Kempis', year: 1471, roles: [], wiki: 'https://en.wikipedia.org/wiki/Thomas_%C3%A0_Kempis' },
  { id: 'brother-lawrence', name: 'Brother Lawrence of the Resurrection', year: 1691, roles: [], wiki: 'https://en.wikipedia.org/wiki/Brother_Lawrence' },
].map((a) => ({ folder: a.name.replace(/^St\. /, ''), era: null, tradition: 'catholic', ...a }));

/** Commentators from the Seventy-Three dataset (Douay-Rheims notes). */
export const DR_COMMENTATORS = [
  { id: 'haydock', name: 'Fr. George Leo Haydock', folder: 'George Leo Haydock', year: 1859, roles: [], tradition: 'catholic', era: 'Reformation & Modern', wiki: 'https://en.wikipedia.org/wiki/George_Leo_Haydock' },
  { id: 'goffine', name: 'Fr. Leonard Goffine', folder: 'Leonard Goffine', year: 1719, roles: [], tradition: 'catholic', era: 'Reformation & Modern', wiki: 'https://en.wikipedia.org/wiki/Leonard_Goffine' },
  { id: 'challoner', name: 'Bp. Richard Challoner', folder: 'Richard Challoner', year: 1781, roles: [], tradition: 'catholic', era: 'Reformation & Modern', wiki: 'https://en.wikipedia.org/wiki/Richard_Challoner' },
];

/**
 * Reviewed corrections (first full review). Each entry: field overrides + the reason.
 * Applied after the lists above, so these win.
 */
// Writers still under copyright: never imported, whatever the upstream collection holds (links to their books
// belong in the reading lists, not their text here)
// Popes whose pontificate did not end with their death, or has not ended
export const PONTIFICATE = { 'pope-benedict-xvi': { until: 2013 }, 'pope-leo-xiv': { reigning: true } };

export const COPYRIGHTED = list(`CS Lewis|JRR Tolkien|Douglas Wilson`);

// ---------------------------------------------------------------- modern translations
// The commentaries database also holds excerpts it includes under fair use: modern translations of the
// Fathers. The site publishes public-domain texts only, so these are left out at import:
//  • passages cited in the style of the Ancient Christian Commentary on Scripture (IVP, 1998–2010), whose
//    references are set in capitals ("HOMILIES ON GENESIS 12.5", "SERMON 207.2"); the ACCS quotes modern
//    translations (Fathers of the Church, Cistercian, Paulist…) and adapts the older ones;
//  • passages whose source is a modern edition: Google Books (Fathers of the Church volumes, Ward's Desert
//    Fathers…), personal translation sites, journals, and Wikipedia (CC BY-SA, not public domain).
const MODERN_HOSTS = /(^|\.)(books\.google\.[a-z.]+|google\.com|sites\.google\.com|catholiclibrary\.org|wikipedia\.org|muse\.jhu\.edu|dec25th\.info|holytrinitymission\.org|classicalchristianity\.com|bible-researcher\.com)$/;
export function isAccsTitle(title) {
  const words = (title || '').replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
  return words.length > 0 && words.filter((w) => w === w.toUpperCase()).length / words.length >= 0.8;
}
// Translations still under US copyright that upstream gives without a modern host: Mingana's Theodore of
// Mopsuestia (Woodbrooke Studies VI, 1933; Mingana d. 1937, so restored in the US until the end of 2028)
const IN_COPYRIGHT_TITLES = /^Commentary on the Lord's Prayer, Baptism and the Eucharist\b/i;
export function isModernTranslation(title, url) {
  if (isAccsTitle(title) || IN_COPYRIGHT_TITLES.test(title || '')) return true;
  let host = '';
  try { host = new URL(url).hostname; } catch { return false; }
  return MODERN_HOSTS.test(host);
}

/** Entries upstream files under the wrong writer: the id they belong to, given the book they comment on */
export function reassign(e, book) {
  const t = e.t || '', q = e.q || '';
  if (e.a === 'oecumenius' && book !== 'REV') return 'pseudo-oecumenius';
  if (e.a === 'pseudo-barnabas') return 'epistle-of-barnabas';
  if (e.a === 'ambrose-of-milan' && /^\(?\s*Ambrosiaster\b/.test(q)) return 'pseudo-ambrose';
  if (e.a === 'ambrose-of-milan' && /Aurora Lucis/i.test(t)) return 'ambrosian-hymn-writer';
  if (e.a === 'augustine-of-hippo' && /^\([^)]{0,60}V\. et N\. Test/.test(q)) return 'pseudo-augustine';
  if (e.a === 'augustine-of-hippo' && /Questions on the Old Testament/i.test(t)) return 'pseudo-augustine';
  if (e.a === 'augustine-of-hippo' && /^(On )?The Christian Life\b/i.test(t)) return 'fastidius';
  if (e.a === 'john-chrysostom' && /^\(\s*Vict\. Ant/.test(q)) return 'pseudo-chrysostom';
  return null;
}

export const OVERRIDES = {
  // ---- identity / naming
  'Remigius of Rheims': { name: 'Remigius of Auxerre', year: 908, roles: [], wiki: 'https://en.wikipedia.org/wiki/Remigius_of_Auxerre',
    why: 'All excerpts come through the Catena Aurea, whose "Remigius" is the 9th-c. commentator Remigius of Auxerre, not St. Remigius of Rheims.' },
  'Eusebius of Gaul': { name: 'Eusebius Gallicanus (sermon collection)', roles: [], kind: 'compilation', why: 'An anonymous 5th-c. Gallic sermon collection, not a saint.' },
  'Faustinus of Lyon': { name: 'Faustinus the Luciferian', year: 380, roles: [], note: 'A Luciferian schismatic.', why: '"On the Trinity" is by Faustinus the Luciferian presbyter, a schismatic, not the bishop of Lyon.' },
  'Bonaventure': { year: 1274, why: 'St. Bonaventure died in 1274.' },
  'Macarius Magnes': { year: 400, era: 'Eastern & Byzantine Theology', wiki: 'https://en.wikipedia.org/wiki/Macarius_Magnes',
    why: 'A Greek bishop (Magnesia, c. 400), author of the Apocriticus against a pagan critic; upstream gives no date or era.' },
  'Asterius of Amasea': { year: 410, why: 'Bishop of Amasea, died about 410.' },
  'Patrick': { year: 461, era: 'Western & Medieval Theology', why: 'St. Patrick, Apostle of Ireland, died about 461; his Confession and Letter are cited only through the saints\' quotations.' },
  'Maximus of Turin': { year: 420, why: 'Died between 408 and 423.' },
  'Pseudo-Oecumenius': { name: 'Pseudo-Oecumenius (Greek catena)', year: 990, why: 'The 10th-century Greek catena on Acts and the Epistles once credited to Oecumenius, whose own work is the commentary on the Apocalypse.' },
  'Ancient Greek Expositor': { name: 'Anonymous Greek expositor (in the Catena Aurea)', year: null, kind: 'compilation', why: 'Anonymous Greek source cited by St. Thomas.' },
  'Oresiesis-Heru-sa Ast': { name: 'St. Horsiesios', roles: ['saint'], why: 'Abbot Horsiesios (Orsisius), successor of St. Pachomius, venerated as a saint.' },
  'Desert Fathers': { name: 'Sayings of the Desert Fathers', kind: 'compilation' },
  'Glossa Ordinaria': { kind: 'compilation', year: 1100, why: 'Compiled in the 12th century (school of Laon).' },
  'George Leo Haydock': { year: 1849, why: 'Fr. Haydock died in 1849; his commentary was reissued in 1859.' },

  // ---- saints & blesseds missing / wrong
  'Abercius': { name: 'St. Abercius', roles: ['saint'] },
  'Theonas of Alexandria': { name: 'St. Theonas of Alexandria', roles: ['saint'] },
  'Ammonas of Egypt': { name: 'St. Ammonas', roles: ['saint'] },
  'Gaudentius of Rimini': { name: 'St. Gaudentius of Rimini', roles: ['saint'], why: 'Bishop and martyr (d. 360).' },
  'Cosmas of Maiuma': { name: 'St. Cosmas of Maiuma', roles: ['saint'], why: 'St. Cosmas the Hymnographer.' },
  'Theophanes of Nicaea': { name: 'St. Theophanes Graptos', roles: ['saint'], why: 'Iconophile confessor, Metropolitan of Nicaea (d. 845).' },
  'Jacob of Serugh': { name: 'St. Jacob of Serugh', tradition: 'catholic', roles: ['saint'], why: 'Venerated as a saint in the Maronite and Syriac Catholic Churches.' },
  'Isaac of Nineveh': { name: 'St. Isaac of Nineveh', tradition: 'catholic', roles: ['saint'], why: 'Venerated as a saint in the Chaldean and Syro-Malabar Catholic Churches.' },
  'Agapius of Hierapolis': { tradition: 'catholic', why: 'A Melkite (Chalcedonian) bishop of the 10th century, before the schism.' },
  'Lanfranc of Canterbury': { name: 'Bl. Lanfranc of Canterbury', roles: ['blessed'], why: 'Venerated as Blessed; never canonized.' },
  'Pope Dionysius': {},

  // ---- caution notes (shown when hovering "Read with care")
  'Origen of Alexandria': { note: 'Some of his speculations were condemned at the Second Council of Constantinople (553).' },
  'Tertullian': { note: 'Joined the Montanist sect late in life.' },
  'Eusebius of Caesarea': { note: 'Sympathised with Arius at the time of Nicaea.' },
  'Evagrius Ponticus': { note: 'Origenist teachings condemned in 553.' },
  'Didymus the Blind': { note: 'Origenist teachings condemned in 553.' },
  'Diodorus of Tarsus': { note: 'Later condemned as a forerunner of Nestorianism.' },
  'Theodoret of Cyrus': { note: 'Some writings against St. Cyril were condemned in 553.' },
  'Faustus of Riez': { note: 'Semi-Pelagian teaching on grace, rejected at Orange (529).' },
  'Gennadius of Massilia': { note: 'Semi-Pelagian sympathies.' },
  'Arnobius the Younger': { note: 'Semi-Pelagian sympathies.' },
  'Tyrannius Rufinus': { note: 'Defended Origen in the Origenist controversy.' },
  'Potamius of Lisbon': { note: 'Signed the Arian creed of Sirmium (357).' },
  'Cosmas Indicopleustes': { note: 'Close to the Nestorian (Church of the East) school.' },
  'Apostolic Constitutions': { note: 'Contains Arian-leaning interpolations.' },
  'Peter Olivi': { note: 'Some of his teachings were censured.' },
  'Erasmus of Rotterdam': { note: 'Several of his works were placed on the Index.' },
  'Pseudo-Origen': { note: 'Pseudonymous; doctrine uncertain.' },
};

// Documents, councils and liturgies are not persons
const KINDS_BY_FOLDER = {
  council: list(`Council of Ancyra of 314|Council of Neocaesarea of 315|Council of Nicaea of 325|Council of Constantinople of 381|
    Council of Carthage of 411|Council of Carthage of 419|Council of Ephesus|Second Council of Constantinople|Lateran Council of 649`),
  liturgy: list(`Liturgy of Addai and Mari|The Liturgy Of The Blessed Apostles|Liturgy of Saint Mark|Liturgy of Saint James|Ambrosian Hymn Writer`),
  document: list(`Didache|Epistle of Barnabas|Epistle to Diognetus|Shepherd of Hermas|Muratorian fragment|Martyrdom Of Polycarp|
    Martyrdom of Colluthus|The Passion of Saints Perpetua and Felicity|Didascalia Apostolorum|Apostolic Constitutions|Book of Steps|
    Codex Veronensis|Adamantius`),
};

// Scripture "authors" (a New Testament book quoting the Old Testament)
const SCRIPTURE_NAMES = {
  Matthew: 'St. Matthew', Mark: 'St. Mark', Luke: 'St. Luke', John: 'St. John', Acts: 'Acts of the Apostles',
  Romans: 'St. Paul, Romans', '1 Corinthians': 'St. Paul, 1 Corinthians', '2 Corinthians': 'St. Paul, 2 Corinthians',
  Galatians: 'St. Paul, Galatians', Ephesians: 'St. Paul, Ephesians', Philippians: 'St. Paul, Philippians',
  '1 Timothy': 'St. Paul, 1 Timothy', Hebrews: 'Hebrews', James: 'St. James', '1 Peter': 'St. Peter, 1 Peter',
  '2 Peter': 'St. Peter, 2 Peter', Jude: 'St. Jude', Revelation: 'St. John, Apocalypse',
};

/** Apply kinds, names and reviewed overrides to a classified author. */
export function refineAuthor(a) {
  const folder = a.folder;
  let kind = 'person';
  for (const [k, names] of Object.entries(KINDS_BY_FOLDER)) if (names.includes(folder)) kind = k;
  if (/^Pseudo-/.test(folder)) kind = 'pseudonymous';
  if (TRADITION.apocryphal.includes(folder)) kind = 'document';
  if (a.tradition === 'scripture') { kind = 'scripture'; a.name = SCRIPTURE_NAMES[folder] || a.name; }
  const o = OVERRIDES[folder] || {};
  const out = { ...a, kind: o.kind || kind };
  for (const key of ['name', 'year', 'roles', 'tradition', 'wiki', 'era']) if (key in o) out[key] = o[key];
  if (o.note) { out.caution = true; out.note = o.note; }
  if (CAUTION.includes(folder) && !out.note) out.caution = true;
  if (out.year === 9999) out.year = null;
  return out;
}

// ---------------------------------------------------------------- East & West
// The Church a writer belongs to, for the Writers filter: 'west' (Latin Church), 'greek' (Greek East),
// 'syriac' (Syriac and other Oriental Churches). By the upstream era where it is clear; the early Fathers,
// councils, liturgies and pseudonymous works by place (Rome, Gaul and Africa are the West).
const WEST = list(`Clement of Rome|Muratorian fragment|Caius Presbyter of Rome|Irenaeus|Pope Zephyrinus|Tertullian|Callistus I of Rome|
  Pope Urban I|Pope Pontian|Hippolytus of Rome|Pope Anterus|Commodian|Marcus Minucius Felix|Fabian of Rome|Faustinus of Lyon|Novatian|
  Cyprian|Pope Dionysius|Victorinus of Pettau|Lucius Caecilius Firmianus Lactantius|Arnobius of Sicca|Council of Carthage of 411|Council of Carthage of 419|
  Lateran Council of 649|Ambrosian Hymn Writer|Pseudo-Cyprian|Pseudo-Ambrose|Pseudo-Augustine|Pseudo-Jerome|Pseudo-Tertullian|
  Pseudo-Clement|Pseudo-Hegesippus|Germanus of Auxerre|Shepherd of Hermas`);
const SYRIAC = list(`Book of Steps|Didascalia Apostolorum|Liturgy of Addai and Mari|The Liturgy Of The Blessed Apostles|Pseudo-Ephrem|Archelaus of Carrhae`);
const ERA_REGION = {
  'Western & Medieval Theology': 'west', 'Eastern & Byzantine Theology': 'greek', 'Syriac & Oriental Theology': 'syriac',
  Popes: 'west', 'Reformation & Modern': 'west',
};
export function regionOf(a) {
  if (a.tradition === 'scripture' || a.tradition === 'jewish' || a.tradition === 'apocryphal') return null;
  if (WEST.includes(a.folder)) return 'west';
  if (SYRIAC.includes(a.folder)) return 'syriac';
  if (a.tradition === 'oriental') return 'syriac';
  if (ERA_REGION[a.era]) return ERA_REGION[a.era];
  if (/Constantinople|Alexandria|Antioch|Jerusalem|Ephesus|Byzant/.test(a.folder || a.name)) return 'greek';
  if (['Early Fathers (Pre-Nicaea)', 'Apocrypha, Pseudepigrapha & Early Documents', 'Councils & Canons', 'Liturgies & Hymns', 'Pseudonymous Works'].includes(a.era)) return 'greek';
  return 'west'; // later saints and commentators added from the Western calendar
}

// ---------------------------------------------------------------- religious orders
// The order (or congregation) a writer belonged to, for the Writers filter and badges. `founder` marks a founder.
// Only where membership is clear; Gregory the Great and Bede are counted with the Benedictines by long tradition.
export const ORDERS = {
  Benedictine: list(`Benedict of Nursia*|Gregory the Dialogist|Bede|Boniface|Walafrid Strabo|Haymo of Halberstadt|Rabanus Maurus|
    Haimo of Auxerre|Paschasius Radbertus|Remigius of Rheims|Thietland of Einsiedeln|Robert of Tombelaine|Lanfranc of Canterbury|
    Anselm of Canterbury|Berengaudus`),
  Cistercian: list(`Bernard of Clairvaux|Aelred of Rievaulx`),
  Premonstratensian: list(`Leonard Goffine`),
  Augustinian: list(`Augustine of Hippo*|Richard of Saint Victor|Bl. John Ruysbroeck|Walter Hilton|Thomas à Kempis|Pope Leo XIV`),
  Dominican: list(`Thomas Aquinas|Albert the Great|Hugh of Saint-Cher|Nicholas of Gorran|Vincent Ferrer|Catherine of Siena|Bl. Henry Suso`),
  Franciscan: list(`Francis of Assisi*|Clare of Assisi*|Anthony of Padua|Bonaventure|Peter Olivi|Nicholas of Lyra|Bernardine of Siena`),
  Carmelite: list(`John of the Cross*|Teresa of Ávila*|Thérèse of Lisieux|Brother Lawrence of the Resurrection`),
  Jesuit: list(`Francis Xavier|Edmund Campion|Aloysius Gonzaga|Robert Southwell|Peter Canisius|Robert Bellarmine|John de Brébeuf|Pope Francis`),
  Bridgettine: list(`Bridget of Sweden*`),
  Theatine: list(`Cajetan*`),
  Camillian: list(`Camillus de Lellis*`),
  Visitation: list(`Francis de Sales*|Jane Frances de Chantal*`),
  Vincentian: list(`Vincent de Paul*`),
  Montfortian: list(`Louis de Montfort*`),
  'De La Salle Brothers': list(`John Baptist de la Salle*`),
  Passionist: list(`Paul of the Cross*`),
  Redemptorist: list(`Alphonsus Liguori*`),
  'Sisters of Charity': list(`Elizabeth Ann Seton*`),
  Marist: list(`Peter Chanel`),
  'Paris Foreign Missions': list(`Théophane Vénard`),
  'Sacred Hearts': list(`Damien of Molokai`),
  Oratorian: list(`John Henry Newman`),
  'Missionary Sisters of the Sacred Heart': list(`Frances Xavier Cabrini*`),
};
/** { order, founder } for a writer (by upstream folder name), or null */
export function orderOf(folder) {
  for (const [order, names] of Object.entries(ORDERS)) {
    for (const n of names) if (n.replace(/\*$/, '') === folder) return { order, founder: n.endsWith('*') };
  }
  return null;
}

// The mystics and masters of the spiritual life, for the "Mystics" filter (by upstream folder name)
export const MYSTICS = list(`Thomas à Kempis|John of the Cross|Teresa of Ávila|Catherine of Siena|Bl. Henry Suso|Bl. John Ruysbroeck|Julian of Norwich|
  Walter Hilton|Brother Lawrence of the Resurrection|Francis de Sales|Bernard of Clairvaux|Richard of Saint Victor|Thérèse of Lisieux|
  Bonaventure|Isaac of Nineveh|John of Dalyatha|Symeon the New Theologian|Gregory Palamas|Diadochos of Photiki|Bridget of Sweden|
  Aelred of Rievaulx|Pseudo-Dionysius the Areopagite|Pseudo-Macarius|John Climacus|Maximus the Confessor`);
