# Local-first Studio

[![Local-first checks](https://github.com/damnsunnyy/Portfolio/actions/workflows/local-first-checks.yml/badge.svg?branch=main)](https://github.com/damnsunnyy/Portfolio/actions/workflows/local-first-checks.yml)
[![Pages deployment](https://github.com/damnsunnyy/Portfolio/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/damnsunnyy/Portfolio/actions/workflows/deploy.yml)

Seven distinct, browser-only workbenches inside the Portfolio site. Each has its own visual accent, focused workflow and locally stored records. No account, API key, paid service, framework bundle or application server is required.

## The workbenches

| App | Purpose | Standout workflow |
|---|---|---|
| [LocalVault](./LocalVault/) | Personal finance | Monthly income/outflow summary, spending target, CSV and JSON backups |
| [HireLens](./HireLens/) | Job search | Application pipeline, follow-up dates, role-description keyword comparison |
| [StudyOS](./StudyOS/) | Learning | Notes, flashcards with active recall, 25-minute focus and 5-minute break timer |
| [ShopLocal](./ShopLocal/) | Local commerce | Product catalogue, stock-aware basket and WhatsApp order draft |
| [HealthDesk](./HealthDesk/) | Daily routines | Water, sleep and movement logs with daily target progress |
| [EventPort](./EventPort/) | Events | Event schedule, local RSVP toggle and calendar invitation export |
| [CodeCanvas](./CodeCanvas/) | Development | HTML/CSS/JS playground, starter templates, isolated preview and copy action |

## Shared capabilities

- Seven different layout compositions, individual app icons, and a warm editorial visual system with app-specific accent colours.
- Light/dark appearance preference shared across the suite.
- Create, edit, delete, search, filter and sort records.
- Browser-local persistence with migration from the previous v1 storage keys.
- JSON backup/restore and CSV export.
- Import validation and a 2 MB file-size limit.
- Keyboard focus states, accessible labels, live status messages and reduced-motion support.
- Versioned service-worker caching with a deployment-path-aware base URL.
- No remote font dependency or third-party analytics.

## Privacy and boundaries

Records stay in the current browser profile and are not synced to another device. Clearing browser/site data can erase them; export a backup first. The JSON backup belongs to the app that created it.

HireLens performs simple keyword overlap, not an ATS-grade or hiring prediction. HealthDesk is a routine log, not a medical record or medical advice. ShopLocal prepares a message only; it does not process payments or verify stock externally. EventPort stores RSVPs only in the current browser. CodeCanvas executes snippets in an opaque-origin sandboxed iframe; never paste code you do not trust into any code playground.

## Run locally

From the Portfolio repository root:

```bash
python -m http.server 8000
```

Open [http://localhost:8000/local-first/](http://localhost:8000/local-first/). The service worker determines its root from its own URL, so it works both under GitHub Pages project paths and a local server.

## Checks

```bash
node --check local-first/app.js
node --check local-first/sw.js
node --check scripts/check-local-first.mjs
node scripts/check-local-first.mjs
```

GitHub Actions runs these checks on pull requests and pushes affecting this suite.
