# Worker brief: root-influence U2 — detectRepoRoot checkout mismatch

Worktree (edit, test and commit ONLY here): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-influence-u2`

## 1. Goal

Leaf `root-influence`, unit U2: `detectRepoRoot` refuses when `CLAUDE_PROJECT_DIR` resolves to a git checkout different from the current directory's, naming both paths — while every non-git fixture root and unset/equal env keeps today's behavior. Plan decisions D3, D5, D6. Brief done-criterion 6.

## 2. Acceptance criteria

6. With `CLAUDE_PROJECT_DIR` set to a different checkout than the cwd's git toplevel, `detectRepoRoot` refuses naming both paths. With it equal or unset, behavior is unchanged.

Unchanged-behavior cases that MUST stay green and are part of this criterion: `CLAUDE_PROJECT_DIR` equal to the cwd toplevel; set to a subdirectory of cwd's checkout (its toplevel equals cwd's); set to a non-git temp root (fixture pattern used by ~25 existing tests); cwd outside any git checkout; env unset. Prove via real child-process spawns, not stubs.

## 3. Read-first list

- `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` (:40-64), `walkUpFind`, caching.
- `.claude/hooks/tests/git-ops.test.ts` — git-inited tmpDir + `CLAUDE_PROJECT_DIR` pin (:15-45) calling `repoRoot()` in-process.
- `.claude/hooks/tests/step-commit.test.ts` — same pattern (:17-80).
- `.claude/hooks/tests/harness/temp-project-root.ts` — the non-git fixture-root pattern that must keep working.
- `issues/chart/worktree-isolation/forks/proofs.md` P8 (in the registered checkout): `git rev-parse --show-toplevel` prints the checkout root from root and subdirectory.

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/repo-paths/index.ts`, NEW `.claude/hooks/tests/repo-paths.test.ts`, `.claude/hooks/tests/git-ops.test.ts`, `.claude/hooks/tests/step-commit.test.ts`. No prerequisites; no shared test resource.

In `detectRepoRoot`, inside the existing `if (process.env.CLAUDE_PROJECT_DIR)` branch, before caching:

- `const cwdTop = realpath of git rev-parse --show-toplevel at cwd=process.cwd()` (spawnSync/execFileSync, null on non-zero exit).
- `const envTop = realpath of git rev-parse --show-toplevel at cwd=<env value>` (null on non-zero exit or on realpath ENOENT — a nonexistent env dir yields no toplevel, same as a non-git dir).
- Refuse ONLY when both are non-null and differ: throw `Error` naming the `CLAUDE_PROJECT_DIR` value and the cwd toplevel path.
- Both-null, either-null, or equal: unchanged behavior (env wins verbatim, then the two walkUpFind fallbacks).
- Style follows the file: `import * as fs`, `import * as path`; add `spawnSync` or `execFileSync` from `child_process` matching neighboring files' import form; realpath via `fs.realpathSync` (wrap in try/catch or use a small helper that returns null — an ENOENT on the env dir is a permitted state, not a crash).

In `.claude/hooks/tests/repo-paths.test.ts` (new file, inside the `hooks:selftest` glob):

- Helper `runDetect(cwd: string, env: Record<string,string|undefined>)` spawning `process.execPath` with `bun -e` code that imports `detectRepoRoot` from the real `repo-paths/index.ts`, prints the result or the thrown message, and exits accordingly.
- Cases: (a) env = a second `git init`ed temp dir, cwd = this checkout → nonzero, message names both the env dir and cwd's toplevel; (b) env = cwd's toplevel → returns it; (c) env unset, cwd = this checkout → returns this checkout's toplevel; (d) env = non-git `mkdtemp` dir → returns it unchanged; (e) env = a subdirectory inside this checkout → accepted; (f) env = a second git root while cwd = a different second git root (two `git init`ed temp dirs) → refused. Clean up every temp dir in `finally`.

In `git-ops.test.ts` and `step-commit.test.ts`:

- Both pin `CLAUDE_PROJECT_DIR` to a git-inited temp repo and then call `repoRoot()` in-process with cwd still inside the real checkout — exactly the refused case under the new rule. Add `process.chdir(tmpDir)` right after the env pin (save the prior cwd, restore it in `afterAll` alongside the existing env restore). No other change.

## 5. Do-not, reasons and exceptions

- Do NOT refuse on every env/cwd difference: a literal "env ≠ cwd toplevel" rule breaks ~25 tests that pin `CLAUDE_PROJECT_DIR` to non-git temp roots while cwd sits in the checkout (`createTempProjectRoot`, `run-hook`, enforcement-parity). The refusal needs BOTH sides to be real git checkouts. Exception: none.
- Do NOT touch `paths.test.ts`, `hook-state.test.ts` or any other test file: their temp roots are not git checkouts and keep passing. Exception: a file that also git-inits its env root gets the same `process.chdir` adaptation and is named in the report.
- Do NOT change `detectRepoRoot`'s signature, cache fields, or the walkUpFind fallback order: callers depend on them. Exception: return a mismatch with evidence.
- Do NOT add fs-walk marker checks to detect "checkout": `git rev-parse` is the definition, worktrees use `.git` files that fs checks miss. Exception: none.
- On conflict: return a mismatch naming the conflicting requirement, the actual code/interface or scale evidence, and the smallest brief correction — never change scope yourself. The exception is a revised brief from A.

## 6. Ordered steps

Advisory size: 4 files, under ~40 turns.

1. Install deps once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` in the worktree.
2. Write `repo-paths.test.ts` first; run it against the unmodified source and paste which cases are red (expect (a) and (f) red): `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts`.
3. Implement the `detectRepoRoot` check.
4. Apply the `process.chdir` adaptation to `git-ops.test.ts` and `step-commit.test.ts`.
5. Green runs: `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts`, `bun test --isolate ./.claude/hooks/tests/git-ops.test.ts`, `bun test --isolate ./.claude/hooks/tests/step-commit.test.ts`.
6. Run the section-7 gate command.
7. Commit with the trailer below.

## 7. Commands

Required gate (run from the worktree root):

```
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf sh -c 'bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Commit message: one commit, e.g. `fix(repo-paths): refuse CLAUDE_PROJECT_DIR naming a different checkout`; final trailer block MUST include two lines (one per changed existing test file; the new repo-paths.test.ts needs none):

```
Test-Change: .claude/hooks/tests/git-ops.test.ts leaf root-influence: added process.chdir to its git fixture so cwd matches the pinned CLAUDE_PROJECT_DIR; no existing expectation changed
Test-Change: .claude/hooks/tests/step-commit.test.ts leaf root-influence: added process.chdir to its git fixture so cwd matches the pinned CLAUDE_PROJECT_DIR; no existing expectation changed
```

Return the commit ID plus the filled-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results, including which cases were red before the source change>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
