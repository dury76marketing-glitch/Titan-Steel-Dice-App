# LANG-02 status — full multilingual coverage

Scope is now the **14 launch locales** (en, nl, de, fr, es, it, pt, pl, sv, da, nb, tr, el, ar).
The 15 deferred locales keep every resource they already had, so enabling one later is a one-line
data change in `src/i18n/languages.js`.

## Delivered
| Area | State |
|---|---|
| Interface dictionary (58 keys) | All 14 launch locales, shipped locally. No runtime translation. |
| Gameplay guidance | All 14 launch locales, fixed local strings. |
| Learn Mode lessons (189 strings + 22 chrome keys) | **Complete in all 14 launch locales**: en source, plus nl, de, fr, es, it, pt, pl, sv, da, nb, tr, el, ar. 336 of 336 lesson records. |
| 32 reviewed V1.24 answers | **Complete in all 14 launch locales** (416 answer records). English page citations kept. |
| Atom question text | **Complete: 416 records** (32 questions × 13 non-English launch locales). The English question stays the keyword-matching source; only the wording shown is localized. |
| Lesson chrome, coverage manifest | Derived from shipped content, never typed by hand; machine-generated waves are labelled, never called reviewed. |

## Remaining
| Phase | Units | Records |
|---|---|---|
| 2 — rulebook page bodies (43 pages) | 43 × 13 | **559** |
| 4 — result explanations and battle history lines | dynamic sentences built by the engine | needs an engine-to-keys refactor first |

Phase 2 is long-form prose: roughly 43 pages of rulebook body per locale. It is delivered one
locale per batch, each verified against the English page ids and order, with an English fallback
for any page a locale has not reached yet.

## Verification
317 automated tests, 25 rendered-interface checks and the production build pass. Coverage checks
assert lesson slot alignment, unchanged answer indexes and dice faces, preserved numbers and
citations, the 14-locale allowlist, the 15 deferred locales' retained resources, and the Atom
answer/question counts.

## Honest limits
Machine-generated translations are marked `generated` in the manifest and are not claimed as
human-reviewed or terminology-validated. RTL rendering, responsive layouts and active-battle
language switching have not been checked in a real browser here.
