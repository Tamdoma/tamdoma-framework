# Seeded Issue

## Observed Behavior

Running `/admin-activate-workspace website` on a freshly initialized project (Direct mode, no workspace active) had its runtime-state writes under `.spec/workspaces/website/` blocked by the pretool spec-path hook. The hook only admits writes under `.spec/workspaces/<name>/` once the root sentinel `.spec/orchestrator/state.md` already carries `workspace: <name>`. The skill's documented procedure creates the runtime state (step 3) before it sets the sentinel (step 6), so following the steps in order fails on the first workspace activation. The worker completed only by reordering the steps itself: sentinel first, then runtime state.

Separately, `/admin-project-init` could not copy the `.spec-template` files with `cp` because the Bash pretool hook refuses schema-bound copy destinations under `.spec/` and demands canonical Write/Edit. The skill text says "copy byte-for-byte", which the sanctioned write lane cannot express directly, so the byte-identical requirement had to be reproduced by hand.

## Expected Behavior

The activation skill's step order should match what the hooks enforce. Either the skill sets the root sentinel before creating workspace runtime state, or the hook admits runtime-state scaffolding for the workspace being activated. Following the SKILL.md steps literally on a fresh project should succeed without the worker improvising a different order.

The init skill's "copy byte-for-byte" instruction should be achievable through a lane the hooks allow, or the hook should admit copies from `.claude/workflow/.spec-template/` into `.spec/`.

## Where It Happened

Framework bootstrap sequence in a consumer project: `/admin-project-init` followed by `/admin-activate-workspace <name>`. Surfaces involved are the two admin skills and the pretool hooks that gate `.spec/` writes.

## Reproduction Context

Fresh consumer project with the framework installed and no `.spec/` folder. Run `/admin-project-init`, then `/admin-activate-workspace website`. Recurs on every first activation because the sentinel has no workspace yet. Second and later activations of the same workspace do not hit it.

## Urgency

Low. The worker recovered by reordering and the workspace ended up correct. It costs one confused spawn per new project and leaves the skill documentation contradicting the hook contract.

## Grounding Anchors

- `.claude/skills/admin-activate-workspace/SKILL.md` — steps 3 and 6 create runtime state before setting the root sentinel
- `.claude/skills/admin-project-init/SKILL.md` — "copy byte-for-byte" from `.claude/workflow/.spec-template/`
- `.claude/hooks/validation/validate-spec-path.ts` — `workspaceSpecPrefixPattern` returns null when no active workspace, so workspace-scoped paths cannot resolve
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — classifies Bash copies into `.spec/` as unresolved schema-bound writes

## Detected Overlap

- seed:declared-output-window-blocks-versioning — shared: .claude/hooks/validation/classify-spec-bash-mutation.ts
