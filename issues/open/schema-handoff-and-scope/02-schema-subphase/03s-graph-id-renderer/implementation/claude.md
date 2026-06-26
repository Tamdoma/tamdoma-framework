# Position

This is the execution position for the approved planning decision: render the producer's `@graph`/`@id` spec in `dev-build-astro` by reshaping the Phase 12: SEO JSON-LD item in place and backing it with a new, manifest-registered `libraries/schema-graph-rendering.md`. The planning forks are settled; the implementation's whole job is to land that shape without (a) keying the HALT off the wrong signal, (b) shipping two JSON-LD blocks, or (c) freezing the producer's catalog into the builder.

The live surfaces confirm the decision is buildable exactly as written, and they sharpen one execution detail that dominates the work:

- **The HALT signal source is the lead implementation problem, and the live manifest proves why.** `schema_recommendations_path` is declared on the parent `dev-build-astro/SKILL.md:52-54`, but it is **absent** from the consuming subroutine's own optional-inputs manifest (`whole-skill-default.md:17-44` — the optional block runs `mockup_path` through `image_slots_path` with no schema key). So the renderer cannot derive "a schema binding was declared" from the consuming subroutine's `verified_inputs`/manifest provenance — that gate does not exist for this key on this subroutine. The path still reaches the build at runtime because Step 0 extracts `handoff.inputs.*` (`whole-skill-default.md:115,118`), so the "declared" signal must be the handoff/blueprint edge `01p` landed, and "missing" means that declared path is absent or unreadable. This is the one thing implementation must verify against `01p`'s merged artifacts rather than assume.
- **The consuming surface is a 4-line inline item, not a dispatchable subroutine.** Phase 12: SEO lists four items — OpenGraph images, JSON-LD structured data, sitemap, robots.txt — and ends with `**Reference:** ../../libraries/seo-structured-data.md` (`whole-skill-default.md:1281-1290`). Only item 2 (JSON-LD) is in scope. The state machine carries a `seo` state (`state-machine.json:48-50`) but the subroutine table exposes no `phases/seo` entry (`SKILL.md:203-229`) and `whole-skill-default` "Bundles orphan phases inline ... without sibling dispatch" (`SKILL.md:226`). The in-place reshape is therefore the single complete render surface; there is no dispatch lane to add and none should be added.
- **The library-registration slot is real and isolated from the input boundary.** `seo-structured-data.md` is registered in the top-level `libraries.required` block with `path`/`default_load`/`purpose` (`SKILL.md:143-145`), a structurally separate section from the `inputs` list (`SKILL.md:52-54`). Registering `schema-graph-rendering.md` adds one `libraries.required` entry and touches no input edge, so it cannot reopen `01p`'s scope.
- **The producer contract is the live source of `@graph` content and must stay that way.** `schema-recommendation.md` carries Self-Contained Page Architecture (`:30-37`), the homepage-URL org-`@id` invariant (`:48`), compact-vs-full org rules (`:50-57`), JSON-LD string safety (`:73-79`), and the tokenized base templates (`:84-173`). Its template table is local-business-shaped (PLB/SAB, `:59-71`); national and e-commerce `@graph` shapes come from the **bound artifact**, not this table — which is exactly why the builder must consume the artifact at build time, never freeze this catalog.

# Recommended Direction

Land the change in four ordered build steps plus verification, smallest-blast-radius first, each layer referencing an artifact that already exists when it is referenced.

**Step 1 — Lock the `01p` coordination facts (read-only, gates everything else).**
- Re-confirm `01p`'s landed state on the live tree: input on `SKILL.md:52-54`; fallback banner on `seo-structured-data.md:7`; key absent from `whole-skill-default.md:17-44`.
- Identify the exact handoff/blueprint edge that signals "schema binding declared" by inspecting `01p`'s merged artifacts (the consumer-input-binding leaf). Lock the HALT predicate as: *declared edge present* AND *bound path absent/unreadable* → HALT; *declared edge present* AND *path readable* → render; *no declared edge* → library fallback. Do not key any branch off the consuming-subroutine manifest.

**Step 2 — Author `libraries/schema-graph-rendering.md` (the consumption + resolution contract).**
- Artifact-driven selection: read the bound recommendation at build time and select each page's `@graph` by route → page-type from that artifact. Cite `schema-recommendation.md:84-289` as the contract *shape* with narrow illustrative examples only; embed no per-page `@graph` catalog as builder-owned truth.
- Token-resolution table mapping every producer token to existing build data: `[Home_URL]`/`[site-url]` ← `astro.config.mjs` `site`; `[Current_URL]`/`[Service_URL]`/`[Location_URL]`/`[Page_URL]` ← route projection; NAP/business tokens (`[Business Name]`/`[Phone]`/`[Street]`/`[City]`/`[State]`/`[ZIP]`/`[LAT]`/`[LONG]`/`[Email]`) ← Step 0.5 business-data discovery (`whole-skill-default.md:125-131`); `[Service Name]`/`[Area Name]` ← per-route data.
- Homepage-URL invariant: the organization `@id` always derives from the homepage URL, never a subpage URL (`schema-recommendation.md:48`).
- On-page `@id` resolution: keep the compact organization entity inline on every subpage so each `@id` reference resolves within that page's single `@graph` (`schema-recommendation.md:30-32,50-57`).
- Absent-optional-token rule: omit the optional property; never emit a residual `[Token]`.
- One `@graph` array per page into one `<script type="application/ld+json">`.
- Emit-time string safety: JSON-encode substituted values, escape literal `</script>` as `<\/script>`, validate with `JSON.parse()` (`schema-recommendation.md:73-79`).

**Step 3 — Register the new library in the `libraries:` manifest.**
- Add one `libraries.required` entry with `path: libraries/schema-graph-rendering.md`, `default_load: true`, `purpose:` describing the spec-driven `@graph` render contract, mirroring the `seo-structured-data.md` entry shape (`SKILL.md:143-145`). Touch no `inputs` edge.

**Step 4 — Reshape Phase 12: SEO item 2 in place (`whole-skill-default.md:1281-1290`).**
- Replace the bare "JSON-LD structured data" line with a spec-driven step whose source of truth is the bound `schema_recommendations_path` artifact, pointing at the new library the way the section points at `seo-structured-data.md` today (`:1290`).
- Encode the three-way branch from Step 1: bound → render `@graph` and **suppress** the library's JSON-LD; declared-but-missing → HALT with the exact operator-facing message; no binding → library JSON-LD fallback.
- Leave items 1/3/4 (OpenGraph, sitemap, robots) and the meta/OpenGraph/sitemap/robots guidance in `seo-structured-data.md` untouched; only the JSON-LD path inverts.

**Step 5 — Verify and guard regressions** (see Checklist F).

The HALT message can be carried as a strawman now and finalized against `01p`'s exact edge naming in Step 1; the planning strawman (`planning/plan.md` Expected Behavior) is the starting text.

# Risks

Severity-ordered; each paired with the smallest safe fix and an explicit verification.

- **R1 (high) — HALT keyed off the wrong signal.** If the branch tests the consuming-subroutine manifest for `schema_recommendations_path` (absent there, `whole-skill-default.md:17-44`), the "declared" predicate is always false: no build ever HALTs and every missing-spec build silently falls back to flat library JSON-LD — the precise failure this leaf exists to kill. *Fix:* derive "declared" from the `01p`-landed handoff/blueprint edge (Step 1), not the subroutine manifest. *Verify:* a fixture whose blueprint declares the binding but whose path is unreadable HALTs; a no-binding fixture falls back.
- **R2 (high) — Double JSON-LD emission / shadowing.** If the bound branch renders `@graph` without suppressing the library's JSON-LD, each page ships two `<script type="application/ld+json">` blocks (flat + graph) and a crawler may consume the flat one. *Fix:* the bound branch must SKIP only `seo-structured-data.md`'s JSON-LD section while preserving its meta/OG/sitemap/robots guidance (`seo-structured-data.md:7`). *Verify:* a bound render emits exactly one JSON-LD block.
- **R3 (med) — Producer-catalog duplication drift.** If `schema-graph-rendering.md` freezes the producer templates (`schema-recommendation.md:84-289`) as builder truth, it recreates the two-sources-of-truth drift the series removes; a frozen copy goes stale the moment the producer revises a `@graph`. *Fix:* artifact-driven selection; cite-with-narrow-examples only. *Verify:* the library carries no full per-page `@graph` catalog, and a national/e-commerce `@graph` absent from the producer's local-shaped table (`:59-71`) still renders because it is read from the bound artifact.
- **R4 (med) — Token leakage or misplaced org `@id`.** A missed token leaves a literal `[Token]` in output; an org `@id` built from a subpage URL breaks the invariant (`schema-recommendation.md:48`). *Fix:* complete token table + homepage-URL invariant + absent-optional omission. *Verify:* zero residual tokens across a multi-page render; every page's org `@id` equals the homepage `#organization`.
- **R5 (med) — Cross-page `@id` non-resolution.** If the renderer hoists references across pages instead of inlining the compact org per subpage, `@id` refs do not resolve page-by-page (`schema-recommendation.md:30-32,50-57`). *Fix:* preserve on-page compact org inlining. *Verify:* each subpage's single `@graph` self-contains every `@id` it references.
- **R6 (med) — Scope-agnostic regression for `04s`.** Hardcoding local-only entity types would block the wave-2 national/e-commerce fixtures `04s` must drive through this renderer. *Fix:* render whatever entity set the bound `@graph` contains, no type allow-list. *Verify:* a national fixture renders without renderer edits.
- **R7 (low) — String-safety / `</script>` breakage.** Unescaped values can break JSON parsing or inject markup (`schema-recommendation.md:73-79`). *Fix:* JSON-encode + escape `</script>` + `JSON.parse` validation at emit time. *Verify:* a value containing `</script>` and quotes renders safely and parses.
- **R8 (low) — Collateral edits to settled surfaces.** Touching 5.1a (`whole-skill-default.md:82`), the `5.1a` parallel_notes (`SKILL.md:176`), the `seo` DAG state (`state-machine.json:48-50`), or any `01p`-landed edit would reopen merged scope. *Fix:* edit only item 2 of Phase 12, the `libraries` manifest, and the new library file. *Verify:* `git --no-pager diff` shows changes confined to those three surfaces.

# Simpler Alternative

Inline the render rules directly into the Phase 12 JSON-LD step and skip the new library file entirely — one surface touched (`whole-skill-default.md:1281-1290`), no `libraries` manifest edit. This is genuinely cheaper in file count, but it diverges from the host's consistent pattern of a thin phase section pointing at a `libraries/*.md` doc (every Phase 11–13 item ends in a `**Reference:**` line, `:1279,1290,1301`) and bloats the monolith with a substantive contract (selection, token table, on-page resolution, string safety, HALT). Planning already weighed and rejected it in favor of the registered library; I record it here only as the fallback to reach for if registering a new `libraries.required` entry turns out to conflict with something in the manifest loader — which the live manifest shape (`SKILL.md:117-153`) gives no sign of.

A second, smaller simplification worth keeping: do **not** add any HALT-specific input plumbing. The branch reads what Step 0 already resolves from `handoff.inputs.*` (`whole-skill-default.md:115-118`); the renderer needs no new input key, which is also what keeps `01p`'s boundary closed.

# Checklist

### A. `01p` coordination & guardrails (read-only first)
- [ ] Confirm input on `SKILL.md:52-54`, fallback banner on `seo-structured-data.md:7`, key absent from `whole-skill-default.md:17-44`.
- [ ] Inspect `01p`'s merged artifacts and name the exact handoff/blueprint edge that signals "schema binding declared"; record it as the HALT predicate source.
- [ ] Make no edit to 5.1a (`whole-skill-default.md:82`), the `5.1a` parallel_notes (`SKILL.md:176`), or `state-machine.json:48-50`; add no `phases/seo` dispatch (`SKILL.md:203-229`).

### B. New render library (`libraries/schema-graph-rendering.md`)
- [ ] Artifact-driven selection by route → page-type against the bound recommendation; no embedded producer catalog; cite `schema-recommendation.md:84-289` as shape with narrow examples only.
- [ ] Token-resolution table for every producer token mapped to existing build data (`astro.config.mjs` `site`, route projection, Step 0.5 business data `whole-skill-default.md:125-131`).
- [ ] Homepage-URL invariant for the organization `@id` (`schema-recommendation.md:48`).
- [ ] On-page `@id` resolution: compact org inline on subpages (`schema-recommendation.md:30-32,50-57`).
- [ ] Absent-optional-token omission; no residual tokens.
- [ ] One `@graph` per page in one `<script type="application/ld+json">`.
- [ ] Emit-time string safety: JSON-encode, escape `</script>` as `<\/script>`, `JSON.parse()` validation (`schema-recommendation.md:73-79`).

### C. Manifest registration
- [ ] Add one `libraries.required` entry (`path`/`default_load`/`purpose`) mirroring `seo-structured-data.md` (`SKILL.md:143-145`); touch no `inputs` edge.

### D. Phase 12 in-place reshape (`whole-skill-default.md:1281-1290`)
- [ ] Reshape item 2 ("JSON-LD structured data") into the spec-driven step; source of truth = bound `schema_recommendations_path`.
- [ ] Point the step at the new library the way it points at `seo-structured-data.md` (`:1290`).
- [ ] Three-way branch: bound → render + suppress library JSON-LD; declared-but-missing → HALT (exact message); no binding → library fallback.
- [ ] Leave items 1/3/4 (OpenGraph, sitemap, robots) untouched.

### E. Absence/HALT behavior
- [ ] Implement the declared-but-missing HALT with the exact operator-facing message (final code coordinated with `01p`'s edge naming).
- [ ] Bound branch suppresses only the library's JSON-LD section, not its meta/OG/sitemap/robots guidance.

### F. Verification & regression
- [ ] Render against a sample recommendation: one resolved `@graph` per page, resolving `@id` references, zero residual tokens.
- [ ] Confirm exactly one JSON-LD block when a spec is bound (no double emission).
- [ ] Drive a national/e-commerce fixture through the renderer unchanged to prove scope-agnosticism for `04s`.
- [ ] String-safety fixture: a value with `</script>` and quotes renders safely and `JSON.parse`s.
- [ ] `git --no-pager diff` shows edits confined to Phase 12 item 2, the `libraries` manifest entry, and the new library; `meta_mapping_path` and all `01p`-landed edits byte-unchanged; no producer file touched.
- [ ] `bun run hooks:verify` and the `dev-build-astro` architecture/skill-shape scans pass.

## Rebuttal Addendum

Responds to Codex's independent implementation position only; Codex's rebuttal addendum not read.

The two positions converge on the whole shape: three consumer surfaces (Phase 12 reshape, new `schema-graph-rendering.md`, `libraries:` registration), no new subroutine / state-machine lane / producer copy / input-manifest change / 5.1a edit, HALT keyed off the handoff-expectation signal rather than the `whole-skill-default` local manifest, a consumption-only library, and inline-rules rejected as the simpler alternative. Codex's grounding checks out against the live tree (`SKILL.md:52-54` present, `whole-skill-default.md:17-44` absent, `state-machine.json:48-50` `seo` state with no `phases/seo` in `SKILL.md:203-229`, 5.1a as Content Collections at `whole-skill-default.md:82`), so I open no fork. One concession and three refinements follow.

**Concession — Codex's "skill-contract patch, not an executable validator" framing is right and sharpens my wording (codex.md:3,17).** These are `.md` skill instructions executed by a forked agent (`context: fork`, `disable-model-invocation: true`, `SKILL.md:182-186`), not compiled code. My Step 4 / Checklist E language ("encode the three-way branch," "implement the HALT") should be read as *authoring prose instructions the build agent follows*, not a code path. Adopt Codex's framing in synthesis.

**M1 (med-high) — Codex's preflight confirms the inherited facts but stops short of naming the concrete `01p` signal the HALT must reference (codex.md:9,23,32).** Codex says the HALT prose should "describe the active handoff or blueprint expectation as the signal," but its preflight verifies only four facts (parent input present, local manifest absent, fallback banner, Phase 12 reference) and never locates *where* that expectation is declared in `01p`'s merged artifacts. "When the active handoff expects the artifact" is the kind of unanchored predicate a build agent cannot act on: expects it per what? Because `01p` landed specific blueprint/handoff edges, the Phase-12 HALT prose must point at that same concrete declaration — the blueprint binding or the handoff `inputs.schema_recommendations_path` key Step 0 resolves (`whole-skill-default.md:115,118`) — not a vague expectation. *Smallest fix:* extend the preflight to inspect `01p`'s merged artifacts and name the exact declaring edge, then have the HALT prose reference it. *Verify:* the preflight output names the declaring artifact/edge; a fixture that declares the binding but supplies an unreadable path HALTs, and a no-binding fixture falls back.

**M2 (med) — Codex's plan omits the explicit scope-agnostic forward-constraint for `04s` (no such checklist item in codex.md).** This leaf is the wave-2 dependency barrier for `04s-multi-scope-conformance` (planning `## Dependencies`); the renderer must pass through whatever entity set the bound `@graph` contains and must not hardcode local-only types — the producer's own template table is local-business-shaped (PLB/SAB, `schema-recommendation.md:59-71`), while national and e-commerce shapes arrive only in the bound artifact. Codex renders "one resolved `@graph` per page" but never states the type-agnostic constraint, so a local-only assumption could pass Codex's checklist and silently block `04s`. *Smallest fix:* add a scope-agnostic passthrough requirement to the library plus a verification that a national/e-commerce fixture renders without renderer edits. *Verify:* a national fixture drives the renderer unchanged.

**M3 (low) — verification should prove the new `libraries.required` entry resolves, not only that `bun run hooks:verify` passes (codex.md:39).** A `libraries.required` entry whose `path` does not point to a real file is a dangling-manifest reference; ordering the library before its registration prevents authoring it dangling, but the diff check should still confirm the registered `path` resolves to the authored `schema-graph-rendering.md` (`bun run hooks:verify` may not validate library-manifest path resolution). *Smallest fix:* add "registered `path` resolves to the authored file" to verification. *Verify:* the manifest entry and the file co-exist in the same diff.

One agreement worth pinning for precision: Codex's "skip generic library JSON-LD" (codex.md:15) is correctly *section-scoped* — the suppression drops only `seo-structured-data.md`'s JSON-LD, leaving its meta/OpenGraph/sitemap/robots guidance intact (`seo-structured-data.md:7-9`). We agree; synthesis should keep that scoping explicit so "skip the library" is never read as wholesale.

## Addendum Log

- Initial independent implementation position written from the approved `planning/plan.md` and live host surfaces (`whole-skill-default.md`, `SKILL.md`, `seo-structured-data.md`, `state-machine.json`, `schema-recommendation.md`). Lead execution problem identified: the HALT "binding declared" signal cannot key off the consuming subroutine's manifest because `01p` left `schema_recommendations_path` off `whole-skill-default.md:17-44`; it must derive from the `01p`-landed handoff/blueprint edge. Peer `codex.md` not read (default independent mode).
- Rebuttal addendum written against Codex's independent implementation position (Codex's rebuttal addendum not read). Convergent: no fork opened. Conceded Codex's "skill-contract prose, not executable validator" framing; raised three refinements — preflight must name the concrete `01p` HALT signal (M1), add the scope-agnostic `04s` forward-constraint Codex omitted (M2), verify the new `libraries.required` path resolves (M3).
