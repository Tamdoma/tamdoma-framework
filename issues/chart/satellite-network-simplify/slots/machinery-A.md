# Machinery fit: slot A

## 1. What exists
- Batch skills load only what the items need: inject-context.ts:132-157 maps each `work.items[].unit_type` to a parent subroutine and each `repair.kind` to a repair subroutine; libraries come from `batch.libraries` (:176-187). write-batch (parent write-content) is the working example: units per page type, repairs `missing_sections`, `violations`, model/effort in frontmatter.
- Routes load only their subroutines and mapped libraries (context_loading, inject-context.ts:176-187).
- Parallel lane: posttool emits parallel-worker-done and the orchestrator advances when no pending units remain (invoke-contract.md:130). #48 hits only non-parallelizable per-site phases; content-weave is one of them.
- Skill frontmatter sets `model` and `effort` per skill (write-satellite-content: claude-fable-5-1 / medium; write-batch: claude-opus-4-8 / medium).
- Script lane (skill-shape-contract.md:75, invoke-contract.md:132): no Skill call, no worker. Audited set in contracts-verify.ts:296-310. No blueprint uses a script-lane skill as a phase except global _template (admin-project-status); no hook references the script lane, so phase advance for a script-lane blueprint phase is unproven.

## 2. Writing
Recommend a `write-satellite-batch` skill, parent write-satellite-content, following write-batch:
- units: page_kind -> targeted/page-kind-<kind> (14 exist).
- repairs: banned_words -> reroll procedure, missing_links -> link repair, allowlist_violation -> name repair.
- items: pages. One batch holds one site's pages so voice stays in one session.
- prep (allowed_prep): a script writes per-page unit specs (persona fragment, allowlist, provider context, link slots, banned list).
- finalize: a script injects links, writes front matter, manifest, refusals; checks produce repair items for a follow-up batch.
- Sessions for 10 sites x ~12 pages: 10 writing sessions (plus repair batches only when checks fail), each loading only its page-kind docs. Parallel up to parallel_max.
- Completion goes through the parallel lane, so #48 does not apply to content.
- Depends on #55 (work.items never emitted) and #56 (guard blocks make-batch-handoffs.sh): batch-and-bash-lane becomes a prerequisite.
- Risk: pages of two sites in one session would blend voice; forbid it.

## 3. Deterministic phases
- Script lane membership is one audited-set line, but blueprint phase advance on the script lane is unproven. Treat as machinery change unless B/Fable show it works.
- Without it: fork lane, one network-level skill per phase with a `run` route whose only subroutine runs the script over all sites, `model` set to the cheapest model and `effort: low`. One small session per phase.
- Existing per-site skills keep their current routes for other blueprints; the satellite blueprint names a new network route (e.g. `route: network`) on each.

## 4. Shape
init (manual) -> providers+pools research (fork, once) -> plan (fork thin route, once) -> content (write-satellite-batch, 1 per site) -> build+audit+status (fork thin route or renderer, once; Q2) -> gate -> domain (existing) -> deploy (fork thin route, once).
10 sites: about 7 network sessions + 10 writing sessions. Today ~145.
Leaves #48 for other non-parallelizable per-site phases elsewhere (phase-completion chart).

## 5. Disagreement with process-shape findings
The "one Skill call per site for content" line should become one batch per site through the batch lane.
