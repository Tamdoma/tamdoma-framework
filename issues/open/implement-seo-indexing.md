# Seeded Issue

## User Intent Snapshot

Add search-engine **URL indexing** to the framework as the terminal step of every
website-build blueprint. Introduce one general, reusable indexer skill
(`dev-index-urls`) backed by the Monkey Indexer API (`https://monkeyindexer.com/api/v1`),
and wire a final indexing phase into the three `website/` blueprints
(`local-business-website`, `ecommerce-website`, `national-brand-website`) so a freshly
published site has its live, canonical URLs submitted for indexing before the build
lifecycle ends.

The skill must work two ways:

- **Direct / manual:** accept URLs from any source (operator paste-in), via the
  whole-skill / delegated path.
- **Blueprint:** a dedicated pinned subroutine pulls the URLs from the live site's
  `sitemap.xml`.

## Observed Symptom

The website-build lifecycle terminates at deployment + analytics (with an optional SEO
audit/fix excursion tail). At no point are the published canonical URLs ever submitted to
a search-engine indexing service. No indexer capability exists anywhere in the framework:
no skill, no API connector, no blueprint phase. A site can go fully live and "complete"
without any indexing action ever being taken.

## Expected Behavior

After a website goes live on its canonical custom domain, the build lifecycle should
submit that site's published URLs for indexing as its terminal build phase:

- The blueprint phase reads the **live** site's `sitemap.xml`, takes the **absolute**
  URLs it contains, and submits them to the Monkey Indexer API.
- Submission is **submit + verify acceptance**: the skill records which URLs the API
  accepted vs. rejected and reports rejected/invalid URLs back; it does not long-poll for
  eventual index status.
- The phase is a **hard gate**: if indexing cannot be completed, the blueprint halts at a
  checkpoint until indexing succeeds or the operator explicitly waives it.
- The same skill, invoked directly outside any blueprint, accepts URLs from any source.

## Violated Intent

The framework's purpose for these blueprints is to take a website from intake all the way
to a *discoverable, live* result. A site that is published but never submitted for
indexing leaves the lifecycle's promise unfulfilled: the build "completes" while the
single action that makes the new URLs discoverable to search engines is silently absent.
Indexing is not an optional add-on to the website-build contract; it is the missing final
obligation of that contract.

## Why This Is Systemic

This is not a one-off omission in a single blueprint. The same gap is present identically
in all three `website/` blueprints, which share one lifecycle shape and one verified tail
(`deployment-go-live → seo-audit-offer → seo-audit-call → seo-fix-call`). The fix is a
shared, reusable capability (one skill) plus a shared lifecycle change (a new terminal
phase replicated across the three blueprints with their blocking Phase Contract rows). It
also touches the framework's cross-cutting **credential/env convention**, because the
skill introduces a new external API that must follow the env-name-only secret contract.

## Broken Systemic Contract

Two shared contracts are implicated:

1. **Website-build completion lifecycle.** The contract that a `website/` blueprint runs
   from intake to a live, discoverable site has no indexing obligation. Its terminal
   phases are deployment go-live and an optional SEO excursion; neither submits URLs for
   indexing. The contract is incomplete, not merely under-implemented.
2. **External-API credential convention.** The framework owns no secret store and stores
   env-var *names* only; credentialed leaves resolve values from `process.env` at dispatch
   (Bun auto-loads a local `.env`), and there is no committed framework-root
   `.env.example`. Any new external-API skill must bind to this convention, not introduce
   a parallel committed-example pattern.

## Scope Of The Problem

In scope:

- A new general indexer skill (`dev-index-urls`) in the `development` workspace, with a
  reference doc capturing the Monkey Indexer API v1 contract, a blueprint-only
  sitemap-sourced subroutine, and a direct/manual any-source path.
- Env-name-only credential binding for `MONKEY_INDEXER_API_KEY`.
- A terminal indexing phase wired into the three `website/` blueprints
  (`local-business-website`, `ecommerce-website`, `national-brand-website`), placed
  immediately after `deployment-go-live` and before `seo-audit-offer`, including each
  blueprint's blocking Phase Contract row, Phase Index, Skill Assignments, Handoffs, and
  User Checkpoints surfaces.

Out of scope: landing-page, satellite-network (PBN), and SEO-audit blueprints; long-poll
indexing-status tracking; any committed `.env.example` or new secret-bearing framework
file.

## Recommended Direction

Author as a **complex series** (operator-selected): create the reusable skill first, then
wire it into the three blueprints in parallel behind a dependency barrier, then one
sequential integration verification pass.

**Skill shape (`dev-index-urls`).**

- Reference doc (built from `https://monkeyindexer.com/api/v1`) capturing: auth
  (`X-API-Key: mi_...` or `Authorization: Bearer mi_...`; query param discouraged),
  `POST /submit` (single `{"url"}` or batch `{"urls":[...]}`, max 50 per call, 1 credit
  each; response carries `submitted`, `rejected`, `invalid_urls`, `tracking_ids`,
  `credits_remaining`), `GET /submissions` (status filter incl. `indexed`/`not_indexed`),
  `GET /me` (credit balance + rate-limit snapshot), the `{success,message,data}` envelope,
  rate limits (60/min, 1k/hr, 10k/day; 429 + `Retry-After`), and error codes (401 key,
  402 no credits, 422 invalid, 429 rate, 503 `indexing_paused` transient).
- A blueprint-pinned subroutine (e.g. `phases/index-from-sitemap`) that fetches the live
  `sitemap.xml`, asserts entries are **absolute** URLs, HALTs on a missing/unreachable
  sitemap or any relative entry, batches in chunks of ≤50, submits, and reports
  accepted/rejected per the response.
- A delegated whole-skill / default path for direct any-source URL input (paste-in).
- Credential handling: store the env-var **name** `MONKEY_INDEXER_API_KEY` only; resolve
  from `process.env` at dispatch; redact in logs; never commit the value or a
  `.env.example`.
- Error handling per global rules: retry-with-warnings then raise with full context
  (params, status, body) for 429/503; surface 401/402/422 explicitly; no silent fallback.

**Blueprint wiring (all three).** Insert one phase (e.g. `url-indexing`,
`skill: dev-index-urls`, `subroutines: [phases/index-from-sitemap]`, `checkpoint: true`)
between `deployment-go-live` and `seo-audit-offer`. Re-point the existing
go-live → seo-offer handoff through the new phase, add a blocking handoff-schema Phase
Contract row (per-blueprint `PCC-…` id) wired to `validate-handoff-schema.ts`, and update
the Phase Index, Skill Assignments, Handoffs, and User Checkpoints surfaces. The hard gate
is realized by the checkpoint plus the blocking contract.

Note the Astro dependency: absolute sitemap URLs require `@astrojs/sitemap` with `site`
set; the subroutine's absolute-URL guard is what catches a misconfigured/relative sitemap.

### Issue Series Breakdown

```yaml
series_slug: url-indexing-phase
phases:
  - phase_folder: 01-indexer-skill
    parallelization_claim:
      files_disjoint: single leaf; creates a new skill folder touched by no other leaf
      runtime_independent: single leaf; no peer leaf in this phase
      acceptance_independent: skill is verifiable in isolation via skill-shape scan and Direct Mode
    is_integration_phase: false
    leaves:
      - leaf_slug: index-urls-skill
        leaf_file: 01s-index-urls-skill.md
        summary: Create the general dev-index-urls skill backed by the Monkey Indexer API v1, usable directly and from blueprints
        scope: New skill folder only (SKILL.md, API reference doc, phases/index-from-sitemap subroutine, whole-skill any-source path); env-name-only credential binding for MONKEY_INDEXER_API_KEY
        observed_symptom: No indexer capability exists in the framework; no skill can submit URLs for search-engine indexing
        expected_behavior: A dev-index-urls skill submits URLs to Monkey Indexer with submit+verify acceptance, accepts any-source URLs directly, and exposes a sitemap-sourced blueprint subroutine
        recommended_direction: Build the skill per the API contract; reference doc from the v1 docs; env-name-only secret binding; retry-then-raise error handling; no committed .env.example
        acceptance_criteria: Skill passes skill-shape scan; Direct Mode accepts pasted URLs; phases/index-from-sitemap enforces absolute-URL and live-sitemap guards; submit+verify parses submitted/rejected/invalid_urls; credential is name-only and redacted
        constraints_and_exclusions: No blueprint edits in this phase; no committed .env.example; no long-poll status tracking; no secret value in any framework file
  - phase_folder: 02-blueprint-wiring
    parallelization_claim:
      files_disjoint: each leaf edits exactly one distinct blueprint markdown file with its own per-blueprint PCC id namespace
      runtime_independent: each blueprint wiring is self-contained and references the already-built skill without editing it
      acceptance_independent: each blueprint's new phase and Phase Contract row validate on their own
    dependency_barrier: dev-index-urls skill and its phases/index-from-sitemap subroutine exist and pass the skill-shape scan
    is_integration_phase: false
    leaves:
      - leaf_slug: local-business-wiring
        leaf_file: 02p-local-business-wiring.md
        summary: Add the terminal url-indexing phase to the local-business-website blueprint after go-live
        scope: local-business-website.md only — phase list, Phase Index, Skill Assignments, Handoffs, User Checkpoints, and a new blocking PCC handoff row
        observed_symptom: local-business-website ends at go-live/SEO tail with no URL indexing step
        expected_behavior: A url-indexing phase runs after deployment-go-live and before seo-audit-offer, hard-gated, sourcing URLs from the live sitemap
        recommended_direction: Insert the phase, re-point the go-live→seo-offer handoff through it, add the PCC-LBW blocking row, update all index/assignment/handoff/checkpoint surfaces
        acceptance_criteria: New phase present and ordered correctly; handoff-schema contract validates; framework verify is green for this blueprint
        constraints_and_exclusions: Edit only this blueprint file; do not modify the shared validator beyond adding a data row; no other blueprint touched
      - leaf_slug: ecommerce-wiring
        leaf_file: 03p-ecommerce-wiring.md
        summary: Add the terminal url-indexing phase to the ecommerce-website blueprint after go-live
        scope: ecommerce-website.md only — phase list, Phase Index, Skill Assignments, Handoffs, User Checkpoints, and a new blocking PCC handoff row
        observed_symptom: ecommerce-website ends at go-live/SEO tail with no URL indexing step
        expected_behavior: A url-indexing phase runs after deployment-go-live and before seo-audit-offer, hard-gated, sourcing URLs from the live sitemap
        recommended_direction: Insert the phase, re-point the go-live→seo-offer handoff through it, add the PCC-ECW blocking row, update all index/assignment/handoff/checkpoint surfaces
        acceptance_criteria: New phase present and ordered correctly; handoff-schema contract validates; framework verify is green for this blueprint
        constraints_and_exclusions: Edit only this blueprint file; do not modify the shared validator beyond adding a data row; no other blueprint touched
      - leaf_slug: national-brand-wiring
        leaf_file: 04p-national-brand-wiring.md
        summary: Add the terminal url-indexing phase to the national-brand-website blueprint after go-live
        scope: national-brand-website.md only — phase list, Phase Index, Skill Assignments, Handoffs, User Checkpoints, and a new blocking PCC handoff row
        observed_symptom: national-brand-website ends at go-live/SEO tail with no URL indexing step
        expected_behavior: A url-indexing phase runs after deployment-go-live and before seo-audit-offer, hard-gated, sourcing URLs from the live sitemap
        recommended_direction: Insert the phase, re-point the go-live→seo-offer handoff through it, add the PCC-NBW blocking row, update all index/assignment/handoff/checkpoint surfaces
        acceptance_criteria: New phase present and ordered correctly; handoff-schema contract validates; framework verify is green for this blueprint
        constraints_and_exclusions: Edit only this blueprint file; do not modify the shared validator beyond adding a data row; no other blueprint touched
  - phase_folder: 03-integration-verify
    is_integration_phase: true
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    leaves:
      - leaf_slug: framework-verify
        leaf_file: 05s-framework-verify.md
        summary: Run the framework-wide verification once across the new skill and all three wired blueprints
        scope: Verification only — run hooks verify, skill-shape scan, and blueprint Phase Contract validation across the whole change set
        observed_symptom: Per-leaf acceptance proves each unit but no single pass proves the global verify is green with all three blueprints wired to the new skill
        expected_behavior: framework verify, skill-shape scan, and handoff-schema validation pass with the skill and all three indexing phases present
        recommended_direction: Run bun hooks verify and the skill-shape scan; confirm all three new PCC rows validate; fix only integration-surfaced defects
        acceptance_criteria: hooks verify green; skill-shape scan green; all three blueprint Phase Contracts validate
        constraints_and_exclusions: No new behavior introduced; only integration-surfaced fixes; no scope beyond the prior phases' deliverables
```

## Acceptance Criteria

- `dev-index-urls` skill exists in the `development` workspace, passes the skill-shape
  scan (catalog presence, plural `subroutines` field, leaf-static checks), and is usable
  in Direct Mode with operator-pasted URLs.
- The skill carries a reference doc faithfully capturing the Monkey Indexer API v1
  contract (auth, `/submit` single+batch≤50, `/submissions`, `/me`, envelope, rate limits,
  error codes, credit model).
- Credential is bound by name only (`MONKEY_INDEXER_API_KEY`), resolved from `process.env`
  at dispatch and redacted in logs; no committed `.env.example`; no secret value stored in
  any framework file.
- The blueprint subroutine sources **absolute** URLs from the **live** `sitemap.xml` and
  HALTs on a missing/unreachable sitemap or any relative URL.
- Submission is submit + verify acceptance: the skill batches in chunks of ≤50, parses
  `submitted`/`rejected`/`invalid_urls`, and reports rejected/invalid URLs; 429/503 are
  retried-then-raised, and 401/402/422 are surfaced with full context.
- All three `website/` blueprints gain a terminal `url-indexing` phase immediately after
  `deployment-go-live` and before `seo-audit-offer`, hard-gated via a checkpoint plus a
  blocking handoff-schema Phase Contract row, with Phase Index, Skill Assignments,
  Handoffs, and User Checkpoints updated.
- Framework verification (`hooks:verify`, skill-shape scan, handoff-schema validation) is
  green with the skill and all three indexing phases present.

## Constraints And Exclusions

- Only the three `website/` blueprints are in scope; landing-page, satellite-network
  (PBN), and SEO-audit blueprints are excluded.
- Submit + verify acceptance only; no long-poll indexing-status tracking in the blueprint
  phase (`GET /submissions` polling is reference-documented, not wired into the lifecycle).
- Follow the env-name-only credential convention; do not introduce a committed
  `.env.example` or any new secret-bearing framework file.
- No fallback or silent error handling; retry-then-raise per the global error rules.
- Do not modify the shared `validate-handoff-schema.ts` beyond the data rows the new Phase
  Contracts require.

## Sanitized Evidence Summary

The website-build completion lifecycle reaches a live, deployed site and then ends —
through deployment go-live and an optional SEO excursion tail — without ever submitting
the published canonical URLs for search-engine indexing. The capability does not exist in
the framework at all, and the same omission is replicated identically across the three
website blueprints that share one lifecycle shape. Separately, the framework's
external-API credential convention stores env-var names only and has no committed example
file, so any new indexer skill must bind to that convention rather than introduce a
parallel `.env.example` pattern.

## Grounding Anchors

- issues/config.yaml
- .claude/docs/reference-index.md
- .claude/workflow/skill-shape-contract.md
- .claude/workflow/orchestrator.md
- .claude/docs/secret-env-operator-setup.md
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workspaces/website/blueprints/ecommerce-website.md
- .claude/workspaces/website/blueprints/national-brand-website.md

## Doc/Code Tensions

- **Assumed `.env.example` vs. live convention.** The original request assumed a committed
  `.env.example` with empty vars "like we have now for other services." The live codebase
  has no repo-root `.env.example`; `secret-env-operator-setup.md` states the framework owns
  no secret store and stores env-var names only, and the only `*env.example*` artifact
  (`dev-build-astro/kit/pattern-env.example`) is a template stamped into *generated client
  sites*, not a framework-service credentials file. Resolved term:
  **env-name-only credential binding (`MONKEY_INDEXER_API_KEY`)**, resolved with the
  operator.
- **"Final phase" vs. blueprint tail.** The literal final phases of each website blueprint
  are the optional SEO excursion (`seo-audit-offer → seo-audit-call → seo-fix-call`).
  Resolved term: **terminal build phase placed immediately after `deployment-go-live` and
  before the SEO excursion tail**, resolved with the operator.
