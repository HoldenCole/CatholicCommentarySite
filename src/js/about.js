export function renderAbout(view) {
  view.innerHTML = `<div class="prose">
    <h1 class="page-title">About this preview</h1>
    <p>This is an early preview of a single place to read Scripture with what the Church Fathers, Doctors, Popes and saints said about it.</p>
    <h2>What works now</h2>
    <ul>
      <li><strong>Today’s Mass</strong>: the readings for the current (post-Vatican II) calendar or the 1962 Missal, with commentary and homilies for each reading.</li>
      <li><strong>Bible</strong>: the Douay-Rheims. Tap any verse to see commentary on it; shift-click to select a range.</li>
      <li><strong>Passage search</strong>: type a reference such as <a href="#/passage/Romans%208:3-6">Romans 8:3-6</a> in the search box.</li>
      <li><strong>Teachings</strong>: 52 teachings, each with the Catechism, the key Scripture and what the Fathers and saints wrote about it.</li>
      <li><strong>Topic search</strong>: type any word or theme (<a href="#/search?q=real%20presence">real presence</a>, <a href="#/search?q=guardian%20angel">guardian angel</a>) or a Catechism paragraph (<a href="#/search?q=CCC%201030">CCC 1030</a>).</li>
    </ul>
    <h2>Coming next</h2>
    <ul>
      <li>More teachings and better ranking, based on your feedback.</li>
      <li>Fuller homily collections, more Popes and later saints.</li>
      <li>NABRE / RSV-CE, if licensing allows.</li>
    </ul>
    <h2>Notes</h2>
    <ul>
      <li>Commentary is shown from the Catholic tradition by default. Writers outside it (Eastern non-Catholic, Protestant, heterodox) can be included with the checkbox in the commentary panel.</li>
      <li>“Read with care” marks orthodox writers some of whose opinions were later censured or are disputed (e.g. Origen, Tertullian).</li>
      <li>The Douay-Rheims numbers the Psalms after the Latin Vulgate (Psalm 22 = Psalm 23 in modern Bibles). The site converts between the numbering systems automatically; choose how the Psalm numbers you type are read under <strong>Aa</strong> (reading settings).</li>
      <li>Long writings open on the sentences most relevant to the verse; “Read the full passage” shows the whole text. Excerpts that reach us through another writer are marked (e.g. “via the Catena Aurea of St. Thomas Aquinas”, “preserved by St. Irenaeus”).</li>
      <li>Every commentary view has its own link — copy the address to share it, and use Back to close it.</li>
      <li>Readings currently cover 2026–2027.</li>
    </ul>
    <h2>Sources</h2>
    <ul>
      <li>Douay-Rheims Bible (1899 American edition): <a href="https://ebible.org/engDRA/">ebible.org</a>, public domain</li>
      <li>Commentary: <a href="https://github.com/HistoricalChristianFaith/commentaries-database">Historical Christian Faith commentaries database</a></li>
      <li>Current calendar: <a href="https://litcal.johnromanodorazio.com/">Liturgical Calendar API</a>; daily citations: <a href="https://github.com/cpbjr/catholic-readings-api">Catholic Readings API</a> (USCCB)</li>
      <li>1962 Missal: <a href="https://www.missalemeum.com/">Missalemeum</a> (from Divinum Officium)</li>
      <li>Catechism: paragraph links to <a href="https://www.vatican.va/archive/ENG0015/_INDEX.HTM">vatican.va</a></li>
      <li>Verse numbering: <a href="https://github.com/STEPBible/STEPBible-Data">STEPBible TVTMS</a> (CC BY 4.0)</li>
    </ul>
  </div>`;
}
