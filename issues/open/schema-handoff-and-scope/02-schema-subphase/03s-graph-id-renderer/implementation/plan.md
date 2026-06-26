# Implementation Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `02-schema-subphase`
Issue root: `issues/open/schema-handoff-and-scope/02-schema-subphase/03s-graph-id-renderer/`

## Inherited Intent Snapshot

Requested change: Reshape the `dev-build-astro` JSON-LD step so it renders the producer's bound `@graph`/`@id` spec faithfully (read live at build time from `schema_recommendations_path`) with every token resolved, instead of generating flat, library-flavored schema. The consuming surface is **Phase 12: SEO** (`whole-skill-default.md:1281-1290`), not phase 5.1a.
Execution outcome sought: Built pages emit one resolved `<script type="application/ld+json">` per page containing a single `@graph` taken from the bound recommendation, every `@id` cross-reference resolving on-page, no placeholder tokens, scope-agnostic.
Why this implementation matters now: `01p` has landed (input on `dev-build-astro/SKILL.md:52-54`; library JSON-LD demoted to fallback on `seo-structured-data.md:7`); this leaf is the wave-2 dependency barrier that `04s-multi-scope-conformance` builds on.
Constraints and exclusions: Scope-agnostic renderer only (per-scope coverage is `04s`). No producer changes. No input-key/input-manifest/blueprint edits (those are `01p`, merged). No dispatched subroutine, no state-machine wiring, no `5.1a` edits, no gate work. Framework-only. This leaf authors no new executable schema fixtures.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. These three surfaces are agent-executed skill-contract markdown (`context: fork`, `disable-model-invocation: true`, `SKILL.md:182-186`) — the work authors prose instructions a build agent follows, not compiled code or a validator artifact.
Execution trigger: Implementation synthesis exists in this brief; awaiting explicit execution-ready approval.

## Implementation Scope

Three documentation/contract surfaces, smallest-blast-radius first:

- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — Phase 12: SEO item 2 ("JSON-LD structured data", `:1281-1290`) reshaped **in place** into a spec-driven render step whose source of truth is the bound `schema_recommendations_path` artifact, with the three-way branch (render / HALT / fallback). Items 1/3/4 (OpenGraph, sitemap, robots) untouched.
- `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md` — **new** render-contract library carrying consumption + resolution logic only, referenced from Phase 12 the way `seo-structured-data.md` is referenced today (`:1290`).
- `.claude/skills/dev-build-astro/SKILL.md` — one new `libraries.required` entry registering the new library, mirroring the `seo-structured-data.md` entry shape (`:143-145`). Touches no `inputs` edge.

## Non-Goals

- No edits to phase 5.1a "Schema definition" (`whole-skill-default.md:82`) or the `5.1a` `parallel_notes` line (`SKILL.md:176`) — 5.1a is Astro Content Collection schema, unrelated to JSON-LD.
- No new state-machine-dispatched subroutine and no `seo` dispatch lane (`SKILL.md:203-229`, `state-machine.json:48-50`); SEO is an orphan DAG state executed inline with no `phases/seo` entry to extend.
- No new input key, input-manifest entry, or blueprint edge — landed by `01p` (merged). Registering the render library in the `libraries:` manifest is consumer-surface work this leaf owns and is **not** an input-boundary edit.
- No producer changes; `@graph` content is rendered from the bound artifact (only tokens are resolved). The new library must not freeze a copy of the producer's template catalog as builder-owned truth.
- No per-scope entity verification and no new executable schema fixtures — the renderer passes through whatever `@graph` the supplied recommendation contains; per-scope fixture-driven conformance (local/national/e-commerce) is `04s`'s acceptance.
- No gate work (`02p`). Framework-only.

## Deliverables

- Phase 12: SEO item 2 reshaped in place to read the bound `schema_recommendations_path` artifact and render one resolved `@graph` per page with on-page-resolving `@id` references; the library reference becomes the fallback path; the spec-bound branch suppresses only the fallback library's JSON-LD section.
- A new, manifest-registered `libraries/schema-graph-rendering.md` carrying the consumption + resolution contract: artifact-driven route → page-type selection against the supplied recommendation, the token-resolution table mapping each producer token to existing build data, the homepage-URL invariant for the organization `@id`, on-page `@id` resolution preservation, absent-optional-token omission, single-`@graph`-per-page emission, fallback suppression, HALT behavior, and emit-time JSON-LD string safety. It cites `schema-recommendation.md:84-289` as the contract shape with narrow illustrative examples, never a duplicated catalog.
- The declared-but-missing HALT behavior with an exact operator-facing message, keyed off the active blueprint's Phase-5 development-handoff declaration of `schema_recommendations_path` (the named `01p`-landed edge), not the consuming-subroutine manifest.
- One new `libraries.required` registration entry in `SKILL.md`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The three surfaces are agent-executed skill-contract markdown, not compiled code: "encode the branch" and "implement the HALT" mean authoring the prose instructions the forked build agent follows, and "no validator" (no new framework/state-machine validator artifact) does not remove the emit-time JSON-encode / `</script>`-escape / `JSON.parse` string-safety requirement the rendered output must satisfy.

## Risks

Severity-ordered; each paired with the smallest safe fix and explicit verification. Merged from both consultant positions and both rebuttal rounds.

- **R1 (high) — HALT keyed off the wrong signal.** If the branch tests the consuming-subroutine manifest for `schema_recommendations_path` (absent there, `whole-skill-default.md:17-44`), the "declared" predicate is always false: no build ever HALTs and every missing-spec build silently falls back to flat library JSON-LD — the exact failure this leaf exists to kill. *Fix:* derive "binding declared" from the active blueprint's Phase-5 development-handoff declaration of `schema_recommendations_path` (confirmed live at `local-business-website.md:1095`, `national-brand-website.md:1158`, `ecommerce-website.md:1124`), surfaced to the build as `handoff.inputs.schema_recommendations_path` that Step 0 extracts (`whole-skill-default.md:115,118`). *Verify:* a flow whose blueprint declares the binding but whose path is unreadable HALTs; a no-binding flow falls back.
- **R2 (high) — Double JSON-LD emission / shadowing.** If the bound branch renders `@graph` without suppressing the library's JSON-LD, each page ships two `<script type="application/ld+json">` blocks (flat + graph) and a crawler may consume the flat one. *Fix:* the bound branch suppresses **only** `seo-structured-data.md`'s JSON-LD section, preserving its meta/OpenGraph/sitemap/robots guidance (`seo-structured-data.md:7-9`). *Verify:* a bound render emits exactly one JSON-LD block; the same library's meta/OG/sitemap/robots guidance is still in force.
- **R3 (med) — Producer-catalog duplication drift.** If `schema-graph-rendering.md` freezes the producer templates (`schema-recommendation.md:84-289`) as builder truth, it recreates the two-sources-of-truth drift the series removes; a frozen copy goes stale the moment the producer revises a `@graph`. *Fix:* artifact-driven selection; cite-with-narrow-examples only. *Verify:* the library carries no full per-page `@graph` catalog; a national/e-commerce `@graph` absent from the producer's local-shaped table (`:59-71`) still renders because it is read from the bound artifact.
- **R4 (med) — Token leakage or misplaced org `@id`.** A missed token leaves a literal `[Token]` in output; an org `@id` built from a subpage URL breaks the invariant (`schema-recommendation.md:48`). *Fix:* complete token table + homepage-URL invariant + absent-optional omission. *Verify:* zero residual tokens across a multi-page render; every page's org `@id` equals the homepage `#organization`.
- **R5 (med) — Cross-page `@id` non-resolution.** If the renderer hoists references across pages instead of inlining the compact org per subpage, `@id` refs do not resolve page-by-page (`schema-recommendation.md:30-32,50-57`). *Fix:* preserve on-page compact-org inlining. *Verify:* each subpage's single `@graph` self-contains every `@id` it references.
- **R6 (med) — Scope-agnostic regression for `04s`.** Hardcoding local-only entity types would block the wave-2 national/e-commerce coverage `04s` must drive through this renderer; the producer's own table is local-business-shaped (`schema-recommendation.md:59-71`). *Fix:* render whatever entity set the bound `@graph` contains, no type allow-list — a **contract requirement** of the library prose. *Verify:* the library states the type-agnostic passthrough and contains no local-only entity allow-list; end-to-end per-scope fixture proof is `04s`'s acceptance, not this leaf's.
- **R7 (low) — String-safety / `</script>` breakage.** Unescaped values can break JSON parsing or inject markup (`schema-recommendation.md:73-79`). *Fix:* JSON-encode values, escape literal `</script>` as `<\/script>`, validate emitted block with `JSON.parse` at emit time. *Verify:* a value containing `</script>` and quotes renders safely and parses.
- **R8 (low) — Collateral edits to settled surfaces.** Touching 5.1a (`whole-skill-default.md:82`), the `5.1a` `parallel_notes` (`SKILL.md:176`), the `seo` DAG state (`state-machine.json:48-50`), the producer, or any `01p`-landed input edge would reopen merged scope. *Fix:* edit only Phase 12 item 2, the `libraries.required` manifest, and the new library file. *Verify:* `git --no-pager diff` shows changes confined to those three surfaces; `meta_mapping_path` and all `01p`-landed edits byte-unchanged.

## Ordered Execution Structure

Five ordered steps, each referencing an artifact that already exists when it is referenced. Steps author skill-contract prose (the build agent's instructions), not compiled code.

**Step 1 — Lock the `01p` coordination facts (read-only; gates everything else).**
- Re-confirm `01p`'s landed state on the live tree: input on `SKILL.md:52-54`; fallback banner on `seo-structured-data.md:7`; key absent from `whole-skill-default.md:17-44`.
- Confirm the named HALT-declaring edge in the active flow: the blueprint Phase-5 development handoff that declares `schema_recommendations_path` (`local-business-website.md:1095`, `national-brand-website.md:1158`, `ecommerce-website.md:1124`), surfaced to the build via `handoff.inputs.*` and extracted by Step 0 (`whole-skill-default.md:115,118`).
- Lock the HALT predicate: *blueprint/handoff declares the binding* AND *bound path absent/unreadable* → HALT; *declares* AND *path readable* → render; *no declared binding* → library fallback. No branch keys off the consuming-subroutine manifest.

**Step 2 — Author `libraries/schema-graph-rendering.md` (consumption + resolution contract).**
- Artifact-driven selection: read the bound recommendation at build time; select each page's `@graph` by route → page-type from that artifact. Cite `schema-recommendation.md:84-289` as the contract *shape* with narrow illustrative examples only; embed no per-page `@graph` catalog as builder-owned truth.
- Token-resolution table mapping every producer token to existing build data: `[Home_URL]`/`[site-url]` ← `astro.config.mjs` `site`; `[Current_URL]`/`[Service_URL]`/`[Location_URL]`/`[Page_URL]` ← route projection; NAP/business tokens (`[Business Name]`/`[Phone]`/`[Street]`/`[City]`/`[State]`/`[ZIP]`/`[LAT]`/`[LONG]`/`[Email]`/`[Logo_URL]`/`[Price Range]`/`[Business_Schema_Type]`/opening hours/`sameAs`) ← Step 0.5 business-data discovery (`whole-skill-default.md:125-131`); `[Service Name]`/`[Area Name]` ← per-route data.
- Homepage-URL invariant: the organization `@id` always derives from the homepage URL, never a subpage URL (`schema-recommendation.md:48`).
- On-page `@id` resolution: keep the compact organization entity inline on every subpage so each `@id` reference resolves within that page's single `@graph` (`schema-recommendation.md:30-32,50-57`).
- Absent-optional-token rule: omit the optional property; never emit a residual `[Token]`.
- One `@graph` array per page into one `<script type="application/ld+json">`.
- Scope-agnostic passthrough: render whatever entity set the bound `@graph` contains; no local-only type allow-list (the `04s` forward-constraint).
- Emit-time string safety: JSON-encode substituted values, escape literal `</script>` as `<\/script>`, validate with `JSON.parse()` (`schema-recommendation.md:73-79`).

**Step 3 — Register the new library in the `libraries:` manifest.**
- Add one `libraries.required` entry with `path: libraries/schema-graph-rendering.md`, `default_load: true`, and a `purpose:` describing the spec-driven `@graph` render contract, mirroring the `seo-structured-data.md` entry shape (`SKILL.md:143-145`). Touch no `inputs` edge.

**Step 4 — Reshape Phase 12: SEO item 2 in place (`whole-skill-default.md:1281-1290`).**
- Replace the bare "JSON-LD structured data" line with a spec-driven step whose source of truth is the bound `schema_recommendations_path` artifact, pointing at the new library the way the section points at `seo-structured-data.md` today (`:1290`).
- Encode the three-way branch from Step 1: bound → render `@graph` and suppress only the library's JSON-LD section; declared-but-missing → HALT with the exact operator-facing message; no binding → library JSON-LD fallback.
- Leave items 1/3/4 (OpenGraph, sitemap, robots) and the library's non-JSON-LD guidance untouched; only the JSON-LD path inverts.

**Step 5 — Verify and guard regressions** (see Regression Checklist). The HALT message can carry the planning strawman (`planning/plan.md` Expected Behavior) and be finalized against the named blueprint/handoff edge confirmed in Step 1.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-26
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: I-ready (control-root state at review time)
- Merge readiness: not yet merge-ready
- Summary: No implementation defects found in the reviewed contract surfaces. Remaining open checklist items were closed by the implementation trace after the QA pass.

#### Fix Checklist
- [x] No required implementation fixes identified by this QA pass.

## Regression Checklist

- [x] Trace the contract against a sample recommendation: one resolved `@graph` per page, every `@id` reference resolving on-page, zero residual tokens.
- [x] Confirm the bound branch emits exactly one JSON-LD block and suppresses only the fallback library's JSON-LD section, leaving its meta/OG/sitemap/robots guidance in force.
- [x] Confirm the library states scope-agnostic passthrough (no local-only entity allow-list) so a national/e-commerce `@graph` would render without renderer edits; end-to-end per-scope fixture proof is deferred to `04s` and not authored here.
- [x] String-safety trace: a value containing `</script>` and quotes renders escaped and `JSON.parse`s.
- [x] Confirm the homepage-URL org-`@id` invariant holds on every page and absent optional tokens omit their property (no residual `[Token]`).
- [x] Confirm the new `libraries.required` `path` resolves to the authored `libraries/schema-graph-rendering.md` (no dangling manifest entry), beyond `hooks:verify` passing.
- [x] `git --no-pager diff` shows live contract edits confined to Phase 12 item 2, the `libraries.required` entry, and the new library file, with only required reference-index and default-load verification-surface updates beyond that; `meta_mapping_path` and all `01p`-landed edits byte-unchanged; no producer file, no 5.1a, no `parallel_notes`, no `state-machine.json` touched.
- [x] `bun run hooks:verify` and the `dev-build-astro` architecture/skill-shape scans pass.

## Rollout Notes

The change introduces a build-stopping HALT for the declared-but-missing case. It fires only when the active blueprint's Phase-5 handoff declares `schema_recommendations_path` and the bound path is absent/unreadable; flows with no declared binding are unaffected and continue using the `seo-structured-data.md` fallback unchanged. No data migration or producer coordination is required — the producer artifact is consumed live. The diff is three markdown surfaces; reverting any one of them restores the prior fallback behavior without residue.

## Done Means

`dev-build-astro`'s Phase 12 SEO step builds pages by rendering the producer's bound `@graph` spec faithfully with resolved tokens, driven from a manifest-registered `schema-graph-rendering.md` library that owns consumption + resolution (not a copied template catalog), suppresses the flat library JSON-LD when a spec is bound, HALTs on a declared-but-missing binding with an exact message keyed off the blueprint/handoff edge, and falls back to the generic library only when no schema binding is declared — all while staying scope-agnostic for `04s`.

## Grounding Anchors

- .claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md
- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/dev-build-astro/state-machine.json
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md
- .claude/workspaces/website/blueprints/ecommerce-website.md
- issues/open/schema-handoff-and-scope/02-schema-subphase/03s-graph-id-renderer/planning/plan.md

## Doc/Code Tensions

- **HALT signal source named and confirmed (was the lead `01p` coordination item).** `schema_recommendations_path` is declared on the parent `dev-build-astro/SKILL.md:52-54` but absent from the consuming subroutine's manifest (`whole-skill-default.md:17-44`), so the HALT cannot key off the consuming-subroutine provenance gate. Confirmed live: all three website blueprints declare the binding in their Phase-5 development handoff input lists (`local-business-website.md:1095`, `national-brand-website.md:1158`, `ecommerce-website.md:1124`), each with a matching "Developer implements: JSON-LD schema markup from schema-recommendations.md" line and an accessibility-verification gate. The HALT keys off that blueprint/handoff declaration, surfaced via `handoff.inputs.*` (Step 0 extraction, `whole-skill-default.md:115,118`). Step 1 re-confirms against the active flow before editing.
- **Skill-contract prose, not compiled code (resolved framing).** The three surfaces are agent-executed markdown (`context: fork`, `disable-model-invocation: true`, `SKILL.md:182-186`). "Encode the branch" / "implement the HALT" mean authoring the build agent's instructions; "no new validator" means no new framework/state-machine validator artifact, and does not remove the emit-time string-safety / `JSON.parse` requirement on rendered output.
- **Verification scope: contract requirement here, fixture proof in `04s` (resolved).** The scope-agnostic passthrough is a contract requirement the library prose must state; this leaf authors no new executable schema fixtures. End-to-end per-scope (local/national/e-commerce) fixture-driven conformance is `04s-multi-scope-conformance`'s acceptance. This leaf's own verification is a reasoned trace against the contract prose plus the diff-confinement, manifest-path-resolution, and `hooks:verify` checks.
- **Producer owns `@graph` content; builder owns consumption only (inherited, confirmed).** Freezing the producer's catalog (`schema-recommendation.md:84-289`) into the builder library recreates the two-sources-of-truth drift this series removes (`seo-structured-data.md:7`). Rendering is artifact-driven from the bound `schema_recommendations_path`; the library cites the producer contract with narrow examples only.
- **Library-manifest registration is distinct from the input boundary (confirmed live).** The `libraries.required` block (`SKILL.md:117-153`, `seo-structured-data.md` at `:143-145`) is a separate section from the `inputs` list (`schema_recommendations_path` at `:52-54`). Registering `schema-graph-rendering.md` adds one `libraries.required` entry and touches no input edge, so it cannot reopen `01p` scope.
- **Reference-index update required by configured grounding (implementation-time tension resolved).** The execution plan scoped live contract changes to three markdown surfaces, but the configured implement-issue grounding rule requires a reference-index row when adding a file under `.claude/skills/`. The implementation therefore adds the `schema-graph-rendering.md` row to `.claude/docs/reference-index.md` without broadening runtime behavior.
- **Default-load verification surfaces updated by `hooks:verify` (implementation-time tension resolved).** Adding a `libraries.required` entry with `default_load: true` changes the dev-build-astro injected-library count from 12 to 13. The implementation therefore updates only the existing context-loading coverage row and library-injection snapshot for dev-build-astro; these are not new schema renderer fixtures and do not add per-scope conformance coverage.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- 2026-06-26 Review - Codex (GPT-5 Codex): QA review found no implementation defects in the reviewed contract surfaces. Confirmed the reference-index row is appropriate for the added `.claude/skills` library, the context-loading coverage and legacy snapshot updates are justified by the new `default_load: true` library, forbidden runtime surfaces remain unchanged, `git diff --check` passed with line-ending warnings only, `bun run skills:scan` passed, and `bun run hooks:verify` passed.
- 2026-06-26 Implementation trace: closed the remaining checklist evidence with an in-memory two-page graph trace covering one graph per page, same-page `@id` references, homepage-derived organization `@id`, no residual tokens, `</script>` escaping, and `JSON.parse` validation. Updated the diff-scope checklist wording to include the required reference-index row and default-load verification-surface updates.
- Implementation synthesis: merged both independent implementation positions (`claude.md`, `codex.md`) and both rebuttal addendums into this execution brief. Debate converged with no directional fork. Adopted Codex's skill-contract-prose framing; discharged Claude's M1 by confirming and naming the concrete `01p` HALT-declaring edge (the three blueprints' Phase-5 development-handoff `schema_recommendations_path` declarations); folded in M2 (scope-agnostic passthrough as a contract requirement; per-scope fixture proof deferred to `04s`) and M3 (verify the new `libraries.required` path resolves); resolved the verification-fixtures friction (Codex's narrowing) by keeping verification scenarios as reasoned acceptance traces and explicitly excluding new executable fixture authoring from this leaf; pinned section-scoped JSON-LD suppression. State advances `I-draft → I-synth` pending execution-ready approval.
