# Brief U2: reaper shares the exact-argument stop

Worktree: `/home/ivan/.akrogon/worktrees/framework/browser-socket-runtime-u2` (detached at lane HEAD, which already carries the browser-owner helpers). Leaf: browser-socket-runtime, plan decision D2.

## 1. Goal

`browser-owner/reaper.mjs` stops keeping its own copy of the exact-argument browser kill: it imports `stopBrowsersByProfiles` and `procCmdlineArgs` from `./index.mjs`. Its `underTmp` rule, registry read and removal loop do not change.

## 2. Acceptance criteria

1. `reaper.mjs` imports `{ procCmdlineArgs, stopBrowsersByProfiles }` from `./index.mjs` and contains no local `cmdlineArgs`, `killPid` or `killByDirs` definitions; `userDataDir` uses the imported `procCmdlineArgs`.
2. `killByDirs(dirs)`'s call sites become `stopBrowsersByProfiles(dirs)` — same semantics: every `/proc` process holding `--user-data-dir=<dir>` as an exact token gets SIGKILL, own pid skipped.
3. The stale comment at the top ("Browser dirs may land in /tmp even when the run has a scoped TMPDIR: page-measure falls back to /tmp when the runtime path would exceed NAME_MAX. Only remove dirs that sit inside a temp root.") is rewritten for the link scheme: the run's real browser dir always sits under the run TMPDIR (the pm-* link under XDG_RUNTIME_DIR is only a symlink and is never a removal target), so dirs still must sit inside a temp root before removal. Keep it to a few lines, no new claims.
4. `bun run test:browser-owner` passes (it kills real browsers through the reaper end-to-end).

## 3. Read-first list

- `.claude/skills/_shared/libraries/browser-owner/reaper.mjs` — the whole file.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — the new helpers at its tail (`stopBrowsersByProfiles`, `procCmdlineArgs`) and existing exports.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `reaper.mjs` only. Consumes (already on lane HEAD): `stopBrowsersByProfiles(dirs: Iterable<string>): void` and `procCmdlineArgs(pid: number): string[]` exported from `index.mjs`.

## 5. Do-not

- Do not edit `index.mjs`, `index.d.mts`, `page-measure.mjs` or any test file — if an imported helper is missing or wrong, return a mismatch with evidence.
- Do not change `underTmp`, the poll/sleep structure, the registry read or the removal loop — design locks them.
- Interface or scope conflicts: return a mismatch; the exception is a revised brief from A.

## 6. Ordered steps

1. Read both files.
2. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
3. Replace the local functions with the imports; update the comment; commit (`refactor(browser-owner):`; no `Test-Change` trailer — no test file touched).
4. `bun run test:browser-owner`; paste tail.

Size: 1 file, ~10 turns.

## 7. Commands

- `bun run test:browser-owner` in the worktree.

## 8. Done-when, evidence and report

Commit on the worktree HEAD; return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
