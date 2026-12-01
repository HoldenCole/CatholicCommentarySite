# Catholic Commentary Site

One place to read Scripture alongside what the Church Fathers, Doctors, Popes and saints said about it.

## Planned features
1. **Bible reader.** Click any verse, or search a passage such as `Romans 8:3-6`, to see commentary and homilies on it.
2. **Teaching and topic search.** Search a Church teaching (the Eucharist, items from the Catechism…) or a theme, and find letters, writings and homilies about it.
3. **Today's Mass readings.** Both the current calendar (after Vatican II) and the 1962 calendar used at FSSP parishes, with the same commentary links.

Hosting: a static site on **Cloudflare Pages**. Pages Functions and D1 may be added later for full-text search.

## Status: foundation and data import (in progress)
| Data | Source | License | Status |
|---|---|---|---|
| Douay-Rheims (1899) | ebible.org | Public domain | Imported (`data/bibles/dra`) |
| NABRE | USCCB / CCD | © license required | Pending permission |
| RSV-CE | NCC / Ignatius Press | © license required | Pending permission |
| CPDV (interim) | sacredbible.org | Public domain | Imported (`data/bibles/cpdv`) |
| WEB Catholic Ed. (interim) | ebible.org | Public domain | Imported (`data/bibles/webc`) |
| Fathers/saints commentary | HistoricalChristianFaith commentaries-database | PD + fair use | Source identified |
| Ordinary Form calendar and readings | Liturgical Calendar API | Apache-2.0 | Source identified |
| 1962 Missal propers | Missalemeum | MIT | Source identified |

## Layout
- `config/sources.json`: pinned data sources
- `src/lib/books.js`: the 73-book Catholic canon, names and aliases
- `src/lib/versification.js`: mapping between Vulgate (DR / 1962), Hebrew (NABRE / lectionary) and English verse numbering
- `scripts/import-bibles.mjs`: downloads and normalises the Bibles into `data/bibles/`

## Usage
```sh
node scripts/import-bibles.mjs   # Node 22+
```
