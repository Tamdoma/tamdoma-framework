# Implementation Plan

Status: Implemented — independently reviewed, merge-ready awaiting operator approval.

## Inherited Intent Snapshot

- Requested change: Fix series-leaf handling in the stamped merge helper (own-vs-foreign artifact classification) and sweep classifier (deliverable proof), per the planning decision.
- Execution outcome sought: Series-leaf merges reconcile own artifacts automatically; terminal series containers classify retirable; self-tests lock the series layout in.
- Why this implementation matters now: Every series-using install currently requires manual operator overrides to merge and can never retire a series container.
- Constraints and exclusions: Documented conflict-resolution semantics unchanged; no retroactive plan-format requirement; worktree-directory cleanup out of scope; propagation covers both `.claude` and `.codex` global skill mirrors (operator lock).
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning synthesis approved and implementation synthesis approved (`I-ready`).

## Implementation Scope

- All feature edits happen in the `.claude` init-issues payload origin (`C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/`); the repo and the `.codex` mirror receive code only through `sync-payload.ts` (Decision 5).
- Four functional surfaces: `lifecycle.ts` (new ownership resolver + predicate), `merge-branch.ts` (delta classification, conflict scoping, restoration), `prune-worktree.ts` (dirt boundary), `classify-merged-issue-roots.ts` (deliverable proof, lineage reconciliation).
- One preservation-only surface: `auto-commit-if-dirty.ts` (`execGit`→`execGitText` rename carried from the repo into the origin, no functional change).
- Three propagation targets: `.claude` payload origin, `.codex` payload mirror, this repo's `issues/.scripts/`.

## Non-Goals

- No change to documented conflict-resolution semantics (own→control-root, foreign→hard-stop, shared registries→union by row key).
- No new required plan format for existing issues.
- No init-issues skill-prose edits: the maintainer notes already document updating initialized repos via `--into`; rollout posture is recorded in this plan's `## Rollout Notes`, not in skill prose.
- No runtime guards duplicating upstream invariants: no terminality field on `IssueRootSignals` (collection-time `D-merge` filtering is the boundary), no missing-shared-file pre-check in restoration (native Git pathspec failure propagates and names the path).
- No durable backup artifact: the pre-reconciliation origin snapshot lives in session scratch and is deleted after the propagation gate passes.
- No `resolveSlug` refactor: the ownership resolver composes `resolveSlug` directly; the existing resolver body, candidate logic, and error strings stay byte-identical.

## Deliverables

- Exported `IssueArtifactOwnership` discriminated union and `resolveIssueArtifactOwnership(execRoot, slug)` in payload `lifecycle.ts`, composed from `resolveSlug` + `resolveSeriesLeafArtifact`; standalone variant carries `slug`, `artifactRoot`, and an empty `sharedArtifactPaths` tuple; series-leaf variant carries `slug`, `series`, `seriesRoot`, the nested `artifactRoot`, and exactly `[<seriesRoot>/state.yaml, <seriesRoot>/SERIES.md]`.
- Exported pure `isOwnedIssueArtifactPath(ownership, repoPath)`: separator-normalized once; true only for equality with `artifactRoot`, descendants under `artifactRoot + '/'`, or exact equality with a shared path. The only path-classification rule merge and prune use.
- Migrated `merge-branch.ts`: ownership resolved once in `runMerge`; `branchIssueArtifactDeltas`, the conflict-scope check, and `restoreOwnIssueRoot` consume the ownership value through the predicate; restoration loops the existing rm-cached/rmSync/checkout sequence over `[artifactRoot, ...sharedArtifactPaths]` from `preMergeHead`.
- Migrated `prune-worktree.ts`: `ownedBoundary` replaced by the same resolution and predicate; sibling-leaf dirt blocks removal and names offending paths (decided behavior change); leaf-local and exact shared-file dirt remain force-removable; `porcelainPaths` untouched.
- Reconciled classifier on the payload textual base: discriminated `DeliverableProof` — `declared-present` (declared paths), `declared-absent` (declared paths + missing paths), `undeclared` with a stable reason discriminant (`missing-plan` | `missing-heading` | `no-parseable-paths`) — produced at the `resolveIssuePlanPath`/`parseDeliverablePaths` boundary; Decision 4 verdict order; per-leaf collection via `seriesLeafArtifactsByPhase(..., 'D-merge')` retained; `residualLeafFolderPresent` and its signal labels removed; repo-side container eligibility retained.
- Stable signals: `deliverables-in-head`/`deliverables-not-in-head` preserved for declared states; `deliverables-undeclared` added; `residual-leaf-folder-present` removed. Consumer search result (recorded from the rebuttal round, re-verified at Step 3): these literals appear only in the three classifier copies, so no downstream adapter migrates.
- Self-tests: Workstream A ownership tests in `lifecycle.ts`; Workstream B fixtures in merge and prune; Workstream C fixtures in the classifier; one end-to-end temp-repo fixture covering merge → prune → leaf merged → container retirable.

## Risks

1. **Destructive sync before reconciliation (highest).** `copyPayload` unconditionally overwrites every target, including the `.codex` mirror that currently serves as the origin's only byte-identical twin. Mitigations: `sync-payload.ts` must not run before Step 4; the eight-file hash table is re-recorded at Step 0; an ephemeral session-scratch copy of the eight origin files is taken before any origin edit (the origin has no git history, and the `.codex` twin is itself a write target of the early-sync accident).
2. **Signal-label consumers.** Labels change (`deliverables-undeclared` added, `residual-leaf-folder-present` removed). The rebuttal-round literal search found consumers only in the three classifier copies; Step 3 re-runs the exact-literal grep before label freeze as a cheap regression check.
3. **Classifier lineage reconciliation.** The reconciled file merges payload per-leaf collection with repo container eligibility; a mis-merge could silently drop either. Mitigation: Step 0 produces the reconciled base with self-tests green before any feature edit, separating lineage review from feature review.
4. **Prune behavior change visibility.** Sibling-leaf dirt now blocks pruning where it was previously discarded. This is the decided Expected Behavior 3; the error must name the offending paths exactly as the existing standalone foreign-dirt error does.
5. **Environment drift across the three test locations.** Origin/`.codex` self-test runs execute outside the repo; `sync-payload.ts` already runs origin-first self-tests as a proven mode, so any failure there is a real regression, not noise.

## Ordered Execution Structure

**Step 0 — Reconciliation gate (no feature code).**
- Copy the eight origin `PAYLOAD_FILES` to session scratch (ephemeral; deleted after Step 4 passes).
- Re-record the eight-file hash table: `.claude` vs `.codex` (must be identical) and `.claude` vs repo (five expected divergences: `lifecycle.ts`, `merge-branch.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts`, `auto-commit-if-dirty.ts`).
- Reconcile into the origin: repo-verbatim `lifecycle.ts`, `merge-branch.ts`, `prune-worktree.ts`; preservation-only `execGit`→`execGitText` rename into origin `auto-commit-if-dirty.ts`; classifier reconciled on the payload shape (per-leaf `D-merge` collection kept) folding in repo-side deltas including `isSeriesContainerRetirementEligible`-based container eligibility — boolean proof and residual blocker still present at this step (they change in Step 3).
- Gate: every existing origin self-test passes at the origin path before any feature edit. Do not run `sync-payload.ts`.

**Step 1 — Ownership resolver and predicate (origin `lifecycle.ts`).**
- Implement `resolveIssueArtifactOwnership` by calling `resolveSlug` directly (inheriting marker normalization and zero/ambiguous hard-fails; `resolveSlug` body unchanged), then composing `resolveSeriesLeafArtifact` for the series-leaf `artifactRoot`.
- Implement `isOwnedIssueArtifactPath` as the pure predicate over the uniform shape (`[artifactRoot, ...sharedArtifactPaths]` needs no kind discrimination downstream).
- Workstream A self-tests: standalone ownership, leaf-subtree ownership, exact `state.yaml`/`SERIES.md` ownership, sibling rejection, prefix-collision rejection (`leaf` vs `leaf-extra`), marker-form input, duplicate-leaf ambiguity failure, malformed-SERIES.md named hard error.

**Step 2 — Merge and prune consumption (origin).**
- `runMerge` resolves ownership once; `branchIssueArtifactDeltas`, the conflict-scope check, and `restoreOwnIssueRoot` take the ownership value; all classification through the predicate; restoration loops over `[artifactRoot, ...sharedArtifactPaths]` from `preMergeHead` with no missing-file pre-check.
- `removeManagedWorktree` replaces `ownedBoundary` with the same resolution and predicate; tightened sibling-dirt blocking falls out of the narrower owned set; error messages keep exact foreign paths.
- Workstream B fixtures: series-leaf own-delta reconcile including both shared files; foreign hard-stops for sibling leaf, another standalone issue, parent seed, and prefix-collision path; own-only and mixed conflict fixtures preserve existing abort behavior; prune leaf-local/shared-file dirt removable and sibling-leaf dirt blocking; every existing standalone fixture byte-unchanged.

**Step 3 — Classifier proof and reconciliation (origin).**
- Introduce the `DeliverableProof` union at the parse boundary; no downstream reconstruction from empty arrays; `classifyIssueRoot` stays pure over branch/worktree evidence plus the proof — no terminality field (collection-time `D-merge` filtering is the invariant boundary; self-tests construct only valid terminal-leaf inputs).
- Decision 4 verdict order: live ahead worktree → pending; present non-ancestor branch → unknown; declared-absent → pending naming missing paths; declared-present → merged; undeclared + branch ancestor-or-gone + no live worktree → merged with weak evidence visible.
- Remove `residualLeafFolderPresent` from container inputs, verdict logic, and signal labels.
- Re-run the exact-literal consumer grep (repo `.claude/`, repo `issues/.scripts/`, both global init-issues trees) before freezing labels.
- Workstream C fixtures: missing plan, missing heading, prose-only heading, all declared present, one declared missing, ancestor branch, gone branch, non-ancestor branch, live ahead worktree, fully terminal container with physical leaf folders present; regression assertion that `deliverables-undeclared` never surfaces as `deliverables-not-in-head`.

**Step 4 — Propagation gate.**
- `bun C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework` (runs configured self-tests origin-first, syncs `.codex` automatically, asserts byte identity).
- Explicitly run `merge-branch.ts --self-test` and `prune-worktree.ts --self-test` in all three locations (absent from `SELF_TEST_FILES`); byte-compare all eight files across the three copies; `bun run hooks:typecheck` in the repo.
- Delete the Step 0 scratch snapshot after the gate passes.

**Step 5 — End-to-end fixture and closing review.**
- Temp-repo fixture (existing `createFixtureRepo` pattern): materialized series, leaf worktree with own snapshot deltas, merge without override, prune, branch delete, leaf classifies merged, terminal container classifies retirable with leaf folders physically present.
- Final scope review of the whole diff: no skill-prose changes, no worktree-directory cleanup, no fallback resolver, no new plan-format requirement, no functional auto-commit change, error strings for pre-existing failure modes byte-identical.

## Review Addendum

### Independent QA reviewer pass — 2026-07-16

- [x] Contract scope matches the four functional script surfaces plus the preservation-only payload rename; no implementation-code overreach or missed target file found.
- [x] Ownership classification rejects sibling, standalone, seed, and prefix-collision paths while accepting only the leaf artifact root and exact shared `state.yaml`/`SERIES.md` paths.
- [x] Merge restoration, mixed-conflict abort, prune sibling-dirt refusal, undeclared proof, and physical-leaf-folder container retirement are exercised by passing fixtures.
- [x] Repo lifecycle, merge, prune, and classifier self-tests plus `bun run hooks:typecheck` pass in the reviewer replay; eight-file SHA-256 identity across `.claude`, `.codex`, and the worktree independently reconfirmed.
- [x] Signal-literal search reconfirmed that only the three classifier copies contain the changed labels and that `residual-leaf-folder-present` has zero occurrences.
- [x] Quality Self-Check inventory and threshold evidence reviewed; complexity and function-size exceedances reproduced, unsupported below-threshold wording corrected, and signature-width preservation documented as advisory.

QA verdict: pass — ready for independent `check-issue`; no blocking findings or unresolved implementation items.

### Review - Claude

- Last review date: 2026-07-16
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review replayed every verification claim from live surfaces — four self-tests green in worktree, `.claude` origin, and `.codex` mirror; typecheck clean; eight-file SHA-256 identity reconfirmed; signal-literal grep reconfirmed (classifier copies only, zero `residual-leaf-folder-present`); diff matches the plan's deliverables with no overscope. No blocking findings.

#### Fix Checklist

No required-fix items from this review pass.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `runMerge` independently reproduced at 14 (baseline 1, eight `if`, two conditional expressions, three short-circuit `||`) versus the advisory threshold of 10 (McCabe/NIST), within the 11–15 justification band; the implementer's lifecycle/classifier `runSelfTest` counts (27 and 11) are contract-required fixture sequences. Smallest remedy if promoted: extract the own-delta merge lane.
- AQ-FUNCTION-SIZE-01 — low — Function size — `runMerge` is 53 physical lines (`merge-branch.ts:82-134`) and the self-test bodies exceed the 50-line advisory threshold as fixture sequences; smallest remedy if promoted is fixture-case extraction.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured; no Sonar-compatible analyzer is configured in the repo, and the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured; Halstead Volume inputs were not computed and no installed analyzer provides them.
- AQ-SPEED-01 — low — Execution speed — no declared timing budget; the four-suite self-test replay completed without noticeable stalls and the diff introduces no unbounded nested-loop recomputation in production paths.

## Regression Checklist

- [x] Existing standalone merge fixtures (clean, own-delta, blocked, conflict) pass byte-unchanged.
- [x] Existing prune fixtures (segment-aware boundary, owned-dirt force-remove, foreign-dirt refusal) pass with only the boundary argument reshaped.
- [x] Existing lifecycle self-tests (including all `resolveSlug` assertions and error strings) pass unmodified.
- [x] Existing classifier verdicts for declared states unchanged: `deliverables-in-head`/`deliverables-not-in-head` labels and declared-present/declared-absent behavior identical.
- [x] `resolveSlug`, `readIssuePhase`, `readSeriesLeafPhase` bodies and error strings byte-identical to pre-change.
- [x] `porcelainPaths`, merge `--no-edit --no-ff --no-commit` flow, branch-ancestry calculation, and forced own-delta commit behavior unchanged.
- [x] `.claude`/`.codex`/repo byte identity for all eight `PAYLOAD_FILES` after sync.
- [x] `bun run hooks:typecheck` clean in the repo.

## Rollout Notes

- Already-initialized repos receive the fix by manual re-stamp: run `sync-payload.ts --into <repo-root>` per the existing init-issues maintainer notes; no init-issues code or prose change ships with this issue.
- The prune tightening is operator-visible: worktrees with uncommitted sibling-leaf dirt that previously pruned silently now refuse with named paths. This is the decided Expected Behavior 3, not a regression.

## Done Means

A series leaf merges, prunes, and retires through the stamped helpers with zero operator overrides; all three script copies are byte-identical; lifecycle, merge, prune, and classifier self-tests exercise the series layout and pass in origin, `.codex`, and repo; typecheck is clean.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts` - `resolveSlug`, `resolveSeriesLeafArtifact`, `resolveIssueArtifactOwnership`, `isOwnedIssueArtifactPath`.
- `issues/.scripts/merge-branch.ts` - `branchIssueArtifactDeltas`, conflict-scope check, `restoreOwnIssueRoot`, `runMerge`, standalone and series fixtures.
- `issues/.scripts/prune-worktree.ts` - `porcelainPaths`, ownership-shaped `dirtOutsideBoundary`, `removeManagedWorktree`, series dirt fixtures.
- `issues/.scripts/classify-merged-issue-roots.ts` - `DeliverableProof`, `resolveDeliverableProof`, `classifyIssueRoot`, `seriesLeafArtifactsByPhase`, `createEndToEndFixture`.
- `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/classify-merged-issue-roots.ts` - live per-leaf collection (`seriesLeafArtifactsByPhase(..., 'D-merge')` → `gatherIssueRoot`), container eligibility, proof fixtures.
- `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts` - `PAYLOAD_FILES`, `SELF_TEST_FILES`, origin-first self-test run, unconditional copy, `.codex` always a target.
- `C:/Users/ijura/.claude/skills/init-issues/SKILL.md` - maintainer notes documenting `--into` updates of initialized repos.
- Eight-file SHA-256 comparison across `.claude`/`.codex`/repo copies - drift gate re-verified during the synthesis pass.

## Doc/Code Tensions

- Confirmed during synthesis: `resolveSlug` has no callers outside its own self-tests and the lifecycle CLI resolve lane (`lifecycle.ts:989-1001,1048`), so composing it directly carries no blast radius into `phase`/`transition` verbs — this settled the resolver-entry fork against extraction.
- Confirmed during synthesis: `gatherIssueRoot` in the payload classifier is invoked only for `seriesLeafArtifactsByPhase(..., 'D-merge')` results (`collectIssueRootSignals`), so terminality is a collection-boundary invariant — this settled the terminality-input fork against an explicit signal field.
- Confirmed during synthesis: `.claude` and `.codex` payload mirrors are byte-identical on all eight `PAYLOAD_FILES`; five diverge from the repo — matching the planning-time drift preflight exactly.
- Carried from planning: the merge helper's documented own-artifact reconcile contract is unreachable for series leaves in live code; the classifier's proof requires an undeclared plan-format precondition; both are the defects this plan fixes.
- Confirmed during implementation: the reference-index rows for `issues/.scripts/classify-merged-issue-roots.ts`, `.claude/workflow/scripts/pull-init-issues-payload.ts`, and the Root Artifacts lifecycle authority remain accurate after the edit; no index drift was introduced.

### Quality Self-Check

- Assessed inventory and bands: the changed logical TypeScript surfaces are `lifecycle.ts`, `merge-branch.ts`, `prune-worktree.ts`, and `classify-merged-issue-roots.ts`, mirrored byte-identically across the `.claude` origin, `.codex` payload, and repo; the preservation-only `auto-commit-if-dirty.ts` rename changed the two global copies only. TypeScript has no Tier-2-specific band, so Tier 1 was applied. This `plan.md` uses the Agent Markdown band and remains under the 200-line always-loaded-context threshold. Measurement used `git diff --numstat`, function line locators from `rg`, manual decision-point counts under the sidecar rules, exact-symbol `rg`, SHA-256 comparison, and an 8.298-second timed four-suite self-test run.
- AQ-COMPLEXITY-01 — high — Complexity — AST-located manual counting under the sidecar rules measured the modified lifecycle `runSelfTest` at 27 (baseline 1, twenty-five short-circuit `&&` expressions, one `if`) and the classifier `runSelfTest` at 11 (baseline 1, nine short-circuit `&&` expressions, one `if`) versus the 10 advisory threshold; these are contract-required fixture sequences, and the smallest optional remedy is fixture-case extraction if promoted. Production `runMerge` measured 14 (baseline 1, eight `if` statements, two conditional expressions, three short-circuit `||` expressions), unchanged in substance because ownership replaced existing prefix checks; other changed production functions measured at or below 7, including `collectIssueRootSignals` at 7, `issueRootSignalLabels` and `classifyIssueRoot` at 6, and `resolveDeliverableProof` and `collectSeriesLeafArtifacts` at 5. The smallest optional production remedy is to extract the own-delta merge lane if this advisory is promoted.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because the repo has no Sonar-compatible analyzer configured; the smallest optional analyzer is `eslint-plugin-sonarjs` against the four logical TypeScript files.
- AQ-NESTING-01 — low — Nesting — manual lexical inspection measured maximum changed-production nesting at 3 versus the threshold of 4; no remedy indicated.
- AQ-FUNCTION-SIZE-01 — low — Function size — `runMerge` is 53 physical lines and the modified lifecycle, merge, and classifier `runSelfTest` bodies are 246, 103, and 94 lines respectively versus the 50-line advisory threshold; these fixtures are contract-required scenario sequences, and the smallest optional remedy is fixture-case extraction if promoted.
- AQ-SIGNATURE-01 — low — Signature width — the new ownership and proof functions have at most 3 parameters, while preserved classifier-lineage signatures exceed the threshold of 3: `seriesLeafArtifactsByPhase` has 4, `gatherIssueRoot` has 5, and `gatherRootSeed` has 6. None was widened by the feature work; the first was copied from the payload origin during reconciliation and the latter two retained their repo signatures. The smallest optional remedy is a typed parameter object if this advisory is promoted.
- AQ-DRY-01 — high — Duplication — the eight-file SHA-256 gate proves 100% cross-location clone identity for the required `.claude`/`.codex`/repo payload mirrors, exceeding the 3% new-code advisory by design; no same-copy algorithm clone family of at least 100 tokens and 10 lines was introduced, and the smallest remedy would be an out-of-scope single-source runtime distribution model.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not computed and no installed analyzer provides the required Visual Studio rebased inputs; the smallest optional analyzer is a TypeScript Halstead/MI tool that reports Volume, cyclomatic total, and LOC.
- AQ-DEAD-CODE-01 — low — Dead code — exact-symbol `rg` confirmed `IssueArtifactOwnership`, `resolveIssueArtifactOwnership`, `isOwnedIssueArtifactPath`, and `DeliverableProof` all have live consumers or public-contract fixtures; measured unused exports and dead union states: zero.
- AQ-CHURN-01 — low — Churn and clones — `git diff --stat` measured 327 insertions and 55 deletions across four repo files, dominated by required regression fixtures; the resolver and predicate have merge, prune, and fixture consumers, and no information-free comments or single-call-site production abstraction was added.
- AQ-ELEGANCE-01 — low — Elegance — all declared tests pass, the ownership rule has one predicate, proof states are discriminated, and no parallel resolver or fallback path was added; no Ousterhout red flag was found in the production diff.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; the origin lifecycle/merge/prune/classifier self-tests completed sequentially in 8.298 seconds, and a qualitative scan found no new unbounded nested-loop recomputation in production paths.

## Addendum Log

- 2026-07-15: Scaffold created at import.
- 2026-07-16: Implementation synthesis — both independent positions plus one rebuttal round each merged; five forks resolved on evidence (direct `resolveSlug` composition, no terminality field, ephemeral scratch snapshot retained, no shared-file guard/fixture, rollout note in-plan only); consumer-grep result and mirror identity re-verified live.
- 2026-07-16: Implementation pass — ownership, merge/prune consumption, deliverable proof, propagation, end-to-end regression coverage, and advisory quality evidence completed; awaiting QA reviewer bookkeeping.
- 2026-07-16: Independent QA reviewer pass — contract and regression checks passed, all implementation checklist items verified, and Quality Self-Check complexity/signature evidence corrected.
- 2026-07-16: Independent check-issue review — Claude (Claude Fable 5); contract, regression, propagation, and consumer-grep claims independently reproduced from live surfaces; 0 blocking findings, 5 advisory items (complexity/function-size reproduced, two `not measured` disclosures, no timing budget); verdict merge-ready, awaiting operator approval; phase held at C-ready.
