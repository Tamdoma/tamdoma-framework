# Plan: parallel-readonly-checks

Debate is off (`debate: "no"`); synthesized directly from brief and locked design.

## Decisions

- D1: `framework:verify:core` gains one parallel step immediately after `bun run hooks:verify:core`: `bun run --parallel --no-exit-on-error skills:typecheck fingerprint:typecheck lint`. The sequential `bun run skills:typecheck`, `bun run fingerprint:typecheck`, and trailing `bun run lint` steps are removed. Every other step keeps its position and sequential `&&` form. No check added or removed.
- D2: `hooks:typecheck` is not lifted. It stays inside `hooks:verify:core` only, so standalone `bun run hooks:verify` still runs it (criterion 3) and nothing is duplicated inside `hooks:verify:core`.
- D3: Exit policy is `--no-exit-on-error`. Verified empirically on bun 1.4.0 with a two-script fixture: default mode SIGINTs surviving children on first failure and exits before they settle; `--no-exit-on-error` runs all children to completion and exits with the failing child's code. Chosen so the guard's post-run sentinel snapshot cannot race a still-dying descendant, and one failure does not hide the other checks' results.
- D4: The criterion-2 fixture test goes in `.claude/hooks/tests/run-with-root-state-guard.test.ts` inside the `root-state-guard` describe, reusing `withProjectRoot`/`runGuard`. It writes a disposable `package.json` in the tmp root with `fail-fast` (`bun -e "process.exit(7)"`) and `slow-ok` (writes a marker file after a ~3s delay), then runs `bun run --parallel --no-exit-on-error fail-fast slow-ok` through `runGuard` — the same guarded shape as production. Asserts: parent status is nonzero (the failing child's code), and the marker file exists, proving the parent exited only after the still-running child completed.
- D5: Structural assertions join the existing `verify-script-graph` describe: `framework:verify:core` contains the D1 parallel invocation exactly once, contains zero occurrences of `bun run skills:typecheck`, `bun run fingerprint:typecheck`, and `bun run lint` as sequential steps, and `hooks:verify:core` still contains `bun run hooks:typecheck`.
- D6: `.claude/hooks/checksums.json` is regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` after the last write under `.claude/hooks/` (the test file is inside the covered tree). Re-run if any later edit touches that tree.

## Read-first

- `package.json` — scripts `framework:verify`, `framework:verify:core`, `hooks:verify`, `hooks:verify:core`.
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — guard contract the parallel form must satisfy.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — `verify-script-graph` assertions and `withProjectRoot`/`runGuard` helpers to reuse.
- `.claude/hooks/scripts/generate-checksums.ts` — covers `tests/**.ts`; regeneration is the last hook-tree write.
- `learnings/LESSONS.md` — `bun test` needs the `./` path prefix; leaf artifacts live in the authoritative checkout, not the worktree.

## Interfaces

None new. `bun run --parallel` / `--no-exit-on-error` are bun built-ins (engines `bun >=1.3.4`; behavior verified on installed 1.4.0). No new devDependency.

## Checklist (ordered)

1. Edit `package.json` `framework:verify:core` per D1. → criteria 1, 3
2. Extend `run-with-root-state-guard.test.ts` per D4 and D5. → criteria 2, 4
3. `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts` passes; no nested guard invocation (fixture calls the guard script directly, never a public wrapper). → criterion 4
4. `bun run hooks:verify` standalone runs `hooks:typecheck` (first step of `hooks:verify:core`). → criterion 3
5. `bun run framework:verify` passes; report lists the full before/after step set of `framework:verify:core` verbatim. → criterion 1
6. Regenerate checksums per D6.
7. `bun run hooks:parity` and `bun run contracts:verify` pass. → criterion 5

## Verification

- Fixture test proves the exit policy: failing child + still-running child, nonzero parent exit, marker side effect present.
- Manual evidence: `bun run framework:verify` output shows the three parallel steps with Foreman-style prefixed output; report records the step list and the stated policy (`--no-exit-on-error`).

## Open limitation

With multiple failing children, bun reports one nonzero exit code; per-child outcomes are only in the prefixed output. Accepted: the suite still fails loudly and each child's result is printed.

## Notes for review

None. Brief and design agree; no operator conflict to record.
