# Brief 2 — U2: run-with-checkout-guard.ts + hooks:selftest rewiring

## 1. Goal

New entry script `.claude/hooks/scripts/run-with-checkout-guard.ts` that wraps `hooks:selftest`'s test command and fails the run when the checkout changed, plus the `package.json` rewiring. Plan decisions: D1, D3, D5, D6, D7, D8.

## 2. Acceptance criteria

`bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts` (committed, red before this unit) goes fully green:

1. A child write changing a tracked file's content fails (exit 1) naming the path — including a second write to a file already modified before the run, and a deleted tracked file.
2. A new untracked non-ignored file fails naming the path — including a file inside a directory that is itself new (each path, not collapsed).
3. A new file under `.spec/` fails naming the path (`.spec/` is gitignored; detect by filesystem walk, not git).
4. A clean run passes the child's exit status through unchanged; pre-existing drift (modified tracked file, existing untracked file) is not blamed. A new ignored file also fails naming the path (check-scratch guarantee carried over).
5. A failed git read on the checkout fails the run naming the git command and its error.
6. `package.json` `hooks:selftest` is exactly `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests`.

## 3. Read-first list

- `.claude/hooks/scripts/checkout-guard-shared.ts` — exports `describeChildFailure`, `runGuardedChild`, `sweepGuardLanes`, `snapshotIgnoredEntries` (frozen by U1).
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — arg parsing (`--` separator), sentinel pathing, diagnostic and exit conventions to mirror.
- `.claude/hooks/tests/run-with-checkout-guard.test.ts` — the frozen tests: fixtures git-init a temp repo with `.gitignore` containing `.spec/`, `.temp/`, `node_modules/`; the guard runs as a real `bun` process with `cwd` = repo root and `CLAUDE_PROJECT_DIR` = repo root.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — the `check-scratch` describe for ignored-entry conventions.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` semantics.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `CONSUMER_ROOT`, `sweepAbandonedLanes`.
- `.gitignore` — `.spec/`, `.temp/` are ignored.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- Create `.claude/hooks/scripts/run-with-checkout-guard.ts`. Mirror the sentinel guard's shape; imports: node built-ins, `detectRepoRoot` from `../infrastructure/paths`, `CONSUMER_ROOT`/`sweepAbandonedLanes` from `../../workflow/scripts/lib/context-acceptance-consumer`, and the four shared exports from `./checkout-guard-shared`.
- Guarded root is `detectRepoRoot()`. Git commands run with `cwd: repoRoot`; the `.spec` walk covers `<repoRoot>/.spec`; child runs via `runGuardedChild(command, commandArgs, process.cwd(), process.env)`.
- Args: identical shape to the sentinel guard's `--` path (`rawArgs[0]` must be `--`; error `Usage: run-with-checkout-guard.ts -- <command> [args...]`). No `--check-scratch` flag — all sensors always on.
- Order per run: `detectRepoRoot()` → `sweepGuardLanes(CONSUMER_ROOT, path.join(repoRoot, '.temp', 'proof-34b'), sweepAbandonedLanes)` → `before` snapshot → child → `after` snapshot → diff.
- Snapshot (D5):
  - porcelain: `git status --porcelain=v1 -z --untracked-files=all`, `encoding: 'buffer'`; split on NUL, parse `XY <path>` rows. Rename rows carry a second NUL path — handle so a rename's new name is not dropped.
  - tracked map: for every entry whose XY pair is not `??`, sha256 the file at `<repoRoot>/<path>` (or the marker `deleted` when `lstat` throws). Key = path. A path only in `after` is a violation.
  - untracked set: `?? ` paths from the same output.
  - spec set: recursive `fs.readdirSync(..., { withFileTypes: true })` walk of `<repoRoot>/.spec`, relative paths (dirs and files), empty set when absent.
  - ignored set: `snapshotIgnoredEntries(repoRoot)` before and after.
- Diff → violations (D6): `tracked file changed: <path>` for new-in-after keys or hash mismatches (including `deleted`); `new untracked file: <path>`; `new path under .spec: <path>`; `new ignored entries under <root>:\n<paths>` for the ignored sensor.
- Git read failures (D7): a non-zero git status exit throws with command, cwd, exit code and stderr; before the child — exit 1 without spawning; after the child — treated as a violation entry, exit 1.
- Output/exit (D6): violations → `console.error('[checkout-guard] ' + violations.join('\n') + '; ' + (childFact ?? 'child exited successfully'))`, exit 1. No violations: mirror the sentinel guard — `child.error` → `[checkout-guard] <describeChildFailure>` exit 1; `child.signal` → `process.kill(process.pid, signal)`; else `process.exit(child.status)`.
- Edit `package.json` `hooks:selftest` to the exact line in criterion 6. Touch nothing else in package.json.
- Owns: `.claude/hooks/scripts/run-with-checkout-guard.ts`, `package.json`. Shared module already landed (U1 commit `c19d47f` or later on your worktree base — it is in your HEAD).

## 5. Do-not, reasons and exceptions

- Do NOT edit `.claude/hooks/tests/run-with-checkout-guard.test.ts` or any test file — a red planned test after correct code is a mismatch returned to A, never fixed.
- Do NOT add the ignored walk or untracked detection to `run-with-root-state-guard.ts`, and do not change that file — its callers keep sentinel-only behavior.
- Do NOT use `git diff`/`git ls-files` for the tracked sensor — the design requires `git status --porcelain` rows + content hashes so a second write to a pre-modified file shows.
- Do NOT collapse untracked paths to directories — the test asserts `fresh/nested/deep.txt` by name.
- Do NOT flag deletions of untracked or `.spec` paths — the brief asks for creation only.
- Do NOT flag tracked paths absent in `after` (a restored file is a change, caught via hash; an un-modified pre-dirty file matching `before` passes).
- Do NOT mock git or run git in-process via a library — real `spawnSync` only.
- Do NOT touch `framework:verify` or `hooks:verify` lines — out of scope.
- Return a mismatch with evidence instead of changing scope or an interface; exception: a revised brief from A authorizing it.

Reasons restated: frozen tests are the contract; the sentinel guard's behavior is locked for other callers; porcelain+hash is the only sensor shape that satisfies criterion 1. Exception to every exclusion: a revised brief from A authorizing it.

## 6. Ordered steps

1. Read the shared module, the sentinel guard, and the new test file.
2. Write `run-with-checkout-guard.ts` (criteria 1–5).
3. Rewire `package.json` (criterion 6).
4. Install deps in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
5. Run `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts` — all 10 green.
6. Run `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts` — regression, all green.
7. Run section 7's changed-test command.
8. Commit, message like `feat(checkout-sensor): add checkout guard wrapping hooks:selftest`.

Advisory size: 2 files, under 30 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts`
- `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts`
- `AKROGON_BASE=7100f918cd8bcc3af89b92d063aec9e89bac4ecf akrogon run-check --name 'test_changed' -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run hooks:parity && bun run contracts:verify'"'"''`

## 8. Done-when, evidence and report

Done when `run-with-checkout-guard.test.ts` is fully green, the sentinel-guard suite still passes, and the test_changed command exits 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
