# Brief 1 — linked-install shim helper (plan U1, decision D1)

## 1. Goal

Add `.claude/hooks/tests/_linked-install-helper.ts`, a test helper exporting `writeLinkedInstallShim(folder: string): void`. Later units put the shim folder first on test driver spawn PATHs so the replay consumer's `bun install --frozen-lockfile` resolves to the shim, which links the checkout's `node_modules` instead of copying 1.5 GB per run.

## 2. Acceptance criteria

- The file exports one function taking a folder path and writing `<folder>/bun`, a POSIX `sh` script, mode 0755.
- Running `<folder>/bun install --frozen-lockfile` from any cwd creates `<cwd>/node_modules` as a symlink to `<checkout>/node_modules` and exits 0.
- Running `<folder>/bun --version` prints the real bun version (execs `process.execPath`, no PATH recursion).
- `bun run hooks:typecheck` passes with the new file.

## 3. Read-first list

- `.claude/hooks/tests/_concurrent-writer-helper.ts` — `_*-helper.ts` naming/style precedent (imports at top, no header block).
- `skill folder` `ponytail.md` — minimum code that works.
- Context: `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:217` spawns `['bun','install','--frozen-lockfile']` with `cwd` = consumer root and env inherited from `process.env`; `.claude/workflow/scripts/lib/phase-capture.ts:180` spawns `bun` by name for later consumer scripts — both must resolve through the shim.

## 4. Change list and interfaces

- New file `.claude/hooks/tests/_linked-install-helper.ts`, one exported function:
  `export function writeLinkedInstallShim(folder: string): void`
  - `mkdirSync(folder, { recursive: true })`
  - checkout root = `resolve(import.meta.dir, '../../..')` at module load; `process.execPath` captured at write time — both embedded into the script, quoted.
  - Script content (POSIX sh, embed both absolute paths):

    ```sh
    #!/bin/sh
    if [ "$1" = "install" ]; then
      ln -s "<checkoutRoot>/node_modules" node_modules && exit 0
      exit 1
    fi
    exec "<execPath>" "$@"
    ```

  - `writeFileSync` + `chmodSync(file, 0o755)` — a non-executable shim is skipped silently by exec, costing the interception (learned 2026-09-13 fixture-shim-exec-bit).
- Owns: `.claude/hooks/tests/_linked-install-helper.ts` only. No shared test resource. Must land before units 2-4 (they import it).
- Worktree created at commit `cd021adb3d21c6df66cba68f808a18ac873b86ec` (leaf HEAD at wave start).

## 5. Do-not, reasons and exceptions

- Do not edit any existing file — your surface is one new file; test edits are other units. Exception: a revised brief from A.
- Do not use `execPath` indirectly via PATH lookup (`exec bun`) — the shim is first on PATH, so `bun` resolves to the shim itself and recurses forever.
- Do not add flags, options, logging or a second export — one function, locked interface.
- Do not return early on `ln` failure with exit 0 — a silent failed link leaves the consumer without node_modules and `createReplayConsumer`'s real throw must see a non-zero exit; `exit 1` keeps failures loud.
- Do not add tests or a `.test.ts` file — the helper is setup machinery, proven by the three consumer tests in later units.
- Never run any `git stash` subcommand: every worktree shares one stash and a pop can lift a sibling's edit; commit WIP instead, then `git reset --soft <creation commit>` and make your single returned commit before returning.
- Restated: stay on your one file, keep the locked shim contract (install→link→exit 0, else exec real bun), keep `ln` failure loud, no stash — WIP-commit-then-reset for unfinished work.

## 6. Ordered steps

1. Write `.claude/hooks/tests/_linked-install-helper.ts` per section 4 (criterion 1).
2. In `$TMPDIR` (mkdtemp), call the helper from a `bun -e` one-liner or a scratch `.ts` file, then `PATH=<folder>:$PATH sh -c 'cd <scratch-consumer> && bun install --frozen-lockfile'` and verify `node_modules` is a symlink to `<worktree>/node_modules` (criteria 2). Also run `<folder>/bun --version` (criterion 3). Remove scratch after.
3. `bun run hooks:typecheck` (criterion 4).

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun run hooks:typecheck` — targeted check only; no test file exists to run (by design).

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All four criteria shown, commit on the worktree HEAD containing only the new file. The commit changes a file under `tests/` matched by the `src/test-files.ts` path rule, so the commit message ends with a trailer block:

`Test-Change: .claude/hooks/tests/_linked-install-helper.ts added linked-install shim helper; no existing expectation changed`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
