# Worker brief 3 — recorder family and remaining parallel-only failures

## 1. Goal

Fix, inside their own test files, the parallel-only failures not already owned by sibling workers. Observed under `bun test --timeout=30000 --parallel=32` (pinned canary, fresh TMPDIR, leaf head 445a5a7b5): `capture-failure-mode.test.ts` (3 cases), `driver-failure-mode.test.ts` (2 cases), `website-writer-context.test.ts` (2 cases), `hook-state.test.ts` (1 case), `producer-consumer-bindings.test.ts` (unhandled ENOENT). Plan: D4; RC list in implementation note N3. Owned paths: the five `.test.ts` files named above, only for the fixes each needs.

## 2. Acceptance criteria

1. Each owned file passes standalone: `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u3 && TMPDIR=$(mktemp -d) node_modules/.bin/bun test --isolate ./.claude/hooks/tests/<file>` exits 0.
2. The full suite passes under `--parallel`: `TMPDIR=$(mktemp -d) node_modules/.bin/bun test --timeout=30000 --parallel=16 ./.claude/hooks/tests` exits 0 apart from the two planned-red tests in `parallel-selftest-exit.test.ts` (do not fix). Residual failures caused by sibling-owned files' bugs (u4-skill live-tree write still present on this base; stage-1 rename still present) are recorded in the report, not fixed here.
3. No assertion text changes; only state isolation (private scratch, fixture copies, per-test roots).

## 3. Read-first list

- `.claude/hooks/tests/capture-failure-mode.test.ts` — the `checkout gained entries during <case>` assertion diffs the live checkout around each capture case; its observed failures listed deleted `fixtures/csp-spine/recordings/stage-1/*` entries, i.e. collateral of the prereq-fails rename (sibling-owned). Verify whether any failure in this file is intrinsic; if all failures trace to sibling causes, this file needs no edit.
- `.claude/hooks/tests/driver-failure-mode.test.ts` — `cpSync(join(repoRoot, '.claude'), join(repo, '.claude'))` at ~lines 96/184 copies the live tree; observed fails `overlapping recorder proofs preserve existing consumer and developer fixture files` and `record-mockup-bundle.ts: claude exit 1 removes owned scratch, the consumer link, and releases the flock`.
- `.claude/hooks/tests/website-writer-context.test.ts` — observed fails `write-content apply-change: injector exits 0` / `carries the writer brief library` with `inject-context: skill write-content has subroutines/ but no routes: frontmatter map`. `inject-context`/`context-build` anchor `root` to the live `.claude` via `import.meta.dir`.
- `.claude/hooks/tests/hook-state.test.ts` — `beforeAll` cpSyncs `.claude/{workspaces,extensions,schemas,skills,workflow}` into tempRoot (~line 1006); observed `mkDirAndCopy` ENOENT consistent with a transient dir under `.claude/skills/` appearing mid-copy (sibling RC1). Verify intrinsic vs collateral.
- `.claude/hooks/tests/producer-consumer-bindings.test.ts` — unhandled `ENOENT lstat .claude/skills/u4-skill` inside a `.claude` tree copy; sibling RC1 collateral. Verify.
- `.claude/hooks/tests/recorder-proof-isolation.test.ts`, `recording-driver-cleanup.test.ts` — same `cpSync(repoRoot/.claude)` family; not observed failing at 32 but adjacent.
- `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` — source-scan rules any edit must satisfy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

For each owned file: reproduce the failure under `--parallel` (criterion 2's command suffices; a narrower repro may loop `--parallel=8` over a file subset). Diagnose each failure as intrinsic (this file's own shared state) or collateral (sibling's live-tree mutation: `u4-skill` create/remove in `step-commit.test.ts`; `recordings/stage-1` rename in `prereq-fails.test.ts`).

- Intrinsic shared state → fix inside this file only: give the case a private copy or mkdtemp root; keep every `expect` byte-identical.
- Collateral → no edit; name the sibling root cause in the report (A's sweep re-verifies after siblings land).

Land-first prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `step-commit.test.ts`, `prereq-fails.test.ts`, `csp-spine.test.ts`, `parallel-selftest-exit.test.ts`, `batch-lane.ts`, `inject-context.ts`, `context-build.ts` or any production script — sibling-owned or out of scope; the exception is a revised brief from A.
- Do not change any `expect(...)` assertion text or scenario — design's isolation-only scope.
- Do not write new tests — worker rule; a needed-but-missing case is a mismatch report.
- Do not weaken copy filters to hide the phantom dir (e.g. excluding `u4-skill` by name) — that papers over a sibling bug instead of removing it.

Reasons restated: sibling-owned files are parallel fixes; assertion changes hide regressions; exclusions-by-name entrench the race.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u3`, `bun install --frozen-lockfile --backend=copyfile` under `flock "$(git rev-parse --git-path akrogon-install.lock)"`.
2. Read the read-first list and the pasted evidence.
3. For each observed failure, classify intrinsic vs collateral (criteria 2–3), fix intrinsics in-file.
4. Run criterion 1 per edited file; then criterion 2; iterate to green or to a documented sibling-blocked residual.
5. Commit each owned file's fix in one commit per file (or one commit if all share one mechanism); messages `fix(<area>): <isolation>` each carrying `Test-Change: <path> source: parallel run of hooks:selftest at 445a5a7b5 <observed failure>` per changed old test file. Files needing no edit produce no commit — that is a valid outcome with the diagnosis in the report.
6. Fill the report block, naming per file: intrinsic fix applied / collateral of <sibling root cause>.

Advisory size: up to 5 files, under 25 turns.

## 7. Commands

Changed-test command (run after the last commit): `AKROGON_BASE=1a9e863f6d84de5ee199fee475bbeac2a75be6f8 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''`

## 8. Done-when, evidence and report

Done when: criteria 1–3 green or sibling-blocked with named causes, commits exist for edited files, changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
