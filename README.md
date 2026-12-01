# Catholic Commentary Site

One place to read Scripture alongside what the Church Fathers, Doctors, Popes and saints said about it.

### 👉 [Open the live preview](https://holdencole.github.io/CatholicCommentarySite/)

The preview rebuilds automatically on every push to `main` (see `.github/workflows/preview.yml`).

## Planned features
1. **Bible reader.** Click any verse, or search a passage such as `Romans 8:3-6`, to see commentary and homilies on it.
2. **Teachings and topics.** There are 52 curated teaching pages, such as the Eucharist, Purgatory and the Papacy. Each one has a summary, Catechism paragraphs linked to vatican.va, the key passages of Scripture with their commentary, and a ranked list of writings from the Fathers and saints. Full-text search covers all of the commentary for any other word or theme, and `CCC 1030` looks up a Catechism paragraph.
3. **Today's Mass readings.** Both the current calendar and the 1962 Missal (as used by the FSSP), with the same commentary links.

Hosting: a static site on **Cloudflare Pages**. Pages Functions and D1 may be added later for full-text search.

## Status: data foundation ✅
| Data | Source | License | Where |
|---|---|---|---|
| Douay-Rheims Bible (Challoner, 1899) | [ebible.org](https://ebible.org/engDRA/) | Public domain | `data/bibles/dra/` (committed) |
| Commentary and homilies: about 104k excerpts from 325 authors | [HistoricalChristianFaith commentaries-database](https://github.com/HistoricalChristianFaith/commentaries-database) | PD dedication + fair-use excerpts | `dist/data/commentary/` (generated, ~146 MB) |
| Author curation (saint/doctor/pope, tradition) | this repo | — | `config/authors.mjs` → `data/authors.json` |
| Current calendar (USA): celebrations, ranks, colors | [Liturgical Calendar API](https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI) | Apache-2.0 | `data/liturgy/of/<year>.json` |
| Current calendar: daily reading citations | [Catholic Readings API](https://github.com/cpbjr/catholic-readings-api) (USCCB lectionary) | MIT | merged into `data/liturgy/of/` |
| 1962 Missal: full propers (Latin + English) | [Missalemeum](https://github.com/mmolenda/Missalemeum) (from Divinum Officium) | MIT | `data/liturgy/ef/<year>.json` |
| Catechism paragraph → page index (no text) | vatican.va | links only | `data/catechism.json` |
| Verse-numbering mapping (Vulgate / Hebrew / English) | [STEPBible TVTMS](https://github.com/STEPBible/STEPBible-Data) | CC BY 4.0 | `src/lib/v11n-data.js` (generated) |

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
npm run import:commentary   # one-time: builds dist/data/commentary
npm run build               # search index + assembles dist/
npm run serve               # http://localhost:8080
```

## Building the data
Requires Node 22+ and git.
```sh
npm install
npm run import:all     # Bible, versification, commentary (clones ~450 MB), liturgy for this year + next
npm run check
node scripts/import-liturgy.mjs 2028   # add a year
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
scripts/import-catechism-index.mjs  CCC paragraph → vatican.va page index
src/lib/topics.js           the curated teachings & topics
scripts/build-site.mjs      assembles the static site into dist/
src/index.html, src/js/     the site (plain ES modules, no framework or bundler)
data/                       committed normalised data (Bible, liturgy, authors)
```

## Known limitations / next steps
- **Author classification is a first pass.** Review `config/authors.mjs` before launch.
- **Refreshing readings.** Reading lists exist for 2026–2027. A scheduled job should import each new year.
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
