# Brief: per-batch-scratch

## What

Batch dispatch gives each batch handoff its own scratch folder, `outputs.scratch_dir: .temp/batch-scratch/<handoff id>/` (gitignored, inside the repo), minted by `batchHandoffJson`. `pretool-skill.ts` creates it with the other declared output directories. The rendered batch worker context, once in `_shared/scripts/context-build.ts` for every batch skill, says temp files go only in that folder and nothing outside it is deleted. `skill-completion.ts completeDispatchResult` removes the completing handoff's scratch folder on create, rewrite and repair completions.

## Why

Tamdoma/tamdoma-framework#880: parallel write-satellite-batch forks shared the parent session's scratchpad through Bash, overwrote each other's helper scripts, and the scratchpad was cleared mid-round. Write/Edit isolation already exists (#51); a per-batch folder outside the session scratchpad removes the shared space for every batch-lane skill and survives any scratchpad clear.

## Done-criteria

1. `batchHandoffJson` emits `outputs.scratch_dir` equal to `.temp/batch-scratch/<handoff id>/` for create, rewrite and repair batch handoffs, and the handoff validator accepts it, while a handoff whose `outputs.scratch_dir` is outside `.temp/batch-scratch/` (for example `/` or `src/`) is refused and the completion hook deletes nothing for it. Proof: own test.
2. Dispatching a batch handoff through `pretool-skill.ts` creates that folder; a forked caller's Write and a Bash write under it pass every write hook (fork-scratch, orchestrator-work). Proof: own tests at the hook boundary.
3. The rendered worker context of a batch skill names the folder as the only place for temp files and forbids deleting outside it. Proof: own test that renders a batch handoff's context.
4. When the completion hook completes a batch dispatch, that handoff's scratch folder is gone and sibling batches' folders remain. Proof: own test.
