# Brief 4 — satellite-live-replay-cases.test.ts shim (plan U4, decision D4)

## 1. Goal

Edit `.claude/hooks/tests/satellite-live-replay-cases.test.ts` so the `--print-plan` spawn's env puts a link-install shim folder first on `PATH`, resolving `bun install` inside `createReplayConsumer` to a link, and delete the stale install-load comment.

## 2. Acceptance criteria

- The print-plan test's spawn env carries `PATH` prefixed by `<scratch>/bin` written by `writeLinkedInstallShim` from `./_linked-install-helper`.
- The `// selftest-in-core:` comment block after the assertions is deleted; the 300 s limit and every assertion stay.
- `bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` passes; `bun run hooks:typecheck` passes.

## 3. Read-first list

- `.claude/hooks/tests/satellite-live-replay-cases.test.ts` — the file (~190 lines; the print-plan test sits around lines 106-124).
- `.claude/hooks/tests/_linked-install-helper.ts` — `writeLinkedInstallShim(folder: string): void`; present on the wave-2 HEAD.
- `skill folder` `ponytail.md`.

## 4. Change list and interfaces

In test `'print-plan builds the recorded research inputs before planning'`:

1. Import: `import { writeLinkedInstallShim } from './_linked-install-helper';` (file already imports `path` as `* as path` and `fs` as `* as fs`).
2. After `const scratch = tmpdir('replay-print-plan-');` add: `const shimBin: string = path.join(scratch, 'bin'); writeLinkedInstallShim(shimBin);` — the shim lands under the test scratch that `afterAll` removes.
3. Spawn env becomes `{ ...process.env, TMPDIR: scratch, PATH: shimBin + path.delimiter + (process.env.PATH ?? '') }`.
4. Delete the trailing comment after the test's expects (`// selftest-in-core: --print-plan runs git-archive + bun install ...` through `// ...shares CPU and I/O with every member.`); the `}, 300_000);` timeout argument stays.

Owns: `.claude/hooks/tests/satellite-live-replay-cases.test.ts` only. Depends on U1's helper (landed). No shared test resource.
Worktree created at commit f438bc8e59181e09b97078c790fdc11e272f411e (leaf HEAD with U1 landed).

## 5. Do-not, reasons and exceptions

- Do not touch the other tests in this file, `run-satellite-live-replay.ts`, `createReplayConsumer` or any other file — locked surfaces, other units. Exception: revised brief from A.
- Do not change the timeout, test name or assertions — locked proof text.
- Do not write the shim outside `scratch` — the design's open question resolved to scratch placement so `afterAll` cleanup removes it.
- Never run `git stash`: shared stash lifts sibling edits; commit WIP and `git reset --soft <creation commit>` before your single returned commit.
- A planned test that is wrong or red after your code is correct returns as a mismatch to A, never a test fix.
- Restated: only this test file, shim under scratch bin, locked assertions untouched, no stash, mismatch-not-fix.

## 6. Ordered steps

1. Apply the four edits in section 4 (criteria 1-2).
2. `bun run hooks:typecheck`.
3. `bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` — must pass.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u4-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u4-test -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts`

Cite printed `check <label>:` lines. Needs node_modules in your worktree (the consumer's link target is your worktree's): if absent run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first.

## 8. Done-when, evidence and report

All criteria shown; one commit on worktree HEAD with only this file's diff. The file matches the `src/test-files.ts` path rule, so the commit message ends with:

`Test-Change: .claude/hooks/tests/satellite-live-replay-cases.test.ts brief replay-install-link: link-install shim replaces real install; no existing expectation changed`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
