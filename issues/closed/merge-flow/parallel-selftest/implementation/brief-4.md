# Worker brief 4 — validate-handoff-schema live-tree writes

## 1. Goal

Make `.claude/hooks/tests/validate-handoff-schema.test.ts` stop mutating the live `.claude/` tree. Under `bun test --parallel`, its `workspace-state-scoping` and `workspace-pathing-migration` describes overwrite `.claude/skills/write-content/SKILL.md` (a committed production file) for their whole window, and fixture skills `test-route-fixture`/`test-business-paths-fixture` are created under `repoRoot()/.claude/skills`. Concurrent readers (website-writer-context's `inject-context` → `has subroutines/ but no routes`, capture-failure-mode's checkout-guard gain assertions, every `cpSync` of `.claude`) observe the swap mid-run. Plan: D4, wave 2b U6. Owned paths: `.claude/hooks/tests/validate-handoff-schema.test.ts` only (plus a new harness helper under `.claude/hooks/tests/harness/` only if a shared seam is required — prefer in-file).

## 2. Acceptance criteria

1. `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u4 && TMPDIR=$(mktemp -d) node_modules/.bin/bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` exits 0.
2. `TMPDIR=$(mktemp -d) node_modules/.bin/bun test --timeout=30000 --parallel=16 ./.claude/hooks/tests` — your fix is green when no failure traces to this file: no `has subroutines/ but no routes` on `write-content`, no `??`/modified `.claude/skills/write-content/SKILL.md` or `test-route-fixture`/`test-business-paths-fixture` entries in checkout-guard diffs, no `.bak` residue. Failures traced to sibling-owned writers (`test-bsf-scripts-batch` in batch-scripts.test.ts, `_test-fit-badrender` in handoff-fit.test.ts) and the two planned-red `parallel-selftest-exit.test.ts` tests are recorded, not fixed.
3. Every describe keeps asserting the same validator behavior; no `expect` text changes.
4. `git status --porcelain` clean after the runs.

## 3. Read-first list

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `resolveInRepo('.claude','skills','write-content','SKILL.md')` swaps at ~6472 and ~6716 (`workspace-state-scoping`, `workspace-pathing-migration`); fixture dirs at ~3735 (`test-route-fixture`) and ~7073 (`test-business-paths-fixture`).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot()` resolution order: `repoRootOverride` (in-process `setRepoRootOverride`) → `CLAUDE_PROJECT_DIR` env → cwd walk. `TEST_SPEC_ROOT_ENV` redirects `.spec` only, not `.claude`.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — how the global spec sandbox is installed; check whether a repo-root override pattern already exists for tests.
- `.claude/hooks/tests/step-commit.test.ts` (current head) — the just-landed pattern for private `.claude` trees under `tmpDir` (copied script closure).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Route the three live-write sites onto a private repo root:

- If the tested code paths stay in-process, `setRepoRootOverride(privateRoot)` (with a minimal private `.claude` mirror — copied `skills/write-content/SKILL.md`, `_shared/constants/batch-slot-pool.json`, and whatever the run errors name) inside the affected describes with restore in `afterAll`/`finally` is the sanctioned seam.
- If spawned children need the same view, pass `CLAUDE_PROJECT_DIR=<privateRoot>` (must itself be a git root: `git init` the private root) in the child env — the "env/cwd checkout guard" throws if CLAUDE_PROJECT_DIR's checkout differs from cwd's, so either cwd the child inside privateRoot or unset the env in children that cwd elsewhere.
- The live tree may still legitimately be *read* by unrelated describes in this file — only the three mutation sites move.

Land-first prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `write-content/SKILL.md`, repo-paths, spec-sandbox-preload, or any production/library file — the exception is a mismatch return.
- Do not change `expect` assertions or validator-behavior scenarios — isolation only.
- Do not paper over races by adding excludes or sleeps — remove the shared write.
- Do not write or edit other test files — mismatch return instead.

Reasons restated: production files and sibling test files are outside this unit; the goal is removing shared writes, not masking them.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u4`, `bun install --frozen-lockfile --backend=copyfile` under `flock "$(git rev-parse --git-path akrogon-install.lock)"`.
2. Read the read-first list; decide override vs child-env per site.
3. Apply the change (criteria 1–3).
4. Run criterion 1; iterate to green.
5. Run criterion 2; confirm nothing traces to this file.
6. Commit only owned paths; message `fix(validate-handoff-schema): bind fixture skills and write-content swap to a private repo root` (adjust to mechanism) with trailer `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts source: parallel run of hooks:selftest swapped live write-content/SKILL.md and created live fixture skills, racing sibling readers`.
7. Fill the report block.

Advisory size: 1 file (large), under 25 turns.

## 7. Commands

Changed-test command (run after the commit): `AKROGON_BASE=1a9e863f6d84de5ee199fee475bbeac2a75be6f8 akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-flow/parallel-selftest --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''`

## 8. Done-when, evidence and report

Done when: criteria 1–4 green or sibling-blocked with named causes, commit on detached HEAD, changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
