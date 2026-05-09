# Planning — Cloudflare Domain Purchaser

## User Intent Snapshot

- **Requested change**: Stand up the per-network domain-purchase skill that, for each site in the network, generates 5–15 candidate slugs (mix of exact-match, partial-match, branded), checks Cloudflare Registrar API availability authoritatively, surfaces a single network-level operator approval round (one approved slug per site), registers each approved domain **directly on that site's assigned hosting account from `infra.cf_hosting_pool[]`** so registration and DNS hosting live on the same account, polls registration workflow to terminal success, verifies the registered domain's authoritative Cloudflare nameservers are publicly resolvable across multiple resolvers, and writes per-site `purchase_log.json` plus a network-level `purchase-index.json` BEFORE Leaf 11 (cf-pages-deployer) runs. Ledger gets the `domain` field populated per site; per-site `purchase_log.json` records every step.
- **Outcome sought**: A deterministic per-network purchase pass that (a) suggests a discoverable mix of slugs per site AND optionally merges operator-supplied candidates (e.g. expired-domain finds from an external tool dropped into per-site `08-domain/operator_supplied_candidates.json`) into the same candidate list, (b) authoritatively checks availability via `POST /accounts/{account_id}/registrar/domain-check` in batches of up to 20, (c) prefilters candidates by price-guard + premium-flag BEFORE the operator sees the matrix, (d) collects one operator approval round at the network level, (e) re-checks availability for approved slugs immediately before each registration POST, (f) registers each approved domain on its assigned hosting account via `POST /accounts/{account_id}/registrar/registrations` staggered within `deployment.jitter_min_hours`, (g) polls `registration-status` until terminal `succeeded`, (h) ensures the per-domain CF zone is present on the same hosting account (consume the registration-returned zone if empirically proven, else idempotently fetch-or-create), (i) verifies multi-resolver DNS resolution sees the registered domain's authoritative CF nameservers, (j) writes per-site `purchase_log.json` with full audit trail, and (k) populates the ledger's `domain` field per site.
- **Why this matters now**: Domains are the second framework/external-world boundary (after Leaf 11 deploy). The purchase + activation step is the upstream gate for every cf-pages-deployer invocation — Leaf 11 halts `DOMAIN_NOT_READY` if registration or zone activation is incomplete. The same-day-purchase footprint risk is unmitigated without staggered purchase timestamps. WHOIS clustering is a footprint risk: a centralized purchasing account would put all N domains' WHOIS records under one fingerprint. Registering each domain on its assigned hosting account distributes WHOIS across N accounts, which actually IMPROVES the footprint posture compared to the seed's literal one-purchasing-many-hosting topology. Operator approval needs to be a single batched round per network, not 10–50 separate prompts.
- **Constraints and exclusions**: The purchaser does NOT deploy (Leaf 11). The purchaser does NOT generate persona content (Leaves 2–7). The purchaser does NOT manage hosting-account API tokens beyond reading them per-site to perform registration + zone work (the pool is owned by Leaf 1 / Leaf 11). The purchaser does NOT renew domains beyond setting `auto_renew` at registration (out of scope v1). The purchaser does NOT transfer domains between CF accounts post-registration (registering directly on the assigned hosting account removes the need for transfer or cross-account delegation). The purchaser does NOT auto-purchase premium-flagged domains (current CF Registrar API does not support premium registration). The purchaser does NOT promise a refund window (current CF Registrar policy treats successful registrations as non-refundable; rollback is manual-support-review only). The purchaser does NOT run slug-generation LLM calls in parallel with operator approval — generation completes first, approval is a single batched round, then registration fires.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when a 10-site network produces 10×{5–15} candidate slugs (mix verified), one operator round approves 10 slugs, 10 registrations succeed on the respective assigned hosting accounts with `purchase_at_actual` spread across the configured jitter band, all 10 zones are confirmed present on the matching hosting accounts, multi-resolver propagation verifies authoritative CF nameservers for every domain, and Leaf 11's `DOMAIN_NOT_READY` precondition is satisfied for every site.

## Scope

This issue produces a new sibling skill at `.claude/skills/dev-cf-domain-purchase/`, heavyweight production skill, `disable-model-invocation: true`, `workspace: development`, partitioned across `phases` (`per-network`, `per-site`, `rollback`, `dry-run-availability`), `prep` (`generate-slug-candidates`, `check-availability`, `operator-approve`), `connectors` (`cf-registrar-register`, `cf-zone-resolve`), and `validation` (`preflight`, `verify-activation`, `post-purchase`).

In scope:

- New skill `.claude/skills/dev-cf-domain-purchase/` with five top-level entry modes:
  - `phases/per-network` — full pipeline (generate → check → prefilter → approve → re-check → register → poll → resolve-zone → verify → log) run once per network.
  - `phases/per-site` — single-site re-run for resume / repair on a failed site.
  - `phases/rollback` — emergency revert: cancel pending operator approval, surface manual-support-review messaging for purchased-but-unverified domains (no time-boxed refund promise).
  - `phases/dry-run-availability` — cost-free exploration mode: runs slug generation + availability check + price-guard prefilter; emits per-site `08-domain/purchase_log.dry-run-availability.json`; does NOT prompt for operator approval; does NOT advance ledger; does NOT call any billable endpoint.
  - `phases/account-status-report` — operator-initiated read-only inventory of the current network's `cf_hosting_pool[]`: lists zones per account, joins against `GET /accounts/{account_id}/registrar/registrations` for registrar provenance, classifies each zone as belonging to this project (authoritative via ledger) OR another project (heuristic via deterministic homepage outbound-link extraction with confidence score) OR `unreachable` / `no-link-detected` / `ambiguous`; emits a Markdown table to terminal AND `09-network/account-status-report.json`. **Read-only**: NO purchase calls, NO zone mutation, NO registration mutation, NO ledger advancement; the only files written are `09-network/account-status-report.json` and the homepage-label cache under `09-network/account-status-cache/`. Halts `PROJECT_MONEY_SITE_REQUIRED` if `domain.project_money_site` is unset, since the report's core function is distinguishing this-project zones from other-project zones using the money-site label as the project identity. Operator flags: `--refresh` (bypass 24h homepage-label cache); `--include-noise-domains` (disable noise filter for debugging).
- Slug-generation subroutine producing 5–15 candidates per site with explicit type breakdown:
  - **Exact-match** (1–3 slugs): `<niche-keyword><city|geo>` e.g. `chicagohvac.com`. Deterministic templates first; LLM fallback only if templates exhaust.
  - **Partial-match** (2–5 slugs): synonym swap on the niche keyword + geo; LLM-generated, deterministic-PRNG-seeded so resume reproduces the same set.
  - **Branded** (2–7 slugs): persona's `business_name` slugified + hyphen-stripped + suffix variants (`co`, `pro`, `group`, `team`, `hq`).
  - **Operator-supplied** (0–N, additive): if a per-site `08-domain/operator_supplied_candidates.json` file is present, its `candidates: ["domain1.com", ...]` list is merged into the candidate set with `slug_type: "operator-supplied"`. Use case: operator finds expired domains via an external tool (ExpiredDomains.net, SpamZilla, etc.) and curates a list per site. The skill does not validate expired-domain-specific properties (DA, backlink history, drop date) — that work belongs to the external tool. Operator-supplied candidates are additive: they count toward the per-site total but the 5–15 min/max applies to slug-gen output only (slug-gen targets `max(0, candidates_per_site_min − operator_supplied_count)` to `max(0, candidates_per_site_max − operator_supplied_count)`). Mix-ratio targets (exact ≥ 2, partial ≥ 4, branded ≥ 4) are advisory floors when operator-supplied is present, not strict requirements. Each operator-supplied entry is still subject to the same format validation (lowercase-hyphen-only, 4–32 chars, no leading/trailing/double hyphens, no all-numeric, valid TLD); entries failing validation are filtered into `candidates_filtered_pre_approval[]` with `reason: "format_invalid"`.
  - All slugs lowercase-hyphen-only, length 4–32 chars, no hyphens at start/end, no consecutive hyphens, no all-numeric, no homoglyphs. TLD pool defaults to `.com .net .io .co` per network config; `.com` weighted 2× others by default. (TLD pool restriction is bypassed for operator-supplied candidates — operator may provide any TLD CF Registrar supports.)
  - Per-site `slug_generation_seed = sha256(network_id|site_id|"slug-gen-v1"):16chars` exposed in `purchase_log.json`. Regen seeds: `sha256(network_id|site_id|"slug-gen-v1-regen-N"):16chars`. Network-config field `domain.slug_generation_seed_version` (default `"v1"`) records the seed version. Operator-supplied candidates are exempt from seed-driven reproduction (they are external input, not generator output) and survive regenerations unchanged.
- Availability-check subroutine that calls `POST /accounts/{account_id}/registrar/domain-check` in batches of up to 20 candidates; per-batch `account_id` is the candidates' assigned hosting account. Response fields stored: `registrable: bool`, `reason: string|null`, `tier: string`, `pricing.registration_cost: number`, `pricing.renewal_cost: number`. Rate-limit handling shared with Leaf 11 (exponential backoff, bounded retries, distinguish 429 from quota-exhausted).
- Pre-approval prefilter: candidates that fail `max_price_usd_per_domain` OR carry the premium tier flag OR have `registrable: false` are filtered OUT of the operator's approval matrix and recorded in `purchase_log.candidates_filtered_pre_approval[]` with reason. Operator override `--allow-premium` does NOT enable automated premium purchase (current CF Registrar API does not support it); it surfaces premium candidates in the matrix with a `manual_purchase_required` annotation so the operator can register them out-of-band and report the registration ID back. If a site has zero post-filter candidates, that site enters regen-budget loop BEFORE the network-level approval prompt fires; if regen-budget exhausts and the site still has zero post-filter candidates, halt `NO_VIABLE_CANDIDATES_FOR_SITE: <site_id>` BEFORE prompting the operator on the other sites.
- Operator-approval subroutine producing **one** AskUserQuestion call per network with the prefiltered approval matrix: per-site rows, each row showing post-filter candidates with prices in the operator's billing currency. Operator-supplied candidates are tagged `[operator-supplied]` (or `[expired]` if the operator-supplied file declares `source_label: "expired"` at the file root) in the option label so the operator can distinguish curated finds from generated slugs. Includes a "regenerate candidates for site X" escape hatch (re-runs slug-gen + availability + prefilter for a single site, re-prompts via a single follow-up AskUserQuestion); regen does NOT re-load operator-supplied candidates, since those are external input. Regen budget per site is `domain.slug_regeneration_budget` (default 1, configurable 0–3). A `--auto-approve` operator flag bypasses the round and auto-picks the highest-priority post-filter candidate per site (priority: operator-supplied → exact-match → branded → partial-match — operator-supplied wins because the operator explicitly curated them); records the auto-approval origin in `operator_approval.approved_via = "auto"`.
- Pre-registration availability re-check: for every approved slug, re-call `domain-check` immediately before issuing the `registrations` POST. If any approved slug has flipped to `registrable: false`, halt with `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE: <site_id>` and back out the entire registration loop without partial purchases.
- Network-total spend cap gate: after operator approval but BEFORE the first registration POST, sum the approved-slugs `pricing.registration_cost`. If it exceeds `domain.max_total_spend_usd_per_network` (default 500), surface a confirmation AskUserQuestion ("approved slugs total $X exceeds configured cap $Y; approve overage Y/N?"). On N, halt `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` and back out the operator approval (no registrations fire). Per-account sub-cap `domain.max_spend_per_hosting_account_usd` (default 100) enforced the same way.
- Registration subroutine that, per site, swaps `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` to the **assigned hosting account** credentials, calls `POST /accounts/{account_id}/registrar/registrations` with `{ name: "<slug>.<tld>", auto_renew: <network-config-default>, ... }`, captures the registration response (which may be `201 Created` terminal-success OR `202 Accepted` non-terminal). On `202` or any non-terminal status, polls `registration-status` (endpoint shape captured during the empirical-verification gate) every `registration_status_poll_interval_seconds` (default 10) until terminal `succeeded` OR `failed` OR `domain.registration_status_max_wait_seconds` (default 600) elapses. Only mark the registration successful in `purchase_log` and advance `08-domain` state to `registered` when the workflow is terminal `succeeded`. Purchase timestamps are scheduled by the orchestrator; the purchaser trusts the `purchase_at` it is invoked with.
- Registration idempotency: before each `registrations` POST, generate `_registration_idempotency_key = sha256(network_id|site_id|domain|"register"):16chars` and store it in `purchase_log`. If the POST response is lost (timeout, connection reset), retry — on retry, BEFORE re-issuing the POST, call the documented registrations-lookup endpoint to check if a registration with that name already exists on that account. If yes, treat as "the original POST succeeded" and proceed to status polling. If no, retry the POST. Record the retry path in the registration block.
- Zone-resolution subroutine that, after registration is terminal `succeeded`, ensures the per-domain CF zone is present on the same hosting account. Two branches selected by the empirical-verification gate:
  - **Auto-zone branch** (used only if empirical verification proves `registrations` returns a usable zone object on the same account): consume `registration_response.zone.{id, name_servers}` directly, record in `purchase_log.zone`.
  - **Explicit-zone branch** (default until empirical verification confirms otherwise): `GET /zones?name=<domain>&account.id=<hosting-account-id>` to check if a zone already exists. If yes, consume its `{id, name_servers}`. If no, `POST /zones`. Same `_zone_creation_idempotency_key + GET-before-retry` pattern.
- Activation-verification subroutine (multi-resolver DNS poll): for each resolver in `dns_propagation_resolvers` (default `["1.1.1.1", "8.8.8.8", "208.67.222.222", "9.9.9.9"]`), query `NS <domain>`. Compare returned nameservers against `purchase_log.zone.name_servers`. Pass condition: ALL resolvers return target nameservers. Poll every `dns_propagation_poll_interval_seconds` (default 30) until pass condition OR `dns_propagation_max_wait_seconds` (default 600) exhausted. Record per-resolver per-attempt result with `ttl_seconds: number` in `propagation_check.attempts[]`. Surface min/max TTL across passing resolvers. Per-TLD overrides via `domain.dns_propagation_max_wait_seconds_per_tld` (object map, default empty; `.io` typically needs 7200+).
- Pre-activation registrar-status check: BEFORE polling resolvers, call the documented registration-status endpoint and inspect for any `clientHold`, `serverHold`, or equivalent blocking state. If present, log it and wait up to `domain_clienthold_max_wait_seconds` (default 300) for it to clear. If still present after timeout, halt `DOMAIN_REGISTRAR_HOLD_PERSISTS: <hold-types>` and surface CF support URL.
- Per-site `purchase_log.json` written under `08-domain/purchase_log.json`. Required fields: `_schema_version`, `_purchaser_skill_version`, `_purchase_run_id`, `iso_timestamp`, `cf_assigned_hosting_account_id`, `cf_assigned_hosting_label`, `domain`, `tld`, `slug_type` (enum: `exact|partial|branded|operator-supplied`), `slug_generation_seed`, `slug_generation_seed_version`, `operator_supplied_candidates_loaded` (boolean — true if the per-site `operator_supplied_candidates.json` file was present and read), `operator_supplied_source_label` (string|null — copied from the operator-supplied file's `source_label` field if set, e.g. `"expired"`, `"hand-curated"`, or null if file absent), `candidates_offered: [{slug, slug_type, registrable, reason, tier, pricing}]`, `candidates_filtered_pre_approval: [{slug, slug_type, reason, tier, pricing}]`, `operator_approval: { approved_slug, approved_at, operator_token, approved_via }`, `purchase_at_planned`, `purchase_at_actual`, `_registration_idempotency_key`, `registration_response: { workflow_id, terminal_status, expires_at, auto_renew_requested, auto_renew_returned, attempts: [...] }`, `zone: { id, name_servers, branch: "auto"|"explicit", _zone_creation_idempotency_key | null }`, `propagation_check: { resolvers_checked, all_resolved, last_check_at, attempts: [{resolver, ts, returned_ns, matches_target, ttl_seconds}], min_ttl_observed, max_ttl_observed }`, `whois_privacy_confirmation: { method: "api"|"operator", value, recorded_at, operator_token? }`, `preflight_notes`, `dry_run: boolean`.
- Network-level `09-network/purchase-index.json` aggregator with `_schema_version`, `iso_timestamp`, `last_updated_by_site`, `purchases: [{ site_id, state: pending|approved|registered|zone_resolved|verified|failed, purchase_at_planned, purchase_at_actual, domain, cf_assigned_hosting_label }]`. Atomic-write on every per-site state change.
- Ledger advancement: appends `domain`, `tld`, `cf_assigned_hosting_label` to the per-site ledger entry; advances `state` to `domain_ready` (new ledger state added by Leaf 1 coordination); `phase_log[]` gets entry for `08-domain` with `status: ok` (or `failed`).
- Dry-run support: when `operational_toggles.dry_run == true`, the skill performs slug generation + availability check + prefilter + operator approval, but emits a fully-shaped `purchase_log.json` with `dry_run: true`, the planned registration + zone-resolution actions, and `registration_response: null`, `zone: null`, `propagation_check: null`. Ledger does NOT advance to `domain_ready`. Billable endpoints (`registrations`) are skipped; non-billable endpoints DO fire.
- Rate-limit handling: shared with Leaf 11 — exponential backoff (`cf_api_initial_backoff_seconds`, `cf_api_max_backoff_seconds`, `cf_api_max_retries`), distinguish hard 429 (real backoff) from quota-exhausted (immediate halt with `CF_HOSTING_ACCOUNT_QUOTA_EXHAUSTED: <account-id>`), distinguish quota-exhausted from billing-failure (`CF_HOSTING_ACCOUNT_BILLING_FAILURE: <account-id>`).
- Multi-account preflight (`validation/preflight`): for EACH assigned hosting account in the network's site set, run: (a) `wrangler whoami` (or `/user/tokens/verify`) and assert returned account ID matches the configured pool entry — halt `CF_ACCOUNT_FINGERPRINT_MISMATCH: <pool-label>`; (b) verify CF Registrar enrollment via the documented account-info endpoint — halt `CF_REGISTRAR_NOT_ENROLLED: <account-id>` with enrollment URL; (c) verify Registrar ToS acceptance — halt `CF_REGISTRAR_TOS_NOT_ACCEPTED: <account-id>`; (d) verify ≥1 valid payment method — halt `CF_HOSTING_ACCOUNT_NO_PAYMENT_METHOD: <account-id>`; (e) verify billing currency matches `domain.cf_billing_currency` (default `"USD"`) — halt `CF_BILLING_CURRENCY_MISMATCH: <account-id> expected=<...> actual=<...>`; (f) WHOIS-privacy verification: if a documented contacts/redaction API endpoint exists, call it and assert privacy enabled — halt `WHOIS_PRIVACY_NOT_ENABLED: <account-id>`; if no documented endpoint exists, surface a per-account AskUserQuestion at preflight time and record `whois_privacy_confirmation: { method: "operator", ... }` per account; (g) verify token scopes include Registrar-Edit (subsumes Registrar-Read for the audit phase) + Account-Read + Billing-Read + Zone-Edit + DNS-Edit; (h) if the operator has set `domain.account_zone_warning_threshold` (optional integer; default unset), verify current zone count + planned additions for each account stays at or below the threshold (`CF_HOSTING_ACCOUNT_ZONE_LIMIT_APPROACHING: <account-id>` warning, halt only if `domain.account_zone_threshold_is_hard: true` is also set; otherwise warn-and-continue). Cloudflare's currently-documented API surface does not assert a fixed account-level zone cap, so the skill does not hardcode one — operators set the threshold based on their own knowledge of their plan tier. **Multi-account partial-failure halt**: if ANY account fails ANY check, halt `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` with the per-account failure breakdown across every account. Do NOT proceed-with-the-passing-accounts; the operator must remediate all failures and resume.
- Concurrent-network purchase guard: `validation/preflight` checks for and acquires per-account lockfiles at `.spec/orchestrator/locks/cf-account-<account-id>.lock`. If present + recent (modified within `cf_account_lock_max_age_seconds`, default 3600), halt `HOSTING_ACCOUNT_LOCKED_BY_OTHER_NETWORK: <account-id> <other-network-id>`. Acquire lock for every account in the pool used by this network; release on completion or halt.
- Concurrency cap: `cf_purchase_max_concurrent_per_account` (default 3) caps in-flight CF API calls per hosting account. Cross-account fanout is unlimited.
- Failure-handling for unavailable preferred slugs: if every candidate for a site comes back `registrable: false` after prefilter, regenerate (regen budget per site, default 1). If still no viable candidate after regen exhausts, halt `NO_VIABLE_CANDIDATES_FOR_SITE: <site_id>` BEFORE prompting the operator on the other sites.

Out of scope:

- CF Pages project upload (Leaf 11).
- Domain renewal beyond `auto_renew` at registration (out of scope v1).
- Validation of expired-domain-specific properties (DA, backlink history, drop date, prior-content review, spam-history check) on operator-supplied candidates. The operator's external tool owns that decision; the skill consumes the curated list as-is and only validates CF-eligibility (format, registrability via `domain-check`, price guard).
- Discovery of expired domains (no scraping of expired-domain marketplaces, no integration with specific external tools). The operator drops a curated JSON file; the skill reads it.
- Domain transfer between CF accounts post-registration (chosen path is same-account registration).
- Cross-account nameserver delegation as a registration mechanism (rejected — current CF Registrar Registration Update endpoint supports only `auto_renew`; documented CF DNS policy says CF Registrar domains must remain on CF nameservers).
- Centralized purchasing-account topology (rejected — see Findings 2 + Decision; the seed's `cf_purchasing_account` field is dropped from v1 schema entirely).
- Premium-domain automated registration (rejected — current CF Registrar API does not support premium registration).
- Refund automation or time-boxed refund promises (rejected — current CF Registrar policy treats successful registrations as non-refundable).
- Custom DNS records beyond the registration-default zone (the deployer attaches the custom domain to its CF Pages project on the same hosting account's zone).
- Email forwarding setup (operator configures manually if needed).
- The `purchase_at` scheduler itself (owned by Leaf 17).
- Ownership of the `infra.cf_hosting_pool[]` schema or rotation strategy (owned by Leaf 1).
- Operator-tooling design system for the approval prompt (HTML preview is deferred to a Leaf 14 follow-on).
- Slug-generation that consults Google search results.
- Multi-purchasing-account topology (orthogonal to v1; redundant under path 1 since N hosting accounts already provide N billing surfaces).

## Non-Goals

- Slug generation purely from LLM with no deterministic template path. Rejected: deterministic templates produce more discoverable slugs at lower cost.
- Per-site operator approval rounds. Rejected: a 10-site network = 10 prompts = 10 context-switches.
- Synchronous blocking on `purchase_at` inside the purchaser. Orchestrator owns scheduling.
- Cross-account domain transfer or cross-account nameserver delegation. Rejected: not API-supported by current CF Registrar surface.
- Centralized purchasing account. Rejected: see Findings 2 + Decision.
- Automated premium-domain purchase. Rejected: not API-supported.
- Time-boxed refund promise in rollback messaging. Rejected: not policy-supported.

## Deliverables

1. New skill folder `.claude/skills/dev-cf-domain-purchase/` (generated by `meta-create-skill`).
2. Partitioned subroutines (14 entries):
   - `phases/per-network` — full network purchase pipeline.
   - `phases/per-site` — single-site resume / repair.
   - `phases/rollback` — manual-support-review messaging; ledger marked `failed`; no time-boxed refund promise.
   - `phases/dry-run-availability` — cost-free exploration (slug-gen + availability check + prefilter; no operator approval; no ledger advancement; no billable endpoint).
   - `phases/account-status-report` — operator-initiated read-only inventory: lists zones per account in current network's pool, joins against per-account `GET /registrar/registrations` for provenance, deterministically extracts homepage outbound links for non-ledger zones to infer project labels, renders Markdown table + `09-network/account-status-report.json`. No purchase calls; no zone or registration mutation; no ledger advancement. Halts `PROJECT_MONEY_SITE_REQUIRED` if `domain.project_money_site` unset.
   - `prep/generate-slug-candidates` — exact-match (deterministic), partial-match (LLM with PRNG seed), branded (persona-derived); merges optional per-site `08-domain/operator_supplied_candidates.json` with `slug_type: "operator-supplied"`.
   - `prep/check-availability` — `POST /registrar/domain-check` batched (≤20 per call) with shared rate-limit handling.
   - `prep/operator-approve` — single AskUserQuestion call rendering the prefiltered per-site matrix; "regenerate for site X" escape; supports `--auto-approve`.
   - `connectors/cf-zone-list` — paginated `GET /zones?account.id=<account-id>&per_page=50` with cursor traversal; returns `[{id, name, status, name_servers, created_on, modified_on}]`; shared rate-limit handling. Reused by `validation/preflight` (zone-count check) AND `phases/account-status-report` (zone inventory). Extraction-now (not deferred to v1.1) is justified by two concrete consumers in v1.
   - `connectors/cf-registrar-register` — `POST /registrar/registrations` with idempotency key + GET-before-retry; `registration-status` workflow polling; explicit `auto_renew` value.
   - `connectors/cf-zone-resolve` — auto-zone branch (empirical-gate-confirmed) OR explicit-zone branch (uses `cf-zone-list` to check existence then `POST /zones` if absent); records branch in `purchase_log.zone.branch`.
   - `validation/preflight` — multi-account fingerprint + Registrar enrollment + ToS + payment-method + billing-currency + WHOIS-privacy + token-scope + (operator-configured) zone-capacity threshold; multi-account-partial-failure halt; per-account lockfile acquisition.
   - `validation/verify-activation` — pre-poll registrar-status check (clientHold/serverHold); multi-resolver DNS poll with TTL recording; per-TLD timeout overrides.
   - `validation/post-purchase` — `purchase_log.json` schema-valid; ledger advanced; `purchase-index.json` atomic-write succeeded; `_purchase_run_id` recorded.
3. `data/purchase-log.schema.json` — JSON Schema for `08-domain/purchase_log.json`. `slug_type` enum: `exact|partial|branded|operator-supplied`.
4. `data/purchase-index.schema.json` — JSON Schema for `09-network/purchase-index.json`.
5. `data/slug-template-rules.json` — exact-match templates, partial-match synonym hints, branded suffix variants.
6. `data/operator-supplied-candidates.schema.json` — JSON Schema for the optional per-site `08-domain/operator_supplied_candidates.json` input file. Shape: `{ "_schema_version": "1.0.0", "site_id": "<site-id>", "source_label": "expired"|"hand-curated"|null, "candidates": ["domain1.com", "domain2.net", ...] }`. `candidates` is a list of fully-qualified domain strings; the skill validates format and feeds them through the same availability + prefilter + approval pipeline.
6a. `data/account-status-report.schema.json` — JSON Schema for `09-network/account-status-report.json`. Top-level shape: `{ _schema_version, _report_run_id, generated_at, current_project_label (= domain.project_money_site), current_network_id, accounts: [{ cf_assigned_hosting_account_id, cf_assigned_hosting_label, zones_used, zones_warning_threshold | null, near_capacity (boolean | null — null when threshold unset), registrar_registrations_count, label_breakdown: { "<label>": { is_current_project, count, zones: [...], label_source: "ledger"|"registrar_list"|"homepage_outbound_links"|"unreachable"|"no_link_detected"|"ambiguous" } }, zones: [{ name, status, name_servers, created_on, modified_on, registration_source: "cf_registrar"|"imported"|"unknown", registrar_status, privacy_mode, locked, registered_at, label, label_source, label_confidence: number | null, fetched_at | null, cached_at | null, redirect_chain | null }] }], network_summary: { accounts_in_pool, total_zones, this_project_zones, other_projects: [...], unreachable_zones, no_link_detected_zones, ambiguous_zones, accounts_at_threshold: [] } }`. `label_confidence` is null for authoritative sources (ledger, registrar_list) and a 0–1 score for heuristic homepage-link extraction.
6b. `data/noise-domains.json` — operator-extensible list of domains excluded from the homepage outbound-link count when classifying non-ledger zones (analytics, CDN, fonts, social media platforms). Default list includes `google-analytics.com`, `googletagmanager.com`, `fonts.googleapis.com`, `cdn.jsdelivr.net`, `cloudflare.com`, `cloudflareinsights.com`, `facebook.com`, `twitter.com`, `linkedin.com`, `youtube.com`, `instagram.com`, `tiktok.com`, `gravatar.com`, `wp.com`, `wordpress.com`. Operators extend by editing the file.
7. Operator quickref at `kit/quickref.md` LEADING with operator-burden walkthrough (per-account setup time estimate; ordered checklist: create CF account → enroll Registrar → accept ToS → attach payment method → verify WHOIS-privacy default → mint token with required scopes), then the **account-reuse model** section (hosting accounts are a long-lived shared pool that the operator builds over time; each network's `infra.cf_hosting_pool[]` picks a subset; the same account may host zones for multiple networks/projects subject to whatever per-account zone limit the operator's plan tier imposes — the skill does not hardcode a Cloudflare-side cap; the same credit card on multiple accounts is supported — Cloudflare doesn't constrain it and footprint posture is unaffected since public WHOIS is masked; the skill re-verifies preflight on every run; locks are per-account so concurrent multi-project runs serialize automatically), then per-network invocation walkthrough, dry-run + dry-run-availability workflows, the **account-status-report** workflow (when to invoke; the `domain.project_money_site` requirement; what the terminal table shows; how to read `09-network/account-status-report.json`; the `--refresh` cache-bypass flag; the heuristic-vs-authoritative label distinction; the `data/noise-domains.json` extension point), expected wall-clock per network size, slug regeneration semantics, the operator-supplied-candidates workflow (drop `08-domain/operator_supplied_candidates.json` per site before invocation; format example; expired-domain external-tool note; precedence in `--auto-approve` priority order), refund-request procedure (manual support review only; no time-boxed promise), sticky-assignment semantics on resume, the `--allow-premium` / `--auto-approve` / `--no-partial-match` / `--refresh` operator flags, the named billable smoke-test gate procedure, security boundary (token never logged or written to purchase_log or account-status-report).
8. Network-config additions (coordinate with Leaf 1):
   - `domain.tld_pool` (array of strings, default `[".com", ".net", ".io", ".co"]`).
   - `domain.tld_weighting` (object, default `{".com": 2, ".net": 1, ".io": 1, ".co": 1}`).
   - `domain.candidates_per_site_min` (integer, default 5).
   - `domain.candidates_per_site_max` (integer, default 15).
   - `domain.exact_match_count_target` (integer, default 2).
   - `domain.partial_match_count_target` (integer, default 4).
   - `domain.branded_count_target` (integer, default 4).
   - `domain.slug_regeneration_budget` (integer, default 1, range 0–3).
   - `domain.slug_generation_seed_version` (string, default `"v1"`).
   - `domain.max_price_usd_per_domain` (number, default 25).
   - `domain.max_total_spend_usd_per_network` (number, default 500).
   - `domain.max_spend_per_hosting_account_usd` (number, default 100).
   - `domain.cf_billing_currency` (string, default `"USD"` — 3-letter ISO).
   - `domain.auto_renew_default` (boolean, default `true` — sent as the `auto_renew` value in every `registrations` POST; current CF default is `false`).
   - `domain.dns_propagation_max_wait_seconds` (integer, default 600).
   - `domain.dns_propagation_max_wait_seconds_per_tld` (object map, default empty).
   - `domain.dns_propagation_poll_interval_seconds` (integer, default 30).
   - `domain.dns_propagation_resolvers` (array of strings, default `["1.1.1.1", "8.8.8.8", "208.67.222.222", "9.9.9.9"]`).
   - `domain.registration_status_max_wait_seconds` (integer, default 600).
   - `domain.registration_status_poll_interval_seconds` (integer, default 10).
   - `domain.purchase_jitter_share_with_deploy` (boolean, default `true`).
   - `domain.cf_purchase_max_concurrent_per_account` (integer, default 3).
   - `domain.cf_account_lock_max_age_seconds` (integer, default 3600).
   - `domain.domain_clienthold_max_wait_seconds` (integer, default 300).
   - `domain.project_money_site` (string|null, default null — the project's money-site domain that satellite-network sites link to from their homepages; required for `phases/account-status-report` to run, optional for purchase phases).
   - `domain.account_zone_warning_threshold` (integer|null, default null — operator's plan-tier zone count above which the report flags `near_capacity` and the preflight emits `CF_HOSTING_ACCOUNT_ZONE_LIMIT_APPROACHING`; unset means no threshold check).
   - `domain.account_zone_threshold_is_hard` (boolean, default false — when true, preflight halts on threshold breach instead of warn-and-continue).
   - `domain.account_status_report_cache_ttl_seconds` (integer, default 86400 — homepage-label cache TTL for `phases/account-status-report`; only inferred labels are cached, never authoritative sources).
   - `domain.account_status_report_homepage_fetch_timeout_seconds` (integer, default 5).
   - `domain.account_status_report_homepage_max_redirects` (integer, default 3).
   - `domain.account_status_report_label_ambiguity_ratio` (number, default 0.15 — if the second-most-linked external domain's count is within this ratio of the most-linked, label = `"ambiguous"` instead of forcing the top pick).
   - Add new ledger state `domain_ready` between `<initial>` and `built`.
   - Add `08-domain/` folder to canonical per-site filesystem template.
   - **Removed from v1 schema (not added)**: `cf_purchasing_account_id`, `cf_purchasing_account_token_env`. Path 1 has no central purchasing account; carrying these fields would create illegal config states at the financial boundary.

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 322–329 (CF topology), 331–337 (Domain Registration Flow), 535–544 (Leaf 12 spec), 125–137 (CF infra config), 139–142 (deployment jitter bands).
- Sibling Leaf 11 brief (`P-draft-cf-pages-deployer/planning/plan.md`) — confirmed deployer reads `domain` from ledger; halts on missing/unverified domain. Confirmed picker subroutine pattern (`prep/pick-hosting-account` with sticky-after-first); this skill duplicates it for v1.
- Sibling Leaf 11 claude.md — confirmed C1 account-fingerprint preflight pattern; mirror per-account here.
- Leaf 1 brief (foundation) — confirmed network-config schema additions are coordinated through Leaf 1.
- Glob `.claude/skills/{dev-domain*,dev-cf-domain*,cast-registrar*,dev-registrar*}/SKILL.md` — confirmed no existing CF-Registrar / domain-purchase skill.
- Persona schema (Leaf 2 brief) — confirmed `business_name` field exists.
- Niche/geography fields — confirmed at network-config root (`niche`, `geography.city`, `geography.region`).
- Cloudflare Registrar API documentation review (Codex 2026-05-08): availability via `POST /accounts/{account_id}/registrar/domain-check` (batch up to 20, fields `registrable`, `reason`, `tier`, `pricing.{registration_cost,renewal_cost}`); discovery via `GET /accounts/{account_id}/registrar/domain-search` (discovery-only); registration via `POST /accounts/{account_id}/registrar/registrations` (returns `201` terminal-success or `202` non-terminal); status polling via `registration-status` until terminal `succeeded`/`failed`; Registration Update endpoint supports `auto_renew` ONLY (no nameserver mutation); CF Registrar domains must use CF nameservers per CF DNS policy; successful registrations are non-refundable; `auto_renew` defaults to `false` and must be set explicitly; premium domain registration is not currently supported by the API. These corrections invalidated the brief's earlier guessed endpoint paths and the cross-account delegation mechanism.
- `.claude/workflow/skill-shape-contract.md` — recognized partition vocabulary; 12-entry partition layout fits cleanly.
- `SERIES.md` Skill Creation Standard — implementation phase MUST use `meta-create-skill` via Task subagent.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `dev-cf-domain-purchase/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 12 partitioned subroutines, the three JSON Schemas, the test harness, and the body of `kit/quickref.md` are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `dev-cf-domain-purchase`
- **description** (40–80 words): "Registers per-site Cloudflare-Registrar domains directly on each site's assigned hosting account for satellite-network sites. Generates 5–15 candidate slugs per site (exact-match, partial-match, branded) with deterministic-PRNG seeding; batches CF Registrar availability checks via domain-check; prefilters by price and premium tier; collects one network-level operator approval round; registers staggered within configured jitter band; polls registration-status to terminal succeeded; ensures per-domain zone is present on the same account; verifies multi-resolver DNS propagation. Multi-account preflight with partial-failure halt. Network purchase index for orchestrator polling. Halt-on-failure preserves forensic state."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist):
  1. Mode dispatch (`per-network`, `per-site`, `rollback`, `dry-run-availability`).
  2. Multi-account preflight with partial-failure halt; lockfile acquisition.
  3. Generate slug candidates per site.
  4. Batch availability checks via `domain-check`.
  5. Pre-approval prefilter.
  6. Single AskUserQuestion approval matrix; regen escape; spend-cap gate.
  7. Pre-registration availability re-check.
  8. Registration loop with workflow polling and idempotency-key + GET-before-retry.
  9. Zone resolution (auto-branch or explicit-branch per empirical gate).
  10. Pre-activation registrar-status check (clientHold/serverHold).
  11. Multi-resolver DNS poll with TTL recording.
  12. Emit `08-domain/purchase_log.json`; atomic-update `09-network/purchase-index.json`.
  13. Advance ledger to `domain_ready`; on halt do NOT advance.
- **validation-checks** (distilled from Acceptance Criteria below).
- **subroutines** (ordered):
  1. `phases/per-network`
  2. `phases/per-site`
  3. `phases/rollback`
  4. `phases/dry-run-availability`
  5. `phases/account-status-report`
  6. `prep/generate-slug-candidates`
  7. `prep/check-availability`
  8. `prep/operator-approve`
  9. `connectors/cf-zone-list`
  10. `connectors/cf-registrar-register`
  11. `connectors/cf-zone-resolve`
  12. `validation/preflight`
  13. `validation/verify-activation`
  14. `validation/post-purchase`

The skill's frontmatter (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `allowed-tools: Read, Write, Glob, Grep, Bash, WebFetch, AskUserQuestion`, `workspace: development`, `model: opus`, partitioned-skill template) is generated by `meta-create-skill` from `kit/partitioned-skill-template.md`.

### Direct-authored enrichment files (post-generation edits)

- 12 TypeScript module bodies (one per subroutine).
- `data/purchase-log.schema.json` — JSON Schema, draft 2020-12, strict.
- `data/purchase-index.schema.json` — JSON Schema for the network aggregator.
- `data/slug-template-rules.json` — exact-match templates, partial-match synonym hints, branded suffix variants.
- Acceptance harness under `test/`: multi-account preflight partial-failure, fingerprint mismatch on a hosting account, all-unavailable + regen budget exhausted, premium-domain hard-filtered, DNS propagation timeout, registration `202`-then-poll-to-success, registration `202`-then-poll-to-failed, billing failure mid-purchase, partial purchase + rollback flow with manual-support-review messaging, sticky assignment on resume, jitter band compliance verification, network-total-spend-cap exceeded gate, pre-registration availability flip halt, zone auto-branch fixture vs explicit-branch fixture, currency mismatch halt, lockfile contention halt, clientHold-clears-during-wait, clientHold-persists-halt.
- `kit/quickref.md` body filled with operator-burden leading section plus all items in Deliverables item 7.

### Cross-skill considerations

- **Leaf 1 (foundation)**: 24 network-config additions + new ledger state `domain_ready` + `08-domain/` filesystem folder. Direct-authored edits to `pbn-network-config.schema.json` and the per-site directory template. Note explicit removal of `cf_purchasing_account_*` from v1 schema.
- **Leaf 11 (deployer)**: precondition contract — Leaf 11 halts `DOMAIN_NOT_READY` if `domain` is missing OR `08-domain/purchase_log.json` shows `propagation_check.all_resolved != true` OR the domain's account in `purchase_log.cf_assigned_hosting_account_id` does not match Leaf 11's resolved hosting account for that site (sticky-via-ledger).
- **Leaf 11's hosting-account picker pattern** (`prep/pick-hosting-account`): purchaser duplicates the same sticky-after-first contract locally for v1.
- **Leaf 17 (orchestrator)**: orchestrator owns `purchase_at` scheduling AND the `purchase-index.json` polling cadence; respects `cf_purchase_max_concurrent_per_account`.
- **Leaf 13 (status report)**: renders `09-network/purchase-index.json` + per-site `domain` + `propagation_check` + WHOIS-privacy status; surfaces failed sites with manual-support-review pending.
- **Leaf 16 (tear-down)**: reads `purchase_log.json` to derive registration workflow ID + assigned hosting account zone IDs.
- **Persona schema (Leaf 2)**: branded slug generation reads `persona.business_name`.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in this order:

1. **Empirical non-billable verification first.** Use a CF test account (operator-supplied) to call `domain-search`, `domain-check`, `/user/tokens/verify`, `GET /zones`, and any documented `registration-status` schema endpoints. Capture real response shapes. Pin connector data classes against captured non-billable shapes. Verify the existence and shape of: account-info enrollment endpoint, billing/payment-methods endpoint, registrations lookup endpoint, contacts/redaction endpoint (for WHOIS-privacy). For any endpoint NOT empirically verified, the connector MUST treat it as "unknown" and route to the operator-confirmation fallback (preflight surfaces an AskUserQuestion).
2. Compose the meta-create-skill handoff JSON; write to `.spec/orchestrator/handoffs/dev-cf-domain-purchase.json`.
3. Spawn a Task subagent invoking `meta-create-skill` with that handoff path as `$ARGUMENTS`.
4. Read the meta-skill's execution log; verify `dev-cf-domain-purchase/SKILL.md` and the 12 subroutine folders + `scripts/.gitkeep` + `kit/quickref.md` template-stub were generated.
5. Run framework verification: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
6. Direct-author the JSON Schemas FIRST: `data/purchase-log.schema.json`, `data/purchase-index.schema.json`, `data/slug-template-rules.json`.
7. Direct-author the 12 per-subroutine TypeScript bodies — order: `validation/preflight` first, then `prep/generate-slug-candidates`, `prep/check-availability`, `prep/operator-approve`, `connectors/cf-registrar-register`, `connectors/cf-zone-resolve`, `validation/verify-activation`, `validation/post-purchase`, then the four `phases/*` orchestration entries.
8. Direct-author the acceptance harness under `test/` against the captured fixtures.
9. Fill the `kit/quickref.md` body (operator-burden leading section).
10. Coordinate Leaf 1 schema additions (24 fields + new ledger state + filesystem folder; note removal of `cf_purchasing_account_*`).
11. Coordinate Leaf 11's `DOMAIN_NOT_READY` halt-condition contract.
12. **Named billable live-registration smoke-test gate.** Explicit AskUserQuestion to the operator containing: the test slug + TLD, expected billed cost in operator's billing currency, expected wall-clock duration, post-test cleanup procedure (transfer-out or domain-letter-delete via support, since registrations are non-refundable), explicit Y/N approval. On Y: run the gate, capture real `registrations` POST + `registration-status` polling responses, write fixture for future regression, attach to test harness. On N: halt the implementation phase before connector code is declared ready.
13. Re-run framework verification and acceptance harness with the smoke-test fixture in place.
14. Each direct edit recorded in the implementation log with rationale "post-generation enrichment of template-scaffolded file."

## Findings

1. **CF Registrar is the right tool, not third-party registrars.** The seed pins CF Registrar. Reasons: at-cost pricing, API-first registration, the same account that registers can immediately host the DNS, one CF API surface for both registration and zone management. Trade-off: each hosting account must be enrolled in CF Registrar with a payment method; the quickref must surface this up front.

2. **Same-account registration is the v1 topology, NOT cross-account delegation.** The seed proposed a centralized purchasing account purchasing all domains, then delegating each domain's nameservers to the matching hosting account. The current CF Registrar API does not support cross-account nameserver delegation: the Registration Update endpoint accepts `auto_renew` only, and CF DNS policy mandates that CF-registered domains use CF nameservers. Path-1 (register on the assigned hosting account directly) is the only API-feasible same-day-buildable Cloudflare option. As a footprint argument, path-1 is also strictly BETTER than the seed's centralized-purchasing topology: WHOIS records distribute across N accounts (one per site) instead of clustering under one purchasing account, which makes reverse-WHOIS attribution materially harder. The cost of path-1 is operator setup work; since the operator is already creating N hosting accounts, this is incremental.

3. **CF Registrar API endpoints in the original brief were stale or guessed.** Authoritative endpoints: `POST /accounts/{account_id}/registrar/domain-check` (availability, batch ≤20), `POST /accounts/{account_id}/registrar/registrations` (registration, may return `201` terminal or `202` non-terminal), `registration-status` (workflow polling). The brief's earlier `GET /registrar/domains/<domain>` and `POST .../registrar/domains/<domain>/purchase` paths were incorrect.

4. **Registration is a workflow, not a synchronous POST.** A `202 Accepted` response means non-terminal — the purchaser MUST poll `registration-status` until terminal `succeeded` before writing `domain_ready`. Treating registration as synchronous would let Leaf 11 deploy against a domain that is not actually registered.

5. **Premium domain registration is not API-supported.** `--allow-premium` cannot mean automated purchase. The flag's only valid v1 semantics: surface premium candidates in the approval matrix with a `manual_purchase_required` annotation; operator registers them out-of-band and reports back the registration ID for `purchase_log` reconciliation.

6. **Successful CF Registrar registrations are non-refundable.** Rollback messaging must say "manual support review only; refund eligibility is at Cloudflare's discretion and is not API-promised." No 5-day refund window claim, no automated refund request.

7. **`auto_renew` defaults to `false` at registration.** The purchaser must set it explicitly in every `registrations` POST. Network-config field `domain.auto_renew_default` (default `true`) records the operator's choice; both `auto_renew_requested` and `auto_renew_returned` are recorded in `purchase_log`.

8. **Slug-generation algorithm: deterministic templates + persona derivation first; LLM only for partial-match; optional operator-supplied passthrough.** Exact-match (`<niche><city>`, `<city><niche>`) is template-driven. Branded slugs derive from `persona.business_name` (slugify + suffix variants). Partial-match (synonym swaps) uses LLM with PRNG-seeded prompt for resume reproducibility. Operator-supplied candidates (e.g. expired domains curated from external tools like ExpiredDomains.net or SpamZilla) are an additive fourth source: the operator drops a per-site `08-domain/operator_supplied_candidates.json` file before invocation, the skill merges its `candidates[]` list into the candidate set with `slug_type: "operator-supplied"`, and those entries flow through the same `domain-check` → prefilter → approval → register pipeline as generated slugs. The skill validates format and CF registrability but does NOT validate expired-domain-specific properties (DA, backlink history, drop date) — the external tool owns that decision. Operator-supplied entries take priority in `--auto-approve` ordering (operator-supplied → exact → branded → partial).

9. **Single network-level operator approval round is mandatory.** Per-site approval breaks operator focus. Approval matrix is prefiltered by price-guard + premium-tier + registrable status BEFORE the operator sees it; sites with zero post-filter candidates enter regen-budget loop BEFORE the network-level prompt fires; if regen exhausts and a site still has zero post-filter candidates, the network halts before any approval round runs. `--auto-approve` flag bypasses the round.

10. **DNS verification machinery is identical to the original cross-account design; only the comparison target shifts.** Multi-resolver NS-record fanout with TTL recording per resolver per attempt remains the verification method. Under path-1 the comparison target is the registered domain's authoritative CF nameservers as recorded in `purchase_log.zone.name_servers`.

11. **Registration-to-zone relationship is empirically unverified.** CF docs do not pin the exact zone object, zone ID, or `name_servers` array returned by `registrations`. The implementation plan keeps both branches: auto-zone (consume `registration_response.zone` if empirical verification confirms shape) OR explicit-zone (`GET /zones?name=<domain>` + create-if-absent). Default branch is explicit-zone; auto-zone is unlocked only after empirical verification confirms it.

12. **Idempotency keys + GET-before-retry handle lost-response failure modes.** Both `registrations` and `POST /zones` are not natively idempotent. The skill records `_registration_idempotency_key` and `_zone_creation_idempotency_key` per site; on lost-response retry, calls a documented lookup endpoint to detect "the original POST succeeded" before re-issuing.

13. **Multi-account preflight is partial-failure-halt, not partial-success-proceed.** Under path-1 the network's site set spans N hosting accounts. If 8 of 10 accounts pass preflight and 2 fail, halt `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` with per-account breakdown — operators may want to fix the 2 first and resume; silent proceed-with-the-8 strands sites at undefined state.

14. **Operator-burden documentation in `kit/quickref.md` is mandatory.** A 50-site network = 50 CF Registrar enrollments + 50 ToS acceptances + 50 payment methods + 50 WHOIS-privacy verifications + 50 tokens with the right scopes. The quickref must lead with the per-account setup walkthrough so operators discover the cost BEFORE preflight halts on account 8 of 50.

15. **clientHold / serverHold check lives on `registration-status` (and any documented registration-detail endpoint), not on a guessed `registrar/domains` GET.** The intent — "don't run multi-resolver poll while a registrar-level hold is suppressing DNS resolution" — is preserved; the endpoint is fixed to the verified API surface.

16. **WHOIS-privacy verification fallback uses operator confirmation when no documented API endpoint exists.** If CF exposes a documented contacts/redaction endpoint, preflight calls it per account and asserts privacy. If no documented endpoint exists, preflight surfaces a per-account AskUserQuestion at preflight time and records `whois_privacy_confirmation: { method: "operator", value, recorded_at, operator_token }` per account in `purchase_log`.

17. **Network-total spend cap is a real-money guard.** A 50-site network at ~$15/domain = $750. Adding `domain.max_total_spend_usd_per_network` (default 500) plus `domain.max_spend_per_hosting_account_usd` (default 100) catches sticker-shock cases pre-registration with a single confirmation AskUserQuestion.

18. **Concurrent-network-purchase guard prevents per-account billing/zone collisions.** Two networks running purchase pipelines concurrently against overlapping hosting accounts can corrupt each other's lockfile state. Per-account lockfile under `.spec/orchestrator/locks/cf-account-<account-id>.lock` with `cf_account_lock_max_age_seconds` staleness is the v1 mechanism.

19. **Hosting accounts are reusable across projects; same credit card across multiple accounts is supported and expected.** The operator builds up Cloudflare accounts over time and references subsets of them in different networks' `infra.cf_hosting_pool[]`. The skill assumes this reuse model: the same account may host zones from N different networks/projects (subject to whatever per-account zone limit the operator's plan tier imposes, surfaced via the optional `domain.account_zone_warning_threshold` field). The same payment method may be attached to multiple accounts — Cloudflare does not constrain this, and for footprint purposes it's acceptable: the public WHOIS surface is masked by privacy, and a shared card creates only a Cloudflare-internal billing link, not a public reverse-WHOIS link. The skill verifies "≥1 valid payment method per account" but does NOT enforce or detect card uniqueness across accounts; whether to share or split is the operator's footprint policy. The existing runtime primitives — per-account preflight, per-account lockfile, per-account zone-warning-threshold check, per-network sticky assignment via ledger, env-var token indirection — handle reuse correctly with no new code, schema, or config field. The mental model the operator must hold is: "my CF accounts are a long-lived shared pool; each network config picks a subset; the skill treats every per-network run as independent and re-verifies the relevant accounts each time."

20. **Account-status-report is a deterministic read-only inspection phase, NOT an LLM/WebFetch summarization phase.** The skill is `disable-model-invocation: true` and the report may inspect hundreds of zones across multiple accounts. Homepage classification must use deterministic code: a plain HTTP client (Bun's native `fetch`), bounded redirect-following (default 3), explicit timeout (default 5s), regex-based or DOM-based extraction of `<a href>` outbound links, hostname canonicalization, noise-domain filtering, count aggregation, and an explicit confidence/ambiguity calculation. The skill does NOT use Claude Code's `WebFetch` tool (which invokes an LLM to summarize fetched pages and is unsuitable both per the skill's invocation contract and at the report's fan-out scale). The `WebFetch` allow-listing in the skill's frontmatter remains for the empirical-verification gate's small-batch documentation reads; the report itself uses Bash-invoked Bun scripts with `fetch`. Label sources are explicitly tagged: `ledger` (authoritative for this-project zones), `registrar_list` (authoritative for same-account CF Registrar provenance), `homepage_outbound_links` (heuristic, with confidence score), `unreachable` / `no_link_detected` / `ambiguous` (no-label outcomes). The heuristic label is never silently treated as authoritative.

21. **Account-level zone capacity is operator-knowledge, not a Cloudflare API fact.** Earlier drafts of this brief asserted a "50-zone CF free-tier limit" and built preflight halt logic around it. Current Cloudflare API documentation does not establish a fixed per-account zone cap that the skill can pin against. The synthesized brief replaces the hardcoded check with an optional operator-configured threshold (`domain.account_zone_warning_threshold`, default unset; `domain.account_zone_threshold_is_hard`, default `false`). When the threshold is unset, the report shows `zones_used` only and does not flag `near_capacity`; when set, the report flags accounts at or above the threshold and the preflight emits `CF_HOSTING_ACCOUNT_ZONE_LIMIT_APPROACHING` (warn) or halts (when `_is_hard: true`). This avoids encoding an unverified Cloudflare-side fact into the skill's halt conditions.

22. **Project identity = money-site domain (operator convention).** The current project is identified by the domain that this network's satellite sites link out to from their homepages. The new optional field `domain.project_money_site` records that identity. `phases/account-status-report` requires this field (halts `PROJECT_MONEY_SITE_REQUIRED` if unset) because the report's central question — "which zones are mine for THIS project, and what other projects share these accounts?" — is meaningless without a project label. Ledger membership is the authoritative source for this-project zones; `domain.project_money_site` is the human-readable label applied to those rows. For non-ledger zones on the same accounts, the same money-site convention is applied heuristically via homepage outbound-link extraction.

23. **Registrar provenance via one Registrar-list call per account, not per-zone.** For each account in the inspected pool, `phases/account-status-report` calls `GET /accounts/{account_id}/registrar/registrations` once (with cursor pagination), joins the result by `domain_name` against the zone list from `connectors/cf-zone-list`, and annotates each zone with `registration_source` (`cf_registrar` if matched, `imported` if zone exists but no matching registration, `unknown` if pagination incomplete), `registrar_status`, `privacy_mode`, `locked`, `registered_at`. This is read-only (Registrar-Read scope, subsumed by the existing Registrar-Edit scope on the hosting-account token) and avoids the N-call anti-pattern.

## Judge Synthesis

Three rounds of dual consultation produced one decisive convergence and a stack of operational refinements. Both Claude and Codex independently agreed by the third round that **the seed's centralized-purchasing-account topology is not buildable on the current Cloudflare Registrar API surface and should be replaced with same-account registration on each assigned hosting account (path 1)**. The convergence is evidence-driven, not stylistic: the Registration Update endpoint supports `auto_renew` only, CF DNS policy mandates CF nameservers for CF-registered domains, and no documented API path exists for cross-account nameserver delegation. Centralized purchasing as proposed by the seed is API-infeasible.

The footprint argument cuts the same way: distributing WHOIS records across N hosting accounts is strictly better than concentrating them under one purchasing account. The seed's split (1 WHOIS + N DNS) was a complexity compromise the API forces us out of, and the forced replacement (N WHOIS + N DNS, same accounts) is closer to the seed's deeper footprint intent.

Codex carried the weight of factual API correction across all three rounds (correct endpoints, workflow polling, premium-not-API-registrable, non-refundable registrations, `auto_renew` default). Claude conceded those facts cleanly in rounds 2 and 3. Claude carried the operational-hardening additions (price-guard prefilter, slug-seed exposure, currency lock, spend caps, lockfiles, idempotency keys, TTL recording) that translate cleanly under path-1 with per-account scope. Codex's final round push-backs (drop central-purchasing config from v1 schema, don't pre-commit to auto-zone-creation, keep propagation-verification machinery unchanged with comparison-target reframed, split empirical verification into non-billable-first plus operator-approved billable smoke-test gate) were all conceded by Claude in the third round.

Net merger: keep all of Claude's operational-hardening primitives (C1–C6, M1–M6) translated to per-account scope; adopt all of Codex's API corrections; drop `cf_purchasing_account_*` from v1 schema entirely; keep both auto-zone and explicit-zone branches in the plan with empirical verification selecting between them; keep the propagation-verification subroutine and machinery unchanged (only the comparison target shifts to the registration response's NS); split the implementation phase's verification into non-billable-first (mandatory) and named operator-approved billable smoke-test (gated AskUserQuestion).

All twelve open decisions framed in earlier drafts are now closed:

- **D1** (slug-gen LLM call: per-site). Closed.
- **D2** (regen budget): default 1, configurable 0–3. Closed.
- **D3** (premium-domain price threshold): now moot — premium is not API-purchasable; threshold applies only to non-premium price-guard.
- **D4** (purchase jitter share with deploy): default share. Closed.
- **D5** (DNS resolver list): default `["1.1.1.1", "8.8.8.8", "208.67.222.222", "9.9.9.9"]`. Closed.
- **D6** (sticky-assignment picker: duplicate from Leaf 11). Closed.
- **D7** (operator approval rendering: framework default text-only AskUserQuestion). Closed.
- **D8** (rollback scope: manual support review, no time-boxed refund). Closed.
- **D9** (purchaser blocks on activation propagation): block. Closed.
- **D10** (slug seed scope: both template index and LLM prompt seed). Closed.
- **D11** (TLD pool weighting: `.com` 2× others). Closed.
- **D12** (CF Registrar ToS preflight check): yes per-account. Closed.

Plus the topology fork that drove the three-round debate is closed: **path 1**.

## Decision

**Locked, awaiting operator approval.** The skill is `dev-cf-domain-purchase`, generated by `meta-create-skill` per Creation Path. The v1 topology is path 1: each domain is registered on its assigned hosting account from `infra.cf_hosting_pool[]`, and the same account hosts the zone. Implementation phase begins with non-billable empirical API verification, then meta-create-skill scaffold, then direct-authored subroutine bodies + schemas + harness + quickref body, then the named operator-approved billable smoke-test gate, then framework verification.

The seed's `cf_purchasing_account` field is dropped from v1 schema. If a later issue introduces a registrar-abstraction with a different concrete registrar provider that supports cross-account NS update, that issue reintroduces the field with its own migration plan.

Operator override paths: `--allow-premium` (surface-only), `--auto-approve` (bypass approval round), `--no-partial-match` (deterministic-only slug-gen).

## Detailed Checklist

### Workstream A — Skill scaffolding (via meta-create-skill)

- [ ] Compose meta-create-skill handoff JSON per Creation Path; write to `.spec/orchestrator/handoffs/dev-cf-domain-purchase.json`.
- [ ] Spawn Task subagent invoking `meta-create-skill` with the handoff path.
- [ ] Verify generated `dev-cf-domain-purchase/SKILL.md` declares `disable-model-invocation: true`, `workspace: development`, `model: opus`, `allowed-tools: Read, Write, Glob, Grep, Bash, WebFetch, AskUserQuestion`, partitioned-skill template applied with 12 subroutines.
- [ ] Verify `scripts/.gitkeep`, `kit/quickref.md` template-stub, and 12 subroutine folders exist.
- [ ] Run `bun run skills:scan --json` → assert no errors against the new skill.

### Workstream B — Empirical non-billable API verification (gate before connector bodies land)

- [ ] Operator supplies a CF test account (or confirms a real account is acceptable for non-billable calls).
- [ ] Verify `/user/tokens/verify` against the test account; capture `account_id` and token-scope payload shape.
- [ ] Verify `POST /accounts/{account_id}/registrar/domain-check` with a batch of 20 throwaway candidates; capture response shape, confirm fields `registrable`, `reason`, `tier`, `pricing.{registration_cost,renewal_cost}`.
- [ ] Verify `GET /accounts/{account_id}/registrar/domain-search` exists and is discovery-only.
- [ ] Verify `GET /zones?name=<test-name>&account.id=<account-id>` shape.
- [ ] Verify paginated `GET /zones?account.id=<account-id>&per_page=50` cursor-traversal shape (used by `connectors/cf-zone-list`).
- [ ] Verify `GET /accounts/{account_id}/registrar/registrations` paginated cursor-traversal shape; capture per-registration fields actually present (`domain_name`, `registrar_status`, `privacy_mode`, `locked`, `registered_at`, etc.) and pin connector against the captured shape.
- [ ] Search for documented account-info / Registrar enrollment endpoint; capture shape OR mark "unknown-route-to-operator-fallback".
- [ ] Search for documented billing / payment-methods endpoint; capture shape OR mark "unknown-route-to-operator-fallback".
- [ ] Search for documented contacts / redaction endpoint; capture shape OR mark "unknown-route-to-operator-fallback".
- [ ] Search for documented `registration-status` / registration-detail endpoint; capture shape and clientHold/serverHold status field name.
- [ ] Determine whether `POST /registrar/registrations` returns a usable zone object on the same account; YES → enable auto-zone branch; uncertain → keep explicit-zone branch as default. Record decision in implementation log.
- [ ] Pin connector data classes against captured non-billable shapes.

### Workstream C — Slug generation

- [ ] `prep/generate-slug-candidates/`: read persona, niche, geography, network config TLD pool + weighting, target counts, regen budget, generation seed.
- [ ] **Operator-supplied candidates**: check for per-site `08-domain/operator_supplied_candidates.json`; if present, parse against `data/operator-supplied-candidates.schema.json`; load `candidates[]` and `source_label` into the candidate set with `slug_type: "operator-supplied"`; record `operator_supplied_candidates_loaded: true` and `operator_supplied_source_label` in `purchase_log`.
- [ ] Adjust slug-gen targets: `exact_match_count_target_effective = max(0, exact_match_count_target − ceil(operator_supplied_count × exact_share))` (and similarly for partial, branded), so operator-supplied count toward the per-site total without bloating it past `candidates_per_site_max`. If operator-supplied alone meets or exceeds `candidates_per_site_min`, slug-gen may produce 0–`(candidates_per_site_max − operator_supplied_count)` candidates.
- [ ] Exact-match path (deterministic templates × TLD pool × weighting); pick `exact_match_count_target_effective` distinct.
- [ ] Partial-match path (LLM seeded with `sha256(network_id|site_id|"slug-gen-partial-v1"):pick`); pick `partial_match_count_target_effective` distinct.
- [ ] Branded path (slugify `persona.business_name` + suffix variants from `data/slug-template-rules.json`); pick `branded_count_target_effective` distinct.
- [ ] Combine + dedupe + filter (lowercase-hyphen-only, 4–32 chars, no leading/trailing/double hyphens, no all-numeric, no homoglyphs, network-unique). Operator-supplied entries failing format validation land in `candidates_filtered_pre_approval[]` with `reason: "format_invalid"`. TLD pool restriction does NOT apply to operator-supplied (operator may bring any CF-supported TLD).
- [ ] On regen invocation: re-seed with `sha256(...|"slug-gen-...-regen-N"):pick`. Regen does NOT re-load `operator_supplied_candidates.json`; the operator-supplied set is preserved across regens unchanged.
- [ ] Honor `--no-partial-match` flag (deterministic-only mode); has no effect on operator-supplied entries.
- [ ] Output: ordered candidate list per site with `slug_type` + `tld` + `template_or_llm_origin` (operator-supplied entries record `template_or_llm_origin: "operator-supplied"`).

### Workstream D — Availability check

- [ ] `prep/check-availability/`: batch up to 20 candidates per `POST /registrar/domain-check` call; per-batch account_id is the candidates' assigned hosting account.
- [ ] Capture per-candidate `registrable`, `reason`, `tier`, `pricing.registration_cost`, `pricing.renewal_cost`.
- [ ] Pre-approval prefilter: candidates with `registrable: false` OR `tier == "premium"` (unless `--allow-premium` upgrades to surface-only) OR `pricing.registration_cost > max_price_usd_per_domain` are filtered into `candidates_filtered_pre_approval[]` with reason.
- [ ] Sites with zero post-filter candidates enter regen-budget loop BEFORE network-level approval prompt; halt `NO_VIABLE_CANDIDATES_FOR_SITE: <site_id>` if exhausted.
- [ ] Rate-limit handling: shared `cf_api_*` retry pattern; distinguish 429-retry from quota-exhausted.

### Workstream E — Operator approval

- [ ] `prep/operator-approve/`: build prefiltered approval matrix; per-site row × post-filter candidates; option label `<slug>.<tld> ($<price>)` with optional `[premium-manual-only]` annotation.
- [ ] Single AskUserQuestion invocation with all sites' rows.
- [ ] "Regenerate this site" per-row option; on selection, re-run slug-gen + availability + prefilter for just that site, decrement regen budget, single follow-up AskUserQuestion.
- [ ] Honor `--auto-approve` flag (priority: exact → branded → partial); record `approved_via = "auto"`.
- [ ] Record `operator_token` (UUID per approval round) and approved slug per site.
- [ ] If regen exhausted and operator still rejects: halt `OPERATOR_REJECTED_AFTER_REGEN_EXHAUSTED: <site_id>`.

### Workstream F — Pre-registration gates

- [ ] Pre-registration availability re-check: re-call `domain-check` for every approved slug; halt `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE: <site_id>` if any flipped.
- [ ] Network-total spend cap gate: sum `pricing.registration_cost` across approved slugs; if exceeds `domain.max_total_spend_usd_per_network`, surface confirmation AskUserQuestion; halt `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` on N.
- [ ] Per-account spend cap gate: sum approved per hosting account; halt `ACCOUNT_SPEND_CAP_EXCEEDED: <account-id>` if any account exceeds `domain.max_spend_per_hosting_account_usd`.

### Workstream G — Registration

- [ ] `connectors/cf-registrar-register/`: per-site, env-swap to assigned hosting account credentials.
- [ ] Sleep until `purchase_at_planned` if before now (defensive; orchestrator schedules invocation).
- [ ] Generate `_registration_idempotency_key`; record in `purchase_log` BEFORE POST.
- [ ] `POST /accounts/{account_id}/registrar/registrations` with `name: <domain>, auto_renew: <domain.auto_renew_default>`.
- [ ] On lost response: retry — BEFORE re-POST, call documented registrations-lookup endpoint to detect prior success; if found, skip POST and proceed to status polling.
- [ ] Capture response: `201` terminal-success → record `terminal_status: "succeeded"`; `202` non-terminal → poll `registration-status` until terminal `succeeded`/`failed` or `registration_status_max_wait_seconds` exhausted.
- [ ] On polling timeout: halt `REGISTRATION_WORKFLOW_TIMEOUT: <workflow_id>`.
- [ ] On terminal `failed`: halt `CF_REGISTRAR_REGISTRATION_FAILED: <cf-error-code>`.
- [ ] On 429 with Retry-After: backoff per `cf_api_initial_backoff_seconds * 2^retry`; max retries `cf_api_max_retries`; halt `CF_API_RATE_LIMIT_EXCEEDED` on exhaustion.
- [ ] On quota-exhausted: halt `CF_HOSTING_ACCOUNT_QUOTA_EXHAUSTED: <account-id>`.
- [ ] On billing failure: halt `CF_HOSTING_ACCOUNT_BILLING_FAILURE: <account-id>` with CF error message verbatim.
- [ ] On currency mismatch in response: halt `CF_BILLING_CURRENCY_MISMATCH: <account-id>`.
- [ ] Record `purchase_at_actual`, `auto_renew_requested`, `auto_renew_returned`, `expires_at`, attempt history.

### Workstream H — Zone resolution

- [ ] `connectors/cf-zone-resolve/`: select branch per empirical-verification-gate decision.
- [ ] **Auto-zone branch** (only if gate confirmed): consume `registration_response.zone.{id, name_servers}`; record `zone.branch = "auto"`.
- [ ] **Explicit-zone branch** (default): `GET /zones?name=<domain>&account.id=<hosting-account-id>`. If exists → consume. If not → generate `_zone_creation_idempotency_key`; `POST /zones`; on lost response, retry GET-before-POST. Record `zone.branch = "explicit"`.
- [ ] Halt `CF_ZONE_RESOLUTION_FAILED: <error>` on irrecoverable error.

### Workstream I — Activation verification

- [ ] `validation/verify-activation/`: pre-poll registrar-status check; if `clientHold` or `serverHold` present, wait up to `domain_clienthold_max_wait_seconds` polling every 30s.
- [ ] Halt `DOMAIN_REGISTRAR_HOLD_PERSISTS: <hold-types>` on timeout with CF support URL.
- [ ] For each resolver in `dns_propagation_resolvers`, query `NS <domain>`; record returned NS + `ttl_seconds` per attempt.
- [ ] Compare returned NS against `purchase_log.zone.name_servers`. Pass condition: ALL resolvers return target.
- [ ] Poll every `dns_propagation_poll_interval_seconds` until pass condition OR `dns_propagation_max_wait_seconds` (or per-TLD override) exhausted.
- [ ] On timeout: halt `DNS_PROPAGATION_TIMEOUT` with per-resolver pass/fail breakdown.
- [ ] Surface min/max TTL across passing resolvers in `propagation_check` summary.

### Workstream J — Output artifacts + ledger

- [ ] Schema files: `data/purchase-log.schema.json`, `data/purchase-index.schema.json`, `data/slug-template-rules.json`.
- [ ] Per-site `08-domain/purchase_log.json` written; consumed by Leaf 11 (precondition), Leaf 13 (status report), Leaf 16 (tear-down).
- [ ] Network-level `09-network/purchase-index.json` atomic-updated on every per-site state transition.
- [ ] Ledger advancement: append `domain`, `tld`, `cf_assigned_hosting_label` to per-site entry; advance `state` to `domain_ready`; append `phase_log[]` entry for `08-domain` with `status: ok`.
- [ ] On halt: do NOT advance ledger; record `phase_log[]` entry with `status: failed`, `halt_reason: <error-code>`.
- [ ] Atomic-write ledger using Bun's `fs.renameSync` pattern.

### Workstream K — Multi-account preflight + locks

- [ ] `validation/preflight/`: for each assigned hosting account, run all 8 preflight checks (fingerprint, Registrar enrollment, ToS, payment-method, billing-currency, WHOIS-privacy, token-scope, optional zone-warning-threshold).
- [ ] Zone-warning-threshold check: only fires when `domain.account_zone_warning_threshold` is set; uses `connectors/cf-zone-list` to count current zones on the account; emits `CF_HOSTING_ACCOUNT_ZONE_LIMIT_APPROACHING: <account-id> current=<n> threshold=<m>` warning (halt only when `domain.account_zone_threshold_is_hard: true`). When the threshold is unset, no zone-count check fires — the skill does not assert a Cloudflare-side cap.
- [ ] On any failure across any account: halt `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` with per-account breakdown.
- [ ] Acquire per-account lockfile under `.spec/orchestrator/locks/cf-account-<account-id>.lock`; halt `HOSTING_ACCOUNT_LOCKED_BY_OTHER_NETWORK` on stale-lock contention.
- [ ] Release locks on completion or halt.
- [ ] WHOIS-privacy verification: documented API path if available, else operator-confirmation AskUserQuestion per account; record `whois_privacy_confirmation` in `purchase_log`.

### Workstream L — Network-config + filesystem coordination (Leaf 1)

- [ ] Add the 24 network-config fields enumerated in Deliverables item 8.
- [ ] Explicitly do NOT add `cf_purchasing_account_id` / `cf_purchasing_account_token_env`; document in Leaf 1's addendum that path-1 has no central purchasing account.
- [ ] Add ledger state `domain_ready`.
- [ ] Add `08-domain/` to per-site filesystem template.
- [ ] File the coordination ask in Leaf 1's addendum log.

### Workstream M — Verification & integrity

- [ ] `validation/post-purchase/`: assert `purchase_log.json` schema-valid; assert ledger advanced; assert `purchase-index.json` reflects this site; re-fetch domain via documented registrar lookup endpoint to confirm registration is real.
- [ ] Halt-on-failure renames the failed site's output to `08-domain.failed.<ISO-timestamp>/` so resume doesn't conflict.
- [ ] `_purchase_run_id` (UUID per network-level invocation) written into purchase_log so multiple runs are distinguished.
- [ ] On dry-run: emit fully-shaped purchase_log with `dry_run: true`; ledger does NOT advance.
- [ ] On dry-run-availability: emit `08-domain/purchase_log.dry-run-availability.json`; no operator approval; ledger does NOT advance.

### Workstream N — Documentation

- [ ] `kit/quickref.md` LEADING with operator-burden walkthrough: per-account setup time estimate; ordered checklist (create CF account → enroll Registrar → accept ToS → attach payment method → verify WHOIS-privacy → mint token with required scopes); dependency on Leaf 11 token scope (Pages-Edit additive).
- [ ] Per-network invocation walkthrough; dry-run + dry-run-availability workflow examples.
- [ ] Slug-generation semantics + regen escape; rate-limit recovery; sticky-assignment on resume; expected wall-clock per network size.
- [ ] `--allow-premium` (surface-only) + `--auto-approve` + `--no-partial-match` flag documentation.
- [ ] Refund-request procedure: manual support review only; no time-boxed promise.
- [ ] Named billable smoke-test gate procedure for implementation-phase first-run.
- [ ] Security boundary: tokens never logged or written to purchase_log.

### Workstream O — Implementation-phase smoke-test gate

- [ ] Operator-approved AskUserQuestion: test slug + TLD, expected billed cost in operator's billing currency, expected duration, post-test cleanup procedure (transfer-out or domain-letter-delete via support; non-refundable), Y/N approval.
- [ ] On Y: run `registrations` POST + `registration-status` polling against a real hosting account; capture real responses; write fixtures; attach to `test/`.
- [ ] On N: halt implementation phase; do NOT declare connector code ready.

### Workstream P — Account-status-report phase

- [ ] `connectors/cf-zone-list/`: paginated `GET /zones?account.id=<account-id>&per_page=50` with cursor traversal; shared between preflight zone-count check and the report. Handles 429 backoff per shared `cf_api_*` retry pattern.
- [ ] `phases/account-status-report/`: halt `PROJECT_MONEY_SITE_REQUIRED` if `domain.project_money_site` is unset.
- [ ] Lite preflight: per account in `cf_hosting_pool[]`, run only fingerprint + token-scope checks (Zone-Read + Registrar-Read minimum). Skip Registrar-enrollment / ToS / payment / WHOIS / billing-currency checks (read-only phase doesn't need them). Halt `CF_ACCOUNT_FINGERPRINT_MISMATCH` on any mismatch.
- [ ] For each account, in parallel up to `cf_purchase_max_concurrent_per_account`:
  - [ ] Call `connectors/cf-zone-list` for full zone inventory.
  - [ ] Call `GET /accounts/{account_id}/registrar/registrations` (paginated) once for full registration inventory.
  - [ ] Join zones × registrations by `domain_name`; annotate each zone with `registration_source` (`cf_registrar` if matched, `imported` if unmatched, `unknown` if pagination incomplete), `registrar_status`, `privacy_mode`, `locked`, `registered_at`.
  - [ ] For each zone, resolve label:
    - If zone in current network's ledger → `label = domain.project_money_site`, `label_source = "ledger"`, `label_confidence = null`.
    - Else if zone matched a CF Registrar registration AND that registration's account-of-record has its own `domain.project_money_site` recorded somewhere the skill can see → defer to that (out of v1 scope; mark `label_source = "registrar_list"` with the registrar match details but no project label).
    - Else → cache lookup at `09-network/account-status-cache/<zone-name>.json`. If cache hit AND `cached_at` < `domain.account_status_report_cache_ttl_seconds` ago AND `--refresh` not set → use cached label.
    - Else → fetch homepage via Bun-native `fetch` (NOT `WebFetch`): `https://<zone-name>/` with `domain.account_status_report_homepage_fetch_timeout_seconds` timeout, follow up to `domain.account_status_report_homepage_max_redirects` redirects, on cert error retry `http://`. Extract outbound `<a href>` links from the HTML body. Canonicalize each href to its registrable hostname. Filter out the zone's own hostname AND any domain in `data/noise-domains.json`. Count remaining outbound link occurrences per destination. Decision rule: if zero non-noise outbound links → `label = "no_link_detected"`, `label_source = "no_link_detected"`, `label_confidence = 0`. If top external domain's count is within `domain.account_status_report_label_ambiguity_ratio` of the second-most-linked → `label = "ambiguous"`, `label_source = "ambiguous"`, `label_confidence = 1 − (second_count / top_count)`. Else → `label = top_external_domain`, `label_source = "homepage_outbound_links"`, `label_confidence = 1 − (second_count / top_count)`.
    - Fetch failures (timeout, network error, 4xx/5xx, no HTML) → `label = "unreachable"`, `label_source = "unreachable"`, `label_confidence = null`. Record HTTP status and error reason in cache entry.
  - [ ] Cache only inferred labels (not ledger or registrar_list outcomes) at `09-network/account-status-cache/<zone-name>.json` with `{ label, label_source, label_confidence, fetched_at, cached_at, redirect_chain, http_status, content_type, raw_outbound_link_counts }`.
  - [ ] Aggregate per-account: zones grouped by label; total zones; near-capacity flag if `domain.account_zone_warning_threshold` is set and current count is at or above it.
- [ ] Render Markdown table per account to terminal (stream as accounts complete, don't block on slowest account).
- [ ] Network-summary block at the end: accounts in pool, total zones across pool, this-project zones (label = `domain.project_money_site` from ledger source), other projects detected with counts, unreachable zones, no-link-detected zones, ambiguous zones, accounts at-or-above threshold (empty list when threshold unset).
- [ ] Atomic-write `09-network/account-status-report.json` validating against `data/account-status-report.schema.json`.
- [ ] DO NOT advance ledger. DO NOT mutate any zone or registration. DO NOT call any billable endpoint.

## Acceptance Criteria

- A 10-site network produces 10×{5–15} candidate slugs with mix-ratio targets met (exact ≥ 2, partial ≥ 4, branded ≥ 4 by default; mix-ratio targets become advisory floors when operator-supplied candidates are present).
- A site with a per-site `operator_supplied_candidates.json` present has those candidates merged into the approval matrix with `slug_type: "operator-supplied"`, tagged `[operator-supplied]` (or `[expired]` if `source_label: "expired"` is set) in option labels, and surviving regen invocations unchanged. Format-invalid operator-supplied entries land in `candidates_filtered_pre_approval[]` with `reason: "format_invalid"`. The skill does NOT call any external expired-domain discovery service.
- Single AskUserQuestion call covers all sites (post-prefilter); operator approves all 10 in one round.
- Pre-registration availability re-check fires for all approved slugs; halts `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE` if any flipped.
- Network-total spend cap gate fires when sum exceeds `domain.max_total_spend_usd_per_network`; per-account spend cap gate fires for any account exceeding `domain.max_spend_per_hosting_account_usd`.
- 10 registrations succeed on the respective assigned hosting accounts; `purchase_at_actual` timestamps spread across the configured jitter band.
- Registration `202`-then-poll-to-success path advances state to `registered` only at terminal `succeeded`.
- Registration `202`-then-poll-to-failed path halts `CF_REGISTRAR_REGISTRATION_FAILED`.
- Registration polling timeout halts `REGISTRATION_WORKFLOW_TIMEOUT`.
- All 10 zones present on their assigned hosting accounts (auto-branch or explicit-branch per gate).
- All 10 domains' nameservers resolve via the configured resolvers to the registered domain's authoritative CF nameservers within the configured wait.
- Multi-account preflight halts `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` with per-account breakdown when any account fails any check.
- Account-fingerprint mismatch on a hosting account halts `CF_ACCOUNT_FINGERPRINT_MISMATCH: <pool-label>` BEFORE any registration.
- Billing currency mismatch on any account halts `CF_BILLING_CURRENCY_MISMATCH: <account-id>` at preflight.
- WHOIS-privacy verification: documented API path verifies privacy enabled OR operator-confirmation AskUserQuestion records `whois_privacy_confirmation: { method: "operator", ... }` per account.
- Premium-flagged candidate is filtered out of approval matrix by default; `--allow-premium` surfaces it with `manual_purchase_required` annotation; no automated premium purchase ever fires.
- All-unavailable site triggers regeneration once; if still unavailable after regen budget, halts `NO_VIABLE_CANDIDATES_FOR_SITE: <site_id>` BEFORE network-level approval prompt.
- DNS propagation timeout fires `DNS_PROPAGATION_TIMEOUT` with per-resolver pass/fail breakdown.
- clientHold/serverHold check fires before resolver poll; halts `DOMAIN_REGISTRAR_HOLD_PERSISTS` after timeout.
- Dry-run emits fully-shaped `purchase_log.json` with `dry_run: true`, no `registrations` POST, no zone-resolve POST, no ledger advancement to `domain_ready`.
- Dry-run-availability emits `purchase_log.dry-run-availability.json` with availability + prefilter results, no operator approval, no ledger advancement.
- Rollback mode for a registered-but-unverified domain emits manual-support-review messaging (no time-boxed refund promise) and marks ledger entry `failed` without re-attempting.
- Sticky assignment: a `phases/per-site` re-run after partial failure picks the same hosting account assignment recorded in ledger.
- Two networks running purchase concurrently against overlapping hosting accounts: one halts `HOSTING_ACCOUNT_LOCKED_BY_OTHER_NETWORK`; the other proceeds.
- Idempotency: a lost-response retry of `registrations` POST detects prior success via lookup endpoint and does not double-register.
- Leaf 11's preflight reads `08-domain/purchase_log.json` and asserts `propagation_check.all_resolved == true` AND `cf_assigned_hosting_account_id` matches Leaf 11's resolved hosting account; if missing/false/mismatched, Leaf 11 halts `DOMAIN_NOT_READY`.
- Empirical non-billable verification gate completes BEFORE any connector body is direct-authored.
- Named billable smoke-test gate is operator-approved before any production-class run; on Y, captured fixture lands in `test/`; on N, implementation phase halts.
- `phases/account-status-report` invoked without `domain.project_money_site` halts `PROJECT_MONEY_SITE_REQUIRED` BEFORE any API call.
- `phases/account-status-report` against a 3-account pool with ~30 zones each produces a Markdown terminal table grouped by account + label, AND `09-network/account-status-report.json` schema-valid, AND a `09-network/account-status-cache/` directory populated for non-ledger non-registrar-list zones, AND zero zone or registration mutations on any inspected account.
- Each zone in the report carries `registration_source ∈ {cf_registrar, imported, unknown}` annotated from a single `GET /registrar/registrations` call per account (NOT per-zone API calls).
- Each non-ledger zone with an inferred homepage label carries `label_source: "homepage_outbound_links"` and `label_confidence ∈ [0, 1]`. Top-two-external-domain ambiguity (gap ≤ `domain.account_status_report_label_ambiguity_ratio`) yields `label: "ambiguous"` instead of forcing the top pick.
- Re-running `phases/account-status-report` within the cache TTL skips homepage fetches and reuses cached labels; `--refresh` bypasses the cache.
- `phases/account-status-report` uses Bun-native `fetch` (NOT `WebFetch`) for homepage classification. The skill-frontmatter `WebFetch` tool grant remains scoped to the empirical-verification gate's documentation reads only.
- Preflight zone-count check fires only when `domain.account_zone_warning_threshold` is set; otherwise it is skipped and no `CF_HOSTING_ACCOUNT_ZONE_LIMIT_*` halt or warning is emitted.
- `connectors/cf-zone-list` is invoked from BOTH `validation/preflight` (when threshold is set) AND `phases/account-status-report`; the same code path serves both.

## Done Means

- New skill folder + `SKILL.md` (meta-skill-generated) + 14 subroutines (template-scaffolded, bodies enriched) + 5 schema/data files (`purchase-log.schema.json`, `purchase-index.schema.json`, `slug-template-rules.json`, `operator-supplied-candidates.schema.json`, `account-status-report.schema.json`, `noise-domains.json`) + acceptance harness + kit committed.
- `pbn-network-config.schema.json` extended with the 24 new fields; `domain_ready` ledger state added; `08-domain/` added to canonical filesystem template; `cf_purchasing_account_*` explicitly NOT added; Leaf 1 brief flagged with the coordination ask.
- Operator quickref leads with operator-burden walkthrough and documents per-network invocation, dry-run, dry-run-availability, per-hosting-account setup, slug-gen semantics, regen escape, rate-limit recovery, sticky semantics, manual-support-review refund procedure, security boundary, named billable smoke-test gate procedure.
- All acceptance bullets pass via fixture invocations against a CF Registrar test mode (or fully-mocked CF API in CI) plus the captured smoke-test fixture from the implementation-phase gate.
- Cross-leaf flags filed: Leaf 1 (network-config + filesystem additions; explicit removal of `cf_purchasing_account_*`); Leaf 11 (deployer reads `purchase_log` + asserts `propagation_check.all_resolved` + asserts account match); Leaf 13 (status report renders `purchase-index` + per-site `domain` + `propagation_check` + WHOIS-privacy status); Leaf 14 (operator-tooling design system upgrade for HTML approval — deferred future); Leaf 16 (tear-down reads `purchase_log` for workflow ID + zone IDs); Leaf 17 (orchestrator owns `purchase_at` + invokes purchaser per-network or per-site for resume + respects `cf_purchase_max_concurrent_per_account`).
- Implementation log records each direct edit with rationale "post-generation enrichment of template-scaffolded file" and the empirical-verification + smoke-test gate evidence.

## Pending Addendum: Account-Status-Report Subroutine [INTEGRATED — block retained for one revision cycle for traceability, then removable]

**Status**: integrated 2026-05-08. The proposal below has been folded into Scope, Deliverables (subroutines + schemas + network-config fields), Findings (20–23), Creation Path (`subroutines` array), Detailed Checklist (Workstream B + Workstream K + new Workstream P), and Acceptance Criteria. Codex's nine corrections were all adopted. This block is retained for one revision cycle so reviewers can trace the integration; remove on next plan rewrite.

### Use case

The operator builds up Cloudflare accounts over time and reuses them across multiple projects (per Finding 19). Periodically — typically before starting a new network, or when planning to reuse an account — the operator wants a clear answer to: **"For each CF account in this current project's `cf_hosting_pool[]`, how many zones are used, how many are mine for THIS project, and what other projects sit on the same account?"**

The operator already knows that this skill purchases and registers domains on hosting accounts. They want the same skill to also report on what's already there, since the account inventory and the API surface are the same.

### Project-identification mechanism

The operator's convention is: **a satellite-network site's homepage links out to the project's money site, and the money-site domain is the project's identity.** So if zone `chicagohvac.com` (hosted on Account 7) has a homepage that prominently links to `bigmoneyhvac.com`, that zone belongs to the "bigmoneyhvac.com project."

Two data sources combine:

1. **Authoritative (no fetch needed)**: zones present in the current network's ledger are known to belong to the current project. The report labels them with the current project's money-site domain directly.
2. **Inferred (homepage fetch)**: zones NOT in the current network's ledger get HTTP-fetched at `https://<zone-name>` (with `http://` fallback on cert error); homepage HTML parsed; outbound links extracted; most-linked external domain becomes the project label. Domains in a noise filter list (analytics, CDN, fonts, social) are excluded from the count.

A new optional network-config field `domain.project_money_site` (string, default `null`) declares the current project's money-site domain. If unset, the report omits the "this project" labeling for ledger-resident zones and just shows the detected outbound domain for every zone uniformly.

### Subroutine placement

New entry: `phases/account-status-report` (13th subroutine; the meta-create-skill handoff `subroutines` array gains one entry). Operator invokes via `phases/account-status-report` mode at the top level. Reuses the existing `WebFetch` tool surface (already in the skill's `allowed-tools` from the empirical-verification gate) and the existing CF zone-list API.

### Inputs

- Current network config: `cf_hosting_pool[]` (the accounts to inspect), `domain.project_money_site` (this project's money-site domain, optional), and the per-network ledger (to identify "this project's" zones authoritatively).
- Optional CLI flag `--refresh` to bypass the 24-hour cache (see Caching below).
- Optional CLI flag `--include-noise-domains` to disable the noise filter (rarely useful; for debugging detection misses).

### Pipeline

1. **Multi-account preflight (lite)**: per account, verify `wrangler whoami` matches and token has Zone-Read scope. Halt `CF_ACCOUNT_FINGERPRINT_MISMATCH` on any mismatch. (Lite vs purchase-time preflight: this report does not need Registrar-Edit, Billing-Read, or WHOIS-privacy checks since it's read-only on zones.)
2. **Per-account zone listing**: env-swap to each account; `GET /zones?per_page=50` (paginated until exhausted); collect `[{id, name, status, name_servers, created_on, modified_on}]`.
3. **Project-label resolution per zone**:
   - If zone's `name` matches a domain in the current network's ledger → label = `domain.project_money_site` if set, else `"<this project>"`.
   - Else → cache lookup at `09-network/account-status-cache/<zone-name>.json`. If cache present and `cached_at` < 24h ago and `--refresh` not set → use cached label.
   - Else → HTTPS-fetch `https://<zone-name>/` with 5-second timeout, follow up to 3 redirects, on cert error retry HTTP. Parse HTML; extract `<a href>` outbound links to domains other than the zone itself; filter noise domains (`google-analytics.com`, `googletagmanager.com`, `fonts.googleapis.com`, `cdn.jsdelivr.net`, `cloudflare.com`, `cloudflareinsights.com`, `facebook.com`, `twitter.com`, `linkedin.com`, `youtube.com`, `instagram.com`, `tiktok.com`, `gravatar.com`, plus a configurable list at `data/noise-domains.json`); count remaining outbound link occurrences per destination domain; pick the most-linked (tie-breaker: first-occurrence in document order). Label = detected domain. Write cache entry.
   - On fetch failure (timeout, network error, 4xx/5xx, no HTML) → label = `"unreachable"`.
   - On successful fetch with no non-noise outbound links → label = `"no-link-detected"`.
4. **Aggregation per account**: count zones by label; surface zones-used vs free-tier-cap; flag accounts approaching the 50-zone limit (≥45 zones used).
5. **Render**: Markdown table to terminal AND JSON file to `09-network/account-status-report.json`.

### Output format

**Terminal (markdown table per account, then summary)**:

```
Account: pool-7-chicagopro  (a1b2c3d4...)
Zones used: 31 / 50

  Project label              Zones
  ─────────────────────────  ─────
  bigmoneyhvac.com (THIS)    12
  plumbingauth.com           10
  iceboxchicago.com           5
  no-link-detected            3
  unreachable                 1

  Zone-by-zone:
    chicagohvac.com          → bigmoneyhvac.com (THIS)
    chicagoplumber.net       → bigmoneyhvac.com (THIS)
    icebox-chi.com           → iceboxchicago.com
    plumbing-windy.com       → plumbingauth.com
    ...

Account: pool-3-suburbpro  (e5f6g7h8...)
Zones used: 8 / 50
  ...

Network summary
  Accounts in pool:           3
  Total zones across pool:    52
  This project's zones:       18
  Other projects detected:    4 distinct (bigmoneyhvac.com=12, plumbingauth.com=10,
                                          iceboxchicago.com=5, suburbplumb.com=4)
  Unreachable zones:          2
  No-link-detected zones:     5
  Accounts at ≥90% capacity:  0 (none flagged)
```

**JSON output** at `09-network/account-status-report.json`:

```json
{
  "_schema_version": "1.0.0",
  "_report_run_id": "<uuid>",
  "generated_at": "2026-05-08T...",
  "current_project_label": "bigmoneyhvac.com",
  "current_network_id": "<network-id>",
  "accounts": [
    {
      "cf_assigned_hosting_account_id": "a1b2...",
      "cf_assigned_hosting_label": "pool-7-chicagopro",
      "zones_used": 31,
      "zones_cap": 50,
      "near_capacity": false,
      "label_breakdown": {
        "bigmoneyhvac.com": { "is_current_project": true, "count": 12, "zones": [...] },
        "plumbingauth.com": { "is_current_project": false, "count": 10, "zones": [...] },
        "iceboxchicago.com": { "is_current_project": false, "count": 5, "zones": [...] },
        "no-link-detected": { "is_current_project": false, "count": 3, "zones": [...] },
        "unreachable": { "is_current_project": false, "count": 1, "zones": [...] }
      },
      "zones": [
        { "name": "chicagohvac.com", "status": "active", "label": "bigmoneyhvac.com",
          "is_current_project": true, "label_source": "ledger",
          "fetched_at": null, "cached_at": null }
      ]
    }
  ],
  "network_summary": {
    "accounts_in_pool": 3,
    "total_zones": 52,
    "this_project_zones": 18,
    "other_projects": [...],
    "unreachable_zones": 2,
    "no_link_detected_zones": 5,
    "accounts_at_capacity": []
  }
}
```

### Caching

`09-network/account-status-cache/<zone-name>.json` per non-ledger zone with `{label, label_source: "fetch", fetched_at, cached_at, redirect_chain, raw_outbound_link_counts}`. Default TTL 24 hours; `--refresh` flag bypasses. Cache is per-network (lives under the current network's `09-network/` folder) so different projects don't share label decisions — appropriate because the noise-filter / detection heuristic may evolve.

### Edge cases

- Zones with `status: "pending"` (DNS not propagated yet) → fetch will likely fail; label = `"unreachable"` (not an error). The report surfaces these with their CF status so the operator knows the cause.
- Zones with redirects to a different domain (`<zone-name>` 301-redirects to `<other-domain>`) → the redirect target is the source for outbound-link extraction. Record `redirect_chain` in the cache entry.
- Sites behind Cloudflare WAF / bot protection that block automated fetches → label = `"unreachable"`. The report does NOT attempt to bypass WAFs.
- Robots.txt: this report is for the operator's OWN accounts (or accounts in the same pool, which the operator presumably owns). The skill ignores robots.txt because the fetches are owner-initiated audits, not third-party crawling. Quickref documents this assumption.
- Concurrent fetches: cap at `cf_purchase_max_concurrent_per_account` (default 3) to avoid hammering any single account's zones.
- Long-running on large networks: a 5-account pool with ~50 zones each = 250 zones × ~5s fetch = potentially 20 min cold-cache. Cache cuts repeat runs to seconds. Concurrent fetches also help. The terminal output should stream per-account results as they complete, not block until everything finishes.

### Risks

1. **Detection-heuristic noise.** "Most-linked outbound domain" can mis-label sites with footer-link networks, sponsorship banners, partner lists, or PBN-cross-link schemes. The label may be confidently wrong. Mitigation: noise-filter list is configurable; `--refresh` lets operator re-run after tuning; the `is_current_project` flag is authoritative (from ledger) for this-project zones, so detection error only affects "what other project" labels, never "is this mine?"
2. **Privacy / scope drift.** A reusable hosting account may eventually contain zones the operator no longer owns or that belong to abandoned projects. Fetching their homepages is fine (they're on the operator's account), but the report's "this is project X" label may be embarrassing if the operator forgot a project. Mitigation: report is local-only output; never auto-shared.
3. **Rate-limiting.** A 50+ zone audit fan-out can trigger 429s from CF (zone-list endpoint) or from the target sites themselves (homepage fetch). Mitigation: per-account concurrency cap; exponential backoff on 429; failed fetches degrade gracefully to `"unreachable"`.
4. **Subroutine scope creep.** Once you have homepage-fetch + project-detection, it's tempting to add backlink-graph rendering, money-site validation, footer-pattern analysis, etc. Hold the line: this subroutine is "list zones, label them, render a table." Anything analytical belongs in a future audit-skill.

### Open design questions for Codex

1. **Should this be a subroutine of `dev-cf-domain-purchase` or a sibling skill (e.g., `dev-cf-account-audit`)?** The skill's name says "domain-purchase," but the operator's mental model is "this is the skill that knows about CF accounts and zones, so adding inspection here keeps everything in one place." Sibling-skill argument: separation of concerns (purchase pipeline vs read-only audit). Same-skill argument: one skill, one mental model, less context-switching for the operator. The user has stated a preference (same skill), but Codex should confirm or push back on whether the skill-shape contract supports a read-only inspection phase living next to a purchase pipeline.
2. **Is "most-linked outbound domain" the right detection heuristic?** Alternatives: explicit `<meta name="project-marker" content="...">` tag (operator must add to templates; fails on legacy sites); favicon hash matching; a `_project.json` file at `https://<zone>/.well-known/project.json` (operator-controlled; fails on third-party-owned zones in shared accounts). The user's stated convention is outbound-link-based; Codex should check whether that convention actually holds in real PBN sites the operator builds, or whether it's an idealization.
3. **Should `domain.project_money_site` be required or optional?** If required, every project must declare its money-site domain. If optional, the report degrades gracefully (no "this project" highlighting) when unset. The proposal makes it optional; Codex may want to make it required to lock the operator into the convention.
4. **Should the report also call CF Registrar to identify whether each zone's domain was registered through CF Registrar (vs imported)?** The current proposal lists zones; it does not distinguish "registered via this skill" from "imported from elsewhere." A second column showing "registrar_account" would surface domains registered on a different account but DNS-hosted on this one (i.e., the rejected cross-account-delegation pattern from Finding 2). Probably useful; adds one CF API call per zone.
5. **Caching policy: 24h TTL or shorter?** Operator may make changes to a site (link reshuffle) mid-day; 24h cache means stale labels for that day. Shorter TTL (1h?) is fresher but slower to repeat-run. The proposal picks 24h with `--refresh` escape; Codex may want to argue for 1h.
6. **Should `phases/account-status-report` be invokable WITHOUT a network config (i.e., as a global "what's on these accounts" tool)?** Currently it's per-network and reads `cf_hosting_pool[]` from the active network. A global mode would take a flat list of account credentials directly. Adds complexity (where does the global mode read account creds from?) but matches the "accounts are reused across projects" mental model better. The user's framing is per-current-project; Codex should consider whether global mode is worth supporting in v1 or deferring.

### Cross-leaf considerations

- **Leaf 1 (foundation)**: one optional new field `domain.project_money_site` (string, default null). Same coordination flow as existing additions.
- **Leaf 13 (status report)**: this overlaps with Leaf 13's responsibility (status reports). Leaf 13 may want to consume `09-network/account-status-report.json` rather than re-implement. Coordination: Leaf 13 reads, doesn't generate; this skill generates.
- **Cross-skill DRY**: the per-account zone-listing logic in this subroutine and in `validation/preflight` (zone capacity check) overlap. Refactor opportunity: extract a `connectors/cf-zone-list` shared subroutine. Defer to v1.1 unless Codex argues for upfront extraction.

## Addendum Log

- 2026-05-08: Synthesized planning brief from Codex's independent position + rebuttal + rebuttal-of-rebuttal and Claude's independent position + rebuttal + rebuttal-of-rebuttal-of-rebuttal. Topology fork closed: path 1 (same-account registration on each assigned hosting account from `infra.cf_hosting_pool[]`); central purchasing account dropped from v1 schema; CF Registrar API endpoints corrected to `domain-check`/`registrations`/`registration-status`; workflow polling added; premium handling locked to surface-only; `auto_renew` set explicitly with `domain.auto_renew_default` default `true`; refund language softened to manual-support-review; both auto-zone and explicit-zone branches kept with empirical gate selecting; verification split into non-billable-first + named operator-approved billable smoke-test; multi-account preflight uses partial-failure-halt semantics; quickref leads with operator-burden walkthrough; WHOIS-privacy verification falls back to per-account operator confirmation when no documented API exists; clientHold check fixed to `registration-status`; subroutine count expanded to 12 (added `phases/dry-run-availability`); 24 network-config fields added; new ledger state `domain_ready`; new filesystem folder `08-domain/`; sticky-assignment picker duplicated from Leaf 11 for v1; cross-leaf coordination flags filed for Leaf 1, Leaf 11, Leaf 13, Leaf 14, Leaf 16, Leaf 17.
- 2026-05-08: User addendum — operator-supplied candidates input added as a fourth slug source (alongside exact/partial/branded). Use case: operator finds expired domains via external tools (ExpiredDomains.net, SpamZilla, etc.) and curates per-site lists. Mechanism: optional per-site `08-domain/operator_supplied_candidates.json` file with shape `{ "_schema_version": "1.0.0", "site_id", "source_label": "expired"|"hand-curated"|null, "candidates": ["domain.com", ...] }`; merged into candidate set with `slug_type: "operator-supplied"`; flows through the same `domain-check` + prefilter + approval + register pipeline; tagged `[operator-supplied]` (or `[expired]` if `source_label: "expired"`) in approval matrix; takes priority in `--auto-approve` ordering. New schema file `data/operator-supplied-candidates.schema.json`. Skill does NOT validate expired-domain-specific properties (DA, backlink history, drop date) and does NOT discover expired domains — those belong to the operator's external tool. No new subroutine, no new CLI flag, no new network-config field.
- 2026-05-08: User addendum — clarified the account-reuse model and credit-card sharing posture. Hosting accounts in `infra.cf_hosting_pool[]` are a long-lived shared pool that the operator builds over time; the same account may appear in multiple networks' pools and may host zones from multiple projects subject to the 50-zone CF free cap. Same credit card across multiple accounts is supported — Cloudflare does not constrain this, and footprint posture is unaffected since public WHOIS is masked by privacy; a shared card creates only a Cloudflare-internal billing link. The skill verifies "≥1 valid payment method per account" but does NOT enforce or detect card uniqueness. No new code, schema, or config field — existing primitives (per-account preflight, per-account lockfile, per-account zone-capacity check, per-network sticky assignment via ledger, env-var token indirection) handle reuse correctly. Added Finding 19 documenting the model, and added an account-reuse-model section to the quickref operator-burden walkthrough so operators hold the right mental model going in.
- 2026-05-08: User addendum — proposed a new `phases/account-status-report` subroutine for operator-initiated "what's on my CF accounts" inspection. Recorded as a Pending Addendum block (above this log) with full design proposal, project-identification mechanism (homepage outbound-link detection + ledger-authoritative for this-project zones), output format (terminal markdown table + JSON at `09-network/account-status-report.json`), edge cases, risks, and six open design questions for Codex's independent review.
- 2026-05-08: Master synthesis of the account-status-report addendum. Codex wrote `### Rebuttal to Claude's Account-Status-Report Addendum` in `codex.md` (lines 159+) with nine corrections; ALL nine were adopted in this synthesis. Integrated into body sections as follows: (1) added `phases/account-status-report` to Scope as the fifth top-level entry mode with explicit read-only constraints (no purchase, no zone/registration mutation, no ledger advancement; only `09-network/account-status-report.json` and homepage-label cache files written); halts `PROJECT_MONEY_SITE_REQUIRED` if `domain.project_money_site` unset; (2) extracted `connectors/cf-zone-list` as a 14th-subroutine shared between preflight and the report (paginated `GET /zones?account.id=<account-id>&per_page=50`); (3) replaced the hardcoded "50-zone CF free-tier limit" assertion across the brief with operator-configurable `domain.account_zone_warning_threshold` + `domain.account_zone_threshold_is_hard`, since current CF docs do not establish a pinnable per-account zone cap; (4) replaced WebFetch-based homepage classification with deterministic Bun-native `fetch` + outbound-link extraction with confidence scoring and ambiguity threshold (`domain.account_status_report_label_ambiguity_ratio`, default 0.15); (5) added per-account Registrar provenance via single `GET /accounts/{account_id}/registrar/registrations` call (NOT per-zone), joined by `domain_name`, annotating each zone with `registration_source` + `registrar_status` + `privacy_mode` + `locked` + `registered_at`; (6) made `domain.project_money_site` required for this report mode (halt-on-absence) — the report's central question is meaningless without a project label; (7) made outbound-link labeling explicitly heuristic with `label_source` enum and `label_confidence` field, never authoritative; ledger and registrar_list are the authoritative sources; (8) cache only inferred homepage labels (zone list + registrar list + ledger membership re-fetched live every run); (9) deferred global account-audit mode to a future sibling-skill issue. Subroutine count: 12 → 14. Network-config field count: 24 → 31 (added `domain.project_money_site`, `domain.account_zone_warning_threshold`, `domain.account_zone_threshold_is_hard`, `domain.account_status_report_cache_ttl_seconds`, `domain.account_status_report_homepage_fetch_timeout_seconds`, `domain.account_status_report_homepage_max_redirects`, `domain.account_status_report_label_ambiguity_ratio`). New schema files: `data/account-status-report.schema.json`, `data/noise-domains.json`. Findings 20–23 added. Workstream P added to Detailed Checklist. Workstream K's zone-capacity check softened to threshold-conditional. Workstream B's empirical verification adds the `registrar/registrations` cursor-pagination shape capture. Acceptance Criteria gained nine bullets. Pending Addendum block marked INTEGRATED (retained for one revision cycle for traceability).
