# Merged notes: convert fork (A, B)

Main at ab3d72c20. A notes written independently from B's return; attribution per line.

## Q1 convert contract

Options:
- O1 kit is the contract, fix the general defect and make blocking honest (A). Per-route JSON-LD: write-profile carries each static route's JSON-LD blocks into a generated route map the EmDash layout emits for the current route; delete `findJsonLdGraph` first-file pick (`write-profile.ts:217-232`) and the single `SITE_GRAPH` paste. Fit check: `REPLACED_FILE_EXTRA` (`convert-fit.ts:861-898`) stops advising "delete the import"; an `astro:transitions` import names the existing router-removal route; the replaced-file `src/data` exemption covers only JSON data, so code moved under `src/data` cannot hide a loss. Hero variants, ClientRouter preservation and project section props stay out of the kit. Cost: the client site still needs its router migrated and its heroes/sections fitted to kit roles; CMS edits do not refresh a route's captured graph (same as today's static `SITE_GRAPH`); a CMS-created route has no graph.
- O2 preserve the project's layout, routes and components and wire EmDash data into them through project-owned typed loaders (B). Deletes kit replacement for existing projects and first-graph extraction. Cost: site-specific data wiring per conversion, a new integration step, synthetic pre-kit fixture plus browser parity proof.
- O3 extend the kit to reproduce each project behavior (rejected A,B): page-schema hooks, router, hero variants, prop plumbing; each future behavior is another extension.
- O4 waive findings or move builders under exempt paths (rejected A,B).

Evidence:
- (A,B) `write-profile.ts:217-232,364-369`: first parseable JSON-LD across dist/dist-static/src becomes the one graph for every route.
- (A) `dev-build-astro/libraries/schema-graph-rendering.md` section Selection: kit-native static builds render a per-route `@graph` from `schema_facts` (`_shared/scripts/inject-schema-facts.ts` per-route token maps). So the collapse breaks kit-native conversions too, not only pre-kit sites.
- (A) `dev-build-emdash/scripts/lib/compare.ts:405` crawl-compare already fails a route whose JSON-LD blocks differ; headings, section text, scripts, links are compared too (`compare.ts:367-460`). Losses are refused before export, not silent; the report's "silently" is not established (B S8 agrees conversion was never run).
- (A) `dev-build-astro/libraries/view-transitions-guide.md` section Purpose: "Client routing (`<ClientRouter />`) is out of scope for generated sites". `dev-build-astro/subroutines/phases/version-migration.md` Step 2-3: existing deterministic router removal turns the `astro:page-load` bridge into DOMContentLoaded/pageshow/pagehide and captures one analytics observation per navigation as baseline.
- (A,B) `adapters.ts` `heroFromEntry` fixed `HERO_FIELDS` duplicates kit `block-map.json` hero `pageFields`; project rows cannot extend kit roles (`block-mapping.ts`). `Sections.astro` forwards `blockToSectionProps` generically (B), so section-prop loss is a project map gap, not renderer forwarding.
- (B) `route-families.ts:134` kept-route adaptation rewrites the whole BaseLayout opening tag; not a general preservation path.
- (B) Astro docs view-transitions `astro:page-load`, checked 2026-10-27: the event comes from the router.
- (A) closed review `issues/closed/emdash-cms/emdash-build/emdash-conversion/review-B.md` N4: common-script extraction can also copy `ld+json`, so JSON-LD could be emitted twice; the route map must be the only JSON-LD path.

Pitfalls:
- graph duplicated by common-script extraction: route map is the single JSON-LD path; crawl-compare json-ld equality proves it (A).
- CMS edits leave per-page schema stale (B R4): under O1 a stated cost, same class as today's static graph (A); under O2 removed by deriving from page data (B).
- presentation survives but CMS edits do not (B R1), analytics on navigation (B R2): O2 needs browser proof; O1 relies on version-migration's existing per-navigation analytics baseline (A).

Points where slots differ: A O1 vs B O2. B Q6 asks whether completion is conversion parity or improved refusal; A answers with the Destination's own "or the fit check blocks naming the loss" plus the general graph fix.

## Q2 zone discovery

- Pick (A,B): page through `GET /zones?account.id=..&page=N&per_page=50` until `result_info.total_pages`; a missing `result_info` or a later-page failure fails discovery with operation/status/body, never a partial pass. Reject per_page only, stop-at-target, partial results (A,B).
- Evidence: `cf-setup.ts:35-46` single request (A,B); B measured 20 of 172 mocked zones returned. A real read-only call 2026-10-27T21:17Z with TAMDOMA_CF_ACCOUNT_ID / TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN (probe `slots/zones-paging-probe.ts`): default page 20 of `total_count` 22, `total_pages` 2; per_page=5 pages 1-2 return 5 each with `total_pages` 5; per_page=50 returns all 22 (A). Cloudflare List Zones reference, checked 2026-10-27 (B).
- Pitfall: tests only a short first page; require a target on the last page and a later-page failure (B R6). "every zone" means every zone visible to the token (B R7).

## Q3 GitHub App probe

- A pick: delete the `user/installations` and `user/installations/{id}/repositories` probes and `githubAppItems`; the authority is deploy's Cloudflare repo-connection call (`dev-cf-workers-deploy/scripts/libraries/cf-rest.ts:216-232`, halt `BUILDS_CONNECTION_FAILED` with Cloudflare's body). Reason: A's real call `gh api user/installations` 2026-10-27 with the operator's gh CLI OAuth token (gh 2.103.0, scopes repo, workflow, read:org) returns HTTP 403 "You must authenticate with an access token authorized to a GitHub App in order to list installations"; the probe can never pass for the identity setup uses. Cost: a missing app install surfaces at deploy repo connection, not at doctor.
- B pick: route both failures through `githubFailureItem` (`operator_secret`, `action_required`, command and provider text kept).
- Evidence: `setup-core.ts:361-369,394-405` success-shaped failure branches (A,B). Closed chart `issues/closed/cf-workers-setup-friction/chart/forks/readiness-semantics.md` Taken: "App installation probe reports but does not block", made because the same 403 appeared for a normal user token (A).
- Points where slots differ: under B's pick every doctor run with a gh OAuth token turns `needs_operator` with an ask ("Authenticate GitHub CLI and rerun") the operator cannot satisfy, and it reverses the closed decision (A). Under A's pick the doctor stops claiming anything about the app (B: hides nothing, since nothing is claimed).

## Q4 repo-root handoff paths

- Pick (A,B): resolve every declared filesystem path field once at the setup boundary with `_shared/libraries/repo-paths` `resolveRepoPathField` (handoff argument, registry, log, readiness, env template, guidance, prep/bring-up/deploy handoff paths, project config), bind the guarded runner script path to the repo root; leave `readJsonFile` and URL/hostname/`output_dir`/`repo_subdirectory` fields alone. Reject path.resolve, stripping slashes, scratch copies (A,B).
- Evidence: `setup-core.ts:84-85,574-578,590,631,672,691` raw paths (A,B); B measured the resolver maps `/.spec/...` and `.spec/...` to the same repo file and keeps `/tmp/...`.
- Pitfall: run from a repo subdirectory; nested handoffs; test spec-root binding (B R10-R12).

## Q5 split

- A: two parallel leaves, `convert-fit-parity` (Q1) and `setup-doctor-truth` (Q2-Q4: one file family, three small fixes, one review, no merge conflicts between sibling leaves in `setup-core.ts`). No blocked-by.
- B: four parallel leaves (Q1, Q2, Q3, Q4), no blocked-by; rejects combining for review clarity.
- Agree (A,B): no implementation dependency; no live account in done-criteria.
