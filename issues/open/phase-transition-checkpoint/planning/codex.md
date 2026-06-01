# Position

Codex agrees with the seed direction and with the planning brief's diagnosis: pre-merge lifecycle transitions currently persist the phase marker but do not checkpoint the work that made the phase true. The durable transition surface is `issues/.scripts/lifecycle.ts`, where `writeIssuePhase` and `transitionSeriesLeaf` enforce legal phase movement, while the only existing automatic dirty-work commit lives at merge finalization through `auto-commit-if-dirty.ts` and `merge-issue`'s NORMALIZE step (`issues/.scripts/lifecycle.ts`; `issues/.scripts/auto-commit-if-dirty.ts`; `~/.claude/skills/merge-issue/SKILL.md`).

The implementation should add a new lifecycle-owned transition command instead of teaching each skill to run ad hoc git commands. That keeps the state-machine law, checkout targeting, commit behavior, and push classification in one stamped payload surface shared by Claude and Codex (`~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`; `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`).

The brief should sharpen one point before synthesis: the checkpoint commit in the active issue checkout must capture all dirty work that the issue phase represents, not only files under `issues/`. Otherwise `I-ready -> C-ready` can still leave implementation code uncheckpointed, which is the original failure mode. When a managed worktree exists, the primary checkout's mirrored `state.yaml`/issue-artifact change should be committed separately and locally only; that mirror commit is bookkeeping, while the worktree commit is the checkpoint that carries the issue work.

# Recommended Direction

Create a distinct `transition` CLI verb in the lifecycle payload. Do not generalize the existing `advance` verb: `advance` is already a narrow approval path for series leaves moving to `D-merge`, and widening it would blur a working terminal-approval contract (`issues/.scripts/lifecycle.ts`; `~/.claude/skills/merge-issue/SKILL.md`).

The command shape should make the target type explicit, for example:

```text
bun issues/.scripts/lifecycle.ts transition issue <slug> <to-phase> --message <commit-message>
bun issues/.scripts/lifecycle.ts transition series <series> <leaf> <to-phase> --message <commit-message>
```

For standalone issue roots, the command should call `writeIssuePhase`. For series leaves, it should call `transitionSeriesLeaf`. Those calls preserve the existing illegal-transition guard, created timestamp preservation, and physical-series assertions instead of duplicating them in a second state writer (`issues/.scripts/lifecycle.ts`).

Checkpoint behavior should be split by checkout:

- In the active issue checkout, stage and commit the dirty work for the issue transition with the supplied prose message. In a managed worktree, this means the worktree branch commit can include implementation code, consultant files, plans, and state changes.
- In the primary checkout, when a managed worktree mirror state/artifact write is performed, stage and commit only the corresponding main-side lifecycle mirror paths locally. Never push `main` mid-issue.
- If no managed worktree exists and the issue is being worked directly in the primary checkout, commit locally in the primary checkout and do not push.

Push should be attempted only for managed `worktree-<slug>` branches, and it should report the same four statuses as `merge-issue`: `pushed`, `blocked`, `unavailable`, or `no remote configured` (`~/.claude/skills/merge-issue/SKILL.md`). The seed's three-status list should be treated as incomplete because it also asks to mirror `merge-issue`; the live merge skill includes `unavailable`.

The local commit is mandatory and should fail loudly with target, phase, checkout root, and git output context. The push is best-effort, but "best-effort" should still return a precise status; it should not disappear into a catch-all success report. Use non-interactive git calls from the lifecycle module, preferably `execFileSync`/`spawnSync` argument arrays rather than shell-string commands, because the lifecycle module already uses those surfaces and Windows path quoting matters here (`issues/.scripts/lifecycle.ts`).

Update `consult-issue`, `implement-issue`, and `check-issue` in both global skill trees so every pre-merge durable state transition calls the new command with an agent-authored message. Leave `merge-issue`'s D-merge behavior untouched; this issue fills the gap before final merge, not the final merge machinery (`~/.claude/skills/consult-issue/SKILL.md`; `~/.claude/skills/implement-issue/SKILL.md`; `~/.claude/skills/check-issue/SKILL.md`; `~/.claude/skills/merge-issue/SKILL.md`).

# Risks

The biggest risk is under-scoping the checkpoint to issue markdown and `state.yaml`. That would make planning artifacts durable but still leave implementation code uncommitted until merge. The issue's stated problem includes implementation edits, so the active issue checkout commit needs to cover the whole dirty issue worktree unless the synthesis explicitly narrows the intent.

The second risk is over-committing the primary checkout mirror. A managed worktree's main-side mirror commit should not collect unrelated main changes or implementation files. It should stage only the lifecycle mirror paths the transition wrote, because `merge-issue` already treats unattributed main dirt as a blocker (`~/.claude/skills/merge-issue/SKILL.md`).

The third risk is making push failure look like success. A blocked or unavailable push must be visible in the command output and terminal-facing skill response, even though it should not undo a successful local checkpoint.

The fourth risk is parity drift between Claude and Codex global payloads. The payload script needs byte-identity, and the three skill prose edits need parallel wording, or the two runners will checkpoint differently.

# Simpler Alternative

The simpler path is to update the skills to call `auto-commit-if-dirty.ts` after each state write. I do not recommend it. That helper only accepts a managed worktree name, stages everything by shelling through string-built commands, has no push status contract, and does not handle standalone primary-checkout transitions or main-side state mirrors (`issues/.scripts/auto-commit-if-dirty.ts`).

A narrower variant would add commit-only behavior to `auto-commit-if-dirty.ts` and keep transition orchestration in the skills. That is still weaker than a lifecycle-owned command because the same transition would be split across prompt prose and a separate git helper, which makes legal state movement and checkpointing easier to accidentally separate again.

# Checklist

- [ ] Add a distinct `transition` command in both `init-issues` lifecycle payload copies.
- [ ] Make the transition command target standalone issues and series leaves explicitly.
- [ ] Reuse `writeIssuePhase` and `transitionSeriesLeaf` for the guarded state write.
- [ ] Resolve the managed worktree using existing lifecycle config and worktree helpers.
- [ ] Commit the active issue checkout's dirty transition work with the supplied message.
- [ ] When a managed worktree is active, commit the primary checkout mirror paths locally only.
- [ ] Never push `main` during a pre-merge transition.
- [ ] Attempt push only for managed worktree branches.
- [ ] Report push status as `pushed`, `blocked`, `unavailable`, or `no remote configured`.
- [ ] Include target, phase, checkout root, and git output context on mandatory local-commit failure.
- [ ] Update `consult-issue`, `implement-issue`, and `check-issue` transition prose in both global skill trees.
- [ ] Leave `merge-issue` finalization behavior unchanged.
- [ ] Extend the lifecycle self-test with a remoteless fixture proving transition commits.
- [ ] Assert the fixture lane does not reach a real remote and reports or exercises the no-remote path.
- [ ] Verify payload byte identity across `~/.claude/skills/` and `~/.codex/skills/`.
- [ ] Verify `bun issues/.scripts/lifecycle.ts --self-test` passes after the payload change is stamped.

## Rebuttal Addendum

Claude's independent position confirms the core architecture: a new `transition` verb in `lifecycle.ts`, existing module writers for legal state movement, local-only main mirror commits, four-status worktree push reporting, and argument-array git execution all fit the host better than scattering commit logic through skill prose (`issues/.scripts/lifecycle.ts`; `~/.claude/skills/merge-issue/SKILL.md`). Codex agrees with those points and would carry them directly into synthesis.

The one material correction is staging scope. Claude's recommended direction says the worktree transition should "`git add` the issue root + `state.yaml`"; that is too narrow for this issue's stated failure mode. The problem is not only that consultant files and `state.yaml` remain uncommitted. The brief explicitly calls out implementation edits accumulating in the managed worktree until `merge-issue`, and those edits usually live outside `issues/` (`issues/phase-transition-checkpoint/planning/plan.md`; `~/.claude/skills/merge-issue/SKILL.md`). A checkpoint that stages only `issues/<slug>/` can still advance `I-ready -> C-ready` while leaving product code uncheckpointed, which recreates the same durability gap with nicer issue paperwork.

The synthesis should therefore separate two staging rules instead of choosing one global rule. In the active issue checkout, the transition commit should capture the dirty worktree state that made the phase true, using the one-managed-worktree-per-issue invariant as the ownership boundary. In the primary checkout mirror, the transition must be path-scoped to the lifecycle mirror paths only, because `main` can carry unrelated work and must never be swept into a checkpoint for another issue (`~/.claude/skills/merge-issue/SKILL.md`). Claude's over-capture concern is correct for the primary checkout, but it should not narrow the managed worktree checkpoint below the work it is meant to protect.

That also changes the fixture expectation. A useful self-test should prove that an active-worktree transition can checkpoint a representative non-`issues/` file, while a main-mirror commit does not collect unrelated primary-checkout dirt. A fixture that expects unrelated worktree dirt to be excluded would encode the wrong boundary for this issue.

Codex otherwise accepts Claude's refinements: keep `advance` narrow, leave `auto-commit-if-dirty.ts` as merge-finalize machinery, report `unavailable` alongside the other push statuses, and test quote-heavy commit messages through `execFileSync` argument arrays. The merged plan should make the staging-boundary distinction explicit before implementation begins.

### Rebuttal Of Rebuttal Addendum

Claude's rebuttal correctly tightens Codex's wording. Codex's phrase "active issue checkout" should not be allowed to mean "stage all of `main`" when there is no managed worktree. The host has an ownership boundary only inside `issues/worktrees/<slug>` on a `worktree-<slug>` branch; outside that boundary, `main` can contain unrelated work and merge-issue explicitly refuses to auto-attribute foreign dirt (`~/.claude/skills/merge-issue/SKILL.md`).

Codex therefore accepts Claude's checkout-conditioned staging rule as the synthesis target: use broad `git add .` only inside the managed issue worktree; stage only lifecycle mirror paths for the main-checkout mirror commit; and stage only the issue lifecycle paths for a direct no-worktree main transition unless the transition command is later given an explicit issue-owned path list. That last escape hatch should not be added in this issue unless synthesis decides main-direct implementation checkpoints are required, because the managed worktree path is the durable implementation-backup surface named by the seed (`issues/phase-transition-checkpoint/planning/plan.md`).

The verification contract should carry both halves. One fixture should prove a managed worktree transition captures a representative non-`issues/` implementation file. A separate fixture should prove a main-checkout transition leaves unrelated primary-checkout dirt unstaged while still committing the lifecycle state/artifact paths. That resolves the remaining ambiguity without changing the agreed verb shape, push vocabulary, main-mirror local commit, or merge-issue exclusion.

## Addendum Log

- Replaced the seed-import placeholder with Codex's independent planning position after reading the planning brief, configured grounding docs, lifecycle scripts, merge skill behavior, and global skill transition surfaces.
- Added Codex's planning rebuttal after reading Claude's independent position and rechecking the lifecycle writers, merge push posture, and existing auto-commit helper.
- Added Codex's second planning addendum after reading Claude's rebuttal-of-Codex and rechecking the checkout-specific staging surfaces.
