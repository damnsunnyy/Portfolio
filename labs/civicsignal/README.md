# CivicSignal

**A local-first civic operations intelligence workbench.** CivicSignal turns unstructured service reports into a reviewable priority queue using a compact supervised text classifier, duplicate-candidate discovery, transparent risk scoring and spatial / temporal analysis.

> The bundled records and labelled examples are synthetic. The interface is a working research prototype, not a live municipal integration or a production-validated public-service system.

## Run

Open [the GitHub Pages app](https://damnsunnyy.github.io/Portfolio/labs/civicsignal/) or serve this directory locally:

```bash
python -m http.server 8000
# visit http://localhost:8000/labs/civicsignal/
```

No build step, API key, account, server, telemetry or third-party runtime dependency is required. Import and analysis happen in the browser. Google Fonts are an optional visual enhancement; the app remains usable with system font fallbacks.

## Capabilities

- Multinomial Naive Bayes classification across roads, water, sanitation, drainage, streetlights and noise.
- Laplace smoothing and a deterministic 75/25 holdout split; reports accuracy and macro F1 against bundled illustrative labelled examples.
- Candidate duplicate groups based on token Jaccard similarity, Haversine distance and a five-day time window.
- Explainable 0–100 triage score from severity, age, duplicate volume and unresolved status.
- CSV ingestion with quoted-field support, search, category/status filters, priority sorting and evidence inspection.
- Coordinate scatter plot, category distribution and JSON/CSV exports.
- Responsive, keyboard-operable interface with reduced-motion support.

## CSV contract

Required: `description`. Optional: `id`, `title`, `created_at`, `ward`, `latitude`, `longitude`, `status`, `severity`.

Keep latitude and longitude together. Rows without valid coordinates remain available to classification and priority scoring but are excluded from the spatial plot. Import is capped at 5,000 rows to keep browser interaction responsive.

## Method limitations

- The classifier is a transparent baseline trained on a small, hand-authored synthetic corpus. Its displayed score is a software demonstration, not evidence of generalisation to real civic language, local languages or operational data.
- Duplicate groups are candidate matches, not confirmed duplicate tickets. Similar phrases and close coordinates can still describe separate incidents.
- Priority scores are deterministic heuristics, not calibrated probabilities or a substitute for emergency triage or human judgement.
- The spatial plot is a coordinate scatter plot, not a map or geocoding service.
- The application does not validate whether an imported record is true, current or authorised for processing.

## Test

Requires Node.js 20+:

```bash
node --test labs/civicsignal/tests/core.test.mjs
```

The tests cover classifier behaviour, bounded holdout metrics, geographic distance, duplicate grouping, scoring, quoted CSV parsing, schema validation, end-to-end analysis and export.

## Architecture

- `core.mjs`: deterministic ML, similarity, scoring, CSV and analysis functions.
- `app.js`: browser state, interaction, visualisation, import and export.
- `index.html` / `styles.css`: accessible product interface and responsive visual system.
- `tests/core.test.mjs`: dependency-free Node test suite.

## License

MIT
