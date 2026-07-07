# Seeded Issue

## User Intent Snapshot

- **Requested change:** Make the Ahrefs data capability a general, shared framework primitive so any skill whose methodology names Ahrefs signals can execute real pulls through a subroutine, instead of the client being trapped inside one skill.
- **Outcome sought:** When `AHREFS_API_KEY` is present, R0 intelligence phases (and any future consumer) pull real authority and keyword data; labeled estimates remain strictly the documented absent-source fallback.
- **Why this matters now:** A live Journey Strategy audit run (`r0-keywords` for the tamdoma self-audit) was about to ship analyst estimates while a valid Ahrefs credential sat in the operator's `.env`, because no executable path existed.
- **Constraints and exclusions:** The one-off local unblock for the tamdoma run (copying a generalized client into `_shared` inside the consumer repo and running a manual pull) is explicitly out of scope; this seed covers only the framework contract.
- **Decision trigger:** Operator confirmed direction during the seed grill pass on 2026-07-07, then added two refinements the same day: the shared `.ts` must be a *general* Ahrefs script consumed by skills through their own subroutines, and access must be gated by an operator question (Ahrefs preferred, LLM web search as the keyless mode) rather than a hard credential mandate.

## Observed Symptom

The `journey-strategy-audit` blueprint's R0 producer phases run in permanent "Ahrefs absent" degraded mode — every authority and demand figure is emitted as a labeled estimate — even when the operator has a working `AHREFS_API_KEY` in the process environment. The orchestrator driving the phase correctly told the executing agent it had "no keyword-volume tooling," because that was true: the skill exposes none.

## Expected Behavior

Per the framework's own intel-sources doctrine, when the Ahrefs source exists the R0 producers must use direct signal (organic keywords, referring domains, Domain Rating, traffic value; keyword volume/KD for the opportunity map) and reserve labeled estimates for genuine source absence. A phase whose methodology names Ahrefs commands should be able to execute them through a skill-owned subroutine with the standard secret-env credential boundary.

## Violated Intent

`r0-intel-method/keyword-opportunity.md` is written around "real demand data" — it specifies the four keyword surfaces (organic-competitors, keyword-gap, keyword-ideas/matching-terms, keyword-overview), the KD field-name asymmetry between site-explorer and keywords-explorer, and per-call cost discipline. `r0-intel-method/intel-sources.md` codifies the "Ahrefs non-substitution doctrine": degradation to estimates is allowed only when the source is absent, and must be labeled. Both intents are unfulfillable because no executable counterpart exists for the consuming skill; the documented fallback silently became the only mode.

## Why This Is Systemic

Two shared contracts fail, not one file:

1. **Methodology-to-capability parity.** Shared method libraries under `_shared/libraries/r0-intel-method/` declare data operations that the skill dispatching them (`test-audit-journey-strategy`) cannot execute: its `r0/extract-keywords` subroutine is prose-only, with no script, no credential boundary, and no data-pull leaf. Any future skill built on these shared methods inherits the same dead reference.
2. **Shared-capability placement.** The only Ahrefs v3 REST client (`ahrefs-rest.ts`, with bearer auth, redaction, retry, quota-cost capture) lives as a skill-local script inside `test-audit-backlink-portfolio`, so a second consumer cannot reach it without crossing a skill boundary. The framework already has the correct pattern for this — the `secret-env` shared library consumed by multiple credentialed skills — and the Ahrefs client ignores it.

## Broken Systemic Contract

A shared methodology library may only name data operations that its consuming skills can execute through a declared subroutine; and a credentialed external-API client consumed (or required) by more than one skill belongs in `_shared/libraries/`, not inside a single skill's `scripts/`.

## Scope Of The Problem

- All R0 authority-data touchpoints, not just keywords: the intake/harvest/recon/sweep/substrate producers that intel-sources.md steers (Domain Rating, referring domains, organic-keyword counts, traffic value) and the extract-keywords producer that keyword-opportunity.md steers (the four keyword surfaces).
- The existing runner's endpoint set is backlink-shaped (anchors, backlinks, referring-domains, competitor pull/discovery, SERP overview, cost projection, credentials doctor); none of the four keyword surfaces exist anywhere in the framework.
- `test-audit-backlink-portfolio` itself is in scope only as a migration consumer (it should end up importing the shared client); its behavior is not defective.

## Recommended Direction

Promote the Ahrefs client to a general shared library and give consuming skills thin executable leaves:

1. Move the Ahrefs REST core into `_shared/libraries/` as a **general** Ahrefs script: request machinery, bearer auth via the existing secret-env boundary (`resolveSecret("AHREFS_API_KEY", ".env")`), redaction, retry, and quota-cost capture, endpoint-agnostic. Backlink-specific query profiles and cost projection stay with the backlink skill, layered on top.
2. Extend the shared client with the R0 surfaces the methodologies name: keywords-explorer overview + matching-terms, site-explorer organic-keywords + organic-competitors (keyword gap computed from these), and the authority snapshot fields (Domain Rating, referring domains, organic-keyword count, traffic value).
3. `test-audit-journey-strategy` gains a data-pull subroutine (a real executable leaf with the standard credential boundary) that its R0 producers invoke; the producers consume its output files and fall back to labeled estimates only on `MISSING_ENV` or API halt, per the non-substitution doctrine.
4. Migrate `test-audit-backlink-portfolio` to import the shared core, keeping its skill-local cost/profile layer and its offline test lane (fetch-swap seam preserved).
5. Keep `.env.example` as the credential-name index; `AHREFS_API_KEY` is already the canonical name.
6. **Operator source gate, not a hard credential mandate.** The blueprint must remain runnable without an Ahrefs key. At the R0 entry (or first data-touchpoint), present an operator question gate choosing the demand/authority data source: **Ahrefs API (preferred, offered first when the credential resolves)** versus **LLM-native web search estimation**. The chosen source is recorded once for the run and stamps every downstream provenance label (`measured (ahrefs)` vs `estimate (web-search)`), so the non-substitution doctrine's two branches both become deliberate, operator-selected modes instead of a silent default. A resolvable key with the operator choosing web search is valid; a missing key silently pretending to be a data pull is not.

Endpoint-shape lessons from the consumer-repo prototype that the shared client should encode:

- Ahrefs v3 column names drift from the methodology's vocabulary (`organic-competitors` exposes `keywords_common`, not `common_keywords`); a 400 response body enumerates the available columns, so surfacing the full error body (as the existing client already does) is what makes select-list repair cheap — preserve that behavior in the shared core.
- `subscription-info/limits-and-usage` returns nested objects; a scalar-only row filter silently yields `{}`. The shared core needs one-level flattening (or a dedicated parser) so a credentials-doctor/budget check can report `units_limit_*` and `units_usage_*` before a run commits spend.
- `keywords-explorer/matching-terms` already returns `volume`, `difficulty`, `cpc`, `traffic_potential`, and `parent_topic` per row, so a separate `keyword-overview` pass over the shortlist is usually redundant — the cost-discipline guidance should say "overview only for fields matching-terms lacks".
- Observed live costs: ~33 units/row on matching-terms (990 units per 30-row pull) and a flat 50 units per site-explorer/domain-rating call; the doctor call is free. A budget preflight via limits-and-usage belongs in the data-pull leaf's procedure.
- Empty result sets for a pre-launch domain (organic keywords, organic competitors) are *measured zeros*, not gaps; the leaf's output contract must carry them as direct signal so downstream phases don't misfile them as absent-source estimates.

## Acceptance Criteria

- A skill other than `test-audit-backlink-portfolio` can execute an Ahrefs pull through a declared subroutine without importing from another skill's `scripts/`.
- `test-audit-journey-strategy` R0 producers emit direct Ahrefs signal when the credential resolves, and labeled estimates only on absent/halted source — observable in the produced audit parts' provenance labels.
- The four keyword surfaces named in `keyword-opportunity.md` and the authority fields named in `intel-sources.md` each map to a callable client method.
- The backlink skill's existing operations and offline tests pass unchanged against the shared core.
- The secret-env index verifier still passes; no secret value appears in any log or artifact.
- An operator without `AHREFS_API_KEY` can run the full `journey-strategy-audit` blueprint end to end: the source gate offers the web-search mode, and every affected figure carries the `estimate (web-search)` provenance label.
- An operator with the key sees Ahrefs offered as the preferred/default choice at the gate, and the run's provenance labels distinguish measured Ahrefs values (including measured zeros for pre-launch domains) from analyst inference layered on top.
- The data-pull leaf runs a limits-and-usage budget preflight and records projected versus actual unit spend in its log.

## Constraints And Exclusions

- No framework-owned secret store; env-name-only transport stays as documented in the secret-env operator setup.
- Preserve the Ahrefs cost discipline (tight limits, dedupe before overview, bounded rival count, one pass per locale) as method-level guidance; the shared client stays mechanism, not policy.
- Excluded: the tamdoma-website consumer repo's interim local copy and manual pull; GSC integration (same doctrine, separate source); any change to `test-verify` gates or blueprint phase lists.

## Sanitized Evidence Summary

- During a blueprint-governed R0 keyword phase, the orchestrator instructed the executing agent that no keyword-volume tooling existed, and the phase design would have shipped labeled estimates despite a resolvable `AHREFS_API_KEY` in the environment.
- The shared R0 method libraries specify Ahrefs commands, field-name asymmetries, and per-call costs in executable detail, while the consuming skill's subroutine catalog contains no executable data leaf.
- The framework's only Ahrefs client implements backlink endpoints inside one skill's `scripts/` directory and already consumes the shared secret-env boundary, demonstrating the intended shared pattern one directory level too low.
- A consumer-repo prototype of the recommended direction (generalized shared client + thin CLI runner, no backlink-skill changes) executed a full R0 pull set live on the first session: credentials doctor, authority snapshot, and two-locale matching-terms sweeps, at roughly 12k of 1M monthly units — confirming the gap is placement and endpoints, not credentials, transport, or API shape.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/test-audit-journey-strategy/SKILL.md
- .claude/skills/test-audit-journey-strategy/subroutines/r0/extract-keywords.md
- .claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md
- .claude/skills/_shared/libraries/r0-intel-method/intel-sources.md
- .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- .claude/skills/_shared/libraries/secret-env/index.ts
- .claude/docs/secret-env-operator-setup.md

## Doc/Code Tensions

- `keyword-opportunity.md` documents four Ahrefs keyword surfaces (organic-competitors, keyword-gap, keyword-ideas, keyword-overview) including their live field names (`keyword_difficulty` vs `difficulty`); no client method for any of them exists in the codebase.
- `intel-sources.md` frames labeled estimation as the *absent-source* branch of the Ahrefs non-substitution doctrine; for `test-audit-journey-strategy` it is structurally the only reachable branch, credential or not.
- `run-ahrefs.ts` is indexed in `reference-index.md` as exposing backlink-audit operations only, confirming the endpoint gap is by design of that skill, not an indexing omission.
