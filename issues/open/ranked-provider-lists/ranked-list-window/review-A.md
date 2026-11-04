# Review A — ranked-list-window

Base reviewed: eb9831cc7341fa614f788c49a42f1964451fbd06
Head reviewed: ca4b77444bc610f93163a2bfd0f8c8d07f2514ff

## Verification evidence

- `akrogon verify`: green receipt on 9b6aae472, leaf head ca4b77444 differs only in an empty trailer citation commit.
- `implementation/check-locator-tests-1793801083404-3063117.log`: 12/12 ranked-list locator tests.
- `implementation/check-assemble-tests-1793800992606-2980698.log`: 98/98 assemble-page tests.
- `implementation/check-fixture-network-1793801019490-2989902.log`: full fixture-network suite green.
- `implementation/check-audit-fixtures-1793801027698-3023217.log`, `check-e2e-1793801045502-3027462.log`, `check-doc-rule-*`: all 0 exit.
- Diff audit: 18 files match plan D1–D8; no out-of-scope changes; stale names (`isRankedListHeading`, `ranked_list_stops_before_client`) absent.
- Doc agreement: all five instruction docs state the windowed rule; doc-rule tests pin them; AREA.md check — no AREA.md paths in the diff.
- Live-surface edge verified: frozen fixture dists split the client item into a separated `<ol>`; the landed rank-run locator (printed ranks over provider `ol`s) is the only implementation that finds it — direct run on `site-2/water-heater-installers` returns the full 8-item window at start 1.

## Findings

### Fix 1 — missing `implementation/report.md`

- Source: implement-issue contract line "write `<leaf>/implementation/report.md` with changed files and reasons, commands run with pasted results and artifact paths, each proof result recording the command, the commit it ran on and the result, the base and committed head" — written before handoff to check.review.
- Consequence today: the leaf's pass artifact exists only as scattered `check-*.log` files; no audit document maps each done-criterion to its proof command/commit/result, records worker counts, or names unverified criteria. The review seat cannot perform the contract's report audit, and merge-issue reads the report for completion briefs.
- Criterion/gap hit: the implement-issue artifact contract; Shared context rule that pass artifacts live under the leaf folder.
- Repair route: this is a leaf artifact, not product code — the report must be written under the leaf folder from the kept check logs before the move; it belongs to whichever seat writes pass artifacts at this stage per the check-issue contract.

## Verdict

fix — one blocking Fix (missing report artifact). All product code and tests verified; no other Fix or Nit held.
