# Design: satellite-lighthouse-repeat

## Binding decisions, verbatim

### Fork: lighthouse-repeat (issues/chart/satellite-walk-unblock/forks/lighthouse-repeat.md), Taken verbatim

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: repeat a failing page up to three runs and judge its best run, with every run recorded in the audit output. A page fails when all runs miss the floor. The per-page decision moves from dev-build-astro/scripts/verify-lighthouse-floor.js decidePageRun into one shared library under .claude/skills/_shared/libraries/, used by both the website gate and audit-core.ts checkLighthouse.

Reason: load only adds blocking time, so the noise is one-sided. #520's manual runs on one unchanged page scored 87 and 93 with only TBT moving. LESSONS 2026-10-29 records best-run judgment as the measured rule. Best-of re-runs only failing pages, while a median triples every page's cost. One shared function keeps one rule for two gates.

Rejected: a median or other fixed aggregate over bounded runs (B; it treats sustained one-sided load as symmetric noise). Refusing to judge under load (no reliable load signal). Porting a copy into audit-core (duplicates a rule).

Standing dissent: B holds that best-of accepts peak performance as the criterion (84/84/90 passes) and that the operator should choose it explicitly. Recorded as a pick against a consultant, not against a recommendation.

Correction 2026-11-01 after the focused check (slots/final-check-B.md, slots/final-check-C.md), A's pick under autopilot: the pick changes to satellite-only.
- The repeat rule lives in audit-core.ts runLighthouse/checkLighthouse, and the website gate is untouched. A page passes when one Lighthouse run meets every applicable floor in config.lighthouse_floors, honoring the noindex SEO exemption (audit-core.ts:1294-1303). Categories are never combined across runs. A page with no passing run is run again, up to three runs, and fails when none passes. The audit output records every run's scores.
- Reason: the two gates judge different things. The website gate judges performance only, against a fixed 85, and adds a benchmark environment verdict. The satellite gate judges four configured floors with an exemption. The website gate is CommonJS reaching shared code as .mjs (verify-lighthouse-floor.js:1,31-33). A shared library would add a cross-runtime module and touch a working gate for no shared logic (B, C).

Correction 2026-11-01 after leaf review (slots/leaf-review-B.md, slots/leaf-review-C.md), A's pick under autopilot:
- Every run is recorded in collectLighthouseEvidence's output (pages[].runs) and named in the LIGHTHOUSE_FLOOR_FAILED halt. A normal passing audit gets no new durable artifact (B: audit-core.ts:410-425 discards the checker result).
- An unparseable Lighthouse result still halts LIGHTHOUSE_RUN_FAILED at once and is not counted as a run, as today (C: audit-core.ts:1611-1619).

### Fork: scope-split (issues/chart/satellite-walk-unblock/forks/scope-split.md), applicable part

Excluded from this leaf, with their owners: the other leaves of epic satellite-walk-unblock; #506-#508 (chart renderer-purchase-lane); #512 and #518 (chart site-identity); #510, #516 and hook-state size bounds (off route, CHART.md).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the smallest test at the real boundary, a bun test that runs the real script or function over a seeded fixture in a temporary directory. A bug-fix criterion shows its test failing on the base before passing. No model run, outside call, browser or live run is needed. The leaf builds no machinery. Tests that assert old behavior this leaf changes are false expectations, deleted or updated with their reason.

## Leaf architecture

- Owned: `runLighthouse`, `checkLighthouse` and the new single-run floor rule in `audit-core.ts`, plus the `LighthouseRecordedOutput` page type (adding optional `runs`).
- The Lighthouse invocation (`lighthouse <url> --output=json --quiet --chrome-flags=...` near `:1611`) is unchanged. This leaf names no new outside operation. Tests drive the rule with recorded or stubbed run results through the file's existing seam (Open for the plan: name the seam existing Lighthouse tests use, such as `commandResultAsync`).
- Consumers of the recorded output: `collectLighthouseEvidence`, the recorded audit-evidence replay (`audit-evidence/` in the fixture network, `chain-evidence:capture`), and any reader of `pages[].scores`. A reader must accept output with or without `runs`.
- Site audits run serially (`render-sites.ts:725,807`), so reruns add no parallel self-load.
- Exclusion: the website gate `dev-build-astro/scripts/verify-lighthouse-floor.js` is unchanged.
