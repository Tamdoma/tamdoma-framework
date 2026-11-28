# review-A — family-route-unit, check.review

Base reviewed: `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`
Head reviewed: `98f3a55875840b3729ac9896fe2e8dadb67c0e79` (38 files, +814/−880)

## Verification evidence read

- `implementation/check-fru-final-lane-*.log` — batch-lane-fixtures 24 pass / 0 fail on the head.
- `implementation/check-fru-final-spine-*.log` — schema-spine 37 pass / 0 fail on the head.
- `implementation/check-fru-break-c4-exact-lookup-*.log` — deliberate break red with `drain-cleaning emits the edited row / Expected to contain MUTATED-DRAIN-ROW`.
- `implementation/check-fru-break-c3-binding-removal-*.log` — deliberate break red with `binding rows for member pipe-repair: []`.
- `implementation/check-fru-verify-full-2-*.log` — full verify green: cheap 20.7s exit 0, core 374.7s exit 0; `akrogon verify` reports leaf green with receipt `3c735b99-a7da-4975-afdd-f9bfbd825301 tree=635c083f…`. The tree hash is unchanged by the two message-only README amends, so the receipt covers the reviewed head's tree.
- composition-spine suite independently rerun in review: 106 pass / 0 fail — design's no-re-record reason (schema-only branches do not reach stage 10, and no stage-10 input carries schema facts) confirmed by inspection.
- Paid usage: 2 of 2 budgeted capture sessions, both run-check-logged with session ids in `implementation/report.md`; the second session's cause (plan-time fixture data-shape error) is recorded. Within grant.

## What the diff does, judged

- Lane deletions complete: no `schema_facts`/`schema_unit_ids`/`SCHEMA_FACTS` reference remains in `batch-lane.ts`; the extraction-repair test keeps its lane-manifest targeting proof through `source_paths`. Facts reached items by row-spread, so removing facts at the prep source plus the join/refusal deletions covers D3.
- `schema-graph-rendering.md` selection rewrite matches D2 verbatim including the trailing-slash rule cited to render-coverage; the recorded worker pages implement it conformantly (checked `[...service].astro` and `index.astro`: file import, slash-insensitive lookup, verbatim graph emission, no inlined ids, no-entry-no-emission branch).
- `dev-assemble-batch/SKILL.md` read-stage deletion is safe: the transcript of capture `0b5be93c` shows `schema-graph-rendering.md` reaches the worker through the injected `phases/page-assembly` library mapping, so the contract still reaches the reader.
- Deleted stage-5 injector-halt test is a true duplicate: `inject-schema-facts.test.ts:132` tests the same `SCHEMA_FACTS_MISSING:<route>` stderr contract directly at the injector boundary.
- Deleted lane inline-facts tests pin exactly the removed behavior — correct deletions with the reason recorded.
- Deliberate-break proofs are present and red for the right reasons; the corrected expectations (glob import, binding serialization) cite real capture output as the implement exception rule requires.
- `capture.ts` writes the facts file pre-session, snapshots inputs, copies the worker log; the fixture conversion (blocks-shaped member data, inverse trailing-slash pair, drain-cleaning converted from custom to planned member) matches D5.
- `family-membership.ts check` resolver input, render-coverage ownership derivation (`.page-map.json` `src/pages/` source → family unit `path`), and finalize/generate-status-pages consumers are untouched, consistent with design exclusions; the step-2.2 halt text correctly extends coverage to member routes.

## Fix

### F1 — prep Step 3 example still teaches per-member family units

`compute-batch-assignments.md` Step 3's example partitions `[services-plumbing, services-electrical, services-hvac]` as three separate unit ids in one batch. Under this leaf those three pages are members of one family and must appear only inside one `family:<key>` unit — the per-member shape is exactly what produces the `output_path collision` refusal the leaf exists to eliminate (#649). Brief done-criterion 2 requires "Steps 3 and 4.5 examples showing a family unit"; the design's correction section repeats it ("Steps 3 and 4.5 examples rewritten", C P2). Step 4.5's example complies; step 3's does not.

- Realistic source: the page-assembly orchestrator reading this subroutine on any family-bearing site — the prose is the worker-facing instruction the brief itself says no script executes, so the example is the only shape guidance the partitioning step carries.
- Consequence today: a partitioning reader following the example emits one unit per member; those members share one root rest route file as their `path`, and `batch-lane.ts create` refuses the batch `output_path collision`. The leaf's own central defect persists on the documented path.
- Criterion hit: brief done-criterion 2.
- Scope of repair: the step-3 example's second batch becomes a family unit (`unit_ids` naming `family:services` beside custom ids, `page_count` counting unit rows), matching step 4.5's example.

## Nits

### N1 — criterion-1 lane test decorates the family unit with a `members:` key nothing consumes

The test fixture writes `members:` rows under the family unit; prep's documented emission carries `composition_path` + `data_files` instead, and no lane code reads `members` (the one mention in `batch-lane.ts` is a comment about yaml node paths in `sync`). The collision/fit behavior the criterion exercises depends only on `path` and serialized size, so the proof is unaffected. Deferred because it is input cosmetics, not a behavior gap. Promoted if prep ever emits `members` or the lane starts reading it — then the test silently diverges from the real shape.

### N2 — "formspark tolerates duplicate registration across member pages" is asserted, not derived

Step 4.4's new sentence claims duplicate tolerance. Nothing in `formspark.md` states it, though the mechanism plausibly holds (form identity is the provisioned `form_id`; per-page POSTs to one form are the normal multi-page pattern). Deferred: the claim steers no branching logic, only explains why no splitting exists. Promoted if a formspark run ever rejects the second registration of one key.

### N3 — composition-spine no-re-record reason lives only in the design

The design requires the seat to record why stage-10 is not re-captured; neither `plan.md` nor `implementation/report.md` carries the one line, though the substance is verifiable (suite green, no schema facts anywhere in stage-10 inputs). Deferred: the verification outcome is unaffected. Promoted only if a future recapture judgment misreads the silence.

## Verdict

**fix** — one Fix (F1), a brief-named done-criterion violation with the leaf's central defect as its consequence. Everything else reviewed is consistent with the plan, the design's binding decisions, and the live contracts.
