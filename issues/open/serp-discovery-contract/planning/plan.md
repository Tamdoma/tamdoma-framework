# Planning Brief

Issue root: `issues/open/serp-discovery-contract/`
Seed: `issues/open/serp-discovery-contract.md`

## User Intent Snapshot

- **Requested change**: Realign the `analysis/competitor-discovery` subroutine's external SERP contract — endpoint path, request parameters, and response parsing — to the live Ahrefs v3 SERP API as one coherent unit, and stop deriving the API `country` parameter from an SEO location token.
- **Outcome sought**: An API-mode audit pull reaches competitor discovery and returns discovered competitors (or a clean empty set with recorded exclusions) without a SERP API error, so the pull phase can continue into competitor pulling and the competitor-inclusive normalise.
- **Why this matters now**: Every API-mode run of this audit hits the fault deterministically — the discovery call 404s on every queried keyword — so the audit is silently forced to target-only and loses competitor benchmarking. It is a contract defect baked into the subroutine, not a per-run data glitch.
- **Constraints and exclusions**: Treat endpoint + params + parser as one contract (no URL-only swap); preserve the existing correct discovery logic (cluster selection, filters, dedupe, exclusions, discovery cap); never reuse a location token as a country code; exclude remediation of the specific in-flight run that exposed the defect.
- **Decision trigger**: The corrected endpoint/parameter/response contract and the `country` default are pinned to authoritative sources, and the contract documentation in the subroutine matches the corrected live surface and itself.

## Scope

In scope (systemic contract repair on `analysis/competitor-discovery`):

- The subroutine's contract with the live Ahrefs v3 SERP API: endpoint path, request parameters, and response parsing, realigned together against the live endpoint's actual payload.
- The mapping of audit inputs to the SERP request's `country` parameter: a valid country code (explicit discovery country field or a safe default code), never a location token.
- The `## SERP Endpoint Contract` documentation block and procedure step 6 in `competitor-discovery.md`, plus any cited request/response fields, so the doc and the live surface agree.
- An offline-simulated guard/test that exercises the discovery request against the documented contract, per the skill's "no live Ahrefs calls in tests" convention.

## Non-Goals

- Re-running or repairing the specific in-flight audit run that surfaced this; its target pulls and spent quota are reusable as-is.
- Broader competitor-selection heuristics (filters, dedupe, ranking, discovery cap) that are already correct and unrelated to the request/response contract.
- A one-off manual endpoint substitution without realigning the response parser and parameters.
- Any change to sibling pull leaves (`data/ahrefs-*-pull`) or the competitor pull leaf, except as a reuse reference for the corrected contract shape.

## Deliverables

- Corrected `## SERP Endpoint Contract` block and procedure step 6 in `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`.
- A corrected `country`-parameter resolution rule in the same subroutine.
- A corrected response-parsing rule that matches the live payload shape and still produces the locked `DiscoveredCompetitor.source_clusters[]` fields (`cluster_id`, `queried_keyword`, `serp_rank_at_discovery`).
- An offline-simulated discovery-contract guard/test consistent with the skill's existing test conventions under `tests/`.
- Updated subroutine verification checklist entries reflecting the corrected contract.

## Inputs Reviewed

- `issues/open/serp-discovery-contract.md` — seed report (source material).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md` — the defective subroutine.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` — parent skill, subroutine registry, dispatch contract.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md` — sibling live-API leaf used as the host-codebase pattern for a correct Ahrefs v3 request/response contract.
- `issues/config.yaml` — grounding configuration.

## Findings

1. **Endpoint/response contract drift.** `competitor-discovery.md` (block at line 105–120, procedure step 6 at line 129) hard-codes `GET https://api.ahrefs.com/v3/keywords-explorer/serp-overview` with `select=position,url,title&limit=3` and parses a flat "top organic candidates" list. The seed records that the live API returns HTTP 404 for that path, and that the responding path returns a `positions[]`-shaped payload that the flat parser does not match. Pinned against the live Ahrefs v3 docs (Fork A resolved): the correct standalone endpoint is `GET https://api.ahrefs.com/v3/serp-overview/serp-overview`; the response is a top-level `positions[]` array whose objects expose `position`, `url`, `title`, and `type` (an array distinguishing `organic` / `paid_top` / SERP features); the organic-position cap parameter is `top_positions` (the doc's `limit` is not a valid parameter); and `country` requires an ISO 3166-1 alpha-2 two-letter code. The endpoint, the request schema, and the response parser must be realigned to this together. (Source: <https://docs.ahrefs.com/api/reference/serp-overview/get-serp-overview>)
2. **Input-to-parameter conflation.** Line 116 resolves `country=<manifest.discovery.country || manifest.target_site_tokens.location_tokens[0] || "us">`. `location_tokens` are SEO city/region names used for anchor/geo analysis; they are never valid Ahrefs `country` codes. The middle fallback term must be removed so `country` sources only an explicit country field or a safe default code.
3. **Host-codebase pattern exists.** The sibling `data/ahrefs-anchors-pull` leaf already encodes the correct shape of a live Ahrefs v3 call: `GET https://api.ahrefs.com/v3/<explorer>/<endpoint>` with an explicit `select`, `Accept: application/json`, a non-200 `API_ERROR` HALT carrying status + body, and `x-api-units-cost-total-actual` quota accounting. The corrected discovery contract should match this established pattern rather than invent a parallel one.
4. **Testing convention is fixed.** The subroutine's own verification list ("No live Ahrefs calls are made by tests or examples") and the sibling leaf both require offline simulation. The new guard must simulate the endpoint offline.

## Decision Framing

Both forks raised in the planning grill pass are resolved; the fix is now mechanically bounded.

- **Fork A — source of truth for the corrected live contract (RESOLVED: research and pin now).** The corrected contract was researched against the live Ahrefs v3 docs and pinned in Findings #1 and Workstream 1: endpoint `GET https://api.ahrefs.com/v3/serp-overview/serp-overview`; request `keyword`, `country` (ISO 3166-1 alpha-2), `select=position,url,type`, `top_positions=3`; response parsed from the top-level `positions[]` array, filtered to objects whose `type` includes `organic`, mapping `position` → `serp_rank_at_discovery` and `url` → host. The pinned contract is presented to the operator for confirmation before either consultant position is written.
- **Fork B — the safe default `country` code (RESOLVED: default to `"us"`).** The `country` resolution becomes `manifest.discovery.country || "us"`; the `location_tokens[0]` middle term is removed. `"us"` is a valid ISO 3166-1 alpha-2 code, so the default satisfies the live API contract.

## Detailed Checklist

### Workstream 1 — Pin the corrected live contract (decision gate, RESOLVED)

- [x] Resolve Fork A: established the authoritative live Ahrefs v3 SERP endpoint and response shape against the live docs.
- [x] Pinned contract:
  - Endpoint: `GET https://api.ahrefs.com/v3/serp-overview/serp-overview`
  - Request: `keyword=<queried_keyword>`, `country=<manifest.discovery.country || "us">` (ISO 3166-1 alpha-2), `select=position,url,type`, `top_positions=3`, headers `Authorization: Bearer $AHREFS_API_KEY` and `Accept: application/json`.
  - Response: top-level `positions[]`; keep objects whose `type` array includes `organic`; map `position` → `serp_rank_at_discovery`, `url` → host for slug derivation.
- [x] Mapped the live response to the locked `DiscoveredCompetitor.source_clusters[]` fields (`cluster_id` from the cluster, `queried_keyword` from the request, `serp_rank_at_discovery` from `position`) so downstream types are unchanged.
- [ ] Implementer confirms the exact `select` column identifiers (`position`, `url`, `type`) are accepted by the live endpoint at execution time; `title` is dropped from `select` as unused by the locked types.

### Workstream 2 — Realign the subroutine contract (one unit)

- [ ] Rewrite `## SERP Endpoint Contract` (lines 105–120) with the corrected endpoint `serp-overview/serp-overview`, the corrected request fields (`select=position,url,type`, `top_positions=3`, `country` ISO alpha-2), and `Accept: application/json`, mirroring the `data/ahrefs-anchors-pull` pattern.
- [ ] Rewrite procedure step 6 (line 129) so the request uses `top_positions=3` (not `limit`) and the "take top three organic candidates per cluster" extraction reads `data.positions[]`, filtering to `type` includes `organic`.
- [ ] Preserve the fixed discovery cap (`5 * 3 = 15`), the five-cluster selection, dedupe, filters, and exclusions exactly.
- [ ] Confirm `SERP_API_ERROR` / `API_ERROR` HALT semantics still carry status + response body.

### Workstream 3 — Fix the country-parameter mapping

- [ ] Replace the `country` resolution to read `manifest.discovery.country || "us"`; remove the `location_tokens[0]` term.
- [ ] Confirm `location_tokens` remain reserved for their existing geo/anchor role elsewhere (no other consumer regresses).

### Workstream 4 — Documentation alignment

- [ ] Update every doc assertion in `competitor-discovery.md` that names the endpoint, parameters, or response shape so the doc agrees with the corrected live contract and itself.
- [ ] Update the subroutine `## Verification` checklist to assert the corrected contract.

### Workstream 5 — Offline contract guard

- [ ] Add an offline-simulated test/guard that exercises the discovery request shape and response parsing against the documented contract.
- [ ] Confirm the guard makes no live Ahrefs call and matches the skill's existing test layout/conventions under `tests/`.

## Acceptance Criteria

- Running the audit pull phase in API mode reaches competitor discovery and returns discovered competitors (or a clean empty set with recorded exclusions) without a SERP API error, allowing the pull phase to proceed into competitor pulling and the competitor-inclusive normalise.
- The discovery request sends a valid country code; with no explicit country configured, it uses a safe default code rather than a location token.
- The subroutine's documented endpoint, request parameters, and response parsing match the live Ahrefs v3 SERP API and each other.
- The fix is contract-level and deterministic across targets, not a per-run manual patch.
- An offline-simulated guard exercises the corrected contract and makes no live Ahrefs call.

## Done Means

- `competitor-discovery.md` endpoint block, procedure step 6, country resolution, response parsing, and verification list all describe one coherent corrected live SERP contract.
- The offline guard passes and is wired into the skill's test conventions.
- No regression to the preserved discovery logic, sibling leaves, or `location_tokens` consumers.

## Grounding Anchors

- `issues/config.yaml`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`

## Doc/Code Tensions

- `analysis/competitor-discovery.md` `## SERP Endpoint Contract` (lines 105–120) and procedure step 6 (line 129) document `GET https://api.ahrefs.com/v3/keywords-explorer/serp-overview` with `select=position,url,title&limit=3` and a flat "top organic candidates" parse. The doc text is confirmed verbatim against the live surface. The seed records that the live API 404s on this path and that the responding path returns a `positions[]`-shaped payload the parser does not match. Confirmed against the live Ahrefs v3 docs: the correct path is `GET https://api.ahrefs.com/v3/serp-overview/serp-overview`, the cap parameter is `top_positions` (not `limit`), and the response is a top-level `positions[]` array of `{position, url, title, type, …}` objects — so the documented endpoint, the `limit` parameter, and the flat-list parse are all wrong. (diverged)
- `analysis/competitor-discovery.md` line 116 resolves `country=<manifest.discovery.country || manifest.target_site_tokens.location_tokens[0] || "us">`, confirmed verbatim. The doc's own parameter contract is internally unsound: `location_tokens[0]` is a city/region name and is never a valid Ahrefs `country` code. (diverged)

## Addendum Log

- 2026-06-08 — Issue created from seed `issues/open/serp-discovery-contract.md` (single-issue import; no series breakdown present). Grounding anchors re-resolved against live surfaces; both seed-asserted tensions confirmed against `competitor-discovery.md`.
- 2026-06-08 — Planning grill pass invoked ("Grill me if needed"): two material forks raised to the operator (Fork A: live-contract source of truth; Fork B: safe default `country` code).
- 2026-06-08 — Grill resolved: Fork A → research and pin now (endpoint `serp-overview/serp-overview`, `positions[]` response, `top_positions` cap, pinned against live Ahrefs v3 docs); Fork B → default `country` to `"us"`. Awaiting operator confirmation of the pinned contract before consultant positions are written.
- 2026-06-09: Cross-issue dependency (textual) — the seeded `issues/open/ahrefs-cost-contract.md` also edits `analysis/competitor-discovery.md`, but the **competitor cap** (`discovery_cap: 15` → configurable, default 3), not the SERP contract. This issue edits the `## SERP Endpoint Contract` block + procedure step 6 in that same file — disjoint sections. Note: `cluster-taxonomy-contract` edits step 5 (query derivation) of the same file too, so **three issues touch `competitor-discovery.md`**. No logical conflict; expect merge churn. Coordinate merge order (ahrefs-cost-contract lands the cap; serp + cluster rebase their sections onto it).
