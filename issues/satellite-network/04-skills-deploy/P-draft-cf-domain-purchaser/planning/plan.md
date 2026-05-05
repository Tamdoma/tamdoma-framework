# Planning — Cloudflare Domain Purchaser

## User Intent Snapshot

- **Requested change**: Stand up the per-network domain-purchase skill that, for each site in the network, generates 5–15 candidate slugs (mix of exact-match, partial-match, branded), checks Cloudflare Registrar API availability, surfaces a single network-level operator approval round (one approved slug per site), purchases each approved domain on the dedicated **purchasing** CF account, and DNS-delegates each domain to its **assigned hosting account** from `infra.cf_hosting_pool[]` BEFORE Leaf 11 (cf-pages-deployer) runs. Ledger gets the `domain` field populated per site; per-site `purchase_log.json` records every step.
- **Outcome sought**: A deterministic per-network purchase pass that (a) suggests a discoverable mix of slugs per site (exact + partial + branded), (b) checks availability via CF Registrar API in batch, (c) collects one operator approval round at the network level (not per-site), (d) purchases approved domains on the purchasing account staggered within `deployment.jitter_min_hours` to break the same-day-purchase footprint, (e) DNS-delegates each purchased domain to the per-site assigned hosting account by creating the zone on that account and updating the registrar's nameserver records, (f) verifies DNS delegation reached propagation before declaring success, (g) writes per-site `purchase_log.json` with full audit trail, and (h) populates the ledger's `domain` field per site.
- **Why this matters now**: Domains are the second framework/external-world boundary (after Leaf 11 deploy). The purchase + delegation step is the upstream gate for every cf-pages-deployer invocation — Leaf 11 halts `DOMAIN_NOT_DELEGATED` if delegation is incomplete. The same-day-purchase footprint risk (seed risk-register row 2 — nameserver-pair clustering's domain-side counterpart) is unmitigated without staggered purchase timestamps. Operator approval needs to be a single batched round per network, not 10–50 separate prompts.
- **Constraints and exclusions**: The purchaser does NOT deploy (Leaf 11). The purchaser does NOT generate persona content (Leaves 2–7). The purchaser does NOT manage the hosting accounts' API tokens beyond reading them from env to perform the delegation (the pool is owned by Leaf 1 / Leaf 11). The purchaser does NOT renew domains (out of scope for v1). The purchaser does NOT transfer domains between accounts post-purchase (DNS delegation is the chosen path; full registrar transfer is out of scope). The purchaser does NOT run the slug-generation LLM calls in parallel with operator approval — generation completes first, approval is a single batched round, then purchase fires.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when a 10-site network produces 10×{5–15} candidate slugs (mix verified), one operator round approves 10 slugs, 10 purchases succeed on the purchasing account with timestamps spread across the configured jitter band, all 10 domains DNS-delegate to their assigned hosting accounts, propagation verified, and Leaf 11's `DOMAIN_NOT_DELEGATED` precondition is satisfied for every site.

## Scope

This issue produces a new sibling skill at `.claude/skills/dev-cf-domain-purchase/`, heavyweight production skill, `disable-model-invocation: true`, `workspace: development`, partitioned across `phases` (`suggest`, `availability-check`, `approve`, `purchase`, `delegate`, `verify-delegation`, `dry-run`, `rollback`).

In scope:

- New skill `.claude/skills/dev-cf-domain-purchase/` with two top-level entry modes: `phases/per-network` (full pipeline: suggest → availability → approve → purchase → delegate → verify-delegation, run once per network) and `phases/per-site` (single-site re-run for resume / repair on a failed site).
- Slug-generation subroutine producing 5–15 candidates per site with explicit type breakdown:
  - **Exact-match** (1–3 slugs): `<niche-keyword><city|geo>` e.g. `chicagohvac.com`. Deterministic templates first; LLM fallback only if templates exhaust.
  - **Partial-match** (2–5 slugs): synonym swap on the niche keyword + geo; e.g. `windycityheating.com`, `chicagolandhvacpro.com`. LLM-generated, deterministic-PRNG-seeded so resume reproduces the same set.
  - **Branded** (2–7 slugs): persona's `business_name` slugified + hyphen-stripped + suffix variants (e.g. `peakheatingco.com`, `peakheating.net`, `peakhvac.io`). Derived from persona, no LLM needed.
  - All slugs lowercase-hyphen-only, length 4–32 chars, no hyphens at start/end, no consecutive hyphens, no all-numeric, no homoglyphs (no `0` for `o`, etc.). TLD pool defaults to `.com .net .io .co` per network config.
- Availability-check subroutine that batches CF Registrar API `/registrar/domains/search` calls (or REST `GET /accounts/<purchasing-account-id>/registrar/domains/<domain>` for individual checks if batch endpoint not available), with rate-limit handling shared with Leaf 11's pattern (exponential backoff, bounded retries).
- Operator-approval subroutine producing **one** AskUserQuestion call per network (not per site) with the full approval matrix: per-site rows, each row showing the available candidates with prices + popularity-band indicator (CF Registrar's "premium domain" flag if present). Operator selects one slug per site. Includes a "regenerate candidates for site X" escape hatch (re-runs slug-gen for a single site, re-checks availability, re-prompts).
- Purchase subroutine that swaps `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` to the **purchasing** account credentials per invocation, calls CF Registrar `POST /accounts/<purchasing-account-id>/registrar/domains/<domain>/purchase` (or equivalent), captures the registration response. Purchase timestamps are scheduled by the orchestrator within `[deployment.jitter_min_hours, deployment.jitter_max_hours]`; the purchaser trusts the `purchase_at` it is invoked with — does NOT block waiting; orchestrator owns scheduling.
- Delegation subroutine that, for each purchased domain, (a) creates a CF zone on the per-site **assigned hosting account** (resolved from `infra.cf_hosting_pool[]` via the same picker logic as Leaf 11 — sticky-after-first if ledger already records `cf_hosting_label`), (b) reads the assigned-account zone's nameservers, (c) updates the **purchasing account's** registrar record to point its nameservers at the assigned-account zone's nameservers (`PUT /accounts/<purchasing-account-id>/registrar/domains/<domain>` with `name_servers` payload).
- Verify-delegation subroutine that polls DNS resolution against multiple resolvers (Cloudflare 1.1.1.1, Google 8.8.8.8, OpenDNS 208.67.222.222) until the assigned-hosting-account nameservers resolve. Bounded poll: `dns_propagation_max_wait_seconds` (default 600 = 10 min), `dns_propagation_poll_interval_seconds` (default 30). Halt with `DNS_PROPAGATION_TIMEOUT` on exhaustion.
- Per-site `purchase_log.json` written under `08-domain/purchase_log.json`. Required fields: `_schema_version`, `iso_timestamp`, `_purchaser_skill_version`, `cf_purchasing_account_id`, `cf_assigned_hosting_account_id`, `cf_assigned_hosting_label`, `domain`, `tld`, `slug_type` (exact|partial|branded), `slug_generation_seed`, `candidates_offered: [{slug, available, price_usd, premium_flag}]`, `operator_approval: { approved_slug, approved_at, operator_token }`, `purchase_at_planned`, `purchase_at_actual`, `purchase_response: { registration_id, expires_at, autorenew }`, `delegation: { source_nameservers, target_nameservers, propagation_check: { resolvers_checked, all_resolved, last_check_at, attempts } }`, `dry_run: boolean`.
- Network-level `09-network/purchase-index.json` aggregator with `_schema_version`, `iso_timestamp`, `last_updated_by_site`, `purchases: [{ site_id, state: pending|approved|purchased|delegated|verified|failed, purchase_at_planned, purchase_at_actual, domain, cf_assigned_hosting_label }]`. Atomic-write on every per-site state change; orchestrator polls this once per tick instead of N file reads (mirrors Leaf 11's `09-network/deploy-index.json` pattern).
- Ledger advancement: appends `domain`, `tld`, `cf_assigned_hosting_label` to the per-site ledger entry; advances `state` from `<pre-domain>` → `domain_ready` (new ledger state added by Leaf 1 coordination); `phase_log[]` gets entry for `08-domain` with `status: ok` (or `failed`).
- Dry-run support: when `operational_toggles.dry_run == true`, the skill performs slug generation + availability check + operator approval, but emits a fully-shaped `purchase_log.json` with `dry_run: true`, the planned purchase + delegation actions, and `purchase_response: null`, `delegation: null`. Ledger does NOT advance to `domain_ready`. CF API calls for purchase + delegation are skipped; availability checks DO fire (read-only, free).
- Rate-limit handling: shared with Leaf 11 — exponential backoff (`cf_api_initial_backoff_seconds`, `cf_api_max_backoff_seconds`, `cf_api_max_retries`), distinguish hard 429 (real backoff) from quota-exhausted (immediate halt with `CF_PURCHASING_ACCOUNT_QUOTA_EXHAUSTED`), distinguish quota-exhausted from billing-failure (`CF_PURCHASING_ACCOUNT_BILLING_FAILURE` — credit card declined). Each retry recorded in `purchase_response.attempts[]` with retry_index.
- Account-fingerprint preflight (mirrors Leaf 11 C1): call `wrangler whoami` (or REST `/user/tokens/verify`) with both the purchasing-account credentials and EACH per-site assigned-hosting-account credentials; assert the returned account IDs match the configured `cf_purchasing_account_id` and the per-site assigned-hosting-account IDs respectively. Halt with `CF_ACCOUNT_FINGERPRINT_MISMATCH` and name expected vs actual.
- Failure-handling for unavailable preferred slugs: if every candidate for a site comes back `available: false`, regenerate (one regen budget per site, configurable via `slug_regeneration_budget`, default 1). If still no available slug after the regen budget exhausts, halt with `NO_AVAILABLE_SLUGS_FOR_SITE: <site_id>` and surface to operator for manual intervention.

Out of scope:

- CF Pages project upload (Leaf 11).
- Domain renewal / autorenewal management (out of scope v1; CF defaults autorenewal on; record this in `purchase_response.autorenew`).
- Domain transfer between CF accounts (chosen path is DNS delegation; transfer is post-v1).
- Custom DNS records beyond nameserver delegation (the assigned hosting account's zone gets default CF DNS records; deployer attaches the custom domain to its CF Pages project, which adds the necessary A/AAAA/CNAME records on the hosting-account zone automatically — purchaser does not pre-populate them).
- Email forwarding setup (out of scope; operator configures manually if needed).
- The `purchase_at` scheduler itself. Owned by Leaf 17 orchestrator; purchaser trusts the timestamp it's invoked with.
- Ownership of the `infra.cf_hosting_pool[]` schema or the rotation strategy — owned by Leaf 1; the purchaser CONSUMES the same picker logic via subroutine import or pattern-mirror from Leaf 11's `prep/pick-hosting-account`.
- Operator-tooling design system for the approval prompt — uses framework's default AskUserQuestion rendering; no custom HTML.
- Prefix/suffix word-list management for slug generation (templates use a small inline list per site; no shared dictionary file).

## Non-Goals

- Slug generation purely from LLM with no deterministic template path. Rejected: deterministic exact-match templates produce more discoverable slugs than LLM at lower cost; LLM is reserved for partial-match where synonym diversity adds value.
- Per-site operator approval rounds (one prompt per site). Rejected: a 10-site network = 10 prompts = 10 context-switches for the operator. Single batched approval matches the seed's "single round of AskUserQuestion at the network level" (line 335).
- Synchronous blocking on `purchase_at` inside the purchaser (mirrors Leaf 11 rejection). Orchestrator owns scheduling.
- Cross-account domain transfer as the delegation mechanism. Rejected: transfer takes 5–7 days, requires unlocking + EPP code + recipient-account approval; DNS delegation is instant after propagation. The seed says "transferred or DNS-delegated" — DNS-delegated is the chosen path.
- Purchasing on multiple CF accounts (operator owning N purchasing accounts). v1 is single-purchasing-account per the seed (line 326). Multi-purchasing-account would require the operator to spread credit-card billing across accounts — an actual financial / business decision out of skill scope.
- Slug generation that consults Google search results for keyword competition. Out of scope; the purchaser's job is to suggest discoverable slugs, not optimize for ranking.

## Deliverables

1. New skill folder `.claude/skills/dev-cf-domain-purchase/` (generated by `meta-create-skill` — see Creation Path below).
2. Partitioned subroutines (8 entries):
   - `phases/per-network` — entry mode for full network purchase pipeline.
   - `phases/per-site` — entry mode for single-site resume / repair.
   - `phases/rollback` — emergency revert: cancel pending operator approval, surface refund-request instructions for purchased-but-undelegated domains.
   - `prep/generate-slug-candidates` — slug-gen subroutine; exact-match (deterministic templates), partial-match (LLM with PRNG seed), branded (persona-derived).
   - `prep/check-availability` — batched CF Registrar API availability checks with shared rate-limit handling.
   - `prep/operator-approve` — single AskUserQuestion call rendering the per-site approval matrix; handles "regenerate for site X" escape.
   - `connectors/cf-registrar-purchase` — CF Registrar API purchase invocation with env-var swap to purchasing account.
   - `connectors/cf-zone-delegate` — creates zone on assigned hosting account + updates registrar nameservers on purchasing account; reads + writes across two accounts.
   - `validation/preflight` — account-fingerprint check (purchasing + every assigned hosting account), env vars present, purchasing-account billing OK, assigned-hosting-account zone capacity not exhausted.
   - `validation/verify-delegation` — multi-resolver DNS poll until propagation; halt-or-pass.
   - `validation/post-purchase` — `purchase_log.json` well-formed; ledger advanced; `purchase-index.json` atomic-write succeeded.
3. New schema file `data/purchase-log.schema.json` defining `08-domain/purchase_log.json` shape.
4. New schema file `data/purchase-index.schema.json` defining `09-network/purchase-index.json` shape.
5. Operator quickref at `kit/quickref.md` covering: per-network invocation walkthrough, dry-run workflow, purchasing-account setup (env-var convention, minimum CF API token scope = Registrar-Edit + Account-Read, billing prerequisite), per-pool-entry token scope (Zone-Edit + DNS-Edit on the hosting account), failure-trace lookup, rate-limit recovery, slug regeneration semantics, refund-request procedure, sticky-assignment semantics on resume.
6. Network-config additions (coordinate with Leaf 1):
   - `cf_purchasing_account_id` (string, required — the literal account hex ID of the purchasing account).
   - `cf_purchasing_account_token_env` (string, required — env var name holding the purchasing-account API token).
   - `domain.tld_pool` (array of strings, default `[".com", ".net", ".io", ".co"]` — TLDs available for slug generation).
   - `domain.candidates_per_site_min` (integer, default 5).
   - `domain.candidates_per_site_max` (integer, default 15).
   - `domain.exact_match_count_target` (integer, default 2).
   - `domain.partial_match_count_target` (integer, default 4).
   - `domain.branded_count_target` (integer, default 4).
   - `domain.slug_regeneration_budget` (integer, default 1).
   - `domain.max_price_usd_per_domain` (number, default 25 — halt if any candidate exceeds; operator override `--allow-premium`).
   - `domain.dns_propagation_max_wait_seconds` (integer, default 600).
   - `domain.dns_propagation_poll_interval_seconds` (integer, default 30).
   - `domain.dns_propagation_resolvers` (array of strings, default `["1.1.1.1", "8.8.8.8", "208.67.222.222"]`).
   - `domain.purchase_jitter_share_with_deploy` (boolean, default true — purchase timestamps share the same `[deployment.jitter_min_hours, deployment.jitter_max_hours]` window as deploys; if false, separate `domain.purchase_jitter_*` fields apply).
   - Add new ledger state `domain_ready` between `<initial>` and `built`.
   - Add `08-domain/` folder to canonical per-site filesystem template (sibling to `07-build/` and Leaf 11's `09-deploy/`).

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 322–329 (CF topology — purchasing vs hosting role split), 331–337 (Domain Registration Flow — 5-step pipeline), 535–544 (Leaf 12 spec).
- Seed lines 125–137 (CF infra config, `cf_hosting_pool[]`, `rotation_strategy`, `cf_purchasing_account` field), 139–142 (deployment jitter bands shared with purchase staggering).
- Sibling Leaf 11 brief (`P-draft-cf-pages-deployer/planning/plan.md`) — confirmed the deployer reads `domain` from ledger and trusts it exists on the assigned hosting account; halts `DOMAIN_NOT_DELEGATED` if delegation incomplete. Confirmed the picker subroutine pattern (`prep/pick-hosting-account` with sticky-after-first) is the right model to mirror for assigned-hosting-account resolution at delegation time.
- Sibling Leaf 11 claude.md — confirmed the C1 account-fingerprint preflight pattern (`wrangler whoami` cross-check) is the right defense against credential mis-binding; mirror for both purchasing and hosting accounts here.
- Leaf 1 brief (foundation) — confirmed network-config schema additions are coordinated through Leaf 1; the `domain.*` field group is a clean addition.
- Glob `.claude/skills/{dev-domain*,dev-cf-domain*,cast-registrar*,dev-registrar*}/SKILL.md` — confirmed no existing CF-Registrar / domain-purchase skill. Net-new is correct.
- Persona schema (Leaf 2 brief) — confirmed `business_name` field exists on every persona; branded slug generation reads from there.
- Niche/geography fields — confirmed they live at the network-config root level (`niche`, `geography.city`, `geography.region`); exact-match slug generation reads from there.
- CF Registrar API documentation review (mental model only — not fetched in this session): availability check via `GET /accounts/<id>/registrar/domains/<domain>`; purchase via the registrar API requires the account to be enrolled in Cloudflare Registrar (free service for transferring or registering domains); pricing is at-cost (no markup). Premium domains have a `premium: true` flag and elevated price; max-price guard catches them.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `dev-cf-domain-purchase/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 11 partitioned subroutines, the two JSON Schemas, and the quickref body are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `dev-cf-domain-purchase`
- **description** (40-80 words): "Purchases per-site Cloudflare-Registrar domains for satellite-network sites and DNS-delegates each to its assigned hosting account. Generates 5–15 candidate slugs per site (exact-match, partial-match, branded) with deterministic-PRNG seeding; batches CF Registrar availability checks; collects one network-level operator approval round; purchases on the dedicated purchasing account staggered within the configured jitter band; creates zones on assigned hosting accounts; updates registrar nameservers; verifies multi-resolver DNS propagation. Account-fingerprint preflight on every CF account. Network purchase index for orchestrator polling. Halt-on-failure preserves forensic state."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist):
  1. Mode dispatch (`per-network` full pipeline, `per-site` resume, or `rollback`).
  2. Preflight: `wrangler whoami` against purchasing-account creds AND every assigned-hosting-account creds; assert account IDs match config; verify token scopes (Registrar-Edit on purchasing, Zone-Edit on each hosting); verify purchasing account billing reachable; verify per-site assigned-hosting-account zone capacity not exhausted.
  3. Generate slug candidates per site: exact-match templates (deterministic), partial-match LLM (PRNG-seeded), branded persona-derived; validate slug format + length + character rules + TLD pool.
  4. Batch availability checks via CF Registrar API with shared retry/backoff.
  5. Single AskUserQuestion render of approval matrix (per-site rows × candidates × price/premium flag); collect approved slug per site; handle "regenerate for site X" escape (one regen budget per site).
  6. Purchase loop: per-site, env-var-swap to purchasing account, POST registrar purchase API at `purchase_at` (orchestrator-scheduled), record registration ID + expiry + autorenew.
  7. Delegation loop: per-site, env-var-swap to assigned hosting account, create CF zone, read returned nameservers, env-var-swap back to purchasing account, PUT registrar `name_servers` payload.
  8. Verify-delegation poll: multi-resolver DNS resolution check until all resolvers return assigned-account nameservers or `dns_propagation_max_wait_seconds` exhausted.
  9. Emit per-site `08-domain/purchase_log.json` and atomically update `09-network/purchase-index.json` after each per-site state transition.
  10. Advance ledger to `domain_ready` per site; on any halt do NOT advance, record `phase_log[]` failure entry.
- **validation-checks** (distilled from Acceptance Criteria):
  1. A 10-site network produces 10×{5–15} candidate slugs with the configured exact/partial/branded mix-ratio targets met.
  2. Single AskUserQuestion call covers all sites; operator approves all 10 in one round.
  3. 10 purchases succeed on the purchasing account with `purchase_at_actual` timestamps spread across the configured jitter band.
  4. All 10 zones created on their assigned hosting accounts (verified via cross-account `wrangler whoami` re-check after delegation).
  5. All 10 domains' nameservers resolve via 1.1.1.1, 8.8.8.8, AND 208.67.222.222 to the assigned-hosting-account nameservers.
  6. Account-fingerprint mismatch (intentionally swapped purchasing token) halts at preflight with `CF_ACCOUNT_FINGERPRINT_MISMATCH` BEFORE any purchase.
  7. Premium-domain slug exceeding `max_price_usd_per_domain` halts with `PREMIUM_DOMAIN_PRICE_EXCEEDED` unless `--allow-premium`.
  8. All-unavailable site triggers regeneration once; if still unavailable after regen budget, halts with `NO_AVAILABLE_SLUGS_FOR_SITE: <site_id>`.
  9. DNS propagation timeout fires `DNS_PROPAGATION_TIMEOUT` after `dns_propagation_max_wait_seconds`.
  10. Dry-run emits fully-shaped `purchase_log.json` with `dry_run: true`, no purchase API calls, no delegation API calls, no ledger advancement.
  11. Rollback mode for a purchased-but-undelegated domain produces refund-request instructions and marks ledger entry `failed` without re-attempting.
  12. Sticky assignment: a re-run of `phases/per-site` after partial failure picks the same hosting account assignment recorded in ledger.
- **subroutines** (ordered, partitioned per `.claude/workflow/skill-shape-contract.md` recognized partitions):
  1. `phases/per-network`
  2. `phases/per-site`
  3. `phases/rollback`
  4. `prep/generate-slug-candidates`
  5. `prep/check-availability`
  6. `prep/operator-approve`
  7. `connectors/cf-registrar-purchase`
  8. `connectors/cf-zone-delegate`
  9. `validation/preflight`
  10. `validation/verify-delegation`
  11. `validation/post-purchase`

The skill's frontmatter (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `allowed-tools: Read, Write, Glob, Grep, Bash, WebFetch, AskUserQuestion`, `workspace: development`, `model: opus`, partitioned-skill template applies) is generated by `meta-create-skill` from `kit/partitioned-skill-template.md`. The brief specifies values where they deviate from template default (notably the explicit `AskUserQuestion` allowance for `prep/operator-approve`); everything else is template-driven.

### Direct-authored enrichment files (post-generation edits)

- 11 TypeScript module bodies under each subroutine folder (one script per subroutine).
- `data/purchase-log.schema.json` — JSON Schema, draft 2020-12, strict; required fields enumerated in Scope above; includes `_schema_version`, `_purchaser_skill_version`, `cf_purchasing_account_id`, `cf_assigned_hosting_account_id`, `cf_assigned_hosting_label`, `domain`, `tld`, `slug_type`, `slug_generation_seed`, `candidates_offered`, `operator_approval`, `purchase_at_planned`, `purchase_at_actual`, `purchase_response`, `delegation`, `dry_run`.
- `data/purchase-index.schema.json` — JSON Schema for `09-network/purchase-index.json`; required fields per Scope.
- `data/slug-template-rules.json` — small inline reference of slug-generation patterns (exact-match templates: `<niche><city>`, `<city><niche>`, `<region><niche>`, etc.; partial-match synonym hints if templates choose to expose them; branded suffix variants: `co`, `pro`, `group`, `team`, `hq`).
- Acceptance harness under `test/` — fingerprint mismatch, all-unavailable + regen budget exhausted, premium-domain price exceeded, DNS propagation timeout, billing failure mid-purchase, partial purchase + rollback flow, sticky assignment on resume, jitter band compliance verification.
- `kit/quickref.md` template-stub filled with: per-network invocation walkthrough, dry-run workflow, purchasing-account setup (env-var convention, CF Registrar enrollment prerequisite, minimum API token scope = Registrar-Edit + Account-Read, billing prerequisite — credit card on file), per-pool-entry hosting-account token scope (Zone-Edit + DNS-Edit), failure-trace lookup procedure, rate-limit recovery, slug regeneration semantics ("regenerate for site X" escape mechanics), refund-request procedure for purchased-but-undelegated domains, sticky-assignment on resume, expected wall-clock per network size (purchase fan-out + DNS propagation grace).

### Cross-skill considerations

- **Leaf 1 (foundation)**: 14 network-config additions + new ledger state `domain_ready` + `08-domain/` filesystem folder + `cf_purchasing_account_id` / `cf_purchasing_account_token_env` top-level fields. Direct-authored edits to `pbn-network-config.schema.json` and the per-site directory template.
- **Leaf 11 (deployer)**: precondition contract — Leaf 11 halts `DOMAIN_NOT_DELEGATED` if `domain` is missing OR `08-domain/purchase_log.json` shows `delegation.propagation_check.all_resolved != true`. Confirm Leaf 11's preflight reads this artifact (already noted in Leaf 11 brief; cross-reference).
- **Leaf 11's hosting-account picker pattern** (`prep/pick-hosting-account`): purchaser MUST resolve the same `cf_hosting_label` per site at delegation time. Two implementation options: (a) duplicate the picker logic locally with the same sticky-after-first contract, OR (b) extract Leaf 11's picker into a shared subroutine via `meta-update-skill-subroutines` and import it. **Recommendation: option (a) for v1** — the picker is small (~50 lines), duplication is cheap, and shared-subroutine extraction adds cross-skill coupling that the framework doesn't yet have first-class support for. Revisit at a later refactor cycle.
- **Leaf 17 (orchestrator)**: orchestrator owns `purchase_at` scheduling AND the `purchase-index.json` polling cadence; reads the index once per tick instead of per-site `purchase_log.json` files; respects `cf_purchasing_account_billing_concurrency` if added (low priority — purchases are already low-volume).
- **Leaf 13 (status report)**: renders `09-network/purchase-index.json` + per-site `domain` + `delegation` status; surfaces refund-pending domains.
- **Leaf 16 (tear-down)**: reads `purchase_log.json` to derive: registrar registration ID (for cancellation/transfer), assigned hosting account zone IDs (for zone cleanup). Tear-down's domain-retirement flow consumes purchaser output.
- **Persona schema (Leaf 2)**: branded slug generation reads `persona.business_name`; confirm the field is required and slug-safe (no special characters that can't be slugified).

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order:

1. Compose the meta-create-skill handoff JSON from the Creation Path section above.
2. Write the handoff to `.spec/orchestrator/handoffs/dev-cf-domain-purchase.json`.
3. Spawn a Task subagent invoking `meta-create-skill` with that handoff path as `$ARGUMENTS`. Partitioned-skill template applies given the 11-entry `subroutines` array.
4. Read the meta-skill's execution log; verify `dev-cf-domain-purchase/SKILL.md` and the 11 subroutine folders + `scripts/.gitkeep` + `kit/quickref.md` template-stub were generated.
5. Run framework verification: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
6. Direct-author the JSON Schemas FIRST: `data/purchase-log.schema.json`, `data/purchase-index.schema.json`, `data/slug-template-rules.json` — schemas pin the contract before any code references them.
7. Direct-author the 11 per-subroutine TypeScript bodies — order: `validation/preflight` first (so subsequent subroutines can lean on it), then `prep/generate-slug-candidates`, `prep/check-availability`, `prep/operator-approve`, `connectors/cf-registrar-purchase`, `connectors/cf-zone-delegate`, `validation/verify-delegation`, `validation/post-purchase`, then the three `phases/*` orchestration entries.
8. Direct-author the acceptance harness under `test/`.
9. Fill the `kit/quickref.md` stub.
10. Coordinate Leaf 1 schema additions (14 fields + new ledger state + filesystem folder). File the coordination ask in Leaf 1's brief addendum log.
11. Coordinate Leaf 11's `DOMAIN_NOT_DELEGATED` halt-condition contract: confirm Leaf 11's preflight reads `08-domain/purchase_log.json` and asserts `delegation.propagation_check.all_resolved == true`.
12. Re-run framework verification after enrichment edits.
13. Each direct edit recorded in the implementation log with rationale "post-generation enrichment of template-scaffolded file."

## Findings

1. **CF Registrar is the right tool, not third-party registrars.** The seed pins CF Registrar (line 326). Reasons: (a) at-cost pricing (no markup), (b) API-first registration (most third-party registrars require web-UI checkout for new registrations), (c) the same account that registers can immediately host the DNS, (d) one CF API surface for both purchase and delegation. Trade-off: CF Registrar requires the operator to enroll the account (one-time setup) and have a credit card on file. Quickref documents this prerequisite.

2. **Purchasing-account / hosting-account separation is a footprint primitive.** A naive design would purchase + host on the same account; doing so clusters all N domains' WHOIS records (and thus discoverability via reverse-WHOIS lookup) under one account fingerprint. The seed splits these (lines 322–328): one purchasing account owns billing + WHOIS; N hosting accounts own DNS + serving. The purchaser implements this split by purchasing on account A, then delegating to account B's nameservers. WHOIS still points to account A (acceptable — operator's identity is exposed at one point, but the SERVING infrastructure is distributed across N accounts).

3. **Single network-level operator approval round is mandatory, not nice-to-have.** Per-site approval (10 prompts for a 10-site network) breaks operator focus and invites mid-stream errors. The seed says "single round of AskUserQuestion at the network level" (line 335). Implementation: one `AskUserQuestion` invocation, structured as a multi-row matrix (per-site row, candidate columns), operator answers all rows in one submission. This is a tighter contract on the AskUserQuestion API than typical single-question prompts; needs careful schema design for the question's `options` payload.

4. **Slug-generation algorithm: deterministic templates first, LLM only for partial-match.** The seed leaves "LLM vs deterministic templates" as an open decision (line 542). Findings:
   - Exact-match (`<niche><city>`, `<city><niche>`) is purely template-driven; no LLM value.
   - Partial-match (synonym swaps like `windycity` ↔ `chicago`, `heating` ↔ `hvac` ↔ `furnace`) benefits from LLM (synonym diversity beyond a hand-curated dictionary).
   - Branded slugs derive from `persona.business_name` (already LLM-generated upstream by Leaf 2); no further LLM call needed — just slugify + add suffixes.
   - Hybrid is the right answer: templates for exact + branded (deterministic, fast, reproducible), LLM for partial-match (with PRNG-seeded prompt for resume reproducibility).

5. **Approval batching: regenerate-for-site-X escape is necessary.** Even with 5–15 candidates per site, the operator may reject all of them (taste, brand-fit, gut feel). Without an escape, the operator either accepts a bad slug or aborts the whole network. The escape: per-row `[Regenerate this site]` option triggers a re-run of `prep/generate-slug-candidates` for just that site, re-checks availability, and re-prompts (single new AskUserQuestion call for just that site). Bounded by `slug_regeneration_budget` (default 1; configurable up to ~3).

6. **DNS propagation is fundamentally async + eventually-consistent.** Different resolvers cache for different TTLs; CF's nameservers may show the new delegation immediately, but Google's 8.8.8.8 may take 5–10 minutes (TLD nameserver TTL). Verify-delegation polling MUST check multiple resolvers and pass only when ALL show propagation; partial propagation (only CF resolver succeeds) is not a passing state because Leaf 11's deployer runs from environments that may use different resolvers. Default 10-minute timeout matches typical TLD propagation; rare TLDs (`.io` notoriously) may need longer — `dns_propagation_max_wait_seconds` is configurable.

7. **Failure handling for unavailable preferred slug needs a deterministic fallback ladder.** If every candidate is taken (rare for a 5–15 candidate set, but possible for high-competition niches in popular cities), the regen-budget mechanism gives one retry. If still unavailable, halt with `NO_AVAILABLE_SLUGS_FOR_SITE` is correct: operator manually intervention (rename the site, change the niche slightly, or accept a different TLD outside the configured pool). The system should NOT silently fall back to a low-quality slug.

8. **Premium-domain price guard is a hard requirement.** Some slugs are flagged "premium" by CF Registrar (typically $200–$2,000+ instead of $9–$15). Without a max-price guard, an automated purchase could silently spend $500 on a domain. Default $25 guard catches premium pricing; operator override `--allow-premium` records the override in purchase_log + ledger so the budget exposure is auditable.

9. **Purchase staggering shares the deploy jitter band by default.** The seed says "staggering purchase timestamps within `deployment.jitter_min_hours`" (line 336). Default `purchase_jitter_share_with_deploy: true` reuses `[deployment.jitter_min_hours, deployment.jitter_max_hours]`. Optionally separate fields if operator wants tighter purchase spread (purchases complete in 1–4 hours so deploy jitter starts from a known-domains state).

10. **Per-site `08-domain/` phase folder needed.** Per-site filesystem in seed lines 211–241 lists `01-persona/` through `08-audit/`. Both purchase artifacts and Leaf 11's deploy artifacts need new folders. Mirror Leaf 11's approach: `08-domain/` for purchase artifacts, `09-deploy/` for deploy artifacts (Leaf 11's recommendation). Coordinate with Leaf 1 to add both.

11. **Refund handling on partial-pipeline failure is a real concern.** If a domain is purchased but DNS delegation fails (or operator aborts before delegation completes), the operator owns a domain they can't use. CF Registrar offers a 5-day grace-period refund window for new registrations (per CF policy as of session knowledge; verify at implementation time). The `phases/rollback` mode surfaces refund-request instructions: which domain, what registration ID, deadline (registration time + 5 days), CF support URL. The skill does NOT auto-request refunds (requires manual operator decision; refund eligibility may be borderline).

12. **Token scope hygiene differs across accounts.** Purchasing-account token needs Registrar-Edit + Account-Read scopes (Registrar-Edit alone may not include Account-Read needed for the fingerprint check). Hosting-account tokens (in `infra.cf_hosting_pool[]`) need Zone-Edit (to create the per-domain zone) + DNS-Edit (to manage the zone's records). These scope requirements differ from Leaf 11's hosting-account-token scope (Pages-Edit). Quickref MUST document the additive scope: a single hosting-account token used by both purchaser AND deployer needs Zone-Edit + DNS-Edit + Pages-Edit. Recommend operators use a single broader-scoped token per hosting account rather than two narrow tokens.

## Decision Framing

Sibling skill at `.claude/skills/dev-cf-domain-purchase/` is the chosen direction. CF Registrar API as primary interface; Wrangler CLI may be invoked for `wrangler whoami` fingerprint check but registrar operations have no Wrangler equivalent (REST-direct via Bun fetch + WebFetch tool). Single network-level operator approval round. Hybrid slug generation (templates for exact + branded, LLM for partial-match). DNS-delegation chosen over registrar-transfer. Purchase staggering shares deploy jitter band by default. Premium-price guard on by default. `phases/rollback` surfaces refund instructions.

Open forks for synthesis:

1. **Slug-gen LLM call: per-site or per-network?** Per-site (one LLM call per site for partial-match candidates) preserves diversity but costs N calls. Per-network batch (one LLM call returning all sites' candidates) is cheaper but LLM may produce homogenous outputs across sites. Recommend per-site for v1 (cost is small; diversity matters).
2. **Regenerate-for-site-X budget configurability.** Default 1 regen per site. Allow up to 3? Higher? Synthesis may want operator override at the network-config level.
3. **Premium-domain price threshold default.** $25 is conservative. Some operators may want $50 or $100 default. Real fork; recommend $25 as the default with operator override per-network.
4. **Whether to separate `domain.purchase_jitter_*` from `deployment.jitter_*`.** Default share; allow separate. Real fork; recommend share (one less knob).
5. **DNS resolver list customization.** Default `[1.1.1.1, 8.8.8.8, 208.67.222.222]`. Real fork — operators in restricted-DNS environments may need different. Configurable via network config.
6. **Sticky-assignment picker: duplicate from Leaf 11 vs share via subroutine extension?** Recommended duplicate for v1 (per finding 11 in cross-skill section). Real fork.
7. **Operator approval prompt rendering: framework default vs custom HTML preview.** Default AskUserQuestion text-only is functional; HTML preview (showing each candidate as a clickable card) is nicer UX but couples to operator-tooling design system (Leaf 14, sibling). Recommend text-only for v1; HTML upgrade in a later cycle.
8. **`phases/rollback` scope: refund instructions only, or auto-trigger CF refund request?** Auto-trigger is risky (refund eligibility may be borderline; bad auto-request damages CF account standing). Recommend instructions-only.
9. **Whether the purchaser blocks until delegation propagates, or returns immediately and lets a downstream poll.** Recommend block until propagation (10-min timeout default) — the contract with Leaf 11 is "domain is delegated" before deploy, and async handoff adds orchestration complexity.
10. **What `slug_generation_seed` actually seeds.** The PRNG for partial-match LLM prompt phrasing? The PRNG for which exact-match template variant fires? Both? Recommend both, derived from `sha256(network_id|site_id|"slug-gen")`.
11. **TLD pool weighting.** All 4 default TLDs equal probability vs `.com` weighted higher (operators prefer `.com`)? Real fork; recommend `.com` weighted 2× others by default.
12. **Whether to surface CF Registrar ToS acceptance as a preflight check.** Operator must accept ToS at first registrar use (one-time per account). Detect via CF API and halt with `CF_REGISTRAR_TOS_NOT_ACCEPTED` if needed. Recommend yes.

## Detailed Checklist

### Workstream A — Skill scaffolding (via meta-create-skill)

- [ ] Compose meta-create-skill handoff JSON per Creation Path; write to `.spec/orchestrator/handoffs/dev-cf-domain-purchase.json`.
- [ ] Spawn Task subagent invoking `meta-create-skill` with the handoff path.
- [ ] Verify generated `dev-cf-domain-purchase/SKILL.md` declares `disable-model-invocation: true`, `workspace: development`, `model: opus`, `allowed-tools: Read, Write, Glob, Grep, Bash, WebFetch, AskUserQuestion`, partitioned-skill template applied with 11 subroutines.
- [ ] Verify `scripts/.gitkeep`, `kit/quickref.md` template-stub, and 11 subroutine folders exist.
- [ ] Run `bun run skills:scan --json` → assert no errors against the new skill.

### Workstream B — Slug generation

- [ ] `prep/generate-slug-candidates/`: read persona, niche, geography, network config TLD pool, target counts (exact / partial / branded), regen budget, generation seed.
- [ ] Exact-match path: deterministic templates (`<niche><city>`, `<city><niche>`, `<region><niche>`, `<niche><region>`) × TLD pool; filter by length + character rules; pick `exact_match_count_target` distinct candidates.
- [ ] Partial-match path: LLM call seeded with `sha256(network_id|site_id|"slug-gen-partial"):pick`, prompt "generate N partial-match domain slugs swapping niche keywords for synonyms"; validate format; pick `partial_match_count_target` distinct.
- [ ] Branded path: slugify `persona.business_name` (lowercase, strip non-alphanumeric, collapse), append suffix variants from `data/slug-template-rules.json` (`co`, `pro`, `group`, `team`, `hq`); pick `branded_count_target` distinct.
- [ ] Combine + dedupe + filter: lowercase-hyphen-only, length 4–32, no leading/trailing hyphens, no double hyphens, no all-numeric, no homoglyphs, must not duplicate any other site's offered slug for THIS network.
- [ ] On regen invocation: re-run with PRNG seed advanced (`sha256(...|"slug-gen-partial-regen-N"):pick` for N-th regen).
- [ ] Output: ordered candidate list per site with `slug_type` + `tld` + `template_or_llm_origin` annotation.

### Workstream C — Availability check

- [ ] `prep/check-availability/`: batch CF Registrar API availability checks. If batch endpoint exists, prefer it; else loop with exponential backoff between calls.
- [ ] Read the per-candidate response: `available: bool`, `price_usd: number`, `premium: bool`.
- [ ] Apply `max_price_usd_per_domain` guard: candidates exceeding price are marked `available: false` with `unavailable_reason: "premium_price_exceeded"`. Operator override `--allow-premium` flips to allow.
- [ ] Rate-limit handling shared with Leaf 11 pattern: `cf_api_max_retries`, exponential backoff, distinguish 429-retry vs quota-exhausted.
- [ ] Output: enriched candidate list per site with availability + price + premium flag.

### Workstream D — Operator approval (single AskUserQuestion call)

- [ ] `prep/operator-approve/`: build approval matrix: per-site row, each row contains the available candidates as options, each option labeled `<slug>.<tld> ($<price>)` with optional `[premium]` tag.
- [ ] Single AskUserQuestion invocation with all sites' rows.
- [ ] Accept "regenerate this site" as a per-row option; if chosen, re-run slug-gen + availability for just that site, then re-prompt (single AskUserQuestion call for just that site, decrementing the regen budget).
- [ ] If regen budget exhausted and operator still rejects: halt with `OPERATOR_REJECTED_AFTER_REGEN_EXHAUSTED: <site_id>`.
- [ ] Record `operator_token` (random per-approval-round UUID) for audit trail; record approved slug per site in operator_approval block.

### Workstream E — Purchase

- [ ] `connectors/cf-registrar-purchase/`: per-site, set env (`CLOUDFLARE_API_TOKEN=<purchasing-token>`, `CLOUDFLARE_ACCOUNT_ID=<purchasing-account-id>`).
- [ ] Sleep until `purchase_at_planned` if before now (orchestrator should have scheduled invocation; this is a defensive no-op for fast networks). For long jitter bands, the orchestrator invokes per `purchase_at`; purchaser does not block.
- [ ] POST CF Registrar purchase API; capture `registration_id`, `expires_at`, `autorenew`.
- [ ] On 429 with Retry-After: backoff per `cf_api_initial_backoff_seconds * 2^retry`; max retries `cf_api_max_retries`; halt `CF_API_RATE_LIMIT_EXCEEDED` on exhaustion.
- [ ] On quota-exhausted: halt immediately `CF_PURCHASING_ACCOUNT_QUOTA_EXHAUSTED`.
- [ ] On billing failure (credit card declined): halt immediately `CF_PURCHASING_ACCOUNT_BILLING_FAILURE` with the CF error message verbatim.
- [ ] On any other error: halt with `CF_REGISTRAR_PURCHASE_FAILED: <cf-error-code>`.
- [ ] Record `purchase_at_actual` (clock at successful POST), `purchase_response`, all attempt history.

### Workstream F — Delegation

- [ ] `connectors/cf-zone-delegate/`: per-site, resolve assigned hosting account from ledger (sticky) or `prep/pick-hosting-account` mirror logic (if first-pass).
- [ ] Env-swap to assigned hosting account credentials.
- [ ] POST `/zones` with `name: <domain>` and `account: { id: <hosting-account-id> }`; capture `zone_id`, returned `name_servers` array.
- [ ] Env-swap back to purchasing account credentials.
- [ ] PUT `/accounts/<purchasing-account-id>/registrar/domains/<domain>` with `name_servers: [<hosting-account-zone-nameservers>]`.
- [ ] Halt with `CF_ZONE_CREATE_FAILED` or `CF_REGISTRAR_DELEGATION_FAILED` on respective errors.
- [ ] Record source nameservers (CF Registrar's default) and target nameservers (assigned-account zone's) in `delegation` block.

### Workstream G — Verify delegation (multi-resolver poll)

- [ ] `validation/verify-delegation/`: for each resolver in `dns_propagation_resolvers`, query `NS <domain>` (DNS NS record).
- [ ] Compare returned nameservers against delegated target nameservers from `delegation.target_nameservers`.
- [ ] Pass condition: ALL resolvers return target nameservers.
- [ ] Poll every `dns_propagation_poll_interval_seconds` until pass condition OR `dns_propagation_max_wait_seconds` exhausted.
- [ ] Record per-resolver per-attempt result in `delegation.propagation_check.attempts[]`.
- [ ] Halt with `DNS_PROPAGATION_TIMEOUT` on timeout; surface which resolvers did pass and which did not.

### Workstream H — Output artifacts + ledger

- [ ] Schema files: `data/purchase-log.schema.json`, `data/purchase-index.schema.json`, `data/slug-template-rules.json`.
- [ ] Per-site `08-domain/purchase_log.json` written; consumed by Leaf 11 (precondition check), Leaf 13 (status report), Leaf 16 (tear-down).
- [ ] Network-level `09-network/purchase-index.json` atomic-updated on every per-site state transition.
- [ ] Ledger advancement: append `domain`, `tld`, `cf_assigned_hosting_label` to per-site entry; advance `state` to `domain_ready`; append `phase_log[]` entry for `08-domain` with `status: ok`.
- [ ] On halt: do NOT advance ledger; record `phase_log[]` entry with `status: failed`, `halt_reason: <error-code>`.
- [ ] Atomic-write ledger using Bun's `fs.renameSync` pattern (Leaf 11's atomic-write rationale applies identically).

### Workstream I — Network-config + filesystem coordination (Leaf 1)

- [ ] Add to `pbn-network-config.schema.json`: `cf_purchasing_account_id` (string, required), `cf_purchasing_account_token_env` (string, required), `domain.tld_pool` (default `[".com",".net",".io",".co"]`), `domain.candidates_per_site_min` (default 5), `domain.candidates_per_site_max` (default 15), `domain.exact_match_count_target` (default 2), `domain.partial_match_count_target` (default 4), `domain.branded_count_target` (default 4), `domain.slug_regeneration_budget` (default 1), `domain.max_price_usd_per_domain` (default 25), `domain.dns_propagation_max_wait_seconds` (default 600), `domain.dns_propagation_poll_interval_seconds` (default 30), `domain.dns_propagation_resolvers` (default `["1.1.1.1","8.8.8.8","208.67.222.222"]`), `domain.purchase_jitter_share_with_deploy` (default true).
- [ ] Add ledger state `domain_ready` to the ledger state enum.
- [ ] Add `08-domain/` to per-site filesystem template (sibling to `07-build/` and Leaf 11's `09-deploy/`).
- [ ] File the coordination ask in Leaf 1's `addendum log`.

### Workstream J — Verification & integrity

- [ ] `validation/preflight/`: account-fingerprint check on purchasing account AND every assigned hosting account; env vars present; CF Registrar ToS accepted on purchasing account; purchasing account billing reachable; per-account zone capacity not exhausted (CF free tier: 50 zones per account).
- [ ] Halt with `MISSING_INPUT: <list>` listing every problem at once (operator sees full picture).
- [ ] `validation/post-purchase/`: assert `purchase_log.json` well-formed against schema; assert ledger advanced; assert `purchase-index.json` reflects this site; re-fetch domain via WHOIS or CF API to confirm registration is real (not just claimed in our log).
- [ ] Halt-on-failure renames the failed site's output to `08-domain.failed.<ISO-timestamp>/` so resume doesn't conflict.
- [ ] `_purchase_run_id` (random UUID per network-level invocation) written into purchase_log so multiple runs on the same site are distinguished.
- [ ] On dry-run: emit fully-shaped purchase_log with `dry_run: true`, all planned values populated, purchase + delegation + verification subprocess invocations skipped; ledger does NOT advance.

### Workstream K — Documentation

- [ ] `kit/quickref.md` covering: per-network invocation walkthrough; dry-run workflow with example; purchasing-account setup walkthrough (CF Registrar enrollment, API token with Registrar-Edit + Account-Read, billing prerequisite credit card on file); per-pool-entry hosting-account token scope (Zone-Edit + DNS-Edit, additive with Leaf 11's Pages-Edit); slug-generation semantics + regen escape; rate-limit recovery procedure; failure-trace lookup; refund-request procedure for purchased-but-undelegated domains; sticky-assignment on resume; expected wall-clock per network size (purchase fan-out + DNS propagation grace).
- [ ] Document the security boundary: purchaser reads CF API tokens from process env only — never logs them, never writes them to purchase_log, never includes them in error messages.
- [ ] Document the `--allow-premium` operator override — when it's appropriate, what it costs, how it's recorded.

## Acceptance Criteria

- A 10-site network produces 10×{5–15} candidate slugs with the configured exact/partial/branded mix-ratio targets met (exact ≥ 2, partial ≥ 4, branded ≥ 4 by default).
- Single AskUserQuestion call covers all sites; operator approves all 10 in one round.
- 10 purchases succeed on the purchasing account; `purchase_at_actual` timestamps spread across the configured jitter band.
- All 10 zones created on their assigned hosting accounts; zone IDs recorded in `delegation` block.
- All 10 domains' nameservers resolve via 1.1.1.1, 8.8.8.8, AND 208.67.222.222 to the assigned-hosting-account nameservers within `dns_propagation_max_wait_seconds`.
- Account-fingerprint mismatch (intentionally swapped purchasing token) halts at preflight with `CF_ACCOUNT_FINGERPRINT_MISMATCH` BEFORE any purchase.
- Account-fingerprint mismatch on a hosting account (intentionally swapped pool entry's token) halts at preflight before any zone creation.
- A premium-domain slug exceeding `max_price_usd_per_domain` halts with `PREMIUM_DOMAIN_PRICE_EXCEEDED` unless `--allow-premium`.
- An all-unavailable site triggers regeneration once; if still unavailable after regen budget, halts with `NO_AVAILABLE_SLUGS_FOR_SITE: <site_id>`.
- DNS propagation timeout fires `DNS_PROPAGATION_TIMEOUT` with per-resolver pass/fail breakdown after `dns_propagation_max_wait_seconds`.
- Dry-run emits fully-shaped `purchase_log.json` with `dry_run: true`, no purchase API calls, no delegation API calls, no ledger advancement to `domain_ready`.
- Rollback mode for a purchased-but-undelegated domain produces refund-request instructions (registration ID, refund-window deadline, CF support URL) and marks ledger entry `failed` without re-attempting.
- Sticky assignment: a `phases/per-site` re-run after partial failure picks the same hosting account assignment recorded in ledger.
- A purchase whose CF account hits 429 with `Retry-After: 30` retries after 30s; after exhausting `cf_api_max_retries`, halts with `CF_API_RATE_LIMIT_EXCEEDED`.
- A purchase whose CF account billing failed halts immediately with `CF_PURCHASING_ACCOUNT_BILLING_FAILURE`.
- Two networks running purchase concurrently against the same purchasing account do not corrupt the per-network purchase-index files (atomic-write verified per network).
- Leaf 11's preflight reads `08-domain/purchase_log.json` and asserts `delegation.propagation_check.all_resolved == true`; if missing/false, Leaf 11 halts `DOMAIN_NOT_DELEGATED`.

## Done Means

- New skill folder + `SKILL.md` (meta-skill-generated) + 11 subroutines (template-scaffolded, bodies enriched) + 3 schema/data files + kit committed.
- `pbn-network-config.schema.json` extended with the 14 new fields; `domain_ready` ledger state added; `08-domain/` added to canonical filesystem template; Leaf 1 brief flagged with the coordination ask.
- Operator quickref documents per-network invocation + dry-run + purchasing-account setup + token scopes + slug-gen semantics + regen escape + rate-limit recovery + sticky semantics + refund procedure + security boundary.
- All 17 acceptance bullets pass via fixture invocations against a CF Registrar test mode (or fully-mocked CF API in CI).
- Cross-leaf flags filed: Leaf 1 (network-config + filesystem additions); Leaf 11 (deployer reads purchase_log + asserts propagation); Leaf 13 (status report renders purchase-index + per-site domain + delegation status); Leaf 14 (operator-tooling design system upgrade for HTML approval — deferred future); Leaf 16 (tear-down reads purchase_log for registration ID + zone IDs); Leaf 17 (orchestrator owns purchase_at scheduling + invokes purchaser per network OR per site for resume).
- Implementation log records each direct edit with rationale "post-generation enrichment of template-scaffolded file."

## Addendum Log

- (none yet)
