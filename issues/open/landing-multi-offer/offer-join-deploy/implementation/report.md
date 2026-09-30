# Implementation report: offer-join-deploy (slot A)

Base: `37ca7c8d231cb6d030451097d692de0b79b553c5`
Head: `6ce316beb0d62d35cecc5961fb1b703fff10201c`
Branch: `offer-join-deploy`, worktree clean, all 9 worker worktrees removed.
Diff: 256 files, +4701/-159.

## Status

AC1-AC12 and AC14 verified green. AC13 (real join on agency test hub) is BLOCKED on operator actions listed below. No code path for AC13 remains unimplemented; the join runtime, gate, and evidence writers are done and stub-tested.

## Changed files and reasons (by unit)

- U1 `33d66b7a1` deploy foundations: `halt-codes.ts` (+4 halt codes), `github-rest.ts` (+getBranchHead), `cf-rest.ts` (+listDeployments, +listWorkerDomains), `contracts.ts` (+live_commit_sha/live_commit_at/go_live.completed_at + owned regions), `project-deploy.schema.json` (same fields). Parent-authorized extras in same commit: `deploy-core.test.ts` owned-region toEqual block, `deploy-error.schema.json` error_code enum, `kit/quickref.md` halt list (else the enum-parity test fails).
- U3 `7c52b8f2b` gate: new `libraries/unchanged-output.ts` (buildAtCommit, captureSite, compareSites, dynamic playwright import, real Bun.spawn at top) plus `test/fixtures/unchanged-output/` 12 cases + `run-fixtures.ts`.
- U5 `b35f680b8` reservation: new `scripts/reserve-offer.ts` (reserveOffer, formsKeyEnvFor), new `subroutines/prep/offer-reservation.md`, `dev-build-astro/SKILL.md` route insert + catalog row, `test/offer-reservation/` 3 cases + runner. (Cherry-pick message corrected from worker's `offer-walk-binding` typo to `offer-join-deploy`; content unchanged.)
- U2 `c81b1b898` hub check + mode: new `libraries/hub-check.ts` (runHubCheck, deployModeFor, writeHubCheck), `deploy-handoff.schema.json` (+optional offer_slug x3), `deploy-log.schema.json` (+3 join evidence shapes), `dev-cf-workers-deploy/SKILL.md` (offer_slug input + Join Mode section).
- U6 `7df3b4da9` offer-scoped docs: `shared-data-prepass.md`, `compute-content-batch-assignments.md`, `component-build.md`, `content-extraction.md`, `font-setup.md`, `page-assembly-finalize.md` (offer_slug inputs + scoped-path sections) plus `test/offer-scoping/` chain + unbound-parity fixtures.
- U8 `9a167ddda` blueprint: `advertising-landing-page.md` (Pages Required offer routes, deployment-prep/bringup/go-live join notes, checkpoint intake artifact).
- U4 `bfd3ac33d` join runtime: `deploy-core.ts` (+526/-9: mode branches, runJoinPrep/runJoinBringUp/runJoinGoLive, create live-commit recording).
- U7 `e1e0a4057` forms + assembly: `forms-config.md` (+key_env), `formspark.md` (+variant), `page-assembly.md` (offer paths, prerender, form pass-through, privacy split), `forms-declaration.md` (key_env merge + offers.yaml form_entries), `test/offer-forms/` + `test/offer-privacy/` fixtures.
- U9 `3894ea57d` tests: `deploy-core.test.ts` (+977/-132: 33 new tests, all 28 `as unknown` removed).
- A direct repair `6ce316beb`: `validate-handoff-schema.test.ts` (+1 vocabulary allowlist entry for the new subroutine binding), `dev-build-astro/SKILL.md` (+context_loading target for prep/offer-reservation), `context-loading-coverage.md` (regenerated 31->32).

Full per-file stat: `git diff 37ca7c8d2..6ce316beb --stat` on the lane.

## Commands run with results

Gate after every cherry-pick (9 runs): `AKROGON_BASE=37ca7c8d... bun run hooks:parity && bun run contracts:verify` — all green (parity 17/17, contracts ok; pre-existing warnings in test-audit-backlink-portfolio only).

Final suite as A on head `6ce316beb` (before the repair commit for the first verify run, after for the rest):
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 195 pass, 0 fail, 960 expects, 75s. (Workers saw a `prep review files` failure in their worktrees that also failed at base there; on the lane at head it passes. Flaky env-dependent fixture, green at head.)
- `bun ./.../offer-reservation/run-fixtures.ts` — 3/3 pass, seconds.
- `bun ./.../offer-scoping/run-fixtures.ts` — chain + unbound-parity + doc contracts pass, seconds.
- `bun ./.../offer-forms/run-fixtures.ts` — 2 cases + 2 doc contracts pass, seconds.
- `bun ./.../offer-privacy/run-fixtures.ts` — 1 case + doc contract pass, seconds.
- `bun run hooks:typecheck` — clean, 1.4s.
- `bun run hooks:verify` run 1 — 1973 pass, 1 fail (`input-manifest-vocabulary` pinned allowlist missing the new subroutine binding; caused by this leaf, repaired directly).
- `bun run hooks:verify` run 2 — failed at `hooks:verify-libraries` (`library-target-uncovered` for prep/offer-reservation; caused by this leaf, repaired directly).
- `bun run hooks:verify` run 3 — green end to end (typecheck, selftest, parity, libraries, mojibake, image-prop-wiring), 1m28s.
- `bun run contracts:verify` — ok, seconds.
- `bun run skills:scan` — compliant=90, failures=0, seconds.
- `bun run hooks:selftest` — 1974 pass, 0 fail, 127 files, 1m24s.

Wall times (minutes+): deploy-core.test.ts 1m15s; hooks:verify 1m27s/1m28s; hooks:selftest 1m24s. Rest seconds.

Credential presence (names only, values never opened): `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env -e ...` printed TAMDOMA_CF_ACCOUNT_ID: present, TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN: present, TAMDOMA_GITHUB_REPO_TOKEN: present.

No `.spec` workspace contains a `deploy.yaml`; no test hub workspace exists. The leaf worktree has no `.env` (root `.env` holds the TAMDOMA tokens above).

## Worker returns folded in

- U1 (bb75775bc): criteria 1-6 verified; gate + typecheck green. Noted deploy-core.test.ts 161/1 with the base failure; noted phase/failure-code mapping choices for new reads.
- U3 (20e36dc42): 12/12 gate fixtures pass; tsc + biome clean; gate green. Noted SiteCapture additions (sitemaps loc-sets, closedRouteSet), form_entries substring matching, dual-diff (asset+html) on byte change, buildAtCommit proven with stub emitter not real Astro.
- U5 (860b1d9df): 3/3 fixtures pass with red/green; tsc clean; gate green; skills:scan clean. Noted form_entries placeholder, route detection covers .astro/.md only.
- U2 (cb63599e8): smoke test for 3 mode outcomes + 5 part failures incl. cross-Worker domain; gate green. Noted missing-completed_at means create; liveness 10s timeout; account param unused by signature.
- U6 (e5f78d7c3): chain fixture red-before/green-after; reservation suite still passes; gate green. Noted chain is an executable doc-contract model; new conventions: scoped manifest.yaml placement, top-level @font-face in offer.css.
- U8 (73bc6065f): diff-inspected doc statements; gate green. Two remaining FORM_ACCESS_KEY mentions are create-mode paths.
- U4 (44f884b0f): deploy-core.test.ts 161/1 (base failure); gate green; zero typecheck errors in deploy-core.ts. Noted join-prep live_commit write vs writers table (design-authorized, no runtime enforcement), dry-run evidence indistinguishability, unconfirmed go-live writes no completed_at.
- U7 (ca1dadde8): forms + privacy fixtures pass; tsc clean; gate green. Noted form_entries written as form_ids to match gate substring check; privacy/consent carrier paths pinned as new conventions.
- U9 (73e38a6): 194/1 (base failure) in worktree, 195/0 on lane after U4; fail-first shown on worker_domains; all `as unknown` removed. Playwright tests ~5s each.

## Known limitations

- Gate: asset byte change yields asset+html dual diffs (verdict only is contractual); form_entries keys must appear literally in action URLs; sitemap compare covers loc sets only; unselected srcset candidates uncompared (design limit); buildAtCommit not proven against real Astro build.
- Join bring_up: deployment-to-commit correlation unproven by design; evidence carries the limit note. Dry-run join evidence lacks a dry_run marker (schema forbids it). Unconfirmed join go-live records statuses but no completed_at.
- Writers table lists ["bring_up","go_live"] for live_commit fields while design authorizes join-prep branch-head writes; no runtime enforcement either way.
- Reservation route detection covers .astro/.md, not .mdx or generated endpoints. form_entries placeholder replaced by forms-declaration.
- Offer-phase docs are agent-executed; chain/privacy/forms fixtures verify via executable models plus doc-contract greps.

## Unverified criteria

- AC13 only. AC1-AC12 and AC14 verified above.

## Slow-run record

- In-branch fixes: U1 authorized extras (enum, quickref, toEqual); U5 message correction on cherry-pick; A repairs `6ce316beb` (vocabulary allowlist, context-loading target, coverage regen). No leaf-code bug fixed yet from a real join (none run).
- Reused stages: none; every unit ran once, no reruns.
- What changed and which stages it feeds: `offers.yaml` (U5) feeds gate declared-additions (U3/U4/U9), analytics-join and emdash-join (sibling leaves); deploy evidence (U4) feeds emdash-join.
- Blocked checks: AC13 real join (see blocker).

## OPERATOR BLOCKER for AC13 (superseded 2026-09-30: hub inputs received, scope blocker below instead)

~~What is needed: one real join on the agency test hub~~ — inputs received, execution in progress, see `AC13 execution 2026-09-30` below.

## OPERATOR BLOCKER for AC13: token needs Zone DNS scope (2026-09-30)

AC13 execution reached create go-live and stopped at the DNS cutover preview: the only Cloudflare token in the root `.env` (`TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`) can list zones and manage Workers/Builds, but `GET /zones/{id}/dns_records` returns 10000 Authentication error (Zone DNS scope missing). Go-live always lists DNS records before planning the cutover, so no code path can proceed without it. No other Cloudflare token exists in `.env` (names checked, values never opened).

Exact operator action (pick one):
1. Cloudflare dashboard, My Profile, API Tokens, edit the `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` token: add Zone / DNS / Read+Edit (and Zone / SSL / Read for the cert-pack check) for zone `tamdoma.ai`, save. No seat-side change needed; the next pass re-runs go-live.
2. Or create a token with those scopes, add it to the root `.env` under a new name, and reply with the NAME only (never the value); the seat repoints the test registry `cf_api_token_env` at it.

Resume after either: re-run create go-live (idempotent: DNS plan, attach, readiness), verify offer-a 200s on `offer-test-hub.tamdoma.ai`, run join prep for `offer-b`, push candidate `f865ff7` (already approved), run join bring_up and join go-live, keep the three evidence files. The offer-b push has NOT been made yet; the checkpoint is preserved.

## AC13 execution 2026-09-30 (this pass)

- Recon: zone `tamdoma.ai` id `5931ac0e2c7e320f421a31405aef6290` (active); workers.dev subdomain `withered-silence-050f` via `GET /accounts/{id}/workers/subdomain`; Tamdoma org id `224952403`; repo absent; build tokens present. Wrangler 4.54.0 installed under `.temp/ac13/tools` (repo untouched).
- Created private repo `Tamdoma/offer-test-hub`, id `1397063884`. Test workspace under `.temp/ac13/` (gitignored): spec registry (label `tamdoma`), both intake files (operator-supplied IDs), `offers.yaml` via the real `reserve-offer.ts` CLI (offer-a reserved clean; offer-b refused first when scaffolded early with `OFFER_FOLDER_COLLISION`, then reserved clean after removing the early dirs — the refusal path works), form_entries set to the real IDs.
- Minimal Astro 7.3.3 site: shared `/`, `/privacy`, 404 page; per-offer index/variant/disclaimer/thank-you(noindex); Formspark wiring with per-offer IDs and variant `_redirect`; hand-written sitemap; finalizer pair byte-equal. Local build green, 7 then 11 pages.
- Create prep green (real): `deploy.yaml` + `wrangler.jsonc` + review wrapper written. Committed `70529f9`, pushed via the leaf's own `resolveTransportRemote`/`pushProductionBranch` (remote mode `configured`, pushed true).
- Bring_up #1 failed fast: builder runs `bun install --frozen-lockfile` itself (auto-install proven by build log) with bun 1.2.15, which cannot parse the bun-1.4.2 `bun.lock` (lockfileVersion 2). Fix (test setup, not leaf code): PATCHed `BUN_VERSION=1.4.2` onto both triggers (probe S4 practice); proved trigger-env PATCH merges via preview-trigger probe (both keys survive), so bring_up's SITE patch cannot wipe it. Simplified build script to `astro build`; committed `836cc48`, pushed.
- Bring_up #2 green: first build success, liveness 200 on all 6 routes on workers.dev (clean URLs work, no trailing-slash issue), sitemap flat/5 locs/canonical-host ok, `live_commit_sha 836cc48b1eb04d50c7b82fdcd5117d385adf8936` recorded, smoke persisted. (~4 min)
- Create go-live blocked: DNS preview `GET /zones/{id}/dns_records` returns 10000 Authentication error — token lacks Zone DNS scope. See blocker above. No leaf-code change can avoid it (preview is unconditional in the pre-existing create flow, which this leaf must not alter).
- Scope-independent work finished meanwhile: offer-b site built locally (11 pages), offer-b reserved + form_entries fixed, candidate `f865ff7e64bb877d0b7229b30107f96bc26a7c3c` committed locally and NOT pushed. Real gate run on the real pair (buildAtCommit + captureSite + compareSites with declaredAdditionsFor): `pass true, routesCompared 7, notBuilt [], diffs []` — the leaf's gate works end to end on real builds. (~3 min)
- Wall times: recon seconds; wrangler install ~1 min; bring_up #2 ~4 min; gate proof ~3 min; go-live attempt ~1 min (fast fail).
- No leaf-code bugs found so far; no slow-run repairs yet. Evidence kept: `.temp/ac13/` (spec, handoffs, logs, evidence JSON) to be copied to `implementation/ac13-evidence/` once the join completes.

## Repeated pass 2026-09-30T05:18Z

Re-dispatched to implement with no new inputs. Verified: worktree clean at same head `6ce316beb`, `.spec/workspaces/` still only seo/website, no `deploy.yaml`, no `offers.yaml`, no `integrations/offers/*/form-access-key.txt` anywhere under `.spec`, no `deploy-accounts.yaml` in the checkout. Automated evidence in this report (from this same head) stands; no code changed so no check rerun. AC13 blocker unchanged; failing again with the same reason.

## Operator inputs received 2026-09-30 (AC13 unblocked)

The operator supplied the hub, both form IDs and approval for the seat to build the test site itself. See `design.md`, section "Operator inputs for criterion 13". The seat creates the test workspace, the `offer-a` form intake file (`xRuzB3IVL`) and the `offer-b` one (`twkw2eee6`), builds and deploys a minimal one-offer site on `Tamdoma/offer-test-hub` / Worker `offer-test-hub` / `offer-test-hub.tamdoma.ai` / branch `main` through this leaf's create flow, then runs the real join for `offer-b`, including the push. Missing artifacts are no longer a blocker: creating them is this pass's work.
