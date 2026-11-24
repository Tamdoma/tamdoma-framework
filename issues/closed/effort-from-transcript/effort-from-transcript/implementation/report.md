# implement — report

Mode: serial-solo (plan's single unit; no workers, no sub-briefs).
Base: `01569d27e7` → head `d1de88893` (test commit `fbfc5de729` red-first on main).

## Changed files and reasons

Product:
- `.claude/hooks/infrastructure/effort-guard.ts` — dropped `hookEffortLevel` from `EvidenceObserved` and the `hookOk` term.
- `.claude/hooks/infrastructure/effort-evidence.ts` — removed `hookEffortLevel` input, `observed.hook_effort_level`, `hook-effort-mismatch` reason; `collectObserved(entries, complete)`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `DeferredProgression.last_assistant_message`; removed `effort_level` from `SuspendedStop`/`PendingSkillStop`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `holdPendingStop` drops `effort_level`; `clearEffortFailure` deletes the effort-veto `hard_breaks` fact.
- `.claude/hooks/posttool/skill-completion.ts` — `EFFORT_MISMATCH` code; mismatch defers like unverified with `last_assistant_message`; notice names `recheck with …`.
- `.claude/hooks/posttool/{posttool-skill,posttool-taskstop-skill,subagentstop-skill}.ts` — deleted `effortLevelOf` and all `hookEffortLevel`/`effort_level` writes and reads.
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` — deleted the effort-failure spawn block; failures hold only their own dispatch.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — rebuild takes `lastAssistantMessage`; verified drain resolves the live dispatch and completes it (`recheck` when claimed, rebuilt `effortEvidence` when unclaimed).
- `.claude/hooks/scripts/recheck-completion.ts` — fork rebuild falls back to `deferred_entry.last_assistant_message`; drains through the completer; `takeDeferredProgression` consumed on verified.

Tests (all cited by `Test-Change:` trailers on `d1de88893`):
- `effort-evidence`, `effort-guard`, `dispatch-outcome`, `fork-terminal-stop`, `phase-advance-replays`, `residue-gate-runner`, `subagent-stop-handler` — fixture fields removed / old-behavior assertions updated.
- `effort-failures` — deleted 14 tests asserting the removed cross-spawn block; kept 6 still-true ones; mismatch completion test asserts deferral.
- `effort-evidence-reconcile` — fixture skill gained `context: fork` (was silently treated inline, hiding the deferred fork route); mismatch-deferral seeds gain `forkPromptEntry` for the delivery check; live-drain asserts the completer's own record.
- `phase-aware-residue`, `pretool-skill` — effort failures no longer gate spawns; assertions updated.
- `subagent-stop-completion` — positional mismatch expects `EFFORT_MISMATCH … recheck with`.

## Proofs

- `bun run hooks:typecheck` — clean (check-effort-typecheck log, pre-commit re-run clean).
- `bun test --isolate` `effort-failures.test.ts` — 26 pass, 0 fail.
- `bun test --isolate` `effort-evidence-reconcile.test.ts` — 15 pass, 0 fail.
- `bun test --isolate` `subagent-stop-completion.test.ts` — 19 pass, 0 fail.
- `bun test --isolate` `subagent-stop-handler.test.ts pretool-skill.test.ts phase-aware-residue.test.ts` — 92 pass, 0 fail.
- `akrogon verify` on `d1de8889` — **green** (all `checks` on fresh checkout).
- `hooks:verify` in-worktree: all leaf-touched tests green; two unrelated `beforeEach` timeouts (`write-lane-reachability`, `landing-composition`) reproduce identically on clean main — environment flake, not the diff. `akrogon verify` is the authoritative receipt and is green.

## Criterion map (plan.md)

- C1 Buffalo record verifies from transcript alone → Buffalo projection replay test (pass).
- C2 differing `effort.level` payload verifies → `effort-hook-level` test (pass).
- C3 mismatch defers, notice names recheck → mismatch-deferral test (pass).
- C4 mismatch failure never blocks unrelated spawn → `an effort mismatch failure allows an unrelated spawn` (pass); rule block deleted.
- C5 reconcile drains stored mismatch to passed → `reconcile-effort-3` (pass).
- C6 printed recheck drains; `last_assistant_message` re-verifies → `reconcile-effort-4`, `reconcile-effort-5` (pass).

## Notes

- Deviation found during implementation: the seeded `test-reconcile-worker` fixture lacked `context: fork`, so `isInlineSkill` routed deferral drains around `replayDeferred`; fixed in the fixture (cited above).
- `applyDeferredProgression` runs the completer for live records so `completion_outcome` finalizes; dispatch-less drain retained for pruned records.
- Known limitation: two environment-flake test timeouts listed above; unrelated to this diff.

## 2026-11-22 check.fix

Findings handed to A from `review-B.md` (B repaired F2–F5 itself at `45079b876`):

- **F1 (both reviews) — `toolUseResult` leak in the Buffalo fixture.** Fixed `capture-projection.ts` to blank scalar `toolUseResult` (classifier reads only `success`/`tool_use_id` on records); re-recorded `buffalo-taskstop.jsonl` via the README capture command — 283 entries, zero residual client text (grep for buffalo/extermin/pest/sitemap slugs/paths = 0). The red-first test commit was amended and the chain replayed, so raw content never lands: test commit `fbfc5de729` → `a357fec328`, product `d1de88893` → `106821eda8`, B's repairs replayed to `…b98c698d71`.
- **F6 — stale `hooks:verify` evidence.** Reran the planned command on the repaired head twice: `check-effort-verify-fix-…3275210.log` red on two unrelated environment timeouts (`verify-history-free` 306s, `effort-guard-export` 154s — both pass standalone in 90s); `check-effort-verify-fix2-…1220223.log` exit 0, full suite green on `b98c698d71` (both flaky cases pass, 160s and 41s under load).
- **Refresh**: branch rebased onto `origin/main` `89f8eb7d5f` (prior base `01569d27e7`, prior head `d1de88893` + B repairs `45079b876`; new head `b98c698d71`). No conflicts; the F1 fixture rewrite rides the rebase.
- `akrogon verify` on `b98c698d71` — **green** (`verify leaf b98c698d71…: green`).
- Head then rewrote to `98bb1b3d3b` (trailer-only: `Test-Change:` citations for the two fixture files on the test commit `7ee81b03b9`); tree identical to `b98c698d71` (`git diff` empty), so the verify receipt and the `fix2` suite log stand.

## 2026-11-22 check.fix — red merge-exit rerun

Second land run `a50f2fe1` (base `bbc90fb60a`, top `679ed14359`) exited red on `bun run framework:verify`. B's re-check reproduced the surviving failure on the unchanged top and dispositioned it main red: `chain-timeout.test.ts` still supplied the old 15-second deadline while `chain-evidence-replay.test.ts` has carried a 34-second registered kill limit since main `793f363567`. The leaf worktree already sat on that top; all ten reviewed patches are intact.

- **Reproduction**: `check fix-red-chain-deadline: 1` — the child replay test passed under its own 34-second limit and exited 0 where the deadline proof expected nonzero.
- **Repair** `5b218f2f7b`: `assertChainDeadline('chain-evidence-replay.test.ts', 34_000)` — the reproduction argument follows the registered kill limit (the rule this test's sibling call already follows), so the child's own timeout, not the proof's number, decides when it dies; the shim sleeps 2 s past it and the detached grandchild is reaped before its marker write. One-line change plus `Test-Change:` trailer.
- **Green**: `check fix-chain-deadline-green: 0` — both deadline proofs pass (14.5 s and 36.6 s). `check fix-hooks-verify: 0` — the planned leaf command is green on `5b218f2f7b` (5,979 passes). `akrogon verify` on `5b218f2f7b` — green (cheap receipt).
- `akrogon run-check` refuses `bun run framework:verify` (merge_checks run through the land run only); the failure was reproduced and proven with the narrower `chain-timeout` command per the run-check refusal message. The second red unit (`sb-hero-first-paint hidden-scroll-io`) was already dispositioned inconsistent by B — the exact command passed on the same top in `check-merge-red-hero-first-paint`.
