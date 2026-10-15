# U3: assemble-page.ts in-process entry (runner-tests, D2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u3` (detached at leaf HEAD 01873484a). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Also read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Give `assemble-page.ts` an exported in-process entry so tests can call it without `Bun.spawnSync(process.execPath, ...)`. Plan decision D2. It is a sync script — `main` may stay synchronous.

## 2. Acceptance criteria

1. `export function main(args: string[]): number` runs the whole script (`<brief_path> <body_path>`), returns the exit code (0 pass, 1 findings/failure, 2 usage), and never calls `process.exit`.
2. `if (import.meta.main)` sets `process.exitCode = main(process.argv.slice(2))`.
3. Every `process.exit` inside the file (`fail()` at ~153, the usage exit ~237, `emitFindings` ~269, the write-failure exit ~601) returns or throws so `main` yields the same code; stdout/stderr text is byte-identical to today (`ASSEMBLY_FINDING`, `ASSEMBLY_OK`, `ASSEMBLY_FINDINGS <n>`, error prefixes).
4. Existing exports (`unknownProperNoun`, `paragraphs`, `EMPTY_GEOGRAPHY`, `CLAIM_CHECK_KIND`, etc.) unchanged.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (whole file, ~610 lines; note `fail` at 153, `main` at ~233, `emitFindings` at ~265-270, tail at ~596-608)
- Pattern: `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts:317-335`.

## 4. Change list and needed interfaces

Owned path (this unit only):
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`

Interface other units consume:
- `export function main(args: string[]): number`.

Inside: `fail(detail)` currently writes `ASSEMBLY_FAIL <detail>` (check the real format at ~153) to stderr and exits 1; `emitFindings` prints `ASSEMBLY_FINDING ...` lines and exits 1. Keep the exact output; convert exits to a thrown code or early `return code`. Usage stays exit 2.

## 5. Do-not

- No behavior, message or ordering changes; mechanical conversion only.
- Do not edit tests; a red or wrong planned test is a mismatch returned to me.
- Do not touch other scripts.
- Return a mismatch with evidence instead of widening scope; exception: revised brief from me.

## 6. Ordered steps

1. `bun install` under the flock.
2. Convert `fail`/`emitFindings`/usage/main exits to return-or-throw through the exported `main`.
3. Run targeted tests.

Advisory size: 1 file, ~8 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` (37 cases pin the CLI surface)
- `bun .claude/skills/write-satellite-content/scripts/assemble-page.ts` (usage, exit 2)
- `bun run hooks:typecheck` if present in package.json scripts.

## 8. Done-when

Criteria green, commit on the detached head (`refactor(write-satellite-content): export assemble-page main`), report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
