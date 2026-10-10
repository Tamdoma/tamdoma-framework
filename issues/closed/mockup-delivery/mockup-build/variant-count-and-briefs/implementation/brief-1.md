# Brief 1 — U2: Planner contract (variant-planner supplied briefs + count)

## 1. Goal

Implement plan.md U2 for leaf `variant-count-and-briefs`: the `prep/variant-planner` subroutine accepts `variant_count`/`supplied_briefs` handoff inputs, records count source and supplied provenance in its written plan artifacts, keeps supplied brief text verbatim in its unit spec, exempts it from the structural-repeat rewrite, reports conflicts, and its handoff example follows the explicit-route contract. Decisions D1 (manifest declarations), D3 (plan contract), D4 (conflicts as data) of the leaf plan.

## 2. Acceptance criteria

1. `variant-planner.md` frontmatter `inputs.optional` gains `variant_count` (type integer, `minimum: 1`, `default: 3`) and `supplied_briefs` (type array, `items_type: path`, `nonempty: true`, `max_items_from: variant_count`). These fields are enforced by `validate-handoff-schema.ts` — the manifest is the single statement of the rules; the doc body points at the manifest, never restates a parallel rule.
2. `_variant-assignments.yaml` contract gains `meta.count_source: explicit|default` (required) and per-variant `provenance: generated|supplied` plus `supplied_source: {path, sha256}` on supplied entries; `conflicts[]` entries (`variant`, `requirement`, `note`) appear only when a supplied brief contradicts a `hard_requirements[]` entry.
3. `verify-variant-plan.ts` enforces: `meta.total_variants === variants.length === manifest.units.length` (refine existing `VARIANT_PLAN_COUNT`), `meta.count_source` is `explicit` or `default` (new code `VARIANT_PLAN_COUNT_SOURCE`), supplied variants carry readable `supplied_source.path` + `sha256` matching the file's real sha256 (new code `VARIANT_PLAN_SUPPLIED_SOURCE`), and the supplied file's bytes appear verbatim in the brief file (new code `VARIANT_PLAN_SUPPLIED_VERBATIM`; a provenance header block before the verbatim text is allowed — match by `readFileSync(briefPath).includes(suppliedBytes)`).
4. Step 8 documents: N = `variant_count` or default 3; each supplied brief is written to `variant-NN-brief.md` with its text verbatim plus a provenance header (source path, sha256); planner still resolves section order, requirement ids, fonts, staged assets for it and delivers it through the single `spec_path` injection. Step 9 exempts supplied specs from the structural-repeat rewrite and records hard-requirement conflicts into `conflicts[]` instead of rewriting. Step 11 template shows the new meta/provenance fields. Handoff example (current lines ~336-375) drops `subroutines` (top-level AND inside inputs) and `outputs.deliverable_path`, keeps `route: variant-planner` + `outputs.deliverable_dir`/`log_path`, and documents `variant_count`/`supplied_briefs` inputs.
5. New fixtures under `test/variant-plan-fixtures/`: `fail-count-source-missing`, `fail-total-mismatch`, `pass-supplied-brief`, `fail-supplied-hash-mismatch`, `fail-supplied-not-verbatim`; registered in `SELF_TEST_CASES`. Existing fixtures that lack `meta.count_source`/`provenance` are updated to carry them (generated provenance, `count_source: explicit` where `total_variants` is set), so the pass table stays green — cite "design D3 makes the field required" as the reason for each changed fixture.
6. `design-create-mockup/SKILL.md` `prep/variant-planner` catalog row key-inputs gains `variant_count`, `supplied_briefs` (it currently lists `master_handoff_path`).

## 3. Read-first list

- `issues/open/mockup-delivery/mockup-build/variant-count-and-briefs/plan.md` and `design.md` (leaf docs; read in the registered checkout, not the worktree)
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` — frontmatter manifest, Steps 1/8/9/11, handoff example ~:336-375
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts` — halt codes, `SELF_TEST_CASES`, `verifyPlan`
- `.claude/skills/design-create-mockup/test/variant-plan-fixtures/` — copy `with-direction`/`pass-count-1` shapes for new fixtures
- `.claude/skills/design-create-mockup/SKILL.md` — subroutine catalog row
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — reads `hard_requirements`/`section_ids`; do not change it
- ponytail.md from the implement-issue skill folder

## 4. Change list and needed interfaces

- `subroutines/prep/variant-planner.md` — all doc changes above.
- `scripts/verify-variant-plan.ts` — the three new checks + tightened count check; halt codes listed in the header comment block.
- `test/variant-plan-fixtures/*` — new dirs + edits to existing fixtures' `_variant-assignments.yaml` (`meta.count_source`, per-variant `provenance`; no `supplied_source` on generated).
- `design-create-mockup/SKILL.md` — catalog row only.
- Sibling leaf selection-active-set already owns `meta.total_variants` semantics; you extend, never relocate.
- Validator fields `minimum`/`nonempty`/`default`/`max_items_from` are being added by the seat in parallel (U1). Write the manifest using them; do not touch the validator.

Paths this unit owns: the four paths above. Shared test resource: none. Prerequisite: none (validator lands in parallel; run your own verifier self-test, which needs no validator change).

## 5. Do-not

- Do not change `validate-handoff-schema.ts` or `contracts.ts` — U1 owns them (return a mismatch if a rule cannot be expressed through the manifest fields above).
- Do not add a `subroutines`/`deliverable_path` field anywhere — the explicit-route contract (`route`, `outputs.deliverable_dir`) is binding; the old example is the defect being fixed.
- Do not change `rendered-variant-review.md`, `batch-lane.ts`, or `active-set.ts` — sibling-owned.
- Do not write `plan.md`, report files, or anything under `issues/` — the seat owns leaf artifacts.
- Restated: conflicts with these boundaries return a mismatch with evidence to the seat, never a scope change.

## 6. Ordered steps

1. Update `verify-variant-plan.ts` checks and `SELF_TEST_CASES` first (criteria 3).
2. Create the five new fixture dirs (criterion 5); update existing fixtures' assignments yaml with `count_source`/`provenance`.
3. Run `bun .claude/skills/design-create-mockup/scripts/verify-variant-plan.ts --self-test`; iterate to green.
4. Edit `variant-planner.md` (manifest, Steps 1/8/9/11, example, checklist) and the SKILL.md catalog row.
5. Run `bun run test:variant-plan` for the full self-test + test dir.

Advisory: ~6 file groups, under 30 turns.

## 7. Commands

- `AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c bun run hooks:parity && bun run contracts:verify`
- `bun .claude/skills/design-create-mockup/scripts/verify-variant-plan.ts --self-test`
- `bun run test:variant-plan`

## 8. Done-when, evidence and report

All acceptance criteria green; `--self-test` and `test:variant-plan` pass with pasted output; report links each criterion to its check.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
