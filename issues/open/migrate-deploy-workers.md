# Seeded Issue

## User Intent Snapshot

The operator wants the framework's Cloudflare deployment primitives to track Cloudflare's supported-forward platform. The `automate-pages-deploy` issue (in planning) builds the website/landing-page deployment lane on Workers static assets + Workers Builds; the operator explicitly deferred the existing satellite-network (PBN) and pitch deployment lanes to this separate issue so the new lane stays shippable.

## Observed Symptom

The satellite and pitch deployment lanes — and the satellite teardown path — are built entirely on Cloudflare Pages: direct-upload deploys through `wrangler pages deploy`, custom-domain attachment through the Pages projects domains REST surface, `pages.dev` liveness hosts, and a teardown stage whose end-state is "archive the CF Pages project." Cloudflare has moved new platform development to Workers: new features land Workers-first, Workers now serves static assets natively (free, unlimited asset requests), and `wrangler pages` commands nudge migration. Once the website lane ships on Workers, the framework's deployment layer is permanently split across two platforms, with the higher-volume satellite fleet sitting on the maintenance-direction one.

## Expected Behavior

Satellite and pitch deploys run on Workers static assets: `wrangler deploy` of the built output with a generated per-site Workers configuration, custom domains attached through the Workers custom-domains API (which creates the DNS record in the same-account zone automatically), liveness verified on the Workers-served hosts, and teardown driving a defined Workers end-state. The host-agnostic majority of the existing deploy core — account pool selection, env/secret resolution, redaction, liveness retries, atomic evidence writes, halt codes, ledger transitions — survives unchanged.

## Violated Intent

Framework deploy primitives should ride Cloudflare's supported-forward platform so the satellite fleet's full lifecycle (deploy, audit, drip cadence, status reporting, teardown) does not keep accumulating operational weight on a product line Cloudflare has placed in maintenance direction, and so the framework does not maintain two parallel platform-specific connector stacks indefinitely.

## Why This Is Systemic

The Pages assumption is not one file's behavior. It is embedded in a shared deployment-primitive contract spanning the deploy skill's connectors (project create, upload, domain attach), the teardown skill's stage-2 semantics and its archive handoff contract, the network ledger and network-config schemas (Pages project fields), the deploy evidence schemas, the contract fixtures, and the real-Cloudflare smoke suite. Multiple skills consume the same platform contract; changing platforms is a contract migration, not a patch.

## Broken Systemic Contract

The deployment-primitive layer hardcodes "Cloudflare Pages project" as the unit of hosting throughout the satellite/pitch lanes: project naming, upload commands, domain-attach endpoints, liveness host shapes, ledger fields, and the teardown end-state all assume it. Workers has no equivalent of the Pages "archive project" operation at all, so the teardown contract cannot even be renamed across — its end-state must be redefined. Platform identity leaks through every layer instead of being confined to the connector boundary.

## Scope Of The Problem

- The satellite (`deploy_mode: satellite`) and pitch (`deploy_mode: pitch`) deployment lanes and their connector subroutines.
- Teardown stage 2's Pages-project archive semantics and its handoff contract.
- The network ledger, network config, deploy log, deploy index, and teardown report schemas that carry Pages fields.
- Contract fixtures and the real-Cloudflare smoke suite for the deploy and teardown skills.
- The live fleet itself: existing satellite sites are deployed and serving on Pages, so the migration has an operational policy dimension, not just a code dimension.

Out of scope: the website/landing-page deployment lane (owned by `automate-pages-deploy`), domain registration, and any git-integration machinery — the satellite lane is direct-upload by design, so Workers Builds and its user-scoped-token constraint are irrelevant here.

## Recommended Direction

1. Reuse the Workers primitives produced by `automate-pages-deploy` (Workers deploy connector, Workers custom-domain attach, Workers liveness) as the foundation; this issue is mostly adaptation plus the satellite-specific decisions.
2. Rework the platform-specific connectors: per-site generated Workers configuration, `wrangler deploy` upload, Workers custom-domains attach, Workers-host liveness.
3. Redefine the teardown end-state for Workers explicitly (for example: delete the Worker after snapshot, or disable serving) — a behavioral decision to settle in planning, not a rename.
4. Version the affected schemas (ledger, network config, deploy evidence, teardown report) so Pages-era and Workers-era site records coexist legibly.
5. Resolve the live-fleet policy fork during planning — this is the genuinely hard part and must be preserved as an explicit decision:
   - **Natural attrition (suggested default):** new satellite sites deploy on Workers; existing live sites stay on Pages until their normal teardown. Both connector paths coexist; teardown must handle both platforms for the fleet's remaining lifetime.
   - **Forced migration:** re-deploy and re-attach domains across the entire live network. Technically routine per site, but it changes the hosting fingerprint of every site simultaneously — a correlated infrastructure event of exactly the kind the satellite tooling otherwise avoids; treat as an SEO risk decision, not a convenience decision.
6. Keep the host-agnostic deploy core (account selection, secrets, redaction, liveness retry engine, atomic evidence writes, halt codes, ledger transitions) intact; the migration should be confined to connectors, schemas, fixtures, and the teardown end-state.

## Acceptance Criteria

- A satellite site and a pitch artifact can deploy end-to-end on Workers static assets with custom domain attached and liveness verified, writing the same evidence and ledger guarantees the Pages lane provides today.
- Teardown executes a defined, tested Workers end-state; stage-2 semantics are documented and fixture-covered.
- Affected schemas are versioned and both platform generations of site records validate.
- Contract fixtures and the smoke suite pass against the Workers lane; existing Pages-era fixtures remain green for as long as the chosen fleet policy keeps Pages sites alive.
- The live-fleet policy is an explicit recorded decision with its rollout consequences stated.

## Constraints And Exclusions

- Depends on the Workers deploy primitives delivered by `automate-pages-deploy`; planning may start earlier, but implementation has a hard dependency barrier on that issue's connectors.
- No git integration or Workers Builds in the satellite/pitch lanes (direct upload stays the model).
- No changes to the domain purchase lane beyond field compatibility.
- No forced migration work before the fleet policy decision is made by the operator.
- The website/landing deployment lane is excluded (separate issue).

## Sanitized Evidence Summary

- The deploy skill's satellite and pitch modes upload built output directly to Cloudflare Pages and attach custom domains through the Pages domains REST surface; liveness checks target Pages-issued hosts.
- The teardown skill's second stage archives Cloudflare Pages projects through a dedicated handoff contract and ledger field; Workers offers no archive operation, so the end-state contract has no direct translation.
- Roughly 60–70% of the deploy core is host-agnostic (account pool selection, env/secret resolution, redaction, liveness retries, atomic evidence writes, halt codes, ledger transitions) and survives a platform swap; the platform-coupled remainder spans connectors, four-plus schema surfaces, fixtures, and a real-Cloudflare smoke suite.
- Cloudflare's current documentation steers new development to Workers static assets, serves static asset requests free without request-quota impact, and includes 3,000 free build minutes monthly per account (irrelevant to this direct-upload lane but relevant to the platform direction).

## Grounding Anchors

- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`
- `.claude/docs/reference-index.md`
- `issues/config.yaml`

## Doc/Code Tensions

- `dev-cf-pages-deploy` SKILL.md states its purpose as deploying "without browser OAuth or GitHub integration" on Pages; the platform contract this seed targets is beneath that statement — the skill's stated invariants are Pages-shaped and will need rewriting or supersession, not just new modes.
- Teardown documentation and schema describe an "archive CF Pages project" end-state that has no Workers equivalent; the doc-level contract must be redefined, which is recorded here as expected planning work rather than an accidental divergence.
