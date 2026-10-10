# Brief-1: deterministic hook manifest generator (U1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/manifest-deterministic-u1`

## 1. Goal

Make `.claude/hooks/scripts/generate-checksums.ts` emit byte-identical output for identical inputs (plan D1, D2). This removes the `_generated` timestamp line that forces every pair of regenerating leaves into the same rebase conflict.

## 2. Numbered acceptance criteria

1. `generate-checksums.ts` no longer defines or writes `_generated`; the written JSON keeps `_version: "1.0.0"` and the `files` map of relative path to sha256 hex.
2. `files` keys are written in byte (UTF-16 code unit) sorted order, so output does not depend on `readdirSync` order.
3. `bun run hooks:typecheck` passes (the generator is typechecked; tests are excluded from that config).
4. No other file in the worktree is modified.

These criteria prove part of AC2 (deterministic generator); the byte-identical test itself is U2's scope.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/scripts/generate-checksums.ts` (the only file you edit)
- `.claude/hooks/checksums.json` (first 20 lines: current shape with `_generated` on line 2)
- `tsconfig.hooks.json` (proves `scripts/` is typechecked)

Copy no pattern; this is a deletion plus a one-line sort.

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/scripts/generate-checksums.ts` only.
- Remove `_generated: string` from the `ChecksumData` interface and `_generated: new Date().toISOString(),` from the `checksums` object literal in `main()`.
- Sort keys before writing: build a new object inserting `files` entries in `Object.keys(...).sort()` order (default sort is the required byte order), or sort the file list before hashing. Either is fine; pick the smaller diff.
- Keep `generateChecksum` and `getTsFiles` exports and signatures unchanged.
- Must land first: nothing. Shared test resource: none. U2 and U3 consume this edit.

## 5. Do-not, reasons and exceptions

- Do not regenerate `.claude/hooks/checksums.json`; U3 owns the regen as the last hook-tree write, and an early regen here would miss U2's test file hash. Exception: none.
- Do not change which files are hashed, the hash algorithm, `_version`, or the JSON indent. Reason: the plan fixes determinism only; anything else widens the regen diff. Exception: none.
- Do not touch `checksum-utils.ts` or `.spec/checksums.json`. Reason: different file, different registry. Exception: none.
- Do not add tests; U2 owns the test file. Exception: none.
- On a consumer re-check hit (a live reader of the `_generated` field), stop and return a mismatch with the path and line instead of proceeding. Reason: plan D8. Exception: a revised brief from A.
- Restated: this brief edits one file (drop field, sort keys); regen, tests, and any scope or interface change are out, and a reader hit or anything beyond the advisory size returns a mismatch with evidence rather than a guess.

## 6. Ordered steps

1. (AC4 setup) Consumer re-check for criterion D8: run `grep -rn "hooks/checksums" .claude/ integrations/ package.json` and `grep -rn "_generated" .claude/hooks/`. Expected: only the generator, `AREA.md:27`, `README.md:49,202`, and `.spec/checksums.json` references (different file). Any live reader of the field is a mismatch return.
2. (AC1, AC2) Edit `generate-checksums.ts`: delete the interface field and the object property, sort keys.
3. (AC3) Run `bun run hooks:typecheck` in the worktree.
4. (AC4) Run `git status --short` and `git diff --stat`; confirm only the generator changed. Commit only that file.

Advisory size: 1 file, under 6 turns.

## 7. Commands

The changed-test command only, with the supplied base (run after installing dependencies in the worktree):

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

A runs criterion proof and every `checks` command separately; do not run `hooks:selftest` or `framework:verify`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, the section-7 command is green, and the one-file commit is returned. No `Test-Change:` trailer (no existing test file changed). Paste the re-check grep output, the typecheck result, the changed-test result, and the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
