# PageSpeed LCP diagnosis (#679)

## Question

Q4. Which PSI evidence does `pagespeed collect` keep so a poor LCP can be diagnosed without a manual PSI call?

### Carries

Signposts 3a, 4a; needs N3 (recorded PSI response, no key).

## Findings

Merged map K4 and rebuttals. Head: `integrations/pagespeed/commands/collect.ts:161-214` (`parsePsiMeasured`), `integrations/pagespeed/shared.ts:24-41,176-193` (`LabSlotMeasured`, `validateLabSlot` tolerates extra keys), `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts:70-92` (spreads the file through). Committed recording `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` (Lighthouse 13.5.0, 47 audits): no `largest-contentful-paint-element`; `lcp-breakdown-insight.details.items` holds a table of `{subpart, duration}` (timeToFirstByte 5.117, elementRenderDelay 1326.571) and a `node` item (`selector`, `snippet`, `nodeLabel`). Generic retention by `metricSavings` misses checklist and null-savings insights and keeps 24 audits per slot (C rebuttal 5). Changing `spider-findings-ingest.md` requires a real `claude -p` capture (`test/ingest-recording.test.ts:5-10`), a paid launch no grant covers (N2); precedent `issues/chart/website-speed/forks/pagespeed-rank.md` kept ingest instructions unchanged for the same reason.

## Taken

A's pick under full autopilot, not operator words: 4a, with the round-1 final-check repair (B).

- Each measured lab slot carries `lcp_diagnosis` with `element` (`selector`, `snippet`, `node_label`) from the `node` item and `subparts` (`subpart`, `duration_ms`) from the table rows of `lcp-breakdown-insight`, located by item type and key, never by array offset. Each half is `null` on its own when absent, and available node fields survive without invented strings (B leaf review); Lighthouse can drop the node and keep the table (B, `lcp-breakdown-insight.js:72-79`, `insight-audit.js:217-229`, checked 2026-11-18). `lcp_diagnosis: null` beside `lighthouse_version` only when the audit is absent, `notApplicable` or has `details: null` (D RB7; C leaf review).
- Proof: replay of the committed recording and a derived copy without its node.
- Existing `pagespeed.json` files without the key stay valid; rank passes it through. Ingest's pagespeed row reads named fields (`spider-findings-ingest.md:195`), and recorded model inputs are unchanged, so no recording is touched. Triage may read the ranked file (`spider-findings-triage.md:55`, D): expected, unproven benefit.
- Cut, landing under Off route: carrying the element into `findings.json` and the remediation plan changes ingest instructions and needs a paid capture.
- Reason: decided by price and speed: the evidence the seed's four manual rounds needed sits in the run folder, with no paid capture.
- Rejected: generic retention by `metricSavings` (D); CLS culprits and discovery (C,E); fixing the `LCP === 0` opportunity guard (C, recorded only).
- Standing dissent: C, E (CLS culprits), D (generic retention).
