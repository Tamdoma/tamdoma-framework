# Brief: pagespeed-lcp-diagnosis

## What

`integrations/pagespeed/commands/collect.ts` adds `lcp_diagnosis` to each measured lab slot: `element` (`selector`, `snippet`, `node_label`) from the `node` item and `subparts` (`subpart`, `duration_ms`) from the table rows of `lcp-breakdown-insight`, found by item type and key. Each half is `null` when absent, and the whole key is `null` beside `lighthouse_version` when the audit is absent.

## Why

A poor LCP needs its element and time breakdown to diagnose, and the collector drops both, so each audit needs manual PSI calls (Tamdoma/tamdoma-framework#679). The seed's audit id is gone in Lighthouse 13.5.0.

## Done-criteria

1. Replaying the committed recording `integrations/tests/fixtures/pagespeed/recorded-psi-200.json`, the measured slot carries the H1 element and both subparts with their durations. Proof: own test, red before and green after.
2. A derived copy without the `node` item keeps `subparts` and writes `element: null`; a copy with a selector-only node and no table keeps the selector and writes `subparts: null` (B); a copy without the audit, or with it `notApplicable` and `details: null`, writes `lcp_diagnosis: null` with `lighthouse_version` (C). Proof: own test.
3. `rank-pagespeed.ts` passes `lcp_diagnosis` through to `pagespeed-ranked.json`, and existing files without the key still validate. The committed `recorded-run/pagespeed.json` stays as it is and serves as the file without the key. Proof: own case in `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` plus `bun test --isolate ./integrations/tests/pagespeed.test.ts` (C,D).
