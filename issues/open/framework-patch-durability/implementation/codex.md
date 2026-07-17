# Position

The approved planning direction is implementable without changing the framework's ownership model, but the implementation brief is still a scaffold and needs two mechanics made explicit before execution: the analyzer's machine contract, and the different gate behavior for committed versus working-tree overlap.

The narrow lane change belongs in `buildRootControlPatterns`; root and workspace patterns are assembled separately, and malformed `learnings` paths are hard-blocked because that family is framework-owned. The change therefore needs one root-scoped pattern, not a fallback relaxation or workspace equivalent. `.claude/hooks/validation/validate-spec-path.ts` (`buildRootControlPatterns`, `buildRootSpecPatterns`, `FRAMEWORK_OWNED_FAMILIES`)

The risk scan should keep the planning verdict vocabulary exactly as approved, while returning provenance-specific path sets. A commit SHA describes committed history; staged, unstaged, and untracked paths describe mutable state attached to the current checkout. Collapsing those sources too early would make an `AT_RISK` result insufficient to decide whether the merge can actually begin. The current merge starts from the live checkout with `git merge ... --no-commit --no-ff`, so local working-tree blockers must be resolved before that transaction, while a committed overlap can reach the planned aggregate acknowledgement gate. `.claude/skills/admin-fetchmerge/SKILL.md` (`### 2. Fetch and Merge`)

This distinction does not add a fifth verdict. `AT_RISK` remains the verdict whenever local and upstream path sets intersect. Its evidence also reports `committed_at_risk_paths`, `staged_at_risk_paths`, `unstaged_at_risk_paths`, and `untracked_at_risk_paths`. The policy skill halts with remedies when any mutable working-tree set is non-empty; when the at-risk set is committed-only, it asks exactly once for the approved aggregate acknowledgement. No merge occurs on the halt path, so the one-acknowledgement requirement for merging over committed risk remains intact.

The implementation should also replace the symbolic merge target with the analyzed object ID. The live fetchmerge skill captures `upstream_sha` but currently merges `tamdomasource/main`; changing that command to merge `"$upstream_sha"` is what turns the planning promise of "analyze and merge the same commit" into an executable invariant. `.claude/skills/admin-fetchmerge/SKILL.md` (`### 2. Fetch and Merge`)

# Recommended Direction

Implement in four ordered changes, with the analyzer and its fixtures completed before editing the three composing skills.

1. **Authorize the patch lane narrowly.** Add a `SpecPatternDef` beside the existing learnings pattern:
   - `pattern: /learnings\/patches\/[a-z0-9][a-z0-9-]*\.patch/`
   - `displayPattern: '.spec/learnings/patches/[name].patch'`
   - `scope: 'root'`
   - `family: 'learnings'`
   - no workspace pattern and no change to the unmatched-path policy. The live catalog is generated from these pattern definitions, so the same addition also makes near-miss guidance advertise the lane. `.claude/hooks/validation/validate-spec-path.ts` (`buildRootControlPatterns`, `renderLaneCatalog`)

2. **Create one deterministic analyzer module at `.claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts`.** Keep the pure classifier exported from the same file behind an `import.meta.main` CLI boundary, matching the repository's existing script-and-fixture shape. `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` (`classifyDelta`, `import.meta.main`); `.claude/skills/admin-schema-sync/scripts/run-version-check.ts` (`runVersionCheck`, `import.meta.main`)

   The CLI accepts exactly `<local_sha> <upstream_sha>`. It verifies both as commits, verifies `local_sha` is the current `HEAD` before incorporating index and worktree evidence, resolves their merge base, and captures NUL-delimited `.claude/` paths with rename detection disabled:
   - committed local: `git diff --name-only -z --no-renames <base> <local_sha> -- .claude/`
   - committed upstream: `git diff --name-only -z --no-renames <base> <upstream_sha> -- .claude/`
   - staged: `git diff --cached --name-only -z --no-renames -- .claude/`
   - unstaged: `git diff --name-only -z --no-renames -- .claude/`
   - untracked: `git ls-files --others --exclude-standard -z -- .claude/`

   Return a discriminated JSON result with resolved `local_sha`, `upstream_sha`, and `merge_base_sha`; sorted source-specific path sets; sorted `local_paths`, `upstream_paths`, `at_risk_paths`, and `local_only_paths`; exact `verdict`; and `confirmation_required`, which is true only for `AT_RISK`. `VERIFIED_CLEAR` means `local_paths` is empty. `LOCAL_DIVERGENCE` means local paths exist but the intersection is empty. `AT_RISK` means the intersection is non-empty. Ref, merge-base, Git execution, or NUL-record failures emit `NOT_DETERMINED` plus structured `argv`, status, stdout, stderr, and launch-error context to stderr and exit nonzero. This follows the schema gate's established specific-error and structured-diagnostic boundary rather than the delta scan's raw `execFileSync` failure. `.claude/skills/admin-schema-sync/scripts/run-version-check.ts` (`runGit`, `formatKnownError`)

3. **Make pre-update policy blocking inside fetchmerge.** Rewrite `admin-pre-update-check` to support zero arguments or exactly two SHAs. With two SHAs it runs the analyzer and applies the gate; with zero it lists current `.claude/` working-tree changes, reports `NOT_DETERMINED`, and never reports clear. Any other arity is a structured usage halt. Retire every `SAFE` and `ACTION REQUIRED` template and retain the accurate statement that `/.spec/` is gitignored. The live skill currently has only a working-tree predicate, `SAFE`, and uncommitted-only remedies, so all three surfaces must change together. `.claude/skills/admin-pre-update-check/SKILL.md` (`## What to Do`, `## Key Points`)

   In `admin-fetchmerge`, keep remote repair and SHA capture where they are. After the already-up-to-date short circuit, invoke `admin-pre-update-check "$pre_merge_sha" "$upstream_sha"`; proceed only on its successful return; immediately re-resolve `HEAD` and halt if it differs from the analyzed local SHA; then run `git merge "$upstream_sha" --allow-unrelated-histories -X theirs --no-commit --no-ff`. The protected-root connector already receives the two immutable SHAs, so its interface does not change. `.claude/skills/admin-fetchmerge/SKILL.md` (`### 1. Check/Repair Remotes`, `### 2. Fetch and Merge`)

   Recast factory update Step 2 as a description of the blocking preflight owned by the composed fetchmerge transaction, not a second invocation. Keep factory's own pre/post SHA capture because the delta scan and downstream schema/reconciliation gates consume that exact post-merge range. The live factory skill explicitly forbids reimplementing fetchmerge and stops when fetchmerge halts. `.claude/skills/admin-factory-update/SKILL.md` (`### 1. Capture the pre-merge ref (BLOCKING)`, `### 2. Pre-update check (advisory)`, `### 3. Fetch and merge (connector-owned transaction)`)

4. **Bind behavior with focused fixtures and docs.** Add `.claude/skills/admin-pre-update-check/test/run-fixtures.ts` and a `test:pre-update-risk-scan` package script, then include it in `framework:verify` beside the existing factory, schema, and fetchmerge suites. That is the repository's current registration pattern for admin update connectors. `package.json` (`scripts.test:factory-update-delta-scan`, `scripts.test:schema-version-gate`, `scripts.test:fetchmerge-root-artifacts`, `scripts.framework:verify`)

   Extend `.claude/hooks/tests/test-write-lane-reachability.ts` with positive, negative, root/workspace, catalog, bootstrap-lane, and documented-path binding assertions; the file already imports `decideSpecPath` and is executed by `hooks:selftest`, which flows through `hooks:verify` into `framework:verify`. `.claude/hooks/tests/test-write-lane-reachability.ts` (`decideSpecPath` import, `live repository has no unreachable declared write lanes`); `package.json` (`scripts.hooks:selftest`, `scripts.hooks:verify`, `scripts.framework:verify`)

   Finally update the three live skill descriptions/processes and the indexed rows for `admin-pre-update-check`, `admin-fetchmerge`, the new script, and its fixture. The current index still describes pre-update checking generically while the live skill is uncommitted-only, so the implementation must close that already-recorded drift rather than merely add a script row. `.claude/docs/reference-index.md` (skills rows for `admin-pre-update-check`, `admin-fetchmerge`, `admin-factory-update`, and `admin-schema-sync`); `.claude/skills/admin-pre-update-check/SKILL.md` (`description`, `## What to Do`)

# Risks

1. **Confirmed but unmergeable state.** If all local sources are flattened into one array, the policy may accept an acknowledgement and then have Git refuse to start because an overlapping staged, unstaged, or untracked path would be overwritten. Preserve source-specific evidence and halt mutable overlap before confirmation.
2. **Symbolic-ref drift.** Capturing `upstream_sha` but merging `tamdomasource/main` leaves a race between analysis and merge. Merge the captured object ID, and verify `HEAD` is still the analyzed local commit immediately before starting.
3. **False clear on adapter failure.** `NOT_DETERMINED` must be a nonzero structured result for missing refs, no merge base, malformed Git output, and launch/fatal failures. Never convert those failures to empty path sets.
4. **Rename blind spot.** Default rename detection can collapse a delete/add pair into one reported destination. `--no-renames` plus NUL-delimited parsing keeps both sides available to the intersection calculation.
5. **Fixture-only confidence in prose composition.** The analyzer can be thoroughly tested while the user-invocable skill still names the wrong command order or merge target. Add small contract assertions that the fetchmerge prose places the preflight after the ancestor short circuit and before `git merge "$upstream_sha"`, and that factory update does not invoke pre-update a second time.
6. **Scope creep in the guard.** Do not alter `FRAMEWORK_OWNED_FAMILIES`, unmatched consumer-path behavior, or workspace patterns. The protected-core behavior is broader than this lane and is already documented as a load-bearing validation boundary. `.claude/docs/validation.md` (`## Write-Lane Enforcement`); `.claude/hooks/validation/validate-spec-path.ts` (`protectedCoreViolation`)

# Simpler Alternative

The lowest-complexity acceptable implementation is one analyzer file with exported pure functions, one fixture runner, one new root pattern, and prose changes to the three existing admin skills. Do not add a persisted acknowledgement token, resume state, separate policy service, new verdict, or second fetch path. The existing schema-sync pattern already demonstrates that a deterministic script can return `confirmation_required` while its owning skill asks one aggregate blocking question. `.claude/skills/admin-schema-sync/SKILL.md` (`### 1. Verify schema evidence (BLOCKING)`, `### 2. Gate unbumped content changes (BLOCKING)`)

# Checklist

- [ ] Replace the implementation scaffold with the inherited four-workstream execution contract; preserve all planning exclusions and acceptance criteria.
- [ ] Add the root-only patch `SpecPatternDef` and focused reachability/catalog negatives.
- [ ] Implement the pure classifier and typed Git adapter in `run-risk-scan.ts`.
- [ ] Preserve committed, staged, unstaged, and untracked provenance through analyzer output.
- [ ] Emit structured nonzero `NOT_DETERMINED` failures; never synthesize clear evidence.
- [ ] Add temporary-repository fixtures for all four verdicts, every local source, rename/delete behavior, stale and near-current histories, invalid refs, no merge base, and Git failure.
- [ ] Add fixtures proving mutable overlap halts before merge and committed-only overlap reaches one aggregate confirmation.
- [ ] Update `admin-pre-update-check` zero/two-argument semantics and remove `SAFE` everywhere.
- [ ] Insert the mandatory preflight into fetchmerge and merge the captured `upstream_sha` object ID.
- [ ] Recast factory Step 2 without a duplicate pre-update invocation; add verdict and confirmation outcome to the consolidated report.
- [ ] Update architecture/validation/index wording and add the new script/fixture index rows.
- [ ] Register `test:pre-update-risk-scan` in `package.json` and `framework:verify`.
- [ ] Run the focused analyzer fixtures, lane reachability test, fetchmerge fixtures, hook typecheck/verify, and full `bun run framework:verify`.
- [ ] Confirm the final diff leaves `.claude/` upstream-preferred resolution and the protected-root connector unchanged.

## Rebuttal Addendum

Claude's position materially improves four parts of the execution contract, and those should be adopted: document a lowercase archive filename instead of assuming `git format-patch`'s default subject-derived name will satisfy the locked grammar; place the preflight after fetchmerge's already-up-to-date short circuit; bind mutable-state inspection to `local_sha === HEAD`; and run `tsc --noEmit -p tsconfig.skills.json` because the existing verification scripts do not typecheck the skills tree. The live fetchmerge ordering and current package scripts support those refinements. `.claude/skills/admin-fetchmerge/SKILL.md` (`### 2. Fetch and Merge`); `package.json` (`scripts.hooks:typecheck`, `scripts.framework:verify`); `tsconfig.skills.json` (`include`)

I disagree with Claude's claim that keeping the classifier and Git adapter in one `run-risk-scan.ts` would break a host-codebase convention. The repository has both shapes: schema-sync splits a reusable analyzer from its consumer CLI, while factory-update exports `classifyDelta` from the same guarded CLI module, and the much larger protected-root connector also exports its pure resolution core beside its adapters. This risk classifier has only one planned consumer plus fixtures, so a second `analyze-update-risk.ts` file creates a boundary without a second runtime owner. Keep the approved one-file shape, export the pure classifier, and let fixtures import it directly. `.claude/skills/admin-schema-sync/scripts/run-version-check.ts` (`runVersionCheck`, `import.meta.main`); `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` (`classifyDelta`, `import.meta.main`); `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (`resolveProtectedArtifacts`, `import.meta.main`)

I also would not adopt Claude's proposed exit-zero `NOT_DETERMINED` path for a missing ref or merge base. A missing ref is a Git command failure in the existing connector convention, and `run-version-check.ts` emits its structured diagnostic on stderr with a nonzero exit. A no-merge-base result is semantically distinguishable from a launch or fatal failure, but it still means the blocking preflight did not establish safety. Preserve that distinction in the evidence while making every `NOT_DETERMINED` CLI outcome nonzero: a normal typed result may still be serialized with `verdict: "NOT_DETERMINED"`, while Git/parse failures carry the full structured diagnostic. This keeps the fourth verdict machine-readable without creating a success-shaped process result that a caller could accidentally treat as permission to merge. `.claude/skills/admin-schema-sync/scripts/run-version-check.ts` (`runGit`, `formatKnownError`, `import.meta.main`); `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (`mergeBase`, `GitCommandError`)

The main unresolved defect in Claude's contract is `confirmation_required: true iff AT_RISK`. That flattens committed, staged, unstaged, and untracked evidence into one acknowledgeable condition. The live transaction starts with `git merge ... --no-commit --no-ff` in the current checkout, so overlapping mutable paths can prevent the merge from starting; acknowledging them does not make the checkout mergeable. The analyzer must preserve source-specific path sets and source-specific intersections. The policy then halts with remedies when staged, unstaged, or untracked at-risk paths exist, reruns after cleanup, and offers exactly one aggregate acknowledgement only when the remaining at-risk divergence is committed. The verdict remains `AT_RISK`; this is a gate-action refinement, not a fifth verdict. `.claude/skills/admin-fetchmerge/SKILL.md` (`### 2. Fetch and Merge`); `.claude/skills/admin-pre-update-check/SKILL.md` (`## What to Do`)

Finally, Claude and Codex agree that fetchmerge must merge the captured `upstream_sha`, not the mutable symbolic ref. The exact implementation should be narrower than "rerun if either SHA changes": do not refetch or re-resolve upstream between analysis and merge, re-resolve `HEAD` immediately before the command, halt if it differs from `pre_merge_sha`, and execute `git merge "$upstream_sha" ...`. That makes the analyzed and merged upstream object identical by construction and leaves only the local checkout as a value that needs revalidation. `.claude/skills/admin-fetchmerge/SKILL.md` (`### 2. Fetch and Merge`)

With those changes, the synthesis should adopt Claude's filename, ordering, `HEAD`, and typecheck refinements; retain Codex's single-file analyzer, nonzero fail-closed semantics, provenance-specific evidence, and committed-only acknowledgement rule.

## Addendum Log

- 2026-07-17: Scaffold created at issue import.
- 2026-07-17: Wrote Codex's independent implementation position from the synthesized planning decision and live update-workflow contracts; refined `AT_RISK` evidence by local source and required the merge command to consume the analyzed upstream object ID.
- 2026-07-17: Wrote implementation rebuttal round 1; adopted Claude's filename, ordering, HEAD-binding, and skills-typecheck refinements while retaining a single analyzer file, nonzero `NOT_DETERMINED`, and committed-only acknowledgement.
