import { liturgyRange } from './data.js';

export function renderAbout(view) {
  liturgyRange().then((r) => {
    const el = document.getElementById('about-range');
    const y = (d) => d?.slice(0, 4);
    if (el && r?.of && r?.ef) el.textContent = `${y(r.of.min)}–${y(r.of.max)} (current calendar) and ${y(r.ef.min)}–${y(r.ef.max)} (1962 Missal)`;
  }).catch(() => {});
  view.innerHTML = `<div class="prose">
    <div class="crumbs"><a href="#/library">Library</a> ›</div>
    <h1 class="page-title">About Glossa</h1>
    <p><strong>Glossa</strong> — Scripture with the Church. One place to read Scripture as the Church has read it: with the Fathers, Doctors, Popes and saints, the liturgy and the great Catholic commentators. The name comes from the <em>glossa</em>, the commentary the medieval Church wrote around the sacred text.</p>
    <p class="made-by">Made by <strong>Holden Cole</strong>.</p>
    <h2>What you can do</h2>
    <ul>
      <li><strong>Today’s Mass</strong>: the readings for the current calendar or the 1962 Missal, each with commentary and homilies; the Father’s homily read at Matins that day (1962); and the saints of the day with their own words and the Roman Martyrology.</li>
      <li><strong>Homily preparation</strong>, for any day: how the readings connect, short lines from the Fathers to quote, the Church’s teaching on them, and an outline to print.</li>
      <li><strong>My daily reading</strong> (Daily): compose your own daily page from the day’s Gospel and readings, a Father on the Gospel and more voices, the Matins homily, a chapter of the <em>Imitation of Christ</em>, the saint and the Martyrology, a psalm, a chapter of Proverbs, a teaching, the Catechism, Guéranger and Goffine, and a journal; choose and order them under Customize. “Pray with the Gospel” leads through <em>lectio divina</em> (read, ponder, pray, rest) and keeps your word and prayer in the day’s journal.</li>
      <li><strong>Go deeper</strong>: under today’s readings, what the Fathers, the Doctors, St. Thomas, the Popes, the mystics, the saints, the <em>Imitation of Christ</em> and Haydock say on today’s Gospel, each opening the commentary already filtered, with the teachings in it and the commentary on the other readings.</li>
      <li><strong>The Imitation of Christ</strong>: the whole book with the Latin, a chapter for each day, and the Scripture each chapter uses, found by matching the Latin with the Vulgate; each verse opens with what the Fathers say on it.</li>
      <li><strong>Print a brief</strong>: choose any day (either calendar) and tick the readings, the Catechism paragraphs, the commentary, the Matins homily, the saints and your saved excerpts you want; add a title and notes; print it on one page.</li>
      <li><strong>Bible</strong>: the Douay-Rheims, with the Latin Vulgate alongside if you like. Tap any verse for commentary, related passages and Haydock’s notes.</li>
      <li><strong>Teachings</strong>: 76 teachings arranged as the Catechism is (the Creed, the Sacraments, Life in Christ, Prayer), each with the key Scripture, the Catechism, the questions of St. Thomas’s <em>Summa</em>, related teachings, and what the Fathers, Doctors, Popes and saints wrote.</li>
      <li><strong>Summa Theologica</strong>: the whole <a href="#/summa">Summa</a> of St. Thomas Aquinas to read, and every verse it cites shown in that verse’s commentary.</li>
      <li><strong>Install &amp; offline</strong>: add Glossa to your home screen and it works like an app. Under <strong>Aa</strong>, “Save for offline” keeps the whole Bible and the next three months of readings on your device; any commentary you open is kept too.</li>
      <li><strong>Writers</strong>: every Father, Doctor, Pope, saint and commentator. Find one by name, or filter by who they were, when they lived and whether they wrote in the Latin West, the Greek East or the Oriental Churches. Each writer’s page has a short life (for saints), and everything of theirs in Bible order, filterable by book of the Bible and by work.</li>
      <li><strong>Search</strong>: a passage (<a href="#/passage/Romans%208:3-6">Romans 8:3-6</a>), a teaching, any word or theme (<a href="#/search?q=real%20presence">real presence</a>), or a Catechism paragraph (<a href="#/search?q=CCC%201030">CCC 1030</a>).</li>
      <li><strong>My Study</strong> (☆): save passages and excerpts, keep notes, copy with citations, print. <strong>Cite</strong> on any excerpt gives a footnote and a bibliography entry (Chicago style) for papers. Saved in your browser; export to keep a copy.</li>
    </ul>
    <h2>Notes</h2>
    <ul>
      <li>Commentary is shown from the Catholic tradition by default; writers outside it can be included with the checkbox in the commentary panel.</li>
      <li>“Read with care” marks orthodox writers some of whose opinions were later censured or are disputed (e.g. Origen, Tertullian). “Pseudonymous” marks writings once attributed to a famous Father but by an unknown author.</li>
      <li>The Douay-Rheims numbers the Psalms after the Latin Vulgate (Psalm 22 = Psalm 23 in modern Bibles). The site converts automatically; choose how Psalm numbers you type are read under <strong>Aa</strong>.</li>
      <li>Homilies are shown whole (unless very long); other long writings open on the sentences most relevant to the verse, and “Continue reading” shows everything. Excerpts that reach us through another writer are marked (“via the Catena Aurea”, “preserved by St. Irenaeus”).</li>
      <li>Papal teaching is given as a one-sentence summary of the paragraph citing the verse, written for Glossa, with its citation; follow the link to read the paragraph itself on vatican.va.</li>
      <li>Every commentary view has its own link — copy the address to share it; Back closes it.</li>
      <li>Readings cover <span id="about-range">several years ahead</span>; new years are added automatically each month, so at least three years ahead are always available. Where no published reading list exists yet, the current-calendar readings are worked out from the Lectionary itself (checked against published years: about 97% identical, the rest being optional alternatives).</li>
    </ul>
    <h2>Accuracy: the right verse, the right author</h2>
    <ul>
      <li><strong>Verse numbering.</strong> The Douay-Rheims follows the Vulgate, whose numbers differ from modern Bibles in the Psalms and several other books (Psalm 50:3 in the Douay is Psalm 51:1 today, because the Latin counts the title as verse 1). Every passage is stored once in modern numbering and converted verse by verse for display, using a full table of the differences, so a comment never slides onto the wrong verse when you switch.</li>
      <li><strong>Checked, not assumed.</strong> Each build compares the words every single-verse passage quotes with the verse it is filed under (123,000 passages). Where the Douay and modern numbers differ, every writer’s quotations match our numbering. St. Thomas’s “Ps. 22” is filed as Psalm 23, as it should be. About 0.3% quote the next or previous verse, usually because a commentator runs on, and none follow the wrong numbering system. The check is <code>scripts/audit-alignment.mjs</code>.</li>
      <li><strong>Authorship.</strong> Works long circulated under a Father’s name but written by someone else are kept under “Pseudo-” names and marked <em>Pseudonymous</em>: the spurious letters of Ignatius, Pseudo-Cyprian, Pseudo-Tertullian, the doubtful fragments of Hippolytus, the Pseudo-Oecumenian catena. Excerpts known only through another writer say so (“via the Catena Aurea”).</li>
      <li><strong>Only what cites the verse.</strong> A passage citing only a whole chapter is not filed under its verses, and writing on a whole section is listed apart, under “On the wider passage”. The sentence that cites your verse is highlighted, so you can see why each passage is there.</li>
    </ul>
    <h2>Sources</h2>
    <ul>
      <li>Douay-Rheims Bible (1899 American ed.) and Clementine Vulgate (1598): <a href="https://ebible.org/">ebible.org</a>, public domain</li>
      <li>Fathers and medieval commentary: <a href="https://github.com/HistoricalChristianFaith/commentaries-database">Historical Christian Faith commentaries database</a> (public-domain translations only; modern copyrighted translations in it are left out)</li>
      <li>Haydock’s Catholic Bible Commentary (1859), Challoner’s notes, saints’ quotations and profiles, Roman Martyrology, cross-references: <a href="https://github.com/faustogq/seventy-three">Seventy-Three</a> (texts public domain; profiles CC BY 4.0)</li>
      <li>Cross-references: <a href="https://www.openbible.info/labs/cross-references/">OpenBible.info</a> (CC BY 4.0)</li>
      <li>The mystics in their own words (St. John of the Cross, St. Teresa of Ávila, St. Francis de Sales (including the Introduction to the Devout Life), Walter Hilton, Bl. Henry Suso, Julian of Norwich, Brother Lawrence): public-domain translations from the <a href="https://ccel.org/">Christian Classics Ethereal Library</a>, indexed by the verses they cite</li>
      <li>Thomas à Kempis, <em>The Imitation of Christ</em>, tr. A. Croft and H. Bolton (1940), public domain, from <a href="https://ccel.org/ccel/kempis/imitation.html">CCEL</a>; Latin from <a href="https://www.thelatinlibrary.com/kempis.html">The Latin Library</a></li>
      <li>Dom Prosper Guéranger, <em>The Liturgical Year</em>, tr. L. Shepherd and the Benedictines of Stanbrook (1900–1912 eds.), public domain: <a href="https://archive.org/details/V01TheLiturgicalYear">Internet Archive</a> (15 vols.)</li>
      <li>Goffine’s <em>Devout Instructions on the Epistles and Gospels</em> (New York: Benziger, 1896), public domain: <a href="https://archive.org/details/goffinesdevoutin00goffuoft">Internet Archive</a>; Catechism references for each Sunday: <a href="https://www.vatican.va/roman_curia/congregations/ccdds/documents/rc_con_ccdds_doc_20140629_direttorio-omiletico_en.html">Homiletic Directory</a> (2014), Appendix I (paragraph numbers only)</li>
      <li>St. Thomas Aquinas, <em>Summa Theologica</em>, tr. Fathers of the English Dominican Province (1920): <a href="https://www.gutenberg.org/">Project Gutenberg</a>, public domain</li>
      <li>Matins homilies (Roman Breviary): <a href="https://github.com/DivinumOfficium/divinum-officium">Divinum Officium</a> (MIT)</li>
      <li>Papal documents: Scripture citations indexed from <a href="https://www.vatican.va/">vatican.va</a> (summaries written for Glossa, with links; the texts are © Libreria Editrice Vaticana)</li>
      <li>Current calendar: <a href="https://litcal.johnromanodorazio.com/">Liturgical Calendar API</a>; daily citations: <a href="https://github.com/cpbjr/catholic-readings-api">Catholic Readings API</a> (USCCB, 2026–27) and Seventy-Three (2028–30), then computed from those years and the <a href="https://github.com/jayarathina/Tamil-Catholic-Lectionary">Tamil Catholic Lectionary</a> (public domain), which also gives the Gospel acclamations</li>
      <li>1962 Missal: <a href="https://www.missalemeum.com/">Missalemeum</a> (from Divinum Officium)</li>
      <li>Catechism: paragraph links to <a href="https://www.vatican.va/archive/ENG0015/_INDEX.HTM">vatican.va</a></li>
      <li>Verse numbering: <a href="https://github.com/STEPBible/STEPBible-Data">STEPBible TVTMS</a> (CC BY 4.0)</li>
    </ul>
    <p>Copyright, privacy and how to report a mistake: <a href="#/legal">Copyright, privacy &amp; terms</a>.</p>
  </div>`;
}
