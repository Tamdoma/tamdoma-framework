# Machinery fit and batching: merged (A, B, Fable) at HEAD 58f525efb

Constraint: machinery unchanged framework-wide; subscription only, zero writer API calls.

## What exists (all)
M1 Route loading: a phase's `route:` picks one subroutine list; injector prints only those subroutines and their `context_loading` libraries (inject-context.ts:119-130,158-162,176-187). One route per phase.
M2 Batch loading per work item: a `batch:` worker gets the parent kit, `batch.libraries`, and only the subroutines mapped from `work.items[].unit_type` and `repair.kind` (inject-context.ts:132-157). The only per-item conditional loading. Libraries are not selected per unit type (B, F).
M3 Parallel phase completion: a parallelizable blueprint phase never auto-advances; orchestrator advances after no pending units (posttool-core.ts:369-377). Non-parallelizable phases advance on every completion (:392), which is #48.
M4 Script lane: closed audited set (contracts-verify.ts:259-268,303-306); no hook implements it (no validation, window, log gate or advance). Do not use (all).
M5 Existing pattern: most per-site satellite skills are already a fork that runs one script (F: arch-define-entity SKILL.md:75, audit per-site.md:33, status per-network.md:30, anonymize full-pipeline.md:29, deploy per-site.md:48).
M6 A fork may not call another skill (skill-shape-contract.md:59-69). A network phase must be one skill that owns or imports its scripts (F, B).
M7 `bun <.claude/...>.ts` is a trusted runner under the guard; `bash x.sh` is not (classify-spec-bash-mutation.ts:62-63,912-921) (F, B).

## Batching, how it works (all)
Prep (parent route `prep`: unit specs, manifest.yaml, _batch-assignments.yaml) -> execution (batch worker via meta-batch-slot-1..5, 5 concurrent, units_per_agent_per_round per worker, 45-minute round deadline, two turns: read all, write all, never writes manifest) -> finalize (parent route `finalize`: sync-manifest.sh from disk, single-writer aggregation) -> gate with `repairs_with` (repair units get only targeted/<kind>). Live on local-business-website.md:30-56 and ecommerce. parallel.md:73-107,168-174. batching.md is a separate emergency fallback, not this.

## Broken or unproven in the batch lane
- #56: make-batch-handoffs.sh (and repair/sync helpers) are .sh; guard blocks them (all).
- #55: correct shape is produced by the helper (make-batch-handoffs.sh:144) but it cannot run; hand-written handoffs with inputs.units load nothing, no typed halt; parallel.md:150-157 example still shows inputs.units (F); dev-extract-batch lacks reads (B, F). Headline "nothing emits work.items" overstated (B).
- No producer writes the `repairs` file any gate consumes (F B15).
- sync-manifest.sh:30-35 matches only column-zero `- unit_id:`; the shipped init-manifest example indents differently (B F5).
- write-content prep caps at 5 batches ignoring the per-worker bound, and orders init-manifest before extract (B F4). Satellite prep would be a script, so not inherited.
- Assignment completeness only warns (make-batch-handoffs.sh:83-89) (B F6).
- parallel.md:290 cites manifest-enforcement.ts, which does not exist (F B16).
- Slot carriers pin no model/effort and --render strips the worker's frontmatter, so a worker's model pin does not apply (B).
- No same-HEAD end-to-end prep -> slots -> finalize run exists; a consumer finished batches with hand-written handoffs (seed 55) (B, F).

## Agreed shape
- Deterministic phases: one fork per network phase, thin `run` route, script loops all sites, cheapest model/effort pinned in frontmatter. Requires consolidating per-site scripts under one skill per phase (M6). Not script lane (all).
- Research: one fork per network (all).
- Content: a satellite batch worker `write-satellite-batch`, parent write-satellite-content, units = page kinds -> existing targeted/page-kind-*, repairs -> targeted fixes, reads per mode; one batch = one site's pages; prep and finalize are scripts behind thin routes; finalize runs scans, injection, front matter and writes the repairs file (all as eventual shape).
- Deterministic phases do not use batching (all).

## Disagreements
G1 Timing of batch content. (A, F) Use the batch lane now for satellite content; fix #55/#56 and the lane defects first as their own chart. (B) The freeze forbids fixing shared batch machinery here; run content now as 10 per-site forks under a parallelizable blueprint phase with aggregate completion; move to batching after the lane is fixed and measured. Operator decides whether bug fixes to existing machinery count as "changing the machinery".
G2 Batch size. (A, F) units_per_agent_per_round = largest site page count so each batch is one site: 10 workers. (B) keep 8: 20 site-contained workers; batching is not automatically cheaper than 10 per-site forks, it bounds context and retries.
G3 #56 workaround. (F) a .ts wrapper or Write-tool handoffs. (B) no workaround or hidden helper under the freeze. (A) fix #56 properly in batch-and-bash-lane.

## Session counts, 10 sites x 12 pages
- Today: ~145.
- Batch content, batch = site (A, F): ~17-20 (init 0, research 1, plan 1, content prep 1, content 10, finalize 1 + repairs, build/audit/status 1-2 (renderer) or +10 (Astro), domain as today, deploy 1).
- Per-site forks for content (B interim): 17 renderer / 26 Astro outer calls.
