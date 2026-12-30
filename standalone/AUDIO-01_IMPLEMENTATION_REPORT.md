# AUDIO-01 / AUDIO-02 — Implementation report
TITAN STEEL Dice App V1.4 → V1.5.2 · Gameplay sound effects, reward alerts and setup integration
Date: 29 December 2026 · Environment: Base44 project (existing app upgraded in place)

## 1. Outcome
V1.5 is the V1.4 app plus subtle robotic gameplay sound. Six supplied cues play at the moments the rulebook flow already defines: while a die tumbles, when it settles, and for the outcome the committed face actually carries. The switch lives in New Game setup and in the in-game settings panel; the main screen keeps no permanent audio control.

Nothing about the game changed. Official Customer Rulebook V1.23 rules, all three dice and their probabilities, the 2,000 ms three-axis animation, artwork, energy, upgrades, Learn Mode's four levels and twelve lessons, Expert Mode, IndexedDB storage, recovery and multi-tab protection are untouched. No deployment, GitHub migration or Railway work was performed.

## 2. What was added
| File | Role |
|---|---|
| `public/titan/audio/roll-quiet.wav` | Rolling cue: soft 1.6 s whoosh synthesized locally, now at peak 0.0198 (V1.5.4). The supplied `roll.mp3` stays on disk, unreferenced |
| `public/titan/audio/settle.mp3` | Short settle click after the face is committed |
| `public/titan/audio/hit.mp3` | Attack face outcome |
| `public/titan/audio/counter.mp3` | Counterattack face outcome |
| `public/titan/audio/evade.mp3` | Evasion face outcome |
| `public/titan/audio/absorb.mp3` | Energy Absorption face outcome |
| `src/game/audio.js` | Shared controller: cue selection, preference, playback, priming, stop, failure handling |
| `src/components/titan/useAudio.js` | React binding: single controller instance, gesture unlock, preference state, roll/result coordination |
| `src/components/titan/SoundSwitch.jsx` | `Gameplay Sound Effects` ON/OFF control (speaker icon, cyan-enabled state) |
| `standalone/tests/audio.test.js` | 23 regression tests (A01–A23) |
| `standalone/server.js` | `.mp3 → audio/mpeg` MIME entry for the standalone static server |

Integration points: `SetupFields.jsx` and `NewGame.jsx` (setup switch), the in-game settings panel, `TitanApp.jsx` (mode changes stop audio), `LearnMode.jsx` and Expert gameplay (roll and result events).

The controller is plain JavaScript with no React and no network access, so the standalone build keeps working without any Base44 runtime dependency.

## 3. Cue map
| Moment | Cue | Detail |
|---|---|---|
| Accepted roll | `roll` (`roll-quiet.wav`) | Soft airy whoosh at 30% of its v1.5.3 level (peak 0.0198), starts once per roll id and covers the 2,000 ms tumble; ends silent, so looping is inaudible |
| Face committed | `settle` | Played after a 180 ms delay, roll cue stopped first |
| Attack outcome | `hit` | Attack die face that deals damage |
| Counterattack outcome | `counter` | Counter face |
| Evasion outcome | `evade` | Evasion face |
| Energy Absorption outcome | `absorb` | Absorption face |
| Special Powers settlement | `settle` only | Special die settles with the click; its power choice has no extra cue |
| Blocked roll | none | An illegal or unavailable roll never makes a sound |

Volume 0.35, deliberately below gameplay-forward levels. Cue selection is a pure function of the committed result (`cueFor`), so a recovered or stale result cannot produce a sound.

## 4. Timing with the two-second animation
The rolling cue starts when the roll is admitted, not when the button is pressed, so blocked rolls stay silent. Settlement fires the click and outcome in the same tick the reducer commits the face; the animation itself is unchanged at 2,000 ms. A refresh mid-tumble resumes the animation at its correct offset and does not replay a cue for a roll already settled.

## 5. Preference
Key `titan-steel-audio`, value `{ enabled: boolean }`, in device-local storage. Enabled by default. It is stored separately from battle state, so a new game, a battle reload or a recovered session never changes it, and clearing a battle never clears the sound choice. When storage is unavailable the choice still applies for the session and simply is not remembered.

## 6. Autoplay and failure handling
Browsers refuse audio before a gesture. The first user interaction primes all six elements silently (volume 0, muted, paused) so the first real roll plays without a delay or a rejected promise. A rejected `play()` is caught, reported to the controller and never interrupts gameplay; a missing or corrupt file leaves that cue silent while everything else continues. Disabling the switch silences immediately and drops queued cues; re-enabling resumes from the next event and never replays the past. Switching between Learn and Expert, or leaving the battle, stops active audio.

## 7. Verification performed
| Check | Command | Result |
|---|---|---|
| Full test suite | `npm test` in `standalone/` | 81 tests, 81 pass, 0 fail |
| Baseline preserved | `engine` 26, `learn` 15, `session` 14 | 55 pass, unchanged |
| Audio suite | `tests/audio.test.js` | 26 pass (A01–A26) |
| Production build | `npm run build` | Success; entry 266.70 kB, gzip 84.42 kB |
| Cue delivery | static server over `dist`, `PORT=4631` | Six cues 200 `audio/mpeg`; `/` 200 `text/html`; missing cue 404 |
| Local-only assets | bundle scan | Runtime path `audio/<cue>.mp3` under `/titan/`; zero `http(s)://…mp3` matches |

Cue sizes as served: roll 16,748 B · settle 1,964 B · hit 3,116 B · counter 3,116 B · evade 2,732 B · absorb 3,884 B.

## 8. Not verified
Real-browser and real-device behaviour: autoplay prompts on first visit, cue timing against the animation on low-end phones, iOS silent switch and volume, background-tab return, Bluetooth latency. Responsive setup layouts with the switch present at 360×800, 390×844, 844×390 and 1440×900. A clean `npm ci`, the Docker image build and container run, and a hosted staging smoke test. The Chromium harnesses accept a configurable base URL but were not executed in this environment.

## 8a. V1.5.1 playback fix (reported: switch ON, dice thrown, silence)
Two defects in the priming step, both fixed:
1. **The first roll was muted and then cut.** The first gesture muted and played all six cues to unlock audio. When that priming overlapped the first roll, the tumble cue played on a still-muted element and the priming cleanup then paused it. The tumble now starts inside the die tap, where the browser grants audio, and the admitted roll adopts that running cue (`kickRoll` + a pending id) instead of restarting it.
2. **A refused prime muted the cues permanently.** If the priming `play()` rejected, the element kept `muted = true` and nothing ever cleared it, so every later cue stayed silent. `fire()` now sets `muted = false` before every cue, and priming restores the mute state on success and on failure.

Also added: one confirmation click when the switch is turned on, and a visible note under the switch when the browser refuses playback, so a blocked browser is reported rather than silent. Tests A24–A26 cover the tap-started cue and its adoption, the confirmation click, and a refused prime leaving no cue muted. Suite: 81 tests, 81 pass; production build succeeds.

## 9. AUDIO-02 — energy and Captain Upgrade alerts (V1.5.2)
### 9.1 Assets
`public/titan/audio/energy-earned.mp3` (4,013 B) and `upgrade-earned.mp3` (5,685 B) added through the existing relative-safe resolver and shared controller. Volume unchanged at 0.35, no music, no external audio. The six AUDIO-01 files were not rewritten. Listening level and the subjective distinction between the two chimes need the owner's ears; nothing here certifies them.

### 9.2 Event contract
| Event | Cue | Detail |
|---|---|---|
| Ordinary Special Power token actually credited | `energy-earned` | Once per roll, five ordinary faces, only when the reserve grew |
| Captain Upgrade credited (1 or 2) | `upgrade-earned` | Once per roll; a +2 award is one chime |
| Forfeit: ordinary reserve full, upgrade meter full, Elite or destroyed Captain | none | Zero delta, so zero alert |
| Declined or illegal roll, spending, Pins, migration, reset, hydration, recovery | none | No commit means no classification |

Classification lives in `src/game/alerts.js`: `reservesOf(state, playerId)` snapshots the real reserves, and `rewardAlert({result, before, after})` compares the committed roll's before/after for `result.attacker` — the actual recipient, which for a collected power is the defending player, not the active one. The helper is pure, reads no log text, and never infers a reward from the face alone. It is called from the same commit path the UI already uses, after `settle`; the engine is untouched.

### 9.3 Timing and controller
After the final face is visible the roll audio stops, the settlement click plays, the AUDIO-01 outcome cue follows (special die: click only), then the reward chime at `ALERT_DELAY` (460 ms). A generation token is bumped by every accepted roll and settlement, so an older settlement timer or queued alert can never sound after a newer roll. Every pending callback is cleared on a new roll, reset, mode switch, unmount, background, disable and session invalidation. Priming is skipped while sound is off, and a refused unlock cannot pause or mute a newer real playback.

### 9.4 Settings and Learn mode
The same `Gameplay Sound Effects` switch is used in New Game, in-game Settings and now in Learn practice (a Settings panel that does not touch lesson progress), with the shared preference and toggle passed through `LearnMode` → `Practice` → `SetupFields`. Practice reward sounds follow the same contract on practice commits only and never touch a saved battle. No control was added to the main screen.

### 9.5 Verification
99 tests pass: 55 baseline engine/learn/session, 32 audio (A01–A32), 12 reward alerts (B01–B12). Standalone build succeeds (entry 267.81 kB, gzip 84.80 kB). Both new cues are served as `audio/mpeg` from the built static server (4,013 B and 5,685 B) and `energy-earned.mp3` from the app's own dev server. Not run: real-browser timing and listening checks, the Learn switch at four viewports, Chromium harnesses, clean `npm ci`, Docker, hosted staging. No deployment, tag, GitHub migration or Railway work, and no source ZIP was produced from here.

## 10. Scope discipline
No faction, networking, AI, offline-reopening or board-simulation work was started. No placeholder control was added for anything deferred. The only behavioural surface added is sound, and it can be switched off in two places without touching a battle.
