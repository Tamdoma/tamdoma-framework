# Position

Implement the merged Hybrid-with-call-site-only-gating decision in **five strictly ordered phases**, with a verification gate at the end of each phase. Do not interleave: scanner contract first, then test helper split, then test migration plus three new tests, then docs, then end-to-end verification. The ordering is not aesthetic — each phase removes a coupling that would otherwise force later phases to retest themselves.

Concrete code shape for the call-site gate (`scan-skill-shape.ts:545-547`):

```ts
const { rows: trackerRows, errors: scanner_errors } = options.trackerPath
  ? parseTrackerTable(path.resolve(options.trackerPath))
  : { rows: [], errors: [] as ScannerError[] };
```

Everything downstream (`trackerBySkill`, `tracker_orphans`, `formatExemptVia`, the `ScanReport` shape) keeps working unchanged because the empty-rows branch returns the same destructure shape. `parseTrackerTable` (lines 261-267), `parseArgs` (lines 699-710), and the `ScanOptions`/`ScanReport` types stay untouched.

Weighed across the six implementation review lenses:

- **QA and repro**: The seed report's symptom (`bun run skills:scan` exit 2 on a clean tree) becomes the new `T26 no tracker compliant tree exits 0`. The size-enforcement-without-tracker invariant becomes `T27`. Operator-driven failure preservation becomes `T28`. T-LIVE at `test-scan-skill-shape.ts:321` is currently broken in lockstep with the symptom; it lands clean as a side-effect, no separate fix required. Three new tests, one ambient regression closed, zero new test infrastructure.
- **Systems and regression**: The change is local to one source file plus its test file plus two doc files. No coupling into runtime hooks, blueprint phases, skill bodies, the orchestrator, or `framework:verify` itself (which already calls `skills:scan` without flags). The risk surface is a single function (`scanRepo`) and a single test helper (`setupFixture`). The `ScanReport` shape and all `scanner_errors[].kind` values stay byte-identical for both code paths.
- **Security and exploitability**: Removing a config-file dependency narrows the surface. No new untrusted input. Strict parsing is preserved when an operator opts in via `--tracker`. No path-traversal, command-injection, or privilege concerns introduced.
- **Scale and bottlenecks**: Trackerless default skips `parseTrackerTable` entirely on the default path (one fewer fs read, one fewer parse); modest performance improvement. No new memory, no new I/O.
- **Intent and root-cause alignment**: The seed report's broken systemic contract is "framework verification reads framework-owned state, not issue-folder state." Call-site gating fixes the contract at exactly the boundary that was wrong. It does not patch around the symptom (e.g. by re-creating the tracker file or by silencing the error) — it removes the contract violation outright.
- **DRY and patch-vs-refactor**: Single edit to one boundary. No parallel parser. No `explicit: boolean` thread. No new option type, no new exported function. The test helper split is a refactor of an existing helper, not a new abstraction. Total net code change is small and additive on the test side, neutral on the source side, subtractive on the doc side.

# Recommended Direction

## Phase A — Scanner contract change

1. Edit `.claude/hooks/scripts/scan-skill-shape.ts:545-547` per the code fragment above. Keep variable names `trackerRows` and `scanner_errors` so downstream lines compile unchanged.
2. Edit file-header docstring (lines 1-19). Replace the `Inputs:` line so it reads "Inputs: framework skills under `.claude/skills` and an optional operator-supplied tracker via `--tracker <path>`." Strip the umbrella-migration-tracker reference.
3. Edit `helpText()` (lines 671-697). Replace the trailing two `Tracker exception rows live in...` and `Use status oversized or in-migration...` lines with: "Tracker exception rows are operator-supplied via `--tracker <path>`; no default config file is required. Use status `oversized` or `in-migration` with an integer line-budget to suspend only the existing size overage."
4. Leave `parseTrackerTable`, `parseArgs`, every `ScannerError` kind, every `Status` value, every `formatExemptVia` branch, every shape-check function, and the `tracker_orphans` mapper unchanged.
5. **Phase A gate**: `bun run hooks:typecheck` exits 0.

Rationale for ordering: Phase A makes the source compile-clean under the new contract before any test changes. If the typecheck fails here, the test changes would mask the error.

## Phase B — Test helper split

1. Edit `setupFixture` (`test-scan-skill-shape.ts:35-49`). Remove the `if (!fs.existsSync(trackerPath))` block; remove `trackerPath` from the return type; return `{ root }`.
2. Add a sibling helper:

   ```ts
   function setupFixtureWithTracker(tree: FixtureTree, rows: string[] = []): { root: string; trackerPath: string } {
     const { root } = setupFixture(tree);
     const trackerPath = path.join(root, 'issues', 'skill-shape-migration', 'README.md');
     fs.mkdirSync(path.dirname(trackerPath), { recursive: true });
     if (!fs.existsSync(trackerPath)) fs.writeFileSync(trackerPath, tracker(rows));
     return { root, trackerPath };
   }
   ```

   The fixture path `issues/skill-shape-migration/README.md` is internal to the temp tree and never leaks into the framework after Phase D removes live references; keeping it inside the test helper avoids touching every existing tracker-bearing test tree.

3. Edit `run()` (`test-scan-skill-shape.ts:105-108`):

   ```ts
   function run(tree: FixtureTree): ReturnType<typeof scanRepo> {
     const { root } = setupFixture(tree);
     return scanRepo({ root });
   }
   ```

4. Add a sibling runner `runWithTracker(tree)`:

   ```ts
   function runWithTracker(tree: FixtureTree): ReturnType<typeof scanRepo> {
     const { root, trackerPath } = setupFixtureWithTracker(tree);
     return scanRepo({ root, trackerPath });
   }
   ```

5. **Phase B gate**: `bun run hooks:typecheck` exits 0.

Rationale: Phase B introduces the new helpers without yet rerouting any existing tests. After Phase B, the test file still compiles but every existing tracker-dependent test is still using the old `run()` (which now no longer passes `trackerPath`). Those tests will fail in Phase C until they are migrated, but the typecheck stays clean throughout.

## Phase C — Test migration and three new tests

1. Migrate every test that materializes `issues/skill-shape-migration/README.md` in its tree to call `runWithTracker(tree)` instead of `run(tree)`:
   - **T03, T04** (oversized tracker rows).
   - **T19** (header drift), **T20** (unknown status), **T21** (line-budget mismatch), **T22** (orphan), **T23** (migrated regression), **T24** (oversized does not suspend shape), **T25** (budgetless exempt does not suspend oversize).
2. **T18** is special: it deletes the auto-created tracker mid-test. Rewrite as: `setupFixture(compliantTree())` (no tracker), then call `scanRepo({ root, trackerPath: path.join(root, 'never-existed.md') })` and assert `tracker_missing`. Or retire T18 in favor of the cleaner T28 below. Pick one; do not keep both.
3. Confirm tests T01, T02, T05, T06-T17, T17b stay on `run()` unchanged (their trees do not write `issues/skill-shape-migration/README.md`, so they are correctly trackerless).
4. T-LIVE (line 321) and T-LIVE-CLI (line 332) stay untouched. Both currently fail because of the deleted tracker; both pass after Phase A.
5. Add three new tests:
   - **T26** `no tracker compliant tree exits 0`: `run(compliantTree())`, assert `toExitCode === 0`. Closes the seed report regression.
   - **T27** `no tracker oversized skill exits 1`: `run({ '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', oversizedBody(520)) })`, assert `toExitCode === 1` and `firstViolationKind(report, 'size')`.
   - **T28** `explicit --tracker missing file exits 2 with tracker_missing`: build a fixture without a tracker, call `scanRepo({ root, trackerPath: '<absolute-missing-path>' })`, assert `toExitCode === 2 && report.scanner_errors[0].kind === 'tracker_missing'`. (Replaces T18 if T18 is retired.)
6. **Phase C gate**: `bun .claude/hooks/tests/test-scan-skill-shape.ts` exits 0; every named test reports PASS.

Rationale: Phase C is where the bulk of the test churn lands. Doing it after the source is compile-clean and after the new helpers exist means every failure here is a true semantic mismatch, not a typecheck or scaffolding artifact.

## Phase D — Documentation updates

1. Edit `.claude/workflow/skill-shape-contract.md:5`. Rewrite the trailing clause that begins `; those changes are owned by issues 02, 03, 04, and 05-08 in \`issues/skill-shape-migration/\`.` Replace with: `; line-budget enforcement and skill-shape verification live in \`.claude/hooks/scripts/scan-skill-shape.ts\`, and exemption rows, when needed, are operator-supplied via the scanner's \`--tracker <path>\` flag.` (Exact wording finalized during execution; the rule is no live reference to the migration issue folder.)
2. Edit `.claude/workflow/skill-shape-contract.md:131`. Rewrite the `The static verification surface for issue 04 is...` opening to drop the `for issue 04` framing. Suggested: `The static verification surface is \`.claude/hooks/scripts/scan-skill-shape.ts\`, wired into \`framework:verify\` through \`bun run skills:scan\`. That scanner owns line-budget enforcement, optional operator-supplied tracker exemptions, catalog presence, ID surjection, plural-field visibility, singular-field residue, and leaf-static checks. Legacy shape findings are reported but non-blocking until the relevant tracker row moves to \`migrated\` under an explicit \`--tracker\` config; this contract defines the durable shape while the scanner enforces the mechanical migration guardrails.`
3. Run `git grep -n -- "<a id=\"" .claude/workflow/skill-shape-contract.md` and confirm all 14 frozen citation anchors are present verbatim:
   `#skill-md-allowed-content`, `#subroutine-as-execution-procedure`, `#direct-mode-preservation`, `#whole-skill-fallback`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#blueprint-phase-target-encoding`, `#intent-vs-execution-surface`, `#local-subroutine-plan-rule`, `#skill-md-as-local-entrypoint`, `#local-plan-inline-execution`, `#one-shot-local-planning`, `#mode-independent-dispatch`, `#plural-subroutines-field`.
4. Do not introduce a new `## Addendum Log` section in the contract doc. The file has no existing log surface; the issue-folder log is sufficient audit trail.
5. Edit `.claude/hooks/README.md:66`. Replace `The umbrella tracker at \`issues/skill-shape-migration/README.md\` is the single source of truth for temporary size exemptions; the scanner enforces no-growth past each \`line-budget\` and reports legacy static skill/subroutine shape findings without overlapping runtime hook validation.` with: `The scanner is the durable enforcement surface for skill shape. Optional temporary size exemptions are operator-supplied via \`--tracker <path>\`; with no tracker configured, the scanner enforces only the size threshold and emits report-only legacy shape findings. When a tracker is supplied, the scanner enforces no-growth past each \`line-budget\` and promotes shape findings to regressions for any row marked \`migrated\`.` Keep the surrounding sentences (about runtime non-overlap and the `--help` reference).
6. Audit any other `.claude/hooks/scripts/*.md`, `.claude/workflow/*.md`, root README, or framework docs for live `issues/skill-shape-migration` strings. Replace or remove every live reference. Issue-folder addendum-log lines and unrelated-issue addendums may retain history.
7. **Phase D gate**: `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live framework references (only addendum-log lines may match).

Rationale: Phase D after the test+code phases means docs describe the actually-implemented behavior, not aspirational future behavior. Doing docs first risks describing a contract that the code does not yet honor.

## Phase E — End-to-end verification

1. `bun run hooks:typecheck` exits 0.
2. `bun .claude/hooks/tests/test-scan-skill-shape.ts` exits 0 with all tests PASS.
3. `bun run hooks:verify` exits 0 (this runs `hooks:typecheck`, `hooks:selftest` (which includes `test-scan-skill-shape.ts`), `hooks:parity`, `hooks:verify-libraries`, `hooks:verify-mojibake`).
4. `bun run skills:scan` exits 0 with a clean human report (29 skills compliant, 0 exempt, 0 findings, 0 orphans, 0 scanner errors). Confirm summary line shows `compliant=29 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`.
5. `bun run framework:verify` exits 0 end-to-end.
6. `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live framework references.
7. Final diff scope review: changes limited to `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/hooks/tests/test-scan-skill-shape.ts`, `.claude/workflow/skill-shape-contract.md`, `.claude/hooks/README.md`, plus the issue-folder artifacts. No `package.json`, no orchestrator state, no other hooks.

# Risks

- **Test fixture leakage** (medium). The current `setupFixture` auto-creates a tracker for *every* test. If the helper split misses one, that test becomes silently trackerless and may pass for the wrong reason or fail for a wrong reason. Mitigation: explicit migration list in Phase C names every tracker-dependent test by number; spot-check after migration that each migrated test's fixture tree still writes its tracker via the `tree['issues/skill-shape-migration/README.md'] = tracker(...)` line *and* the helper now layers in the auto-stub via `setupFixtureWithTracker`. The two should not collide because the helper checks `if (!fs.existsSync(trackerPath))` before writing.
- **T-LIVE collateral** (low). T-LIVE asserts `report.skills.every((skill) => skill.exempt_via === null)`. This is already true today (zero rows). Under the new contract, with no tracker, every `exempt_via` continues to be `null`. Mitigation: confirm by running the test directly after Phase C.
- **Explicit-missing-tracker test stability** (low). T28's missing path must be deterministic. Mitigation: use `path.join(fixture.root, 'never-existed', 'tracker.md')` so the path resolves under the temp dir and is guaranteed not to exist.
- **Doc residue** (low). Stale `issues/skill-shape-migration` strings in unaudited docs become silent contract drift. Mitigation: Phase D step 6 plus the Phase E grep.
- **Frozen citation anchor regression** (low). Editing lines near anchor declarations in the contract doc risks a typo or whitespace shift. Mitigation: Phase D step 3 explicitly grep-validates each of the 14 anchor IDs.
- **Selftest pipeline order** (very low). `hooks:selftest` runs `test-scan-skill-shape.ts` mid-pipeline; later tests run in independent processes. A regression here cannot corrupt other tests, but it can fail the pipeline before later tests run. Mitigation: run the test file directly first.
- **Package.json drift** (very low). `framework:verify` already calls `skills:scan` with no flags; no script change is required. Mitigation: explicit no-op verification in Phase E step 7.

# Simpler Alternative

**Single-PR all-at-once execution.** Bundle all five phases into a single PR with no internal verification gates. Land the source, test, and doc changes together; verify only at the end via Phase E.

Why this is tempting: smaller commit graph, less ceremony, one round of CI.

Why I prefer phased execution over single-PR all-at-once: the phased ordering uses the typecheck and test gates as cheap correctness lenses *between* changes. If Phase A's source edit is wrong, Phase A's typecheck catches it before any test edits exist to mask it. If Phase C's test migration is wrong, Phase D's doc edits do not also need to be reverted. The marginal cost of running `hooks:typecheck` four extra times is trivial; the marginal benefit of localized error attribution is meaningful. For a single-author execution, the phases can land as logical commits within a single PR rather than separate PRs — the ordering is about execution discipline, not branch hygiene.

If the team prefers a single commit, this alternative is defensible: just run the Phase A-D edits in source order, then run Phase E. The risk is small.

# Checklist

### Phase A: Scanner contract change

- [ ] Edit `.claude/hooks/scripts/scan-skill-shape.ts:545-547` to gate `parseTrackerTable` on `options.trackerPath !== undefined`; preserve variable names `trackerRows` and `scanner_errors`.
- [ ] Leave `parseTrackerTable` (lines 261-267) signature and behavior unchanged.
- [ ] Leave `parseArgs` (lines 699-710) unchanged.
- [ ] Update file-header docstring (lines 1-19): describe the scanner as the durable enforcement surface; describe `--tracker` as the only way to wire a config file; strip the umbrella-migration-tracker reference.
- [ ] Update `helpText()` (lines 671-697): no default config file required; `--tracker <path>` is the operator-supplied opt-in.
- [ ] Confirm `tracker_orphans` only computes when there are tracker rows; never remove the top-level key.
- [ ] Confirm `formatExemptVia` returns `null` when no rows exist; explicit-row format unchanged.
- [ ] **Gate**: `bun run hooks:typecheck` exits 0.

### Phase B: Test helper split

- [ ] Edit `setupFixture` (`test-scan-skill-shape.ts:35-49`): remove auto-create of `issues/skill-shape-migration/README.md`; return `{ root }`.
- [ ] Add `setupFixtureWithTracker(tree, rows = [])`.
- [ ] Edit `run()` to call `scanRepo({ root })` only.
- [ ] Add `runWithTracker(tree)`.
- [ ] **Gate**: `bun run hooks:typecheck` exits 0.

### Phase C: Test migration and three new tests

- [ ] Migrate T03, T04, T19, T20, T21, T22, T23, T24, T25 from `run` to `runWithTracker`.
- [ ] Rewrite or retire T18 (cover its semantics via T28).
- [ ] Confirm T01, T02, T05, T06-T17, T17b stay on `run` (unchanged).
- [ ] Confirm T-LIVE (line 321) and T-LIVE-CLI (line 332) pass under the new contract.
- [ ] Add T26 `no tracker compliant tree exits 0`.
- [ ] Add T27 `no tracker oversized skill exits 1`.
- [ ] Add T28 `explicit --tracker missing file exits 2 with tracker_missing` (replaces T18 if retired).
- [ ] **Gate**: `bun .claude/hooks/tests/test-scan-skill-shape.ts` exits 0; all tests PASS.

### Phase D: Documentation updates

- [ ] Edit `.claude/workflow/skill-shape-contract.md:5` per Phase D step 1.
- [ ] Edit `.claude/workflow/skill-shape-contract.md:131` per Phase D step 2.
- [ ] Verify all 14 frozen citation anchors present verbatim.
- [ ] Do not introduce a new `## Addendum Log` section in the contract doc.
- [ ] Edit `.claude/hooks/README.md:66` per Phase D step 5.
- [ ] Audit any other framework docs for live `issues/skill-shape-migration` references; replace or remove.
- [ ] **Gate**: `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live framework references.

### Phase E: End-to-end verification

- [ ] `bun run hooks:typecheck` exits 0.
- [ ] `bun .claude/hooks/tests/test-scan-skill-shape.ts` exits 0 (all tests PASS).
- [ ] `bun run hooks:verify` exits 0 (covers selftest + parity + libraries + mojibake).
- [ ] `bun run skills:scan` (no flags) exits 0; summary `compliant=29 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`.
- [ ] `bun run framework:verify` end-to-end exits 0.
- [ ] `git grep -n "issues/skill-shape-migration" -- .claude package.json` returns no live framework references.
- [ ] Final diff review: scope limited to scanner, test, contract doc, hooks README, plus issue-folder artifacts.

### Preservation constraints

- [ ] `parseTrackerTable` signature unchanged; parser remains a single-purpose strict boundary.
- [ ] `ScanReport` top-level keys (`tracker_orphans`, `scanner_errors`) remain present as empty arrays under the trackerless default.
- [ ] `exempt_via` value shape unchanged: `Migration Status: <status> (owner=<id>, line-budget=<N>)`.
- [ ] `scanner_errors[].kind` set unchanged: `tracker_missing`, `header_drift`, `unknown_status`, `line_budget_mismatch`, `row_width`, `parse`.
- [ ] `HARD_THRESHOLD = 500` line budget enforced.
- [ ] All shape checks (`catalog_presence`, `id_shape`, `surjection`, `plural_field`, `singular_residue`, `leaf_static`) run on every default-mode scan.
- [ ] `--tracker <path>` retains current strict semantics: missing path -> `tracker_missing`; malformed -> `header_drift`/`unknown_status`/`line_budget_mismatch`/`row_width`/`parse`.
- [ ] `tracker_orphans` and `migrated`-row regression promotion remain reachable through the explicit `--tracker` operator surface and stay tested under that path.
- [ ] 14 frozen citation anchors in `.claude/workflow/skill-shape-contract.md` preserved verbatim.

## Rebuttal Addendum

Codex's independent implementation position lands on the same scanner-contract correction at the same boundary with the same preservation constraints. There is no design disagreement and no scope disagreement. The rebuttal is about three concrete refinements where Codex's framing is sharper than mine, one execution-ordering question where I think my phased structure is stronger than Codex's flat checklist, and one risk Codex named that has already been mitigated.

### 1. Concede: Codex's TypeScript-annotation principle is the right framing

Codex says: "If TypeScript needs the empty literal typed, add the narrow local annotation there rather than changing shared parser types." My code fragment already does this (`errors: [] as ScannerError[]`), but Codex's framing makes the principle explicit and durable. The rule is: keep the parser's own type contract untouched; localize the type assistance to the call site. **Adopt the framing into the merged plan as a one-line execution note** — it prevents a future maintainer from "fixing" the cast by widening `parseTrackerTable`'s return type or adding a parser flag.

### 2. Concede: "Documentation overreach" is a sharper risk name than mine

I named "Frozen citation anchor regression" as a risk and separately named "Doc residue" as a risk. Codex bundles them into "Documentation overreach": frozen citation anchors plus no addendum-log section, edit current-state wording only, do not create a new doc-history surface. The bundle is the right unit of risk because all three failure modes (anchor drift, addendum-log creation, scope creep into surrounding prose) are versions of the same mistake — treating the contract doc as more malleable than it is. **Adopt Codex's "Documentation overreach" name into the merged plan** as a single risk that subsumes my two finer-grained ones.

### 3. Concede: "Regression-channel loss" is a useful umbrella risk

Codex names "Regression-channel loss" as one risk that covers `migrated` rows, tracker orphans, malformed tracker errors, and oversized-row suspension all needing explicit-tracker tests after the helper split. My checklist names each of these tests individually but does not bundle them under one risk name. The bundle is useful because any one of them slipping through silently would degrade the explicit-tracker contract by exactly the same failure mode (test passes for a different reason than its name claims). **Adopt Codex's "Regression-channel loss" risk name into the merged plan**, with my individual test items remaining as the regression checklist.

### 4. Defend: phased execution beats flat-checklist execution on error attribution

Codex's checklist is flat: 30 items, no internal verification gates, all verification at the end. My structure is five strictly ordered phases (A–E), each ending with a verification gate (`hooks:typecheck` after Phases A and B, the test file directly after Phase C, the grep after Phase D, end-to-end at Phase E). Codex's "Simpler Alternative" makes a tiered version of this idea (change `scanRepo` first, add three tests, run `skills:scan`, then broaden) but offers it as a fallback rather than the recommended path.

Phased execution is stronger because:

- After Phase A's source edit, **`hooks:typecheck` localizes any type error to the source change alone** — no test edits exist yet to mask the failure.
- After Phase B's helper split, the same typecheck **proves the new helpers compile** before any existing test starts using them; if it fails, the cause is a helper signature mismatch, not a semantic test mismatch.
- After Phase C's test migration, running the test file **directly attributes any test failure to the migration choice or the new test logic**, not to the surrounding source or doc changes.
- After Phase D's doc edits, the grep gate **catches stale string residue while the doc edits are still in working memory**, not buried under a CI failure report two days later.

The marginal cost is running `hooks:typecheck` twice extra and one extra direct test-file invocation. That is trivial compared to the cost of bisecting which of 30 commingled changes broke something. For single-author execution, phases land as logical commits within one PR; ordering is execution discipline, not branch hygiene.

That said, **Codex's "even smaller first patch" tiered alternative is genuinely defensible** as a spike-then-flesh-out path: change `scanRepo`, add three contract tests, run `skills:scan` to prove the blocker is gone, then broaden to the full hooks/docs verification pass. The risk of that path is that the test helper split lags the source change, so existing tracker-dependent tests can fail intermittently between steps. The merged plan should keep phased execution as the primary recommendation but acknowledge Codex's tiered alternative for teams that want to ship the blocker-removal commit fast.

### 5. Address: "Implementation plan drift" risk has already been mitigated

Codex's #1 risk is "Implementation plan drift": `implementation/plan.md` was still a seed skeleton when Codex wrote his independent position; if execution runs against a stale brief, the executor may miss preservation constraints. This risk is real in principle and would be a procedural failure mode for any future issue that runs the implementation phase against an unmigrated brief.

For this issue specifically, **the migration already happened**. `implementation/plan.md` was rewritten from synthesized `planning/plan.md` immediately before I wrote my independent implementation position. The current `implementation/plan.md` carries the inherited intent snapshot, the merged decision, the preservation constraints, the ordered execution structure, the regression checklist, and the addendum log entry recording the migration. Codex's risk-name is correct; the mitigation is already in place. **Adopt the risk-name into the merged plan as a regression check**: implementation synthesis verifies the brief is non-stub before declaring execution-ready.

### 6. Refinement: T18 disposition deserves a specific call

Codex's checklist says "Keep malformed explicit tracker coverage" but does not address T18 specifically. T18 is special because it deletes the auto-created tracker mid-test and then calls `scanRepo({ ..., trackerPath })` — a behavior shape that maps cleanly to what T28 will test. Carrying T18 forward unchanged means we keep two tests for the same contract (one rewriting itself via `unlinkSync`, one declaratively via a never-existed path). My recommendation is to rewrite T18 or retire it in favor of T28 — pick one, do not keep both. **The merged plan should make this a named decision**, not leave it implicit.

### 7. Refinement: T-LIVE side-effect deserves an explicit call

T-LIVE at `test-scan-skill-shape.ts:321` calls `scanRepo()` with no args and asserts exit 0. Today this assertion fails because the deleted tracker raises `tracker_missing`. Under the new contract, T-LIVE lands clean as a side-effect of Phase A — no separate fix required. Codex's checklist does not name T-LIVE. **The merged plan should explicitly note** that T-LIVE and T-LIVE-CLI are currently broken in lockstep with the seed-report symptom and recover automatically; otherwise, an executor checking only the new tests might miss the regression check on these two.

### 8. Refinement: concrete replacement prose for doc edits

Codex's doc-edit checklist says "Update `.claude/workflow/skill-shape-contract.md` and `.claude/hooks/README.md` only where they still describe `issues/skill-shape-migration/` as live scanner state." That is correct as scope, but my position pre-stages exact replacement prose for `skill-shape-contract.md:5`, `skill-shape-contract.md:131`, and `hooks/README.md:66`. The pre-staged prose reduces the risk of doc drift during execution and keeps the contract doc's tone consistent. **Adopt the pre-staged prose into the merged plan as a draft starting point** for the executor, with final wording finalized at execution time.

### 9. Refinement: fixture-path note prevents an obvious objection

The new `setupFixtureWithTracker` helper writes its tracker file at the path `issues/skill-shape-migration/README.md` *inside the temp directory*. Anyone reading the helper without context might object: "Doesn't this perpetuate the dependency?" My position notes explicitly that the path is internal-fixture-only and never leaks into the framework after Phase D removes live references. Codex does not address this. **The merged plan should keep the fixture-path note** so a future maintainer (or reviewer) understands that the temp-tree path is not framework state.

### 10. Net merged shape

The merged plan should be:

- **Behavior change**: Codex's exact `scanRepo` shape, with my `errors: [] as ScannerError[]` annotation pattern (Codex's framing: localize type assistance at the call site, do not change shared parser types).
- **Test changes**: my Phase B/C structure (split `setupFixture` into `setupFixture` + `setupFixtureWithTracker`; split `run` into `run` + `runWithTracker`; migrate T03/T04/T19–T25; rewrite or retire T18 in favor of T28; add T26/T27/T28; T-LIVE and T-LIVE-CLI land clean).
- **Doc changes**: my pre-staged replacement prose for `skill-shape-contract.md:5,131` and `hooks/README.md:66`; Codex's "Documentation overreach" risk name covering frozen anchors, no addendum-log creation, and scope-creep prevention.
- **Execution order**: my phased Phases A–E with per-phase verification gates as the primary recommendation; Codex's tiered "even smaller first patch" alternative noted as defensible for teams that want the blocker-removal commit fast.
- **Risks**: Codex's "Regression-channel loss" umbrella covers my individual test preservation items; Codex's "Implementation plan drift" risk-name carried as a procedural check (already mitigated for this issue); Codex's "Documentation overreach" replaces my finer-grained anchor and residue risks; my "Test fixture leakage" (medium), "T28 path determinism" (low), and "Selftest pipeline order" (very low) retained.
- **Verification**: my Phase E end-to-end checklist; both sides agree on the verification command set (`hooks:typecheck`, direct test file, `hooks:verify`, `skills:scan`, `framework:verify`, the grep).

No real fork remains. Both consultants pick the same scanner-contract correction with the same preservation constraints. The merged path is Codex's risk-naming and TypeScript-annotation discipline plus my phased execution structure, T18/T-LIVE specificity, and pre-staged doc prose.

## Addendum Log

- 2026-05-04: Initial independent implementation position written from synthesized `planning/plan.md` and live repo context. Codex's independent implementation position not yet read. Phased execution structure (A-E) introduced as the implementation-shape opinion; the design decision (call-site-only gating in `scanRepo`) is inherited from the planning synthesis without dispute.
- 2026-05-04: Rebuttal addendum written against Codex's independent implementation position. Adopted Codex's TypeScript-annotation principle, "Documentation overreach" risk name, and "Regression-channel loss" umbrella risk. Defended phased execution over flat-checklist on error-attribution grounds while acknowledging Codex's tiered "even smaller first patch" alternative as defensible. Recorded that Codex's "Implementation plan drift" risk is already mitigated for this issue (migration happened before either rebuttal). Kept T18 disposition, T-LIVE side-effect note, pre-staged doc prose, and the fixture-path internal-only clarification as Claude additions worth surviving synthesis.
