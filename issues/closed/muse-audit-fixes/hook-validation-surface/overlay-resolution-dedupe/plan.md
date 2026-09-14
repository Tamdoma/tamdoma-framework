# Plan: overlay-resolution-dedupe

Debate is off (`debate: "no"`); synthesized directly from brief and locked design.

## Decisions

- D1: Extract `checkOverlayEntryPath(entry: ManifestEntry, value: unknown, context: DraftResolutionContext): boolean` in `handoff-resolver.ts`. It owns the three shared steps in current order: `overlayPathError` security check → `addOverlayPathSecurityAmbiguity` + `return false`; `type === 'path'` existence check via `context.fileExists(repoRelative(value))` → `addOverlayMissingAmbiguity` + `return false`; `verificationRequired && typeof value === 'string'` → `addVerification` + `return true`. `resolveOverlayEntry` calls it first and keeps only its terminal step on `true`: write `draftHandoff.inputs[entry.key]` and push the `RESOLVED`/`user_overlay` field. `applyRemainingOverlayInputs` calls `checkOverlayEntryPath` directly and `validateRemainingOverlayEntry` is deleted, leaving exactly one path-check implementation.
- D2: Delete `resolveInRepo` from the `./paths` import (line 8); it is imported but never referenced in the file.
- D3: Delete the `key === 'prior-log'` accumulation branch in `parseCliArgs`; the flag falls into the generic `values[key] = next` parser. Narrow `values` to `Record<string, string>` since no `string[]` producer remains. Repeated `--prior-log` stays accepted (last wins, value unread); missing value still throws `Missing value for --prior-log` via the generic check.
- D4: Add one CLI test in `handoff-resolver.test.ts` beside the other flag tests: `spawnSync('bun', [resolver, 'draft', 'write-content', '--mode', 'direct', '--prior-log', 'a', '--prior-log', 'b'], { cwd: sourceRoot, env: childEnvironment })`, assert `result.status === 0`. No other test edits.
- D5: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after any rebase; `.claude/hooks/checksums.json` is generated from committed bytes, never hand-edited.

## Read-first

- `.claude/hooks/infrastructure/handoff-resolver.ts` — `resolveOverlayEntry` (~660), `validateRemainingOverlayEntry` (~800), `applyRemainingOverlayInputs` (~828), `parseCliArgs` (~913), import line 8.
- `.claude/hooks/tests/handoff-resolver.test.ts` — CLI `spawnSync` patterns at ~1137–1230 for the new case.
- `.claude/hooks/infrastructure/paths.ts` — confirms `resolveInRepo` is a re-export, safe to drop from the import.
- `learnings/LESSONS.md` — `bun test` needs `./` prefix; checksums regenerate last and after rebase; leaf artifacts live in the registered checkout's `issues/` tree.

## Interfaces

- `checkOverlayEntryPath(entry, value, context): boolean` — module-internal, not exported. No signature or contract changes elsewhere; `ResolverReport` shape untouched.

## Checklist (ordered)

1. `handoff-resolver.ts`: add `checkOverlayEntryPath`; rewire `resolveOverlayEntry` and `applyRemainingOverlayInputs`; delete `validateRemainingOverlayEntry`; drop `resolveInRepo` import; delete `--prior-log` branch and narrow `values` type.
2. `handoff-resolver.test.ts`: add the repeated `--prior-log` CLI case (D4).
3. `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` — all pass including the new case.
4. `bun run hooks:parity` and `bun run contracts:verify` — pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` — last write; rerun after rebase.

## Acceptance criteria

1. `handoff-resolver.test.ts` passes with only the new repeated-`--prior-log` case added.
2. `grep -n resolveInRepo .claude/hooks/infrastructure/handoff-resolver.ts` → no match; `grep -n "overlayPathError(" ...` → one call site inside `checkOverlayEntryPath`.
3. Existing assertions for required vs remaining-input differences, security rejection (`invalid_overlay_path_security`, `invalid_overlay_missing_on_disk`), and returned draft shape are unchanged and green.
4. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
5. `.claude/hooks/checksums.json` matches committed bytes of both touched files.

## Open limitation

`--prior-log` remains an accepted, undocumented, silently ignored flag. Rejecting it would be a behavior change outside this leaf's scope.

## Dependencies

None. Two owned files, no ordering against sibling leaves.
