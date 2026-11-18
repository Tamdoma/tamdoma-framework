# Design: family-route-unit

## Binding decisions, verbatim

### Signposts (issues/chart/state-field-bugs/forks/signposts.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### State field fixes (issues/chart/state-field-bugs/forks/state-field-fixes.md, Taken)

- 3a: decided by one writer per file and `validatePartition` staying intact. The worker never reads the facts file. Rejected 3b: the parallel workers would race on the route file.

Leaf split: five independent leaves in one issue, with no blocked-by. The shared `unit-outcomes.ts` file is a merge-order matter only.

Excluded here: the other four picks belong to their own leaves in this issue.

### This leaf's final shape (issues/chart/state-field-bugs/slots/state-field-fixes-final-shape-r3.md, Q3)

· #649 (leaf family-route-unit)

- One unit per template family whose `path` is the family's route file; custom and secondary pages unchanged.
- [corrected, C,E] Prep writes schema facts to a data file (`src/data/shared/schema-facts.json`, `src/offers/<slug>/data/` for offers) and emits only `schema_facts_path`; the batch lane reads either inline `schema_facts` or `schema_facts_path` so published manifests keep working.
- [corrected, C] The worker never Reads the facts file; the route imports it at build time.
- [corrected, C over E] No solo-family batching rule; fit decides.
- [corrected, B] Proof: a synthetic mixed site whose resolved membership is compared with emitted URLs and bindings per member id; a one-member fact change appears in the built page without re-dispatching the family; render coverage and repair map member ids to the family unit.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by its own fixture test at the script or hook boundary, which is the cheapest test that catches the failure. A bug-fix criterion shows its test red before and green after. No model or outside stage is under test, so there are no recordings, paid calls or live runs. A test that pins a literal the change removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only, and every proof runs on framework fixtures.

## Leaf architecture

Owned: `compute-batch-assignments.md` (family unit, Step 2.2 schema facts to file); `.claude/skills/_shared/scripts/batch-lane.ts` `loadDeclaredBatches`, `repair` and the `SCHEMA_FACTS_MISSING` check in `create` (inline or path); `.claude/skills/dev-assemble-batch/SKILL.md` `## Work` (no Read of the facts file, and the route imports it); `schema-graph-rendering.md`; the render-coverage member mapping; `.claude/hooks/tests/schema-spine.test.ts`.

Consumers of the changed state:
- `batch-lane.ts` `validatePartition` is unchanged. One writer per file still holds, and the family unit is that writer.
- Page-assembly `#### Named Template Types`: the route resolves member entries with `getEntry` at build time, and the worker reads `templates/<family>.json` and section components, never every member JSON (C).
- `approved-page-data.js` and `verify-astro-data-granularity.js` already skip the facts locations (C).
- The bindings' `unit_id` is already the member writer id (E).

Open for the plan:
- which file and function hold the render-coverage and repair member-to-unit mapping;
- the cheapest boundary that shows the per-member render (an Astro build of the synthetic site, or route `getStaticPaths` evaluation);
- whether inline facts in published manifests are ever written again by `repair`.

Excluded: member units with a shared-path allowance (3b, rejected); per-member page files; a solo-family batching rule; any client site write.
