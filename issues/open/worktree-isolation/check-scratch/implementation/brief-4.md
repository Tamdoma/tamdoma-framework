# Brief: W2-A leftover sensor on the root-state guard

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-u4

## 1. Goal

Plan decisions D1+D2: extend `.claude/hooks/scripts/run-with-root-state-guard.ts` with a `--check-scratch` flag (after the `--`, before the command) that fails the run when the child's cwd gains new ignored entries, naming each path, even when the child exits 0. Wire `package.json` `hooks:selftest` through it and drop the `.temp` positionals in `test:renderer-expectations`.

## 2. Numbered acceptance criteria

1. `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --check-scratch <cmd>` exits 1 and prints each new ignored path when `<cmd>` leaves a new ignored file/dir under the child's cwd, even with child exit 0. Without the flag, behavior is byte-identical to today.
2. Ignored paths come from `git status --porcelain --ignored` (`!!` lines); each ignored directory's real children are listed recursively (directories only, never following symlinks — proof P9: git collapses an ignored dir to one line). New entries = after − before; paths under `node_modules/` or `.pi-command-logs/` never count.
3. Pre-existing ignored entries are not blamed; a new child inside a pre-existing ignored dir IS blamed.
4. The sensor composes with the existing sentinel check: both violations report in one run; a snapshot `git status` failure (non-git cwd) yields an empty set and cannot fail.
5. `package.json`: `hooks:selftest` = `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --check-scratch bun test --timeout=30000 --isolate ./.claude/hooks/tests`; `test:renderer-expectations` drops the `.temp/renderer-*` positional args (record-expectations' new mkdtemp default is handled by W2-C's edit to that file — do NOT touch the script; coordinate by removing only the package.json args).
6. All existing `run-with-root-state-guard` tests still pass; new sensor cases live in the same file.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/scripts/run-with-root-state-guard.ts` (whole file — mirror its snapshot/describe/childFailure shape)
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` (test helpers: `runGuard`, `withProjectRoot`, `runBun`)
- `issues/chart/worktree-isolation/forks/proofs.md` P9 if accessible, else trust: `git status --porcelain --ignored` prints an ignored dir as one `!! dir/` line; `--ignored=matching` does not expand it.
- `package.json` scripts block.

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/scripts/run-with-root-state-guard.ts` — parse an optional `--check-scratch` token as `args[0]` before the command; when set: capture `Set<string>` of ignored rel-paths before and after (entries from `git status --porcelain --ignored` filtered to `!!`, `cwd` = `process.cwd()`, plus recursive `readdirSync` of each ignored directory's children, directories descended only, symlinks never followed, each path repo-relative); `newEntries = after − before` filtered to exclude `node_modules/**` and `.pi-command-logs/**`; violation → `console.error('[root-state-guard] new ignored entries under <cwd>:\n<each path>')` and exit 1 regardless of child outcome; combine the message with the sentinel violation when both occur (same single-diagnostic style as today). `git status` non-zero → empty snapshot, no fail.
- `package.json` — the two script-line edits in AC5.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — add a `check-scratch` describe with the AC1-4 cases (reuse the git-init scratch fixture approach: a `mkdtemp` git repo with a `.gitignore`, run the guard with `cwd` there; child = `bun -e` writing `.temp/planted`).

Prerequisites: none. Shared resource: none. Owned paths: the 3 above.

## 5. Do-not, reasons, exceptions

- Do not change the flag-off behavior or the sentinel semantics — sibling leaf `recording-consumers` edits this file for its own sweep; keep our part additive and localized.
- Do not make the sensor always-on — `framework:verify`'s rest lanes legitimately write `.temp` consumers; the flag exists precisely so only `hooks:selftest` checks.
- Do not follow symlinks during child listing (a symlinked dir could escape or loop).
- Do not edit `record-expectations.ts` — W2-C owns it; you own only the `package.json` arg removal.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

Restating: flag-gated, additive, no sibling-owned edits.

## 6. Ordered steps

Advisory size: 3 files, ≤25 turns.

1. Read guard + test file fully; add `--check-scratch` parsing + ignored snapshot/diff/report. AC1-4.
2. `package.json` script edits. AC5.
3. Sensor tests (planted ignored file fails naming it; pre-existing not blamed; new child in old dir blamed; exclusions honored; non-git cwd no-op). AC1-4.
4. Run: `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts` green; `bun test ./.claude/hooks/tests/verify-aliases.test.ts` green; `bun test ./.claude/hooks/tests/hooks-verify-chain.test.ts` green.
5. Live smoke: `git status --porcelain --ignored` before/after `bun run hooks:selftest` — expect no new `!!` entries IF wave-1 landed; if wave-1 is still pending, verify the sensor *mechanism* only (planted test) and note it.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts
bun test ./.claude/hooks/tests/verify-aliases.test.ts
bun test ./.claude/hooks/tests/hooks-verify-chain.test.ts
```

## 8. Done-when, evidence and report

Guard + tests green; planted-leftover proof pasted (exit 1 + named path); `hooks:selftest` line updated; `Test-Change:` trailer on the test-file commit. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
