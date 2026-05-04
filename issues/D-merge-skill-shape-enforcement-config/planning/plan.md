# Planning Brief: Skill-Shape Enforcement Config

## User Intent Snapshot

- **Requested change**: Move skill-shape enforcement off the deleted `issues/skill-shape-migration/README.md` tracker so framework verification stops failing on missing historical issue state.
- **Outcome sought**: `bun run hooks:verify` and `bun run framework:verify` succeed without any `issues/`-resident migration tracker, while skill-shape rules remain enforceable for future framework work.
- **Why this matters now**: Verified during an unrelated backlink-audit issue. The chain `framework:verify` -> `skills:scan` -> hardcoded `issues/skill-shape-migration/README.md` raises `scanner_errors[].kind=tracker_missing` and exits with code 2, blocking unrelated work.
- **Constraints and exclusions**:
  - Do not delete skill-shape enforcement.
  - Do not restore `issues/skill-shape-migration/README.md` as the permanent fix.
  - Do not weaken the durable contract in `.claude/workflow/skill-shape-contract.md`.
  - Do not require consumer projects to carry migration tracker files.
  - Do not hide scanner failures by making the hook success-shaped.
  - Do not broaden into unrelated hook cleanup.
- **Decision trigger**: Both consultants converge on the Hybrid path with call-site-only gating. Synthesis confirms no real fork remains; the merged plan is execution-ready pending user approval.

## Scope

In scope:

- Reshaping `scan-skill-shape.ts` so the default path requires no tracker file while the explicit `--tracker <path>` operator surface remains intact.
- Updating `.claude/hooks/tests/test-scan-skill-shape.ts` so default fixtures do not auto-create a tracker, plus three new tests covering the trackerless contract.
- Updating doc surfaces that name `issues/skill-shape-migration/` as live framework state: scanner file-header, `helpText()`, `.claude/workflow/skill-shape-contract.md`, and `.claude/hooks/README.md`.
- Preserving every existing explicit-tracker behavior: parser, error kinds, `tracker_orphans`, `exempt_via`, oversized-row suspension, `migrated`-row regression promotion.
- Preserving every frozen citation anchor in `.claude/workflow/skill-shape-contract.md` verbatim.
- Verifying `bun run hooks:verify` and `bun run framework:verify` succeed end-to-end on the current tree.

## Non-Goals

- Reopening any historical skill-shape migration issue folders.
- Reworking the backlink-audit report renderer issue.
- Changing skill-shape rules themselves (size threshold, partition rules, leaf-static rules, plural-field rule, etc.).
- Refactoring `framework:verify` beyond removing the broken tracker dependency.
- Treating this as a consumer-app problem.
- Introducing a new default tracker file at any framework-owned path; the merged plan is trackerless-by-default with explicit operator opt-in.
- Adding a parser-signature change such as an `explicit: boolean` argument; the merged plan keeps `parseTrackerTable` strict and gates at the call site.

## Deliverables

- Updated `.claude/hooks/scripts/scan-skill-shape.ts` with call-site-only tracker gating in `scanRepo` and unchanged `parseTrackerTable` semantics.
- Updated tests in `.claude/hooks/tests/test-scan-skill-shape.ts` covering the new trackerless contract while preserving all explicit-tracker coverage.
- Updated docs: `.claude/workflow/skill-shape-contract.md` (lines 5 and 131), `.claude/hooks/README.md`, scanner file-header docstring, and `helpText()`.
- No `package.json` script change (none expected; `skills:scan` already runs without arguments).
- Verified `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run skills:scan` exit 0, and `bun run framework:verify` exit 0 on the current tree.

## Inputs Reviewed

- `issues/P-draft-skill-shape-enforcement-config.md` — portable seed report (imported source artifact).
- `.claude/hooks/scripts/scan-skill-shape.ts:541-547` — `scanRepo` resolves `trackerPath` default to `path.join(root, 'issues', 'skill-shape-migration', 'README.md')`.
- `.claude/hooks/scripts/scan-skill-shape.ts:261-267` — `parseTrackerTable` emits `scanner_errors` of kind `tracker_missing` when the file is absent.
- `.claude/hooks/scripts/scan-skill-shape.ts:606-610` — `toExitCode` returns 2 when `scanner_errors` is non-empty, blocking `framework:verify`.
- `.claude/hooks/scripts/scan-skill-shape.ts:1-19` — file-header docstring still names `issues/skill-shape-migration/README.md` as the umbrella migration tracker.
- `.claude/hooks/scripts/scan-skill-shape.ts:671-697` — `helpText()` still names `issues/skill-shape-migration/README.md` as the operator source of truth.
- `.claude/workflow/skill-shape-contract.md:5,131` — contract doc references `issues/skill-shape-migration/` for issue 02-08 ownership and ties scanner work to that folder.
- `.claude/workflow/skill-shape-contract.md` has no existing addendum-log section; the merged plan does not add one.
- `.claude/hooks/tests/test-scan-skill-shape.ts:35-49` — test fixtures hardcode `issues/skill-shape-migration/README.md` under temp roots.
- `package.json:12,19,37` — `skills:scan`, `framework:verify`, and `hooks:verify` script wiring (no change expected).
- Live `bun run skills:scan` output: 29 skills compliant, 0 exempt, 0 findings, exit 2 with `tracker_missing`.
- Live `git worktree list`: this slug has an active worktree at `.claude/worktrees/skill-shape-enforcement-config`.
- `claude.md` and `codex.md` — independent positions plus owned rebuttal addendums.

## Findings

1. **Migrations are functionally complete.** Every framework skill (29/29) is `COMPLIANT`. Zero rows currently need exemption, oversized, in-migration, intentionally-deferred, or exempt status. The tracker has no functional gating left to do.
2. **`tracker_missing` is the actual blocker.** The scanner exit-2 path triggers on `scanner_errors`, which fires whenever the default tracker path is absent — independent of whether any skill needs an exemption. This couples runtime verification to historical issue state.
3. **Three coupled concerns hide inside the tracker dependency.** (a) Exemption rows allow the size threshold to be relaxed for a named skill at a named line-budget. (b) `tracker_orphans` reports rows that no longer match a live skill. (c) `migrated` rows promote static shape findings into regressions for that skill. All three die together when no tracker is configured; (a) only matters when an oversized skill appears, and (c) is a behavioral channel that must remain reachable through the explicit operator surface.
4. **The contract doc and help text are stale.** `.claude/workflow/skill-shape-contract.md` and `helpText()` both still treat `issues/skill-shape-migration/` as the source of truth. Even after the scanner is fixed, the docs need to follow or operators will be misled.
5. **Tests bake in the path.** `setupFixture()` in `.claude/hooks/tests/test-scan-skill-shape.ts` auto-creates the tracker file at `issues/skill-shape-migration/README.md`. Default-mode tests can accidentally keep proving the old contract; the helper must be split so explicit-tracker fixtures opt in.
6. **No reverse coupling.** The broken contract direction is `framework verify -> issues/<tracker>`, not the other way around. Fixing this does not require touching skill code, blueprint phases, or runtime hooks.
7. **Operator-driven `--tracker` retains real value.** The CLI flag lets a future operator point at any config file. Preserving it costs almost nothing and keeps a clean re-entry path if temporary exemptions ever return. Scrapping it now would force any future temporary exemption to either rewrite the scanner or breach the size threshold.
8. **Report shape stability matters.** External consumers of `ScanReport` (human renderer, JSON consumers) rely on top-level keys `tracker_orphans` and `scanner_errors`, plus the `exempt_via` value shape. Trackerless default must produce empty arrays and null values, never key removal.

## Judge Synthesis

Both consultants independently arrived at the Hybrid path: drop the default tracker dependency, keep the explicit `--tracker <path>` operator surface, preserve all existing strict-tracker behaviors when a tracker is supplied. The rebuttal round produced one converged refinement and one dismissed micro-question.

**Converged refinement — call-site-only gating wins.** Claude originally proposed threading an `explicit: boolean` argument through `parseTrackerTable`; Codex proposed leaving the parser strict and gating optionality at the call site. Claude conceded in rebuttal. The merged decision is Codex's shape: `parseTrackerTable(trackerPath)` stays single-purpose ("given a path, parse it or report why it cannot be parsed"), and `scanRepo` owns the policy question ("was a tracker configured for this run?"). One layer cleaner, no signature churn, no behavioral coupling between parser and policy.

**Dismissed micro-question — no contract addendum log.** Claude proposed appending an addendum-log line to `.claude/workflow/skill-shape-contract.md`. Codex's rebuttal made this conditional on the file already having a history section. Inspection confirms it does not. Per Codex's framing: do not create a standalone documentation-history surface solely for this issue. The doc updates plus the issue-folder addendum log are sufficient audit trail.

**Adopted from Codex but missed by Claude initially:**

- `migrated`-row regression promotion is a third behavioral channel that disappears under the trackerless default, alongside `tracker_orphans`. It must be preserved as a tested constraint when `--tracker` is supplied.
- `ScanReport` top-level key stability and `exempt_via` value shape are explicit preservation constraints, not implicit.
- Fixture auto-creation in `setupFixture()` is the biggest test risk; split the helper so default-mode runs do not silently keep proving the old contract.

**Adopted from Claude but missed by Codex initially:**

- `--tracker` discoverability is a named risk, with the mitigation already covered in `helpText()`.
- `.claude/workflow/skill-shape-contract.md` line 5 (deferred-implementation list) and line 131 (static-verification surface description) are concrete edit targets, not "the contract doc generally".

The merged plan is the union of both checklists with one consolidation: call-site-only gating in `scanRepo`, no parser signature change. No real fork remains; this brief is execution-ready pending user approval.

## Decision

**Adopt the Hybrid path with call-site-only gating.**

Concrete contract:

- `scanRepo({ root })` and the default CLI path: do not resolve or parse any tracker file. `trackerRows = []`, `scanner_errors = []`. No `tracker_missing`.
- `scanRepo({ root, trackerPath })` and `--tracker <path>`: call `parseTrackerTable(path.resolve(trackerPath))` with current strict semantics. Missing path -> `tracker_missing` -> exit 2. Malformed -> `header_drift` / `unknown_status` / `line_budget_mismatch` / `row_width` / `parse` -> exit 2.
- Oversized skill with no tracker: exit 1.
- Shape findings: report-only by default; promoted to regression only when an explicit tracker marks the skill `migrated`.
- `ScanReport` top-level keys (`tracker_orphans`, `scanner_errors`) and `exempt_via` value shape: stable. Empty representations, never key removal.
- Frozen citation anchors in `.claude/workflow/skill-shape-contract.md`: preserved verbatim.

## Detailed Checklist

### Workstream 1: Scanner contract change

- [ ] In `.claude/hooks/scripts/scan-skill-shape.ts`, update `scanRepo` (lines 541-547) to gate tracker parsing on `options.trackerPath !== undefined`.
- [ ] When `trackerPath` is absent: assign `trackerRows = []` and skip any `parseTrackerTable` call. No `scanner_errors` from tracker absence.
- [ ] When `trackerPath` is present: call `parseTrackerTable(path.resolve(trackerPath))` with current strict semantics; preserve every error kind it emits.
- [ ] Leave `parseTrackerTable` (lines 261-267) signature and behavior unchanged.
- [ ] Leave `parseArgs` unchanged (it already exposes whether `--tracker` was supplied via the resulting `trackerPath`).
- [ ] Confirm `tracker_orphans` only computes when there are tracker rows and remains an empty array otherwise; do not remove the top-level key.
- [ ] Confirm `formatExemptVia` returns null (or the existing equivalent) when no rows exist; do not change the format for explicit-tracker rows.
- [ ] Update file-header docstring (lines 1-19) to describe the new contract: scanner is the durable enforcement surface; tracker is an optional temporary exception input supplied via `--tracker <path>`. Strip the `issues/skill-shape-migration/README.md` reference.
- [ ] Update `helpText()` (lines 671-697) to match: name `--tracker` as the only way to wire a config file; state plainly that no default config file is required; describe explicit-tracker error semantics.

### Workstream 2: Test updates

- [ ] In `.claude/hooks/tests/test-scan-skill-shape.ts`, refactor `setupFixture` (lines 35-49) so it does not auto-create a tracker file. Rename the existing tracker-creating path or add a sibling helper such as `setupFixtureWithTracker(rows)`.
- [ ] Migrate every existing tracker-presence test to use the explicit-tracker helper, passing `--tracker` (or `scanRepo({ trackerPath })`) at the call site.
- [ ] Add: `test('no tracker, all skills compliant -> exit 0')` — regression test for the seed report symptom.
- [ ] Add: `test('no tracker, one oversized skill -> exit 1')` — proves size enforcement is preserved without a tracker.
- [ ] Add: `test('explicit --tracker missing file -> exit 2 with tracker_missing')` — proves operator-driven failure is preserved.
- [ ] Preserve: malformed explicit tracker -> scanner contract errors with appropriate kinds.
- [ ] Preserve: explicit oversized-row tracker entry suspends only the matching skill's size overage.
- [ ] Preserve: explicit `migrated` row promotes a matching static shape finding into a regression.
- [ ] Preserve: explicit tracker run still emits `tracker_orphans` for unmatched rows.
- [ ] Run the full test suite end-to-end and confirm zero regressions.

### Workstream 3: Documentation updates

- [ ] Edit `.claude/workflow/skill-shape-contract.md:5` so the deferred-implementation list does not anchor to `issues/skill-shape-migration/`. Replace with a brief framework-owned note: enforcement lives in `.claude/hooks/scripts/scan-skill-shape.ts`; exemption rows, when needed, are operator-supplied via `--tracker`.
- [ ] Edit `.claude/workflow/skill-shape-contract.md:131` so the static-verification surface description does not reference the migration issue folder.
- [ ] Verify every frozen citation anchor in `.claude/workflow/skill-shape-contract.md` (`#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, `#direct-mode-preservation`, `#whole-skill-fallback`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#intent-vs-execution-surface`, `#local-subroutine-plan-rule`, `#skill-md-as-local-entrypoint`, `#local-plan-inline-execution`, `#one-shot-local-planning`, `#mode-independent-dispatch`, `#plural-subroutines-field`) is preserved verbatim.
- [ ] Do not introduce a new addendum-log section in `.claude/workflow/skill-shape-contract.md` — the file has no existing log surface, and the issue-folder log is sufficient audit trail.
- [ ] Edit `.claude/hooks/README.md` to remove tracker-as-source-of-truth language; describe the scanner as the durable enforcement surface and `--tracker` as the optional exception input.
- [ ] Audit any other `.claude/hooks/scripts/*.md` and workflow docs for `issues/skill-shape-migration` strings; replace or remove every live reference (addendum-log lines in unrelated files may retain history).
- [ ] Confirm no `package.json` script change is needed.

### Workstream 4: Verification

- [ ] `bun run hooks:typecheck`.
- [ ] `bun .claude/hooks/tests/test-scan-skill-shape.ts` (or the equivalent `bun test` invocation that runs this file).
- [ ] `bun run hooks:verify` (which includes the scan-skill-shape selftest).
- [ ] `bun run skills:scan` with no flags returns exit 0 and a clean human report.
- [ ] `bun run framework:verify` end-to-end returns exit 0.
- [ ] `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live code, test, or doc references after implementation (addendum-log lines in unrelated files may retain history).

### Preservation constraints

- Every frozen citation anchor in `.claude/workflow/skill-shape-contract.md` must remain verbatim.
- Size threshold (`HARD_THRESHOLD = 500`) must remain enforced.
- All shape checks (`catalog_presence`, `id_shape`, `surjection`, `plural_field`, `singular_residue`, `leaf_static`) must remain enforced.
- `--tracker <path>` must still error clearly when the supplied path does not exist or contains malformed content.
- `parseTrackerTable` signature unchanged; the parser remains a single-purpose strict boundary.
- `ScanReport` top-level keys stable: `tracker_orphans` and `scanner_errors` remain present as empty arrays under the trackerless default, never removed.
- `exempt_via` value shape stable for explicit tracker rows.
- `scanner_errors[].kind` set unchanged: `tracker_missing`, `header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, `parse`.
- `tracker_orphans` and `migrated`-row regression promotion remain reachable through the explicit `--tracker` operator surface.

## Acceptance Criteria

- `bun run hooks:verify` and `bun run framework:verify` succeed without `issues/skill-shape-migration/README.md` existing.
- Skill-shape rules remain enforceable: an oversized skill still fails the scan; partition shape, plural-field, singular-residue, and leaf-static checks still run.
- No framework-owned default tracker file is introduced.
- `scanRepo` decides tracker policy at the call site; `parseTrackerTable` stays strict with its current signature.
- Scanner help text and docstring name the correct source of truth and describe `--tracker` semantics.
- `.claude/workflow/skill-shape-contract.md` still documents the durable rule contract; frozen citation anchors are preserved verbatim.
- `.claude/hooks/README.md` no longer names the migration tracker as live framework state.
- Hook tests cover the new expected behavior including the no-config path, the no-config-with-oversized path, and the explicit-missing-tracker path; existing explicit-tracker coverage (malformed, oversized suspension, `migrated` regression promotion, `tracker_orphans`) is preserved.
- `ScanReport` consumers see stable top-level keys and stable `exempt_via` shape.
- Missing old issue folders never block unrelated issue verification.

## Done Means

- `bun run framework:verify` exits 0 on a clean tree with no `issues/skill-shape-migration/` present.
- A `git grep` for `issues/skill-shape-migration` returns no live references in framework code, scripts, tests, or non-addendum docs.
- The merged scanner contract is documented and tested.
- The seed report's broken systemic contract is closed: framework verification reads framework-owned config (or none), not issue-folder state.

## Addendum Log

- 2026-05-04: Imported from portable seed report at `issues/P-draft-skill-shape-enforcement-config.md`.
- 2026-05-04: Both consultants wrote independent positions; both selected the Hybrid path. Initial implementation-shape disagreement: Claude proposed `explicit: boolean` parser argument; Codex proposed call-site-only gating.
- 2026-05-04: Rebuttal round complete. Claude conceded the parser-signature change; Codex's call-site-only gating adopted. Claude added migrated-row regression preservation and `ScanReport` shape stability as constraints; Codex's framing of those merged in. Conditional addendum-log entry on `skill-shape-contract.md` dropped after inspection confirmed the file has no existing log section.
- 2026-05-04: Planning synthesis written. No real fork remains. Brief is execution-ready pending user approval; next durable step is `P-synth -> I-draft` once approved.
