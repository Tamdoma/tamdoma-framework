# What is the batch execution model for the 8 parallelizable skills?

## Question
Seed A5/A8/A10: one forked `<prefix>-<verb>-batch` skill per batch subroutine, prep writes manifest and contiguous batch assignments, finalize syncs from disk, blueprints split every parallelizable phase into prep, execution, finalize, one generic make-batch-handoffs.sh. Sub-questions: units per worker (A6: 5 to 8), parallel_max 2 everywhere (DB6), who re-probes fork concurrency after upgrades and where it is recorded, and the repair lane shape (D2/D3: one `repair {kind, items}` unit field, one `targeted/<kind>.md` per parent skill, `repairs_with` on gate phases).

### Carries
- Harness fact: forked skills run at most 2 concurrently, undocumented, whatever `background` says.
- Seed F15: 8 pages per worker, 3 turns, $0.37 per page. Repair at $0.25 per page versus rewrite at $1.01.

## Findings
- (both) No `*-batch` skills and no make-batch-handoffs.sh on main. write-content has sync-manifest.sh only.
- (B, DB6) parallel_max 5 still on six skills. 2 everywhere doubles wall-clock per round for them.
- (B, P9) batch-writer.md:55 calls batch_id, manifest_path, batch_assignments_path identity-only while validate-parallel-execution.ts:377 requires them.
- (A) The seven leftover reports (manifest churn, context load, exploration, sidecar size, spill files, killed worker in_progress) are all consequences of the current batch-writer: workers editing the manifest, reading at runtime, no injected read list. A5 and A11 remove each cause.
- (A, F20/A45) mockups has no batch skill and its route is not dispatchable. F32: extraction batch of 5 is too small.
- (A, F9/F14) Without a repair lane the only remedy for a flagged unit is a full rewrite.
- (A) Live constants: parallel_max 5 with units_per_agent_per_round 5 on wireframe, mockup, compositions, components, technical-seo. dev-build-astro parallel_max 5. test-audit-deliverable 3/3. write-content 2/8. _template comments still show 5/5.

## Resolution (partial)
Operator 2026-09-12: "19a | 20 - explain it more | 21a | 22 - can we have multiple forks with 2 each? | 23a | 24a | 25a | 26a". One forked batch skill per batch subroutine. 8 units per worker default, audits 3. Probe script under `_shared/scripts` plus a LESSONS.md line per concurrency result. Repair lane: one `repair {kind, items}` unit field, `targeted/<kind>.md` per parent skill, one conditional inject line, one make-repair-handoffs.sh, gates emit `repairs`, gate phases marked `repairs_with`. One generic make-batch-handoffs.sh under `_shared/scripts`. Workers never write the manifest; finalize derives status from disk. Open: Q20 phase split (pending explanation), Q22 nested forks (docs check running).
- (A, docs check 2026-09-12) Official docs do not document the 2-concurrent fork limit or any setting to raise it. `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` (default 3) allows nesting, but whether a nested fork gets its own concurrency budget of 2 is undocumented. Whether `Skill` can appear in a fork's `allowed-tools` is undocumented. Q22 needs a probe, not a decision.

- (A, 2026-09-12) Subphases: the concept exists as a doc rule only. phase-decomposition-rules.md SPLIT-01 says a skill with prep, execution, batch or finalize steps should be split into phases, and blueprint phases carry a `scope:` label (prep, execution). No hook reads `scope` for lifecycle purposes. In local-business-website only content-writing is split (prep + execution, no finalize). composition-maps, development-data-extraction and development-page-assembly are single phases carrying prep, batch and finalize inside one phase.

Operator 2026-09-12: "20a | 22a". Apply SPLIT-01 to every parallelizable phase in every blueprint (all three website blueprints, seo satellite-network, landing-pages advertising-landing-page) plus `global/_template`: prep phase (parent skill subroutine, orchestrator side), execution phase (forked batch skill), finalize phase (parent skill subroutine, sync from disk). The concurrency probe script also probes nested forks (a dispatcher fork running two workers); batch math plans on 2 concurrent until a recorded probe says otherwise. Foreclosed: website-only split; skipping the probe.
