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

## Decision Framing

- Fork A — where does the durable worktree commit happen? Options: (a) end of every `implement-issue` pass (before/with the `C-ready` transition); (b) the `check-issue` `D-merge` approval invocation (the operator's explicitly requested floor); (c) both (a) and (b); (d) keep merge-time-only but repair the refusal. The operator's request fixes the floor at (b); whether to also commit at (a) is open.
- Fork B — `auto-commit-if-dirty.ts` lifecycle-path handling: keep refuse-all (current), or exclude `issues/open/**` paths from the commit and report them as left-behind, or refuse only `state.yaml` paths while committing other issue artifacts. The state-authoring protection (no lifecycle state authored from worktrees) must survive whichever option lands.
- Fork C — commit mechanism: extend the `lifecycle.ts` `transition` verb to also finalize-commit the worktree when one exists, or keep `transition` control-root-pure and have the skills invoke `auto-commit-if-dirty.ts` at the new call points. The second option reuses the existing primitive and keeps `transition`'s contract unchanged.

## Detailed Checklist

### Workstream 1 — script change: auto-commit lifecycle-path handling

- [ ] Decide Fork B and implement in `init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts` (origin), preserving the protection against authoring lifecycle `state.yaml` from a worktree.
- [ ] Extend the script's self-test with a mixed-dirt fixture: deliverable file + dirty `issues/open/<slug>/implementation/plan.md`; assert deliverables commit and the chosen lifecycle-path behavior holds.
- [ ] Mirror the payload change to `C:/Users/ijura/.codex/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts`.
- [ ] Stamp into this repo via `bun C:/Users/ijura/.claude/skills/init-issues/scripts/sync-payload.ts --into D:/Code/Tamdoma/tamdoma-framework`; verify byte-identity report.

### Workstream 2 — commit-point contract changes (per Fork A decision)

- [ ] `check-issue/SKILL.md` (`.claude` + `.codex`): the `D-merge` approval invocation runs the worktree finalize commit (auto-commit primitive with the standard finalize message) before or atomically with the state advance, and reports the commit result in the approval output.
- [ ] If Fork A includes implement-time commit: `implement-issue/SKILL.md` (`.claude` + `.codex`): after QA pass and before/with the `C-ready` transition, run the worktree finalize commit; report the committed file count.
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

- After the operator approves `D-merge` for any issue with a managed worktree, the worktree branch tip contains the implementation deliverables; `git status` in that worktree is clean or shows only deliberately-left lifecycle-path dirt per the Fork B decision.
- `bun issues/.scripts/merge-branch.ts <worktree-name>` on an approved issue reports a non-zero commit count and never classifies an unmerged-with-deliverables issue as fast-forward/0-commits.
- `auto-commit-if-dirty.ts` no longer fails outright when the worktree carries dirty `issues/open/<slug>/**` bookkeeping alongside deliverables; its self-test covers this case.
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
