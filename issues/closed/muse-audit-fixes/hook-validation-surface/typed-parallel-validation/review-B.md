# Review B: typed-parallel-validation

Base: `4d503b678` — Reviewed head: `49629d622` (4 files: rule, validator, new test, checksums).

## Verification evidence

- `bun run hooks:typecheck` — exit 0; diff contains no `as`, `!`, or `any` in rule or validator.
- `bun test ./.claude/hooks/tests/parallel-execution-rule.test.ts` — 6 pass; worker evidence shows green at base pre-edit (capture fidelity) and after.
- `bun test` on `parallel-execution-mandate.test.ts` (16), `validate-parallel-execution.test.ts` (22), `registry-path-normalization.test.ts` (10) — green, unedited.
- `AKROGON_BASE=4d503b6… bun run hooks:parity` — 13 pass. `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun run hooks:selftest` — 1352 pass, 0 fail, 92 files.
- `checksums.json` regenerated last; covers the three touched files (plus generator sort normalization of unrelated stale entries — generator output, not hand-edited).
- Test literals diffed against `implementation/base-diagnostics.txt` — byte-identical for all six fixtures.

## Findings

**N1 (Nit):** `validateInternalParallelSkill` now passes `context.params.skillName || String(context.fm.name || '')` to `resolveParallelEntries`. Base passed raw `skillName`, which under a live `state.md` would crash on `skillName.toLowerCase()` inside `inferPhaseDefaultSubroutines` (engine caught it as `parallel-execution-error`). The fallback resolves instead — a deliberate deviation recorded in plan D6 and the leaf log, consistent with every other `skillName` consumer in the file, and unreachable under the test sandbox. Not a defect: the alternative was widening `resolveParallelEntries` to `string | null` purely to preserve a crash.

## Checks against criteria

1. Typecheck clean, no casts/assertions — verified in diff.
2. Engine-level regression test reproduces base diagnostics byte-for-byte — verified against capture file; covers null skillName+text-derived, null skillPath, missing options, incomplete override, disallowed, plus a complete-override case.
3. Three named test files pass unedited — verified.
4. Parity and contracts green — verified.
5. Checksums regenerated as last write — verified; `git status` clean, commit contains only `.claude/hooks` paths.

No AREA.md files in the diff; `.claude/hooks/AREA.md` names no changed internals — no doc updates owed.

## Verdict

`nits`
