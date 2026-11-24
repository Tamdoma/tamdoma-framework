# Brief: specs-hold-no-copies

## What

Unit specs stop holding copies of record facts and of the SEO plan, and writer pages stop holding the H1. `write-content` prep (`subroutines/prep/extract-unit-specs.md`) no longer writes `business.*`, `team`, `location_details`, `trust_facts` or any other free-form fact key, `offices`, `purchase_facts`, or `seo.title`, `seo.description`, `seo.h1`; the record paths a unit needs and `meta-mapping.md` go into its `source_paths`, never `context_paths`, and the writer reads them (its page's H1 from the plan). `carry-wireframe-briefs.ts` `carrySpec` stops writing `h1` and keeps its `H1_MISSING` halt. Writer unit templates and `kit/contracts.md` drop the `#` H1; `check-writing-pages.ts` drops its hero-H1 finding; `write-review-copy/subroutines/lanes/website.md` drops rule 11 and reads product facts from the record for rule 10. `check-purchase-facts.ts` is deleted; the `PRODUCT_RECORD_MISSING` admission halt stays. `write-batch/SKILL.md` `batch.reads.repair` adds `source_paths`, and `batch-lane.ts` `reconcile --add` copies a unit's record paths into `source_paths`. Only `area_facts` and `reviews`, written by scripts, stay in specs. The client-voice-spine stages whose model-facing input changes are re-recorded once under this leaf's grant. Consumes the build's H1 from the SEO plan delivered by `h1-from-seo-plan`.

## Why

A rating removed by operator decision stayed in 129 unit specs, and three meta descriptions in specs still said it, so a later rewrite or a repair route that reads a spec without re-speccing can bring it back (Tamdoma/tamdoma-framework#819); the H1 was stored three times (#832). Signpost 1a deletes stored downstream copies.

## Done-criteria

1. A spec written by prep from a fixture business folder holds no record fact key other than `area_facts` and `reviews`, no `offices` or `purchase_facts`, and no `seo.title`, `seo.description` or `seo.h1`; the unit's manifest row lists the record files it needs in `source_paths` and not in `context_paths`.
2. A changed business record leaves every untouched unit's writer outcome record current: no unit turns `pending` from a record change alone.
3. A writer worker, a repair worker (`batch.reads.repair`) and a unit added by `reconcile --add` can each read the record paths in their `source_paths` at the real PreToolUse read gate.
4. Writer pages carry no `#` H1, `check-writing-pages.ts` passes them, and the built hero H1 comes from the SEO plan.
5. `batch-lane.ts fit` places a 133-unit website plan, each unit reading its record files and `meta-mapping.md`, within its existing cap.
6. The re-recorded client-voice-spine website, local and ecommerce prep, write and review stages replay through their real consumers and checks on the leaf's head with no hand-patched recording, each recording naming its source run, revision and capture command.
