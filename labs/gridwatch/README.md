# GridWatch

**A local-first energy telemetry and anomaly-analysis lab.** GridWatch learns an hour-of-day seasonal profile, identifies unusual readings with a median-absolute-deviation score, estimates excess consumption, and produces a transparent next-24-hour seasonal outlook.

[Open the live application](https://damnsunnyy.github.io/Portfolio/labs/gridwatch/)

## Run locally

Serve the portfolio repository root with any static HTTP server, then open `/labs/gridwatch/`. No build process, API key, backend, database or runtime dependency is required.

## Capabilities

- Synthetic 14-day hourly sample stream with deterministic injected anomalies.
- CSV import for timestamp/value telemetry, with validation and sorting.
- Hour-of-day median baseline and median absolute deviation (MAD).
- Modified robust z-score with adjustable sensitivity.
- 24-hour seasonal outlook with a bounded residual-trend adjustment and robust spread band.
- Excess-consumption estimate and configurable cost signal.
- Interactive SVG trend view, anomaly queue, and JSON/CSV export.
- Responsive interface and browser-local processing.

## Data contract

Required columns: `timestamp` (ISO 8601) and `value` (non-negative numeric energy reading). Optional: `site`, `unit`. Use one consistent interval and unit. At least 24 valid readings are required; seven or more days of regular hourly history are recommended. Missing intervals are not imputed.

## Method

For each UTC hour, the model estimates the median historical consumption and the scaled median absolute deviation. The modified z-score is:

`0.6745 × (reading − hourly median) / robust scale`

The default alert threshold is 3.5. The next-day outlook uses the hour-specific median profile with a small bounded trend adjustment from recent residuals. The cost signal multiplies positive anomaly excess by the user-entered rate.

## Limitations

- This is a statistical screening baseline, not a trained deep-learning forecaster.
- The demo stream is synthetic. No real building savings or model generalisation is claimed.
- Hourly seasonality assumes UTC timestamps and reasonably regular intervals.
- Anomalies are investigation candidates; occupancy, weather, equipment state and tariff schedules are not modelled.
- Estimated excess consumption is not a verified energy-savings figure.

## Tests

Requires Node.js 20+:

```bash
node --test labs/gridwatch/tests/core.test.mjs
```

## Architecture

- `core.mjs`: telemetry parsing, seasonal robust statistics, anomaly scoring, forecast and export.
- `app.js`: browser interface, chart, queue, controls and downloads.
- `tests/core.test.mjs`: deterministic algorithm and data-contract tests.

## License

MIT
