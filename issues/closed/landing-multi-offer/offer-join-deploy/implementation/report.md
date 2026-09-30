# Implementation report: offer-join-deploy (slot A)

Base: `37ca7c8d231cb6d030451097d692de0b79b553c5`
Head: `62e214d468e5518fb52a7710ec79e7c375843562`
Branch: `offer-join-deploy`, worktree clean, all 9 worker worktrees removed.
Diff: 257 files, +4879/-159 (includes 2 AC13 slow-run repairs + 1 replay fixture).

## Status

All criteria verified: AC1-AC12 automated, AC13 real join completed 2026-09-30 ~06:35 UTC (offer-b live, offer-a untouched), AC14 suite green (re-run after the 2 slow-run repairs, see below).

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

- None. AC13 verified by the real join below; previous blockers resolved (hub inputs received, token scope fixed by operator).

## Slow-run record

- In-branch fixes: U1 authorized extras (enum, quickref, toEqual); U5 message correction on cherry-pick; A repairs `6ce316beb` (vocabulary allowlist, context-loading target, coverage regen); AC13 slow-run repairs `80362589a` (specRoot depth) and `62e214d46` (deployments envelope + replay fixture), each with fail-first tests.
- Reused stages: none for code units (each ran once); AC13 cloud stages rerun after fixes (bring_up #2 after BUN_VERSION, go-live #3 after offer-a dist restore, join bring_up #2 after envelope fix) — all reruns from persisted state, no stage skipped.
- What changed and which stages it feeds: `offers.yaml` (U5) feeds gate declared-additions (U3/U4/U9), analytics-join and emdash-join (sibling leaves); deploy evidence (U4) feeds emdash-join; recorded deployments replay feeds future bring_up tests.
- Blocked checks: none. AC13 completed; artifact in `implementation/ac13-evidence/`.

## OPERATOR BLOCKER for AC13 (superseded 2026-09-30: hub inputs received, scope blocker below instead)

~~What is needed: one real join on the agency test hub~~ — inputs received, execution in progress, see `AC13 execution 2026-09-30` below.

## OPERATOR BLOCKER for AC13: token needs Zone DNS scope (2026-09-30) — RESOLVED

Operator applied option 1 (Zone DNS Edit + SSL Read on the token); verified by seat (`dns_records` list 200, empty). Execution continued the same pass; AC13 completed, see `AC13 execution 2026-09-30 (completed)`.

AC13 execution reached create go-live and stopped at the DNS cutover preview: the only Cloudflare token in the root `.env` (`TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`) can list zones and manage Workers/Builds, but `GET /zones/{id}/dns_records` returns 10000 Authentication error (Zone DNS scope missing). Go-live always lists DNS records before planning the cutover, so no code path can proceed without it. No other Cloudflare token exists in `.env` (names checked, values never opened).

Exact operator action (pick one):
1. Cloudflare dashboard, My Profile, API Tokens, edit the `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` token: add Zone / DNS / Read+Edit (and Zone / SSL / Read for the cert-pack check) for zone `tamdoma.ai`, save. No seat-side change needed; the next pass re-runs go-live.
2. Or create a token with those scopes, add it to the root `.env` under a new name, and reply with the NAME only (never the value); the seat repoints the test registry `cf_api_token_env` at it.

Resume after either: re-run create go-live (idempotent: DNS plan, attach, readiness), verify offer-a 200s on `offer-test-hub.tamdoma.ai`, run join prep for `offer-b`, push candidate `f865ff7` (already approved), run join bring_up and join go-live, keep the three evidence files. The offer-b push has NOT been made yet; the checkpoint is preserved.

## AC13 execution 2026-09-30 (completed)

### Setup (previous passes, kept)

- Recon: zone `tamdoma.ai` id `5931ac0e2c7e320f421a31405aef6290` (active); workers.dev subdomain `withered-silence-050f` via `GET /accounts/{id}/workers/subdomain`; Tamdoma org id `224952403`; repo absent; build tokens present. Wrangler 4.54.0 installed under `.temp/ac13/tools` (repo untouched).
- Created private repo `Tamdoma/offer-test-hub`, id `1397063884`. Test workspace under `.temp/ac13/` (gitignored): spec registry (label `tamdoma`), both intake files (operator-supplied IDs), `offers.yaml` via the real `reserve-offer.ts` CLI (offer-a reserved clean; offer-b refused first when scaffolded early with `OFFER_FOLDER_COLLISION`, then reserved clean after removing the early dirs — the refusal path works), form_entries set to the real IDs.
- Minimal Astro 7.3.3 site: shared `/`, `/privacy`, 404 page; per-offer index/variant/disclaimer/thank-you(noindex); Formspark wiring with per-offer IDs and variant `_redirect`; hand-written sitemap; finalizer pair byte-equal. Local build green, 7 then 11 pages.
- Create prep green (real): `deploy.yaml` + `wrangler.jsonc` + review wrapper written. Committed `70529f9`, pushed via the leaf's own `resolveTransportRemote`/`pushProductionBranch` (remote mode `configured`, pushed true).
- Bring_up #1 failed fast: builder runs `bun install --frozen-lockfile` itself (auto-install proven by build log) with bun 1.2.15, which cannot parse the bun-1.4.2 `bun.lock` (lockfileVersion 2). Fix (test setup, not leaf code): PATCHed `BUN_VERSION=1.4.2` onto both triggers (probe S4 practice); proved trigger-env PATCH merges via preview-trigger probe (both keys survive), so bring_up's SITE patch cannot wipe it. Simplified build script to `astro build`; committed `836cc48`, pushed.
- Bring_up #2 green: first build success, liveness 200 on all 6 routes on workers.dev (clean URLs work, no trailing-slash issue), sitemap flat/5 locs/canonical-host ok, `live_commit_sha 836cc48b1eb04d50c7b82fdcd5117d385adf8936` recorded, smoke persisted. (~4 min)
- Create go-live #1 blocked: DNS preview `GET /zones/{id}/dns_records` returned 10000 Authentication error — token lacked Zone DNS scope. Resolved by operator (option 1). No leaf-code change can avoid it (preview is unconditional in the pre-existing create flow, which this leaf must not alter).

### Completion (this pass)

- Create go-live #2 ran the attach (wrangler deploy uploaded the LOCAL offer-b dist — seat sequencing error: offer-b was committed locally before go-live; recovered below, not a leaf bug) then failed readiness `dns`: public DoH resolvers had not yet seen the fresh record (`workingCount < 2`; system resolver + TLS + cert + all routes 200 were already fine). No mutation issue: re-run is safe (cutover plan preserves the placeholder record) and the attach is idempotent (config_declared wrangler path).
- Recovery: `git reset --hard 836cc48`, rebuilt offer-a dist (7 pages, zero offer-b), re-ran go-live → green: readiness `ready`, `completed_at 2026-09-30T06:03:42Z`, `live_commit_sha 836cc48` (bring_up value, no review). BEFORE state recorded ~06:05: `/`, `/privacy`, all 4 offer-a routes answer 200 text/html (via one 307 trailing-slash redirect each, standard Workers Static Assets behavior; fetch/browsers follow).
- Committed + pushed the go-live `wrangler.jsonc` (`cbd1817`, auto-build redeploys identical content), cherry-picked offer-b on top → candidate `f3378bf0711d4d95f5e5436f0a27e07f4f2c4400` (tree verified: routes config kept, offer-b complete), kept unpushed for the checkpoint.
- Join prep green (real): hub check 5/5 parts pass against the live hub; gate `pass true, routesCompared 7, notBuilt [], diffs []`; candidate + `prep_at 06:14:31Z` recorded; site tree untouched (verified clean). Pushed `f3378bf` at the approved checkpoint.
- Join bring_up #1 found slow-run bug #2 (below), fixed, re-ran → green: deployment `957e155c` (created after `prep_at`), head matched, all 10 routes 200 (4 offer-b + 4 offer-a + `/` + `/privacy`), correlation-limit note present, `live_commit_sha` advanced to `f3378bf`.
- Join go-live green: 10/10 routes 200 on the custom domain, `completed_at` advanced to `2026-09-30T06:34:56Z`, no DNS/cert/domain/redirect calls (code path forbids them; stub-proven in fixtures).
- AFTER state ~06:36: all 10 routes 200 text/html; offer-a page still carries `action="https://submit-form.com/xRuzB3IVL"`; offer-b carries `twkw2eee6` with `_redirect .../offer-b/thank-you?form=offer-b-lead&variant=main`.
- Evidence artifact: `implementation/ac13-evidence/` (`workers-prep.json`, `hub-check.json`, `unchanged-output.json`, `workers-bring-up.json`, `workers-go-live.json`, three DONE logs, `offers.yaml`, final `deploy.yaml`). No secrets inside (IDs/shas/timestamps/route statuses only; form IDs are public by design).

### Slow-run repairs (leaf code only, each with fail-first test)

1. `80362589a` specRoot off-by-one: `specRootForConfig` went up 3 levels (returned `<spec>/workspaces`) instead of 4 (`<spec>`), so join prep looked for the registry and intake artifacts under `workspaces/shared/...` (ENOENT on the real run). U9's tests had codified the buggy path. Fail-first: helpers repointed to the design location → 3 join-prep tests red with the production ENOENT → one-line fix → 195/0.
2. `62e214d46` deployments envelope: real `GET /workers/scripts/{name}/deployments` returns `{result: {deployments: [...]}}`, but `listDeployments` assumed a bare array → `deployments.filter is not a function` on the real bring_up. Recorded the real response as `test/fixtures/workers-deployments/response-2026-09-30.json` (date + capture command + redacted emails, per the standing chain-trigger rule); fetch stub now returns the envelope → bring_up tests red with the production TypeError → parser fixed (reads `.deployments`, projects `{id, created_on}`, halts with observed keys otherwise) + replay-loader test added → 196/0.

### Wall times (this criterion)

- Bring_up #2 ~4 min; go-live #2/#3 ~2 min each; join prep ~4 min (two builds + Chromium); join bring_up ~7 min (build wait + checks); join go-live ~2 min; full deploy-core file 1m15s per run; gate proof ~3 min.

## Repeated pass 2026-09-30T05:18Z

Re-dispatched to implement with no new inputs. Verified: worktree clean at same head `6ce316beb`, `.spec/workspaces/` still only seo/website, no `deploy.yaml`, no `offers.yaml`, no `integrations/offers/*/form-access-key.txt` anywhere under `.spec`, no `deploy-accounts.yaml` in the checkout. Automated evidence in this report (from this same head) stands; no code changed so no check rerun. AC13 blocker unchanged; failing again with the same reason.

## Operator inputs received 2026-09-30 (AC13 unblocked)

The operator supplied the hub, both form IDs and approval for the seat to build the test site itself. See `design.md`, section "Operator inputs for criterion 13". The seat creates the test workspace, the `offer-a` form intake file (`xRuzB3IVL`) and the `offer-b` one (`twkw2eee6`), builds and deploys a minimal one-offer site on `Tamdoma/offer-test-hub` / Worker `offer-test-hub` / `offer-test-hub.tamdoma.ai` / branch `main` through this leaf's create flow, then runs the real join for `offer-b`, including the push. Missing artifacts are no longer a blocker: creating them is this pass's work.

## Check-fix repair (2026-09-30)

Before: `62e214d468e5518fb52a7710ec79e7c375843562`. After: `3700a59e1016b0faa93a512349859ec0ff372b1c`. Worktree clean, all 7 repair worktrees removed.

Repaired review-A F1 plus review-B F1-F10 in 3 worker waves (briefs `implementation/repair-{R1,R5,R4b,G1,R7,D1,R6}.md`, plan check-fix notes hold the approaches):

- Wave 1: R1 `295e41f57` (B-F1 privacy reservation + B-F8 endpoint extensions + fixtures), R5 `879a4efb9` (A-F1 + B-F10 blueprint sentences), R4b `1cfad73f6` (B-F9 doc + fixtures to entry keys).
- Wave 2: G1 `78d10a4d0` (B-F5 origins, B-F6 relative needles, B-F9 gate keys, B-F7 `knownRoutes` + fixtures 13/14/15 + 09/01 rework), R7 `de628ae58` (B-F3 `--offer-slug` checker support + tests).
- Wave 3: D1 `a220cec34` (B-F4 head recheck + B-F7 prep pass-through + sequenced-head/notBuilt/deletion tests + G1 `formKeys` test fix), R6 `3700a59e1` (B-F2 finalize/media scoping + media-bearing fixture).

Verification at after-head: `deploy-core.test.ts` 202/0 (1m56s); unchanged-output fixtures 15/15; offer-reservation/scoping/forms/privacy runners green; `test:font-delivery` 13/13; `hooks:verify` green; `skills:scan` compliant; `hooks:typecheck` clean; `contracts:verify` ok; `hooks:parity` 17/17. (D1's worktree showed the known worktree-local `prep review files` tsc flake; it does not reproduce on the lane.)

Live re-verification of the repaired paths at final code (scratch `.temp/ac13`, restored byte-identical afterward; AC13 artifact copies untouched): join bring_up re-run green (same deployment, recheck passed, 10x200), join go-live re-run green (10x200), join prep re-run green on the real pair (836cc48 vs f3378bf) with key-corrected scratch offers (gate pass, 7 routes, 0 diffs, `notBuilt []`, hub 5/5, site untouched). A full third-offer re-join would need a new operator-supplied form ID and was not run; the repaired deltas are covered by the re-runs above plus fail-first tests.

## Check-fix repair round 2 (2026-09-30)

Before: `3700a59e1016b0faa93a512349859ec0ff372b1c`. After: `6908d25f4297adcaeb0f5884e5cf6a6297fb0689`. Worktree clean, all 4 repair worktrees removed.

Repaired B's re-check blockers (F2/F3/F6 continued, F11/F12/F13 repair-introduced) in 2 worker waves (briefs `implementation/repair2-{G2,R7b,D2,R6b}.md`, plan check-fix notes round 2 hold the approaches):

- Wave 1: G2 `f23aeb881` (F12 scoped substitution, F13 `_redirect`-only keys, F6 `../` needles + fixtures 16/17/18/19), R7b `190683bae` (F3 merged root+scoped font inventories + tests).
- Wave 2: D2 `e3bfbc63f` (F11 `optional_routes` end to end + both-privacy tests through real reservation and real phase readers), R6b `7f5abdcc4` (F2 `_shared` provisioning scope + delegated fixture model).
- A-direct `6908d25f4`: fixture runner merges `optional_routes` like `declaredAdditionsFor` (integration gap between D2 and G2; runner was 18/19, now 19/19).

Verification at after-head: `deploy-core.test.ts` 209/0 (2m07s); unchanged-output fixtures 19/19; offer-reservation/scoping/forms/privacy runners green; `test:font-delivery` 15/15; `hooks:verify` green; `skills:scan` compliant; `hooks:typecheck` clean; `contracts:verify` ok; `hooks:parity` 17/17.

Live re-verification at final code: join prep re-run green on the real pair with key-corrected scratch offers (gate pass, 7 routes, 0 diffs, `notBuilt []`, hub 5/5, site untouched); scratch restored byte-identical afterward. Bring_up/go-live re-runs skipped this round: the AC13 pair carries no `optional_routes`, so the D2 smoke delta has no live trigger, and the bring_up/go-live mechanics were re-proven at round-1 head.

## Check-fix repair round 3 (2026-09-30, self-repair)

Before: `6908d25f4297adcaeb0f5884e5cf6a6297fb0689`. After: `1fb1934dcaf66965ebd19604f860b5851fa20bd9`. Final allowed round (`fix_rounds: 3`), so A repaired directly without workers. Worktree clean.

Repaired B's round-2 re-check blockers (F3/F12/F13 continued, F14/F15 repair-introduced) in one commit `1fb1934dc` (F15 prep evidence + smoke partition + reader tests + doc touch; F12 scoped substitution + F13 comment skipping + F14 inline-style urls + fixtures 20/21/22; F3 all-offers inventory + merged selftest). Fail-first evidence is B's documented red repro for each finding on the prior head.

Verification at after-head: `deploy-core.test.ts` 215/0 (2m26s); unchanged-output fixtures 22/22; offer-reservation/scoping/forms/privacy runners green; `test:font-delivery` 15/15; `hooks:verify` green; `skills:scan` compliant; `hooks:typecheck` clean; `contracts:verify` ok; `hooks:parity` 17/17; migrate typecheck shows only the 3 pre-existing sibling-skill errors.

Live re-verification at final code: join prep re-run green on the real pair with key-corrected scratch offers (gate pass, 7 routes, 0 diffs, `notBuilt []`, hub 5/5, new `emitted_optional_routes: []` field present in real evidence, site untouched); scratch restored byte-identical afterward.

## Check-fix repair round 4 (2026-09-30)

Before: `ec7d2a3f4b88d90ddd06c96e1f14dcdb551721d1`. After: `346c919335ac6e59d3848d909c3eb324ff756e22`. Worktree clean, the 1 repair worktree removed.

Repaired B's operator-repair re-check residuals (F12 keywords-in-strings, F16 method-spelling list) in one worker unit (brief `implementation/repair3-G3.md`, plan check-fix notes round 4 hold the approach; F16 follows the operator's all-literals rule from the dispatch note): G3 `346c91933` (script masker + all-literal loader args + `Request` + fixtures 25/26). Red-green proven per fixture (25/26 wrong verdicts pre-fix, correct post-fix).

Verification at after-head: `deploy-core.test.ts` 220/0 (2m47s); unchanged-output fixtures 26/26; offer-reservation/scoping/forms/privacy runners green; `test:font-delivery` green; `hooks:verify` green; `skills:scan` compliant; `hooks:typecheck` clean; `contracts:verify` ok; `hooks:parity` 17/17.

Live re-verification at final code: join prep re-run green on the real pair with key-corrected scratch offers (gate pass, 7 routes, 0 diffs, `notBuilt []`, hub 5/5, site untouched); scratch restored byte-identical afterward.

## Check-fix repair round 5 (2026-09-30)

Before: `346c919335ac6e59d3848d909c3eb324ff756e22`. After: `741503e845db9e021e441994adf31cb0d5fb1f31`. Worktree clean, the 1 repair worktree removed.

Repaired B's round-4 re-check residual (F12 nested templates; F16 resolved) in one worker unit (brief `implementation/repair4-G4.md`, plan check-fix notes round 5 hold the approach): G4 `741503e84` (nesting-aware mutual-recursion masker + fixture 27 with B's exact repro, red pre-fix / green post-fix).

Verification at after-head: `deploy-core.test.ts` 218 green + 3 browser-crash timeouts (fixtures 03/14/18) in one loaded full-file run, with all 3 green in isolated re-runs (5s each) — environmental flake under parallel load plus system-wide `/tmp` inode exhaustion (1M/1M used, mostly other agents' scratch; only this leaf's 2 orphaned gate trees removed, concurrent runs untouched; `TMPDIR` pointed at repo scratch for the reruns). Gate fixtures 27/27; offer-reservation/scoping/forms/privacy runners green; `test:font-delivery` green; `skills:scan` compliant; `hooks:typecheck` clean; `contracts:verify` ok; `hooks:parity` 17/17. (`hooks:verify` re-run skipped: no hook, skill-shape, or contract surface changed this round; last full verify green at the parent head.)

Live re-verification at final code: join prep re-run green on the real pair with key-corrected scratch offers (gate pass, 7 routes, 0 diffs, `notBuilt []`, hub 5/5, site untouched); scratch restored byte-identical afterward.

## Check-fix repair round 6 (2026-09-30, self-repair per operator note)

Before: `741503e845db9e021e441994adf31cb0d5fb1f31`. After: `e4a452b75b9ba980069002df03b0b0372fef4834`.

Repaired B's round-5 re-check residual (F17 regex-in-hole; F12-nested resolved) by replacing the hand-written script masker with `@babel/parser` AST spans per operator direction (no new dependency: already in root package.json, loaded via `createRequire` exactly like the sitemap check; the playwright static-import rule does not apply to babel): `e4a452b75` (loader-call args incl. all literals, import/export specifiers, `.src` subtree literals; regex/string/template/comment content never yields spans; unparseable scripts compare literally; fixture 28 with B's exact repro). My earlier operand-tracking sketch in this same pass was discarded uncommitted in favor of the operator design.

Verification at after-head: `deploy-core.test.ts` 218 green + 4 browser-crash timeouts (fixtures 08/10/13/18) in one loaded full-file run, with all 4 green in isolated re-runs — same environmental flake signature as round 5 (parallel load plus system-wide `/tmp` inode exhaustion; `TMPDIR` pointed at repo scratch). Gate fixtures 28/28; 12 AST probes through real capture/comparison green (import-in-string, nested-template, regex-content, PROPFIND, member-call, src-ternary, unparseable identical/differs, static-template, export-default, commented URL, import rename); `skills:scan` compliant; `hooks:typecheck` clean; `contracts:verify` ok; `hooks:parity` 17/17; migrate typecheck shows only the 3 pre-existing sibling-skill errors.

Live re-verification at final code: join prep re-run green on the real pair with key-corrected scratch offers (gate pass, 7 routes, 0 diffs, `notBuilt []`, hub 5/5, site untouched); scratch restored byte-identical afterward.
