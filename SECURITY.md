# Security policy

Report vulnerabilities privately to **shubham.meghani.work@gmail.com**. Do not publish private data, access tokens, or exploit details in an issue.

## Local-first suite boundaries

- Data is stored in the browser profile and is not encrypted or synchronized by this static application.
- JSON import validates shape and limits file size, but imported records are still user-controlled content.
- CodeCanvas executes user-supplied code in a sandboxed iframe without same-origin access. Do not add `allow-same-origin` to that iframe.
- HealthDesk is a personal routine logger, not a medical service or health record system.
- ShopLocal prepares order text but does not process payments or verify inventory.
- Never add third-party analytics or transmit local records to an external endpoint without an explicit product and privacy review.
