# Brief 1 — U1: env-keyed repo root cache

## 1. Goal

Implement plan decisions D1–D3 in `.claude/skills/_shared/libraries/repo-paths/index.ts`: the cached repo root is reused only while `CLAUDE_PROJECT_DIR` holds the same value (or the same absence) it was cached under; an explicit `setRepoRootOverride` is checked before the cache and keeps winning across env changes until `resetRepoRootCache()`; `claudeDir()` derives `.claude` under the current selection instead of its own cache. Brief done-criteria 1–3.

## 2. Numbered acceptance criteria

From plan.md criterion proofs (tests already committed, run them; write and edit no test):

1. New case `cached root follows an env restore, a delete and a subdirectory env` passes: in one process, after the cache warms under a temp `CLAUDE_PROJECT_DIR`, setting the variable to a subdir of the checkout returns that subdir, deleting it returns the checkout root, and `claudeDir()` as the first read after each change returns the current root's `.claude` — with no `resetRepoRootCache()` call.
2. New case `a bound override wins across env changes until resetRepoRootCache` passes: a cache warmed under env A does not hide a later `setRepoRootOverride(O)`; `repoRoot()` and `claudeDir()` return O/O/.claude while the env is rewritten; after `resetRepoRootCache()` the current env decides.
3. New case `an env change to a foreign checkout after caching raises the checkout-mismatch error` passes: after caching under a non-git temp env, changing `CLAUDE_PROJECT_DIR` to a different git checkout than cwd's makes the next `repoRoot()` throw the existing error naming both paths.
4. The 7 existing cases in `.claude/hooks/tests/repo-paths.test.ts` stay green unchanged.

## 3. Read-first list

- `.claude/skills/_shared/libraries/repo-paths/index.ts` — the file you change. Current order: `if (cachedRepoRoot) return cachedRepoRoot` → `repoRootOverride` → `CLAUDE_PROJECT_DIR` with checkout guard → `walkUpFind(cwd)` → `walkUpFind(__dirname)`; `claudeDir()` serves `cachedClaudeDir`.
- `.claude/hooks/tests/repo-paths.test.ts` — `CODE_ENV_KEYED` child script and `runScenario` show exactly what the implementation must print; read the three new tests (lines ~191–240) for the required behavior.
- `implementation/plan.md` in the leaf folder (D1–D3) — `/home/ivan/Work/infra/tamdoma/framework/issues/open/suite-test-isolation/repo-root-follows-env/plan.md`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — smallest correct diff.

## 4. Change list and needed interfaces

One file: `.claude/skills/_shared/libraries/repo-paths/index.ts`.

- Add `let cachedEnvKey: string | undefined = undefined;` recording the `CLAUDE_PROJECT_DIR` value (or its absence) the cache was resolved under.
- `detectRepoRoot()`: explicit override first — `repoRootOverride !== null` caches the override (keyed by the current env value) and returns it; then `cachedRepoRoot !== null && process.env.CLAUDE_PROJECT_DIR === cachedEnvKey` returns the cache; otherwise fall through to the existing env-with-guard → cwd walk-up → `__dirname` walk-up chain unchanged, recording `cachedEnvKey = process.env.CLAUDE_PROJECT_DIR` alongside every cached result.
- Remove `cachedClaudeDir`: `claudeDir()` becomes `path.join(detectRepoRoot(), CLAUDE_REL)`; delete the join-assignment sites inside `detectRepoRoot`.
- `resetRepoRootCache()` clears `cachedRepoRoot`, `cachedEnvKey` and `repoRootOverride` (and the removed `cachedClaudeDir` site).
- Public signatures unchanged: `repoRoot`, `resolveInRepo`, `resolveInClaude`, `resolveRepoPathField`, `resolveDeclaredArtifact`, `rootSpecDir`, `resolveRepoPathWithOps`, `setRepoRootOverride`, `resetRepoRootCache`.

Wave records: owns `index.ts` + `repo-paths.test.ts` (tests already committed, do not touch); no prerequisites; no shared test resource; shares no path with unit 2.

## 5. Do-not, reasons and exceptions

- Do not edit `repo-paths.test.ts` or any test file: tests are locked proofs of the criteria; a red test with correct code is a mismatch returned to A.
- Do not weaken the env/cwd checkout guard or its error message: criterion 3 asserts the existing refusal naming both paths.
- Do not add new exports, fallbacks, try/catch or configuration: the diff is the cache key, the override ordering and the `claudeDir` derivation, nothing else.
- Do not touch `pool-parity.test.ts`, `temp-project-root.ts`, `live-plan-run.ts` or `prepare-briefs-live-plan.test.ts`: sibling unit / explicit design exclusions.
- A planned test that stays red once your code is correct is a mismatch: return the conflicting requirement, the evidence and the smallest brief correction. Exception: a revised brief from A authorizing the change.

Reasons restated: locked tests prove criteria; guard semantics and scope are locked design; scope outside `index.ts` belongs to another unit or is excluded.

## 6. Ordered steps

1. Read `index.ts` and the three new tests; confirm the four acceptance criteria map to the scenario lines the child prints.
2. Edit `index.ts` per section 4. (~1 file, well under 12 turns.)
3. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree first (it has no node_modules), then the section-7 commands; expect 10/10 green.
4. Run `bun .claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts`; expect it to print no FAIL lines and exit 0.
5. Commit only `index.ts` on the detached HEAD with a message like `fix(repo-root-follows-env): key the cached repo root to CLAUDE_PROJECT_DIR` (no Test-Change trailer — no test file changed).

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` from your worktree; cite the printed `check <label>: <exit> <path>` lines:

- `akrogon run-check --name u1-repo-paths -- bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts`
- `akrogon run-check --name u1-fixtures -- bun .claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts`

Run `bun install --frozen-lockfile --backend=copyfile` once before the tests. Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

All 10 cases in `repo-paths.test.ts` pass under `--isolate`; fixtures script exits 0; `git show --stat HEAD` shows only `index.ts`; cite check lines. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
