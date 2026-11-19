# Design: pagespeed-lcp-diagnosis

## Binding decisions, verbatim

### Signposts (issues/chart/site-output-signal/forks/signposts.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Q4 (issues/chart/site-output-signal/forks/pagespeed-lcp-diagnosis.md, Taken)

A's pick under full autopilot, not operator words: 4a, with the round-1 final-check repair (B).

- Each measured lab slot carries `lcp_diagnosis` with `element` (`selector`, `snippet`, `node_label`) from the `node` item and `subparts` (`subpart`, `duration_ms`) from the table rows of `lcp-breakdown-insight`, located by item type and key, never by array offset. Each half is `null` on its own when absent, and available node fields survive without invented strings (B leaf review); Lighthouse can drop the node and keep the table (B, `lcp-breakdown-insight.js:72-79`, `insight-audit.js:217-229`, checked 2026-11-18). `lcp_diagnosis: null` beside `lighthouse_version` only when the audit is absent, `notApplicable` or has `details: null` (D RB7; C leaf review).
- Proof: replay of the committed recording and a derived copy without its node.
- Existing `pagespeed.json` files without the key stay valid; rank passes it through. Ingest's pagespeed row reads named fields (`spider-findings-ingest.md:195`), and recorded model inputs are unchanged, so no recording is touched. Triage may read the ranked file (`spider-findings-triage.md:55`, D): expected, unproven benefit.
- Cut, landing under Off route: carrying the element into `findings.json` and the remediation plan changes ingest instructions and needs a paid capture.
- Reason: decided by price and speed: the evidence the seed's four manual rounds needed sits in the run folder, with no paid capture.
- Rejected: generic retention by `metricSavings` (D); CLS culprits and discovery (C,E); fixing the `LCP === 0` opportunity guard (C, recorded only).
- Standing dissent: C, E (CLS culprits), D (generic retention).

Leaf split: four independent standalone issues from this chart, no blocked-by. #682 is parked on N8. Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. The PSI stage replays the committed recorded v5 response; derived fixtures are pure transforms of it. No PSI key, no fresh call. Ingest instructions stay unchanged, and recorded model inputs are unchanged, so no `claude -p` capture is needed. Client repos stay read-only.

## Leaf architecture

Owned: `parsePsiMeasured` in `integrations/pagespeed/commands/collect.ts`; `LabSlotMeasured` in `integrations/pagespeed/shared.ts`; tests in `integrations/tests/pagespeed.test.ts` and `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` (C,D).

Consumers of the changed state:
- `validateLabSlot` in `shared.ts`: tolerates extra keys (checked by D, E).
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts`: spreads the slot through.
- `spider-findings-ingest.md` pagespeed row: reads named fields only, ignores the key; unchanged.
- `spider-findings-triage.md` may read the ranked file as evidence: expected, unproven benefit.

Excluded: carrying the element into findings or the remediation plan (Off route, paid capture), CLS culprits, LCP discovery, generic `metricSavings` retention, the `LCP === 0` opportunity guard.
