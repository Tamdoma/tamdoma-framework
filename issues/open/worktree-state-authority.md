# Seeded Framework Issue

## User Intent Snapshot

The operator wants to keep the current parallel-implementation model:

- Multiple issues may run at the same time.
- Each issue implementation gets its own managed worktree under `issues/worktrees/<slug>/`.
- Implementation code changes are made and committed on that worktree branch.
- The primary checkout remains the coordination surface for issue lifecycle state, review artifacts, planning artifacts, and merge orchestration.
- The worktree branch is merged back into the primary checkout when the issue is approved.

The requested framework fix is not to remove worktrees, not to serialize issue work, and not to move all implementation into the primary checkout. The requested fix is to prevent copied worktree issue artifacts from becoming a second lifecycle authority.

## Observed Symptom

During review and repair of an issue implementation, three related stale-authority problems appeared:

1. The primary checkout held the authoritative issue state and review addendum, while the active implementation worktree also contained a copied `issues/open/<slug>/state.yaml` from the moment the worktree branch was created.
2. That worktree-local `state.yaml` remained stale after primary lifecycle transitions moved the issue forward.
3. A repair pass treated the stale worktree copy as something to reconcile, and a worktree commit ended up including a lifecycle-state file under `issues/open/<slug>/state.yaml` alongside implementation code.

The immediate incident was low severity because it was found before merge, but the behavior is systemic. A normal managed worktree is a full checkout, so it naturally contains `issues/open/...` files from branch creation time. Current scripts and skill text do not make that copied issue folder unambiguously inert. Some workflows say to use the primary checkout for control duties, while other scripts and review wording still inspect, stage, or reconcile worktree-local issue artifacts.

The result is a split-brain lifecycle surface:

- primary checkout issue state says one thing,
- worktree-local copied issue state may say another,
- merge or auto-commit tooling can accidentally carry the copied lifecycle state as if it were implementation work.

This undermines the intended parallel worktree model. Worktrees are meant to isolate implementation diffs, not fork the issue lifecycle ledger.

## Expected Behavior

The framework should preserve parallel worktrees while enforcing one lifecycle authority:

- The primary checkout is the single control root for all issue lifecycle artifacts.
- Managed issue worktrees are implementation roots only.
- `issues/open/**`, root seed reports, `state.yaml`, `SERIES.md`, `planning/**`, `implementation/plan.md`, and review addenda inside a worktree checkout are copied context at most, not authoritative lifecycle state.
- Issue phase reads, issue phase writes, review addendum writes, approval transitions, and merge readiness decisions always resolve through the primary checkout.
- Worktree branches should not commit lifecycle artifacts under `issues/open/**` as part of implementation commits.
- Merge should fail or route back before merging if a worktree branch contains unauthorized lifecycle-artifact changes.
- Worktree-local issue artifacts may exist because a worktree is a full checkout, but framework tools should treat them as inert snapshots unless an explicit cleanup step removes the whole worktree after merge.

The framework should make this invariant visible in code and skill instructions, so agents do not need to infer it ad hoc during each review.

## Violated Framework Intent

The framework already distinguishes issue lifecycle authority from worktree implementation mechanics:

- The configured issue lifecycle phase is the authoritative value in `issues/open/<slug>/state.yaml` or a series master `state.yaml`.
- Managed worktrees exist so implementation work can happen outside the primary checkout and later merge back.
- Merge workflow is intended to run from the primary checkout, resolve a managed worktree, merge its branch, then clean up issue folders and the worktree in a controlled order.

The violated intent is that there should be one lifecycle ledger even when there are many implementation worktrees.

Current behavior weakens that intent because a managed worktree contains a normal tracked copy of `issues/open/**`, and tooling does not consistently declare or enforce that the worktree copy is non-authoritative. The worktree branch can therefore accumulate changes to lifecycle files, and a generic auto-commit can stage them.

## Why This Is Framework-Owned

This is framework-owned because the failure is caused by framework lifecycle mechanics, not by a consumer application:

- Worktree creation is performed by the framework's managed worktree scripts.
- Lifecycle state parsing and writing are framework responsibilities.
- `implement-issue`, `check-issue`, and `merge-issue` define the agent workflow contract.
- Merge and auto-commit helpers decide which dirty worktree files become branch commits.
- The issue lifecycle convention decides which checkout is authoritative for `state.yaml` and review addenda.

A consumer project cannot reliably fix this locally without forking the framework workflow. The framework must encode the authority boundary once so every issue skill and helper applies it consistently.

## Broken Systemic Contract

The broken systemic contract is:

> A managed issue worktree is an implementation root, not an issue lifecycle control root.

Today that contract is not explicit enough and not enforced mechanically.

The framework needs a durable distinction between:

- **control root**: the primary checkout that owns issue lifecycle state, issue folders, planning and implementation plans, review addenda, series state, approval transitions, and merge cleanup decisions.
- **implementation root**: the managed worktree checkout that owns code/doc/config implementation changes for one issue branch.

Without this distinction, any command running from inside a worktree can accidentally treat the worktree's copied `issues/open/**` files as live lifecycle state. Any command auto-committing dirty worktree contents can accidentally commit those files. Any merge workflow can then import stale lifecycle artifacts back into main.

The broken contract has three concrete forms:

1. **Read ambiguity**: issue skills and helpers can read `state.yaml` from the active checkout rather than from the primary control root.
2. **Write ambiguity**: lifecycle writes can update a worktree-local state file when the intended target is the primary control root.
3. **Commit ambiguity**: worktree auto-commit and merge preparation can stage `issues/open/**` changes even though those are lifecycle artifacts, not implementation deliverables.

## Scope Of The Framework Problem

In scope:

- Define the primary checkout as the lifecycle control root for standalone issues and series issues.
- Define managed worktrees as implementation roots that may contain stale copied lifecycle artifacts.
- Add or update helper behavior so lifecycle reads/writes resolve to the control root when needed.
- Prevent dirty-worktree auto-commit from staging unauthorized lifecycle artifacts.
- Make merge review fail fast if a worktree branch modifies `issues/open/**` or other lifecycle-owned issue artifacts outside the explicitly allowed merge cleanup path.
- Update issue skills so agents consistently use primary for issue-state and review-artifact duties while using the worktree for implementation diffs.
- Add fixture or self-test coverage for the authority boundary.

Out of scope:

- Removing managed worktrees.
- Serializing issue implementation.
- Moving implementation edits back into the primary checkout.
- Making the worktree the lifecycle source of truth.
- Broad redesign of issue phases.
- App-specific cleanup.
- Any policy that prevents multiple issue branches from being active at once.

## Recommended Direction

Introduce an explicit control-root versus implementation-root contract across the issue lifecycle.

Recommended implementation direction:

1. Add a small resolver in the lifecycle helper layer that can identify the primary control root from either the primary checkout or a managed worktree path. It should use configured `worktree_root` and the git worktree list rather than hardcoded path assumptions where possible.
2. Update lifecycle-state reads and writes used by issue skills so issue phase, review addenda, and approval transitions target the control root. Implementation file inspection still targets the implementation root.
3. Update `implement-issue`, `check-issue`, and `merge-issue` skill text to use precise language:
   - primary checkout = control root,
   - managed worktree = implementation root,
   - worktree issue artifacts = inert copied context,
   - do not repair stale worktree lifecycle state by committing it.
4. Update `auto-commit-if-dirty.ts` so it does not blindly `git add .` in a managed worktree. It should either:
   - exclude lifecycle-owned paths such as `issues/open/**` by default, or
   - fail with a clear error when such paths are dirty, requiring the control-root workflow to handle them.
5. Update merge normalization so a worktree branch that changes lifecycle-owned issue artifacts is rejected before merge unless the change is part of an explicitly allowed cleanup operation performed from the primary checkout.
6. Add tests or fixture checks covering:
   - a stale worktree-local `issues/open/<slug>/state.yaml` does not affect phase gating,
   - a lifecycle transition from inside or alongside a worktree writes only the primary control root,
   - auto-commit refuses or excludes `issues/open/**` changes in a worktree,
   - merge refuses a branch that tries to bring copied lifecycle state back into main,
   - parallel worktrees for separate issue slugs remain valid implementation roots.

The intended end state is not "no copied issue folder exists in the worktree." A full git checkout may still contain the copied folder. The intended end state is "framework tools never treat that copied folder as lifecycle truth."

## Acceptance Criteria

- The framework documentation and issue skills define the control-root versus implementation-root boundary in consistent terms.
- Running an implementation from a managed worktree still edits and commits implementation files on the worktree branch.
- Issue phase reads and writes always use the primary checkout's `issues/open/<slug>/state.yaml` or series state, even when a managed worktree exists.
- Review addenda and implementation-plan bookkeeping are written to the primary issue folder, not to the worktree copy.
- Worktree-local copied issue artifacts are explicitly described as inert snapshots or context.
- `auto-commit-if-dirty.ts` no longer stages all dirty files with `git add .` when lifecycle-owned issue artifacts are dirty in the worktree.
- Merge preparation rejects or routes back any worktree branch that contains unauthorized changes under `issues/open/**`.
- A fixture or self-test demonstrates that a stale worktree-local `state.yaml` cannot influence review, implementation, or merge phase decisions.
- A fixture or self-test demonstrates that a branch with implementation changes plus copied lifecycle-state changes is blocked or cleaned before merge.
- Existing support for multiple parallel issue worktrees remains intact.

## Constraints And Exclusions

- Do not remove the managed worktree workflow.
- Do not require all implementation work to happen in the primary checkout.
- Do not make worktree-local issue state authoritative.
- Do not silently synchronize lifecycle state into every worktree as the primary fix; synchronization can hide the authority bug and still leaves multiple writable ledgers.
- Do not allow `git add .` style helper behavior to commit lifecycle artifacts from the implementation root.
- Do not broaden this issue into a complete merge-workflow redesign.
- Do not change the meaning of lifecycle phases except as needed to clarify their control root.
- Do not make app-specific assumptions.

## Sanitized Evidence Summary

The defect surfaced during a framework issue repair flow using a managed issue worktree. The primary checkout held the authoritative issue `state.yaml` and review plan. The managed worktree also contained a copied issue folder with a stale `state.yaml`. A review found that stale worktree state as a low-severity merge risk. The repair pass reconciled it, but that reconciliation itself demonstrated the systemic issue: the worktree-local lifecycle artifact had become important enough to inspect and commit.

Relevant live-surface observations:

- The issue lifecycle docs say the authoritative lifecycle phase is the value in `issues/open/<slug>/state.yaml`.
- The reference index identifies `issues/.scripts/lifecycle.ts` as the project-local lifecycle module and `issues/config.yaml` as lifecycle configuration; active issue data lives under `issues/open/`.
- `create-worktree.ts` creates a normal git worktree branch from `HEAD`, so the worktree naturally receives a copy of the current `issues/open/**` tree.
- `auto-commit-if-dirty.ts` currently stages dirty worktree contents with `git add .`, which can include copied lifecycle artifacts.
- `merge-issue` is documented to run from primary, but it also checks that paired folders exist in both checkouts and says removing the worktree does not substitute for handling the worktree-copy issue folder explicitly. This language acknowledges the copied folder but does not fully de-authorize it.
- `check-issue` currently contains reconciliation language for main/worktree issue-folder drift, which can encourage agents to treat worktree-local lifecycle state as a live artifact instead of inert context.

This evidence is framework-level and portable. The problem is not tied to any consumer app file.

## Framework Context Anchors

### Skills

- `~/.codex/skills/implement-issue/SKILL.md` - consulted for the current worktree implementation contract, including "implementation edits against the active issue worktree" and primary-checkout synchronization wording.
- `~/.codex/skills/check-issue/SKILL.md` - consulted for review-state handling, main/worktree drift reconciliation language, and review addendum persistence rules.
- `~/.codex/skills/merge-issue/SKILL.md` - consulted for merge normalization, primary-checkout merge execution, worktree auto-commit, and worktree-copy issue-folder handling.

### Documentation

- `.claude/docs/reference-index.md` - consulted as the configured lookup surface; relevant root artifact rows identify `issues/.scripts/lifecycle.ts` and `issues/config.yaml`, and workflow rows identify merge residue classification surfaces.
- `.claude/docs/llm-context.md` - consulted for issue lifecycle vocabulary, especially that issue lifecycle phase is authoritative in `issues/open/<slug>/state.yaml`.
- `.claude/docs/framework-overview.md` - consulted for durable lifecycle law versus mutable live issue data under `issues/open/`.

### Workflow

- `.claude/workflow/scripts/classify-merged-issue-roots.ts` - identified through the reference index and search output as merge-residue classification logic that considers live worktrees and issue roots.
- `.claude/workflow/scripts/audit-reference-index-drift.ts` - identified through the reference index and search output as a managed-worktree-aware pre-merge audit surface.

### Principles

- None consulted.

### Root Artifacts

- `issues/config.yaml` - parsed through `readConfig`; grounding is active with configured `index` and `docs`.
- `issues/.scripts/lifecycle.ts` - consulted for `activeIssuesRoot`, issue and series state writers, managed worktree resolution, and series approval behavior.
- `issues/.scripts/create-worktree.ts` - consulted; creates or reuses a managed git worktree branch from the current checkout.
- `issues/.scripts/auto-commit-if-dirty.ts` - consulted; currently stages all dirty worktree contents with `git add .`.
- `issues/.scripts/resolve-worktree.ts` - consulted; resolves a configured managed worktree by name.
- `issues/.scripts/merge-branch.ts` - consulted; merges the configured managed worktree branch into the current branch.

## Doc/Code Tensions

- **T1 - Worktree implementation root vs lifecycle control root (diverged).** Skill text says implementation edits belong in the active issue worktree and the primary checkout is used for defined issue-state synchronization duties, but the live helper layer does not expose a strong control-root abstraction. Lifecycle helpers accept an `execRoot`, so the same writer can update the worktree copy when called from the worktree.
- **T2 - Auto-commit helper vs lifecycle authority (diverged).** Merge workflow relies on auto-committing dirty worktree changes, while `auto-commit-if-dirty.ts` stages everything with `git add .`. That behavior is too broad for a model where worktree branches should carry implementation changes but not copied lifecycle artifacts under `issues/open/**`.
- **T3 - Drift reconciliation language vs inert worktree issue artifacts (diverged).** Review wording asks agents to reconcile issue-folder drift between main and the active worktree copy. That can be appropriate for legacy prefix migration, but it conflicts with the desired invariant that worktree-local copied lifecycle state is not authoritative and should not be repaired by committing it as implementation state.
- **T4 - Merge acknowledgement of worktree-copy issue folder vs missing prohibition (diverged).** Merge instructions acknowledge that removing the worktree is not a substitute for handling the worktree-copy issue folder, but they do not provide a hard rule that unauthorized `issues/open/**` changes on a worktree branch must block before merge.
