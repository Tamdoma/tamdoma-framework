# Planning Brief

Imported seed: `issues/phase-transition-checkpoint.md`

## User Intent Snapshot

Requested change: Make every durable lifecycle phase transition also checkpoint the work it represents by committing the issue-artifact and `state.yaml` changes in the correct checkout, with a best-effort off-machine push when the transition runs on a managed `worktree-<slug>` branch.

Outcome sought: A long planning-through-implementation arc leaves a per-phase commit trail instead of one giant uncommitted diff that only lands at `merge-issue`. In-progress work is durably captured step by step and backed up off-machine when a worktree is in play.

Why this matters now: The lifecycle frames `state.yaml` advances as the durable steps of an issue, but today those advances persist only one YAML value. All consultant positions, rebuttals, synthesized plans, and implementation edits accumulate uncommitted in the managed worktree for the whole life of an issue, with zero durable checkpoint and zero off-machine backup until `D-merge`.

Constraints and exclusions: Do not change `merge-issue`'s existing commit-and-push behavior. Never auto-push the shared `main` branch mid-issue. No broad try/catch or success-shaped error handling: a failed local commit must fail loudly with context; best-effort push must surface a precise status rather than swallow it. The self-test / fixture lane must not push to a real remote. The change must land byte-identically in the `~/.claude/skills/` and `~/.codex/skills/` payload copies and prose, so Claude and Codex behave the same.

Decision trigger: Planning is complete when both consultants agree on (a) where the checkpoint primitive lives, (b) how the commit targets the correct checkout(s) when a worktree is active, (c) the exact push-status vocabulary, and (d) the self-test strategy that proves commit behavior without a remote. All four are now resolved (see `## Synthesis Decision`).

## Scope

This is a global user-skill issue. The fix surface is the two global skill trees, `~/.claude/skills/` and `~/.codex/skills/`, not this consuming repository. This repo's `issues/.scripts/lifecycle.ts` is a stamped consumer mirror that is re-stamped through the normal framework-update path; it is verified byte-identical to both payload copies as of this brief.

In scope, applied identically in both `~/.claude/skills/` and `~/.codex/skills/`:

- A deterministic checkpoint bound to the pre-merge lifecycle transitions owned by `consult-issue`, `implement-issue`, and `check-issue`.
- The lifecycle module writer surface in the `init-issues` payload (`init-issues/payload/issues/.scripts/lifecycle.ts`), stamped into consumers as `issues/.scripts/lifecycle.ts`.
- Parity of both the payload script change and the transition prose across the two trees.

## Non-Goals

- `merge-issue`'s existing commit-and-push behavior at `D-merge` (`auto-commit-if-dirty.ts`, `merge-branch.ts`, and the `## Automatic Actions` push). It already works and is not the gap.
- Any consumer-application remediation. No application code, path, or behavior is involved.
- Scope beyond the checkpoint primitive and its three skill call sites.

## Deliverables

- A `transition` CLI verb in the payload `lifecycle.ts` that performs the existing guarded state write (`writeIssuePhase` for standalone roots, `transitionSeriesLeaf` for series leaves) and then stages and commits the resulting change, with an agent-supplied commit message, plus a best-effort worktree push.
- Updated transition-step prose in `consult-issue`, `implement-issue`, and `check-issue` that routes each durable state advance through the new verb.
- Byte-identical payload script across both trees; parallel prose edits in all three skills across both trees.
- Self-test coverage of the new commit behavior through the fixture lane with no real-remote push, exercising the three-case staging matrix below.

## Inputs Reviewed

- `issues/phase-transition-checkpoint.md` (the imported seed report) — source of intent, symptom, expected behavior, recommended direction, acceptance criteria, constraints.
- Live `issues/.scripts/lifecycle.ts` — module writers `writeIssuePhase`, `transitionSeriesLeaf`, `createIssueState`, `createSeriesState`; the existing `advance` CLI verb and its `advanceSeriesLeafForApproval` dual-checkout write; `listManagedWorktrees` / `resolveManagedWorktree`; `branchForSlug`; `runSelfTest` fixture harness (`createFixtureRepo`, `execGit` / `execGitText`).
- Live `issues/.scripts/auto-commit-if-dirty.ts` — existing stage-all-and-commit primitive (worktree-by-name, `git add .`, `execSync` string interpolation, no push).
- Live `issues/.scripts/merge-branch.ts` and `resolve-worktree.ts` — existing merge/resolve surfaces.
- `~/.claude/skills/{consult-issue,implement-issue,check-issue,merge-issue,init-issues}/SKILL.md` and the `~/.codex/skills/` mirrors — current transition prose and `merge-issue`'s push posture.
- `.claude/docs/reference-index.md` — configured grounding index (does not index the issue-lifecycle subsystem; see Doc/Code Tensions).

## Inherited Agreements

None. This is the first planning pass on a freshly imported seed.

## Findings

1. **The gap is real and precisely located.** Every pre-merge transition writes only `state.yaml` through the module writer. `lifecycle.ts` contains no `git add`/`commit`/`push` on any transition path; its only git calls (`execGit`/`execGitText`) build and drive fixtures inside `runSelfTest`. Git add/commit/push lives only in `merge-issue` (via `auto-commit-if-dirty.ts`, `merge-branch.ts`, and the `## Automatic Actions` push).
2. **A dual-checkout write precedent already exists.** The `advance` CLI verb (`advanceSeriesLeafForApproval`) already performs a guarded state write in the main root and then resolves the managed worktree and repeats the write there. The new `transition` verb follows this same shape rather than inventing a parallel one.
3. **A commit primitive already exists but does not fit as-is.** `auto-commit-if-dirty.ts` stages-all-and-commits, but only for a worktree resolved by name, and it never pushes; it builds commands by interpolating into a shell string. The new checkpoint needs to commit in the correct checkout (worktree when active, else `main`), stage by checkout type, conditionally push, and run git through arg arrays — so it is a new verb that reuses `lifecycle.ts` helpers, not a reuse of this script.
4. **Push vocabulary in the live host is four statuses, not three.** `merge-issue`'s `## Automatic Actions` reports `pushed` / `blocked` / `unavailable` / `no remote configured`. The seed's acceptance criteria enumerate only `pushed` / `blocked` / `no remote configured` while also saying "mirror merge-issue's existing push posture." The brief mirrors the host's four statuses.
5. **The main-checkout state mirror needs explicit handling.** The skills write `state.yaml` in both the main checkout and the active worktree copy. If the checkpoint commits only the worktree, the main checkout is left with a dirty same-issue `state.yaml`. `merge-issue`'s NORMALIZE step stops when `main` carries foreign (other-issue) uncommitted changes it cannot attribute — so an uncommitted main-side state mirror for an in-flight issue can block a *different* issue's merge. The checkpoint therefore also commits the main-side `state.yaml` mirror locally (no push) when a worktree is active.
6. **Staging breadth is the load-bearing detail, and it is conditioned on checkout type.** The issue's real implementation edits live outside `issues/` (in `.claude/hooks/`, `.claude/skills/`, etc.), so an issue-root-only stage would checkpoint plans while silently dropping the code — re-creating the failure mode at `I-ready → C-ready`. Broad `git add .` is the host-consistent choice *inside a managed worktree*, where the one-issue-per-`worktree-<slug>` invariant makes every dirty file attributable. It is the wrong choice on any `main` commit, where unrelated work must never be swept in. The discriminator is "is this checkout a managed `worktree-<slug>`?", not the commit's role.
7. **Self-test must prove commit, not push.** `createFixtureRepo` builds a remoteless git repo and already drives `execGit`. The commit and staging-scope behavior is exercisable end-to-end through fixtures; push must be structurally guarded so the fixture lane never reaches a real remote.

## Synthesis Decision

All four planning forks are resolved with host-grounded evidence, and both consultants converged on each — including across the operator-invoked deeper debate round. No decision fork remains open; the brief is execution-ready for implementation planning once the operator approves the advance.

- **Forks A & D — a new `transition` CLI verb, not a generalization of `advance`.** Both consultants reached this independently. The host already provides the exact shape the checkpoint needs: `advance` (`advanceSeriesLeafForApproval`) is a guarded-write CLI command that writes the main root, then resolves the managed worktree and repeats the write. The new `transition` verb reuses that precedent, the module writers (`writeIssuePhase` for standalone roots, `transitionSeriesLeaf` for series leaves), and the resolution helpers (`resolveManagedWorktree`, `listManagedWorktrees`, `branchForSlug`, `readConfig`) unchanged, adding only stage/commit/push after the guarded write. `advance` stays untouched so its approval-gated `D-merge`-only semantics are not disturbed. The verb targets both standalone slugs and series leaves explicitly:
  - `bun issues/.scripts/lifecycle.ts transition issue <slug> <to-phase> --message <commit-message>`
  - `bun issues/.scripts/lifecycle.ts transition series <series> <leaf> <to-phase> --message <commit-message>`

- **Fork B — four-status push vocabulary.** Adopt `merge-issue`'s live `## Automatic Actions` set verbatim: `pushed` / `blocked` / `unavailable` / `no remote configured`. The seed's three-status list is treated as illustrative; mirroring the host keeps one consistent push vocabulary across the lifecycle. Push is attempted only on a managed `worktree-<slug>` branch, is best-effort, and never fails the transition on its outcome — but its status is reported precisely, never swallowed into a success-shaped report.

- **Fork C — commit the main-side `state.yaml` mirror locally (no push) when a worktree is active.** Because the skills write `state.yaml` in both checkouts, committing only the worktree leaves a dirty, same-issue `state.yaml` on `main` that `merge-issue` NORMALIZE later blocks on when an unrelated issue merges. The transition commits that mirror locally and never pushes `main`.

- **Staging scope — checkout-conditioned, cut on checkout type.** This is the single item the deeper debate round refined, and both consultants converged on it. The rule is gated on *"is this checkout a managed `worktree-<slug>`?"*, not on the commit's role:
  - **Inside a managed worktree:** broad `git add .`. The one-managed-`worktree-<slug>`-per-issue invariant is the ownership boundary that makes every dirty file in that checkout attributable to this issue, so broad staging is both safe and required — it is the only way the checkpoint captures implementation edits that live outside `issues/`. This matches the host's own broad-staging precedent in `auto-commit-if-dirty.ts`.
  - **On every `main` commit** — both the worktree-active main-mirror commit and the no-worktree main-direct standalone checkpoint — **path-scoped staging of the lifecycle paths only**, never `git add .`. `main` can carry unrelated work, and `merge-issue` NORMALIZE blocks on unattributable dirty `main`.
  - Cutting the rule on checkout *type* is what makes the no-worktree main-direct case unambiguous: there the active checkout *is* `main`, so it inherits path-scoped staging automatically rather than being mis-read as an "active issue checkout" that should broad-stage.

- **Git execution — `execFileSync('git', [...])` argument arrays.** Every git call uses the arg-array pattern already in `lifecycle.ts` (`execGit` / `execGitText`), not `execSync` string interpolation. The commit message is agent-authored free prose, so arg arrays are the safe path on this Windows host and satisfy the no-success-shaped-error rule: a failed mandatory local commit throws with full context (target, phase, checkout path, git output) rather than being swallowed. Do not fold `auto-commit-if-dirty.ts` into the verb — its blanket `git add .` / `execSync` shape serves merge finalize and is out of scope; extract only a small shared in-`lifecycle.ts` git helper (commit-in-checkout, push-worktree) rather than duplicating logic.

## Detailed Checklist

### Workstream 1 — Payload `lifecycle.ts` checkpoint primitive (both trees)

- [ ] Add a `transition` CLI verb beside `advance` in `runCli` that accepts the target identity (`issue <slug>` or `series <series> <leaf>`), the destination phase, and an agent-authored `--message`.
- [ ] Perform the guarded state write through `writeIssuePhase` (standalone) or `transitionSeriesLeaf` (series leaf), preserving the illegal-transition guard, `created`-timestamp preservation, and series-vs-physical assertions unchanged.
- [ ] Resolve the active managed worktree via `resolveManagedWorktree`. When present, the checkpoint commit lands in the worktree; otherwise it lands in the `main` checkout.
- [ ] **Worktree commit (when active):** broad `git add .` then commit with the supplied message — captures implementation edits outside `issues/`, justified by the one-`worktree-<slug>`-per-issue ownership invariant.
- [ ] **Main-mirror commit (when a worktree is active):** path-scoped staging of the main-side lifecycle mirror paths only (`state.yaml` and any mirrored issue artifacts), committed locally, never pushed, never `git add .`.
- [ ] **No-worktree main-direct commit (standalone, no worktree):** path-scoped staging of the issue lifecycle paths only, committed locally, never pushed, never `git add .`.
- [ ] Mandatory local commit fails loudly with full context (target, phase, checkout path, git output) on failure — no swallow, no success-shaped catch.
- [ ] Attempt push only on a managed `worktree-<slug>` branch; report `pushed` / `blocked` / `unavailable` / `no remote configured`; never fail the transition on push outcome; never push from a `main`-checkout transition.
- [ ] Drive every git call through `execFileSync('git', [...])` arg arrays (`execGit` / `execGitText`), not `execSync` string interpolation.
- [ ] Reuse existing helpers (`listManagedWorktrees`, `resolveManagedWorktree`, `branchForSlug`, `readConfig`) rather than adding parallel resolution paths; extract only a small shared commit/push git helper inside `lifecycle.ts`.

### Workstream 2 — Skill transition prose (both trees)

- [ ] `consult-issue`: route the `P-draft → P-synth`, `P-synth → I-draft`, `I-draft → I-synth`, `I-synth → I-ready` advances through the new verb with a phase-meaningful prose message; keep the "write in both the main checkout and the active worktree copy" rule intact.
- [ ] `implement-issue`: route the `I-ready → C-ready` advance through the new verb.
- [ ] `check-issue`: route the `C-ready → C-fix` and `C-fix → C-ready` advances through the new verb; leave the existing terminal `C-ready/C-fix → D-merge` approval-commit behavior unchanged (it is out of scope).
- [ ] Apply the identical prose edit to each skill's copy in both trees.

### Workstream 3 — Self-test and parity

- [ ] Extend `runSelfTest` to cover the `transition` commit path through `createFixtureRepo` (remoteless), asserting a commit is produced capturing artifact + `state.yaml` and that `created` is preserved.
- [ ] Lock the three-case staging matrix in the fixture lane:
  - (a) a managed-worktree transition commit **includes** a representative non-`issues/` file (proves implementation code is checkpointed);
  - (b) the worktree-active main-mirror commit **excludes** an unrelated dirty `main` file while still committing the lifecycle mirror paths;
  - (c) a no-worktree standalone transition commits the issue change but **excludes** an unrelated dirty `main` file.
- [ ] Assert a commit message containing quotes / `$` / backticks round-trips intact through the arg-array path.
- [ ] Structurally guarantee the fixture lane never attempts a real-remote push (push resolves to `no remote configured` / is skipped, without erroring).
- [ ] Verify `lifecycle.ts --self-test` passes after the change.
- [ ] Verify the payload `lifecycle.ts` is byte-identical across `~/.claude/skills/` and `~/.codex/skills/`.
- [ ] Verify the three skills' transition prose is present and parallel in both trees.

### Preservation constraints (must not regress)

- [ ] Illegal-transition guard, `created`-timestamp preservation, and series-vs-physical assertions in the module writers are unchanged.
- [ ] `merge-issue`'s commit-and-push behavior is untouched.
- [ ] The shared `main` branch is never auto-pushed mid-issue.
- [ ] No real-remote push in self-test / fixtures.
- [ ] `auto-commit-if-dirty.ts` remains the merge-finalize primitive and is not repurposed for per-phase checkpoints.

## Acceptance Criteria

- Each pre-merge phase transition (`P-draft` through the `C-ready`/`C-fix` loop) produces exactly one checkpoint commit capturing the issue work plus `state.yaml` change, with an agent-authored prose message.
- The commit lands in the correct checkout: the active managed worktree when one exists, otherwise the `main` checkout for standalone issues.
- Staging is checkout-conditioned: broad `git add .` only inside a managed `worktree-<slug>`; path-scoped staging on every `main` commit (the worktree-active mirror commit and the no-worktree direct checkpoint).
- When a worktree is active, the main-side `state.yaml` mirror is committed locally (no push) so it cannot block another issue's merge.
- On a managed `worktree-<slug>` branch the transition attempts a best-effort push and reports `pushed` / `blocked` / `unavailable` / `no remote configured` without failing the transition. A transition on the `main` checkout commits locally and does not push.
- The existing illegal-transition guard, `created`-timestamp preservation, and series-vs-physical assertions in the module writers are unchanged.
- The `transition` verb is byte-identical in the `~/.claude/skills/` and `~/.codex/skills/` `init-issues` payloads, and the transition-step prose edits are present in `consult-issue`, `implement-issue`, and `check-issue` in both trees.
- `lifecycle.ts --self-test` still passes, with the three-case staging matrix and the message-round-trip assertion covered by the fixture lane and no push to a real remote.

## Done Means

Planning synthesis is complete: the four forks plus the staging-scope rule are resolved with host-grounded evidence, the canonical brief records the chosen checkpoint shape, and both consultants plus the synthesis agree the brief is execution-ready. The phase stays in `P-synth` until the operator approves advancing to implementation planning.

## Addendum Log

- Imported from `issues/phase-transition-checkpoint.md` and translated into the canonical planning brief.
- Planning synthesis: merged both independent positions, both first-round rebuttals, and the operator-invoked deeper debate round into one decision brief. Resolved Forks A/D (new `transition` verb), B (four-status push vocabulary), and C (local main-mirror commit), and locked the checkout-type-conditioned staging rule (broad `git add .` only inside a managed worktree; path-scoped on every `main` commit) with a three-case fixture matrix. No fork remained for operator escalation.

## Framework Anchors

### Skills

- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` (and the `~/.codex/skills/` mirror) — module writers, `advance` verb, worktree resolution, self-test harness; the byte-identical edit surface.
- `~/.claude/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts` — existing stage-and-commit primitive (out-of-scope merge-finalize machinery, retained as-is).
- `~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/implement-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md` — transition-step prose call sites (with `~/.codex/skills/` mirrors).
- `~/.claude/skills/merge-issue/SKILL.md` — the out-of-scope but precedent commit-and-push posture (`## Automatic Actions` four-status push; NORMALIZE blocking on unattributable dirty `main`).

### Documentation

- `.claude/docs/reference-index.md` — configured grounding index consulted during the planning grounding pass.

### Workflow

- None consulted.

### Principles

- None consulted.

### Root Artifacts

- `issues/phase-transition-checkpoint.md` — the imported seed report this brief is derived from.

## Doc/Code Tensions

- The seed's acceptance criteria enumerate the push statuses `pushed` / `blocked` / `no remote configured`, while the live `merge-issue` SKILL.md `## Automatic Actions` reports four statuses, adding `unavailable`. The seed also says to "mirror merge-issue's existing push posture." The brief resolves this toward the live four-status vocabulary (Fork B) so the host stays internally consistent.
- The configured grounding index (`.claude/docs/reference-index.md`) and configured docs (`llm-context.md`, `framework-overview.md`) index the SEO/PBN skill framework and do not cover the issue-lifecycle subsystem (`consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `init-issues`, or `issues/.scripts/`). Grounding for this issue therefore came from the live lifecycle scripts and skill SKILL.md surfaces rather than the configured grounding docs.
