# Plan: offer-join-deploy

Direct synthesis. `debate: no` in state.yaml, no positions or rebuttals exist. Plan built from brief.md, design.md, and live checkout only.

Brief vs design: no conflict found. Design wins on any future conflict, noted for review.

## Read-first

Read in this order before editing:

1. `docs/reference-index.md` — grounding index top file
2. `.claude/skills/AREA.md` — skill commands and patterns
3. `learnings/LESSONS.md` — plus history for this leaf:
   - `learnings/history/2026-09-18-playwright-test-shim-package.md` — playwright test entry
   - `learnings/history/2026-09-18-real-subprocess-spawn-capture.md` — Bun.spawn stub vs real build
   - `learnings/history/2026-09-18-as-unknown-cast-test-fixtures.md` — no as-unknown fixtures
   - `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — bun test needs ./ prefix
   - `learnings/history/2026-09-26-bun-test-shared-process-ordering.md` — isolate is authoritative
4. `issues/open/landing-multi-offer/offer-join-deploy/brief.md`
5. `issues/open/landing-multi-offer/offer-join-deploy/design.md`
6. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — runPrep l.1161, runBringUp l.1519, runGoLive l.1789
7. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — ProjectDeployConfig, owned regions
8. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — attachCustomDomain l.296
9. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` — getRepo pattern
10. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — HALT_CODES list
11. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — v4.0.0
12. `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — prep/bring_up/go_live inputs
13. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — evidence shapes
14. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — createFixture l.734, installLiveBringUpStubs l.538
15. `.claude/skills/dev-build-astro/SKILL.md` — data-extraction-prep route l.336-339
16. `.claude/skills/_shared/subroutines/forms/formspark.md` — Steps 3-4
17. `.claude/skills/_shared/schemas/forms-config.md` — forms-config-v1
18. `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:30` — dynamic playwright import precedent

## Decisions

D1: Hub check is a new library `scripts/libraries/hub-check.ts` with `runHubCheck(config, account, cfClient, githubClient)` and `deployModeFor(config, hubCheck)`. `runHubCheck` passes only when deploy.yaml records repo, worker.name, >=1 custom_domains, and go_live.completed_at; GitHub repo id matches; workers/scripts lists the Worker; workers/domains attaches every recorded domain to that Worker via `service` field; every liveness_routes path returns 200 on every domain. Writes `hub-check.json` with per-part results. `deployModeFor`: no recorded hub means create, recorded hub that passes means join, recorded hub that fails throws `HUB_CHECK_FAILED`. Missing receipt or evidence file never selects create. New halt codes: `HUB_CHECK_FAILED`, `JOIN_HEAD_MOVED`, `FORM_INTAKE_MISSING`, `UNCHANGED_OUTPUT_FAILED`.

D2: `offer_slug` is optional on prep, bring_up, go_live in `deploy-handoff.schema.json`. Absent means today's create flow, all existing tests pass unchanged. Present plus recorded passing hub means join. Extension-phase handoff with `deploy_action` prep or bring_up and `offer_slug` runs the same rule.

D3: `project-deploy.schema.json` gains top-level `live_commit_sha` (string), `live_commit_at` (ISO time), and `go_live.completed_at` (ISO time). `contracts.ts` PROJECT_DEPLOY_OWNED_REGIONS adds them with writers: create bring_up and go-live, join prep (branch-head read only), join bring_up. `durability_model` stays config, never evidence. Create go-live writes `completed_at` plus `live_commit_sha` after `assertReadyCustomDomain`: review-off `commit_sha` when review-off ran, else bring_up value.

D4: Join prep runs hub check, form-intake check, then gate. It records offer slug, candidate HEAD sha, `prep_at` in prep evidence. It writes neither `wrangler.jsonc` nor any deploy.yaml hub field. It stops at the existing push checkpoint. When `live_commit_sha` is absent, it reads production branch head via GitHub `GET /repos/{owner}/{repo}/branches/{branch}` and records it as live commit. It never reruns bring_up. Missing intake artifact halts `FORM_INTAKE_MISSING` naming each missing path.

D5: Join bring_up makes no local `wrangler deploy`, no trigger or repo-connection call, no `triggerBuild`. It reads branch head, halts `JOIN_HEAD_MOVED` on mismatch with candidate sha, polls `GET /accounts/{id}/workers/scripts/{name}/deployments` for `created_on` after `prep_at`, checks every new-offer route and every running-offer route for 200 on the custom domain, records candidate sha as `live_commit_sha` with deployment id and `prep_at` in evidence. Evidence states the correlation limit: a manual deploy or rollback after `prep_at` can satisfy the wait.

D6: Join go-live makes no DNS, certificate, custom-domain, or redirect call. It checks new-offer routes plus every running-offer route on each custom domain, writes `workers-go-live.json` with each route status, writes `go_live.completed_at` only when all pass.

D7: `cf-rest.ts` gains `listDeployments(scriptName)` and `listWorkerDomains()`. Domain-to-Worker match uses the `service` field that `attachCustomDomain` already sends. `github-rest.ts` gains `getBranchHead(owner, name, branch)` returning `commit.sha`.

D8: Offer reservation is a new subroutine `prep/offer-reservation` plus script `scripts/reserve-offer.ts`, listed in `data-extraction-prep` after `phases/environment-check` and before `prep/shared-data-prepass`. It writes `/.spec/workspaces/<workspace>/deliverables/development/offers.yaml` (`offers-v1`) with slug, folders, routes, `sitemap_urls`, `form_entries`, `forms_key_env`, `forms_source_ref`. It refuses a slug, folder, or route already reserved by another offer or already present in the built site. One exported function `formsKeyEnvFor(slug)` builds `FORM_ACCESS_KEY_<SLUG>` (upper-case, `-` to `_`); reservation and forms-declaration both use it.

D9: With `offer_slug` bound, `dev-build-astro` writes code and data only under `src/offers/<slug>/`, public files under `public/offers/<slug>/`, pages only at `src/pages/<slug>/index.astro`, `src/pages/<slug>/v/<variant>.astro`, `src/pages/<slug>/disclaimer.astro`, `src/pages/<slug>/thank-you.astro`. `shared-data-prepass` writes navigation, chrome, datasets to `src/offers/<slug>/data/` and leaves `src/data/shared/` unchanged. `compute-content-batch-assignments` points every offer batch output and read at that folder. Offer pages declare `export const prerender = true`. Tokens and fonts scope under `[data-offer="<slug>"]`. Privacy and consent are shared only when the offer's vendors and each vendor's purposes equal the shared page; else the offer gets `src/pages/<slug>/privacy.astro` plus its own consent config under `src/offers/<slug>/`.

D10: `forms-config.md` gains optional `key_env` matching `^[A-Z][A-Z0-9_]*$`. `finalize/forms-declaration` writes the offer entries with `key_env`, `source` under `/<slug>`, `thank_you_path: /<slug>/thank-you`, `source_ref` set to the offer's intake artifact, keeps every other offer's entries, and replaces the offer's `form_entries` in `offers.yaml` with the keys written. `key_env` is a declared name only; no code reads an env value at build or request time. Page assembly passes the offer's own `form_id` read from `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt` into `formspark.md`. `formspark.md` gains optional `variant` input; `_redirect` becomes `<site_url>/<slug>/thank-you?form=<form-key>&variant=<variant>`, main page uses `variant=main`. Without `variant`, output is unchanged.

D11: Unchanged-output gate is a new library `scripts/libraries/unchanged-output.ts` with `buildAtCommit(repoRoot, sha)`, `captureSite(source)`, `compareSites(live, candidate, declared)`. Builds run in separate git worktrees with the same `bun install --frozen-lockfile` and `bun run build`; capture the real `Bun.spawn` at module top before the test stub (see read-first 3). `captureSite` serves a build on a local port and visits every route in headless Chromium at 390px and 1440px, records URL plus sha256 of every response loaded at network level (covers srcset, fonts, JS-loaded files). HTML normalization replaces each loaded-URL reference with `sha256:<digest>` and nothing else. Only reserved routes, files under reserved folders, declared `sitemap_urls`, and declared `form_entries` may differ. Request-time routes (no HTML in build, EmDash hub) are listed as `not_built`, not failed. `captureSite` also accepts `{ baseUrl, routes }` for served-page capture. Dynamic import `await import('@playwright/test')` per verify-variant-parity.ts:30 to pass the browser policy scan.

D12: Tests extend `deploy-core.test.ts` in place plus new fixture dirs `.claude/skills/dev-build-astro/test/offer-reservation/` and `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/`. Use `createFixture` and `installLiveBringUpStubs`; assert forbidden calls absent via the stub record. Use typed fixtures or `satisfies`, never `as unknown` casts. Reuse the real-join deployments response as replay data with date and capture command; re-record when the call changes.

D13: Real join (criterion 13) runs once on the agency test hub after all unit and fixture tests pass: two-offer static site, offer two joins through prep, push, bring_up, go-live. Gate, bring_up, and go-live evidence files are kept as the artifact. Offer one's routes answer 200 before and after. Bugs found there are fixed in this leaf's code only, each with a fail-first test in `deploy-core.test.ts`. Final proof is the real join at the final commit.

D14: Blueprint `advertising-landing-page.md` adds offer routes to Pages Required and development phases, join behavior to deployment-prep, deployment-bringup, deployment-go-live, and names the offer form intake artifact at the prep checkpoint step (l.816) in place of the `FORM_ACCESS_KEY` env confirm.

## Needed interfaces

- `offers.yaml` (`offers-v1`): slug, folders, routes, sitemap_urls, form_entries, forms_key_env, forms_source_ref. Single writer is reservation; `form_entries` updated by forms-declaration; read by gate, analytics-join, emdash-join.
- `DeclaredAdditions = { routes, folders, sitemapUrls, formEntries }` read from the new offer's `offers.yaml` entry.
- `GateResult = { pass, routesCompared, notBuilt: string[], diffs: Array<{ route, kind: html|asset|missing|undeclared, detail }> }` written to `unchanged-output.json`.
- `SiteCapture = { routes: Record<url, { htmlNormalized, responses: Array<{ url, sha256, bytes }> }> }`.
- `HubCheckResult = { pass, parts: Record<name, { pass, detail }>, checkedAt }` written to `hub-check.json`.
- `deployModeFor(config | null, hubCheck | null): create | join`, throws `HUB_CHECK_FAILED`.
- `formsKeyEnvFor(slug: string): string`.
- Join prep evidence: offer slug, candidate sha, `prep_at`, hub-check path, gate result path, branch-head read flag.
- Join bring_up evidence: deployment id, `prep_at`, candidate sha, route statuses, correlation-limit note.
- Join go-live evidence: `workers-go-live.json` route statuses plus `go_live.completed_at` in deploy.yaml.

## Acceptance criteria

AC1 hub check passes only on full live proof, writes hub-check.json, per-part failures tested including domain on another Worker.
AC2 mode rule create/join/halt with HUB_CHECK_FAILED, all three tested, no receipt fallback.
AC3 optional offer_slug on three actions, absent runs create unchanged, extension-phase handoff with offer_slug runs join.
AC4 reservation writes offers.yaml, refuses slug/folder/route collisions, fixture tests for clean plus two collisions.
AC5 offer-scoped writes, prerender, scoped tokens/fonts, privacy split rule, two-offer chain fixture plus vendor-purpose split fixture.
AC6 per-offer form_id in built action, key_env declared name only, no env read, FORM_INTAKE_MISSING names missing artifact, two-offer plus missing-intake tests.
AC7 gate compares normalized HTML plus loaded bytes, declared additions only, not_built listed, 10 cases plus URL-capture equality test.
AC8 join prep keeps wrangler.jsonc and hub fields byte-identical, records candidate sha and prep_at, branch-head fallback when live_commit_sha absent.
AC9 join bring_up forbids local deploy/trigger calls, JOIN_HEAD_MOVED on head move, deployments poll after prep_at, route checks, timeout and moved-head tests.
AC10 join go-live forbids DNS/cert/domain/redirect calls, checks all routes, completed_at only on full pass, 500 test fails with no completed_at.
AC11 create go-live records live_commit_sha (review-off sha when review ran, else bring_up value), gate builds that sha.
AC12 variant _redirect carries form key plus variant, main carries variant=main, fixture asserts value, no test submission.
AC13 one real join on agency hub keeps offer-one routes 200 before and after, evidence files kept.
AC14 repo checks pass.

## Ordered file checklist

1. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — add HUB_CHECK_FAILED, JOIN_HEAD_MOVED, FORM_INTAKE_MISSING, UNCHANGED_OUTPUT_FAILED. Covers AC1, AC2, AC8, AC9.
2. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` — add getBranchHead. Covers AC1, AC8, AC9.
3. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — add listDeployments, listWorkerDomains. Covers AC1, AC9.
4. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — extend ProjectDeployConfig with live_commit_sha, live_commit_at, go_live.completed_at; extend PROJECT_DEPLOY_OWNED_REGIONS. Covers AC1, AC8, AC9, AC11.
5. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — same fields in schema. Covers AC1, AC8, AC9, AC11.
6. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/hub-check.ts` (new) — runHubCheck, deployModeFor, hub-check.json writer. Covers AC1, AC2.
7. `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — optional offer_slug on prep, bring_up, go_live. Covers AC2, AC3.
8. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — join prep/bring_up/go_live shapes. Covers AC8, AC9, AC10.
9. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (new) — buildAtCommit, captureSite, compareSites. Covers AC7, AC8.
10. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — branch runPrep/runBringUp/runGoLive on deployModeFor; add runJoinPrep/runJoinBringUp/runJoinGoLive; create go-live writes completed_at plus live_commit_sha. Covers AC2, AC8, AC9, AC10, AC11.
11. `.claude/skills/dev-cf-workers-deploy/SKILL.md` — offer_slug input and join rule. Covers AC2, AC3.
12. `.claude/skills/_shared/schemas/forms-config.md` — optional key_env. Covers AC6.
13. `.claude/skills/_shared/subroutines/forms/formspark.md` — optional variant input, _redirect rule. Covers AC12, AC6.
14. `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (new) plus `formsKeyEnvFor` export — reservation logic. Covers AC4.
15. `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` (new) — subroutine doc. Covers AC4.
16. `.claude/skills/dev-build-astro/SKILL.md` — insert offer-reservation in data-extraction-prep route. Covers AC4.
17. `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` — offer_slug bound outputs to src/offers/<slug>/data/. Covers AC5.
18. `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — offer batch paths. Covers AC5.
19. `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — offer path rules. Covers AC5.
20. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — offer path rules. Covers AC5.
21. `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` — offer path plus scoping rule. Covers AC5.
22. `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — offer pages, prerender, form_id/source_ref/thank_you_path/variant pass-through, privacy split. Covers AC5, AC6, AC12.
23. `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — collect offer form entries. Covers AC6.
24. `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` — key_env, merge keeps other offers, update offers.yaml form_entries. Covers AC6.
25. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — Pages Required, deployment phases, prep checkpoint intake artifact. Covers AC8, AC6.
26. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — hub check, mode, join prep/bring_up/go-live, gate, create go-live tests. Covers AC1, AC2, AC3, AC7, AC8, AC9, AC10, AC11.
27. `.claude/skills/dev-build-astro/test/offer-reservation/` (new fixtures) — clean, slug collision, route collision. Covers AC4.
28. `.claude/skills/dev-build-astro/test/` two-offer chain plus privacy-split fixtures — offer scoping and shared-dir identical. Covers AC5.
29. `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/` (new fixtures) — 10 gate cases plus URL-capture equality. Covers AC7.
30. Forms fixtures — two-offer action match plus missing-intake halt plus variant _redirect render. Covers AC6, AC12.
31. Real join run — agency hub, evidence kept. Covers AC13.

## Docs affected

- Agent doc `.claude/skills/dev-cf-workers-deploy/SKILL.md` — documents offer_slug input and join mode rule.
- Agent doc `.claude/skills/dev-build-astro/SKILL.md` — documents offer-reservation route position.
- Agent doc `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` — new reservation contract.
- Agent doc `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` — documents offer-scoped outputs.
- Agent doc `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — documents offer batch paths.
- Agent doc `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — documents offer pages, privacy split, form pass-through.
- Agent doc `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — documents offer output paths.
- Agent doc `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — documents offer output paths.
- Agent doc `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` — documents offer font scoping.
- Agent doc `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` — documents key_env merge and offers.yaml update.
- Agent doc `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — documents offer form collection.
- Agent doc `.claude/skills/_shared/subroutines/forms/formspark.md` — documents variant input.
- Agent doc `.claude/skills/_shared/schemas/forms-config.md` — documents key_env field.
- Human doc `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — documents join flow and intake artifact checkpoint.

## Verification

Each row: proof command, failure caught, size, rerun trigger.

- AC1: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "hub"` — catches missing part check or wrong domain attach logic. Size seconds. Rerun on hub-check.ts, cf-rest.ts, github-rest.ts, or schema change.
- AC2: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "mode"` — catches receipt fallback or wrong halt. Size seconds. Rerun on hub-check.ts or deploy-core.ts branch change.
- AC3: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "offer_slug"` — catches schema rejection or create regression. Size seconds. Rerun on handoff schema or deploy-core.ts change.
- AC4: fixture run for offer-reservation — catches missing collision refusal or bad offers.yaml shape. Size seconds. Rerun on reserve-offer.ts or subroutine doc change.
- AC5: two-offer chain fixture plus privacy-split fixture — catches shared-dir write, wrong page path, unscoped token, or wrong privacy sharing. Size minutes (two builds). Rerun on any dev-build-astro phase doc or path change.
- AC6: forms two-offer plus missing-intake tests — catches wrong form_id, dropped entry, env read, or unnamed halt. Size seconds. Rerun on forms-declaration, formspark.md, or page-assembly change.
- AC7: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "unchanged"` plus unchanged-output fixtures — catches missed byte class (CSS, layout, srcset, JS file, route, sitemap, form entry) or false fail on renamed asset. Size minutes (worktree builds plus Chromium). Rerun on unchanged-output.ts change.
- AC8: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep"` — catches wrangler or hub-field write, missing candidate sha, or broken branch-head fallback. Size seconds to minutes. Rerun on deploy-core.ts join prep or gate change.
- AC9: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join bring"` — catches forbidden wrangler/trigger call, missed head move, or wrong poll window. Size seconds. Rerun on deploy-core.ts join bring_up or cf-rest.ts change.
- AC10: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join go-live"` — catches forbidden DNS/cert/domain call or completed_at written on failure. Size seconds. Rerun on deploy-core.ts join go-live change.
- AC11: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "live_commit"` — catches wrong sha source. Size seconds. Rerun on deploy-core.ts go-live change.
- AC12: variant _redirect fixture — catches missing variant query or changed default output. Size seconds. Rerun on formspark.md or page-assembly change.
- AC13: real join on agency hub (prep, push, bring_up, go-live) with offer-one 200 checks before and after — catches Builds wiring, domain, or gate miss that stubs cannot. Size hours. Rerun on any join code change after first real run; final run at final commit is the proof.
- AC14: `bun test ./ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` then `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify`, `bun run hooks:selftest` — catches regressions and contract drift. Size minutes. Rerun before every commit.

## Slow-run restart boundaries

AC13 is the slow run. Restart boundaries are the existing phase boundaries:

1. Prep — safe to rerun; rerun after fixing reservation, gate, or hub check. Candidate sha and prep_at are re-recorded.
2. Push (operator checkpoint) — resume point; bring_up requires branch head to equal recorded candidate sha, so a new push after prep means rerun prep first.
3. Bring_up — safe to rerun on timeout; polls for deployments after prep_at. On JOIN_HEAD_MOVED, rerun prep then push then bring_up.
4. Go-live — safe to rerun; completed_at is written only on full pass.

Keep gate, bring_up, and go-live evidence files from the final run as the artifact.

## Open limitations preserved

- Deploy correlation: no proven read ties a deployment to a commit sha, so a manual deploy or rollback after prep_at can satisfy join bring_up. Evidence states this.
- Gate srcset: a srcset candidate that neither width selects is not loaded, so it is not compared.
- Branch-head live commit: when live_commit_sha is absent, the GitHub branch head is recorded but not proven to be the deployed version.
- Request-time routes are listed as not_built and covered by emdash-offer-join served-page comparison, not by this gate.

## Credentials

Design names zero concrete env variable names. Tokens resolve from the registry per account label (`cf_account_id_env`, `cf_api_token_env`, `github_token_env`); form IDs come from per-offer intake artifacts. No `bun --env-file` name check applies. Scripts print names, never values. The operator writes each offer's `/.spec/shared/business/integrations/offers/<slug>/form-access-key.txt` when the form is created.

## Dependencies

`offer-walk-binding` is merged, so no ordering remains. This leaf consumes its bound `offer_slug` and per-offer project paths as input.

## Implementation order

1. Halt codes, cf-rest, github-rest, contracts, project schema.
2. Hub check plus mode plus handoff schema plus log schema.
3. Unchanged-output gate plus fixtures.
4. Deploy-core join branches plus create go-live recording.
5. Reservation script plus subroutine plus build-astro route.
6. Offer-scoped phase docs plus forms docs plus blueprint.
7. Full test suite plus typecheck plus verify plus selftest.
8. Real join.

## Implementation notes (2026-09-30)

- Changed-test command is `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5`. Workers run only this; A runs the full suite. Refines D12.
- Worker worktrees live at `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/offer-join-deploy-u<N>`, created with `git worktree add --detach` at the leaf HEAD. Refines Implementation order.
- `deploy-core.test.ts` is single-writer: only the final test-consolidation unit edits it, to avoid cherry-pick conflicts. Library units verify with typecheck plus existing tests. Refines D12.
- No seat opens `.env`; presence checks print `present`/`absent` per name only. A missing token at real-join time is a human-only blocker in `implementation/report.md`. Refines D13.

## Check-fix notes (2026-09-30)

Repair round for review-A F1 plus review-B F1-F10. No locked decision changes; no criteria weakened.

- A-F1 + B-F10 (blueprint, 2 sentences): A-F1 corrects the Form Requirements key sentence (intake artifact holds the public form ID; `key_env` is a declared name nothing reads) per D10 and the no-env-read exclusion. B-F10 splits the mode rule (no recorded hub means create; recorded-but-failing halts `HUB_CHECK_FAILED`) per D1/D2. Refines D14.
- B-F1 (privacy route): reservation always reserves `/<slug>/privacy` route + sitemap URL (used or not; the gate skips unused declared entries). Writer/checker agreement with page-assembly's privacy split. Refines D8/D9; gate coverage added per AC7.
- B-F2 (finalize/media scope): extends D9's offer-scoping to `finalize/content-extraction-finalize` and `phases/media-asset-integration` (offer_slug-conditional sections; unbound paths byte-identical). These surfaces were missing from the plan checklist; this note adds them rather than changing any decision. AC5's "writes only under" and shared-unchanged rules require it.
- B-F3 (font checker): `checkFontDeliveryEvidence` gains optional offer scope resolving `src/offers/<slug>/font-delivery.json`, threaded through a `--offer-slug` flag at both `verify-astro-architecture.js` call sites; unbound behavior identical. Implements what font-setup already documents. Refines D9.
- B-F4 (head recheck): join bring_up re-reads the branch head after the deployment poll and halts `JOIN_HEAD_MOVED` before evidence/persist/route-checks. Ordinary push case, distinct from the accepted correlation limit. Refines D5.
- B-F5 (sitemap origins): gate keeps full loc URLs; dropped/changed live locs fail; new locs need pathname in declared `sitemap_urls` AND (no live sitemap file OR origin in that file's live origins). Refines D11.
- B-F6 (relative refs): normalization adds dot-free relative needles for both base interpretations (route-as-file and route-as-directory); `../` forms stay literal (documented limit). Refines D11.
- B-F7 (known routes): `compareSites` gains optional `knownRoutes` (default `[]`); known-but-in-neither-capture non-declared routes list as `notBuilt`. Join prep passes `joinRoutesFor(...)`. Deletion of previously built routes still fails. Refines D11/D4.
- B-F8 (endpoint collisions): reservation route scan covers `.astro`, `.md`, `.mdx`, `.ts`, `.js`, `.mts`, `.mjs`, `.cjs` in both file and `index.*` directory forms (every file Astro would route). Refines D8/AC4.
- B-F9 (form_entries keys): restores the design interface — `form_entries` holds `forms.yaml` entry keys; forms-declaration writes keys; the gate captures per-route form KEYS from `_redirect` `?form=` values (new keys must be live-present or declared; removals fail unless the route declares). Refines D10/D11.

## Check-fix notes round 2 (2026-09-30)

Repair round for B's re-check: F2/F3/F6 continued plus repair-introduced F11/F12/F13. No locked decision changes; no criteria weakened.

- B-F11 (optional privacy): reservation moves `/<slug>/privacy` from `routes` to a new `optional_routes` list (`sitemap_urls` keeps it: sitemap entries are pure allowances with no existence assertion). Gate declared set merges both lists. Smoke checks require required routes at 200 and tolerate optional routes at 200|404 (transport errors and 5xx still fail). Both privacy cases tested through real reservation plus real join phase readers. Refines D8/D9.
- B-F12 (scoped normalization): needle substitution applies only inside URL attributes (`href`, `src`, `srcset`, `action`, `poster`) and `script`/`style` element text; element prose is never touched. Refines D11.
- B-F13 (redirect-scoped keys): form keys extract only from hidden `_redirect` input controls (either attribute order, case-insensitive), never from arbitrary `?form=` URLs. Refines D10/D11.
- B-F6 continued: with F12 scoping, `../` needles are enabled (both base interpretations); the dot-exclusion and its ponytail limit note go away. Refines D11.
- B-F3 continued: scoped font runs validate against the merged root + scoped note inventories (missing scoped note still fails naming its path; undeclared families still fail). Refines D9.
- B-F2 continued: `offer_slug` threads through `_shared` resolve-assets and media-asset-preparation (optional, additive) and the media-asset-integration call sites + verification; fixture models the delegated provisioning instead of synthesizing bytes. Unbound behavior identical everywhere. Refines D9.

## Check-fix notes round 3 (2026-09-30, self-repair: final allowed round)

Repair round for B's round-2 re-check: F3/F12/F13 continued plus repair-introduced F14/F15. No locked decision changes; no criteria weakened. Fail-first evidence for each is B's documented red repro on the prior head.

- B-F15 (emitted privacy): prep records `emitted_optional_routes` (candidate-capture intersection, new optional evidence field); bring_up/go-live require 200 for emitted optional routes and tolerate 404 only for un-emitted ones (absent field or absent prep file at go-live tolerates, preserving standalone re-runs). Refines D4/D5/D6.
- B-F12 (scoped substitution): needles substitute only inside URL attributes, `url(...)` occurrences (style attributes and style blocks), and string literals in script resource-reference positions (loader calls, module specifiers, `.src=`). Prose, code content, and non-reference strings untouched. Refines D11.
- B-F13 (comment skipping): the tag scanner consumes `<!--...-->` and `<!...>` as units, so commented markup yields no tags, spans, or form keys. Refines D10/D11.
- B-F14 (inline style): `style` attributes join substitution via `url(...)` spans (same helper as style blocks). Refines D11.
- B-F3 continued (all offers): scoped font runs merge root + current + every other present offer note (current and root required, siblings optional); same-family-in-two-notes needs both covered. Refines D9.

## Check-fix notes round 4 (2026-09-30)

Repair round for B's operator-repair re-check: F12/F16 residuals (F15 resolved). No locked decision changes; no criteria weakened. One worker unit (single file + fixtures).

- B-F12 continued (keywords in strings): script patterns run on a masked copy where string literals (single/double/backtick, escapes honored) and line/block comments are blanked length-preserving; literals extract from original offsets. Template `${}` holes stay masked (dynamic holes cannot textually match concrete needles, so masking them only ever fails safe). A `/` starting a comment is recognized only as `//` or `/*`; regex literals containing those sequences over-mask, which also fails safe. Refines D11.
- B-F16 continued (any method): drop the method-name list entirely — every string-literal argument of a loader call is a span (`fetch`/`require`/`open`/`sendBeacon`/`importScripts`/`new URL|WebSocket|EventSource|Worker|SharedWorker|Request`, `.src=` RHS literals to statement end). Spans only substitute loaded-reference needles, so method literals never match and the XHR URL is selected by role for any spelling; `window.open(url, target)` stays correct. Per operator note. Refines D11.

## Check-fix notes round 6 (2026-09-30, self-repair per operator note)

The hand-written script masker lost to JS syntax across 7 rounds (strings, comments, templates, holes, regex). Per operator direction it is replaced by a real tokenizer: `@babel/parser` (already a root dependency, loaded via `createRequire` exactly like the sitemap check) with `errorRecovery`. `scriptRefSpans` reads spans from real AST nodes — loader-call string arguments (all of them), static import/export specifiers, `.src` subtree literals — and everything else (regex/string/template content, comments, unparseable scripts) yields no spans and compares literally, which fails safe. No new dependency, no static browser import (babel is not browser-shaped, so the playwright rule does not apply). Prior fixtures 23-28 all hold their verdicts under the rewrite.

## Check-fix notes round 5 (2026-09-30)

Repair round for B's round-4 re-check: F12 nested templates (F16 resolved). No locked decision changes; no criteria weakened. One worker unit (scanner + one fixture). Corrects the round-4 claim: holes were NOT reliably masked (the scanner mistook inner backticks for closers), so nested content reached the matcher — a false pass, not a safe failure.

- B-F12 continued (nesting): the script masker is nesting-aware — template literals recurse into `${}` holes as code (brace-depth tracked, strings/comments/notes re-masked inside), so keywords inside nested content never match while real references inside holes still do. Unterminated strings/comments/templates run to a safe end without hanging. Regex literals containing comment openers still over-mask (fails safe: missed refs fail, never pass). Refines D11.
