# ATOM-01 / ATOM-02 — integration report
TITAN STEEL Dice App V1.6 · Official character and rulebook text assistant
Date: 29 December 2026 · Environment: existing Base44 project, upgraded in place

## 1. What was integrated
| Added file | Role |
|---|---|
| `public/titan/atom/atom-head.webp` | Supplied official Atom head (12,156 B, transparent), served locally |
| `src/components/titan/AskAtom.jsx` | Compact character card that expands to a question form, six shortcuts, source-linked answers and a full 43-page text browser |
| `src/components/titan/atom.css` | Atom card styling, reusing the existing panel and button tokens |
| `src/atom/rulebook.js` | 43 page-numbered Customer Edition v1.23 sections, verbatim as supplied |
| `src/atom/faq.js` | 30 reviewed short explanations |
| `src/atom/knowledge.js` | Exact FAQ aliases, ranked page retrieval, local fallback |
| `src/atom/answerServer.js` | Evidence request builder, strict answer and exact-quote validation, local fallback |
| `src/atom/endpoint.js` | Bounded same-origin POST handler: method, origin, content type, 4 KB body, 501-character question, 10 s provider timeout, `no-store` |
| `src/atom/base44-provider.server.js` | Server-only provider adapter on the app's AI gateway, 400-token output cap |
| `src/atom/base44-client.js` | Browser fetch adapter for `POST /api/atom` |
| `src/atom/admission.server.js` | Kill switch plus durable daily reservation |
| `src/routes/api/atom.js` | Mounts the endpoint with admission and the provider |
| `base44/entities/AtomUsage.jsonc` | Usage reservation rows (admin-only RLS) |
| `standalone/tests/atom.test.js` | Supplied 44-test suite, unmodified |

No `src/game` file was changed for Atom: the rules engine, dice, animation, storage and audio are untouched. The mount is one component at the bottom of `TitanApp`, outside every inert game container, present in Choose, Learn, Expert and Rules. `TitanApp` takes an optional `askAtom` prop; the standalone build passes none, so it answers locally with no network call.

## 2. Local answers (always available, no provider, no credits)
Exact reviewed questions return `kind: verified` with their page numbers. Free-form questions return `kind: reference` with the best-matching pages and their source text, explicitly labelled as matching sections rather than a confirmed answer. Unknown or empty input returns `invalid` or `unknown`. The full 43-page text browser works offline and in the standalone build.

## 3. Live answers and spend control
The endpoint never calls the model unless admission returns true. Admission, in order:
1. Kill switch: the secret `ATOM_LIVE_ENABLED=off` denies everything (unset means enabled).
2. A signed-in Base44 app user must be resolvable from the request. Anonymous visitors are denied, so the public dice app keeps working for play and local help without a login wall.
3. A durable daily reservation row in `AtomUsage` is written only after both caps allow it: 25 questions per user per day and 500 per day overall. Nothing is held in memory, so the cap survives restarts and spreads across instances.

A denial, an unconfigured provider, a thrown admission error, a provider timeout (10 s), an invalid response shape, a forged or non-contiguous quote, or a `supported: false` answer all fall back to the local answer. Only a short question plus the retrieved manual sections are sent: no battle state, no player, faction or history data, no tools, no uploads, no stored chat. The provider cannot touch gameplay.

Guest live AI is therefore **BLOCKED by design** in this build: guests get the local FAQ and page lookup, never a paid model call. That is the configured behaviour, not an outage.

## 4. Verification performed
| Check | Result |
|---|---|
| Full suite (`npm test`) | 143 tests, 143 pass (99 AUDIO/game + 44 Atom) |
| Standalone build | Success, entry 337.78 kB (gzip 109.49 kB) |
| `POST /api/atom` as an anonymous visitor, reference question | 200, `kind: reference`, pages [39, 14, 41], no provider call |
| `POST /api/atom` with a reviewed question | 200, `kind: verified`, pages [29, 35] |
| `POST /api/atom` with a 501-character question | 400 `Invalid question` |
| Atom portrait delivery | Copied into the standalone build at `titan/atom/atom-head.webp` |

One justified change to a supplied file: `endpoint.js` now refuses only a *foreign* Origin and tolerates a missing one, because a proxy that strips Origin must not silently disable Atom while a genuinely cross-origin request is still refused. The supplied cross-origin test still passes.

## 5. Not verified
No signed-in session was available here, so a real provider answer was not exercised end to end; the wiring, the 400-token cap, the 10 s timeout and the validation path are in place but unproven against the live model. Browser checks (keyboard and screen reader, 360×800, 390×844, landscape, desktop, asking during an active roll) were not run in this environment. Clean `npm ci`, the Docker image and a hosted staging smoke test remain outstanding. No source ZIP was produced from here, and nothing was deployed, published, tagged or pushed.

## 6. Deferred by instruction
Voice Atom (ATOM-03): the supplied 5.825 s reference recording is not used, no text-to-speech, microphone, autoplay or clone control was added, and gameplay sound stays independent. Faction setup, languages (LANG) and any further checklist features are untouched.
