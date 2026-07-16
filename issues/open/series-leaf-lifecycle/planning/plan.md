# Planning Brief

Imported seed: `issues/open/series-leaf-lifecycle.md`

## User Intent Snapshot

- Requested change: Fix the two stamped lifecycle helper contracts that misbehave for series leaves — the merge helper's own-vs-foreign issue-artifact classification and the sweep classifier's deliverable proof — so both honor the series layout the lifecycle itself materializes.
- Outcome sought: A series-leaf merge reconciles the leaf's own artifacts automatically instead of hard-stopping, and a fully-terminal series with merged work classifies as merged/retirable instead of wedging in `pending`.
- Why this matters now: The operator had to override helper output by hand (manually zeroing the leaf's own artifact delta) to complete a legitimate approved merge, and the post-merge sweep cannot prove any merged leaf, blocking container retirement in every series-using install.
- Constraints and exclusions: No change to documented conflict-resolution semantics (own reconciles to control root, foreign hard-stops, shared registries union by row key); no retroactive plan-format requirement; session-local worktree-directory cleanup and the platform-specific worktree-removal failure are out of scope; no skill-prose changes beyond what fixed helper behavior makes true again.
- Decision trigger: The shared issue-root resolution shape, undeclared-deliverables verdict semantics, propagation targets (repo scripts plus both `.claude` and `.codex` init-issues payloads), rollout posture, and fix breadth were all operator-settled in the grill; consultant positions and synthesis proceed against these locked decisions.

## Observed Symptom

Two independent helpers misbehave whenever the processed issue is a series leaf rather than a standalone issue root:

1. The merge helper classifies the leaf's own issue artifacts (its `plan.md` files under the series container) as cross-issue deltas and hard-stops with a "carries cross-issue artifact deltas" error. The merge only proceeded after the operator manually reset the leaf's artifact files to the merge-base version on the branch.
2. The merged-root sweep classifier reports `deliverables-not-in-head` for leaves whose deliverables demonstrably exist in `HEAD`, forcing a `pending` verdict on the leaf and, transitively, on the whole series container — blocking container retirement even when every leaf is terminal, every branch is gone or an ancestor of `HEAD`, and no worktree is live.

## Expected Behavior

1. The merge helper reconciles the issue's own `issues/open/...` branch delta to the pre-merge control-root version automatically (the worktree snapshot never wins), and only genuinely other-issue deltas hard-stop — for both layouts the lifecycle produces: standalone roots and series leaves nested under `issues/open/<series>/<NN-phase>/<NN[ps]-leaf>/`.
2. The sweep classifier can prove "deliverables present in HEAD" for any plan the lifecycle accepts as valid. A merged leaf whose declared work is in `HEAD` classifies as merged; a fully-terminal series container with all branches gone or ancestors becomes retirable. Undeclared/unparseable deliverables must not masquerade as absent.

## Broken Systemic Contract

Issue identity resolution inside the lifecycle helpers; two expressions of one root defect:

1. Own-vs-foreign classification derives the owned artifact prefix as the flat `issues/open/<worktree-name>/` (`branchIssueArtifactDeltas`, `merge-branch.ts:55`). A series leaf's real artifact root is `issues/open/<series>/<phase-folder>/<numbered-leaf-folder>/`, which can never match, so every own-leaf delta trips the cross-issue hard-stop (`merge-branch.ts:91`). The same flat assumption repeats in the conflict-scope check (`merge-branch.ts:108`) and `restoreOwnIssueRoot` (`merge-branch.ts:76`).
2. Deliverable proof accepts exactly one evidence channel: backticked repo paths under a `Deliverables` heading in `implementation/plan.md` (`parseDeliverablePaths`, `classify-merged-issue-roots.ts:80-89`). Zero parsed paths hard-codes to "not present in HEAD" (`allPresent: paths.length > 0 && ...`, `classify-merged-issue-roots.ts:219`), collapsing "no machine-readable declaration" into "work not merged".

## Scope

- Merge-time behavior of the stamped merge helper for any worktree whose issue root is a series leaf.
- Sweep-time behavior of the stamped merged-root classifier for series leaves, series parent seeds, and series containers whose retirement depends on per-leaf deliverable proof.
- The shared resolution both need: "which paths does this issue own" and "what did this issue promise to deliver" for both supported layouts.
- All three script copies: this repo's live `issues/.scripts/` and the stamped payloads in both global skill mirrors — `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/` and `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/` (the two mirrors are currently byte-identical; the repo copy has drifted from them — see Findings).
- An audit of the remaining stamped helpers (`resolve-worktree.ts`, `create-worktree.ts`, `auto-commit-if-dirty.ts`, `prune-worktree.ts`) for the same flat `issues/open/<slug>/` root assumption; confirmed same-defect sites migrate to the shared resolver within this issue.

## Non-Goals

- Changing conflict-resolution semantics (own→control-root, foreign→hard-stop, shared registries→union by row key).
- Imposing a new required plan format on existing issues.
- Dead-worktree directory cleanup and the platform-specific worktree-removal failure.
- Skill-prose edits beyond what the fixed helper behavior makes true again.

## Deliverables

- Fixed own-vs-foreign resolution in `issues/.scripts/merge-branch.ts` keyed off the issue's resolved artifact root (standalone or series leaf).
- Fixed deliverable-proof semantics in `issues/.scripts/classify-merged-issue-roots.ts` with an honest third state for undeclared/unparseable deliverables.
- Shared issue-root resolution primitive (placement to be settled in planning — `lifecycle.ts` already carries `resolveSeriesLeafArtifact`, `discoverSeriesStates`, `seriesDir`, and `prune-worktree.ts:26-27` already resolves a leaf's owning series).
- Self-test coverage in both helpers exercising the series-leaf layout: own-artifact series-leaf merge reconciles; foreign-artifact delta still hard-stops with exact paths; terminal series with prose-style plans classifies merged or explicitly unprovable, never falsely pending.
- Propagation of the fix across all three script copies (repo `issues/.scripts/`, `.claude` payload, `.codex` payload), reconciled to one shape.

## Inputs Reviewed

- `issues/open/series-leaf-lifecycle.md` (imported seed; `seed_path` in `state.yaml`).
- `issues/config.yaml`, `.claude/docs/reference-index.md` (partial: Skills section; remaining sections not relevant to lifecycle scripts).
- Live: `issues/.scripts/merge-branch.ts`, `issues/.scripts/classify-merged-issue-roots.ts`, `issues/.scripts/lifecycle.ts` (issue/series primitives, transitions, CLI), `issues/.scripts/prune-worktree.ts` (owner-resolution precedent).
- Stamped lineage: `C:/Users/ijura/.claude/skills/init-issues/SKILL.md` (stamp rules, drift-detected semantics), `payload/issues/.scripts/` copies of all three scripts.

## Findings

- Both seed-asserted defects are confirmed in live code at the exact surfaces named above.
- The two script lineages have drifted in both directions: the payload `classify-merged-issue-roots.ts` carries per-leaf classification (`SeriesLeafArtifact`, `residualLeafFolderPresent`, per-leaf `deliverablesPresentInHead`) that this repo's copy lacks, while this repo's `lifecycle.ts` carries newer phase-read features the payload lacks. The observed symptom (per-leaf `deliverables-not-in-head`) matches the **payload** lineage; this repo's copy of the classifier never calls its own `gatherIssueRoot` (defined at `classify-merged-issue-roots.ts:231`, unreferenced by `collectIssueRootSignals`).
- init-issues declares the payload authoritative at stamp time and refuses to overwrite drifted files (`drift-detected`), so already-initialized repos do not automatically receive fixes; rollout posture needs an explicit decision.
- `lifecycle.ts` already provides series-aware primitives (`resolveSeriesLeafArtifact` at `lifecycle.ts:377`, `discoverSeriesStates` at `lifecycle.ts:438`), and `prune-worktree.ts:26-27` already resolves a leaf name to its owning series root — the seed's recommended shared resolution has an in-repo precedent and needs no parallel new pattern.
- Series-leaf worktree branches may also carry deltas to series-shared files (`issues/open/<series>/state.yaml`, `SERIES.md`) that are neither the leaf's own root nor another issue's; their ownership class is currently undefined in the merge helper.
- init-issues exists in both global skill mirrors (`C:/Users/ijura/.claude/skills/init-issues/`, `C:/Users/ijura/.codex/skills/init-issues/`) and their payload copies of the three relevant scripts are byte-identical to each other, so the lineage drift is repo-vs-payload only, not mirror-vs-mirror.

## Recommended Direction

- Introduce one shared issue-root resolution used by the lifecycle helpers: given a worktree/branch slug, resolve the issue's actual artifact root (standalone root or series-leaf folder) from series master state, rather than string-concatenating a flat prefix. Own-vs-foreign classification, conflict scoping, and merge-time reconciliation key off the resolved root.
- Make deliverable proof honest about three states: declared-and-present, declared-and-absent, undeclared/unparseable. Undeclared must not masquerade as absent; either fall back to a secondary proof (e.g. the leaf's merged branch delta reachable from `HEAD`) or emit a distinct signal so retirement logic and the operator can distinguish "not merged" from "not provable from plan format".
- Cover both layouts in both helpers' self-tests.

## Decision Framing

- Fork 1 — Undeclared-deliverables semantics: when a plan declares no machine-readable deliverables, does the classifier (a) treat branch-gone-or-ancestor as sufficient proof and classify merged, (b) emit a distinct `deliverables-undeclared` signal with a non-blocking verdict, or (c) attempt a secondary proof from the merged branch delta? Settled: hybrid (c)→(a) — attempt secondary proof from the leaf's merged branch delta reachable from `HEAD`; when that proof also cannot run, branch-gone-or-ancestor plus terminal leaf state suffices for merged, with the honest `deliverables-undeclared` signal emitted either way.
- Fork 2 — Shared-resolution placement: new exported helper in `lifecycle.ts` consumed by both helpers, with `prune-worktree.ts:26-27` migrated to it in the same pass. Settled: consolidate all three call sites on the one primitive.
- Fork 3 — Lineage propagation: fix both lineages in this issue. Settled: repair the repo scripts and the init-issues payloads together, reconciling the drifted copies to one shape across all three targets — repo `issues/.scripts/`, the `.claude` mirror payload, and the `.codex` mirror payload (operator-locked; payload sync mechanics via the skill's `sync-payload.ts`).
- Fork 4 — Series-shared file ownership at merge (`issues/open/<series>/state.yaml`, `SERIES.md`): treated as own-side artifacts — reconciled to the pre-merge control-root version exactly like the leaf's own root (control root always wins; a leaf branch never legitimately advances series-shared files). Settled.
- Fork 5 — Rollout to already-initialized repos: settled as manual re-stamp with no skill behavior change — the operator replaces old stamped scripts in downstream repos and re-runs init-issues; `drift-detected` remains the guard and no upgrade verb is added. Rollout is documented in the plan, not tooled.
- Fork 6 — Fix breadth across stamped helpers: settled as audit-all — sweep every stamped script for the flat `issues/open/<slug>/` root assumption during implementation and migrate confirmed same-root-cause sites to the shared resolver; anything not this defect class stays out.

## Detailed Checklist

- Workstream A — Shared issue-root resolution
  - [ ] Add one exported resolution helper in `issues/.scripts/lifecycle.ts` mapping a worktree/branch slug to its owned artifact root (standalone `issues/open/<slug>` or series-leaf root from series state), following the `prune-worktree.ts:26-27` precedent.
  - [ ] Key `branchIssueArtifactDeltas`, the conflict-scope check, and `restoreOwnIssueRoot` in `merge-branch.ts` off the resolved root.
  - [ ] Define and implement the settled ownership class for series-shared files (`state.yaml`, `SERIES.md` at the container root) per Fork 4.
  - [ ] Migrate `prune-worktree.ts` to the shared helper (per Fork 2 decision).
  - [ ] Audit `resolve-worktree.ts`, `create-worktree.ts`, and `auto-commit-if-dirty.ts` for the same flat-root assumption; migrate confirmed same-defect sites to the shared resolver (per Fork 6).
- Workstream B — Deliverable-proof honesty
  - [ ] Implement the three-state proof in `classify-merged-issue-roots.ts`: declared-present, declared-absent, undeclared/unparseable.
  - [ ] Implement the settled Fork 1 semantics for undeclared, including the distinct signal name.
  - [ ] Ensure a fully-terminal series container with gone-or-ancestor branches and no live worktrees classifies retirable under the new semantics.
- Workstream C — Self-tests and regression
  - [ ] merge-branch self-test: series-leaf fixture whose branch carries own-leaf artifact deltas reconciles instead of hard-stopping.
  - [ ] merge-branch self-test: branch carrying a delta to a different issue's artifacts (standalone and other-leaf) still hard-stops naming exact foreign paths.
  - [ ] classifier self-test: merged leaf with prose-style plan classifies merged or explicitly unprovable, never `deliverables-not-in-head` pending.
  - [ ] classifier self-test: terminal series container becomes retirable; regression guard against flat-prefix assumptions.
  - [ ] Existing standalone-root self-tests keep passing unchanged (preservation constraint).
  - [ ] `bun run hooks:typecheck` and helper `--self-test` runs pass.
- Workstream D — Lineage reconciliation and rollout (per Forks 3 and 5)
  - [ ] Reconcile repo `issues/.scripts/` and init-issues `payload/issues/.scripts/` copies to one fixed shape for the drifted scripts.
  - [ ] Apply the payload sync via the skill's `sync-payload.ts` mechanics to the `.claude` mirror.
  - [ ] Apply the identical payload to the `.codex` mirror (`C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/`) so both global skill copies stay byte-identical (operator-locked).
  - [ ] Verify mirror parity after sync (byte-compare the two payloads).
  - [ ] Record the manual re-stamp rollout posture for already-initialized repos; no init-issues behavior change.

## Acceptance Criteria

- Merging a series-leaf worktree whose branch carries deltas only to its own leaf artifacts completes without a cross-issue hard-stop, and the leaf artifacts land at the pre-merge control-root version.
- A branch carrying a delta to a different issue's artifacts (standalone or other leaf) still hard-stops with the exact foreign paths.
- The sweep classifier reports a merged verdict (or an explicit distinct undeclared-deliverables signal, never `deliverables-not-in-head`) for a merged leaf whose plan lacks a machine-readable deliverables section.
- A series container with all leaves terminal, all branches gone or ancestors of `HEAD`, and no live worktrees classifies as retirable.
- Helper self-tests exercise the series-leaf layout for both helpers and fail on regression to flat-prefix assumptions.

## Done Means

A series leaf merges and retires through the stamped helpers with zero operator overrides, in both this repo and freshly stamped installs, with self-tests locking the series layout in.

## Grounding Anchors

- `issues/config.yaml` - active grounding configuration and lifecycle vocabulary root.
- `.claude/docs/reference-index.md` - configured index; consulted for lifecycle-script coverage (partial: Skills section only; lifecycle scripts live outside indexed scopes).
- `issues/.scripts/merge-branch.ts` - live merge helper carrying the flat own-prefix defect (`branchIssueArtifactDeltas`, `restoreOwnIssueRoot`).
- `issues/.scripts/classify-merged-issue-roots.ts` - live sweep classifier carrying the single-channel deliverable proof (`parseDeliverablePaths`, `deliverablesPresentInHead`).
- `issues/.scripts/lifecycle.ts` - series primitives (`resolveSeriesLeafArtifact`, `discoverSeriesStates`, `seriesDir`, `isSeriesContainerRetirementEligible`) available for reuse.
- `issues/.scripts/prune-worktree.ts` - existing leaf-to-owning-series resolution precedent.
- `C:/Users/ijura/.claude/skills/init-issues/SKILL.md` - stamp rules, payload authority, `drift-detected` semantics.
- `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/` - stamped lineage copies; the classifier lineage matching the observed symptom.

## Doc/Code Tensions

- Confirmed: the merge-issue skill's documented own-artifact reconcile contract is unreachable for series leaves in live `merge-branch.ts:55` (flat prefix never matches nested leaf roots) — the seed's first tension holds against live code.
- Confirmed: the classifier's "present in HEAD" proof requires a backticked-path `Deliverables` heading (`classify-merged-issue-roots.ts:80-89,216-219`), a plan-format precondition no lifecycle document declares — the seed's second tension holds against live code.
- New: repo `issues/.scripts/` and init-issues `payload/issues/.scripts/` have drifted into two lineages for all three relevant scripts; the observed per-leaf `deliverables-not-in-head` symptom is producible by the payload lineage, while this repo's classifier copy leaves `gatherIssueRoot` unreferenced and does not per-leaf classify at all. init-issues declares the payload authoritative, yet this repo's copies are newer in other respects — the "authoritative" claim does not hold bidirectionally in practice.
- Index coverage: partial — `.claude/docs/reference-index.md` indexed scopes do not cover `issues/.scripts/`, so lifecycle scripts were grounded directly from live source.

## Addendum Log

- 2026-07-15: Imported from portable seed `issues/open/series-leaf-lifecycle.md`; both seed anchors re-resolved and confirmed against live code; lineage-drift finding added during the import grounding pass.
- 2026-07-15: Planning grill round 1 — operator settled deliverable-proof semantics (hybrid), lineage propagation (fix both), series-shared file ownership (reconcile as own), and resolver placement (lifecycle.ts helper, prune migrated).
- 2026-07-15: Planning grill round 2 — operator settled rollout (manual re-stamp, no skill change) and fix breadth (audit all stamped helpers for the flat-root defect class); operator additionally locked propagation to both `.claude` and `.codex` global skill mirrors.
