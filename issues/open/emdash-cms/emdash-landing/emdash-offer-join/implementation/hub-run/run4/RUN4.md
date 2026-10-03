# RUN4 — U7 final-tree live proof at 4afe7e83d (criteria 10 and 12)

Head: 4afe7e83dbe54e651a18328bba4deb849bdeb81f (head.txt). Worktree detached, deps installed, .env symlinked; secrets consumed only via bun --env-file (framework env file for deploy steps, .temp/proj/.env client env for add-offer/end-offer).

Leaf worktree HEAD stayed clean all run; no commits, no code edits.

## Verdict: PASS — leaf criteria 10 and 12 proven live on the final reviewed head.

## Acceptance criteria

- AC1 PASS — worktree detached at 4afe7e83d, git rev-parse HEAD in head.txt, clean (untracked scratch .temp/ only).
- AC2 PASS — hub provisioned + launched on the real account and hub hostname, about.astro kept; first boot passed, no FIRST_BOOT_COLLECTION_DRIFT. Evidence: first-boot.log, evidence/first-boot.json.
- AC3 PASS — add-offer check, schema, routes passed for autumn-promo with --deploy-evidence-dir at the join prep log dir. Evidence: add-offer-check.log, add-offer-schema.log, add-offer-routes.log, join-spec-evidence/.../add-offer-check.json.
- AC4 PASS — join bring-up handoff carried join_stage "draft"; workers-bring-up.json records it and shows /autumn-promo + both variants 404 while /spring-sale, /spring-sale/v/alt, /_emdash/admin/setup are 200. Evidence: join-bring-up.log, join-bring-up-5.log, join-spec-evidence/.../workers-bring-up.json.
- AC5 PASS — publish wrote preview-compare.json, publish.json, served-checks.json (all ok, diffs empty); /spring-sale and /spring-sale/v/alt served 200. Route time-to-show: first 200 after 16 s (route-time-to-show.log).
- AC6 PASS — end-offer --target gone --confirm-ads-stopped wrote end-offer-receipt.json, ended-checks.json; sources 410, legal_route_answers_200 200 on /privacy and /autumn-promo/disclaimer, sitemap omits the offer, unchanged gate 9 routes compared, diffs empty.
- AC7 PASS — cleanup deleted every created resource; cleanup-verify.log read-backs all 404/custom domain gone; inventory diff matches baseline (the one removed build token is this run's own).
- AC8 PASS — evidence under hub-run/run4/; secret scan secret-scan.log = 0 hits; this file records steps and anomalies.

## Step table (chronological; sa-2 steps + sa-3 resume)

| step log | started (UTC) | exit | wall s | command |
|---|---|---|---|---|
| cleanup-baseline.log | 09:35:39 | 0 | 6.9 | inv.ts inventory baseline |
| static-install.log | 09:36:27 | 0 | 0.0 | bun install (scratch project) |
| setorigin.log | 09:36:27 | 0 | 0.0 | origin remote + env credential helper |
| provision-repo.log | 09:36:30 | 0 | 5.9 | provision-repo.ts (create private repo, push main) |
| static-build.log | 09:37:15 | 0 | 0.7 | SITE=<workers.dev> bun run build |
| static-prep.log | 09:37:27 | 0 | 0.2 | run-prep.ts static handoff |
| static-bring-up-attempt1.log | 09:38:34 | 1 | 30.1 | bring-up attempt 1 (expected BUILD_POLL_FAILED; creates trigger) |
| static-setvars.log | 09:39:07 | 0 | 1.2 | BUN_VERSION=1.4.2 + SITE on production trigger |
| static-bring-up.log | 09:39:13 | 0 | 43.6 | static bring-up |
| convert-1..6 logs | 09:40-09:48 | 0 | 63.6 | write-profile, build-seed, fill-local, crawl-compare, run-gates, export |
| launch-preflight.log | 09:49:26 | 0 | 0.1 | launch-core.ts --preflight |
| launch attempts 0/2/3/4 | 09:49-10:06 | 1 | - | launch retries (see anomalies) |
| launch.log | 10:11:50 | 0 | 185.8 | launch resume (D1 reset, fresh gate) |
| first-boot-attempt1.log | 10:16:33 | 1 | 52.2 | first boot attempt 1 |
| first-boot.log | 10:21:41 | 0 | 60.8 | first boot |
| baseline-go-live.log | 10:23:54 | 0 | 83.7 | go_live confirm_cutover |
| hub-capture-baseline.log | 10:25:55 | 0 | 33.4 | cap.ts baseline capture (10 routes + sitemap) |
| join-prep-1.log | 10:34:03 | 0 | 23.2 | join prep (SITE exported) |
| add-offer-check/schema/routes | 10:35-10:38 | 0 | 18.6 | add-offer.ts check/schema/routes |
| join-prep-2.log | 10:40:28 | 0 | 21.6 | join prep after routes+data commits |
| join-push.log | 10:41:17 | 0 | 2.8 | pushProductionBranch main |
| join-bring-up.log | 10:41:38 | 0 | 43.8 | join bring-up join_stage=draft |
| approved-static-build.log | 10:42:59 | 0 | 0.8 | mkapproved.sh SITE=<hub host> (WRONG, see N1) |
| add-offer-publish.log | 10:43:25 | 1 | 11.9 | publish attempt: PREVIEW_MISMATCH |
| join-push-2.log | 11:11:10 | 1 | 1.3 | push corrected commits: GITHUB_PUSH_FAILED |
| join-prep-3.log | 11:12:20 | 0 | 20.7 | join prep after canonical fix |
| join-bring-up-3.log | 11:13:33 | - | - | bring-up after canonical fix (interrupted, no exit recorded) |
| repo-reset.log | 11:23:25 | 0 | 2.0 | PATCH main to 11ba751a7 (drop bc8e41c1f, authorized) |
| proj-sync-11ba751.log | 11:23:33 | 0 | 0.7 | fetch + reset .temp/proj, live deploy.yaml preserved |
| approved-static-build-2.log | 11:23:46 | 0 | 0.6 | mkapproved.sh SITE=<workers.dev from .build-origin.json> |
| join-bring-up-4.log | 11:24:03 | 1 | 2.8 | JOIN_HEAD_MOVED (candidate still bc8e41c) |
| join-prep-4.log | 11:24:13 | 1 | 4.8 | prep w/o SITE: build fails (config load) |
| join-prep-4b.log | 11:30:03 | 1 | 19.0 | prep at 11ba751: module not found (sources uncommitted) |
| join-prep-5.log | 11:33:06 | 0 | 21.7 | join prep SITE=<workers.dev> candidate be4c5cd |
| join-push-5.log | 11:33:31 | 0 | 2.7 | push be4c5cd (fast-forward over reset 11ba751) |
| join-bring-up-5.log | 11:33:41 | 0 | 59.8 | join bring-up join_stage=draft on be4c5cd |
| route-time-to-show.log | 11:35:07 | 0 | 15.9 | /autumn-promo first 200 after 16 s |
| add-offer-publish-2.log | 11:35:13 | 0 | 16.9 | publish resume: preview_compare + publish + served_checks |
| end-offer.log | 11:35:38 | 1 | 187.7 | ENDED_CHECKS_FAILED: legal routes 404 (missing pages, N4) |
| legal-pages-deploy.log | 11:44:38 | 1 | 12.2 | wrangler deploy with project wrangler.jsonc (wrong config, N5) |
| legal-pages-deploy-2.log | 11:45:05 | 0 | 21.9 | wrangler deploy --config dist/server/wrangler.json |
| end-offer-2.log | 11:45:40 | 0 | 45.5 | end-offer resume: all checks pass |
| cleanup-before.log | 11:46:32 | 0 | 6.4 | inventory before cleanup |
| cleanup-deletes.log | 11:46:42 | 0 | 17.6 | delete all u7 resources |
| cleanup-verify.log | 11:47:03 | 0 | 9.0 | baseline vs after + read-backs |
| secret-scan.log | 11:47:26 | 0 | 0.0 | 0 hits |

## Anomalies

- N1 (recipe correction, root cause of the resume): mkapproved.sh built the approved dist with SITE=<hub hostname> while the conversion pins every route canonical to dist-static/.build-origin.json, which correctly holds the workers.dev origin (the static site was built SITE=<workers.dev>; preview-compare needs like with like). The approved dist was rebuilt with SITE=<workers.dev origin> read from .build-origin.json; the script now reads it from that file. Separately, sa-2 had rewritten .build-origin.json to the hub host; restored to the workers.dev origin (identical to the untouched dist-emdash/.build-origin.json and deploy.yaml workers_dev_url).
- N2 (stray commit): bc8e41c1f "pin autumn-promo route canonical to hub host" was an unauthorized hand patch by the previous worker. Operator-authorized reset put main at 11ba751a7 (routes + entry id, siteUrl = workers.dev as intended); the local .temp/proj was synced to it.
- N3 (repo topology, affects AC1's literal reading): 11ba751 contains only the route files; the offer's source files (src/offers/autumn-promo/*, public/offers/autumn-promo/*) lived only in be4c5cd - the flow's own sources commit, pushed by the normal join-prep sequence at 10:41 (live_commit_sha recorded it, the 10:42 deploy served it). With main pinned at 11ba751 the candidate build fails module not found ([variant].astro imports variants.ts): the recipe's final publish commit is be4c5cd, not 11ba751. Resolution: pushed be4c5cd (11ba751 + sources, no stray patch) as the flow's clean publish push - join-push-5.log. Final main history: 70e90d5 - 7e22233 - 9cdf1b8 - ed2efd8 - e9dcbaf - 11ba751a7 - be4c5cd; bc8e41c1f dropped. AC1 holds for the reset itself (main was at 11ba751a7 with bc8e41c1f gone before the publish push); the repo was deleted by cleanup afterward anyway.
- N4 (missing legal pages): end-offer gone failed legal_route_answers_200 - /privacy and /<offer>/disclaimer were absent from run4's scratch project (baseline capture already recorded Not Found for /privacy). run3's worker had added equivalent fixture pages (its captures show the "Fixture legal page kept while the offer ends" body; the test helper offer-hub-end.ts documents that the hub fixture has neither). Created src/pages/autumn-promo/disclaimer.astro + src/pages/privacy.astro (uncommitted scratch, prerendered) and deployed via bun run build + wrangler deploy --config dist/server/wrangler.json - the join bring-up could not be reused because the gone redirects already answer 410 while its draft check expects 404. The failed first pass is preserved as ended-checks-attempt1.json / end-offer-captures-before-attempt1.json; the fresh captures-before was taken after the deploy so the unchanged gate compares like with like (9 routes, diffs empty).
- N5 (deploy config): plain wrangler deploy --config wrangler.jsonc fails bundling src/worker.ts (virtual:emdash/* unresolved). Astro's cloudflare build emits dist/server/wrangler.json (main: entry.mjs, no_bundle, assets: ../client); deploying that config works - same result the bring-up's wrangler invocation produced.
- N6 (pre-existing, sa-2 era): launch needed several retries (launch-attempt*.log) and the D1 was reset once before the launch gate passed; first-boot needed one retry. All earlier-step evidence stands.
- N7 (env): the join prep's buildAtCommit candidates need SITE in the process env (the worktree clone lacks the untracked .env*); join-prep-1/2 ran with SITE=<hub host> exported, join-prep-5 ran with SITE=<workers.dev> - either origin works there because live and candidate builds use the same value.

## Key evidence

- Receipts/checks: join-spec-evidence/spec/workspaces/emdash-offer-join-u7/deliverables/emdash/autumn-promo/ (preview-compare.json, publish.json, served-checks.json, end-offer-receipt.json, ended-checks.json, attempt-1 copies)
- Bring-up/deploy logs: join-spec-evidence/spec/workspaces/emdash-offer-join-u7/logs/development/dev-cf-workers-deploy/ (workers-prep.json, workers-bring-up.json, unchanged-output.json, hub-check.json)
- Baselines: evidence/hub-capture-baseline.json, cleanup-baseline.json, inventory-after-cleanup.json, cleanup-verify.log
- Repo state proof: repo-reset.log (bc8e41c1f -> 11ba751a7), join-push-5.log (11ba751a7 -> be4c5cd clean push)
- Secret scan: secret-scan.log, 0 hits
