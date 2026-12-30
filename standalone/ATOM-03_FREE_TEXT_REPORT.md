# ATOM-03 — Free Text Edition

Atom now answers from the app's own files only. Nothing in Atom's interface or answer path can reach a speech service, a browser speech API or an AI model, so normal use costs zero AI credits.

## Removed from the interface
- The microphone button and browser speech recognition, including the permission probe, interim transcript, error messages and the Voice input switch.
- Read answers aloud, Listen / Stop / Replay, the two voice settings and every `speechSynthesis` call.
- The answering spinner, cancel control and the 12 s request timeout, which only existed for the network path.

Kept: the Atom character card and artwork, the text field with Ask, the six quick questions, the reviewed answer text, the English-source notice, the tappable source pages and the 43-page browser.

## Removed from the code
| File | Why |
|---|---|
| `src/atom/base44-client.js` | Browser caller of the live endpoint |
| `src/atom/base44-provider.server.js` | AI gateway adapter |
| `src/atom/admission.server.js` | Live-answer quota gate |
| `src/atom/guest.server.js`, `src/routes/api/atom-session.js` | Guest sessions and answer cache, which existed only to meter live AI |
| `src/routes/api/atom-voice.js`, `src/atom/voice.server.js`, `src/atom/voicePolicy.js` | Voice endpoint and policy |
| `src/atom/browserVoice.js`, `src/components/titan/useVoice.js`, `src/components/titan/ListenButton.jsx` | Speech synthesis and recognition |
| `src/i18n/content/voice.js`, `voiceExtra.js`, `voiceErrors.js` | Voice-only strings |

`src/routes/api/atom.js` is now a local-only handler: it validates the request and returns the local `lookup()` result. It imports nothing but the endpoint module, and the endpoint's provider hooks are never supplied, so even a direct call spends nothing.

## Kept
- All 32 reviewed V1.24 answers in all 29 languages, unchanged and stored locally.
- Keyword matching, amendment index, ranked page search and cross-references over the 43 imported pages.
- Unrestricted guest access with no registration, no session and no cap, because nothing is metered.
- Physical mode, digital tracker, dice, audio cues, Learn mode, setup, storage and every other Dice App feature.

The `AtomSession`, `AtomUsage`, `AtomCache` and `AtomVoice` entity schemas are left in place with their data untouched; nothing reads or writes them any more. `ATOM_LIVE_ENABLED` is no longer read.

## Verification
| Check | Result |
|---|---|
| Full suite | 249 tests, 249 pass, 0 fail |
| Removed cases | 20 obsolete voice cases (`voice.test.js`, `browserVoice.test.js`) |
| New cases | X01 no speech/AI surface in the interface, X02 removed modules absent, X03 endpoint imports only the local handler, X04 all 32 answers resolve locally with pages, X05 all 29 locales keep their answer, X06 unmatched question stays local, X07 length guard, X08 endpoint answers with `fetch` disabled, X09 knowledge modules make no request, X10 app entry no longer passes a live function |
| Rendered checks | 25 / 25 |
| Production build (standalone) | pass |
| AI or speech calls per normal use | 0 |

Not changed: game rules, dice, tracker, lessons, setup, storage, artwork. Not verified here: a signed-in browser run of the published site.
