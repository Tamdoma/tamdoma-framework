# Design: per-batch-scratch

## Binding decisions, verbatim

### Parallel batch forks share the scratchpad (#880) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/batch-scratch-dir.md)

Question:

1. Where do parallel batch workers keep temporary files so they cannot clobber each other or the parent?
   - 1a (recommended) Batch dispatch gives each batch its own folder, `.temp/batch-scratch/<handoff id>/` (gitignored, inside the repo), as `outputs.scratch_dir`; the rendered worker context says temp files go only there and nothing outside it is deleted; the lane removes the folder when the batch syncs. Covers every batch-lane skill.
   - 1b Extend the fork-scratch hook to Bash by literal path match and announce the own folder at `SubagentStart`.
   - 1c Name a per-batch folder in the slot render (A's map).

Taken:

A's pick under full autopilot, not operator words: 1a.

- Reason: the shared batch dispatch layer already mints a per-batch id and declares outputs, so declaring one scratch folder there covers every batch-lane skill once (signpost 4a), and per-batch folders outside the session scratchpad survive any scratchpad clear (C rebuttal R2). It needs no unproven payload field. Rejected: 1b, unproven payload and literal path matching misses computed paths; 1c, no `agent_id` at render time.
- Standing dissent (B): only a Bash guard stops a fork deleting the parent's scratchpad files; 1a does not cover non-batch forks such as design-satellite-homepage. Recorded: a fork can still `rm` outside its folder through Bash, as under the AC6 decision.

Binding mechanisms carried into the leaf:
- `batchHandoffJson` adds `outputs.scratch_dir: .temp/batch-scratch/<handoff id>/`.
- The rendered batch worker context names that folder as the only place for temp files and forbids deleting anything outside it.
- `batch-lane.ts sync` removes the batch's scratch folder after a successful sync.

Correction 2026-11-25 (A's, after slots/final-shape-B.md D3 and slots/final-shape-C.md D2):
- Cleanup moves from `batch-lane.ts sync` (which has no handoff id and never runs on repair rounds) to `skill-completion.ts completeDispatchResult`, which holds the completing handoff on create, rewrite and repair completions and removes its `outputs.scratch_dir`.
- `pretool-skill.ts` creates `outputs.scratch_dir` with the other declared output directories, so it exists at worker start.
- Write admission: `validate-orchestrator-work.ts validateWritePath` asks for a declared-output window only when `isSkillOutputPath` blocks, which covers `.spec` skill outputs, so a fork write under `.temp/` needs no admission (A, read 2026-11-25). C's point stands as a proof: the done-criterion runs a fork Write and Bash write to `.temp/batch-scratch/<id>/` through the write hooks and shows both pass, and the handoff validator accepts the new `outputs` key.
- The worker guidance is rendered once in `_shared/scripts/context-build.ts` for every batch skill (B D5), not in write-satellite-batch SKILL.md.

Correction 2026-11-25 (A's, after slots/leaves-review-B.md R1 and R2-scratch): `HandoffOutputs` gains `scratch_dir`; `validate-handoff-schema.ts validateOutputPaths` accepts it only as a strict child of `.temp/batch-scratch/`; `completeDispatchResult` removes only a resolved path strictly inside `<repo>/.temp/batch-scratch/` and refuses anything else. Repair-round handoffs already reach `batchHandoffJson` through `batch-lane.ts emitHandoffs`.

Signposts carried (A's picks under full autopilot, /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/signposts.md `## Taken`): 1a one home per fact, one executable contract every side imports, a test only as a done-criterion's proof, new walks only with no migration code; 3a fix the earliest point and delete what it makes redundant; 4a fix once at the shared layer; 5a a fact a script computes lives where only the script writes it; 6a deterministic test at the real boundary over fixtures and recorded output. Operator words 2026-11-25: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Standing design: /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md. Here: no live or paid call; fixture handoffs drive the real dispatch, render and completion hooks; whether a model obeys the scratch instruction is not tested; no new test machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/scripts/batch-size-fit.ts` `batchHandoffJson`: `outputs.scratch_dir`.
- `.claude/hooks/types/index.ts` `HandoffOutputs`: `scratch_dir`.
- `.claude/hooks/validation/validate-handoff-schema.ts` `validateOutputPaths`: accepts `scratch_dir` only as a strict child of `.temp/batch-scratch/`, with the existing path-security check.
- `.claude/hooks/pretool/pretool-skill.ts`: create `outputs.scratch_dir` beside the other declared output directories.
- `.claude/skills/_shared/scripts/context-build.ts` `buildContext`: one scratch instruction for every batch skill naming `outputs.scratch_dir`.
- `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult`: remove the completing handoff's `outputs.scratch_dir` only when the resolved path is strictly inside `<repo>/.temp/batch-scratch/`, refusing anything else.

Consumers relying on unchanged state: `validate-orchestrator-work.ts validateWritePath` asks for a declared-output window only when `isSkillOutputPath` blocks (`.spec` skill outputs), so `.temp/` writes need no admission; `validate-fork-scratch.ts` allows any target outside the session scratchpad. Both are proven by criterion 2, not assumed.

Repair-round handoffs reach `batchHandoffJson` through `batch-lane.ts repair` → `emitHandoffs`, so criterion 1 covers them.

Exclusions: Bash guard in `pretool-bash-lease.ts` and SubagentStart announcement (cut, payload unproven, CHART.md Off route); non-batch forks such as design-satellite-homepage; the inline hash commands (render-evidence-contract, #879). File overlap: `context-build.ts` with render-evidence-contract; `skill-completion.ts` and `pretool-skill.ts` with script-outcome-sidecar (merge order only).
