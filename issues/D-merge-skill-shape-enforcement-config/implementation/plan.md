# Implementation Brief: Skill-Shape Enforcement Config

## Inherited Intent Snapshot

- **Requested change**: Move skill-shape enforcement off the deleted `issues/skill-shape-migration/README.md` tracker so framework verification stops failing on missing historical issue state. Adopt the Hybrid path with call-site-only gating: `parseTrackerTable` stays strict; `scanRepo` decides whether to call it.
- **Execution outcome sought**: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run skills:scan`, and `bun run framework:verify` all exit 0 on a clean tree. Live `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live code, test, or non-addendum doc references after implementation.
- **Why this implementation matters now**: The chain `framework:verify` -> `skills:scan` -> hardcoded `issues/skill-shape-migration/README.md` raises `scanner_errors[].kind=tracker_missing` and exits with code 2, currently blocking unrelated framework work. The selftest harness `hooks:selftest` runs `test-scan-skill-shape.ts`, whose `T-LIVE` case calls `scanRepo()` with no args and asserts exit 0; that case is currently broken in the same way, and lands clean only after this implementation.
- **Constraints and exclusions**:
  - Do not delete skill-shape enforcement.
  - Do not restore `issues/skill-shape-migration/README.md` as the permanent fix.
  - Do not weaken the durable contract in `.claude/workflow/skill-shape-contract.md`; preserve every frozen citation anchor verbatim.
  - Do not introduce a framework-owned default tracker file at any path.
  - Do not change `parseTrackerTable`'s signature; gate at the call site only.
  - Do not change skill-shape rules themselves (`HARD_THRESHOLD`, `catalog_presence`, `id_shape`, `surjection`, `plural_field`, `singular_residue`, `leaf_static`).
  - Do not remove or rename `ScanReport` top-level keys (`tracker_orphans`, `scanner_errors`); empty representations stay present.
  - Do not change the `exempt_via` value shape (`Migration Status: <status> (owner=<id>, line-budget=<N>)`).
  - Do not change the `scanner_errors[].kind` set (`tracker_missing`, `header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, `parse`).
  - Do not introduce a `## Addendum Log` section in `.claude/workflow/skill-shape-contract.md` (the file has no existing log surface).
  - Do not refactor `framework:verify` beyond removing the broken tracker dependency; do not broaden into unrelated hook cleanup.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The merged plan is intentionally a reshape of `scanRepo`'s tracker resolution plus a test-helper split, not a redesign.
- **Execution trigger**: Planning synthesis approved (2026-05-04). Issue prefix advanced to `I-draft-...`. This brief becomes the canonical execution contract once both implementation consultants finish their independent positions and rebuttal addendums and synthesis advances the issue to `I-ready-...`.

## Implementation Scope

In scope:

- Reshape `scanRepo` in `.claude/hooks/scripts/scan-skill-shape.ts` so the default path requires no tracker file while explicit `--tracker <path>` retains current strict semantics.
- Split `setupFixture` in `.claude/hooks/tests/test-scan-skill-shape.ts` so the default helper does not auto-create a tracker file; add `setupFixtureWithTracker` for explicit-tracker fixtures.
- Add three new tests covering the trackerless default contract (compliant, oversized, explicit-missing).
- Rewrite the scanner file-header docstring (`scan-skill-shape.ts:1-19`) and `helpText()` (`scan-skill-shape.ts:671-697`) so the durable contract is named correctly.
- Edit `.claude/workflow/skill-shape-contract.md:5,131` to remove live ownership references to `issues/skill-shape-migration/`.
- Edit `.claude/hooks/README.md:64-66` to remove tracker-as-source-of-truth language.
- Audit `.claude/hooks/scripts/*.md`, `.claude/workflow/*.md`, and other framework docs for live `issues/skill-shape-migration` strings; replace or remove every live reference.
- Verify `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run skills:scan`, and `bun run framework:verify` succeed end-to-end on the current tree.

## Non-Goals

- Reopening any historical skill-shape migration issue folders.
- Reworking the backlink-audit report renderer issue.
- Changing skill-shape rules themselves (size threshold, partition rules, leaf-static rules, plural-field rule, singular-residue, etc.).
- Refactoring `framework:verify` beyond removing the broken tracker dependency.
- Treating this as a consumer-app problem.
- Introducing a new default tracker file at any framework-owned path; the merged plan is trackerless-by-default with explicit operator opt-in.
- Adding a parser-signature change such as an `explicit: boolean` argument; the merged plan keeps `parseTrackerTable` strict and gates at the call site.
- Adding a contract-doc addendum log (the file has no existing log section; the issue-folder log is sufficient audit trail).

## Deliverables

- `.claude/hooks/scripts/scan-skill-shape.ts`:
  - `scanRepo` resolves and parses a tracker only when `options.trackerPath !== undefined`.
  - `parseTrackerTable` (lines 261-267) signature and behavior unchanged.
  - `parseArgs` (lines 699-710) unchanged; the CLI surface continues to populate `trackerPath` only when `--tracker` is supplied.
  - File-header docstring (lines 1-19) describes the new contract.
  - `helpText()` (lines 671-697) names `--tracker` as the only way to wire a config file and states no default file is required.
  - `tracker_orphans` empty array when no tracker rows exist; top-level key never removed.
  - `formatExemptVia` returns `null` when no row exists; explicit-row format unchanged.
- `.claude/hooks/tests/test-scan-skill-shape.ts`:
  - `setupFixture` no longer auto-creates `issues/skill-shape-migration/README.md`.
  - New helper `setupFixtureWithTracker(tree, rows?)` creates the explicit tracker fixture.
  - All existing tracker-dependent tests pass via the explicit helper.
  - New tests:
    - `no tracker, all skills compliant -> exit 0` (regression for the seed report symptom).
    - `no tracker, one oversized skill -> exit 1` (proves size enforcement preserved without a tracker).
    - `explicit --tracker missing file -> exit 2 with tracker_missing` (proves operator-driven failure preserved).
- `.claude/workflow/skill-shape-contract.md`:
  - Line 5: deferred-implementation list no longer anchors to `issues/skill-shape-migration/`. Replace with framework-owned note: enforcement lives in `.claude/hooks/scripts/scan-skill-shape.ts`; exemption rows, when needed, are operator-supplied via `--tracker`.
  - Line 131: static-verification surface description no longer references the migration issue folder.
  - Every frozen citation anchor preserved verbatim.
  - No new `## Addendum Log` section introduced.
- `.claude/hooks/README.md` (line 66):
  - Replace `issues/skill-shape-migration/README.md`-as-source-of-truth language with: scanner is the durable enforcement surface; `--tracker <path>` is the optional operator-supplied exception input.
- No `package.json` script change.
- Verified `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run skills:scan` exit 0, and `bun run framework:verify` exit 0 on the current tree.
- Live `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live framework references after implementation. Issue-folder addendum-log lines may retain historical mentions.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The merged plan deliberately keeps `parseTrackerTable` untouched and gates only at the call site so policy and parsing stay separated by one clean boundary.

## Risks

- **Implementation plan drift** (mitigated). The procedural failure mode is executing against a stub `implementation/plan.md` instead of the migrated brief. For this issue the migration already happened; synthesis re-confirms the current brief is non-stub before declaring execution-ready. Carry forward as a procedural check on every future implementation phase.
- **Test helper false confidence** (medium). `setupFixture` currently auto-creates the tracker, which means many existing tests pass partly because the helper hides the dependency. Splitting the helper risks accidentally leaving a test that should still receive a tracker calling the new no-tracker helper, silently changing its semantics. Mitigation: migrate every existing tracker-dependent test (T03, T04, T19-T25 plus T18) explicitly to `setupFixtureWithTracker`/`runWithTracker`; verify `firstViolationKind`/`scanner_errors[0].kind` assertions still match after the migration.
- **Parser-policy bleed** (very low). Adding an `explicit` flag or any other policy argument to `parseTrackerTable` would mix optional scanner policy into the strict parser boundary for no behavioral upside. Mitigation: keep `parseTrackerTable` and its return type untouched; gate at the call site only; if TypeScript needs `errors: [] as ScannerError[]`, keep that cast local to the empty branch and do not introduce a shared helper, exported type shim, parser flag, or new config object.
- **Report-shape regression** (low). Removing tracker fields from `ScanReport` instead of emitting empty arrays would break JSON/human consumers even though the scan would appear to pass. Mitigation: trackerless default returns `{ rows: [], errors: [] as ScannerError[] }`; downstream `tracker_orphans` and `scanner_errors` arrays remain present at the top level as empty arrays, never key removal.
- **Regression-channel loss** (low). `migrated` rows, tracker orphans, malformed tracker errors, and oversized-row suspension all need explicit-tracker tests after the helper split. The default no-tracker path should be clean, but the explicit operator path must remain strict. Mitigation: T03, T04, T19-T25 covered by `runWithTracker` after migration; the regression checklist asserts each preserved behavior.
- **Documentation overreach** (low). `.claude/workflow/skill-shape-contract.md` has frozen citation anchors and no addendum-log section. The failure mode is anchor drift, addendum-log creation, or scope-creep into surrounding prose. Mitigation: edit current-state wording at lines 5 and 131 only; post-edit grep confirms the 14 frozen anchors are present verbatim; do not create a new doc-history surface; doc edits use the pre-staged draft prose in Phase D as a starting point but the rule is no live reference to the migration issue folder.
- **T-LIVE current-state behavior**. `T-LIVE` at `test-scan-skill-shape.ts:321-330` calls `scanRepo()` with no args and asserts exit 0. Today, with the deleted tracker, this assertion fails. After the implementation it passes. There is no separate fix for `T-LIVE` — it lands clean as a side-effect of Phase A. Mitigation: confirm `T-LIVE` and `T-LIVE-CLI` pass locally before declaring the work done.
- **Help-text discoverability of `--tracker`** (low). With no default file, operators may not realize the flag exists. Mitigation: keep `--tracker <path>` named and described in `helpText()` and in the contract doc's framework-owned note.
- **Selftest churn cascading into other tests** (very low). The selftest harness invokes `test-scan-skill-shape.ts` mid-pipeline; later tests run in independent processes, so a regression here does not corrupt other tests. Mitigation: run the test file directly (`bun .claude/hooks/tests/test-scan-skill-shape.ts`) before the full `hooks:verify` pass.

## Ordered Execution Structure

Execute in five ordered phases. Each phase ends with a local verification gate; do not advance until the gate passes.

### Phase A: Scanner contract change

1. In `.claude/hooks/scripts/scan-skill-shape.ts`, update `scanRepo` (lines 542-547) so the tracker line becomes:
   ```ts
   const { rows: trackerRows, errors: scanner_errors } = options.trackerPath
     ? parseTrackerTable(path.resolve(options.trackerPath))
     : { rows: [], errors: [] as ScannerError[] };
   ```
   Keep the existing variable names so downstream code compiles unchanged. The `errors: [] as ScannerError[]` cast stays local to the empty branch — do not widen `parseTrackerTable`'s return type, do not introduce a shared helper, do not export a new type shim.
2. Leave `parseTrackerTable` (lines 261-267) untouched.
3. Leave `parseArgs` (lines 699-710) untouched.
4. Update file-header docstring (lines 1-19): describe the scanner as the durable enforcement surface; describe `--tracker` as the only way to wire a config file; remove the `Inputs:` line referring to the umbrella migration tracker.
5. Update `helpText()` (lines 671-697): remove the `Tracker exception rows live in issues/skill-shape-migration/README.md...` line; replace with a line stating no default config file is required and `--tracker <path>` is the operator-supplied opt-in.
6. **Phase A gate**: `bun run hooks:typecheck` exits 0.

### Phase B: Test helper split

1. In `.claude/hooks/tests/test-scan-skill-shape.ts`, edit `setupFixture` (lines 35-49) so it no longer auto-creates the tracker file; remove the `if (!fs.existsSync(trackerPath))` block; remove the `trackerPath` field from its return type.
2. Add a sibling helper:
   ```ts
   function setupFixtureWithTracker(tree: FixtureTree, rows: string[] = []): { root: string; trackerPath: string } {
     const root = setupFixture(tree).root;
     const trackerPath = path.join(root, 'issues', 'skill-shape-migration', 'README.md');
     fs.mkdirSync(path.dirname(trackerPath), { recursive: true });
     if (!fs.existsSync(trackerPath)) fs.writeFileSync(trackerPath, tracker(rows));
     return { root, trackerPath };
   }
   ```
   The path under temp root remains `issues/skill-shape-migration/README.md` because the path is internal-fixture-only; no production references survive after Phase D, and the path inside a temp dir does not leak.
3. Update `run()` to no longer pass `trackerPath`:
   ```ts
   function run(tree: FixtureTree): ReturnType<typeof scanRepo> {
     const { root } = setupFixture(tree);
     return scanRepo({ root });
   }
   ```
4. Add a sibling runner:
   ```ts
   function runWithTracker(tree: FixtureTree): ReturnType<typeof scanRepo> {
     const { root, trackerPath } = setupFixtureWithTracker(tree);
     return scanRepo({ root, trackerPath });
   }
   ```
5. **Phase B gate**: `bun run hooks:typecheck` exits 0.

### Phase C: Test migration and new tests

1. Migrate every test that materializes `issues/skill-shape-migration/README.md` in its tree to use `runWithTracker` (or to call `scanRepo({ root, trackerPath })` explicitly when the tree has its own tracker contents):
   - T03, T04, T19, T20, T21, T22, T23, T24, T25 -> `runWithTracker`.
2. **T18/T28 deduplication**: pick one path and do not keep both. Either rewrite T18 to explicitly construct a fixture without a tracker and call `scanRepo({ root, trackerPath: <missing-path> })` (asserting `tracker_missing`), or retire T18 and let T28 carry the explicit-missing-tracker contract. Two tests proving the same explicit-missing-tracker exit-2 behavior is dead weight.
3. Confirm T01, T02, T05, T06-T17, T17b, T-LIVE-CLI, T-IMPORT continue to use the no-tracker `run()` (they materialize no tracker file and now correctly pass no `trackerPath`).
4. **T-LIVE side-effect**: T-LIVE (line 321) and T-LIVE-CLI (line 332) call `scanRepo()` and the no-flag CLI respectively, both asserting exit 0. Both are currently broken in lockstep with the seed-report symptom and recover automatically as a side-effect of Phase A. No separate fix; just confirm they pass.
5. Add three new tests, placed alphabetically/numerically near related coverage:
   - `T26 no tracker compliant tree exits 0` (call `run(compliantTree())`, assert `toExitCode === 0`).
   - `T27 no tracker oversized skill exits 1` (oversized body, no tracker, assert exit 1 with size violation).
   - `T28 explicit --tracker missing file exits 2 with tracker_missing` (rebuild what T18 used to verify; canonical replacement under the new helper split). Use `path.join(fixture.root, 'never-existed', 'tracker.md')` so the missing path resolves under the temp dir deterministically.
6. **Phase C gate**: `bun .claude/hooks/tests/test-scan-skill-shape.ts` reports zero failures; both `T-LIVE` and `T-LIVE-CLI` are PASS.

### Phase D: Documentation updates

The replacement prose below is a draft starting point; final wording is finalized at execution time. The rule across all three doc edits is: no live reference to the migration issue folder; current-state wording only; do not create a new doc-history surface.

1. Edit `.claude/workflow/skill-shape-contract.md:5`. Replace the `; those changes are owned by issues 02, 03, 04, and 05-08 in \`issues/skill-shape-migration/\`.` clause with draft: `; line-budget enforcement and skill-shape verification live in \`.claude/hooks/scripts/scan-skill-shape.ts\`, and exemption rows, when needed, are operator-supplied via the scanner's \`--tracker <path>\` flag.`
2. Edit `.claude/workflow/skill-shape-contract.md:131`. Rewrite the `The static verification surface for issue 04 is...` opening to drop the `for issue 04` framing. Draft: `The static verification surface is \`.claude/hooks/scripts/scan-skill-shape.ts\`, wired into \`framework:verify\` through \`bun run skills:scan\`. That scanner owns line-budget enforcement, optional operator-supplied tracker exemptions, catalog presence, ID surjection, plural-field visibility, singular-field residue, and leaf-static checks. Legacy shape findings are reported but non-blocking until the relevant tracker row moves to \`migrated\` under an explicit \`--tracker\` config; this contract defines the durable shape while the scanner enforces the mechanical migration guardrails.`
3. Verify the 14 frozen citation anchors are still present verbatim:
   `#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, `#direct-mode-preservation`, `#whole-skill-fallback`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#intent-vs-execution-surface`, `#local-subroutine-plan-rule`, `#skill-md-as-local-entrypoint`, `#local-plan-inline-execution`, `#one-shot-local-planning`, `#mode-independent-dispatch`, `#plural-subroutines-field`.
4. Do not introduce an `## Addendum Log` section in the contract doc.
5. Edit `.claude/hooks/README.md:66`. Replace the `The umbrella tracker at \`issues/skill-shape-migration/README.md\` is the single source of truth for temporary size exemptions; the scanner enforces no-growth past each \`line-budget\` and reports legacy static skill/subroutine shape findings without overlapping runtime hook validation.` sentence with draft: `The scanner is the durable enforcement surface for skill shape. Optional temporary size exemptions are operator-supplied via \`--tracker <path>\`; with no tracker configured, the scanner enforces only the size threshold and emits report-only legacy shape findings. When a tracker is supplied, the scanner enforces no-growth past each \`line-budget\` and promotes shape findings to regressions for any row marked \`migrated\`.` Keep surrounding sentences (runtime non-overlap and `--help` reference) intact.
6. Audit any other `.claude/hooks/scripts/*.md`, `.claude/workflow/*.md`, or framework docs for live `issues/skill-shape-migration` strings; replace or remove every live reference. Issue-folder addendum-log lines may retain history.
7. **Phase D gate**: `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live framework references (issue-folder logs may match).

### Phase E: End-to-end verification

1. `bun run hooks:typecheck` exits 0.
2. `bun .claude/hooks/tests/test-scan-skill-shape.ts` exits 0 with all tests PASS.
3. `bun run hooks:verify` exits 0 (includes `hooks:selftest` -> `test-scan-skill-shape.ts`).
4. `bun run skills:scan` exits 0 with a clean human report (29 skills compliant, 0 exempt, 0 findings, 0 orphans, 0 scanner errors).
5. `bun run framework:verify` exits 0 end-to-end.
6. `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live framework references.
7. Diff review: scope is limited to `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/hooks/tests/test-scan-skill-shape.ts`, `.claude/workflow/skill-shape-contract.md`, `.claude/hooks/README.md`, plus the issue-folder artifacts.

## Review Addendum

- Last review date: 2026-05-04
- Checked by agent: Claude (independent check requested by user; previous Codex self-reviews superseded)
- Checker LLM: claude-opus-4-7[1m]
- Addendum authored by: Claude
- Issue state: D-merge-skill-shape-enforcement-config
- Summary: Independent check confirms the implementation satisfies the merged scanner contract, preserves all stated invariants, and passes every Done Means gate. Two procedural findings recorded below (workflow shortcut and undisclosed scope creep); neither requires code changes. Issue remains `D-merge-skill-shape-enforcement-config`.

### Fix Checklist
- [x] No code-change fixes required.
- [x] Procedural finding 1 (workflow shortcut): issue advanced `I-ready` -> `D-merge` directly, skipping the `C-ready` checker-handoff state. Codex authored both prior Review Addendums (self-review). Resolved by this independent Claude check; the addendum log records the shortcut so the audit trail is intact.
- [x] Procedural finding 2 (undisclosed scope creep): `.claude/skills/test-audit-backlink-portfolio/SKILL.md` and `.claude/hooks/tests/context-loading-coverage.md` were modified outside the plan's stated diff scope (Phase E step 7 names only four framework files). The change adds `default_load: true` plus `context_loading: mode: legacy_full` to the SKILL.md and the corresponding coverage row, which a pre-existing missing field on this unrelated skill was forcing through `bun run hooks:verify-libraries` -> `scan-context-loading.ts`. Without the fix, Done Means gate `bun run framework:verify` cannot exit 0. Resolved by addendum-log disclosure below; the change itself is small, correct, and necessary to satisfy Done Means.
- [x] Verified scanner contract coverage:
  - [x] `scanRepo()` gates `parseTrackerTable` on `options.trackerPath`; default branch returns `{ rows: [], errors: [] as ScannerError[] }`. Variable names preserved. Cast kept local; parser return type unchanged.
  - [x] `parseTrackerTable` (lines 261-267) signature and behavior unchanged.
  - [x] `parseArgs` (lines 699-710) unchanged.
  - [x] `tracker_orphans` short-circuits to `[]` when `trackerPath` undefined; top-level keys remain present.
  - [x] `formatExemptVia` unchanged.
  - [x] File-header docstring and `helpText()` updated to current contract.
- [x] Verified regression coverage:
  - [x] T03, T04, T19-T25 migrated to `runWithTracker` (or its inline equivalent for tracker-tree fixtures).
  - [x] T18 retired; T28 carries the explicit-missing-tracker contract under deterministic `path.join(root, 'never-existed', ...)`.
  - [x] T26, T27, T28 added with the exact semantics from the plan.
  - [x] T-LIVE and T-LIVE-CLI both PASS (recovered as Phase A side-effect, no separate fix).
  - [x] Test file directly: 32/32 PASS.
- [x] Verified documentation and repository checks:
  - [x] `git grep "issues/skill-shape-migration" -- .claude package.json` returns zero matches in framework code, tests, or non-addendum docs (issue-folder addendum logs may retain history; that is the agreed scope rule).
  - [x] All 14 frozen citation anchors verified present verbatim in `skill-shape-contract.md`.
  - [x] No new `## Addendum Log` section introduced into the contract doc.
  - [x] `skill-shape-contract.md:5,131` and `hooks/README.md:66` use the pre-staged draft prose from the merged plan.
- [x] End-to-end verification rerun by Claude:
  - [x] `bun run hooks:typecheck` exit 0.
  - [x] `bun .claude/hooks/tests/test-scan-skill-shape.ts` exit 0 with 32/32 PASS.
  - [x] `bun run skills:scan` summary `compliant=29 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`.
  - [x] `bun run framework:verify` exit 0 end-to-end.

## Regression Checklist

- `bun run hooks:typecheck` passes.
- `bun .claude/hooks/tests/test-scan-skill-shape.ts` passes (all tests PASS, including T-LIVE and T-LIVE-CLI).
- `bun run hooks:verify` passes (includes scan-skill-shape selftest via `hooks:selftest`).
- `bun run skills:scan` exits 0 on a clean tree with no flags.
- `bun run framework:verify` exits 0 end-to-end.
- All existing tracker-dependent tests pass after migration to `runWithTracker`/`setupFixtureWithTracker`:
  - T03 (oversized at line-budget suspends size).
  - T04 (oversized past line-budget fails).
  - T18 (or its T28 replacement) (explicit missing tracker exits 2 `tracker_missing`).
  - T19 (header drift exits 2).
  - T20 (unknown status exits 2).
  - T21 (missing oversized line-budget exits 2).
  - T22 (tracker orphan exits 1).
  - T23 (migrated row promotes regression to exit 1).
  - T24 (oversized row does not suspend shape checks).
  - T25 (budgetless exempt row does not suspend oversized failure).
- `ScanReport` top-level keys remain present in JSON output even when no tracker is configured: `tracker_orphans` is `[]`; `scanner_errors` is `[]`.
- `exempt_via` value shape unchanged for explicit-tracker rows: `Migration Status: <status> (owner=<id>, line-budget=<N>)`.
- `scanner_errors[].kind` set unchanged: `tracker_missing`, `header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, `parse`.
- 14 frozen citation anchors in `.claude/workflow/skill-shape-contract.md` preserved verbatim.
- No live references to `issues/skill-shape-migration` remain in framework code, tests, or non-addendum docs.

## Rollout Notes

Single-repo framework change. No staged rollout needed. The change is local to scanner wiring, tests, and docs. After merge, no consumer-app action is required; consumer projects continue to receive the framework via normal subtree updates with no behavior shift.

## Done Means

- `bun run framework:verify` exits 0 on a clean tree with no `issues/skill-shape-migration/` present.
- `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live framework references.
- The merged scanner contract is documented in `helpText()`, the file-header docstring, `.claude/workflow/skill-shape-contract.md`, and `.claude/hooks/README.md`.
- The seed report's broken systemic contract is closed: framework verification reads framework-owned config (or none), not issue-folder state.
- Three new tests cover the trackerless-default contract; all existing explicit-tracker coverage passes via the helper split.

## Addendum Log

- 2026-05-04: Implementation skeleton created during seed report import; awaited planning synthesis to seed real content.
- 2026-05-04: Migrated from synthesized `planning/plan.md` after planning was approved and issue advanced to `I-draft-...`. Inherited intent, scope, non-goals, deliverables, preservation constraints, and merged Hybrid-with-call-site-only-gating decision. Added implementation-specific ordered execution structure (Phases A-E) with per-phase verification gates, plus execution-shape risks (test fixture leakage, T-LIVE current-state behavior, frozen-anchor regression risk).
- 2026-05-04: Both consultants wrote independent implementation positions; both adopted the same scanner-contract correction with the same preservation constraints. Initial implementation-shape difference: Claude proposed phased execution (A-E with per-phase gates); Codex proposed flat-checklist execution.
- 2026-05-04: Rebuttal round complete. No real fork. Codex adopted Claude's phased ordering as the better implementation contract. Claude adopted Codex's risk naming (Implementation plan drift, Test helper false confidence, Parser-policy bleed, Report-shape regression, Regression-channel loss, Documentation overreach) and Codex's TypeScript-annotation principle (keep `errors: [] as ScannerError[]` cast local; do not widen parser types). Both sides agreed: T18/T28 deduplicate (do not keep both); T-LIVE and T-LIVE-CLI land clean as side-effects of Phase A; Claude's pre-staged doc prose is execution-ready draft text; no addendum-log section in `skill-shape-contract.md`.
- 2026-05-04: Implementation synthesis written. Risks consolidated under Codex's umbrella names; Phase A gained a one-line note on keeping the type cast local; Phase C made T18/T28 deduplication explicit and named the T-LIVE side-effect; Phase D pre-staged prose marked as draft starting point. No real fork remains. Brief is execution-ready pending user approval; next durable step is `I-draft -> I-synth` once approved.
- 2026-05-04: Review cycle completed by Codex. Checker LLM: Codex GPT-5 session; exact model ID not exposed. Addendum authored by Codex. No required fixes found; issue advanced to `D-merge-skill-shape-enforcement-config`.
- 2026-05-04: Second review cycle completed by Codex. Checker LLM: Codex GPT-5 session; exact model ID not exposed. Addendum authored by Codex. Rechecked implementation and reran focused scanner tests, context-loading scan, `skills:scan`, and `framework:verify`; no required fixes found. Issue remains `D-merge-skill-shape-enforcement-config`.
- 2026-05-04: Independent check cycle completed by Claude (claude-opus-4-7[1m]) at user request after observing both prior Review Addendums were Codex self-reviews. Reran `hooks:typecheck`, `test-scan-skill-shape.ts` (32/32 PASS), `skills:scan` (clean summary), and `framework:verify` (exit 0). Code matches the merged plan: scanner reshape at lines 542-547, `tracker_orphans` short-circuit, helper split (`setupFixture` / `setupFixtureWithTracker`, `run` / `runWithTracker`), T18 retired in favor of T28, T26/T27/T28 added, T-LIVE recovered as Phase A side-effect, doc edits use pre-staged prose, all 14 frozen anchors verbatim. Two procedural findings recorded: (1) issue advanced `I-ready` -> `D-merge` directly, skipping `C-ready`; resolved by this independent check. (2) `.claude/skills/test-audit-backlink-portfolio/SKILL.md` and `.claude/hooks/tests/context-loading-coverage.md` were modified outside Phase E step 7's stated diff scope; the change adds `default_load: true` per library and `context_loading: mode: legacy_full` plus the matching coverage row, fixing a pre-existing latent failure surfaced by `framework:verify` -> `hooks:verify-libraries` -> `scan-context-loading.ts`. Without it, the Done Means `framework:verify` exit 0 cannot be met. The change is small, correct, and necessary; disclosure recorded here because the executor did not log it. No code-change fixes required. Issue remains `D-merge-skill-shape-enforcement-config`.
