# Leaf review, wireframe-brief-control, slot B

Read 2026-11-19: the three leaf drafts, CHART.md, the fork corrections as copied into the designs, and live source at the framework working tree. Paths under `.claude/`.

override-keys-name-sidecar-sections: no defects.

## claims-need-a-record

### R1. Criterion 1 needs a stage 7 re-record the grant does not cover

- File and point: brief.md criterion 1 ("the ia-spine suite passes on them"), readiness.yaml `grants[0].operations`, design.md "State changes and consumers" (default answer "formally stale and recorded").
- Fact: the stage 7 replay runs `check-seo-plan.ts` with `--wireframes` on the stage 6 set, against recorded SEO output whose sources name a section id per route (`hooks/tests/ia-spine.test.ts`, block "stage 7: SEO planning", helpers `SeoSources` and `seoForeignSection`, read 2026-11-19).
- Fact: the fixture README lists "the case recorded wireframes" as a stage 7 re-record trigger (`hooks/tests/fixtures/ia-spine/README.md`, Stage 7, "Re-record a case when any of these change", read 2026-11-19).
- Fact: this leaf changes the instructions that produce sidecars, so re-recorded section lists will differ from the 2026-11-17 ones.
- Consequence: when a recorded SEO source names a section the new stem no longer holds, stage 7 fails, not just goes stale. The suite then cannot pass without a `capture-seo-planning.ts` run. The grant allows only `capture-wireframes.ts`, so the leaf stops at its own criterion with no allowed move.
- Fix: add `capture-seo-planning.ts` for the three cases to the grant's operations and bounds, with its cost. Or state in criterion 1 that stage 7 is re-recorded only if its replay fails, and cover that case in the grant.

### R2. A sixth home of the first-sentence rule is outside the owned surfaces

- File and point: brief.md criterion 3 ("no home of the old first-sentence rule remains"), design.md Correction point 2 and "Owned surfaces".
- Fact: `skills/arch-create-wireframe/subroutines/definition/section-skeleton.md`, Output block, reads `resolution_brief: [first-sentence answer, then what the section resolves]` (read 2026-11-19). The finalize model follows this file for every stem with no sections read (`subroutines/finalize/pool-stems.md` Step 2, Stems).
- Consequence: the criterion fails as written, or the worker edits a file the leaf does not own. If it is left, default-tier sidecar briefs keep the rule, and after page-briefs-take-the-stem-brief those briefs reach every page of the stem.
- Fix: add `section-skeleton.md` to the homes in What, criterion 3 and Owned surfaces.

### R3. Criterion 2 passes when no claim topic appears

- File and point: brief.md criterion 2.
- Fact: every clause is conditional on a claim topic existing ("each claim topic dropped has", "names each hosted claim topic"). The new card rule changes how the card model writes claim subjects, so a re-record with none is possible, and national and ecommerce may hold none today.
- Consequence: the criterion can pass with the pool-stems record rule never exercised. The leaf would close with its main rule unproven and not listed as unproven.
- Fix: the reviewing seat names at least one claim topic waived for a record gap across the three cases. If none exists, "the record check in pool-stems" joins the list of what stays unproven.

### R4. The record list omits two Buffalo record files that hold claims

- File and point: design.md Correction point 1, the list pool-stems reads.
- Fact: Buffalo's business folder holds `business/usp.md` and `media/credentials.md` (tree read 2026-11-19 by a Haiku agent, contents not opened). Neither matches the list.
- Consequence: if a licence or selling-point claim is recorded only there, pool-stems waives it as "missing record", and the brief loses a backed topic.
- Fix: the plan opens both files once and either adds them to the list or records why they are not claim records.

## page-briefs-take-the-stem-brief

### R5. The sub-point filter widens #714's unlanded-key gap

- File and point: brief.md criterion 2 ("or to an operator `required_topics` entry of the stem is absent"), design.md Interfaces.
- Fact: assembly builds `operatorRequired` from every operator topic of the stem, whichever section key holds it, and emits an operator topic only in a section whose id equals its key (`skills/arch-create-wireframe/scripts/assemble-wireframes.ts`, `operatorRequired` and `operatorTopics`, read 2026-11-19). A key naming a library id the stem lacks passes the check and lands nowhere (seed #714 Not in scope, "the unlanded `required_topics` gap").
- Consequence: with such a key, a card sub-point equal to the operator topic is removed and the operator topic is not emitted anywhere. The point disappears from the page brief with no line printed. Today only a parent topic can vanish this way.
- Fix: filter sub-points against operator topics that are emitted on that page, or state the widened gap under Exclusions so the seed for the unlanded gap covers it.

## Most important

R1. It is the only point that stops a leaf from closing: the #712 suite criterion can fail on stage 7 with no paid run allowed to repair it.
