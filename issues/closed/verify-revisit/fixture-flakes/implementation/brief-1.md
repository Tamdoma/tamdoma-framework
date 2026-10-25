# Brief 1 — phase-capture minimal consumer (leaf fixture-flakes, unit U1, plan D1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/fixture-flakes-u1` (detached at leaf HEAD 74043da38). Edit and commit only there.

## 1. Goal

`makeConsumer` in `.claude/hooks/tests/phase-capture.test.ts` stops doing whole-checkout work (git archive of HEAD + tar extract + `bun install`) and becomes a minimal private fixture: mkdtemp root, `git init -q`, symlink `<root>/.claude` → the real checkout's `.claude`, stripped env. The whole file must drop from ~82 s to seconds and the already-committed red guard test must pass.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/phase-capture.test.ts` fully green, every existing case assertion preserved (resolved research launch + provenance loop, MISSING stop naming `section_sequence_path`, AMBIGUOUS gate).
2. The committed guard "the consumer fixture carries no whole-checkout archive or install" passes: consumer root ≤ 8 entries, no real `node_modules` (absent or symlink).
3. Deliberate-break evidence (never committed): plant `spawnSync('bun', ['install', '--frozen-lockfile'], ...)` back inside the new `makeConsumer` → guard test red; paste the red line in your report, then revert.
4. File-header comment updated to describe the minimal fixture (it currently describes HEAD archive + install).

## 3. Read-first list

- Your file: `.claude/hooks/tests/phase-capture.test.ts` (all of it).
- `/.claude/workflow/scripts/lib/phase-capture.ts` — `captureStage`, `spawnBun` (scripts spawned with `cwd: consumer.root`), `writeSpecRoots`, `declaredPin`.
- `/.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot`: no `CLAUDE_PROJECT_DIR` → `walkUpFind(process.cwd())` looks for `.claude/workflow/orchestrator.md` (satisfied through the symlink); `TEST_SPEC_ROOT_ENV` wins when set (it is unset in consumer.env).
- `/.claude/hooks/infrastructure/handoff-resolver.ts` top — imports `js-yaml`; bun resolves it via the script's real path inside the real checkout.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Replace `makeConsumer` body. Keep signature `(scratch: string) => ReplayConsumer` and return shape `{ root, revision, env, trap_log_path, trap_preload_flag, tracked_bytes }`. `revision` = `git rev-parse HEAD` of the real repo (cheap); `tracked_bytes: []` is fine.
- The consumer `env` keeps stripping `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `ANTHROPIC_API_KEY` (resolver subprocesses must `walkUpFind` the consumer root, not the leaf worktree).
- `git init -q` in the root (keeps the root "real" like production consumers and isolates `git rev-parse` calls).
- Symlink `node_modules` is allowed but prefer omitting it; bun resolves `js-yaml` from the spawned script's realpath. If a subprocess import fails for a bare specifier, symlink `node_modules` → repo's (still satisfies criterion 2).
- Remove now-unused imports (`execFileSync`, `tar` helpers) only if truly unused.
- Seed writes, `fakeLaunch`, assertions: unchanged.

## 5. Do-not

- Do not edit any file outside `.claude/hooks/tests/phase-capture.test.ts`. Reason: unit owns only this path. Exception: none — a need elsewhere is a mismatch, return it with evidence.
- Do not weaken or remove the committed guard test or any existing case assertion. A red existing case after your change is a defect in your fixture, fix the fixture; if you prove the expectation itself is wrong, return a mismatch, never a test edit.
- Do not spawn `bun install`, `git archive`, or `tar` in the fixture. No exception.
- Do not write inside the real checkout (`.claude` symlink is read surface only). Verify: `git -C <repo> status --porcelain` clean after your test run (module-level `node_modules/` ignored line is fine, it's a directory already ignored).
- Do not commit the deliberate break.

Restated: one owned file, guard and assertions intact, no archive/install, nothing written to the real checkout, break never committed; anything outside is a mismatch back to A.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/fixture-flakes-u1 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
2. Rewrite `makeConsumer` per section 4; update the header comment.
3. Run `bun test ./.claude/hooks/tests/phase-capture.test.ts` — expect all green including the guard (acceptance 1–2).
4. Deliberate break per acceptance 3, record red output, revert.
5. Commit your chunk with trailer `Test-Change: .claude/hooks/tests/phase-capture.test.ts leaf fixture-flakes plan D1: minimal private consumer fixture replacing HEAD archive+bun install; guard case added, existing assertions preserved`. Report the commit id.

Advisory: 1 file, ~15 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Tests: `bun test ./.claude/hooks/tests/phase-capture.test.ts`
- Keep output only via `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line. `akrogon log <path>` reads it back.

## 8. Done-when, evidence and report

All three cases + guard pass on the minimal fixture; wall time of the file run pasted; deliberate-break red line pasted (reverted); commit id reported; `git status` of your worktree clean and the real checkout unmodified.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
