# Design: family-route-unit

## Binding decisions, verbatim

### Session signposts (issues/chart/report-owner-sweep/forks/signposts.md; copy at issues/chart/state-field-bugs/forks/signposts.md)

Applicable questions:

2. Reports parked on drafts or part-delivered (B M1): (a, recommended) check each parked draft against main, hand off what is now unblocked, keep a need-blocked draft parked on its named need, re-decide a part-delivered remainder on the new evidence; (b) re-chart from scratch; (c) close part-delivered reports. Steers #649, #650, #787, #818, #819, #832, #863.
3. Remove or add (B M2, C M1, operator words this session): (a, recommended) fix the earliest point that makes the bad state impossible and delete the chore, check, exemption or helper it makes redundant; add only what removal cannot prevent; (b) keep rules and chores, patch with exemptions and new checks; (c) drop the mechanical floor and rely on model review. Steers #649, #650, #832, #876, #878, #879, #880.
4. Where a recurring defect is fixed (B M3): (a, recommended) once, at the shared layer that owns the invariant (batch dispatch for fork scratch space, the shared log and outcome contract, one services contract every local phase reads), without sweeping unrelated blueprints; (b) in the one reported skill; (c) audit every blueprint. Steers #649, #877, #878, #880, #882.
6. What proof closes a fix (C M2, operator "No flaky tests"): (a, recommended) a deterministic test at the real boundary over fixtures and recorded output; a live or rendered run only where the defect cannot exist in a fixture (rendered width, Cloudflare API); live outside hosts never sit in a test; (b) a live consumer rerun per fix; (c) a code read. Steers every leaf, notably #787, #863, #876-#881.

Taken:

A's picks under full autopilot (operator words 2026-11-25 "Full autopilot mode"), not operator words: 1a, 2a, 3a, 4a, 5a, 6a, 7a. Reasons: 1a, the carried answers still match this session's operator words; 2a, the parked drafts were reviewed and only waited on blockers that have since landed or on needs the standing 3b answer now covers; 3a and 4a are the operator's 2026-11-25 words ("reducing the redundancy by removing redundant code ... Only if new functionality is absolutely needed, add on to it"); 5a is 1a applied to logs; 6a is "No flaky tests" plus 5a; 7a puts the cheapest unblocked work first, and office-page-choice before the other new charts because it holds a live client checkpoint. No chart dropped.

Session account: the session prioritizes removing the cause over adding checks, finishing parked work, deterministic proofs and one fix at the owning layer; it gives up live-consumer proof where a fixture can hold the defect, and repairs of state already written in live consumers.

Split of the handed intake (A's, at the signposts): #819 and #832 resume one-home-per-fact (drafts h1-from-seo-plan, specs-hold-no-copies), #818 resumes thin-and-geo-templates (drafts canonical-list-binding, composition-contract-by-prop), #649 resumes state-field-bugs (draft family-route-unit), #863 resumes satellite-design-fit (site 4 remainder). report-owner-sweep keeps #650, #787, #780, #781 and records their waits.

Excluded here: 1 (carried locks, applied through 3a, 4a and 6a), 5 (no script-computed log field in this leaf), 7 (chart order).

### Family route unit (issues/chart/state-field-bugs/forks/family-route-unit.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a`.

- 1a: decided by signposts 3a/4a and the operator's "removing redundant code". Prep writes the injector output to `src/data/shared/schema-facts.json` (offer runs `src/offers/<slug>/data/schema-facts.json`). Every page imports it at build time and emits `{"@context":"https://schema.org","@graph": facts[<route>].graph}`. The batch lane carries no facts: `schema_unit_ids`, the `create` `SCHEMA_FACTS_MISSING` check, the `repair` facts join and refusal, the worker's inline-facts paragraph and finalize's "carries schema_facts back" sentence are deleted. What already catches a missing route: the injector halt, prep's planned-route-without-page halt and the post-build `schema-conformance` gate. Refresh path: rerun prep. Rejected 1b, which keeps two transports for old manifests. Prep rewrites manifests each run, and no old-shape manifest could assemble a family anyway (C). Rejected the families-only file, which means two transports forever. No standing dissent (C accepted 1a).
- 2a: decided by C's scratch run. `family:<key>` cannot equal a route-derived slug, so the silent `byId` overwrite cannot happen. Precedent: `site-review:<cause>`. Rejected 2b, which silently drops the hub page on the #649 site's shape, and `<key>-template`, which still collides with that slug. No dissent.
- 3a: decided by `forms-provision.md` Step 1. A template form has one key over every member route, and a stem split makes a separate family. Rejected 3b, which adds selection logic for a case that cannot arise. No dissent (C accepted).
- 4a: decided by speed and price. One paid worker re-record under the standing grant, with the family's facts rows as fixture data, so the producer recordings stay valid. Rejected 4b, a second paid session proving unchanged producer behavior (C D2). No dissent.

Pitfalls bound into the leaf: the manifest-id assertion, not only exit codes (C P1); Steps 3 and 4.5 examples rewritten (C P2); prep rerun named as the refresh path (C P4); offer facts location checked against "Offer-Scoped Paths" (C P5); `.page-map.json` member `unit_id` join left unchanged (C P7); capture runs from a committed clean tree.

Correction 2026-11-25 (A, autopilot, after C's final-shape check slots/family-route-unit-final-check-C.md), adopted whole:
- F1: `fixtures/schema-spine/scripts/capture.ts` `workerStage` and `schema-spine.test.ts` are owned and rewritten to the file transport (no inline rows, no `schema_unit_ids`, injector output written to the seeded site's `src/data/shared/schema-facts.json`, a family seed added). This is distinct from the batch-lane-fixtures deletions.
- F2: a route whose `facts` has no entry for it emits no JSON-LD, which is the unplanned-route case the conformance gate already treats leniently. The proof seeds facts rows for the family members.
- F3: criterion 1 is a regression pin over the new shape at 150 members, not red-before. Prep prose holds the fixed mechanism and no script runs it. Criterion 5's repair half is the red-before case (`SCHEMA_FACTS_MISSING` refusal at head).
These adopt C's own fixes. The mandatory leaf review checks them in the drafts.

### Earlier pick superseded

issues/chart/state-field-bugs/forks/state-field-fixes.md Taken 3a ("one writer per file and `validatePartition` staying intact. The worker never reads the facts file") still holds. Its final shape's line "the batch lane reads either inline `schema_facts` or `schema_facts_path` so published manifests keep working" (slots/state-field-fixes-final-shape-r3.md Q3) is replaced by pick 1a above. No dual reader is built.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- Lane mechanics (criteria 1, 4, 5) are proven by fixture tests at the `batch-lane.ts` CLI and the astro build boundary. These are the cheapest tests that catch the failure.
- Criterion 5's repair half is the bug-fix-shaped removal and shows red at head. Its create half is a regression pin, green at head (A,C). Criterion 1 is a regression pin on the new shape: the fixed mechanism lives in prep prose, which no script runs, so criterion 2 is read by the reviewing seat.
- The worker is a model stage. Criterion 3 replays one real recorded run. The leaf changes model-facing worker inputs (`schema-graph-rendering.md`, `dev-assemble-batch/SKILL.md`, `page-assembly.md`) and the capture inputs, so the schema-spine worker stage needs one fresh paid run under the standing grant in readiness.yaml. The producer recordings stay valid: no producer-facing input changes, and the family's facts rows are fixture data. The recording is re-captured, never hand-patched.
- composition-spine `recordings/stage-10` (no schema binding) is not reached by the schema-only instruction branches. The seat records that reason, or re-captures it if its judgment differs.
- Tests that pin removed behavior (batch-lane-fixtures cases for inline `schema_facts` in `create` and `repair`, and the `SCHEMA_FACTS_MISSING` refusal) are deleted with their reason. No test keeps a hand-copied list of another file's entries. No count, share or text match stands in for a model choice: the facts graph is emitted verbatim, so it is a literal contract.

## Leaf architecture

Owned surfaces:
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`: Step 2.2 writes the facts file and stops attaching per-unit facts or `schema_unit_ids`. Step 2 emits one unit per family. Step 3, Step 4.5 and their examples show a family unit. Step 4.4 adds the family `form_keys` rule. Validation list updated.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`: Named Template Types (the route imports the facts file and emits each member's graph keyed by member route) and the CUSTOM and SECONDARY schema step (the page imports the facts file). Offer runs use `src/offers/<slug>/data/schema-facts.json` per "Offer-Scoped Paths".
- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md` `## Selection`: the batch branch reads the route's entry from the imported facts file. Keys are the injector's route strings, and a page matches its route compared without a trailing slash, the `.page-map.json` comparison in `verify/render-coverage.md`. This one sentence is the canonical key rule that page-assembly.md's family, custom and secondary steps point at (A,C). A missing entry emits no JSON-LD.
- `.claude/skills/dev-assemble-batch/SKILL.md` `## Work` Read stage: drop the `work.items[].schema_facts` sentence and its `SCHEMA_FACTS_MISSING` reply.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`: the one sentence on the repair unit carrying `schema_facts` back.
- `.claude/skills/_shared/scripts/batch-lane.ts`: delete the `schema_unit_ids` check in `create` and the `schema_facts` join and refusal in `repair`. The `source_paths` join in the same `repair` block stays (C). `validatePartition` and `fit` are unchanged.
- `.claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts` `workerStage`: no inline rows and no `schema_unit_ids`. It writes the injector output to the seeded site's `src/data/shared/schema-facts.json`, adds the family seed, and drops its own inline-facts assertion.
- `.claude/hooks/tests/schema-spine.test.ts` and `fixtures/schema-spine/` (family seed, `stages.json`, re-recorded `recordings/worker/`): rewritten to the file transport.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts`: the inline-facts cases are deleted with reason, and criteria 1 and 5 add their cases here or in a new test file.

Consumers of the changed state:
- `verify/render-coverage.md` "Page-unit derivation" maps a route through `.page-map.json` to the manifest unit whose `path` equals the entry's one `src/pages/` source. A family unit's `path` is the route file, so it owns every member route unchanged. Not touched. The page map's member `unit_id` stays unmatched.
- `finalize/page-assembly-finalize.md` Step 11 collects one binding per collection entry (`page-assembly.md` Named Template Types step 8). Unchanged.
- `generate-status-pages.mjs --schema-facts` reads the same route-keyed facts shape. Unchanged. Finalize Step 8 keeps its own injector run.
- `_shared/scripts/context-build.ts` injects Formspark instructions for a nonempty `item.form_keys`. Unchanged, and the family unit carries rows under the 3a rule.
- Post-build `schema-conformance` (`verify-schema-conformance.js` `inspectRoutes`) checks planned routes and treats an unplanned route with a bound graph leniently. Unchanged.
- The injector halts `SCHEMA_FACTS_MISSING:<route>`, and prep halts on a planned route with no page unit. These stay, and they are what catches a missing route after the lane check is deleted.

Open for the plan:
- the fixture family's members, routes and facts rows. The custom `drain-cleaning` composition already claims `/services/drain-cleaning/`, so reusing that route means converting that page into a member (C). Member facts rows may be added to the fixture-site copy before the build, since the worker never reads the file;
- how the key rule is applied: prep writing normalized keys by script, or the page's lookup comparing without a trailing slash;
- the run-check timeout for the one paid capture, sized under lifecycle-rules and recorded (capture.ts reads no budget variable);
- where criteria 1 and 5's cases live.

Exclusions: render-coverage and finished-site-review (already map member routes); a dual reader for old inline manifests (pick 1a); per-member page files and member units sharing a path (3a); a solo-family batching rule; producer re-records (pick 4a); the composition lane's own duplicate-id handling in `validatePartition` (outside this outcome, recorded only); any client site write. The capture runs from a committed clean tree, since the driver refuses a dirty one (charting proof).
