// Library (#/library): everything on the site in one place, with what each is for and how it connects.
import { esc } from './util.js';

const SECTIONS = [
  {
    title: 'Pray with Scripture',
    items: [
      { href: '#/today', name: 'Today’s Mass', sub: 'Both forms of the Roman Rite', text: 'The readings of the day, in the current calendar (USA) or the 1962 Missal, with a few voices on each.' },
      { href: '#/daily', name: 'My daily reading', sub: 'Choose what you read each day', text: 'The Gospel of the day, a psalm, a Father, the Imitation; pray with the Gospel and keep a journal.' },
      { href: '#/rosary', name: 'The Mysteries of the Rosary', sub: 'The Gospel behind the twenty mysteries', text: 'Each mystery with the Scripture that tells it, what the saints saw in it, and a place to ponder it.' },
      { href: '#/journey', name: 'Help with a struggle', sub: 'Pride, envy, anger, purity, worry…', text: 'A week with Scripture, the saints and the Imitation on one fault and the virtue that answers it, with one thing to try each day.' },
      { href: '#/imitation', name: 'The Imitation of Christ', sub: 'Thomas à Kempis', text: 'A chapter for each day, with the Gospel passages it echoes.' },
    ],
  },
  {
    title: 'Study Scripture',
    items: [
      { href: '#/bible', name: 'The Bible', sub: 'Douay-Rheims with the Latin Vulgate', text: 'Tap any verse for a few chosen voices on it, and everything else if you want it.' },
      { href: '#/path', name: 'Study paths', sub: 'Prayer, Jesus, the Mass, Our Lady…', text: 'A few passages in order on one subject, with the Church’s voices on each and where to go deeper.' },
      { href: '#/words', name: 'Words of Scripture', sub: 'The Hebrew, Greek and Latin behind the words', text: 'Words whose original carries more than a translation can, with what the Fathers and saints wrote about each.' },
      { href: '#/story', name: 'The Story of Salvation', sub: 'How the books connect', text: 'The history the Bible tells, and threads like the Lamb and the Ark traced from book to book.' },
      { href: '#/topics', name: 'Teachings', sub: 'The faith by subject', text: 'Each teaching with its key Scripture, the Catechism and what the saints wrote.' },
      { href: '#/authors', name: 'Writers', sub: 'Fathers, Doctors, Popes, saints', text: 'Every writer by era, region and religious order, and all each one wrote on Scripture.' },
    ],
  },
  {
    title: 'Preparing a homily',
    items: [
      { href: '#/workbench', name: 'Homily preparation', sub: 'For any day: Sunday, feast or weekday', text: 'How the day’s readings connect, short lines from the Fathers to quote, what the Church teaches on them, and your outline beside them, ready to print.' },
      { href: '#/brief', name: 'Print a brief', sub: 'One page for any day', text: 'The readings, saints and homilies for a day on a single page.' },
    ],
  },
  {
    title: 'Your own',
    items: [
      { href: '#/study', name: 'My Study', sub: 'Saved passages and notes', text: 'Highlights, notes and saved excerpts, kept on this device, with a backup to carry them to another.' },
      { href: '#/email', name: 'Daily email', sub: 'The day’s reading in your inbox', text: 'The Gospel, a commentary, the saint and whatever else you choose, on the days and at the time you choose. Plain enough to read at work.' },
      { href: '#/offline', name: 'Use offline & install', sub: 'On your phone’s home screen, without internet', text: 'Add Glossa to your home screen so it opens like an app, and save the Bible and the coming readings to use without a connection.' },
      { href: '#/settings', name: 'Settings', sub: 'How you use Glossa', text: 'Choose a mode (reader, priest, contemplative, study), then change what Today shows, how the commentary opens and which tabs you see.' },
    ],
  },
];

// The sources themselves: there when you want to read one through, out of the way otherwise
const SOURCES = [
  { href: '#/didache', name: 'The Didache', sub: 'The Teaching of the Twelve Apostles', text: 'The first Christians’ handbook on living, baptism, prayer and the Eucharist, short enough to read in one sitting.' },
  { href: '#/summa', name: 'Summa Theologica', sub: 'St. Thomas Aquinas', text: 'All 512 questions, every verse it cites linked.' },
  { href: '#/gueranger', name: 'The Liturgical Year', sub: 'Dom Prosper Guéranger', text: 'The traditional year explained day by day.' },
  { href: '#/trent', name: 'The Catechism of Trent', sub: 'The Roman Catechism, by Sunday', text: 'The Catechism for parish priests (1566), arranged for every Sunday and holyday.' },
  { href: '#/goffine', name: 'Devout Instructions', sub: 'Fr. Leonard Goffine', text: 'The Epistle and Gospel of every Sunday and feast of the 1962 Missal.' },
  { href: '#/authors?who=mystics', name: 'The mystics', sub: 'St. John of the Cross, St. Teresa, St. Francis de Sales…', text: 'Their own words wherever they quote Scripture.' },
  { href: '#/search?q=grace', name: 'Search', sub: 'The box at the top', text: 'A verse, a Catechism number, a writer or a word.' },
  { href: '#/about', name: 'Sources & notes', sub: 'Where everything comes from', text: 'Translations, editions and how the commentary is gathered.' },
];

const card = (i) => `<a class="lib-card" href="${i.href}"><span class="lib-name">${esc(i.name)}</span><span class="lib-sub">${esc(i.sub)}</span><span class="lib-text">${esc(i.text)}</span></a>`;

export function renderLibrary(view) {
  view.classList.add('wide');
  view.innerHTML = `
    <h1 class="page-title">Library</h1>
    <p class="lede">Glossa is for reading Scripture with the Church: to pray with it, to understand it, and to grow. Start with the Mass of the day or your daily reading; open any verse and a few voices from the saints will help you ponder it.</p>
    ${SECTIONS.map((s) => `<h2 class="subhead">${esc(s.title)}</h2><div class="lib-grid">${s.items.map(card).join('')}</div>`).join('')}
    <details class="lib-more"><summary>The books and writers themselves</summary>
      <p class="muted">Everything Glossa draws on, for when you want to read one through. You don’t need to come here: what they say on a passage comes to you when you open it.</p>
      <div class="lib-grid">${SOURCES.map(card).join('')}</div>
    </details>
    <p class="muted small lib-tour">New here? <a href="#" data-start-tour>Take the short tour</a>.</p>`;
}

/** Works and tools, for the search box's suggestions */
export const PLACES = [...SECTIONS.flatMap((s) => s.items), ...SOURCES].map((i) => ({ href: i.href, name: i.name, sub: i.sub }))
  .concat([
    { href: '#/summa', name: 'St. Thomas Aquinas, Summa', sub: 'Summa Theologica' },
    { href: '#/imitation', name: 'Thomas à Kempis', sub: 'The Imitation of Christ' },
    { href: '#/gueranger', name: 'Guéranger', sub: 'The Liturgical Year' },
    { href: '#/library', name: 'Library', sub: 'Everything on the site' },
    { href: '#/trent', name: 'Roman Catechism', sub: 'The Catechism of the Council of Trent' },
    { href: '#/workbench', name: 'Homily preparation', sub: 'Outline a homily for any day' },
    { href: '#/words', name: 'Greek and Hebrew words', sub: 'Words of Scripture' },
    { href: '#/rosary', name: 'Rosary', sub: 'The Mysteries of the Rosary' },
    { href: '#/story', name: 'Typology and salvation history', sub: 'The Story of Salvation' },
    { href: '#/didache', name: 'Teaching of the Twelve Apostles', sub: 'The Didache' },
  ]);
