# Review A: batch-skills

Base: `a8b7920ea` (origin/main merge-base). Reviewed head: `8b4b51f9b`. Diff: 118 files, +1062/-3011.

## Verified

- Ten batch skills exist with conforming frontmatter (`context: fork`, `batch:` block with `parent`/`libraries`/`units`/`repairs`, no `subroutines/`/`routes:`/`unit_execution`). D1, D2.
- `inject-context.ts` batch mode resolves `batch.parent`, emits parent kit + `context_loading.always` + `batch.libraries`, and emits `## Subroutine:` only for `unit_type`/`repair.kind` values present in `work.items`. D3. `replay-injection.sh` mirrors it; both fixture handoffs and the sample log (`Route: whole-skill`, `Turns: 2`) exist. D11, criterion 3 mechanism.
- Parent edits: `routes.batch` and `batch/*` `targets.subroutines` keys deleted, `unit_execution.subroutine_path` repointed to batch skill names, `parallel_max: 2` on all eight, `units_per_agent_per_round` 8 except both audits at 3. D5, criterion 5.
- Five `targeted/<kind>.md` files written with `targets.subroutines` keys and `routes.targeted` entries. D7, criterion 4.
- All `subroutines/batch/*`, `batch-writer-base.md`, `_example-batch.md` deleted. `INJECTED LIBRARIES`/`.libraries.md`/`total_rounds` markers gone; the two remaining `round-robin` hits are `dev-cf-pages-deploy` hosting-account tests, a different domain. D8.
- `validate-parallel-execution.ts` rewrite matches D9 exactly; `manifest-enforcement.ts` dead batch branch removed (D10); mandate/prep/manifest tests rewritten; `test-page-assembly-fidelity-carrier.ts` retargeted to `dev-assemble-batch` with the per-unit `fidelity_source` carrier, consistent with the prep doc change.
- `dev-build-astro` keeps `parallel_mode: internal`, no `unit_execution`; SKILL.md prose repoints page-assembly to `dev-assemble-batch` spawns. D6.

## Findings

### F1 — Fix: prep output cannot produce a batch handoff for 7 of 8 parents

`make-batch-handoffs.sh` (batch-scripts, merged) joins `batches[].unit_ids` against manifest `units[]` (line 71: `($batch.unit_ids // []) as $ids | .units[] | select(...)`). The prep docs this leaf edited still emit the old assignment keys:

- `design-create-components/prep/compute-batch-assignments.md`: `page_paths` lists; manifest units written under `pages:`, not `units:` (Step 6).
- `design-create-compositions/prep/page-planner.md`: `page_ids`.
- `design-create-mockup/prep/variant-planner.md`: `variant_ids`.
- `arch-create-wireframe/prep/compute-template-batches.md`: `template_types`.
- `test-audit-technical-seo/prep/compute-audit-batches.md`: `page_ids`/`template_types`.
- `test-audit-deliverable/prep/compute-check-batches.md`: `check_category`.
- `dev-build-astro/prep/compute-batch-assignments.md` and `compute-content-batch-assignments.md`: `page_ids` (the new `units:` block carries `fidelity_source`, not `unit_ids`).

Only `write-content/prep/extract-unit-specs.md:779` emits `unit_ids`. For every other parent `$ids` is empty, `items` is `[]`, the script skips the batch, and zero handoffs are written. The plan's Interfaces section asserts the unit shape is "written by batch-scripts; satisfied" — it is not. Done criterion: the batch model must function end to end; this leaf owns the parent-side prep contract that feeds the merged generator.

### F2 — Fix: manifest units carry no `unit_type` for 6 of 8 parents

`batch.units` maps key on `work.items[].unit_type`, and the script copies manifest units verbatim. Only `write-content` (`init-manifest`) and `design-create-components` (reusing write-content's manifest) emit `unit_type` on units. `design-create-compositions`, `design-create-mockup`, `arch-create-wireframe`, `test-audit-technical-seo`, `test-audit-deliverable`, and `dev-build-astro` prep docs emit no `unit_type` — so even with F1 repaired, the injector emits no `## Subroutine:` section and every unit is logged failed. The `units` maps (`page`, `variant`, `custom`/`template`, `template-type`, `meta-tags`/`schema`, `universal`/`quality-criteria`/`category-rules`) key on values nothing produces. Same broken contract as F1, distinct fix: each prep doc must stamp `unit_type` matching its batch skill's map keys.

### F3 — Fix: shipped docs still dispatch deleted `batch/*` subroutines

The validator now blocks `batch/*` targets (`test-batch-prep-enforcement.ts` asserts it), so these instructions tell the orchestrator to fire a blocked dispatch:

- `design-create-components/subroutines/phases/whole-skill-default.md:140,146` — "spawn `batch/shape-extraction-batch` agents"
- `design-create-components/subroutines/prep/compute-batch-assignments.md:37`
- `design-create-compositions/subroutines/prep/page-planner.md:26,117` — "consumed by `batch/composition-batch`"
- `design-create-mockup/subroutines/prep/variant-planner.md:20,190,217` — "consumed by `batch/variant-batch`"
- `dev-build-astro/subroutines/finalize/content-extraction-finalize.md:46`, `finalize/page-assembly-finalize.md:39`, `phases/content-extraction.md:62`
- `write-content/SKILL.md:338` — "`batch/batch-writer` routes each unit…"
- `meta-create-skill/kit/partitioned-skill-template.md:104` — template still teaches the `batch/batch-writer` row to new skills

### N1 — Nit: stale numbers in prep docs

`test-audit-deliverable/prep/compute-check-batches.md` example config still says `parallel_max: 3` (shipped frontmatter is 2). `design-create-components/prep/compute-batch-assignments.md` Step 6 manifest example still shows `parallel_max: 5, total_batches: 5`. Agents copy these literals.

### N2 — Nit: `test-manifest-enforcement-batch.ts` rewritten, not deleted

Plan D10 said delete; the implementation rewrote it to cover the surviving manifest-path branches. Acceptable deviation — retained tests cover live code — recorded for the record.

### N3 — Nit: `subroutine_path` list value

`test-audit-technical-seo` sets `subroutine_path: ["test-meta-tag-batch", "test-schema-batch"]`; the field is typed `string` and read only by one error message via `String()`, so it renders as `a,b`. Cosmetic.

## Verdict

**fix** — F1 and F2 are broken contracts: the batch pipeline cannot produce a working handoff for 7 of 8 parents, and subroutine injection selects on a field most manifests never emit. F3 leaves shipped docs instructing a dispatch the validator now blocks.

## Re-check after check.fix (repair head `047fb134b`)

Repair diff `8b4b51f9b..047fb134b` (15 files, +230/-67) inspected against the three Fix findings and N1.

### Confirmed

- **F1 repaired.** Every prep doc now emits `batches[].unit_ids`: design-create-components (`unit_ids` alongside `page_paths`), design-create-compositions (`unit_ids` page slugs + template names), design-create-mockup (`unit_ids` variant ids), arch-create-wireframe (`unit_ids` template types), test-audit-technical-seo (`unit_ids` page ids / template types), test-audit-deliverable (`unit_ids` category names), dev-build-astro both prep docs (`unit_ids` page ids). `make-batch-handoffs.sh` now finds `$ids` non-empty for all parents.
- **F2 repaired.** Every prep doc now emits a manifest with top-level `blueprint:` and `units[]` carrying `unit_id`/`unit_type`/`path`/`status`. `unit_type` values match each batch skill's `batch.units` keys: `variant`, `custom`/`template`, `template-type`, `meta-tags`/`schema`, `universal`/`quality-criteria`/`category-rules`, `page`, and the 16 write-content types. `dev-build-astro` gained a manifest-writing step (Step 4.5) in both prep docs — the gap the worker flagged is closed.
- **F3 repaired.** All nine dangling `batch/*` references repointed to batch skill names; `meta-create-skill/kit/partitioned-skill-template.md` updated to the forked-skill pattern (`subroutine_path: "<prefix>-batch"`, `batch/[unit]-batch` key removed, table row repointed).
- **N1 repaired.** `test-audit-deliverable` example config `parallel_max: 3` → 2; `design-create-components` manifest example `parallel_max: 5, total_batches: 5` → 2/2; stale `batch_ids: [1,2,3,4,5]` → `[1,2]` in dev-build-astro content prep.

### Repair-introduced defects

None found. Invented output-path conventions (`shape-manifests/[unit_id].yaml`, `meta-tags/[page].md`, `schema/[type].md`, `checks/[category].md`, `custom/[slug].json`, `templates/[type].json`, `variant-NN-[style].html`, `wireframes/<stem>.md`, `src/data/pages/[page].ts`, `src/pages/[page].astro`) are consistent with each batch skill's output semantics — `path` is the unit's output file for resume/status derivation, and `sync-manifest.sh` parses `- unit_id:`/`path:`/`status:` correctly. `blueprint:` is documented as "copy from `handoff.blueprint`" — the only honest source since prep docs cannot know the blueprint name statically.

### Verdict

**ready** — all three Fix findings and N1 are repaired; no new defects introduced.
