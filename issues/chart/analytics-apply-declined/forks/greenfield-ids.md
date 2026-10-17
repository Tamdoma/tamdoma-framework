# Greenfield IDs

## Question
How does a new client with no GTM container or GA4 property get the public ID the site build needs, and should GTM be the only container type?

### Carries
- [election home](election-home.md) Taken 1a, 2a
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 4a

## Findings
- 2026-10-17 operator, on election home Q2: "But what if we don't have the GTM yet or GA 4? In fact, maybe we should always do the GTM."
- The build halts with `MISSING_ANALYTICS_ID` when the configured type's public ID is missing (`dev-build-astro/subroutines/analytics/apply-config.md:136-142`). For `gtm` it reads only `gtm.container_public_id` (`:128-131`).
- No ID means `target_mode = greenfield` (`arch-create-analytics-config/subroutines/api/check-credentials.md:118-128`). Greenfield apply creates the GTM container and the GA4 property and stream after launch (`subroutines/api/resolve-target.md:155-173`). The stream needs the website URL (`:170-172`). The new IDs are recorded only in `outputs.json`, no step writes them back to the business file, and no rebuild follows apply (Explore 2026-10-17, `kit/templates/outputs.json.j2:7-11`, `subroutines/output/write-deliverables.md:141-161`, medium confidence on the rebuild). So greenfield cannot pass the build today.
- GTM is already the default; `ga4-direct` is chosen only on an explicit `container.type` override (`subroutines/decisions/container-type.md:33-40`).
- The ecommerce analytics apply precondition still requires both IDs and `analytics_apply.decision: declined` in the business file (`workspaces/website/blueprints/ecommerce-website.md:1443`), which election home 1a removes.
- 2026-10-17 fork notes: [merged](../slots/greenfield-merged.md) F1-F8, O1-O5, D1-D3 and rebuttals [B](../slots/greenfield-rebuttal-B.md) [C](../slots/greenfield-rebuttal-C.md). All slots settle on O5 with a published empty container; `ga4-direct` scope stays split (B keep, C block new selections).

## Taken
2026-10-17, operator: "1a | 2a |"

1. 1a (O5): for a client with no GTM or GA4, the operator creates both in the client's Google account at info-gathering: a web GTM container, published even while empty, and a GA4 property with a web stream for the intended production domain. The operator gives the public IDs (GTM container ID, GA4 measurement ID, GA4 property ID), and info-gathering saves them through its existing business writer before the build (election home 2a). Apply then only configures existing resources and decline only builds the import, so both branches start from the same state. Automatic resource creation is retired: resolve-target's greenfield branch (`api/resolve-target.md:155-173`), the parent-account inputs (`api/check-credentials.md:144-149`) and the coupled existing/greenfield split go away. No split resolution, no save-back of created IDs and no staging URL on the stream are needed. The fully-configured guard stays (`api/resolve-target.md:127-130`). Reason: a client with a GTM ID and no GA4 is stranded in `existing` mode (`api/check-credentials.md:125-137`), IDs created at apply land only in `outputs.json` with no allowed save path, and apply passes the workers.dev URL as the stream address (`local-business-website.md:1223`) (A,B,C after rebuttals). Accepted costs: an estimated 10-20 operator minutes per new client, slow client Google access blocks intake instead of apply, and GA4 property settings are chosen up front. The empty published container passing the build gate (`dev-build-astro/scripts/verify-script-execution.js:39-46`) is owed as a live proof. Foreclosed: 1b operator creates only GTM and apply creates GA4 (C's first view); O2 framework API creation before the build; O3 ship without analytics and rebuild; O4 placeholder ID.
2. 2a: `ga4-direct` stays as it is, an explicit override with GTM as the default (`decisions/container-type.md:33-40`). No code change. Reason: under 1a the direct mode has no greenfield gap left, and blocking it would add a refusal without removing code (A,B). Foreclosed: 2b block new `ga4-direct` selections (C).
