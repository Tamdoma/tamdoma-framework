# Brief fix1: repair review findings F1–F3 + N1

## 1. Goal

Repair the three Fix findings from `review-A.md`/`review-B.md` (identical) plus Nit N1. The batch pipeline must produce a working handoff for every parent: `make-batch-handoffs.sh` requires (a) manifest top-level `blueprint:` key, (b) manifest `units[]` list where each unit carries `unit_id`, `unit_type`, `path`, (c) batch assignments `batches[].unit_ids` naming the unit_ids in that batch. Today only `write-content` emits `unit_ids` and `unit_type`; no prep doc emits `blueprint:`.

## 2. Acceptance criteria

1. Every parent's prep doc emits a manifest with top-level `blueprint:` (the parent's blueprint name) and `units:` list where each unit has `unit_id`, `unit_type`, `path` (relative to `output_dir` or manifest dir), `status: pending`. `unit_type` values must equal the batch skill's `batch.units` keys:
   - `design-shape-extraction-batch`: the 16 write-content unit types (already emitted by `design-create-components` — keep).
   - `design-variant-batch`: `variant`.
   - `design-compose-batch`: `custom` for CUSTOM pages, `template` for template-type units.
   - `dev-extract-batch`, `dev-assemble-batch`: `page`.
   - `test-meta-tag-batch`: `meta-tags`; `test-schema-batch`: `schema`.
   - `test-check-batch`: `universal`, `quality-criteria`, `category-rules`.
   - `arch-template-build-batch`: `template-type`.
   - `write-batch`: the 16 write-content unit types (already emitted — keep).
2. Every parent's batch-assignments doc emits `batches[].unit_ids` (list of `unit_id` strings) instead of or in addition to the current `page_ids`/`variant_ids`/`template_types`/`check_category`/`page_paths` keys. `make-batch-handoffs.sh` reads only `unit_ids`; other keys may stay as human-readable context but `unit_ids` must be present and correct.
3. `design-create-components/prep/compute-batch-assignments.md` Step 6 manifest example: `pages:` becomes `units:`; each unit keeps `unit_id`, `unit_type`, `path`, `status`; add top-level `blueprint:`; fix `parallel_max: 5, total_batches: 5` to `parallel_max: 2, total_batches: 2` (N1).
4. `dev-build-astro/prep/compute-batch-assignments.md`: the `units:` block under each batch gains `unit_ids: [homepage, about, contact]` (the page ids); keep the `fidelity_source` per-unit rows. `compute-content-batch-assignments.md`: same — add `unit_ids` to each batch.
5. `test-audit-deliverable/prep/compute-check-batches.md`: example config `parallel_max: 3` -> `parallel_max: 2` (N1); each batch gains `unit_ids: [<check_category>]` and the manifest gains `units:` with `unit_id`/`unit_type`/`path`/`status` where `unit_type` equals the category name.
6. `test-audit-technical-seo/prep/compute-audit-batches.md`: meta-tag batches gain `unit_ids: [page ids]` and `unit_type: meta-tags` on manifest units; schema batches gain `unit_ids: [template types]` and `unit_type: schema` on manifest units; manifest gains top-level `blueprint:`.
7. `design-create-compositions/prep/page-planner.md`: batches gain `unit_ids` (page slugs for custom, template-type names for template); manifest gains `units:` with `unit_type: custom`/`template` and top-level `blueprint:`.
8. `design-create-mockup/prep/variant-planner.md`: batches gain `unit_ids` (variant ids); manifest gains `units:` with `unit_type: variant` and top-level `blueprint:`.
9. `arch-create-wireframe/prep/compute-template-batches.md`: batches gain `unit_ids` (template type names); manifest gains `units:` with `unit_type: template-type` and top-level `blueprint:`.
10. `write-content/prep/init-manifest.md`: manifest gains top-level `blueprint:` (the write-content blueprint name); units already carry `unit_id`/`unit_type`/`path` — verify and keep.
11. F3 dangling references repointed to the batch skill names (not `batch/*` subroutine ids):
    - `design-create-components/subroutines/phases/whole-skill-default.md:140,146` — "spawn `batch/shape-extraction-batch` agents" -> "spawn `design-shape-extraction-batch` workers"; the note about `prep/content-shape-extraction` being internal stays but names the batch skill.
    - `design-create-components/subroutines/prep/compute-batch-assignments.md:37` — "Runs BEFORE `batch/shape-extraction-batch`" -> "Runs BEFORE `design-shape-extraction-batch` workers".
    - `design-create-compositions/subroutines/prep/page-planner.md:26,117` — "consumed by `batch/composition-batch`" -> "consumed by `design-compose-batch` workers".
    - `design-create-mockup/subroutines/prep/variant-planner.md:20,190,217` — "consumed by `batch/variant-batch`" -> "consumed by `design-variant-batch` workers".
    - `dev-build-astro/subroutines/finalize/content-extraction-finalize.md:46` — "after all `batch/content-extraction-batch` agents" -> "after all `dev-extract-batch` workers".
    - `dev-build-astro/subroutines/finalize/page-assembly-finalize.md:39` — "after all `batch/page-assembly-batch` agents" -> "after all `dev-assemble-batch` workers".
    - `dev-build-astro/subroutines/phases/content-extraction.md:62` — "Uses `prep/compute-content-batch-assignments` for partitioning and `batch/content-extraction-batch` for execution" -> "Uses `prep/compute-content-batch-assignments` for partitioning and `dev-extract-batch` workers for execution".
    - `write-content/SKILL.md:338` — "`batch/batch-writer` routes each unit…" -> "`write-batch` routes each unit…".
    - `meta-create-skill/kit/partitioned-skill-template.md:104` — the `batch/batch-writer` table row teaches a deleted pattern; replace the row's subroutine id with `<prefix>-batch` (the forked-skill pattern) or delete the row if the template no longer teaches batch subroutines. Check the surrounding table for the least-churn fix.
12. `bun run hooks:parity && bun run contracts:verify` exit 0 with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`.

## 3. Read-first (only these)

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/review-A.md` — the findings.
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — the contract: `blueprint:` top-level, `units[]` with `unit_id`/`unit_type`/`path`, `batches[].unit_ids`.
- The nine prep docs listed in criteria 3–10.
- The nine dangling-reference files listed in criterion 11.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Nine prep docs (criteria 3–10): add `blueprint:`, `units[]` with `unit_id`/`unit_type`/`path`/`status`, `unit_ids` in batches. Keep existing keys as context where they aid readability; `unit_ids` is the machine-read key.
- Nine dangling-reference files (criterion 11): repoint `batch/*` subroutine ids to batch skill names.
- No code changes; no test changes; no frontmatter changes.

## 5. Do-not

- Do not change `make-batch-handoffs.sh` — it is merged and correct.
- Do not change batch skill `batch.units` keys — they are the contract the prep docs must satisfy.
- Do not add `subroutines/`, `routes:`, `parallelizable`, `unit_execution`, or `lane` to batch skills.
- Do not weaken acceptance criteria; return a mismatch instead.

## 6. Ordered steps

1. Read `make-batch-handoffs.sh` and the nine prep docs.
2. Edit each prep doc to emit the full contract (criteria 1–10).
3. Edit the nine dangling-reference files (criterion 11).
4. Run `test_changed` and report.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`.

## 8. Done-when, evidence and report

All twelve criteria met; `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
