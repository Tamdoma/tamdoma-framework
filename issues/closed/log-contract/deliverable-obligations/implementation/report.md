# Implementation report: deliverable-obligations

Mode: inline fallback. Config says subagents, but two spawned workers exited immediately with zero tool calls reporting no filesystem/shell tools, so delegation was impossible and A implemented the plan's units in wave order in the leaf worktree. Transcripts: `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-deliverable-obligations-u1--/2026-10-09T01-38-56-967Z_01a11e50-3b47-7114-8785-dbae991fa54c.jsonl`, `/home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework-issues-worktrees-deliverable-obligations-u1--/2026-10-09T01-39-21-496Z_01a11e50-9b18-7114-8785-dbb0840d8cf2.jsonl`. The unused worker worktree was removed.

Base: 495ef81382c71efdce5e5c8152909bef77c7bf7b. Head: fa36ead84.

Commits: dec81c124 (U1), 40bd43d57 (U2), fcd904ccf (U3), fa36ead84 (U4).

## Changed files and reasons

- `.claude/hooks/infrastructure/deliverable-verification.ts`: obligation resolution (route/unit/handoff/log-facts), structured failed/unknown, triage record API, bullet/scan deletion, placeholder retarget.
- `.claude/hooks/infrastructure/walk-receipt.ts`: pure `latestCompletedPhaseDispatch` helper.
- `.claude/hooks/posttool/posttool-core.ts`: skillName threading, outcome recording, arm-on-verification-failure.
- `.claude/hooks/posttool/skill-completion.ts`: verification-detail threading, failure notice text.
- `.claude/hooks/userprompt/userprompt-controls.ts`: approve-path recheck plus refusal, drain moved last.
- `.claude/hooks/tests/deliverable-verification.test.ts`: rewritten for obligations and record scoping.
- `.claude/hooks/tests/walk-receipt.test.ts`: latest-dispatch case added.
- `.claude/hooks/tests/deliverable-notice.test.ts` (new): failure/pass notices, arm behavior, mismatch pin.
- `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` (new): A refusal/proceed/drain cases.
- `.claude/hooks/tests/verification-gates.test.ts`: early-exit pin updated to the conditional form.
- `.claude/hooks/tests/residue-gate-runner.test.ts`: skipped-gate case allows the run's own deliverable record.
- `.claude/hooks/tests/phase-advance-replays.test.ts`: r3 worker creates its report dir before DONE.
- `.claude/workflow/orchestrator/verification.md`, `interaction-checkpoints.md`: obligation check list, A-refusal qualifier.

## Done-criteria proof

- C1 obligations decide: `.claude/hooks/tests/deliverable-verification.test.ts` (#130 fail-plus-name, bullet invariance, #182 pass, batch units, nested/dir, unknown, placeholder) in `bun run hooks:selftest` — green.
- C2 failure notice: `.claude/hooks/tests/deliverable-notice.test.ts` (direct plus blueprint failure shape, pass keeps complete) in selftest — green.
- C3 A behavior: `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` (refusal naming phase plus check with state.md unchanged; no-gate fallthrough) in selftest — green.
- C4 two records plus scoped clear: deliverable-verification.test.ts two-attempts case plus gate-test fix-clears case in selftest — green.
- C5 retirement: `git grep -n "extractDeliverablePathFromListItem|readDeliverablesCreatedPaths|MAX_DELIVERABLE_SCAN_FILES" .claude/hooks/` exits 1 with empty output; repo-wide grep outside issues/ also empty.

## Bug fixes (before/after)

- Static early-exit pin (verification-gates.test.ts): red after U2 (exact-string `if (...) {` gone), updated to conditional form plus arm/noop pins — green.
- Skipped-gate zero-problems (residue-gate-runner.test.ts): red after U2 (run's own deliverable record), scoped to gate problems — green.
- r3 gate close (phase-advance-replays.test.ts): red after U2 (completion-time record blocks close), worker simulation creates report dir pre-stop — green.
- Deliberate breaks: U1 obligation-always-true turned 6 tests red; U2 inverted notice turned 2 red; U3 inverted refusal turned 4 red; all green after revert.

## Commands run

- `bun run hooks:selftest`: first run 2960 pass / 3 fail (122s); final run 2963 pass / 6 todo / 0 fail across 202 files (117s).
- checks `test` (parity plus contracts): pass (~2s). checks `test_changed` with AKROGON_BASE: exit 0. `bun run hooks:typecheck`: exit 0.
- `contracts:verify` prints pre-existing warnings for test-audit-backlink-portfolio malformed outputs_written (untouched files); result ok.
- No checksums.json exists in the repo; nothing to regenerate.

## Known limitations

- L1: dispatch records prune one hour after completion; past that, A fails closed on recorded (phase, skill) problems until scoped acceptance.
- L2: the no-dispatch fallback matches (phase, skill) without blueprint; a stale cross-blueprint record could refuse A until accepted.

## Unverified criteria

None.

## 2026-10-09 check.fix (merge-routed): red on base, failed stop

Merge attempt c4e85a26 routed `hooks:selftest` failing 4 composition-spine tests (ENOENT copying stage-10 service JSON into the stage-11 scaffold tmp dir) to this repair. Cause analysis: the leaf range `2ccc3953..HEAD` touches no related file (15 files: verification, posttool, userprompt, deliverable tests, two docs), and `git ls-tree` shows `stage11-site/src/data/` was never tracked, so `spineBuild`'s `copyFileSync` into `tmp/src/data/_approved/services/` fails deterministically with no plausible leaf cause. Base-run comparison per the shared-context rule:

- Leaf top 5153983a1: `bun run hooks:selftest` exit 1, 2974 pass / 6 todo / 4 fail across 205 files (116.88s). Failing: stage 11 `real astro build emits both service pages`, stage 11 `dist publishes through the dist-root-binding record contract`, stage 12 `typed payloads verify from built HTML through inputs.dist_root`, stage 12 `a scalar the page drops turns the spine red`. Tail: `error: script "hooks:selftest" exited with code 1`. Log: `implementation/merge-c4e85a26/selftest.log`, exit: `implementation/merge-c4e85a26/selftest.exit`.
- Detached base 2ccc3953415f2d40d2039365692a8c8dd999ebc0 (fresh worktree, frozen install): `bun run hooks:selftest` exit 1, 2945 pass / 6 todo / 4 fail across 203 files (117.48s). Same four failing tests, same ENOENT signature. Tail: identical exit-1 error. Log: `implementation/base-selftest-2ccc3953.log`, exit: `implementation/base-selftest-2ccc3953.exit`. Worktree removed after the run.

Both runs completed with kept exit statuses. The base failure explains the leaf failure (identical missing scaffold directory, identical tests). The failing expectation contradicts no brief outcome or real source of this leaf, so it is not a leaf Fix. No repair path; no commits made; worktree clean at 5153983a1.

2026-10-09 check.fix re-dispatch: same HEAD 5153983a1, same base 2ccc3953, no new review input. Reconfirmed `bun test ./composition-spine.test.ts`: 62 pass / 4 fail, same four tests. Prior base comparison stands; no rerun warranted.

## 2026-10-09 check.fix (F6): satellite phase-close producer timing

Merge attempt 57da4077 refreshed the base to 38662799a2c5003678f690684d582e607efedc76 (top 38694d663; the new base creates the stage-11 scaffold destination dirs, resolving F5) and routed one new failure: merge check `framework:verify` -> `test:satellite-content` -> `phase-close.test.ts:468` `content-verify closes through the repairs_with branch with the gate handoff`. The test declared `outputs.report_dir` in the gate handoff but created the directory only via `writeRepairs` after `completeDispatch`; the leaf's completion-time verification records that declared-but-missing output and the open checker refuses the close.

Repair (132ea9b62): create `testing/gates/verify-1` before `completeDispatch` so the simulated producer has its declared report directory when it completes; `writeRepairs` still writes the report into it and the close assertion is unchanged. Same repair class as the phase-advance-replays r3 fallout.

Proof: `bun run test:satellite-content` 254 pass / 0 fail (was 253 pass / 1 fail at merge). Post-repair checks at head 132ea9b62: parity 0, contracts 0, test_changed 0 (AKROGON_BASE=38662799a2c5003678f690684d582e607efedc76), selftest 3026 pass / 5 todo / 0 fail across 208 files. Logs: `implementation/fix-A-checks/`. A full `framework:verify` was attempted as extra evidence and killed at my 600s timeout mid-suite (zero fails in the portion that ran); merge_checks remain merge's to run.
