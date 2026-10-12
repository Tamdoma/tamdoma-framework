# Review A — step-commit-baseline

Base: `1b8d3a4373f3a6b898d1634b330a83ac5465a056`
Reviewed head: `b711abe73cda98900308bb41cb18c85763d2af9c`
Verdict: **fix**

## Verification evidence

- Read: brief, design, plan, implementation/report, production diff (`git diff base...HEAD`), every changed test file's diff, `gitStatusDetailed`/`freezeStepOutputs`/`commitStepOutputs`/`commitSourcesFor`/`stampOverlapRoots`/`commitVerifiedStepOutputs`/checkpoint/advance-phase call paths.
- Live check: `git status --porcelain -uall --` with no pathspecs scans the entire repo (verified in a scratch repo), which is the scope `freezeStepOutputs` takes when `baseline.roots` is empty.
- Doc check: `validation.md` step-commit sentence matches shipped behavior.

## Findings

### Fix

**F1 — Empty `baseline.roots` freezes the whole repo.** `step-baseline.ts`/`captureStepBaseline` leaves `roots: []` for any handoff with no `deliverable_dir` and no `work.items`. That shape is schema-legal: `validate-handoff-schema.ts:1437-1445` requires `deliverable_dir` only when `outputType !== 'log'` or `work.items` is non-empty, so every log-type skill dispatch admits a record with empty roots. `freezeStepOutputs` then runs `gitStatusPorcelain(baseline.roots.map(literal))` = `git status --porcelain -uall --` with no pathspecs — a whole-repo scan — and `classifyFrozen` marks every changed file in the repository a 'commit' candidate. `commitStepOutputs` commits them all under the step's key. Realistic source: a log-type skill dispatching while the repo carries unrelated dirty/untracked files (the exact precondition of #224). Consequence today: the step commit sweeps the entire worktree — the defect class this leaf exists to remove, retained on the empty-roots path. It hits criterion 6's contract (the frozen list must be the proven list; nothing proven means nothing committed) and the brief's "commit only that frozen list." Repair direction: freeze nothing when `baseline.roots` is empty (`frozen: []`).

### Nits

- **N1 — `overlap_roots` never shrinks.** `appendUnique` in `hook-state-tracking.ts` merges intersections on re-admission but never removes them; a re-dispatch with narrower roots keeps stale intersection evidence and over-holds. Deferred: consequence is a conservative hold, not a wrong commit. Promotes when a real walk shows a permanently held file after re-admission narrowed roots.
- **N2 — Duplicate unproven roots re-scan.** `advance-phase` unions `commitUnproven` per record without dedupe; two baseline-missing records on the same root run `git status` under it twice per commit attempt. Deferred: identical holds, wasted subprocess only.
- **N3 — Two porcelain parsers.** `step-baseline.ts:parsePorcelainLine` and `git-ops.ts:parsePorcelainPath` parse the same format with different outputs (XY kind vs path-only). Deferred: both correct today; merging is cleanup, not a defect.

## Scope checks

- `AREA.md` paths: none named in the diff.
- Documented behavior: only `validation.md` changed; claim verified accurate.
- Test changes: every modified expectation has a cited contract reason; proxies that observed "commit ran" via `step_commits` were replaced by progression observables (`claimed_at`/`completed_at`, `[step-commit]` stdout, deferred-entry consumed), not deleted.
- Report: runs the planned commands; head evidence matches `b711abe73`.
- `Test-Change:` trailers in `base..HEAD` (for B's required listing, noted for completeness): `fc2013e5a`, `987c43f9c`, `b9e010837`, `b711abe73` — each names file and reason.
- Failed checks: `test:changed` first rerun red on `test:mpa-navigation` (no diff cause), retried green → `inconsistent`, comparison record `implementation/compare-test_changed-mpa-navigation.yaml`; `selftest` first run had two stale expectations caused by the diff, repaired on lane, rerun 3695/3695 green.
