# Third bench check: slot B

2026-12-03. Checked S1 and S7 only.

## S1: no disagreement with the shape. Three conditions to write into it.

- **G1 The committed prep input holds deliverable files only, no hook state.** Hook state drops dispatch windows past a time limit counted from `opened_at` or `completed_at` (`.claude/hooks/infrastructure/hook-state-tracking.ts`, the prune around `DECLARED_OUTPUT_WINDOW_TTL_MS`). A committed `.hook-state.json` would carry old times and be pruned or misread on the first run. Commit the manifest, the batch assignments and the brief.
- **G2 One proof dispatch before the 5 baseline runs.** No existing capture starts the write step from a committed prep output. In `unique-pages` the write step ran on what the prep step had just left on disk. If the committed input is refused, 5 baseline runs are lost. One trial dispatch settles it and counts toward the cap.
- **G3 A changed prep shape is a changed input.** If a later chart changes the manifest or assignment format, the committed input must be remade, and the before side of this job rerun (bench 2a: same inputs).

Batches of one page are an accepted shape: `validatePartition` only caps batch size from above (`.claude/skills/_shared/scripts/batch-lane.ts:114`), and 15 fixture files under `.claude/hooks/tests/fixtures` already set `units_per_batch: 1`. Three pages meets the orchestrator's own floor: "Fewer than 3 items total (overhead not worth it)" (`.claude/workflow/orchestrator/parallel.md`, section "When NOT to Use Parallel Execution").

Overlap proof: state it as "each agent's first assistant row is earlier than every other agent's last assistant row". A script checks that from the three subagent files. Record the fan-out figure beside it: summed agent time divided by wall time.

## S7: 70 may not cover every chart. The estimate missed the two added jobs.

My 70 and slot C's 55 to 60 were made before S6 added the astro job and the walk slice. After S6 there are 5 jobs, and S3's skip rule is gone. A chart that changes context for every dispatch touches all 5.

Count by chart, 5 runs per job:

- baseline 15
- lean-walk-control: slice before and after, 10
- lean-astro-lane: astro job before and after, 10
- lean-website-blueprint: slice after, 5
- lean-batch-context: 3 to 5 jobs, 15 to 25
- lean-skill-text: 2 to 4 jobs, 10 to 20
- lean-shared-libraries or lean-deliverable-record: 0 to 10
- the G2 proof dispatch: 1

Total 66 to 96. The cap of 70 holds only at the low end. Nothing breaks at the cap, because the next run waits for the operator, but the reason recorded under round 2 ("every chart that changes what a model reads gets its numbers") is not guaranteed.

One rule keeps it near the low end without a new judgment call: a chart reruns a job only when its diff changes a file that job loaded. The job's loaded files are the Read and Skill paths in its baseline transcript, so a script can list them and compare.
