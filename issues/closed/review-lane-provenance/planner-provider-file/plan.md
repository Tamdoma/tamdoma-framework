# Plan: planner-provider-file (synthesis, debate off)

Direct synthesis from brief.md + design.md (state.yaml `debate: "no"`). No positions/rebuttals exist. Design wins on conflict; none found (one interpretation recorded in D4/D9 notes).

Credentials: none (brief). No `.env` check required.

## Read-first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`, `learnings/LESSONS.md`
- History: `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` (`bun test` needs `./` prefix), `learnings/history/2026-09-18-plan-named-fixture-sibling-file.md` (each case grepped in its named fixture), `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` (reports under the `leaf=` folder, never the worktree `issues/`)
- Live: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, `data/sitemap.schema.json`, `data/page-mix-tables.json` (read-only), `data/parent-child-rules.json` (read-only), `test/acceptance.test.ts`, `SKILL.md`, `kit/quickref.md`, `process.md`, `examples/review-or-comparison.example.json`
- Live: `.claude/workspaces/seo/blueprints/satellite-network.md`, `.claude/workspaces/seo/satellite-network/phase-input-map.json`, `runbook.md`, `scripts/orchestrator-wrapper.ts`, `scripts/satellite-ledger.ts` (config type), `examples/satellite-network-config.example.json`, `schemas/satellite-network-config.schema.json` (site/client/geography/`picker_seed` fields)
- Live: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`expectedPhases`), `.claude/hooks/tests/orchestrator-wrapper.test.ts`

## Decisions

- D1: `providers_path` is a required handoff input for every `site_type` (contract uniformity, wrapper always supplies it), but the file is read only when `site_type` is `review_or_comparison`. Non-review sites ignore its contents. Mirrors the existing qa-pool conditional-load pattern; an inactive file (`active: false`, `geographies: []`) must not halt partner/info/qa sites.
- D2: For review sites, provider load + validation runs at the top of `buildPages`, after count resolution and before every other pool load. Order: read file → shape-validate (D6) → active gate → geography select (D7) → record/order/evidence/slug/size validation (D3) → slice. Guarantees halt codes before any write and before unrelated pool crashes (e.g. a missing-geography run for Tucson halts `PROVIDER_GEOGRAPHY_MISSING`, never ENOENT on a neighborhoods file).
- D3: Halt assignment, all as `SitemapGenerationError` before any page is built or written: `PROVIDERS_SCHEMA_INVALID` for shape violations and invariant violations (names not unique case-insensitively; `order` not a duplicate-free permutation of provider names; `order[0]` not exactly `client.name`; provider set missing exactly one `client.name` record; `evidence` not exactly one finite-number entry per provider name; stable sort of evidence by `value` under `direction` not deep-equal to `order`; client value not strictly best under `direction`; `criterion` in {`google_rating`,`google_review_count`} with any null in that field); `PROVIDER_GEOGRAPHY_MISSING` when no `Geography` matches or the file is inactive, details naming the city; `PROVIDER_POOL_TOO_SMALL` when `order` sliced to the resolved `provider_review` count is shorter than that count; `PROVIDER_SLUG_COLLISION` when two sliced names slugify to one slug. Slug comparison uses the unchanged `slugify`.
- D4: `provider_review` names are `ranking.order.slice(0, resolvedProviderReviewCount)` in order; slugs stay `slugify(name)`; the slug-pool load/draw is skipped for `provider_review` only (all other kinds unchanged; `page-mix-tables.json` and slug-pool files untouched per exclusion). Every `topn_list` page carries `providers` equal to the full `ranking.order` (brief criterion 2 verbatim, not the sliced prefix). Client-first follows from D3 `order[0]` validation; acceptance asserts the first `provider_review` `provider_name` equals `client.name`.
- D5: `sitemap.schema.json` gains a `providers` property (string array, `minItems` 1) plus a `topn_list` if/then/else conditional mirroring `provider_name`; `validateSitemap` gains the mirror script checks (missing on `topn_list`, unexpected elsewhere).
- D6: New `data/providers.schema.json` owns structural shape via Ajv (top-level `network_id`/`active`/`client`/`geographies`, `Sourced`/`Fact`/`Ranking`/`Evidence` objects, `observed_at` `YYYY-MM-DD` pattern). Top-level fields are required even when inactive; per-geography invariants live in TypeScript (D3), not the schema.
- D7: Geography selection is exact string equality `geography.city === target_city`. No normalization, no `region`/`country` role, no splitting of `"City, ST"` forms.
- D8: `ia-handoff-inputs` follows the existing build/resolve pattern: `buildIaHandoffInputs(config, siteId, siteRoot, networkId)` plus `resolveIaHandoffInputs`, registered in `handoffInputResolvers` with the usage string extended. Field sources: `site_type` = `config.sites[]` entry verbatim (missing site halts `SATELLITE_SITE_NOT_FOUND`); `niche` = `config.client.industry.toLowerCase()`; `geography` = `{ city: site.target_city` verbatim, `region: config.geography.region`, `country: config.geography.country }`; `seed` = `config.picker_seed ?? config.network_id` (mirrors `pick-ds.mjs` fallback); `persona_path` = `join(siteRoot, '01-persona', 'persona.json')`; `providers_path` = `join(networkArtifactRoot(networkId), '00-network', 'providers.json')` (design verbatim). The 4-arg build signature is the minimal divergence: `providers_path` needs the network root, which `siteRoot` alone cannot supply.
- D9: `phaseInputPaths` resolves entries starting with `00-network/` against `networkArtifactRoot(networkId)` (one prefix branch plus import). Required: `per-site-ia` mixes a site-relative entry (`01-persona/persona.json`) with a network-relative entry (`00-network/providers.json`), so no single root satisfies both under the current join logic, and the brief pins the literal entry. Without this, `decidePhaseRun` for `per-site-ia` throws on a missing path. Side benefit: `per-site-persona` hashing works regardless of which root the caller passes. This is required-by-feature wrapper work, not an unrelated edit.
- D10: Extend `SatelliteNetworkConfig` in `satellite-ledger.ts` with `client: { industry: string }`, `geography: { region: string; country: string }`, `picker_seed?: string` (optional: absent from the schema `required` list), and `site_type: string` on site entries. Required for the D8 resolver to typecheck. No non-test constructors of this interface exist (only `readSatelliteConfig` casting parsed JSON), and the example-config-backed fixture already carries every added field.
- D11: `phase-input-map.json` `per-site-ia` becomes exactly `["01-persona/persona.json", "00-network/providers.json"]`. The three `03-ia/site-tree.json` entries (`per-site-design-system`, `per-site-schema-discovery`, `per-site-authority-links`) are renamed to `03-ia/sitemap.json` per Held (A): `grep -rn "site-tree\.json" .claude/` proves no consumer reads that name, while `arch-discover-page-schema` and `write-network-link-plan` consume `sitemap_path` and the design-system satellite route references neither.
- D12: Blueprint wiring only: `satellite-network.md` `per-site-ia` skill → `arch-differentiate-satellite-anatomy`; `test-satellite-network-blueprint.ts` `expectedPhases` row 53 same; `runbook.md` row 3 skill cell same with the note reworded to generating `03-ia/sitemap.json`. `arch-create-ia` untouched.
- D13: Fixture set (exact files per case): `test/fixtures/providers.json` (two geographies; positive city Phoenix with 8-name order headed by the client and one punctuated name; second city proving selection is ignored), `test/fixtures/providers-undersized.json` (Phoenix order length 3, below the `provider_review` floor of 5, so the halt is draw-independent), `test/fixtures/providers-inactive.json` (`active: false`, `geographies: []`). Missing-geography reuses `providers.json` with a non-matching city (no new file). Duplicate/collision/schema-invalid variants are inline temp mutants of the loaded positive fixture. Positive case uses Phoenix so the pre-existing unconditional neighborhoods load needs no change (out of scope).
- D14: `data/provider-pools/` is deleted outright. Only readers are `generate-sitemap.ts` and `acceptance.test.ts`, both rewritten here (`grep -rln "provider-pools"`).
- D15: `skill-dependencies.yaml` needs no regeneration: it derives from `produces` entries, and this leaf adds an input, not a `produces` entry.

## Needed interfaces

- `GenerateInput` gains `providers_path: string`; `SitemapPage` gains `providers?: string[]`.
- New planner-side types: `ProvidersFile`, `Geography`, `Provider`, `Sourced<T>`, `Fact`, `Ranking`, `Evidence`, exactly per the design literal.
- New `IaHandoffInputs { site_type: string; niche: string; geography: { city: string; region: string; country: string }; seed: string; persona_path: string; providers_path: string }`.
- D10 `SatelliteNetworkConfig` additions.

## File checklist (ordered)

Planner files map to brief criteria C1 (read/validate/select/order/client-first), C2 (`topn_list.providers` + schema), C3 (delete pools, size/collision/schema halts pre-write), C4 (byte-identical + acceptance cases); wiring files to C5 (blueprint/enumeration/runbook/map/wrapper/phase-input test); C6 is the verification gate.

1. `data/providers.schema.json` (new) — structural shape for D6 — C1, C3.
2. `scripts/generate-sitemap.ts` — D1/D2/D3/D4 provider pipeline, D5 script checks — C1, C2, C3, C4.
3. `data/sitemap.schema.json` — D5 `providers` property + conditional — C2.
4. `data/provider-pools/` — delete (D14) — C3.
5. `test/fixtures/providers.json`, `providers-undersized.json`, `providers-inactive.json` (new, D13) — C1, C3, C4.
6. `test/acceptance.test.ts` — drop provider-pool floor/smell refs; add `providers_path` to every `generateSitemap` and CLI-handoff call site (mirror persona path handling); add selection/order/client-first/`topn_list.providers`/undersized/inactive/missing-geography/punctuation-slug/collision/duplicate/byte-identical-review cases; add `providers` mutants — C1, C2, C3, C4.
7. `examples/review-or-comparison.example.json` — `providers` on every `topn_list` page (else schema require fails `validateExamples`) — C2.
8. `.claude/workspaces/seo/blueprints/satellite-network.md` — D12 skill cell — C5.
9. `.claude/workspaces/seo/satellite-network/runbook.md` — D12 row 3 — C5.
10. `.claude/workspaces/seo/satellite-network/phase-input-map.json` — D11 — C5.
11. `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — D10 type extension — C5.
12. `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — D8 resolver + D9 prefix branch — C5.
13. `.claude/hooks/tests/orchestrator-wrapper.test.ts` — six-field compose test, resolve test, `ia-handoff-inputs` CLI test, missing-site halt test, `per-site-ia` map-entries assertion, `decidePhaseRun` `per-site-ia` hash test with a real site root (proves D9) — C5.
14. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — D12 row 53 — C5.

Docs affected, one line each:

- `SKILL.md` (agent): add `providers_path` to required inputs and update Input, Step 1, Step 5, and Validation Checklist for six inputs, ordered provider draw, and `topn_list.providers`.
- `kit/quickref.md` (agent): update Invocation, Review IA, and Failure Modes for the provider file, ordered draw, and the four halt codes.
- `process.md` (agent): update runtime sequence and failure-modes table for provider validation order and new halts.
- `runbook.md` row 3 (human operator): name the planner skill and the `03-ia/sitemap.json` output.
- `satellite-network.md` (human/operator manifest): `per-site-ia` names the planner skill.

## Acceptance criteria

- AC1 (C1): Review run on `providers.json` selects by exact `target_city`, emits `provider_review` pages in `ranking.order` with `provider_name` set, client first; no match or inactive file halts `PROVIDER_GEOGRAPHY_MISSING` naming the city.
- AC2 (C2): Every `topn_list` page carries `providers` deep-equal to the full `ranking.order`; schema declares and enforces it.
- AC3 (C3): No `data/provider-pools/`; short order halts `PROVIDER_POOL_TOO_SMALL`; dangling/duplicate/colliding names halt `PROVIDERS_SCHEMA_INVALID`/`PROVIDER_SLUG_COLLISION`; all before any write.
- AC4 (C4): Repeated runs byte-identical (`JSON.stringify` equal); acceptance covers two-geography selection, undersized, inactive, and clean punctuation slug.
- AC5 (C5): Blueprint, enumeration test, runbook row 3, and map entry name the planner path; `ia-handoff-inputs` prints the six named inputs; phase-input test asserts the entries.
- AC6 (C6): The three verification commands below pass.

## Worked scenario

Network `chicago-hvac-2026-q2`, site `site-3` (`review_or_comparison`, `target_city` Oak Park). `buildIaHandoffInputs` yields `niche` `hvac`, `geography` `{ city: "Oak Park", region: "Illinois", country: "US" }`, `seed` `chicago-hvac-2026-q2`, plus canonical persona/providers paths. Planner selects the Oak Park geography, resolves a `provider_review` count of 6, emits the first 6 ordered names with the client first, sets full 8-name `providers` on each `topn_list`, and repeats byte-identically. Same run with city Evanston halts `PROVIDER_GEOGRAPHY_MISSING` naming Evanston.

## Verification

- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/`
- `bun run test:satellite-network-blueprint`
- `bun run hooks:parity && bun run contracts:verify`
- `bun run hooks:typecheck` and `bun run skills:typecheck` (resolver, type extension, planner script)
- `grep -rn "provider-pools" .claude/` returns only history (no live refs); `grep -rn "site-tree\.json" .claude/` returns nothing
- End-to-end: real `generate-sitemap.ts` CLI run on `test/fixtures/providers.json` via a handoff, leaving the sitemap at `.temp/planner-provider-file/sitemap.json`, asserting client-first order and `topn_list.providers`

## Open limitation

L1: The planner enforces `observed_at` format but not recency; stale ranked data still plans. Freshness is the writer's responsibility (the phase provider-dossier adds).

## Shared-file notes (rebase, not dependencies)

Dependencies: none. `orchestrator-wrapper.ts` also gains a resolver from content-weave-ban-inputs and a rule from provider-dossier; `phase-input-map.json` and the blueprint are also touched by provider-dossier and layout-plan-retirement. Whoever merges second rebases. Runtime order is guaranteed by the blueprint phase provider-dossier adds.

## Implementation notes (2026-09-22)

- N1 (refines D13): every name in each fixture `order` must slugify uniquely under the unchanged `slugify` (lowercase, `[^a-z0-9]+` to `-`, trim, 50 chars); the punctuated name must not collide with another sliced name. Verified by test assertion, not by eye.
- N2 (refines D8/D13 tests): the new `decidePhaseRun` `per-site-ia` test must write both `00-network/providers.json` under the network artifact root and `01-persona/persona.json` under the site root before hashing; the existing `writeFixture` writes neither.
- N3 (refines verification): run `bun run skills:scan` after the SKILL.md frontmatter edit to catch shape drift early.
- N4 (refines file 6): the CLI handoff test copies the providers fixture into the temp dir and references it exactly like `persona_path`; no outside-temp absolute paths in handoff JSON.
