# Brief 2 — capture-review.test.ts shim (plan U2, decision D2)

## 1. Goal

Edit `.claude/hooks/tests/capture-review.test.ts` so its driver spawn resolves `bun install --frozen-lockfile` to the link-install shim instead of a real 1.5 GB copy install, and remove the install-era cache plumbing.

## 2. Acceptance criteria

- The spawn env carries `PATH` prefixed by a shim folder written by `writeLinkedInstallShim` from `./_linked-install-helper`.
- `BUN_INSTALL_CACHE_DIR`, `homedir` and every install-cost comment are gone; the 300 s limit and every assertion stay.
- `bun test ./.claude/hooks/tests/capture-review.test.ts` passes; `bun run hooks:typecheck` passes.

## 3. Read-first list

- `.claude/hooks/tests/capture-review.test.ts` — the file (117 lines).
- `.claude/hooks/tests/_linked-install-helper.ts` — `writeLinkedInstallShim(folder: string): void`, writes an executable `bun` shim; present on the wave-2 HEAD.
- `skill folder` `ponytail.md`.

## 4. Change list and interfaces

In test `'satellite record keeps the prior fixture when the verifier exits nonzero'`:

1. Import: `import { writeLinkedInstallShim } from './_linked-install-helper';`
2. Inside `try`, after the scratch dirs are made: `const shimBin: string = join(scratch, 'bin'); writeLinkedInstallShim(shimBin);`
3. Spawn env becomes `{ ...process.env, HOME: home, PATH: shimBin + delimiter + (process.env.PATH ?? '') }` — drop `BUN_INSTALL_CACHE_DIR`.
4. Imports: remove `homedir` from `node:os` (keep `tmpdir`); add `delimiter` to the `node:path` import.
5. Delete the two trailing comment lines after the test body that describe the install cost (`// Builds a full replay consumer...` and `// alone, 106-171 s under framework:verify load.`).

The preload stays unchanged — it only passes `allowDirtySource`.

Owns: `.claude/hooks/tests/capture-review.test.ts` only. Depends on U1's helper (landed on your wave HEAD). No shared test resource.
Worktree created at commit f438bc8e59181e09b97078c790fdc11e272f411e (leaf HEAD with U1 landed).

## 5. Do-not, reasons and exceptions

- Do not touch `createReplayConsumer`, the preload, or any other test file — locked surfaces and other units own them. Exception: a revised brief from A.
- Do not change the timeout (300_000), the test name, or any assertion — criteria-proof text is locked.
- Do not keep `BUN_INSTALL_CACHE_DIR` "just in case" — with the shim no real install runs, so the cache is dead plumbing; the brief locks its removal.
- Never run `git stash`: shared stash lifts sibling edits; commit WIP and `git reset --soft <creation commit>` before your single returned commit.
- A planned test that is wrong or red after your code is correct is a mismatch returned to A, never a test fix on your side.
- Restated: only this one test file, shim PATH replaces cache plumbing, assertions and limit untouched, no stash, mismatch-not-fix on a wrong planned test.

## 6. Ordered steps

1. Apply the five edits in section 4 (criterion 1-2).
2. `bun run hooks:typecheck`.
3. `bun test ./.claude/hooks/tests/capture-review.test.ts` — must pass (dirty worktree is fine: the preload passes `allowDirtySource`).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u2-test -- bun test ./.claude/hooks/tests/capture-review.test.ts`

Cite the printed `check <label>: <exit> <path>` lines. The test needs node_modules in your worktree: if absent, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first (the leaf worktree's install does not help you — your own consumer link target is your worktree's node_modules, which must exist).

## 8. Done-when, evidence and report

All criteria shown; one commit on worktree HEAD containing only this file's diff. The file is under `tests/` matched by the `src/test-files.ts` path rule, so the commit message ends with:

`Test-Change: .claude/hooks/tests/capture-review.test.ts brief replay-install-link: link-install shim replaces real install; no existing expectation changed`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
