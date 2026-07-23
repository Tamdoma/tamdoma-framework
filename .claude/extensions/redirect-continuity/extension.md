# Redirect Continuity

Select this extension when a website rebuild must preserve traffic from a known prior URL set. It adds a self-contained review and verification walk without changing any baseline phase, input, gate, or output when it is not selected.

The inventory phase uses the existing SEO Spider crawl path and emits only crawled `200` URLs with crawl and canonical provenance. The proposal normalizes the operator-authored YAML into canonical `mapping-decisions.json`, compares those decisions and paths with assembled `src/pages` routes, preserves dynamic route patterns as explicit review evidence, and refuses to invent mappings. The checkpointed review phase writes the approved map only after every URL is classified and every exclusion is individually confirmed and itemized. Emission writes `public/_redirects`; `dev-build-astro` alone rebuilds the site; `test-verify` independently checks the rebuilt output.

For `technical-seo-fix`, selection is pointless when the approved remediation does not alter URL structure or when no authoritative pre-change crawl exists. Do not select the extension merely to re-check ordinary same-route content or metadata fixes.

## Phase Contracts

### Coverage

| produced_by | consumed_by |
|---|---|
| redirect-inventory-crawl | redirect-map-proposal |
| redirect-map-proposal | redirect-map-review |
| redirect-map-review | redirect-map-emission |
| redirect-map-emission | redirect-rebuild |
| redirect-rebuild | redirect-continuity-verify |

The verification phase is the blocking boundary: it requires complete crawled-`200` classification, byte-equal `public/_redirects` and `dist/_redirects`, terminal targets, valid static-assets routing, and a schema-valid coverage report. Confirmed exclusions remain visible in that report but do not emit identity redirects.
