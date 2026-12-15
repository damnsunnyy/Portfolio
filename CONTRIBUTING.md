# Contributing

Thanks for improving this portfolio. Keep changes measurable, accessible, and honest about project scope.

## Local-first suite checks

```bash
node --check local-first/app.js
node --check local-first/sw.js
node --check scripts/check-local-first.mjs
node scripts/check-local-first.mjs
```

## Guidelines

- Keep each local-first tool dependency-light and browser-only.
- Preserve migration from the previous `sm-<app>-v1` localStorage keys.
- Do not add remote analytics, trackers, or required API services to the local-first suite.
- Validate imported JSON and keep exports portable.
- Keep CodeCanvas previews inside an opaque-origin sandboxed iframe.
- Respect keyboard navigation, visible focus, and reduced-motion preferences.
- Update the local-first README and smoke tests when changing shared page contracts.
- Do not present prototype features as production integrations.

## Pull requests

Explain the user workflow changed, list manual test steps, and include the relevant Actions result.
