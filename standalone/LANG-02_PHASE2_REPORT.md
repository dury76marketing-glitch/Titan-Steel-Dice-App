# LANG-02 phase 2 report — localized rulebook pages

## What shipped
| Item | State |
|---|---|
| Page layer | `src/i18n/pages.js`. A locale supplies a title and body per **page number only**; page ids, order, numbers and citations stay the English V1.24 source. |
| UI | Atom's cited-source panels and the 43-page browser show the localized page where one ships, the English page everywhere else. Retrieval, matching, ids and citations unchanged. |
| Delivered pages | **Italian, pages 1–17** — 17 of the 559 page records. |
| Manifest | Page delivery is derived per locale, so a partial wave is visible and never reported as complete. |
| Gate | `standalone/tests/pages.test.js` P1–P6: only real V1.24 page numbers, title plus body and nothing else, no reordering or duplication, numbers preserved, no English left in a delivered page, English fallback proven, coverage derived. |

## Why the wave is not finished in one pass
The English body is **81,212 characters across 43 pages**. Delivering all 13 non-English launch
locales means roughly **1.05 million characters** of new rulebook prose. That cannot be produced
truthfully in one batch, and machine-filling it would repeat the problem the owner already
flagged: content that looks translated but is unverified.

## Remaining
| Phase | Remaining records |
|---|---|
| Rulebook pages — Italian 18–43 | 26 |
| Rulebook pages — nl, de, fr, es, pt, pl, sv, da, nb, tr, el, ar (43 each) | 516 |
| **Total** | **542 of 559** |

Next batches, in order: finish Italian 18–43, then Dutch, German, French, Spanish, Portuguese,
Polish, Swedish, Danish, Norwegian, Turkish, Greek, Arabic. Each batch is one locale, checked
against the English page ids and order, with an English fallback for any page not yet reached.

## Verification
323 automated tests, 25 rendered-interface checks and the production build pass. No engine, dice,
storage, audio or artwork change. Nothing published.

## Known defects and limits
- Partial coverage is the only gap: 542 page records are still English in the app.
- Machine-written translations are marked `generated` in the manifest and are not claimed as
  human-reviewed or terminology-validated.
- RTL rendering, responsive layouts and active-battle language switching have not been checked in
  a real browser in this environment.
