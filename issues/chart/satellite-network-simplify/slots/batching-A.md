# Batching: slot A

## How it works at HEAD
- Two mechanisms. batching.md is a legacy sequential fallback for one oversized deliverable (batching.md:3-18, BATCH_CONTINUE loop). The real one is the bounded-batch parallel lane (parallel.md:46-208).
- Trigger: skill declares `parallelizable: true` + `unit_execution.batching.units_per_agent_per_round`; the mandate fires on unit evidence (work.items, unit_spec_path, batch_assignments_path, batch/* route) (skill-shape-contract.md:127-131).
- Blueprint shape: `<phase>-prep` / `<phase>` / `<phase>-finalize` triple, plus a gate phase with `repairs_with: <batch-skill>` (parallel.md:306). Live example: local-business-website.md:30-50 (write-content prep -> write-batch execution -> write-content finalize -> test-verify with repairs_with: write-batch).
- Prep (parent skill route `prep`): writes unit specs, manifest.yaml, `_batch-assignments.yaml` with contiguous batches of units_per_agent_per_round (default 8) (parallel.md:81,87).
- Handoffs: `make-batch-handoffs.sh` writes one handoff per batch with `work.items` (unit_id, unit_type, path) (parallel.md:94). `make-repair-handoffs.sh` writes repair units `repair: {kind, items}` (:95).
- Dispatch: one message per round, up to parallel_max Skill calls to `meta-batch-slot-<n>` (pool in _shared/constants/batch-slot-pool.json), 45-minute round deadline under the 60-minute output window, failed batches re-run only pending units (parallel.md:98-107).
- Worker: forked, background, pinned model/effort, two turns (read all, write all). Gets parent kit, batch.libraries and only the unit/repair subroutines its items name (inject-context.ts:132-157,176-187; parallel.md:82,294-295). Never writes the manifest.
- Finalize: `sync-manifest.sh` marks units complete from files on disk, then single-writer aggregation (parallel.md:83,96).
- Completion: posttool emits parallel-worker-done; the orchestrator advances when no pending units remain (invoke-contract.md:130).
- Repair: gate emits `repairs`; only `targeted/<kind>.md` for flagged parts is injected (parallel.md:168-174).

## Broken today
- #56: the Bash guard blocks make-batch-handoffs.sh, so the only generator of the right handoff shape cannot run.
- #55: hand-written handoffs put units under inputs.units; inject-context iterates work.items only, loads zero subroutines, no typed halt. dev-extract-batch expects spec_path the script never emits; dev-extract-batch lacks reads:.
- So the lane works on paper, and the website blueprint's content writing depends on it with the same two defects.

## Fit for satellite writing
- Strong fit: page kinds map to units (14 targeted/page-kind-* exist), checks map to repair kinds, completion runs through the parallel lane so #48 does not apply.
- Needed: satellite batch skill (parent write-satellite-content), prep route that writes unit specs per page, finalize route (link injection, front matter, manifest), verify gate with repairs_with.
- Voice: one batch = one site's pages. Assignment must partition by site, not only contiguous count; set units_per_agent_per_round to cover one site (~12) or keep 8 with site-contiguous ordering and persona injected per batch.
- Sessions for 10 sites x 12 pages: prep 1, batches 10-15, finalize 1, verify 1, repairs only on failure. All subscription.
- Prerequisite: fix #56 and #55 first (batch-and-bash-lane chart). They also unblock the website blueprint.
- Deterministic phases: batching adds prep/finalize overhead and parallel forks for work a script does in one loop. Not a fit.
