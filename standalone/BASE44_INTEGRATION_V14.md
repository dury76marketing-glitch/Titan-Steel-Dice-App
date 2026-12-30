# V1.4 integration into the Base44 project

Date: 2026-12-29. Development continues in the existing Base44 project. No deployment, GitHub push, release tag or new project was created.

## 1. Backup before changes
Full working-tree archive taken before any file was replaced:
`/tmp/titan-backup-pre-v14-<timestamp>.tar.gz` (src, public, standalone, base44, root configs; node_modules excluded). The platform's own project export remains the authoritative backup.

## 2. Merged from the supplied archive
30 files, by explicit manifest (path + SHA-256 printed before copying):

- `src/game/`: `storage.js` (upgraded), `learn.js` (new), `session.js` (new)
- `src/components/titan/`: `TitanApp.jsx`, `useBattle.js`, `titan.css`, `Choices.jsx`, `DiceTray.jsx`, `EnergyPanel.jsx`, `GroupPanel.jsx`, `PlayersPanel.jsx`, `ResultCard.jsx`, `RulesPanel.jsx`, `TurnBar.jsx`, `Notices.jsx`, `assets.js`, `LearnMode.jsx` (new), `phase.js` (new)
- `standalone/`: `package.json` (1.4.0, `node --test tests/*.test.js`), `Dockerfile` (multi-stage), `README.md`, `CHANGELOG.md`, `TEST_REPORT.md`, `PRESERVED_SHA256.txt`, `tests/engine.test.js`, `tests/learn.test.js`, `tests/session.test.js`, `tests/browser_regressions.py`, `tests/learn_browser.py`

`public/titan/` needed no copy: all 20 artwork files were already byte-identical (`diff -rq` reported only the extra local `logo-ts.png`).

Root Base44 files were not touched: `package.json`, root lockfile, `vite.config.js`, `src/router.jsx`, `src/start.js`, `src/routes/index.jsx`, `src/index.css`, `tailwind.config.js`. The route still renders `TitanApp` and loads `titan.css`.

## 3. Conflicts found and how they were resolved
| Conflict | Resolution |
|---|---|
| Archive header: logo left at 48 px, mode nav right, "New game" moved into a Battle settings panel | Owner-approved header kept: centred transparent logo (up to 300 px wide, 250 px tall), V1.4 mode nav (Play / Learn / Rules) centred beneath it, full-bleed titan-blue **New Game** bar. The duplicate New game button inside Battle settings was removed so only one New Game control exists. |
| `assets.js` pointed at `brand/logo-rulebook.webp`, whose black plate clashes with the header | Kept the transparent `brand/logo-ts.png` (300x154, alpha) created for the owner and preserved it through the merge; `assets.js` points at it. The archive's original webp is retained untouched. |
| Archive lockfile version/contents vs the repository's resolved dependency tree | Regenerated `standalone/package-lock.json` from `standalone/package.json` 1.4.0 against the repository's own resolved tree: 51 entries, 51 integrity hashes, 0 unresolved edges. No dependency was added or changed. |
| SSR/hydration: `initialMode()` read `sessionStorage` inside a `useState` initializer, so the server rendered the opening choice while a returning browser rendered Expert | Mode now starts at `"choose"` and is restored in `useEffect`, so server and first client render match. No gameplay change. |
| Browser harnesses hard-coded local ports | Base URLs are now environment-driven (`TS_SOURCE`, `TS_APP`); the default local values are unchanged. |

No gameplay rule, probability, face mapping or artwork was altered. The rules engine is byte-identical to the archive: `combat.js`, `state.js`, `reducer.js`, `powers.js`, `turn.js`, `random.js`, `data.js`, `faces.js`.

## 4. Verification actually executed
| Check | Result | Evidence |
|---|---|---|
| Supplied standalone suite | PASS | `cd standalone && node --test tests/*.test.js` → **55 tests, 55 pass, 0 fail** (engine, learn, session) |
| Standalone production build | PASS | 54 modules; CSS 18.23 kB (5.09 kB gzip), JS 261.43 kB (82.63 kB gzip) |
| Base44 app build (root Vite config) | PASS | `npx vite build` exit 0 |
| Static server smoke, PORT=4601, 0.0.0.0 | PASS | `/` 200 text/html, `/health` 200 text/plain, `/titan/brand/logo-ts.png` 200 image/png, `/titan/dice/attack-hit.webp` 200 image/webp |
| Merge fidelity | PASS | `diff -rq` shows only the 7 intentional differences listed above |

## 5. Not run here (report as OPEN, not PASS)
- `npm ci --include=dev` on a clean machine: package installation is unavailable in this environment.
- Docker image build and container run.
- Playwright browser harnesses (`browser_regressions.py`, `learn_browser.py`): Playwright and Chromium are not installed here.
- Screenshots of the opening choice, each level, Expert screen and energy panel; 360/390/landscape/desktop checks in the Base44 preview.
- Physical iPhone/Android, Railway, GitHub.

## 6. Reproducible commands for independent verification
```
cd standalone
node -v                      # expect v22.x
npm ci --include=dev --no-audit --no-fund
npm test                     # 55 tests
npm run build
PORT=8080 npm start
curl -sI http://127.0.0.1:8080/health

# Browser harnesses against the built app
python -m http.server 18750 --bind 127.0.0.1        # repository root
cd standalone && PORT=18751 node server.js          # second terminal
python standalone/tests/browser_regressions.py
python standalone/tests/learn_browser.py
# Against the Base44 preview instead:
#   TS_SOURCE=<preview-url> TS_APP=<preview-url> python standalone/tests/learn_browser.py

# Docker, from the repository root
docker build -f standalone/Dockerfile -t titan-steel-dice:1.4.0 .
docker run --rm -e PORT=8081 -p 8081:8081 titan-steel-dice:1.4.0
```
