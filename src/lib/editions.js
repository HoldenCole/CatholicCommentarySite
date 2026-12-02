// The printed editions behind the translations, for citations. A work is matched only where its English text is
// known to come from a standard public-domain edition; anything else is cited from the database with a note that
// the edition has not been identified.
//   [author id, title pattern or null (all the writer's works), edition key, volume]

export const SERIES = {
  ANF: { title: 'The Ante-Nicene Fathers', eds: 'Alexander Roberts and James Donaldson', edsInv: 'Roberts, Alexander, and James Donaldson', place: 'Buffalo', pub: 'Christian Literature Publishing', years: { 1: 1885, 2: 1885, 3: 1885, 4: 1885, 5: 1886, 6: 1886, 7: 1886, 8: 1886 } },
  ANF9: { title: 'The Ante-Nicene Fathers', eds: 'Allan Menzies', edsInv: 'Menzies, Allan', place: 'New York', pub: 'Christian Literature Publishing', years: { 9: 1896 } },
  NPNF1: { title: 'A Select Library of the Nicene and Post-Nicene Fathers of the Christian Church, First Series', eds: 'Philip Schaff', edsInv: 'Schaff, Philip', place: 'Buffalo', pub: 'Christian Literature Publishing', years: { 1: 1886, 2: 1887, 3: 1887, 4: 1887, 5: 1887, 6: 1888, 7: 1888, 8: 1888, 9: 1889, 10: 1888, 11: 1889, 12: 1889, 13: 1889, 14: 1889 } },
  NPNF2: { title: 'A Select Library of the Nicene and Post-Nicene Fathers of the Christian Church, Second Series', eds: 'Philip Schaff and Henry Wace', edsInv: 'Schaff, Philip, and Henry Wace', place: 'New York', pub: 'Christian Literature Publishing', years: { 1: 1890, 2: 1890, 3: 1892, 4: 1892, 5: 1893, 6: 1893, 7: 1894, 8: 1895, 9: 1899, 10: 1896, 11: 1894, 12: 1895, 13: 1898, 14: 1900 } },
};

// Single works in their own editions
export const BOOKS = {
  cyrilJohn: { title: 'Commentary on the Gospel according to S. John', tr: 'P. E. Pusey and T. Randell', series: 'A Library of Fathers of the Holy Catholic Church 43, 48', place: 'Oxford', pub: 'James Parker', year: '1874–85' },
  cyrilLuke: { title: 'A Commentary upon the Gospel according to S. Luke', tr: 'R. Payne Smith', place: 'Oxford', pub: 'University Press', year: '1859' },
  gregoryMorals: { title: 'Morals on the Book of Job', tr: 'J. Bliss', series: 'A Library of Fathers of the Holy Catholic Church 18, 21, 23, 31', place: 'Oxford', pub: 'John Henry Parker', year: '1844–50' },
  eusebiusProof: { title: 'The Proof of the Gospel', tr: 'W. J. Ferrar', place: 'London', pub: 'SPCK', year: '1920' },
  catena: { title: 'Catena Aurea: Commentary on the Four Gospels, Collected out of the Works of the Fathers', tr: 'John Henry Newman, ed.', place: 'Oxford', pub: 'John Henry Parker', year: '1841–45' },
};

const T3 = /Apolog|Idolatry|Shows|Spectacul|Chaplet|Crown|Scapula|Against the Jews|Answer to the Jews|Prescription|Marcion|Hermogenes|Valentinians|On the Soul|Treatise on the Soul|Flesh of Christ|Resurrection of the Flesh|Praxeas|Scorpiace|Baptism|Repentance|On Prayer|Martyrs|Patience|Nations/i;
const T4 = /Pallium|Apparel of Women|Veiling|To His Wife|Exhortation to Chastity|Monogamy|Modesty|Fasting|Flight/i;

export const EDITIONS = [
  // Ante-Nicene Fathers
  ['clement-of-rome', /Corinthians|Epistle/i, 'ANF', 1], ['epistle-to-diognetus', null, 'ANF', 1], ['polycarp-of-smyrna', null, 'ANF', 1],
  ['ignatius-of-antioch', null, 'ANF', 1], ['pseudo-ignatius', null, 'ANF', 1], ['epistle-of-barnabas', null, 'ANF', 1], ['justin-martyr', /Apology|Dialogue|Trypho|Resurrection|Monarchy|Hortatory/i, 'ANF', 1],
  ['irenaeus', /Against Heresies|Heresies/i, 'ANF', 1], ['papias-of-hierapolis', null, 'ANF', 1],
  ['shepherd-of-hermas', null, 'ANF', 2], ['athenagoras-of-athens', null, 'ANF', 2], ['theophilus-of-antioch', null, 'ANF', 2], ['clement-of-alexandria', /Stromata|Instructor|Paedagog|Exhortation|Rich Man|Salvation of the Rich/i, 'ANF', 2],
  ['tertullian', T3, 'ANF', 3], ['tertullian', T4, 'ANF', 4], ['origen-of-alexandria', /Celsus|De Principiis|First Principles/i, 'ANF', 4], ['marcus-minucius-felix', null, 'ANF', 4], ['commodian', null, 'ANF', 4],
  ['hippolytus-of-rome', /Refutation|Heresies|Antichrist|Daniel|Noetus|Fragments/i, 'ANF', 5], ['cyprian', /Treatise|Epistle|Letter|Unity|Lapsed|Lord's Prayer|Mortality|Testimonies|Works and Alms|Jealousy|Dress of Virgins|Advantage of Patience|Demetrian/i, 'ANF', 5], ['novatian', null, 'ANF', 5],
  ['gregory-of-neocaesarea', null, 'ANF', 6], ['dionysius-of-alexandria', null, 'ANF', 6], ['julius-africanus', null, 'ANF', 6], ['methodius-of-olympus', null, 'ANF', 6], ['arnobius-of-sicca', null, 'ANF', 6], ['peter-of-alexandria', null, 'ANF', 6], ['archelaus-of-carrhae', null, 'ANF', 6], ['alexander-of-alexandria', null, 'ANF', 6],
  ['lucius-caecilius-firmianus-lactantius', null, 'ANF', 7], ['victorinus-of-pettau', null, 'ANF', 7], ['apostolic-constitutions', null, 'ANF', 7], ['pope-dionysius', null, 'ANF', 7],
  ['pseudo-clement', /Recognitions|Clementine|Homilies/i, 'ANF', 8],
  ['origen-of-alexandria', /Commentary on (the Gospel of )?(John|Matthew)/i, 'ANF9', 9],
  // Nicene and Post-Nicene Fathers, First Series: Augustine and Chrysostom
  ['augustine-of-hippo', /Confessions|^Letter|^Epistle/i, 'NPNF1', 1], ['augustine-of-hippo', /City of God|Christian Doctrine/i, 'NPNF1', 2],
  ['augustine-of-hippo', /On the Trinity|Holy Trinity|Enchiridion|On Faith and the Creed|Catechising|Good of Marriage|Holy Virginity|On Lying|Against Lying|Patience|Continence|Care to be Had for the Dead/i, 'NPNF1', 3],
  ['augustine-of-hippo', /Manich|Faustus|Donatist|Baptism, Against|Petilian/i, 'NPNF1', 4], ['augustine-of-hippo', /Pelagi|Grace|Free Will|Merits and Remission|Spirit and the Letter|Nature and Grace|Predestination|Perseverance|Rebuke and Grace|Original Sin|Marriage and Concupiscence/i, 'NPNF1', 5],
  ['augustine-of-hippo', /Sermon on the Mount|Harmony of the Gospels|Sermons? on (Selected Lessons of )?the New Testament/i, 'NPNF1', 6], ['augustine-of-hippo', /Tractates? on (the Gospel of )?John|Homil(y|ies) on (the First Epistle of )?(St\. )?John|Ten Homilies|Soliloquies/i, 'NPNF1', 7],
  ['augustine-of-hippo', /Exposition on (the Book of )?Psalm|Expositions on the Psalms|Enarrat/i, 'NPNF1', 8],
  ['john-chrysostom', /Priesthood|Statues|Ascetic|Lowliness of Mind|Letter to (a Young Widow|Theodore)|Olympias/i, 'NPNF1', 9], ['john-chrysostom', /Homil(y|ies) on (the Gospel of )?(St\. )?Matthew/i, 'NPNF1', 10],
  ['john-chrysostom', /Homil(y|ies) on (the )?Acts|Homil(y|ies) on (the Epistle to the )?Romans/i, 'NPNF1', 11], ['john-chrysostom', /Homil(y|ies) on (the (First|Second) Epistle to the )?(First |Second |1 |2 |I |II )?Corinthians/i, 'NPNF1', 12],
  ['john-chrysostom', /Homil(y|ies)|Commentary on (the Epistle to the )?(Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon)/i, 'NPNF1', 13, /(Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon)/i],
  ['john-chrysostom', /Homil(y|ies) on (the Gospel of )?(St\. )?John|Homil(y|ies) on (the Epistle to the )?Hebrews/i, 'NPNF1', 14],
  // Second Series
  ['eusebius-of-caesarea', /Church History|Ecclesiastical History|Life of Constantine|Oration/i, 'NPNF2', 1], ['socrates-scholasticus', null, 'NPNF2', 2],
  ['theodoret-of-cyrus', /Ecclesiastical History|Letter|Epistle|Dialogue|Eranistes/i, 'NPNF2', 3], ['tyrannius-rufinus', null, 'NPNF2', 3],
  ['athanasius-of-alexandria', /Incarnation|Against the (Heathen|Arians|Gentiles)|Discourse|Defence|Councils|Life of (St\. )?Antony|Letter|Festal|De Decretis|Synods/i, 'NPNF2', 4],
  ['gregory-of-nyssa', /Eunomius|Making of Man|Soul and the Resurrection|Great Catechism|Catechetical|Virginity|Letter|Not Three Gods|Holy Spirit/i, 'NPNF2', 5],
  ['jerome', /^Letter|^Epistle|Against (Jovinianus|Helvidius|Vigilantius|Rufinus|the Pelagians|the Luciferians)|Perpetual Virginity|Lives of Illustrious Men|Life of (Paulus|Hilarion|Malchus)|Prefaces/i, 'NPNF2', 6],
  ['cyril-of-jerusalem', /Catechetical|Lecture|Mystagog/i, 'NPNF2', 7], ['gregory-of-nazianzus', /Oration|Theological|Letter|Epistle/i, 'NPNF2', 7],
  ['basil-of-caesarea', /Holy Spirit|Hexaemeron|Letter|Epistle|Hexaëmeron/i, 'NPNF2', 8], ['hilary-of-poitiers', /Trinity|Synods/i, 'NPNF2', 9], ['john-damascene', /Exposition of the Orthodox Faith|Orthodox Faith/i, 'NPNF2', 9],
  ['ambrose-of-milan', /Duties of the Clergy|Holy Spirit|Christian Faith|On the Faith|Mysteries|Repentance|Virgins|Widows|Death of (Satyrus|Theodosius|Valentinian)|Letter|Epistle/i, 'NPNF2', 10],
  ['sulpicius-severus', null, 'NPNF2', 11], ['vincent-of-lerins', null, 'NPNF2', 11], ['john-cassian', /Institutes|Conferences|Incarnation/i, 'NPNF2', 11],
  ['leo-the-great', /Sermon|Letter|Epistle|Tome/i, 'NPNF2', 12], ['gregory-the-dialogist', /Pastoral (Rule|Care)|Book of Pastoral/i, 'NPNF2', 12], ['gregory-the-dialogist', /^Letter|^Epistle|Register/i, 'NPNF2', 13],
  ['ephrem-the-syrian', /Hymn|Nisibene|Homil/i, 'NPNF2', 13], ['aphrahat-the-persian-sage', /Demonstration/i, 'NPNF2', 13],
  // single works in their own editions
  ['cyril-of-alexandria', /Commentary on (the Gospel of )?(St\. )?John/i, 'book:cyrilJohn'], ['cyril-of-alexandria', /Commentary on (the Gospel of )?(St\. )?Luke/i, 'book:cyrilLuke'],
  ['gregory-the-dialogist', /Morals on (the Book of )?Job|Moralia/i, 'book:gregoryMorals'], ['eusebius-of-caesarea', /Proof of the Gospel|Demonstratio/i, 'book:eusebiusProof'],
];

/** The edition of a passage: { series, vol, year } or { book } or null */
export function editionOf(authorId, title) {
  for (const [a, re, key, vol, also] of EDITIONS) {
    if (a !== authorId) continue;
    if (re && !re.test(title || '')) continue;
    if (also && !also.test(title || '')) continue;
    if (key.startsWith('book:')) return { book: BOOKS[key.slice(5)] };
    const s = SERIES[key];
    return { series: s, vol, year: s.years[vol] };
  }
  return null;
}
