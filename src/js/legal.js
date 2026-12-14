// Copyright & sources, privacy, the disclaimer, and how to ask for a correction or removal.
const ISSUES = 'https://github.com/HoldenCole/CatholicCommentarySite/issues';

export function renderLegal(view) {
  view.innerHTML = `<div class="prose legal">
    <div class="crumbs"><a href="#/library">Library</a> › <a href="#/about">About</a> ›</div>
    <h1 class="page-title">Copyright, privacy &amp; terms</h1>
    <p class="lede">Glossa is an independent, unofficial project, made by Holden Cole. It is not a publication of the Holy See, a bishops’ conference or any diocese, and it carries no <em>imprimatur</em>.</p>

    <h2 id="copyright">Copyright and sources</h2>
    <p>Glossa publishes only texts that are in the public domain or openly licensed. Where a text is still under copyright, Glossa gives the reference and a link to it, and nothing more.</p>
    <ul>
      <li><strong>Scripture.</strong> The Douay-Rheims Bible (Challoner revision, 1899 American edition) and the Clementine Vulgate are in the public domain.</li>
      <li><strong>The Fathers, Doctors and saints.</strong> Only translations old enough to be in the public domain are shown (chiefly the nineteenth-century <em>Ante-Nicene</em> and <em>Nicene and Post-Nicene Fathers</em>, Haydock, Bellarmine, Goffine, Guéranger, the 1920 Dominican <em>Summa</em>, the older translations of the mystics, and the Breviary). Passages that exist only in modern copyrighted translations, such as the <em>Ancient Christian Commentary on Scripture</em>, are left out, even where the source database includes them. Every passage taken from that database is checked against the text it comes from, and that text’s translation is checked work by work: published before 1930, or released into the public domain by its translator. Passages that fail either check are left out.</li>
      <li><strong>Recent translations.</strong> Many medieval commentaries (Bede, Bonaventure, Rabanus, Theophylact and others) had no English translation in the public domain. The ones shown here are recent translations from the Latin and Greek (Migne’s <em>Patrologia</em> and critical editions) made by the <a href="https://github.com/HistoricalChristianFaith/Writings-Database" target="_blank" rel="noopener">Writings-Database</a> project, often with machine translation, and released into the public domain. They are useful for study but are not scholarly editions: check the original before quoting them in published work.</li>
      <li><strong>Papal teaching.</strong> The texts of the popes are © Libreria Editrice Vaticana. Glossa does not reproduce them. For each passage that cites a verse it gives a one-sentence summary of the main thought, written for Glossa, with the document, paragraph number and a link to the full text on vatican.va. The summaries are a guide to where to read, not a substitute for the text.</li>
      <li><strong>The Catechism of the Catholic Church.</strong> Paragraph numbers and links to vatican.va only.</li>
      <li><strong>Openly licensed data</strong>, used with thanks and under these terms:
        <ul>
          <li>Saints’ profiles and cross-references: <a href="https://github.com/faustogq/seventy-three" target="_blank" rel="noopener">Seventy-Three</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>; cross-references originally from <a href="https://www.openbible.info/labs/cross-references/" target="_blank" rel="noopener">OpenBible.info</a>, CC BY 4.0.</li>
          <li>Verse numbering: <a href="https://github.com/STEPBible/STEPBible-Data" target="_blank" rel="noopener">STEPBible TVTMS</a> by Tyndale House, Cambridge, CC BY 4.0.</li>
          <li>Matins homilies: <a href="https://github.com/DivinumOfficium/divinum-officium" target="_blank" rel="noopener">Divinum Officium</a>, MIT licence. The 1962 Missal: <a href="https://github.com/mmolenda/Missalemeum" target="_blank" rel="noopener">Missalemeum</a>, MIT licence.</li>
          <li>Calendars: <a href="https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI" target="_blank" rel="noopener">Liturgical Calendar API</a> (Apache 2.0) and <a href="https://github.com/cpbjr/catholic-readings-api" target="_blank" rel="noopener">Catholic Readings API</a> (MIT); reading citations only, not the lectionary text.</li>
          <li>Fathers’ commentary collected by the <a href="https://github.com/HistoricalChristianFaith/commentaries-database" target="_blank" rel="noopener">Historical Christian Faith commentaries database</a>.</li>
          <li>Typefaces: Inter and Source Serif 4, <a href="fonts/OFL-Inter.txt">SIL Open Font License</a>, served from this site.</li>
        </ul>
      </li>
    </ul>
    <p>The full list, with each source’s edition, is on the <a href="#/about">About</a> page.</p>
    <p>Glossa’s own work (the site, its design and code, and the summaries, notes and arrangements written for it) is © ${new Date().getFullYear()} Holden Cole. All rights reserved. The public-domain and openly licensed texts above remain free for anyone to use under their own terms.</p>

    <h2 id="corrections">Corrections and removal requests</h2>
    <p>If you hold the rights to something shown here and believe it should not be, or you find a wrong attribution, a misplaced verse or a damaged text, please <a href="${ISSUES}" target="_blank" rel="noopener">open an issue on the project’s GitHub page</a>, naming the page (copy its address) and the passage. Material shown in error is removed as soon as it is confirmed.</p>

    <h2 id="privacy">Privacy</h2>
    <ul>
      <li>There are no accounts, no advertising, no analytics and no cookies.</li>
      <li>Your settings, saved passages and excerpts, notes and highlights are kept only in this browser (its local storage) and never leave your device. Clearing this site’s data in your browser deletes them; the <a href="#/study">backup</a> in My Study saves them to a file you keep.</li>
      <li>Everything the site loads, including the typefaces, comes from this site itself. Links to other sites (vatican.va, Wikipedia, archive.org and others) open those sites, which have their own policies.</li>
      <li><strong>The daily email</strong> is the one thing that keeps anything about you off your device, and only if you sign up for it. Your email address and your choices for it (days, time, time zone, contents) are stored with the email service, run on Cloudflare, and the emails are sent through Resend. They are used only to send you that email. Sign-ups that are never confirmed are deleted after seven days, and unsubscribing (a link in every email) deletes your address and settings at once. Nothing in the emails tracks whether they are opened.</li>
      <li>The site is hosted on GitHub Pages; GitHub may keep its own server logs (see <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub’s privacy statement</a>).</li>
    </ul>

    <h2 id="terms">Terms and disclaimer</h2>
    <ul>
      <li>Glossa is offered freely and as is, without warranty of any kind. It is a reading aid, not a teaching authority: for what the Church teaches, the Magisterium and its official texts are the reference.</li>
      <li>Many texts come from scans of old printed editions and may contain errors of reading or placement. Follow the citations and source links to check a passage before you quote it.</li>
      <li>Attributions follow the best available scholarship and are marked where a work is pseudonymous or a writer’s opinions were later censured; they can still be wrong.</li>
      <li>Liturgical dates and readings are computed from public calendars. In case of difference, your diocese’s calendar and the official liturgical books prevail.</li>
    </ul>
  </div>`;
}
