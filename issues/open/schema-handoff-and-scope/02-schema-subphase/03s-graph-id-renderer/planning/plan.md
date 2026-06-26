# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `02-schema-subphase`
Issue root: `issues/open/schema-handoff-and-scope/02-schema-subphase/03s-graph-id-renderer/`

## User Intent Snapshot

Make the build's JSON-LD step ingest the producer's `schema-recommendations` spec and emit self-contained `@graph`/`@id` JSON-LD, scope-agnostic and data-driven from the spec, instead of regenerating generic schema from the internal library.

- **Requested change:** Rework the `dev-build-astro` JSON-LD / structured-data step so it reads `schema_recommendations_path` and renders the producer's `@graph` faithfully — resolving template tokens to real values — rather than generating flat, library-flavored objects. **Surface correction (load-bearing):** the consuming surface is **Phase 12: SEO** (`subroutines/phases/whole-skill-default.md:1281-1290`), *not* phase 5.1a. Phase 5.1a "Schema definition" defines Astro **Content Collection** schemas for template-type pages (`whole-skill-default.md:82`) and is unrelated to JSON-LD; `01p` caught this and handed the corrected pointer forward.
- **Outcome sought:** Built pages emit the exact connected `@graph`/`@id` JSON-LD the recommendation specifies — one block per page with resolving cross-references — with no placeholder tokens.
- **Why this matters now:** Phase 12: SEO currently lists "JSON-LD structured data" with a single `**Reference:** ../../libraries/seo-structured-data.md` (`whole-skill-default.md:1286,1290`); that library's JSON-LD section emits standalone `Organization`/`Article`/`Plumber`/`FAQPage` objects, each `JSON.stringify`-ed into its own script tag — flat, no `@graph`/`@id` (`seo-structured-data.md:97-213`). The producer already emits a correct connected `@graph` spec; this leaf makes the builder render it. The dependency barrier (`01p`) has landed: the `schema_recommendations_path` input now exists on `dev-build-astro` and the library's JSON-LD is already demoted to fallback.
- **Constraints and exclusions:** Scope-agnostic renderer only — per-scope entity coverage is verified in leaf `04s-multi-scope-conformance`. No producer changes. No input-key/manifest/blueprint edits (those are `01p`, merged). Framework-only.
- **Decision trigger:** Depended on the consumer input from leaf `01p-consumer-input-binding` (now `D-merge`); this leaf is the dependency barrier for scope conformance (`04s`).

## Observed Symptom

The JSON-LD step generates schema from a generic library, producing flat, unconnected entities with no `@graph`/`@id`.

Concrete evidence:
- Phase 12: SEO's JSON-LD item points only at the library (`whole-skill-default.md:1286,1290`); it has no path to the producer's spec in its prose body.
- `libraries/seo-structured-data.md` shows the current generator: standalone `Organization`, `Article`, `Plumber`/`LocalBusiness`, and `FAQPage` objects, each `JSON.stringify`-ed into its own `<script type="application/ld+json">` — flat, no `@graph` array, no `@id` cross-references, and no e-commerce/national types (`seo-structured-data.md:97-213`). `01p` has already added a fallback-only banner scoping this JSON-LD generation to "no schema recommendations artifact bound" (`seo-structured-data.md:7`).
- The producer's `schema-recommendation.md` emits the opposite shape: a single `@graph` array per page with resolving `@id` references (Self-Contained Page Architecture) and tokenized URLs such as `[Home_URL]`, `[Service_URL]`, `[site-url]` (`schema-recommendation.md:30-48,84-289`).

## Expected Behavior

The JSON-LD step inside Phase 12: SEO reads the spec and emits one `@graph` block per page with resolving `@id` cross-references, conformant to the recommendation.

Full observable end state:
- The JSON-LD / structured-data item in Phase 12: SEO is a focused, spec-driven step whose source of truth is `schema_recommendations_path` when bound.
- For each page, the step emits a single `<script type="application/ld+json">` containing one `@graph` array taken from the recommendation, with every `@id` cross-reference resolving on-page.
- **Token resolution (operator-locked):** the step resolves producer tokens (`[Home_URL]`, `[Service_URL]`, `[site-url]`, etc.) from data the builder already holds — homepage/site URL from `astro.config.mjs` `site`, per-route URLs from route projection, business NAP from the Step 0.5 business-data discovery (`whole-skill-default.md:125-127`). "No placeholder tokens" means every token is replaced by a real value at render time.
- **Absence behavior (operator-locked, Choice B):** when the blueprint *declares* the schema binding but `schema_recommendations_path` is absent/unreadable, the step HALTs for operator decision with an exact message; it does not silently fall back to the generic library. A flow with no declared schema binding uses the `seo-structured-data.md` fallback.

Strawman HALT message (to be finalized in implementation):
```
HALT: SCHEMA_SPEC_UNCONSUMED
Phase 12 (SEO / JSON-LD) expected schema_recommendations_path but it was absent.
The active blueprint declares a schema-recommendations -> dev-build-astro binding
(planning Phase 2c/2b produces schema-recommendations.md), so falling back to the generic
seo-structured-data.md library would silently ship non-spec, scope-blind JSON-LD
(flat, no @graph/@id). Build halted for operator decision:
  - supply/repair the schema_recommendations_path handoff, or
  - explicitly authorize generic-library fallback for this run.
```

## Scope Of The Leaf

The `dev-build-astro` JSON-LD / structured-data step (Phase 12: SEO) reshaped to read `schema_recommendations_path` and render the `@graph` faithfully, plus where its render/token rules live.

Named-surface inventory:
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Phase 12: SEO, JSON-LD item (`:1281-1290`) reshaped into the spec-driven render step with the absence/HALT branch.
- Render/token-resolution rules home — **OPEN** (see Decision Framing): a new primary `libraries/*.md` doc referenced from Phase 12, vs inline in the reshaped phase body. This leaf does **not** author a new state-machine-dispatched subroutine — the SEO step is an inline phase section that references a library, not a dispatched subroutine in the subroutine table (`SKILL.md:203+`).
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` — referenced as the fallback path only; already banner-demoted by `01p` (`:7`). No generator content removed here.
- Token-resolution data sources the builder already holds: `astro.config.mjs` `site` (homepage URL), route projection (per-route URLs), Step 0.5 business-data discovery (`whole-skill-default.md:125-127`).

## Non-Goals

- No per-scope entity verification (leaf `04s`); the renderer passes through whatever `@graph` the supplied recommendation contains, scope-agnostic.
- No new input key, manifest, or blueprint edge — landed by leaf `01p` (merged).
- No producer changes; the `@graph` structure is rendered verbatim from the spec (only tokens are resolved).
- No new state-machine-dispatched subroutine and no state-machine wiring.
- No edits to phase 5.1a "Schema definition" — it is Content Collection schema, not JSON-LD (`whole-skill-default.md:82`).
- No gate work (leaf `02p`).
- Framework-only.

## Deliverables

- The Phase 12: SEO JSON-LD step reshaped to read `schema_recommendations_path` and render one resolved `@graph` per page with on-page-resolving `@id` references.
- Render/token-resolution rules (placement decided in Decision Framing) mapping producer tokens to existing build data, enforcing the homepage-URL invariant for the organization `@id`, and applying the producer's JSON-LD string-safety rules (`schema-recommendation.md:73-79`).
- The declared-but-missing HALT behavior with an exact operator-facing message, plus a branch that suppresses the library JSON-LD when a spec is bound.

## Inputs Reviewed

- Sibling `planning/plan.md` of leaf `01p-consumer-input-binding` (merged) — the inherited binding contract and the Phase-5.1a→Phase-12 surface correction.
- Parent seed `issues/open/fix-upgrade-schema.md`.
- Operator-locked decisions: token resolution from existing build data; declared-but-missing → HALT (Choice B); framework-only.
- Producer `schema-recommendation.md` (the `@graph` shape and token vocabulary to render).
- Live consuming surfaces: `whole-skill-default.md:82,1281-1290`, `SKILL.md:52-54,143-145`, `seo-structured-data.md:7,97-213`.

## Findings

- **`01p` landed the input but not on the consuming subroutine's manifest.** `schema_recommendations_path` is declared on `dev-build-astro/SKILL.md:52-54`, but it is **absent** from `whole-skill-default.md`'s `inputs.optional` manifest (`:9-45`). Consequence for this leaf: the "declared binding" signal that triggers the HALT cannot rely on the consuming subroutine's `verified_inputs` provenance gate; the renderer must derive "binding declared" from the blueprint handoff key / the input's presence, and "artifact missing" from an unreadable path. This is the key `01p` coordination point.
- **The consuming surface is inline, not a subroutine.** Phase 12: SEO is a short inline section of the monolithic `whole-skill-default.md` that references a library (`:1290`); it is not one of the state-machine-dispatched subroutines listed at `SKILL.md:203+`. Modeling the renderer as a new dispatched subroutine would add manifest + state-machine wiring the SEO step does not have — a parallel path. The host-fit shape is "reshape the inline step + reference a library doc."
- The producer's templates are tokenized (`[Home_URL]`, `[Service_URL]`, `[site-url]`) and the producer states the homepage-URL invariant for the organization `@id` (`schema-recommendation.md:48`). The renderer must honor it so the org `@id` always derives from the homepage URL, never a subpage URL.
- The producer emits compact organization entities inline on subpages so all `@id` references resolve on the same page (Google processes structured data page-by-page — `schema-recommendation.md:30-32,50-57`). The renderer must preserve this on-page resolution, not hoist references across pages.
- The token-resolution data already exists at build time: homepage/site URL from `astro.config.mjs` `site`, per-route URLs from route projection, business NAP from Step 0.5 business-data discovery (`whole-skill-default.md:125-127`). No new data source is needed.
- The producer ships JSON-LD string-safety rules (JSON-encode substituted values, escape `</script>`, validate with `JSON.parse`) the renderer must apply at emit time (`schema-recommendation.md:73-79`).

## Decision Framing

- **Settled (operator-locked):** Render the `@graph` data-driven from the spec; resolve tokens from existing build data; declared-but-missing → HALT with an exact message.
- **Settled (inherited from `01p`, re-confirmed live):** The consuming surface is Phase 12: SEO (`whole-skill-default.md:1281-1290`), not phase 5.1a.
- **Open — consuming-surface shape:** Reshape the inline Phase 12 JSON-LD step in place vs. extract a focused step. Both consultants should weigh host fit. (This leaf rules out a new state-machine-dispatched subroutine as a parallel path; the open question is in-place reshape vs. a thin extracted step section.)
- **Open — render-rules home:** A new primary `libraries/schema-graph-rendering.md` referenced from Phase 12 (mirrors the existing "phase section → library reference" pattern and keeps the fallback/primary split clean now that `01p` demoted `seo-structured-data.md`'s JSON-LD to fallback) vs. inline render rules in the reshaped phase body.
- **Open — HALT signal source & final code/string:** How "binding declared" is detected given `01p` left the key off `whole-skill-default.md`'s manifest — blueprint handoff key presence vs. input presence. Resolve in implementation against `01p`'s landed edges.

## Detailed Checklist

### A. Surface correction & guardrails
- [ ] Treat Phase 12: SEO (`whole-skill-default.md:1281-1290`) as the consuming surface; make **no** edits to phase 5.1a (`:82`) or to the `5.1a` `parallel_notes` line (`SKILL.md:176`).
- [ ] Confirm `01p`'s landed state before editing: input on `SKILL.md:52-54`; fallback banner on `seo-structured-data.md:7`; key absent from `whole-skill-default.md:9-45` manifest.

### B. Consuming-phase reshape (Phase 12: SEO)
- [ ] Reshape the "JSON-LD structured data" item so its source of truth is `schema_recommendations_path` when bound; the library reference becomes the fallback path.
- [ ] Add the branch: spec bound → render `@graph` and SKIP the library JSON-LD; no binding → library JSON-LD only (prevents double emission / shadowing).

### C. Render rules + token resolution
- [ ] Author the render rules (placement per Decision Framing): read the recommendation, emit one `@graph` array per page into a single JSON-LD script block, taking the spec's structure verbatim per page-type template (`schema-recommendation.md:84-289`).
- [ ] Preserve on-page `@id` resolution (compact org entity inline on subpages) exactly as the spec specifies (`schema-recommendation.md:50-57`).
- [ ] Provide the token-resolution table mapping every producer token to its build-data source; enforce the homepage-URL invariant for the organization `@id` (`schema-recommendation.md:48`).
- [ ] Define absent-optional-token behavior: omit the optional entity property; never emit a residual token.
- [ ] Apply JSON-LD string safety at emit time (JSON-encode values, escape `</script>`, validate with `JSON.parse`) per `schema-recommendation.md:73-79`.
- [ ] Guarantee no placeholder tokens remain in emitted output.

### D. Absence/fallback behavior
- [ ] Implement the declared-but-missing HALT with the exact operator-facing message (final code TBD; signal source coordinated with `01p`).
- [ ] Use `seo-structured-data.md` only when no schema binding is declared.

### E. Scope-agnostic passthrough
- [ ] Render whatever entity set the supplied `@graph` contains without hardcoding local-only types; per-scope coverage (national/e-commerce) is `04s`'s acceptance.

### F. Verification and regression
- [ ] Render against a sample recommendation and confirm a single resolved `@graph` per page with resolving `@id` references and zero tokens.
- [ ] Confirm the library JSON-LD is not emitted when a spec is supplied (no double JSON-LD block).
- [ ] Confirm `meta_mapping_path` and all `01p`-landed edits are byte-unchanged; no producer subroutine file touched.
- [ ] `bun run hooks:verify` and the `dev-build-astro` architecture/skill-shape scans pass.

## Acceptance Criteria

Rendered pages emit a single `@graph` with `@id` cross-references that match the supplied recommendation; no placeholder tokens.

Individually checkable:
- [ ] The JSON-LD step in Phase 12: SEO reads `schema_recommendations_path` and renders the `@graph` when bound; phase 5.1a is untouched.
- [ ] A sample render emits one `@graph` per page with on-page-resolving `@id` references matching the recommendation.
- [ ] All producer tokens are resolved to real values; no placeholders remain; JSON-LD string safety is applied.
- [ ] Declared-but-missing input HALTs with the exact operator-facing message; no-binding flows use the library fallback; a bound spec suppresses the library JSON-LD.

## Constraints And Exclusions

Scope-agnostic renderer only; per-scope entity coverage is verified in `04s-multi-scope-conformance`. No producer changes. No input/manifest/blueprint edits (`01p`, merged). No new state-machine-dispatched subroutine. Inherited operator-locked decisions: token resolution from existing build data; declared-but-missing → HALT (Choice B); framework-only.

## Done Means

`dev-build-astro`'s Phase 12 SEO step builds pages by rendering the producer's `@graph` spec faithfully with resolved tokens, suppresses the flat library JSON-LD when a spec is bound, and only falls back to the generic library when no schema spec is bound.

## Grounding Anchors

- .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md
- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/skills/dev-build-astro/state-machine.json
- issues/open/schema-handoff-and-scope/01-handoff-binding/01p-consumer-input-binding/planning/plan.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Wrong consuming surface in the seed/original brief (confirmed, corrected).** The seed and the materialized brief treated `dev-build-astro` phase 5.1a "Schema definition" as the JSON-LD consumer. Live surfaces diverge: 5.1a defines Astro Content Collection schemas (`whole-skill-default.md:82`); the JSON-LD consumer of `schema-recommendations` is Phase 12: SEO (`whole-skill-default.md:1281-1290`, references `libraries/seo-structured-data.md`). `01p` caught this and handed the pointer forward; this leaf adopts it and edits no 5.1a surface.
- **Brief assumed a new dispatched subroutine; the host has none for SEO (confirmed).** The materialized scope said to author a subroutine under `subroutines/` following the `content-extraction`/`image-prop-wiring` pattern. Those are state-machine-dispatched subroutines (`SKILL.md:203+`); the SEO step is an inline section of `whole-skill-default.md` that references a library (`:1290`). Resolved: reshape the inline step + reference a library doc; do not introduce a dispatched subroutine.
- **`01p` declared the input on the parent manifest only (confirmed).** `schema_recommendations_path` is on `dev-build-astro/SKILL.md:52-54` but not on `whole-skill-default.md:9-45`. The HALT's "binding declared" signal therefore cannot key off the consuming subroutine's provenance gate; it must derive from the blueprint handoff / input presence. Recorded as an `01p` coordination open item.
- `seo-structured-data.md` presents a from-scratch flat generator as the build's schema source, contradicting the producer's `@graph`/`@id` spec — confirmed; `01p` demoted it to fallback (`:7`) and this leaf inverts the live source of truth to the spec.
- The producer emits tokenized URLs while the acceptance demands "no placeholder tokens" — resolved by the operator-locked decision to resolve tokens from existing build data at render time, with absent optional tokens omitting their property rather than leaving a residual token.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level (token resolution from existing build data; declared-but-missing → HALT with exact message; framework-only).
- Planning grounding pass (this leaf): re-grounded the brief against live surfaces. Corrected the consuming surface from phase 5.1a to Phase 12: SEO (`whole-skill-default.md:1281-1290`), recorded `01p`'s landed state (input on `SKILL.md:52-54`, fallback banner on `seo-structured-data.md:7`, key absent from the consuming-subroutine manifest), replaced the "new subroutine" assumption with an inline-reshape + library-doc shape, and reframed surface-shape, render-rules home, and HALT-signal source as the open decision forks. Claude independent position written.
