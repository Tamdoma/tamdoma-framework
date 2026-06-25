# Planning Brief — meta-mapping-extraction

Imported seed: `issues/open/P-draft-meta-mapping-extraction.md`

## User Intent Snapshot

**Requested change:** Make the `dev-build-astro` content-extraction subroutine consume the `seo-planning` meta-mapping deliverable so the `meta.title` and `meta.description` fields written into `src/data/` JSON files match the SEO-authoritative plan instead of drifting from it.

**Outcome sought:** The class of "data file meta tags silently diverge from meta-mapping" defects is eliminated at the data-production step, not just caught (or missed) by a single downstream render-verify gate.

**Why this matters now:** A real `local-business-website` run shipped 48 of 53 pages with a shortened brand name ("Good Gene" instead of "Good Gene Medical") plus two de-optimized journey-step titles, and the mismatch reached production because the only enforcement point (`verify/meta-content-coverage`) was operationally bypassed.

**Constraints and exclusions:** Do not modify `verify/meta-content-coverage`, the meta-mapping format, or how `test-audit-technical-seo` produces the mapping. Scope is the two fields `meta.title` and `meta.description` only — not body copy.

**Decision trigger:** Planning is approved once both consultants agree on (a) where meta values are sourced today, (b) the authority/override semantics, (c) the batch-worker propagation mechanism, and (d) whether blueprint handoff wiring is in scope.

## Scope

**In scope (settled in grill):**
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — add `meta_mapping_path` optional input + a pre-pass parse step (writing `src/data/shared/meta-lookup.json`) + absolute override of `meta.title` / `meta.description` when a route match exists.
- `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md` — batch workers read `src/data/shared/meta-lookup.json` and apply the override (read-only consumption; they never rewrite the shared artifact).
- Blueprint handoff wiring for **all three** blueprints that use the chain — `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` — so `meta_mapping_path` is populated as a structured input rather than prose context. Without this, the subroutine input is inert. (All three confirmed to carry the identical inert-prose pattern; local keys off Phase 2c, national/ecommerce off Phase 2b.)

**Out of scope:**
- `verify/meta-content-coverage` (sound; remains the second layer).
- `test-audit-technical-seo` (correctly produces the mapping).
- Body-copy brand consistency.
- Adding a brand-new verification gate.
- Operational bypass discipline (operator's responsibility).

## Non-Goals

- No change to the meta-mapping markdown format or its Quick Reference Table schema.
- No change to render-verify assertions 9/10 (`META_PLAN_MISMATCH`).
- No paraphrasing or transformation of mapping values — verbatim use only.

## Deliverables

1. `content-extraction.md` input declaration gains `meta_mapping_path` (type: path, optional) in both the YAML frontmatter `inputs.optional` block and the `## Input` table.
2. A new pre-pass step (sequential, single-writer window alongside Steps 2.5/1.6/2.6) that parses the meta-mapping Quick Reference Table into a route-keyed `{title, description}` lookup using the same normalization as `verify/meta-content-coverage`.
3. Per-page override behavior in Step 2 (and its batch variant) that uses mapping values verbatim for `meta.title`/`meta.description` when a route match exists, else falls back to current behavior.
4. A `WARN: META_PLAN_OVERRIDE:<route>` emission whenever the mapping value differs from the value extraction would otherwise have written.
5. Blueprint handoff wiring in all three blueprints so the path reaches the subroutine as a structured input.
6. A pre-pass-written `src/data/shared/meta-lookup.json` (route-keyed `{title, description}`) consumed read-only by batch workers.

## Inputs Reviewed

- `issues/open/P-draft-meta-mapping-extraction.md` (imported seed).
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (target subroutine — full read).
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (parser/normalization to mirror — full read).
- `.claude/skills/dev-build-astro/kit/pattern-page-data.template.json` and `kit/contracts.md` (data-file meta shape).
- `.claude/workspaces/website/blueprints/local-business-website.md` (handoff wiring, lines 1083–1102, 748–781, 1299–1307).
- `issues/config.yaml`, `issues/.scripts/lifecycle.ts`.

## Findings

1. **Seed's "no `meta_mapping_path` input" claim is true.** The subroutine's optional inputs are exactly `mockup_path, writer_content_path, composition_maps_path, media_manifest_path, media_manifest_mode, media_path, team_data_path`. No meta input slot.

2. **The subroutine never documents where `meta.title`/`meta.description` come from today.** Steps 1–6 cover authority model, navigation, canonical datasets, composition-driven section parsing, coverage, media, and team data — but no step explicitly populates the two meta fields. The data template (`pattern-page-data.template.json`) carries `meta.title`/`meta.description` placeholders, and `contracts.md` shows `<BaseLayout title={data.meta.title}>`, but the *source* of those values at extraction time is unspecified. The seed's "extracted from writer content or the mockup" is an inference, not a documented contract. **This is the single biggest unknown and a Doc/Code Tension.**

3. **Step 2 runs as parallel batch workers.** Extraction uses a pre-pass → batch → finalize model; per-page extraction (Step 2) is dispatched to `batch/content-extraction-batch` agents partitioned by `prep/compute-content-batch-assignments`. A meta-mapping lookup parsed in the pre-pass must be propagated to those workers (shared artifact they read, or input handed to each batch agent). The seed says "parse into a route-keyed lookup" but is silent on propagation — a real architectural fork.

4. **The blueprint passes meta-mapping only as prose context, not a wired input.** Phase 4e→5a "Context to pass" lists "SEO meta mapping from Phase 2c" and validation requires "meta-mapping.md accessible," but structured inputs wired to the subroutine are `composition_maps_path`, `media_path`, etc. — there is no `meta_mapping_path` handoff field. **Adding the optional input alone is inert until the blueprint handoff is wired to populate it.** The seed's acceptance criteria omit this.

5. **`verify/meta-content-coverage` parses the mapping in prose, not via a shared code module.** Its normalization (lowercase route, strip fragment, keep leading slash, trim trailing slash except `/`) and its Quick Reference Table parse are described as agent instructions; the only JS is `extract-meta-slice.js` for the *built HTML* side. So "same normalization as verify" means mirroring described prose, unless we factor a shared parser — a DRY fork.

6. **Producer naming is consistent, not contradictory.** The seed calls the producer `test-audit-technical-seo`; `verify` calls the deliverable "`seo-planning`'s meta-mapping.md". `seo-planning` is the *phase name*; `test-audit-technical-seo` (scope: planning) is the *skill* that runs it. Same artifact at `deliverables/testing/seo-planning/<project>/meta-mapping.md`. Resolved — no fork.

## Resolved Decisions (grill pass)

1. **Current meta source — pinned as undocumented/ad-hoc.** Extraction never documents an origin for `meta.title`/`meta.description`; the agent fills them ad-hoc today, which is the root mechanism of the brand-name drift. The fix introduces an authoritative source where none was specified. "Fallback" therefore means "current ad-hoc behavior" and only applies when no mapping route entry exists or the input is absent.
2. **Authority precedence → mapping is absolute for the two fields.** Whenever a route entry exists, `meta.title`/`meta.description` are taken verbatim from the mapping, overriding both writer content and the mockup regardless of the Step 1 content-authority model. This closes the mockup-canonical drift hole.
3. **Batch propagation → shared lookup file.** The pre-pass writes `src/data/shared/meta-lookup.json` (single-writer, like `navigation.json`); batch workers read it. Chosen because parallel batch workers run in separate agent contexts and cannot share in-memory state.
4. **Blueprint wiring → in scope, all three blueprints.** Wire `local-business-website`, `national-brand-website`, and `ecommerce-website` handoffs to pass `meta_mapping_path` as a structured input. Subroutine-only would leave the fix inert.
5. **Divergence posture → WARN + apply (seed's choice).** Per-field `WARN: META_PLAN_OVERRIDE:<route>`, override applied, run continues. No new HALT failure mode; render-verify remains the backstop.
6. **Parser DRY → mirror the normalization prose inline.** Restate the exact normalization (lowercase, strip fragment, keep leading slash, trim trailing slash except `/`) and the Quick Reference Table parse directly in `content-extraction.md`. Both subroutines are agent-instruction prose, not code, so there is no shared module to call; a net-new shared parser surface is out of scope.

## Detailed Checklist

**Workstream A — content-extraction subroutine**
- [ ] Add `meta_mapping_path` (type: path, optional) to the YAML frontmatter `inputs.optional` block.
- [ ] Add `meta_mapping_path` row to the `## Input` table (keep both in sync).
- [ ] Add a new pre-pass step in the single-writer window (after Step 2.6, before page-parallel Step 2) that: parses the Quick Reference Table → normalizes route keys (lowercase, strip fragment, keep leading slash, trim trailing slash except `/`) → writes `src/data/shared/meta-lookup.json` as route-keyed `{title, description}`. No-op + INFO when input absent.
- [ ] State the absolute-authority rule for the two fields in Step 2 (mapping wins over writer and mockup when a route entry exists).
- [ ] Specify `WARN: META_PLAN_OVERRIDE:<route>` emission per overridden field.

**Workstream B — batch worker**
- [ ] Update `batch/content-extraction-batch.md` so workers read `src/data/shared/meta-lookup.json` and apply the override during per-page emit (read-only; never rewrite the shared artifact).
- [ ] Confirm `prep/compute-content-batch-assignments` needs no change (lookup is a shared file, not a per-batch assignment).

**Workstream C — blueprint wiring (all three)**
- [ ] `local-business-website.md`: add `meta_mapping_path` as a structured input on the Phase 4e→5a handoff (sources the Phase 2c `meta-mapping.md`).
- [ ] `national-brand-website.md`: same wiring (Phase 2b source).
- [ ] `ecommerce-website.md`: same wiring (Phase 2b source).
- [ ] Verify each blueprint's handoff-schema validation still passes after adding the input.

**Workstream D — verification & regression**
- [ ] Confirm `verify/meta-content-coverage` is unchanged and still fires assertions 9/10 as the second layer.
- [ ] Confirm normalization stated in extraction matches verify's exactly (drift check).
- [ ] `bun run hooks:typecheck` / `bun run hooks:verify` clean if any `.ts` touched (expected: docs/markdown only).
- [ ] Confirm no new HALT path introduced; pipeline flow unchanged on the happy path.

## Acceptance Criteria

- [ ] `content-extraction.md` declares `meta_mapping_path` as optional in both frontmatter and the Input table.
- [ ] When present and readable, the subroutine parses the Quick Reference Table with the inline-mirrored normalization (lowercase, strip fragment, keep leading slash, trim trailing slash except `/`) and writes `src/data/shared/meta-lookup.json`.
- [ ] Emitted JSON data files carry mapping `meta.title`/`meta.description` verbatim when a route match exists — overriding writer AND mockup values.
- [ ] Current ad-hoc behavior is the fallback only when no route match exists or the input is absent.
- [ ] `WARN: META_PLAN_OVERRIDE:<route>` emitted per overridden field; run continues (no HALT).
- [ ] `batch/content-extraction-batch.md` workers read `src/data/shared/meta-lookup.json` and apply the override read-only.
- [ ] All three blueprint handoffs (`local-business`, `national-brand`, `ecommerce`) populate `meta_mapping_path` as a structured input so the fix is live, not inert.
- [ ] `verify/meta-content-coverage` unchanged and still functions as the second enforcement layer.
- [ ] No change to the meta-mapping format.

## Done Means

The content-extraction subroutine treats the meta-mapping as the authoritative source for the two meta fields, batch workers honor it, the operator sees a WARN when an override fires, and (if wired) a real blueprint run produces matching meta tags before page assembly — with render-verify demoted from sole gate to backstop.

## Addendum Log

- Imported from seed `issues/open/P-draft-meta-mapping-extraction.md`; planning grill pass requested by operator. Grounding pass added Findings 2–5 (undocumented meta source, batch propagation, inert-input blueprint gap, parser-is-prose DRY) beyond the seed's framing.
- Planning grill pass (one pass, two question batches) settled six forks: wiring scope = all three blueprints; authority = mapping absolute for the two fields; propagation = shared `meta-lookup.json` read by workers; divergence = WARN + apply; parser = mirror normalization prose inline; lookup file = `src/data/shared/meta-lookup.json`. National/ecommerce blueprint chain usage verified during the pass.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md`
- `.claude/skills/dev-build-astro/kit/pattern-page-data.template.json`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

1. **Blueprint promises consumption the subroutine does not deliver.** Phase 4e→5a handoff and the line-1307 "Meta mapping carries through" note declare meta-mapping as a development input, but `content-extraction.md` has no input slot or process step for it. (Carried from seed; confirmed against both live surfaces.)
2. **Meta-field source is undocumented in extraction.** `content-extraction.md` never states where `meta.title`/`meta.description` are populated, yet the data template and `contracts.md` require them. The seed asserts "from writer content or mockup" — this resolves to *nothing explicit* in the live subroutine and must be pinned during the grill.
3. **Blueprint handoff carries meta-mapping as prose context, not a structured input.** The Phase 4e→5a "Context to pass" prose lists "SEO meta mapping" but the wired structured inputs (`composition_maps_path`, `media_path`, …) do not include a meta path. Declaring the optional subroutine input is therefore inert until the handoff is wired.
4. **"Same normalization as verify" has no shared code surface.** `verify/meta-content-coverage` describes its mapping parse/normalization in prose (only `extract-meta-slice.js` is code, and it operates on built HTML). Mirroring means duplicating prose unless a shared parser surface is introduced.
