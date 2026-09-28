# Review A — effort-evidence-lag (check.review)

Base: `fa6c347b1a36444e4028c8ff7c7aff413db8b30b` (origin/main at dispatch)
Head reviewed: `15a464265` on branch `effort-evidence-lag` (10 commits)
Debate: `no` — no positions-A.md/rebuttal-A.md expected or present.

## Verification evidence

- `git grep -nE "findRunningVersion|transcript-host|host-version-unknown|INLINE_RECONCILE_WAIT_MS|runningVersion|running_version" -- .claude`: no matches except the `running_version`-absence assertion in `effort-preflight.test.ts` (criterion 2).
- `bun run hooks:typecheck`: clean (tsc --noEmit, rerun at head).
- `bun run hooks:parity`: 17 pass / 0 fail, rerun at head.
- `bun run contracts:verify`: `contracts: ok` rerun at head; only pre-existing `test-audit-backlink-portfolio` malformed-output warnings.
- Full suite evidence at head: `/tmp/effort-full-suite.log` — 1895 pass / 0 fail / 123 files.
- Live run evidence at head: `/tmp/effort-live-run.log` — 4 runs exit 0, reconcile spawned in scratch root, receipts at `.temp/effort-dispatch-guard/runs.json`. Checker `pass:false` proven identical at base `fa6c347b1` by the report (environmental `claude -p` behavior, not caused by this diff); criterion 11's exit-0 requirement holds.
- `checksums.json`: regenerated — `transcript-host` entries absent, new test files (`effort-preflight.test.ts`, `effort-evidence-reconcile.test.ts`) present.
- AREA.md files (`.claude/hooks/`, `.claude/skills/`, `.claude/workflow/`) unchanged in the diff; none name removed surfaces. `docs/` and AREA files contain no references to `transcript-host`, `effort-guard`, `effort-preflight`, or `effort-evidence`; no doc file changes needed, matching the plan.

## Findings against decisions and criteria

- D1 met: `GuardReason` drops both host-version reasons, `EvaluateInput` drops `runningVersion`, the `:129-137` checks and `findRunningVersion` call are gone, `GuardContext`/`buildGuardContext` run on `sessionId` + `toolUseId`, header comments rewritten. `GUARD_FIX_LINES` stays `Record<GuardReason, string>` with the two entries removed (compile-enforced completeness).
- D2 met: `transcript-host.ts` and `transcript-host.test.ts` deleted; no substitute version source; `HOST_VERSION_FLOOR`, `classifyEvidence`, and the post-run `host-version-below-floor` reason in `effort-evidence.ts` untouched.
- D3 met: `reconcileOneInline` reads `findInlineInterval` once and returns pending on null `end`; both wait constants and `sleepSync` deleted; pruned-dispatch branch writes `setEffortFailure` only on `mismatch`, leaving an `unverified` record evidence-only per spec.
- D4 met: `recordEffortEvidence` writes failures for `mismatch` only; the deferral at `:144-146` and killed/no-log early return at `:113-121` are unchanged; the `verification-gate-failure` rule filters to `status === 'mismatch'` before match and message, so legacy `unverified` entries stop blocking with no migration; the `'unverified'` `EffortFailure` variant is retained.
- D5 met: `takeDeferredProgressionsForRerun` in `hook-state-tracking.ts` re-exported via `hook-state.ts`, matches skill case-insensitively, resolves phase per entry via `parseHandoffFile(...)?.handoff.phase ?? 'direct-mode'` (correct return shape — `?.handoff` unwraps the parsed handoff, matching every other callsite), compares handoff paths via `normalizeRepoRelative`, excludes the current dispatch, and is called on `verified` next to `clearMatchingEffortFailures`. Retire-not-apply is correct: applying a superseded deferred entry would replay a stale log path after the re-run.
- D6 met: reconcile targets are `pending_inline_completions` + `deferred_progressions` keys only; `writeFailure` returns unless `mismatch`; still-unverified targets append nothing, write nothing, keep their entry, report `still-unverified` (repeat-run no-op proven by the new posttool test and the reconcile CLI test); cleared latest-`unverified` records without an open entry are untouched; empty-pin targets stay `skipped-unclassifiable`.
- D7 met: preflight drops the import, the read, the `running_version` field, and the three flags; output is exactly the six keys asserted by the new spawned test with `floor === HOST_VERSION_FLOOR`.
- D8 met: both baseline slot cases lost `transcript_path` and the transcript `repo_files`; parity passes.
- D9 met: checksums regenerated in the final commit; the live runner spawns the scratch reconcile with `cwd: scratch` before receipts, non-fatal.

Criteria 1-11: all covered by the green suite (new allow tests for missing transcript entry/file, kept `2.1.279` mismatch, missing model/effort/version mismatch cases, legacy-`unverified`-allows-unrelated-dispatch test, sync-finished-fork-then-unrelated-dispatch test, killed-unverified-no-log test, retire-on-verified CLI test, inline absent-then-present close-once test) plus the greps, checksum regen, and the live run exit 0 above.

Tests exercise real hook entry points and CLIs against fixture transcripts and hook state; no mocks of the unit under test, no prose/output-wording assertions beyond literal commands and fixed tokens.

## Nits

- N1 — `run-effort-guard-live.ts` logs `(reconcile.stdout).split('\n').find(nonempty)`, which prints `reconcile: {` — the first line of pretty-printed JSON — rather than the exit or a result token. Cosmetic only; the checker is authoritative and the reconcile is non-fatal. Worth a `JSON.parse` + token or `tail` line, not blocking.
- N2 — A `deferred_progressions` target with no evidence record falls through `main` with no summary token. Unreachable in practice (deferred entries exist only after evidence), flagged in the report; a `skipped-*` token would be tidier.
- N3 — A `mismatch` deferred target re-appends a record every reconcile run while keeping its entry. Spec-conformant per D6 ("mismatch targets append plus write the failure") and flagged in the report; unbounded growth is a known ceiling, not a defect.

## Verdict

`nits` — all blocking checks green at head, every decision and criterion verified, three cosmetic nits recorded.

## Merge evidence (slot A, phase merge)

- Rebase target: `origin/main` `2708b59f1` ("add issues", issues-tree only); prior reviewed head `15a464265`; rebased head `25d4d5ac8`; worktree clean, rebase clean (no conflicts, no code-side changes on main).
- Checks rerun at rebased head `25d4d5ac8`:
  - `bun run hooks:parity`: 17 pass / 0 fail
  - `bun run contracts:verify`: `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only)
  - `bun run hooks:selftest`: 1895 pass / 0 fail / 123 files (covers `test` and `test_changed`, which are parity + contracts subsets)
- Push: `HEAD:main` to `origin`, fast-forward only.
