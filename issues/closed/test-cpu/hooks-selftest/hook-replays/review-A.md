# Review A — hook-replays

Base `3f0cf70f7`, reviewed head `c75c0f177` (14 commits, branch `hook-replays`).

## Verification performed

- Product-surface diff read line by line: `advance-phase.ts` (3 export keywords, `main` untouched), `subagentstop-skill.ts` (handler move + `import.meta.main` guard + `exitAllow` still the only exit path; `captureHookStdin` order preserved), `effort-evidence.ts` (`maxWaitMs` default 5000 unchanged).
- Test inventory: `phase-advance-decisions` 56 tests covering every outcome class the plan's retained inventory names (all refused message classes, advanced transitions, cohort, TTL-supersede, accept family, enter/offer-walk/binding, admission-window); `subagent-stop-handler` 27 in-process tests; `subagent-stop-completion` keeps 8 spawned wire-boundary cases (receipt bind, drain wiring, pre-launch failure, taskstop pair, userprompt dedup pair, effort-g stdout); `phase-advance-replays` keeps 7 spawned boundary cases (usage exit-2, two races, gate pair, forked receipt wiring, acceptance close, effort deferral); `capture-failure-mode` two real `capture-verify` runs in one concurrent test; `capture-failure-layouts` 6 driver layout cases in-process; `session-lease-replay` 9 tests with spawned take + two races.
- Criterion 2 verified against `.claude/settings.json`: all 10 hook entrypoints are spawned for exit checks by `hook-syntax.test.ts` (not leaf-owned); output assertions remain spawned in leaf files where output is the contract (queued notice, verification-gate-pass, step-commit line, exit codes). Plan D5 logic holds.
- Criterion 5: three complete green junit runs recorded — 48,129 ms (load ~10), 47,687 ms (load ~7), then 37,229 ms on `520c84b14` (load ~1.9-3.5) after the wait-bounding repair. Final run under the 40 s cap per the standing rule (over → one rerun → repair → green run under cap).
- `akrogon verify` cheap green on `affd74731`; `hooks:selftest` green (3715 tests, 26.96 s); run-check receipts in `implementation/check-*.log`.
- Fixture deletions (30 files) verified unread by the surviving suite; census at `/tmp/hr-cvs-census.md`; run-a-* trio retained for session-lease-replay; `fixtures/video-intake` untouched.
- AREA.md files unchanged — correct, the export additions do not alter the named key-file claims; test file headers were updated to state current coverage.

## Findings

### Fix

- **F1 — `implementation/report.md` does not carry criterion 1's named deliverable.** The criterion requires the report to list each error code and state transition with the test that now covers it. The report has one summary paragraph naming outcome classes and points at "per-commit coverage tables in worker returns," which exist only in session transcripts, not in the leaf folder. Reviewer verification of the mapping currently requires grepping 90+ test names against the plan inventory. Source: implementer's report-writing step skipped persisting worker coverage tables. Consequence today: the retained-outcome guarantee cannot be re-verified from artifacts; a future change could drop a case with no trail. Criterion 1. Repair: fold the per-file coverage table (outcome → covering test name) into `implementation/report.md`; the data already exists in the worker returns.

### Nits

- **N1 — `forkWaitMs` is a test-only knob on the production path.** Small, documented in plan.md implementation notes, default preserves behavior; an env-var-free alternative (structured logger wait injection) is not obviously better. Deferred.
- **N2 — two `capture-failure-layouts` test names are truncated error-message fragments** (`: unexpected entry under evidence root: `, `: missing kept evidence `, `review: unexpected entry under evidence root: `). Cosmetic; real test names make failures readable but nothing fails today.
- **N3 — `Date.now() - startedAt < 3000` in `delivery-pinned-error`** is a wall-clock assertion that could flake under heavy load; the 100 ms wait bound keeps it well under, so deferred.
- **N4 — criterion-3 deliberate-break evidence is described but not pasted** in the report (lives in worker returns alongside the coverage tables). Folded into F1's repair scope rather than a separate Fix since the breaks were performed and reverted.

## Verdict

`fix` — one repair-scoped finding (F1, report completeness for criterion 1). Diff itself is sound: seams are minimal, no behavior change, coverage demonstrably retained, cost cap met on a complete green run.
