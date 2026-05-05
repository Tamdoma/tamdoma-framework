# Planning — Authority Link Weaver

## User Intent Snapshot

- **Requested change**: Author the per-site link-payload planner for the satellite-network blueprint. The skill consumes `(sitemap, persona, geography, niche, link_payload_config, anchor_distribution, network_anchor_used_so_far)` and emits two artifacts per site: `04-content/dilutors.json` (per-page list of 2 verified non-niche local-authority outbound URLs with anchor text choices) and `04-content/link-plan.json` (per-page client footer-link spec + per-page client body-link spec for the seed-selected ~40% of pages, each with anchor text drawn from the configured distribution and the network-level usage gap). Live verification of each dilutor candidate goes through the global `browser-core` skill (CDP `navigate` + `html` + `network`).
- **Outcome sought**: Every page in every site of every network ships with a concrete link plan that satisfies four invariants simultaneously: (a) every page has a footer link to the client; (b) ~40% of pages have one body link to the client at most; (c) every page has exactly 2 dilutor links to non-competing local authorities, all live-verified; (d) anchor distribution across the network sits within 5pp of the configured 60/25/10/5 (branded / partial-match / naked / exact-match) target.
- **Why this matters now**: This is the fourth batch-02 content leaf and the only one that needs live network access. It defends the "outbound gravity" footprint risk (seed line 291: "All outbound links converge on the client" → mitigated by 2 dilutors per page from non-competing local authorities). It depends on persona generator (anchor text picks branded forms from `persona.business_name`), `randomize-page-anatomy` (per-page targets), foundation (link payload config schema). It is consumed by `content-weaver` (which actually inserts the planned links into Markdown) and by `pbn-quality-audit` (which halts the network on missing or unverified dilutor links).
- **Constraints and exclusions**: No edits to `browser-core` — call it via the unified adapter at `~/.claude/skills/browser-core/scripts/browser-core.mjs`. No edits to `write-content` — sibling skill, not subroutine extension. No actual link insertion (lives in `content-weaver`). No real-time WebSearch caching — every per-site invocation pulls fresh dilutor candidates per the seed (line 269: "sourced fresh per build"). No cross-network state (this skill knows only the current network's `network_anchor_used_so_far`).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer one new sibling skill that calls `browser-core` and `WebSearch` directly over carving link-planning into `write-content`. Prefer a curated per-geo authority pool fallback over an LLM-driven retry loop. Prefer per-call deterministic anchor-text seeding over network-state mutation.
- **Decision trigger**: Approve this planning brief so the implementation-phase consultants can converge on (a) reuse strategy (sibling skill vs subroutine), (b) the dilutor query templates per geography, (c) the fallback strategy when fewer than 2 fresh URLs verify, (d) the anchor-text sampling implementation including network-gap steering, (e) the editorial-justification handoff between this skill and `content-weaver`.

## Scope

**In scope**

- New skill folder `.claude/skills/write-network-link-plan/` (working name; alternatives in decision framing) with `SKILL.md`, frontmatter shaped like sibling `write-content` (heavier than `arch-*` because this skill makes outbound calls).
- Dilutor sourcing: per-geo query templates → WebSearch → niche-keyword filter → `browser-core` live verification → emit verified list.
- Curated per-geo authority pool fallback under `authority-pools/<geo>.json` for the documented case where fresh sourcing yields fewer than 2 verified URLs after retry; hard halt if even fallback yields fewer than 2.
- Anchor-text sampler: per-link choice across 4 anchor types (branded, partial-match, naked URL, exact-match) with per-call seeded selection AND network-gap steering so the 4 site distributions sum to within 5pp of the configured target across the network.
- Per-page link plan: footer link (every page), body link (~40% of pages, deterministic seed-driven selection of which pages), 2 dilutors per page.
- Two artifacts: `04-content/dilutors.json` and `04-content/link-plan.json`. Both validate against a draft 2020-12 schema co-located with the skill.
- Editorial-justification contract: this skill marks each body-link target as "planned" with a suggested anchor and a context-hint; `content-weaver` may refuse to inject into a page that lacks a natural sentence and reports back via the orchestrator. The contract is one-way from this skill (planning) → content-weaver (execution + refusal).
- Live-verification harness: a fixture that proves a known authority URL passes verification and a known niche URL fails the niche-keyword filter.

**Out of scope**

- Edits to `.claude/skills/write-content/` and its subroutines.
- Edits to global `browser-core/` skill.
- The actual Markdown link insertion (lives in `content-weaver`).
- Cross-site cross-linking (`mesh` / `daisy_chain`) — defer to orchestrator in batch 06; this skill does not read or write the network site list.
- Anchor-distribution enforcement at audit time (lives in `pbn-quality-audit`); this skill ships per-network steering but the audit is the halt-gate.
- Drip-content link refresh (lives in batch 05's drip skill).

## Non-Goals

- Do not invent a "link relevance scorer" beyond the niche-keyword filter. Verification is binary (live + non-niche + non-empty title) — no fuzzy authority scoring.
- Do not cache dilutor URLs across network builds. The seed mandates fresh sourcing per build.
- Do not include the client URL in `dilutors.json` — the client link is the body/footer payload tracked separately in `link-plan.json`.
- Do not retry verification beyond a documented retry budget per candidate (default: 1 retry on transient `WebSocketDroppedError` / `ConnectionRefusedError` from `browser-core`; 0 retries on `ActionFailedError` indicating the page itself is broken).

## Deliverables

1. `.claude/skills/write-network-link-plan/SKILL.md` — frontmatter, inputs, outputs, process.
2. `.claude/skills/write-network-link-plan/dilutor-queries.json` — per-geo query templates (e.g., `"<geo.city> <geo.region> city government homepage"`, `"<geo.city> chamber of commerce"`, `"<geo.city> public library"`, etc.).
3. `.claude/skills/write-network-link-plan/authority-pools/<geo>.json` — curated fallback pool of pre-verified non-niche local authority URLs per supported geography (≥20 entries per geo).
4. `.claude/skills/write-network-link-plan/dilutors.schema.json` — draft 2020-12 strict schema for `04-content/dilutors.json`.
5. `.claude/skills/write-network-link-plan/link-plan.schema.json` — draft 2020-12 strict schema for `04-content/link-plan.json`.
6. `.claude/skills/write-network-link-plan/process.md` — process kit documenting input → page-list iteration → dilutor sourcing per page → live verification → niche filter → fallback if needed → anchor-text sampling with network-gap steering → write artifacts.
7. `.claude/skills/write-network-link-plan/anchor-distribution.md` — documented sampler algorithm: how a per-call seed plus the network's used-so-far counts produce a per-link anchor choice that drives the network distribution toward the target.
8. `.claude/skills/write-network-link-plan/niche-filter.md` — documented niche-keyword filtering: how `niche` derives a stop-list (e.g., `niche=hvac` → `[hvac, heating, cooling, air conditioning, furnace, ac repair, ...]`); how the filter rejects candidates whose URL/title/H1 contains any stop-word.
9. Reference examples: one `04-content/dilutors.json` and one `04-content/link-plan.json` per site type that pass validation against the schemas.

## Inputs Reviewed

- Parent seed: `issues/P-draft-seo-satellite-network-blueprint.md` lines 211-241 (per-site filesystem `04-content/dilutors.json` and `link-plan.json`), 261-275 (Link Payload Semantics), 280-294 (footprint risk register row "Outbound gravity"), 454-463 (this leaf's spec).
- Global skill `~/.claude/skills/browser-core/SKILL.md` — CDP control path (`navigate`, `html`, `eval`, `snapshot`, `network`) with structured error surface (`ChromeNotFoundError`, `ConnectionRefusedError`, `WebSocketDroppedError`, `CDPProtocolError`, `ActionFailedError`). Unified adapter entrypoint at `~/.claude/skills/browser-core/scripts/browser-core.mjs`.
- Existing skill `.claude/skills/write-content/SKILL.md` — heavyweight content writer for real-business scopes. Tools include `WebSearch` and `WebFetch`. Reusable as reference for the `write-*` frontmatter shape but its scope is the wrong target for satellite-network's per-page link planner.
- Sibling content-batch leaf 4 `P-draft-randomize-page-anatomy` planning brief — defines `sitemap.json` page enumeration that this skill iterates.
- Sibling content-batch leaf 2 `P-draft-persona-generator` planning brief — defines `persona.business_name`, which feeds branded anchor sampling (60% of all client links network-wide).
- Foundation leaf — confirms `pbn-network-config.json` carries `link_payload`, `authority_dilutor_count_per_page`, `anchor_distribution`, and per-network `cross_link_mode` settings.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `write-network-link-plan/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The dilutor query templates, authority pools, schemas, anchor sampler doc, niche filter doc, process doc, and reference examples are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `write-network-link-plan`
- **description** (40-80 words): "Generates per-site `04-content/dilutors.json` (2 verified non-niche local-authority outbound URLs per page) and `04-content/link-plan.json` (footer + body client-link spec per page) for satellite-network sites. Verifies each dilutor candidate live via the global browser-core skill. Anchor sampler is network-level gap-steered so the network total sits within 5pp of the configured 60/25/10/5 (branded/partial/naked/exact) target. Implements a two-leaf editorial-justification protocol with content-weaver via excluded_slugs re-invocation."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): preflight check (browser-core CDP responds via `--self-check`); resolve sitemap, persona, network anchor counts, excluded_slugs; per-page dilutor sourcing (WebSearch with seed-rotated query templates, over-source 6 candidates); niche filter on URL/title/H1; live-verify surviving candidates via browser-core; fall back to `authority-pools/<geo>.json` deterministic seeded picks if <2 verified; halt with `INSUFFICIENT_AUTHORITIES` if pool also yields <2; select body-link eligible pages from `body_link_excluded_kinds` exclusion; per-link anchor sampling via gap-steered weighted pick; assemble `dilutors.json` and `link-plan.json` and validate against schemas; write artifacts and log.
- **validation-checks** (distilled from Acceptance Criteria): every page has exactly 2 dilutors, all live-verified, all non-niche; every page has the planned client footer-link spec; ~40% of eligible pages (per `body_link_rate_per_site`) have a planned body-link spec; aggregate anchor distribution across the network sits within 5pp of target; `cross_links: []` is present per page (orchestrator-populatable); reference examples validate against schemas.
- **subroutines**: partition on. Suggested mapping using recognized partitions (per `.claude/workflow/skill-shape-contract.md`):
  - `discovery/source-dilutor-candidates` — WebSearch with seed-rotated query templates + niche filter.
  - `connectors/browser-core-verify` — Bash invocation of `~/.claude/skills/browser-core/scripts/browser-core.mjs` with retry budget.
  - `prep/select-eligible-pages` — body-link page-eligibility selector.
  - `prep/anchor-sampler` — network gap-steered weighted-pick algorithm.
  - `validation/preflight` — browser-core availability check before consuming WebSearch quota.
  Adding `discovery/` and `connectors/` to this skill's subroutines requires no `_shared/subroutines/README.md` update (both partitions are recognized; the implementation phase confirms this).

### Direct-authored enrichment files (post-generation edits)

- `dilutor-queries.json` — 7+ category templates with `<geo>` placeholders.
- `authority-pools/<geo>.json` — curated, ≥20 entries per supported geo, each tagged `last_verified`.
- `dilutors.schema.json`, `link-plan.schema.json` — JSON Schema, draft 2020-12, strict.
- `anchor-distribution.md` — gap-steered weighted-pick algorithm doc.
- `niche-filter.md` — per-niche stop-list and filter algorithm.
- `process.md` — per the Findings section's pipeline.
- Reference examples (`dilutors.example.json`, `link-plan.example.json` per site type) — validate.
- Acceptance harness under `test/` — Bun runner using `httpbin.org/status/200` + a contrived `*-hvac-*` URL to verify niche-filter rejection.
- `kit/quickref.md` template-stub filled with: per-site invocation, browser-core preflight setup, fallback-pool curation expectations, anchor-distribution coordination, two-leaf editorial-justification protocol with content-weaver.

### Cross-skill considerations

- Browser-core is a hard peer dependency. The skill calls it via Bash to `~/.claude/skills/browser-core/scripts/browser-core.mjs`. The implementation phase asserts the global skill is installed before generating this skill.
- Two-leaf editorial-justification protocol with `write-pbn-content` (Leaf 10): this skill emits `body_link_planning` records; content-weaver may refuse; orchestrator (Leaf 17) re-invokes this skill with `excluded_slugs: [<refused>]`. Leaf 10's implementation phase coordinates the refusal-error shape.
- Network-level anchor distribution is verified by `pbn-quality-audit` (Leaf 9). This skill steers; Leaf 9 verifies the network total within 5pp tolerance.
- Cross-linking modes (`mesh`/`daisy_chain`) are deferred to Leaf 17 (orchestrator). This skill emits empty `cross_links: []` per page; the orchestrator post-populates.
- No existing-skill extensions: `write-content` is left untouched.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: assert browser-core peer dependency installed; compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (the partitioned-skill template applies given the subroutines list); verify the generated folder; direct-author the enrichment files (queries, authority pools, schemas, algorithm docs, process doc, examples, harness); fill the quickref stub; run framework verification; coordinate the editorial-justification protocol with Leaf 10 and the cross-link deferral with Leaf 17 in the implementation log.

## Findings

1. **`browser-core` is the right verification path.** Per the seed (line 269): "verified live by `browser-core`." The global skill at `~/.claude/skills/browser-core/` provides exactly the CDP operations needed: `navigate <url>` (load the candidate), `html <target>` (retrieve outerHTML for niche-filter cross-check), `network <target>` (confirm no 4xx/5xx), `eval <target> 'document.title'` (title for niche filter). Errors are typed (`ConnectionRefusedError`, `WebSocketDroppedError`, etc.) so retry logic is precise. This skill invokes the unified adapter via `Bash`.
2. **Niche filter is the highest-correctness sub-component after verification.** A dilutor that's "in the niche" defeats the entire defense. Niche stop-words must be derived per-niche (HVAC: heating, cooling, AC, furnace, air conditioning, HVAC). Filter applies to candidate URL, page title, and H1 heading. False negatives (real authority slipping through with a niche keyword in unrelated context) are tolerable; false positives (filter incorrectly rejecting a real authority because of an incidental niche word) are tolerable as long as we have ≥2 candidates per page after filtering. Document the stop-word lists per niche, allow operator override.
3. **Live sourcing per build is mandated, but a curated fallback pool is essential for reliability.** WebSearch quality varies by geo (small towns return fewer authority results); per-build LLM sourcing may legitimately yield <2 verified candidates after filter. The fallback must:
   - Be a curated per-geo `authority-pools/<geo>.json` of pre-verified URLs (city government, library, chamber, etc.)
   - Be sampled deterministically (different seed picks different pool entries → no two pages in one network share the same fallback dilutor unless the pool is exhausted)
   - Be marked in `dilutors.json` with `source: "pool" | "fresh"` so the audit can flag networks that depend too heavily on the pool
   - Hard-halt the orchestrator with a structured error if even pool-based selection yields <2 (the geography is unsupported and needs operator authority-pool curation)
4. **Anchor distribution must be steered at network level, not enforced at site level.** A 10-page site with footer-on-every-page + body-on-40%-of-pages produces ~14 client links per site (10 footer + 4 body). The 60/25/10/5 distribution is meaningful only across the network's ~140 client links, not across one site's 14. So this skill accepts `network_anchor_used_so_far` as input from the orchestrator (defaults to all zeros for the first site) and steers each site's per-link choices toward the gap (i.e., if the network has used 70% branded so far against a 60% target, the next site's links bias away from branded). Per-link choice is `weighted_pick(deterministic_seed, gap-adjusted-weights)`.
5. **Body-link page-selection is per-page deterministic, not random.** Out of 10 pages, ~4 will host a body link. Which 4? Deterministic seed pick from the page-slug list. Page kinds that are unsuitable for body links (e.g., `contact` page — no editorial body) are excluded from the candidate pool. Recommended exclusions: `contact`, `about` (low natural body), `home` (already has footer; doubling reads as gravity). Recommended inclusions: `service`, `service_city`, `provider_review`, `comparison`, `topn_list`, `article`, `blog_post`, `topic_hub`. The skill documents this exclusion list in `process.md`.
6. **Editorial-justification refusal is a two-leaf contract, not a single-skill concern.** The seed says "the content weaver refuses to inject a body link into a page where there is no natural sentence to host it." This skill cannot know in advance whether content-weaver will find a natural sentence — that depends on the actual generated content. So this skill emits a `body_link_planning` record per planned page with `target_slug`, `suggested_anchor`, `suggested_anchor_type` (branded/partial/naked/exact), `context_hint` (e.g., "during the recommendations section"). Content-weaver consumes the plan, attempts injection, and on refusal reports back a structured error to the orchestrator that re-invokes this skill with `excluded_slugs: [<refused_slug>]` to pick a replacement. This is a small two-leaf protocol that must be agreed on now.
7. **Cross-linking modes (`mesh` / `daisy_chain`) are out of scope here.** The seed says this is OFF by default with both modes available. Cross-linking requires this skill to know all other sites in the network — but that breaks site-level statelessness. Defer to orchestrator: if `cross_link_mode != off`, the orchestrator post-processes `link-plan.json` to add the inter-site links after this skill produces the per-site plan. Document the deferral; ship a documented hook in `link-plan.json` (an empty `cross_links` array per page) that the orchestrator may populate.

## Decision Framing

The implementation-phase consultants must converge on:

1. **Reuse strategy**: sibling skill (recommended) vs subroutine extension on `write-content`. Recommend sibling — `write-content` is built for real-business copy, not link-planning.
2. **Skill name**: `write-network-link-plan` (working name; descriptive of artifact) vs `write-link-payload` vs `arch-plan-link-payload`. Recommend `write-network-link-plan` because deliverables are content artifacts in `04-content/`.
3. **Dilutor query templates location**: co-located with skill (recommended; templates per geo) vs under foundation schemas folder.
4. **Fallback pool ownership**: shipped under this skill (recommended) vs shipped under foundation as a shared resource. Recommend skill-local — pools are skill-specific knowledge.
5. **Anchor sampler algorithm**: weighted-pick with gap adjustment (recommended; documented formula) vs pure deterministic choice from a configured per-site distribution (simpler but cannot steer network total).
6. **Body-link page-selection exclusion list**: encoded in `page-mix-tables.json` (Leaf 4) vs encoded here (recommended; this is link-planning concern, not IA concern).
7. **Editorial-justification protocol**: this skill emits planning + content-weaver may refuse + orchestrator re-invokes (recommended) vs this skill probes content-weaver synchronously (couples the two skills tightly) vs no refusal protocol at all (loses the seed's "natural sentence" invariant).

## Detailed Checklist

### A. Inventory and reuse

- [ ] Confirm `.claude/skills/write-network-link-plan/` does not exist.
- [ ] Confirm global `~/.claude/skills/browser-core/` is installed and the unified adapter is callable.
- [ ] Confirm sibling skill `write-content/SKILL.md` frontmatter shape and tool declarations.
- [ ] Confirm `pbn-network-config.schema.json` (foundation leaf 1) declares `link_payload.footer_link_rate_per_site`, `body_link_rate_per_site`, `anchor_distribution`, `authority_dilutor_count_per_page`, `cross_link_mode`.

### B. Skill scaffolding

- [ ] Create `.claude/skills/write-network-link-plan/SKILL.md` with frontmatter mirroring `write-content`: `name`, `description`, `version: 0.1.0`, `_schema_version: 0.1.0`, `model: opus`, `tools: Read, Write, Bash, WebSearch`, `output-type: artifact`, `workspace: writing`, `context: fork`, `allowed-tools: [Read, Write, Bash, WebSearch]`, `disable-model-invocation: true`, `argument-hint: [handoff-json-path]`.
- [ ] Declare `inputs.required`: `sitemap_path` (path to `03-ia/sitemap.json`), `persona_path` (path to `01-persona/persona.json`), `geography` (object), `niche` (string), `client_url` (URL), `link_payload_config` (object: `footer_link_rate_per_site`, `body_link_rate_per_site`, `body_link_excluded_kinds`), `anchor_distribution` (object: `branded`, `partial_match`, `naked`, `exact_match` summing to 1.0), `network_anchor_used_so_far` (object same shape with raw counts), `seed` (hex string).
- [ ] Declare `inputs.optional`: `excluded_slugs` (array; for re-invocation after content-weaver refusal), `authority_pool_override` (path; operator override).
- [ ] Declare `outputs`: `dilutors_path` ending in `04-content/dilutors.json`, `link_plan_path` ending in `04-content/link-plan.json`.

### C. Dilutor sourcing

- [ ] Author `dilutor-queries.json` listing query templates per category (city government, chamber of commerce, public library, weather service, university, parks/rec, local news), each with `<geo.city>` / `<geo.region>` placeholders.
- [ ] For each page, draw N+overhead candidates (e.g., 6 candidates to verify down to 2) via WebSearch with seed-rotated query selection.
- [ ] Filter candidate URLs against the niche-keyword stop-list (URL, title, H1).
- [ ] Live-verify each filtered candidate via `browser-core navigate <url>` → `eval <target> 'document.title'` → `network <target>` (confirm no 4xx/5xx) → record verified URL + title.
- [ ] If fewer than 2 candidates verify after the retry budget, fall back to `authority-pools/<geo>.json` (deterministic seeded picks excluding any URL already chosen earlier in the same site).
- [ ] If fallback also yields fewer than 2, halt with structured error `INSUFFICIENT_AUTHORITIES`.
- [ ] Mark each verified entry with `source: "pool" | "fresh"` and `verified_at: <ISO timestamp>`.

### D. Niche filter

- [ ] Author `niche-filter.md` documenting the algorithm and seed-niche stop-word lists for each canonical niche the seed mentions (HVAC, plumbing, dental, legal, roofing, landscaping).
- [ ] Stop-list applies to `url.toLowerCase()`, `title.toLowerCase()`, retrieved H1 if present.
- [ ] Document operator-override mechanism: per-network `niche_stopwords_override` in `pbn-network-config.json` (added in foundation if not already there; flag for foundation synthesis).

### E. Anchor sampler

- [ ] Author `anchor-distribution.md` documenting the weighted-pick algorithm:
  - Compute network gap per anchor type: `gap[type] = max(0, target[type] * total_planned - used[type])`
  - Per-call weight: `weight[type] = base[type] * (1 + gap_factor[type])` where `gap_factor` is derived from current gap normalized.
  - Per-link selection: deterministic weighted pick using the link-id-derived seed.
- [ ] Branded anchor pool: derived from `persona.business_name` (e.g., "Acme HVAC" → ["Acme HVAC", "Acme", "Acme HVAC's website"]).
- [ ] Partial-match anchor pool: persona-aware natural phrases that include 1+ niche keywords (e.g., "trusted heating partner", "our neighborhood cooling specialists").
- [ ] Naked anchor pool: bare URL forms (`https://client.example.com`, `client.example.com`).
- [ ] Exact-match anchor pool: the configured client primary keyword (e.g., "phoenix hvac repair") or a small per-network list.
- [ ] Per-link choice records both `anchor_type` and `anchor_text` in `link-plan.json`.

### F. Page-list iteration & body-link selection

- [ ] Iterate `sitemap.pages`. For every page:
  - Plan footer link unconditionally (anchor sampled by anchor-sampler).
  - Plan 2 dilutors (per-page seeded sourcing).
- [ ] Body-link selection:
  - Compute eligible page set: `pages whose page_kind not in body_link_excluded_kinds and not in excluded_slugs`.
  - Target count: `round(body_link_rate_per_site * total_eligible)`.
  - Deterministic seeded pick of `target_count` slugs from the eligible set.
  - For each picked page, emit a `body_link_planning` record with `target_slug`, `suggested_anchor`, `suggested_anchor_type`, `context_hint` (a one-line operator hint based on page kind).

### G. `04-content/dilutors.json` and `04-content/link-plan.json` shape

- [ ] Author `dilutors.schema.json` (draft 2020-12, `additionalProperties: false`):
  - `_schema_version`: const `"0.1.0"`
  - `site_id`: string
  - `pages`: array of `{slug, dilutors: [{url, title, source, verified_at}, {...}]}` (exactly 2 per page).
- [ ] Author `link-plan.schema.json`:
  - `_schema_version`: const `"0.1.0"`
  - `site_id`: string
  - `client_url`: URL
  - `pages`: array of `{slug, footer: {anchor_type, anchor_text}, body: null | {anchor_type, anchor_text, context_hint}}`
  - `cross_links`: array (empty by default; orchestrator may populate)
- [ ] Ship reference examples per site type that validate.

### H. Determinism and acceptance

- [ ] Document determinism: given identical inputs (including `network_anchor_used_so_far`), produce byte-identical artifacts. Live verification timestamps are excluded from the determinism contract (allow timestamp normalization in fixtures).
- [ ] Implement seeded selection via `sha256(persona.id|sitemap.id|seed)` PRNG matching the convention in Leaves 2-4.
- [ ] Acceptance harness under `write-network-link-plan/test/`: a fixture using `httpbin.org/status/200` (live-verifies as a "non-niche authority" stand-in) and a contrived niche-keyword URL (must be filtered). Verify dilutor count = 2 per page, niche filter rejection works, anchor distribution sampler hits target within tolerance over 100 mock-link draws.

### I. Documentation

- [ ] Write `process.md` documenting input → page-list iteration → dilutor sourcing per page → live verification → niche filter → fallback if needed → anchor-text sampling with network-gap steering → write artifacts.
- [ ] Document downstream consumers: `content-weaver` (consumes link-plan, may refuse body-link injection), `pbn-quality-audit` (validates dilutor verification + anchor distribution).
- [ ] Document failure modes: WebSearch returns no candidates, all candidates fail niche filter, browser-core unavailable (`ChromeNotFoundError`), all candidates fail verification, fallback pool empty for geography. Each emits a structured error.

### J. Decision gates

- [ ] Resolve reuse-strategy decision (sibling skill — recommended) in synthesis.
- [ ] Resolve skill-name decision in synthesis.
- [ ] Resolve dilutor-query-templates location decision in synthesis.
- [ ] Resolve fallback pool ownership decision in synthesis.
- [ ] Resolve anchor sampler algorithm decision (gap-steered weighted pick — recommended) in synthesis.
- [ ] Resolve body-link page-selection exclusion list location decision (this skill — recommended) in synthesis.
- [ ] Resolve editorial-justification protocol (planning + refusal + re-invoke — recommended) in synthesis.
- [ ] Confirm with foundation that `pbn-network-config.schema.json` carries the link payload + anchor distribution fields.

## Acceptance Criteria

- A new skill exists at `.claude/skills/write-network-link-plan/` (or the synthesized name) with SKILL.md, query templates, authority pools, schemas, process kit, anchor sampler doc, niche filter doc, and reference examples.
- For each of the three site types, invoking the skill against the reference inputs produces `04-content/dilutors.json` and `04-content/link-plan.json` that validate against their schemas.
- Every page in every reference example has exactly 2 verified dilutor URLs.
- No dilutor URL contains any niche stop-word in URL, title, or H1.
- Footer-link plan exists for every page; body-link plan exists for `round(body_link_rate_per_site * eligible_pages_count)` pages.
- Determinism (modulo verification timestamps): invoking the skill twice with identical inputs produces byte-identical artifacts.
- `browser-core` is invoked via the unified adapter; `browser-core` itself is untouched.
- Existing `write-content` skill is untouched.
- Acceptance harness passes locally.

## Done Means

- All deliverables exist on disk under `.claude/skills/write-network-link-plan/`.
- The reference examples pass validation locally and the acceptance harness passes against a live `browser-core` install.
- The skill is referenced by name in the satellite-network blueprint manifest's `per-site-loop` phase.
- Both planning consultants and both implementation consultants have substantive independent positions and substantive rebuttal addendums.

## Addendum Log

- (none yet — initial planning brief)
