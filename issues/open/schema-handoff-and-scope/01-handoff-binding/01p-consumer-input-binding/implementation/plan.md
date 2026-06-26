# Implementation Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `01-handoff-binding`
Issue root: `issues/open/schema-handoff-and-scope/01-handoff-binding/01p-consumer-input-binding/`

## Inherited Intent Snapshot

Give the JSON-LD-emitting build skill a *declared, enforced* input for the schema-recommendations artifact and a blueprint handoff that carries it, faithfully mirroring the live `meta_mapping_path` edge.

- **Requested change:** Add a typed optional `schema_recommendations_path` input to `dev-build-astro`, add a typed handoff key carrying it in each of the three website blueprints, and demote the internal `seo-structured-data.md` library's JSON-LD generation to an explicit fallback. Promote today's prose-only edge into a real machine-readable, provenance-enforced edge.
- **Execution outcome sought:** The builder actually *receives and provenance-binds* the producer's schema spec across all three blueprints. The spec stops being silently dropped between planning and development.
- **Why this implementation matters now:** `meta_mapping_path` is a typed, enforced handoff key today while "Schema recommendations from Phase 2c/2b" is prose-only with no consumer input key — a "promise that does not bind." This leaf closes that gap and is the dependency barrier for the renderer leaf `03s`.
- **Constraints and exclusions:** Framework-only — no real client website is rebuilt (operator-locked). Do not rewrite producer scope subroutines. Do not regress the working `meta_mapping_path` edge. No validator code, no input-name registry, no HALT emission, no `@graph` rendering (all `03s` / out of scope).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Implementation synthesis is complete; awaiting operator approval to execute.

## Implementation Scope

`dev-build-astro` parent input contract + the three orchestrator blueprint handoff edges + a JSON-LD-scoped fallback demotion of the internal `seo-structured-data` library. The enforced manifest target is settled by this synthesis against live surfaces: it is the **parent `dev-build-astro/SKILL.md`**, because the blueprint development phases dispatch with `scope:` only (no `subroutines:`), so the handoff carries empty `subroutines` and the validator/resolver fall through to the parent skill manifest.

Named-surface inventory:

- `.claude/skills/dev-build-astro/SKILL.md` — add `schema_recommendations_path` (type `path`, optional) to **base `inputs.optional`**, immediately after `meta_mapping_path` (`:49-51`). This is the effective + enforcing manifest for the blueprint edge. Do **not** add it to any `variants` block (`:68-110`). Do **not** edit the Startup Contract (`:192-196`). Do **not** annotate phase 5.1a (`:173`) — that is Content Collection schema definition, not JSON-LD.
- `.claude/workspaces/website/blueprints/local-business-website.md` — add the typed `schema_recommendations_path:` key to the Phase 4e→5a/5b development handoff (beside `meta_mapping_path` at `:1088`); reconcile prose `:1094` and validation `:1103`. (Producer Phase 2c.)
- `.claude/workspaces/website/blueprints/national-brand-website.md` — add the key beside `meta_mapping_path` (`:1150`, inherited anchor — re-confirm at edit time); reconcile prose `:1157` and validation `:1166`. (Producer Phase 2c.)
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — add the key beside `meta_mapping_path` (`:1116`, inherited anchor — re-confirm at edit time) in its **Phase 4h→5** development handoff; reconcile prose `:1121`/`:1138`. Producer label is **Phase 2b** here, not 2c.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` — add a fallback-only banner scoped to JSON-LD / structured-data generation only (`default_load: true` at `SKILL.md:140-142`); remove no generator content.

## Non-Goals

- **No subroutine-manifest edit.** Do **not** declare the key in `phases/content-extraction.md` and do **not** declare it in `phases/whole-skill-default.md`. Neither binds the live blueprint edge (the handoff resolves to the parent manifest), and `content-extraction` does not consume the schema spec, so declaring it there would assert a consumption that does not exist. Both candidates are dropped — see Decision.
- No renderer logic — reading the spec and emitting the resolved `@graph` is leaf `03s-graph-id-renderer`.
- No consuming-phase prose edits (Phase 12 SEO body), no phase 5.1a annotation, no named Startup-Contract line.
- No per-scope entity coverage work (leaf `04s-multi-scope-conformance`).
- No producer scope-subroutine rewrite — the producer is the source of truth.
- No new validation gate (the unconsumed-deliverable gate is leaf `02p`); no validator code or input-name registry in `validate-handoff-schema.ts`.
- No regression of the `meta_mapping_path` edge. No real client website rebuild.

## Deliverables

- `schema_recommendations_path` typed optional input declared in `dev-build-astro/SKILL.md` base `inputs.optional` — the manifest the live blueprint handoff resolves to, so the edge is provenance-enforced (not merely parsed) when the key is present in the handoff.
- Typed `schema_recommendations_path:` handoff key in all three website blueprints' development handoff, with prose/validation lines reconciled.
- JSON-LD-scoped fallback-only annotation on `seo-structured-data.md`.
- Documented fallback contract: declared-binding-but-missing → HALT for operator decision (enforced by leaf `03s`); no-binding → library fallback.
- Forward pointers recorded for the series (plan text only): corrected consumer surface and corrected dispatch finding for `03s`; `schema_recommendations_path` declared the canonical consumer-input token for `02p` to reference verbatim.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The synthesized scope is *one* manifest edit (parent `SKILL.md`), three one-line blueprint keys, and one banner — strictly smaller than both independent positions, which each proposed two manifest edits.

## Risks

- **Wrong-manifest risk (resolved by this synthesis).** Declaring the key only on a subroutine manifest (`content-extraction.md` or `whole-skill-default.md`) would leave the blueprint edge parsed-but-unenforced, because the blueprint development phases carry `scope:` only and the handoff resolves to the parent manifest (`validate-handoff-schema.ts:1065-1077`; resolver CLI confirmed `source: skill_manifest`). Mitigation: declare on the parent `SKILL.md` base `inputs.optional`, where `meta_mapping_path` already lives and is enforced on the blueprint path.
- **Provenance fires only when the key is present.** The `verified_inputs` gate enforces an optional path input only when the handoff carries it (`validate-handoff-schema.ts` provenance gate, optional path branch). The three blueprint key additions are what make the key present; without them the parent declaration is inert. Mitigation: land the manifest edit and all three blueprint keys together.
- **No file-existence enforcement from the validator.** Optional path inputs are not existence-checked — that runs for required inputs only (`validate-handoff-schema.ts:455`, `:489`). So declared-but-missing → HALT is **not** auto-enforced by the validator; that behavior is implemented by `03s`. Do not expect the validator to halt on a missing artifact.
- **Entry-vs-consumption asymmetry.** `schema_recommendations_path` *enters* on the blueprint development handoff (enforced at the parent manifest) but is *consumed* downstream at JSON-LD render — page-assembly (5c) / SEO — which is `03s`'s territory; `page-assembly.md` declares neither key today. If `03s` forwards the spec on a separate 5b→5c handoff, `page-assembly.md` may need its own declaration for enforcement at that hop. Forward-pointer for `03s`; out of scope here.
- **Over-demotion of the SEO library.** `seo-structured-data.md` covers meta tags, OpenGraph, JSON-LD, sitemaps, robots.txt; only the JSON-LD / structured-data generation becomes fallback-scoped. Mitigation: scope the banner narrowly; remove no examples.
- **Regression risk.** `meta_mapping_path` must stay byte-identical on the parent manifest and across all three blueprint edges. Verify with `git --no-pager diff` scoped to those anchors.
- **Inherited anchor drift.** National/e-commerce blueprint line anchors (`:1150`, `:1116` and their prose/validation lines) come from the planning brief, not re-read this pass; re-confirm at edit time before inserting.

## Ordered Execution Structure

1. **Parent manifest (the enforced surface).** Add `schema_recommendations_path` (type `path`, optional) to base `inputs.optional` in `dev-build-astro/SKILL.md`, immediately after `meta_mapping_path` (`:49-51`), described as the Phase-2c/2b `schema-recommendations.md` deliverable and the authoritative structured-data recommendation when supplied. Not in any `variants` block; no Startup-Contract edit; no phase 5.1a annotation.
2. **No subroutine-manifest edit.** Confirm and record that `content-extraction.md` and `whole-skill-default.md` are intentionally untouched (Decision rationale below). `meta_mapping_path` in `content-extraction.md:23` stays byte-unchanged as the regression comparison.
3. **Typed handoff key (×3).** In each blueprint's development handoff, add `schema_recommendations_path:` pointing at `.../deliverables/testing/seo-planning/[project]/schema-recommendations.md`, beside the existing `meta_mapping_path` key (local `:1088`, national `:1150`, e-commerce `:1116`). Reconcile the redundant prose bullet and confirm the existing "schema-recommendations.md accessible" validation criterion is now backed by a real key. Per-file precision: local/national Phase 4e→5a/5b, producer Phase 2c; e-commerce Phase 4h→5, producer **Phase 2b**. Confirm the path template is identical across all three.
4. **Scoped fallback annotation.** Add a banner to `libraries/seo-structured-data.md` scoping the fallback to its JSON-LD / structured-data generation only; meta/OG/sitemap/robots guidance stays primary; remove no generator content.
5. **Record contract + forward pointers (plan text only).** Declared-binding-but-missing → HALT (emitted by `03s`); no-binding → library fallback. Hand `03s` the corrected consumer surface (Phase 12 SEO body, `whole-skill-default.md:1281-1290`) **and** the corrected dispatch finding: on the blueprint path development is scope-delegated (`scope: data-extraction/component-build/page-assembly`, no `subroutines:`), and the JSON-LD render consumer is the downstream page-assembly (5c) / SEO step, not `whole-skill-default`'s monolithic Phase 12; `page-assembly.md` may need its own declaration if `03s` forwards the spec to 5c. Declare `schema_recommendations_path` the canonical consumer-input token for `02p`.
6. **Verify.** Run `bun run hooks:verify`. Draft the live blueprint development handoff (`bun .claude/hooks/infrastructure/handoff-resolver.ts draft dev-build-astro --mode blueprint --blueprint local-business-website`) and confirm it carries empty `subroutines` and resolves every field with `source: skill_manifest` (parent manifest), and that the new key is provenance-enforced via `validate-handoff-schema.ts` once present in the handoff. Confirm `meta_mapping_path` (`SKILL.md:49-51`, `content-extraction.md:23`) and its three blueprint edges are byte-unchanged, and that no producer subroutine file changed.

## Judge Synthesis

Both consultant files contain substantive independent positions plus substantive owned rebuttal addendums; synthesis is authorized. Judged on host-codebase fit and all six implementation review lenses, with authorship set aside:

- **Both converged** on: optional `schema_recommendations_path`, never a `variants` requirement; a typed handoff key in all three blueprints; per-file precision (e-commerce Phase 2b / "4h→5", local/national Phase 2c / "4e→5a/5b"); demote only the JSON-LD portion of `seo-structured-data.md`; `meta_mapping_path` byte-unchanged; no renderer/gate/`@graph`/producer work; `schema_recommendations_path` is the canonical token `02p` references.
- **Both rebuttals converged** that `whole-skill-default.md` is the wrong target — it is the omitted-target / no-sibling-dispatch path the blueprint never runs. Claude refuted it in its independent position; Codex conceded it in its rebuttal. So `whole-skill-default.md` is dropped.
- **The one live fork** — *which manifest enforces the blueprint development edge* — is settled deterministically against the live surfaces, not by authorship:
  - Claude's rebuttal: `content-extraction.md`, reasoning that the phase-table label `data-extraction` selects `phases/content-extraction`.
  - Codex's rebuttal: the parent `SKILL.md`, because the blueprint development phases carry `scope:` only (no `subroutines:`), so `handoff.subroutines` is empty and the validator falls through to the parent manifest.
  - **Evidence settles it for Codex's rebuttal.** The blueprint frontmatter shows the three `dev-build-astro` development phases with `scope: data-extraction / component-build / page-assembly` and **no `subroutines:`** (`local-business-website.md:113-134`), unlike the `test-verify` phases that *do* list `subroutines:` (`:127`, `:139`). `getCanonicalSubroutines` reads `handoff.subroutines` only, never `scope` (`subroutine-registry.ts:24-50`); empty → `entries: []`. The validator then loads `getSkillInputs(skill)` = the parent manifest (`validate-handoff-schema.ts:1065-1077`). A live `handoff-resolver.ts draft` against `local-business-website` confirmed it: every field resolved with `source: skill_manifest`, surfacing precisely the `when: blueprint: [...]` parent-variant required inputs (`SKILL.md:96-110`). `meta_mapping_path` is enforced on the blueprint path *because it sits in the parent base `inputs.optional`* (`SKILL.md:49-51`), not because of `content-extraction.md`. Claude's "proof by elimination" silently assumed the handoff resolves to a subroutine manifest at all; it does not.
- **Net merged decision (simpler than either independent position):** declare on the parent `SKILL.md` base `inputs.optional` *only*. This is a faithful enforced mirror of how `meta_mapping_path` binds the blueprint edge. The reference edge's *additional* presence in `content-extraction.md` reflects that `content-extraction` independently *consumes* `meta_mapping_path` — a different concern from blueprint-edge enforcement, and one that does not apply to `schema_recommendations_path` (consumed downstream at render). So no subroutine-manifest edit is warranted: `content-extraction.md` would not bind the blueprint edge and would falsely imply consumption; `whole-skill-default.md` is the wrong path entirely.

No residual fork requires an operator decision; the manifest target is settled by deterministic live verification, not preference.

## Decision

Land the smallest faithful, enforced mirror of the `meta_mapping_path` blueprint edge plus a JSON-LD-scoped fallback annotation, and pass two corrected pointers downstream.

1. **Consumer input — parent manifest only.** Add `schema_recommendations_path` (type `path`, optional) to base `inputs.optional` in `dev-build-astro/SKILL.md` (`:49-51`). This is the effective manifest the live blueprint development handoff resolves to, so it provenance-enforces the edge when the key is present. Not in any `variants` block; no Startup-Contract edit; no phase 5.1a annotation.
2. **No subroutine-manifest declaration.** Do not edit `content-extraction.md` or `whole-skill-default.md`. Rationale: the blueprint dev phases dispatch by `scope`, not `subroutines`, so the handoff resolves to the parent manifest; a subroutine declaration would not bind the blueprint edge, and a `content-extraction.md` entry would assert a consumption that does not occur there.
3. **Typed handoff key (×3).** Add `schema_recommendations_path:` beside `meta_mapping_path` in each blueprint development handoff (local `:1088`, national `:1150`, e-commerce `:1116`); reconcile prose and confirm the "schema-recommendations.md accessible" validation criterion is now key-backed. Per-file precision per Ordered Execution Structure step 3.
4. **Scoped fallback annotation.** Banner on `libraries/seo-structured-data.md` scoping the fallback to its JSON-LD / structured-data generation only; meta/OG/sitemap/robots stay primary; remove no generator content.
5. **Record contract + forward pointers (plan text only).** Per Ordered Execution Structure step 5.
6. **Verify.** Per Ordered Execution Structure step 6.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-26
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: I-ready (control-root state confirmed)
- Merge readiness: not yet merge-ready (implementation QA pass; independent check phase remains separate)
- Summary: Implementation QA found no contract blockers. Source edits are scoped to the parent manifest, three blueprint handoff edges, the JSON-LD fallback banner, and the required legacy snapshot update.

#### Fix Checklist
- [x] No required fixes found in Codex QA pass.

## Regression Checklist

- [x] `meta_mapping_path` declaration in `SKILL.md:49-51` is byte-unchanged.
- [x] `meta_mapping_path` declaration in `content-extraction.md:23` is byte-unchanged.
- [x] The three `meta_mapping_path` blueprint handoff edges (local `:1088`, national `:1150`, e-commerce `:1116`) are byte-unchanged.
- [x] No `variants` block in `SKILL.md` (`:68-110`) was modified.
- [x] The Startup Contract (`SKILL.md:192-196`) and the `5.1a` `parallel_notes` line (`:173`) are unchanged.
- [x] No `phases/content-extraction.md` or `phases/whole-skill-default.md` frontmatter was modified.
- [x] No `test-audit-technical-seo` producer subroutine file modified.
- [x] No generator content removed from `seo-structured-data.md`; meta/OG/sitemap/robots guidance remains primary.
- [x] `bun run hooks:verify` passes.
- [x] Live `handoff-resolver.ts draft ... --blueprint local-business-website` still resolves to the parent manifest (`source: skill_manifest`, empty `subroutines`); the new key is provenance-enforced via `validate-handoff-schema.ts` when present in the handoff.

## Rollout Notes

- Pure framework markdown/frontmatter edits; no runtime code path changes, no migration residue. No staged rollout required.
- The fallback HALT behavior is enforced by leaf `03s`, not by this leaf or the validator; this leaf only establishes the input + edge + fallback-demotion contract.
- Record any verifier failure as an implementation blocker rather than broadening this leaf to work around it.

## Done Means

`dev-build-astro` is wired to *receive and provenance-enforce* the schema spec across all three website blueprints — declared on the parent `SKILL.md` manifest the live blueprint handoff actually resolves to, mirroring how `meta_mapping_path` binds the same edge — and the flat internal library's JSON-LD generation is explicitly demoted to a fallback used only when no schema spec is bound.

## Grounding Anchors

- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/subroutines/phases/content-extraction.md
- .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md
- .claude/skills/dev-build-astro/subroutines/phases/component-build.md
- .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/dev-build-astro/state-machine.json
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/hooks/infrastructure/handoff-resolver.ts
- .claude/hooks/infrastructure/subroutine-registry.ts
- .claude/hooks/infrastructure/phase-actor.ts
- .claude/workflow/skill-shape-contract.md
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md
- .claude/workspaces/website/blueprints/ecommerce-website.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- The planning brief's Decision step 2 deferred the enforced-manifest target to a live determination, naming `phases/whole-skill-default.md` as the subroutine candidate and treating the parent-manifest fall-through as the alternative. The live determination this synthesis ran resolves it to the **parent `SKILL.md`**, not any subroutine manifest — confirmed divergence from the brief's candidate. Cause: the blueprint development phases dispatch with `scope:` only (`local-business-website.md:113-134`), so `handoff.subroutines` is empty (`subroutine-registry.ts:24-50`) and the validator/resolver fall through to `getSkillInputs` (`validate-handoff-schema.ts:1065-1077`; resolver CLI `source: skill_manifest`).
- Claude's implementation rebuttal asserted the blueprint handoff's effective manifest is `content-extraction.md` because the `data-extraction` phase-table label selects `phases/content-extraction`. Refuted: the label is a `scope` value, and `scope` is not a subroutine selection — `getCanonicalSubroutines` reads `handoff.subroutines` only (`subroutine-registry.ts:24-50`). The `when: subroutines: ["phases/content-extraction"]` variant (`SKILL.md:75-80`) fires only on an explicit subroutine dispatch, which the scope-delegated blueprint phases never emit — confirmed divergence.
- Codex's implementation rebuttal asserted the parent `SKILL.md` is the required enforcement surface for the blueprint first-spawn handoff because the phases carry no `subroutines:`. Confirmed against `skill-shape-contract.md` ("Blueprint first spawn from a phase without `subroutines:` → omitted/empty → delegated local planning"), the blueprint frontmatter, `phase-actor.ts:131-152`, and the live resolver run.
- `meta_mapping_path` sits in `SKILL.md` base `inputs.optional` (`:49-51`), before the `variants:` block — confirmed; this is why it is enforced on the blueprint path via the parent manifest, and why the parent-manifest declaration of `schema_recommendations_path` is the faithful enforced mirror.
- On the blueprint path the JSON-LD consumer render is the downstream page-assembly (5c) / SEO step, not `whole-skill-default`'s monolithic Phase 12 (which is the omitted-target path) — `whole-skill-default.md:5-8`. The consumer-prose location is a `03s` concern; corrected forward pointer recorded.
- `test-audit-technical-seo/SKILL.md:6` claims "Planning artifacts feed directly to development skills." Honored for `meta-mapping`, unbacked for `schema-recommendations` — confirmed; systemic detection of this class is leaf `02p`.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import.
- 2026-06-26 Codex QA review (Codex, GPT-5): no source blockers found. Verified changed-file scope, forbidden-surface exclusions, parent-manifest resolver behavior, optional path provenance for `schema_recommendations_path`, `git --no-pager diff --check`, `bun .claude/hooks/tests/test-library-injection.ts`, and `bun run hooks:verify`; checked the regression checklist accordingly.
- Implementation synthesis: rewrote this scaffold into the execution brief from the approved `planning/plan.md`, both substantive independent positions, and both owned rebuttal addendums. Settled the one live fork (which manifest enforces the blueprint development edge) deterministically against live surfaces: the effective manifest is the **parent `dev-build-astro/SKILL.md`** (blueprint dev phases dispatch by `scope:` with no `subroutines:`; `getCanonicalSubroutines` reads `handoff.subroutines` only; validator/resolver fall through to `getSkillInputs`; live `handoff-resolver.ts draft` returned `source: skill_manifest`). Adopted Codex's rebuttal conclusion; corrected Claude's `content-extraction.md` claim (scope ≠ subroutines); dropped `whole-skill-default.md` (both rebuttals agree). Net scope is smaller than either independent position: one parent-manifest edit, three blueprint keys, one fallback banner, no subroutine-manifest edit. Corrected forward pointers handed to `03s`. No operator-facing fork remains.
