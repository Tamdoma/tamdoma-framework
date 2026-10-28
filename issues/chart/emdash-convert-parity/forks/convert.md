# Convert preservation contract and setup defects

## Question

Q1 (#443 convert). When `dev-build-emdash` converts a pre-kit live site whose layout and routes carry behavior the kit replacement cannot represent (per-page JSON-LD, ClientRouter with navigation analytics, two hero designs, section props), what is the contract: keep the project's own layout and routes and wire CMS data into them, extend the kit surface to carry each behavior, or keep wholesale replacement and have the fit check block naming each loss?

Q2 (#443 setup zones). How does the `dev-cf-workers-setup` doctor's `zone_discovery` see every zone in an account with more zones than one page returns?

Q3 (#443 setup probe). How does `github_app_installation` report a probe that returned a non-2xx status such as HTTP 403?

Q4 (#443 setup paths). How do the `dev-cf-workers-setup` runners read handoff paths written as `/.spec/...` (repo-root paths), so they run on the real repo instead of scratch copies?

### Carries

- Shared opening map: issues/chart/satellite-design-lane/slots/map-merged.md (row emdash-convert-parity) and B's I15, I15a-c, S8, D6 in map-B.md.
- No cross-chart implementation dependency (A,B at the map).
- Operator values (INTAKE.md, 2026-10-27T19:03Z): lean toward removing code and bloated subsystems, faster, cheaper, better quality.
- No operator corrections and no locks on this chart yet.

## Findings

Blind notes: A in [convert-merged.md](../slots/convert-merged.md) (A lines), B in [convert-B.md](../slots/convert-B.md); rebuttal [convert-rebuttal-B.md](../slots/convert-rebuttal-B.md); final check [convert-final-check-B.md](../slots/convert-final-check-B.md). Main ab3d72c20.

Q1
- better-than-training (A,B): `write-profile.ts` `findJsonLdGraph` returns the first parseable JSON-LD across dist/dist-static/src and pastes it as the one `SITE_GRAPH` for every route.
- better-than-training (A): `dev-build-astro/libraries/schema-graph-rendering.md` section Selection: kit-native static builds render a per-route `@graph` (`_shared/scripts/inject-schema-facts.ts`). The collapse breaks kit-native conversions too. Changed the question from a pre-kit-only gap to a general defect.
- better-than-training (A): `dev-build-emdash/scripts/lib/compare.ts` `comparePages` rejects JSON-LD, heading, section text, script and link differences per route after convert, before export. (B F3) It cannot prove navigation analytics execution.
- better-than-training (A): `view-transitions-guide.md` Purpose excludes client routing from generated sites; `version-migration.md` Steps 2-3 removes ClientRouter and the `astro:page-load` bridge deterministically with a per-navigation analytics baseline. (B F1) Removing a live site's router is still a behavior change.
- better-than-training (A,B): `heroFromEntry` fixed `HERO_FIELDS` mirrors kit `block-map.json` hero `pageFields`; project rows cannot extend kit roles. (B F2) Kit home/entry routes pass only hero and blocks, so route-derived values do not reach blocks; section-prop loss is not established as only a project-map gap.
- better-than-training (A): closed review `issues/closed/emdash-cms/emdash-build/emdash-conversion/review-B.md` N4: common-script extraction can also copy `ld+json`.
- measured (B final check F1): `export.ts` `computeWrittenPaths` lists files explicitly and returned `[]` for a disposable `src/emdash/route-jsonld.json`; `launch-core.ts` `runLaunch` commits only receipt `written_paths`. A separate map file would not deploy; inline in the layout it does.

Q2
- better-than-training (A,B): `cf-setup.ts` `listZones` makes one request; `cf-transport` `CfEnvelope` has no `result_info`; `parseEnvelope` only casts.
- Proof record P1 (A): `bun --env-file=<framework>/.env issues/chart/emdash-convert-parity/slots/zones-paging-probe.ts`, identity TAMDOMA_CF_ACCOUNT_ID and TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN (Tamdoma Cloudflare account), Cloudflare API v4 `GET /zones?account.id=`, 2026-10-27T21:17Z. Result: no per_page returns 20 of total_count 22, total_pages 2; per_page=5 page 1 and 2 return 5 each, total_pages 5; per_page=50 returns 22, total_pages 1. Cleanup: none, read-only. Limits: one 22-zone account; does not show a later-page failure or a missing `result_info`.
- measured (B): real `listZones` against a mocked 172-zone fetch returns 20 after one request.
- (B final check F2) `total_pages` is optional in the public schema; `requestCf` drops status and body after HTTP success.

Q3
- Proof record P2 (A): `gh api user/installations`, identity the operator's gh CLI OAuth login (scopes repo, workflow, read:org, gist, delete_repo), gh 2.103.0, 2026-10-27T21:16Z. Result: HTTP 403 "You must authenticate with an access token authorized to a GitHub App in order to list installations". Cleanup: none, read-only. Limits: one account; a GitHub App user token was not tried.
- better-than-training (A): closed fork `issues/closed/cf-workers-setup-friction/chart/forks/readiness-semantics.md` Taken: "App installation probe reports but does not block", after the same 403.
- better-than-training (A): `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `connectRepository` halts `BUILDS_CONNECTION_FAILED` with Cloudflare's body; that is the authority on app access.
- (B rebuttal) B withdrew its failure-item pick after P2.

Q4
- better-than-training (A,B): `setup-core.ts` `parseHandoff`, `runRepairRegistry`, `writePrepHandoff`, `runGuardedSmoke`, `runSetup` pass raw handoff paths to file I/O; `runGuardedSmoke` uses a cwd-relative script path and inherits cwd.
- measured (B): `resolveRepoPathField` maps `/.spec/...` and `.spec/...` to the same repo file and keeps `/tmp/...`.

Q5
- (A,B) No implementation dependency between convert and setup work. B prefers four leaves as a packaging choice.

## Taken

A's pick under autopilot, 2026-10-27, not operator words: `1a 2a 3a 4a 5a`.

- Q1 1a, kit stays the convert contract. Binding: (i) write-profile captures every static route's `application/ld+json` blocks from the built static output and pastes them inline into the kit EmDash layout as one route-to-blocks map; the layout emits the blocks for the current route and no other JSON-LD; `findJsonLdGraph` and the single `SITE_GRAPH` / `[JSON_LD_GRAPH]` paste are deleted; common-script extraction never copies `ld+json`; a route absent from the map emits no JSON-LD; the map lives in the layout file so the export inventory and launch commit carry it unchanged. (ii) `REPLACED_FILE_EXTRA` fix text never advises deleting the import; an `astro:transitions` import names `dev-build-astro` version-migration router removal as the route that clears it. (iii) The replaced-file `src/data` exemption covers only `.json` files. Reason: removes the one defect that breaks every conversion (kit sites included) with no new subsystem; other losses are already refused by the fit check or crawl-compare; operator values favor removing over adding. Rejected: 1b preserve the project's layout and routes with per-site data wiring (new integration step per conversion and new proof surface); kit extension per behavior; waiving findings. Costs stated: the client site still migrates its router and fits heroes and sections to kit roles; a route's JSON-LD does not follow CMS edits; a CMS-created route has no JSON-LD. Standing dissent B: prefers 1b; says a captured graph is disconnected from editable data and that removing a live site's router is a behavior change.
- Q2 2a. Binding: `listZones` requests `page=N&per_page=50` from 1 through `result_info.total_pages`; `result_info.total_pages` is validated as a positive integer on every page; a missing or unusable value, or a failed later page, raises `CfTransportError` with the operation, page number and the received `result_info`; no partial list is ever returned; dry-run returns the same paginated envelope shape; other transport callers are unchanged. Rejected: per_page only, stop at target, partial results.
- Q3 3a. Binding: delete `githubAppItems`, its two `gh api` probes and their types; the doctor emits no `github_app_installation` item and makes no App-access claim; the `cloudflare-github-app` doc anchor stays. Reason: P2 shows the probe can never pass for the identity setup uses; deploy's repo connection is the authority. Rejected: failure item (asks for an impossible repair, reverses the closed decision), `pass` with `probe-failed`. Cost: a missing install surfaces at deploy repo connection. B agrees.
- Q4 4a. Binding: every declared filesystem path is resolved once at the setup boundary with `resolveRepoPathField`: the handoff argument, `registry_path`, `log_path`, `readiness_path`, env template and guidance paths, smoke and provision `project_root`, `project_config_path`, `prep_handoff_path`, `bring_up_handoff_path`, `deploy_handoff_path`; guarded smoke resolves its runner script against the repo root and runs it with `cwd` at the repo root; URL, hostname, `output_dir` and `repo_subdirectory` fields and `readJsonFile` stay unchanged. Rejected: `path.resolve`, stripping slashes, scratch copies, changing the shared reader.
- Q5 5a. Two parallel leaves, `convert-fit-parity` (Q1) and `setup-doctor-truth` (Q2-Q4), no blocked-by. Reason: one file family for the setup fixes, one review, fewer sessions. Standing dissent B: prefers four leaves as a packaging choice.
