# TITAN STEEL — LANG-02 FINAL / ATOM-04 consolidated source import
30 December 2026

## Scope and completion
- Official Customer Edition V1.24 remains the single active source: 43 English page records, original source PDF fingerprint 172aab406108c596e24ea5a6fb79af9d128be0c8ff2bfb8365beec5e01f3f1cd.
- 430 remaining page records translated in ten locales here in ChatGPT, in parallel, with no Base44 credits and no external translation provider. Combined with earlier German, Italian, Dutch records: 559/559 non-English; 602/602 with English.
- All 14 launch codes: en, nl, de, fr, es, it, pt, pl, sv, da, nb, tr, el, ar. Portuguese is European Portuguese; Norwegian is Bokmål. The 15 deferred locales are not altered.
- All 559 localized records pass the offline gate: exact page IDs, complete page set, exact digit-token multiset, source coordinate and URL preservation, official terminology and non-English-body check.
- Earlier Italian 1–17 and Dutch 5–8 were checked; 13 Italian and 2 Dutch pages corrected to restore diagram labels, numeric examples, protected terms and clarity. Corrected Italian p13 Push direction and p16 defense-roll wording; Turkish p7 elimination and Spanish p18 Push direction clarified. Original English construction labels GLUE/FOLD coexist with translated labels for clarity.
- Original diagram graphics remain unchanged. Extracted text labels are linearized, not a reconstruction of graphical positions. Original customer PDF is not being reissued as translated PDFs; this release localizes app page records. Independent native-language human review remains pending.
- Consolidates ATOM-04 construction source upgrade: 8 topics x 14 launch locales (112/112), original pages 5–8 illustrations, offline FAQ aliases, and local Atom search. Existing Learn Mode: 168/168 lesson records (12 x 14); FAQs: 448/448 question and answer records including English. Interface launch set: 14/14.
- Three local Atom status strings (invalid, unknown, reference) in each launch language; no runtime translation, AI provider or speech service introduced. Existing client-side lookup and route with empty provider configuration remain. English fallback note displayed only when an excerpt actually lacks a localized page. Arabic excerpt direction set to auto.
- No changes to gameplay mechanics, dice odds, saved games, storage, credentials, entities, faction artwork, physical/digital marker selection, Learn lessons, FAQ answers, deferred dictionaries or canonical English rulebook.
- No publish/deployment/migration; all actions local.

## Verification performed locally
- 559 localized pages passed page-level validation, including the 21 older records. English corpus compared exactly against app authority; canonical English source JS byte-for-byte unchanged.
- 337/337 automated tests passed (332 prior plus 5 new). L23 updated to represent new local excerpt behavior instead of requiring stale English-only notice. Exact page and numeric/coordinate integrity, launch coverage, status messages, multilingual page search and complete construction/lesson/FAQ coverage tested.
- 25/25 rendered-interface checks passed.
- npm run lint: succeeded.
- Standalone production build: succeeded. Build emitted a chunk-size warning (JS 2.16 MB uncompressed, 692 kB gzip).
- Local Base44 production build (npm run build): succeeded. App ID/base URL environment not configured here, so no deployed API integration verified. Warnings include large bundle and plugin sourcemap warning; no production deployment occurred.
- Chromium startup journey attempted; failed before launching because the executable referenced by /usr/bin/chromium is missing. Real-browser interaction, Arabic RTL visual fit, 360/390px devices and published-site checks are NOT verified.
- Specific retrieval probes passed for Dutch, French, German, Spanish and Arabic using tokens present in the localized page set. Retrieval remains lexical, not a general AI translator; arbitrary paraphrases are not guaranteed.

## Import
Use IMPORT_MANIFEST.json to compare each path against the exact roll(9) baseline, the prior ATOM-04 state, or its already-final bytes. A null before-hash means no file should exist. An unexpected hash is a conflict: stop rather than overwrite newer changes. Import only manifest-declared source paths; verification/ and portable data are supporting evidence, not application paths. The original source stays authoritative. Snapshot first. No publish.
