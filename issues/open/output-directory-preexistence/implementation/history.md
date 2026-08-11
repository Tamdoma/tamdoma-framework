# Implementation History - output-directory-preexistence

## Superseded Review Cycles

### Cycle 1 - Review - A (2026-08-11)

- Checked by slot: A
- Last review date: 2026-08-11
- Merge readiness: not yet merge-ready
- Summary: Full-change review (phase `C-ready`, no prior cycle). Every D1-D10 decision is implemented on the named surfaces and the honest proof is genuine; reproduced V-01 (preparer twice plus three refusals, the two targeted test files, `contracts:verify`, `docs:audit-drift`) and the full gate `bun run framework:verify` (exit 0, fresh against `sha256:706d8ea9`, matching `mergeGate` entry V-11). One placement finding blocks: the new fixture row was added to the reference index's `## Skills` section rather than `## Hooks`, where every other `.claude/hooks/**` and fixture row lives.

#### Fix Checklist
- [x] `.claude/docs/reference-index.md:243` — the new `.claude/hooks/tests/fixtures/technical-seo-crawl/` row sits inside `## Skills` (line 19-286), while the established placement pattern puts hooks-owned rows, including fixture directories such as `.claude/hooks/scripts/fixtures/section-shape-alignment/`, in `## Hooks` (line 563+) beside the `.claude/hooks/tests/` row. No reason for the deviation is stated in the plan or the self-check. Required by execution checklist item 7 bullet 3, which registers the row without licensing a new placement convention.
  - [x] Move only that one row into `## Hooks`, adjacent to the `.claude/hooks/tests/` entries; leave the `prepare-analysis-directory.ts` row in `## Skills` where the other `test-audit-technical-seo` script rows live.
  - [x] Rerun `bun run docs:audit-drift` and `bun run contracts:verify`.
- [x] `implementation/plan.md` execution checklist item 1, last bullet, is the only unresolved box in the plan and its stated verification (`bun run dead-code`) cannot run in this repository — `issues/.scripts` `dead-code`, `duplication`, and `architecture` reference absent root configs (`knip.json`, `jscpd.json`, `dependency-cruiser.config.cjs`) and target `issues/.scripts herdr skills/*`, not `.claude/**`. The substance is verified (`hooks:typecheck` passes inside the reproduced gate; the sole new export `resolveAnalysisDirectory` is consumed by the D6 test), so the record, not the work, is incomplete.
  - [x] Resolve the box: check it and state the substitute evidence, or retain it explicitly with the analyzer-unavailability reason already recorded in `### Quality Self-Check`.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIZE-01 — low — Function size — concurred with the implementation self-check: the new honest-flow test body in `.claude/hooks/tests/test-blueprint-output-declarations.ts` measures 98 physical lines against the 50-line advisory threshold. The remedy would introduce single-use helpers, and the case reads as one linear proof; no promotion recommended.
- Measurement coverage: the analyzer-backed dimensions (DRY, dependency shape, dead code) have no attached report because the host analyzers are unrunnable here for the reason recorded above; hand sweep over the changed surface found zero new unused exports, files, or dependencies, no clone family, and the two changed Agent Markdown files each keep one H1 with no skipped heading levels.

## Archived Addendum Log

- 2026-08-11: Placeholder file created during portable seed import.
- 2026-08-11: Unified escalation gate classified the remaining disagreement `not-required`; combined synthesis written. Fork F1 (proof location and construction) merged from b-C4's location and a-C5's construction constraint; a-C5's new package script withdrawn; b-C3's contract-row amendment replaced with a new `skill-gate-script` row; D9 narrows both positions' "zero validation errors" to `deliverable_dir` on live composition evidence.
- 2026-08-11: Implementation pass captured the authorized real crawl fixture, added the crawl-closeout owner and honest dispatch proof, and refreshed the quality self-check.
