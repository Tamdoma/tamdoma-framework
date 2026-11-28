# Parallel batch forks share the scratchpad (#880)

## Question

1. Where do parallel batch workers keep temporary files so they cannot clobber each other or the parent?
   - 1a (recommended) Batch dispatch gives each batch its own folder, `.temp/batch-scratch/<handoff id>/` (gitignored, inside the repo), as `outputs.scratch_dir`; the rendered worker context says temp files go only there and nothing outside it is deleted; the lane removes the folder when the batch syncs. Covers every batch-lane skill.
   - 1b Extend the fork-scratch hook to Bash by literal path match and announce the own folder at `SubagentStart`.
   - 1c Name a per-batch folder in the slot render (A's map).

### Carries

- Signposts and operator words as in forks/required-facts-landable.md `### Carries`.
- Related closed: #51 (fork-scratch hook for Write/Edit, `validate-fork-scratch.ts`, AC6 left Bash uncovered), #434 (closed by operator, no fix).
- #879's leaf replaces the inline hash one-liners (forks/evidence-fields-rendered.md).

## Findings

Map and rebuttal sources as in forks/required-facts-landable.md. Main bc8ea67550, 2026-11-25.

Research (tier better-than-training, inspected code this repository, 2026-11-25):
- `validate-fork-scratch.ts` limits fork Write/Edit under `scratchpad_dir` to `<scratchpad_dir>/<agent_id>/` and allows any target outside the scratchpad (`isInside` guard, fork-scratch.test.ts "fork Write repo path") (B,C; C rebuttal R2). It landed at 30eb2e894c, an ancestor of the reporter's release a1fa171, so the reported overwrites went through Bash (A).
- `pretool-bash-lease.ts` is the only Bash PreToolUse hook; `subagentstart-lifecycle.ts` only observes (A,B).
- `batchHandoffJson` (`_shared/scripts/batch-size-fit.ts`) mints the per-batch id and declares `outputs.deliverable_dir` and `outputs.log_path`; `validate-orchestrator-work.ts` admits worker writes under a live declared-output window (C rebuttal R2).
- `.temp/` is gitignored (`.gitignore`) and already used for repo-local scratch (`admin-client-handover/scripts/run-client-handover.ts`) (A, 2026-11-25). Placing scratch there avoids `logs/` path rules and step-commit noise that `.spec` placement brings (B rebuttal).
- 1c: the slot render runs before `agent_id` exists (B,C).
- Who cleared the scratchpad is unknown (A,B,C); b19's sed over sibling repo files is out of scope (B,C).

## Charting proofs

- 2026-11-25, A, free observation attempt: a headless `claude -p --model haiku` run with PreToolUse:Bash and SubagentStart capture hooks, launched through `akrogon run-check --name bash-payload-probe --holder <chart>/direct`, to see whether those payloads carry `scratchpad_dir` and `agent_id`. Result: refused by the Claude Code permission classifier before launch; nothing ran, nothing to clean up. Limits: no Bash or SubagentStart payload shape is observed; the repo's recorded payloads (fork-terminal-stop transcripts) show `scratchpad_dir` only in session metadata, not in a Bash hook payload.
- Cut: 1b's Bash guard and SubagentStart announcement rest on that unobserved field, so they are cut from this chart's contract under the Take proof rule and recorded in CHART.md `## Off route`.

## Taken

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
