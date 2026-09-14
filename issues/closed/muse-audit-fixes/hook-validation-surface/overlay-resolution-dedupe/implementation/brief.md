# Implementation brief: overlay-resolution-dedupe

## 1. Goal

Deduplicate the overlay path-check in `.claude/hooks/infrastructure/handoff-resolver.ts` and remove dead code, per plan D1–D5. Behavior of the resolver report is unchanged; the only observable difference is internal.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` passes with exactly one new test: a CLI case asserting repeated `--prior-log` flags exit 0.
2. `grep -n resolveInRepo .claude/hooks/infrastructure/handoff-resolver.ts` returns nothing; `grep -n "overlayPathError(" .claude/hooks/infrastructure/handoff-resolver.ts` shows one call site inside `checkOverlayEntryPath`.
3. Existing assertions covering required vs remaining-input differences, `invalid_overlay_path_security`, `invalid_overlay_missing_on_disk`, and returned draft shape are unedited and green.
4. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
5. `bun .claude/hooks/scripts/generate-checksums.ts` runs as the last write; `.claude/hooks/checksums.json` reflects the touched files.

## 3. Read-first

- `.claude/hooks/infrastructure/handoff-resolver.ts` — `resolveOverlayEntry` (~line 660), `validateRemainingOverlayEntry` (~line 800), `applyRemainingOverlayInputs` (~line 828), `parseCliArgs` (~line 913), import line 8.
- `.claude/hooks/tests/handoff-resolver.test.ts` — copy the `spawnSync` CLI pattern at ~lines 1192–1230 (`CLI rejects the removed --subroutines flag` / `CLI rejects removed singular selected-target flag`).
- `.claude/hooks/infrastructure/paths.ts` — `resolveInRepo` is a re-export; dropping it from the import is safe.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

`handoff-resolver.ts`:
- Add module-internal `checkOverlayEntryPath(entry: ManifestEntry, value: unknown, context: DraftResolutionContext): boolean` containing, in current order: `overlayPathError` → `addOverlayPathSecurityAmbiguity` + `return false`; `entry.type === 'path' && typeof value === 'string' && !context.fileExists(repoRelative(value))` → `addOverlayMissingAmbiguity` + `return false`; `verificationRequired && typeof value === 'string'` → `addVerification`; `return true`.
- `resolveOverlayEntry`: call `checkOverlayEntryPath` first; on `true` keep only `draftHandoff.inputs` write + `RESOLVED`/`user_overlay` `makeField` push. `verificationRequired` local stays for `makeField`.
- `applyRemainingOverlayInputs`: call `checkOverlayEntryPath(entry, value, context)` directly; delete `validateRemainingOverlayEntry`.
- Line 8: remove `resolveInRepo` from the `./paths` import.
- `parseCliArgs`: delete the `key === 'prior-log'` accumulation branch so the flag uses the generic `values[key] = next`; narrow `values` to `Record<string, string>`.

`handoff-resolver.test.ts`: one new test near the other CLI flag tests — `spawnSync('bun', [resolver, 'draft', 'write-content', '--mode', 'direct', '--prior-log', 'a', '--prior-log', 'b'], { cwd: sourceRoot, encoding: 'utf8', env: childEnvironment })`, assert `result.status === 0`.

## 5. Do-not, reasons and exceptions

- Do not change `ResolverReport` shape, field ordering, or any ambiguity/verification message text — criterion 3 pins observable behavior.
- Do not reject or document `--prior-log` — silently-ignored is the locked behavior; rejecting is a different leaf.
- Do not edit any file outside the two owned files plus generated `checksums.json` — leaf architecture owns only these.
- Do not hand-edit `checksums.json` — it is generated from committed bytes.
- Do not widen the refactor (no renaming, no reordering of unrelated code) — minimal diff.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

These exclusions exist to keep the diff minimal and behavior-identical; the only exception is a revised brief from B.

## 6. Ordered steps

1. Add the new `--prior-log` test to `handoff-resolver.test.ts` (criterion 1). Run `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` — record result (it may already be green since the flag is accepted today; that is expected, the test pins the behavior).
2. Edit `handoff-resolver.ts` per section 4 (criteria 2, 3).
3. Run `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` — green.
4. Run the changed-tests command from section 7.
5. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the last write (criterion 5).

Advisory size: 2 files, under 12 turns.

## 7. Commands

Changed-tests command (run in the worktree):

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=bd2ad80f48db2f5bb2c4ffe031391966875ef1e8` exported.

Also run `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` (note the `./` prefix — bare path is a name filter that runs zero tests green).

## 8. Done-when, evidence and report

All five acceptance criteria verified with pasted command output. Checksums regenerated last.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
