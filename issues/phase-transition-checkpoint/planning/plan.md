# Planning Brief

Imported seed: `issues/phase-transition-checkpoint.md`

## User Intent Snapshot

Requested change: Make every durable lifecycle phase transition also checkpoint the work it represents by committing the issue-artifact and `state.yaml` changes in the correct checkout, with a best-effort off-machine push when the transition runs on a managed `worktree-<slug>` branch.

Outcome sought: A long planning-through-implementation arc leaves a per-phase commit trail instead of one giant uncommitted diff that only lands at `merge-issue`. In-progress work is durably captured step by step and backed up off-machine when a worktree is in play.

Why this matters now: The lifecycle frames `state.yaml` advances as the durable steps of an issue, but today those advances persist only one YAML value. All consultant positions, rebuttals, synthesized plans, and implementation edits accumulate uncommitted in the managed worktree for the whole life of an issue, with zero durable checkpoint and zero off-machine backup until `D-merge`.

Constraints and exclusions: Do not change `merge-issue`'s existing commit-and-push behavior. Never auto-push the shared `main` branch mid-issue. No broad try/catch or success-shaped error handling: a failed local commit must fail loudly with context; best-effort push must surface a precise status rather than swallow it. The self-test / fixture lane must not push to a real remote. The change must land byte-identically in the `~/.claude/skills/` and `~/.codex/skills/` payload copies and prose, so Claude and Codex behave the same.

Decision trigger: Planning is complete when both consultants agree on (a) where the checkpoint primitive lives, (b) how the commit targets the correct checkout(s) when a worktree is active, (c) the exact push-status vocabulary, and (d) the self-test strategy that proves commit behavior without a remote.

## Scope

This is a global user-skill issue. The fix surface is the two global skill trees, `~/.claude/skills/` and `~/.codex/skills/`, not this consuming repository. This repo's `issues/.scripts/lifecycle.ts` is a stamped consumer mirror that is re-stamped through the normal framework-update path; it is verified byte-identical to both payload copies as of this brief.

In scope, applied identically in both `~/.claude/skills/` and `~/.codex/skills/`:

- A deterministic checkpoint bound to the pre-merge lifecycle transitions owned by `consult-issue`, `implement-issue`, and `check-issue`.
- The lifecycle module writer surface in the `init-issues` payload (`init-issues/payload/issues/.scripts/lifecycle.ts`), stamped into consumers as `issues/.scripts/lifecycle.ts`.
- Parity of both the payload script change and the transition prose across the two trees.

## Non-Goals

- `merge-issue`'s existing commit-and-push behavior at `D-merge` (`auto-commit-if-dirty.ts`, `merge-branch.ts`, and the `## Automatic Actions` push). It already works and is not the gap.
- Any consumer-application remediation. No application code, path, or behavior is involved.
- New rebuttal-of-rebuttal debate rounds or scope beyond the checkpoint primitive and its three skill call sites.

## Deliverables

- A `transition` capability in the payload `lifecycle.ts` that performs the existing guarded state write (`writeIssuePhase` for standalone roots, `transitionSeriesLeaf` for series leaves) and then stages and commits the resulting change, with an agent-supplied commit message, plus a best-effort worktree push.
- Updated transition-step prose in `consult-issue`, `implement-issue`, and `check-issue` that routes each durable state advance through the new capability.
- Byte-identical payload script across both trees; parallel prose edits in all three skills across both trees.
- Self-test coverage of the new commit behavior through the fixture lane with no real-remote push.

## Inputs Reviewed

- `issues/phase-transition-checkpoint.md` (the imported seed report) — source of intent, symptom, expected behavior, recommended direction, acceptance criteria, constraints.
- Live `issues/.scripts/lifecycle.ts` — module writers `writeIssuePhase`, `transitionSeriesLeaf`, `createIssueState`, `createSeriesState`; the existing `advance` CLI verb and its `advanceSeriesLeafForApproval` dual-checkout write; `listManagedWorktrees` / `resolveManagedWorktree`; `runSelfTest` fixture harness (`createFixtureRepo`, `execGit`).
- Live `issues/.scripts/auto-commit-if-dirty.ts` — existing stage-all-and-commit primitive (worktree-by-name, no push).
- Live `issues/.scripts/merge-branch.ts` and `resolve-worktree.ts` — existing merge/resolve surfaces.
- `~/.claude/skills/{consult-issue,implement-issue,check-issue,merge-issue,init-issues}/SKILL.md` and the `~/.codex/skills/` mirrors — current transition prose and `merge-issue`'s push posture.
- `.claude/docs/reference-index.md` — configured grounding index (does not index the issue-lifecycle subsystem; see Doc/Code Tensions).

## Inherited Agreements

None. This is the first planning pass on a freshly imported seed.

## Findings

1. **The gap is real and precisely located.** Every pre-merge transition writes only `state.yaml` through the module writer. `lifecycle.ts` contains no `git add`/`commit`/`push` on any transition path; its only git calls (`execGit`/`execGitText`) build and drive fixtures inside `runSelfTest`. Git add/commit/push lives only in `merge-issue` (via `auto-commit-if-dirty.ts`, `merge-branch.ts`, and the `## Automatic Actions` push).
2. **A dual-checkout write precedent already exists.** The `advance` CLI verb (`advanceSeriesLeafForApproval`) already performs a guarded state write in the main root and then resolves the managed worktree and repeats the write there. The new `transition` capability should follow this same shape, not invent a parallel one.
3. **A commit primitive already exists but does not fit as-is.** `auto-commit-if-dirty.ts` stages-all-and-commits, but only for a worktree resolved by name, and it never pushes. The new checkpoint needs to commit in the correct checkout (worktree when active, else `main`) and conditionally push. Reuse vs. reshape vs. add-new is an open decision (Fork A).
4. **Push vocabulary in the live host is four statuses, not three.** `merge-issue`'s `## Automatic Actions` reports `pushed` / `blocked` / `unavailable` / `no remote configured`. The seed's acceptance criteria enumerate only `pushed` / `blocked` / `no remote configured` while also saying "mirror merge-issue's existing push posture." To genuinely mirror the host, the checkpoint should reuse the four-status vocabulary (Fork B).
5. **The main-checkout state mirror needs explicit handling.** The skills write `state.yaml` in both the main checkout and the active worktree copy. If the checkpoint commits only the worktree, the main checkout is left with a dirty same-issue `state.yaml`. `merge-issue`'s NORMALIZE step stops when `main` carries foreign (other-issue) uncommitted changes it cannot attribute — so an uncommitted main-side state mirror for an in-flight issue can block a *different* issue's merge. The checkpoint must therefore also commit the main-side `state.yaml` mirror locally (no push) when a worktree is active (Fork C).
6. **Self-test must prove commit, not push.** `createFixtureRepo` builds a remoteless git repo and already drives `execGit`. The new commit behavior is exercisable end-to-end through fixtures; push must be structurally guarded so the fixture lane never reaches a real remote.

## Decision Framing

The seed's recommended direction is sound at the macro level: a single deterministic checkpoint surface in the payload `lifecycle.ts`, with the three skills pointed at it and agent-authored commit messages. The planning decisions that remain are the host-fit details captured as forks below; each must be resolved before implementation planning begins.

- **Fork A — Where does the commit logic live, and does it reuse `auto-commit-if-dirty.ts`?** Options: (1) a new `transition` verb in `lifecycle.ts` with inline stage/commit/push helpers, reusing `listManagedWorktrees`/`resolveManagedWorktree`; (2) extend `auto-commit-if-dirty.ts` into a shared exported commit helper that both `transition` and `merge-issue` consume. Leaning toward option 1 for the commit driver (the `advance` verb is the established precedent for a guarded-write CLI command) while extracting any genuinely shared git helper rather than duplicating it.
- **Fork B — Push-status vocabulary.** Resolve toward the live `merge-issue` four-status set (`pushed` / `blocked` / `unavailable` / `no remote configured`) so the host stays consistent, treating the seed's three-status list as illustrative rather than authoritative.
- **Fork C — Main-side state mirror.** Decide whether the checkpoint commits the main-checkout `state.yaml` mirror (local, no push) in the same transition. Evidence from `merge-issue` NORMALIZE favors committing it to avoid blocking other issues' merges.
- **Fork D — One CLI verb vs. extending `advance`.** Decide whether the checkpoint is a new `transition` verb covering both standalone and series leaves, or whether `advance` (today series-only, approval-only) is generalized. Leaning toward a distinct `transition` verb so the existing approval-gated `advance` semantics are not disturbed.

## Detailed Checklist

### Workstream 1 — Payload `lifecycle.ts` checkpoint primitive (both trees)

- [ ] Add a `transition` CLI verb that accepts the target identity (standalone slug or `series leaf`), the destination phase, and an agent-authored commit message.
- [ ] Perform the guarded state write through `writeIssuePhase` (standalone) or `transitionSeriesLeaf` (series leaf), preserving the illegal-transition guard, `created`-timestamp preservation, and series-vs-physical assertions unchanged.
- [ ] Resolve the active managed worktree via `resolveManagedWorktree`; stage and commit the issue-artifact plus `state.yaml` change in that worktree when present, otherwise in the `main` checkout.
- [ ] When a worktree is active, also commit the main-checkout `state.yaml` mirror locally (no push) [pending Fork C].
- [ ] Mandatory local commit fails loudly with full context (target, phase, checkout path) on failure — no swallow, no success-shaped catch.
- [ ] Attempt push only on a managed `worktree-<slug>` branch; report `pushed` / `blocked` / `unavailable` / `no remote configured` [vocabulary pending Fork B]; never fail the transition on push outcome; never push from a `main`-checkout standalone transition.
- [ ] Reuse existing helpers (`listManagedWorktrees`, `resolveManagedWorktree`, `branchForSlug`, `readConfig`) rather than adding parallel resolution paths.

### Workstream 2 — Skill transition prose (both trees)

- [ ] `consult-issue`: route the `P-draft -> P-synth`, `P-synth -> I-draft`, `I-draft -> I-synth`, `I-synth -> I-ready` advances through the new capability with a prose commit message; keep the "write in both the main checkout and the active worktree copy" rule intact.
- [ ] `implement-issue`: route the `I-ready -> C-ready` advance through the new capability.
- [ ] `check-issue`: route the `C-ready -> C-fix` and `C-fix -> C-ready` advances through the new capability; leave the existing terminal `C-ready/C-fix -> D-merge` approval-commit behavior unchanged (it is out of scope).
- [ ] Apply the identical prose edit to each skill's copy in both trees.

### Workstream 3 — Self-test and parity

- [ ] Extend `runSelfTest` to cover the `transition` commit path through `createFixtureRepo` (remoteless), asserting a commit is produced capturing artifact + `state.yaml` and that `created` is preserved.
- [ ] Structurally guarantee the fixture lane never attempts a real-remote push (assert `no remote configured` / skip).
- [ ] Verify `lifecycle.ts --self-test` passes after the change.
- [ ] Verify the payload `lifecycle.ts` is byte-identical across `~/.claude/skills/` and `~/.codex/skills/`.
- [ ] Verify the three skills' transition prose is present and parallel in both trees.

### Preservation constraints (must not regress)

- [ ] Illegal-transition guard, `created`-timestamp preservation, and series-vs-physical assertions in the module writers are unchanged.
- [ ] `merge-issue`'s commit-and-push behavior is untouched.
- [ ] The shared `main` branch is never auto-pushed mid-issue.
- [ ] No real-remote push in self-test / fixtures.

## Acceptance Criteria

- Each pre-merge phase transition (`P-draft` through the `C-ready`/`C-fix` loop) produces exactly one commit capturing the issue-artifact plus `state.yaml` change, with an agent-authored prose message.
- The commit lands in the correct checkout: the active managed worktree when one exists, otherwise the `main` checkout for standalone issues.
- On a managed `worktree-<slug>` branch the transition attempts a best-effort push and reports its status without failing the transition.
- A transition on the `main` checkout commits locally and does not push.
- The existing illegal-transition guard, `created`-timestamp preservation, and series-vs-physical assertions in the module writers are unchanged.
- The `transition` capability is byte-identical in the `~/.claude/skills/` and `~/.codex/skills/` `init-issues` payloads, and the transition-step prose edits are present in `consult-issue`, `implement-issue`, and `check-issue` in both trees; `lifecycle.ts --self-test` still passes with the new behavior covered by the fixture lane (no push to a real remote in self-test).

## Done Means

The four planning forks are resolved with host-grounded evidence, the canonical brief records the chosen checkpoint shape, and both consultants plus the synthesis agree the brief is execution-ready for implementation planning.

## Addendum Log

- Imported from `issues/phase-transition-checkpoint.md` and translated into the canonical planning brief.

## Framework Anchors

### Skills

- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` (and the `~/.codex/skills/` mirror) — module writers, `advance` verb, worktree resolution, self-test harness; the byte-identical edit surface.
- `~/.claude/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts` — existing stage-and-commit primitive.
- `~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/implement-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md` — transition-step prose call sites (with `~/.codex/skills/` mirrors).
- `~/.claude/skills/merge-issue/SKILL.md` — the out-of-scope but precedent commit-and-push posture (`## Automatic Actions` four-status push).

### Documentation

- `.claude/docs/reference-index.md` — configured grounding index consulted this turn.

### Workflow

- None consulted this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/phase-transition-checkpoint.md` — the imported seed report this brief is derived from.

## Doc/Code Tensions

- The seed's acceptance criteria enumerate the push statuses `pushed` / `blocked` / `no remote configured`, while the live `merge-issue` SKILL.md `## Automatic Actions` reports four statuses, adding `unavailable`. The seed also says to "mirror merge-issue's existing push posture." The brief resolves this toward the live four-status vocabulary (Fork B) so the host stays internally consistent.
- The configured grounding index (`.claude/docs/reference-index.md`) and configured docs (`llm-context.md`, `framework-overview.md`) index the SEO/PBN skill framework and do not cover the issue-lifecycle subsystem (`consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `init-issues`, or `issues/.scripts/`). Grounding for this issue therefore came from the live lifecycle scripts and skill SKILL.md surfaces rather than the configured grounding docs.
