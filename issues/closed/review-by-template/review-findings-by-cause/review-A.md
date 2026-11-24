# Review A: review-findings-by-cause

Base: `c22ca5805e`. Reviewed head: `7de3143e21` (5 leaf commits: c3efc50c09, 8d414afbd6, b779a82b24, 5f1480ab25, 7de3143e21).

## Evidence

- `akrogon verify` green on `7de3143e21` (implement pass, recorded in report.md).
- Criterion proofs on head: adapter 49/49, finished-site-review 25/25, operator-dispositions 2/2 — logs under `implementation/check-final-*.log`.
- Inspected: `gate-repairs.ts` diff (checkFinding rendered_review block, sanctions block in emitRepairs), `review-judgments.ts`, `sanctions-register/index.js` export, full `finished-site-review.md` diff, SKILL.md/parallel.md edits, all test diffs.
- `loadSanctions` semantics read (missing register → `{entries: [], path: null}`; `repoRoot()` resolves CLAUDE_PROJECT_DIR in tests; `specRoot(override)` resolves `<repo>/.spec`).

## Judgments

- Emit contract (C1): `checkFinding` requires non-empty `cause`, non-empty string `routes[]`, `judgment` ∈ `REVIEW_JUDGMENTS` for `kind: rendered_review` on any verdict path; errors name `finding[<idx>]`, exit 1, no envelope. Matches plan D2.
- Sanctions consumption (C3): gated on `route === 'development-render-verify'` after `mapFindings`, before write; sanctioned causes (scope = cause or `*`) drop from `repairs[]` and `operator_dispositions` with one `WARN:` line; unsanctioned operator causes print `OPERATOR_DECISION:<cause>:<n> pages` plus the commented 5-field entry; unreferenced entries print `UNUSED_SANCTION:`; foreign rule_ids untouched; malformed register propagates `SANCTIONS_REGISTER_INVALID` with no envelope; other routes never load it. Matches plan D3/D4 and doc Step 4.
- Commented-entry load test reconstructs the pasted YAML and proves `loadSanctions`/`check` accept it — satisfies the proof-command correction recorded in plan.md (sanctions-register suite red at base for unrelated PAGE_MAP_MISSING).
- Doc (C4): Steps 2–4 + `coverage_basis` rewritten to the by-cause contract; `first-screen` rename carried through table, rules, SKILL.md l.318; Step 3 gains the `verify/finished-site-review` exception (required, otherwise the parent resolver would still apply); parallel.md wording updated.
- Cause fan-out (C2): emit→batch-lane test proves two bound units stage two units and two causes on one unit stage one merged unit.
- Carry-through risk checked: `render_key` binds the checklist file (`run-site-capture.ts:145` appends `finished-site-review.md` to `dependsOn`), so this leaf's own doc edit re-renders every looked-at page; old-shape `prior_findings` (no `cause`) cannot reach the new emit validation. No defect.
- Test deletions in `finished-site-review.test.ts` carry the cited reason (outdated per-route findings shape; site-review-rerecord-by-unit re-records). The generic-loop fixture fix cites criterion 1. `Test-Change:` trailers present.
- `createRequire` bridge matches the established `index.cjs` bridge pattern; typecheck clean per report.
- No AREA.md files in the diff. No LESSONS.md lines removed. No paid runs; nothing to join to budget.jsonl.

## Findings

None.

## Verdict

ready
