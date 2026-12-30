## V2.1 — Commercial scalability and country analytics (release candidate)
- PostgreSQL analytics backend with durable microbatched deduplication, server-controlled country codes, incremental visitor-day, five-minute presence, session and battle summaries, indexed report queries, and bounded admission. Existing SQLite history migrates with snapshot fingerprint and preserved PIN, signing key and expenses.
- /views country table, top-country chart, live observed counts, shares and country CSV. Local database lookup only; raw IP is not stored in analytics or sent to external providers. Historical unknowns remain unknown.
- Precompressed Brotli/Gzip static assets, streaming and ETag validation, CDN-ready public asset caching, private no-store/API. Client jittered retry.
- All existing gameplay, artwork, 14 languages, Learn Mode, ATOM HELPS and battle storage preserved. No new customer-facing workflow, consent banner or AI/voice calls.
- Local benchmark: 50,000 paced synthetic visitors; 100,001 telemetry commits; 1 million synthetic historical records report successfully. Not a real 50,000-browser Railway soak. See V2.1 verification and deployment documentation.

## V1.10.5 — LEARN-04 reading-first learning
- Ten-point Game Basics as a direct startup option. Four progressive levels, twelve reading-first lessons, 36 question-only checks including all 26 original quizzes and ten new checks. Immediate explanatory feedback; no mandatory simulated rolls or practice controls.
- 14 local launch languages, Arabic RTL. Relevant original V1.24 art only: 6 introductory, 12 explanation and 10 question placements; otherwise text only. Existing artwork and Atom content preserved.
- Existing lesson unlocks retained; separate completion of the new questions. Learning never changes a saved battle or the Expert engine.
- 386 automated tests, 25 setup renders, 883 legacy visual renders, 1709 new rendered checks, lint and both builds pass. Browser and native-language human review pending. See LEARN-04_REPORT.md.

# Changelog

## LEARN-03 — Visual learning integration (V1.10.4 base)
- All 12 lessons and 63 steps now carry contextual original V1.24 manual references. 47 newly extracted WebP panels, 6 reused original assets; all 53 are page-cited.
- Tap any reference to open a native modal; fit/actual-size modes, close and Escape, local assets, localized captions and controls across the 14 launch locales. Original English labels within artwork are retained. The existing four-field cards are localized.
- No changes to the curriculum, correct answers, dice, saved progress, battle engine, artwork outside new references, Atom, or localized rulebook data.

## v1.10.4 — LANG-02 FINAL + ATOM-04 direct source import
- Imported the supplied release package byte for byte: **32 of 32 manifest files verified against `after_sha256`**, 0 conflicts, 0 skipped, 0 re-translated, 0 regenerated. `IMPORT_MANIFEST.json` and `verification/` stayed out of the app as transport evidence.
- Recoverable snapshot taken before the change: `standalone/snapshots/V1.10.3-pre-LANG-02-final-20261230T143846Z/` (9 existing files plus a `SNAPSHOT.json` with before-hashes and actions).
- **Rulebook V1.24 now ships 559 of 559 localized page records** across nl, de, fr, es, it, pt, pl, sv, da, nb, tr, el, ar, 43 pages each, alongside the 43 unchanged English authoritative records (602 total). No gaps, no English fallback in any launch locale. Earlier IT/NL diagram-label and wording corrections are included.
- **Atom construction guidance added (ATOM-04):** 112 records (8 topics × 14 locales) covering map printing and assembly, folding, markers, the digital tracker and setup, each citing its original page id. `src/i18n/content/construction.json` carries the source text; `construction.js` exposes it with coverage.
- Atom's reviewed set is now **448 records (32 × 14)** — 416 question/answer records plus the construction set — with localized reference, unknown and invalid responses from `atom-messages.js`. Text-only, local, no live AI, no speech, no provider calls.
- Learn Mode: **168 of 168** lesson records (12 lessons × 14 locales).
- Launch selector unchanged at exactly 14 locales; the 15 deferred locales keep every resource and stay off the selector. Arabic remains RTL with automatic direction for mixed-script excerpts.
- Verification: **337/337 automated tests**, **25/25 rendered checks**, lint 0 errors (7 warnings), standalone production build pass, Base44 build exits 0 with no output (platform performs the authoritative build). Chromium and device checks remain unverified here.
- Nothing published, nothing deployed, no GitHub use. Translations are AI-produced with structural validation; independent human linguistic and visual review is still pending and is not claimed.

## v1.10.3 — LANG-02 phase 2 opened: localized rulebook pages (Italian, pages 1–17)
- New page layer `src/i18n/pages.js`: a locale supplies a title and body per **page number only**. Page ids, order, numbers and citations stay the English V1.24 source, and any page a locale has not reached falls back to the English body, never to a blank.
- Atom's page browser and the cited-source panels now render the localized page where one ships, and the English page everywhere else. No change to retrieval, matching, ids or citations.
- Delivered: **Italian pages 1–17** (17 of the 559 page records), translated faithfully from the V1.24 source with the official vocabulary kept (Push, Ring-Out, Damage, Shield, Close Combat, Charge, AP, HP, Captain, Attack, Fire, Evasion, Energy Fields, Group Attack, Group Charge, and the named powers).
- The manifest now derives page delivery per locale, so a partial wave is visible and never claimed as complete.
- New gate `standalone/tests/pages.test.js` (P1–P6): only real V1.24 page numbers, title plus body and nothing else, no reordering or duplication, numbers preserved, no English text left in a delivered page, English fallback proven, coverage derived.
- 323 tests, 25 rendered checks, production build: all pass. Engine, dice, storage, audio and artwork untouched.
- **Scale, stated plainly:** the English body is 81,212 characters across 43 pages. All 13 non-English launch locales are ~1.05 million characters of new rulebook prose. The remaining 542 page records are delivered one locale per batch; nothing is machine-filled or silently shortened.

## v1.10.2 — LANG-02 wave 3: all 14 launch locales, Atom question text
- **Learn Mode is now complete in all 14 launch locales.** This wave adds Italian, Portuguese, Polish, Swedish, Danish, Norwegian, Turkish, Greek and Arabic on top of Dutch, German, French and Spanish: 13 locales × 189 lesson strings and 22 chrome keys, 336 of 336 lesson records. The 12 lessons, 26 quizzes, 2 figures, every answer index, dice face, setup draft and citation are still the frozen English source; only the wording differs, and official terms (Push, Ring-Out, Damage, Shield, Close Combat, Charge, AP, HP, Captain, Attack, Fire, Evasion, and the named powers) stay untranslated so players share one vocabulary with the rulebook.
- **Atom's reviewed answers now carry localized question text**: 32 questions × the 13 non-English launch locales = 416 question records, stored locally. The English question stays the keyword-matching source, so tapping a localized quick question returns exactly the same reviewed answer. No runtime translation and no AI credits.
- The manifest derives both counts from shipped content and reports the remaining work honestly: rulebook page bodies 0 of 559.
- Coverage checks updated: page citations ("pp. 9–11, 36–39") count as identical by design, the fallback proof now uses a deferred locale, and the Atom phase asserts 416 questions and 416 answers.
- 317 tests, 25 rendered checks, production build: all pass. Engine, dice, storage, audio and artwork untouched.

## v1.10.1 — LANG-02 wave 2: French and Spanish lessons, 14-locale launch allowlist
- The Learn curriculum now ships complete in **French and Spanish** as well as Dutch and German: 4 locales × 189 lesson strings and 23 chrome keys, 48 of the 336 lesson records. The 12 lessons, 26 quizzes, 2 figures, every answer index, dice face and citation are unchanged; only player-facing text differs.
- Language selection is now limited to the **14 commercially approved launch locales** (en, nl, de, fr, es, it, pt, pl, sv, da, nb, tr, el, ar). The 15 deferred locales keep their registry entry and every shipped resource, so enabling one later is a one-line data change; none of them is offered or auto-detected meanwhile, and a stored preference for a deferred locale falls back safely without deleting it.
- Fixed a resolution path that could still return a deferred locale: a Chinese browser tag no longer resolves to a Chinese dictionary outside the allowlist, it falls back to English.
- The lesson-coverage check now treats page citations ("pp. 9–11, 36–39") as identical by design instead of flagging them as untranslated English.
- 317 tests (314 + 3 allowlist/citation cases), 25 rendered checks, production build: all pass. Still missing for LANG-02: lesson waves for it, pt, pl, sv, da, nb, tr, el, ar, then the 1,204 rulebook page records, the 896 localized Atom question sets and the interface/guidance/history content.

## v1.10.0 — LANG-02 wave 1: lesson localization architecture + Dutch and German
- New locale layer for Learn Mode: the curriculum stays the authoritative English source (4 levels, 12 lessons, 26 quizzes, 2 figures, all answer indexes, dice faces and citations untouched), while every player-facing string is resolved per locale with an English fallback instead of a blank.
- Delivered: **nl and de**, 189 lesson strings and 23 chrome keys each, 24 lesson records of the 336 required. Remaining Phase 1 locales, exactly: fr, es, it, pt, pl, ru, uk, ar, zh-Hans, zh-Hant, ja, ko, tr, sv, da, nb, fi, cs, ro, hu, el, he, hi, id, vi, th.
- Learn Mode reads its curriculum and chrome from the locale layer; a language change mid-lesson keeps the lesson, step and saved progress.
- Persistent completion manifest with per-phase required/delivered counts, derived from shipped content, and an explicit machine-generated versus human-reviewed distinction. Official terms (Push, Ring-Out, Damage, Shield, Close Combat, Charge, AP, HP, and the named powers) stay untranslated by design.
- Not started, reported as such: 1,204 rulebook page records (Phase 2) and 896 localized Atom question sets (Phase 3); the 29-locale interface dictionary already shipped in V1.7.1.
- 314 tests (305 + 9 localization gate cases), 25 rendered checks, production build: all pass. No engine, save, dice, probability or artwork change.

## v1.9.8 — Narrow integrity gate C1–C3
- **C1** A successful Undo no longer leaves an unloadable save: the correction window is armed only while a real snapshot exists, and Undo itself never re-arms one. No redo chain. A legacy save carrying only the dangling flag keeps its whole battle and loses just the flag.
- **C2** The Captain destroyed button now uses the same elimination boundary as every other last-robot loss: survivors keep the army and its tokens, no survivors eliminate it, clear both reserves and reconcile the turn and outcome. It is idempotent and refused once the battle is final. A stored digital army with no living robot is repaired to elimination on load instead of rejected.
- **C3** Responder eligibility now covers choose, reply and collect, so a counter or collection whose robot left the board can never commit a die. A committed die is never cancelled, and ordinary non-group counters are unchanged.
- **Persistence** The session validates every transition before writing: an invalid state is refused, the last valid save stays authoritative and the refusal is reported.
- 305 tests (292 + 14 gate cases, 12 of which failed on the V1.9.7 source; the scripted sweep corrected to exercise a real Undo), 25 rendered checks, production build: all pass. Chromium, published site and devices not run here.

## v1.9.7 — Final integrity gate I1–I5
- **I1** A surrender during a live group declaration no longer leaves an unloadable save: any declaration that is no longer playable is dropped in the shared transaction boundary, in physical and digital mode, before it can be persisted. Committed roll snapshots are untouched.
- **I2** A Special Powers award can never revive an eliminated army's cleared reserve, and the digital ledger is inert while a roll is still in flight.
- **I3** A committed group reply queue never offers an eliminated player or a destroyed robot: the queue, the current choice and PICK all use one replyable check, and an emptied queue closes the exchange instead of crashing.
- **I4** Victory is announced only once nothing is still resolving, and a finalized battle is read-only for gameplay: no dice, powers, ledger edits, turn advance or surrender. Simultaneous final losses inside a committed exchange still count as a draw. Test A5 was corrected (it had encoded edits after victory) with the reason recorded in the file.
- **I5** Saved battles are also rejected when a ledger belongs to another battle, contradicts the player's edition or seat, shows zero survivors while still playing, or when a correction window lacks its own snapshot; a digital declaration refuses a robot that is already out.
- 292 tests (275 + 17 gate cases, 12 of which failed on the V1.9.6 source), 25 rendered checks, production build: all pass. Source snapshot kept in `standalone/snapshots/`. Chromium, published site and devices not run here.

## v1.9.6 — Post-import audit A–F: battle-ledger integrity
- **A** The last robot removed during a committed roll now eliminates that army: reserves cleared, cards out, removed from later turns. Victory is declared only after the exchange finishes, and a terminal battle accepts no further roll. Also covers Ring-Out/Black Hole, replies, 2v2, free-for-all and a simultaneous-loss draw.
- **B** A group declaration is re-checked at the roll, at the charge and after every ledger edit, and a committed group roll carries its own membership, so removing a charger or target can no longer be rolled on or crash the settle. An unrelated robot leaving the board no longer cancels the declaration.
- **C** Correction is one battle-wide window: only the newest manual entry, closed by any turn change, roll, power, loss or new battle. Ordinary entries stay correctable after a Captain loss; a lost Captain never returns.
- **D** A committed upgrade resolves once and atomically; a manual edit cannot contradict it, a Captain already out never takes the tier, and Fire that removes the last robot eliminates that army.
- **E** Saved battles are validated against the official maximum HP per slot and tier, Captain flag/tier coherence, eliminated reserves and cards, and the tracking mode.
- **F** One authoritative registry labels the rules V1.24 everywhere; schema and edition are separate, and a compatible older save is normalized on load instead of rejected.
- 275 tests (249 + 26 audit cases), 25 rendered checks, production build: all pass. G (Atom multilingual retrieval) remains in the LANG-02 wave.

## v1.9.5 — ATOM-03 free text edition
- Atom is text only: the microphone button, speech recognition, Read answers aloud, Listen / Stop / Replay, voice settings, voice errors and every speech synthesis call are removed from the interface and the codebase.
- No live AI: the provider adapter, admission/quota gate, guest session issuer, answer cache writer and the live-answer client are deleted. `/api/atom` now answers from the local edition only; nothing in Atom can reach a model.
- Answers come from the 32 reviewed V1.24 answers in all 29 languages, keyword matching and the 43-page rulebook search, with the same citations and page browser as before.
- Guest access needs no registration and costs nothing; the Atom character artwork, quick questions and English-source notices are unchanged.
- 249 tests (258 minus the 20 obsolete voice cases, plus X01–X10 ATOM-03 contract checks), 25 rendered checks, production build: all pass. Zero AI or speech-service calls remain.

## v1.9.4 — State-integration integrity (post-import audit A–F)
- Turn transitions now run the digital turn-start ledger: eligible Repair first, then own marks and temporary fields expire, exactly once, and an EMP skip omits the Repair while still expiring both.
- Captain destruction and elimination are mirrored into the cards: `Captain destroyed` takes the Captain card out, elimination empties all five, and losing the last robot now eliminates that army and clears both reserves instead of leaving full cards.
- Correction (Undo last) is limited to the last manual entry: power activation, Captain evolution, Fire, elimination and turn transitions no longer leave a snapshot, and a lost or eliminated Captain can never be undone back into play.
- Nano Regeneration is refused before any spend when no living robot is damaged; the Use button explains why.
- A saved battle with a broken digital ledger (missing units, duplicate slots, HP above maximum, unknown faction) is now rejected instead of rendered; structure only, so existing saves stay valid.
- A group attack cannot include a robot that is out or has spent its attack, and a declaration is dropped when one of its robots leaves the board.
- 258 tests (247 + T01–T11), 25 rendered checks, production build: all pass. Atom admission concurrency (audit G) not changed; it needs a decision on atomic quotas.

## v1.9.3 — Verified startup and faction selection
- One full setup page for new and replacement battles, plus a visible Resume battle / New Game choice for stored games. Existing saves remain unchanged until explicit confirmation.
- Physical remains the default. Digital requires valid faction selections for every participating player; no implicit Titan fallback on start. All three battle formats and mixed editions supported.
- Large two-column faction-logo choices on narrow phones; selectable player army panels for immediate opposing-team damage, with out-of-turn planned attacks blocked.
- Shared setup and three new strings in all 29 locales. Guided practice remains separate. No runtime AI, new dependency or database migration.
- 247 automated tests, 25 actual rendered-interface checks and 30 local Chromium interaction checks; both production build paths and source lint verified. See V1.9.3 report for limitations.

## v1.9.2 — Mandatory setup before a battle
- Fixed why faction selection never appeared at startup: Expert's only setup was a collapsed one-line row that committed every change instantly, listed factions as dropdowns after the edition, and vanished as soon as a die was rolled, leaving the default physical tracker and no army panel.
- New startup step: an open setup panel replaces the dice until the battle begins. Choose Physical markers or Digital robot tracker, then with digital each player picks TITAN, SCORPION, COLOSSUS or INFERNUS by official logo, then Standard, Advanced or Elite.
- One "Start battle" button commits the whole draft once (`SETUP`/`NEW_GAME` with `begin`) and marks the battle started; the dice, turn bar, reserves, energy and log then appear.
- The five robot cards render under the dice result with their starting HP (Standard 5/4, Advanced 5/5, Elite 6/6) from the existing army ledger and artwork.
- Two new strings in all 29 dictionaries ("Start battle", "Edition"). Nano, Captain evolution, saved battles, Learn mode, Atom and all other behaviour untouched.
- 20/20 rendered-interface checks and 236/236 tests pass; production build succeeds.

## v1.9.1 — Energy panel integration
- Nano Regeneration now heals the digital cards in the same commit: up to 2 HP to each living robot, capped, removed robots stay out, one token spent once.
- Captain evolution updates the digital Captain card on resolve: new tier, higher-tier artwork, higher maximum and full HP, with the army edition and ordinary robots unchanged.
- Tokens are deducted once at commit and the card changes once at resolve; a repeated activation or resolve is refused, and Fire during an upgrade takes the Captain out without resurrection.
- Physical Mode untouched; AP still tracked on the physical dashboard. Captain card shows its upgraded tier using the existing 29-locale labels.
- Phone fit at 360 and 390 px: tighter card spacing, smaller type, two full-width action buttons per row.
- 236 tests pass (232 + A16–A19); production build succeeds.

## v1.9.0 — Digital army & damage tracker
- New setup choice: Physical markers (default, unchanged) or Digital robot tracker with a faction picker per player.
- Four factions (Titan, Scorpion, Colossus, Infernus) from a data-driven registry, with 60 cards and 4 logos imported locally; Titan and Scorpion ordinary names are marked as working names.
- Army panel below the dice result: five cards in R1 · R2 · Captain · R3 · R4 order, current/max HP, one red dot per HP lost, OUT state, attack and field flags, compact strip on phones and full cards from tablet width.
- Tap a robot then Damage 1, Damage 2 or Repair 1; explicit Ring-Out and Black Hole removal; one-step undo of the last entry; per-robot planned attack and field power cleared at your own turn start.
- The ledger lives inside the canonical battle state, so existing storage, revisions, multi-tab protection and guest handling apply unchanged; physical battles carry no ledger.
- Tracker labels in all 29 locales. No new rule engine, no AP changes, no dice changes, no paid AI or voice calls.
- 232 tests pass (217 + A01–A15); production build succeeds. Nano and Captain evolution are implemented and tested but not yet wired into the Energy panel.

## v1.8.2 — Voice input fixed and never silent
- Root cause: the microphone was requested only inside the browser's recognition call, so a blocked or missing microphone ended with no message at all and the button looked dead.
- The app now asks for the microphone first, releases it immediately, and reports the real outcome: permission blocked, no device, no speech heard, service unreachable, or a failed start — each in the player's language.
- Live partial transcript appears while speaking, so it is obvious the microphone is capturing; the final words fill the question field.
- Stopping, switching language, closing the panel or submitting now clears the microphone state and any stale error.
- 217 tests pass (216 + expanded BV06 and new BV09 covering every error code and the permission probe); production build succeeds.

## v1.8.1 — Free Atom voice in the browser
- Atom now reads answers aloud with the browser's own Speech Synthesis: no provider, no network, no credits. A robotic, youthful voice is preferred in the player's language where the device offers one.
- Listen, Stop and Replay stay beside the written answer; loading and unavailable states are kept and text is always visible.
- Optional voice input through the browser's Speech Recognition fills the question field; where it is unsupported the microphone is hidden and typing remains.
- Two independent persisted settings: Read answers aloud (off by default) and Voice input (off by default). Manual Listen always works.
- Speech and the microphone stop on new question, panel close, language switch and unmount.
- The disabled custom-voice infrastructure and the original reference recording are preserved for future activation; no external provider was subscribed to.
- 216 tests pass (208 + BV01–BV08); production build succeeds.

## v1.8.0 — Atom voice layer (synthesis blocked, no provider approved)
- Added the provider-neutral voice contract: only reviewed or previously validated answers in a supported locale may be spoken, cache identity is SHA-256 over rulebook 1.24 + voice revision + profile revision + locale + exact text, clips expire after 30 days.
- Added `POST /api/atom-voice`, which accepts only a reviewed answer id and a locale and returns a short-lived signed URL on a cache hit, otherwise a reason. Verified live: `provider_unapproved`.
- Added one accessible Listen control beside reviewed answers with play, stop, replay, loading and unavailable states in all 29 locales; no autoplay, playback stops on close, new question, answer change, language switch and unmount.
- The official reference recording was verified against its manifest hash and stored privately (not public, not bundled, not sent anywhere).
- The platform speech gateway exposes stock voices only, with no reference-audio cloning, so no synthesis adapter exists, budgets are fixed at zero and no credits were spent. Custom voice output is therefore NOT delivered; the report states the exact provider, recording and budget approvals needed.
- 208 tests pass (198 + V01–V10); production build succeeds.

## v1.7.4 — All 32 reviewed answers in 28 languages
- Every reviewed V1.24 rule answer (32) now ships translated for all 28 non-English locales, generated once into `src/i18n/content/faq-translations.json` and stored locally. No runtime translation, no credits per answer.
- Atom shows the localized reviewed answer when one exists, with the English page citations beside it; raw page excerpts stay English. The "excerpts are English" note now appears only for page references and unknown questions.
- Official terms stay untranslated by design (Push, Ring-Out, Damage, Shield, Close Combat, Charge, AP, HP, and the power names), so players and the English rulebook share one vocabulary.
- 198 tests pass (194 + 4 translation checks: coverage, no English duplication, kept terms, kept long numbers); standalone build succeeds.
- Still English: the 12 Learn Mode lessons and the 43-page rulebook library. Those are the next wave.

## v1.7.3 — Atom live answers repaired, fixed guidance in all 29 languages
- Root cause of the live-answer fallback found and fixed: the provider call was made without a thread id, so every live request failed in about 5 ms and quietly fell back to the local answer. Live answers now work.
- Demonstrated live: a Dutch question returned a grounded V1.24 answer citing page 36; a German question returned an answer citing pages 18 and 43.
- The answer cache is keyed by rulebook version, language and normalised question, so an answer produced under older rules can never be served; guest throttling, daily caps and the kill switch are unchanged.
- Gameplay guidance (roll in progress, defender choice, counter roll, power collection, resolve result, choose action) now ships as fixed local translations for all 29 locales. Nothing is translated at runtime and no credits are spent showing it.
- 194 tests pass (190 + 4 guidance checks); standalone build succeeds.
- Still English: the 12 lessons, the 43-page rulebook, the 35 FAQ answers, result explanations and battle history. `LANG-02_STATUS.md` records the exact scale and the order of work.

## v1.7.2 — Rulebook V1.24 synchronization
- Customer Edition V1.24 is now the single active authority (source SHA-256 `172aab40…f1cd`). All 43 pages imported one record per page, `v1.24-p01` … `v1.24-p43`; the V1.23 corpus is gone from every active surface.
- The ten structured amendments (RO-01…RO-08, SYNC-01, SYNC-02) are indexed with page cites, and Atom's prompt, retrieval and cross-reference map are rebuilt around them.
- Push and Ring-Out are taught and answered correctly: Push is a choice on a Close Combat Hit, a forced step over the outer boundary eliminates at any HP, blocked squares stop it, no chain Push, Shooting and Charge never Push, and a Hit is never an automatic Ring-Out.
- Group combat guidance follows the rulebook order: declare every Damage or Push first, combine damage with Shield once, then resolve Pushes in attacker order, skipping illegal ones instead of converting them to damage. Captain loss, elimination and the draw conditions are updated.
- Learn Mode: Level 1 becomes "Close combat, Push & Ring-Out" with the official p18 figure; Level 2 gains the p28 group figure and declaration questions; Level 4 gains Captain-token and elimination questions. Still 4 levels and 12 lessons, with saved progress untouched.
- The quick reference gained a Push & Ring-Out section, and Atom shows the edition from the registry, so all 29 languages display v1.24.
- 190 tests pass (168 previous + 12 rulebook/acceptance checks); standalone build succeeds; live `POST /api/atom` answers the Ring-Out question with pages [8,12,18,38,43].
- Still English in every language: lessons, the rules library, FAQ answers and Atom source excerpts. The 43 page renders are verification assets and are not shipped.

## v1.7.1 — LANG-01 completion: all 29 dictionaries, guest Atom access
- All 29 registered languages now ship a complete local interface dictionary (58 keys each): English source, four hand-written (Dutch, German, French, Spanish), and 24 pre-generated locally once and stored as source files. Nothing is translated at runtime and no gameplay request touches a translation service.
- Registry statuses are honest: `full` (English), `reviewed` (the four hand-written), `generated` (machine pre-generated, marked in the selector). Every language is selectable; none is advertised as human-validated.
- Chinese regions resolve to the right script (`zh-TW/HK/MO` → Traditional, `zh-CN/SG/MY` → Simplified) instead of the first Chinese dictionary.
- Atom is open to guests without registration: `POST /api/atom-session` issues an opaque server-side session (12 h), and `/api/atom` admits it up to 8 questions per session and 300 per day globally, with a signed-in user allowed 25 per day. Reservations are durable rows, never in-memory.
- Answer caching: a repeated question in the same language is served from `AtomCache` (30 days) with no model call; cache reads and writes are best effort and can never block or break an answer.
- Kill switch unchanged (`ATOM_LIVE_ENABLED=off`), output capped, no credentials in the browser, gameplay independent of Atom.
- 178 tests pass (168 previous + 10 guest/caching tests); standalone build succeeds; guest session issuance verified live. A live provider answer was not confirmed here: the one attempt returned the local reference fallback, so no multilingual AI answer is claimed.
- Still English in every language: the 12 Learn lessons, the 43-page rules library, the 30 FAQ answers, result and action-phase guidance, energy/group panels, dialogs and battle history.

## v1.7.0 — LANG-01: centralized multilingual architecture
- New `src/i18n` layer: a 29-language registry with native names, text direction and honest capability status, a language controller (browser detection, manual override, persistence with session fallback, document `lang`/`dir`), and a shared `t()` / `useLang()` with English fallback, parameter substitution, number formatting and missing-key diagnostics. No network and no AI: dictionaries ship with the app.
- Language selector is the first control in Game Setup, with a globe icon and native language names, in New Game, in-game Settings and Learn practice. Planned languages appear disabled as “soon”, never advertised as available.
- Translated now: opening screen, mode navigation, New Game, setup labels, dice tray labels, sound switch, Atom card and answer chrome, and the blocked-sound warning.
- Status: **1 full language (English), 4 preview languages (Dutch, German, French, Spanish), 24 registered and planned.** Preview means the interface, setup, dice and Atom chrome are translated while rulebook text, lessons and Atom source excerpts remain the English edition, which the selector states.
- Atom receives the selected language with every question and is instructed to answer in it while citing the English source pages. Local verified answers stay the authoritative English edition and are labelled as such, never passed off as a translation.
- RTL support for Arabic and Hebrew (`dir` on the document plus RTL layout rules); Unicode-safe dictionaries.
- Server renders English and the browser applies the stored or detected language after hydration, so hydration never mismatches.
- 168 tests pass (143 previous + 25 new LANG-01 tests); standalone build succeeds; `/api/atom` accepts `language` and still refuses other extras. No `src/game` change.
- Deferred: Learn lesson content, rules reference, result and action-phase guidance, energy/group panels, dialogs and battle history are still English. Voice, factions and speech remain out of scope.

## v1.6.0 — ATOM-01 + ATOM-02: Ask Atom
- Official Atom head added at `public/titan/atom/atom-head.webp` and a compact character card mounted once at the bottom of the app, present in Choose, Learn, Expert and Rules, outside every inert game container. It never dispatches a game action, never blocks the dice, and works regardless of roll, mode, storage or sound state.
- The card expands to a text question form with six shortcuts, answers with tappable source pages, and a full 43-page text browser of the Customer Edition v1.23. No microphone, no voice toggle, no overlay trap.
- Complete rulebook text, 30 reviewed FAQ answers, exact aliases, ranked page retrieval and an honest local fallback are bundled locally, so answers work with no API, no network and in the standalone build.
- Live answers go through a bounded same-origin `POST /api/atom`: method, origin, JSON content type, 4 KB body, 501-character question, 10 s provider timeout, `no-store`, 400-token output cap. Answers must carry exact contiguous quotes from the retrieved pages or the local answer is used.
- Spend control: a kill switch (`ATOM_LIVE_ENABLED=off`), a signed-in app user, and durable daily reservations in the new `AtomUsage` entity (25 per user, 500 per day). Guests are refused live AI by design and keep the full local answers, so public play needs no login.
- No `src/game` file changed. 143 tests pass (99 audio/game + the supplied 44 Atom tests), the standalone build succeeds, and the endpoint was verified live: guest reference answer, reviewed answer, and 400 for an oversized question.
- No deployment, publish, tag or GitHub push. Voice (ATOM-03), factions and languages remain deferred.

## v1.5.4 — tumble cue at 30% of the previous level
- The tumble whoosh was cut again to 30% of its v1.5.3 level: peak 0.0198 of full scale instead of 0.066. Same shape, length and silent ending; only the rolling cue changed.
- The cue moved to a new file name, `roll-quiet.wav`, and the resolver now maps a cue to its full file name (`AUDIO_FILE`). A new URL means no browser can keep playing the older, louder file from cache. `roll.wav` was removed; `roll.mp3` remains on disk, unreferenced.
- 99 tests pass, the standalone build succeeds, and `roll-quiet.wav` serves as `audio/wav` (70,604 B) from both the built server and the app.

## v1.5.3 — softer tumble sound
- The supplied rolling loop was too harsh. The tumble now uses `roll.wav`: a single 1.6 s soft airy whoosh, synthesized locally (filtered noise with a gentle rise and fall). It ends in silence, so the loop never repeats audibly during the 2,000 ms animation.
- The whoosh was then cut to 30% of that first level at the owner's request: peak 0.066 of full scale instead of 0.22, still under the existing 0.35 volume, same shape and length.
- The cue resolver now picks the file extension per cue (`AUDIO_EXT`, tumble = `.wav`), so the app and the standalone build request the right file with no other change. The static server serves `.wav` as `audio/wav`.
- The supplied `roll.mp3` is left on disk untouched but is no longer referenced. The other five AUDIO-01 cues and both AUDIO-02 alerts are unchanged.
- 99 tests still pass, including the cue registry, file, path and playback checks; the built server serves `roll.wav` as `audio/wav` (70,604 B).

## v1.5.2 — AUDIO-02 energy and Captain Upgrade alerts
- Two supplied local chimes added: `energy-earned.mp3` (ascending two-note energy chime) and `upgrade-earned.mp3` (lower-to-higher three-note evolution chime). Volume stays at the existing 0.35; the six AUDIO-01 cues are byte-for-byte unchanged.
- Exact event contract: the energy chime plays once when an ordinary Special Power token is actually credited, the upgrade chime once when one or two Captain Upgrade tokens are actually credited. A forfeit, a full reserve, a declined or illegal roll, spending, Pins, migration, reset, hydration and historical recovery stay silent. A +2 award is one chime, not two.
- Classification is a pure helper (`src/game/alerts.js`) reading the committed roll's real before/after reserves for the actual recipient (`roll.attacker`, not necessarily the active player). No log-text parsing, no inference from the face, no engine mutation.
- Timing: roll audio stops at the 2,000 ms face, then the settlement click, then the reward chime. Cues are serialized and every pending callback is cancelled by a newer roll, reset, mode switch, unmount, background, disable or session invalidation.
- Fixed the stale-timer race: a generation token now guards every outcome and alert timer, so an older settlement can never sound after a newer roll has settled.
- Priming no longer plays while sound is off, and a refused unlock cannot pause or mute a newer real playback.
- The same working switch now appears in Learn Mode practice (a Settings panel that does not touch lesson progress) and is passed through practice setup. No new control on the main screen.
- 99 tests pass (55 baseline engine/learn/session, 32 audio, 12 reward alerts). Standalone build succeeds; both new cues verified over HTTP as `audio/mpeg` from the app and from the built server. No deployment, tag, GitHub migration or Railway work.

## v1.5.1 — sound playback fix
- Reported symptom: switch ON, dice thrown, no sound at all. Two defects in the controller caused it.
- The first gesture primed all six cues by muting and playing them. When that priming overlapped the first roll, the tumble cue played muted and was then paused by the priming cleanup, so the first roll was silent.
- If a priming play was refused, the cue element kept `muted = true` with nothing to clear it, so every later cue stayed silent for the rest of the session.
- The tumble cue now starts inside the die tap itself, where browsers grant audio, and the admitted roll adopts that running cue instead of restarting it. Playback also forces `muted = false` before every cue, and priming restores the mute state whether it succeeds or fails.
- Turning the switch on now gives one short confirmation click. When the browser refuses playback, the switch shows a short note instead of failing silently.
- Three new tests (A24–A26): tap-started cue and adoption, the confirmation click, and a refused prime leaving no cue muted. Suite is 81 tests, 81 pass.

## v1.5.0 — AUDIO-01 gameplay sound effects & setup integration
- Six supplied local cues (roll, settle, hit, counter, evade, absorb) in `public/titan/audio`, served from the app's own directory. No external audio host, no runtime Base44 dependency.
- One shared, bounded audio controller (`src/game/audio.js`): rolling cue starts once per accepted roll and loops, settlement stops it, then a short settle click and exactly one outcome cue for the committed face. Special Powers settle with the click only. Volume 0.35, 180 ms settle delay.
- Preference `titan-steel-audio` is device-local, enabled by default and stored separately from battle state; a new game or battle reload never changes it. Unavailable storage keeps the choice for the session only.
- Playback is primed silently inside the first user gesture, never throws, never blocks a roll, and never replays a recovered result. Blocked or missing audio leaves gameplay fully functional.
- `Gameplay Sound Effects` ON/OFF switch in New Game setup and in the in-game settings panel; no permanent audio control added to the main screen. Mode changes stop active audio.
- Rules, probabilities, dice art, gunmetal interface, Learn/Expert progression, storage and the 2,000 ms dice animation are unchanged.
- 23 new audio tests (78 total: 55 baseline + 23 audio) pass; standalone production build succeeds; all six cues verified over HTTP as `audio/mpeg` with the static server's new `.mp3` MIME entry.
- No deployment, no GitHub migration, no Railway work. Real-device autoplay, responsive layouts, clean `npm ci`, Docker and hosted staging checks remain outstanding.

## v1.4.0 — Progressive Learn Mode & Player Experience
- First visit: Learn Mode, Expert Mode, or Rules. Compact Play/Learn/Rules navigation.
- Expert: current action and responding player are explicit. Initial setup surfaced before rolls; unneeded energy and secondary controls collapsed. Last result identified, no empty result card; energy panel shows owned powers by default, full list available.
- Four manual-aligned learning levels and 12 replayable lessons, interactive questions and scripted real-engine practice. New abilities are introduced sequentially; no learning restriction on Expert. Practice never changes a live battle. Progress is separate best-effort local browser data.
- Searchable manual-based reference, page pointers, all 20 original images, live rules, RNG, session/storage, and 2,000 ms cube component unchanged.
- 40 baseline Node tests retained; 15 additional curriculum/phase tests. Chromium regressions and full learning walkthrough included.
- No deployment. Actual Docker/host/mobile-device verification remains outstanding.

## v1.3.0 — Production Release source (not deployed)
- Fixed the development-dependency omission in Docker with an explicit build-stage npm ci --include=dev. Repaired missing @emnapi/runtime lock metadata using the original root lock entry; clean installs proven on Node 22 and 24.
- Node 22 Debian slim multi-stage runtime uses only built dist and static server, not build tools or Base44 dependencies.
- Removed non-atomic shared localStorage fallback from runtime. IndexedDB transactions are the sole persistence authority. Explicit isolated memory play ignores external invalidations. Removed queued Web Locks from runtime to eliminate unsolicited ownership transitions; CAS remains effective even without BroadcastChannel.
- Introduced generation-scoped initialization, cancellation, stale callback guards, corruption/read-failure differentiation, concurrent migration reread and revision-bound recovery reset.
- Synchronous single-action admission prevents duplicate draw, write and settlement; controls become inert without resetting the cube.
- All official gameplay, art, gunmetal CSS, and 2,000 ms dice animation unchanged. Two baseline storage tests updated to match the safe policy; real browser regressions retain the original storage claims. 40 Node tests and 19 Chromium checks passed.
- GitHub/Railway standalone source export, no deployment, tag or GitHub push. Docker image build/run and Railway staging still outstanding.

## v1.2.0 — production readiness and final stabilization (candidate)
No gameplay rule, probability or face mapping changed. Customer Rulebook V1.23 remains authoritative.

### Storage and concurrency
- Battle state now lives in a transactional IndexedDB store; the revision check and the write happen inside one readwrite transaction, so two tabs can never both commit the same revision.
- Every state carries a `rev` counter. A write whose expected revision no longer matches is refused as a conflict and the tab becomes read-only, offering "Load the newer battle" or explicit isolated play. No silent overwrite of a newer battle.
- Versioned migration: V1.0/V1.1 saves (schema 1) are upgraded to schema 2 on read, and a localStorage battle is imported into IndexedDB once. Valid saves are never deleted.
- Web Locks still grant a single writer slot; BroadcastChannel invalidates a stale tab as soon as another tab writes.
- Fallback chain: IndexedDB → revision-checked localStorage → isolated in-memory play with a visible warning. Storage denial, quota errors and corrupt data each get their own message and recovery action, and nothing is merged with persisted state.
- Initialization is bounded: a 4 s guard turns an unresponsive storage layer into an explicit error state, never an indefinite spinner.

### Initialization and roll lifecycle
- All state-changing controls are inert until the battle is loaded and storage ownership is confirmed; the rules panel stays readable throughout.
- Loading, recovery and error states are explicit, with actions.
- One tap produces one cryptographic six-face outcome with rejection sampling (unchanged). Two-second three-axis tumble, deceleration and the committed final face are unchanged; the tumble resumes at the correct offset after a refresh.
- Pending rolls are persisted and settle exactly once, including interrupted animation, background tab and refresh.

### Verification additions
- Seven new regression tests (migration, revision conflict, unavailable storage, quota, gating, pending-roll recovery across a store round trip, all 18 faces). The 19 V1.1 tests are unchanged and still pass.

### Deployment
- Dockerfile: pinned node:22-alpine, `npm ci` from the committed lockfile, tests and production build inside the image, `PORT` respected, bound to 0.0.0.0, `/health` HEALTHCHECK.

### Deferred (unchanged)
Offline reopening (no service worker), sound, multiplayer networking, AI features, digital battlefield simulation. No placeholder controls were added for any of them.

## v1.1.0
- Standalone lockfile committed; Dockerfile `npm ci` valid.
- Group Charge requires a declared 2–4 member group with confirmed targets, a living Captain and a free turn; declaration cleared after resolution.
- Multi-attacker group replies name the legal original attacker for rolled counters and Counter Charge.
- Deep saved-state validation with a recovery warning.
- Cross-tab claim guard for browsers without Web Locks.
- Robotic command console visual upgrade.

## v1.0.0
- First owner review build: dice engine, combat, powers, turns, local persistence.

## ANALYTICS-01 · VIEWS (unpublished candidate, 2026-12-30)

- Merge ATOM-05 foldable, local V1.24 manual on the supplied source baseline, then add non-blocking opt-in telemetry.
- Private /views: server-side four-digit PIN gate, change PIN, logout, durable Base44 records, Amsterdam periods, live and historical visitor/battle/activity reporting, charts, retention, manual EUR expenses and CSV exports.
- No AI, speech, external analytics provider or changes to gameplay state, rules, saved battles, artwork or learning content. Player-facing consent controls use the 14 launch languages.
- Initial PIN and signing secret must be configured by the Base44 owner. No deployment or live-platform verification was performed here.

## V2.0 — production release candidate (2026-12-30)
- Persist globally unique battle identity; migrate active legacy saves through CAS without changing game state.
- Correct cookieless metrics and comparable historical periods, including historical battle status.
- Add Railway-native SQLite persistence, admin PIN, standalone API, volume guard and Docker configuration. Preserve rulebook V1.24, Learn and ATOM HELPS.
