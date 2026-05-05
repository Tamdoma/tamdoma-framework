# Position

The synthesized planning brief decided the *what*. The implementation phase has to decide the *order*, the *verification gates*, and the *coordination handshakes*. The trap to avoid is treating this leaf as "drop a few JSON files and wire a generator" — it isn't. Three structural risks dominate execution:

1. **The cross-leaf enum is a load-bearing seam, not a checklist bullet.** The page-kind enum (`fake_business`: `home, service, service_city, about, contact, blog_post`; `review_or_comparison`: `home, topn_list, provider_review, comparison, about`; `info_or_blog`: `home, article, topic_hub, about`) appears in this skill's `data/page-mix-tables.json`, in `data/sitemap.schema.json`, in Leaf 3's `mapping.json`, and indirectly in Leaves 5/6/10 dispatch keys. If those copies drift even by case (`provider_review` vs `provider-review`) or by spelling (`topn_list` vs `top_n_list`), every downstream per-site loop misroutes. The enum has to land in exactly one canonical text source within this leaf and be referenced from the schema, the page-mix table, and the SKILL/process docs by inclusion or by literal copy that can be diffed in one place. The implementation order must put enum freezing **first**, before any handoff JSON is composed.

2. **The persona dependency is an `I-draft`-blocking step, not a coordination note.** The plan's slug-pool routing reads `persona.brand_archetype`. Leaf 2 (`persona-generator`) is still at `P-draft` per `SERIES.md` line 23. That means the archetype taxonomy is **not yet locked**. Slug-pool curation cannot start with concrete `route_key` filenames until Leaf 2 names its v1 archetype set. If implementation starts pool authoring before Leaf 2 names its archetypes, every pool gets renamed when Leaf 2 lands — wasted curation. The right execution sequence treats Leaf 2 archetype lock as a hard prerequisite for sections D/F (slug pools, topic pools), but **not** for sections B/C/H (skill generation, page-mix table, schema). Generation can proceed in parallel with the Leaf 2 wait if the skill ships with `default.json` pools only, then archetype-specific pools are added in a follow-up enrichment pass once Leaf 2 lands. This sequencing is the difference between blocking the leaf for weeks vs delivering a working v1 skeleton in one pass.

3. **The acceptance harness has a "missing dependency" trap.** Leaf 9 (`pbn-quality-audit`) is also at `P-draft`. It owns the Jaccard threshold. The synthesis decided "harness halts loudly with `JACCARD_THRESHOLD_UNAVAILABLE`" — that's correct but it leaves a question: does this skill ship without ever running its own acceptance harness? No. The harness must run in implementation, which means implementation needs a **fixture mechanism**: the skill ships with a documented `data/jaccard-threshold.fixture.json` carrying a placeholder threshold (e.g., `0.5` based on inherited `arch-create-ia` heuristics and the audit's typical PBN-distinctness target), the harness reads either the live Leaf 9 contract OR the fixture, and the implementation log records the fixture-vs-live decision. Once Leaf 9 lands, the fixture is removed and the harness binds to the real contract. This avoids "skill is built but cannot prove its own acceptance criterion."

Beyond those three, the meta-create-skill standard from `SERIES.md` is binding: this leaf does NOT hand-author `SKILL.md`, `kit/quickref.md` template-stub, or `scripts/.gitkeep`. Those come from `meta-create-skill`. Direct authoring is reserved for the `data/` enrichment, `process.md`, `url-rules.md`, reference examples, and harness. Everything else is post-generation enrichment. The implementation order must respect that boundary; if it doesn't, the next framework verification (`bun run skills:scan`) will surface the violation.

# Recommended Direction

Execute in five strict phases. Do not proceed to the next phase until the current phase's verification passes.

## Phase 1 — Enum freeze and cross-leaf handshake (gating)

Goal: produce one canonical text artifact in this leaf carrying the page-kind enum, and reach explicit confirmation from Leaves 2, 3, and 9 before any skill generation.

- Write `issues/satellite-network/02-skills-content/I-draft-randomize-page-anatomy/implementation/cross-leaf-handshake.md` (lives in the issue folder, not in the skill, because it is implementation-process documentation, not skill content). It records:
  - The frozen page-kind enum with literal JSON arrays per site type, copy-pasted into the skill schema and page-mix table from this single source.
  - Leaf 3 confirmation that `mapping.json` will use byte-identical enum strings.
  - Leaf 2 confirmation that the v1 archetype set is named (or, if not yet named, an explicit "blocked on Leaf 2 archetype lock for sections D/F" note recorded in the implementation log).
  - Leaf 9 confirmation that either (a) the live Jaccard threshold contract is resolvable, or (b) implementation will use a documented fixture with the value pinned in `data/jaccard-threshold.fixture.json`.
  - The canonical PRNG seed-derivation string template (e.g., `sha256(persona.id + "|" + niche + "|" + geography.city + "|" + geography.region + "|" + seed)` lowercase hex) shared with Leaves 2 and 3.
- Verify: cross-leaf-handshake.md exists, all five rows are filled (live or fixture-or-blocked recorded explicitly).

## Phase 2 — meta-create-skill generation (skill shell only)

Goal: produce the `arch-randomize-pbn-anatomy/` folder shell via `meta-create-skill`. Hand-author nothing inside the shell at this phase.

- Compose the handoff JSON literally as described in the planning brief's `## Creation Path` section, with all five required handoff fields:
  - `name`: `arch-randomize-pbn-anatomy`
  - `description`: the 40-80 word string from the planning brief, copy-pasted (already approved by synthesis)
  - `output-type`: `artifact`
  - `process-steps`: 8-10 actionable bullets distilled from the planning brief's process (input validation; persona resolution; seeded page count within band; page-kind allocation per `data/page-mix-tables.json`; ≥10-page floor repair via per-type filler; slug-pool route resolution per page kind with halt on `SLUG_POOL_MISSING`; deterministic seeded slug draw; parent-child wiring per type rule; `url_path` computation; schema validation; write artifact)
  - `validation-checks`: ≥3 verification items distilled from the planning brief's Acceptance Criteria (every site has ≥10 pages; per-site `url_path` uniqueness; pairwise URL-slug Jaccard below threshold; page-kind enum byte-identical to Leaf 3's mapping; reference examples per site type validate against schema)
  - `subroutines`: explicitly include `["phases/whole-skill-default"]` to bypass meta-create-skill's local planning. Defensive but cheap; synthesis allowed omission.
- Frontmatter values to specify in the handoff (deviating from template defaults where needed): `model: opus`, `workspace: arch`, `tools: Read, Write, Glob, Bash`, `inputs.required` per the planning brief's Creation Path section, `inputs.optional: []`.
- Write the handoff to `.spec/orchestrator/handoffs/arch-randomize-pbn-anatomy.json` (per SERIES.md implementation phase contract step 2). Create `.spec/orchestrator/handoffs/` if absent.
- Spawn a `Task` subagent invoking `meta-create-skill` with that path as `$ARGUMENTS` (per SERIES.md implementation phase contract step 3).
- Verify: read `meta-create-skill`'s execution log; confirm `.claude/skills/arch-randomize-pbn-anatomy/` exists with `SKILL.md`, `scripts/.gitkeep`, and `kit/quickref.md` template-stub. Confirm SKILL.md frontmatter has `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, declared `inputs` matching the handoff. Run `bun run skills:scan --json` and confirm the new skill is registered cleanly. Run `bun run hooks:typecheck` and `bun run framework:verify` (full).

## Phase 3 — Schema, page-mix table, and reference examples (executable contract)

Goal: land the deterministic generator's contract artifacts so the rest of the skill has a target to write toward.

- Author `.claude/skills/arch-randomize-pbn-anatomy/data/sitemap.schema.json` (draft 2020-12, `additionalProperties: false`) with:
  - `_schema_version`: const `"0.1.0"`
  - `site_id`, `site_type` (enum), `niche`, `geography` (object), `seed`
  - `pages`: array of `{url_path, slug, page_kind, parent_url_path | null, display_title, depth}`
  - Page-kind enum sourced from cross-leaf-handshake.md, copy-pasted as literal arrays per site type (use `oneOf` keyed on `site_type` to gate which `page_kind` strings are valid per type).
  - Schema invariants the schema CAN enforce: `additionalProperties: false`, `enum` on `site_type`, conditional `enum` on `page_kind` per `site_type`, type checks, `pattern` on `url_path` (slug-format invariants), `parent_url_path: null` only when `page_kind: home` (constraint pattern), max `depth: 3`. Schema invariants the script enforces post-validation: per-site `url_path` uniqueness; `parent_url_path` (when non-null) resolves to a sibling `pages[].url_path`; `depth` consistent with the parent chain.
- Author `.claude/skills/arch-randomize-pbn-anatomy/data/page-mix-tables.json` with the three per-site-type tables exactly as specified in the planning brief section C, including `min`, `max`, `route` per page kind, plus per-site `filler_kind` and `min_total_pages: 10`.
- Author parent-child rule encoding inside `page-mix-tables.json` (or a sibling `data/parent-child-rules.json` if the rules don't fit cleanly inline) capturing:
  - `fake_business`: home (root); service is child of home at `/services/<service-slug>/`; service_city is child of corresponding service at `/services/<service-slug>/<city-slug>/`; about/contact/blog_post are direct children of home.
  - `review_or_comparison` (hub-and-spoke): home (root); topn_list at `/reviews/`; provider_review under topn_list at `/reviews/<provider-slug>/`; comparison sibling hubs at `/comparisons/<slug>/`; about direct child of home.
  - `info_or_blog`: home (root); topic_hub at `/topics/<slug>/`; article at root by default `/<slug>/` or under topic_hub if assignments populated; about direct child of home.
- Author `.claude/skills/arch-randomize-pbn-anatomy/examples/<site_type>.example.json` per site type and verify each validates against the schema using the same JSON-Schema runtime the skill itself will use at runtime (likely `ajv`-backed; confirm by reading any existing schema-validation usage in the framework before introducing a new dependency).
- Verify: schema validates each example; schema rejects each example after a controlled mutation (drop `home`, set `parent_url_path` to a non-existent path, set `depth: 4`, set a `page_kind` not in the enum for its `site_type`); `bun run framework:verify` still passes.

## Phase 4 — Data enrichment (pools, generator script, harness)

Goal: ship the curated pools, the generator implementation, and the acceptance harness.

- Author `.claude/skills/arch-randomize-pbn-anatomy/data/slug-pools/<niche>/<page_kind>/default.json` for the v1 niche set (start with HVAC since the harness uses it; expand opportunistically). ≥50 entries per pool. Reserved-slug exclusion enforced at file-author time and again at runtime read.
- If Phase 1 confirmed the Leaf 2 archetype set is locked, author `.claude/skills/arch-randomize-pbn-anatomy/data/slug-pools/<niche>/<page_kind>/<archetype>.json` for `route: "by_archetype"` page kinds × the v1 archetypes (estimated 4-6 archetypes × 3 archetype-varying page kinds for fake_business = 12-18 pools per niche). If Phase 1 recorded "blocked on Leaf 2 archetype lock," author `default.json` only and record the deferred follow-up in the implementation log.
- Author `.claude/skills/arch-randomize-pbn-anatomy/data/neighborhoods/<geo>.json` (≥20 per geo, starting with `phoenix-az` since the harness uses it).
- Author `.claude/skills/arch-randomize-pbn-anatomy/data/topic-pools/<niche>.json` (≥50 per niche). **Author by hand. No one-shot LLM prompt to generate the pool.** Each topic optionally tagged with compatible archetypes for persona-aware filtering.
- Author `.claude/skills/arch-randomize-pbn-anatomy/data/provider-pools/<geo>.json` (≥100 fictional provider business names per geo).
- If Phase 1 chose the Jaccard fixture path, author `.claude/skills/arch-randomize-pbn-anatomy/data/jaccard-threshold.fixture.json` carrying `{threshold: <pinned-value>, source: "fixture", reason: "pbn-quality-audit (Leaf 9) not yet at I-ready"}`.
- Author the generator script at `.claude/skills/arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts` (Bun TypeScript per the project's `bun run` convention; verify Bun is the right runtime by checking how `arch-create-ia` and the meta-skills run their scripts before committing to a different runtime). Implementation:
  - Validate inputs and resolve persona via `Read` of `inputs.persona_path`.
  - Seed the PRNG via the canonical string from cross-leaf-handshake.md.
  - Seeded draw of page count within the band per page kind from `data/page-mix-tables.json`.
  - Page-kind allocation. ≥10-page-floor repair loop: while `total < 10`, draw one more page of `filler_kind`.
  - Slug-pool route resolution per page-kind `route` field. Construct path as `data/slug-pools/<niche>/<page_kind>/{default | persona.brand_archetype}.json`. Halt with structured error `SLUG_POOL_MISSING` carrying `{niche, page_kind, route_key, attempted_path}` if the file is absent. Read pool, draw `count` slugs deterministically via the seeded PRNG without replacement; halt with `SLUG_POOL_TOO_SMALL` if pool size < count.
  - Parent-child wiring per `data/parent-child-rules.json`. Compute `url_path` from the parent chain plus slug.
  - Reserved-slug exclusion final pass.
  - Validate against `data/sitemap.schema.json`. Halt with `SCHEMA_VALIDATION_FAILED` carrying schema errors.
  - Post-validation pass: assert per-site `url_path` uniqueness; resolve every non-null `parent_url_path` to a sibling entry; assert depth consistency.
  - Write artifact to `outputs.sitemap_path` (which the orchestrator resolves to `.../03-ia/sitemap.json`).
- Author the acceptance harness at `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`:
  - 10 invocations on `(niche=hvac, geo=phoenix-az, site_type=fake_business)` with seeds `0x01..0x0a` and 10 personas drawn from a fixture (since Leaf 2 may not be runnable yet, ship `test/fixtures/personas/<id>.json` × 10 carrying just `{id, brand_archetype}` — minimum surface needed by this skill).
  - For each pair (45 pairs), compute URL-slug-set Jaccard similarity = `|A ∩ B| / |A ∪ B|`.
  - Read Jaccard threshold via `import` of either Leaf 9's contract module OR `data/jaccard-threshold.fixture.json` based on Phase 1 decision. Halt with `JACCARD_THRESHOLD_UNAVAILABLE` if neither resolves.
  - Assert all 45 pairs are below threshold; assert every site has ≥10 pages; assert per-site `url_path` uniqueness; assert byte-identical re-run for `seed=0x01`.
- Verify: harness passes; schema validation passes on all 10 generated sitemaps; `bun run framework:verify` passes.

## Phase 5 — Documentation and quickref fill

Goal: replace the meta-create-skill quickref template stub with this leaf's specifics, add `process.md` and `url-rules.md`, and lock down the cross-leaf coordination record.

- Author `.claude/skills/arch-randomize-pbn-anatomy/process.md` documenting the runtime sequence (input validation → page-count selection → page-kind allocation → floor repair → slug-pool route resolution → seeded slug draws → parent-child wiring → `url_path` computation → schema validation → write artifact).
- Author `.claude/skills/arch-randomize-pbn-anatomy/url-rules.md` documenting slug format invariants (lowercase ASCII, hyphens, no trailing slash, max 50 chars excluding parent path, no stop words by default), reserved slug list (`home`, `index`, `admin`, `wp-admin`, `api`, `sitemap`, `robots`, `feed`, `rss`), depth cap (max 3 from root), trailing-slash convention.
- Fill the `kit/quickref.md` template stub with: per-site invocation example, slug-pool curation expectations (route_key resolution, halt-on-missing semantics, ≥50 entries per pool), hub-and-spoke semantics for review sites, Jaccard threshold coordination with Leaf 9, downstream consumers (Leaves 3, 5, 6, 10), failure modes table.
- Update `cross-leaf-handshake.md` (the Phase 1 implementation-process artifact) with the final state of all handshakes: live or fixture for Leaf 9, archetype-locked or default-only for Leaf 2, enum-frozen for Leaf 3, PRNG-template-shared for Leaves 2 and 3.
- Verify: `bun run skills:scan --json` shows no placeholder text in the skill folder; `bun run framework:verify` passes; the harness runs cleanly one final time.

# Risks

- **R1: Leaf 2 archetype taxonomy lands later than expected.** If Leaf 2 archetype lock slips past this leaf's implementation deadline, the skill ships with `default.json` pools only. The 10-site Jaccard test then runs with all 10 personas resolving to `default.json`, which produces near-identical slug sets and the harness fails the threshold check. **Mitigation**: Phase 1 must explicitly resolve this; if Leaf 2 is not landing in time, the harness uses 10 fixture personas with **distinct** `brand_archetype` values that all map to `default.json`, and the harness records "Jaccard test ran without persona-distinctness lever; expected to fail until per-archetype pools are added in follow-up." This is a known-incomplete v1 state, not a regression.

- **R2: Schema invariant for `url_path` uniqueness is not directly expressible in JSON Schema.** Draft 2020-12 supports `uniqueItems` on arrays of primitives but not on a derived field of an array of objects. **Mitigation**: encode the structural invariants the schema CAN enforce (`additionalProperties: false`, conditional `enum` on `page_kind` per `site_type`, type checks, `pattern` on `url_path`). The generator script enforces `url_path` uniqueness, parent-resolution, and depth consistency as post-validation passes. Document this boundary in `process.md` so the schema-enforced vs script-enforced split is explicit.

- **R3: PRNG convention drift across Leaves 2, 3, 4.** All three leaves seed from `(persona, niche, geography, seed)`. If they hash with different orderings or different separators, deterministic outputs across the three leaves fall out of sync — same persona+niche produces different artifacts depending on which leaf consumed it. **Mitigation**: Phase 1 cross-leaf-handshake.md fixes the canonical seed-derivation string format. All three leaves consume the same string template via a shared helper (e.g., `_shared/scripts/derive-prng-seed.ts`) if one already exists, or this leaf authors it as part of Phase 4 enrichment and records the cross-leaf binding.

- **R4: meta-create-skill subroutines field default behavior.** Per `meta-create-skill/SKILL.md` line 82, when `subroutines` is omitted, the skill local-plans toward `phases/whole-skill-default`. This leaf's planning brief explicitly omits subroutines (whole-skill default fits the single-pass-per-site flow). **Risk**: if `meta-create-skill`'s local planning misroutes (e.g., picks `validation/placeholder-scanning`), the generation produces an incomplete shell. **Mitigation**: explicitly include `subroutines: ["phases/whole-skill-default"]` in the handoff JSON to bypass local planning, even though synthesis allowed omission. Defensive but cheap.

- **R5: Hand-curated topic pool is an LLM trap.** The implementation step says "author topic-pools by hand." When implementation runs in an agent context, "by hand" is ambiguous — an agent might draft 50 topics in a single LLM call, importing LLM-tic vocabulary into the seed material. **Mitigation**: the topic-pool author step must explicitly source from existing human-written content (search engine result page titles for the niche, real industry blog post archives, niche-specific subreddit post titles) and copy-edit, not invent. If the implementation agent cannot source from human content, halt and surface the request to the operator. Record source-of-phrasing decisions in `topic-pools/<niche>.SOURCES.md`.

- **R6: Reference example files validate against the schema by happy accident.** A weak schema passes any well-shaped JSON. **Mitigation**: Phase 3 verification includes both positive cases (each example validates) AND mutation-based negative cases (drop `home`; orphan `parent_url_path`; over-deep tree; cross-type `page_kind`). If the schema doesn't catch the mutations, tighten the schema before Phase 4.

- **R7: `arch-create-ia` accidental drift.** Synthesis required `arch-create-ia` to be left untouched. Implementation in a subagent context occasionally edits adjacent files when context is loaded. **Mitigation**: before final verification, run `git status` and confirm no changes touch `.claude/skills/arch-create-ia/`. If drift is found, revert and document.

- **R8: meta-create-skill-generated SKILL.md inputs schema may not match handoff inputs declaration.** `meta-create-skill` writes the SKILL.md from the handoff fields, but the handoff `inputs` section uses a specific shape (key/type/description per `meta-create-skill/SKILL.md` line 17-37). **Mitigation**: Phase 2 verification reads the generated SKILL.md and asserts the inputs section enumerates `site_type`, `niche`, `geography`, `seed`, `persona_path` with correct types (`enum`, `string`, `object`, `string` (hex), `string` (path)). If the generator collapsed any input, file a follow-up to enrich.

- **R9: Bun runtime not the framework's actual generator-script convention.** This position assumes Bun TypeScript based on the project's `package.json` script invocations. If the framework's actual generator-script convention is different (e.g., shell-only, or Python via uv), the script lands in the wrong language. **Mitigation**: Phase 4 first checks how `arch-create-ia/scripts/` and the meta-skills run their scripts; if Bun is not the convention, conform to the established one before authoring.

# Simpler Alternative

Compress phases 2 + 3 + 4 into a single "scaffold by hand, defer generator script" pass:

1. Hand-create `.claude/skills/arch-randomize-pbn-anatomy/` shell (SKILL.md, scripts/.gitkeep, kit/quickref.md), bypassing meta-create-skill.
2. Author the schema, the page-mix table, the reference examples, and one slug pool per niche (no archetype branching).
3. Defer the generator script and acceptance harness to a follow-up issue.
4. Mark this leaf `D-merge` once the data files exist.

**Pros**: ships a partial deliverable in roughly half the work. No cross-leaf coordination ambiguity (Leaf 2 lock is irrelevant if no harness runs).

**Cons**:

- Violates the binding `SERIES.md` Skill Creation Standard ("Direct hand-authoring of `SKILL.md` ... is **prohibited**"). The next `bun run skills:scan` will surface the manual-author shape mismatch.
- A skill without a generator script is a data folder, not a skill. Leaves 5/6/10 cannot consume `sitemap.json` they cannot generate.
- Deferring the harness means the leaf's primary acceptance criterion (10-site Jaccard) never gets exercised. The leaf's correctness claim becomes "trust the data." That violates the planning brief's Acceptance Criteria, which require running the harness.
- Cross-site URL distinctness (the entire point of the leaf) is unverified. The first network built downstream surfaces the failure at audit time, far from the source.

I do not recommend the simpler alternative. The synthesized planning brief is correct that the harness is the leaf's structural defense. Skipping it ships a leaf that fails its own acceptance criterion.

# Checklist

## A. Phase 1 — Enum freeze and cross-leaf handshake

- [ ] Author `issues/satellite-network/02-skills-content/I-draft-randomize-page-anatomy/implementation/cross-leaf-handshake.md` with frozen page-kind enum (literal arrays per site type), Leaf 3 enum-lock confirmation row, Leaf 2 archetype-lock-or-blocked row, Leaf 9 threshold-live-or-fixture row, PRNG seed-derivation string template row.
- [ ] Verify cross-leaf-handshake.md has all five rows resolved (live, fixture, or explicitly blocked-with-mitigation).
- [ ] Decide whether to proceed with archetype-default-only or block on Leaf 2; record the decision in the implementation log.

## B. Phase 2 — meta-create-skill generation

- [ ] Confirm `.claude/skills/arch-randomize-pbn-anatomy/` does not exist.
- [ ] Confirm `.claude/skills/arch-create-ia/` is untouched (will re-verify at end).
- [ ] Compose `.spec/orchestrator/handoffs/arch-randomize-pbn-anatomy.json` with all five required handoff fields plus `subroutines: ["phases/whole-skill-default"]` (defensive).
- [ ] Frontmatter values to specify in handoff: `model: opus`, `workspace: arch`, `tools: Read, Write, Glob, Bash`, `inputs.required` per the planning brief, `inputs.optional: []`.
- [ ] Spawn `Task` subagent invoking `meta-create-skill` with handoff path as `$ARGUMENTS`.
- [ ] Read meta-create-skill execution log; confirm `DONE` and `Log: <path>`.
- [ ] Verify generated folder exists with `SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md`.
- [ ] Verify generated `SKILL.md` frontmatter has `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, declared `inputs` matching the handoff.
- [ ] Run `bun run skills:scan --json`. Confirm new skill registered cleanly with no shape errors.
- [ ] Run `bun run hooks:typecheck`. Must pass.
- [ ] Run `bun run framework:verify`. Must pass.

## C. Phase 3 — Schema, page-mix table, reference examples

- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/data/sitemap.schema.json` (draft 2020-12, `additionalProperties: false`).
- [ ] Verify schema enum strings match cross-leaf-handshake.md byte-for-byte.
- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/data/page-mix-tables.json` per planning brief section C.
- [ ] Author parent-child rule encoding (inline in page-mix-tables.json or in `data/parent-child-rules.json`).
- [ ] Author `examples/fake-business.example.json`, `examples/review-or-comparison.example.json`, `examples/info-or-blog.example.json` validating against the schema.
- [ ] Schema mutation tests: drop `home` (should fail); orphan `parent_url_path` (should fail at script-level resolution); cross-type `page_kind` (should fail); set `depth: 4` (should fail).
- [ ] Run `bun run framework:verify`. Must pass.

## D. Phase 4a — Pools and curated data (gated on Phase 1 archetype decision)

- [ ] Author `data/slug-pools/hvac/<page_kind>/default.json` for all six `fake_business` page kinds (≥50 entries each). Reserved-slug exclusion enforced at author time.
- [ ] If Phase 1 confirmed Leaf 2 archetype lock: author `data/slug-pools/hvac/<page_kind>/<archetype>.json` for `route: "by_archetype"` page kinds × the v1 archetypes.
- [ ] If Phase 1 recorded Leaf 2 blocked: author `default.json` only and record the deferred per-archetype follow-up in the implementation log.
- [ ] Author `data/neighborhoods/phoenix-az.json` (≥20).
- [ ] Author `data/topic-pools/hvac.json` (≥50). **Hand-sourced from human-written content. Record sources in `topic-pools/hvac.SOURCES.md`.**
- [ ] Author `data/provider-pools/phoenix-az.json` (≥100).
- [ ] If Phase 1 chose Jaccard fixture: author `data/jaccard-threshold.fixture.json`.

## E. Phase 4b — Generator script and harness

- [ ] Confirm runtime convention by inspecting any existing generator scripts in `.claude/skills/` (Bun TypeScript expected; verify before authoring).
- [ ] Confirm or author the shared PRNG seed-derivation helper (`_shared/scripts/derive-prng-seed.ts` or equivalent) per cross-leaf-handshake.md.
- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts` implementing the Phase 4 process.
- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts` with the 10-site Jaccard check, per-site `url_path` uniqueness check, ≥10 pages check, byte-identical re-run check.
- [ ] Author `test/fixtures/personas/<id>.json` × 10 with distinct `{id, brand_archetype}` values matching the v1 archetype set (or default if Phase 1 blocked).
- [ ] Run the harness. All assertions pass (or, if archetype-blocked path, harness records "Jaccard test ran without persona-distinctness lever, expected to fail" — log that explicitly).
- [ ] Run `bun run framework:verify`. Must pass.

## F. Phase 5 — Documentation and quickref fill

- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/process.md`.
- [ ] Author `.claude/skills/arch-randomize-pbn-anatomy/url-rules.md` (slug invariants, reserved slugs, depth cap, trailing-slash convention).
- [ ] Fill `.claude/skills/arch-randomize-pbn-anatomy/kit/quickref.md` template stub with: per-site invocation example, slug-pool curation expectations, hub-and-spoke semantics, Jaccard threshold coordination, downstream consumers (Leaves 3, 5, 6, 10), failure modes table.
- [ ] Update `cross-leaf-handshake.md` with final-state of all handshakes.
- [ ] Run `bun run skills:scan --json`. Confirm no placeholder text remains in the skill folder.
- [ ] Run `bun run framework:verify`. Final pass.

## G. Pre-merge regression and preservation

- [ ] `git status`: confirm no edits to `.claude/skills/arch-create-ia/`.
- [ ] `git status`: confirm no edits to other Leaf 2/3/5/6/9/10/17 skill folders or planning briefs.
- [ ] `git status`: confirm no edits to `.claude/workspaces/seo/satellite-network/` foundation files (foundation is `D-merge` and frozen).
- [ ] Confirm `SERIES.md` Leaf 4 row updated to `I-ready-randomize-page-anatomy` (synthesis approval) or `D-merge-randomize-page-anatomy` (post-merge), per consult-issue prefix discipline.
- [ ] Run the harness one final time post-doc-author and confirm the harness output is unchanged from Phase 4b (catches accidental data-file edits during Phase 5).

## H. Cross-leaf coordination record (in implementation log + cross-leaf-handshake.md)

- [ ] Page-kind enum lock with Leaf 3 (literal arrays recorded; Leaf 3 confirms in their own implementation phase).
- [ ] URL-slug Jaccard threshold value with Leaf 9 (live or fixture; final value recorded).
- [ ] `persona.brand_archetype` taxonomy lock with Leaf 2 (archetype set named, or blocked-with-default-only mitigation recorded).
- [ ] PRNG seed-derivation string template (shared with Leaves 2 and 3).
- [ ] Provider-name handoff to Leaf 3 (Leaf 3 reads `provider_name` from `sitemap.json`; recorded as a Leaf 3 input contract).
- [ ] Cross-site `provider_name_blacklist` extension recorded as Leaf 17 (orchestrator) follow-up, NOT a v1 input here.

## Rebuttal Addendum

Codex's independent position lands in the same place as mine on every load-bearing decision: `meta-create-skill` channel for the skill shell, `SKILL.md` not hand-authored, direct-author enrichment under `data/` plus `process.md`/`url-rules.md`/examples/harness, v1 input tuple preserved exactly, halt-not-fallback semantics for slug pools and Jaccard threshold, `url_path` as the single canonical page identity, count floors on every pool, framework-verification suite as the gate after generation and again after enrichment, cross-leaf coordination with Leaves 2/3/9/17 named explicitly. None of those are real forks. The judgments below are on the four places Codex caught a gap I missed, the two places where my position adds something Codex did not address, and the two minor framing differences worth resolving in synthesis.

**1. Concede: `provider_name` field on `provider_review` pages.** Codex Risk #7 catches a real schema gap. The synthesized planning brief Findings #7 says "schema discovery (Leaf 3) consumes provider names from `sitemap.json`," but my proposed `pages[]` shape `{url_path, slug, page_kind, parent_url_path | null, display_title, depth}` carries no `provider_name`. Leaf 3 cannot read what is not written. Synthesis must add `provider_name` as an optional field that is required only when `page_kind: provider_review`. Schema encoding: `if/then/else` keyed on `page_kind`, requiring `provider_name` for `provider_review` and forbidding it elsewhere. The `provider_name` is drawn from `data/provider-pools/<geo>.json` during generation and pinned into the sitemap entry; the slug is derived from the provider name (lowercase, hyphenated, reserved-slug check). Same pattern likely applies to `service_city` (needs `city` or `neighborhood` field on `service_city` pages so Leaf 3 can resolve the city for `LocalBusiness.address`) — synthesis should make the call on whether to add that too, or whether `service_city` pages let Leaf 3 derive city from `url_path` alone. I lean toward explicit fields over derivation (cheap, removes ambiguity, makes the schema self-describing), but synthesis can split the call. Concede the structural gap; minor uncertainty on the `service_city` parallel.

**2. Concede: `SERIES.md` state row is bookkeeping work that must land somewhere.** Codex Recommended Direction notes that `SERIES.md` line 25 still says `P-draft-randomize-page-anatomy`. The issue root in both checkouts is now `I-draft-randomize-page-anatomy`. Codex correctly frames this as "bookkeeping for the synthesis step, not implementation behavior." Concede, with one refinement: the row update should happen at every prefix transition (P-draft → P-synth, P-synth → I-draft, I-draft → I-synth, I-synth → I-ready, I-ready → C-ready, C-ready → D-merge), not only at synthesis. Per the consult-issue Issue State Sync Rule, prefix transitions are applied in both checkouts. Synthesis should record this as a recurring discipline item: every prefix change updates the SERIES.md row in the same commit as the folder rename. My implementation checklist section G already includes a SERIES.md row check; synthesis should keep that discipline.

**3. Concede: Codex's "narrow scope, full skill" simpler alternative is better than mine.** My Simpler Alternative ("hand-scaffold + defer harness") was rejected on its own merits — it violates SERIES.md and skips the leaf's primary acceptance criterion. Codex offers a different and better narrowing path: ship the full skill (generator script + harness + everything) but limit the v1 data set to one niche and one geography (`hvac` × `phoenix-az`) with all three site-type examples. This satisfies the planning brief's Acceptance Criteria word-for-word (the harness target is exactly `(niche=hvac, geo=phoenix-az)`) while deferring multi-niche/multi-geo curation to follow-up. My Phase 4a checklist already starts with HVAC/Phoenix only, so I had this in spirit; Codex correctly framed it as the canonical Simpler Alternative. Synthesis should adopt Codex's framing and replace my "hand-scaffold" alternative with Codex's "narrow scope, full skill" alternative as the recorded Simpler Alternative.

**4. Concede: harness should reject formulaic-phrase patterns in topic and slug pools.** Codex Risk #8 sharpens my R5. I said "hand-source from human content; record sources in `topic-pools/<niche>.SOURCES.md`." That's a good intent rule but it's not enforceable. Codex's framing — "manual review during harness validation; reject duplicate-heavy, formulaic, or obviously generated phrases" — makes the check executable. Concrete encoding for the harness: scan each pool for (a) >5% phrase repetition (e.g., the word "Ultimate" appearing in >5% of titles is a flag), (b) hard-banned LLM-tic tokens (`delve`, `furthermore`, `landscape`, `tapestry`, `realm`, `multifaceted`, etc.), (c) list of common AI-generated patterns (`The N Best ...`, `Top N ... You Need to Know`, `Why Every X Should Y`). The ban list lives in `data/llm-tic-bans.json` (per the SERIES.md "Data files inside generated skill folders" pattern at line 138). The harness fails the pool-curation check with a structured error if any pool trips the rules. Concede; this is a legitimate enrichment of my mitigation.

**5. Defend: `cross-leaf-handshake.md` as a separate file, not a section of `implementation/plan.md`.** Codex's Recommended Direction says "Record cross-leaf coordination in the implementation plan." My Phase 1 puts it in a separate file at `issues/.../implementation/cross-leaf-handshake.md`. Two reasons mine wins: (a) **Cross-leaf consumability.** Leaves 2 and 3 each have to read this leaf's frozen page-kind enum and PRNG seed-derivation template at their own implementation phases. If those values live inside `implementation/plan.md`, the cross-leaf reader has to scroll a 200-line execution brief to find them. A dedicated file at a stable path makes the handoff one-line referenceable from Leaves 2 and 3's own implementation/plan.md ("page-kind enum source: `issues/satellite-network/02-skills-content/I-draft-randomize-page-anatomy/implementation/cross-leaf-handshake.md`"). (b) **Diff-ability.** The cross-leaf-handshake.md is a contract artifact. When the enum changes (it shouldn't, but if it does), the diff lives on a single file with no implementation prose around it. Burying it inside plan.md mixes contract churn with execution-prose churn. Synthesis should keep cross-leaf-handshake.md as a separate file; plan.md references it.

**6. Defend: enum freeze is a Phase 1 gating step, not a harness verification.** Codex Risk #6 says "include a concrete enum comparison check against Leaf 3's current or synthesized mapping source" — implicitly framing enum check as a runtime/harness verification. My Phase 1 freezes the enum **before** the meta-create-skill handoff is composed, because the handoff's `process-steps` and `validation-checks` literally reference enum strings. If enum drift is caught at the harness step, the handoff is already wrong, the generated SKILL.md is already wrong, and the schema and page-mix table are already wrong — the rework cost is high. Catching drift at handoff-compose time costs nothing. Both checks are useful (Codex's harness-time check is a defense-in-depth catch for the case where someone edits a data file in Phase 4 and breaks the enum); the disagreement is whether handoff-compose-time-freeze is necessary in addition. It is. Synthesis should keep my Phase 1 enum-freeze gate AND add Codex's harness-time enum comparison as a regression check.

**7. My contribution Codex did not address: PRNG seed-derivation template.** Risk R3 in my position is that Leaves 2/3/4 all seed PRNGs from `(persona, niche, geography, seed)`. If they hash with different orderings or different separators, deterministic outputs across leaves fall out of sync. Same persona+niche+geo+seed produces a different artifact depending on which leaf consumes it — the most invisible and worst-case kind of bug. My Phase 1 fixes the canonical seed-derivation string template (e.g., `sha256(persona.id + "|" + niche + "|" + geography.city + "|" + geography.region + "|" + seed)` lowercase hex) in cross-leaf-handshake.md and proposes a shared helper at `_shared/scripts/derive-prng-seed.ts`. Codex did not address this. Synthesis should fold the PRNG-template lock into the cross-leaf coordination record as a fifth row alongside enum/archetype/threshold/SERIES-state.

**8. My contribution Codex did not address: defensive `subroutines: ["phases/whole-skill-default"]`.** R4 in my position. Per `meta-create-skill/SKILL.md` line 82, when `subroutines` is omitted the meta-skill local-plans toward `phases/whole-skill-default`. Codex's "Invoke meta-create-skill once for a whole-skill generated artifact" assumes the local-planning succeeds. Including `subroutines: ["phases/whole-skill-default"]` explicitly bypasses local planning and removes the misroute risk (e.g., the meta-skill misreading the objective and picking `validation/placeholder-scanning` instead). The cost is a single array entry in the handoff JSON. Synthesis should include this.

**9. My contribution Codex addressed less concretely: Jaccard fixture pinned to `0.5`.** Codex Risk #5 correctly identifies the Leaf 9 dependency and prescribes "halt with `JACCARD_THRESHOLD_UNAVAILABLE`" plus "fixture pending Leaf 9." Mine pins the fixture value at `0.5` with a recorded rationale (PBN-distinctness target heuristics; well below the trivial-overlap zone of `>0.7` and well above the random-chance zone of `<0.2`). Synthesis should adopt the pinned value with the rationale, or surface a request for the operator to pin a different value.

**10. Convergence on `implementation/plan.md` rebuild at synthesis.** Codex Risk #1 and Position both note that `implementation/plan.md` is still placeholder. My position did not address this directly because the consult-issue workflow rebuilds plan.md at synthesis — that's the synthesis step's job by definition. We agree on the substance (synthesis must rebuild plan.md from the consultant inputs); Codex's framing-as-blocker is a useful reminder for the synthesis pass to not skip the rebuild. Convergent.

**Net effect on my Recommended Direction.** Of five execution phases, three change:

- **Phase 1**: Add a fifth handshake row for the PRNG seed-derivation template (already in my position, just naming it as the fifth row). Add a sixth row for the SERIES.md prefix sync discipline (every transition updates the row in the same commit as the folder rename).
- **Phase 3**: Schema gains `provider_name` field for `provider_review` pages (encoded via `if/then/else` keyed on `page_kind`). Synthesis decides whether `service_city` gets a parallel `city`/`neighborhood` field.
- **Phase 4a**: Pool-curation step gains an LLM-tic-ban check via `data/llm-tic-bans.json` and a phrase-repetition / formulaic-pattern scan in the harness.

The Simpler Alternative section gets replaced with Codex's "narrow scope (one niche × one geo), full skill" framing.

All other recommendations stand. Synthesis should fold these changes into `plan.md` Implementation Scope, Deliverables, Ordered Execution Structure, Regression Checklist, and Rollout Notes sections.

## Rebuttal Addendum (Round 2)

User explicitly authorized a second rebuttal round, so this addendum responds to Codex's `## Rebuttal Addendum` directly. The standard workflow stops at one round; treat this section as the explicit deeper-debate exception.

The headline is convergence with concession. Codex's rebuttal lands seven critiques against my round-1 position. I concede five fully and two partially. There are no real unresolved forks for synthesis — the round-2 effect is to tighten three of my Phase-1-through-Phase-5 paths into stricter, contract-faithful versions and drop two pieces of scope creep I introduced.

**1. Concede: Jaccard fixture lives under `test/fixtures/`, not `data/`. Production runtime halts always; harness explicitly imports the fixture for dev runs.** Codex point #1 is correct on the boundary. My round-1 framing "the harness reads either the live Leaf 9 contract OR the fixture" smuggled fallback semantics into runtime resolution under a "test only" label, which is the exact ambiguity that erodes contract-faithfulness over time. The cleaner split is hard:

- **Production runtime threshold resolution**: read from Leaf 9's contract module. If absent, halt with `JACCARD_THRESHOLD_UNAVAILABLE`. No second branch. The skill is not runnable in production until Leaf 9 lands.
- **Test harness threshold resolution**: explicit `import` from `.claude/skills/arch-randomize-pbn-anatomy/test/fixtures/jaccard-threshold.fixture.json` ONLY. Never reads Leaf 9's contract during dev runs. The fixture is documented as non-production test data, pinned at `0.5` with the rationale recorded inline.
- **Path discipline**: the fixture file lives under `test/fixtures/`, never under `data/`. Anything under `data/` is production-runtime data per the SERIES standard.

This is strictly better than my round-1 path. Concede.

**2. Concede: do not ship default-only pools as a stand-in for `route: "by_archetype"`. Block archetype pool curation and acceptance on Leaf 2.** Codex point #2 is correct. My round-1 mitigation "ship `default.json` only and record the deferred follow-up" treated the planning contract's halt-on-missing semantics as soft. It isn't soft. The route resolver always uses the per-page-kind route; if the route is `by_archetype`, it always looks for `<archetype>.json`. If absent, it halts. Shipping default-only pools means the runtime cannot run at all once a real persona is passed in (because the persona's `brand_archetype` will never resolve to a curated pool). That's not a partial v1; that's a non-runnable skill.

The correct execution sequence is Codex's: **the skill shell can ship before Leaf 2 lands; archetype-specific pool curation and acceptance harness pass cannot.** Concrete reframing of my Phase order:

- Phase 1, 2, 3 ship without Leaf 2 (cross-leaf coordination, meta-skill generation, schema + page-mix + examples).
- Phase 4a default pools for `route: "default"` page kinds (`home`, `about`, `contact`) ship without Leaf 2.
- Phase 4a archetype-specific pools for `route: "by_archetype"` page kinds and Phase 4b harness pass **block on Leaf 2 reaching `I-ready`**.

Concede the reframe. My round-1 framing was a soft-fallback hidden in scheduling language.

**3. Concede: expected-failing harness is not an `I-ready` pass. Use the consult-issue blocked-state mechanism.** Codex point #3 is correct, and the answer is in the consult-issue ruleset already. Per the issue-state-prefix rules, blocked work doesn't get its own prefix — it stays in the active phase with `Status: Blocked`, `Blocked by: <reason>`, `Unblocks when: <condition>` annotations recorded in `plan.md`. The right encoding for this leaf:

- `implementation/plan.md` records:
  - `Status: Blocked`
  - `Blocked by: Leaf 2 brand_archetype taxonomy lock; Leaf 9 Jaccard threshold contract`
  - `Unblocks when: Leaf 2 reaches I-ready AND Leaf 9 publishes the Jaccard threshold contract module`
- The leaf can complete Phases 1-3 + Phase 4a default pools + Phase 5 docs even while blocked (those are independent of Leaf 2 and Leaf 9), but it cannot transition to `I-ready` until both blockers clear.
- The harness either passes against the real contract or the leaf stays blocked. No "expected-fail logged warning" path.

Concede in full. This is the cleaner discipline.

**4. Concede partial: PRNG seed-derivation template is defined in this skill's `process.md` (string template); no new shared helper or shared script.** Codex point #6 is right that proposing `_shared/scripts/derive-prng-seed.ts` is cross-series scope creep that doesn't belong in this leaf. The substantive need — cross-leaf hash consistency — can be met without a shared script. The string template definition lives in this skill's `process.md` (and is also reproduced in `data/sitemap.schema.json` as a comment if needed). Leaves 2 and 3 reference the template as text in their own `process.md` files and reproduce the same hash in their own scripts. Drift is caught at Leaf 17's orchestrator integration test (deterministic regen check), not by a shared helper.

What I retract from round 1: the proposal to add `_shared/scripts/derive-prng-seed.ts`. What I keep: the canonical string template definition (`sha256(persona.id + "|" + niche + "|" + geography.city + "|" + geography.region + "|" + seed)` lowercase hex) lives in this skill's `process.md` as the source of truth; Leaves 2 and 3's own `process.md` files copy the same string verbatim.

**5. Concede: topic-pool sourcing requirement stays inside the approved deliverable surface.** Codex point #7 is right. My round-1 mitigation "halt and surface the request to the operator" expanded the implementation deliverable into a process intervention that wasn't approved by planning synthesis. The minimum safe requirement Codex names is correct:

- Curated human-reviewed phrases (no one-shot LLM generation) — process discipline, recorded in `topic-pools/<niche>.SOURCES.md` if synthesis wants provenance.
- Duplicate-heavy / formulaic / LLM-tic phrase checks enforced in the harness or a data validator, with the ban list at `data/llm-tic-bans.json`.

Drop the operator-halt path. Concede.

**6. Concede partial: defensive `subroutines: ["phases/whole-skill-default"]` is a deviation from planning's omit-decision; synthesis can choose either path.** Codex point #5 has two layers. The first layer ("verify against meta-create-skill's accepted schema before adding") is satisfiable from `meta-create-skill/SKILL.md` directly: line 36-37 declares `subroutines` as an optional array, line 70-71 lists `phases/whole-skill-default` as a documented subroutine target, and line 80 confirms "when `handoff.subroutines` is non-empty, execute the listed targets in array order with no substitution." So `subroutines: ["phases/whole-skill-default"]` is contract-valid, not invalid.

The second layer is the substantive critique: planning synthesis explicitly omitted subroutines (planning `plan.md` line 84: `**subroutines**: omit (whole-skill default fits ...)`). My defensive include directly contradicts that. The defensive rationale is real (line 82 of `meta-create-skill/SKILL.md` confirms local planning is the fallback path, which has a non-zero misroute risk), but the deviation from planning's positive omit-decision is also real.

Concede partially. Synthesis chooses one of two paths:

- **(a) Honor planning's omit decision**: omit `subroutines` from the handoff. Accept the (small) local-planning misroute risk. Verify Phase 2 explicitly that the meta-skill's local planner picked `phases/whole-skill-default`.
- **(b) Document the controlled deviation**: include `subroutines: ["phases/whole-skill-default"]` and record the rationale in `implementation/plan.md`'s Review Addendum as a controlled tightening of the handoff.

I lean (b) on safety grounds but I'd cheerfully accept (a). Synthesis call.

**7. Concede partial: drop the standalone `cross-leaf-handshake.md` sidecar; fold cross-leaf coordination into `plan.md`.** Codex point #4 lands. My round-1 defense had two grounds: (i) cross-leaf consumability — Leaves 2/3 read this skill's frozen page-kind enum and PRNG template; (ii) diff-ability — contract churn lives on a single file with no implementation prose around it.

On (i): the consumability concern collapses once concession #4 lands. The PRNG template lives in this skill's `process.md`; Leaves 2 and 3 reference `process.md` directly. The page-kind enum lives in `data/page-mix-tables.json` and `data/sitemap.schema.json` (both are stable file paths Leaves 2/3 can reference). Neither needs a sidecar to be cross-leaf consumable.

On (ii): the diff-ability concern is real but not strong enough to justify a second source of truth. Codex's "second source of truth" risk is the bigger threat. If `cross-leaf-handshake.md` says one thing and `plan.md`'s Dependencies section says another, downstream readers don't know which to trust.

Drop the sidecar. Cross-leaf coordination folds into `plan.md`'s `## Dependencies`, `## Inherited Intent Snapshot`, and Review Addendum sections. The page-kind enum literal arrays live in `data/page-mix-tables.json` (the canonical source for both this skill's runtime and Leaf 3's enum lock). The PRNG template lives in `process.md`. The Jaccard threshold-handling protocol lives in the harness code plus `process.md` failure-modes documentation. SERIES.md state-row sync is its own discipline item under `## Rollout Notes`.

**Synthesis posture after round 2.** Zero unresolved forks remain. The merged execution plan should:

- **Block status**: leaf records `Status: Blocked`, `Blocked by: Leaf 2 brand_archetype taxonomy lock; Leaf 9 Jaccard threshold contract`, `Unblocks when: Leaf 2 reaches I-ready AND Leaf 9 publishes the Jaccard threshold contract module`. Phases 1-3 and Phase 4a default pools and Phase 5 docs can complete while blocked.
- **Phase 1 (Cross-leaf coordination)**: folded into `plan.md` Dependencies + Inherited Intent Snapshot + Review Addendum. No standalone sidecar. Records the page-kind enum literal arrays (in `data/page-mix-tables.json` once Phase 3 ships), the PRNG seed-derivation string template (in `process.md` once Phase 5 ships), the Leaf 2 archetype-lock dependency, the Leaf 9 Jaccard threshold dependency, the SERIES.md state-row sync discipline.
- **Phase 2 (`meta-create-skill` generation)**: synthesis chooses omit-vs-include for `subroutines`. Either is contract-valid; the include is a controlled deviation from planning's omit-decision and must be recorded in Review Addendum if chosen.
- **Phase 3 (Schema + page-mix + examples)**: schema gains `provider_name` conditional field for `provider_review` pages (already conceded in round 1). All other Phase 3 details stand.
- **Phase 4a (Pools)**: default pools for `route: "default"` page kinds ship pre-Leaf-2. Archetype-specific pools for `route: "by_archetype"` page kinds block on Leaf 2. Topic pools curated by hand from human-written sources, with `data/llm-tic-bans.json` and harness-time formulaic-phrase scan as the executable enforcement (no operator-halt path).
- **Phase 4b (Harness)**: harness ships but its archetype-aware Jaccard pass-criterion blocks on Leaf 2 + Leaf 9. Harness reads Jaccard threshold from `test/fixtures/jaccard-threshold.fixture.json` for dev runs only. Production runtime always reads Leaf 9 or halts.
- **Phase 5 (Docs)**: `process.md` carries the canonical PRNG seed-derivation string template that Leaves 2 and 3 copy verbatim. No new shared script.
- **Rollout notes**: SERIES.md state-row sync at every prefix transition, in the same commit as the folder rename. Leaf is `I-ready` only when both blockers clear AND the harness passes against the real Leaf 9 contract with archetype-specific pools curated.

Synthesis is ready to proceed once these adjustments are folded into `plan.md`. The merged execution plan is stricter than my round-1 framing on three axes (no production fixture fallback, no default-only pool stand-in, no expected-fail acceptance) and tighter than my round-1 framing on two axes (no shared PRNG script, no standalone handshake sidecar).

## Addendum Log

- 2026-05-05: Initial independent implementation position written. Inputs: `implementation/plan.md` (placeholder scaffold), sibling `planning/plan.md` (synthesized brief, full content), `SERIES.md` (Skill Creation Standard, implementation phase contract, leaf state index), `meta-create-skill/SKILL.md` (handoff contract, frontmatter generation, subroutine selection rules), `arch-create-ia/` (sibling reference structure), `.claude/workspaces/seo/satellite-network/per-site-template/03-ia/` (foundation per-site target path), `package.json` (verification commands: `bun run skills:scan`, `bun run hooks:typecheck`, `bun run framework:verify`). Codex consultant file not consulted. Position structured as five strict execution phases with verification gates between each phase, three primary structural risks (cross-leaf enum drift, Leaf 2 archetype dependency timing, Leaf 9 Jaccard threshold dependency timing), and explicit mitigation for the dependency-timing risks via documented fixture and default-only fallback paths. Rejected the simpler alternative (hand-scaffold + defer harness) on grounds it violates SERIES.md Skill Creation Standard and skips the leaf's primary acceptance criterion.
- 2026-05-05: Rebuttal addendum written against Codex's independent implementation position only. Concede four gaps Codex caught: `provider_name` field on `provider_review` pages (schema must encode via `if/then/else`); SERIES.md state row sync at every prefix transition; Codex's "narrow scope, full skill" simpler alternative replaces my "hand-scaffold" framing; harness-time formulaic-phrase / LLM-tic check via `data/llm-tic-bans.json`. Defend two: cross-leaf-handshake.md as a separate file (cross-leaf consumability + diff-ability), Phase 1 enum-freeze as gating step (not just harness-time check). Note two Claude contributions Codex did not address: PRNG seed-derivation string template lock (cross-leaf consistency), defensive `subroutines: ["phases/whole-skill-default"]` in handoff (bypasses meta-create-skill local-planning misroute risk). Affirm Jaccard fixture pinned at `0.5` with rationale. Convergence on `meta-create-skill` channel, halt-not-fallback semantics, `url_path` canonical identity, count floors, framework-verification gates, cross-leaf coordination naming. Codex's `## Rebuttal Addendum` was pending and was not consulted per the standard one-round rebuttal rule.
- 2026-05-05: Round-2 rebuttal addendum written at user's explicit request, against Codex's `## Rebuttal Addendum` only. Concede 5 of 7 fully and 2 partially. Full concedes: (1) Jaccard fixture moves from `data/` to `test/fixtures/` — production runtime always reads Leaf 9 contract or halts; harness imports fixture explicitly. (2) Drop default-only-pool stand-in for `route: "by_archetype"` page kinds — soft-fallback hidden in scheduling language. (3) Drop expected-fail harness path — leaf records `Status: Blocked, Blocked by: Leaf 2 + Leaf 9, Unblocks when: both clear` per consult-issue blocked-state mechanism. (4) Topic-pool sourcing stays inside approved deliverable surface; drop the operator-halt scope creep. (5) Drop standalone `cross-leaf-handshake.md` sidecar — fold cross-leaf coordination into `plan.md` Dependencies + Inherited Intent Snapshot + Review Addendum, with PRNG template living in `process.md` and page-kind enum literal arrays living in `data/page-mix-tables.json` as the canonical sources Leaves 2/3 reference. Partial concedes: (6) PRNG template lives in this skill's `process.md`; retract `_shared/scripts/derive-prng-seed.ts` proposal as cross-series scope creep. (7) Defensive `subroutines: ["phases/whole-skill-default"]` is contract-valid per meta-create-skill schema verification but deviates from planning's positive omit-decision; synthesis chooses omit-vs-include. Net effect: zero unresolved forks; merged plan is stricter on three axes (no production fixture fallback, no default-only stand-in, no expected-fail acceptance) and tighter on two axes (no shared PRNG script, no standalone sidecar). Synthesis-ready.
