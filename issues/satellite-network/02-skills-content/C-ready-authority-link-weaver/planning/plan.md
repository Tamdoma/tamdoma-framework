# Planning — Authority Link Weaver

## User Intent Snapshot

- **Requested change**: Author the per-site link-payload planner for the satellite-network blueprint. The skill consumes `(sitemap, persona, geography, niche, client_url, link_payload_config, anchor_distribution, network_anchor_used_so_far, exact_match_anchor_pool, dilutor_count_range, seed)` and emits two artifacts per site: `04-content/dilutors.json` (per-page list of 2-4 verified non-niche local-authority outbound URLs, count seeded per page within the configured range) and `04-content/link-plan.json` (one client link per page assigned to either footer OR body position — never both — with body-position pages selected so the network-wide body share lands near the configured rate; per-page `cross_links: []` orchestrator hook; per-site `anchor_summary` block). Live verification of every dilutor candidate — fresh or pool-sourced — goes through the global `browser-core` skill (CDP `navigate` + `eval` + `network`).
- **Outcome sought**: Every page in every site of every network ships with a concrete link plan that satisfies four invariants simultaneously: (a) every page has exactly one client link, deterministically assigned to either footer or body position — never both — so outbound-pattern uniformity is broken at the per-page level; (b) the body-position share across each network sits within tolerance of `body_link_rate_per_site` (~40% by default), with the remaining pages receiving footer-position client links; (c) every page has between `dilutor_count_range.min` and `dilutor_count_range.max` dilutor links (default `[2, 4]`) to non-competing local authorities, count seeded deterministically per page, all live-verified during the current invocation; (d) anchor distribution across the network sits within 5pp of the configured 60/25/10/5 (branded / partial-match / naked / exact-match) target.
- **Why this matters now**: This is the fourth batch-02 content leaf and the only one that needs live network access. It defends the "outbound gravity" footprint risk (seed line 291: "All outbound links converge on the client" → mitigated by 2-4 dilutors per page from non-competing local authorities) AND the per-page outbound-pattern uniformity risk (every page having both a footer-to-client and possibly a body-to-client is itself a uniformity signal — randomizing dilutor count per page and constraining each page to footer-XOR-body for the client breaks both patterns). It depends on persona generator (anchor text picks branded forms from `persona.business_name`), `randomize-page-anatomy` (per-page targets), foundation (link payload config schema). It is consumed by `content-weaver` (which actually inserts the planned links into Markdown) and by `pbn-quality-audit` (which halts the network on missing or unverified dilutor links and on anchor-distribution drift).
- **Constraints and exclusions**: No edits to `browser-core` — call it via the unified adapter at `~/.claude/skills/browser-core/scripts/browser-core.mjs`. No edits to `write-content` — sibling skill, not subroutine extension. No edits to `content-weaver` or `pbn-quality-audit` in this leaf. No actual link insertion (lives in `content-weaver`). No real-time WebSearch caching — every per-site invocation pulls fresh dilutor candidates per the seed (line 269: "sourced fresh per build"). The skill consumes `network_anchor_used_so_far` from the orchestrator and emits a per-site `anchor_summary`; it does not own or mutate the canonical network running totals (Leaf 17 owns those).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer one new sibling skill that calls `browser-core` and `WebSearch` directly over carving link-planning into `write-content`. Prefer a curated per-geo authority pool fallback over an LLM-driven retry loop. Prefer deterministic deficit/quota anchor allocation over probabilistic gap-steering. Prefer per-page seeded randomization (dilutor count, client-link position) over uniform per-page values to reduce footprint without adding tunable knobs.
- **Decision trigger**: This synthesized planning brief is approval-ready. The implementation phase consultants inherit it as their phase brief.

## Scope

**In scope**

- New skill folder `.claude/skills/write-network-link-plan/` generated through `meta-create-skill` (the skill is partitioned, so the partitioned-skill template applies); enrichment files direct-authored after generation.
- Per-page dilutor count randomization: each page draws an integer count from the configured `dilutor_count_range` (default `{min: 2, max: 4}`) via `sha256(page_slug|seed)` mod `(max − min + 1) + min`. The per-page count is fully deterministic for a given seed but varies across pages within a site, so the site's outbound-link cardinality pattern is irregular instead of uniform.
- Site-level dilutor candidate sourcing: over-source candidates from seed-rotated query templates in `dilutor-queries.json` with target count `(max + headroom) × page_count` (e.g., `~50-60` candidates for a 10-page site at `max=4`) → niche-keyword filter → live-verify survivors via `browser-core` → assemble a verified site-level authority pool → allocate per-page dilutor sets sized to the per-page count with duplicate avoidance.
- Curated per-geo authority pool at `authority-pools/<geo>.json` (≥20 entries per supported geo, each tagged `last_verified` for curation hygiene). Pool entries are candidate sources only; every emitted dilutor — fresh or pool — must pass the same niche filter and live `browser-core` verification during the current invocation. Hard halt with `INSUFFICIENT_AUTHORITIES` when neither fresh sourcing nor pool can supply at least the per-page dilutor count for every page.
- Deterministic deficit/quota anchor allocator: each page receives exactly one client link, so `planned_site_total = total_pages`. Derive per-anchor-type quotas via largest-remainder rounding against `(target_share × planned_total) − used_so_far`, then deterministically shuffle assigned types onto the per-page client-link slots via `sha256(link_id|seed)`. Emit a per-site `anchor_summary` so Leaf 17 can fold it into running totals.
- Per-page link plan: exactly one client link per page, deterministically assigned to either `footer` or `body` position. Body-position pages selected as `round(body_link_rate_per_site × total_pages)` slugs from the body-eligible set; remaining pages receive footer-position client links. Per-page dilutor count drawn from `dilutor_count_range`. Per-page `cross_links: []` orchestrator hook.
- Two artifacts: `04-content/dilutors.json` and `04-content/link-plan.json`. Both validate against draft 2020-12 schemas with `additionalProperties: false`.
- Editorial-justification protocol with `content-weaver`: each body-position page carries a `body_link_planning` record (`target_slug`, `suggested_anchor`, `suggested_anchor_type`, `context_hint`); `content-weaver` may refuse on missing-natural-sentence; orchestrator (Leaf 17) re-invokes this skill with `excluded_slugs: [...]` so the refused page swaps to footer-position and a different eligible page absorbs the body slot, up to a documented re-invocation budget (default cap: 3 per site). On exhaustion, this skill emits a structured `BODY_LINK_TARGET_UNSATISFIED` error to the orchestrator, which surfaces it to `pbn-quality-audit` (Leaf 9) for halt-or-warn-with-explicit-operator-override decisioning. No silent body-vs-footer share drift.
- Browser-core preflight: before consuming any WebSearch quota, the skill calls `browser-core` via `--self-check` (or equivalent availability probe). If preflight fails, emit `BROWSER_CORE_UNAVAILABLE` immediately with no WebSearch traffic.
- Acceptance harness under `test/`: a fixture that proves a known authority URL passes verification, a contrived `*-hvac-*` URL fails the niche filter, the per-page dilutor count distributes uniformly across `[min, max]` over a 100-page sample, the body-vs-footer split lands on `round(rate × total_pages)` exactly per site, the deficit allocator hits the configured anchor distribution exactly across a network-sized sample, and two runs with identical inputs produce byte-identical artifacts (modulo `verified_at` timestamps and WebSearch result ordering).

**Out of scope**

- Edits to `.claude/skills/write-content/` and its subroutines.
- Edits to global `browser-core/` skill.
- Edits to `content-weaver` (Leaf 10) or `pbn-quality-audit` (Leaf 9).
- The actual Markdown link insertion (lives in `content-weaver`).
- Cross-site cross-linking (`mesh` / `daisy_chain`) — deferred to orchestrator (Leaf 17). This skill emits `cross_links: []` on each page record; the orchestrator post-populates.
- Anchor-distribution enforcement at audit time (lives in `pbn-quality-audit`); this skill steers via deficit allocation, but Leaf 9 is the halt-gate.
- Drip-content link refresh (lives in batch 05's drip skill).
- Halt-or-warn policy on `BODY_LINK_TARGET_UNSATISFIED` — that decision lives in `pbn-quality-audit`, not here.

## Non-Goals

- Do not invent a "link relevance scorer" beyond the niche-keyword filter. Verification is binary (live + non-niche + non-empty title) — no fuzzy authority scoring.
- Do not cache dilutor URLs across network builds. The seed mandates fresh sourcing per build.
- Do not include the client URL in `dilutors.json` — the client link is the body/footer payload tracked separately in `link-plan.json`.
- Do not retry verification beyond a documented retry budget per candidate (default: 1 retry on transient `WebSocketDroppedError` / `ConnectionRefusedError` from `browser-core`; 0 retries on `ActionFailedError` indicating the page itself is broken).
- Do not silently degrade when `content-weaver` exhausts the re-invocation budget. Emit a structured error and let the audit decide.
- Do not own canonical network running totals. The skill consumes them and emits a per-site summary; the orchestrator integrates.

## Deliverables

1. `.claude/skills/write-network-link-plan/SKILL.md` — generated by `meta-create-skill` from a composed handoff JSON. The handoff fields are documented in the Creation Path section below; nothing in this skill's `SKILL.md` is hand-authored at the entrypoint level.
2. `.claude/skills/write-network-link-plan/scripts/.gitkeep` — generated.
3. `.claude/skills/write-network-link-plan/kit/quickref.md` — generated as a template stub, then filled in with: per-site invocation, browser-core preflight setup, fallback-pool curation expectations, deficit-allocator coordination with the orchestrator's `network_anchor_used_so_far`, two-leaf editorial-justification protocol with `content-weaver`.
4. `.claude/skills/write-network-link-plan/dilutor-queries.json` — 7+ category templates (city government, chamber of commerce, public library, weather service, university, parks/rec, local news) with `<geo.city>` / `<geo.region>` placeholders.
5. `.claude/skills/write-network-link-plan/authority-pools/<geo>.json` — curated per-geo pool, ≥20 entries per supported geo, each tagged `last_verified` (curation metadata only; not a substitute for current-invocation verification).
6. `.claude/skills/write-network-link-plan/dilutors.schema.json` — draft 2020-12 strict schema for `04-content/dilutors.json`.
7. `.claude/skills/write-network-link-plan/link-plan.schema.json` — draft 2020-12 strict schema for `04-content/link-plan.json`, including per-page `cross_links: []` and per-site `anchor_summary`.
8. `.claude/skills/write-network-link-plan/process.md` — process kit: input → preflight (`browser-core` first, then WebSearch quota gate) → site-level over-source → niche filter → live-verify → assemble verified site pool → per-page allocation with duplicate avoidance → fallback to authority pool when site pool is undersized → body-link page selection → deficit/quota anchor allocation → write artifacts → emit `anchor_summary`.
9. `.claude/skills/write-network-link-plan/anchor-distribution.md` — documented deterministic deficit/quota allocator: largest-remainder rounding from `(target_share × planned_total) − used_so_far`, with the open question of whether `planned_total` is `planned_network_client_link_total` (orchestrator-supplied) or computed greedily from the current site's planned link count against `network_anchor_used_so_far`.
10. `.claude/skills/write-network-link-plan/niche-filter.md` — documented niche-keyword filtering: how `niche` derives a stop-list (e.g., `niche=hvac` → `[hvac, heating, cooling, air conditioning, furnace, ac repair, ...]`); how the filter rejects candidates whose URL/title/H1 contains any stop-word; operator-override mechanism via per-network `niche_stopwords_override`.
11. Reference examples: one `04-content/dilutors.json` and one `04-content/link-plan.json` per site type that pass validation against the schemas.
12. Acceptance harness under `test/`: live `httpbin.org/status/200` verification, contrived niche-keyword rejection, deficit-allocator distribution check, determinism check.

## Inputs Reviewed

- Parent seed: `issues/P-draft-seo-satellite-network-blueprint.md` lines 211-241 (per-site filesystem `04-content/dilutors.json` and `link-plan.json`), 261-275 (Link Payload Semantics), 280-294 (footprint risk register row "Outbound gravity"), 454-463 (this leaf's spec).
- Global skill `~/.claude/skills/browser-core/SKILL.md` — CDP control path (`navigate`, `html`, `eval`, `snapshot`, `network`) with structured error surface (`ChromeNotFoundError`, `ConnectionRefusedError`, `WebSocketDroppedError`, `CDPProtocolError`, `ActionFailedError`). Unified adapter entrypoint at `~/.claude/skills/browser-core/scripts/browser-core.mjs`.
- Existing skill `.claude/skills/write-content/SKILL.md` — heavyweight content writer for real-business scopes (PLB/SAB/B2B/B2C/ECOMMERCE) with scope-detection branches, brand-voice ingestion, and unit-execution mode. Reference for `write-*` frontmatter shape only; not a target for subroutine extension.
- Sibling content-batch leaf 4 `P-draft-randomize-page-anatomy` planning brief — defines `sitemap.json` page enumeration that this skill iterates.
- Sibling content-batch leaf 2 `P-draft-persona-generator` planning brief — defines `persona.business_name`, which feeds branded anchor sampling (60% of all client links network-wide).
- Foundation leaf — `pbn-network-config.json` carries `link_payload`, `anchor_distribution`, `cross_link_mode`, and (new for this leaf) `dilutor_count_range` (replaces single-int `authority_dilutor_count_per_page`), `body_link_excluded_kinds`, `niche_stopwords_override`, and `exact_match_anchor_pool`. The synthesis flags these for foundation confirmation; if missing or in the legacy single-int form, the implementation phase coordinates the foundation update. Note: under the footer-XOR-body model, `footer_link_rate_per_site` is no longer a meaningful config knob (every page that is not body-position is footer-position by construction) and should be removed if present.
- Skill Creation Standard in `SERIES.md` — establishes that partitioned skills are generated through `meta-create-skill`, not hand-written at the entrypoint level.
- Local skill-shape contract at `.claude/workflow/skill-shape-contract.md` — confirms `discovery/`, `connectors/`, `prep/`, `validation/` as recognized partitions for this skill's subroutines.

## Judge Synthesis

This planning brief went through three rounds: independent positions from both consultants, one rebuttal addendum each, and one user-requested rebuttal-of-rebuttal from Claude. The synthesis below reflects the net resolved state.

**What both sides agreed on from the start.**

- New sibling skill at `write-network-link-plan/`, not a `write-content` extension. `write-content` is a heavyweight production copywriter for real-business scopes; coupling PBN-only constraints to it pollutes a stable surface.
- Skill name: `write-network-link-plan`. Says what the artifact does, fits the `write-*` family, avoids the ambiguity of `write-link-payload` (which could mean planning or placement).
- Generated via `meta-create-skill` with a partitioned-skill handoff (subroutines: `discovery/source-dilutor-candidates`, `connectors/browser-core-verify`, `prep/select-eligible-pages`, `prep/anchor-allocator`, `validation/preflight`); enrichment files direct-authored after generation.
- Skill-local `dilutor-queries.json` and `authority-pools/<geo>.json`. Pools are skill-specific knowledge, not foundation-shared.
- Live verification through the global `browser-core` unified adapter. No edits to the global skill.
- One-way planning contract from this skill to `content-weaver`. The two-leaf protocol is: this skill emits planning records, `content-weaver` may refuse, orchestrator re-invokes with `excluded_slugs`.
- Cross-linking deferred to Leaf 17. This skill ships `cross_links: []` as an orchestrator hook.
- Niche filter applies to URL, title, and H1 only — never body text. Body-text false positives would reject too many real authorities.
- Determinism contract excludes `verified_at` timestamps and WebSearch result ordering, but is otherwise byte-identical for identical inputs.

**Where Codex sharpened the brief and Claude conceded.**

1. **Authority pools are candidate pools, not trusted output.** Pool entries enter the same niche-filter + live-verify pipeline as fresh WebSearch candidates and emit only after passing both during the current invocation. `last_verified` in the pool file is curation hygiene only — never a substitute for the current `browser-core` check. The `source: "fresh" | "pool"` field on emitted dilutors records provenance, not trust level. Both classes are equally verified at emit time.

2. **Anchor allocation is deterministic deficit/quota, not gap-steered weighted random.** With ~14 client links per 10-page site against a 5pp tolerance, a single unlucky weighted draw can blow the per-site contribution to the network total, and small networks (3-5 sites) can drift past tolerance before later sites can correct. The deficit/quota allocator computes the site's planned client-link count, derives per-anchor-type quotas via largest-remainder rounding against `(target_share × planned_total) − used_so_far`, then deterministically shuffles assigned types onto individual link slots via `sha256(link_id|seed)`. This preserves determinism and gives Leaf 9 a tighter audit target.

3. **Body-link target count is computed against `total_pages`, not `eligible_pages`.** A 10-page site with `home`/`about`/`contact` excluded must still emit `round(0.4 × 10) = 4` body links, not `round(0.4 × 7) = 3`. Exclusions tell the skill *where* body links may land; they must not silently lower the *configured volume*. If `target > eligible_count`, the skill halts with `INSUFFICIENT_BODY_LINK_PAGES` rather than degrading silently.

4. **Site-level authority pool first, then per-page allocation.** Page-by-page WebSearch is wasteful (the same city/chamber/library URLs surface for every page query) and creates an implicit duplicate-avoidance burden. The synthesized pipeline over-sources ~25-30 candidates once at site level, niche-filters and live-verifies them once, assembles a verified site authority pool (target ≥ `2 × page_count` unique URLs), then allocates per-page dilutor pairs from the pool with deterministic seeded queue order and duplicate avoidance. Fallback to `authority-pools/<geo>.json` only when the verified site pool is undersized after fresh sourcing.

5. **`cross_links` lives on each page record, not at top level.** Cross-link targets attach to specific source pages, so the orchestrator needs the per-page slot to know which page hosts each inter-site link. Schema records `{slug, footer, body, cross_links: []}` per page.

6. **Re-invocation exhaustion behavior is structured-error-to-audit, not soft-warning-and-continue.** When `content-weaver` refuses replacement pages until the re-invocation budget is exhausted, this skill emits `BODY_LINK_TARGET_UNSATISFIED` with `{site_id, configured_target, achieved_count, refused_slugs}`. The orchestrator does not silently continue — it surfaces the error to `pbn-quality-audit`, which decides halt-vs-warn based on a network-level threshold or explicit operator override. The 3-re-invocation cap survives; only the post-cap behavior changed. This was the one substantive fork that survived all three rounds; Claude conceded in the rebuttal-of-rebuttal because soft-warn-and-continue violates the global rule against success-shaped error handling.

7. **State ownership is consume-and-summarize, not own-and-mutate.** This skill consumes `network_anchor_used_so_far` from the orchestrator and emits a per-site `anchor_summary` block in `link-plan.json` (counts of branded/partial/naked/exact actually allocated this site). The orchestrator (Leaf 17) sums it into the next invocation's `network_anchor_used_so_far`. The skill is stateless about cross-site totals.

**Where Claude sharpened the brief and Codex agreed (or did not push back).**

8. **Browser-core preflight ordered before WebSearch quota burn.** Pre-flight `browser-core` with `--self-check` (or equivalent) BEFORE the first WebSearch call so a missing `--remote-debugging-port` Chrome doesn't waste WebSearch quota across ~25-30 site-level candidate searches. Codex's checklist required `browser-core` availability but did not lock the ordering; the synthesis locks it.

9. **Re-invocation budget cap of 3.** Neither original Recommended Direction capped the editorial-justification re-invocation loop. Without a cap, repeated `content-weaver` refusals could loop indefinitely. The synthesis caps at 3 re-invocations per site by default; on exhaustion the structured error from #6 fires.

10. **Exact-match anchor source declared as `exact_match_anchor_pool: string[]`.** Exact-match represents only ~5% of network-wide anchors (~7 per 10-site network), so a single `client_primary_keyword` would repeat across the network. A 3-5 phrase pool gives variance without losing exact-match semantic intent.

**One open implementation-contract item remains.**

- Whether the orchestrator passes `planned_network_client_link_total` (an exact integer summing client links across every site the network will build) into this skill, OR whether the skill falls back to a greedy deficit allocator using only `network_anchor_used_so_far` plus the current site's planned link count.
- The exact path is strictly stronger (the deficit allocator becomes deterministic against the network total, not just the running prefix). The greedy path is operationally simpler and only requires data Leaf 17 already maintains. Note: under the footer-XOR-body model `planned_network_client_link_total` simplifies to `sum(total_pages_per_site)` since each page contributes exactly one client link.
- This is implementation-phase work, not a planning fork. Both consultants agreed it can be resolved in implementation. Recorded under Decision Framing → Open Items.

**Post-synthesis user-driven scope adjustment.**

After synthesis the user added two footprint-reduction adjustments that this brief now integrates throughout:

1. **Per-page dilutor count is randomized within `dilutor_count_range` (default `[2, 4]`)**, seeded per page, instead of fixed at 2 for every page. Outbound-degree uniformity is itself a graph-shape signal independent of which URLs are chosen; randomizing the count per page breaks that signal while preserving full determinism.
2. **Each page receives exactly one client link in either footer or body position — never both.** The original "footer everywhere + body on 40% of pages" model meant 60% of pages had one client link and 40% had two, which is itself a uniform pattern. Footer-XOR-body makes per-page client-link cardinality uniform-at-one but the position varies, eliminating both the every-page-has-footer signal and the 40%-have-double-client-link signal. The body-vs-footer share still targets `body_link_rate_per_site` (~40%) at the network level via deterministic seeded selection.

Together these adjustments reduce three footprint signals (per-page dilutor count uniformity, every-page-has-footer-to-client uniformity, 40%-of-pages-have-both-footer-and-body uniformity) at zero loss of contractual rigor. They flow through Findings 5-9, Decision items 15-16, foundation-coordination items, the schema shape, and the acceptance harness.

## Decision

Adopt the synthesized scope, deliverables, and detailed checklist below. The implementation phase consultants inherit this brief; their independent positions cover the implementation-contract item above plus the meta-create-skill handoff JSON composition.

Locked decisions:

- **Reuse strategy**: New sibling skill at `.claude/skills/write-network-link-plan/`. `write-content`, `content-weaver`, `pbn-quality-audit`, and `browser-core` are all left untouched.
- **Skill name**: `write-network-link-plan`.
- **Scaffolding ownership**: `meta-create-skill` generates `SKILL.md`, `scripts/.gitkeep`, and `kit/quickref.md` template-stub. Implementation-phase direct-authors only the enrichment files.
- **Dilutor query templates**: Skill-local at `dilutor-queries.json`.
- **Authority pool ownership**: Skill-local at `authority-pools/<geo>.json`. Pool entries are candidate sources; every emitted dilutor passes current-invocation verification regardless of source.
- **Sourcing pipeline**: Site-level over-source → niche filter → live-verify → assemble verified site pool → per-page allocation with duplicate avoidance → pool-fallback only when site pool is undersized → halt with `INSUFFICIENT_AUTHORITIES` if both pathways fail.
- **Per-page dilutor count**: Seeded random integer drawn from `dilutor_count_range` (default `{min: 2, max: 4}`) via `sha256(page_slug|seed) mod (max − min + 1) + min`. Site-level over-source target sized to `(max + headroom) × page_count` so worst-case allocation is satisfiable from one verified pool.
- **Client-link position model**: Each page receives exactly one client link, in either `footer` or `body` position — never both on the same page. Body-position count: `round(body_link_rate_per_site × total_pages)`. Body-vs-footer assignment is a deterministic seeded pick from the body-eligible page set; remaining pages receive footer-position links.
- **Anchor allocator**: Deterministic deficit/quota with largest-remainder rounding and seeded shuffle, over `planned_site_total = total_pages`. No probabilistic weighting.
- **Body-link target math**: `round(body_link_rate_per_site × total_pages)`. Halt with `INSUFFICIENT_BODY_LINK_PAGES` if `target > eligible_count`.
- **Body-link page-selection exclusion list**: Owned by this skill (defaults: `home`, `about`, `contact`). Operators override per-network via `body_link_excluded_kinds` in `pbn-network-config.json`.
- **Editorial-justification protocol**: Two-leaf with `content-weaver`, capped at 3 re-invocations. On a refused body-position page, the orchestrator re-invokes with `excluded_slugs` so the refused page swaps to footer-position and another eligible page absorbs the body slot. On budget exhaustion the skill emits structured `BODY_LINK_TARGET_UNSATISFIED` to `pbn-quality-audit`. No silent body-vs-footer share drift.
- **Cross-linking**: Deferred to Leaf 17 via per-page `cross_links: []` orchestrator hook.
- **State ownership**: Consume `network_anchor_used_so_far`, emit per-site `anchor_summary`. Leaf 17 owns running totals.
- **Preflight ordering**: `browser-core` self-check before any WebSearch call.
- **Exact-match anchor source**: `exact_match_anchor_pool: string[]` declared as a required input (3-5 phrase pool recommended).

Open for implementation phase:

- Whether `planned_network_client_link_total` is passed by the orchestrator (exact deficit allocator) or the skill runs greedy deficit allocation against the running prefix only.

## Findings

1. **`browser-core` is the right verification path.** Per the seed (line 269): "verified live by `browser-core`." The global skill provides exactly the CDP operations needed: `navigate <url>` (load the candidate), `eval <target> 'document.title'` (title for niche filter and emission), `network <target>` (confirm no 4xx/5xx). Errors are typed (`ConnectionRefusedError`, `WebSocketDroppedError`, etc.), so retry logic is precise (1 retry on transient socket errors; 0 on `ActionFailedError`). The skill invokes the unified adapter via `Bash`. Preflight via `--self-check` runs before any WebSearch call so a missing Chrome doesn't burn quota.

2. **Niche filter is the highest-correctness sub-component after verification.** A dilutor that's "in the niche" defeats the entire defense. Stop-words are derived per-niche (HVAC: heating, cooling, AC, furnace, air conditioning, HVAC). Filter applies to candidate URL, page title, and H1 only — never body text. False positives (rejecting a real authority for an incidental niche keyword in an unrelated context) are tolerable as long as the verified site pool meets `2 × page_count`; false negatives (a niche-adjacent URL slipping through) are not, so the filter is strict on URL/title/H1 matches. Operator override via `niche_stopwords_override` in `pbn-network-config.json` for niches whose default stop-list rejects too aggressively.

3. **Authority pool entries are candidate sources, not trusted output.** WebSearch quality varies by geo (Phoenix, Austin, Denver have strong authority results; Bisbee, Marfa, Aspen do not), so per-build sourcing legitimately yields fewer than `2 × page_count` verified candidates after filter for some geographies. The fallback pool fills that gap — but every pool entry passes the same niche filter and the same live `browser-core` verification during the current invocation as fresh WebSearch candidates. `last_verified` in the pool file is curation metadata to help the audit flag stale pools, not a substitute for the current check. Emitted dilutors carry `source: "fresh" | "pool"` for provenance only.

4. **Site-level allocation beats per-page sourcing on cost, duplicates, and footprint.** A 10-page site needs up to `4 × 10 = 40` dilutor slots under the randomized count model. Per-page WebSearch would issue ~10 query batches each returning the same handful of city/chamber/library URLs, then dedupe page-by-page. The site-level pipeline issues one over-sourced query batch (~50-60 candidates with headroom for a 10-page site at `max=4`), niche-filters and live-verifies once, then allocates per-page sets deterministically with duplicate avoidance. This cuts WebSearch quota by an order of magnitude, cuts `browser-core` calls similarly, and explicitly diversifies which authority each page links to.

5. **Anchor distribution is a network-level invariant; allocation is deterministic deficit/quota over `total_pages` client links.** Under the footer-XOR-body model each page carries exactly one client link, so a 10-page site has 10 client links (not 14), and a 10-site network has ~100 (not ~140). 60/25/10/5 across 10 links is impossible by integer rounding alone, so the distribution is enforceable only across the network total. The skill computes `planned_site_total = total_pages`, derives per-anchor-type quotas via largest-remainder rounding against `(target_share × planned_total) − used_so_far`, then deterministically shuffles assigned types onto the per-page client-link slots via `sha256(link_id|seed)`. The exact-vs-greedy variant of `planned_total` (orchestrator-supplied vs running prefix only) is the one open implementation-contract item.

6. **Body-vs-footer position assignment is a deterministic seeded split.** Body-position count: `round(body_link_rate_per_site × total_pages)`. Eligible-for-body set: pages whose `page_kind not in body_link_excluded_kinds and slug not in excluded_slugs`. Default exclusions: `home` (already most-linked-to), `about` (low natural body density), `contact` (no editorial body). Default inclusions: `service`, `service_city`, `provider_review`, `comparison`, `topn_list`, `article`, `blog_post`, `topic_hub`. The skill deterministically picks `body_count` slugs from the eligible set; those receive body-position client links, the remaining `total_pages − body_count` pages receive footer-position client links. If `body_count > eligible_count` the skill halts with `INSUFFICIENT_BODY_LINK_PAGES`. The seed's "~40% of pages" remains an against-total-pages invariant.

7. **Per-page dilutor count randomization breaks outbound-link-cardinality uniformity.** A network where every page emits exactly 2 outbound non-niche authority links is detectably uniform on outbound-degree alone (a graph-shape signal independent of which URLs are chosen). Drawing `dilutor_count[page] = sha256(slug|seed) mod (max − min + 1) + min` from the configured `[2, 4]` default range randomizes per-page outbound degree while preserving full determinism. The site-level authority pool over-sources to `(max + headroom) × page_count` so even worst-case (every page draws `max`) is satisfiable from one verified pool. The audit (Leaf 9) verifies the network's per-page count distribution against the configured range as part of its halt-gate checks.

8. **Footer-XOR-body per page eliminates the most-uniform client-link pattern.** Under the original "footer everywhere + body on 40%" model, 60% of pages carry exactly one client link (footer only) and 40% carry exactly two (footer + body). The cardinality and position pattern itself is a footprint signal: every page outbound-points to the client at minimum once via footer, and 40% do so twice. Under footer-XOR-body, every page carries exactly one client link, but the position (footer vs body) varies per page. The total client-link count drops from `total_pages × 1.4` to `total_pages × 1.0`, the average outbound-to-client ratio drops, and per-page outbound shape is no longer uniform.

9. **Editorial-justification refusal is a two-leaf contract with structured-error escalation.** Body-position pages carry `body_link_planning` records with `target_slug`, `suggested_anchor`, `suggested_anchor_type`, `context_hint`. `content-weaver` may refuse on missing-natural-sentence; the orchestrator re-invokes with `excluded_slugs` so the refused page swaps to footer-position and another eligible page absorbs the body slot. Re-invocation budget is capped (default 3 per site). On exhaustion, this skill emits `BODY_LINK_TARGET_UNSATISFIED` with `{site_id, configured_target, achieved_count, refused_slugs}`; the orchestrator surfaces it to `pbn-quality-audit`, which decides halt-vs-warn based on a network-level threshold or explicit operator override. No silent body-vs-footer share drift.

10. **State ownership is consume-and-summarize.** The skill is stateless about cross-site totals. It consumes `network_anchor_used_so_far` and emits a per-site `anchor_summary` block in `link-plan.json`. The orchestrator (Leaf 17) sums summaries into the next invocation's running totals. The audit (Leaf 9) verifies the network total within 5pp tolerance.

11. **Cross-linking is deferred to the orchestrator via a per-page hook.** Cross-linking modes (`mesh` / `daisy_chain`) are off by default but available. They require knowledge of all sites in the network, which breaks site-level statelessness. The skill emits `cross_links: []` on each page record; if `cross_link_mode != off`, Leaf 17 post-processes by reading every site's `link-plan.json` and inserting the appropriate inter-site links. The per-page slot tells the orchestrator exactly which page hosts each cross-link.

## Decision Framing

Resolved in synthesis (no further debate):

1. ~~Reuse strategy~~ → sibling skill.
2. ~~Skill name~~ → `write-network-link-plan`.
3. ~~Dilutor query templates location~~ → skill-local.
4. ~~Fallback pool ownership~~ → skill-local.
5. ~~Anchor allocator algorithm~~ → deterministic deficit/quota with largest-remainder rounding and seeded shuffle.
6. ~~Body-link page-selection exclusion list location~~ → this skill (with operator override via `pbn-network-config.json`).
7. ~~Editorial-justification protocol~~ → two-leaf with capped re-invocation, structured-error escalation on exhaustion, no silent under-delivery.
8. ~~`cross_links` placement~~ → per-page record.
9. ~~State ownership~~ → consume-and-summarize.
10. ~~Pool emission trust~~ → all emitted dilutors live-verified during current invocation regardless of source.
11. ~~Body-link target math~~ → `round(rate × total_pages)`, halt on `INSUFFICIENT_BODY_LINK_PAGES`.
12. ~~Sourcing pipeline shape~~ → site-level over-source then per-page allocation.
13. ~~Preflight ordering~~ → `browser-core` self-check before WebSearch.
14. ~~Exact-match anchor source~~ → `exact_match_anchor_pool: string[]` declared input.
15. ~~Per-page dilutor count~~ → seeded random integer drawn from `dilutor_count_range` (default `[2, 4]`).
16. ~~Client-link position model~~ → footer XOR body per page; never both. Body share targets `body_link_rate_per_site` against `total_pages`.

Open for implementation phase:

- **Anchor allocator's `planned_total` source**: orchestrator-supplied `planned_network_client_link_total` (exact deficit) vs greedy deficit against running prefix only. Both consultants flagged this as resolvable in implementation phase. The implementation phase contract MUST commit to one path and document the rationale. Note: under the footer-XOR-body model `planned_network_client_link_total` simplifies to `sum(total_pages_per_site)` since each page contributes exactly one client link.

Foundation-coordination items (flag for foundation synthesis if not already present):

- `pbn-network-config.schema.json` carries `link_payload`, `anchor_distribution`, `cross_link_mode`, `body_link_excluded_kinds`, `niche_stopwords_override`, and `exact_match_anchor_pool`.
- `pbn-network-config.schema.json` REPLACES `authority_dilutor_count_per_page: integer` (single value) with `dilutor_count_range: {min: integer, max: integer}` (default `{min: 2, max: 4}`); flag for foundation synthesis if it currently encodes the single-integer form.
- `link_payload` semantics shift from "footer everywhere + body on rate" to "one client link per page, body-position share targets `body_link_rate_per_site`." Foundation copy and any downstream readers must reflect the new model.

## Detailed Checklist

### A. Inventory and reuse

- [ ] Confirm `.claude/skills/write-network-link-plan/` does not exist anywhere in the worktree or main checkout before generation.
- [ ] Confirm global `~/.claude/skills/browser-core/` is installed and the unified adapter responds to `--self-check`.
- [ ] Confirm sibling skill `write-content/SKILL.md` frontmatter shape and tool declarations as a reference only.
- [ ] Confirm `pbn-network-config.schema.json` (foundation Leaf 1) declares `link_payload` (with `body_link_rate_per_site` and `body_link_excluded_kinds`), `anchor_distribution` (with `branded`, `partial_match`, `naked`, `exact_match` summing to 1.0), `dilutor_count_range` (with `min` and `max` integers, default `{min: 2, max: 4}`), `cross_link_mode`, `niche_stopwords_override`, `exact_match_anchor_pool`. If any are missing — including the rename of `authority_dilutor_count_per_page` (single int) to `dilutor_count_range` (range) and the removal of `footer_link_rate_per_site` (no longer relevant under footer-XOR-body) — flag for foundation synthesis.

### B. Skill scaffolding (via `meta-create-skill`)

- [ ] Compose the `meta-create-skill` handoff JSON with the fields enumerated in the Creation Path section.
- [ ] Spawn a Task subagent invoking `meta-create-skill` with the partitioned-skill template (the subroutines list is non-empty: `discovery/source-dilutor-candidates`, `connectors/browser-core-verify`, `prep/select-eligible-pages`, `prep/anchor-allocator`, `validation/preflight`).
- [ ] Verify the generated `SKILL.md` matches the handoff frontmatter: `name`, `description`, `version: 0.1.0`, `_schema_version: 0.1.0`, `model: opus`, `tools: Read, Write, Bash, WebSearch`, `output-type: artifact`, `workspace: writing`, `context: fork`, `allowed-tools: [Read, Write, Bash, WebSearch]`, `disable-model-invocation: true`, `argument-hint: [handoff-json-path]`.
- [ ] Verify `scripts/.gitkeep` and `kit/quickref.md` template-stub were generated.
- [ ] Confirm the generated skill declares `inputs.required`: `sitemap_path`, `persona_path`, `geography`, `niche`, `client_url`, `link_payload_config` (carrying `body_link_rate_per_site` and `body_link_excluded_kinds`), `anchor_distribution`, `network_anchor_used_so_far`, `exact_match_anchor_pool`, `dilutor_count_range`, `seed`.
- [ ] Confirm `inputs.optional`: `excluded_slugs`, `authority_pool_override`, `planned_network_client_link_total` (when the implementation-phase decision adopts the exact deficit path).
- [ ] Confirm `outputs`: `dilutors_path` (must end in `04-content/dilutors.json`), `link_plan_path` (must end in `04-content/link-plan.json`).

### C. Site-level dilutor sourcing (replaces per-page sourcing)

- [ ] Direct-author `dilutor-queries.json` listing query templates per category (city government, chamber of commerce, public library, weather service, university, parks/rec, local news), each with `<geo.city>` / `<geo.region>` placeholders.
- [ ] Compute per-page dilutor counts before sourcing: for each `page in sitemap.pages`, set `dilutor_count[page.slug] = sha256(page.slug|seed) mod (max − min + 1) + min` where `min` and `max` come from the input `dilutor_count_range`. The site's total dilutor demand is `sum(dilutor_count[page.slug] for all pages)`.
- [ ] Issue site-level WebSearch using seed-rotated query selection across the categories. Target candidate count: `(max + headroom) × page_count` (e.g., for a 10-page site at `max=4` with headroom factor ~1.5x, target ~50-60 candidates) so the verified pool covers worst-case demand even after filter and verification attrition.
- [ ] Apply the niche-keyword stop-list filter to each candidate's URL (`url.toLowerCase()`); for survivors, fetch via `browser-core` and filter on `document.title` and H1 if retrievable.
- [ ] Live-verify each filtered candidate via `browser-core navigate <url>` → `eval <target> 'document.title'` → `network <target>` (confirm no 4xx/5xx) → record verified URL + title.
- [ ] Assemble the verified site authority pool. Required minimum: `sum(dilutor_count[page.slug] for all pages)` unique verified URLs. If the pool falls short, fall back to `authority-pools/<geo>.json` deterministic seeded picks; pool entries pass the same niche filter and live verification before joining the site pool.
- [ ] If the combined site pool is still short of the per-site dilutor demand after fallback, halt with structured error `INSUFFICIENT_AUTHORITIES` carrying `{site_id, geography, page_count, dilutor_demand, fresh_count, pool_count}`.
- [ ] Allocate per-page dilutor sets from the site pool using a deterministic seeded queue. Each page receives exactly `dilutor_count[page.slug]` URLs. Duplicate avoidance: each URL appears at most once across the site's pages until the pool would be exhausted, at which point reuse is allowed but tracked in the audit summary.
- [ ] Mark each emitted dilutor with `source: "fresh" | "pool"` (provenance only — both classes are equally verified) and `verified_at: <ISO timestamp>`.

### D. Niche filter

- [ ] Direct-author `niche-filter.md` documenting the algorithm and seed-niche stop-word lists for each canonical niche the seed mentions (HVAC, plumbing, dental, legal, roofing, landscaping).
- [ ] Stop-list applies to `url.toLowerCase()`, `title.toLowerCase()`, retrieved H1 if present. Body text is explicitly out of scope to avoid false positives.
- [ ] Document operator-override mechanism: per-network `niche_stopwords_override` in `pbn-network-config.json`.

### E. Anchor allocator (deficit/quota, deterministic)

- [ ] Direct-author `anchor-distribution.md` documenting the deficit/quota allocator:
  - Compute `planned_site_total = total_pages` (each page contributes exactly one client link under the footer-XOR-body model).
  - Define `planned_total` = orchestrator-supplied `planned_network_client_link_total` if provided, else greedy fallback (current site's `planned_site_total` plus `network_anchor_used_so_far` summed across types).
  - Per-anchor-type target count for this site: largest-remainder rounding of `(target_share × planned_total) − used_so_far`, clamped non-negative, then re-normalized so the per-site quotas sum to `planned_site_total`.
  - Per-link assignment: deterministic shuffle of the assigned-type list onto the per-page client-link slots (one slot per page), keyed by `sha256(page.slug|seed)`. The position (footer vs body) of each slot is independently determined by the body-vs-footer split in Section F; anchor type and position are orthogonal.
- [ ] Branded anchor pool: derived from `persona.business_name` (variants like `"Acme HVAC"`, `"Acme"`, `"Acme HVAC's website"`).
- [ ] Partial-match anchor pool: persona-aware natural phrases that include 1+ niche keywords (e.g., `"trusted heating partner"`, `"our neighborhood cooling specialists"`).
- [ ] Naked anchor pool: bare URL forms (`https://client.example.com`, `client.example.com`).
- [ ] Exact-match anchor pool: from the input `exact_match_anchor_pool: string[]` (3-5 phrases recommended at the network config level).
- [ ] Per-link record stores both `anchor_type` and `anchor_text` in `link-plan.json`.
- [ ] Emit per-site `anchor_summary` block in `link-plan.json`: `{branded: <count>, partial_match: <count>, naked: <count>, exact_match: <count>}`. The orchestrator sums these into the next invocation's `network_anchor_used_so_far`.

### F. Page-list iteration & client-link position assignment

- [ ] Iterate `sitemap.pages`. For every page:
  - Plan exactly one client link (position determined by the body-vs-footer split below; anchor type and text from the deficit allocator).
  - Plan `dilutor_count[page.slug]` dilutors from the site pool with duplicate avoidance.
  - Initialize `cross_links: []` (orchestrator-populatable).
- [ ] Body-vs-footer position split:
  - Compute eligible-for-body page set: `pages whose page_kind not in body_link_excluded_kinds and slug not in excluded_slugs`. Defaults: exclude `home`, `about`, `contact`; include `service`, `service_city`, `provider_review`, `comparison`, `topn_list`, `article`, `blog_post`, `topic_hub`.
  - Body-position target count: `body_count = round(body_link_rate_per_site × total_pages)`.
  - If `body_count > eligible_count`, halt with structured error `INSUFFICIENT_BODY_LINK_PAGES` carrying `{site_id, body_count, eligible_count, excluded_slugs, default_excluded_kinds}`.
  - Deterministic seeded pick of `body_count` slugs from the eligible set; those receive `client_link.position = "body"`.
  - All remaining `total_pages − body_count` pages receive `client_link.position = "footer"`.
  - For each body-position page, attach a `body_link_planning` record (`suggested_anchor`, `suggested_anchor_type`, `context_hint` based on page kind) inside the page's `client_link` object.

### G. `04-content/dilutors.json` and `04-content/link-plan.json` shape

- [ ] Direct-author `dilutors.schema.json` (draft 2020-12, `additionalProperties: false`):
  - `_schema_version`: const `"0.1.0"`
  - `site_id`: string
  - `pages`: array of `{slug, dilutors: array}` where each `dilutors` array has `minItems: dilutor_count_range.min`, `maxItems: dilutor_count_range.max`, and each item is `{url, title, source, verified_at}`.
  - The actual emitted count per page is `dilutor_count[page.slug]` (seeded per-page). The schema bounds are the configured range; emission always lands inside.
- [ ] Direct-author `link-plan.schema.json` (draft 2020-12, `additionalProperties: false`):
  - `_schema_version`: const `"0.1.0"`
  - `site_id`: string
  - `client_url`: URL
  - `pages`: array of `{slug, client_link: object, cross_links: []}` where `client_link` is a single object `{position: "footer" | "body", anchor_type, anchor_text, context_hint?}` (`context_hint` present iff `position == "body"`).
  - `anchor_summary`: `{branded: integer, partial_match: integer, naked: integer, exact_match: integer}` summing to `total_pages` (one client link per page).
- [ ] Direct-author reference examples per site type that validate, and confirm that across the three site-type examples the per-page dilutor counts span at least 3 of the 4 possible values in `[2, 3, 4]` (showing the seeded distribution actually varies).

### H. Editorial-justification protocol

- [ ] Document the protocol in `process.md` and the quickref:
  - Body-position pages carry a `body_link_planning` record nested inside `client_link` in `link-plan.json`.
  - `content-weaver` may refuse a body-position page with a structured error carrying `{site_id, refused_slug, reason}`.
  - The orchestrator (Leaf 17) re-invokes this skill with `excluded_slugs: [<refused_slug>]` appended. On re-invocation, the refused slug is removed from the body-eligible set; another eligible page absorbs the body slot, and the refused page receives a footer-position client link instead.
  - Re-invocation budget: 3 per site by default (configurable via `pbn-network-config.json`).
  - On budget exhaustion, this skill emits structured error `BODY_LINK_TARGET_UNSATISFIED` with `{site_id, body_count_target, body_count_achieved, refused_slugs}`.
  - Orchestrator surfaces `BODY_LINK_TARGET_UNSATISFIED` to `pbn-quality-audit` (Leaf 9), which decides halt-vs-warn based on a network-level threshold or explicit operator override.
  - No silent body-vs-footer share drift anywhere in the chain.

### I. Determinism and acceptance

- [ ] Document the determinism contract: given identical inputs (including `network_anchor_used_so_far`, `excluded_slugs`, `seed`, and either `planned_network_client_link_total` or its absence), produce byte-identical artifacts. `verified_at` timestamps and WebSearch result ordering are normalized in fixtures.
- [ ] Implement seeded selection via `sha256(persona.id|sitemap.id|seed)` PRNG matching the convention in Leaves 2-4.
- [ ] Direct-author the acceptance harness under `write-network-link-plan/test/`:
  - Live verification: `httpbin.org/status/200` passes verification (returns 200, has no niche keyword in URL/title/H1).
  - Niche filter rejection: a contrived `https://example-hvac-repair.com/` URL gets rejected on URL match alone.
  - Per-page dilutor count distribution: across a 100-page synthetic sitemap, the seeded `dilutor_count` values land within `[min, max]` and the count distribution is approximately uniform (no count value claims more than `1/(max−min+1) + 5pp` of pages).
  - Body-vs-footer split: across each test site, exactly `round(body_link_rate_per_site × total_pages)` pages carry `client_link.position == "body"` and the remaining pages carry `client_link.position == "footer"`. No page carries both positions.
  - Deficit allocator distribution check: 100 mock allocations across simulated network sizes hit configured 60/25/10/5 exactly at the network level.
  - Determinism: two runs with identical inputs produce byte-identical artifacts (modulo timestamp and WebSearch ordering normalization).
  - Schema validation: every reference example validates against its schema.

### J. Documentation

- [ ] Write `process.md` documenting the full pipeline: preflight (`browser-core` first, then WebSearch quota gate) → site-level over-source → niche filter → live-verify → assemble verified site pool → fallback to authority pool when undersized → per-page allocation with duplicate avoidance → body-link page selection → deficit/quota anchor allocation → write artifacts → emit `anchor_summary`.
- [ ] Document downstream consumers: `content-weaver` (consumes link-plan, may refuse body-link injection), `pbn-quality-audit` (validates dilutor verification + anchor distribution + halt-vs-warn on `BODY_LINK_TARGET_UNSATISFIED`), orchestrator (consumes `anchor_summary`, may post-populate `cross_links`).
- [ ] Document the failure-mode catalog with structured error codes:
  - `BROWSER_CORE_UNAVAILABLE` — preflight failed; no WebSearch consumed.
  - `INSUFFICIENT_AUTHORITIES` — fresh + pool combined yields fewer than the per-site dilutor demand `sum(dilutor_count[page.slug])`.
  - `INSUFFICIENT_BODY_LINK_PAGES` — body-position target exceeds eligible-for-body page count.
  - `BODY_LINK_TARGET_UNSATISFIED` — re-invocation budget exhausted before reaching configured body-position count.
  - `DILUTOR_CANDIDATE_VERIFY_FAILED` — individual candidate failed live verification (per-candidate; not network-fatal unless the site pool falls below the demand threshold).

### K. Implementation-phase contract

- [ ] Implementation phase MUST commit to one of: orchestrator passes `planned_network_client_link_total` (exact deficit) OR greedy deficit allocator using running prefix only. Document the chosen path in `anchor-distribution.md` and `process.md`.
- [ ] Implementation phase coordinates the editorial-justification protocol with Leaf 10 (`content-weaver`): refusal-error shape, `excluded_slugs` re-invocation contract, `BODY_LINK_TARGET_UNSATISFIED` propagation.
- [ ] Implementation phase coordinates the cross-link deferral with Leaf 17 (orchestrator): per-page `cross_links` array contract, post-population timing.
- [ ] Implementation phase coordinates the `anchor_summary` consumption with Leaf 17.
- [ ] Implementation phase coordinates the audit halt-vs-warn policy with Leaf 9 (`pbn-quality-audit`).
- [ ] Run framework verification commands after generation and enrichment.

## Acceptance Criteria

- A new skill exists at `.claude/skills/write-network-link-plan/` with `meta-create-skill`-generated `SKILL.md`/`scripts/.gitkeep`/`kit/quickref.md` (template stub filled), plus direct-authored `dilutor-queries.json`, `authority-pools/<geo>.json`, `dilutors.schema.json`, `link-plan.schema.json`, `process.md`, `anchor-distribution.md`, `niche-filter.md`, reference examples, and acceptance harness.
- For each of the three site types, invoking the skill against the reference inputs produces `04-content/dilutors.json` and `04-content/link-plan.json` that validate against their schemas.
- Every page in every reference example has between `dilutor_count_range.min` and `dilutor_count_range.max` dilutor URLs (count seeded per page), all live-verified during the current invocation, all carrying `source: "fresh" | "pool"` and `verified_at`.
- No emitted dilutor URL contains any niche stop-word in URL, title, or H1.
- Every page record in `link-plan.json` has exactly one `client_link` object with `position == "footer"` or `position == "body"` (never both, never neither). Across every site, `count(position == "body") == round(body_link_rate_per_site × total_pages)` and `count(position == "footer") == total_pages − count(position == "body")`.
- Per-page `cross_links: []` exists on every page record, ready for orchestrator population.
- Per-site `anchor_summary` exists at the top of `link-plan.json` and sums to `total_pages` (one client link per page).
- The deficit allocator hits the configured 60/25/10/5 distribution exactly at the network level across the acceptance harness's 100-allocation network simulation.
- Determinism: invoking the skill twice with identical inputs produces byte-identical artifacts (modulo normalized `verified_at` timestamps and WebSearch result ordering).
- `browser-core` is invoked via the unified adapter; `browser-core` itself is untouched.
- `write-content`, `content-weaver`, and `pbn-quality-audit` are all left untouched.
- Acceptance harness passes locally.
- Structured-error catalog (`BROWSER_CORE_UNAVAILABLE`, `INSUFFICIENT_AUTHORITIES`, `INSUFFICIENT_BODY_LINK_PAGES`, `BODY_LINK_TARGET_UNSATISFIED`, `DILUTOR_CANDIDATE_VERIFY_FAILED`) is documented and emitted at the listed boundaries.

## Done Means

- All deliverables exist on disk under `.claude/skills/write-network-link-plan/`.
- The reference examples pass validation locally and the acceptance harness passes against a live `browser-core` install.
- The skill is referenced by name in the satellite-network blueprint manifest's `per-site-loop` phase.
- The implementation phase's `plan.md` records its commitment on the `planned_network_client_link_total` decision and the editorial-justification protocol coordination with Leaves 10 and 17.
- Both planning consultants and both implementation consultants have substantive independent positions and substantive rebuttal addendums.

## Addendum Log

- 2026-05-05: Initial planning brief authored from the seed.
- 2026-05-05: Wrote both consultant independent positions and the first rebuttal round.
- 2026-05-05: User-requested rebuttal-of-rebuttal round closed the one substantive surviving fork (re-invocation exhaustion behavior shifted from soft-warn-and-continue to structured-error-to-audit).
- 2026-05-05: Synthesized this brief from `plan.md`, `claude.md` (including its rebuttal-of-rebuttal addendum), and `codex.md` (including its rebuttal addendum). Locked 14 decisions; left 1 open for the implementation phase (`planned_network_client_link_total` source).
- 2026-05-05: User-driven post-synthesis scope adjustment for footprint-reduction reasons — (1) per-page dilutor count randomized within `dilutor_count_range` (default `[2, 4]`) instead of fixed at 2; (2) each page receives exactly one client link in either footer OR body position, never both. Reworked Findings (added items 7 and 8 on randomization rationale; renumbered downstream items), Decision locked-list (added items 15 and 16), Section C (per-page count derivation and pool sizing for worst-case demand), Section E (`planned_site_total = total_pages`), Section F (body-vs-footer split replaces "footer always + body 40%"), Section G (schema reshaping: `dilutors` array bounded by range, `client_link` is a single object with `position` field), Section H (refusal protocol now swaps refused page to footer instead of dropping the body slot), Section I (acceptance harness adds count-distribution and position-split checks), Acceptance Criteria (rewrote dilutor count and client-link invariants), foundation-coordination items (rename `authority_dilutor_count_per_page: integer` to `dilutor_count_range: {min, max}`; remove `footer_link_rate_per_site`).
