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
- **Constraints and exclusions:** Scope-agnostic renderer only — per-scope entity coverage is verified in leaf `04s-multi-scope-conformance`. No producer changes. No input-key/manifest/blueprint edits to the *input* boundary (those are `01p`, merged). Framework-only.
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
- The JSON-LD / structured-data item in Phase 12: SEO is a focused, spec-driven step whose source of truth is the runtime artifact at `schema_recommendations_path` when bound, read at build time.
- For each page, the step emits a single `<script type="application/ld+json">` containing one `@graph` array taken from the bound recommendation, with every `@id` cross-reference resolving on-page.
- **Token resolution (operator-locked):** the step resolves producer tokens (`[Home_URL]`, `[Service_URL]`, `[site-url]`, etc.) from data the builder already holds — homepage/site URL from `astro.config.mjs` `site`, per-route URLs from route projection, business NAP from the Step 0.5 business-data discovery (`whole-skill-default.md:125-127`). "No placeholder tokens" means every token is replaced by a real value at render time.
- **Absence behavior (operator-locked, Choice B):** when the active handoff/blueprint *declares* the schema binding but `schema_recommendations_path` is absent/unreadable, the step HALTs for operator decision with an exact message; it does not silently fall back to the generic library. A flow with no declared schema binding uses the `seo-structured-data.md` fallback.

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

The `dev-build-astro` JSON-LD / structured-data step (Phase 12: SEO) reshaped to read `schema_recommendations_path` and render the `@graph` faithfully, plus a manifest-registered library doc carrying the consumption + resolution rules.

Named-surface inventory:
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Phase 12: SEO, JSON-LD item (`:1281-1290`) reshaped **in place** into the spec-driven render step with the absence/HALT branch.
- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md` — **new** primary render-contract library carrying the consumption + resolution rules, referenced from Phase 12 and **registered in the `libraries:` manifest block** the way `seo-structured-data.md` is (`SKILL.md:117-145`, fallback entry at `:143-145`). It documents the consumption *process*, not a duplicated producer template catalog (see `## Decision`). This leaf does **not** author a new state-machine-dispatched subroutine — the SEO step is an inline phase section that references a library, not a dispatched subroutine in the subroutine table (`SKILL.md:203+`).
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` — referenced as the fallback path only; already banner-demoted by `01p` (`:7`). No generator content removed here.
- Token-resolution data sources the builder already holds: `astro.config.mjs` `site` (homepage URL), route projection (per-route URLs), Step 0.5 business-data discovery (`whole-skill-default.md:125-127`).

## Non-Goals

- No per-scope entity verification (leaf `04s`); the renderer passes through whatever `@graph` the supplied recommendation contains, scope-agnostic.
- No new *input* key, input manifest entry, or blueprint edge — landed by leaf `01p` (merged). Registering the new render library in the `libraries:` manifest is consumer-surface work this leaf owns and is **not** an input-boundary edit.
- No producer changes; the `@graph` structure is rendered from the bound artifact (only tokens are resolved). The new library must not freeze a copy of the producer's template catalog as builder-owned truth.
- No new state-machine-dispatched subroutine and no state-machine wiring.
- No edits to phase 5.1a "Schema definition" — it is Content Collection schema, not JSON-LD (`whole-skill-default.md:82`).
- No gate work (leaf `02p`).
- Framework-only.

## Deliverables

- The Phase 12: SEO JSON-LD step reshaped **in place** to read the bound `schema_recommendations_path` artifact and render one resolved `@graph` per page with on-page-resolving `@id` references; the library reference becomes the fallback path.
- A new, manifest-registered `libraries/schema-graph-rendering.md` carrying the **consumption + resolution** contract: route → page-type selection against the supplied artifact, the token-resolution table mapping each producer token to existing build data, the homepage-URL invariant for the organization `@id`, on-page `@id` resolution preservation, absent-optional-token omission, single-`@graph`-per-page emission, and emit-time JSON-LD string safety (`schema-recommendation.md:73-79`). It cites the producer contract (`schema-recommendation.md:84-289`) as the shape with narrow illustrative examples, never a duplicated catalog.
- The declared-but-missing HALT behavior with an exact operator-facing message, plus a branch that suppresses the library JSON-LD when a spec is bound.

## Inputs Reviewed

- Sibling `planning/plan.md` of leaf `01p-consumer-input-binding` (merged) — the inherited binding contract and the Phase-5.1a→Phase-12 surface correction.
- Parent seed `issues/open/fix-upgrade-schema.md`.
- Operator-locked decisions: token resolution from existing build data; declared-but-missing → HALT (Choice B); framework-only.
- Producer `schema-recommendation.md` (the `@graph` shape and token vocabulary to render).
- Live consuming surfaces: `whole-skill-default.md:82,1281-1290`, `SKILL.md:52-54,117-145`, `seo-structured-data.md:7,97-213`, `state-machine.json:48-50`.
- Both consultant positions and all rebuttal rounds (`planning/claude.md`, `planning/codex.md`).

## Findings

- **`01p` landed the input but not on the consuming subroutine's manifest.** `schema_recommendations_path` is declared on `dev-build-astro/SKILL.md:52-54`, but it is **absent** from `whole-skill-default.md`'s `inputs.optional` manifest (`:9-45`). Consequence for this leaf: the "declared binding" signal that triggers the HALT cannot rely on the consuming subroutine's `verified_inputs` provenance gate; the renderer must derive "binding declared" from the blueprint handoff key (the `01p`-landed edges), and "artifact missing" from an unreadable path. This is the key `01p` coordination point. (Both consultants independently flagged this; it is the single thing implementation must verify against `01p`'s landed edges, not assume.)
- **The consuming surface is inline, not a subroutine — and SEO is an orphan DAG state with no dispatched file.** Phase 12: SEO is a short inline section of the monolithic `whole-skill-default.md` that references a library (`:1290`); it is not one of the state-machine-dispatched subroutines listed at `SKILL.md:203+`. The state machine carries a `seo` state ("Meta tags, OpenGraph, JSON-LD structured data" → `optimize`, `state-machine.json:48-50`), but the subroutine table exposes **no** `phases/seo` entry to extend (`SKILL.md:205-228`), and `whole-skill-default` "bundles orphan phases inline ... without sibling dispatch" (`SKILL.md:226`). No `phases/seo.md` can be dispatched. The inline Phase 12 reshape is therefore the **single complete** render surface — no parallel `seo` dispatch path can drift. Modeling the renderer as a new dispatched subroutine would add manifest + state-machine wiring against a ~4-line surface — a parallel path the host does not use for SEO.
- The producer's templates are tokenized (`[Home_URL]`, `[Service_URL]`, `[site-url]`) and the producer states the homepage-URL invariant for the organization `@id` (`schema-recommendation.md:48`). The renderer must honor it so the org `@id` always derives from the homepage URL, never a subpage URL.
- The producer emits compact organization entities inline on subpages so all `@id` references resolve on the same page (Google processes structured data page-by-page — `schema-recommendation.md:30-32,50-57`). The renderer must preserve this on-page resolution, not hoist references across pages.
- The token-resolution data already exists at build time: homepage/site URL from `astro.config.mjs` `site`, per-route URLs from route projection, business NAP from Step 0.5 business-data discovery (`whole-skill-default.md:125-127`). No new data source is needed.
- The producer ships JSON-LD string-safety rules (JSON-encode substituted values, escape `</script>`, validate with `JSON.parse`) the renderer must apply at emit time (`schema-recommendation.md:73-79`).
- **The library doc is reference guidance, registered via the `libraries:` manifest, not a "primary contract" abstraction the host lacks.** `seo-structured-data.md` is registered with `path`/`default_load`/`purpose` in the top-level `libraries:` block (`SKILL.md:117-145`, entry at `:143-145`), which is a structurally separate section from the `inputs` list where `schema_recommendations_path` sits (`SKILL.md:52-54`). Registering `schema-graph-rendering.md` adds one `libraries.required` entry and touches no input edge, so it cannot reopen `01p`'s input scope.

## Judge Synthesis

Both consultants ran independent positions plus three rebuttal rounds (one standard, two operator-requested deeper rounds). Judged on host-fit and the six review lenses with authorship set aside, the debate **converges** — there is no directional fork for the user. The synthesis is editorial: lock the resolved shape and correct one wording error the pre-synthesis brief still carried.

- **Fork — consuming-surface shape (in-place vs. extracted step): resolved to in-place.** There is no host precedent for a standalone extracted SEO step; `whole-skill-default` deliberately keeps orphan phases inline (`SKILL.md:226`). Extracting a section against a ~4-line surface is a no-payoff micro-refactor. Both consultants landed here.
- **Fork — render-rules home (new library vs. inline): resolved to a new, manifest-registered library.** The render rules are substantive (selection, token table, on-page resolution, string safety, HALT) and the host's consistent pattern is a thin phase section pointing at a `libraries/*.md` doc. Inlining bloats the monolith and diverges from that pattern. The library must be **registered in the `libraries:` manifest block** (`SKILL.md:117-145`) — both independent positions omitted this step; it is this leaf's own consumer-surface deliverable, distinct from the `inputs` boundary `01p` owns, and confirmed on the live file as non-overlapping with input scope.
- **The one friction point — "verbatim template map": resolved by sharpening the deliverable.** Codex flagged (and Claude conceded, then both re-affirmed across the deeper rounds) that a library carrying the producer's page-type → `@graph` catalog "verbatim" as builder-owned truth would recreate the exact two-sources-of-truth drift this series exists to remove — a frozen copy goes stale the moment the producer revises a `@graph`. The clean ownership line: the **producer artifact** (read live at `schema_recommendations_path`) owns the `@graph` *content*; the **builder library** owns only the *consumption + resolution logic* it alone can run (route→page-type selection, token resolution, the homepage-URL org-`@id` invariant, on-page `@id` preservation, absent-optional-token omission, single-`@graph` emission, fallback suppression, HALT, emit-time string safety / `JSON.parse`). The library may cite `schema-recommendation.md:84-289` as the contract shape with narrow examples, never a duplicated catalog. This sharpens the deliverable; it does not flatten the renderer into a zero-logic passthrough — resolution and invariant enforcement *are* this leaf's job.
- **HALT signal source: convergent, no fork.** Both sides agree the optional declaration on `SKILL.md:52-54` cannot by itself halt every no-schema build, and the consuming-subroutine provenance gate is unusable because `01p` left the key off `whole-skill-default.md:9-45`. HALT fires only when the active handoff/blueprint expects the artifact and the bound path is missing/unreadable; a no-binding build continues to fallback. The exact HALT code/string is an implementation detail finalized against `01p`'s landed edges, not a planning fork.
- **Guardrails stay explicit (condition both consultants imposed).** The Phase-12-only target, the no-`5.1a`-edit constraint, the no-dispatched-subroutine constraint, and the library-manifest-registration requirement must remain *visible* in the synthesized brief (`## Doc/Code Tensions` plus checklist A), not get compressed away as "already handled." A silently dropped guardrail is exactly how the wrong-surface error would re-enter at implementation time.

## Decision

Implement the renderer as an **in-place reshape of the Phase 12: SEO JSON-LD item** in `whole-skill-default.md` (`:1281-1290`), backed by a **new, manifest-registered `libraries/schema-graph-rendering.md`** (`SKILL.md:117-145`) that carries the consumption + resolution contract only. Rendering is **artifact-driven**: the bound `schema_recommendations_path` artifact is the live source of `@graph` content; the library never embeds the producer's template catalog as builder-owned truth. The spec-bound branch suppresses the `seo-structured-data.md` JSON-LD; a no-binding flow uses that library as fallback. The declared-but-missing HALT (Choice B) keys off the active handoff/blueprint expectation (the `01p`-landed edges), with the exact message finalized in implementation. The renderer stays scope-agnostic so `04s` can drive it with local, national, and e-commerce fixtures. No producer, input-manifest, blueprint, gate, dispatched-subroutine, or `5.1a` surface is touched. No open fork requires the user; the phase is ready to approve for implementation planning.

## Dependencies

- **Upstream (satisfied):** `01p-consumer-input-binding` (`D-merge`) — the `schema_recommendations_path` input, the `seo-structured-data.md` fallback banner, and the blueprint handoff edges the HALT keys off.
- **Downstream barrier:** `04s-multi-scope-conformance` — this leaf is the wave-2 dependency barrier; it must leave the renderer scope-agnostic so `04s` drives it with per-scope fixtures without renderer edits.

## Detailed Checklist

### A. Surface correction & guardrails
- [ ] Treat Phase 12: SEO (`whole-skill-default.md:1281-1290`) as the consuming surface; make **no** edits to phase 5.1a (`:82`) or to the `5.1a` `parallel_notes` line (`SKILL.md:176`).
- [ ] Author **no** new state-machine-dispatched subroutine and no `seo` dispatch lane (`SKILL.md:203+`, `state-machine.json:48-50`).
- [ ] Confirm `01p`'s landed state before editing: input on `SKILL.md:52-54`; fallback banner on `seo-structured-data.md:7`; key absent from `whole-skill-default.md:9-45` manifest.

### B. Consuming-phase reshape (Phase 12: SEO)
- [ ] Reshape the "JSON-LD structured data" item **in place** so its source of truth is the bound `schema_recommendations_path` artifact; the library reference becomes the fallback path.
- [ ] Point the step at the new render library the way it points at `seo-structured-data.md` today (`:1290`).
- [ ] Add the branch: spec bound → render `@graph` and SKIP the library JSON-LD; no binding → library JSON-LD only (prevents double emission / shadowing).

### C. Render library (`libraries/schema-graph-rendering.md`, manifest-registered)
- [ ] Register the new library in the `libraries:` manifest block with `path`/`default_load`/`purpose`, matching `seo-structured-data.md`'s registration (`SKILL.md:117-145`).
- [ ] Specify **artifact-driven consumption**: read the bound recommendation at build time and select each page's `@graph` from that artifact by route → page-type. Do **not** embed the producer's page-type → `@graph` catalog as builder-owned source of truth; cite `schema-recommendation.md:84-289` as the contract shape with narrow illustrative examples only.
- [ ] Emit one `@graph` array per page into a single `<script type="application/ld+json">` block.
- [ ] Preserve on-page `@id` resolution (compact org entity inline on subpages) exactly as the spec specifies (`schema-recommendation.md:30-32,50-57`).
- [ ] Provide the token-resolution table mapping every producer token to its build-data source (`[Home_URL]`/`[site-url]` ← `astro.config.mjs` `site`; `[Current_URL]`/`[Service_URL]`/`[Location_URL]`/`[Page_URL]` ← route projection; NAP/business tokens ← Step 0.5 business-data discovery, `whole-skill-default.md:125-127`; `[Service Name]`/`[Area Name]` ← per-route data); enforce the homepage-URL invariant for the organization `@id` (`schema-recommendation.md:48`).
- [ ] Define absent-optional-token behavior: omit the optional entity property; never emit a residual token.
- [ ] Apply JSON-LD string safety at emit time (JSON-encode values, escape `</script>`, validate with `JSON.parse`) per `schema-recommendation.md:73-79`.
- [ ] Guarantee no placeholder tokens remain in emitted output.

### D. Absence/fallback behavior
- [ ] Implement the declared-but-missing HALT with the exact operator-facing message (final code TBD; signal source coordinated with `01p`).
- [ ] Derive "binding declared" from the blueprint handoff key (the `01p`-landed edges), not the consuming-subroutine manifest; verify against `01p`'s three edges.
- [ ] Use `seo-structured-data.md` JSON-LD only when no schema binding is declared.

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
- [ ] The JSON-LD step in Phase 12: SEO reads the bound `schema_recommendations_path` artifact and renders its `@graph` when bound; phase 5.1a is untouched.
- [ ] A sample render emits one `@graph` per page with on-page-resolving `@id` references matching the recommendation.
- [ ] All producer tokens are resolved to real values; no placeholders remain; JSON-LD string safety is applied.
- [ ] Declared-but-missing input HALTs with the exact operator-facing message; no-binding flows use the library fallback; a bound spec suppresses the library JSON-LD.
- [ ] `libraries/schema-graph-rendering.md` exists, is registered in the `libraries:` manifest (`SKILL.md:117-145`), and carries consumption + resolution logic without a duplicated producer template catalog.

## Constraints And Exclusions

Scope-agnostic renderer only; per-scope entity coverage is verified in `04s-multi-scope-conformance`. No producer changes. No input/input-manifest/blueprint edits (`01p`, merged) — registering the render library in the `libraries:` manifest is consumer-surface work this leaf owns. No new state-machine-dispatched subroutine. The render library documents consumption, not a duplicated producer template catalog. Inherited operator-locked decisions: token resolution from existing build data; declared-but-missing → HALT (Choice B); framework-only.

## Done Means

`dev-build-astro`'s Phase 12 SEO step builds pages by rendering the producer's bound `@graph` spec faithfully with resolved tokens, drives that rendering from a manifest-registered `schema-graph-rendering.md` library that owns consumption + resolution (not a copied template catalog), suppresses the flat library JSON-LD when a spec is bound, and only falls back to the generic library when no schema spec is bound.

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

- **Wrong consuming surface in the seed/original brief (confirmed, corrected — guardrail).** The seed and the materialized brief treated `dev-build-astro` phase 5.1a "Schema definition" as the JSON-LD consumer. Live surfaces diverge: 5.1a defines Astro Content Collection schemas (`whole-skill-default.md:82`); the JSON-LD consumer of `schema-recommendations` is Phase 12: SEO (`whole-skill-default.md:1281-1290`, references `libraries/seo-structured-data.md`). `01p` caught this and handed the pointer forward; this leaf adopts it and edits no 5.1a surface. Must stay an explicit guardrail through implementation.
- **Brief assumed a new dispatched subroutine; the host has none for SEO (confirmed — guardrail).** The materialized scope said to author a subroutine under `subroutines/` following the `content-extraction`/`image-prop-wiring` pattern. Those are state-machine-dispatched subroutines (`SKILL.md:203+`); SEO is an orphan DAG state (`state-machine.json:48-50`) with no `phases/seo` entry to extend (`SKILL.md:205-228`, `:226`). Resolved: reshape the inline step + reference a manifest-registered library doc; introduce no dispatched subroutine.
- **`01p` declared the input on the parent manifest only (confirmed).** `schema_recommendations_path` is on `dev-build-astro/SKILL.md:52-54` but not on `whole-skill-default.md:9-45`. The HALT's "binding declared" signal therefore cannot key off the consuming subroutine's provenance gate; it must derive from the blueprint handoff / input context. Recorded as an `01p` coordination item resolved in implementation against `01p`'s landed edges.
- **"Verbatim template map" withdrawn as a builder deliverable (confirmed across both consultants).** An earlier draft of the render library would have frozen the producer's page-type → `@graph` catalog (`schema-recommendation.md:84-289`) as builder-owned source of truth — recreating the two-sources-of-truth drift this series exists to remove (`seo-structured-data.md:7`). Resolved: rendering is artifact-driven from the bound `schema_recommendations_path`; the library owns consumption + resolution only and cites the producer contract with narrow examples.
- **Library-manifest registration is distinct from the input boundary (confirmed live).** The `libraries:` block (`SKILL.md:117-145`, `seo-structured-data.md` at `:143-145`) is a separate top-level section from the `inputs` list (`schema_recommendations_path` at `:52-54`). Registering `schema-graph-rendering.md` adds one `libraries.required` entry and touches no input edge, so it does not reopen `01p` scope.
- `seo-structured-data.md` presents a from-scratch flat generator as the build's schema source, contradicting the producer's `@graph`/`@id` spec — confirmed; `01p` demoted it to fallback (`:7`) and this leaf inverts the live source of truth to the bound artifact.
- The producer emits tokenized URLs while the acceptance demands "no placeholder tokens" — resolved by the operator-locked decision to resolve tokens from existing build data at render time, with absent optional tokens omitting their property rather than leaving a residual token.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level (token resolution from existing build data; declared-but-missing → HALT with exact message; framework-only).
- Planning grounding pass (this leaf): re-grounded the brief against live surfaces. Corrected the consuming surface from phase 5.1a to Phase 12: SEO (`whole-skill-default.md:1281-1290`), recorded `01p`'s landed state (input on `SKILL.md:52-54`, fallback banner on `seo-structured-data.md:7`, key absent from the consuming-subroutine manifest), replaced the "new subroutine" assumption with an inline-reshape + library-doc shape, and reframed surface-shape, render-rules home, and HALT-signal source as the open decision forks. Claude independent position written.
- Codex independent position written; rebuttal round exchanged; two operator-requested deeper rebuttal rounds exchanged (rounds 2 and 3). Debate converged with no directional fork.
- Planning synthesis: merged both independent positions and all rebuttal rounds into this brief. Resolved the three forks (in-place reshape; new manifest-registered `libraries/schema-graph-rendering.md`; HALT keyed off the `01p` handoff edges). Replaced the "verbatim template map" wording in the render-rules deliverable and checklist C with artifact-driven consumption (the library owns selection + token resolution, not template content). Added the library-manifest-registration deliverable. Preserved the Phase-12-only, no-`5.1a`, and no-dispatched-subroutine corrections as explicit guardrails. State remains `P-synth` pending approval to begin implementation planning.
