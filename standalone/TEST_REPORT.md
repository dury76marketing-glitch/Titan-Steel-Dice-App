# TITAN STEEL V1.5 — player experience and AUDIO-01 verification
Date: 29 December 2026.

Input: TITAN_STEEL_DICE_APP_V1.3_PRODUCTION_RELEASE.zip (SHA-256 b616c0de8d50281fb90f120f05582543b39983a3abb872910b72cc5a11632e30).
Authority: Titan_Steel_Rulebook_v1.23_Customer_Edition.pdf (SHA-256 51482bb579606a8cf8ea6d4c482dca8e55c294f2c24c634b90138302cf9b614b). Printed page references are used below.

## A. Usability audit
| V1.3 finding | Player effect | V1.4 change |
|---|---|---|
| Entire companion exposed on first entry | New players face rules, controls and reserves before knowing the difference | Learn or Expert choice, rules available immediately |
| No staged onboarding or instruction | Players had to deduce when and why to roll | Four sequential levels, 12 lessons and stage-appropriate interactive exercises |
| Current turn and reacting player easily confused | Wrong person might roll a counter or Power die | Current-action guidance explicitly identifies the acting player and next step |
| Disabled Special Powers die unexplained unless tapped | Users may assume it is broken | Explicit availability after Energy Absorption; omitted in early training |
| Result area retains old outcome as though actionable | Confusion over whether result is resolved | Last result marked completed, empty result panel removed |
| Every ordinary power and upgrade visible even with no tokens | Long scroll and competing controls | Compact energy summary, owned powers shown when opened, all powers available on demand |
| Initial setup buried among game systems | Players risk using wrong army/mode defaults | Battle setup visible above the dice before first action; hands-on setup in training |
| Group, losses and log compete with routine dice rolls | High cognitive burden | Secondary controls remain in labelled disclosure panels |
| Long rules list only at bottom | Hard to find rule during play | Dedicated searchable Rules screen with printed page references |
| Training must not change paid-for official game rules | Unsafe to lock required real-game response paths | Practice uses separate memory state, fixed disclosed outcomes, same reducer; Expert always fully unlocked |

## B. Manual-aligned curriculum
The manual's Start Here page places preparation first, basic rules (pp. 9–18) second, fields, links and powers (pp. 19–35) third and optional hazard maps (pp. 36–39) last. V1.4 subdivides the tactics chapter so power collection is introduced only after energy fields and group tactics.

| Level | Printed manual pages | Lessons / practice |
|---|---|---|
| 1 — Basic combat | 3–9, 11–18 | Equipment/setup/suggested two Standard armies; 3 AP and movement; legal Attack versus Fire; damage or Push; Evasion; Charge without a die; counters and eligible repair; end turn |
| 2 — Energy Fields & formations | 19–28 | Damage/Shield combination, Targeting, Repair timing/expiry; 2–4 linked robots, living Captain, field anchor; shared roll, distinct targets and selected original attacker, Counter Charge, Group Charge |
| 3 — Special Powers & upgrades | 29–35 | Absorption → collect → roll → store → spend on own turn; five ordinary powers; original-army capacity and overflow; Captain Upgrade 2/4 cost, max 6, 1 AP, Fire first, Advanced/Elite |
| 4 — Advanced battle management | 9–11, 36–39 | Optional Fire, Black Holes, Pins, solids; token drain; Captain loss, elimination, surrender, game formats, victory/draw |
| Reference | 3–43 | Searchable condensed rule summary, edition statistics, artwork, per-power explanations and page pointers. Full PDF stays separate. |

Progression: finish every lesson in one level before the next level opens. Lessons within a level unlock in order. Incorrect answers do not advance. Completed lessons can be replayed. Expert bypasses every learning gate. No school-grade score, account, cloud sync, or mandatory tutorial.

The first-battle training is guided practice rather than a simplified competitive match. Example outcomes are deliberately predetermined and identified as teaching outcomes, allowing every mechanic to be experienced. The normal Expert roller remains unbiased. Movement, range, AP, HP, fields, links and rounds are performed/tracked on the physical board, not simulated digitally. Progress is best-effort local browser storage, separately keyed from the live battle. Mid-lesson refresh restarts that lesson. No lock or restriction is applied to official live gameplay.

## C. Verification
- Clean Node 22.24.0 installation: PASS, 21 packages installed with NODE_ENV=production and --include=dev.
- Final npm test: PASS, 55/55 (all 40 V1.3 baseline tests unchanged, 15 new tests: curriculum structure, all 12 engine-driven scenarios, progress storage, live phase cues).
- Vite 8.2.6 production build: PASS, 54 modules.
- All 22 HTTP endpoints: PASS, /, /health and all 20 exact artwork responses at non-default port 18751.
- Real Chromium 158 browser verification: PASS, 19 preserved browser checks and 30 new learning/UX checks, including all 12 lessons through to completion and real battle isolation. Existing browser harness adapted only to select Expert at first launch.
- Responsive layout at 360x800, 390x844, 844x390 and 1440x900: PASS in both Learn and Expert; captured and inspected mobile views. No horizontal overflow.
- Source comparison against V1.3: all 20 public artworks, all 11 prior src/game modules, Die.jsx and useBattle.js are byte-identical. CSS/UI changes are intentional to improve usability. No new runtime dependency.
- Docker build/run, actual Railway deployment, physical iOS/Android and end-user playtesting: NOT RUN. No deployment, repository update or tag performed. Recommend supervised first-time player test before public release.

### Baseline Chromium regression log
PASS B01 atomic IndexedDB concurrent writes: one commit, one conflict
PASS B02 pending roll survives another tab and settles exactly once
PASS B03 stale cross-tab overwrite rejected
PASS B04 simultaneous legacy migration returns same authoritative save
PASS B05 malformed legacy data warned, never deleted
PASS B-layout 390x844 no horizontal page overflow
PASS B06 production cube uses 2000 ms animation
PASS B07 roll remains animated during first second
PASS B08 production roll settles near two seconds
PASS B09 production roll persisted exactly two revisions
PASS B10 reload restores resolved battle
PASS B-layout 360x800 no horizontal page overflow
PASS B-layout 844x390 no horizontal page overflow
PASS B-layout 1440x900 no horizontal page overflow
PASS B11 no page errors or external requests
PASS B12 isolated gameplay ignores external revision notification
PASS B13 isolated roll finishes without shared storage
PASS B14 live second tab becomes conflict/read-only
PASS B15 isolated second tab survives an actual external commit

### Learning Chromium verification log
PASS L01 first visit shows modes, only level 1 unlocked
PASS L02 incorrect quiz cannot advance
PASS L lesson Prepare and move
PASS L lesson Close combat
PASS L lesson Shooting and evasion
PASS L lesson Counter and absorption
PASS L03 level 2 unlocks after level 1
PASS L lesson Use the four fields
PASS L lesson One shared group roll
PASS L lesson Group Charge
PASS L04 level 3 unlocks after level 2
PASS L lesson Collect your first power
PASS L lesson Captain evolution
PASS L lesson Know the five ordinary powers
PASS L05 level 4 unlocks after level 3
PASS L lesson Hazards and energy drain
PASS L lesson Losses and end of battle
PASS L06 all levels completed and no real battle created
PASS L07 all three dice available visually in Expert
PASS L08 progress retained after switching modes
PASS L09 practice never changes saved live battle
PASS L10 return to Expert preserves saved battle
PASS L11 search finds matching Special Power
PASS L12 mode and progress survive reload
PASS L13 all lessons unlocked after reload
PASS L-layout learn 360x800
PASS L-layout learn 390x844
PASS L-layout learn 844x390
PASS L-layout learn 1440x900
PASS L14 no external calls or errors

## D. Remaining scope and release gates
The complete original PDF is not embedded (56 MB); this app supplies the condensed searchable reference and educational page pointers. Ask Atom AI/voice, automatic board simulation, cross-device multiplayer and offline reopening remain deferred. The live V1.3 engineering protections remain unchanged. Actual Docker container verification and a hosted staging smoke test require separate execution. No public deployment authorized or performed.

## E. V1.5 — AUDIO-01 verification (current state)
Everything in A–D still holds: no rule, probability, face mapping, artwork, layout or storage behaviour changed in V1.5. The only additions are the six sound cues, the audio controller, the preference and its two controls.

### E1. Automated tests
| Command | Result |
|---|---|
| `npm test` (`node --test tests/*.test.js`) | 194 tests, 194 pass, 0 fail |
| `tests/engine.test.js` | 26 pass |
| `tests/learn.test.js` | 15 pass |
| `tests/session.test.js` | 14 pass |
| `tests/audio.test.js` | 32 pass (A01–A32) |
| `tests/alerts.test.js` | 12 pass (B01–B12) |
| `tests/atom.test.js` | 44 pass (30 reviewed FAQ checks plus corpus, validation, lookup, endpoint and admission regressions) |
| `tests/i18n.test.js` | 25 pass (L01–L25) |
| `tests/guest.test.js` | 10 pass (G01–G10) |

Audio coverage: all six files present and non-empty; local paths only, no external URLs; enabled by default with lazy loading; rolling cue starts once and loops; rapid taps and rerenders never duplicate it; settlement stops the roll, clicks, then plays one outcome cue; Special Powers settle with the click only; settlement is exactly once per roll id; stale or recovered results stay silent; blocked rolls start no cue; disabling silences immediately and clears queued cues; re-enabling resumes from the next event without replay; the preference persists separately from the battle and reloads; unavailable storage keeps it for the session; a rejected `play()` never throws; a missing asset keeps gameplay running silently; `stopAll` silences background returns; a new roll during the settle sequence drops the stale cue; unlock primes every element silently inside the gesture; every die face maps to the intended cue; audio never changes gameplay, randomness or energy; separate controllers never share a roll id; `cueFor` covers the six special faces and the settle fallback; a die tap starts the tumble cue and the admitted roll adopts it without a restart; turning the switch on gives one confirmation click and never starts the tumble; a refused prime leaves no cue muted.

### E1a. V1.5.1 playback fix
The first build of the audio layer could be silent with the switch ON. The first gesture muted and played all six cues to prime them; when that overlapped the first roll the tumble played muted and was paused by the priming cleanup, and a refused priming play left the element `muted = true` with nothing clearing it. The tumble now starts inside the tap, every cue forces `muted = false` before playing, priming restores the mute state on success and on failure, and a refused playback is shown as a note under the switch instead of silent failure. A24–A26 cover the three paths.

### E2. Production build
`npm run build` in `standalone/` succeeds (Vite, 217 ms; entry bundle 266.14 kB, gzip 84.32 kB). Vite copies the six cues into `dist/titan/audio/` as part of the public directory. The built bundle contains the single runtime-composed path `audio/<cue>.mp3` under `/titan/`; a scan for `http(s)://…mp3` returns no matches, so no cue is fetched from a third-party host.

### E3. HTTP delivery of the cues
Static server (`standalone/server.js`, `PORT=4631`) over the built `dist`:

| Request | Status | Content-Type | Bytes |
|---|---|---|---|
| `/` | 200 | `text/html; charset=utf-8` | — |
| `/titan/audio/roll.mp3` | 200 | `audio/mpeg` | 16,748 |
| `/titan/audio/settle.mp3` | 200 | `audio/mpeg` | 1,964 |
| `/titan/audio/hit.mp3` | 200 | `audio/mpeg` | 3,116 |
| `/titan/audio/counter.mp3` | 200 | `audio/mpeg` | 3,116 |
| `/titan/audio/evade.mp3` | 200 | `audio/mpeg` | 2,732 |
| `/titan/audio/absorb.mp3` | 200 | `audio/mpeg` | 3,884 |
| `/titan/audio/none.mp3` | 404 | `text/plain` | — |

The server's MIME map gained `.mp3: audio/mpeg`; previously the cues would have been served as `application/octet-stream`. A missing file returns 404 rather than falling back to `index.html`.

### E5. V1.5.2 — AUDIO-02 reward alerts
Executed:
| Acceptance item | Where | Result |
|---|---|---|
| Each of the five ordinary faces credits and alerts once | B01 | pass |
| Ordinary reserve full | B02, B10 | pass |
| Upgrade +2 award | B03 | pass |
| Upgrade +1 at five | B04 | pass |
| Upgrade meter full | B05 | pass |
| Elite Captain and destroyed Captain | B06 | pass |
| Recipient is the collecting defender, not the active player | B07 | pass |
| Non-special dice earn nothing | B08 | pass |
| Duplicate settlement | B09 | pass |
| Recovered roll, missing or mismatched snapshot, unknown face | B11 | pass |
| Classification never mutates state or snapshots | B12 | pass |
| Alert plays once after the click | A27 | pass |
| Newer roll cancels a queued alert | A28 | pass |
| Older settlement never sounds after a newer settlement | A29 | pass |
| Disable drops queued alerts and blocks new ones | A30 | pass |
| Priming never plays while disabled | A31 | pass |
| Only the two reward cues are accepted | A32 | pass |
| Missing file, refused play, refused prime, mute never sticks | A15, A16, A26 | pass |
| Rapid roll/settle cycles, exactly-once settlement | A05, A08, A24 | pass |

Not run: real-browser timing of the chime against the 2,000 ms animation, subjective listening levels and distinction between the two chimes (owner review required), the Learn practice switch at 360×800, 390×844, 844×390 and 1440×900, Chromium harnesses, clean `npm ci`, Docker, hosted staging. No deployment, tag, GitHub migration or Railway work; no source ZIP was produced from here.

Cue delivery: `energy-earned.mp3` 200 `audio/mpeg` 4,013 B and `upgrade-earned.mp3` 200 `audio/mpeg` 5,685 B from the built static server, and `energy-earned.mp3` 200 from the app's own dev server. The six AUDIO-01 files are unchanged in size (roll 16,748 · settle 1,964 · hit 3,116 · counter 3,116 · evade 2,732 · absorb 3,884 B) and were not rewritten.

### E19. V1.9.2 — Mandatory setup before a battle
| Check | Result |
|---|---|
| Root cause | Setup was a collapsed live-editing row that committed each change, put factions after the edition as dropdowns, and disappeared at the first roll, leaving the default physical tracker |
| Fix | Open startup panel with tracker choice, faction logo cards, edition chips, one Start battle commit (`begin`) |
| Rendered checks | 20 / 20 (`standalone/tests/verify-setup-render.mjs`, Vite SSR of the real components) |
| Full suite | 236 tests, 236 pass, 0 fail |
| Production build | Success (370 ms) |
| Dictionaries | "Start battle" and "Edition" in all 29 locales, key parity intact |

Not verified from here: the same flow on a real device. The published site sits behind the platform login, so no logged-in screenshot was taken.

### E18. V1.9.1 — Energy panel integration
| Check | Result |
|---|---|
| Baseline | 232 / 232 |
| Full suite after | 236 tests, 236 pass, 0 fail |
| New checks | A16 Nano heals once, one token; A17 no resurrection, physical untouched; A18 upgrade resolves into the card, edition preserved, no double spend; A19 Fire during upgrade, no resurrection, tokens kept |
| Production build | Success (407 ms) |
| Responsive | Static stylesheet audit at 360 / 390 / tablet / desktop; 44 px controls, no fixed width above the smallest viewport. No screenshots taken. |

Not verified from here: the panel on a real device, and tracker history sentences remain English.

### E17. V1.9 — Digital army & damage tracker
| Check | Result |
|---|---|
| Baseline | 217 / 217 |
| Full suite after | 232 tests, 232 pass, 0 fail |
| New checks | A01–A15 (rosters for 12 faction/edition pairs, 60 cards + 4 logos on disk, damage/repair/removal, captain loss, undo, marks/fields, turn start, Nano, evolution, physical default, reducer commits, captain flag, 29 locales) |
| Assets | 75 files under `public/titan/factions/` (15 MB), deterministic paths, all referenced cards present |
| Production build | Success, 1 068.35 kB (gzip 340.53 kB) |
| Pre-existing flake | D06 chi-square failed once at 15.45 (threshold 15.09) and passed on rerun; unrelated to this change |

Not verified from here: visual layout at 360/390 px and desktop (no browser run), Nano/evolution wiring into the Energy panel (implemented in the domain, not yet surfaced), tracker history text (English only).

### E16. V1.8.2 — voice input repair
| Check | Result |
|---|---|
| Root cause | Microphone requested only inside recognition; denials ended with no message |
| Fix | Explicit microphone probe before listening, error mapping, live partial transcript, state reset |
| Error codes covered | denied, no-speech, audio-capture, network, aborted, unknown |
| Messages | All five in 29 locales (`voiceErrors.js`) |
| Full suite | 217 tests, 217 pass, 0 fail |
| Production build | Success, 1 030.26 kB (gzip 326.58 kB) |

Please retest on the published site in a normal browser tab; inside an embedded preview the microphone is usually blocked by the host page, and Atom now says so instead of doing nothing.

### E15. V1.8.1 — Free browser voice
| Check | Result |
|---|---|
| Baseline | 208 / 208 |
| Full suite after | 216 tests, 216 pass, 0 fail |
| New checks | BV01–BV08 (support detection, locale-first robotic voice, delivery profile, speak/cancel, dictation, no network, 29-locale labels) |
| Network in voice path | None; BV07 fails the build if a fetch or URL appears in the voice module |
| Credits spent on speech | 0 |
| Production build | Success, 1 014.64 kB (gzip 320.63 kB) |

Not verifiable from here: audible output on a real device. Tap Listen on a phone and a computer to confirm the voice character.

### E14. V1.8 — Atom voice layer
| Check | Result |
|---|---|
| Baseline | 198 / 198 passing (V1.7.4) |
| Full suite after | 208 tests, 208 pass, 0 fail |
| New checks | V01–V10 voice policy, cache identity, decision matrix, cache-only playback, expiry, 29-locale labels |
| Reference recording | SHA-256 matches manifest; stored privately, not public |
| Live `POST /api/atom-voice` (reviewed answer, Dutch) | 200, `available: false`, `provider_unapproved` |
| Provider calls / credits spent | 0 / 0 |
| Production build | Success, 1 003.86 kB (gzip 316.47 kB) |

Custom voice output is not delivered: the platform gateway offers stock voices only, with no reference-audio cloning. See `V1.8_ATOM_VOICE_REPORT.md` for the approvals needed.

### E13. V1.7.4 — reviewed answers in 28 languages
| Check | Result |
|---|---|
| Translation file | `src/i18n/content/faq-translations.json`, 28 locales × 32 answers, 425 KB, stored locally |
| Coverage | FT01 all 28 locales, every id, no short or placeholder values |
| Quality guards | FT02 no English duplication and official terms kept; FT04 long numbers kept |
| Authority | FT03 reviewed English answers and page citations unchanged |
| Display | Atom shows the localized reviewed answer; raw excerpts stay English |
| Full suite | 198 tests, 198 pass |
| Standalone build | Success, 995.66 kB (gzip 312.62 kB) |

Not yet translated: the 12 Learn Mode lessons and the 43-page rulebook library.

### E12. V1.7.3 — Atom live repair and fixed guidance
| Check | Result |
|---|---|
| Root cause | Provider called without a thread id; every live answer failed in ~5 ms |
| Live Dutch question | 200, `kind: ai`, grounded answer, page 36 |
| Live German question | 200, `kind: ai`, pages 18 and 43 |
| Repeat Dutch question | 200, `kind: ai`, identical answer in 305 ms (cache hit, was 2 286 ms) |
| Cache key | `1.24:language:length:hash`; a V1.23 key cannot match |
| Guest throttling | Unchanged: 8/session, 25/user/day, 300/day global, kill switch |
| Fixed guidance | 6 phase strings in all 29 locales, wired to the dice tray |
| New checks | GD01–GD04 (all locales present, no English duplication, no placeholders, phase keys) |
| Full suite | 194 tests, 194 pass |
| Standalone build | Success, 569.66 kB (gzip 177.19 kB) |

Still English: 12 lessons, 43-page rulebook, 35 FAQ answers, result explanations, battle history. See `LANG-02_STATUS.md` for the scale and order of work.

### E11. V1.7.2 — Rulebook V1.24 synchronization
Executed:
| Check | Result |
|---|---|
| Full suite | 190 tests, 190 pass, 0 fail |
| New rulebook cases | 10 (R01–R10) in `tests/rulebook124.test.js` |
| Page import | 43/43, `v1.24-p01`…`v1.24-p43`, sequential, unique, non-empty |
| Old V1.23 exclusion | No `1.23` in any page body or native text |
| Amendments | 10 rules indexed, every cited page inside 1–43 |
| Reviewed answers | 35 answers valid; Ring-Out, Push, Group, Captain loss and victory match V1.24 |
| Standalone build | Success, 551.66 kB (gzip 169.11 kB) |
| Live `POST /api/atom` "What is a Ring-Out?" | 200, `verified`, pages [8,12,18,38,43] |
| Figures | `individual_ring_out.webp` 55 458 B, `group_ring_out.webp` 58 252 B, unmodified |

Not applicable: physical board position adjudication (the app tracks no coordinates). Not run: a live non-English model answer, browser matrix at 360×800 / 390×844 / landscape / desktop, screen-reader output, clean `npm ci`, Docker, hosted staging. No publish, no GitHub, no deployment.

### E10. V1.7.1 — all 29 dictionaries and guest Atom access
Executed:
| Check | Result |
|---|---|
| Full suite | 178 tests, 178 pass (168 previous + 10 guest/caching) |
| Standalone build | Success |
| Dictionary parity, all 29 languages | Pass (58 keys each, placeholders intact, brands preserved) |
| `POST /api/atom-session` (anonymous) | 200, issued a real session id, `live: true` |
| `POST /api/atom` with that session, Dutch question | 200, `kind: reference` — the provider path fell back to the local answer |

Language matrix (interface dictionary): English full; Dutch, German, French, Spanish hand-written (`reviewed`); the other 24 machine pre-generated locally (`generated`, marked in the selector). Every language is selectable; none is claimed as human-validated.

Still English in every language: the 12 Learn lessons and their questions, the 43-page rules library, the 30 FAQ answers, result and action-phase guidance, energy/group panels, confirmation dialogs and battle history.

Not run: a confirmed live provider answer in any language (the one attempt fell back), browser layout with long translations and RTL text at 360×800, 390×844, landscape and desktop, screen-reader output, clean `npm ci`, Docker, hosted staging. No deployment, publish, tag or push; no source ZIP produced from here.

### E9. V1.7.0 — LANG-01 language layer
Executed:
| Check | Result |
|---|---|
| Full suite | 168 tests, 168 pass (143 previous + 25 LANG-01) |
| Standalone build | Success, entry 356.96 kB (gzip 116.22 kB) |
| `POST /api/atom` with `{question:"captain upgrade", language:"de"}` | 200, `kind: verified`, pages [29, 35] |
| Dice probabilities and engine | Unchanged, no `src/game` change in this phase |

Language status: **1 full (English), 4 preview (Dutch, German, French, Spanish), 24 registered and planned.** Preview covers the opening screen, navigation, setup, dice labels, sound switch and Atom chrome; Learn lessons, the rules library, result and action-phase guidance, energy/group panels, dialogs and battle history are still English and are the next translation block.

Not run: real-browser layout with long translations at 360×800, 390×844, landscape and desktop, RTL rendering of Arabic/Hebrew, screen-reader output, and a live Atom answer in a non-English language (no signed-in session and no provider call was exercised). Clean `npm ci`, Docker and hosted staging remain outstanding. Nothing was deployed, published, tagged or pushed, and no source ZIP was produced from here.

### E8. V1.6.0 — Ask Atom (ATOM-01/02)
Executed:
| Check | Result |
|---|---|
| Full suite | 143 tests, 143 pass (99 audio/game + 44 Atom) |
| Standalone build | Success, entry 337.78 kB (gzip 109.49 kB) |
| `POST /api/atom`, anonymous, reference question | 200, `kind: reference`, pages [39, 14, 41], no provider call |
| `POST /api/atom`, reviewed question | 200, `kind: verified`, pages [29, 35] |
| `POST /api/atom`, 501-character question | 400 `Invalid question` |
| Atom portrait in the standalone build | Present at `titan/atom/atom-head.webp` |
| Game engine untouched by Atom | No `src/game` change in this phase |

Not run: a live provider answer (no signed-in session available here), keyboard and screen-reader checks, 360×800 / 390×844 / landscape / desktop screenshots, a question asked during an active roll in a real browser, clean `npm ci`, Docker, hosted staging. Guest live AI is blocked by configuration, not by failure; guests keep the local answers. No source ZIP was produced from here and nothing was deployed, published, tagged or pushed.

### E7. V1.5.4 — tumble cue at 30% of the previous level
The rolling whoosh was cut to 30% of its v1.5.3 level (peak 0.0198 of full scale, from 0.066) and moved to a new file name, `roll-quiet.wav`, so a cached older file cannot play instead. The resolver now maps a cue to its full file name. Verified: 99 tests pass, standalone build succeeds, `roll-quiet.wav` 200 `audio/wav` 70,604 B from the built server and from the app's dev server, `roll.wav` removed. Perceived level still needs the owner's ears.

### E6. V1.5.3 — tumble cue replaced
The supplied rolling loop was replaced with `roll.wav`, a 1.6 s soft whoosh synthesized locally (filtered noise, gentle cutoff sweep, silent ending so the loop never repeats audibly), then reduced to 30% of that first level at the owner's request: peak 0.066 of full scale, verified by reading the written samples back. The resolver picks the extension per cue (`AUDIO_EXT`), the static server serves `.wav` as `audio/wav`, and `roll.wav` was verified at 200 `audio/wav`, 70,604 B from the built server and from the app's dev server. `roll.mp3` remains on disk, unreferenced. Suite: 99 tests, 99 pass; standalone build succeeds. The subjective balance of the new whoosh still needs the owner's ears.

### E4. Not verified here
Real-device and real-browser behaviour (autoplay policy prompts, cue timing against the 2,000 ms animation on low-end phones, iOS silent switch, background-tab return, Bluetooth latency), responsive setup layouts at 360×800, 390×844, 844×390 and 1440×900 with the switch present, a clean `npm ci`, the Docker image build/run, and a hosted staging smoke test. Browser harnesses (`tests/browser_regressions.py`, `tests/learn_browser.py`) accept a configurable base URL but were not executed in this environment. No deployment, tag, GitHub push or Railway work was performed.
