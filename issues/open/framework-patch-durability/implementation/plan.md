# Implementation Brief

Issue root: `issues/open/framework-patch-durability/`
Status: Implemented — required review repairs applied; awaiting independent review.

## Inherited Intent Snapshot

- Requested change: Use the predecessor-owned root `/.spec/patches/` archive lane and make the pre-update check detect committed local `.claude/` divergence against the upstream merge-base.
- Execution outcome sought: Patches writable through sanctioned tools; no clear verdict reachable while committed divergence exists; gated update requires acknowledgement before merging over committed at-risk divergence.
- Why this implementation matters now: A consumer holds committed local framework fixes exposed to silent reversion on the next overlapping upstream update.
- Constraints and exclusions: No weakening of `.claude/` upstream-preferred resolution; no blanket `.spec/` allowance; orchestrator-write caller-identity issue stays separate; no persisted acknowledgement tokens or cross-skill resume state.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved and issue advanced to `I-ready`.

## Implementation Scope

- `.claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts` — new single-file analyzer: exported pure risk classifier plus Git adapter behind an `import.meta.main` CLI boundary.
- `.claude/skills/admin-pre-update-check/SKILL.md` — full rewrite: analyzer-backed process, four-verdict vocabulary, gate ownership, remedies, standalone semantics.
- `.claude/skills/admin-fetchmerge/SKILL.md` — `### 2. Fetch and Merge` gains the mandatory preflight and merges the captured object ID.
- `.claude/skills/admin-factory-update/SKILL.md` — `### 2` recast from advisory; `### 7` consolidated report extended.
- `.claude/skills/admin-pre-update-check/test/run-fixtures.ts` — new fixture harness (pure + temporary-repository layers).
- `.claude/hooks/tests/test-write-lane-reachability.ts` — archive-path and exact-SHA doc-drift bindings only; the predecessor owns archive-lane assertions.
- `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/docs/architecture.md` — reconciled rows and wording.
- `package.json` — `test:pre-update-risk-scan` and `skills:typecheck` scripts, both chained into `framework:verify`.

## Non-Goals

Inherited unchanged from `planning/plan.md` `## Non-Goals`: no orchestrator-write caller-identity work, no weakening of upstream-preferred resolution, no widening of the `.spec/` guard, no workspace-scoped patch lane, no guard-bypass instructions, no always-printing advisory downgrade, no app-local remediation, no stale-checkout narrowing, no patch-applicability lifecycle, no persisted acknowledgement tokens or resume protocols.

## Deliverables

1. All archive references target the predecessor-owned root `patches/[a-z0-9][a-z0-9._-]*\.patch` lane without recreating the retired learnings family.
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

### Workstream A — Archive lane dependency

- [x] A1. Superseded by the active review addendum: the `learnings-removal` predecessor owns the root `/.spec/patches/` lane and its guard catalog entry.
- [x] A2. Remove this issue's duplicate learnings-lane code and lane-specific fixtures; retain only doc bindings that point at the predecessor-owned root archive path.
- [x] A3. Run `bun run hooks:typecheck` and `bun .claude/hooks/tests/test-write-lane-reachability.ts` without changing the guard.

### Workstream B — Analyzer and policy skill

- [x] B1. Implement `.claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts` as one file: exported pure classifier over injected path sets plus a Git adapter and CLI behind `import.meta.main`, following the `runGit` / `resolveCommit` (`rev-parse --verify <ref>^{commit}`) / `formatKnownError` conventions of `run-version-check.ts`. CLI arity exactly `<local_sha> <upstream_sha>` with `UsageError` otherwise.
- [x] B2. Typed result contract:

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

- [x] B3. Git mechanics: verify both refs as commits; assert `local_sha == git rev-parse HEAD` (mismatch → `NOT_DETERMINED`); resolve merge base; committed sets via `git diff --name-only -z --no-renames <base> <sha> -- .claude/` per side; staged via `--cached`, unstaged via bare diff, untracked via `git ls-files --others --exclude-standard -z -- .claude/`; NUL-split with trailing-empty drop.
- [x] B4. Classification: empty local union → `VERIFIED_CLEAR`; non-empty local ∩ upstream → `AT_RISK`; non-empty local union with empty intersection → `LOCAL_DIVERGENCE`; no merge base or HEAD mismatch → typed `NOT_DETERMINED` with `indeterminate_reason`.
- [x] B5. Exit semantics (fail-closed): exit 0 only for determinate verdicts; typed `NOT_DETERMINED` JSON on stdout with nonzero exit; Git command/launch/parse failures → structured stderr diagnostic (argv, status, stdout, stderr, launch_error, operation) with nonzero exit. Never synthesize empty path sets from a failure.
- [x] B6. Rewrite `admin-pre-update-check/SKILL.md`: description and body retire `SAFE`; analyzer-invoking process; gate ownership — any nonzero analyzer exit or `NOT_DETERMINED` verdict → hard halt with the structured context; `AT_RISK` with mutable at-risk paths → halt with remedies and rerun after cleanup; committed-only `AT_RISK` → one aggregate BLOCKING confirmation (sorted path set + exact SHAs, halt on decline); `VERIFIED_CLEAR`/`LOCAL_DIVERGENCE` proceed unprompted with `LOCAL_DIVERGENCE`'s analyzed-SHA-only qualifier. Committed-divergence remedies show explicit lowercase-named exports — `git format-patch -1 <sha> --stdout > .spec/patches/<lowercase-name>.patch` or `git diff <base>..HEAD -- .claude/ > .spec/patches/<lowercase-name>.patch` — never bare `format-patch -o` into the lane; branch-preservation option included. Standalone semantics per the arity decision. Accurate `.spec/` gitignore wording is re-anchored to the root archive path.

### Workstream C — Composition

- [x] C1. Amend `admin-fetchmerge/SKILL.md` `### 2. Fetch and Merge`: after the ancestor short-circuit and before the merge, invoke `admin-pre-update-check "$pre_merge_sha" "$upstream_sha"`; proceed only when the policy returns cleared (`VERIFIED_CLEAR`, `LOCAL_DIVERGENCE`, or operator-confirmed committed-only `AT_RISK`); halt before any merge otherwise (no abort needed — no merge has started). Do not refetch or re-resolve upstream between analysis and merge; immediately before the merge command re-resolve `HEAD` and halt on mismatch with `pre_merge_sha`; change the merge command to `git merge "$upstream_sha" --allow-unrelated-histories -X theirs --no-commit --no-ff`. After any halt-and-cleanup, require a fresh preflight; never reuse a confirmation. Renumber subsequent steps.
- [x] C2. Recast `admin-factory-update/SKILL.md` `### 2` from "(advisory)" to document the composed blocking preflight owned by the fetchmerge transaction (no second invocation; the existing stop-on-fetchmerge-halt contract covers the halt path); extend `### 7` consolidated report with the preflight verdict and, when `AT_RISK`, the confirmation outcome. Keep factory's own pre/post SHA capture and all downstream gates unchanged.
- [x] C3. Preservation: `admin-pre-update-check` remains independently invocable; fetchmerge's conflict partition, protected-root connector transaction, and halt/abort behavior unchanged.

### Workstream D — Docs, bootstrap, fixtures, wiring

- [x] D1. Reconcile `reference-index.md`: `admin-pre-update-check` row names the analyzer and verdict vocabulary; add rows for `run-risk-scan.ts` and the new test harness; adjust `admin-fetchmerge`/`admin-factory-update` rows where wording drifted. Update `validation.md` allowlist documentation and `architecture.md` learnings wording only where drifted; preserve the `.spec/` gitignore contract wording everywhere. Repo-wide `SAFE` sweep across the three skills, docs, and index rows.
- [x] D2. Doc-drift bindings in `test-write-lane-reachability.ts` (literal anchors only): the lane path documented in `admin-pre-update-check` prose materializes to a `decideSpecPath`-allowed path; `admin-fetchmerge` `### 2` contains the literal `git merge "$upstream_sha"`. Plus one bootstrap-lane assertion (`.spec/user/framework-patch-bootstrap.patch` allowed via the existing `user/.+` root lane). No prose-ordering or step-number assertions; no parallel fixture in `docs:audit-drift`.
- [x] D3. Document the bootstrap in the pre-update-check remedies: park as `/.spec/user/framework-patch-bootstrap.patch` pre-update, move into `/.spec/patches/<name>.patch` post-update; detection does not depend on the lane existing.
- [x] D4. Fixture harness at `.claude/skills/admin-pre-update-check/test/run-fixtures.ts`, two layers per the fetchmerge precedent: pure-classifier cases (all four verdicts, boundary intersections, provenance-set separation, sort order, `confirmation_required` coupling to committed-only `AT_RISK`) and temporary-repository cases (committed/staged/unstaged/untracked overlap; rename and delete overlap under `--no-renames`; absent upstream ref; no merge base; HEAD mismatch; Git launch failure; many-revisions-stale history; near-current single file; mutable-overlap halt vs committed-only confirmation gate). Archive-lane grammar fixtures remain predecessor-owned.
- [x] D5. Wire `package.json`: `test:pre-update-risk-scan` running the fixture harness, chained into `framework:verify` beside `test:fetchmerge-root-artifacts`; `skills:typecheck` (`tsc --noEmit -p tsconfig.skills.json`) chained into `framework:verify`, with the explicit-file-list fallback per the `test:migrate-deploy-workers:typecheck` precedent if the existing skills tree has pre-existing type errors.

### Verification sweep

- [x] V1. `bun run hooks:typecheck`; `bun run skills:typecheck` (or its scoped fallback).
- [x] V2. `bun .claude/hooks/tests/test-write-lane-reachability.ts`; `bun run test:pre-update-risk-scan`; `bun run test:fetchmerge-root-artifacts`.
- [ ] V3. `bun run framework:verify` end to end.
- [x] V4. Repo-wide grep confirms no `SAFE` verdict stragglers in the three skills, docs, or index.

## Regression Checklist

- [x] `.claude/` upstream-preferred resolution unchanged; six protected root artifacts connector behavior unchanged.
- [x] `.spec/` guard is unchanged by this issue; no blanket allowance or workspace patch lane is introduced, and the root archive lane remains predecessor-owned.
- [x] Updates with no local divergence proceed unprompted; direct `admin-fetchmerge` invocation halts safely on `AT_RISK`/`NOT_DETERMINED`.
- [x] `corrections.md`/`improvements.md` lanes still writable; existing fetchmerge, factory-update, and schema-sync fixtures still green.
- [x] `LOCAL_DIVERGENCE` always reported with its analyzed-SHA-only qualifier, never as a general safety promise.
- [x] No persisted acknowledgement tokens or cross-skill resume state introduced.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-17
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: All B1–B6, C1–C3, D1–D5 contract items verified against the live worktree diff; focused verification re-run green (hooks typecheck, scoped skills typecheck, 31 write-lane assertions, 40 risk assertions, 119 fetchmerge assertions). The open V3 item is the pre-existing `write_to_invalid_spec_path_blocked` parity failure, independently reproduced in the primary checkout (which carries 7 parity failures vs. the worktree's 1) — not a regression of this diff.

#### Fix Checklist

No required-fix items. Residual risk: the full `framework:verify` chain cannot go green on this checkout until the pre-existing parity failure is repaired under its own issue; the new `skills:typecheck` and `test:pre-update-risk-scan` links in that chain were verified individually.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — `classifyRisk` (60 physical lines) and `runRiskScan` (58) exceed the 50-line advisory band (ESLint/Clean Code/Sandi Metz), independently recounted; smallest remedy is extracting determinate evidence assembly, at the cost of the single-file ownership boundary.
- AQ-MARKDOWN-02 — low — Agent Markdown contradiction — `.claude/docs/llm-context.md` still says "uncommitted changes" and `.claude/docs/commands.md` still calls the preflight advisory while the live contract is committed-plus-mutable and blocking; both are outside the plan's three documentation targets and durably recorded under `## Doc/Code Tensions`; smallest remedy is a separately authorized update to those two docs.
- AQ-COMPLEXITY-01 — low — Complexity — maximum manual McCabe count is 7 in `classifyRisk` (one `if`, two conditional expressions, three short-circuit operators, plus base), independently reproduced below the at-most-10 threshold; no remedy indicated.
- AQ-READABILITY-01 — low — Readability — Sonar cognitive complexity not measured (no compatible analyzer installed); threshold 15; smallest optional analyzer is `eslint-plugin-sonarjs` over the three changed TypeScript files.
- AQ-DRY-01 — low — DRY — numeric duplicate-line density not measured (no clone analyzer installed); manual review of the changed surface found no clone family meeting 100 tokens and 10 lines; smallest optional analyzer is `jscpd`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — rebased MI not measured (Halstead inputs not computed); smallest optional remedy is a TypeScript Halstead/MI analyzer over the two new files.
- AQ-SPEED-01 — low — Execution speed — the fixture harness asserts and met its declared 20,000 ms budget in this review's re-run; no unbounded nested-loop recomputation observed in the classifier.

### Review - Codex

- Last review date: 2026-07-17
- Checked by agent: Codex
- Checker LLM: GPT-5 (Codex)
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The analyzer, exact-SHA update composition, focused fixtures, package wiring, and index rows satisfy the implementation contract. Two issue-artifact/documentation drifts remain: the changed validation guide overstates the predecessor's filename grammar, and the implementation brief still identifies itself as awaiting execution approval.

#### Fix Checklist

- [x] Align the documented archive filename grammar with the predecessor-owned live validator contract.
  - [x] Replace the stricter `patches/[a-z0-9][a-z0-9-]*\.patch` claim in Deliverable 1 and `.claude/docs/validation.md` with the predecessor's actual flat root lane (`patches/[a-z0-9][a-z0-9._-]*\.patch`, or non-regex `[name].patch` wording that does not narrow it).
  - [x] Preserve the lowercase explicit export examples and do not edit or duplicate the predecessor-owned validator or archive-lane fixtures.
  - [x] Re-run `bun run docs:audit-drift` and `bun .claude/hooks/tests/test-write-lane-reachability.ts`.
- [x] Refresh the implementation brief's top-level `Status:` line so it describes implemented work under contract review instead of awaiting approval to become execution-ready.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — `classifyRisk` measured 60 physical lines and `runRiskScan` 58 versus the 50-line advisory band (line-delimiter count from `.claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts`; ESLint/Clean Code/Sandi Metz); extract determinate evidence assembly if promoted.
- AQ-MARKDOWN-01 — low — Agent Markdown contradiction — `.claude/docs/llm-context.md` still says "uncommitted changes" and `.claude/docs/commands.md` still calls the preflight advisory while the live skill contract is committed-plus-mutable and blocking; update those two separately scoped docs if promoted.
- AQ-READABILITY-01 — low — Readability — Sonar cognitive complexity was not measured because no compatible analyzer is installed; threshold 15 (SonarSource), and the smallest optional analyzer is `eslint-plugin-sonarjs` over the three changed TypeScript files.
- AQ-DRY-01 — low — DRY — duplicate-line density was not measured because no clone analyzer is installed; manual diff review found no clone family meeting 100 tokens and 10 lines, and the smallest optional analyzer is `jscpd` over the three changed TypeScript files.
- AQ-MAINTAINABILITY-01 — low — Maintainability — rebased MI was not measured because Halstead Volume inputs were not computed; red is 0–9, and the smallest optional remedy is a TypeScript Halstead/MI analyzer over the two new files.

Measured passing bands: maximum manual McCabe complexity 7, maximum nesting 2, maximum signature width 3, zero observed unused new exports/files, and the 40-assertion risk fixture completed in 5,365 ms against its 20,000 ms budget. Churn/elegance review found no new single-use abstraction, re-inlined constant, information-free comment, or unbounded nested-loop recomputation. CSS, HTML/accessibility, Python, and web-performance bands are not applicable to this diff.

### 2026-07-17 archive-family re-anchor

The `learnings-removal` predecessor leaf moved the durable archive contract to root `/.spec/patches/` and removed the former family from the template, validator catalog, ownership grant, skills, and docs. Execute this issue against that current authority:

- Treat Workstream A as already satisfied by the predecessor; do not recreate the former family or its lanes.
- Repoint every archive command, bootstrap move, fixture, acceptance criterion, and doc binding in Workstreams B-D from the retired nested path to `/.spec/patches/<lowercase-name>.patch`.
- Preserve this issue's remaining purpose unchanged: merge-risk analysis, fail-closed verdicts, exact analyzed-SHA composition, and update-gate wiring.

### 2026-07-17 second mandatory QA pass

- [x] `validate-spec-path.ts` has no content diff in this worktree; the predecessor remains the sole owner of the root archive-lane guard and catalog entry.
- [x] No retired nested archive reference remains in the implementation plan or current implementation surfaces. Remedies, bootstrap move, docs, and the literal doc binding use `/.spec/patches/<lowercase-name>.patch`.
- [x] This issue's archive grammar and negative lane fixtures are removed. The retained write-lane test covers only the root archive-path documentation binding, exact captured-SHA merge command, and existing bootstrap user lane.
- [x] The risk analyzer, fail-closed verdicts, exact-SHA fetchmerge composition, factory ownership, package wiring, and prior focused evidence remain valid without importing the predecessor worktree.
- [x] Requested scoped verification passed: hooks typecheck, scoped skills typecheck, write-lane reachability, 40 risk assertions, reference-index audit, skill-shape scan, and diff check.
- [x] The Quality Self-Check was refreshed for the three changed TypeScript files and the current 6,266 ms risk-fixture timing. No new advisory threshold or implementation defect was found.
- [ ] V3 remains open for the previously reproduced, unrelated parity failure; the second pass intentionally did not run the full framework suite.

### Quality Self-Check

Assessed inventory: TypeScript — `.claude/hooks/tests/test-write-lane-reachability.ts`, `.claude/skills/admin-pre-update-check/scripts/run-risk-scan.ts`, and `.claude/skills/admin-pre-update-check/test/run-fixtures.ts`; Agent Markdown — the three admin skill files, the three target docs, and this plan; JSON — `package.json`. The new dependency edges are the fixture-to-analyzer import, fetchmerge-to-pre-update policy composition, package-script verification wiring, hook-test doc bindings, and reference-index rows. TypeScript uses Tier 1; Agent Markdown uses its Tier-2 band; JSON has no additional Tier-2 band. HTML, CSS, Python, accessibility, and web-performance dimensions are not applicable to this diff because it adds no such surfaces.

Measurement used `rg -n` function/export/reference inventories, `Get-Content` physical line and heading counts, `git diff` review, manual McCabe decision-point and nesting counts, the scoped TypeScript compiler command, and `Measure-Command { bun run test:pre-update-risk-scan }`. The review-repair refresh additionally used exact grammar searches and `git diff --check`; it changed only Agent Markdown surfaces and created no new code, dependency edge, or clone relationship. Diff-bounded review excludes unchanged pre-existing debt.

- AQ-COMPLEXITY-01 — low — Complexity — changed TypeScript functions measured manually at a maximum cyclomatic complexity of 7 in `classifyRisk` (one `if`, two conditional expressions, and three short-circuit operators, plus the base path), below the at-most-10 McCabe/NIST threshold; no remedy indicated.
- AQ-READABILITY-01 — low — Readability — Sonar cognitive complexity was not measured because no compatible analyzer is installed; the threshold is 15 (SonarSource), and the smallest optional analyzer is `eslint-plugin-sonarjs` over the three changed TypeScript files.
- AQ-NESTING-01 — low — Nesting — manual lexical control-flow review found maximum depth 2 versus the at-most-4 ESLint/Linux-kernel band; no remedy indicated.
- AQ-FUNCTION-SIZE-01 — low — Function size — `classifyRisk` is 60 physical lines and `runRiskScan` is 58 versus the 50-line advisory band (ESLint/Clean Code/Sandi Metz); the smallest remedy, if promoted, is to extract determinate evidence assembly without splitting the one-file analyzer ownership boundary.
- AQ-SIGNATURE-01 — low — Signature width — `rg` plus declaration review found a maximum of 3 declared parameters versus the at-most-3 band (ESLint/Clean Code); no remedy indicated.
- AQ-DRY-01 — low — DRY — numeric duplicate-line density was not measured because no clone analyzer is installed; manual changed-surface review found no clone family meeting 100 tokens and 10 lines after consolidating repeated repository setup into `createOverlappingUpstream`, and the smallest optional analyzer is `jscpd` over the three changed TypeScript files.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume inputs were not computed; the threshold bands are green 20–100, yellow 10–19, red 0–9, and the smallest optional remedy is a TypeScript Halstead/MI analyzer over the two new files.
- AQ-DEAD-CODE-01 — low — Dead code — `rg` reference inventory found zero unused new files or unintended exports: classifier/adapter exports are fixture consumers or the documented analyzer contract, and each new file is referenced by the skill, index, or package scripts; threshold zero unused exports (Knip/ts-prune convention) is met.
- AQ-CHURN-01 — low — Churn and clones — diff review found no copied production block, re-inlined constant, information-free comment, or unjustified single-call abstraction; the one new shared fixture helper has four consumers, meeting the zero-red-flag qualitative band (GitClear/Nagappan and Ball).
- AQ-ELEGANCE-01 — low — Elegance — the change passes its focused tests, keeps the classifier pure, leaves the predecessor-owned guard untouched, reuses the Git diagnostic conventions, and introduces no parallel policy owner; Beck/Ousterhout qualitative review found no red flag beyond the separately reported advisory function sizes.
- AQ-SPEED-01 — low — Execution speed — the 40-assertion fixture harness measured 6,266 ms against its declared 20,000 ms budget, and the classifier uses set membership plus bounded sorting with no unbounded nested-loop recomputation; the declared budget is met (host timing-gate precedent).
- AQ-MARKDOWN-01 — low — Agent Markdown — changed skills are 96, 63, and 153 lines (all below 500), every assessed Markdown file retains one H1 with no skipped heading level introduced, and machine-parsed paths/verdicts remain literal; the larger pre-existing docs/index are unchanged in structure, so their table-of-contents posture is not applicable to this diff.
- AQ-MARKDOWN-02 — low — Agent Markdown contradiction — qualitative cross-file review confirms `.claude/docs/llm-context.md` still says “uncommitted changes” and `.claude/docs/commands.md` still calls the preflight advisory, while the new live contract is committed-plus-mutable and blocking; zero contradictions is preferred by the Agent Markdown band, and the smallest remedy is a separately authorized update to those two non-target docs. The divergence is durably recorded under `## Doc/Code Tensions`.

## Rollout Notes

- Bootstrap: a consumer adopting this change cannot park the enabling patch in the lane it creates; the documented path is `/.spec/user/framework-patch-bootstrap.patch` pre-update, moved into the patches lane post-update. Detection (Workstream B) works regardless of the lane existing.
- `skills:typecheck` uses the planned explicit-file fallback for `run-risk-scan.ts` and its fixture harness. The full `tsconfig.skills.json` pass exposed pre-existing errors across unrelated skill tests, templates, shared libraries, deployment connectors, and integrations; those deferred surfaces were not changed by this issue.
- First post-merge run of `framework:verify` on a consumer exercises the new gate wiring; expect no behavior change on clean checkouts.

## Done Means

An operator can park a framework patch in the predecessor-owned `/.spec/patches/` lane through sanctioned tools, and no upstream update — gated or direct — silently overwrites committed local `.claude/` work: the analyzer verifies against the exact object ID being merged, mutable at-risk state halts the transaction before it starts, and committed at-risk divergence merges only after one explicit aggregate acknowledgement.

## Grounding Anchors

- `.claude/hooks/validation/validate-spec-path.ts` - predecessor-owned archive lane and `buildRuntimePatterns` `user/.+` bootstrap lane; no guard edit belongs to this issue.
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

1. **Untypechecked skills tree (infrastructure gap, resolved with planned fallback).** `tsconfig.skills.json` includes `.claude/skills/**/*.ts`, but its first execution exposed many pre-existing errors outside this issue. `skills:typecheck` therefore uses the D5 explicit-file fallback and covers `run-risk-scan.ts` plus its fixture harness without changing unrelated code.
2. **Symbolic merge target vs captured SHA (confirmed).** `admin-fetchmerge` `### 2` captures `upstream_sha` in step 1 but step 3 merges `tamdomasource/main`; C1 closes this by merging the captured object ID.
3. **`SAFE` embedded in the skill description (confirmed).** `admin-pre-update-check`'s frontmatter description promises a `SAFE` verdict; the retirement sweep must include frontmatter, not only the body.
4. **`git format-patch` default names vs the locked lowercase grammar (confirmed).** Default output preserves subject-line case (e.g. `0001-Fix-the-bug.patch`), which the predecessor-owned root lane rejects; resolved in remedy prose (explicit lowercase-named exports), not by widening the regex.
5. **Archive-family authority (re-anchored).** The canonical issue artifact supersedes the synthesized learnings-family lane with predecessor-owned root `/.spec/patches/`. This issue leaves the guard untouched and points only its remedies, bootstrap move, docs, and bindings at that root path.
6. **Configured quick-reference wording (recorded, not expanded).** `.claude/docs/llm-context.md` still summarizes `admin-pre-update-check` as checking uncommitted changes, while the implemented contract uses committed and mutable local `.claude/` divergence. The precise term is recorded in the skill and reference index; the quick-reference inventory is outside the implementation plan's three documentation targets.
7. **Commands overview advisory wording (recorded, not expanded).** `.claude/docs/commands.md` still calls factory step 2 advisory. The live factory and fetchmerge skills are authoritative for the new blocking composition; editing that non-target document would broaden the synthesized file scope.
8. **First QA pass superseded for archive references.** Its analyzer, composition, package, and quality findings remain valid, but archive-path conclusions require the second pass after re-anchoring.
9. **Second QA re-anchor confirmation.** The current worktree intentionally does not contain the predecessor's lane implementation: this issue has no validator content diff, no retired nested archive references, and no archive-grammar fixture ownership. Its root-path prose and bindings comply with the explicit addendum without importing another worktree.
10. **Archive filename grammar (resolved).** Deliverable 1 and `.claude/docs/validation.md` now match the predecessor-owned live `buildRootControlPatterns` entry, `patches/[a-z0-9][a-z0-9._-]*\.patch`, while preserving `.spec/patches/[name].patch` as the display form and leaving the predecessor's validator and fixtures untouched.
11. **Reference-index spot-check (confirmed; partial coverage).** The `## Skills` rows for `admin-pre-update-check`, `run-risk-scan.ts`, its fixture harness, `admin-fetchmerge`, and `admin-factory-update` match the live worktree skills, analyzer, tests, and package wiring. Unrelated index sections were omitted because this issue changes no surfaces they catalog.

## Addendum Log

- 2026-07-17: Scaffold created at issue import; awaiting planning approval.
- 2026-07-17: Implementation synthesis — merged both independent positions and both rebuttal addendums into the execution brief: single-file analyzer with exported pure classifier (Codex), fail-closed nonzero `NOT_DETERMINED` with typed stdout evidence (merged), provenance-separated `AT_RISK` with committed-only confirmation (Codex + Claude's scoping), by-construction SHA identity with pre-merge `HEAD` re-check (Codex + Claude), literal-anchor doc bindings only (Claude), `skills:typecheck` wiring resolved (Claude's gap), lowercase patch-export remedies (Claude).
- 2026-07-17: Implementation pass — completed the scoped change, focused verification, explicit skills-typecheck fallback, and diff-bounded Quality Self-Check; full `framework:verify` reached the pre-existing `write_to_invalid_spec_path_blocked` parity failure also reproduced in the primary checkout.
- 2026-07-17: Mandatory QA review — verified the current diff and Quality Self-Check evidence, corrected standalone zero-argument wording, checked completed workstream and regression items, and retained V3 open for the reproduced pre-existing parity failure.
- 2026-07-17: Re-anchored the implementation to the canonical root `/.spec/patches/` authority, removed the duplicate learnings-lane guard/test work, and queued a second QA pass.
- 2026-07-17: Second mandatory QA review — confirmed the predecessor-owned root archive re-anchor, passed the seven scoped checks, refreshed quality inventory and timing, and found no remaining implementation defect.
- 2026-07-17: Contract review — Claude (Claude Fable 5): no blocking findings; merge-ready, awaiting operator approval; 7 advisory items (all low, 3 `not measured` disclosures); pre-existing parity failure behind open V3 reproduced on the primary checkout.
- 2026-07-17: Contract review — Codex (GPT-5 (Codex)): 2 required documentation/artifact fixes; not yet merge-ready; 5 advisory items (all low, 3 `not measured` disclosures); focused checks green and the full suite stopped only at the independently reproduced parity baseline failure.
- 2026-07-17: Review repair pass — aligned the archive grammar prose with the predecessor-owned validator contract and refreshed the implementation status; focused verification and mandatory QA follow.
- 2026-07-17: Mandatory repair QA review — verified both required fixes, exact archive grammar and ownership boundaries, focused regression checks, and proportional Quality Self-Check evidence; no new defect found.
