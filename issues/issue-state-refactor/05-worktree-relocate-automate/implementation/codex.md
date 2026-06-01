# Position

Codex's implementation position is: do not execute the current `implementation/plan.md` literally yet. The leaf is now in `I-draft`, and the approved planning brief has resolved the gates, but the implementation scaffold still says `P-draft`, still treats the branch surface as pending, and still lists a Gate-6 discovery guard that planning explicitly rejected. The first implementation-synthesis job is therefore to promote `implementation/plan.md` from the approved `planning/plan.md`, not to preserve the provisional scaffold.

The execution should stay narrow: relocate the configured worktree home, relocate the duplicated worktree scripts into `issues/.scripts/`, add create/prune automation, wire the two global skill trees to the project-local scripts, move the one live worktree, and verify the nested-worktree coupling. Issue lifecycle phase remains the authoritative value in `state.yaml`, while paths stay slug-only or marker-only; that vocabulary is fixed by the configured grounding docs (`.claude/docs/llm-context.md`).

Gate 3 should be implemented exactly as the planning synthesis resolved it: no `branch` field is added. `state.yaml` records slug or leaf identity, and the branch is derived through `branchForSlug(slug, config)` plus `branch_prefix`. The lifecycle parser/writer law belongs in `issues/.scripts/lifecycle.ts`, while the global issue skills own prompt-native workflow semantics, so moving the worktree plumbing into `issues/.scripts/` fits the framework authority split instead of creating a new one (`.claude/docs/reference-index.md`).

# Recommended Direction

1. Rewrite the implementation brief during synthesis before approving execution. Bring the status, inherited intent, deliverables, ordered execution structure, risks, regression checklist, done means, `## Framework Anchors`, and `## Doc/Code Tensions` forward from the approved planning decision. Remove the stale "planning not yet approved", "state.yaml records the worktree branch", and "Gate-6 discovery guard" language.

2. Implement in this order: config/home relocation, script relocation, automation scripts, skill wiring, live-worktree move, verification. That order keeps the smallest blast radius first: `issues/config.yaml` and `.gitignore` establish the new home; the moved scripts can then import sibling `./lifecycle.ts`; the new scripts can reuse those helpers; the skills can finally point at the project-local entrypoints.

3. When relocating the three existing scripts, preserve their CLI surface but remove `lifecycle-resolver.ts`. Co-located scripts should get `execRoot` from `git rev-parse --show-toplevel`, call `readConfig(execRoot)`, and import `branchForSlug` directly from `./lifecycle.ts`. Do not carry forward the duplicate `IssuesConfig` interface or hand-rolled scalar config parser.

4. Make `create-worktree.ts` strict and idempotent only for the exact intended state. If `issues/worktrees/<slug>` already exists on `worktree-<slug>`, it reports no-op. If the path exists with the wrong branch, or the branch is checked out elsewhere, it fails with explicit path/branch context. It should create the branch from current `HEAD` when absent, then run `git worktree add <dir> <branch>`.

5. Make `prune-worktree.ts` target only the configured managed path for the slug, remove the worktree before deleting the branch, and let `merge-issue` keep its existing stale-prune sweep for prunable leftovers. The finalized merge order should be merge, worktree-dependent cleanup, remove worktree, delete reachable branch.

6. Wire both global trees atomically per surface. `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` should call `bun issues/.scripts/resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`, and `prune-worktree.ts`; `~/.claude/skills/implement-issue/SKILL.md` and `~/.codex/skills/implement-issue/SKILL.md` should call `create-worktree.ts` at the `I-ready` entry. The existing script copies in both `merge-issue/scripts/` folders are byte-identical today, so deleting both copies after moving one canonical copy is the cleanest DRY path.

7. Account for self-application. This leaf cannot rely on its own future `create-worktree.ts` wiring before that script exists. The implementation contract should say how the leaf execution itself gets onto the issue branch/worktree under today's rules, then use the new script in the acceptance walkthrough after it exists.

8. Verify current discovery behavior instead of adding a central skip guard. The live `discoverSeriesStates` starts from top-level entries under `issues/`, and `collectPhysicalArtifacts` is series-rooted. Add the agreed comment near that walk and include an assertion in the verification battery that nested checkout `state.yaml` files under `issues/worktrees/` are not treated as canonical live issue state. Keep `framework:verify` away from live `issues/` data; live issue audit belongs in explicit lifecycle audit lanes (`.claude/docs/framework-overview.md`).

# Risks

- The stale implementation scaffold is the largest immediate risk. If synthesis misses it, execution could reintroduce a stored `branch` field or a speculative discovery guard that the approved planning brief already rejected.
- Moving scripts from global skill folders to project-local `issues/.scripts/` changes invocation context. The implementation must preserve repo-root resolution and avoid assuming the caller's current directory.
- The shared-worktree invariant means both consultants target one branch and one worktree. The create script must fail loud on branch/path mismatch, because auto-correcting would hide exactly the cross-tool collision this leaf is meant to make explicit.
- The live `pr-prompt-intake` worktree move is outside ordinary file editing. It needs `git worktree move` verification and should not be simulated by filesystem move commands.
- Global tree edits are not protected by this repo's test harness unless the verification explicitly diffs and scans both trees.
- The existing moved scripts use some shell-string command construction. Since these files are already being relocated and touched, prefer `execFileSync`/`spawnSync` argv forms for dynamic paths instead of preserving brittle string interpolation.

# Simpler Alternative

The simplest partial path is to flip `issues/config.yaml`, update `.gitignore`, move the live worktree, and leave the duplicated skill-local scripts/manual lifecycle alone. I do not recommend it: it would satisfy the location symptom while missing the leaf's core outcome, which is one project-local plumbing copy and automatic create/prune behavior shared by Claude and Codex.

# Checklist

- [ ] Promote `implementation/plan.md` from the approved planning decision before execution approval; remove stale `P-draft`, stored-branch, and discovery-guard wording.
- [ ] Flip `issues/config.yaml` to `worktree_root: issues/worktrees` and swap `.gitignore` from `.claude/worktrees/` to `issues/worktrees/`.
- [ ] Update `.claude/worktrees` fixture/test literals in `issues/.scripts/lifecycle.ts`, `.claude/workflow/scripts/audit-reference-index-drift.ts`, and `.claude/hooks/tests/test-merge-docs-scripts.ts`.
- [ ] Move `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, and `merge-branch.ts` into `issues/.scripts/`; delete both global copies and delete `lifecycle-resolver.ts` from both trees.
- [ ] Rework relocated scripts to import `./lifecycle.ts` directly and call `readConfig`/`branchForSlug`; preserve their CLI arguments and JSON outputs.
- [ ] Add `issues/.scripts/create-worktree.ts` with exact-match no-op and fail-loud mismatch behavior.
- [ ] Add `issues/.scripts/prune-worktree.ts` scoped to the configured managed worktree path.
- [ ] Update both `merge-issue/SKILL.md` copies to call `bun issues/.scripts/...`, wire prune into FINALIZE, and change stale managed cleanup to `issues/worktrees/`.
- [ ] Update both `implement-issue/SKILL.md` copies to create the issue worktree at the `I-ready` entry.
- [ ] Move `.claude/worktrees/pr-prompt-intake` to `issues/worktrees/pr-prompt-intake` using `git worktree move`, then verify with `git worktree list --porcelain`.
- [ ] Add the discovery-coupling comment and verification assertion without adding a speculative central skip guard.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`, `bun issues/.scripts/lifecycle.ts --audit-bridge`, `bun run framework:verify`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run hooks:typecheck`, and `git --no-pager diff --check`.
- [ ] Run scans showing no `.claude/worktrees/` reference remains across the repo and both global skill trees, and no worktree plumbing remains duplicated in either `merge-issue/scripts/` folder.
- [ ] Run a manual create/prune walkthrough after the scripts exist: create `issues/worktrees/<slug>` on `worktree-<slug>`, resolve it, prune it, and confirm branch cleanup ordering.

## Rebuttal Addendum

Claude's implementation position is broadly right on the mechanics. I accept the tightened literal inventory, the coupled fixture-triple warning, the five merge-skill reference sites per tree, preserving `git rev-parse --show-toplevel` instead of switching to `defaultRoot()`, and the `prune-worktree.ts` no-`--force` posture. Those are execution-grade refinements that should be carried into synthesis rather than treated as disagreements.

The main place I disagree is Claude's R1 framing: the series-leaf name passed to `create-worktree.ts` should not be a user decision or a new contract fork. The authoritative lifecycle identity already exists in `issues/issue-state-refactor/state.yaml` as the leaf key `worktree-relocate-automate`, and the configured lifecycle vocabulary says issue lifecycle phase and identity come from `state.yaml` while paths are slug-only or marker-only (`.claude/docs/llm-context.md`). For a standalone issue, the worktree name is the issue `slug`; for a series leaf, it is the series leaf key. That yields `branchForSlug("worktree-relocate-automate", config) == "worktree-worktree-relocate-automate"`, which is cosmetically awkward only because this leaf's slug starts with "worktree", but it is the correct deterministic branch under the approved derive decision. The implementation synthesis should pin that rule, not ask the operator to choose another naming source.

I also want to preserve the distinction between "planning is executable" and "`implementation/plan.md` is executable." Claude says the approved planning decision is directly executable; that is true as a decision, but the actual implementation contract file is still a stale scaffold that says `P-draft`, still mentions the stored-branch surface, and still names a discovery guard. The next safe step is still to rewrite `implementation/plan.md` from the approved planning decision and both implementation positions before anyone runs `implement-issue`. Otherwise the workflow would ask the execution skill to trust the wrong canonical file.

One smaller implementation point: Claude correctly calls out `execFileSync("git", ["rev-parse", "--show-toplevel"])`, but the same argv-form discipline should apply anywhere the relocated scripts execute git with dynamic paths or branch names. The existing scripts currently use shell strings in places such as `git -C ${worktreePath}` and `git merge ${branch}`; because this leaf is already relocating and touching those scripts, synthesis should require `execFileSync`/`spawnSync` argv calls for dynamic values rather than preserving brittle shell interpolation.

So my synthesis recommendation is: adopt Claude's sharper surface counts and ordering details; keep Codex's requirement to rewrite the stale implementation brief before approval; resolve R1 as "series leaf key is the worktree name"; keep create/prune scripts dumb and positional; put the name-resolution responsibility in the global skill wording that invokes them; and use argv-form git calls for dynamic script operations.

## Addendum Log

- 2026-06-01: Placeholder scaffold created during leaf-05 materialization. Implementation phase not yet open (planning in progress at `P-draft`).
- 2026-06-01: Wrote Codex's independent implementation position after planning approval advanced the leaf to `I-draft`. Read `implementation/plan.md`, the approved sibling `planning/plan.md`, configured grounding docs, the live lifecycle module, the audit/test surfaces that pin `.claude/worktrees`, and the duplicated global `merge-issue` script surfaces. Did not read `implementation/claude.md`.
- 2026-06-01: Wrote Codex's implementation rebuttal against Claude's independent implementation position only. Accepted Claude's execution refinements on literal counts, coupled fixture triples, merge-skill reference sites, preserving `git rev-parse --show-toplevel`, and no-force prune behavior. Pushed back on R1 as an implementation detail already determined by lifecycle identity: standalone issue slug or series leaf key, with this leaf using `worktree-relocate-automate` and deriving branch `worktree-worktree-relocate-automate`. Leaf remains `I-draft` because Claude's owned rebuttal addendum is still pending.
