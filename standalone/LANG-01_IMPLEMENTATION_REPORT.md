# LANG-01 — implementation and verification report
TITAN STEEL Dice App V1.7 · Universal language architecture
Date: 29 December 2026 · Environment: existing Base44 project, upgraded in place

## 1. Language capability registry (exact state)
The registry lists 29 languages with a native name, text direction, capability flags and an honest status. Every one of them now ships a complete local interface dictionary of 58 keys, and all 29 are selectable.

| Status | Count | Languages |
|---|---|---|
| Full — English source dictionary, human-authored | 1 | English |
| Reviewed — hand-written and checked against the source | 4 | Dutch, German, French, Spanish |
| Generated — pre-generated locally once from the English source, stored as source files, not human-reviewed (marked in the selector) | 24 | Italian, Portuguese, Polish, Danish, Swedish, Norwegian, Finnish, Czech, Romanian, Hungarian, Greek, Turkish, Ukrainian, Russian, Arabic, Hebrew, Hindi, Chinese Simplified, Chinese Traditional, Japanese, Korean, Indonesian, Vietnamese, Thai |

Every dictionary is a plain module under `src/i18n/dictionaries/`. Nothing is translated at runtime, no gameplay request reaches a translation service, and the standalone build carries the same files.

What the interface dictionary covers: opening screen, mode navigation, New Game, setup labels, dice tray labels, sound switch, Atom card and answer chrome, page labels and the browser warning.

What is still English in every language (not yet translated, and stated as such in the selector): the 12 Learn Mode lessons and their questions and answers, the complete 43-page rules library, the 30 reviewed FAQ answers, combat result explanations and action-phase guidance, energy, upgrade and group panel copy, confirmation dialogs and battle history.

Speech recognition and speech synthesis are `false` for every language: nothing voice-related is implemented in this phase, as instructed.

## 2. Architecture
| Module | Role |
|---|---|
| `src/i18n/languages.js` | Registry, native names, `dir`, capability flags, status, and `closestSupported()` |
| `src/i18n/controller.js` | Detection, manual choice, local + session persistence, subscribers, document `lang`/`dir` |
| `src/i18n/index.js` | `translate()`, `t()`, `useLang()`, `formatNumber()`, `missingKeys()` diagnostics |
| `src/i18n/dictionaries/{en,nl,de,fr,es}.js` | Local dictionaries, 43 stable keys each, no network, no AI |
| `src/components/titan/LanguageSelect.jsx` | Globe icon, native names, verified first, planned disabled |

Behaviour: a stored manual choice always wins; otherwise the browser's `navigator.languages` is matched by exact code then by language family; anything unmatched falls back to English. A manual choice is written to `localStorage` and mirrored to `sessionStorage`, so an unavailable persistent store still keeps the choice for the session. Automatic detection is deliberately not stored, so a later browser change is still picked up until the customer chooses explicitly.

The server renders English and the browser applies the stored or detected language in an effect, so hydration always matches. `document.documentElement.lang` and `dir` follow the selection, and the layout carries RTL rules for Arabic and Hebrew.

## 3. Where language is wired
- Language selector is the first control in Game Setup, with a globe icon, and appears in New Game, in-game Settings and Learn practice setup.
- Opening screen, mode navigation, New Game button, setup labels, dice tray labels, sound switch, Atom card, Atom answers chrome and the browser warning.
- Atom receives the selected language with every question. The server appends the language instruction to the system prompt (`Answer in German; keep official TITAN STEEL terminology and cite the English source pages`), so live answers come back in the chosen language while citations still point at the English edition.
- Local verified answers and page text are the authoritative English edition; for any non-English selection the card states that explicitly instead of passing English off as a translation.

## 4. Verification
| Check | Result |
|---|---|
| Full suite (`npm test`) | 178 tests, 178 pass, 0 fail |
| New LANG-01 tests | 25 (L01–L25) |
| New guest/caching tests | 10 (G01–G10) |
| Standalone build | Success |
| `POST /api/atom-session` (anonymous) | 200, real session issued |
| `POST /api/atom` with a guest session, Dutch question | 200, `kind: reference` (local fallback, no confirmed live answer) |
| Dice probabilities / engine | Unchanged; no `src/game` file touched in this phase |

## 4a. Anonymous Atom access, throttling and caching
- `POST /api/atom-session` issues an opaque server-side session (12 h) to any visitor. No identity is trusted from the client beyond that random id, and nothing personal is stored.
- `/api/atom` admits a guest session for 8 questions per day, a signed-in user for 25, and everything shares a 300-per-day global ceiling. Each admitted question writes a durable reservation row, so the cap survives restarts and spreads across instances.
- A repeated question in the same language is served from `AtomCache` for 30 days with no model call; cache reads and writes are best effort and can never block or break an answer.
- The kill switch (`ATOM_LIVE_ENABLED=off`), the 4 KB body limit, the 501-character question limit, the 10 s timeout, the 400-token output cap and the exact-quote validation all still apply, and no provider credential ever reaches the browser.
- Ordinary gameplay is untouched: if Atom is offline, refused or over budget, the dice, rules engine and audio behave exactly as before.

Covered by tests: registry completeness, selectable-only advertisement, browser detection for nl-BE/de-AT/fr-CA/es-419, unsupported and missing fallbacks, stored-choice priority, no persistence on automatic detection, persistence and restoration, junk codes, immediate switch, dictionary key parity, no empty or placeholder strings, brand preservation, diagnostics and English fallback, parameters and Unicode, RTL direction and document application, hydration-safe rendering, `navigator.languages` parsing, no network in the i18n layer, no engine imports, Atom language plumbing, endpoint accepting `language` while still refusing other extras, English-source labelling, selector placement, and every wired surface using the dictionary.

## 5. Not translated yet (English in every language)
Learn Mode lesson content and questions, the rules reference library, the result card guidance and action-phase instructions, energy/upgrade/group panel copy, confirmation dialogs and battle history text. These live in gameplay-adjacent modules and are the next translation block; until then a preview language shows those areas in English, which the selector states plainly.

## 6. Not verified
No real-browser checks were run here: layout at 360×800, 390×844, landscape and desktop with long translations, RTL rendering of Arabic/Hebrew text, screen-reader output, and a live Atom answer in a non-English language (no signed-in session and no provider call was exercised). Clean `npm ci`, Docker and hosted staging remain outstanding. Nothing was deployed, published, tagged or pushed, and no source ZIP was produced from here.

## 7. Preparation for ATOM-03 and LANG-02
The selected language is already the single source for any future speech: the registry carries per-language `speech` capability, and the Atom request already carries the language. No microphone, text-to-speech, voice sample or voice toggle was added, and gameplay sound remains independent of the language and of Atom's future voice.
