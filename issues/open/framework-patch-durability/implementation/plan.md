# Implementation Brief

Issue root: `issues/open/framework-patch-durability/`
Status: Synthesized — awaiting operator approval to make the issue execution-ready.

## Inherited Intent Snapshot

- Requested change: Authorize the documented `/.spec/learnings/patches/` lane in the `.spec/` allowlist and make the pre-update check detect committed local `.claude/` divergence against the upstream merge-base.
- Execution outcome sought: Patches writable through sanctioned tools; no clear verdict reachable while committed divergence exists; gated update requires acknowledgement before merging over committed at-risk divergence.
- Why this implementation matters now: A consumer holds committed local framework fixes exposed to silent reversion on the next overlapping upstream update.
- Constraints and exclusions: No weakening of `.claude/` upstream-preferred resolution; no blanket `.spec/` allowance; orchestrator-write caller-identity issue stays separate; no persisted acknowledgement tokens or cross-skill resume state.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved and issue advanced to `I-ready`.

## Implementation Scope

- `.claude/hooks/validation/validate-spec-path.ts` — one new `SpecPatternDef` in `buildRootControlPatterns`; nothing else in the guard changes.
- `.claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts` — new single-file analyzer: exported pure risk classifier plus Git adapter behind an `import.meta.main` CLI boundary.
- `.claude/skills/admin-pre-update-check/SKILL.md` — full rewrite: analyzer-backed process, four-verdict vocabulary, gate ownership, remedies, standalone semantics.
- `.claude/skills/admin-fetchmerge/SKILL.md` — `### 2. Fetch and Merge` gains the mandatory preflight and merges the captured object ID.
- `.claude/skills/admin-factory-update/SKILL.md` — `### 2` recast from advisory; `### 7` consolidated report extended.
- `.claude/skills/admin-pre-update-check/test/run-fixtures.ts` — new fixture harness (pure + temporary-repository layers).
- `.claude/hooks/tests/test-write-lane-reachability.ts` — lane assertions plus the doc-drift bindings.
- `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/docs/architecture.md` — reconciled rows and wording.
- `package.json` — `test:pre-update-risk-scan` and `skills:typecheck` scripts, both chained into `framework:verify`.

## Non-Goals

Inherited unchanged from `planning/plan.md` `## Non-Goals`: no orchestrator-write caller-identity work, no weakening of upstream-preferred resolution, no widening of the `.spec/` guard, no workspace-scoped patch lane, no guard-bypass instructions, no always-printing advisory downgrade, no app-local remediation, no stale-checkout narrowing, no patch-applicability lifecycle, no persisted acknowledgement tokens or resume protocols.

## Deliverables

1. Root-scoped `learnings/patches/[a-z0-9][a-z0-9-]*\.patch` allowlist entry with catalog visibility.
2. `run-risk-scan.ts`: deterministic analyzer, explicit SHAs in, typed provenance-separated verdict out, fail-closed exit semantics.
3. Rewritten `admin-pre-update-check` skill owning the halt/confirmation policy; `SAFE` retired everywhere.
4. Mandatory blocking preflight inside `admin-fetchmerge`'s transaction; merge of the exact analyzed `upstream_sha` object ID.
5. Recast `admin-factory-update` step 2 and extended consolidated report.
6. Reconciled docs and index rows; documented `.spec/user/` bootstrap.
7. Fixture suite wired into `framework:verify`; skills-tree typecheck wired into verification.

## Judge Synthesis

Both consultants converged from independent positions on the load-bearing shape: one root-scoped pattern and nothing else in the guard, the analyzer under `admin-pre-update-check/scripts/` with the schema-sync diagnostic conventions, the four-verdict vocabulary unchanged, the preflight after fetchmerge's ancestor short-circuit, factory step 2 recast without a duplicate invocation, `test-write-lane-reachability.ts` plus a new fixture suite as regression homes, and no persisted acknowledgement state. Claude's four independent findings — `git format-patch` filename casing, preflight placement, analyzer `HEAD` binding, and the untypechecked skills tree — were adopted by Codex's rebuttal. The forks resolved as follows; authorship was weighed as evidence-free on each.

- **Analyzer file shape (Codex adopted; Claude conceded).** One `run-risk-scan.ts` exporting the pure classifier behind an `import.meta.main` CLI. Both shapes are live host conventions (`run-delta-scan.ts` single-file with exported `classifyDelta`; schema-sync's split pair), and with one runtime consumer plus fixtures a second file creates a boundary without a second owner. The binding requirement survives the merge: the pure classifier is exported and fixture-drivable without a Git tree, and the error surface follows `run-version-check.ts` (`runGit`, `formatKnownError`), not `run-delta-scan.ts`'s bare `execFileSync`.
- **`NOT_DETERMINED` channel semantics (merged; Codex's fail-closed refinement adopted over Claude's exit-0 typed verdict).** Two evidence channels, one exit rule. Classifiable indeterminacy (no merge base, `local_sha != HEAD`) serializes the typed JSON result with `verdict: "NOT_DETERMINED"` and `indeterminate_reason` — the fourth verdict stays machine-readable, answering Claude's hollowing objection — but exits nonzero. Git command failures (missing ref, launch error, unparseable output, NUL-record corruption) emit the structured stderr diagnostic per the connector convention and exit nonzero. Exit 0 is reserved for determinate analysis (`VERIFIED_CLEAR` / `LOCAL_DIVERGENCE` / `AT_RISK`); no `NOT_DETERMINED` outcome is ever success-shaped, so a caller checking only the exit code can never mistake indeterminacy for permission. The policy skill treats any nonzero exit as `NOT_DETERMINED`.
- **`AT_RISK` provenance and confirmation scope (Codex adopted; Claude's scoping sharpening included).** The analyzer preserves source-specific at-risk sets (committed, staged, unstaged, untracked). The merge starts from the live checkout, so mutable at-risk overlap can prevent the merge from beginning — acknowledging it produces a confirmed-but-unmergeable transaction. The policy halts with remedies when any *mutable at-risk* set is non-empty (mutable changes that do not overlap upstream remain `LOCAL_DIVERGENCE` and pass unprompted), directs cleanup and a rerun, and offers the single aggregate acknowledgement only when the remaining at-risk divergence is committed-only. `confirmation_required` is true only in that committed-only `AT_RISK` state. The verdict vocabulary stays four-wide; this is gate-action evidence, not a fifth verdict.
- **SHA identity between analysis and merge (Codex's by-construction rule adopted; Claude's rerun rule retained as the halt-path fallback).** Fetchmerge does not refetch or re-resolve upstream between analysis and merge and executes `git merge "$upstream_sha"` — the analyzed and merged upstream objects are identical by construction, replacing the live symbolic `tamdomasource/main` target. The only revalidated value is the local checkout: re-resolve `HEAD` immediately before the merge command and halt on mismatch with `pre_merge_sha`, which composes with the analyzer's own scan-time `local_sha == HEAD` assertion. After any halt-and-cleanup path, a fresh preflight is required; a confirmation is never reused.
- **Prose-composition assertions (Claude's literal-anchor limit adopted; Codex's concern honored narrowly).** No prose-ordering or step-numbering fixtures. The doc-drift coverage in `test-write-lane-reachability.ts` anchors on literal stable strings only: the documented lane path in `admin-pre-update-check`'s prose materializes to a `decideSpecPath`-allowed path, and `admin-fetchmerge`'s `### 2` contains the literal `git merge "$upstream_sha"` command. Broader prose-shape verification belongs to the check phase.
- **Skills typecheck wiring (Claude's gap; synthesis resolves the open call).** No package script runs `tsconfig.skills.json`, so the new analyzer would ship untypechecked. Add `skills:typecheck: "tsc --noEmit -p tsconfig.skills.json"` following the `hooks:typecheck` / `ahrefs:typecheck` naming precedent and chain it into `framework:verify`. If the existing skills tree carries pre-existing type errors unrelated to this issue, scope the script to an explicit file list covering the new analyzer per the `test:migrate-deploy-workers:typecheck` precedent instead of fixing unrelated files; record the scoping in the rollout notes.
- **Skill arity (compatible positions merged).** The skill supports zero arguments (list working-tree `.claude/` changes, report `NOT_DETERMINED`, never `VERIFIED_CLEAR`) or an explicit upstream ref, resolving `HEAD` itself before invoking the analyzer; the analyzer CLI keeps exact two-SHA arity with a `UsageError` on any other arity.

## Ordered Execution Structure

Execute A → B → C → D. A and B are file-disjoint and may interleave; C depends on B's contract; D closes over all three.

### Workstream A — Allowlist lane

- [ ] A1. Append to `buildRootControlPatterns` in `.claude/hooks/validation/validate-spec-path.ts`, after the existing `learnings/(corrections|improvements)\.md` def:

  ```ts
  prefixedPattern(prefix, {
    pattern: /learnings\/patches\/[a-z0-9][a-z0-9-]*\.patch/, description: 'learnings patch archive file',
    displayPattern: '.spec/learnings/patches/[name].patch', scope: 'root', family: 'learnings', extractAgent: () => null
  })
  ```

  No other guard changes: `prefixedPattern` supplies anchoring, `renderLaneCatalog` auto-lists the lane for `learnings`-family rejections, `buildValidSpecPatterns` keeps root patterns reachable while a workspace is active.
- [ ] A2. Extend `test-write-lane-reachability.ts`: positive `.patch` probe (root scope, workspace active and inactive); negatives — nested path, `learnings/patches/foo.txt`, uppercase name, leading hyphen, workspace-scoped patches path; `corrections.md`/`improvements.md` regression-pinned; catalog guidance shows the new lane.
- [ ] A3. Run `bun run hooks:typecheck` and `bun .claude/hooks/tests/test-write-lane-reachability.ts`.

### Workstream B — Analyzer and policy skill

- [ ] B1. Implement `.claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts` as one file: exported pure classifier over injected path sets plus a Git adapter and CLI behind `import.meta.main`, following the `runGit` / `resolveCommit` (`rev-parse --verify <ref>^{commit}`) / `formatKnownError` conventions of `run-version-check.ts`. CLI arity exactly `<local_sha> <upstream_sha>` with `UsageError` otherwise.
- [ ] B2. Typed result contract:

  ```ts
  type RiskVerdict = 'VERIFIED_CLEAR' | 'LOCAL_DIVERGENCE' | 'AT_RISK' | 'NOT_DETERMINED';
  type RiskScanResult = {
    verdict: RiskVerdict;
    local_sha: string; upstream_sha: string; merge_base: string | null;
    committed_at_risk_paths: readonly string[];
    staged_at_risk_paths: readonly string[];
    unstaged_at_risk_paths: readonly string[];
    untracked_at_risk_paths: readonly string[];
    at_risk_paths: readonly string[];      // sorted union of the four sets above
    local_only_paths: readonly string[];   // sorted; local paths not changed upstream
    confirmation_required: boolean;        // true iff AT_RISK with all mutable at-risk sets empty
    indeterminate_reason: string | null;   // set iff NOT_DETERMINED
  };
  ```

- [ ] B3. Git mechanics: verify both refs as commits; assert `local_sha == git rev-parse HEAD` (mismatch → `NOT_DETERMINED`); resolve merge base; committed sets via `git diff --name-only -z --no-renames <base> <sha> -- .claude/` per side; staged via `--cached`, unstaged via bare diff, untracked via `git ls-files --others --exclude-standard -z -- .claude/`; NUL-split with trailing-empty drop.
- [ ] B4. Classification: empty local union → `VERIFIED_CLEAR`; non-empty local ∩ upstream → `AT_RISK`; non-empty local union with empty intersection → `LOCAL_DIVERGENCE`; no merge base or HEAD mismatch → typed `NOT_DETERMINED` with `indeterminate_reason`.
- [ ] B5. Exit semantics (fail-closed): exit 0 only for determinate verdicts; typed `NOT_DETERMINED` JSON on stdout with nonzero exit; Git command/launch/parse failures → structured stderr diagnostic (argv, status, stdout, stderr, launch_error, operation) with nonzero exit. Never synthesize empty path sets from a failure.
- [ ] B6. Rewrite `admin-pre-update-check/SKILL.md`: description and body retire `SAFE`; analyzer-invoking process; gate ownership — any nonzero analyzer exit or `NOT_DETERMINED` verdict → hard halt with the structured context; `AT_RISK` with mutable at-risk paths → halt with remedies and rerun after cleanup; committed-only `AT_RISK` → one aggregate BLOCKING confirmation (sorted path set + exact SHAs, halt on decline); `VERIFIED_CLEAR`/`LOCAL_DIVERGENCE` proceed unprompted with `LOCAL_DIVERGENCE`'s analyzed-SHA-only qualifier. Committed-divergence remedies show explicit lowercase-named exports — `git format-patch -1 <sha> --stdout > .spec/learnings/patches/<lowercase-name>.patch` or `git diff <base>..HEAD -- .claude/ > .spec/learnings/patches/<lowercase-name>.patch` — never bare `format-patch -o` into the lane; branch-preservation option included. Standalone semantics per the arity decision. Accurate `.spec/` gitignore wording preserved verbatim.

### Workstream C — Composition

- [ ] C1. Amend `admin-fetchmerge/SKILL.md` `### 2. Fetch and Merge`: after the ancestor short-circuit and before the merge, invoke `admin-pre-update-check "$pre_merge_sha" "$upstream_sha"`; proceed only when the policy returns cleared (`VERIFIED_CLEAR`, `LOCAL_DIVERGENCE`, or operator-confirmed committed-only `AT_RISK`); halt before any merge otherwise (no abort needed — no merge has started). Do not refetch or re-resolve upstream between analysis and merge; immediately before the merge command re-resolve `HEAD` and halt on mismatch with `pre_merge_sha`; change the merge command to `git merge "$upstream_sha" --allow-unrelated-histories -X theirs --no-commit --no-ff`. After any halt-and-cleanup, require a fresh preflight; never reuse a confirmation. Renumber subsequent steps.
- [ ] C2. Recast `admin-factory-update/SKILL.md` `### 2` from "(advisory)" to document the composed blocking preflight owned by the fetchmerge transaction (no second invocation; the existing stop-on-fetchmerge-halt contract covers the halt path); extend `### 7` consolidated report with the preflight verdict and, when `AT_RISK`, the confirmation outcome. Keep factory's own pre/post SHA capture and all downstream gates unchanged.
- [ ] C3. Preservation: `admin-pre-update-check` remains independently invocable; fetchmerge's conflict partition, protected-root connector transaction, and halt/abort behavior unchanged.

### Workstream D — Docs, bootstrap, fixtures, wiring

- [ ] D1. Reconcile `reference-index.md`: `admin-pre-update-check` row names the analyzer and verdict vocabulary; add rows for `run-risk-scan.ts` and the new test harness; adjust `admin-fetchmerge`/`admin-factory-update` rows where wording drifted. Update `validation.md` allowlist documentation and `architecture.md` learnings wording only where drifted; preserve the `.spec/` gitignore contract wording everywhere. Repo-wide `SAFE` sweep across the three skills, docs, and index rows.
- [ ] D2. Doc-drift bindings in `test-write-lane-reachability.ts` (literal anchors only): the lane path documented in `admin-pre-update-check` prose materializes to a `decideSpecPath`-allowed path; `admin-fetchmerge` `### 2` contains the literal `git merge "$upstream_sha"`. Plus one bootstrap-lane assertion (`.spec/user/framework-patch-bootstrap.patch` allowed via the existing `user/.+` root lane). No prose-ordering or step-number assertions; no parallel fixture in `docs:audit-drift`.
- [ ] D3. Document the bootstrap in the pre-update-check remedies: park as `/.spec/user/framework-patch-bootstrap.patch` pre-update, move into `/.spec/learnings/patches/<name>.patch` post-update; detection does not depend on the lane existing.
- [ ] D4. Fixture harness at `.claude/skills/admin-pre-update-check/test/run-fixtures.ts`, two layers per the fetchmerge precedent: pure-classifier cases (all four verdicts, boundary intersections, provenance-set separation, sort order, `confirmation_required` coupling to committed-only `AT_RISK`) and temporary-repository cases (committed/staged/unstaged/untracked overlap; rename and delete overlap under `--no-renames`; absent upstream ref; no merge base; HEAD mismatch; Git launch failure; many-revisions-stale history; near-current single file; uppercase patch filename rejected by the lane; mutable-overlap halt vs committed-only confirmation gate).
- [ ] D5. Wire `package.json`: `test:pre-update-risk-scan` running the fixture harness, chained into `framework:verify` beside `test:fetchmerge-root-artifacts`; `skills:typecheck` (`tsc --noEmit -p tsconfig.skills.json`) chained into `framework:verify`, with the explicit-file-list fallback per the `test:migrate-deploy-workers:typecheck` precedent if the existing skills tree has pre-existing type errors.

### Verification sweep

- [ ] V1. `bun run hooks:typecheck`; `bun run skills:typecheck` (or its scoped fallback).
- [ ] V2. `bun .claude/hooks/tests/test-write-lane-reachability.ts`; `bun run test:pre-update-risk-scan`; `bun run test:fetchmerge-root-artifacts`.
- [ ] V3. `bun run framework:verify` end to end.
- [ ] V4. Repo-wide grep confirms no `SAFE` verdict stragglers in the three skills, docs, or index.

## Regression Checklist

- [ ] `.claude/` upstream-preferred resolution unchanged; six protected root artifacts connector behavior unchanged.
- [ ] `.spec/` guard remains a single allowlist; no blanket allowance; no workspace patch lane; workspace-learnings block still hard-blocks.
- [ ] Updates with no local divergence proceed unprompted; direct `admin-fetchmerge` invocation halts safely on `AT_RISK`/`NOT_DETERMINED`.
- [ ] `corrections.md`/`improvements.md` lanes still writable; existing fetchmerge, factory-update, and schema-sync fixtures still green.
- [ ] `LOCAL_DIVERGENCE` always reported with its analyzed-SHA-only qualifier, never as a general safety promise.
- [ ] No persisted acknowledgement tokens or cross-skill resume state introduced.

## Review Addendum

### 2026-07-17 archive-family re-anchor

The `learnings-removal` predecessor leaf moved the durable archive contract to root `/.spec/patches/` and removed the former family from the template, validator catalog, ownership grant, skills, and docs. Execute this issue against that current authority:

- Treat Workstream A as already satisfied by the predecessor; do not recreate the former family or its lanes.
- Repoint every archive command, bootstrap move, fixture, acceptance criterion, and doc binding in Workstreams B-D from the retired nested path to `/.spec/patches/<lowercase-name>.patch`.
- Preserve this issue's remaining purpose unchanged: merge-risk analysis, fail-closed verdicts, exact analyzed-SHA composition, and update-gate wiring.

## Rollout Notes

- Bootstrap: a consumer adopting this change cannot park the enabling patch in the lane it creates; the documented path is `/.spec/user/framework-patch-bootstrap.patch` pre-update, moved into the patches lane post-update. Detection (Workstream B) works regardless of the lane existing.
- If `skills:typecheck` is scoped to an explicit file list because of pre-existing skills-tree type errors, record the scoping and the deferred files here during execution.
- First post-merge run of `framework:verify` on a consumer exercises the new gate wiring; expect no behavior change on clean checkouts.

## Done Means

An operator can park a framework patch in `/.spec/learnings/patches/` through sanctioned tools, and no upstream update — gated or direct — silently overwrites committed local `.claude/` work: the analyzer verifies against the exact object ID being merged, mutable at-risk state halts the transaction before it starts, and committed at-risk divergence merges only after one explicit aggregate acknowledgement.

## Grounding Anchors

- `.claude/hooks/validation/validate-spec-path.ts` - `buildRootControlPatterns`, `prefixedPattern`, `renderLaneCatalog`, `buildValidSpecPatterns`, `buildRuntimePatterns` `user/.+` lane.
- `.claude/skills/admin-pre-update-check/SKILL.md` - live `git status .claude/` predicate, `SAFE` template, remedies to be replaced.
- `.claude/skills/admin-fetchmerge/SKILL.md` - `### 2. Fetch and Merge`: SHA capture, ancestor short-circuit, symbolic merge target, paused transaction, halt/abort contract.
- `.claude/skills/admin-factory-update/SKILL.md` - `### 2` advisory grade, `### 3` composition contract, `### 7` consolidated report.
- `.claude/skills/admin-schema-sync/SKILL.md` - `confirmation_required` + aggregate BLOCKING confirmation precedent.
- `.claude/skills/admin-schema-sync/scripts/run-version-check.ts` - `runGit`, `resolveCommit`, `formatKnownError`, `UsageError`, `import.meta.main` connector conventions.
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` - single-file pure-export precedent (`classifyDelta` behind `import.meta.main`).
- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` - pure resolution core exported beside adapters; `GitCommandError`.
- `.claude/skills/admin-fetchmerge/test/run-fixtures.ts` - pure + temporary-repository fixture harness shape.
- `.claude/hooks/tests/test-write-lane-reachability.ts` - lane-assertion and doc-drift binding home.
- `package.json` - `hooks:typecheck` / `ahrefs:typecheck` naming precedent, `test:migrate-deploy-workers:typecheck` scoped-file-list precedent, `framework:verify` chain, sibling `test:*` wiring.
- `tsconfig.skills.json` / `tsconfig.hooks.json` - type-governance split for the new analyzer.
- `.claude/docs/reference-index.md` - rows for the three admin update skills and sibling script/test rows.

## Doc/Code Tensions

1. **Untypechecked skills tree (infrastructure gap, confirmed).** `tsconfig.skills.json` includes `.claude/skills/**/*.ts` but no `package.json` script executes it; the new analyzer would ship untypechecked without the `skills:typecheck` wiring in D5.
2. **Symbolic merge target vs captured SHA (confirmed).** `admin-fetchmerge` `### 2` captures `upstream_sha` in step 1 but step 3 merges `tamdomasource/main`; C1 closes this by merging the captured object ID.
3. **`SAFE` embedded in the skill description (confirmed).** `admin-pre-update-check`'s frontmatter description promises a `SAFE` verdict; the retirement sweep must include frontmatter, not only the body.
4. **`git format-patch` default names vs the locked lowercase grammar (confirmed).** Default output preserves subject-line case (e.g. `0001-Fix-the-bug.patch`), which the lane rejects; resolved in remedy prose (explicit lowercase-named exports), not by widening the regex.
5. Inherited from planning (still applicable): reference-index row for `admin-pre-update-check` describes "local `.claude/` changes" while the live predicate is uncommitted-only — D1 closes it; template ships `patches/` (blocked until A1) and `corrections.md` without `improvements.md` (adjacent, out of scope).

## Addendum Log

- 2026-07-17: Scaffold created at issue import; awaiting planning approval.
- 2026-07-17: Implementation synthesis — merged both independent positions and both rebuttal addendums into the execution brief: single-file analyzer with exported pure classifier (Codex), fail-closed nonzero `NOT_DETERMINED` with typed stdout evidence (merged), provenance-separated `AT_RISK` with committed-only confirmation (Codex + Claude's scoping), by-construction SHA identity with pre-merge `HEAD` re-check (Codex + Claude), literal-anchor doc bindings only (Claude), `skills:typecheck` wiring resolved (Claude's gap), lowercase patch-export remedies (Claude).
- 2026-07-17: Re-anchored the archive-dependent work to the predecessor leaf's root `/.spec/patches/` authority; the risk-analysis and update-gate scope is unchanged.
