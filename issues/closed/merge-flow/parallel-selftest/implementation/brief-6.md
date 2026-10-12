# Worker brief 6 — residual parallel-only failures sweep

## 1. Goal

Diagnose and fix, in their own files, the parallel-only failures still unexplained after the landed sibling fixes (u4-skill live-tree write and stage-1 fixture rename are already fixed at head). Owned paths: `.claude/hooks/tests/unit-outcome-consumers.test.ts`, `batch-size-fit.test.ts`, `scratch-writer-cleanup.test.ts`, `effort-guard-export.test.ts`, `scratch-writer-isolation.test.ts`, and `.claude/hooks/tests/csp-spine.test.ts` only if its stage-5 failure is intrinsic. Plan: D4, wave 2b U8.

## 2. Acceptance criteria

1. Each edited owned file passes standalone: `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u6 && TMPDIR=$(mktemp -d) node_modules/.bin/bun test --isolate ./.claude/hooks/tests/<file>` exits 0.
2. `TMPDIR=$(mktemp -d) node_modules/.bin/bun test --timeout=30000 --parallel=16 ./.claude/hooks/tests` — your fix is green when no failure traces to an intrinsic bug in an owned file. Failures traced to sibling-owned live-tree writers (validate-handoff-schema's `write-content/SKILL.md` swap, `test-route-fixture`, `test-business-paths-fixture`; batch-scripts' `test-bsf-scripts-batch`; handoff-fit's `_test-fit-badrender`) and the two planned-red `parallel-selftest-exit.test.ts` tests are recorded, not fixed.
3. No `expect` text changes; isolation/state fixes only.

## 3. Read-first list

- `.claude/hooks/tests/unit-outcome-consumers.test.ts` — observed `create emits only unfinished units` and `sync sources status from the outcome store` failing; a sibling run reported a doubled path `…/<tmp>/unit-outcome-consumers-X/../../../scratch/...`, i.e. a child or fixture resolving a relative `TMPDIR`/`..` segment under parallel. Check its scratch-path construction and child env.
- `.claude/hooks/tests/batch-size-fit.test.ts` — observed `ENOENT .claude/skills/test-bsf-scripts-batch` (sibling collateral from batch-scripts' live write — batch-scripts is U7, fixed in parallel with you) and `routes scratch through os.tmpdir`/`size-fit copies live under disjoint os.tmpdir roots removed by cleanup` from the earlier unpinned run. Verify which failures remain intrinsic.
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts`, `effort-guard-export.test.ts`, `scratch-writer-isolation.test.ts` — observed ENOENT/capture/effort-guard evidence-routing failures in parallel runs; `scratch-writer-isolation` uses `$TMPDIR/swi/` as a shared parent (mkdirSync recursive is idempotent; check whether per-child content races).
- `.claude/hooks/tests/csp-spine.test.ts` — stage-5 `SITEMAP_FINALIZER_STALE` DeployHalts appeared in sibling parallel runs. Its stage-1 lives under a `createFixtureRoot` private copy already; check whether stage-5's site build touches shared paths or is timing-sensitive.
- `.claude/hooks/tests/capture-failure-mode.test.ts`, `driver-failure-mode.test.ts`, `recorder-proof-isolation.test.ts` — all owned-file collateral per the u3 diagnosis (`cpSync(repoRoot/.claude)` + checkout-guard diffs). Re-verify under your parallel run only; do not edit unless a fresh intrinsic cause appears, then report it as a mismatch instead of editing.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

For each observed failure: reproduce under `--parallel` on the current head (u1+u2 fixes are in: head `ce59a3f16`), classify intrinsic vs collateral (naming the sibling file if collateral), and fix intrinsics inside the owning file with private state. No cross-file fixes. If a whole file turns out collateral-only, no edit is a valid outcome — record the cause per file.

Land-first prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `step-commit.test.ts`, `prereq-fails.test.ts`, `validate-handoff-schema.test.ts`, `batch-scripts.test.ts`, `handoff-fit.test.ts`, `parallel-selftest-exit.test.ts`, `capture-failure-mode.test.ts`, `driver-failure-mode.test.ts`, `recorder-proof-isolation.test.ts`, or production files — sibling-owned or out of scope; mismatch return instead.
- Do not change `expect` assertion text or scenarios — isolation only.
- Do not add sleeps, retries, or name-based excludes — fix the shared state itself.
- Do not write new test files — worker rule.

Reasons restated: the wave partitions ownership by file; masking survives the run but not review.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u6`, `bun install --frozen-lockfile --backend=copyfile` under `flock "$(git rev-parse --git-path akrogon-install.lock)"`.
2. Run a scoping parallel pass: `TMPDIR=$(mktemp -d) node_modules/.bin/bun test --timeout=30000 --parallel=16 ./.claude/hooks/tests` and extract the failing set for owned files (head now has the u1/u2 fixes, so prior collateral may already be gone).
3. For each owned failure: standalone repro, root cause, in-file fix (criteria 1–3).
4. Re-run criterion 2 to confirm your files are clean.
5. Commit one commit per owned file touched with `Test-Change: <path> source: parallel run of hooks:selftest at 445a5a7b5 <observed failure>`.
6. Fill the report block with per-file intrinsic/collateral disposition.

Advisory size: up to 6 files, under 30 turns.

## 7. Commands

Changed-test command (run after the last commit): `AKROGON_BASE=1a9e863f6d84de5ee199fee475bbeac2a75be6f8 akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-flow/parallel-selftest --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''`

## 8. Done-when, evidence and report

Done when: criteria 1–3 green or sibling-blocked with named causes, commits on detached HEAD, changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
