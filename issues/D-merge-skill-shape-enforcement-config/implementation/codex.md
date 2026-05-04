# Position

Implement this as a narrow scanner-contract correction, not as a migration-system redesign. The synthesized planning brief is clear enough to execute even though `implementation/plan.md` still contains the seed skeleton: the active implementation plan must be regenerated from `planning/plan.md` before execution synthesis, and the final code patch should stay limited to scanner wiring, scanner tests, and stale documentation.

The root cause is the default in `.claude/hooks/scripts/scan-skill-shape.ts`: `scanRepo()` always resolves `options.trackerPath || issues/skill-shape-migration/README.md` and sends that path into the strict tracker parser. Because `parseTrackerTable()` correctly emits `tracker_missing` for a missing file and `toExitCode()` correctly treats scanner errors as exit 2, unrelated framework verification fails even when all skills are compliant. That default path is the broken coupling. The parser and exit-code semantics are not the bug.

The implementation should therefore make tracker parsing opt-in at the `scanRepo()` call site. When no tracker path is supplied, the scan should run with empty tracker rows and empty scanner errors. When a tracker path is supplied through `scanRepo({ trackerPath })` or CLI `--tracker <path>`, the current strict parser behavior should remain unchanged.

# Recommended Direction

Use the call-site-only gating shape from the planning synthesis:

1. In `.claude/hooks/scripts/scan-skill-shape.ts`, replace the unconditional default tracker resolution in `scanRepo()` with a simple branch on `options.trackerPath`.
2. Keep `parseTrackerTable(trackerPath: string)` unchanged. It should remain the strict boundary for explicit tracker files.
3. Keep `parseArgs()` unchanged unless the help text needs wording adjustments; it already preserves whether `--tracker` was supplied.
4. Preserve `ScanReport` shape. `tracker_orphans` and `scanner_errors` must still be present as arrays under trackerless default runs.
5. Update help/file-header prose so the durable source of truth is the scanner and the optional exception input is only `--tracker <path>`.
6. Refactor `.claude/hooks/tests/test-scan-skill-shape.ts` so the default fixture no longer auto-creates `issues/skill-shape-migration/README.md`. Tracker-dependent tests should explicitly opt in to a tracker path.
7. Update `.claude/workflow/skill-shape-contract.md` and `.claude/hooks/README.md` only where they still describe `issues/skill-shape-migration/` as live scanner state.

The likely scanner code shape is small:

```ts
const trackerResult = options.trackerPath
  ? parseTrackerTable(path.resolve(options.trackerPath))
  : { rows: [], errors: [] };
```

Then use `trackerResult.rows` and `trackerResult.errors` exactly where `trackerRows` and `scanner_errors` are used today. If TypeScript needs the empty literal typed, add the narrow local annotation there rather than changing shared parser types.

# Risks

- **Implementation plan drift**: `implementation/plan.md` is still a placeholder skeleton while `planning/plan.md` contains the real synthesized execution contract. Implementation synthesis must rewrite the implementation brief before execution, or the executor may miss required tests and preservation constraints.
- **Test helper false confidence**: `setupFixture()` currently creates the old tracker path automatically. If that helper is not split first, default-mode tests can continue proving the legacy contract by accident.
- **Parser-policy bleed**: Adding an `explicit` flag to `parseTrackerTable()` would mix optional scanner policy into strict parser behavior. That is extra surface area for no gain.
- **Report-shape regression**: Removing tracker fields instead of emitting empty arrays would break JSON/human consumers even though the scan would appear to pass.
- **Regression-channel loss**: `migrated` rows, tracker orphans, malformed tracker errors, and oversized-row suspension all need explicit-tracker tests after the helper split. The default no-tracker path should be clean, but the explicit operator path must remain strict.
- **Documentation overreach**: `.claude/workflow/skill-shape-contract.md` has frozen citation anchors and no addendum-log section. Edit current-state wording only; do not create a new doc-history surface.

# Simpler Alternative

The simplest acceptable implementation is to touch `scanRepo()` only for behavior, then make tests and docs follow that behavior. Do not introduce a new framework-owned tracker file, a relocated default config path, a parser option, or a new package script.

If execution needs an even smaller first patch, prioritize:

1. Change `scanRepo()` so absent `options.trackerPath` yields empty rows/errors.
2. Add the three contract tests from planning: trackerless compliant exits 0, trackerless oversized exits 1, explicit missing tracker exits 2.
3. Run `bun run skills:scan` to prove the original blocker is gone.

That is enough to validate the root cause before broadening to the full hook/docs verification pass.

# Checklist

- [ ] Rewrite `implementation/plan.md` from synthesized `planning/plan.md` before execution approval; do not execute from the current skeleton.
- [ ] In `.claude/hooks/scripts/scan-skill-shape.ts`, remove the default `issues/skill-shape-migration/README.md` resolution from `scanRepo()`.
- [ ] Gate tracker parsing on `options.trackerPath` only.
- [ ] Preserve strict explicit-tracker behavior for `tracker_missing`, malformed headers, unknown statuses, row width, parse errors, and line-budget mismatches.
- [ ] Preserve `HARD_THRESHOLD = 500` and all static shape checks.
- [ ] Preserve `migrated` row promotion to regressions when an explicit tracker row is supplied.
- [ ] Preserve `tracker_orphans` behavior for explicit tracker rows.
- [ ] Preserve `exempt_via` string shape for explicit oversized or in-migration rows.
- [ ] Preserve top-level `ScanReport` keys, especially `tracker_orphans` and `scanner_errors`.
- [ ] Update scanner header/help text to remove the old default tracker claim and explain optional `--tracker <path>`.
- [ ] Split the test fixture helper so trackerless runs truly have no tracker file.
- [ ] Migrate existing tracker-dependent tests to pass an explicit tracker path.
- [ ] Add trackerless compliant exit-0 coverage.
- [ ] Add trackerless oversized exit-1 coverage.
- [ ] Add explicit missing-tracker exit-2 coverage.
- [ ] Keep malformed explicit tracker coverage.
- [ ] Keep explicit oversized-row line-budget coverage.
- [ ] Keep explicit `migrated` regression coverage.
- [ ] Keep explicit tracker orphan coverage.
- [ ] Update `.claude/workflow/skill-shape-contract.md` current-state wording without changing frozen anchors.
- [ ] Update `.claude/hooks/README.md` current-state wording.
- [ ] Verify `git grep -n "issues/skill-shape-migration" -- .claude package.json` has no live code/test/doc references after the implementation, except any explicitly acceptable historical addendum text outside the edited docs.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun .claude/hooks/tests/test-scan-skill-shape.ts`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run skills:scan`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is materially aligned with the current `implementation/plan.md`: same call-site-only scanner gate, same strict explicit-tracker behavior, same helper split, same doc surfaces, and the same end-to-end verification target. I do not see a real implementation fork.

The strongest addition from Claude is execution ordering. My independent position named the same surfaces and risks, but Claude's five-phase sequence is the better implementation contract: source gate first, helper split second, test migration third, docs fourth, full verification last. That ordering localizes failures cleanly, and it should be carried into synthesis. It does not need separate PRs or commits; it is enough that the executor applies and verifies in that order.

One correction to my independent position: the risk that `implementation/plan.md` was still a skeleton is now stale. The brief has since been migrated from the synthesized planning plan and is detailed enough to execute after implementation synthesis. Keep the spirit of the warning as a synthesis concern only: the final implementation synthesis should preserve the now-current execution structure, not regenerate from the old placeholder.

The only small refinement I would make to Claude's test plan is to avoid duplicate explicit-missing-tracker coverage. Claude says "rewrite or retire T18" and then add T28 as the canonical explicit-missing-tracker test; that is the right shape. Do not keep both T18 and T28 proving the same missing explicit tracker path. For the trackerless compliant and trackerless oversized cases, even if existing tests overlap after the helper split, named contract tests are acceptable because they document the seed-report regression directly.

I agree with Claude's suggested scanner code shape, with one TypeScript polish note: if `errors: [] as ScannerError[]` is needed for inference, keep that cast local to the empty branch. Do not introduce a shared helper, exported type shim, parser flag, or new config object for this.

For docs, Claude's wording is more execution-ready than mine. Use it as draft text, but preserve the planning constraint that `.claude/workflow/skill-shape-contract.md` should stay current-state documentation, not changelog. No addendum-log section belongs there.

## Addendum Log

- Placeholder file created on 2026-05-04 during seed report import.
- 2026-05-04: Codex independent implementation position written from `implementation/plan.md`, inherited synthesized `planning/plan.md`, and live scanner/test/doc surfaces. Peer implementation position not read.
- 2026-05-04: Codex implementation rebuttal addendum written from the current implementation brief, inherited planning brief, Codex's position, and Claude's independent position only. Claude's rebuttal addendum was not read.
