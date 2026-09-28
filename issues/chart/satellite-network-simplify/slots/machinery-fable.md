# Machinery fit for satellite work (Fable, HEAD 58f525efb)

Constraint honored: no hook, lane, injector, route or batch-script change. Subscription sessions only.

## 1. What the machinery already offers

F1 Route-conditional loading. A blueprint phase's `route:` picks one ordered subroutine list from the skill's `routes:` map (skill-shape-contract.md:88-90,143,164). The injector prints only that route's subroutine files (inject-context.ts:119-130,158-162) and only the libraries those subroutines declare under `context_loading.targets.subroutines` (inject-context.ts:176-187). Satellite already uses it once: `route: satellite` on per-site-design-system (satellite-network.md:29). Limit: one route per phase, so per-page-kind loading via routes means one phase per group.

F2 Batch loading by work item. A `batch:` skill selects subroutines from `work.items[].unit_type` and `repair.kind` (inject-context.ts:147-156), prints the parent's quickref and `batch.libraries` (:173-174,180-181), and is rendered into a pooled `meta-batch-slot-N` fork (:218-239, batch-slot-pool.json size 5). This is the only place in the machinery where loading is conditional per work item instead of per phase. Existing batch skills: write-batch (units = 16 page types, repairs = missing_sections/violations, write-batch/SKILL.md:18-41), dev-extract-batch, design-compose-batch and six more, all `background: true`, pinned model and effort.

F3 Completion. A `parallelizable: true` phase is never auto-advanced by the hook; it emits `parallel-worker-done` and the orchestrator advances after `sync-manifest.sh` shows no pending unit (posttool-core.ts:369-377, parallel.md:81-83,106-108). A non-parallelizable phase advances on every skill completion (posttool-core.ts:392, hook-state-checkpoint.ts:316-343). That is the whole of #48: every per-site phase dispatched N times on a non-parallelizable phase walks the counter N steps.

F4 Script lane. Declared at skill-shape-contract.md:75 and invoke-contract.md:132 only. No hook reads `lane` (grep across .claude/hooks: the only consumer is contracts-verify.ts:299-308, which rejects any `lane: script` skill outside the hard-coded set at :259-268). So a script-lane skill gets no pretool validation, no declared-output window, no log gate and no phase advance. The orchestrator runs two Bash calls in its own context and does Step 8 by hand.

F5 Bash guard. `bun <path under .claude/>` with `.spec` arguments is a trusted runner (classify-spec-bash-mutation.ts:62-63,912-921). `bash x.sh` is not (#56). Every satellite script is `.ts`, so forks and the orchestrator can run them.

F6 Already the pattern. Per-site skills that are a fork wrapping one script: arch-define-entity SKILL.md:75, test-audit-satellite-network per-site.md:33, cast-satellite-status-report per-network.md:30, dev-anonymize-dom full-pipeline.md:29, dev-cf-pages-deploy per-site.md:48. Those forks load handoff + principles + quickref + one subroutine and run one Bash call.

## 2. Writing satellite prose (10 sites, ~12 pages/site, ~14 page kinds)

The writer today: `model: claude-fable-5-1`, `effort: medium` (write-satellite-content/SKILL.md:8-9), no `context_loading`, route `default` injects only `phases/per-site` (SKILL.md:61-65). The 14 page-kind targets, prep, validation and finalize subroutines (~900 lines, wc) are read ad hoc by the worker. The scripts under scripts/ are replay-only in the dispatcher (per-site-dispatch.ts:116, replay.ts:27-37), so production prose is written by the fork itself.

O1 Current per-site fork. 10 sessions. Context: handoff + principles-write (28) + quickref (51) + per-site.md (73) injected, then ~800 lines of subroutines plus persona, sitemap, link-plan, dilutors, bans, providers read by hand. Advance: per-site-content-weave is not parallelizable (satellite-network.md:50-52), so site 1's completion advances the phase (F3). Hits #48 directly. #55/#56: not involved. Quality: one persona per session, voice isolated. Risk: 12 pages and all injection by hand in one growing context.

O2 Satellite batch skill (`write-satellite-batch`, parent write-satellite-content, `units:` = page kinds -> `targeted/page-kind-*`, `repairs:` = `violations` -> a targeted scan-repair). Sessions: 1 prep (parent, route `prep`) + ceil(120/8) = 15 batch forks + 1 finalize + repair round = ~18. Better: set `units_per_agent_per_round: 12` and let prep order the manifest site by site, so contiguous batches (parallel.md:81) are one site each: 1 + 10 + 1 = 12 sessions, 5 concurrent. Context per batch: quickref + `batch.libraries` + one subroutine per page kind present (<=14 x ~30 lines) + the item reads named in `batch.reads` (persona, sitemap page, link-plan slot, bans). Nothing read ad hoc. Advance: the phase is parallelizable, so the hook does not advance (F3) and the orchestrator closes it after sync-manifest. #48 avoided by construction. #55: handoffs must carry `work.items` (inject-context.ts:149); hand-authored handoffs in that shape completed on a consumer (seed 55, Urgency). #56: `make-batch-handoffs.sh` cannot run under the guard; the workaround is the Write tool or a `.ts` wrapper under `.claude/` (F5). Both are pre-existing blockers on every batch phase, not satellite-specific. Quality: batch = site keeps one persona per session. The worker may run `bun .claude/skills/write-satellite-content/scripts/*.ts` for scan and injection (F5) if its `allowed-tools` includes Bash (dev-extract-batch does: SKILL.md:9).

O3 Reuse write-content/write-batch. Units are website page types (write-batch/SKILL.md:18-34), specs come from IA (prep/extract-unit-specs.md), libraries are humanizer/SEO. Satellite needs sentinels, dilutor placeholders, proper-noun allowlists and refusal records (write-satellite-content/SKILL.md:112-120). Nothing reusable except the lane shape. Reject.

O4 Routes per page-kind group on the current skill. 10 sites x 2-3 groups = 20-30 sessions, still non-parallelizable, #48 on every completion. Only gain is a smaller context per session. Reject.

Recommendation: O2 with batch = site.

## 3. Deterministic phases

Adding names to `SCRIPT_LANE_SKILLS` (contracts-verify.ts:259-268) edits the framework verifier and amends the sentence "the audited set is the eight non-forked admin skills and dev-build-redirects" (skill-shape-contract.md:75). Under the operator's rule that is a machinery change. Script lane also gives up validation, window and log gate (F4). Do not use it.

Cheapest fork shape, all within machinery: `routes: default: [phases/run]`, where `phases/run.md` is one instruction to run `bun <skill>/scripts/run-network.ts "$ARGUMENTS"`, read the log path it returns, and return. Frontmatter pins the cheapest `model:`/`effort:` (fields already declared per skill, e.g. SKILL.md:7-8 everywhere). Injected context is handoff + principles + quickref + one short subroutine. This is F6 today, per site. Change the script to loop all sites of the network so the phase runs once: persona, IA, schema, link allocation, image slots, anonymize, audit, status, deploy each become one fork per network. One completion per phase means #48 cannot fire on them (F3).

Constraint to respect: a fork may not call another skill (skill-shape-contract.md:61-69). A network-wide plan phase must therefore be one skill that owns or imports the plan scripts (generate-persona.ts, generate-sitemap.ts, link allocator, image manifest). That is skill consolidation, not machinery.

## 4. Recommended shape

| # | phase | skill / lane | sessions |
|---|---|---|---|
| 1 | foundation-init | manual/system (existing) | 0 |
| 2 | network-research | arch-discover-providers fork, model does search (existing route) | 1 |
| 3 | network-plan | one fork, thin route, script loops sites: persona, sitemap, schema, link allocation, image slots | 1 |
| 4 | content-prep | write-satellite-content route `prep`: script writes unit manifest (unit_type = page_kind, one batch per site), page briefs, `_batch-assignments.yaml` | 1 |
| 5 | content | write-satellite-batch via meta-batch-slot-1..5, `parallelizable: true` | 10 |
| 6 | content-finalize | write-satellite-content route `finalize`: sync-manifest, scan, injection, front matter, post-weave; emits `repairs`, `repairs_with: write-satellite-batch` | 1 (+ <=10 repair) |
| 7 | build-audit-status | one fork, thin route, script: build all sites, final-byte audit over HTTP, STATUS.html (Q2 decides renderer vs Astro) | 1-2 |
| 8 | network-human-gate | checkpoint | 0 |
| 9 | domain | existing route (dev-cf-domain-purchase) | as today |
| 10 | deploy-status | one fork, thin route, script: deploy, liveness, status | 1 |

About 17-20 sessions versus ~145. Resolved by shape: #48 for every once-per-network phase and for content (parallel lane), #51 (no two forks of one skill run concurrently; batch workers are distinct slot skills writing only declared outputs, two turns, no scratch). Left open and prerequisite for phase 5: #55 (handoff shape, workaround: author `work.items` handoffs) and #56 (guard, workaround: Write tool or a `.ts` generator wrapper). Left open, framework-owned: #43.

## 5. Disagreements with forks/process-shape.md

D1 "Content stays one Skill call per site" as direct per-site dispatch hits #48 on every completion (F3) and reads ~900 lines ad hoc (section 2). The batch lane with batch = site keeps 10 writing sessions, loads only the page kinds present, and is the one lane where the hook does not advance per completion. The fork should name the batch lane, not a repeated per-site fork.

D2 "Scripts do all deterministic work" cannot mean script lane. No hook implements it and the audited set is closed (F4). Deterministic phases stay forks with a thin run-script route, once per network.

D3 The target "one Skill call per network phase (~7)" holds only after per-site scripts are consolidated under one skill per phase, because a fork cannot invoke sibling skills (skill-shape-contract.md:61-69). The fork's count omits that prerequisite.

D4 The operator's question ("subcommands no allow for conditional loading of scripts and libraries") has an answer in the machinery already: `batch.units`/`batch.repairs` keyed by unit_type (inject-context.ts:147-156) and `context_loading.targets.subroutines[].libraries` (inject-context.ts:183). The writer uses neither today (no `context_loading`, one-entry route). The fork's findings do not mention it.

D5 Agreement: "8 of 14 per-site skills are scripts wrapped in an agent" matches F6. Keep that wrapper shape, change only the loop scope from site to network.
