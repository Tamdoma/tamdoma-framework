# Planning — Expand Site Types

## User Intent Snapshot

- **Requested change**: Extend the satellite-network site-type catalog beyond the current closed set (`fake_business`, `review_or_comparison`, `info_or_blog`) by adding `local_qa` as a fourth real site type — single-expert Q&A reference site, `QAPage` + `Question` + `Answer` schema family, expert-explainer voice — with zero regression on the existing three.
- **Outcome sought**: Networks can be deployed using `local_qa`; the existing three site types continue to ship byte-identical artifacts on identical inputs. Every `local_qa` page links the client expert through `Answer.author` and through any explicit external CTA only, exclusively at the configured client origin — no competitor mentions, no third-party non-client outbound CTAs.
- **Why this matters now**: Leaf 4's planning brief explicitly states "site types are a closed set; new site types require a new leaf." `local_qa` was reached after the operator scrapped a `local_directory` direction whose multi-business schema was incompatible with the framework-wide single-client constraint. `local_qa` is single-client by design — every `Answer.author` resolves to the configured client expert.
- **Constraints and exclusions**: No regression on existing three site types — same `(niche, geo, site_type, seed, archetype_blacklist)` continues to produce byte-identical output. No runtime site-type DSL. No site types beyond `local_qa` in this issue. The work span is Leaves 2, 3, 4, 7, 9, the foundation schemas, the orchestrator, and content-weaver in one coordinated change. **All explicit external CTAs and all `Answer.author.sameAs`/`url` chains on `local_qa.*` pages must equal the normalized `client.primary_site` origin.** Dilutors continue on `local_qa.*` under the existing network architecture (Path A, operator-confirmed): the single-client policy applies only to (i) explicit client-CTA `<a href>` insertions and (ii) `Answer.author.sameAs`/`url` chains; dilutor-rendered links are exempt from origin equality and are distinguished by their `network_dilutor_ledger_path` entry.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Site-type-scope persona eligibility (root determinism fix). One coordinated PR, no flag-gate.
- **Decision trigger**: Approve the synthesis below to advance the issue from `P-synth-` to `I-draft-` and open the implementation phase. The dilutor fork has been resolved by operator selection of Path A.

## Scope

**In scope**

- Add `local_qa` site type with: persona archetype family (expert-explainer voice, 4 archetypes × 3 temperaments = 12 cells), 5 page kinds (`home`, `question_detail`, `topic_cluster`, `geo_cluster`, `about`), schema templates rooted in `QAPage` + `Question` + `Answer`, audit rules for type-purity and single-client link enforcement.
- Coordinated changes to: Leaf 2 (`arch-define-entity` / persona-generator), Leaf 3 (`arch-discover-page-schema`), Leaf 4 (`arch-randomize-pbn-anatomy`), Leaf 7 (`design-pick-from-pool`), Leaf 9 audit (`test-audit-pbn-network`), the satellite-network foundation schemas, the orchestrator, and content-weaver.
- Site-type-scoped persona-generator eligible cells: preserve the exact pre-issue eligible cell set for `fake_business | review_or_comparison | info_or_blog`; add a discrete eligible set for `local_qa` containing only the new expert-explainer cells.
- Conditional sitemap-schema fields (`question_text`, `topic_slug`, `geo_scope`) added as new `if/then/else` blocks keyed on `page_kind`, following the existing `provider_name` / `city` precedent at `arch-randomize-pbn-anatomy/data/sitemap.schema.json:129-170`.
- **Single-client link policy:** every `Answer.author.sameAs`/`url` and every explicit external CTA `<a href>` from `local_qa.*` pages must equal the normalized `client.primary_site` origin (exact-origin equality: `scheme + host + port`; subdomains do not match). Audit rejects any explicit external CTA target or JSON-LD URL-like external value that is not the configured origin.
- **Footprint-randomization gate:** `link_payload_config.qa_client_cta_density ∈ [0.20, 0.40]` controls the fraction of `question_detail` pages that emit an explicit external client CTA in addition to the implicit `Answer.author` chain. Required only when the network's `strategy.site_type_distribution.local_qa > 0`. Deterministic from the network seed.
- **Dilutor handling on `local_qa.*` (Path A, operator-confirmed):** dilutors continue per the existing network architecture. The audit's external-link check distinguishes dilutor-rendered links from explicit CTAs and `Answer.author` chains by their `network_dilutor_ledger_path` entry; dilutor links are exempt from single-client origin equality. `approved_dilutor_pool_path` provides authority targets; `banned_outbound_domains_path` excludes competitors; `dilutor_count_range` controls per-page count.
- Runtime structured-data audit checks: type-purity for `QAPage`/`Question`/`Answer` placement; minimum-fields contract on `Question.text` and `Answer.text`; single-client origin equality on all explicit CTAs and JSON-LD `url`/`sameAs`/`isBasedOn` external values; `Answer.author` shape consistency (Person or Organization, network-wide consistent); `qa_client_cta_density` ratio across the network's `question_detail` pages within band ± fixture tolerance; rejection of `LocalBusiness`/`Review`/`AggregateRating` on any `local_qa.*` page.
- Design-picker page-kind layout rules for every `local_qa/*` page kind plus fixture coverage.
- Foundation schema updates: `pbn-network-config.schema.json` and `ledger.schema.json` site-type changes (typed-object shape changes for `site_type_distribution`; enum extensions for both `$defs/site/site_type` and `$defs/site_override/overrides/site_type`); add `client.expert_name` and `client.expert_title` (optional); add `link_payload_config.qa_client_cta_density` (conditionally required); update canonical examples to include at least one `local_qa` site.
- Regression harness covering the three existing site types (30 byte-identical fixtures: 10 personas × 3 site types × 1 niche+geo).
- Acceptance harness for `local_qa` covering every page kind end-to-end.
- Cross-leaf enum-identity assertion fixture covering all six enum sites.

**Out of scope**

- Site types beyond `local_qa`. The earlier `local_directory` direction was scrapped; `news_or_magazine` remains deferred; `local_faq`, `local_data_hub`, `local_howto`, `local_glossary`, and other brainstormed candidates are explicitly out.
- Multi-author Q&A, community-submitted answers, voting/karma, or any aggregator shape — `local_qa` is single-expert by design.
- A runtime site-type DSL or operator-defined site types.
- A separate framework-wide single-client link policy issue. The operator chose to bake the policy into this issue's audit and content-weaver only.
- A future `client.allowed_origins[]` field for sibling-subdomain support. Out of scope; defer to a follow-up issue if needed.
- A new `client_domain` field. Use `client.primary_site` (already required at `pbn-network-config.schema.json:110-113`) and derive the comparison origin once.
- Cross-cutting refactors of any affected leaf beyond what `local_qa` explicitly requires.
- Backfilling existing networks (operators pick `site_type` per new network).
- Any change that breaks byte-identical determinism on the existing three site types.
- Any change to `link_payload_config.body_link_excluded_kinds` global default. The default stays `["home", "about", "contact"]`; QA-specific exclusion behavior lives in content-weaver gated on `site_type === "local_qa"`.

## Non-Goals

- Do not invent a site-type DSL. Site types remain a closed enum, just larger.
- Do not break byte-identical determinism on the existing three site types under any inputs.
- Do not mutate the existing global archetype cell pool in a way that changes `eligible.length` for the existing three site types — eligibility must be site-type-scoped.
- Do not introduce multi-author Q&A or any aggregator-style shape on `local_qa.*` pages.
- Do not allow any explicit external CTA or JSON-LD URL-like external value on `local_qa.*` pages to point at any origin other than the normalized `client.primary_site`.
- Do not flag-gate the rollout in a way that creates a window where one leaf knows the new site type and another does not.
- Do not introduce parallel exclusion-list fields, parallel link-density fields, or parallel client-target fields. Reuse existing primitives.

## Deliverables

1. **Foundation schemas extension** (`.claude/workspaces/seo/satellite-network/schemas/`):
   - `pbn-network-config.schema.json`:
     - Extend `strategy.site_type_distribution` typed object: add `"local_qa"` to `required` and add the `local_qa` integer property under `properties` (minimum 0).
     - Extend `$defs/site/site_type` enum with `"local_qa"` (line ~896-902).
     - Extend `$defs/site_override/overrides/site_type` enum with `"local_qa"` (line ~980-986).
     - Add optional `client.expert_name` (string, minLength 1) and `client.expert_title` (string, minLength 1).
     - Add `link_payload_config.qa_client_cta_density` (number, minimum 0.20, maximum 0.40).
     - Add a top-level conditional `if/then` requiring `qa_client_cta_density` only when `strategy.site_type_distribution.local_qa >= 1` (mirroring the existing `provider_name` conditional pattern at `sitemap.schema.json:129-170`).
     - Update canonical examples under `examples/` to include `site_type_distribution.local_qa` and at least one `local_qa` site under `sites[]`.
     - **Do not add** `client_domain` (use `client.primary_site`).
     - **Do not change** `link_payload_config.body_link_excluded_kinds` default.
   - `ledger.schema.json`:
     - Extend site `site_type` enum with `"local_qa"`.
     - Update canonical example.

2. **Leaf 2 extension** (`arch-define-entity` / persona-generator):
   - Add `"local_qa"` to `SITE_TYPES` enum in `generate-persona.ts`.
   - Add 12 new expert-explainer archetype cells (4 archetypes × 3 temperaments) to `archetypes.json`. Locked archetype names: `master_practitioner`, `patient_teacher`, `field_veteran`, `methodical_diagnostician` × `warm | neutral | sharp`.
   - Introduce site-type-scoped eligible cell sets: `siteTypeEligibility: Record<SiteType, ArchetypeCell[]>`. Existing three site types map to the unchanged pre-issue 24-cell set; `local_qa` maps to the 12 new expert-explainer cells exclusively.
   - Update `selectCell()` (`generate-persona.ts:348-364`) to filter by `siteTypeEligibility[inputs.site_type]` first, then blacklist.
   - Add `local_qa` business-name template entries (3 templates minimum) to `templateByType` in `renderBusinessName()` (`generate-persona.ts:395-399`). The persona generator halts at runtime if the new `SITE_TYPES` value lacks a template entry.
   - Persona output **does not** carry `expert_name` or `expert_title`. Expert identity is sourced from `client.*` on the foundation config.
   - Acceptance harness: `(niche=hvac, geo=phoenix-az, site_type=local_qa)` × 10-invocation fixture; plus 30 byte-identical regression fixtures for the existing three site types.

3. **Leaf 3 extension** (`arch-discover-page-schema`):
   - Add 5 mapping cells in `mapping.json`: `local_qa.{home, question_detail, topic_cluster, geo_cluster, about}`.
   - Author 5 template skeletons under `templates/`:
     - `qa-home.json` — `Organization` (publisher) + `WebPage` + `ItemList` (preview of featured questions or topic clusters; all internal-link targets).
     - `qa-question-detail.json` — `Organization` (publisher) + `WebPage` + `QAPage` + `Question` + 1-N `Answer`. Primary `Answer` lives at `Question.acceptedAnswer`; additional answers at `Question.suggestedAnswer`. `Answer.author` shape is determined network-wide by foundation config (see Deliverable 1 + Deliverable 8): if `client.expert_name` is set, every `Answer.author` is a `Person` with `name = client.expert_name`, optional `jobTitle = client.expert_title`, and `sameAs = normalized client.primary_site origin`; otherwise every `Answer.author` is an `Organization` with `name = client.name` and `url = normalized client.primary_site origin`. Mixed shapes within one network are forbidden.
     - `qa-topic-cluster.json` — `Organization` (publisher) + `CollectionPage` + `ItemList` of `Question` references.
     - `qa-geo-cluster.json` — `Organization` (publisher) + `CollectionPage` + `ItemList` of `Question` references filtered by `geo_scope`.
     - `qa-about.json` — `Organization` (publisher) + `AboutPage`.
   - Extend `02-schema/schema.example.json` with a `local_qa` reference example covering all 5 page kinds.
   - Extend `forbidden_entities_per_site_type` block: `local_qa: ["LocalBusiness anywhere", "Review anywhere", "AggregateRating anywhere", "Question outside QAPage", "Answer outside Question.acceptedAnswer/suggestedAnswer"]`. Allowed: `QAPage` only on `local_qa.question_detail`; `Question` only inside `QAPage`; `Answer` only inside `Question.acceptedAnswer` or `Question.suggestedAnswer`.
   - Update `slots.md` with new content-weaver slot names: `question_text`, `answer_body`, `topic_blurb`, `geo_blurb`, `expert_bio`.
   - Negative fixtures: `Question` outside `QAPage` rejected; `Answer` outside `Question` rejected; `LocalBusiness` anywhere on `local_qa.*` rejected; explicit external CTA to non-client origin rejected; mixed `Answer.author` shapes within one network rejected.

4. **Leaf 4 extension** (`arch-randomize-pbn-anatomy`):
   - Add `local_qa` to `SiteType`, page-kind unions, `siteTypePageKinds`.
   - Extend `page-mix-tables.json`: `local_qa: 1 home + 20-40 question_detail + 3-6 topic_cluster + 1-3 geo_cluster + 1 about` → range [26, 51]; floor enforcement on `question_detail >= 20`.
   - Extend `parent-child-rules.json` with `local_qa` IA: hub-and-spoke. `home` at `/`; `topic_cluster` under `/`; `question_detail` under `topic_cluster`; `geo_cluster` under `/`; `about` under `/`.
   - Extend `sitemap.schema.json` with three new `if/then/else` blocks keyed on `page_kind` (matching the `provider_name`/`city` precedent at lines 129-170):
     - `question_text` required when `page_kind == "question_detail"`; forbidden otherwise.
     - `topic_slug` required when `page_kind in ["topic_cluster", "question_detail"]`; forbidden otherwise.
     - `geo_scope` required when `page_kind == "geo_cluster"`; forbidden otherwise.
   - Add three new pools owned by Leaf 4:
     - `name-pools/qa-questions/<niche>/<region_or_default>.json` — fictional question prompts (naive-reader voice).
     - `name-pools/qa-topics/<niche>.json` — topic-cluster names.
     - `name-pools/qa-geo-scopes/<region_or_default>.json` — reuse existing geography/neighborhood data where it fits.
   - Author or extend `name-pools/README.md` to document QA pools alongside existing pool families.
   - Update closed-set rule documentation: enum size grows from 3 to 4.
   - Acceptance harness: 10-invocation fixture for `local_qa`.
   - Pool-floor and pool-smell tests for the three new pools (`floor >= max_draw + buffer`; near-duplicate detection within each slice).
   - Halt with specific context (matching the existing `SLUG_POOL_MISSING` style) on missing QA pool slices.

5. **Leaf 7 extension** (`design-pick-from-pool`):
   - Add 5 entries to `data/page-kind-layout-rules.json` for `local_qa.{home, question_detail, topic_cluster, geo_cluster, about}` keyed in the existing `<site_type>/<page_kind>` shape.
   - Extend `test/fixtures/leaf4-page-kinds.json` with `local_qa` page-kind coverage.
   - Verify `generate-layout-plan.mjs:53,77` (`PAGE_KIND_LAYOUT_RULE_MISSING` halt) is unreachable for `local_qa/*`.
   - Layout-rule fixture coverage tests for every new page kind.

6. **Leaf 9 audit extension** (`test-audit-pbn-network`):
   - Replace the prose allowlist concept with a structured runtime check: a `(site_type, page_kind, allowed_position)` table in `audit-core.ts` that encodes all five exception families:
     - `LocalBusiness` allowed at top level on `fake_business.*` (existing).
     - `LocalBusiness` allowed as `Review.itemReviewed` on `review_or_comparison.provider_review` (existing).
     - `QAPage` allowed only on `local_qa.question_detail` (new).
     - `Question` allowed only inside `QAPage` on `local_qa.question_detail` (new).
     - `Answer` allowed only inside `Question.acceptedAnswer`/`Question.suggestedAnswer` on `local_qa.question_detail` (new).
   - Replace `checkSchemaValidity()`'s `JSON.parse()`-only check (currently at `audit-core.ts:806-817`) with structured runtime checks:
     - Every `Answer.author` resolves to either `Person` with `sameAs = normalized client.primary_site origin` or `Organization` with `url = normalized client.primary_site origin`. Shape is network-wide consistent.
     - Every explicit external CTA `<a href>` (post-rendering, post-content-weave) on `local_qa.*` whose origin is external must equal the normalized `client.primary_site` origin (exact-origin equality: `scheme + host + port`; subdomains do not match; path/query/fragment do not enter the comparison).
     - Every JSON-LD `url`/`sameAs`/`isBasedOn` field whose origin is external must equal the normalized `client.primary_site` origin.
     - `Question.text` minimum-length contract.
     - `Answer.text` minimum-length contract.
     - `qa_client_cta_density` actual ratio across the network's `question_detail` pages must fall within `[0.20, 0.40]` ± fixture tolerance.
     - `Review`/`AggregateRating` anywhere on `local_qa.*` rejected.
     - `LocalBusiness` anywhere on `local_qa.*` rejected.
     - **Dilutor handling on `local_qa.*` (Path A, operator-confirmed):** the audit's external-link check distinguishes dilutor-rendered links (exempt from origin equality) from explicit CTAs and `Answer.author` chains (subject to origin equality). The distinction is by ledger entry — dilutor links are recorded in `network_dilutor_ledger_path`. The network dilutor planner runs unchanged on `local_qa.*` sites.
   - Extend regression harness with snapshot fixtures for the existing three site types: 10 personas × 3 site types × 1 niche+geo = 30 fixtures.
   - Naming reconciliation: target the live skill name `test-audit-pbn-network` (not `pbn-quality-audit`).

7. **Orchestrator extension**:
   - Extend the orchestrator's site-type catalog with `local_qa`.
   - Per-site-type configuration entries.
   - Verify orchestrator-level cross-leaf enum identity.

8. **Content-weaver extension** (`write-pbn-content`):
   - Extend canonical page kinds with `local_qa` shapes.
   - Add per-page-kind anatomies for `question_detail` (Q + A prose), `topic_cluster` (topic blurb + question previews), `geo_cluster` (geo blurb + question previews), `about` (expert bio rendered from `client.expert_name` + `client.expert_title` when present, else from `client.name`).
   - Add targeted page-kind subroutines: question prompts (concise, naive-reader voice), answer bodies (expert-explainer voice), topic blurbs, geo blurbs, expert bio.
   - Implement client-link CTA insertion gated by `link_payload_config.qa_client_cta_density`, deterministic from network seed.
   - **QA-specific body-link exclusion behavior:** when `site_type === "local_qa"`, content-weaver treats `topic_cluster` and `geo_cluster` as additional implicit body-link exclusions on top of the operator's configured `body_link_excluded_kinds` list. The global default itself is not changed.
   - Replay fixtures and contract tests for QA pages.
   - At least 2 fixtures per page kind covering tone divergence from publisher (`info_or_blog`), critic (`review_or_comparison`), and business (`fake_business`) voices.

9. **Regression harness for existing three site types**:
   - Snapshot fixtures: 10 personas × 3 existing site types × 1 niche+geo = 30 fixtures, byte-identical before and after this issue lands.
   - Cross-leaf enum-identity assertion across all six enum sites: `pbn-network-config.schema.json:$defs/site/site_type`, `pbn-network-config.schema.json:$defs/site_override/overrides/site_type`, `ledger.schema.json` site `site_type`, Leaf 2 `SITE_TYPES`, Leaf 4 `SiteType`, orchestrator catalog.
   - Determinism-contract assertion: Leaf 2's hash convention and `eligible.length` for the existing three site types unchanged byte-for-byte.

10. **New-site-type acceptance harness**:
    - `(niche=hvac, geo=phoenix-az, site_type=local_qa, seed=0x01..0x0a)` × 10 personas: each produces a network of ≥26 pages.
    - Full page-kind coverage: all 5 `local_qa` kinds.
    - End-to-end chain verification: template → sitemap → schema → content → build → audit passes single-client policy on every page.
    - Negative fixtures: `LocalBusiness` on `local_qa.*` rejected; explicit external CTA to non-client origin rejected; subdomain of client rejected (e.g., `https://blog.client.com` vs. `https://client.com`); `Review` on `local_qa.*` rejected; mixed `Answer.author` shapes within one network rejected.

## Inputs Reviewed

- `issues/satellite-network/02-skills-content/P-synth-schema-discovery-by-site-type/planning/plan.md`
- `issues/satellite-network/02-skills-content/P-draft-randomize-page-anatomy/planning/plan.md` (closed-set rule)
- `issues/satellite-network/02-skills-content/P-draft-persona-generator/planning/plan.md` (determinism contract)
- `issues/satellite-network/03-skills-build/P-draft-pbn-quality-audit/planning/plan.md` (allowlist concept; live skill is `test-audit-pbn-network`)
- `issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orchestrator/planning/plan.md`
- Live repo reads:
  - `pbn-network-config.schema.json` — full file. `client.primary_site` already required (lines 110-113); `site_type_distribution` is a typed object with three named integer fields (lines 166-188); `link_payload_config.body_link_rate_per_site` is the network-level link-density precedent (lines 213-220); `body_link_excluded_kinds` default (lines 222-232); `authority_linking: ["none", "client_only", "tiered"]` already exists (lines 189-196); two `site_type` enums at `$defs/site/site_type` (lines 896-902) and `$defs/site_override/overrides/site_type` (lines 980-986); dilutor mechanism via `dilutor_count_range` (lines 290-310), `network_dilutor_ledger_path`, `approved_dilutor_pool_path`, `banned_outbound_domains_path`.
  - `ledger.schema.json` — site `site_type` enum.
  - `arch-define-entity/scripts/generate-persona.ts:320-400` — `selectCell()` filters by blacklist only; `pick(eligible, ...)` resolves to `hashIndex(eligible.length, ...)`; `templateByType: Record<SiteType, readonly string[]>` requires every `SiteType` value to have a template.
  - `design-pick-from-pool/scripts/generate-layout-plan.mjs:53,77` — layout planner halts on missing `<site_type>/<page_kind>` rules.
  - `test-audit-pbn-network/scripts/audit-core.ts:790-840` — `checkSchemaValidity()` is JSON.parse only.
  - `arch-randomize-pbn-anatomy/data/sitemap.schema.json:110-170` — `if/then/else` blocks are keyed on `page_kind`, not `site_type`.
- 2026-05-10 brainstorm exchange with operator: ~30 candidates surveyed; `local_qa` selected as sole new site type.

## Findings

1. **The closed-set rule is binding by design.** This issue is the legitimate path to expansion: one coordinated cross-leaf change with regression coverage.
2. **`local_qa` is structurally distinct from every existing site type.** `QAPage` + `Question` + `Answer` is a clean schema-family addition; expert-explainer voice is distinct from publisher, critic, and business voices.
3. **`local_directory` was scrapped.** Directory schema is intrinsically multi-business and incompatible with the single-client constraint. `local_qa` is single-client by design.
4. **Determinism contract on existing site types is the load-bearing regression risk.** `selectCell()` filters the global pool by blacklist only; `pick()` resolves to `hashIndex(eligible.length, ...)`; cell-list growth changes deterministic picks for every site type. Site-type-scoped eligible cells are the root fix.
5. **Coordinated rollout requires one merge.** The closed enum lives across Leaves 2/3/4/7/9, foundation schemas, orchestrator, and content-weaver. Atomic merge eliminates inconsistent intermediate states.
6. **Foundation schemas already have most of the primitives this issue needs.** `client.primary_site`, `link_payload_config.body_link_rate_per_site`, `authority_linking: client_only`, the `if/then/else` conditional pattern at `sitemap.schema.json`, the `Record<SiteType, ...>` pattern at `templateByType` — all reusable. Adding `client_domain`, a parallel link-density field, a parallel exclusion-list field, or `site_type`-keyed conditionals would create parallel surfaces where existing primitives cover the case.
7. **Six enum sites must agree character-for-character.** `pbn-network-config.schema.json` carries two separate `site_type` enums (one under `$defs/site`, one under `$defs/site_override/overrides`) plus the typed-object property edit on `site_type_distribution`. The cross-leaf assertion fixture must enumerate all six locations.
8. **The audit is documentation today, not runtime code.** `checkSchemaValidity()` only does `JSON.parse()`. Real entity-placement, link-policy, and density-ratio checks must be added as runtime code in this issue.
9. **Conditional sitemap precedent is keyed on `page_kind`.** The brief's earlier wording suggested `site_type`-keyed; the actual precedent at `provider_name`/`city` is `page_kind`-keyed. New QA conditional fields follow the same pattern.
10. **`templateByType` halts at runtime on missing `SITE_TYPES` entry.** Adding `local_qa` to `SITE_TYPES` without adding the QA business-name templates halts the persona generator. Templates must ship in the same change.
11. **Single-client comparison is exact-origin equality.** Normalize `client.primary_site` to `scheme + host + port` (URL `origin`); compare against the same origin extracted from each external target. Subdomains do not match. Path/query/fragment do not enter the comparison.
12. **`Answer.author` shape is network-wide consistent.** If `client.expert_name` is present, all answers are `Person`; if absent, all answers are `Organization`. Mixed shapes within one network are forbidden and audited.
13. **Dilutor handling on `local_qa.*` resolved as Path A (operator-confirmed).** The existing dilutor mechanism (`dilutor_count_range`, `approved_dilutor_pool_path`, `banned_outbound_domains_path`) intentionally maintains non-client outbound links to authority sites for footprint masking. The operator's stated constraint targeted competitor mentions, not all non-client links. Path A preserves uniform outbound-link footprint across the network and matches the operator's competitor-mention reading; the audit distinguishes dilutor-rendered links from explicit CTAs and `Answer.author` chains by ledger entry.

## Decision Framing

### Locked decisions (synthesis-converged; no further debate)

1. **Site-type set:** `local_qa` only.
2. **Page-kind enum:** 5 cells (`home`, `question_detail`, `topic_cluster`, `geo_cluster`, `about`).
3. **IA shape:** Hub-and-spoke. `home` at `/`; `topic_cluster` under `/`; `question_detail` under `topic_cluster`; `geo_cluster` under `/`; `about` under `/`.
4. **Page-mix band:** `1 home + 20-40 question_detail + 3-6 topic_cluster + 1-3 geo_cluster + 1 about` → range [26, 51]; floor enforcement on `question_detail >= 20`.
5. **Persona archetype family:** 4 archetypes (`master_practitioner`, `patient_teacher`, `field_veteran`, `methodical_diagnostician`) × 3 temperaments (`warm | neutral | sharp`) = 12 cells.
6. **Persona eligibility scoping:** site-type-scoped via `Record<SiteType, ArchetypeCell[]>`. Existing three site types preserve their pre-issue 24-cell pool byte-identically; `local_qa` gets only the 12 new cells.
7. **Persona person-name handling:** persona output does NOT carry expert identity. Foundation `client.expert_name` and `client.expert_title` (both optional) own it.
8. **Single-client target:** `client.primary_site` (already required at `pbn-network-config.schema.json:110-113`). No `client_domain` field.
9. **Single-client comparison rule:** exact-origin equality. Normalize to `scheme + host + port`; subdomains do not match; path/query/fragment do not enter the comparison.
10. **`Answer.author` shape:** `Person` when `client.expert_name` is set, `Organization` otherwise. Network-wide consistent. Audit asserts no mixing.
11. **CTA density placement:** `link_payload_config.qa_client_cta_density` (number, range [0.20, 0.40]). Conditionally required via JSON Schema `if/then` on `strategy.site_type_distribution.local_qa >= 1`. Deterministic from network seed.
12. **`body_link_excluded_kinds` global default:** unchanged (`["home", "about", "contact"]`). QA-specific exclusion behavior (adding `topic_cluster` and `geo_cluster`) lives in content-weaver gated on `site_type === "local_qa"`. No new exclusion-list field.
13. **Conditional sitemap fields:** `page_kind`-keyed `if/then/else` blocks (matching the `provider_name`/`city` precedent), not `site_type`-keyed.
14. **Schema templates:** 5 skeletons in Leaf 3 (`qa-home`, `qa-question-detail`, `qa-topic-cluster`, `qa-geo-cluster`, `qa-about`).
15. **Type-purity rejection:** `LocalBusiness`/`Review`/`AggregateRating` anywhere on `local_qa.*`.
16. **Audit upgrade scope:** structured `(site_type, page_kind, allowed_position)` table; runtime entity-placement, link-policy origin equality, density-ratio audit, and minimum-fields contract.
17. **Pool ownership:** Leaf 4 owns the three new pools (`qa-questions`, `qa-topics`, `qa-geo-scopes`). Pool-floor and pool-smell tests required.
18. **`templateByType` runtime trap:** ship the 3 QA business-name templates in `renderBusinessName()` in the same change that extends `SITE_TYPES`.
19. **Cross-leaf enum-identity scope:** six enum sites enumerated in the assertion fixture.
20. **Rollout:** one coordinated PR; no flag-gate.
21. **Regression harness:** 30 byte-identical fixtures (10 × 3) for the existing site types; 10-invocation acceptance fixture for `local_qa`.

### Operator-confirmed decision on dilutor handling

**Dilutor handling on `local_qa.*` pages: Path A (narrow interpretation).** Operator selected on 2026-05-10. Dilutors continue on `local_qa.*` under the existing network architecture. The operator's competitor-mention constraint is satisfied because dilutors are authority sites (not competitors; competitor domains are excluded via `banned_outbound_domains_path`). The single-client policy applies only to (i) explicit client-CTA `<a href>` insertions and (ii) `Answer.author.sameAs`/`url` chains. The audit's link-policy check distinguishes the two by ledger entry: dilutor-rendered links (recorded in `network_dilutor_ledger_path`) are exempt from origin equality; explicit CTAs and author chains are not. The network dilutor planner runs unchanged on `local_qa.*` sites with the existing per-page count from `dilutor_count_range`.

Rationale: matches the operator's stated constraint about competitor mentions; preserves uniform outbound-link footprint across the network; avoids the asymmetric fingerprint pattern that Path B would have created.

## Detailed Checklist

### A. Foundation schemas

- [ ] Add `"local_qa"` to `strategy.site_type_distribution.required` and `properties` (integer count, minimum 0).
- [ ] Add `"local_qa"` to `$defs/site/site_type` enum.
- [ ] Add `"local_qa"` to `$defs/site_override/overrides/site_type` enum.
- [ ] Add optional `client.expert_name` (string, minLength 1) and `client.expert_title` (string, minLength 1).
- [ ] Add `link_payload_config.qa_client_cta_density` (number, minimum 0.20, maximum 0.40).
- [ ] Add top-level `if/then` conditional requiring `qa_client_cta_density` only when `strategy.site_type_distribution.local_qa >= 1`.
- [ ] Update canonical examples: include `site_type_distribution.local_qa` count and at least one `local_qa` site under `sites[]`.
- [ ] Add `"local_qa"` to `ledger.schema.json` site `site_type` enum.
- [ ] Update `ledger.schema.json` canonical example.
- [ ] **Do not add** `client_domain`. **Do not change** `body_link_excluded_kinds` global default.

### B. Leaf 2 (`arch-define-entity` / persona-generator)

- [ ] Add `"local_qa"` to `SITE_TYPES` enum in `generate-persona.ts`.
- [ ] Add 12 archetype cells in `archetypes.json` for `master_practitioner | patient_teacher | field_veteran | methodical_diagnostician` × `warm | neutral | sharp`.
- [ ] Introduce `siteTypeEligibility: Record<SiteType, ArchetypeCell[]>` with the existing 24-cell set mapped to the existing three site types and the 12 new cells mapped to `local_qa` only.
- [ ] Refactor `selectCell()` (lines 348-364) to filter by `siteTypeEligibility[inputs.site_type]` first, then apply blacklist.
- [ ] Add `local_qa` entry to `templateByType` in `renderBusinessName()` (lines 395-399) with 3 templates minimum (e.g., `{geo} {topic} Answers`, `{descriptor} {topic} Q&A`, `{stem} {topic} Expert`).
- [ ] Verify the existing three site types' `eligible.length` is byte-identically unchanged.
- [ ] Acceptance harness: `(niche=hvac, geo=phoenix-az, site_type=local_qa)` × 10 personas, full output snapshotted.
- [ ] Regression harness: 30 byte-identical fixtures for the existing three site types (10 × 3).

### C. Leaf 3 (`arch-discover-page-schema`)

- [ ] Add 5 mapping cells in `mapping.json`: `local_qa.{home, question_detail, topic_cluster, geo_cluster, about}`.
- [ ] Author `qa-home.json`, `qa-question-detail.json`, `qa-topic-cluster.json`, `qa-geo-cluster.json`, `qa-about.json` template skeletons.
- [ ] In `qa-question-detail.json`: root `Question` inside `QAPage`; root `Answer` inside `Question.acceptedAnswer` (primary) or `Question.suggestedAnswer` (additional); `Answer.author` resolved per Decision 10 (Person if `client.expert_name`, Organization otherwise; `sameAs`/`url` = normalized client origin).
- [ ] Extend `02-schema/schema.example.json` with a `local_qa` reference example covering all 5 page kinds.
- [ ] Extend `forbidden_entities_per_site_type` block for `local_qa`.
- [ ] Update `slots.md` with `question_text`, `answer_body`, `topic_blurb`, `geo_blurb`, `expert_bio`.
- [ ] Negative fixtures: `Question` outside `QAPage`; `Answer` outside `Question.acceptedAnswer`/`suggestedAnswer`; `LocalBusiness` on `local_qa.*`; explicit external CTA to non-client origin; subdomain of client; mixed `Answer.author` shapes within one network.

### D. Leaf 4 (`arch-randomize-pbn-anatomy`)

- [ ] Extend `SiteType`, page-kind unions, `siteTypePageKinds` with `local_qa` and its 5 page kinds.
- [ ] Extend `page-mix-tables.json` with `local_qa` band [26, 51], floor on `question_detail >= 20`.
- [ ] Extend `parent-child-rules.json` with `local_qa` hub-and-spoke IA.
- [ ] Extend `sitemap.schema.json` with three new `if/then/else` blocks keyed on `page_kind` (matching the `provider_name`/`city` precedent), not on `site_type`.
- [ ] Author `name-pools/qa-questions/<niche>/<region_or_default>.json` pools.
- [ ] Author `name-pools/qa-topics/<niche>.json` pools.
- [ ] Author or reuse `name-pools/qa-geo-scopes/<region_or_default>.json`.
- [ ] Author or extend `name-pools/README.md` with QA pool documentation.
- [ ] Update closed-set rule documentation: enum size 3 → 4.
- [ ] Acceptance harness: 10-invocation fixture for `local_qa`.
- [ ] Pool-floor tests: `floor >= max_draw + buffer` for each new pool.
- [ ] Pool-smell tests: duplicates and near-duplicates within each pool slice.
- [ ] Halt with specific context on missing QA pool slices (matching `SLUG_POOL_MISSING` style).

### E. Leaf 7 (`design-pick-from-pool`)

- [ ] Add 5 entries to `data/page-kind-layout-rules.json` for `local_qa.{home, question_detail, topic_cluster, geo_cluster, about}` keyed `<site_type>/<page_kind>`.
- [ ] Extend `test/fixtures/leaf4-page-kinds.json` with `local_qa` page-kind coverage.
- [ ] Verify the `PAGE_KIND_LAYOUT_RULE_MISSING` halt at `generate-layout-plan.mjs:53,77` is unreachable for `local_qa/*`.
- [ ] Layout-rule fixture coverage tests for every new page kind.

### F. Leaf 9 audit (`test-audit-pbn-network`)

- [ ] Replace `checkSchemaValidity()`'s parse-only check with a structured entity-placement table at `(site_type, page_kind, allowed_position)`.
- [ ] Encode all five exception families.
- [ ] Implement minimum-fields contract on `Question.text` and `Answer.text`.
- [ ] Implement single-client policy: every explicit external CTA `<a href>` and every JSON-LD `url`/`sameAs`/`isBasedOn` external value compared against the normalized `client.primary_site` origin (exact `scheme + host + port`; subdomains rejected).
- [ ] Implement `Answer.author` shape consistency check: network-wide `Person` or `Organization`, not mixed.
- [ ] Implement `qa_client_cta_density` ratio audit across the network's `question_detail` pages.
- [ ] Implement rejection rules: `LocalBusiness`/`Review`/`AggregateRating` anywhere on `local_qa.*`.
- [ ] Extend regression harness: 10 personas × 3 existing site types × 1 niche+geo = 30 byte-identical fixtures.
- [ ] **Dilutor handling on `local_qa.*` (Path A, operator-confirmed):** distinguish dilutor-rendered links from explicit CTAs and `Answer.author` chains by their `network_dilutor_ledger_path` entry; exempt dilutor links from single-client origin equality; assert that explicit CTAs and `Answer.author.sameAs`/`url` chains are subject to origin equality. The network dilutor planner runs unchanged on `local_qa.*`.

### G. Orchestrator

- [ ] Extend the orchestrator's site-type catalog with `local_qa`.
- [ ] Per-site-type configuration entries.
- [ ] Verify cross-leaf enum identity character-for-character against the foundation schemas, Leaf 2, and Leaf 4.

### H. Content-weaver (`write-pbn-content`)

- [ ] Extend canonical page kinds with `local_qa` shapes.
- [ ] Add per-page-kind anatomies for `question_detail`, `topic_cluster`, `geo_cluster`, `about`.
- [ ] Add targeted subroutines: question prompts, answer bodies, topic blurbs, geo blurbs, expert bio.
- [ ] Implement client-link CTA insertion gated by `link_payload_config.qa_client_cta_density`, deterministic from network seed.
- [ ] Implement QA-specific body-link exclusion: when `site_type === "local_qa"`, treat `topic_cluster` and `geo_cluster` as additional exclusions on top of the configured `body_link_excluded_kinds` list.
- [ ] Add replay fixtures and contract tests.
- [ ] At least 2 fixtures per page kind covering tone divergence from existing voices.

### I. Cross-cutting verification

- [ ] Cross-leaf enum-identity assertion fixture covering all six enum sites.
- [ ] Determinism contract assertion: existing site types' `eligible.length` byte-identically unchanged.
- [ ] End-to-end acceptance harness: 10 invocations × 5 page kinds × full template-to-audit chain green.
- [ ] Negative fixtures for type-purity violations and link-policy violations (including subdomain rejection and mixed `Answer.author` shape rejection).

### J. Rollout

- [ ] One coordinated PR; no flag-gate.
- [ ] All 30 regression fixtures green before merge.
- [ ] All 10 acceptance fixtures green before merge.
- [ ] Cross-leaf enum-identity assertion green before merge.
- [ ] Reference this issue in the orchestrator's site-type catalog change log.

### K. Cleanup and follow-up

- [ ] Document deferred follow-ups in `## Addendum Log`: framework-wide single-client policy issue (deferred); `client.allowed_origins[]` for sibling-subdomain support (deferred; only if needed in a future operator scenario).
- [ ] Reconcile any remaining `pbn-quality-audit` references in docs to point at `test-audit-pbn-network`.

## Acceptance Criteria

- All existing three site types' acceptance fixtures pass byte-identically before and after this issue lands (30/30 snapshot fixtures green).
- The new site type's acceptance fixtures pass (10/10 invocations × 5 page-kind validations green; end-to-end template → audit chain green on every `question_detail`).
- Type-purity rule extends without violating existing rules; the audit allowlist explicitly encodes all five exception families.
- Single-client link policy enforced: every explicit external CTA target on every `local_qa.*` page equals the normalized `client.primary_site` origin (exact `scheme + host + port`); subdomain or path-only mismatches are rejected.
- Every `Answer.author.sameAs` (Person) or `url` (Organization) equals the normalized client origin; shape is consistent network-wide.
- `qa_client_cta_density` actual ratio falls within [0.20, 0.40] across the network's `question_detail` pages.
- `LocalBusiness`, `Review`, and `AggregateRating` anywhere on `local_qa.*` are rejected by the runtime audit.
- All affected leaves' `SKILL.md` frontmatter validates against the framework's skill schema.
- Foundation schemas and their canonical examples include `local_qa`. `client.primary_site` is the canonical client target; no `client_domain` field exists. `client.expert_name` and `client.expert_title` are optional on `client.*`. `link_payload_config.qa_client_cta_density` is conditionally required on `site_type_distribution.local_qa >= 1`.
- `link_payload_config.body_link_excluded_kinds` global default is unchanged.
- Design-picker `data/page-kind-layout-rules.json` covers every `local_qa/*` page kind; halt path is unreachable for `local_qa/*`.
- Orchestrator catalog includes `local_qa`; cross-leaf enum identity holds character-for-character across all six enum sites.
- Leaf 4's closed-set rule documentation reflects the new enum size (4, not 3).
- Leaf 2's `selectCell()` is site-type-scoped; `eligible.length` for the existing three site types is byte-identically unchanged.
- Leaf 2's `templateByType` includes a `local_qa` entry shipped in the same change as the `SITE_TYPES` extension.
- The conditional sitemap-schema additions (`question_text`, `topic_slug`, `geo_scope`) are keyed on `page_kind`.
- No runtime site-type DSL is introduced.
- The single coordinated PR lands atomically; no flag-gated sequential rollout window exists.
- Dilutor handling on `local_qa.*` matches Path A (operator-confirmed): the audit distinguishes dilutor-rendered links from explicit CTAs and `Answer.author` chains by ledger entry; dilutor links pass origin equality exemption; explicit CTAs and `Answer.author.sameAs`/`url` chains fail audit if their origin is not the normalized `client.primary_site`.

## Done Means

- All deliverables exist on disk under the affected leaves' skill folders, the foundation schemas, the orchestrator, and `write-pbn-content`.
- Regression harness is green (byte-identical 30/30).
- New site-type acceptance harness is green, including end-to-end chain verification and link-policy enforcement.
- Cross-leaf enum-identity assertion fixture is green.
- `name-pools/README.md` exists or is extended with QA pool documentation.
- Both planning consultants and both implementation consultants have substantive independent positions and substantive rebuttal addendums by the end of the implementation phase.
- The issue is referenced in the orchestrator's site-type catalog change log.
- The operator selected Path A on the dilutor fork (2026-05-10); deliverables, audit logic, and acceptance criteria reflect Path A.

## Decision

Approve and ship `local_qa` per the synthesis above. All 21 locked decisions stand; the dilutor fork is resolved as Path A. The plan is execution-ready and awaits user approval to advance from `P-synth-` to `I-draft-`.

Headline of the merged plan:

1. **Site type:** `local_qa`, fourth closed-set entry. No DSL, no other site types.
2. **Page kinds:** 5 (`home`, `question_detail`, `topic_cluster`, `geo_cluster`, `about`); hub-and-spoke IA; page-mix band [26, 51] with `question_detail >= 20`.
3. **Persona family:** 12 cells = 4 archetypes × 3 temperaments; site-type-scoped eligibility preserves existing-site-type determinism byte-identically; 30 byte-identical regression fixtures gate merge.
4. **Foundation schemas:** drop `client_domain` (use existing `client.primary_site`); add optional `client.expert_name` + `client.expert_title`; add `link_payload_config.qa_client_cta_density` (range [0.20, 0.40]) conditionally required via JSON Schema `if/then` on `site_type_distribution.local_qa >= 1`; six concrete enum/property edits across `pbn-network-config.schema.json` and `ledger.schema.json`; canonical examples updated.
5. **Single-client policy:** exact-origin equality (`scheme + host + port`); subdomains do not match; applies to (i) explicit client-CTA `<a href>` and (ii) `Answer.author.sameAs`/`url` chains.
6. **`Answer.author` shape:** deterministic from `client.expert_name` presence; network-wide consistent; `Person` (with `name`, optional `jobTitle`, `sameAs`) or `Organization` (with `name = client.name`, `url`) — never mixed in one network; audit asserts.
7. **Dilutor handling (Path A):** dilutors continue on `local_qa.*` under the existing architecture; audit distinguishes dilutor links from explicit CTAs and `Answer.author` chains by `network_dilutor_ledger_path` entry; dilutor links exempt from origin equality.
8. **`body_link_excluded_kinds`:** global default unchanged; QA-specific exclusion of `topic_cluster`/`geo_cluster` lives in content-weaver gated on `site_type === "local_qa"`.
9. **Conditional sitemap fields:** `question_text`, `topic_slug`, `geo_scope` keyed on `page_kind` (matching the `provider_name`/`city` precedent at `sitemap.schema.json:129-170`).
10. **Audit upgrade:** structured `(site_type, page_kind, allowed_position)` table; minimum-fields contracts; origin-equality on explicit external CTAs and JSON-LD URL-like fields; `qa_client_cta_density` ratio audit; type-purity rejection of `LocalBusiness`/`Review`/`AggregateRating` on `local_qa.*`.
11. **Cross-leaf scope:** six enum sites enumerated in the assertion fixture (`pbn-network-config.schema.json:$defs/site/site_type`, `pbn-network-config.schema.json:$defs/site_override/overrides/site_type`, `ledger.schema.json` site `site_type`, Leaf 2 `SITE_TYPES`, Leaf 4 `SiteType`, orchestrator catalog).
12. **Pools:** Leaf 4 owns `qa-questions`, `qa-topics`, `qa-geo-scopes`; pool-floor (`floor >= max_draw + buffer`) and pool-smell tests required.
13. **Rollout:** one coordinated PR; no flag-gate; 30 byte-identical regression fixtures + 10-invocation acceptance fixture green before merge.

Residual risks: cross-leaf enum identity drift (mitigated by the six-site assertion fixture); `templateByType` runtime halt (mitigated by shipping QA business-name templates in the same change as `SITE_TYPES`); pool-floor underflow on the 20-40 question_detail band (mitigated by pool-floor tests with buffer).

Open follow-ups (out of scope for this issue): framework-wide single-client policy issue (deferred); `client.allowed_origins[]` for sibling-subdomain support (deferred until a real operator scenario requires it).

## Addendum Log

- 2026-05-05: Initial planning brief drafted for `local_directory` site type. Issue created in `06-integration/`.
- 2026-05-10: Codex's and Claude's independent planning positions written for `local_directory`. First-round and second-round rebuttals written. Synthesis completed; issue advanced to `P-synth-`.
- 2026-05-10: Operator scrapped `local_directory` direction. Reason: directory schema is intrinsically multi-business (`ItemList` of multiple `LocalBusiness` entries) and cannot satisfy the framework-wide single-client constraint that every external link and mention point only at `client_domain`. The `local_directory` deliverables, findings, and locked decisions were discarded.
- 2026-05-10: Operator-led brainstorm of replacement site types. ~30 candidates surveyed across categories (editorial/publication, reference/explainer, practical/decision-tool, Q&A/expert, place/portfolio, engagement, distinct-voice). Filtered by operator constraints: schema-distinct priority + reference/practical/Q&A categories + no aggregators + local-friendly anchoring is enough.
- 2026-05-10: Operator locked the new direction: `local_qa` only, drop `local_data_hub` from candidates, bake single-client link policy into this issue (no separate framework-wide policy issue at this time), page kinds at standard 5, page-count band at medium 26-51.
- 2026-05-10: Plan rewritten for `local_qa`. Consultant files reset to placeholders (their `local_directory` content was archived to their own addendum logs; bodies are fresh pending). Issue renamed `P-synth-expand-site-types` → `P-draft-expand-site-types` to reflect that consultant positions for the new direction had not yet been written.
- 2026-05-10: Codex's independent planning position for `local_qa` written. Key contributions: drop `client_domain` in favor of `client.primary_site`; expert identity on foundation `client.*` (not persona); CTA density inside link-policy surface; site-type-scoped persona eligibility.
- 2026-05-10: Claude's independent planning position for `local_qa` written. Key contributions beyond Codex's: `link_payload_config.qa_client_cta_density` as the concrete sibling field (not OR-hedged); `site_type_distribution` typed-object shape edits (4 concrete changes); conditional sitemap precedent is `page_kind`-keyed (not `site_type`-keyed); `templateByType` runtime-trap call-out; six-location cross-leaf enum-identity scope. Disclosure: codex.md was loaded into context by a system-reminder before this pass, so independence was partial; mitigated by grounding in four live-repo reads.
- 2026-05-10: Codex's rebuttal addendum against Claude's independent position. Concurred on four big-ticket items. Pushed back on `body_link_excluded_kinds` global default change (regression risk for QA-less networks); on unconditional `qa_client_cta_density` requiredness; on subdomain ambiguity in the single-client comparison rule. Adopted Claude's `page_kind`-keyed sitemap correction.
- 2026-05-10: Claude's first-round rebuttal addendum against Codex's independent position. Concurred on every load-bearing call. Refined Codex's hedged "link_payload_config OR orchestrator-derived" placement to a concrete sibling field. Extended with five concrete additions. Disagreed substantively on Risk 7 dilutor handling (recommended narrow interpretation: dilutors continue; single-client policy applies only to explicit CTAs and `Answer.author` chains).
- 2026-05-10: Claude's second-round rebuttal addendum (deeper-debate exception, written at user's explicit request). Targeted Codex's first rebuttal. Conceded three points: (1) extension (a) `body_link_excluded_kinds` revised to content-weaver behavior gated on `site_type === "local_qa"`; (2) `qa_client_cta_density` conditionally required via JSON Schema `if/then` on `site_type_distribution.local_qa >= 1`; (3) exact-origin equality (`scheme + host + port`) locked as the normalization rule. Adopted Codex's explicit `Answer.author` shape encoding with network-wide consistency requirement. Pressed the dilutor disagreement as the one fork Codex's rebuttal silently bypassed.
- 2026-05-10: Synthesis completed. 21 decisions locked from convergence; 1 user-choice fork remained (dilutor handling on `local_qa.*` pages). Plan rewritten as one coherent post-synthesis document. Issue renamed `P-draft-expand-site-types` → `P-synth-expand-site-types` in both the active worktree and the main checkout via `git mv`.
- 2026-05-10: Operator confirmed Path A on the dilutor fork (dilutors continue on `local_qa.*` under the existing architecture; single-client policy applies only to explicit CTAs and `Answer.author` chains; audit distinguishes by `network_dilutor_ledger_path` entry). All 22 planning decisions are now locked. `## Decision` section finalized. Plan is approval-ready; user approval advances to `I-draft-`.
