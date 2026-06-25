# Planning Brief — meta-mapping-extraction

Imported seed: `issues/open/P-draft-meta-mapping-extraction.md`

## User Intent Snapshot

**Requested change:** Make the `dev-build-astro` content-extraction subroutine consume the `seo-planning` meta-mapping deliverable so the `meta.title` and `meta.description` fields written into `src/data/` JSON files match the SEO-authoritative plan instead of drifting from it.

**Outcome sought:** The class of "data file meta tags silently diverge from meta-mapping" defects is eliminated at the data-production step, not just caught (or missed) by a single downstream render-verify gate.

**Why this matters now:** A real `local-business-website` run shipped 48 of 53 pages with a shortened brand name ("Good Gene" instead of "Good Gene Medical") plus two de-optimized journey-step titles, and the mismatch reached production because the only enforcement point (`verify/meta-content-coverage`) was operationally bypassed.

**Constraints and exclusions:** Do not modify `verify/meta-content-coverage`, the meta-mapping format, or how `test-audit-technical-seo` produces the mapping. Scope is the two fields `meta.title` and `meta.description` only — not body copy.

**Decision trigger:** Planning is approved once both consultants agree on (a) where meta values are sourced today, (b) the authority/override semantics, (c) the batch-worker propagation mechanism, and (d) whether blueprint handoff wiring is in scope. All four are now settled and converged (see `## Judge Synthesis`).

## Judge Synthesis

Both consultants reached the same shape independently, and two rebuttal rounds plus operator-requested deeper rounds closed every gap without leaving a fork. The synthesized decision:

1. **The fix lives in content extraction, render-verify stays as backstop.** `phases/content-extraction` owns route-scoped `src/data/` output and the page-data contract already carries `meta.title`/`meta.description`, so production-side authority belongs here, not in `verify/meta-content-coverage`.

2. **The change spans four surfaces, not three.** The seed and the first Claude position scoped subroutine + batch + three blueprints. Codex surfaced a missing fourth: the parent `dev-build-astro/SKILL.md` input contract. Confirmed live — `SKILL.md` `inputs.optional` declares `analytics_config_path … team_data_path` with no `meta_mapping_path`, and the `phases/content-extraction` catalog row lists only `component_map, mockup_path, writer_content_path, composition_maps_path`. So `SKILL.md` needs **two** edits (manifest entry + catalog row).

3. **The validation gate is the subroutine frontmatter, not the parent manifest.** Claude's deeper round read the validator: when a handoff carries subroutines, the effective manifest is the *first subroutine's* (`validate-handoff-schema.ts` lines 1062–1077); the parent `SKILL.md` block is consulted only as a no-subroutine fallback. Because `content-extraction.md` declares its own `inputs` frontmatter, that frontmatter is what gates acceptance. The parent `SKILL.md` edits remain in scope — for catalog/doc accuracy, discoverability, and the no-subroutine fallback — but they are not the acceptance gate. Both consultants agree the edits are made; they converge on *what* and differ only on the *why*, which this synthesis records explicitly.

4. **There is no allowlist barrier, so no speculative validator edits.** The blueprint schema's `phases[].inputs` is a free-form `object` with no key enumeration (`blueprint.schema.yaml` lines 58–61), and the handoff validator never rejects undeclared input keys — it enforces only base + active-variant `required` entries. Claude's first-position Risk #3 ("schema enumerates allowed inputs → must register or validation fails") is retired. `validate-handoff-schema.ts` is touched only if a verification run exposes a concrete failure.

5. **`type: path` triggers `verified_inputs` enforcement — a real new obligation.** Declaring `meta_mapping_path` as `type: path` makes it `requiresVerification`; any handoff that includes it must list it in `verified_inputs` or validation hard-fails (`validate-handoff-schema.ts` lines 591–593, 689–699). So each wired blueprint handoff must add `meta_mapping_path` to `verified_inputs`, and orchestrator Step 1.5 must verify the `meta-mapping.md` deliverable exists before writing the handoff. This is exactly the behavior the fix wants.

6. **Phase-source map corrected.** Confirmed live: local = Phase 2c, national = Phase 2c, ecommerce = Phase 2b. The earlier brief said "national/ecommerce off Phase 2b" — wrong on national.

7. **Ecommerce's handoff is structurally distinct.** Ecommerce wires development through `development-data-extraction` (Phase 4h → Phase 5; table row 5a `development-data-extraction`), not the local/national `Phase 5a/5b` shape. Its wiring must follow its own handoff, not copy sibling prose.

8. **All three blueprints stay in scope; parser stays inline.** The local-only reduced first cut is withdrawn (its only rationale — schema-wiring friction — was retired, and the `verified_inputs` obligation is identical per blueprint, so no friction differential exists). Parser DRY resolves to inline-mirrored normalization: two existing prose parsers (`verify/meta-content-coverage`, `write-content` prep) and an HTML-only `meta-slice` library mean there is no shared markdown-table parser to call.

No decision fork remains for the operator.

## Scope

**In scope (settled in grill + synthesis):**
- `.claude/skills/dev-build-astro/SKILL.md` — add `meta_mapping_path` (type: path, optional) to the top-level `inputs.optional` manifest, and add `meta_mapping_path` to the `phases/content-extraction` subroutine catalog input row so the documented input list does not go stale. Doc/fallback accuracy, not the validation gate.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — add `meta_mapping_path` optional input (this frontmatter is the effective validation manifest for the handoff) + a pre-pass parse step (writing `src/data/shared/meta-lookup.json`) + absolute override of `meta.title` / `meta.description` when a route match exists.
- `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md` — batch workers read `src/data/shared/meta-lookup.json` and apply the override (read-only consumption; they never rewrite the shared artifact).
- Blueprint handoff wiring for **all three** blueprints that use the chain — `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` — so `meta_mapping_path` is populated as a structured input rather than prose context, and listed in the handoff's `verified_inputs`. Without this, the subroutine input is inert. Sources: local = Phase 2c, national = Phase 2c, ecommerce = Phase 2b. Ecommerce wires its own `development-data-extraction` handoff (Phase 4h → Phase 5), not the local/national `Phase 5a/5b` shape.

**Out of scope:**
- `verify/meta-content-coverage` (sound; remains the second layer).
- `test-audit-technical-seo` (correctly produces the mapping).
- Body-copy brand consistency.
- Adding a brand-new verification gate.
- Speculative edits to `validate-handoff-schema.ts` — touched only if a verification run exposes a concrete failure.
- Operational bypass discipline (operator's responsibility).

## Non-Goals

- No change to the meta-mapping markdown format or its Quick Reference Table schema.
- No change to render-verify assertions 9/10 (`META_PLAN_MISMATCH`).
- No paraphrasing or transformation of mapping values — verbatim use only.

## Deliverables

1. Parent `SKILL.md` gains `meta_mapping_path` (type: path) in the top-level `inputs.optional` manifest and in the `phases/content-extraction` catalog input row.
2. `content-extraction.md` input declaration gains `meta_mapping_path` (type: path, optional) in both the YAML frontmatter `inputs.optional` block and the `## Input` table.
3. A new pre-pass step (sequential, single-writer window alongside Steps 2.5/1.6/2.6) that parses the meta-mapping Quick Reference Table into a route-keyed `{title, description}` lookup using the same normalization as `verify/meta-content-coverage`.
4. Per-page override behavior in Step 2 (and its batch variant) that uses mapping values verbatim for `meta.title`/`meta.description` when a route match exists, else falls back to current behavior.
5. A `WARN: META_PLAN_OVERRIDE:<route>` emission per overridden field whenever the mapping value differs from the value extraction would otherwise have written.
6. Blueprint handoff wiring in all three blueprints so the path reaches the subroutine as a structured input AND is listed in `verified_inputs`.
7. A pre-pass-written `src/data/shared/meta-lookup.json` (route-keyed `{title, description}`) consumed read-only by batch workers.

## Inputs Reviewed

- `issues/open/P-draft-meta-mapping-extraction.md` (imported seed).
- `.claude/skills/dev-build-astro/SKILL.md` (parent input manifest + subroutine catalog — confirmed lines 37–64, 209).
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (target subroutine — full read).
- `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md` (read-only shared-context invariant).
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (parser/normalization to mirror — full read).
- `.claude/skills/dev-build-astro/kit/pattern-page-data.template.json` and `kit/contracts.md` (data-file meta shape).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (second prose-parse precedent).
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md` (HTML-only; not a mapping parser).
- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` (handoff wiring + phase sources).
- `.claude/schemas/blueprint.schema.yaml`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/workflow/orchestrator/handoff-schema.md` (validation contract).
- `issues/config.yaml`, `issues/.scripts/lifecycle.ts`.

## Findings

1. **Seed's "no `meta_mapping_path` input" claim is true.** The subroutine's optional inputs are exactly `mockup_path, writer_content_path, composition_maps_path, media_manifest_path, media_manifest_mode, media_path, team_data_path`. No meta input slot.

2. **The subroutine never documents where `meta.title`/`meta.description` come from today.** Steps 1–6 cover authority model, navigation, canonical datasets, composition-driven section parsing, coverage, media, and team data — but no step explicitly populates the two meta fields. The data template (`pattern-page-data.template.json`) carries `meta.title`/`meta.description` placeholders, and `contracts.md` shows `<BaseLayout title={data.meta.title}>`, but the *source* of those values at extraction time is unspecified. The seed's "extracted from writer content or the mockup" is an inference, not a documented contract. This is the root mechanism of the brand-name drift: an underspecified field filled ad-hoc.

3. **Step 2 runs as parallel batch workers.** Extraction uses a pre-pass → batch → finalize model; per-page extraction (Step 2) is dispatched to `batch/content-extraction-batch` agents partitioned by `prep/compute-content-batch-assignments`. A meta-mapping lookup parsed in the pre-pass must be propagated to those workers via a shared artifact they read, not per-batch assignment.

4. **The blueprints pass meta-mapping only as prose context, not a wired input.** All three list "SEO meta mapping" as prose context and "Title tags and meta descriptions from meta-mapping.md" in page assembly, yet none wires a structured `meta_mapping_path` into content-extraction. Adding the optional input alone is inert until the blueprint handoff populates it.

5. **The parent `SKILL.md` manifest also lacks the input.** `inputs.optional` (lines 37–64) declares the other pass-through paths but not `meta_mapping_path`, and the `phases/content-extraction` catalog row (line 209) enumerates only `component_map, mockup_path, writer_content_path, composition_maps_path`. Both need the new key — but as doc/fallback accuracy (see Finding 7), not the acceptance gate.

6. **No allowlist barrier exists.** `blueprint.schema.yaml` `phases[].inputs` is a free-form `object` (lines 58–61); `validate-handoff-schema.ts` `validateInputsAgainstManifest` enforces only base + active-variant `required` entries and never rejects undeclared keys (lines 450–581). Adding a new optional input requires no schema/validator code change.

7. **The effective validation manifest is the subroutine frontmatter.** When a handoff carries subroutines, the validator loads the first subroutine's manifest and only falls back to the parent skill manifest when the subroutine declares no inputs (`validate-handoff-schema.ts` lines 1062–1077). Since `content-extraction.md` declares an `inputs` block, its frontmatter — not parent `SKILL.md` — gates input validation and `verified_inputs` enforcement for this handoff.

8. **`type: path` triggers `verified_inputs` enforcement.** A `type: path` input is `requiresVerification`; `enforceEntry` requires every present optional path input to appear in the handoff's `verified_inputs` or validation hard-fails with `Required path input "meta_mapping_path" is not listed in verified_inputs` (lines 591–593, 689–699). Each wired blueprint handoff must add `meta_mapping_path` to `verified_inputs`, and orchestrator Step 1.5 must verify the deliverable exists.

9. **Phase sources confirmed live.** Local = Phase 2c, national = Phase 2c (`national-brand-website.md` lines 570, 783), ecommerce = Phase 2b (`ecommerce-website.md` lines 568, 781). Ecommerce's development handoff is `development-data-extraction` (Phase 4h → Phase 5; table row 5a), structurally unlike the local/national `Phase 5a/5b` shape.

10. **`verify/meta-content-coverage` parses the mapping in prose, not via a shared module**, and `write-content` prep is a second prose parser; the shared `meta-slice` library is HTML-only (scans built `dist/**/*.html`). So "same normalization as verify" means mirroring described prose inline — there is no shared parser surface to reuse.

11. **Producer naming is consistent, not contradictory.** `test-audit-technical-seo` (scope: planning) is the skill that runs the `seo-planning` phase; the artifact lives at `deliverables/testing/seo-planning/<project>/meta-mapping.md`. Resolved — no fork.

## Resolved Decisions

1. **Current meta source — undocumented/ad-hoc.** Extraction never documents an origin for the two fields; the agent fills them ad-hoc, which is the drift mechanism. The fix introduces an authoritative source. "Fallback" means current ad-hoc behavior and applies only when no mapping route entry exists or the input is absent.
2. **Authority precedence → mapping is absolute for the two fields.** Whenever a route entry exists, `meta.title`/`meta.description` are taken verbatim from the mapping, overriding writer content, mockup-derived, and composition-derived values regardless of the Step 1 content-authority model.
3. **Batch propagation → shared lookup file.** The pre-pass writes `src/data/shared/meta-lookup.json` (single-writer, like `navigation.json`); batch workers read it. Chosen because parallel batch workers run in separate agent contexts and cannot share in-memory state.
4. **Surface scope → four surfaces, all three blueprints.** Parent `SKILL.md` (two edits) + subroutine + batch + three blueprint handoffs. Subroutine-only or manifest-only would leave the fix inert.
5. **Validation gate → subroutine frontmatter; parent `SKILL.md` is doc/fallback.** No allowlist barrier; no speculative validator edits.
6. **`verified_inputs` obligation → per wired blueprint.** Each handoff carrying `meta_mapping_path` must list it in `verified_inputs`; orchestrator Step 1.5 verifies the deliverable exists.
7. **Divergence posture → WARN + apply.** Per-field `WARN: META_PLAN_OVERRIDE:<route>`, override applied, run continues. No new HALT; render-verify remains the backstop.
8. **Parser DRY → mirror the normalization prose inline.** Restate the exact normalization (lowercase, strip fragment, keep leading slash, trim trailing slash except `/`) and the Quick Reference Table parse directly in `content-extraction.md`. No shared module exists to call.

## Detailed Checklist

**Workstream A — content-extraction subroutine**
- [ ] Add `meta_mapping_path` (type: path, optional) to the YAML frontmatter `inputs.optional` block (this is the effective validation manifest).
- [ ] Add `meta_mapping_path` row to the `## Input` table (keep both in sync).
- [ ] Add a new pre-pass step in the single-writer window (after Step 2.6, before page-parallel Step 2) that: parses the Quick Reference Table → normalizes route keys (lowercase, strip fragment, keep leading slash, trim trailing slash except `/`) → writes `src/data/shared/meta-lookup.json` as route-keyed `{title, description}`. No-op + INFO when input absent.
- [ ] State the absolute-authority rule for the two fields in Step 2 (mapping wins over writer, mockup, and composition when a route entry exists).
- [ ] Specify `WARN: META_PLAN_OVERRIDE:<route>` emission per overridden field.
- [ ] Add a one-line cross-reference to `verify/meta-content-coverage`'s normalization section so the prose coupling is visible to future editors.

**Workstream B — batch worker**
- [ ] Update `batch/content-extraction-batch.md` so workers read `src/data/shared/meta-lookup.json` once with the other shared context and apply the override during per-page emit (read-only; never rewrite the shared artifact).
- [ ] Confirm `prep/compute-content-batch-assignments` needs no change (lookup is a shared file, not a per-batch assignment).

**Workstream C — parent `SKILL.md` manifest + catalog**
- [ ] Add `meta_mapping_path` (type: path) to the top-level `inputs.optional` manifest in `dev-build-astro/SKILL.md`.
- [ ] Add `meta_mapping_path` to the `phases/content-extraction` subroutine catalog input row so the documented list does not go stale.
- [ ] Record (in the brief, not the skill) that these are doc/fallback edits — the subroutine frontmatter is the acceptance gate.

**Workstream D — blueprint wiring (all three)**
- [ ] `local-business-website.md`: add `meta_mapping_path` as a structured input on the data-extraction handoff (Phase 2c source); list it in `verified_inputs`.
- [ ] `national-brand-website.md`: same wiring, **Phase 2c source** (corrected from 2b); list it in `verified_inputs`.
- [ ] `ecommerce-website.md`: wire `meta_mapping_path` on ecommerce's actual `development-data-extraction` handoff (Phase 4h → Phase 5), Phase 2b source; list it in `verified_inputs`; do not copy local/national `Phase 5a/5b` prose.
- [ ] Confirm orchestrator Step 1.5 verifies `meta-mapping.md` exists for each blueprint before the handoff is written.
- [ ] Run the handoff-schema verification pass for each blueprint; touch `validate-handoff-schema.ts` only if it exposes a concrete failure.

**Workstream E — verification & regression**
- [ ] Confirm `verify/meta-content-coverage` is unchanged and still fires assertions 9/10 as the second layer.
- [ ] Confirm normalization stated in extraction matches verify's exactly (drift check).
- [ ] `bun run hooks:typecheck` / `bun run hooks:verify` clean if any `.ts` touched (expected: docs/markdown only).
- [ ] Confirm no new HALT path introduced; pipeline flow unchanged on the happy path.
- [ ] Search-verify every new `meta_mapping_path` mention lands on the intended surfaces and no unrelated SEO verifier behavior changed.

## Acceptance Criteria

- [ ] Parent `SKILL.md` declares `meta_mapping_path` in both the top-level `inputs.optional` manifest and the `phases/content-extraction` catalog row.
- [ ] `content-extraction.md` declares `meta_mapping_path` as optional in both frontmatter and the Input table.
- [ ] When present and readable, the subroutine parses the Quick Reference Table with the inline-mirrored normalization and writes `src/data/shared/meta-lookup.json`.
- [ ] Emitted JSON data files carry mapping `meta.title`/`meta.description` verbatim when a route match exists — overriding writer, mockup, AND composition values.
- [ ] Current ad-hoc behavior is the fallback only when no route match exists or the input is absent.
- [ ] `WARN: META_PLAN_OVERRIDE:<route>` emitted per overridden field; run continues (no HALT).
- [ ] `batch/content-extraction-batch.md` workers read `src/data/shared/meta-lookup.json` and apply the override read-only.
- [ ] All three blueprint handoffs (`local-business`, `national-brand`, `ecommerce`) populate `meta_mapping_path` as a structured input AND list it in `verified_inputs`; sources are local=2c, national=2c, ecommerce=2b; ecommerce uses its own development-data-extraction handoff.
- [ ] Handoff-schema verification passes for all three with no validator-code change.
- [ ] `verify/meta-content-coverage` unchanged and still functions as the second enforcement layer.
- [ ] No change to the meta-mapping format.

## Done Means

The content-extraction subroutine treats the meta-mapping as the authoritative source for the two meta fields, the parent skill and subroutine both declare the input, batch workers honor the shared lookup, the operator sees a WARN when an override fires, all three blueprints wire and verify the path, and a real blueprint run produces matching meta tags before page assembly — with render-verify demoted from sole gate to backstop.

## Addendum Log

- Imported from seed `issues/open/P-draft-meta-mapping-extraction.md`; planning grill pass requested by operator. Grounding pass added Findings 2–4 beyond the seed's framing.
- Planning grill pass (one pass, two question batches) settled six forks: wiring scope = all three blueprints; authority = mapping absolute for the two fields; propagation = shared `meta-lookup.json` read by workers; divergence = WARN + apply; parser = mirror normalization prose inline; lookup file = `src/data/shared/meta-lookup.json`.
- Both consultants wrote independent positions, one rebuttal round each, and operator-requested deeper rounds. Synthesis merged them: added parent `SKILL.md` as a fourth surface (two edits); corrected the phase-source map to local=2c, national=2c, ecommerce=2b; recorded that the subroutine frontmatter is the validation gate (parent edits are doc/fallback) per `validate-handoff-schema.ts` effective-manifest precedence; added the `verified_inputs` + orchestrator Step 1.5 obligation; confirmed no allowlist barrier so no speculative validator edits; kept all three blueprints (local-only cut withdrawn); preserved ecommerce's distinct `development-data-extraction` handoff. Synthesis re-confirmed `SKILL.md` lines 37–64/209 and the national/ecommerce phase sources live.

## Grounding Anchors

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`
- `.claude/skills/dev-build-astro/kit/pattern-page-data.template.json`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/skills/_shared/libraries/meta-slice/meta-slice.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

1. **Blueprint promises consumption the subroutine does not deliver.** The handoff "Context to pass" and the "Meta mapping carries through" notes declare meta-mapping as a development input, but `content-extraction.md` has no input slot or process step for it. Resolved by Workstreams A + D. (Confirmed against all three blueprints.)
2. **Meta-field source is undocumented in extraction.** `content-extraction.md` never states where `meta.title`/`meta.description` are populated, yet the data template and `contracts.md` require them. The seed's "from writer content or mockup" resolves to nothing explicit in the live subroutine; pinned as undocumented/ad-hoc.
3. **Blueprint handoff carries meta-mapping as prose context, not a structured input.** Declaring the optional subroutine input is inert until the handoff is wired and the deliverable verified. Resolved by Workstream D.
4. **Parent `SKILL.md` manifest omits `meta_mapping_path`.** Confirmed lines 37–64 (manifest) and 209 (catalog row). Resolved by Workstream C — but recorded as doc/fallback accuracy, since `validate-handoff-schema.ts` (lines 1062–1077) makes the subroutine frontmatter the acceptance gate.
5. **"Same normalization as verify" has no shared code surface.** `verify/meta-content-coverage` and `write-content` prep both parse the mapping in prose; the shared `meta-slice` library is HTML-only. Mirroring means inline prose duplication — accepted, with a cross-reference note.
6. **Phase-source statement was wrong on national.** The pre-synthesis brief said "national/ecommerce off Phase 2b"; live blueprints confirm national = Phase 2c, ecommerce = Phase 2b. Corrected throughout this brief.
