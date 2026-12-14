# Local-first suite

Seven independent browser-only prototypes hosted as sub-applications in the Portfolio repository. They use localStorage, require no account, API key, server or paid service, and provide CRUD, search, sort, JSON import/export, clear and demo reset.

| App | URL | Purpose |
|---|---|---|
| LocalVault | [Open](./LocalVault/) | Private income, expense and bill tracking. |
| HireLens | [Open](./HireLens/) | Local job pipeline and skill-overlap checker. |
| StudyOS | [Open](./StudyOS/) | Notes, flashcards and focus sessions. |
| ShopLocal | [Open](./ShopLocal/) | Local product catalogue and WhatsApp order builder. |
| HealthDesk | [Open](./HealthDesk/) | Private water, sleep and movement logs. |
| EventPort | [Open](./EventPort/) | Event creation, RSVPs and calendar export. |
| CodeCanvas | [Open](./CodeCanvas/) | HTML, CSS and JavaScript snippet playground. |

## Shared capabilities

- Create, edit and delete records
- Search and sort records
- Local browser persistence
- JSON backup and restore, clear data and reset demo data
- Responsive layout, dark mode and service-worker caching

## Scope

These are compact portfolio prototypes, not seven separately provisioned GitHub repositories. Data is browser/device-specific and is not synchronized. HealthDesk is not medical advice; ShopLocal does not process payments; CodeCanvas runs user code in a sandboxed iframe. No external libraries or paid services are required.

## Run locally

From the Portfolio repository root run `python -m http.server 8000`, then open `http://localhost:8000/local-first/LocalVault/`.