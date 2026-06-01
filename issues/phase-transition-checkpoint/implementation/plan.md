# Implementation Brief

Imported seed: `issues/phase-transition-checkpoint.md`
Inherited from: `planning/plan.md` (planning synthesis complete; all four forks plus the staging-scope rule resolved)

## Inherited Intent Snapshot

Requested change: Bind a deterministic commit-and-best-effort-push checkpoint to every pre-merge lifecycle phase transition in the global skill trees.

Execution outcome sought: A `transition` capability in the payload `lifecycle.ts` performs the guarded state write and then stages, commits, and (on a managed worktree branch) best-effort pushes the change; the three lifecycle skills route their durable advances through it.

Why this implementation matters now: Until this lands, every issue accumulates uncommitted work in its worktree for its entire life, with no per-phase checkpoint and no off-machine backup before `D-merge`.

Constraints and exclusions: Do not touch `merge-issue`. Never auto-push `main`. No broad try/catch or success-shaped error handling. No real-remote push in self-test. Byte-identical payload and parallel prose across both trees.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Implementation begins only after the operator approves advancing this synthesized brief from `I-synth` to `I-ready`.

## Implementation Scope

Applied byte-identically to both payload copies and parallel across both trees:

- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` and `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts` â€” the new `transition` CLI verb, two captured-output git helpers, the fixture git-identity fix, and the `runSelfTest` matrix.
- `consult-issue`, `implement-issue`, `check-issue` SKILL.md transition prose in both `~/.claude/skills/` and `~/.codex/skills/` â€” route each durable advance through the verb.

This repository's `issues/.scripts/lifecycle.ts` is a stamped consumer mirror, byte-identical to both payload copies as of the planning brief. It is **not** the fix surface and is re-stamped through the normal framework-update path. Its line numbers are cited below as the shared structural map because the payload copies match it byte-for-byte.

## Non-Goals

- `merge-issue` commit/push behavior (`auto-commit-if-dirty.ts`, `merge-branch.ts`, the `## Automatic Actions` push, the terminal `â†’D-merge` approval-commit).
- Consumer-application changes.
- Recovery handling for an interrupted, partially-applied prior transition (see Ordered Execution Structure Â§5).

## Deliverables

- A `transition` CLI verb in the payload `lifecycle.ts` that performs the guarded state write (`writeIssuePhase` for standalone roots, `transitionSeriesLeaf` for series leaves) and then stages and commits in the correct checkout(s), with an agent-authored message, plus a best-effort worktree push.
- Two captured-output git helpers (`commitInCheckout`, `pushManagedWorktree`) beside `execGit`/`execGitText`.
- A `git config user.*` setup line in `createFixtureRepo`.
- Self-test coverage of the three-case staging matrix, message round-trip, push-status split, `created` preservation, and non-empty commit, with no real-remote push.
- Transition-step prose edits in `consult-issue`, `implement-issue`, `check-issue` that **replace** (not stack on) the existing dual module-writer write with a single verb call.
- Byte-identical payload script across both trees; parallel prose edits in all three skills across both trees.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The verb is one straight-line function reusing `writeIssuePhase`/`transitionSeriesLeaf`, `resolveManagedWorktree`, `branchForSlug`, and `readConfig`; the only net-new code is the two git helpers and the push-status classifier. Resist adding flags, push-policy configuration, a separate `checkpoint-transition.ts` script, or any recovery/`--allow-empty` mode.

## Risks

Severity-ordered; each carries the smallest safe mitigation and explicit verification.

1. **(High) Double-write hard error if prose stacks instead of replaces.** Today the skills write `state.yaml` through the module writer in both checkouts. `writeIssuePhase`/`transitionSeriesLeaf` call `isAllowedTransition(current.phase, to)` and throw `Illegal issue transition` on a same-phase move (`issues/.scripts/lifecycle.ts:396`, `:434`); `isAllowedTransition('I-draft','I-draft')` is `false`. If the verb writes state and the skill prose also writes it, whichever runs second hits `from === to` and throws. *Fix:* the Workstream-2 prose edit must delete the old dual module-writer step, leaving the single `transition` call as the sole writer; the verb performs both checkout writes internally, exactly as `advanceSeriesLeafForApproval` does (`:508`). *Verify:* grep each edited skill for a residual `writeIssuePhase`/`transitionSeriesLeaf` instruction at the transition step; confirm none remains alongside the verb call.
2. **(High) Fixture commit identity.** `createFixtureRepo` sets `GIT_AUTHOR_*`/`GIT_COMMITTER_*` only via per-call env on the *initial* commit (`issues/.scripts/lifecycle.ts:586`); it never runs `git config user.*`. The `transition` self-test is the first time the module commits through its own code path inside a fixture, so it dies with "Author identity unknown" and takes the whole lane red. *Fix:* add `git config user.email` + `git config user.name` right after `git init` (`:584`) so the production commit path stays env-clean. *Verify:* `--self-test` reaches a green transition commit on a machine with no global git identity.
3. **(High) Push-status classification is stderr-string heuristics.** `blocked` vs `unavailable` is inferred from git's locale- and transport-dependent stderr. *Fix:* keep explicit, commented marker lists; deterministically fixture `no remote configured`, `pushed`, and `blocked` against local bare repos; assert `unavailable` by a direct unit check on the classifier rather than a live network failure. Never let an unclassifiable push outcome fail the transition â€” the local commit already succeeded. *Verify:* the self-test asserts each of the four status strings via its deterministic path.
4. **(Med) Loud-failure needs captured output.** Reusing `execGit` (`stdio: 'ignore'`, `:520`) for the mandatory commit yields a context-free throw, violating the "fail loudly with git output" constraint. *Fix:* `commitInCheckout` captures stdout+stderr and re-throws with target, phase, checkout root, staged paths/mode, and the captured git text. *Verify:* a fixture that forces a commit failure asserts the thrown message embeds the git output.
5. **(Med) Path-scoped main commit can omit mirrored artifacts.** A `main` commit that stages only `state.yaml` would leave mirrored consultant/implementation artifacts dirty on `main`, which `merge-issue` NORMALIZE later blocks on. *Fix:* compute scoped paths from target identity â€” standalone â‡’ `issues/<slug>/`; series leaf â‡’ `issues/<series>/state.yaml` plus the resolved leaf artifact path. *Verify:* case (b)/(c) fixtures assert the scoped paths are committed while unrelated `main` dirt is not.
6. **(Med) No-worktree path-scope drops out-of-`issues/` code â€” including this issue's own dogfooding.** `phase-transition-checkpoint` is worked on `main` with no worktree, so once shipped, its own `I-readyâ†’C-ready` transition checkpoints `issues/phase-transition-checkpoint/` only, not the `lifecycle.ts`/SKILL.md edits. This is the approved tradeoff (the managed worktree is the implementation-backup surface; the main-direct escape hatch is out of scope per `planning/plan.md`), but it must be visible to anyone implementing directly on `main`. *Verify:* documented here and in Rollout Notes; no code change.
7. **(Med) Cross-tree / mirror drift.** Two payload scripts plus three skills Ã— two trees is six surfaces that must stay parallel, plus the hazard of editing the consumer mirror as if it were the fix surface. *Fix:* `diff` the two payload copies; grep the three prose edits across both trees; leave the consumer mirror to framework-update. *Verify:* payload `diff` is empty; prose grep matches in both trees.
8. **(Low) Empty/no-op commit.** A legal fresh transition always mutates `state.yaml` immediately before each checkout's commit, so staging is never empty. *Fix:* no `--allow-empty`; if a commit ever finds nothing staged, `commitInCheckout` raises (a writer silently did not take). *Verify:* the self-test asserts a pure state advance produces a non-empty commit.

## Ordered Execution Structure

All edits land byte-identically in `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` and `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`. Line numbers reference the byte-identical structural map.

### 1. Two captured-output git helpers, beside `execGit`/`execGitText` (`:520`â€“`:526`)

- `commitInCheckout(root, addArgs, message)` â€” runs `execFileSync('git', ['-C', root, 'add', ...addArgs])`, then a **captured** `git -C root commit -m message` (capture stdout+stderr; do **not** use `stdio: 'ignore'`). On non-zero exit, throw an `Error` whose message embeds the checkout root, the target identity + destination phase, the staged paths/mode, and the captured git output. Drive every call through `execFileSync` arg arrays so the agent-authored message round-trips with no shell interpolation.
- `pushManagedWorktree(root, branch)` â†’ `'pushed' | 'blocked' | 'unavailable' | 'no remote configured'`. First `git -C root remote`; empty â‡’ `no remote configured`. Otherwise a captured `git -C root push`: success â‡’ `pushed`; stderr matching rejection markers (`[rejected]`, `non-fast-forward`, `protected`, `denied`, `failed to push`) â‡’ `blocked`; stderr matching transport markers (`could not resolve host`, `unable to access`, `connection`, `timed out`) â‡’ `unavailable`. Keep the marker lists explicit and commented. This is the four-status vocabulary verbatim from live `merge-issue` `## Automatic Actions` (`~/.claude/skills/merge-issue/SKILL.md:80`).
- Leave the existing `execGit`/`execGitText` untouched for their current fixture-setup uses.

### 2. `transition` block in `runCli`, after the `advance` block (`:730`)

- Parse two explicit shapes:
  - `transition issue <slug> <to-phase> --message <commit-message>`
  - `transition series <series> <leaf> <to-phase> --message <commit-message>`
- Validate `isIssuePhase(toRaw)` the same way `advance` does (`:732`). Extract the message as the argv element after `--message`. Reject a missing target, missing/invalid phase, or missing/empty message with a `Usage:` throw â€” no silent default, no early-return on invalid input.

### 3. State write + checkpoint, gated on checkout type

Resolve the active managed worktree with `resolveManagedWorktree(execRoot, config, slug-or-leaf)`.

- **Worktree active** (ordering below is deliberate â€” see Â§4):
  1. `writeIssuePhase`/`transitionSeriesLeaf` against the **worktree** root.
  2. `commitInCheckout(worktreeRoot, ['.'], message)` â€” broad stage. The one-managed-`worktree-<slug>`-per-issue invariant makes every dirty file in that checkout attributable to this issue, so broad staging is both safe and required: it is the only way the checkpoint captures implementation edits that live outside `issues/`.
  3. `writeIssuePhase`/`transitionSeriesLeaf` against the **main** root.
  4. `commitInCheckout(mainRoot, [scopedPaths], message)` â€” local mirror, **never** `git add .`.
  5. `pushManagedWorktree(worktreeRoot, branch)` (`branch` from `branchForSlug`) â€” best-effort; report the status via `log()`; never fail the transition on the outcome. Never push `main`.
- **No worktree (standalone on `main`):**
  1. `writeIssuePhase`/`transitionSeriesLeaf` against the **main** root.
  2. `commitInCheckout(mainRoot, [scopedPaths], message)` â€” local, path-scoped, **never** `git add .`, no push.
- **Scoped paths:** standalone â‡’ `issues/<slug>/`; series leaf â‡’ `issues/<series>/state.yaml` plus the resolved leaf artifact repo path. Path-scoping on every `main` commit is what keeps `merge-issue` NORMALIZE from later blocking on unattributable dirty `main`.

### 4. Commit ordering rule (named, deliberate divergence from `advance`)

The worktree write+commit precedes the main write+commit. This deliberately diverges from `advanceSeriesLeafForApproval`'s main-first write order (`:508`): committing the issue-owned worktree first means a failure in the main-mirror step never leaves `main` recording an advanced lifecycle state while the worktree (the off-machine-backup surface) is unsaved. Document this in code as a checkpoint-ordering rule, not as a copy of `advance`.

### 5. No-op resolution â€” impossible by construction, never tolerated

Unlike the approval path, which early-returns on `current.phase === to` (`:461`), `writeIssuePhase`/`transitionSeriesLeaf` **throw** on `from === to` because `isAllowedTransition(to, to)` is `false` (`:396`, `:434`). Each checkout's `state.yaml` is mutated immediately before that checkout is committed, so a fresh legal transition's staged set is never empty. A rerun of an already-applied transition therefore fails loudly at the **write**, never reaching a commit. The verb adds no recovery mode and no `--allow-empty`: if a commit ever finds nothing staged, that is a writer that silently did not take, and `commitInCheckout` raises rather than reporting a clean skip. Recovery from an interrupted partial transition is out of scope; the writer's loud throw on rerun is the correct and sufficient signal.

### 6. Fixture git identity (`createFixtureRepo`, after `git init` at `:584`)

Add `git config user.email` + `git config user.name` so the module's own commit path works inside the fixture without production-only env injection.

### 7. Workstream 2 â€” skill transition prose (both trees), replace not stack

In each skill, **delete** the existing dual module-writer transition step and leave a single `transition` verb call carrying a phase-meaningful message. The "write in both checkouts" semantics survive because the verb performs both writes internally.

- `consult-issue`: `P-draftâ†’P-synth`, `P-synthâ†’I-draft`, `I-draftâ†’I-synth`, `I-synthâ†’I-ready`.
- `implement-issue`: `I-readyâ†’C-ready`.
- `check-issue`: `C-readyâ†’C-fix` and `C-fixâ†’C-ready`. Leave the terminal `â†’D-merge` approval-commit untouched.

### 8. Parity / verification

Re-stamp the Codex payload byte-identical to the Claude payload; `diff` the two payload scripts; grep the three prose edits across both trees; run `bun <payload>/issues/.scripts/lifecycle.ts --self-test` green from a stamped copy. Do not edit this repo's consumer-mirror `issues/.scripts/lifecycle.ts`.

## Review Addendum

### Review - Claude

- Last review date: 2026-06-02
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review against the brief. The `transition` verb, the two captured-output git helpers, the checkout-gated checkpoint with worktree-before-main ordering, the three-case staging self-test, byte-identical payload parity (both hash `b334e05`), and replace-not-stack prose across all six skill files all satisfy the contract. No blocking findings.
- Verified directly this pass: payload self-test green from a stamped copy; both payload copies byte-identical; `runCli` transition parser rejects missing target/phase/empty message with a `Usage:` throw and no silent default (`lifecycle.ts:983`); worktree commit precedes main and includes a non-`issues/` file while the main mirror excludes unrelated dirt (self-test `:896`-`:920`); message with quotes/`$`/backticks round-trips (`:904`); `pushed`/`blocked` against local bare remotes and `unavailable` via a direct classifier unit check (`:936`-`:944`); empty-message commit fails loudly with captured git output (`:947`); `createFixtureRepo` configures git identity after `git init` (`:728`); no residual `writeIssuePhase`/`transitionSeriesLeaf` instruction in any skill; `merge-issue` and the consumer-mirror `issues/.scripts/lifecycle.ts` untouched.
- Residual note (non-blocking, not a required fix): in `classifyPushFailure` (`lifecycle.ts:640`) both the transport-marker branch and the fallback return `'unavailable'`, so the `unavailableMarkers` list is currently inert. Behavior is correct (any non-`blocked` push failure resolves to `unavailable` and never fails the transition) and the self-test's `unavailable` assertion still holds; flagged only as optional future cleanup.

#### Fix Checklist

- [x] No required fixes found in this review cycle.

### Review - Codex

- Last review date: 2026-06-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Contract review found no blocking findings. The transition verb, checkpoint commit/push behavior, self-test coverage, and three-skill transition prose satisfy the implementation brief.

#### Fix Checklist

- [x] No required fixes found in this review cycle.

## Regression Checklist

### Payload `lifecycle.ts` (both trees, byte-identical)

- [x] `commitInCheckout(root, addArgs, message)` added beside `execGit`/`execGitText` (`:520`); captures git output; on failure throws with checkout root + target + phase + staged paths/mode + git output.
- [x] `pushManagedWorktree(root, branch)` added; `git remote` empty â‡’ `no remote configured`; classify push stderr for `blocked` vs `unavailable`; success â‡’ `pushed`; explicit commented marker lists.
- [x] `transition` block added in `runCli` after `advance` (`:730`); parses `issue <slug> <to> --message <msg>` and `series <series> <leaf> <to> --message <msg>`; `Usage:` throw on missing target/phase/message; validates `isIssuePhase`.
- [x] `--message` extracted as the argv element after `--message`; missing/empty message rejected.
- [x] Worktree resolved via `resolveManagedWorktree(execRoot, config, slug | leaf)`; `branch` via `branchForSlug`.
- [x] Worktree-active path: write worktree â†’ `commitInCheckout(worktreeRoot, ['.'], msg)` â†’ write main â†’ `commitInCheckout(mainRoot, [scopedPaths], msg)` (local) â†’ `pushManagedWorktree(worktreeRoot, branch)`; worktree committed **before** main.
- [x] No-worktree path: write main â†’ `commitInCheckout(mainRoot, [scopedPaths], msg)` (local, no push).
- [x] Scoped paths: standalone â‡’ `issues/<slug>/`; series leaf â‡’ `issues/<series>/state.yaml` + resolved leaf artifact path.
- [x] Never `git add .` on a `main` commit; never push from a `main` checkout.
- [x] Push status reported via `log()` without failing the transition on a non-`pushed` result.
- [x] No `--allow-empty`; an empty staged set raises rather than commits.

### Self-test (`runSelfTest`)

- [x] `git config user.email` + `git config user.name` added in `createFixtureRepo` after `git init` (`:584`).
- [x] Case (a): managed-worktree transition commit **includes** a representative non-`issues/` file written into the worktree before the transition; assert it is in the worktree HEAD commit.
- [x] Case (b): worktree-active main-mirror commit **excludes** an unrelated dirty `main` file while committing the scoped lifecycle paths; assert the unrelated file stays uncommitted on main.
- [x] Case (c): no-worktree standalone transition commits the issue change but **excludes** an unrelated dirty `main` file.
- [x] `created` preserved across the transition commit (re-parse `state.yaml`).
- [x] A message containing quotes / `$` / backticks round-trips intact via `git log -1 --format=%B`.
- [x] Push statuses: remoteless fixture â‡’ `no remote configured`; `pushed` + `blocked` against local bare repos; `unavailable` asserted by a direct classifier unit check (not a live network failure).
- [x] A pure state advance produces a non-empty commit (no-op impossibility).
- [x] Worktree cases reuse the existing `git worktree add -b worktree-sample issues/worktrees/sample HEAD` pattern (`:694`).
- [x] `bun <payload>/issues/.scripts/lifecycle.ts --self-test` passes.

### Skill prose (both trees)

- [x] `consult-issue`: dual module-writer transition step **replaced** by a single `transition` call for `P-draftâ†’P-synth`, `P-synthâ†’I-draft`, `I-draftâ†’I-synth`, `I-synthâ†’I-ready`; no residual writer instruction at the transition step.
- [x] `implement-issue`: `I-readyâ†’C-ready` routed through the verb (replace, not stack).
- [x] `check-issue`: `C-readyâ†’C-fix` and `C-fixâ†’C-ready` routed through the verb; terminal `â†’D-merge` untouched.
- [x] Identical prose applied to each skill's copy in both trees.

### Preservation constraints (must not regress)

- [x] Illegal-transition guard, `created` preservation, and series-vs-physical assertions in the module writers unchanged.
- [x] `merge-issue` commit/push behavior untouched.
- [x] `auto-commit-if-dirty.ts` untouched (remains the merge-finalize primitive).
- [x] The shared `main` branch is never auto-pushed mid-issue.
- [x] No real-remote push in self-test / fixtures.
- [x] This repo's consumer-mirror `issues/.scripts/lifecycle.ts` is not edited as part of the fix.

## Rollout Notes

Propagation to already-initialized consumer repos rides the normal framework-update path (re-stamping `issues/.scripts/`); it is not per-app work. Note the dogfooding caveat: because `phase-transition-checkpoint` is being implemented on `main` with no worktree, its own `I-readyâ†’C-ready` checkpoint will path-scope to `issues/phase-transition-checkpoint/` and will not capture the `lifecycle.ts`/SKILL.md edits â€” those are committed by the implementing operator directly. This is the approved tradeoff, not a regression.

## Done Means

- The `transition` verb exists in both payload copies, byte-identical, performing the guarded write then checkout-conditioned commit and best-effort worktree push.
- `consult-issue`, `implement-issue`, and `check-issue` route their durable advances through the verb in both trees, with the old dual module-writer step removed.
- `runSelfTest` proves the three-case staging matrix, message round-trip, the four push statuses, `created` preservation, and a non-empty commit, with no real-remote push, and `--self-test` is green.
- Payload copies `diff`-identical; the three prose edits parallel across both trees; the consumer mirror untouched.

## Addendum Log

- Scaffolded during seed import. Implementation content was filled after planning synthesis advanced the issue toward `I-ready`.
- Implementation synthesis: merged both independent implementation positions and both rebuttal addendums into this execution contract. Convergence was near-total (new `transition` verb, guarded writers as sole phase authority, checkout-type staging, four-status push, captured-output commit helper, fixture git identity, replace-not-stack prose, `auto-commit-if-dirty.ts` untouched, byte-identical parity). Resolved the one open fork â€” the "nothing to commit" no-op â€” toward *impossible by construction, raise if it ever occurs* (no recovery mode, no `--allow-empty`), grounded in the writers throwing on `from === to` (`issues/.scripts/lifecycle.ts:396`/`:434`) versus the approval path's early-return (`:461`). Locked the worktree-before-main commit-ordering rule as a deliberate divergence from `advance`. Phase stays `I-synth` until the operator approves advancing to `I-ready`.
- 2026-06-02 QA review by Codex / GPT-5 Codex session: refreshed after concurrent implementation updates; found no blocking findings, verified byte-identical payloads, green payload self-tests, transition-routed skill prose, and untouched consumer mirror.
- 2026-06-02 contract review by Codex / GPT-5 Codex session: found no blocking findings, verified both payload self-tests, payload byte identity, transition-routed skill prose, fresh `C-ready` state in both checkouts, and clean issue-folder naming.
- 2026-06-02 contract review by Claude / Claude Opus 4.8 (claude-opus-4-8): independent verification of the Codex implementation. Confirmed verb logic and checkout-gated checkpoint ordering, both git helpers (captured-output loud commit, four-status best-effort push), green payload self-test from a stamped copy, byte-identical payload hash across both trees, transition-routed prose with no residual module-writer instruction in any of the six skill files, `merge-issue` untouched, consumer mirror unedited. No blocking findings; one non-blocking `classifyPushFailure` dead-marker-list cleanup noted. Composed result merge-ready; held at `C-ready` (no transition call, awaiting operator approval).

## Framework Anchors

### Skills

- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` (and the `~/.codex/skills/` mirror) â€” module writers, `advance`/`advanceSeriesLeafForApproval` dual-checkout precedent, `runCli`, `execGit`/`execGitText`, `resolveManagedWorktree`/`branchForSlug`, `createFixtureRepo`/`runSelfTest`; the byte-identical edit surface.
- `~/.claude/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts` â€” existing stage-and-commit merge-finalize primitive, retained as-is.
- `~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/implement-issue/SKILL.md`, `~/.claude/skills/check-issue/SKILL.md` (with `~/.codex/skills/` mirrors) â€” transition-step prose call sites.
- `~/.claude/skills/merge-issue/SKILL.md` â€” out-of-scope but precedent four-status push posture (`## Automatic Actions`) and NORMALIZE blocking on unattributable dirty `main`.

### Documentation

- `.claude/docs/reference-index.md` â€” configured grounding index; consulted in planning, confirmed not to index the issue-lifecycle subsystem (see Doc/Code Tensions).

### Workflow

- None consulted.

### Principles

- None consulted.

### Root Artifacts

- `issues/phase-transition-checkpoint.md` â€” the imported seed report this brief descends from.

## Doc/Code Tensions

- The configured grounding index (`.claude/docs/reference-index.md`) and configured docs (`llm-context.md`, `framework-overview.md`) cover the SEO/PBN skill framework and do not index the issue-lifecycle subsystem (`consult-issue`, `implement-issue`, `check-issue`, `merge-issue`, `init-issues`, `issues/.scripts/`). Implementation grounding therefore came from the live lifecycle scripts and skill SKILL.md surfaces rather than the configured grounding docs.
- The seed's acceptance criteria enumerate three push statuses (`pushed` / `blocked` / `no remote configured`) while live `merge-issue` reports four (adding `unavailable`); resolved in planning toward the live four-status vocabulary and carried into this execution brief.
