// Library (#/library): everything on the site in one place, with what each is for and how it connects.
import { esc } from './util.js';

const SECTIONS = [
  {
    title: 'Scripture',
    items: [
      { href: '#/bible', name: 'The Bible', sub: 'Douay-Rheims with the Latin Vulgate', text: 'Tap any verse for what the Fathers, Doctors, Popes and saints wrote on it.' },
      { href: '#/today', name: 'Today’s Mass', sub: 'Both forms of the Roman Rite', text: 'The readings of the day in the current calendar (USA) or the 1962 Missal, with commentary on each.' },
      { href: '#/story', name: 'The Story of Salvation', sub: 'How the books connect', text: 'The periods of the history the Bible tells, and threads like the Lamb, the Ark and the Bread from Heaven traced from book to book, with the Fathers making the links.' },
      { href: '#/rosary', name: 'The Mysteries of the Rosary', sub: 'The Gospel behind the twenty mysteries', text: 'Each mystery with the Scripture that tells and foreshadows it, what the Fathers, mystics and Popes saw in it, and a place to ponder it.' },
      { href: '#/words', name: 'Words of Scripture', sub: 'The Hebrew, Greek and Latin behind the words', text: 'Words whose original carries more than a translation can, each with what the Fathers and saints wrote about the word itself.' },
      { href: '#/sunday', name: 'Sunday preparation', sub: 'For homilists and study groups', text: 'Next Sunday’s readings with the best commentary, the Catechism paragraphs and the Matins homily.' },
    ],
  },
  {
    title: 'Books to read',
    items: [
      { href: '#/summa', name: 'Summa Theologica', sub: 'St. Thomas Aquinas', text: 'All 512 questions, every verse it cites linked, and its articles shown beside the verses they quote.' },
      { href: '#/imitation', name: 'The Imitation of Christ', sub: 'Thomas à Kempis', text: 'Latin and English, a chapter for each day, and the Scripture behind each chapter.' },
      { href: '#/gueranger', name: 'The Liturgical Year', sub: 'Dom Prosper Guéranger', text: 'The traditional year explained day by day, in fifteen volumes.' },
      { href: '#/trent', name: 'The Catechism of Trent', sub: 'The Roman Catechism, by Sunday', text: 'The Catechism for parish priests (1566), arranged for every Sunday and holyday with a text and an outline for the instruction.' },
      { href: '#/goffine', name: 'Devout Instructions', sub: 'Fr. Leonard Goffine', text: 'Instructions on the Epistle and Gospel of every Sunday and feast of the 1962 Missal.' },
      { href: '#/authors?who=mystics', name: 'The mystics', sub: 'St. John of the Cross, St. Teresa, St. Francis de Sales…', text: 'Their own words wherever they quote Scripture, including the Introduction to the Devout Life.' },
    ],
  },
  {
    title: 'Find your way',
    items: [
      { href: '#/topics', name: 'Teachings', sub: 'The faith by subject', text: 'Each teaching with its key Scripture, the Catechism, the Summa and what the saints wrote.' },
      { href: '#/authors', name: 'Writers', sub: 'Fathers, Doctors, Popes, saints', text: 'Every writer by era, region and religious order, with everything they wrote on Scripture.' },
      { href: '#/search?q=grace', name: 'Search', sub: 'Press / anywhere', text: 'A verse (“Romans 8:28”), a Catechism number (“CCC 1030”), a writer (“Augustine”) or a word (“grace”).' },
    ],
  },
  {
    title: 'Your own',
    items: [
      { href: '#/daily', name: 'My daily reading', sub: 'Choose what you read each day', text: 'Pick and order the readings, a Father, the Imitation, a psalm; keep a journal; pray with the Gospel.' },
      { href: '#/workbench', name: 'Homily workbench', sub: 'Build a homily outline', text: 'The Sunday’s readings and the best commentary beside your outline: headings, quotations with their citations, and your notes.' },
      { href: '#/brief', name: 'Print a brief', sub: 'One page for any day', text: 'Choose the readings, saints and homilies for a day and print them on a single page.' },
      { href: '#/study', name: 'My study', sub: 'Saved passages and notes', text: 'Highlights, notes and saved excerpts, kept on this device, with a backup to carry everything to another.' },
      { href: '#/about', name: 'Sources & notes', sub: 'Where everything comes from', text: 'Translations, editions and how the commentary is gathered.' },
    ],
  },
];

export function renderLibrary(view) {
  view.classList.add('wide');
  view.innerHTML = `
    <h1 class="page-title">Library</h1>
    <p class="lede">New here? <a href="#" data-start-tour>Take the short tour</a>, or <a href="#/mode">choose how you use Glossa</a> (reader, priest, seminarian, contemplative, Bible study). Everything here, in one place. All of it is connected through Scripture: open a verse and you will find every writer and book on this site that speaks of it.</p>
    ${SECTIONS.map((s) => `<h2 class="subhead">${esc(s.title)}</h2>
      <div class="lib-grid">${s.items.map((i) => `<a class="lib-card" href="${i.href}"><span class="lib-name">${esc(i.name)}</span><span class="lib-sub">${esc(i.sub)}</span><span class="lib-text">${esc(i.text)}</span></a>`).join('')}</div>`).join('')}
    <h2 class="subhead">How it all connects</h2>
    <div class="lib-how">
      <div><strong>From a verse</strong> <span class="muted">Tap a verse in the Bible or at Mass. The panel shows the Fathers, Doctors, Popes, St. Thomas, the mystics and the Imitation on it, with filters.</span></div>
      <div><strong>From a book</strong> <span class="muted">Each chapter of the Summa or the Imitation lists the verses it quotes; each opens that verse with its commentary.</span></div>
      <div><strong>From a writer</strong> <span class="muted">A writer’s page lists everything of theirs here, book by book of the Bible.</span></div>
    </div>`;
}

/** Works and tools, for the search box's suggestions */
export const PLACES = SECTIONS.flatMap((s) => s.items).map((i) => ({ href: i.href, name: i.name, sub: i.sub }))
  .concat([
    { href: '#/summa', name: 'St. Thomas Aquinas, Summa', sub: 'Summa Theologica' },
    { href: '#/imitation', name: 'Thomas à Kempis', sub: 'The Imitation of Christ' },
    { href: '#/gueranger', name: 'Guéranger', sub: 'The Liturgical Year' },
    { href: '#/library', name: 'Library', sub: 'Everything on the site' },
    { href: '#/trent', name: 'Roman Catechism', sub: 'The Catechism of the Council of Trent' },
    { href: '#/workbench', name: 'Homily workbench', sub: 'Outline a homily' },
    { href: '#/words', name: 'Greek and Hebrew words', sub: 'Words of Scripture' },
    { href: '#/rosary', name: 'Rosary', sub: 'The Mysteries of the Rosary' },
    { href: '#/story', name: 'Typology and salvation history', sub: 'The Story of Salvation' },
  ]);
