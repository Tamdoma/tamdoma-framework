# Report: review-prep-log

Base: `6a8e5a85b1857af3478ec38929567ba221ee7be7` (AKROGON_BASE; branch already on `origin/main`, refresh a no-op). Head: `dd869f899` on `review-prep-log`. Serial-solo run (plan holds one unit); no workers, no sub-briefs.

## Changed files

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `prepareRenderedReview(networkId, handoffPath?)`; `finish` helper writes the log on every successful return including the early zero-work return; `writePrepLog` emits `skill`/`result: DONE`/`coverage: complete`/`inventory` frontmatter over a JSON stamp at `outputs.log_path`, halting `INVALID_PREP_HANDOFF` on an unreadable handoff or missing `skill`, writing nothing when `outputs.log_path` is absent. Inventory = surviving request surface filtered by `existsSync`, repo-rooted via `repoRooted`, plus the run's created handoffs. `main` accepts optional argv[2].
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — optional `handoff_path` input, command line with `<handoff_path>`, Process step 4 (script writes the log, worker writes no second log, bare call writes none), `INVALID_PREP_HANDOFF` halt.
- `.claude/hooks/infrastructure/log-facts.ts` — `renderLogFactsContract()` inventory line gains "each entry is a literal repo path, never a pattern".
- `.claude/skills/_shared/log-facts-contract.md` — regenerated sentence (byte-equal to renderer output; verified by contract-drift-pin).
- `.claude/workflow/templates/skill-log-template.md` — inventory frontmatter comment names literal repo paths.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `reviewPrepHandoff` helper + four criterion cases (commit `4bd1935c7`); commit `dd869f899` widened the drained-resume expectation to include `_dispatch-manifest.yaml` after the real run showed it survives from the partial resume (Test-Change trailer).

## Commands run

| Command | Result | Log |
|---|---|---|
| `bun .../run-fixtures.ts --only 'log'` (pre-implementation, on 4bd1935c7's parent content) | exit 1 — criteria 1/2/4 red, criterion-3 guard green (expected: halt + bare-call behavior already held on main) | `implementation/check-prep-log-criteria-red-1792696411451-2430098.log` |
| `bun .../run-fixtures.ts --only 'log'` (post-implementation) | exit 0 — all four cases pass | `implementation/check-prep-log-criteria-green-1792696613407-2587745.log` (first run, one test-expectation miss) then green rerun |
| `bun test ./.claude/hooks/tests/log-facts-contract.test.ts` | exit 0 — committed contract doc equals renderer output | `implementation/check-contract-drift-pin-1792696651991-2591941.log` |
| `bun .../run-fixtures.ts` (full file) | exit 0 | `implementation/check-prep-fixtures-full-1792696724530-2592313.log` |
| `akrogon verify` | `verify leaf dd869f8990056d51c6ee9ad08471f4d52b690d01: green`; `verify cheap: 0` at `implementation/check-cheap-1792696757037-2606301.log` | akrogon verify receipt |
| `bunx tsc --noEmit ... prepare-rendered-review.ts` | exit 0 | inline, no output |

Fixture and verify commands ran in minutes (~1 min full fixtures, ~5 min verify).

## Done-criteria proof

1. Multi-site run leaves DONE/complete log with literal inventory every entry satisfying `obligationSatisfied` — `rendered-review prep writes the handoff log-facts log with literal-path inventory`: PASS on `dd869f899` (`check-prep-log-criteria-green` log).
2. Resumed run (partial and fully drained) writes the same log listing only existing paths — `rendered-review prep resume logs cover the finished, partial and drained states`: PASS on `dd869f899`.
3. Halt leaves no `result: DONE` log; bare `<network_id>` run writes no log with unchanged stdout — `rendered-review prep writes no DONE log on halt and no log without a handoff`: PASS on `dd869f899` (was already green on main; this pins it as the regression guard).
4. Contract sentence in all three copies — `log-facts inventory contract requires literal repo paths in every copy` plus `log-facts-contract.test.ts` drift pin: PASS on `dd869f899` (`check-prep-log-criteria-green`, `check-contract-drift-pin`).

No unverified criteria, no known limitations beyond the plan's deliberate scope: the four satellite replay harnesses still call the script with only `<network_id>` and write no log (design B1); `deliverable-verification.ts`, `verification-gate-failure.ts`, `freshness-predicates.ts`, `verify-rendered-review.ts` untouched.

## check.fix 2026-10-22

Refresh: prior base `6a8e5a85b`, prior head `dd869f899`; handed-off commits `5ec892b36` (B's F1 reproduction test) + `a46d2b7bb` (B's F1 fix, rebased). Branch rebased onto `4a579e31b` (main gained `842c1a2ab` + `4a579e31b`, satellite-trial-ledger only — unrelated to this leaf's surfaces). New base `4a579e31b`, new head `a46d2b7bb`. No conflicts.

B repaired F1 in check.repair: stale DONE log is removed at `initializePrepLog` before any haltable work; reproduction case added. All criterion proofs green on the repaired head (`check-repair-*` logs, cited in review-B.md).

### F2 repair — proof-command correction (plan.synthesis rule)

- Old command: `bun test .claude/hooks/tests/log-facts-contract.test.ts`
- New command: `bun test ./.claude/hooks/tests/log-facts-contract.test.ts`
- Reason: without `./` bun treats the path as a name filter, runs zero tests and exits 1 (`check repair-contract-drift: 1` and `check repair-contract-drift-retry: 1` — both "filters did not match any test files" and recommend the `./` form). Red for a cause outside the leaf while criterion 4's result holds.
- Same tests/cases run: `check fix-f2-drift-pin: 0` at `implementation/check-fix-f2-drift-pin-1792697208816-2940283.log` — all 4 tests in the file pass, same file the old command named.
- Deliberate break fails: `check fix-f2-deliberate-break: 1` at `implementation/check-fix-f2-deliberate-break-1792697211494-2953749.log` — appended line to `_shared/log-facts-contract.md` fails the equality + tamper-seam tests; file restored after.
- plan.md criterion-4 row updated to the corrected command.

### Proof on the rebased head

- `check fix-f2-criteria-rerun: 0` at `implementation/check-fix-f2-criteria-rerun-1792697217534-2967733.log` — all four criterion cases plus B's F1 reproduction pass on `a46d2b7bb` (~40s).
- `akrogon verify`: `verify leaf a46d2b7bbb8db0515e8dd942a2a6af6e479d18c0: green`; `check cheap: 0` at `implementation/check-cheap-1792697261457-2974251.log` (~5 min).

No code changed in this pass; only `plan.md` and this report.
