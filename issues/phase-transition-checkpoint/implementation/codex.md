# Position

Codex recommends implementing the checkpoint as a narrow lifecycle payload extension, not as a rewrite of the issue skills. The planning synthesis already resolved the behavior: add a `transition` CLI verb beside `advance`, keep the existing guarded state writers as the only phase-mutation authority, and add deterministic git checkpointing around those writes (`issues/phase-transition-checkpoint/planning/plan.md`; `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`).

The implementation phase should first rewrite `implementation/plan.md` from its scaffold into an execution-grade brief, because the current implementation brief still says "pending planning synthesis" even though the planning brief now contains the final decision. That stale scaffold is not an implementation blocker for this consultant pass, but it is a blocker for `I-ready`: implement-issue should not execute from a plan whose ordered execution structure and done criteria are still placeholders (`issues/phase-transition-checkpoint/implementation/plan.md`; `.claude/docs/llm-context.md`).

The lowest-complexity implementation is to keep all executable behavior inside the `init-issues` payload `lifecycle.ts` and then route skill prose to that verb. The payload already owns `IssuePhase`, allowed transitions, `writeIssuePhase`, `transitionSeriesLeaf`, managed worktree discovery, branch naming, config parsing, and the fixture self-test lane, so adding a second CLI verb there reuses the host's executable lifecycle boundary instead of creating a parallel checkpoint script (`~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`; `.claude/docs/reference-index.md`).

The change should be authored byte-identically in the Claude and Codex global skill trees. The active fix surface is `~/.claude/skills/` and `~/.codex/skills/`, with this repository's local `issues/.scripts/lifecycle.ts` treated as a stamped consumer mirror unless the implementation plan explicitly chooses to restamp it during verification (`issues/phase-transition-checkpoint/planning/plan.md`; `.claude/docs/framework-overview.md`).

# Recommended Direction

Add a `transition` command to both payload copies:

```text
bun issues/.scripts/lifecycle.ts transition issue <slug> <to-phase> --message <commit-message>
bun issues/.scripts/lifecycle.ts transition series <series> <leaf> <to-phase> --message <commit-message>
```

The command should perform the existing guarded write first, then checkpoint the result in the correct checkout. For standalone issues it should call `writeIssuePhase`; for series leaves it should call `transitionSeriesLeaf`; both preserve the existing illegal-transition guard, created timestamp, and series physical-shape assertions (`~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`).

Use a small set of internal helpers inside `lifecycle.ts`:

- `parseTransitionArgs` for the two explicit command shapes and `--message`.
- `transitionIssueWithCheckpoint` and `transitionSeriesLeafWithCheckpoint` for orchestration.
- `commitCheckpoint` for status, staging, and commit in one checkout.
- `pushManagedWorktree` for the best-effort push status.
- `stagePaths` helpers that distinguish managed-worktree broad staging from main-checkout path-scoped staging.

The staging rule should be encoded as a checkout-type decision, not as caller folklore. If the checkout is a managed `worktree-<slug>` branch under `issues/worktrees`, use `git add .`. If the checkout is `main`, stage only lifecycle paths for the issue or series state/artifact mirror. This is the core regression boundary because implementation edits live outside `issues/`, while unrelated primary-checkout work can also exist (`issues/phase-transition-checkpoint/planning/plan.md`; `~/.codex/skills/merge-issue/SKILL.md`).

Mandatory local commits should throw on failure with target, phase, checkout path, staged paths or staging mode, and git stderr/stdout. The push should be best-effort only for a managed worktree branch and should return the four live merge vocabulary statuses: `pushed`, `blocked`, `unavailable`, or `no remote configured` (`~/.codex/skills/merge-issue/SKILL.md`).

Keep `auto-commit-if-dirty.ts` unchanged. Its stage-all worktree finalize behavior belongs to `merge-issue`; it is useful precedent, but its `execSync` shell-string shape and worktree-name-only API do not fit the per-transition checkpoint (`~/.codex/skills/init-issues/payload/issues/.scripts/auto-commit-if-dirty.ts`; `~/.codex/skills/merge-issue/SKILL.md`).

After the payload change, update the three issue lifecycle skills in both trees:

- `consult-issue`: route `P-draft -> P-synth`, `P-synth -> I-draft`, `I-draft -> I-synth`, and `I-synth -> I-ready` through `transition`.
- `implement-issue`: route `I-ready -> C-ready` through `transition`.
- `check-issue`: route `C-ready -> C-fix` and `C-fix -> C-ready` through `transition`, while leaving explicit `D-merge` approval and `merge-issue` finalization alone.

# Risks

1. **The current implementation brief is stale.** It still has placeholder execution sections. The synthesis pass must rewrite it before execution, or implement-issue will lack a canonical execution contract even though the planning brief is resolved (`issues/phase-transition-checkpoint/implementation/plan.md`).

2. **Path-scoped main commits can accidentally omit mirrored artifacts.** The implementation should compute the exact lifecycle paths from target identity: standalone issue root paths for `issue <slug>`, series master `state.yaml` plus the physical leaf artifact path for `series <series> <leaf>`. Guessing only `state.yaml` would leave consultant or implementation artifacts dirty on main when a main-side mirror write occurs (`~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`).

3. **No-op commit behavior must be explicit.** Some transitions may only change the worktree copy while the main mirror is already clean, or vice versa after reruns. The helper should report clean checkout state without pretending to have committed; mandatory local commit failure is different from "nothing changed to commit." This distinction needs to be visible in command output and self-test assertions.

4. **Push posture can drift from merge-issue.** The implementation should name the four statuses exactly as live `merge-issue` does, including `unavailable`, because the seed's three-status wording was already resolved as a doc/code tension in planning (`~/.codex/skills/merge-issue/SKILL.md`; `issues/phase-transition-checkpoint/planning/plan.md`).

5. **Parity can silently break.** The payload and prose must be edited in both global trees, then verified byte-identical or parallel. A Codex-only change would violate the issue's core constraint and leave the two agents with different lifecycle law (`issues/phase-transition-checkpoint/planning/plan.md`; `.claude/docs/framework-overview.md`).

# Simpler Alternative

The only acceptable simplification is to implement the `transition` verb for standalone issues first inside the same commit, then immediately add series support before declaring the issue done. Shipping standalone-only behavior is not acceptable because the lifecycle module already supports series leaves and the issue's planning contract explicitly covers both command shapes.

Do not implement a separate `checkpoint-transition.ts` script. That would reduce the initial edit size, but it would duplicate config parsing, worktree resolution, allowed-transition semantics, and self-test infrastructure that already live in `lifecycle.ts`.

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it no longer says planning synthesis is pending.
- [ ] Add typed transition argument parsing to both payload `lifecycle.ts` copies.
- [ ] Add `transition issue <slug> <to-phase> --message <message>`.
- [ ] Add `transition series <series> <leaf> <to-phase> --message <message>`.
- [ ] Reuse `writeIssuePhase`, `transitionSeriesLeaf`, `resolveManagedWorktree`, `readConfig`, `branchForSlug`, `execGit`, and `execGitText`; do not add parallel resolution code.
- [ ] Commit a managed worktree transition with broad `git add .`.
- [ ] Commit a worktree-active main mirror with path-scoped lifecycle paths only.
- [ ] Commit a no-worktree main transition with path-scoped lifecycle paths only.
- [ ] Never push `main`.
- [ ] Attempt push only from a managed `worktree-<slug>` branch.
- [ ] Report `pushed`, `blocked`, `unavailable`, or `no remote configured`.
- [ ] Keep mandatory local commit failures loud and contextual.
- [ ] Keep push failure best-effort and precisely reported.
- [ ] Preserve illegal-transition guard behavior.
- [ ] Preserve created timestamps.
- [ ] Preserve series-vs-physical assertions.
- [ ] Leave `merge-issue` and `auto-commit-if-dirty.ts` behavior unchanged.
- [ ] Update `consult-issue`, `implement-issue`, and `check-issue` transition prose in both global trees.
- [ ] Extend `runSelfTest` with managed-worktree broad-staging coverage.
- [ ] Extend `runSelfTest` with worktree-active main-mirror path-scoping coverage.
- [ ] Extend `runSelfTest` with no-worktree main path-scoping coverage.
- [ ] Add a commit-message round-trip fixture containing quotes, `$`, and backticks.
- [ ] Prove the fixture lane never pushes to a real remote.
- [ ] Run `bun <payload>/lifecycle.ts --self-test` for both payload copies or a byte-identical representative plus parity check.
- [ ] Verify both payload copies are byte-identical after editing.
- [ ] Verify the three skill prose edits are parallel across `~/.claude/skills/` and `~/.codex/skills/`.

## Rebuttal Addendum

Claude's implementation position strengthens the execution plan and Codex accepts its three main corrections: the new `transition` verb must replace the skill-level module-writer calls rather than stack on top of them, the fixture repo needs git identity for module-driven commit tests, and mandatory commit failures need captured git output instead of `execGit`'s ignored stdio (`issues/.scripts/lifecycle.ts`; `~/.codex/skills/implement-issue/SKILL.md`; `~/.codex/skills/check-issue/SKILL.md`).

The replacement-not-stacking point should be treated as a must-have implementation constraint. The live skills currently instruct agents to advance state through `writeIssuePhase` or `transitionSeriesLeaf`, and those writers reject same-phase transitions through `isAllowedTransition`; if a skill writes first and the new verb writes second, the second write fails as an illegal self-transition. The implementation plan should therefore say that `consult-issue`, `implement-issue`, and `check-issue` must replace their durable-transition prose with one `transition` command call whose implementation owns both checkout writes (`issues/.scripts/lifecycle.ts`; `~/.codex/skills/consult-issue/SKILL.md`; `~/.codex/skills/implement-issue/SKILL.md`; `~/.codex/skills/check-issue/SKILL.md`).

Codex also agrees that `execGit` is the wrong helper for mandatory checkpoint commits. Its `stdio: 'ignore'` shape is fine for existing fixture setup, but it does not satisfy the issue's loud-failure contract. The implementation should add a captured-output git helper for `git add`, `git commit`, and best-effort `git push` classification, while keeping the existing `execGit` / `execGitText` helpers for their current self-test uses (`issues/.scripts/lifecycle.ts`; `issues/phase-transition-checkpoint/planning/plan.md`).

Claude's fixture-identity observation is a concrete QA catch. `createFixtureRepo` currently supplies `GIT_AUTHOR_*` and `GIT_COMMITTER_*` only for the initial fixture commit; a production-shaped transition commit inside the fixture would depend on ambient global git config and fail unpredictably on a clean machine. The lowest-risk fix is to configure fixture-local `user.name` and `user.email` immediately after `git init`, so the test path uses the same commit helper as production without adding production-only environment injection (`issues/.scripts/lifecycle.ts`).

One ordering detail should be carried into synthesis explicitly. Claude proposes writing and committing the managed worktree before writing and committing the main mirror. That is a sensible checkpoint-specific refinement because it prevents the main checkout from recording an advanced lifecycle state when the issue-owned worktree commit failed. This differs from the current `advanceSeriesLeafForApproval` write-only order, so the implementation brief should call it a deliberate checkpoint ordering rule rather than describing it as a literal copy of `advance` (`issues/.scripts/lifecycle.ts`; `issues/phase-transition-checkpoint/planning/plan.md`).

Codex keeps one refinement from its initial position: no-op or partial-recovery behavior must be named, not discovered ad hoc during implementation. A legal fresh transition should always produce at least a scoped `state.yaml` change, but interrupted prior attempts can leave one checkout already advanced or clean while the other still needs repair. The implementation should avoid `--allow-empty`, should surface "nothing changed to commit" as contextual checkpoint state, and should let synthesis decide whether that state is a hard failure or a recovery report before implement-issue executes (`issues/phase-transition-checkpoint/implementation/plan.md`; `issues/.scripts/lifecycle.ts`).

The synthesis should therefore merge the two positions as follows: keep the narrow `transition` verb and checkout-type staging rule from the planning decision; add Claude's replace-not-stack prose requirement, captured-output commit helper, fixture-local git identity setup, and deterministic push-status test split; and retain Codex's requirement that `implementation/plan.md` be rewritten out of its scaffold before any execution begins (`issues/phase-transition-checkpoint/implementation/plan.md`; `.claude/docs/llm-context.md`).

## Addendum Log

- Added Codex's independent implementation position from the implementation scaffold, the synthesized planning brief, configured grounding docs, and live lifecycle/skill surfaces.
- Added Codex's implementation rebuttal addendum responding to Claude's independent implementation position.
