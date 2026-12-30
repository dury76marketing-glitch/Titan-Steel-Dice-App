# TITAN STEEL V2.0 — production runtime
The official Customer Rulebook V1.24 governs gameplay. The standalone runtime preserves the Dice App (physical/digital trackers, 1v1/2v2/FFA), the ten-point introduction and question-based Learn Mode, ATOM HELPS and all 14 launch languages. No AI or speech service is required.

## Local development
Requires Node 24 (native SQLite). From repository root:
```sh
cd standalone
npm ci --include=dev --no-audit --no-fund --legacy-peer-deps
cd ..
ln -s standalone/node_modules node_modules  # only if root node_modules is absent
cd standalone
npm test
npm run build
cd ..
VIEWS_DATA_DIR=./data PORT=3000 node standalone/server.js
```
Open / for the game, /views for private reporting, /health for health. Initial PIN 1976; change it immediately. Use only a disposable database for browser regression tests. The production dashboard stores data and its signing key in a private SQLite file with WAL. No Base44 runtime dependency.

## Deployment
Use the repository-root Dockerfile and railway.json; provision a persistent volume mounted at /data, one replica and HTTPS. The server refuses to start on Railway without the expected volume. See the accompanying deployment instructions. Do not copy a live SQLite database without an appropriate SQLite backup. Existing Base44 analytics data is not included in the exported source; existing browser saves are bound to their origin.

Cookieless visitor counts are observed page loads, not people. No user identity is persisted; retention/new/returning people metrics are unavailable. Keep analytics disabled (ANALYTICS_ENABLED=false) where the collection has not been approved. The private dashboard uses an admin-only session cookie. See instructions for verification and limitations.


## V2.1 production analytics
Railway requires private DATABASE_URL. SQLite remains a local legacy/test
fallback only; a deployed Railway instance cannot silently revert to SQLite.
See root TITAN_STEEL_V2.1_RAILWAY_DEPLOYMENT.txt for owner-controlled staging,
snapshot migration, country database refresh, CDN, verification and rollback.
