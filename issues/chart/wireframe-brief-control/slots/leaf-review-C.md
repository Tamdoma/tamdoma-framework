# Leaf review: wireframe-brief-control (slot C)

## override-keys-name-sidecar-sections (#714)

1. **`brief.md` Done-criterion 1 — inverted `base_stem` direction contradicts Seed #714 point 1.**
   - *Evidence:* `brief.md` Done-criteria 1 says `"naming a sidecar section id of the stem (or of its base_stem sidecar)"`. Seed #714 point 1 (`design.md` Binding decisions, `INTAKE.md` F3, 2026-11-19) specifies the opposite: for key `K`, valid ids come from every sidecar whose `stem === K` or whose `base_stem === K` (base key `K` accepts ids from its split sidecars, explicitly NOT a split key accepting ids from its base).
   - *Consequence:* An implementer following Done-criterion 1 tests a split key borrowing from its base sidecar, which fails against Seed #714 point 1 or leads them to invert the `base_stem` lookup in `staleOverrides`. Fix wording to `"of the stem or of a split sidecar whose base_stem is the stem"`.

2. **`design.md` Leaf architecture (`Interfaces`) — wrong `staleOverrides` return type; `brief.md`/`design.md` misname `kit/contracts.md` section.**
   - *Evidence:* `design.md` Interfaces says `staleOverrides` returns `"the OVERRIDE_STALE lines"`. In HEAD 2026-11-19 (`wireframe-scripts.ts` `staleOverrides`, `assemble-wireframes.ts`, `check-prep.ts`, `verify-section-traceability.ts` `runGate`), `staleOverrides` returns raw stale key strings (`<stem>` or `<stem>.<field>.<id>`), and `verify-section-traceability.ts` calls `key.split('.')[0]!` expecting a raw key. Also `kit/contracts.md` has `## Section List Format` above line 35, not `## Sections`.
   - *Consequence:* Returning formatted `OVERRIDE_STALE` lines breaks all three callers; misnaming `§Sections` breaks named-section lookup. State raw key strings and `kit/contracts.md` `§Section List Format`.

## page-briefs-take-the-stem-brief (#713)

3. **`brief.md` Done-criterion 2 — literal wording cannot pass for an operator-required sub-point.**
   - *Evidence:* `brief.md` Done-criterion 2 requires a card sub-point equal to `"an operator required_topics entry of the stem"` to be `"absent from that page brief's required_topics"`. In `assemble-wireframes.ts` `pageSection` (HEAD 2026-11-19), `...operatorTopics(section.id)` appends every `overrides.yaml` `required_topics` entry into that page brief's `required_topics` with `source.kind: 'operator'`.
   - *Consequence:* On any stem holding the override's target section, the topic IS present in the page brief's `required_topics` (as `source.kind: 'operator'`), so a literal assertion fails. Rewrite to: absent from card-sourced `required_topics` (emitted once, with `source.kind: 'operator'`, only on the override's target section).

4. **`design.md` Leaf architecture (`State changes and consumers`) — omits `buffalo/first/` committed briefs, breaking `[e2e-c2]`.**
   - *Evidence:* `design.md` State changes and consumers names only `fixtures/ia-spine/wireframes/<case>/run/.../wireframes/`. In `.claude/hooks/tests/ia-spine.test.ts` stage 6 `[wf-c4a-recorded]` and joined run `[e2e-c2]` (HEAD 2026-11-19), assembly is seeded from `fixtures/ia-spine/wireframes/buffalo/first/deliverables/architecture/wireframes/buffalo/wireframes/`, and `[e2e-c2]` asserts `untouched.length > 0` against `run/`.
   - *Consequence:* Regenerating only `run/.../wireframes/` leaves `buffalo/first/.../wireframes/` with old card-brief `resolution_brief`s, causing every first-round route to diff as `CHANGED` (`untouched.length === 0`) and failing `[e2e-c2]`. Name both `run/.../wireframes/` and `buffalo/first/.../wireframes/` for script regeneration.

## claims-need-a-record (#712)

5. **`design.md` Binding decisions (Correction Point 1) & `forks/claim-hosting.md` Correction Point 1 — record list omits `solutions/*`, `industries/*`, `case-studies/*`, and `products/**`, breaking `national` and `ecommerce`.**
   - *Evidence:* `design.md` Correction Point 1 (2026-11-19) lists only `facts/*.yaml`, `facts/*.md`, `business/info.md`, `services/*`, `locations/*/`, `policies/*`, `team/*`. Verified on HEAD 2026-11-19: `fixtures/ia-spine/national/business/` stores its offerings/verticals under `solutions/*.md` and `industries/*.md` (and `write-content/subroutines/prep/extract-unit-specs.md` Step 2 includes case studies), and `fixtures/ia-spine/ecommerce/business/` stores its catalog under `products/**` (`catalog-overview.md`, `departments/*.md`, `sample-products/*.md`); neither has `services/*`.
   - *Consequence:* Violates signpost 5a (all scopes); `pool-stems` following this list reads zero offering/product records on `national` and `ecommerce` during Done-criteria 1-2 re-records and falsely waives backed solution/product claims. Add `solutions/*`, `industries/*`, `case-studies/*`, and `products/**` to the optional-when-present record list.

6. **`design.md` Leaf architecture (`State changes and consumers`) — omits stage 7 `[seo-c1]` live assertion over replayed stage 6 wireframes.**
   - *Evidence:* `design.md` State changes and consumers lists `Open for the plan: which stage 6, 8 and 9 assertions name recorded topic texts or counts`, omitting stage 7. In `.claude/hooks/tests/ia-spine.test.ts` stage 7 `[seo-c1]` (HEAD 2026-11-19), `check-seo-plan.ts` checks committed `fixtures/ia-spine/seo-planning/<case>/output/schema-recommendations.md` `schema-sources:v1` section ids (`hero`, `location-details`, `service-intro`, `product-card-grid`) live against `replayOf(name)`.
   - *Consequence:* A stage 6 re-record that omits or renames any of those four section ids fails `[seo-c1]` (`SEO_PLAN_SECTION_MISSING`) under Done-criterion 1 even though `design.md` treats stage 7 as formally stale only. Include stage 7 `[seo-c1]` (and stage 8 `KEPT_LOCK` `services-grid`) in the plan check.
