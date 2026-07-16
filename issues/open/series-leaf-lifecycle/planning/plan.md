# Planning Brief

Imported seed: `issues/open/series-leaf-lifecycle.md`
Status: Synthesized — awaiting approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Fix the two stamped lifecycle helper contracts that misbehave for series leaves — the merge helper's own-vs-foreign issue-artifact classification and the sweep classifier's deliverable proof — so both honor the series layout the lifecycle itself materializes.
- Outcome sought: A series-leaf merge reconciles the leaf's own artifacts automatically instead of hard-stopping, and a fully-terminal series with merged work classifies as merged/retirable instead of wedging in `pending`.
- Why this matters now: The operator had to override helper output by hand (manually zeroing the leaf's own artifact delta) to complete a legitimate approved merge, and the post-merge sweep cannot prove any merged leaf, blocking container retirement in every series-using install.
- Constraints and exclusions: No change to documented conflict-resolution semantics (own reconciles to control root, foreign hard-stops, shared registries union by row key); no retroactive plan-format requirement; session-local worktree-directory cleanup and the platform-specific worktree-removal failure are out of scope; no skill-prose changes beyond what fixed helper behavior makes true again.
- Decision trigger: All six planning forks were operator-settled in the grill; both consultants wrote independent positions plus two rebuttal rounds; every remaining fork closed by convergence. This brief is the synthesized decision contract.

## Observed Symptom

Two independent helpers misbehave whenever the processed issue is a series leaf rather than a standalone issue root:

1. The merge helper classifies the leaf's own issue artifacts (its `plan.md` files under the series container) as cross-issue deltas and hard-stops with a "carries cross-issue artifact deltas" error. The merge only proceeded after the operator manually reset the leaf's artifact files to the merge-base version on the branch.
2. The merged-root sweep classifier reports `deliverables-not-in-head` for leaves whose deliverables demonstrably exist in `HEAD`, forcing a `pending` verdict on the leaf and, transitively, on the whole series container — blocking container retirement even when every leaf is terminal, every branch is gone or an ancestor of `HEAD`, and no worktree is live.

## Expected Behavior

1. The merge helper reconciles the issue's own `issues/open/...` branch delta to the pre-merge control-root version automatically (the worktree snapshot never wins), and only genuinely other-issue deltas hard-stop — for both layouts the lifecycle produces: standalone roots and series leaves nested under `issues/open/<series>/<NN-phase>/<NN[ps]-leaf>/`. A series leaf's own surface is its nested issue root plus exactly two series-shared files (the container `state.yaml` and `SERIES.md`); sibling leaf roots, the parent seed, and other issues remain foreign.
2. The sweep classifier can prove "deliverables present in HEAD" for any plan the lifecycle accepts as valid. A merged leaf whose declared work is in `HEAD` classifies as merged; a fully-terminal series container with all branches gone or ancestors becomes retirable. Undeclared/unparseable deliverables must not masquerade as absent.
3. Decided prune behavior change (previously unstated): the prune helper's dirty-worktree boundary tightens from the whole series container to the same leaf-root-plus-exact-shared-files surface as merge. Leaf-local dirt and exact shared-file dirt remain removable under `--force`; uncommitted dirt in a sibling leaf now blocks removal and names the offending paths, exactly as another standalone issue's dirt already does.

## Broken Systemic Contract

Issue identity resolution inside the lifecycle helpers; two expressions of one root defect:

1. Own-vs-foreign classification derives the owned artifact prefix as the flat `issues/open/<worktree-name>/` (`branchIssueArtifactDeltas`, `merge-branch.ts:55`). A series leaf's real artifact root is `issues/open/<series>/<phase-folder>/<numbered-leaf-folder>/`, which can never match, so every own-leaf delta trips the cross-issue hard-stop (`merge-branch.ts:91`). The same flat assumption repeats in the conflict-scope check (`merge-branch.ts:108`) and `restoreOwnIssueRoot` (`merge-branch.ts:76`).
2. Deliverable proof accepts exactly one evidence channel: backticked repo paths under a `Deliverables` heading in `implementation/plan.md` (`parseDeliverablePaths`, `classify-merged-issue-roots.ts:80-89`). Zero parsed paths hard-codes to "not present in HEAD" (`allPresent: paths.length > 0 && ...`, `classify-merged-issue-roots.ts:219`), collapsing "no machine-readable declaration" into "work not merged".

## Scope

- Merge-time behavior of the stamped merge helper for any worktree whose issue root is a series leaf.
- Prune-time dirty-worktree boundary for series-leaf worktrees, including the decided tightening: sibling-leaf dirt becomes a blocking condition (see Expected Behavior 3).
- Sweep-time behavior of the stamped merged-root classifier for series leaves, series parent seeds, and series containers whose retirement depends on per-leaf deliverable proof.
- The shared resolution both need: "which paths does this issue own" and "what did this issue promise to deliver" for both supported layouts.
- All three script copies: this repo's live `issues/.scripts/` and the stamped payloads in both global skill mirrors — `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/` and `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/` (the two mirrors are byte-identical; the repo copy has drifted from them — see Findings).
- The Fork 6 stamped-helper audit is complete at planning time with a recorded no-op result for `resolve-worktree.ts`, `create-worktree.ts`, and `auto-commit-if-dirty.ts`; only `merge-branch.ts` and `prune-worktree.ts` migrate to the shared resolver.

## Non-Goals

- Changing conflict-resolution semantics (own→control-root, foreign→hard-stop, shared registries→union by row key).
- Imposing a new required plan format on existing issues.
- Dead-worktree directory cleanup and the platform-specific worktree-removal failure.
- Skill-prose edits beyond what the fixed helper behavior makes true again.
- New functional behavior in payload files outside the issue's surfaces: unrelated payload drift (currently only `auto-commit-if-dirty.ts`'s `execGit`→`execGitText` rename) receives preservation-only reconciliation into the payload origin, not feature work.

## Deliverables

- One exported ownership resolver plus segment-aware owned-path predicate in `issues/.scripts/lifecycle.ts` (see Decision 1–2).
- Fixed own-vs-foreign resolution in `issues/.scripts/merge-branch.ts` keyed off the resolved ownership set for delta classification, conflict scoping, and pre-merge restoration.
- Migrated `issues/.scripts/prune-worktree.ts` boundary consuming the same predicate, with the tightened sibling-dirt blocking behavior.
- Fixed deliverable-proof semantics in `issues/.scripts/classify-merged-issue-roots.ts` with a discriminated three-state proof and reconciled per-leaf/container classification (see Decision 3–4).
- Self-test coverage in lifecycle, merge, prune, and classifier helpers exercising the series-leaf layout per the Workstream C checklist.
- Propagation across all three script copies via the init-issues payload origin, with the eight-file pre-sync drift gate and post-sync byte identity (see Decision 5).

## Inputs Reviewed

- `issues/open/series-leaf-lifecycle.md` (imported seed; `seed_path` in `state.yaml`).
- `issues/config.yaml`, `.claude/docs/reference-index.md` (partial: Skills section; remaining sections not relevant to lifecycle scripts).
- Live: `issues/.scripts/merge-branch.ts`, `issues/.scripts/classify-merged-issue-roots.ts`, `issues/.scripts/lifecycle.ts`, `issues/.scripts/prune-worktree.ts`, `issues/.scripts/auto-commit-if-dirty.ts`, `issues/.scripts/resolve-worktree.ts`, `issues/.scripts/create-worktree.ts`.
- Stamped lineage: `C:/Users/ijura/.claude/skills/init-issues/SKILL.md`, `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`, `payload/issues/.scripts/` copies.
- Both consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus two rebuttal rounds each.

## Findings

- Both seed-asserted defects are confirmed in live code at the exact surfaces named in Broken Systemic Contract.
- Neither in-repo precedent is the needed resolver as-is: `resolveSeriesLeafArtifact` is module-private and resolves the SERIES.md marker artifact (a transition-guard primitive, throwing on missing row/artifact, `lifecycle.ts:377-391`), and prune's `ownedBoundary` resolves a leaf to the entire series container (`prune-worktree.ts:25-28`) — too coarse for merge-time foreign detection and for sibling-dirt safety.
- `resolveSlug` (`lifecycle.ts:530-550`) already discriminates standalone-vs-series-leaf and hard-fails on zero or ambiguous candidates with retry commands; it is the correct resolver entry point. Managed branch names derive from the leaf slug, so an ambiguous leaf slug across two series is a real hazard the resolver must keep rejecting.
- Prune's `dirtOutsideBoundary` is already segment-aware (self-test asserts `sample-extra` dirt falls outside a `sample` boundary, `prune-worktree.ts:124-125`), and its self-test already proves another standalone issue's dirt blocks removal (`prune-worktree.ts:134-138`); the tightened sibling-dirt rule extends a proven safety contract rather than inventing one. Merge's own-prefix check is segment-safe only incidentally via a trailing slash (`merge-branch.ts:55`).
- The repo classifier's `gatherIssueRoot` is dead code — `collectIssueRootSignals` never calls it — so per-leaf classification lives only in the payload lineage today; lineage reconciliation is a precondition for the classifier fix, not polish. The payload collector classifies leaves individually but its `residualLeafFolderPresent` gate wrongly blocks a normally materialized terminal container; the repo collector carries the correct no-residual-folder container rule.
- Payload drift preflight (verified by byte-compare this pass): five of the eight `PAYLOAD_FILES` diverge between the `.claude` payload origin and this repo — `lifecycle.ts`, `merge-branch.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts`, `auto-commit-if-dirty.ts`; `resolve-worktree.ts`, `create-worktree.ts`, and `audit-reference-index-drift.ts` are identical. The auto-commit drift is solely the repo's `execGit`→`execGitText` helper rename.
- `sync-payload.ts` unconditionally copies every `PAYLOAD_FILES` entry and asserts byte identity, and its `SELF_TEST_FILES` list does not include `merge-branch.ts` or `prune-worktree.ts`, so those self-tests must be run explicitly after sync.
- Fork 6 audit result (complete): `resolve-worktree.ts` and `create-worktree.ts` resolve configured worktree paths/branches and construct no `issues/open` root; `auto-commit-if-dirty.ts` intentionally excludes the entire `issues/open/**` namespace via `isIssueLifecyclePath` (`auto-commit-if-dirty.ts:28-30`) with self-tests covering own-dirt and cross-issue-dirt skips. Recorded no-ops; only merge and prune migrate.
- init-issues declares the payload authoritative at stamp time and refuses to overwrite drifted files (`drift-detected`); rollout to already-initialized repos is manual re-stamp per Fork 5.

## Judge Synthesis

Both consultants converged on the same architecture independently: one lifecycle-owned ownership model consumed by merge and prune, a discriminated deliverable-proof union in the classifier, and deliberate two-lineage reconciliation before a full payload sync. The rebuttal rounds resolved every delta by evidence rather than adjudication:

- Claude conceded the resolver entry point (`resolveSlug`, preserving its ambiguity hard-fail), the explicit segment-aware predicate, and ancestry-as-secondary-proof (no second diff algorithm) — all verified against live code.
- Codex conceded both of Claude's sharpenings: the tightened prune boundary is an operator-visible behavior change that must be named in this brief (now Expected Behavior 3 and Acceptance Criteria), and the payload sync needs an eight-file pre-sync drift gate with preservation-only handling for unrelated drift.
- The one apparent fork — prune's boundary — closed by convergence: Claude's independent position defended the container-wide boundary, then withdrew it in rebuttal; both sides now hold the leaf-root-plus-exact-shared-files predicate for prune, because silently discarding sibling-leaf dirt at prune is the same defect class as silently reconciling it at merge.
- Claude's Fork 6 deferral valve was rejected (operator lock) and is moot: the completed audit found no migration sites beyond prune.

No unresolved fork remains; no user choice is required.

## Decision

1. **Ownership resolver.** Add one exported resolver to `issues/.scripts/lifecycle.ts`, entered through `resolveSlug` so zero-candidate and ambiguous-slug cases keep hard-failing with candidate context. It returns a discriminated result: standalone → `artifactRoot = issues/open/<slug>`; series leaf → the nested leaf `artifactRoot` (from `discoverSeriesStates` and the SERIES.md row parsing already backing `resolveSeriesLeafArtifact`), plus `seriesRoot` and exactly two `sharedArtifactPaths` (the container `state.yaml` and `SERIES.md`, per settled Fork 4). No second scan, no fallback selection. Grounded absence: no existing exported primitive maps a slug to that owned-path set (searched: `lifecycle.ts` exports, `prune-worktree.ts`, `classify-merged-issue-roots.ts`).
2. **Ownership predicate.** Add one pure, explicitly segment-aware owned-path predicate over that result: a path is owned when it equals the artifact root, sits below it, or exactly equals a shared artifact path. Sibling leaf roots, prefix collisions (`leaf` vs `leaf-extra`), the parent seed, and other standalone roots are foreign. This predicate is the only path-classification rule merge and prune use.
3. **Merge and prune consumption.** `runMerge` resolves ownership once at start; the predicate drives own-vs-foreign delta classification, conflict scoping, and restoration, which checks out only the leaf subtree and the two exact shared files from `preMergeHead` — never the whole container. Foreign-delta hard-stop with exact paths, own-delta forced merge commit with control-root content winning, and ordinary code-conflict surfacing all stay unchanged. `prune-worktree.ts` replaces `ownedBoundary` with the same resolved result and predicate, adopting the tightened sibling-dirt blocking behavior of Expected Behavior 3.
4. **Deliverable proof and classifier reconciliation.** Replace `deliverablesPresentInHead: boolean` with a discriminated proof: declared-present, declared-absent (retaining the missing paths), undeclared (missing plan, missing `Deliverables` heading, or no parseable repo paths). Emit distinct stable signals; `deliverables-undeclared` never surfaces as `deliverables-not-in-head`. Verdict order: live ahead worktree → pending; present non-ancestor branch → unknown; declared missing → pending; declared present → merged; undeclared plus terminal leaf plus branch ancestor-or-gone plus no live worktree → merged with the weak evidence visible (ancestry is the secondary proof — the settled Fork 1 hybrid — with no new diff algorithm). Reconcile the classifier lineages: payload-style per-leaf collection of terminal leaves plus repo-style container eligibility with no residual-marker-folder blocker; the repo copy's dead `gatherIssueRoot` wiring is superseded by the reconciled shape.
5. **Propagation.** The `.claude` init-issues payload is the edit origin. Pre-sync gate: byte-diff all eight `PAYLOAD_FILES` against repo copies and reconcile every diverged file into the origin first — functional reconciliation for the four issue surfaces, preservation-only carry-over for unrelated drift (the auto-commit helper rename). Then run `sync-payload.ts --into <repo-root>`, assert `.claude`/`.codex`/repo byte identity for all eight files, run the configured self-tests plus explicit `merge-branch.ts` and `prune-worktree.ts` self-tests in every target, and `bun run hooks:typecheck` in the repo. Rollout to already-initialized repos stays manual re-stamp, documented only (Fork 5); no init-issues behavior change.

## Detailed Checklist

- Workstream A — Ownership resolver and predicate (`issues/.scripts/lifecycle.ts`)
  - [ ] Define the exported discriminated ownership result (standalone vs series leaf with `artifactRoot`, `seriesRoot`, `sharedArtifactPaths`) entered through `resolveSlug`; preserve zero-candidate and ambiguity hard-fails with candidate context.
  - [ ] Reuse `discoverSeriesStates` and the existing SERIES.md row/artifact resolution; no second scan, no fallback resolver.
  - [ ] Implement the pure segment-aware owned-path predicate (equals root, below root, or exact shared path).
  - [ ] Lifecycle self-tests: standalone ownership, leaf-subtree ownership, exact `state.yaml`/`SERIES.md` ownership, sibling rejection, prefix-collision rejection, duplicate-leaf ambiguity failure, malformed-SERIES.md named hard error.
- Workstream B — Merge and prune migration
  - [ ] `merge-branch.ts`: resolve ownership once in `runMerge`; key `branchIssueArtifactDeltas`, the conflict-scope check, and `restoreOwnIssueRoot` off the predicate; restore only the leaf subtree plus the two exact shared files from `preMergeHead`; error messages keep exact foreign paths.
  - [ ] `prune-worktree.ts`: replace `ownedBoundary` with the shared result and predicate; sibling-leaf dirt blocks removal and names offending paths; leaf-local and exact shared-file dirt remain removable.
  - [ ] Merge self-test fixtures: series-leaf own-delta (leaf plan, series `state.yaml`, `SERIES.md`) reconciles to control-root content while implementation files merge; foreign deltas for another leaf, another standalone issue, the parent seed, and a prefix-collision path hard-stop with exact paths; own-only and mixed conflict fixtures preserve existing abort behavior; existing standalone fixtures unchanged.
  - [ ] Prune self-test fixtures: leaf-local and exact shared-file dirt removable; sibling-leaf and foreign-root dirt block removal; existing standalone foreign-dirt fixture unchanged.
- Workstream C — Classifier proof and lineage reconciliation (`issues/.scripts/classify-merged-issue-roots.ts`)
  - [ ] Replace the proof boolean with the discriminated declared-present / declared-absent-with-missing-paths / undeclared union; parse at the boundary, no nullable reconstruction downstream.
  - [ ] Emit distinct stable signals; regression assertion that `deliverables-undeclared` never appears as `deliverables-not-in-head` and declared missing paths are named.
  - [ ] Implement the Decision 4 verdict order including the ancestry secondary proof and the gone-branch terminal fallback with visible weak evidence.
  - [ ] Reconcile lineages: payload-style per-leaf collection of `D-merge` leaves plus repo-style container eligibility without the `residualLeafFolderPresent` blocker.
  - [ ] Classifier fixtures: missing plan, missing heading, prose-only heading, all declared paths present, one declared path absent, ancestor branch, gone branch, non-ancestor branch, live ahead worktree, fully terminal container with physical leaf folders still present.
- Workstream D — Propagation and rollout (`C:/Users/ijura/.claude/skills/init-issues/`)
  - [ ] Pre-sync gate: byte-diff all eight `PAYLOAD_FILES` against repo copies; reconcile the four functional surfaces into the origin; carry the auto-commit `execGitText` rename into the origin preservation-only; confirm the three identical files stay identical.
  - [ ] Run payload-origin self-tests, then `sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework`; assert `.claude`/`.codex`/repo byte identity for all eight files.
  - [ ] Explicitly run `merge-branch.ts --self-test` and `prune-worktree.ts --self-test` in every target (not covered by `SELF_TEST_FILES`); run remaining helper self-tests as applicable; `bun run hooks:typecheck` in the repo.
  - [ ] End-to-end fixture: merge a series leaf carrying own snapshot deltas, prune its worktree and delete its branch through normal flow, classify the leaf merged, then classify the all-terminal series container retirable.
  - [ ] Record the manual re-stamp rollout posture for already-initialized repos; no init-issues behavior change.

## Acceptance Criteria

- Merging a series-leaf worktree whose branch carries deltas only to its own leaf artifacts (including the container `state.yaml` and `SERIES.md`) completes without a cross-issue hard-stop, and those artifacts land at the pre-merge control-root version.
- A branch carrying a delta to a different issue's artifacts (standalone, sibling leaf, parent seed, or prefix-collision path) still hard-stops with the exact foreign paths.
- Pruning a series-leaf worktree with leaf-local or exact shared-file dirt succeeds under the existing force semantics; pruning with uncommitted sibling-leaf dirt refuses and names the offending paths (decided behavior change).
- The sweep classifier reports a merged verdict (or the distinct `deliverables-undeclared` signal, never `deliverables-not-in-head`) for a merged terminal leaf whose plan lacks a machine-readable deliverables section; declared-but-missing paths remain pending with the missing paths named; a present non-ancestor branch remains unknown; a live ahead worktree remains pending.
- A series container with all leaves terminal, all branches gone or ancestors of `HEAD`, and no live worktrees classifies as retirable, with physical leaf marker folders present.
- All three script copies are byte-identical after sync for all eight payload files, and helper self-tests plus `bun run hooks:typecheck` pass in every applicable target.
- Helper self-tests exercise the series-leaf layout for lifecycle, merge, prune, and classifier and fail on regression to flat-prefix assumptions.

## Done Means

A series leaf merges, prunes, and retires through the stamped helpers with zero operator overrides, in both this repo and freshly stamped installs, with self-tests locking the series layout in and both global skill payloads byte-identical.

## Grounding Anchors

- `issues/config.yaml` - active grounding configuration and lifecycle vocabulary root.
- `.claude/docs/reference-index.md` - configured index; consulted for lifecycle-script coverage (partial: Skills section only; lifecycle scripts live outside indexed scopes).
- `issues/.scripts/merge-branch.ts` - live merge helper carrying the flat own-prefix defect (`branchIssueArtifactDeltas`, `restoreOwnIssueRoot`, `runMerge`, self-test fixtures).
- `issues/.scripts/classify-merged-issue-roots.ts` - live sweep classifier carrying the single-channel deliverable proof and the dead `gatherIssueRoot`.
- `issues/.scripts/lifecycle.ts` - resolver entry point and series primitives (`resolveSlug`, `resolveSeriesLeafArtifact`, `discoverSeriesStates`, `seriesDir`, `isSeriesContainerRetirementEligible`).
- `issues/.scripts/prune-worktree.ts` - current container-wide boundary, segment-aware `dirtOutsideBoundary`, foreign-dirt self-test.
- `issues/.scripts/auto-commit-if-dirty.ts` - Fork 6 audit no-op (`isIssueLifecyclePath` namespace exclusion) and the preservation-only payload drift.
- `issues/.scripts/resolve-worktree.ts`, `issues/.scripts/create-worktree.ts` - Fork 6 audit no-ops (no issue-root construction).
- `C:/Users/ijura/.claude/skills/init-issues/SKILL.md` - stamp rules, payload authority, `drift-detected` semantics.
- `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts` - `PAYLOAD_FILES`, `SELF_TEST_FILES`, `assertByteIdentity` sync mechanics.
- `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/` - stamped lineage copies; the classifier lineage matching the observed symptom.

## Doc/Code Tensions

- Confirmed: the merge-issue skill's documented own-artifact reconcile contract is unreachable for series leaves in live `merge-branch.ts:55` (flat prefix never matches nested leaf roots) — the seed's first tension holds against live code.
- Confirmed: the classifier's "present in HEAD" proof requires a backticked-path `Deliverables` heading (`classify-merged-issue-roots.ts:80-89,216-219`), a plan-format precondition no lifecycle document declares — the seed's second tension holds against live code.
- Confirmed this synthesis pass: repo `issues/.scripts/` and the init-issues payload diverge on exactly five of eight `PAYLOAD_FILES` (`lifecycle.ts`, `merge-branch.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts`, `auto-commit-if-dirty.ts`); the payload's "authoritative" claim does not hold bidirectionally in practice — the repo `lifecycle.ts` is newer while the payload classifier carries per-leaf logic the repo copy lacks (repo `gatherIssueRoot` is dead code, unreferenced by `collectIssueRootSignals`).
- Tension resolved by decision: the payload classifier's `residualLeafFolderPresent` blocker contradicts the documented rule that terminal leaf folders remain while the series is live; the reconciled shape drops the blocker (Decision 4).
- Index coverage: partial — `.claude/docs/reference-index.md` indexed scopes do not cover `issues/.scripts/`, so lifecycle scripts were grounded directly from live source.

## Addendum Log

- 2026-07-15: Imported from portable seed `issues/open/series-leaf-lifecycle.md`; both seed anchors re-resolved and confirmed against live code; lineage-drift finding added during the import grounding pass.
- 2026-07-15: Planning grill round 1 — operator settled deliverable-proof semantics (hybrid), lineage propagation (fix both), series-shared file ownership (reconcile as own), and resolver placement (lifecycle.ts helper, prune migrated).
- 2026-07-15: Planning grill round 2 — operator settled rollout (manual re-stamp, no skill change) and fix breadth (audit all stamped helpers for the flat-root defect class); operator additionally locked propagation to both `.claude` and `.codex` global skill mirrors.
- 2026-07-16: Planning synthesis — both independent positions plus two rebuttal rounds each merged; all forks closed by convergence (resolveSlug entry point, segment-aware predicate, ancestry secondary proof, tightened prune boundary named as decided behavior change, eight-file pre-sync drift gate with preservation-only unrelated-drift handling, Fork 6 audit recorded complete); payload drift preflight verified by byte-compare.
