# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `01-handoff-binding`
Issue root: `issues/open/schema-handoff-and-scope/01-handoff-binding/01p-consumer-input-binding/`

## User Intent Snapshot

Give the JSON-LD-emitting build skill a declared input for the schema-recommendations artifact and a blueprint handoff that carries it, mirroring the `meta_mapping_path` edge.

- **Requested change:** Add a typed `schema_recommendations_path` input to `dev-build-astro`, add a typed handoff key carrying it in each of the three website blueprints, and demote the internal `seo-structured-data.md` library to an explicit fallback. Promote today's prose-only edge into a real machine-readable edge.
- **Outcome sought:** The builder actually *receives* the producer's schema spec. The spec stops being silently dropped between planning and development.
- **Why this matters now:** Confirmed against live surfaces — `meta_mapping_path` is a typed handoff key in the blueprint (`local-business-website.md:1088`) while "Schema recommendations from Phase 2c" is prose-only (`local-business-website.md:1094`), with no consumer input key on `dev-build-astro` (`dev-build-astro/SKILL.md:13-67`). The producer already emits the spec in blueprint Phase 2c, so only the carrying edge is missing.
- **Constraints and exclusions:** Do not rewrite producer scope subroutines. Do not regress the working `meta_mapping_path` edge. Framework-only — no real client website is rebuilt (operator-locked).
- **Decision trigger:** This leaf is the dependency barrier for the renderer leaf (`03s-graph-id-renderer`): phase 5.1a cannot read the spec until this input exists.

## Observed Symptom

The build skill declares no input for schema-recommendations and regenerates schema from its internal library, so the spec is dropped.

Concrete evidence:
- `dev-build-astro/SKILL.md` input manifest (lines 13-67) lists `meta_mapping_path` (line 49-51) but **no** schema input key.
- In each website blueprint, the Phase 4e→5 development handoff passes `meta_mapping_path:` as a typed key but lists "Schema recommendations from Phase 2c" only as a prose context bullet (`local-business-website.md:1088` vs `:1094`); the validation criteria even claim "schema-recommendations.md accessible" (`:1103`) with no key backing the claim.
- Phase `5.1a: Schema definition` (`dev-build-astro/SKILL.md:173`) consequently regenerates JSON-LD from `libraries/seo-structured-data.md`, which is flat (no `@graph`/`@id`), local-business-flavored, and has no e-commerce or national types.
- `schema-recommendation` appears in all three website blueprints but in **zero** files under `.claude/workflow/` — the planning step runs, the carrying edge does not.

## Expected Behavior

The build skill accepts `schema_recommendations_path` as a declared input and a blueprint handoff passes it; the internal library is used only when the artifact is absent.

Full observable end state:
- `dev-build-astro/SKILL.md` declares an optional typed input `schema_recommendations_path` alongside `meta_mapping_path`.
- All three website blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) carry `schema_recommendations_path:` as a typed key in the Phase 4e→5 development handoff, pointing at the Phase 2c `schema-recommendations.md` deliverable.
- `libraries/seo-structured-data.md` is annotated as fallback-only: it is used only when no schema spec is supplied.
- **Fallback posture (operator-locked, Choice B):** when a blueprint *declares* the schema binding but the artifact is absent/unreadable at build time, the build HALTs for operator decision with an exact message (the halt emission itself is implemented in the renderer leaf `03s`; this leaf establishes the input + edge + fallback-demotion contract that the halt enforces). A flow with no declared schema binding builds normally on the library fallback.

## Scope Of The Leaf

`dev-build-astro` input contract + the orchestrator blueprint handoff template; demote the internal `seo-structured-data` library to an explicit fallback.

Named-surface inventory:
- `.claude/skills/dev-build-astro/SKILL.md` — add `schema_recommendations_path` to `inputs.optional` (mirror `meta_mapping_path`, lines 49-51); update the Startup Contract (lines 192-196) to resolve the new input path; reference it from the phase 5.1a description.
- `.claude/workspaces/website/blueprints/local-business-website.md` — add the typed `schema_recommendations_path:` key to the Phase 4e→5a/5b handoff (mirror line 1088).
- `.claude/workspaces/website/blueprints/national-brand-website.md` — same edit at its equivalent development handoff.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — same edit at its equivalent development handoff.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` — add a fallback-only banner; no generator logic is removed here.

## Non-Goals

- No renderer logic (reading the spec and emitting the resolved `@graph` is leaf `03s-graph-id-renderer`).
- No per-scope entity coverage work (that is verified in leaf `04s-multi-scope-conformance`).
- No producer scope-subroutine rewrite — the producer is the source of truth.
- No new validation gate — the unconsumed-deliverable gate is leaf `02p-unconsumed-deliverable-gate`.
- No regression of the `meta_mapping_path` edge.
- No real client website rebuild.

## Deliverables

- `schema_recommendations_path` typed input on `dev-build-astro` (optional input manifest entry + startup resolution).
- Typed `schema_recommendations_path:` handoff key in all three website blueprints' development handoff.
- Fallback-only annotation on `seo-structured-data.md`.
- Documented fallback contract: declared-binding-but-missing → HALT for operator decision (enforced by leaf `03s`); no-binding → library fallback.

## Inputs Reviewed

- Parent seed `issues/open/fix-upgrade-schema.md`.
- Operator-locked decisions: framework-only deliverable boundary; fallback = HALT-for-confirmation only when the binding is declared but the artifact is missing (Choice B); series slug `schema-handoff-and-scope`.
- Grounded live surfaces listed under Grounding Anchors.

## Findings

- The producer (`planning/schema-recommendation.md`) emits self-contained `@graph`/`@id` JSON-LD per the "Self-Contained Page Architecture" — verified, so the consumer side is the entire gap.
- `meta_mapping_path` is a fully wired reference edge end to end: typed blueprint key (`local-business-website.md:1088`) → declared consumer input (`dev-build-astro/SKILL.md:49`) → consumed in content-extraction Step 2.7. This is the exact pattern to mirror.
- Schema planning already runs in blueprint Phase 2c of all three website blueprints; no new planning step needs wiring. The edit surface is purely "promote prose to a typed key + declare the consumer input."
- The three website blueprints are distinct files with distinct handoff sections; the edit must be applied to each (it is not a single shared template).

## Decision Framing

- **Settled (operator-locked):** Mirror the `meta_mapping_path` edge — add the consumer input key and a typed handoff key in all three blueprints. Fallback posture is declared-binding-but-missing → HALT (Choice B).
- **Open (small):** Whether `schema_recommendations_path` should also appear in any `dev-build-astro` `variants` block, or only in the base `inputs.optional`. Default: base `inputs.optional`, matching `meta_mapping_path`.
- **Open (coordination):** Whether the fallback-demotion banner text on `seo-structured-data.md` should name the exact HALT code defined by leaf `03s`. Default: cross-reference the renderer leaf's HALT code once that leaf settles it.

## Detailed Checklist

### A. dev-build-astro input contract
- [ ] Add `schema_recommendations_path` (type `path`, optional) to `dev-build-astro/SKILL.md` `inputs.optional`, with a description mirroring `meta_mapping_path` and pointing at the Phase 2c `schema-recommendations.md` deliverable.
- [ ] Update the Startup Contract (SKILL.md:192-196) so the new input path is resolved during startup alongside `meta_mapping_path`.
- [ ] Add a one-line note in the phase 5.1a "Schema definition" description that the subphase consumes `schema_recommendations_path` (the actual rendering is implemented in leaf `03s`).

### B. Blueprint handoff edges (×3)
- [ ] `local-business-website.md` — add typed `schema_recommendations_path:` key to the Phase 4e→5a/5b handoff (mirror line 1088), pointing at `.../deliverables/testing/seo-planning/[project]/schema-recommendations.md`.
- [ ] `national-brand-website.md` — same edit at its development handoff.
- [ ] `ecommerce-website.md` — same edit at its development handoff.
- [ ] Confirm each blueprint's existing prose bullet ("Schema recommendations from Phase 2c") and validation criterion ("schema-recommendations.md accessible") now align with a real typed key.

### C. Fallback demotion
- [ ] Add a fallback-only banner to `libraries/seo-structured-data.md` stating it is used only when no schema spec is supplied.
- [ ] Record the fallback contract: declared-binding-but-missing → HALT (enforced by `03s`); no-binding → library fallback.

### D. Verification and regression
- [ ] Run the skill-shape / handoff-schema verification (`bun run hooks:verify` and any `dev-build-astro` skill-shape scan) to confirm the new input and handoff keys parse.
- [ ] Confirm `meta_mapping_path` input and edge are byte-unchanged (no regression).
- [ ] Confirm no producer subroutine file was modified.

## Acceptance Criteria

Build skill declares the schema-recommendations input; a blueprint handoff carries it; absence-only fallback is documented and enforced.

Individually checkable:
- [ ] `dev-build-astro/SKILL.md` lists `schema_recommendations_path` as a typed input.
- [ ] All three website blueprints carry `schema_recommendations_path:` as a typed key in their development handoff.
- [ ] `seo-structured-data.md` is annotated fallback-only.
- [ ] The fallback contract (declared-but-missing → HALT; no-binding → library) is documented.
- [ ] The `meta_mapping_path` input and edge are unchanged.

## Constraints And Exclusions

Do not rewrite producer scope subroutines; do not regress the existing `meta_mapping_path` edge. Inherited operator-locked decisions: framework-only (no real website rebuild); fallback HALT fires only when the binding is declared but the artifact is missing (Choice B); the renderer leaf owns the actual HALT emission.

## Done Means

`dev-build-astro` is wired to receive the schema spec across all three website blueprints, and the flat internal library is explicitly demoted to a fallback used only when no schema spec is bound.

## Grounding Anchors

- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md
- .claude/workspaces/website/blueprints/ecommerce-website.md
- .claude/skills/test-audit-technical-seo/SKILL.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/workflow/orchestrator/parallel.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- `dev-build-astro/SKILL.md` declares `meta_mapping_path` but no schema input — confirmed (diverged from the seed's "feeds development" promise on the schema side).
- `local-business-website.md:1088` carries `meta_mapping_path` as a typed key while `:1094` lists schema recommendations as prose only, and `:1103` asserts "schema-recommendations.md accessible" with no key backing it — confirmed divergence; this leaf closes it.
- `test-audit-technical-seo/SKILL.md:6` claims "Planning artifacts feed directly to development skills." Honored for `meta-mapping`, unbacked for `schema-recommendations` — confirmed; the systemic detection of this class is leaf `02p`.
- The brief's Decision trigger and checklist A.3 treat `dev-build-astro` phase 5.1a "Schema definition" as the JSON-LD consumer, but 5.1a defines Astro **Content Collection** schemas (`state-machine.json:19`, `subroutines/phases/whole-skill-default.md:82`); the real `schema-recommendations` consumer is **Phase 12: SEO** (`subroutines/phases/whole-skill-default.md:1281-1290`, which references `libraries/seo-structured-data.md`) — confirmed divergence discovered during the planning grounding pass. Corrected pointer is handed to leaf `03s`; this leaf annotates no consuming phase and the `:173` mention is only a `parallel_notes` line, not a phase body.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level (deliverable boundary = framework-only; fallback = Choice B; gate retained with machine-readable binding; three scope leaves collapsed into one).
