# Planning Brief

Issue root: `issues/open/commit-worktree-deliverables/`

## User Intent Snapshot

- Requested change: Make the issue lifecycle commit the implementation worktree branch durably — at the latest when the operator approves the transition to `D-merge` — instead of leaving all implementation work uncommitted in the worktree until `merge-issue`'s NORMALIZE auto-commit.
- Outcome sought: By the time `merge-issue` runs, the worktree branch is ahead of `main` with real deliverable commits. Ancestry probes (`merge-branch.ts`, the SWEEP classifier, manual `git merge-base` checks) see a real branch delta, and the recurring "worktree branch is an ancestor of main / fast-forward, 0 commits / deliverables absent from HEAD" misread stops.
- Why this matters now: The operator reports this happens on effectively every merge through the global `merge-issue` skill (both the `.claude` and `.codex` copies). A live instance exists right now: `automate-pages-deploy` is approved at `D-merge`, but its entire implementation exists only as uncommitted files in `issues/worktrees/automate-pages-deploy/`.
- Constraints and exclusions: Lifecycle state stays authored at the control root; the worktree `state.yaml` stays an inert snapshot. The `.claude` and `.codex` global skill mirrors must stay in sync (differing only by Claude<->Codex role swaps). The `init-issues` payload script templates and the stamped `issues/.scripts/` copies must stay byte-identical (synced via `sync-payload.ts`).
- Decision trigger: Operator confirmed the recurring failure from a live merge transcript and asked for an issue to resolve it.

## Scope

- The durable-commit contract for implementation worktree branches across the issue lifecycle: when worktree work gets committed, by which skill, with which primitive.
- `auto-commit-if-dirty.ts` lifecycle-path handling (currently refuse-all when any dirty path is under `issues/open/`).
- The prose contracts of the global `implement-issue`, `check-issue`, and `merge-issue` skills in both `C:/Users/ijura/.claude/skills/` and `C:/Users/ijura/.codex/skills/`.
- The script origin templates under `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/` (plus the `.codex` payload mirror) and the stamped copies in this repo's `issues/.scripts/`.

## Non-Goals

- No redesign of the lifecycle phase model (`P-draft` … `D-merge`) or the control-root state authority rule.
- No change to `merge-branch.ts` conflict file-class rules (OWNED / SHARED-REGISTRY / SHARED-LOGIC) or its reconciliation of the issue's own `issues/open/<slug>/**` branch delta.
- No rewind or state surgery on the live `automate-pages-deploy` issue; it stays in `D-merge` and merges through the repaired flow.
- No changes to unrelated lifecycle skills (`consult-issue`, `seed-issue`, `explain-issue`, `broadcast-issue`).

## Deliverables

- Updated `auto-commit-if-dirty.ts` lifecycle-path behavior (per the Fork B decision) in the payload origin, the `.codex` payload mirror, and this repo's stamped copy, with self-test coverage for mixed deliverable-plus-lifecycle dirt.
- Updated `implement-issue/SKILL.md` (both mirrors) adding the worktree finalize-commit step at implementation completion, if Fork A lands there.
- Updated `check-issue/SKILL.md` (both mirrors) adding the worktree finalize-commit to the `D-merge` approval invocation (the operator's explicitly requested floor).
- Updated `merge-issue/SKILL.md` (both mirrors) keeping NORMALIZE's auto-commit as a safety net consistent with the new upstream commit points.
- Sync verification: `sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework` run clean; `.claude` and `.codex` payloads byte-identical.

## Inputs Reviewed

- Operator-supplied merge transcript screenshot (worktree branch ancestor of main, fast-forward 0 commits, deliverables absent from HEAD).
- `issues/config.yaml`, `issues/.scripts/lifecycle.ts`, `issues/.scripts/auto-commit-if-dirty.ts`.
- Global skill contracts: `implement-issue`, `check-issue`, `merge-issue` (`.claude` copies read in full; `.codex` mirrors confirmed present).
- `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts` (payload-origin sync direction).
- Live git evidence in this repo (worktree list, branch tips, worktree status; see Findings).

## Findings

1. `implement-issue` directs all implementation edits to the managed worktree ("Do implementation edits against the active issue worktree") and completes by running `lifecycle.ts transition issue <slug> C-ready`. The `transition` verb commits only `issues/open/<slug>` paths on the control root (`commitCheckpoint`, `issues/.scripts/lifecycle.ts:610-612`, invoked at `:918`). Its own self-test asserts the worktree is left untouched and exactly one control-root commit is added (`lifecycle.ts:850-856`). No step in `implement-issue` commits the worktree branch.
2. `check-issue`'s `D-merge` approval "authorizes only the lifecycle-state advance to `D-merge` and any checkpointing required by that state write" — again control-root `state.yaml` only. No worktree commit happens at approval.
3. Therefore, from implementation completion through `C-ready`/`C-fix` review and the operator's `D-merge` approval, the entire implementation exists only as uncommitted dirty files in the worktree. The worktree branch tip remains the `I-ready` approval checkpoint — an ancestor of `main`. Live evidence: `worktree-automate-pages-deploy` sits at `34289f99` ("approve implementation synthesis, advance to I-ready"), an ancestor of `main`, while the worktree status shows the plan-declared deliverable `?? .claude/skills/dev-cf-workers-deploy/` plus 11 modified files, all uncommitted.
4. The only commit point for the work is `merge-issue` NORMALIZE's `auto-commit-if-dirty.ts` call. Until it runs, every ancestry probe misreads the issue (`merge-branch.ts` returns `fast-forward, 0 commits` because the branch is an ancestor), and the work has a single point of loss: a worktree prune, disk cleanup, or a "already merged" misclassification destroys the only copy.
5. Refusal trap (live, reproducible): `implement-issue`'s QA bookkeeping contract requires updating checklist items "in the active `implementation/plan.md`" — written inside the worktree. `auto-commit-if-dirty.ts:76-79` hard-refuses to commit when **any** dirty path is under `issues/open/` (it throws instead of excluding those paths). The `automate-pages-deploy` worktree currently carries `M issues/open/automate-pages-deploy/implementation/plan.md` alongside the deliverables, so NORMALIZE's auto-commit exits 1 for every issue that followed the `implement-issue` contract. This is a direct contract contradiction between two surfaces that ship together.
6. The blanket refusal is over-broad relative to its purpose: `merge-branch.ts` already reconciles the issue's own `issues/open/<slug>/**` branch delta to the pre-merge control-root version ("the worktree snapshot never wins"), so worktree-side issue-folder dirt is inert by design and does not need to block the deliverable commit.
7. Fix-surface map: three SKILL.md pairs (`implement-issue`, `check-issue`, `merge-issue` × `.claude`/`.codex`), the script payload origin `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/` plus its `.codex` mirror, and stamped repo copies synced via `init-issues/scripts/sync-payload.ts --into <repo-root>` (origin → repo direction, byte-identity asserted).
8. Precedent that the merge-time-only design can work when nothing trips it: `single-cohort-benchmark` merged cleanly with `feat(single-cohort-benchmark): finalize changes` (`0ddfa95e`) authored at merge time. The defect is not that auto-commit never works; it is that the commit point is too late and the refusal makes the late point fail for contract-following issues.

## Judge Synthesis

Both consultants converged on the spine after one rebuttal round plus an operator-requested rebuttal-of-rebuttal. The only fork that survived to synthesis was Fork B's handling of **cross-issue** dirt in `auto-commit-if-dirty.ts`. It resolves on live-script evidence.

- The cross-issue contamination gate already lives at the right layer. `merge-branch.ts:51-60` computes own-vs-cross from the **committed branch delta** (`diff merge-base..branch`), and `runMerge` throws only when that committed set is non-empty (`:89-92`, exercised by the `blocked` fixture at `:207-215`, which commits a cross-issue `state.yaml` onto the branch before the merge refuses it).
- A skip-and-report `auto-commit-if-dirty.ts` stages, by construction, only paths outside `issues/open/**` (the `isIssueLifecyclePath` boundary at `:28-30`). It therefore **cannot** commit a cross-issue path onto the branch. Codex's proposed cross-issue throw guards a leak the primitive structurally cannot produce.
- What the throw would produce is the exact failure this issue exists to remove (`:76-79`), one notch narrower: a single unrelated dirty `issues/open/<other>/**` file would block the deliverable commit — the deliverable being the whole point of the issue. That inverts the floor's purpose (make the reviewed deliverable durable) to enforce worktree tidiness.
- Codex's legitimate concern — the `D-merge` approval floor should surface anomalous cross-issue residue rather than swallow it — is fully served by a prominent report line, not a thrown error. Uncommitted cross-issue dirt is discarded at worktree cleanup and never reaches `main`; the committed-delta gate in `merge-branch.ts` remains the hard stop for anything that did get committed.

Decision: adopt Claude's skip-and-report for the whole `issues/open/**` set (own and cross alike), with Codex's visibility requirement grafted in — the skipped-path report is prominent and `check-issue`'s `D-merge` approval output surfaces it so cross-issue residue is operator-visible, just non-blocking. Every other fork was settled by both sides before synthesis.

## Decision

- **Fork A — both commit points (option c).** `implement-issue` runs the finalize commit immediately before its `I-ready -> C-ready` transition (closes the loss window the moment work is complete and gives `check-issue` a pinned commit to review); `check-issue`'s `D-merge` approval invocation runs it again (the operator's explicitly requested floor, and the only gate every path — including `C-fix` repair re-checks — is guaranteed to cross).
- **Fork B — exclude-and-report the entire `issues/open/**` set; never throw on issue-folder dirt.** `auto-commit-if-dirty.ts` computes eligible deliverable paths (everything outside `issues/open/**`) and skipped issue-folder paths (everything under `issues/open/**`, own and cross alike). It stages and commits only eligible deliverables, reports every skipped issue-folder path on a prominent output line, and creates no commit when the eligible set is empty (no empty finalize commit). The current refuse-all on `issues/open/**` (`:76-79`) is removed; no `state.yaml` carve-out replaces it. The state-authoring invariant is preserved structurally — auto-commit never stages any `issues/open/**` path — and `merge-branch.ts` stays the single hard gate for committed cross-issue deltas.
- **Fork C — keep `transition` control-root-pure.** Skills invoke `auto-commit-if-dirty.ts` as a separate step at the new commit points. `transition` keeps committing only control-root `issues/open/<slug>` paths; its single-commit fixture contract (`lifecycle.ts:850-856`) is unchanged. This reuses the existing primitive and keeps state authority and content finalization decoupled.
- **`merge-issue` NORMALIZE keeps its auto-commit as a residual safety net,** reworded so a clean (already-committed upstream) worktree is the expected case rather than the exception.

## Detailed Checklist

### Workstream 1 — script change: auto-commit exclude-and-report

- [ ] In `init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts` (origin): replace the refuse-all on `issues/open/**` (`:76-79`) with a path split — eligible deliverable paths (outside `issues/open/**`) and skipped issue-folder paths (under `issues/open/**`, own and cross alike). Stage and commit only eligible deliverables; report skipped issue-folder paths on a prominent output line; create no commit when the eligible set is empty. No `state.yaml` carve-out; no cross-issue throw.
- [ ] Extend the script's self-test:
  - deliverable + dirty own `issues/open/<slug>/implementation/plan.md` → commits the deliverable only, reports the skip;
  - deliverable + dirty cross-issue `issues/open/<other>/**` path → commits the deliverable, reports the skip, no throw;
  - only-issue-folder dirt (no eligible deliverable) → no commit, "no eligible deliverable paths" report;
  - preserve the existing clean-worktree, implementation-only-commit, and rename/copy porcelain cases (the current `state.yaml` refusal fixtures at `:109-115` are replaced by the skip-and-report assertions).
- [ ] Mirror the payload change to `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts`.
- [ ] Stamp into this repo via `bun C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework`; verify byte-identity report.

### Workstream 2 — commit-point contract changes (both commit points)

- [ ] `implement-issue/SKILL.md` (`.claude` + `.codex`): after the QA pass and before/with the `C-ready` transition, run the worktree finalize commit (auto-commit primitive, standard finalize message); report the committed file count.
- [ ] `check-issue/SKILL.md` (`.claude` + `.codex`): the `D-merge` approval invocation runs the worktree finalize commit before or atomically with the state advance, reports the commit result, surfaces any skipped issue-folder (including cross-issue) paths in the approval output, and refuses to advance to `D-merge` on commit failure.
- [ ] `merge-issue/SKILL.md` (`.claude` + `.codex`): keep NORMALIZE's auto-commit as the residual safety net; reword so a clean (already-committed) worktree is the expected case, not the exception.
- [ ] Keep all three skill pairs differing only by Claude<->Codex role swaps.

### Workstream 3 — regression preservation

- [ ] Lifecycle state remains authored only at the control root; `transition` fixtures at `lifecycle.ts:842-872` still pass unchanged (or are consciously extended if Fork C touches `transition`).
- [ ] `merge-branch.ts` reconciliation of the issue's own `issues/open/<slug>/**` delta still holds — worktree snapshots of issue folders never win over the control root.
- [ ] `auto-commit-if-dirty.ts --self-test`, `lifecycle.ts --self-test` pass after the change.
- [ ] No skill instructs `git add -A` or `git commit -a` against the main checkout (merge-issue ban preserved).

### Workstream 4 — verification on the live stuck issue

- [ ] With the fixes applied, run `merge-issue automate-pages-deploy`: NORMALIZE (or the upstream commit point) commits the deliverables to `worktree-automate-pages-deploy`, `merge-branch.ts` reports ≥1 commit, the merge lands `.claude/skills/dev-cf-workers-deploy/` in `HEAD`, and FINALIZE/SWEEP complete.
- [ ] Post-merge: `git log` shows the finalize commit on the branch (not only control-root checkpoint commits); the "ancestor of main / 0 commits" misread does not reproduce.

## Acceptance Criteria

- After the operator approves `D-merge` for any issue with a managed worktree, the worktree branch tip contains the implementation deliverables; `git status` in that worktree is clean or shows only skipped `issues/open/**` issue-folder dirt (own or cross), which the approval output reports.
- `bun issues/.scripts/merge-branch.ts <worktree-name>` on an approved issue reports a non-zero commit count and never classifies an unmerged-with-deliverables issue as fast-forward/0-commits.
- `auto-commit-if-dirty.ts` no longer fails outright when the worktree carries dirty `issues/open/<slug>/**` bookkeeping (own or cross-issue) alongside deliverables; it commits the deliverables and reports the skipped issue-folder paths. Its self-test covers own-dirt, cross-issue-dirt, and only-issue-folder-dirt (no empty commit) cases.
- The three lifecycle skill pairs (`implement-issue`, `check-issue`, `merge-issue`) carry the same commit-point contract in `.claude` and `.codex` copies.
- Payload origin, `.codex` payload mirror, and this repo's stamped `issues/.scripts/` copies are byte-identical after sync.
- The live `automate-pages-deploy` issue merges cleanly through the repaired flow with its deliverables present in `HEAD`.

## Done Means

An approved issue's implementation is durably committed on its worktree branch no later than `D-merge` approval, and `merge-issue` merges a real branch delta instead of discovering uncommitted work at merge time.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `issues/.scripts/auto-commit-if-dirty.ts`
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts`

## Doc/Code Tensions

- `implement-issue` QA bookkeeping ("update completed checklist items in the active `implementation/plan.md`", written in the worktree) directly contradicts `auto-commit-if-dirty.ts:76-79`, which refuses the entire commit when any dirty path is under `issues/open/`. Every contract-following issue arrives at merge with an un-auto-committable worktree. Live instance: `M issues/open/automate-pages-deploy/implementation/plan.md` in `issues/worktrees/automate-pages-deploy/`.
- `merge-issue` NORMALIZE presents the dirty-worktree auto-commit as a routine step, but given the tension above it is guaranteed to fail for issues that followed `implement-issue`; the skill prose assumes a success path the shipped script denies.
- `check-issue` approval prose says the approval authorizes "any checkpointing required by that state write" — the operator's intent (per this issue) is that approval also makes the reviewed work durable, which the current wording explicitly excludes.

## Addendum Log

- 2026-06-11: Issue created from operator-reported recurring merge-issue failure with live evidence from the stuck `automate-pages-deploy` merge.
- 2026-06-11: Planning synthesis written. Forks A (both commit points) and C (transition stays control-root-pure) were settled by both consultants pre-synthesis. Fork B resolved on `merge-branch.ts`/`auto-commit-if-dirty.ts` evidence in favor of Claude's exclude-and-report for the whole `issues/open/**` set — Codex's cross-issue throw guards a leak auto-commit structurally cannot produce and would re-introduce a narrower refuse-all that starves the deliverable. Codex's visibility concern grafted in as a prominent skip-report surfaced at `D-merge` approval. `## Decision` finalized; no user choice required.
