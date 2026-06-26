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
- **Decision trigger:** This leaf is the dependency barrier for the renderer leaf (`03s-graph-id-renderer`): the JSON-LD step — **Phase 12: SEO** in `phases/whole-skill-default.md`, not phase 5.1a — cannot read the spec until this input and edge exist.

## Observed Symptom

The build skill declares no input for schema-recommendations and regenerates schema from its internal library, so the spec is dropped.

Concrete evidence:
- `dev-build-astro/SKILL.md` input manifest (lines 13-67) lists `meta_mapping_path` (line 49-51) but **no** schema input key.
- In each website blueprint, the development handoff passes `meta_mapping_path:` as a typed key but lists "Schema recommendations from Phase 2c/2b" only as a prose context bullet (`local-business-website.md:1088` vs `:1094`); the validation criteria even claim "schema-recommendations.md accessible" (`:1103`) with no key backing the claim.
- The JSON-LD / structured-data step that consumes the spec is **Phase 12: SEO** (`phases/whole-skill-default.md:1281-1290`), which today references `libraries/seo-structured-data.md` — a flat library (no `@graph`/`@id`), local-business-flavored, with no e-commerce or national types. Phase 5.1a "Schema definition" is a different surface: it defines Astro **Content Collection** schemas for template-type pages (`state-machine.json:19`, `phases/whole-skill-default.md:82`), and the `5.1a` string at `SKILL.md:173` is a `parallel_notes` ordering line, not a phase body.
- `schema-recommendation` appears in all three website blueprints but in **zero** files under `.claude/workflow/` — the planning step runs, the carrying edge does not.

## Expected Behavior

The build skill accepts `schema_recommendations_path` as a declared, *enforced* input and a blueprint handoff passes it; the internal library is used only when the artifact is absent.

Full observable end state:
- `dev-build-astro/SKILL.md` declares an optional typed input `schema_recommendations_path` alongside `meta_mapping_path` (`:49-51`).
- The consuming subroutine manifest also declares the key, so the edge is *enforced* and not merely parsed. `meta_mapping_path` is wired this belt-and-suspenders way today — declared in both the parent `SKILL.md` and its consuming subroutine manifest (`content-extraction.md:23-25`). The schema consumer is the SEO step in `phases/whole-skill-default.md`, whose manifest declares neither key today (`:9-45`); the enforced mirror adds `schema_recommendations_path` to whichever manifest the live blueprint→`dev-build-astro` development handoff actually resolves to (see Decision).
- All three website blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) carry `schema_recommendations_path:` as a typed key in their development handoff, pointing at the Phase 2c/2b `schema-recommendations.md` deliverable.
- `libraries/seo-structured-data.md` is annotated as fallback-only **for its JSON-LD / structured-data generation alone**: that section is used only when no schema spec is supplied; its meta-tag, OpenGraph, sitemap, and robots.txt guidance stays primary.
- **Fallback posture (operator-locked, Choice B):** when a blueprint *declares* the schema binding but the artifact is absent/unreadable at build time, the build HALTs for operator decision with an exact message. The halt emission and the consuming-phase rendering are implemented in the renderer leaf `03s`; this leaf establishes the input + edge + fallback-demotion contract that the halt enforces. A flow with no declared schema binding builds normally on the library fallback.

## Scope Of The Leaf

`dev-build-astro` input contract (parent manifest + consuming-subroutine manifest) + the orchestrator blueprint handoff edges; demote the JSON-LD portion of the internal `seo-structured-data` library to an explicit fallback.

Named-surface inventory:
- `.claude/skills/dev-build-astro/SKILL.md` — add `schema_recommendations_path` (type `path`, optional) to base `inputs.optional`, immediately after `meta_mapping_path` (`:49-51`). Do **not** add it to any `variants` block (`:68-110`). Do **not** edit the Startup Contract (`:192-196`) — it never names `meta_mapping_path`. Do **not** annotate phase 5.1a (`:173`) — that is Content Collection schema definition, not JSON-LD.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — add `schema_recommendations_path` (type `path`, optional) to `inputs.optional` (`:9-45`) **if** verification shows the live development handoff resolves to this subroutine's manifest (see Decision). This is a frontmatter manifest declaration (data), not consuming-phase prose; the phase-body reshape that reads the path and emits `@graph` is `03s`-only.
- `.claude/workspaces/website/blueprints/local-business-website.md` — add the typed `schema_recommendations_path:` key to the Phase 4e→5a/5b development handoff (beside `meta_mapping_path` at `:1088`); reconcile prose `:1094` and validation `:1103`.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — add the key beside `meta_mapping_path` (`:1150`) in its Phase 4e→5a/5b development handoff; reconcile prose `:1157` and validation `:1166`.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — add the key beside `meta_mapping_path` (`:1116`) in its **Phase 4h→5** development handoff; reconcile prose `:1121`/`:1138`; producer label is **Phase 2b** here, not 2c.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` — add a fallback-only banner scoped to JSON-LD / structured-data generation only (`default_load: true` at `SKILL.md:140-142`); remove no generator content.

## Non-Goals

- No renderer logic — reading the spec and emitting the resolved `@graph` is leaf `03s-graph-id-renderer`.
- No consuming-phase prose edits (Phase 12 SEO body), no phase 5.1a annotation, and no named Startup-Contract line — all are either `03s`'s territory or edits the real `meta_mapping_path` edge does not have.
- No per-scope entity coverage work (that is verified in leaf `04s-multi-scope-conformance`).
- No producer scope-subroutine rewrite — the producer is the source of truth.
- No new validation gate — the unconsumed-deliverable gate is leaf `02p-unconsumed-deliverable-gate`. No new validator code or input-name registry in `validate-handoff-schema.ts`.
- No regression of the `meta_mapping_path` edge.
- No real client website rebuild.

## Deliverables

- `schema_recommendations_path` typed optional input on `dev-build-astro` declared in the parent manifest (`SKILL.md inputs.optional`) and, per verification, in the consuming-subroutine manifest (`phases/whole-skill-default.md inputs.optional`) so the edge is enforced, mirroring how `meta_mapping_path` is declared in both `SKILL.md` and `content-extraction.md`.
- Typed `schema_recommendations_path:` handoff key in all three website blueprints' development handoff.
- JSON-LD-scoped fallback-only annotation on `seo-structured-data.md`.
- Documented fallback contract: declared-binding-but-missing → HALT for operator decision (enforced by leaf `03s`); no-binding → library fallback.
- Forward pointers recorded for the series: corrected consumer surface for `03s` (Phase 12 SEO, `whole-skill-default.md:1281-1290`, not phase 5.1a); `schema_recommendations_path` declared the canonical consumer-input token for `02p`'s producer→consumer binding declaration to reference verbatim.

## Inputs Reviewed

- Parent seed `issues/open/fix-upgrade-schema.md`.
- Operator-locked decisions: framework-only deliverable boundary; fallback = HALT-for-confirmation only when the binding is declared but the artifact is missing (Choice B); series slug `schema-handoff-and-scope`.
- Both consultant positions and both rebuttal addendums (plus Codex's round-2), `planning/claude.md` and `planning/codex.md`.
- Grounded live surfaces listed under Grounding Anchors, including the live handoff validator `validate-handoff-schema.ts` and the two subroutine frontmatter manifests.

## Findings

- The producer (`planning/schema-recommendation.md`) emits self-contained `@graph`/`@id` JSON-LD per the "Self-Contained Page Architecture" — verified, so the consumer side is the entire gap.
- `meta_mapping_path` is a fully wired reference edge end to end: typed blueprint key (`local-business-website.md:1088`) → declared consumer input in **both** the parent manifest (`dev-build-astro/SKILL.md:49-51`) and its consuming subroutine manifest (`content-extraction.md:23-25`) → consumed in `phases/content-extraction`. This dual declaration is what makes the edge *enforced*, and it is the exact pattern to mirror.
- The handoff validator is manifest-driven, not a hardcoded input-name allowlist. It resolves the *selected subroutine's* manifest first and falls through to the parent skill manifest only when the subroutine declares none (`validate-handoff-schema.ts:1062-1077`). Optional path inputs are **not** file-existence-checked — that runs for required inputs only (`validate-handoff-schema.ts:455,489`). Their only enforcement is the `verified_inputs` provenance gate, which fires for an optional entry only when it is present in the handoff inputs and only over the *effective* (subroutine-first) manifest (`validate-handoff-schema.ts:689-713`). Consequence: a key absent from the effective manifest parses as an unknown input but is never provenance-enforced — a manifest-shaped "promise that does not bind."
- Phase-12 correction: phase 5.1a "Schema definition" defines Astro **Content Collection** schemas (`state-machine.json:19`, `phases/whole-skill-default.md:82`); the JSON-LD consumer of `schema-recommendations` is **Phase 12: SEO** (`phases/whole-skill-default.md:1281-1290`). Both consultants agree. This leaf annotates no consuming phase; it hands the corrected pointer to `03s`, whose draft otherwise reshapes Content-Collection schema definition by mistake.
- Schema planning already runs in blueprint Phase 2c (local/national) and Phase 2b (e-commerce); no new planning step needs wiring. The edit surface is purely "promote prose to a typed key + declare the consumer input on the enforced manifest."
- The three website blueprints are distinct files with distinct handoff sections and labels (local/national: Phase 4e→5a/5b, producer Phase 2c; e-commerce: Phase 4h→5, producer Phase 2b); the edit must be applied per file. The typed-key path template is identical across all three.

## Judge Synthesis

Both consultants converged before synthesis; Codex's own round-2 states "There is no remaining Codex-vs-Claude planning fork that needs operator choice." Judged on host-codebase fit and all six review lenses, the merged plan is the smallest faithful, *enforced* mirror of `meta_mapping_path`:

- **Both agree** on: optional `schema_recommendations_path` in base `inputs.optional`, never a `variants` requirement; a typed handoff key in all three blueprints; per-file blueprint precision (e-commerce is Phase 2b / "4h→5", local/national Phase 2c / "4e→5a/5b"); demote only the JSON-LD portion of `seo-structured-data.md`; `meta_mapping_path` byte-unchanged; no renderer/gate/`@graph`/conformance/producer work; `schema_recommendations_path` is the canonical token `02p` references verbatim.
- **Two over-mirrors were dropped by both sides:** the phase-5.1a consuming-phase note (wrong surface — Content Collection schemas, not JSON-LD — and `03s`'s territory) and the named Startup-Contract line (the reference edge has no named startup line; the manifest declaration is the contract). Codex conceded both in its rebuttal and round-2.
- **The one refinement** the deeper-debate round produced — and which the synthesis adopts — is the validator-enforcement insight. Declaring the key only in `SKILL.md inputs.optional` mirrors `meta_mapping_path` *structurally* but, depending on which effective manifest the development handoff resolves to, may not be *enforced*. The robust move that matches how `meta_mapping_path` is actually wired (declared in both the parent `SKILL.md` and its consuming subroutine `content-extraction.md`) is to declare `schema_recommendations_path` in the parent manifest **and** the consuming subroutine manifest. Claude framed this as "declare in both"; Codex framed it as "verify which effective manifest owns the handoff, then declare on that surface." These are the same instruction from two angles, and the merged plan keeps both halves: declare in `SKILL.md`, verify the effective manifest with the live validator, and declare in `phases/whole-skill-default.md` when the handoff resolves there. This stays inside this leaf because a frontmatter `inputs.optional` entry is a manifest declaration (data) — the same category as the `SKILL.md` edit — while the phase body that reads the path and emits `@graph` remains `03s`.

No residual fork requires an operator decision; the effective-manifest target is settled by a deterministic verification step, not a preference.

## Decision

Land the smallest faithful, enforced mirror of the `meta_mapping_path` edge plus a JSON-LD-scoped fallback annotation, and pass two corrected pointers downstream.

1. **Consumer input — parent manifest.** Add `schema_recommendations_path` (type `path`, optional) to base `inputs.optional` in `dev-build-astro/SKILL.md`, immediately after `meta_mapping_path` (`:49-51`), described as the Phase-2c/2b `schema-recommendations.md` deliverable and the authoritative structured-data recommendation when supplied. Not in any `variants` block; no Startup-Contract edit; no phase 5.1a annotation.
2. **Consumer input — enforced manifest.** Run the live validator (`validate-handoff-schema.ts`) against the actual blueprint→`dev-build-astro` development handoff to determine its effective manifest. If the handoff resolves to a subroutine manifest (per the Phase-12 correction, `phases/whole-skill-default.md`), declare `schema_recommendations_path` there too (`:9-45`), so the `verified_inputs` provenance gate enforces it. If it resolves to the parent skill manifest, the `SKILL.md` declaration already satisfies enforcement. Mirror `meta_mapping_path`'s dual declaration rather than leaving an edge that parses but does not bind.
3. **Typed handoff key (×3).** In each blueprint's development handoff, add `schema_recommendations_path:` pointing at `.../deliverables/testing/seo-planning/[project]/schema-recommendations.md`, beside the existing `meta_mapping_path` key (local `:1088`, national `:1150`, e-commerce `:1116`). Reconcile the redundant prose bullet and confirm the existing "schema-recommendations.md accessible" validation criterion is now backed by a real key.
4. **Scoped fallback annotation.** Add a banner to `libraries/seo-structured-data.md` scoping the fallback to its JSON-LD / structured-data generation only; meta/OG/sitemap/robots guidance stays primary; remove no generator content.
5. **Record contract + forward pointers (plan text only).** Declared-binding-but-missing → HALT (emitted by `03s`); no-binding → library fallback. Hand `03s` the corrected consumer surface (Phase 12 SEO, `whole-skill-default.md:1281-1290`). Declare `schema_recommendations_path` the canonical consumer-input token for `02p`.
6. **Verify.** `bun run hooks:verify`; confirm the new typed key parses under `validate-handoff-schema.ts` and is provenance-enforced on the effective manifest; confirm `meta_mapping_path` input and edges are byte-unchanged; confirm no producer subroutine file changed.

## Detailed Checklist

### A. dev-build-astro input contract
- [ ] Add `schema_recommendations_path` (type `path`, optional) to base `inputs.optional` in `dev-build-astro/SKILL.md`, immediately after `meta_mapping_path` (`:49-51`); description points at the Phase-2c/2b `schema-recommendations.md` deliverable.
- [ ] Determine the effective manifest of the live blueprint→`dev-build-astro` development handoff via `validate-handoff-schema.ts` (subroutine-first resolution, `:1062-1077`).
- [ ] If that handoff resolves to a subroutine manifest, also add `schema_recommendations_path` (type `path`, optional) to `phases/whole-skill-default.md` `inputs.optional` (`:9-45`) so the `verified_inputs` provenance gate enforces it (`:689-713`). If it resolves to the parent manifest, record that `SKILL.md` alone enforces it.
- [ ] Do **not** add the key to any `variants` block (`:68-110`); do **not** edit the Startup Contract (`:192-196`); do **not** annotate phase 5.1a (`:173`).

### B. Blueprint handoff edges (×3, per-file)
- [ ] `local-business-website.md` — add typed `schema_recommendations_path:` key beside `:1088`; reconcile prose `:1094` and validation `:1103`. (Phase 4e→5a/5b, producer Phase 2c.)
- [ ] `national-brand-website.md` — add the key beside `:1150`; reconcile prose `:1157` and validation `:1166`. (Phase 4e→5a/5b, producer Phase 2c.)
- [ ] `ecommerce-website.md` — add the key beside `:1116`; reconcile prose `:1121`/`:1138`. (Phase 4h→5, producer **Phase 2b**.)
- [ ] Confirm the key value/path template is identical across all three.

### C. Scoped fallback demotion
- [ ] Add a banner to `libraries/seo-structured-data.md` scoping fallback-only to the JSON-LD / structured-data generation; preserve meta/OG/sitemap/robots as primary guidance; remove no generator content.
- [ ] Record the fallback contract in the plan: declared-binding-but-missing → HALT (emitted by `03s`); no-binding → library fallback.

### D. Series coordination (plan text, no code)
- [ ] Hand `03s` the corrected consumer surface: Phase 12 SEO (`whole-skill-default.md:1281-1290`), not phase 5.1a.
- [ ] Declare `schema_recommendations_path` the canonical consumer-input token for `02p`'s producer→consumer binding declaration to reference verbatim.

### E. Verification & regression
- [ ] `bun run hooks:verify` passes; the new typed key parses under `validate-handoff-schema.ts` and is provenance-enforced on the effective manifest the real handoff uses.
- [ ] `meta_mapping_path` input (`SKILL.md:49-51`, `content-extraction.md:23-25`) and its three blueprint edges are byte-unchanged.
- [ ] No `test-audit-technical-seo` producer subroutine file modified.
- [ ] Record any verifier failure as an implementation blocker rather than broadening this leaf to work around it.

## Acceptance Criteria

Build skill declares the schema-recommendations input on an enforced manifest; a blueprint handoff carries it in all three blueprints; JSON-LD-scoped absence-only fallback is documented and enforced.

Individually checkable:
- [ ] `dev-build-astro/SKILL.md` lists `schema_recommendations_path` as a typed optional input.
- [ ] The key is also declared on whichever effective manifest the live development handoff resolves to, so it is provenance-enforced (not merely parsed).
- [ ] All three website blueprints carry `schema_recommendations_path:` as a typed key in their development handoff.
- [ ] `seo-structured-data.md` is annotated fallback-only for its JSON-LD / structured-data generation, with meta/OG/sitemap/robots left primary.
- [ ] The fallback contract (declared-but-missing → HALT; no-binding → library) is documented.
- [ ] The `meta_mapping_path` input and edge are unchanged.

## Constraints And Exclusions

Do not rewrite producer scope subroutines; do not regress the existing `meta_mapping_path` edge; do not add new validator code or an input-name registry. Inherited operator-locked decisions: framework-only (no real website rebuild); fallback HALT fires only when the binding is declared but the artifact is missing (Choice B); the renderer leaf `03s` owns the actual HALT emission and the consuming-phase rendering.

## Done Means

`dev-build-astro` is wired to *receive and enforce* the schema spec across all three website blueprints — declared on the manifest the live handoff resolves to, mirroring how `meta_mapping_path` is declared in both the parent skill and its consuming subroutine — and the flat internal library's JSON-LD generation is explicitly demoted to a fallback used only when no schema spec is bound.

## Grounding Anchors

- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md
- .claude/skills/dev-build-astro/subroutines/phases/content-extraction.md
- .claude/skills/dev-build-astro/state-machine.json
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md
- .claude/workspaces/website/blueprints/ecommerce-website.md
- .claude/workflow/orchestrator/input-manifest.md
- .claude/workflow/orchestrator/parallel.md
- .claude/skills/test-audit-technical-seo/SKILL.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- `dev-build-astro/SKILL.md` declares `meta_mapping_path` but no schema input — confirmed (diverged from the seed's "feeds development" promise on the schema side).
- `local-business-website.md:1088` carries `meta_mapping_path` as a typed key while `:1094` lists schema recommendations as prose only, and `:1103` asserts "schema-recommendations.md accessible" with no key backing it — confirmed divergence; this leaf closes it.
- `test-audit-technical-seo/SKILL.md:6` claims "Planning artifacts feed directly to development skills." Honored for `meta-mapping`, unbacked for `schema-recommendations` — confirmed; the systemic detection of this class is leaf `02p`.
- The seed's Decision trigger and original checklist treated `dev-build-astro` phase 5.1a "Schema definition" as the JSON-LD consumer, but 5.1a defines Astro **Content Collection** schemas (`state-machine.json:19`, `phases/whole-skill-default.md:82`); the real `schema-recommendations` consumer is **Phase 12: SEO** (`phases/whole-skill-default.md:1281-1290`, which references `libraries/seo-structured-data.md`) — confirmed divergence. Corrected pointer is handed to leaf `03s`; this leaf annotates no consuming phase and the `SKILL.md:173` mention is only a `parallel_notes` line, not a phase body.
- Declaring `schema_recommendations_path` only in `dev-build-astro/SKILL.md` `inputs.optional` mirrors `meta_mapping_path` structurally but not its *enforcement*: `validate-handoff-schema.ts` resolves the selected subroutine's manifest before the parent skill manifest (`:1062-1077`) and enforces `verified_inputs` provenance for optional path inputs only when the key is in that effective manifest (`:689-713`; optional paths are not file-existence-checked — that runs for required inputs only, `:455,:489`). Re-confirmed against the live validator this synthesis pass. `meta_mapping_path` is declared in its consuming subroutine's own manifest (`content-extraction.md:23-25`), not just `SKILL.md`. So an enforced mirror also declares the key in the consuming subroutine's frontmatter manifest — and per the Phase-12 correction that consumer is `phases/whole-skill-default.md` (declares neither key today, `:9-45`), not `phases/content-extraction`. The exact effective manifest is settled by running the validator against the live development handoff (Decision step 2).

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level (deliverable boundary = framework-only; fallback = Choice B; gate retained with machine-readable binding; three scope leaves collapsed into one).
- Planning synthesis: merged both independent positions plus both rebuttal addendums and Codex's round-2 into this brief. Both sides fully converged — dropped the phase-5.1a note (Content Collection schemas, not JSON-LD; `03s`'s territory) and the named Startup-Contract edit (the reference edge has neither), scoped the fallback banner to JSON-LD only, and adopted the deeper-debate refinement that the enforced mirror declares `schema_recommendations_path` on the consuming-subroutine manifest as well as the parent, settled by verifying the live handoff's effective manifest. Re-confirmed the validator surfaces (`validate-handoff-schema.ts:1062-1077,455,489,689-713`) and the two subroutine manifests (`whole-skill-default.md:9-45`, `content-extraction.md:23-25`) against live code. No operator-facing fork remains.
