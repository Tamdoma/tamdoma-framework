# Review A — pending-log-semantics (check.review, initial)

Base: 98560a552554c4b1e9525dedce96a326aa27b787
Reviewed head: 8c30fb1a3f109f8d9bc21c355b8815417a0306d3
Debate: off (no positions/rebuttal artifacts expected or present)

## Verification evidence

- `bun test --isolate` on the five touched test files (pending-log-read, posttool-read, posttool-skill, pretool-skill, hook-state): 68 pass, 0 fail.
- `AKROGON_BASE=98560a55... bun run hooks:parity`: 36 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing warns on unrelated test-audit fixtures).
- No AREA.md files in the diff; the area-path existence check is vacuous for this leaf.

## Findings

### Traced against plan/brief

- D1 reconcile: `reconcilePendingLogReads` in `hook-state-tracking.ts` classifies reported (log on disk via `resolveRepoPathField` + `existsSync`), in-flight (live `matchDeclaredOutputWindow` on `normalizeRepoRelative(entry.path)`), dead (deleted in one `mutateHookStateStrict`, empty map removed). Rule calls it before the parallel-phase early-return, matching the plan. Exported through `hook-state.ts`.
- D2 posttool-skill: async-receipt predicate is the same shape as `posttool-agent.ts` (`isAsync`/`async_launched`); sets pending on the declared log, keeps the window, skips gates/progression. Terminal path closes the window keyed by `normalizeRepoRelative(argsPath)` — same normalization `openDeclaredOutputAuthority` uses (its `normalizePath` import is `normalizeRepoRelative`), so the key matches. Killed path (no resolved or declared log on disk) clears pending entries for both candidates, emits `pending-log-cleared-missing`, skips gates/progression/halt. Declared-path fallback in `resolveExistingSkillLogPath` matches D2.
- D3 posttool-read: `offset`/`limit` added to `ReadToolInput`; clears only when `offset <= 1` and the bounded read reaches `frontmatter.split('\n').length + 2`; no frontmatter requires an unbounded read; unreadable file never clears; partial read emits `pending-log-partial-read` and keeps the entry. Matches D3.
- D4 pretool-skill: collision block sits after `validateResumeDispatch` and before declared-output dir creation (test asserts no dir creation on block). `result` ∈ {done, partial} or `status` ∈ {success, partial}, case-insensitive. Inline, no new rule file — `rule-pipeline-order.test.ts` untouched.
- D5 template/docs: `skill-log-template.md` and `common-boilerplate.md` carry `result`/`written`/`failed`/`warnings` with `status` kept; `invoke-contract.md` posttool-skill line updated to describe async receipt, window close, and killed-run handling.
- D6 tests: per-module owners as planned; no `Task` vocabulary in new test files; tests exercise real hook processes and real state, no mocks of the unit under test.
- D7 checksums regenerated (timestamp 23:09Z, after the feature commit).

### Nits

- N1 — `pretool-skill.ts` lowercases `status`/`result` before the DONE-set check while sibling `validate-phase-sequence.ts` compares `status` case-sensitively. Harmless divergence (a `status: Success` log blocks re-dispatch but would not count as DONE for phase-sequence); noted, not a defect.
- N2 — `clearKilledSkillRun` uses `normalizePath` (via `clearPendingLogRead`) for the delete key while `findMatchingPendingLogPath` matches on `normalizeRepoRelative`; a pending entry stored under a differently-spelled alias of the same path would survive the killed-run clear and be deleted later by reconcile. Self-healing, so impact is nil.

## Verdict

ready — all four acceptance criteria verified by passing tests and traced code; no Fix findings.

## Merge evidence (slot A)

Rebased onto origin/main 684edc6c8d0e596f9cdedcc00133caf312300f56 (clean, no conflicts). Post-rebase checks: `bun run hooks:parity` 36/36 pass; `bun run contracts:verify` ok; `bun run hooks:selftest` 1489 pass, 0 fail.
