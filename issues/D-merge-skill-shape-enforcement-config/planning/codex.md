# Position

The scanner should move to a trackerless default while preserving the existing strict tracker parser for explicit operator use.

The root problem is not that the tracker path is under `issues/` instead of another directory. The root problem is that framework verification currently requires historical migration state even when no live skill needs that migration state. The live scanner output proves the mismatch: all 29 skills are `COMPLIANT`, with zero exemptions, zero findings, zero regressions, and zero orphans, yet `bun run skills:scan` exits nonzero because the default tracker path is absent.

The durable enforcement surface should be:

- always scan framework skills under `.claude/skills`
- always enforce the hard line threshold when no exemption row is configured
- always run catalog, ID-surjection, plural-field, singular-residue, and leaf-static checks
- parse tracker rows only when an explicit `--tracker <path>` or `scanRepo({ trackerPath })` is supplied
- keep explicit tracker errors hard-failing with `scanner_errors` and exit code 2

This makes "no tracker configured" a first-class clean state, not a fallback. A missing explicit tracker remains an error because the operator asked the scanner to read that file.

# Recommended Direction

Choose the hybrid path from the planning brief: trackerless default plus an operator-overridable tracker path.

Implementation planning should avoid introducing a new empty default config file under `.claude/`. A relocated default tracker would remove the immediate `issues/` coupling, but it would preserve a ritual dependency whose current contents would be empty. That adds one more file that future work must keep valid even though the repository already has a stronger source of truth: the actual skills and the static scanner rules.

The scanner contract should be reshaped as follows:

- `scanRepo({ root })` and the default CLI path should not resolve or parse any tracker file.
- `scanRepo({ root, trackerPath })` and `--tracker <path>` should parse the supplied tracker with the current parser and current error semantics.
- `tracker_orphans`, `exempt_via`, and migrated-row regression promotion should remain available only when tracker rows are supplied.
- Missing explicit tracker paths should continue to emit `tracker_missing` and exit 2.
- Malformed explicit trackers should continue to emit `header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, or `parse` and exit 2.
- Oversized skills without tracker rows should continue to fail with exit 1.
- Shape findings should keep their current report-only behavior unless the explicit tracker marks the skill as `migrated`.

Docs should describe the scanner as the durable enforcement surface and the tracker as an optional temporary exception input. They should not name `issues/skill-shape-migration/README.md` as live framework state. `package.json` does not appear to need a script change because `skills:scan` already invokes the scanner without arguments; the implementation should make that no-argument path clean.

# Risks

- The biggest test risk is hidden fixture coupling. `setupFixture()` currently auto-creates `issues/skill-shape-migration/README.md`, so tests can accidentally keep proving the old contract. The implementation should split no-tracker fixtures from explicit-tracker fixtures.
- Removing a default tracker changes when `migrated` rows can promote static shape findings into regressions. That is acceptable only because the live tree has zero exemptions and zero shape findings; the implementation tests must explicitly prove the explicit tracker path still preserves migrated-regression behavior.
- The human and JSON report shapes should stay stable. Empty `tracker_orphans` and null `exempt_via` values are fine; removing top-level keys would be an avoidable compatibility break.
- Documentation can easily remain half-stale. `.claude/hooks/README.md`, `.claude/workflow/skill-shape-contract.md`, scanner file-header text, and CLI help text all need to describe the same contract.
- A relocated default tracker is tempting because it is mechanically smaller, but it leaves future verification dependent on a mostly-empty config artifact. That is lower immediate code churn but higher long-term conceptual churn.

# Simpler Alternative

If implementation risk needs to be minimized further, keep `parseTrackerTable()` unchanged and only change the call site:

- when `options.trackerPath` is present, call `parseTrackerTable(options.trackerPath)`
- when `options.trackerPath` is absent, use `trackerRows = []` and `scanner_errors = []`

That is the smallest safe behavioral change. It preserves the existing parser, report rendering, exit-code logic, and explicit tracker tests. It also avoids inventing a new config path or moving tracker syntax into another file before there is a real exemption to encode.

# Checklist

- [ ] Update `.claude/hooks/scripts/scan-skill-shape.ts` so the default scanner path does not resolve `issues/skill-shape-migration/README.md`.
- [ ] Preserve strict parsing and exit-code behavior when `trackerPath` is supplied through API options or `--tracker`.
- [ ] Keep `ScanReport` top-level keys stable, including `tracker_orphans` and `scanner_errors`.
- [ ] Keep `exempt_via` format stable for explicit tracker rows.
- [ ] Update `helpText()` to describe default no-tracker enforcement and explicit `--tracker` exception-row semantics.
- [ ] Update the file-header contract in `.claude/hooks/scripts/scan-skill-shape.ts` so it no longer names the old umbrella migration tracker as an input.
- [ ] Refactor `.claude/hooks/tests/test-scan-skill-shape.ts` fixtures so ordinary runs do not auto-create a tracker.
- [ ] Add or update a regression test proving a compliant tree with no tracker exits 0.
- [ ] Keep a test proving an oversized skill with no tracker exits 1.
- [ ] Keep a test proving explicit missing `trackerPath` exits 2 with `tracker_missing`.
- [ ] Keep tests proving malformed explicit tracker files still produce scanner contract errors.
- [ ] Keep tests proving explicit oversized tracker rows can suspend only existing size overage.
- [ ] Keep tests proving explicit `migrated` rows still promote findings into regressions.
- [ ] Update `.claude/hooks/README.md` to remove the old tracker-as-source-of-truth language.
- [ ] Update `.claude/workflow/skill-shape-contract.md` to remove live ownership references to `issues/skill-shape-migration/` while preserving frozen citation anchors.
- [ ] Verify `bun run hooks:typecheck`.
- [ ] Verify `bun .claude/hooks/tests/test-scan-skill-shape.ts`.
- [ ] Verify `bun run skills:scan` exits 0 with no old tracker folder.
- [ ] Verify `bun run hooks:verify`.
- [ ] Verify `bun run framework:verify`.
- [ ] Verify `rg -n "issues/skill-shape-migration" .claude package.json` has no live code, test, or doc references after implementation.

## Rebuttal Addendum

Claude and Codex converge on the main decision: use the hybrid contract, remove the default tracker file dependency, preserve explicit `--tracker <path>`, keep malformed explicit trackers hard-failing, and update tests/docs so no live framework verification path depends on `issues/skill-shape-migration/README.md`.

The only material implementation-shape refinement I would make to Claude's position is where to encode the explicit-vs-default distinction. Claude suggests adding an `explicit: boolean` argument to `parseTrackerTable()` or splitting the parser into two entry points. I agree with the behavioral requirement, but I would keep `parseTrackerTable(trackerPath)` strict and move the optionality one layer up into `scanRepo()`:

- if `options.trackerPath` is absent, set `trackerRows = []` and `scanner_errors = []`
- if `options.trackerPath` is present, call `parseTrackerTable(path.resolve(options.trackerPath))`

That keeps the parser as a single-purpose boundary: "given a tracker path, parse it or report why it cannot be parsed." The scanner orchestration owns the policy question: "was a tracker configured for this run?" This is slightly simpler than threading a boolean through parsing, and it avoids a parser function whose missing-file behavior changes based on a flag.

I also agree with Claude that existing tracker-presence tests should continue to pass through explicit tracker fixtures. The implementation plan should be careful not to accidentally delete coverage for `migrated` regression promotion, `tracker_orphans`, budgeted oversized rows, and malformed tracker rows. Those behaviors are no longer default behavior, but they remain part of the explicit operator contract.

Claude's recommendation to append an addendum-log entry to `.claude/workflow/skill-shape-contract.md` is reasonable if that file already has an addendum log or an established history section. If it does not, I would not create a standalone documentation-history section solely for this issue; the live contract text and issue artifacts are enough. The core requirement is that the live contract no longer points operators at the deleted issue tracker while preserving frozen anchors.

Net: synthesize the shared hybrid decision, but prefer the call-site-only implementation over an `explicit` parser parameter unless implementation inspection shows the parser cannot remain cleanly strict.

## Addendum Log

- 2026-05-04: Initial independent planning position written from `planning/plan.md` and live scanner/test/doc evidence.
- 2026-05-04: Rebuttal addendum written against Claude's independent planning position.
