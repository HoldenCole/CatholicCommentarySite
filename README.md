# Glossa — Scripture with the Church

One place to read Scripture as the Church has read it: with the Church Fathers, Doctors, Popes and saints, the liturgy, and the great Catholic commentators. The name comes from the *glossa*, the commentary the medieval Church wrote around the sacred text.

### 👉 [Open Glossa: glossascripture.com](https://glossascripture.com/)

The preview rebuilds automatically on every push to `main` (see `.github/workflows/preview.yml`).

## Planned features
1. **Bible reader.** Click any verse, or search a passage such as `Romans 8:3-6`, to see commentary and homilies on it.
2. **Teachings and topics.** There are 76 curated teaching pages, arranged as the Catechism is: I. the Profession of Faith, II. the Sacraments, III. Life in Christ (including the Ten Commandments), IV. Christian Prayer. Each one has a summary and the key passages of Scripture with their commentary. It also has the Catechism paragraphs (linked to vatican.va), the relevant questions of the *Summa Theologica*, and related teachings. Its ranked list of writings favours commentary on the key passages and spreads the writers out. The index has a finder and links to each part. Every Catechism range and *Summa* question in `src/lib/topics.js` has been checked against the Catechism index and the *Summa* contents. Full-text search covers all of the commentary for any other word or theme, and `CCC 1030` looks up a Catechism paragraph.
3. **Today's Mass readings.** Both the current calendar and the 1962 Missal (as used by the FSSP), with the same commentary links.

Hosting: a static site on **Cloudflare Pages**. Pages Functions and D1 may be added later for full-text search.

## What's in it
| Data | Source | License | Where |
|---|---|---|---|
| Douay-Rheims Bible (Challoner, 1899) | [ebible.org](https://ebible.org/engDRA/) | Public domain | `data/bibles/dra/` |
| Clementine Vulgate (1598) | [ebible.org](https://ebible.org/latVUC/) | Public domain | `data/bibles/vul/` |
| Fathers & medieval commentary | [HistoricalChristianFaith commentaries-database](https://github.com/HistoricalChristianFaith/commentaries-database) | public-domain translations only: passages in modern copyrighted translations (the *Ancient Christian Commentary on Scripture* and other modern editions) are left out (`isModernTranslation` in `config/authors.mjs`), and every passage is checked against the public-domain text in the companion [Writings-Database](https://github.com/HistoricalChristianFaith/Writings-Database): those not found there, or found only in a work whose English is a modern copyrighted translation (`config/source-provenance.json`, classified work by work), are left out (`scripts/verify-sources.mjs` → `data/hcf-unverified.json`) | generated: `dist/data/commentary/` |
| Haydock's Commentary (1859), Challoner's notes, saints' quotations & profiles, Roman Martyrology, cross-references | [Seventy-Three](https://github.com/faustogq/seventy-three) (cross-refs from [OpenBible.info](https://www.openbible.info/labs/cross-references/)) | texts PD; profiles & cross-refs CC BY 4.0 | generated + `data/saints/` |
| Matins homilies (Roman Breviary, 1960) | [Divinum Officium](https://github.com/DivinumOfficium/divinum-officium) | MIT | `data/breviary/` |
| St. Robert Bellarmine, *A Commentary on the Book of Psalms* (tr. John O'Sullivan, 1866): ~1,800 comments filed under their verses | [Internet Archive](https://archive.org/details/commentaryonpsal0000bell) OCR; each comment placed by matching its quotation against the Douay (`scripts/import-bellarmine.mjs`) | Public domain | `data/bellarmine/` |
| Papal teaching: Scripture citations in 249 encyclicals & exhortations | vatican.va (texts © Libreria Editrice Vaticana) | references + links; a one-sentence summary of each paragraph written for Glossa, never the text | `data/papal/citations.json`, `data/papal/summaries.json` |
| St. Thomas Aquinas, *Summa Theologica* (Dominican tr., 1920): full text + ~8k Scripture citations | [Project Gutenberg](https://www.gutenberg.org/) #17611, #17897, #18755, #19950 | Public domain | `data/summa/` (`scripts/import-summa.mjs`) |
| Goffine's *Devout Instructions on the Epistles and Gospels* (1896), 193 instructions | [Internet Archive](https://archive.org/details/goffinesdevoutin00goffuoft) OCR, cleaned by `scripts/import-goffine.mjs` | Public domain | `data/goffine/` |
| Dom Guéranger, *The Liturgical Year* (15 vols., 1900–1912 eds.): 423 chapters for 412 days | [Internet Archive](https://archive.org/details/V01TheLiturgicalYear) OCR; cut by each volume's contents and page numbers, OCR words repaired (`scripts/import-gueranger.mjs`, `src/lib/gueranger-keys.js`) | Public domain | `data/gueranger/` |
| The mystics in their own words: passages that cite Scripture from 14 works (St. John of the Cross, St. Teresa, St. Catherine, St. Francis de Sales, St. Thérèse's *Story of a Soul* (tr. Taylor, 1912), Hilton, Suso, Ruysbroeck, Julian, Br. Lawrence) | [CCEL](https://ccel.org/) ThML (`scripts/import-mystics.mjs`) | public-domain translations only | `data/mystics/` |
| Thomas à Kempis, *The Imitation of Christ* (tr. Croft & Bolton, 1940) with the Latin; 209 uses of Scripture found by matching the Latin with the Vulgate | [CCEL](https://ccel.org/ccel/kempis/imitation.html), [The Latin Library](https://www.thelatinlibrary.com/kempis.html) (`scripts/import-imitation.mjs`) | public domain | `data/imitation/` |
| Catechism paragraphs for each Sunday and holy day | Homiletic Directory (2014), Appendix I (`scripts/import-homiletic.mjs`) | numbers + themes only | `data/liturgy/ccc-sundays.json` |
| Author curation (saint/doctor/pope, tradition) | this repo | — | `config/authors.mjs` → `data/authors.json` |
| Current calendar (USA) | [Liturgical Calendar API](https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI) + [Catholic Readings API](https://github.com/cpbjr/catholic-readings-api) | Apache-2.0 / MIT | `data/liturgy/of/` |
| 1962 Missal propers (Latin + English) | [Missalemeum](https://github.com/mmolenda/Missalemeum) | MIT | `data/liturgy/ef/` |
| Catechism paragraph → page index (no text) | vatican.va | links only | `data/catechism.json` |
| Verse-numbering mapping | [STEPBible TVTMS](https://github.com/STEPBible/STEPBible-Data) | CC BY 4.0 | `src/lib/v11n-data.js` |

NABRE and RSV-CE are copyrighted and need a license from their publishers. The translation layer is built so another version can be added later as an extra `data/bibles/<id>/` folder.

### How the pieces connect
- **Canonical references.** Internally every verse uses standard English (KJV) numbering, which is how the commentary is keyed. `src/lib/versification.js` converts to and from:
  - **Vulgate numbering:** the Douay-Rheims and the 1962 Missal (Psalm 22 = Psalm 23, titles counted as verses).
  - **Hebrew numbering:** the NABRE and US lectionary citations (Joel 3–4, Malachi 3:19–24, Psalm titles).
- **Reference parser.** `src/lib/reference.js` handles user searches and lectionary citations: `Romans 8:3-6`, `Matthew 9:35-38;10:1, 5a, 6-8`, `Isaiah 52:13—53:12`, `Psalm 66 (67)`, `3 Kgs. 19:3-8`, NABRE `Esther C:12…` and alternatives (`John 20:1-9|Matthew 28:1-10`).
- **Commentary entries.** Each entry has an author, a verse range, a kind (`commentary` / `homily` / `letter` / `writing`), the quote, the source title and the source link. Entries are stored one file per chapter.
- **Authors.** Each author has a `tradition` (`catholic` shown by default; `eastern`, `heterodox`, `protestant`, `jewish` and `apocryphal` are opt-in) and roles (`doctor`, `pope`, `saint`, `blessed`). A `caution` flag marks Origen, Tertullian and others with some later-censured opinions.

### Data checks (`npm run check`)
- 2026: 7,345 citation ranges across both calendars; all resolve to Douay-Rheims text, and 97.9% have commentary.
- 2027: all 6,233 resolve; 96.7% have commentary.

## Running the site locally
```sh
npm install
npm run import:commentary   # one-time: builds dist/data/commentary (clones two source datasets)
node scripts/build-xrefs.mjs
npm run build               # search index + assembles dist/
npm run serve               # http://localhost:8080
```

## Copyright

Only public-domain or openly licensed text is published; the site's [Copyright, privacy & terms](#/legal) page (`src/js/legal.js`) says so to readers and lists the CC BY attributions. `npm run check` fails the build if a papal citation carries the popes' text or a modern translation reaches the built commentary. The typefaces (Inter, Source Serif 4) are served from `src/fonts/` under the SIL Open Font License.

## Tests
After building `dist/`, run the browser tests (Chromium, through Playwright):
```sh
npx playwright install chromium   # once
npm run test:e2e                  # about two minutes
npm test                          # the data checks, the email service tests, then the browser tests
```
They are in `tests/e2e/`, one file per part of the site: every page and every dead-end address
(`pages`), the commentary panel (`commentary`), modes and the form of the Mass (`settings`), search, Back,
focus and the folded lists (`navigation`), bad dates, unsafe input and failed downloads (`robustness`),
bookmarks, notes and the backup (`study`), offline use (`offline`), and the daily email page against a stand-in
for the email service (`email`). The email service has its own tests (`npm run test:worker`). Each bug fixed gets a test here, so it
cannot come back unnoticed. The site is published only when the checks and these tests pass.

## Building the data
Requires Node 22+ and git.
```sh
npm install
npm run import:all     # Bible, versification, commentary (clones ~450 MB), liturgy for this year + next
npm run check
node scripts/import-liturgy.mjs 2032   # add a year (or: npm run refresh:liturgy)
```
`.cache/` holds downloads. `dist/` holds generated output and is not committed.

## Layout
```
config/sources.json         pinned data sources
config/authors.mjs          author classification (needs review!)
src/lib/books.js            73-book Catholic canon, names, Douay names, abbreviations
src/lib/reference.js        reference parser / formatter
src/lib/versification.js    numbering conversion (+ generated v11n-data.js)
scripts/import-*.mjs        importers
scripts/verify-data.mjs     end-to-end checks
scripts/build-search.mjs    full-text search index
scripts/build-xrefs.mjs     cross-references per chapter
scripts/import-breviary.mjs Matins homilies (Divinum Officium)
scripts/import-bellarmine.mjs Bellarmine on the Psalms (Internet Archive)
scripts/import-papal.mjs    papal Scripture citations (vatican.va)
scripts/import-saints.mjs   saints of the day, quotations, martyrology
scripts/import-catechism-index.mjs  CCC paragraph → vatican.va page index
src/lib/topics.js           the curated teachings & topics
scripts/build-site.mjs      assembles the static site into dist/
scripts/build-email.mjs     the daily email's content for the next 100 days (after build-site)
worker/                     the daily email service (Cloudflare Worker + D1, sends through Resend)
src/index.html, src/js/     the site (plain ES modules, no framework or bundler)
data/                       committed normalised data (Bible, liturgy, authors)
```

## Writers
`#/authors` lists every writer, with these filters (all kept in the address, so a filtered list can be shared):
- **Who:** Church Fathers, Doctors, Popes, saints, commentators, councils and liturgies, attributed writings.
- **When:** before Nicaea, the age of the councils, the late Fathers, the Middle Ages, Reformation to Revolution, modern.
- **Church:** Latin West, Greek East, Oriental. Set by `regionOf()` in `config/authors.mjs`.
- **Find by name**, sort, and include writers outside the Catholic tradition.

`#/author/<id>` shows the writer's dates and Church, and the saint's profile where Seventy-Three has one (79 writers). It also shows how much they wrote and on which books, and their writings filtered by book of the Bible and by work. `build-search.mjs` writes `search/works.json`, folding numbered series together ("Homily on Acts 19" → *Homilies on Acts*).

## Installable and offline
The site is a Progressive Web App (`src/manifest.webmanifest`, `src/sw.js`, `src/icons/`). `build-site.mjs` stamps the service worker with the build version and the list of app files.
- **App files** (HTML, CSS, scripts, icons) are stored for each published version; old versions are deleted.
- **Data** (`data/…`) is served from the device first and refreshed in the background.
- **"Save for offline"** under **Aa** stores the whole Bible (Douay-Rheims and Vulgate), the next three months of readings for both forms, and the saints and martyrology (about 14 MB).
- **Commentary** is stored as it is opened. If it hasn't been saved and you're offline, the panel says so.

**Icon** (`scripts/make-icons.py`, `src/icons/`): an open book laid out like a page of the *Glossa Ordinaria*, with Scripture in the central column and the gloss in the margins, under the Dominican cross fleury, in the black and white of the Dominican habit. The **Dominican** reading theme (under **Aa**) uses the same black, white and gold.

## Daily email
Readers can get the day's reading by email (`#/email`): on the days they choose, at the time they choose (in
their own time zone), with the parts they choose in their order (the Gospel, the other readings, a commentary,
the saint, the Imitation, a psalm, Proverbs, Guéranger, Goffine and the rest of *My daily reading*), in full or
as openings with a link, under a subject line they choose. The email is deliberately plain, like any newsletter
(no images, crosses or liturgical colours), so it can be read at work.

How it works:
- `src/lib/email-render.js` lays out one email. The site's preview and the email service share it, so the
  preview is what arrives.
- `scripts/build-email.mjs` (run by CI after the site build) opens *My daily reading* for each of the next 100
  days in both calendars and writes the content, cleaned for email, to `dist/data/email/<of|ef>/<date>.json`.
- `worker/` is the email service: a Cloudflare Worker with a D1 (SQLite) database of subscribers and a cron
  every 15 minutes that sends what is due through [Resend](https://resend.com). Sign-up is double opt-in;
  every email has a one-click unsubscribe (and the `List-Unsubscribe` header); unsubscribing deletes the row;
  unconfirmed sign-ups are deleted after 7 days. Tests: `npm run test:worker`.
- `src/js/config.js` holds the service's address (`EMAIL_API`). While it is empty, `#/email` says the service
  is being set up.

Setting it up (once):
1. **Resend**: create an account, add the domain `glossascripture.com`, and add the DNS records Resend shows
   (at GoDaddy: DNS → Add record). Keep open and click tracking off. Create an API key.
2. **Cloudflare**: create a free account. Then, in `worker/`:
   ```sh
   npm install
   npx wrangler login
   npx wrangler d1 create glossa-email     # put the database_id it prints in wrangler.toml
   npm run migrate                         # creates the tables
   npx wrangler secret put RESEND_API_KEY  # paste the Resend key
   npm run deploy                          # prints the address, https://glossa-email.<you>.workers.dev
   ```
3. Put that address in `worker/wrangler.toml` (`API_URL`, then `npm run deploy` again) and in
   `src/js/config.js` (`EMAIL_API`), and push.

Limits of the free plans: Resend sends 100 emails a day (3,000 a month); beyond that it needs a paid plan.
Cloudflare's free Workers and D1 plans are far more than enough.

## Roadmap
Requested in the persona review (parish priest, traditional priest, Dominican, seminarian, contemplative). Smaller items come first.

**Done** (from the persona review)
1. **Proper citations**: *Cite* on every excerpt gives a footnote and a bibliography entry (Chicago).
2. **Religious-order tags**: 22 orders and congregations, with founders; filter on Writers.
3. **The Catechism for each Sunday**: from the *Homiletic Directory*, Appendix I.
4. **A customizable one-page brief** (`#/brief`).
5. **Goffine's *Devout Instructions*** for the 1962 Sundays and feasts.
6. **Dom Guéranger's *The Liturgical Year***: 351 chapters, about 77% of days.
7. **The mystics in their own words**, with a *Mystics* filter.
8. **Finding things**: a *Library* tab (`#/library`) listing every work and tool; suggestions under the search box for books, writers, teachings and works ("/" focuses it); contents pages for Guéranger (`#/gueranger`) and Goffine (`#/goffine`).
10. **Design "Study desk"** (chosen from an A/B/C/D comparison after studying Catena, Hallow, Universalis, Olive Tree and others): a liturgical banner with a strip of nearby days, the day's next steps (Read the Gospel, Pray with it, What the Fathers say, Continue reading), the readings beside the Fathers, a section rail and commentary docked beside the text on wide screens. The other designs remain for comparison with `?ui=a|b|d`.
11. **Accuracy**: `scripts/audit-alignment.mjs` checks every single-verse passage against its verse in both numberings; 552 passages the source marks as spurious or doubtful (Pseudo-Ignatius, Pseudo-Cyprian, Pseudo-Tertullian, doubtful Hippolytus, the Pseudo-Oecumenian catena) are filed under their Pseudo- authors.
12. **The Story of Salvation** (`#/story`): eleven periods of the history the Bible tells, each with the books that tell it, the books to read alongside and its key moments; sixteen threads (the Lamb, Bread from Heaven, Water that Saves, the Ark, the New Eve, the Covenants, the Keys…) traced from book to book, anchored in the Catechism. `scripts/build-story.mjs` finds where the Fathers and saints themselves make each link (a citation of a verse in the other step, or a quotation of it, about the thread's subject). Every chapter and passage shows where it sits in the story; Today shows the threads its readings belong to; the Bible's book list can be arranged in the order of the story. Our own arrangement, not a reproduction of any published reading system.
13. **Citations name the printed edition** (`src/lib/editions.js`): the Ante-Nicene and Nicene & Post-Nicene Fathers by volume, the Oxford Library of the Fathers, Newman's *Catena Aurea* and others; 42% of database passages. The rest say the edition is not identified instead of guessing.
14. **The Catechism of the Council of Trent for each Sunday and holyday** (`scripts/import-trent.mjs`, `#/trent`): Callan & McHugh's *Parochial Course* (1921–22, vols. I, III, IV): subject, text, outline and the Catechism's teaching, on Today, Sunday preparation, the daily page and the brief, in both forms.
15. **Homily workbench** (`#/workbench`): the Sunday's readings and best commentary beside an outline of headings, quotations with citations and notes; "+ Homily" under every excerpt.
16. **The Imitation of Christ with the Gospel** (`scripts/build-imitation-gospel.mjs`): each chapter paired with the Gospel passages it quotes or echoes; "Meditate with the Gospel"; the daily page shows the chapter echoing the day's Gospel.
17. **More mystics**: St. Teresa's *Way of Perfection* (1911, references from its footnotes checked against the Latin), and St. Catherine's *Dialogue* and Ruysbroeck by strict quotation matching (`scripts/lib/quote-match.mjs`).
18. **Guéranger**: 88% of 1962 days with their own chapter (was 77%), 96% with a chapter for the day or its week.
19. **Highlights with tags** on any passage, shown in the Bible and gathered in My Study; a short first-visit tour.
20. **Study paths and journeys** (`#/path`, `#/journey`): short paths through Scripture on one subject, and a week with Scripture, a saint and the *Imitation* for one struggle (pride, envy, anger, purity…).
21. **Audit** (December 2026): writers still under copyright removed (`COPYRIGHTED` in `config/authors.mjs`); misattributions moved (`reassign`); corrections to the US calendar (`config/liturgy-fixes.mjs`) and to the Douay-Rheims scan (`scripts/fix-douay.mjs`).
9. **Relevance checks**: the sentence citing the verse is highlighted; writing on a whole section is listed under "On the wider passage"; chapter-only citations and duplicated Matins homilies are dropped at import.

Still to do (from the second persona review): Latin word study (Lewis & Short); the Council of Trent's decrees linked to verses; the Greek New Testament and Hebrew Old Testament; read aloud; volume II of the *Parochial Course* (the first cycle after Pentecost) if a scan appears.

Still to do:
- **St. Catherine's *Dialogue* and Ruysbroeck:** in, but thin (strict quotation matching finds only a handful of passages); a looser matcher, checked by hand, could find more.
- ***On Loving God*:** waiting until the rights to its translation are confirmed.
- **Doctors still thin:** Peter Damian, Hildegard, Lawrence of Brindisi and Gregory of Narek have no passages; Albert the Great, Alphonsus Liguori, John of Avila and Peter Canisius only one or two. (Bellarmine on the Psalms and Thérèse's *Story of a Soul* are now in.) Public-domain candidate: St. Alphonsus (Grimm's edition, Internet Archive). *On Cleaving to God* is left out: it is no longer thought to be Albert's.
- **Scanned texts:** Guéranger and Goffine are cleaned (Latin columns separated, broken words rejoined, footnote marks removed); a few hundred OCR slips remain, mostly in Latin quotations and drop capitals. Bellarmine's scan has its v→y and n→u misreadings repaired against the Douay's vocabulary; all 150 Psalms have his comments (Psalms 52 and 107, which repeat earlier Psalms, carry his comments on the verses they repeat).

**Next**

8. **A homily workbench**: the brief grows into a workspace with outline, chosen quotes, Catechism, notes and print.
9. ***The Imitation of Christ***: done (`#/imitation`, a chapter for each day, the Scripture in each chapter). Next: meditation mode with the day's Gospel.
10. **My daily reading** (done: `#/daily`): a customizable daily page that can combine the Mass readings, a Father on the Gospel, a chapter of the *Imitation*, the saint and the Martyrology. It connects all the pieces for full study and meditation of Scripture, and includes a study/meditate mode (guided *lectio divina*).
11. **A more interactive, customizable site**: more tabs, the user's own layout and default sources.
12. **Reading plans**: the Bible in a year (73 books), the Gospels in Lent, the Psalms in a month.
13. **Latin word lookup**: tap a Vulgate word for its meaning and grammatical form (Whitaker's Words).
14. **Councils and the Catechism of Trent**: Scripture cited by Trent, Vatican I and II, and the *Roman Catechism* (1923 tr., public domain), indexed by verse like the Popes.
15. **Greek and Hebrew beneath the English**, with Strong's dictionary definitions.
16. **Share a passage as an image**.

**Possible additions** (considered, not yet decided)
- **Bishop Challoner's *Meditations for Every Day in the Year*** (1753; public domain, scans on the Internet Archive). Three points and a resolution for each calendar date. It follows the date rather than the liturgical day, and it is by the reviser of the Douay-Rheims the site uses.
- **Avancinus, *The Life and Teaching of Jesus Christ*** (Latin, 1665). Short points for prayer on each day of the liturgical year. The Latin is public domain, but the only English translation (K. Mackenzie, SPCK, 1937) is under US copyright until about 2032. Until then the site would have to show the Latin or carry its own translation.

**Not planned**
- **The Divine Office / Breviary:** decided against, for good. The Matins homily stays.
- **Monastic-specific features.**
- **Texts that need a licence:** NABRE, RSV-CE and Knox; *Divine Intimacy* (English translation 1964, in copyright); ICEL texts (current Mass prayers, Liturgy of the Hours).
- **Audio:** postponed until recordings matched to each verse are found.

## Known limitations / next steps
- **Author classification is a first pass.** Review `config/authors.mjs` before launch.
- **Readings stay three years ahead automatically.** `.github/workflows/refresh-liturgy.yml` runs `scripts/refresh-liturgy.mjs` on the 2nd of each month. It imports any missing year (current year + 3) for both forms, re-imports an engine-computed year once a published list covers it, commits to `main` and rebuilds the preview.
- **Lectionary engine** (`scripts/lib/lectionary.mjs`). For years without a published list (currently 2031 on), the current-calendar readings are computed:
  - Feasts and Sundays are learned from the verified years (USCCB-derived 2026–27, Seventy-Three 2028–30).
  - Weekdays are learned by their seasonal weekday key, which is reconstructed when a memorial replaces the weekday.
  - Memorials with proper readings come from the Lectionary.
  - Anything never seen falls back to the complete Tamil Catholic Lectionary.

  `npm run validate:lectionary` holds out published years and compares. Gospel and first reading match on 94–97% of days; the rest are mostly optional alternatives (All Souls, Holy Family, Thanksgiving) or different verse numbering. Days filled by the engine carry `engine` in the data, and the site shows a note on them.
- **Uneven upstream data.** In the current-calendar data, optional memorials often lack proper readings (the weekday readings are used instead). Christmas, Easter and similar days use the USCCB principal Mass, with alternate Masses from the Liturgical Calendar API where it has them.
- **Esther additions.** These use the Vulgate placement (chapters 10–16) for both the Douay and the canonical numbering.
- **Next phases:**
  1. Feedback round on the preview.
  2. More teachings, better ranking and more sources (later saints, papal documents).
  3. Cloudflare Pages deployment.

### How search works
`scripts/build-search.mjs` builds a static inverted index (`dist/data/search/`): 97k de-duplicated excerpts, about 41k words, split into small files by the first two letters. The browser downloads only the files it needs. Rare words count for more than common ones, and short, focused passages rank above long texts that only mention the words in passing. Teaching pages are defined in `src/lib/topics.js`: each has a summary, Catechism ranges, Scripture passages, and search groups that decide which writings appear.

## Attribution
Verse mapping data © STEPBible.org, CC BY 4.0. Commentary compilation by HistoricalChristianFaith.org. Liturgical data from the Liturgical Calendar API (Apache-2.0), the Catholic Readings API (MIT) and Missalemeum (MIT).
