# Brief 3 — capture-failure-mode.test.ts shim (plan U3, decision D3)

## 1. Goal

Edit `.claude/hooks/tests/capture-failure-mode.test.ts` so `prepareRoots`' existing `bin` folder also holds the link-install `bun` shim — the spawned driver pair then resolves `bun install --frozen-lockfile` to a link — and remove the `BUN_INSTALL_CACHE_DIR` plumbing.

## 2. Acceptance criteria

- `prepareRoots` calls `writeLinkedInstallShim(bin)` so the existing `bin` (already first on the spawned PATH) intercepts `bun install`.
- `realBunCache`, the `cache` local, the `BUN_INSTALL_CACHE_DIR` env spread and both cache comments are gone; the file header's `PATH` description mentions the `bun` shim.
- `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` passes; `bun run hooks:typecheck` passes.

## 3. Read-first list

- `.claude/hooks/tests/capture-failure-mode.test.ts` — the file (~430 lines; edits sit in imports, the header comment, `realBunCache` ~line 93, `prepareRoots` ~lines 110-145).
- `.claude/hooks/tests/_linked-install-helper.ts` — `writeLinkedInstallShim(folder: string): void`; present on the wave-2 HEAD.
- `skill folder` `ponytail.md`.

## 4. Change list and interfaces

1. Import: `import { writeLinkedInstallShim } from './_linked-install-helper';`
2. Delete `realBunCache` (~lines 93-96) entirely.
3. In `prepareRoots`, after `chmodSync(join(bin, 'claude'), 0o755);` add `writeLinkedInstallShim(bin);`
4. In the `env` literal: delete `const cache: string = realBunCache();` and `...(cache === '' ? {} : { BUN_INSTALL_CACHE_DIR: cache }),`
5. Delete the two cache comments: the `// The bun install cache is shared read-only through BUN_INSTALL_CACHE_DIR` line pair above `prepareRoots`'s comment block. Keep the rest of that comment block.
6. Header comment: the line `a private HOME, with PATH prefixed by a stub 'claude' that exits 1` — extend it so `bin` names both shims, e.g. `with PATH prefixed by <bin> holding a stub 'claude' that exits 1 and a link-install 'bun' shim`.

Owns: `.claude/hooks/tests/capture-failure-mode.test.ts` only. Depends on U1's helper (landed). No shared test resource.
Worktree created at commit f438bc8e59181e09b97078c790fdc11e272f411e (leaf HEAD with U1 landed).

## 5. Do-not, reasons and exceptions

- Do not touch `spawnChild`, `runCapturePair`, the two scratch-lifetime witnesses, assertions or the 480 s limit — they are locked proof text. Exception: revised brief from A.
- Do not keep `BUN_INSTALL_CACHE_DIR` — dead plumbing once no real install runs.
- The two spawn-free witnesses call `prepareRoots` too: writing the shim there is required (one code path, no branch); the shim is inert without a spawn.
- `worktreeDirty()` decides which branch the pair test asserts; a dirty worktree makes it assert the refusal — that is expected and still green.
- Never run `git stash`: shared stash lifts sibling edits; commit WIP and `git reset --soft <creation commit>` before your single returned commit.
- A planned test that is wrong or red after your code is correct returns as a mismatch to A, never a test fix.
- Restated: only this file, shim into existing `bin`, cache plumbing out, locked assertions untouched, no stash, mismatch-not-fix.

## 6. Ordered steps

1. Apply the six edits in section 4 (criteria 1-2).
2. `bun run hooks:typecheck`.
3. `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` — must pass on this worktree state (the pair test tolerates dirty; the two witnesses must keep passing).

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `akrogon run-check --name u3-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u3-test -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts`

Cite printed `check <label>:` lines. Needs node_modules in your worktree (the consumer's link target is your worktree's): if absent run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first.

## 8. Done-when, evidence and report

All criteria shown; one commit on worktree HEAD with only this file's diff. The file matches the `src/test-files.ts` path rule, so the commit message ends with:

`Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts brief replay-install-link: link-install shim replaces real install; no existing expectation changed`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
