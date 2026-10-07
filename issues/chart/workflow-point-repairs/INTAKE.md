# Intake: workflow-point-repairs

## Scope
Six workflow bugs are fixed at their root: state field clears keep the next line, leading-slash outputs match, indented manifest units sync, content-batch writes have lanes, new workers get declared reads, and non-offer builds pass extraction prep.

Point repairs; only #143 holds a fork. Territory code M7 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- Chart split (operator 2026-10-06, composition-contract Round 14 3a): #155 targeted-route side finding, intake in issues/chart/composition-contract/INTAKE.md.
- GitHub: Tamdoma/tamdoma-framework#134
- GitHub: Tamdoma/tamdoma-framework#135
- GitHub: Tamdoma/tamdoma-framework#143
- GitHub: Tamdoma/tamdoma-framework#144
- GitHub: Tamdoma/tamdoma-framework#156
- GitHub: Tamdoma/tamdoma-framework#173
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#134
# advancePhase corrupts state.md when active_skill is already empty: clear regex swallows the next line

Source: Tamdoma/tamdoma-framework#134
URL: https://github.com/Tamdoma/tamdoma-framework/issues/134

Unverified intake.

## Observation
`advancePhase` corrupts the workspace state.md frontmatter when `active_skill` is already empty. The clear regex in `.claude/hooks/infrastructure/hook-state-checkpoint.ts:640` is `/active_skill:\s*\S*/`. `\s*` matches the newline, so `\S*` swallows the next line's key. In Stopsol the next line was `phase_entered_at: 1791213054555`, which left `active_skill: 1791213054555`. When the next line is `blueprint_bindings: {}`, the key is deleted and `active_skill` becomes `{}`.

The first advance clears `active_skill` to empty, so every second advance corrupts the line after it.

## Location
`.claude/hooks/infrastructure/hook-state-checkpoint.ts:640` (`advancePhase` frontmatter rewrite), reached through `.claude/workflow/scripts/advance-phase.ts` and auto-advance on completion.

## Reproduction
1. State frontmatter with `active_skill:` (empty) followed by another key.
2. Advance a phase (`advance-phase.ts --from <phase>` or skill completion auto-advance).
3. `active_skill` now holds the next line's value, and that key is gone.

Seen twice in Stopsol on 2026-10-05 (design-components → finalize).

## Expected behavior
`active_skill` stays empty and the following line is untouched. Local fix: `/active_skill:[ \t]*\S*/`, with a regression test in `.claude/hooks/tests/hook-state.test.ts`.

## Urgency
Silent state corruption. It can drop `blueprint_bindings`. Workaround: set `active_skill: null` by hand after each advance.

## Source: Tamdoma/tamdoma-framework#135
# batch-lane sync ignores indented units lists, so the design-components manifest never leaves pending

Source: Tamdoma/tamdoma-framework#135
URL: https://github.com/Tamdoma/tamdoma-framework/issues/135

Unverified intake.

## Observation
`batch-lane.ts sync` silently does nothing on the design-components manifest. Its parser only binds `path:`/`status:` to a column-0 `- unit_id:` item (`.claude/skills/_shared/scripts/batch-lane.ts:417-421`). design-create-components `prep/compute-batch-assignments` writes its units indented (`  - unit_id: homepage`, see that subroutine's example at line 205). Sync exits 0 and prints nothing, and all 32 units stay `pending`.

`advance-phase.ts --from design-components --manifest <m>` then closed the phase anyway. The finalize route's Step 4b sync check (`HALT: MISSING_INPUT` for pending units) can never fire.

## Location
`.claude/skills/_shared/scripts/batch-lane.ts` `sync`, blueprint `local-business-website` phases design-components → design-components-finalize. Manifest: `.spec/workspaces/<ws>/deliverables/design/components/<project>/manifest.yaml`.

## Reproduction
1. Run design-components-prep, then the design-shape-extraction-batch batches.
2. `bun .claude/skills/_shared/scripts/batch-lane.ts sync <components manifest>`. There is no output, and the statuses are unchanged.

Seen in Stopsol on 2026-10-05. All 32 shape manifests existed on disk.

## Expected behavior
Sync marks units at any list indent. Local fix: bind fields to the enclosing `- unit_id:` item's indent and count indented `status:` lines, with a test in `.claude/hooks/tests/batch-scripts.test.ts`. After the fix, the same manifest syncs to `32 complete`.

## Urgency
The manifest under-reports completion, and the pending-unit guard is bypassed. No data loss.

## Source: Tamdoma/tamdoma-framework#143
# data-extraction-prep route requires offer inputs on non-offer websites

Source: Tamdoma/tamdoma-framework#143
URL: https://github.com/Tamdoma/tamdoma-framework/issues/143

Unverified intake.

## Observation
dev-build-astro route `data-extraction-prep` always includes `prep/offer-reservation`. The handoff validator checks every route entry's required inputs, so a non-offer website handoff is blocked with missing `workspace`, `slug`, `form_intake_path`, `variants` and an unresolved `[workspace]` placeholder in the offers.yaml output path. The subroutine itself says it applies only when the handoff binds an `offer_slug`.

## Location
- `.claude/skills/dev-build-astro/SKILL.md` routes map (`data-extraction-prep`)
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- Phase `development-data-extraction-prep`, blueprint `local-business-website` (also `national-brand-website`, `ecommerce-website`)

## Reproduction
Stopsol, 2026-10-05. Dispatch dev-build-astro for `development-data-extraction-prep` with no offer. pretool-skill blocks with `handoff-schema-invalid`. Every time.

## Expected behavior
Non-offer builds skip offer reservation. Local fix applied in Stopsol: new route `offer-data-extraction-prep` (environment-check, offer-reservation, shared-data-prepass, compute-content-batch-assignments). `data-extraction-prep` drops offer-reservation. `advertising-landing-page` blueprint now uses the new route. Blueprint split, decomposition and parallel-with tests pass.

## Urgency
Blocks the development phase of every website blueprint. Workaround: the local route split.

## Source: Tamdoma/tamdoma-framework#144
# No write lane for _content-batch-assignments.yaml, so data-extraction-prep always halts

Source: Tamdoma/tamdoma-framework#144
URL: https://github.com/Tamdoma/tamdoma-framework/issues/144

Unverified intake.

## Observation
`dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` Step 4 writes `/.spec/workspaces/[workspace]/context/development/[project]/_content-batch-assignments.yaml` (offer mode also writes `manifest.yaml` there). `validate-spec-path.ts` has no lane for either file. The only context lanes are `unit-specs/[unit-id].yaml` and `unit-specs/_batch-assignments.yaml`, and the second belongs to page assembly. The prep skill halts in residue, and `dev-extract-batch` cannot start.

## Location
- `.claude/hooks/validation/validate-spec-path.ts` (`buildWorkspaceContextPatterns`)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` Step 4
- Phase `development-data-extraction-prep`, blueprint `local-business-website`

## Reproduction
Stopsol, 2026-10-05. Run `data-extraction-prep`. The Write of `_content-batch-assignments.yaml` is blocked. Every time.

## Expected behavior
The prep can write its declared files. Local fix applied in Stopsol: a workspace context lane for `context/[category]/[project]/{_content-batch-assignments,manifest}.yaml`, plus a test in `validate-spec-path.test.ts` that fails without the lane.

## Urgency
Blocks the development phase of every website blueprint. Workaround: the local lane.

## Source: Tamdoma/tamdoma-framework#156
# dev-extract-batch workers cannot read the page composition or meta lookup that content-extraction requires

Source: Tamdoma/tamdoma-framework#156
URL: https://github.com/Tamdoma/tamdoma-framework/issues/156

Unverified intake.

## Observation
dev-extract-batch workers cannot see the page composition or the meta lookup that `phases/content-extraction` requires.

- The worker reads only `work.items[].spec_path` and `path`. SKILL.md says "Do not read any file other than the paths named in work.items", and `batch.reads.create` is `[spec_path]`.
- `compute-content-batch-assignments` Step 4.5 writes manifest units with only `unit_id`, `unit_type`, `path`, `spec_path` and `status`. `spec_path` resolves to the writer page first, so the composition is never named.
- content-extraction Step 3.2 says "Read the composition JSON for this page" (section keys, component IDs, props, conditional sections, merged_sources). Line 155 sets `meta.title`/`meta.description` from `src/data/shared/meta-lookup.json`.

So batch extraction of CUSTOM pages runs without their compositions, and every page misses the meta lookup. Workers would guess component IDs and section keys, or follow the read-only rule and skip props.

## Location
`.claude/skills/dev-extract-batch/SKILL.md` (`batch.reads`, Turn 1), `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` Step 4.5, and `_shared/scripts/batch-lane.ts create` (passes unit keys through to `work.items`).

## Reproduction
1. Run `data-extraction-prep` for a site with CUSTOM compositions.
2. `batch-lane.ts create` the dev-extract-batch handoffs.
3. The emitted `work.items` carry no composition or lookup path. The worker contract forbids reading them.

Found in Stopsol before dispatching phase development-data-extraction (12 units, 10 CUSTOM).

## Expected behavior
Each unit names every file its worker must read. Local fix in Stopsol:
- Manifest units carry `context_paths`: the composition map (`custom/<slug>.json` or `templates/<family>.json`, none for SECONDARY) plus `src/data/shared/meta-lookup.json`.
- dev-extract-batch `reads.create` is `[spec_path, context_paths]` and `reads.review` is `[spec_path, path, context_paths]`, so `check-batch-reads` validates every entry exists. Turn 1 reads them.
- `batch-lane-fixtures.test.ts` dev-extract fixture units carry `context_paths`. A manifest without the key now fails `create`.

## Urgency
Every blueprint site using batched content extraction produces page data without composition structure or SEO meta. Workaround: none inside the worker contract.

## Source: Tamdoma/tamdoma-framework#173
# Handoff output-parity check rejects repo-relative deliverable_dir because the leading slash is not normalized

Source: Tamdoma/tamdoma-framework#173
URL: https://github.com/Tamdoma/tamdoma-framework/issues/173

Unverified intake.

## Observation
The handoff output-parity check (`.claude/hooks/validation/validate-handoff-schema.ts:305-317`, `outputPathSatisfiesDeclaredPath` in `.claude/hooks/infrastructure/subroutine-registry.ts:83`) compares `outputs.deliverable_dir` with the subroutine `outputs_written` paths as plain strings. `outputs_written` uses the leading-slash form `/.spec/workspaces/...`. A handoff with the repo-relative `.spec/workspaces/website/deliverables/development/` was rejected with `output-parity-mismatch`, even though it covers `forms/forms.yaml` and `offers.yaml`. The same directory with a leading slash passes. Other handoffs in the same workspace use the repo-relative form and validate.

## Location
pretool-skill handoff validation, dev-build-astro route finalize/forms-declaration. Stopsol, phase development-forms-declaration, 2026-10-05.

## Reproduction
Set `outputs.deliverable_dir` to `.spec/workspaces/<ws>/deliverables/development/` on a finalize/forms-declaration handoff and dispatch it. Always.

## Expected behavior
Both path forms normalize to the same path before the coverage comparison.

## Urgency
Low. Workaround: use the leading-slash form.

## Agent findings
- #134: hook-state-checkpoint.ts:640 `\s*` crosses newline, same at :638; use upsertProgressionField (:513). Probe P01 (A,B).
- #173: normalizeDeclaredOutputPath (subroutine-registry.ts:79-81). Probe P02 (A,B).
- #135: sync binds only column-0 units (batch-lane.ts:497-505) (A,B).
- #144: unlaned assignment paths including .candidate staging file (A,B).
- #156: context_paths plus reads.create/review/repair; Stopsol missed reads.repair (A). L07 declared-read mechanism (B).
- #143: offer-reservation.md:10-14 requires `workspace`; route data-extraction-prep (dev-build-astro SKILL.md:255-263) always lists it; validate-handoff-schema.ts:365-368 checks every route entry; blueprint phase binds no workspace (local-business-website.md:137-145) (A).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
