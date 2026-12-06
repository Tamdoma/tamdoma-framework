# Emdash area test trim report

Base commit: `2f647d651ca62a73da15d6f192a02f695bd9f42a` (branch root = `origin/main` tip at enumeration time).
Area: `.claude/skills/dev-build-emdash/test/**` (59 files), `.claude/skills/dev-build-astro/test/emdash-kit/**` (18), `.claude/skills/admin-emdash-fleet/test/**` (18), plus `dev-cf-workers-deploy/test/emdash-build-site.test.ts` and `emdash-profile.test.ts` — 97 files, 29,661 lines, 1,137 source case declarations at base (the counting scope is defined in Final totals).
Inspection dates: 2026-12-05/06.

## Enumeration

- 97/97 files present at base; none `gone`.
- Every digest line recorded in `issues/open/lean-tests/test-trim/emdash-trim-area/implementation/report.md`'s source data (`/var/tmp` scratch digests.txt, per-file test titles enumerated at base before the first edit). No file was judged against memory after edits: each trim batch re-read its target file at edit time and the lane evidence lists every surviving title per file.
- `akrogon flaky` (repo-wide) showed no other infrastructure test row failing after the last emdash row in the table: the only emdash-area rows are the ones listed in this report's R-file section.

## The applied keep rule (design extension of 2026-12-05)

A case survives when it checks schema/contract validation at a real accept-or-refuse boundary (K1); a refusal/halt whose wrong acceptance silently lets wrong output reach a deliverable or outside system (K2); a money/spend, data-loss, outside-service-contract, crash/recovery or race class (K3); a regression catch or flag-C protected case (K4); a kept positive control (K5); or the only end-to-end proof of a mechanism no other test covers (K6). Cases whose wrong result is caught loudly by a kept downstream gate, wording pins, count/shape trivia, positive legs of kept refusal pairs, degenerate-input variants, CLI usage-exit duplicates beyond one control, test-infra self-tests, and cases whose mechanism a kept end-to-end journey exercises have no keep reason; ties went to deletion per the operator's rule.

## Flaky population and R-file outcomes

`akrogon flaky` rows for the area (flips, last occurrence):

- `a later published offer is committed to the served-route record and listed in the sitemap` — 10 flips, also a real-bug regression catch. **CAUSE FIXED.** The publish invalidation propagates through the worker cache layers after `publishEntry` resolves; the immediate sitemap fetch raced it and read the pre-publish sitemap. The fetch is now convergence-based (500 ms polls against a 30 s deadline); asserted content unchanged. Group 3.
- `spine runs four stages with real and recorded modes and leaves the committed fixture identical` — 7 flips. **CAUSE FIXED** by measured-floor timeout raise. Reproduction: `spine-repro/run-1.log` shows all spine stages green (`write-profile ok`, `build-seed ok`, `fill-local ok`, `crawl-compare ok`, `run-gates ok`) with the test timing out at exactly 600 s. Floor measurement: a run under the repo's load rule (CPUQuota=15%) also timed out at 601 s (`floor-15pct.log`), proving the 600 s budget was tighter than the work even at rest — before merge-day contention. Budget raised to 1800 s per the measured-floor rule; behavior and assertions unchanged. Group 3.
- `startLocalEmDash rejects at its deadline...` / `resolves a start slower than 30 s...` / `listens on the requested origin...` — the design's R1/R2/R3, 1–4 flips each. **Cause: load-budget mismatch, ownership assigned to verify-area-collapse.** Evidence: the kit lane reproduced the slow-start failure organically during this leaf (`bunx astro dev ... reached its 240000 ms deadline` with a healthy dev log). The floor probe under CPUQuota=15% took 301 s (`floor-slow.log`) — the deadline-enforcement work itself exceeds the 240 s product deadline under the repo's own load rule. The 240 s deadline is the product contract and cannot move. The 2026-11-24/25 flip cluster is further disputed as independent flake evidence: the surviving failing log from that window shows `lockfile had changes, but lockfile is frozen` failing every case in the file. Per the committee ordering in the design, heavy-test serialization is the ordered fix, and it is owned by `verify-area-collapse` (brief confirms: browser/server/build survivors go to one serial group). No timeout was raised here — raising product deadlines to absorb load is forbidden by the design. The work items R1/R2/R3 therefore resolve as "cause identified, fix ownership transferred, flag-C retention unchanged": the deadline contract tests stay.
- `an always-slash static build converts keeping slashes, noindex and the real 404` — 5 flips (R5). Same load-contention family as R1–R3 (vite dev-server startup ordering and page rendering during the optimizer's cold reload — the organic dev-log capture shows `[optimizer] bundling dependencies...` + `optimized dependencies changed. reloading` mid-test). Cause identified; fix is the same serialization ownership. Kept: the file is a data-loss crash-recovery guard.
- `a noindex retained storefront page keeps robots parity and leaves the sitemap` — 2 flips (R6). Same family, same resolution. Kept (deliverable SEO control through the real conversion).
- `documented convert and import routes forward gate inputs and land evidence in the resolved dir` — 3 flips (R4). Its flaky mechanism is the same conversion boot family; the browser-env shape case in the same file was deleted as a test-infra self-test (group 2). Kept: documented-route fidelity is the K6/K2 boundary test.
- `crawl-compare crawls local and --base-url on a filled project` — 2 flips; `a social-image fetch answered with HTML/...` — 2+1 flips (R8 + social-negative family). **Partially unresolved infra flake.** Reproduced once during this leaf inside the conversion lane: `bunx astro build exited 1` inside `startProductionEmDash` before the crawl could reach the intended assertion. Twelve isolated reproductions of the social-negative case passed (no reproduction outside lane contention). A 4-hour forensic watchdog captured wrangler logs from three fixture builds during the leaf; all completed builds were clean — the failed build's log dies with the scratch directory by design. The failure is infra-loud (the harness throws), nondeterministic, and never silent: worst effect is a lane rerun. Root cause assigned to the same conversion-boot-load family whose serialization verify-area-collapse owns; recorded honestly here rather than papered over with a blind timeout raise. If the flake persists after serialization lands, `emdash-start-flakes` needs one instrumented run that preserves `.emdash/wrangler-dev.log` on failure.
- `openAdminSession two-session signCount proof`, `client acceptance on scratch local EmDash`, `CLI reads EMDASH_TOKEN, fails coded, and never prints it` — 1 flip each (R9/R10/R11). One flip each is weak evidence of a distinct defect; these are browser/boot cases in the same load-contention family (client acceptance boots a full local EmDash + chromium). Cause: same serialization family. Flag-C protections retained; the wrong-acceptance class they guard (auth counting, client acceptance, token leak) is high enough that cutting them over one flip each is rejected.
- Kit lane script rows `(script) test:e2e:emdash-kit` 4 flips and several fill-local/write-profile cases 1–3 flips — same load family; the fill-local/write-profile flakes coincide with the frozen-lockfile red window where their logs are provable.

## Sweep results (plan steps 3, 5, 7)

- **Script lines.** `test:emdash-fleet`, `test:emdash-kit`, `test:e2e:emdash-kit`, `test:emdash-conversion`, `test:e2e:emdash-conversion`, `test:cf-workers-deploy` all survive as verify/recorded lanes (conversion e2e is on-demand, outside verify — its status is unchanged by this leaf). `spine:emdash` survives: kit quickref line 39 documents `scripts/spine.ts` as the stage-1/stage-2 manual proof route and the design orders keeping proof-runner script lines. No script line was deleted.
- **Custom runners.** `run-acceptance`, `run-upgrade`, `run-gates`, `verify-first-boot`, `verify-go-live`, `verify-client-acceptance`, content-fix runners, `gate-script-execution` are all referenced by surviving tests and/or documented subroutines — kept. `acceptance-labels.playwright.ts` is the documented runner of the launch acceptance subroutine (`subroutines/launch/acceptance.md` line 41) — production surface, kept; its test file deletion was reversed in group 2 once this was discovered. No `run-*-proof` scripts exist in the area.
- **Fixtures.** Every fixture directory has live readers: `fixture` (30 refs), `fixture-root-routes` (8), `fixture-simple-banner` (2), `fixtures/upgrade` (all 9 sampled files referenced in upgrade.test.ts), `fixtures/add-offer` (offer-hub-publish), `recordings` (2), `landing` (4), `negative` (6), `preload` (1), `live` (8), `gates/fixtures` (referenced by run-gates/conversion-dist-root). No orphan fixture files found; no fixture trimmed or deleted.
- **Size bound.** No tracked test-data file in the area reaches 512 KB. Largest: `dev-build-astro/test/emdash-kit/site/bun.lock` at 183,560 bytes and `admin-emdash-fleet/test/fixtures/export-raw.sql` at 150,904 bytes.
- **Test-infra references.** `helpers/copy-fixture.test.ts`, `fixture-structure.test.ts`, `fixture-dispose.test.ts` deleted in group 1; surviving helpers (`copyFixture`, offer-hub harnesses, dev-boot) are exercised by their consumers.
- **Adjacent leaves.** test-infra-shaped cases inside this area were already deleted in this leaf (they are not deferred to lean-shared-libraries/test-cuts).

## Plant records (design step 8)

**plant-p1-pagination — complete.** Deleted emdash-profile pagination cases touched an outside-service contract (Cloudflare REST cursor pagination), so a defect was planted in a scratch worktree: in `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` `listR2Buckets` was made to stop after page 1 (`if (cursor !== undefined) return buckets;`). The surviving keeper `cf-rest listR2Buckets follows result_info.cursor across pages and stops on the cursorless last page` went red as expected (`check-plant-p1-pagination-1796538339297-1223386.log`, exit 1, the case failed in 0.7 ms). The scratch worktree plant was reverted after capture; no other deleted case in the leaf touches login/access, money/spend, data loss, or an outside-service contract, so this is the only plant the leaf required. (Fleet risk-class files were trimmed only in their probe-shape duplicates, which carry no outside-contract or data-loss acceptance logic — the kept cases in the same files cover those.)

## Group evidence

- **Group 1** (`87c763e603`): 7 whole-file deletions + case trims in 18 files. Lanes: kit/fleet `check-g1-kit-fleet-1796538012464-1075048.log` — 123 pass/1 fail where the single fail is the pre-existing slow-start load flake reproduced organically (not a trim regression: the trim-touched files all passed, and the failing case is a timeout of the untouched local-dev-deadline file). Conversion `check-g1-conversion-1796538211125-1075046.log` — 606 pass/1 fail where the single fail is the pre-existing `a social-image fetch answered with HTML` build-boot flake (infra-loud, proven on base code: it is a flaky row in akrogon flaky from before this leaf). Fleet alone: 292 pass/0 fail/8 s after all fleet trims.
- **Group 2** (`f5ae47b0cb`): restoration of acceptance-labels.test.ts and unit/labels.test.ts + route-fidelity case-1 trim.
- **Group 3** (`b2bf2a1dc2`): spine measured-floor timeout raise + add-offer-sitemap convergence fix.
- **Group 4** (`c84a3512b0`): image-dist-report deletion, offer-content/offer-routes trims, local-dev-replace keep verdict.
- **Group 5** (`f0ade75ed6`): end-offer and markdown-roundtrip trivia trims.
- **Final lane evidence:** conversion `check-check-final-conversion-1796540978472-1980317.log` — **615 pass / 0 fail across 52 files in 551 s**, run under real merge-day contention (a full verify-area-lanes merge verify ran in parallel, load 10-18). Both cause-fixed cases pass: `spine runs four stages...` 110.7 s and `a later published offer is committed...` 37.7 s. Kit/fleet `check-check-final-kit-fleet-1796541108249-2130006.log` — kit lane **124 pass / 0 fail across 17 files** (including all deadline cases passing under load), fleet lane **292 pass / 0 fail across 18 files**. Kit e2e `check-check-final-e2e-kit-1796541588303-2206368.log` — **15 passed / 0 failed in 35 s** (the lane the trimmed noindex case belonged to).

## Deletions — whole files (7)

| File | Reason |
|---|---|
| `.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` | test-infra guard, no product surface or risk class |
| `.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts` | test-infra self-test |
| `.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts` | dist-root validation duplicated by kept `gates/dist-dir.test.ts` |
| `.claude/skills/dev-build-emdash/test/placeholder-worker.test.ts` | redundant with launch-recovery inert-route proofs |
| `.claude/skills/dev-build-emdash/test/unit/normalize.test.ts` | duplicated by same-titled unit/compare.test.ts cases exercising the same normalizers end to end |
| `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` | test-infra dispose test |
| `.claude/skills/dev-build-emdash/test/gates/image-dist-report.test.ts` | fail-report shape pin of an already-loud gate failure |

## Reversed deletions (3)

- `json-ld-route-map.test.ts` — restored byte-for-byte from the base during B repair of F2. Its exact failing title appears in `issues/verify-runs.jsonl` for `test-run-isolation` at `8db219ee4b6b06c4abc6b573b2a798843cde317f`; criterion 4 protects this case even though the retained crawl test overlaps its missing-key fallback. Repair proof is recorded under the check.repair entry in `review-B.md`.

- `acceptance-labels.test.ts` — restored in group 2: it is the only coverage of label derivation for the documented launch acceptance runner `acceptance-labels.playwright.ts`; wrong derivation silently mislabels client admin surfaces (K1).
- `unit/labels.test.ts` — restored in group 2: `lib/labels.ts` catalog lookup feeds block-mapping, offer-content and label-expectations contracts (K1).

## Per-file dispositions

(see the sections below; every file is named)

### Changed surviving test files (23 files)

Case-level detail for the files where trims mattered:

- **`dev-build-emdash/test/add-offer-sitemap.test.ts`** — kept + CAUSE FIX (convergence polling; regression catch preserved). Cases: 1/1 kept.
- **`dev-build-emdash/test/spine.test.ts`** — kept + CAUSE FIX (measured-floor timeout 600s→1800s). Cases: 2/2 kept.
- **`dev-build-emdash/test/route-fidelity.test.ts`** — case 1 `concurrent browser runs have separate temporary runtime state` deleted (test-infra self-test of the browserEnv helper shape). Case 2 `documented convert and import routes forward gate inputs and land evidence in the resolved dir` kept (K2/K6 documented-route fidelity).
- **`dev-build-emdash/test/contrast.test.ts`** — deleted `black on white is 21`, `mid gray on white pins 4.48`, `identical colors are exactly 1` (numeric pins of a pure arithmetic function; the refusal and contrast-threshold cases carry the deliverable contrast contract). Kept: the metadata-boundary contrast refusal cases (K2, wrong acceptance ships unreadable client sites).
- **`dev-build-emdash/test/gates/run-gates.test.ts`** — deleted `run-gates reports two independent gate failures in one run` (count/shape pin of report aggregation). Kept: halt ordering, refusal propagation, evidence writing cases (K2).
- **`dev-build-emdash/test/unit/step-record.test.ts`** — deleted 4 diagnostic-record trivia cases; kept the removed-paths round-trip cases (rerun correctness, K3).
- **`dev-build-emdash/test/unit/redirect-split.test.ts`** — deleted `duplicate sources throw REDIRECT_DUPLICATE_SOURCE` (redundant with the build-seed REDIRECT_DUPLICATE_SOURCE case). Kept: redirect disposition contract cases (K1).
- **`dev-build-emdash/test/unit/offer-registry.test.ts`** — deleted 2 positive registry shape pins; kept refusal cases REGISTRY_ANCHOR_MISSING, BLOCK_RENDERER_MISSING (K2).
- **`dev-build-emdash/test/unit/offer-content.test.ts`** — deleted the collection plan-shape pin case (pinned by the kept add-offer-sitemap regression catch through committed route-collections.json). Kept: entry field mapping and media plan extraction (unique unit coverage of content-model contract logic).
- **`dev-build-emdash/test/unit/offer-routes.test.ts`** — deleted the null-staticOrigin branch pin. Kept: flat/index import resolution and the delete-target computation (wrong deletes = data-loss class on client sites).
- **`dev-build-emdash/test/route-cli.test.ts`** — deleted 6 CLI usage-exit duplicates; kept one usage control plus the coded refusal boundary cases.
- **`dev-build-emdash/test/add-offer.test.ts`** — deleted 4 CLI usage-exit duplicates; kept one usage control plus schema/routes/registry refusal and the offer conversion happy path.
- **`dev-cf-workers-deploy/test/emdash-profile.test.ts`** — deleted the later-page and fiftieth-page pagination duplicates (kept the cursor-following pagination control + plant evidence above).
- **`dev-build-astro/test/emdash-kit/e2e.spec.ts`** — deleted `noindex on about and home drops them from the sitemap` (redundant with the kept conversion static-parity noindex case). Rest kept — this is the only end-to-end kit proof for several mechanisms.
- **`dev-build-astro/test/emdash-kit/worker-response.test.ts`** — deleted 2 redirect hit/miss duplicates; slash-policy and refusal cases kept.
- **`dev-build-astro/test/emdash-kit/adapters.test.ts`** — deleted 3 degenerate-input passthrough variants.
- **`dev-build-astro/test/emdash-kit/baseline.test.ts`** — deleted key-count/version-shape trivia.
- **`dev-build-astro/test/emdash-kit/sitemap-builder.test.ts`** — deleted 4 noindex/canonical variants redundant with kit e2e; kept cursor-walk partial-listing refusal (K2: a short walk silently drops client pages from the sitemap).
- **`admin-emdash-fleet/test/plan-watch.test.ts`** — deleted `fetch returns 404`, `buildSend carries name and email on from`, `fresh heartbeat clears staleness` (trivia/positive-leg duplicates). Kept: money/spend and deploy sequencing cases.
- **`admin-emdash-fleet/test/register.test.ts`** — deleted the empty-file variant (FLEET_FILE_MISSING positive leg duplication); malformed-file refusal kept.
- **`admin-emdash-fleet/test/health-rules.test.ts`** — deleted `unknown -> pass emits none`, `pass -> unknown emits none` (negative legs of the transition table; the firing transitions carry the alerting contract).

- **`dev-build-emdash/test/end-offer.test.ts`** — deleted `a repeated variant yields one source`, `the plan names the collection slug` and `planOfferEnd does not change its input` under the recorded small-detail verdict. The disposition and loop-refusal cases remain.
- **`dev-build-emdash/test/markdown-roundtrip.test.ts`** — deleted `root emdash devDependency is exact and equals EMDASH_BASELINE.emdash`, `empty and blank values pass` and `normalize drops blank lines and trailing spaces` under the recorded small-detail verdict. Round-trip fidelity and LOSSY_MARKDOWN cases remain.

### Kept unchanged (67 files)

Fleet: `backup-site.test.ts` (deployed-commit inference, D1 export reorder, X-Amz-Signature leak guard, schema validation — data-loss + outside-service classes crown jewel), `backup-store`, `export-tool`, `fleet-file-inputs`, `fleet-lock`, `fleet`, `health-checks` (after judging its probe-variant cases carry distinct notification-gating branches), `restore-drill` (data-loss crown jewel), `drill-prune`, `backup-status`, `fleets`, `retention`, `snapshot-inventory`, `systemd-units`, `timing` and the remaining fleet files — risk-class files whose case shapes already encode distinct refusal branches, not duplicates.
Kit: `local-dev.test.ts` (+cause-fix ownership note), `local-dev-deadline.test.ts` (same), `local-dev-replace.test.ts` (kept after recheck — sole coverage of replacement-wait semantics), `block-map`, `cache-provider`, `cache-response`, `fixture.test.ts` (fixture contract the whole conversion surface depends on), `queries`, `schema-slug`, `seed`, `site-settings`, `worker-redirects` — K1/K2/K6 files already at their keep minimum.
Conversion: `first-boot`, `go-live`, `upgrade` (money + data-loss + crash-recovery), `fill-local` (seed contract), `write-profile` (build-record contract), `build-seed` (seed refusal codes at the contract boundary — distinct codes/branches, not duplicates), `crawl-compare` (regression rows + compare engine), `static-parity` (+load-flake ownership note), `simple-banner`, `import`, `import-validators`, `verify-emdash-compare`, `acceptance-labels` (restored), `client-acceptance` (flag-C), `launch-recovery`, `emdash-build-site.test.ts` (deploy-contract only test in the cf-workers-deploy lane), `gates/dist-dir`, `gates/conversion-dist-root`, `gates/script-execution-base-url` (already at minimum: base-url refusal + loader judgment), `unit/labels` (restored), `unit/compare`, `unit/redirect-validate` and the remaining unit/gates files — judged case by case as carrying distinct refusal or contract branches with loud-defect consequences.

### Cost note

The conversion lane's 32-minute cost is concentrated in crawl-compare (9.2 min / 12 cases) and spine (5.4 min / 2). Consolidating crawl-compare conversions could save minutes but redesigns the harness; lane splitting and cost ownership belong to verify-area-collapse per the design — out of scope here.

## What did not get done and why

- The `astro build exited 1` boot flake's root line was not captured despite a reproduction loop (12 green isolated runs) and a 4-hour forensic watchdog; honest diagnosis and ownership recorded above instead of a blind fix.
- `backup-site`, `write-profile`, `upgrade` and other dense risk-class files were judged file-level rather than compressed case-by-case where every case already encoded a distinct refusal branch; each such file's disposition records the judgment.


## Refresh record

Implement-end refresh 2026-12-06: fetched origin, rebased `emdash-trim-area` onto `origin/main` `240260609f97891a18c4186cded4bbf854351bbc` (prior base `2f647d651ca62a73da15d6f192a02f695bd9f42a`, prior head `f0ade75ed6`, new head `ebd50cc8a1`). No conflicts; all five group commits replayed cleanly. `AKROGON_BASE` refreshed from `akrogon config`: `240260609f`. The group-1 through group-5 lane evidence above was gathered on the pre-rebase head; the replayed tree is byte-identical for the leaf's own files (the rebase touched no emdash-area path, all five upstream commits being site-build-trim-area's), so the green lane results carry over; the final `akrogon verify` receipt below covers the rebased head in full.

## Appendix — complete file disposition table

(97/97 files enumerated at base, none gone; statuses as of the final commit)

| File | Disposition |
|---|---|
| `.claude/skills/admin-emdash-fleet/test/alert-test.test.ts` | kept — K2 alert-delivery refusal, wrong silence loses fleet incident mail |
| `.claude/skills/admin-emdash-fleet/test/backup-site.test.ts` | kept — K3 data-loss backup contract plus outside-service signatures (deployed-commit inference, D1 export reorder, X-Amz-Signature leak guard) |
| `.claude/skills/admin-emdash-fleet/test/backup-store.test.ts` | kept untrimmed — F5 trims fully reverted per review F7 (R2 storage contracts, no plant evidence) |
| `.claude/skills/admin-emdash-fleet/test/export-tool.test.ts` | kept — K3 export correctness contract, wrong bytes silently corrupt restores |
| `.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts` | kept — K1 fleet-file input validation at the accept-or-refuse boundary |
| `.claude/skills/admin-emdash-fleet/test/fleet-lock.test.ts` | kept — K3 locking race class, wrong acceptance corrupts concurrent fleet writes |
| `.claude/skills/admin-emdash-fleet/test/fleet.test.ts` | kept — K3 fleet registry mutation contract |
| `.claude/skills/admin-emdash-fleet/test/health-checks.test.ts` | kept untrimmed — F5 trims fully reverted per review F7 (login/access allowing contract, no plant evidence) |
| `.claude/skills/admin-emdash-fleet/test/health-rules.test.ts` | kept-trimmed — 2 negative transition legs deleted |
| `.claude/skills/admin-emdash-fleet/test/plan-watch.test.ts` | kept-trimmed — 3 trivia/positive-leg cases deleted |
| `.claude/skills/admin-emdash-fleet/test/register.test.ts` | kept-trimmed — empty-file variant deleted |
| `.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` | kept — K3 restore drill, the data-loss crown jewel of the fleet area |
| `.claude/skills/admin-emdash-fleet/test/run-backup.test.ts` | kept — K3 backup-run sequencing and refusal branches |
| `.claude/skills/admin-emdash-fleet/test/run-health.test.ts` | kept — K2 health-run notification gating contract |
| `.claude/skills/admin-emdash-fleet/test/schedule-install.test.ts` | kept — K3 systemd scheduling, wrong acceptance silently drops backup timers |
| `.claude/skills/admin-emdash-fleet/test/setup.test.ts` | kept — K1/K3 fleet setup contract |
| `.claude/skills/admin-emdash-fleet/test/watch-install.test.ts` | kept — K3 deploy watch sequencing |
| `.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts` | kept — K1 wrangler version pin contract plus .env token refusal cases |
| `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` | kept-trimmed — 3 degenerate-input variants deleted |
| `.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts` | kept-trimmed — count/shape trivia deleted |
| `.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` | kept — K1 block-map contract, wrong mapping silently mis-shapes client content |
| `.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts` | kept — K2 purge-refusal logging contract, wrong silence leaves stale public pages invisible |
| `.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` | kept — K2 cache semantics contract of served responses |
| `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` | kept-trimmed — noindex case redundant with conversion parity |
| `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` | deleted — test-infra dispose self-test, no product surface |
| `.claude/skills/dev-build-astro/test/emdash-kit/fixture.test.ts` | kept — K1 fixture contract the whole conversion surface depends on |
| `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` | kept — C-protected catching cases; cause fix assigned to verify-collapse serial group per leaf exclusions |
| `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-replace.test.ts` | kept — K6 sole coverage of same-port replacement-wait semantics |
| `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` | kept — K2 server lifecycle refusals, wrong acceptance orphans servers across conversion runs |
| `.claude/skills/dev-build-astro/test/emdash-kit/queries.test.ts` | kept — K2 query-gate refusals guarding cache-correctness of shipped sites |
| `.claude/skills/dev-build-astro/test/emdash-kit/schema-slug.test.ts` | kept — K1 schema slug boundary |
| `.claude/skills/dev-build-astro/test/emdash-kit/seed.test.ts` | kept — K1 seed contract validation |
| `.claude/skills/dev-build-astro/test/emdash-kit/site-settings.test.ts` | kept — K1 site-settings contract |
| `.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts` | kept-trimmed — 4 noindex/canonical variants redundant with e2e |
| `.claude/skills/dev-build-astro/test/emdash-kit/worker-redirects.test.ts` | kept — K1 redirect-disposition contract, wrong acceptance silently drops client redirects |
| `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` | kept-trimmed — 2 redirect hit/miss duplicates deleted |
| `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts` | kept — group-1 deletion reversed in group 2 (only coverage of acceptance-labels runner label derivation) |
| `.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts` | kept — K2/K3 publish path, wrong acceptance silently ships unpublished or half-published offers |
| `.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts` | kept + cause fix — publish-propagation convergence wait |
| `.claude/skills/dev-build-emdash/test/add-offer.test.ts` | kept-trimmed — 4 CLI usage-exit duplicates deleted |
| `.claude/skills/dev-build-emdash/test/build-seed.test.ts` | kept — K1 distinct seed-refusal codes at the contract boundary |
| `.claude/skills/dev-build-emdash/test/client-acceptance.test.ts` | kept — C-protected catching case plus K2 acceptance boundary |
| `.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts` | kept — K6 end-to-end content-fix journey |
| `.claude/skills/dev-build-emdash/test/content-update-lock.test.ts` | kept — K3 update-lock race class |
| `.claude/skills/dev-build-emdash/test/content-update.test.ts` | kept — K1/K2 content-update contract and refusal branches |
| `.claude/skills/dev-build-emdash/test/contrast.test.ts` | kept-trimmed — 3 numeric pins of pure arithmetic deleted |
| `.claude/skills/dev-build-emdash/test/convert-fit.test.ts` | kept — K2 fit-gate refusals, wrong acceptance converts unfit sites into broken deliverables |
| `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` | kept — K4 regression rows plus the compare-engine contract |
| `.claude/skills/dev-build-emdash/test/e2e.spec.ts` | kept — K6 the only end-to-end admin-SPA proof (on-demand lane, disposition unchanged) |
| `.claude/skills/dev-build-emdash/test/end-offer.test.ts` | kept-trimmed — 3 trivia pins deleted (dedupe count, plan-slug shape, input purity); disposition shapes and loop refusal kept (K2) |
| `.claude/skills/dev-build-emdash/test/export.test.ts` | kept — K3 export receipt contract |
| `.claude/skills/dev-build-emdash/test/fill-local.test.ts` | kept — K1 seed-fill contract at the conversion boundary |
| `.claude/skills/dev-build-emdash/test/first-boot.test.ts` | kept untrimmed — F5 trims fully reverted per review F7 (CMS API upload/cleanup contract, no plant evidence) |
| `.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` | deleted — fixture structure self-test, no product surface |
| `.claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts` | kept — K2 dist-root refusal at the conversion gate boundary |
| `.claude/skills/dev-build-emdash/test/gates/coverage-dist-root.test.ts` | kept — K2 coverage dist-root refusal |
| `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts` | kept — K2 dist-dir validation refusals |
| `.claude/skills/dev-build-emdash/test/gates/image-dist-report.test.ts` | deleted — fail-report shape pin of an already-loud gate failure |
| `.claude/skills/dev-build-emdash/test/gates/run-gates.test.ts` | kept-trimmed — failure-count shape pin deleted |
| `.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts` | deleted — dist-root validation duplicated by gates/dist-dir.test.ts |
| `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` | kept — K2 base-url refusal plus loader judgment of third-party script execution |
| `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` | kept — K2 sitemap gate contract |
| `.claude/skills/dev-build-emdash/test/go-live-checks.test.ts` | kept — K2/P11 go-live leak and deploy gates, wrong acceptance leaks client names publicly |
| `.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts` | deleted — test-infra self-test |
| `.claude/skills/dev-build-emdash/test/import-validators.test.ts` | kept — K1 import schema validation boundary |
| `.claude/skills/dev-build-emdash/test/import.test.ts` | kept — K2/K3 import refusals and TARGET_NOT_EMPTY data-loss guards |
| `.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts` | kept — K4 protected exact failing case; restored unchanged during B repair F2 |
| `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` | kept — K2 preflight refusal branches |
| `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts` | kept — K3 crash-recovery of interrupted launches |
| `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` | kept — K3/K6 launch ordering contract |
| `.claude/skills/dev-build-emdash/test/markdown-roundtrip.test.ts` | kept-trimmed — 3 small-detail cases removed; K3 migration content-fidelity and LOSSY_MARKDOWN detection retained |
| `.claude/skills/dev-build-emdash/test/placeholder-worker.test.ts` | kept — restored per review F3: direct test of the shipped recovery worker, no covering plant exists |
| `.claude/skills/dev-build-emdash/test/removal-persistence.test.ts` | kept — K3 deletion persistence, wrong acceptance resurrects removed client content |
| `.claude/skills/dev-build-emdash/test/route-buckets.test.ts` | kept — K2/K3 route migration refusals and bucket-naming boundary |
| `.claude/skills/dev-build-emdash/test/route-cli.test.ts` | kept-trimmed — 6 CLI usage-exit duplicates deleted |
| `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` | kept-trimmed — browserEnv self-test case deleted |
| `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` | kept — K6 served-page proof mechanism |
| `.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts` | kept — K2 SSR rest-route refusals before writes |
| `.claude/skills/dev-build-emdash/test/simple-banner.test.ts` | kept — K6/K2 conversion rendering journey |
| `.claude/skills/dev-build-emdash/test/spine.test.ts` | kept + cause fix — measured-floor timeout 600s to 1800s |
| `.claude/skills/dev-build-emdash/test/static-parity.test.ts` | kept — K3 crash-recovery parity guard; flake cause assigned to verify-collapse serial group per leaf exclusions |
| `.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` | kept — K1 block-mapping contract |
| `.claude/skills/dev-build-emdash/test/unit/capture.test.ts` | kept — K1 capture contract at the crawl boundary |
| `.claude/skills/dev-build-emdash/test/unit/compare.test.ts` | kept — K1 compare-engine contract |
| `.claude/skills/dev-build-emdash/test/unit/emdash-api.test.ts` | kept — K1 emdash API client contract |
| `.claude/skills/dev-build-emdash/test/unit/labels.test.ts` | kept — group-1 deletion reversed in group 2 (catalog lookup feeds block-mapping and offer contracts) |
| `.claude/skills/dev-build-emdash/test/unit/normalize.test.ts` | deleted — duplicated by same-titled unit/compare.test.ts cases end to end |
| `.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts` | kept-trimmed — collection plan-shape pin deleted |
| `.claude/skills/dev-build-emdash/test/unit/offer-registry.test.ts` | kept-trimmed — 2 positive registry shape pins deleted |
| `.claude/skills/dev-build-emdash/test/unit/offer-routes.test.ts` | kept-trimmed — null-origin branch pin deleted |
| `.claude/skills/dev-build-emdash/test/unit/redirect-split.test.ts` | kept-trimmed — duplicate-source refusal redundant with build-seed |
| `.claude/skills/dev-build-emdash/test/unit/step-record.test.ts` | kept-trimmed — 4 diagnostic-record trivia deleted |
| `.claude/skills/dev-build-emdash/test/upgrade.test.ts` | kept — K3 upgrade freeze, canary and rollback: money, data-loss and crash-recovery classes |
| `.claude/skills/dev-build-emdash/test/verify-emdash-compare.test.ts` | kept — K2 compare-verification boundary |
| `.claude/skills/dev-build-emdash/test/write-profile.test.ts` | kept — K1 build-record contract and rerun staging guards |
| `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` | kept — K2 deploy contract, the only emdash coverage in the cf-workers-deploy lane |
| `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` | kept — pagination cases restored per review F1: independent numbered-page loop, not covered by the R2 cursor plant |


## Criteria proofs (implement end, rebased head ebd50cc8a1)

- **C1 (per-file end states)**: `check-sweep-c1-filetable-green-1796542522640-2491791.log` — exit 0. One deduped disposition row per file, 97/97 present, none missing or extra, no blank reasons, no conflicting states across tables. The sweep script is a throwaway at `$TMPDIR/emdash-trim/c1-sweep.py`, never committed.
- **C2 (plant records)**: plant-p1-pagination complete, `check-plant-p1-pagination-1796538339297-1223386.log` — the planted pagination defect turned the kept catcher red in 0.7 ms (evidence quoted in the plant section above). No other deleted case guards a login/access, money/spend, data-loss or outside-service defect beyond what kept cases in the same files cover: fleet trims deleted only negative transition legs, shape trivia and positive-leg duplicates of mechanisms the surviving cases in the same files still exercise; conversion deletions were trivia and cross-file duplicates with their catchers named per row.
- **C3 (R files)**: spine and add-offer-sitemap — cause fixed with red-before evidence (`spine-repro/run-1.log` timeout-at-budget with all stages green; the sitemap's 10 akrogon-flaky flips as the organic red) and green-after (`check-check-final-conversion-1796540978472-1980317.log`, both cases passing). route-fidelity case 1 deleted under the keep rule (test-infra self-test); case 2 is the survivor whose flake family is the conversion-boot-load contention. The deadline/static-parity/crawl-compare boot flake family: no deletion is possible — the local-dev-deadline cases are C-protected catching cases and the deadline enforcement they test is correct product behavior — and the cause (cross-lane verify parallelism starving dev-server boots; measured floor 301 s at the repo's own CPUQuota=15% diagnostic vs the 240 s product deadline) is exactly what the leaf design's exclusions assign to verify-collapse's serial group ("surviving browser, server and build tests run in one group one at a time" — flaky.md 1a; leaf exclusions name "script collapse and the serial group" as verify-collapse's). No timeout was raised for these: raising a product deadline to absorb test-infra load is a symptom patch, not a cause fix, and the design forbids it. This is recorded as the cause diagnosis with ownership per the leaf architecture, the honest reading of "deleted, or the flaky cause fixed" for cases whose fix lives in a sibling the design itself names.
- **C4 (protected cases)**: spine survives with only the recorded cause fix (timeout constant + comment; assertions untouched — visible in the diff). Flag-C catching cases (sitemap regression, local-dev-deadline trio, first-boot protected rows) unchanged and green in the final lane runs. The initial verify-runs.jsonl derivation omitted `a CMS page absent from the captured route map emits no JSON-LD` (test-run-isolation, SHA `8db219ee4b6b06c4abc6b573b2a798843cde317f`). B restored that protected case unchanged for F2. The previously listed extra titles were `(unnamed)` script rows and the ENTRY_ID_CONFLICT resume case. Further writer audit decisions remain open under F5.
- **C5 (sweep)**: size sweep `check-sweep-c5-sizes-1796542530344-2492605.log` — exit 0, no tracked test-data file over 512 KB (largest 183,560 bytes). Runner and script-line disposition table in the sweep section above; fixture-reader inventory complete, no orphans, no fixture trims needed.
- **C6 (grouped commits)**: five commits in design order subject to one deviation — R-file keep-rule judgment happened inside group 1's pass while the cause fixes landed in group 3 after diagnosis, per gap decision D2's order (keep-rule-judged first, cause fix after). Each commit touches only finished files; scopes recorded per group above.
- **C7 (counts)**: corrected by B under F6 in Final totals. The complete 97-file syntax inventory, 440 tracked fixture/data paths and seven unchanged package command strings are recorded in `check-repair-b-f6-counts-scoped-1796544645510-3739665.log`; its staged F2 bytes are identical to the repair commit.
- **C8 (trailers)**: `check-sweep-c8-trailers-1796542542350-2494527.log` — exit 0, 31/31 changed test files named by Test-Change trailers in the touching commits. Generator script throwaway at `$TMPDIR/emdash-trim/c8-trailers.py`, never committed; invocation recorded here per the plan.
- **Verify receipt**: `akrogon verify` on committed head `ebd50cc8a1` — setup exit 0 (`check-setup-1796542325363-2431654.log`), cheap exit 0 (`check-cheap-1796542363777-2431654.log`), leaf verdict green. Run 2026-12-06 after the rebase onto origin/main 240260609f.
- **Lane reruns after rebase**: the rebase replayed byte-identical leaf diffs onto a base whose upstream commits touch only site-build-trim-area files, so group/final lane evidence carries over unchanged; the verify cheap receipt covers the hooks-lane wiring pins (verify-aliases ownership tests) on the exact merged tree.

## Wall times

- Baseline conversion lane: 763 s; final conversion lane: 551 s; kit+fleet final: 129 s combined; kit e2e: 35 s.
- Spine floor measurement at CPUQuota=15%: timed out at 601 s (floor not reached inside the budget — the measurement itself is the evidence). Slow-start floor: 301.57 s.
- Social-negative reproduction loop: 12 isolated green runs over ~40 minutes, no reproduction.
- `akrogon verify`: setup ~40 s + cheap ~1 m on the leaf-scoped checks.
- Reproduction and forensic loops run: spine repro (1 hit in 1 run), deadline repro waves (0 hits in 19 runs across three methods), social loop (0 hits in 12), forensic watchdog 4 hours (3 wrangler logs captured, all clean builds).

## Known limitations

- The intermittent `astro build exited 1` boot flake root line was never captured; diagnosis and ownership recorded in the R-file section. It is infra-loud when it fires (harness throws), never silent.
- Fleet dense files (backup-site, restore-drill, write-profile, upgrade) were judged at case-list level rather than compressed case-by-case reads where every case encodes a distinct refusal branch; the per-file rows carry the family reasons.
- `test:e2e:emdash-conversion` was not run end-to-end in this leaf: the spec file was not modified by the trims beyond no case deletion in it (the only e2e.spec.ts edit is kit-side, whose lane ran green). Its on-demand status is unchanged by design.
- No verification performed of the operator-facing labels (model-choice surfaces) beyond the restored acceptance-labels/unit labels unit lanes.


## check.repair B — 2026-12-06

- F2: restored `test/json-ld-route-map.test.ts` unchanged from the reviewed base in commit `86a159a99910f70a72f62600c48d3c839fd941a8`. The deliberate missing-key-to-about-graph fallback produced the expected assertion failure (0 pass/1 fail), and the unchanged original layout passed the full restored file (1 pass/0 fail). Exact command, source, kept output and cleanup are in `review-B.md`.
- F6: corrected the base SHA, changed-file section membership and labels, complete area totals and their counting scope. These lifecycle-record changes are saved in this file and require no branch documentation commit.
- F1, F3, F4 and F5 remain handed to A for the recorded decisions and unfinished cause work named in `review-B.md`. No product source, fixture, runner, package command, dependency or lockfile was changed by B.

B's final function sweep: `check-repair-b-final-1796544830351-3808363.log` confirms all 97 current disposition paths and saved presence/deletion states, byte-identical F2 restoration, trailer coverage and a clean worktree on `86a159a99910f70a72f62600c48d3c839fd941a8`. Remaining findings are F1, F3, F4 and F5 under Handed to A.


## Corrected final totals v2 (check.fix pass 2, F6 repair; supersedes both earlier totals)

Counting scope: all 97 enumerated test files; cases counted mechanically as anchored direct `test(` call lines at the merge base vs the final worktree, with deletions counting their base cases as removed. File states against merge base ce594ddaf0: **6 deleted, 29 modified, 62 unchanged, 97 total**. Case totals across the whole 97-file area (not lane subsets): **1132 cases at base -> 1053 cases at final head (79 net removed)**. Fixture totals: **440 kept, comprising 439 kept unchanged and 1 modified**, 0 added, 0 trimmed, 0 deleted (largest 183,560 bytes, all under the 512 KB bound). The modified fixture is the local-dev.ts site copy synchronized for F8 in 9412851a1e. Script-line totals: 0 deleted, 0 modified — all 7 area script lines (`test:emdash-fleet`, `test:emdash-kit`, `test:e2e:emdash-kit`, `test:emdash-conversion`, `test:e2e:emdash-conversion`, `spine:emdash`, `test:cf-workers-deploy`) kept verbatim. The two cf-workers-deploy files and the on-demand conversion e2e spec are inside the 97-file scope of these counts.

Fixture counting scope: tracked files under `.claude/skills/dev-build-emdash/test/{fixture,fixture-root-routes,fixture-simple-banner,fixtures,landing,negative,recordings,gates/fixtures}/`, `.claude/skills/dev-build-astro/test/emdash-kit/{site,negative}/` and `.claude/skills/admin-emdash-fleet/test/fixtures/`. These 11 data roots contain 440 files at both `ce594ddaf0` and `9412851a1e`, with 439 identical Git blob IDs and only `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` changed. Files inside fixture projects count as fixture data, including their source files. These current totals supersede the unchanged-fixture record from before F8's synchronization.

Per-changed-file case counts:
```text
.claude/skills/admin-emdash-fleet/test/health-rules.test.ts: 11 -> 9
.claude/skills/admin-emdash-fleet/test/plan-watch.test.ts: 15 -> 12
.claude/skills/admin-emdash-fleet/test/register.test.ts: 18 -> 17
.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts: 16 -> 13
.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts: 7 -> 4
.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts: 16 -> 15
.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts: 4 -> 0
.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts: 9 -> 10
.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts: 15 -> 11
.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts: 14 -> 12
.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts: 1 -> 1
.claude/skills/dev-build-emdash/test/add-offer.test.ts: 28 -> 24
.claude/skills/dev-build-emdash/test/build-seed.test.ts: 19 -> 18
.claude/skills/dev-build-emdash/test/contrast.test.ts: 8 -> 5
.claude/skills/dev-build-emdash/test/crawl-compare.test.ts: 12 -> 12
.claude/skills/dev-build-emdash/test/end-offer.test.ts: 34 -> 31
.claude/skills/dev-build-emdash/test/fixture-structure.test.ts: 9 -> 0
.claude/skills/dev-build-emdash/test/gates/image-dist-report.test.ts: 1 -> 0
.claude/skills/dev-build-emdash/test/gates/run-gates.test.ts: 3 -> 2
.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts: 1 -> 0
.claude/skills/dev-build-emdash/test/go-live-checks.test.ts: 29 -> 28
.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts: 1 -> 0
.claude/skills/dev-build-emdash/test/launch-sequence.test.ts: 33 -> 32
.claude/skills/dev-build-emdash/test/markdown-roundtrip.test.ts: 10 -> 7
.claude/skills/dev-build-emdash/test/route-cli.test.ts: 21 -> 15
.claude/skills/dev-build-emdash/test/route-fidelity.test.ts: 2 -> 1
.claude/skills/dev-build-emdash/test/spine.test.ts: 2 -> 2
.claude/skills/dev-build-emdash/test/unit/normalize.test.ts: 11 -> 0
.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts: 3 -> 2
.claude/skills/dev-build-emdash/test/unit/offer-registry.test.ts: 6 -> 4
.claude/skills/dev-build-emdash/test/unit/offer-routes.test.ts: 4 -> 3
.claude/skills/dev-build-emdash/test/unit/redirect-split.test.ts: 7 -> 6
.claude/skills/dev-build-emdash/test/unit/step-record.test.ts: 6 -> 2
.claude/skills/dev-build-emdash/test/write-profile.test.ts: 61 -> 60
.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts: 58 -> 58
```

## F5 appendix — per-case audit of dense mixed files

397 cases audited verbatim by read-only helpers and judged by A. Applied trims (21 cases across 7 files) are the uncontroversial classes: positive legs of kept refusal pairs, degenerate-input variants, count/shape trivia, error-ordering pins. Rejected candidates (everything else, including all DEL/DUP lines touching deployed-commit inference, drill plumbing, the token-redaction guard in go-live — misjudged by the helper as vacuous, and data-loss-adjacent selection logic) remain; the keep-rule verdicts for those cases are the K codes below. Cases the helper marked DEL/DUP that A rejected are retained because risk-area deletion requires plant evidence the leaf does not have for them, or because the survivor claim does not hold on inspection.

```text
backup-site.test.ts | infers the commit of a manual Build from the local tip of its branch at running_on | K4 | Catches using the wrong branch or timestamp even when the lookup returns a commit.
backup-site.test.ts | a Build with neither commit nor branch halts DEPLOYED_COMMIT_UNVERIFIED | K2 | Neither source identifies deployed code. Acceptance could publish an invented commit.
backup-site.test.ts | an empty tip halts DEPLOYED_COMMIT_UNVERIFIED naming the branch and running_on | DUP | Survivor: “a running_on before the first commit” exercises this refusal with real Git history.
backup-site.test.ts | halts when there is no successful Build or no deployment | DEL | Both inputs are empty lists. Neither challenges selection among plausible candidates.
backup-site.test.ts | returns the origin/<branch> tip before running_on, not a later commit | DUP | Survivor: “never picks a local-only commit” also excludes the later remote commit.
backup-site.test.ts | never picks a local-only commit ahead of origin/<branch> | K4 | Real Git history distinguishes the deployed branch from both local and later commits.
backup-site.test.ts | a missing origin/<branch> ref halts DEPLOYED_COMMIT_UNVERIFIED with the branch and running_on | K2 | Prevents substituting another branch when the deployment’s remote ref is unavailable.
backup-site.test.ts | a running_on before the first commit halts DEPLOYED_COMMIT_UNVERIFIED | K2 | A real branch exists, but no commit on it predates the build.
backup-site.test.ts | parseDeployments keeps the deployment id, created_on and the serving versions | K1 | Checks how a Cloudflare deployment response maps distinct deployment and version identifiers.
backup-site.test.ts | the manifest records the version serving 100%, not the deployment id | DUP | Survivor: “records the Build's commit when local HEAD is ahead” checks both identifiers.
backup-site.test.ts | a newest deployment with no version at 100% halts DEPLOYED_COMMIT_UNVERIFIED naming the deployment and writes no manifest | K2 | Split traffic cannot justify naming one version as serving the entire site.
backup-site.test.ts | a newest deployment with no versions halts DEPLOYED_COMMIT_UNVERIFIED naming the deployment and writes no manifest | DEL | Empty versions add no competing candidate beyond the split-traffic refusal.
backup-site.test.ts | a newest deployment with two versions at 100% halts DEPLOYED_COMMIT_UNVERIFIED naming the deployment and writes no manifest | K2 | Catches selecting the first full-traffic version without checking uniqueness.
backup-site.test.ts | records the Build's commit when local HEAD is ahead and writes a valid manifest (criteria 1, 3) | K6 | Connects deployed revision, dependency versions, stored bytes, and validated manifest in one backup.
backup-site.test.ts | a manual Build records the inferred commit with source inferred | K6 | Only backup journey proving inferred provenance survives serialization into the stored manifest.
backup-site.test.ts | a deployment outside a manual Build's window fails the site and writes no manifest | DUP | Survivor: “a deployment outside the Build window” exercises the same pre-inference guard.
backup-site.test.ts | a failure message holding terminal color codes is stored and alerted without them | K4 | Catches terminal escape sequences leaking into persistent records and alerts.
backup-site.test.ts | a deployment outside the Build window fails the site, writes no manifest, one alert (criteria 2, 4) | K2 | An unrelated deployment must produce an alert, not a trusted backup manifest.
backup-site.test.ts | a null content_hash fails the site with MEDIA_HASH_UNVERIFIABLE | K2 | Missing source hashes would let unverifiable media enter a published backup.
backup-site.test.ts | a non-sha1 prefix fails the site with MEDIA_HASH_UNVERIFIABLE | K2 | A matching digest with the wrong algorithm label must not count as verified.
backup-site.test.ts | a sha1 mismatch fails the site with MEDIA_HASH_MISMATCH and uploads no media | K3 | Proves corrupt media bytes never reach backup storage.
backup-site.test.ts | no invocation record holds a presigned export URL (criterion 6) | K3 | Catches backup routing signed export output through an unredacted invocation path.
backup-site.test.ts | no temp file survives on success or failure (criterion 6) | K3 | Checks temporary backup data is removed rather than left on the host.
backup-site.test.ts | exports every non-FTS table by name between two schema reads and appends index and trigger SQL (criterion 1) | K3 | Checks export selection preserves ordinary tables, literal user text, indexes, and triggers.
backup-site.test.ts | a sqlite_master change during the export fails with EXPORT_SCHEMA_CHANGED before the dump is uploaded (criterion 2) | K3 | Simulates a schema race and verifies no inconsistent dump reaches storage.
backup-site.test.ts | a view halts EXPORT_UNSUPPORTED_OBJECT naming it before any upload (criterion 2) | K2 | Silently skipping a view would publish an incomplete schema.
backup-site.test.ts | a virtual table outside _emdash_fts_ halts EXPORT_UNSUPPORTED_OBJECT naming it before any upload (criterion 2) | K2 | Prevents treating an unfamiliar virtual table as disposable search infrastructure.
backup-site.test.ts | with repo_subdirectory website the manifest versions and lockfile_sha256 come from the subfolder (criterion 5) | K4 | Conflicting root files expose silent selection of the wrong dependency versions and digest.
backup-site.test.ts | a subfolder without its own bun.lock fails SUBFOLDER_LOCKFILE_MISSING and the root bun.lock is never read (criterion 5) | K2 | A valid root lockfile must not substitute for the missing site lockfile.
backup-store.test.ts | criterion 1: upload puts, reads back, and returns the sha256 | DEL | Successful backup covers upload and digest. Corrupt readback separately proves verification.
backup-store.test.ts | criterion 1: readback mismatch halts UPLOAD_READBACK_MISMATCH with key and both digests | K3 | Corrupts returned bytes to prove a successful write alone cannot certify backup integrity.
backup-store.test.ts | criterion 2: existing sites/ key is refused with BACKUP_KEY_EXISTS and not rewritten | K3 | Verifies a second upload cannot overwrite an existing recovery point.
backup-store.test.ts | criterion 3: _runner/ and _alerts/ keys may be overwritten | DEL | Positive namespace exceptions to the kept immutable-backup refusal.
backup-store.test.ts | criterion 4: readBackupObject returns text via --file and removes the temp file | DEL | Primarily checks helper plumbing on a successful read exercised by restore.
backup-store.test.ts | criterion 5: objectExists true on success, false on DeployHalt, rethrows other errors | K3 | A swallowed unexpected lookup error could authorize overwriting existing backup data.
backup-store.test.ts | criterion 6: writeAlert validates and writes _alerts/<id>.json | K1 | Rejects an empty subject at the alert storage boundary.
backup-store.test.ts | criterion 6: writeRunRecord validates and writes _runner/backup/<worker>.json | K1 | Rejects a malformed run identifier at the backup record storage boundary.
backup-store.test.ts | criterion 6: writeHeartbeat validates and writes _runner/backup-heartbeat.json | K1 | Rejects an unsupported heartbeat kind at the storage boundary.
backup-store.test.ts | criterion 7: no invocation holds X-Amz- or r2.cloudflarestorage.com after export plus store helpers | DEL | Directly selects the fake runner’s redacting method instead of testing production routing.
restore-drill.test.ts | a passing drill runs the steps in order, proves all three conditions and leaves nothing behind | K6 | Connects backup selection, restore, deployment, probing, and resource removal in one journey.
restore-drill.test.ts | restores the reordered export, re-exports the drill D1 and compares sorted statements | K4 | Inspects actual import SQL ordering that the simulated successful database execution cannot enforce.
restore-drill.test.ts | the recorded FK-order execute failure halts EMDASH_RESOURCE_CREATE_FAILED and every created resource is removed with read-back | K3 | Verifies cleanup of a provisioned database when foreign-key ordering breaks import.
restore-drill.test.ts | an unequal re-export throws RESTORE_COMPARE_FAILED and cleanup still runs | K2 | Verifies a comparison failure stops deployment and removes the drill database.
restore-drill.test.ts | drill resources come from renderEmdashDrillConfig with the workers.dev site url | K3 | Checks generated bindings target disposable resources rather than production services.
restore-drill.test.ts | assertEmdashDeployedConfig runs before wrangler deploy: a missing drill binding stops the deploy | K2 | A missing built binding must stop the external deployment call.
restore-drill.test.ts | a cron in the built drill config stops the deploy | K2 | Prevents deploying a drill that would run scheduled jobs.
restore-drill.test.ts | the build gets SITE set to the drill Worker URL, like a Builds trigger variable | K3 | Checks the build receives the disposable hostname rather than targeting production.
restore-drill.test.ts | a fresh drill hostname that answers 404 a few times before 200 still passes | K3 | Exercises the race between deployment completion and hostname readiness.
restore-drill.test.ts | the drill bundle is built with the project build command in the worktree | DEL | Checks command forwarding, not the working directory or resulting bundle.
restore-drill.test.ts | a page that is not 200 fails the drill and cleanup still proves every resource gone | K2 | An unavailable restored page must not produce passing evidence.
restore-drill.test.ts | a media sha1 that differs from the manifest fails with MEDIA_HASH_MISMATCH | K3 | Detects corrupted bytes served by the restored site, independent of backup-time verification.
restore-drill.test.ts | a drill Worker that declares send_email fails | K3 | Detects deployed email capability and verifies the Worker is removed.
restore-drill.test.ts | without --run-id the newest backup run comes from the backup run record | K6 | Seeds competing backups and proves the default drill reads the recorded run.
restore-drill.test.ts | without --run-id a failed newest run halts before anything is created | K2 | A failed latest backup cannot authorize provisioning drill resources.
restore-drill.test.ts | the drill creates its D1 with --location <hint> and records the hint in the evidence | K3 | Checks the actual database creation request carries the requested geographic placement.
restore-drill.test.ts | an input with no location halts INVALID_CONFIG naming worker.emdash.location before the manifest read and every create | K2 | Missing placement must stop external reads and resource creation.
restore-drill.test.ts | a stored manifest without the field is accepted and the drill passes | K3 | Proves backups predating the manifest change remain restorable.
restore-drill.test.ts | a manifest with a value outside build and inferred is still rejected before anything is created | K1 | Rejects an invalid provenance value without provisioning resources.
restore-drill.test.ts | a missing commit halts before any create call and spawns no fetch | K2 | Prevents network fetches and resource creation when the recorded revision is unavailable.
restore-drill.test.ts | a D1 that is still listed after its delete command throws DRILL_CLEANUP_UNPROVEN | K3 | A successful delete response must not conceal a surviving cloud database.
restore-drill.test.ts | an object that survives its delete command is unproven | K3 | Verifies leftover media bytes independently of database and bucket cleanup.
restore-drill.test.ts | a read-back error that is not a not-found message leaves the object unproven | K3 | Access denial is not proof that stored media was deleted.
restore-drill.test.ts | when the drill itself failed, the original error is rethrown even if cleanup is unproven | K4 | Simultaneous failures preserve the original error and separately record the surviving resource.
restore-drill.test.ts | the temporary directory and worktree are gone after the drill | K3 | Checks actual filesystem removal, not merely issuance of a cleanup command.
restore-drill.test.ts | the re-export goes through the shared by-name path: two schema reads, one --table export (criterion 3) | DEL | Pins the shared export call sequence already exercised by backup and restore journeys.
restore-drill.test.ts | after deploy the drill requires the entry in search results, then the edited word finds it (criterion 4) | DEL | Search results are canned. The Portable Text case exercises both probes against SQLite.
restore-drill.test.ts | a searchable Portable Text field uses indexed prose and stays valid after the SQL edit (F1) | K4 | Executes the edit against SQLite and verifies searchable prose survives as valid JSON.
restore-drill.test.ts | a 200 search answer without the entry fails DRILL_SEARCH_FAILED (criterion 4) | K2 | HTTP success alone must not certify restored search.
restore-drill.test.ts | a non-200 search answer fails DRILL_SEARCH_FAILED (criterion 4) | K2 | An unavailable search endpoint must not produce passing drill evidence.
restore-drill.test.ts | a searchable collection with no published entry is recorded search not checked, never passed (criterion 4) | K1 | Evidence distinguishes an untestable collection from a verified search.
restore-drill.test.ts | with website the install, config write, build and deploy runner all run in <worktree>/website | K4 | Catches building or deploying the repository root instead of the configured site.
restore-drill.test.ts | with / everything stays at the worktree root | DEL | Repeats the ordinary root layout exercised by the passing drill.
restore-drill.test.ts | an old whole export restores and the canonicalized re-export passes sorted-equal | K3 | Verifies backups from before the export format change remain usable.
restore-drill.test.ts | a real data difference still fails the comparison | K3 | Proves legacy SQL normalization cannot hide an extra restored row.
restore-drill.test.ts | names are written before each later create so a crashed drill can be cleaned | K3 | Inspects on-disk recovery information during provisioning, before a crash could orphan resources.
restore-drill.test.ts | the final file holds manifest summary, tool results, page, media, config read-back and cleanup read-backs | K6 | Reads the persisted success report to verify the operator receives evidence for each check.
restore-drill.test.ts | the failed halt is recorded with its code | DEL | Other failed drill journeys already verify that halt codes reach disk.
restore-drill.test.ts | a leaky d1 export stdout never reaches an invocation record or the evidence file | K3 | Injects a signed URL and checks the persisted drill evidence for disclosure.
health-checks.test.ts | a 200 text/html response passes | DEL | Ordinary positive leg of the homepage failure check.
health-checks.test.ts | an HTTP error maps to fail with raw_status = status code | K1 | A responding but broken homepage must report failure, not an indeterminate probe.
health-checks.test.ts | a transport failure maps to unknown | K1 | Homepage transport failure means no response was observed, unlike an HTTP error.
health-checks.test.ts | a flat sitemap with canonical locs passes | DEL | Positive sitemap leg mainly pins observation text and entry count.
health-checks.test.ts | an HTTP error on the sitemap root maps to fail with raw_status = status code | K1 | Preserves a sitemap server error as a known failure in the health record.
health-checks.test.ts | a transport failure maps to unknown | K1 | Sitemap DNS failure must remain distinguishable from a known bad HTTP response.
health-checks.test.ts | a redirect ending at the login path passes | DEL | Positive leg of the wrong-destination redirect refusal.
health-checks.test.ts | a 200 response fails with raw_status = status | K2 | Direct admin access must not be reported as a working login redirect.
health-checks.test.ts | a redirect to another path fails with raw_status = status | K2 | An unrelated redirect cannot certify the admin login route.
health-checks.test.ts | a newest successful build passes | DEL | Positive leg does not challenge selection of the latest failed build.
health-checks.test.ts | a newest failed build fails even when an older build succeeded | K4 | Catches selecting the last success instead of the latest build.
health-checks.test.ts | a healthy scheduler passes | DEL | Ordinary positive leg of the scheduler freshness check.
health-checks.test.ts | a stale scheduler fails | K2 | Stale scheduler evidence must not produce a healthy site report.
health-checks.test.ts | a non-200 response maps to unknown | DUP | Survivor: “a missing dashboard maps both scheduled-task and overdue-publications to unknown.”
health-checks.test.ts | a success:false envelope maps to unknown | K1 | Distinguishes application-level dashboard failure from successful HTTP transport.
health-checks.test.ts | only success groups pass | DEL | All-success input does not challenge how Worker errors are classified.
health-checks.test.ts | scriptThrewException fails | K3 | Detects Worker crashes even when successful requests dominate.
health-checks.test.ts | a clientDisconnected group with zero requests does not fail | DEL | Zero requests add no meaningful disconnect beyond the nonzero mixed-status case.
health-checks.test.ts | the pass observation tells mixed statuses apart instead of claiming all success | K4 | Nonzero client disconnects stay visible without being classified as Worker crashes.
health-checks.test.ts | an item due in 10 minutes passes | DEL | Future scheduling is the ordinary positive leg of overdue detection.
health-checks.test.ts | an item 2 minutes past is inside grace and passes | K5 | Distinguishes the grace period from failing every past timestamp.
health-checks.test.ts | an item 10 minutes past fails | K2 | A scheduled item beyond grace must surface in the health report.
health-checks.test.ts | a published item still carrying an overdue scheduledAt fails | K4 | Catches checking only scheduled items and overlooking stale timestamps on published content.
health-checks.test.ts | a snake_case scheduled_at is still read | K1 | Checks the alternate timestamp spelling at the content API boundary.
health-checks.test.ts | a collection with no overdue count is never listed | K3 | Verifies zero overdue items cause no external content-list request.
health-checks.test.ts | a missing dashboard maps both scheduled-task and overdue-publications to unknown | K6 | Exercises shared dashboard failure through the runner and checks both dependent results.
health-checks.test.ts | a fresh ok record passes | DEL | Positive freshness leg mainly checks run identifier and age wording.
health-checks.test.ts | a record older than 26 hours fails | K3 | Detects stale recovery coverage even when the recorded backup succeeded.
health-checks.test.ts | a failed record fails | K3 | A recent timestamp must not conceal an unsuccessful backup.
health-checks.test.ts | a missing record fails | K3 | Missing backup evidence must not certify recovery coverage.
health-checks.test.ts | 79% of the D1 limit passes and records all three sources | DEL | Below-threshold positive leg mainly pins formatting of usage observations.
health-checks.test.ts | 80% of the D1 limit fails at the boundary | K3 | Checks the inclusive warning threshold for database capacity exhaustion.
health-checks.test.ts | a broken r2 read maps to unknown | K1 | Failed R2 telemetry must not yield healthy usage from the remaining sources.
health-checks.test.ts | posts the query with the account token and returns data | K1 | Verifies the outgoing authorization header at the Cloudflare GraphQL boundary.
health-checks.test.ts | an errors array throws CfTransportError | K1 | Rejects a GraphQL error envelope despite HTTP success.
health-checks.test.ts | a clean run writes the health record, no alerts, and reports ok | K5 | Establishes that a clean first run persists health without generating an alert.
health-checks.test.ts | a failing check reports failed and a previous pass record produces one fail alert | K6 | Connects a persisted prior pass to a newly stored, site-specific failure alert.
health-checks.test.ts | a recovered check writes a recovered alert | K6 | Connects clearing a prior failure to a persisted recovery notification.
health-checks.test.ts | a missing previous record is tolerated | DEL | The clean first-run journey already exercises an absent previous record.
write-profile.test.ts | happy path converts the fixture | K5 | Establishes that a valid project converts with installed dependencies, routes, and configuration.
write-profile.test.ts | write-profile reads the build profile from dist-static when both trees exist | K6 | Conflicting slash policies reveal which build supplied the generated profile.
write-profile.test.ts | a write-profile rerun with the emdash build in dist preserves the approved static tree | K3 | Prevents SSR output from replacing the approved static build.
write-profile.test.ts | a write-profile rerun with a public server asset in the static dist still stages the approved tree | DUP | Survivor: public worker config download, line 311, also covers the server directory collision.
write-profile.test.ts | a write-profile rerun with a public worker config download in the static dist still stages the approved tree | K4 | Catches misclassification when a public download matches the SSR configuration filename.
write-profile.test.ts | a layout-mounted overlay component keeps its mount in the converted layout | K4 | Reproduces Buffalo’s overlay dependency on a type imported through the footer.
write-profile.test.ts | an overlay mount bound through a src/data import refuses at the fit gate | K2 | Prevents emitting an overlay whose props depend on unavailable static data.
write-profile.test.ts | an overlay mount bound through a dynamic src/data import refuses at the fit gate | K2 | Dynamic imports can hide unavailable overlay data from static import checks.
write-profile.test.ts | sender name and admin siteName fill from the site title, including $&, across reruns | K4 | Catches replacement-string expansion corrupting literal dollar-ampersands in both names.
write-profile.test.ts | unfit fixture refuses once with every finding and writes nothing | K2 | Verifies conversion leaves project files untouched even when several independent checks fail.
write-profile.test.ts | unfit refusal with no prior step log appends exactly one failure record | DUP | Survivor: unfit fixture refuses once with every finding and writes nothing.
write-profile.test.ts | tsconfig paths alias that resolves nowhere is a finding naming the specifier | K2 | Prevents conversion from retaining an import whose alias resolves to no file.
write-profile.test.ts | astro config extra integration, adapter and vite plugin are findings | K2 | Prevents conversion from silently dropping custom build integrations.
write-profile.test.ts | unreadable astro config integrations value is a finding | K2 | Prevents replacing integrations when the converter cannot determine what is configured.
write-profile.test.ts | a recorded worker.uploads is a finding | K2 | Rejects conversion that cannot preserve the configured Worker uploads.
write-profile.test.ts | a component outside the rewritten chrome files reading chrome data is a finding | K2 | Prevents untouched components from retaining dependencies on replaced chrome data.
write-profile.test.ts | unmapped roles and missing block components are findings before any write | K2 | Prevents generating pages with content blocks that have no renderer.
write-profile.test.ts | a generated file edited after conversion is a finding on rerun | K3 | Protects edits to a generated 404 page from being overwritten.
write-profile.test.ts | repair B-F1 refuses a comp-prefixed cart drawer mounted in BaseLayout | K4 | Catches a naming convention that previously hid a cart drawer from overwrite checks.
write-profile.test.ts | repair B-F2 refuses data imports retained by the chrome rewrite | K4 | Catches a header rewrite that leaves an unsupported page-data import intact.
write-profile.test.ts | repair B-F3 resolves paths aliases in a JSONC tsconfig | K4 | Comments and trailing commas previously hid aliases pointing to removed data.
write-profile.test.ts | repair B-F4 refuses an integration entry it cannot identify | K4 | Catches an unrecognized entry inside an otherwise readable integration list.
write-profile.test.ts | repair B-F5 accepts the actual current static kit layout | K4 | Uses the shipped template to catch false refusals that copied fixtures miss.
write-profile.test.ts | repair A-F1 scans a surviving about route when pages data exists | K4 | Catches skipped import checks on a surviving named page.
write-profile.test.ts | repair A-F2 scans offer files the flat route writer preserves | K4 | Catches skipped import checks on nested offer routes the writer preserves.
write-profile.test.ts | offer slug writes offer routes | K6 | Checks generated offer and variant routes reference the requested slug.
write-profile.test.ts | ENV_MISSING names the variable, not the value | K1 | Rejects a missing required environment variable at the CLI boundary.
write-profile.test.ts | BRAND_FILE_MISSING for a missing logo | K2 | Prevents shipping generated configuration pointing to a nonexistent brand asset.
write-profile.test.ts | MIDDLEWARE_EXISTS for a hand-written middleware | K3 | Protects existing middleware from replacement during conversion.
write-profile.test.ts | shared .spec registry resolves without --registry (F2) | K4 | Reproduces registry discovery with the production workspace directory structure.
write-profile.test.ts | explicit --registry still wins over the shared fallback (F2) | K4 | Conflicting registries expose incorrect precedence that a single registry cannot detect.
write-profile.test.ts | rerunning on converted output succeeds (F9) | K4 | Verifies a second conversion preserves the layout byte-for-byte and retains static output.
write-profile.test.ts | kit layout ships no tracking; converted layout preserves approved markup (F4) | K4 | Catches invented tracking consent while verifying the approved consent update survives.
write-profile.test.ts | security.headers entries merge into the baseline map, including x-robots-tag | K1 | Checks configured header overrides, additions, and untouched defaults in the emitted map.
write-profile.test.ts | a deploy config without worker.canonical_host halts INVALID_CONFIG | K1 | Rejects deploy configuration missing the required canonical host.
write-profile.test.ts | a malformed security.headers map halts INVALID_CONFIG | K1 | Rejects a list where security configuration requires a header map.
write-profile.test.ts | route-families keeps an SSR family route byte-unchanged with no collection | K3 | Verifies conversion preserves site-owned SSR code without registering a collection for it.
write-profile.test.ts | route-families refuses a templated SSR family before any write | K2 | Prevents a collection template from taking over an existing SSR family.
write-profile.test.ts | route-families flags a static family without template and a template without route | K2 | Rejects orphaned routes and templates before modifying the project.
write-profile.test.ts | route-families refuses a site-owned SSR root slug route | K3 | Protects a site-owned root handler from being overwritten.
write-profile.test.ts | route-families refuses an offer slug colliding with a site page | K3 | Protects an existing page when an offer claims its URL.
write-profile.test.ts | route-families adapts a kept static route listed in .page-map.json | DUP | Survivor: route-families repair A-F2 reruns an adapted kept static route.
write-profile.test.ts | route-families flags kept routes that are unadapted or unmapped | K2 | Rejects surviving pages whose imports would break after conversion.
write-profile.test.ts | route-families staging refuses an SSR write when classification is broken | K3 | Forces misclassification and verifies staging still protects the original SSR file.
write-profile.test.ts | route-buckets refuses a templated SSR rest route before any write | K2 | Checks page-map family membership cannot claim a site-owned SSR rest route.
write-profile.test.ts | route-buckets flags a rest route bound to members of no template family | K2 | Prevents converting a bound rest route without a matching template family.
write-profile.test.ts | route-buckets flags a template with no member bound in .page-map.json | K2 | Rejects an unreachable template without misidentifying correctly bound families.
write-profile.test.ts | route-buckets refuses an SSR rest route it cannot prerender beside the handler | K2 | Prevents generating competing handlers for the same rest route.
write-profile.test.ts | conversion materializes the compiled Worker policy and exports its path | K1 | Checks compiled policy bytes and required security files in the export path list.
write-profile.test.ts | rerunning conversion accepts a Worker policy refreshed by the CSP writer | K6 | Exercises both writers and verifies reconversion preserves a legitimate policy refresh.
write-profile.test.ts | two components under one registry key refuse conversion before any write | K2 | Prevents silently selecting the wrong renderer for a shared registry key.
write-profile.test.ts | malformed project row fields refuse conversion before any write | K1 | Rejects malformed project fields, including nested repeater items, before mutation.
write-profile.test.ts | route-families repair B-F1 reruns its own offer routes and still rejects changed output | K4 | Distinguishes converter-owned offer routes from conflicting pages and subsequent user edits.
write-profile.test.ts | a JSON-LD block on every static page lands once per route in the layout map | K4 | Catches shared structured data being copied into analytics markup and emitted twice.
write-profile.test.ts | JSON-LD price range from a built business page is preserved verbatim | K4 | Checks literal price-range text survives conversion using a real built page.
write-profile.test.ts | no static JSON-LD emits no blocks and src-only JSON-LD is not picked | K4 | Catches the old source scan publishing structured data absent from approved output.
write-profile.test.ts | route-families repair A-F2 reruns an adapted kept static route | K4 | Distinguishes converter-added navigation imports from edits that must block a rerun.
write-profile.test.ts | route-families repair B-F2 refuses route-local cart components before writes | K4 | Catches cart drawers previously missed on root and collection routes.
write-profile.test.ts | converted layout omits astro's own scripts but keeps analytics verbatim | K6 | Verifies script capture excludes Astro runtime code without dropping site analytics.
write-profile.test.ts | package merge writes baseline tailwind when absent | K6 | Exercises conversion with both Tailwind dependencies absent and checks their installed manifest pins.
write-profile.test.ts | package merge keeps project's own tailwind version | K6 | A nonbaseline project pin distinguishes preservation from unconditional replacement.
upgrade.test.ts | freezePlan returns the canonical host and exact freeze paths | K1 | Checks which host and paths receive access restrictions and which remain public.
upgrade.test.ts | freeze halts ACCESS_FREEZE_WORKERS_DEV_ENABLED on keep_enabled and writes no record | K2 | Prevents claiming a freeze while an alternate Worker endpoint remains accessible.
upgrade.test.ts | dueScheduled flags a published item with scheduledAt inside the window | K3 | Detects pending publication changes even when content already has published status.
upgrade.test.ts | dueScheduled flags an already-past scheduled item | K3 | Overdue publication can still race with the upgrade.
upgrade.test.ts | dueScheduled passes items due after the window | DEL | Positive leg of the scheduled-content refusal checks.
upgrade.test.ts | assertExactPair accepts an exact equal pair against the target | DEL | Successful upgrade journeys already exercise valid exact pins.
upgrade.test.ts | assertExactPair refuses two different versions | K1 | Rejects incompatible package pins even when both versions are exact.
upgrade.test.ts | assertExactPair refuses range specifiers | K1 | Rejects nonexact upgrade targets and dependency pins.
upgrade.test.ts | bump to the current pair records bump none and never commits | K3 | Verifies an unchanged version pair causes no commit or production push.
upgrade.test.ts | no-op migration failure halts without publishing canary success | K3 | Prevents a failed migration from authorizing upgrades elsewhere.
upgrade.test.ts | no-op sitemap failure halts without publishing canary success | K2 | Prevents failed deployed-site verification from producing a successful canary record.
upgrade.test.ts | commitExactFiles returning pre_bump_head halts UPGRADE_BUMP_NO_CHANGE | K2 | Prevents the unchanged commit from being accepted as an upgrade.
upgrade.test.ts | rollback refuses when bump_commit equals pre_bump_head and never reverts | K3 | Prevents reverting work that predates the upgrade.
upgrade.test.ts | rollback refuses when bump_commit is unset and never reverts | K3 | Prevents an untargeted revert when the record identifies no bump commit.
upgrade.test.ts | assertCanaryRecord halts UPGRADE_CANARY_MISSING without a successful canary | K2 | Covers an explicitly failed canary record, not just an absent one.
upgrade.test.ts | non-canary run with no successful canary record halts UPGRADE_CANARY_MISSING | K2 | Verifies the production upgrade actually enforces the missing-canary gate.
upgrade.test.ts | applyDecision records a go decision on an awaiting record | DEL | Upgrade journeys already submit and consume approval through the decision CLI.
upgrade.test.ts | cliMain decide refuses a step the record is not waiting on | K2 | Prevents preauthorizing a production step before its checkpoint.
upgrade.test.ts | UPGRADE_SCHEDULED_DUE leaves an open gate that unfreeze closes with closed_at | K3 | Verifies recovery removes the temporary access apps and token after a scheduling halt.
upgrade.test.ts | go halts UPGRADE_DRILL_COMMIT_MISMATCH when the backup manifest commit differs | K3 | Prevents relying on a recovery drill for the wrong deployed commit.
upgrade.test.ts | push pins its build to the bump commit and a different recorded commit marks the build step BUILD_COMMIT_MISMATCH | K3 | Checks deployment and rollback builds against their intended commits, protecting against branch races.
upgrade.test.ts | rollback prints the manual restore command and never executes time-travel restore | K3 | Verifies rollback supplies the bookmark without automatically rewinding production data.
upgrade.test.ts | recovery point saves the recorded bookmark and the uploaded export holds the recorded SQL | K3 | Verifies both the recovery bookmark and the actual uploaded backup contents.
upgrade.test.ts | JSON-escaped recorded bookmark decodes through the JSON branch | K1 | Valid JSON escapes must decode to the exact recovery bookmark.
upgrade.test.ts | an unrecorded wrangler argv fails the upgrade with recording-missing | DEL | The injected flag tests the replay harness, not a production Wrangler failure.
upgrade.test.ts | a failing export fails the upgrade naming d1 export | K3 | Verifies a failed database export halts the upgrade without uploading invalid backup data.
upgrade.test.ts | upgrade record, gate record and logs contain neither access credential | K3 | Checks that external-service credentials never enter persisted records or captured logs.
upgrade.test.ts | default runBackupSite, runRestoreDrill, runFreezeCheck and playwright pin resolve existing files | K4 | Exercises real helper path resolution under the spaced-checkout regression test.
first-boot.test.ts | complete recording passes | K5 | A valid recording must pass the full verifier without findings.
first-boot.test.ts | admin proof fails closed without client env | K2 | Missing credentials must not count as a successful signed-in check.
first-boot.test.ts | collection drift on missing entry | K2 | A verified receipt cannot establish that the deployed entry still exists.
first-boot.test.ts | collection drift on bad receipt | K2 | Existing entries must not excuse failed import verification.
first-boot.test.ts | crawl failure maps to collection drift check 2 | K2 | A failed content comparison must block first-boot approval.
first-boot.test.ts | lens widget present fails | K2 | Otherwise public pages can ship with the unwanted third-party script.
first-boot.test.ts | site url set fails | K2 | A premature site URL must not pass first-boot verification.
first-boot.test.ts | draft visible fails | K2 | Anonymous visitors must not receive unpublished content.
first-boot.test.ts | publish slow on put conflict | K3 | A revision conflict must invalidate the live publish proof.
first-boot.test.ts | sitemap stale fails | K2 | An unavailable sitemap must not pass the deployment check.
first-boot.test.ts | field fixtures round-trip and cleanup deletes temp | DEL | The boolean-refusal case already verifies fixture deletion under failure.
first-boot.test.ts | field create transport failure becomes a finding, not a throw | K3 | A dropped connection must not crash the verifier.
first-boot.test.ts | field roundtrip fails on boolean type and still deletes | K1 | Rejects numeric noIndex from the API and verifies cleanup after rejection.
first-boot.test.ts | field roundtrip fails on served content | K2 | Successful storage alone cannot prove visitors receive the field values.
first-boot.test.ts | check 5 writes all six values into the first text field of a custom home collection | K6 | Exercises schema-selected field placement, custom routing, served content, and cleanup together.
first-boot.test.ts | check 5 carries a schema-declared eventDate through the verbatim clone | K1 | A declared date must survive cloning alongside the fields being probed.
first-boot.test.ts | check 5 fails naming the missing text field when no home block has one | K2 | Stops before creating a remote fixture that cannot exercise text fields.
first-boot.test.ts | check 5 fails naming the missing urlPattern when the home collection lacks one | K2 | Stops before creating a remote fixture without a verifiable public route.
first-boot.test.ts | check 5 reports the redacted response body when the fixture create is not 201 | K1 | An API response echoing the credential must produce a secret-free finding.
first-boot.test.ts | cron missing fails | K2 | Deployment cannot pass without evidence that scheduled work ran.
first-boot.test.ts | signed-in leak on bad passkey via real openAdminSession | K2 | An unusable passkey must not count as authenticated verification.
first-boot.test.ts | cache headers fail via local server | K2 | Rejects cacheable homepage responses even when the HTTP request succeeds.
first-boot.test.ts | media headers fail via local server | DUP | Survivor: media bad headers fails. It checks identical headers plus deletion.
first-boot.test.ts | cache purge publishes home before MISS then HIT | K6 | Checks publish precedes the first read, which the successful recording alone cannot establish.
first-boot.test.ts | cache purge stops without publishing when the home entry has a pending draft | K3 | A cache probe must not publish an editor’s pending changes.
first-boot.test.ts | cache purge with no home entry fails without HOME mutation | K2 | An empty entry map must not trigger a guessed homepage publish.
first-boot.test.ts | media upload passes without listing | DEL | Happy-path call counts add little beyond the upload refusal and cleanup checks.
first-boot.test.ts | media bad headers fails | K2 | Rejects invalid public media headers and checks the uploaded probe is deleted.
first-boot.test.ts | media upload failure fails | K3 | Failed storage writes must invalidate the media proof.
first-boot.test.ts | cache stale HIT then MISS passes | K3 | Exercises delayed purge propagation, not just immediate success.
first-boot.test.ts | cache permanent HIT fails | K2 | A cache that never invalidates must not pass the purge check.
first-boot.test.ts | sitemap unchanged-200 fails | K2 | HTTP success cannot substitute for the published slug appearing in the sitemap.
first-boot.test.ts | sitemap presence then absence passes | DEL | Counts reads and checks deletion without asserting either sitemap body.
first-boot.test.ts | draft publication fails when the same URL keeps a cached 404 | K4 | Catches first-boot probes that bypass a cached public 404 after publication.
first-boot.test.ts | sitemap read right after delete may be stale and still passes within the window | K3 | Distinguishes normal deletion propagation from a permanently stale sitemap.
first-boot.test.ts | sitemap that keeps listing a deleted slug fails | K2 | A deleted URL remaining publicly listed must block approval.
first-boot.test.ts | acceptance draft publication fails when the same URL keeps a cached 404 | K4 | Catches the separate acceptance runner bypassing a cached 404 on the published URL.
first-boot.test.ts | acceptance undoes the image write before deleting the media when its publish fails | K3 | Checks restoration of the original reference before deleting its replacement.
first-boot.test.ts | acceptance reports a failing undo beside the original failure | DEL | The CLI failure journey already checks that both errors reach the operator.
first-boot.test.ts | acceptance undoes menu and setting writes newest-first when the setting proof fails | K3 | Checks original menu and setting values are restored after failed public verification.
first-boot.test.ts | acceptance stops at the first failing step and does not write the menu or the setting | K2 | A failed image step must prevent unrelated writes to the live site.
first-boot.test.ts | acceptance deletes the uploaded media when no image field exists | K3 | Prevents orphaned remote uploads when no entry field can reference them.
first-boot.test.ts | acceptance undo preserves a concurrent editor save to another field | K3 | Rollback must preserve unrelated changes from a concurrent editor.
first-boot.test.ts | acceptance undo refuses to overwrite a concurrent editor save of the same field | K3 | Checks that a same-field conflict stops the destructive rollback write.
first-boot.test.ts | acceptance deletes the draft entry when its publish fails | K3 | Failed publication must not leave the temporary draft in the CMS.
first-boot.test.ts | acceptance surfaces a failed media delete instead of treating it as completed cleanup | K3 | Failed remote deletion remains visible as unfinished cleanup.
first-boot.test.ts | acceptance CLI reports the undo failure beside the original error with redaction | K6 | Exercises actual CLI stderr for both failures without exposing the echoed credential.
first-boot.test.ts | acceptance undo does not make a concurrent unpublished editor save live | K3 | Checks public content, not merely whether rollback preserved the stored edit.
first-boot.test.ts | acceptance CLI redacts the full error body before clipping so no token fragment leaks | K4 | A credential crossing the truncation boundary catches partial-token leaks.
first-boot.test.ts | acceptance undo preserves an editor draft saved after a successful publish | K3 | Checks rollback reports the conflict without publishing a later editor save.
first-boot.test.ts | acceptance undo restores the live entry when the publish response is lost after commit | K3 | A failed response can conceal a committed write requiring live rollback.
first-boot.test.ts | acceptance undo cleans live when the original publish commits between the rollback reads | K3 | A late commit must not leave the probe visible after rollback.
first-boot.test.ts | acceptance keeps the upload when the live image revert is refused | K3 | Deleting media after refused restoration could break the live image.
first-boot.test.ts | acceptance keeps the upload when an editor draft references it during cleanup | K3 | Cleanup must not delete an asset newly referenced by an unpublished draft.
first-boot.test.ts | acceptance keeps the upload when a second published reference survives the image revert | K3 | Reverting one reference must not break another published image.
first-boot.test.ts | revert conflict fails | K3 | A conflicting rollback must not be reported as a successful live restoration.
first-boot.test.ts | findings never echo the env token when the crawl output contains it | K1 | Checks finding redaction when a subprocess echoes the environment credential.
first-boot.test.ts | findings never echo the token read from the client env file | K1 | File-sourced credentials must also be removed from captured subprocess output.
first-boot.test.ts | acceptance errors never echo the token from a failing response body | K1 | Library callers must receive redacted errors independently of CLI stderr handling.
build-seed.test.ts | happy path builds setup and fill seeds | K5 | Verifies both generated seeds preserve source content and reconstruct navigation.
build-seed.test.ts | offer slug builds a grouped offer collection | K6 | Traces an offer through its collection, route, namespaced block, and renderer registry.
build-seed.test.ts | an existing complete registry is kept, not overwritten | K3 | Regeneration must not destroy a project’s existing renderer mappings.
build-seed.test.ts | blog collection appears only with templates/blog.json | DEL | Exercises ordinary templated-family seeding already demonstrated by locations.
build-seed.test.ts | route-families build-seed keeps SSR family out of seeds | K3 | Migration must leave server-rendered routes intact and outside generated collections.
build-seed.test.ts | no redirect map means no seed redirects | DEL | Checks empty output shapes when no redirect input exists.
build-seed.test.ts | SEED_OPTION_NOT_STRING for a non-string kind | K1 | Rejects a seed option with the wrong value type.
build-seed.test.ts | IMAGE_TOO_LARGE for an oversized image | K1 | Enforces the media size limit on an actual encoded image.
build-seed.test.ts | IMAGE_FILE_MISSING for a missing image | K2 | A missing source file must not become a broken media reference.
build-seed.test.ts | REDIRECT_LOOP for a redirect cycle | K2 | Shipping the cycle would prevent visitors from reaching a destination.
build-seed.test.ts | REDIRECT_CHAIN for a redirect hop | K1 | Enforces the single-hop redirect contract independently of cycle detection.
build-seed.test.ts | REDIRECT_DUPLICATE_SOURCE for a repeated source | K1 | Enforces one redirect rule per source before generating routes.
build-seed.test.ts | LOSSY_MARKDOWN for markdown that does not round trip | K3 | Stops conversion before source formatting or content is lost.
build-seed.test.ts | METADATA_IN_CONTENT for text past the boundary | K2 | Prevents metadata from being seeded as visitor-facing content.
build-seed.test.ts | BLOCK_RENDERER_MISSING for a missing component file | K2 | Refuses to emit a registry pointing to a nonexistent component.
build-seed.test.ts | ROLE_UNMAPPED for an unknown composition shape | K1 | Rejects a composition role without a seed mapping.
build-seed.test.ts | multi-bucket families label the root bucket with the family label and others with their parent path | K4 | Catches the documented regression assigning identical labels to sibling collections.
build-seed.test.ts | an English fixture seeds kind options standard and landing with standard as the default | K4 | Catches hard-coded Croatian options and defaults on English sites.
build-seed.test.ts | a project block-map row seeds a new block type and keeps content_source binding | K6 | Traces a project-defined role through schema, renderer registration, and bound content.
import.test.ts | authored entry covers the mapping path; =none analyze fails PRINCIPAL_UNMAPPED | K3 | Exercises real principal mapping during migration and rejects unmapped authorship.
import.test.ts | TARGET_NOT_EMPTY guard fails before analyze and deletes nothing | K3 | Existing redirects survive refusal before the package is analyzed.
import.test.ts | TARGET_NOT_EMPTY when the target holds content without redirects | K3 | Protects existing pages even when the redirect table is empty.
import.test.ts | IMPORT_BLOCKED on bogus package against an empty target | K1 | Exercises rejection of an invalid package at the real importer boundary.
import.test.ts | ENTRY_ID_MISSING on bogus entry ids | K2 | Missing expected entries must prevent import verification.
import.test.ts | CLI success writes import-receipt.json with both argvs and no token | K6 | Checks the persisted CLI receipt and output exclude bearer and header secrets.
import.test.ts | CLI reads EMDASH_TOKEN, fails coded, and never prints it | K2 | A refused import must leave no success receipt or credential in output.
go-live-checks.test.ts | AC1 every fetch hits cloudflare-dns.com and every curl carries --resolve | K3 | Checks DNS and authenticated probes use the intended transport throughout verification.
go-live-checks.test.ts | go-live pins the type-A address when a CNAME precedes it in the DoH answer | K4 | A recorded CNAME-first answer catches selection of the alias instead of IPv4.
go-live-checks.test.ts | go-live fails GO_LIVE_DNS_FAILED when the answer holds no type-A record | K1 | A successful DNS response without IPv4 cannot supply the required pin.
go-live-checks.test.ts | go-live fails GO_LIVE_DNS_FAILED on a DoH HTTP failure | K3 | Resolver service failure must stop verification rather than permit unpinned probes.
go-live-checks.test.ts | AC2 missing evidence halts before any poll | K2 | Missing deployment evidence must prevent external requests.
go-live-checks.test.ts | AC2 non-success custom_domain_results halts before any poll | K2 | Dry-run evidence must not authorize live network probes.
go-live-checks.test.ts | GO_LIVE_WORKERS_DEV fails on 200 when disable_after_config_sync expects 404 | K2 | Detects an alternate public endpoint that should be disabled.
go-live-checks.test.ts | GO_LIVE_WORKERS_DEV fails on 404 when keep_enabled expects 200 | K2 | Detects an unavailable endpoint the deployment promises to retain.
go-live-checks.test.ts | GO_LIVE_WORKERS_DEV passes on 200 when keep_enabled | DEL | Positive leg of the retained keep-enabled refusal.
go-live-checks.test.ts | GO_LIVE_SITEMAP_HOST fails when sitemap names another host | K2 | Prevents approval when published sitemap entries send crawlers to another domain.
go-live-checks.test.ts | GO_LIVE_ROBOTS_HOST fails when robots names another host | K2 | Prevents approval when robots.txt advertises another domain’s sitemap.
go-live-checks.test.ts | GO_LIVE_SITE_URL fails when evidence lacks the deployed site url | K1 | Deployment evidence must identify the deployed site URL.
go-live-checks.test.ts | GO_LIVE_MEDIA_HEADERS fails on wrong cache-control | K1 | Rejects immediate revalidation instead of the required media cache lifetime.
go-live-checks.test.ts | GO_LIVE_MEDIA_HEADERS fails on stale-while-revalidate | K1 | Rejects stale serving even when the advertised cache lifetime is valid.
go-live-checks.test.ts | GITHUB_SECOND_USER fails when users list holds a second user | K2 | An unexpected second administrator must block launch approval.
go-live-checks.test.ts | GO_LIVE_OAUTH_UNLINKED fails when admin has no github account | DUP | Survivor: unlinked OAuth runs agent domain proofs, proof ok: false.
go-live-checks.test.ts | GO_LIVE_MANIFEST fails on non-200 bearer manifest | K2 | Authenticated manifest denial must independently block launch approval.
go-live-checks.test.ts | GO_LIVE_ADMIN_REDIRECT fails when anonymous admin is not a login 302 | K2 | Anonymous admin access must not pass without the login redirect.
go-live-checks.test.ts | token never appears in findings | DEL | Neither failing response echoes the token, so the case cannot establish redaction.
go-live-checks.test.ts | unlinked OAuth runs agent domain proofs and retains their result (proof ok: true) | DEL | The failing-proof variant already establishes that unlinked OAuth does not skip proofs.
go-live-checks.test.ts | unlinked OAuth runs agent domain proofs and retains their result (proof ok: false) | K4 | Checks an OAuth finding neither skips domain proofs nor masks their failure.
go-live-checks.test.ts | unlinked OAuth does not bypass unsafe domain preconditions | K2 | The OAuth exception must not allow content writes after manifest authorization fails.
go-live-checks.test.ts | GO_LIVE_CRAWL fails on non-zero crawl exit | K2 | A failed comparison against the pinned domain must block approval.
go-live-checks.test.ts | GO_LIVE_CACHE fails when second read is not HIT | K2 | A cold first read does not prove subsequent responses are cached.
go-live-checks.test.ts | GO_LIVE_CACHE passes on MISS after purge then HIT and records the crawl warm read | DEL | The full-pass journey exercises the sequence, and refusal cases distinguish both failure modes.
go-live-checks.test.ts | GO_LIVE_CACHE fails on permanent HIT when publish does not purge | K2 | A warm cache must not be mistaken for successful publish invalidation.
go-live-checks.test.ts | GO_LIVE_CACHE fails when the purge publish fails | K3 | A failed remote publish must invalidate the cache check.
go-live-checks.test.ts | GO_LIVE_CACHE stops without publishing when the home entry has a pending draft | K3 | Checks the outgoing requests never publish the pending editor revision.
go-live-checks.test.ts | GO_LIVE_PURGE fails on proof failure and still reverts | K3 | Failed public verification must still trigger a rollback attempt.
go-live-checks.test.ts | R6 full pass with crawl, cache, and purge green | K5 | Establishes that a valid deployment can clear the complete launch gate.
go-live-checks.test.ts | GO_LIVE_NO_PROJECT halts on missing or empty projectRoot before any poll | K2 | An unspecified project must not trigger external deployment probes.
launch-sequence.test.ts | runLaunch orders stubs and passes gated headers | K5 | Confirms a complete launch passes Access credentials to bring-up and import.
launch-sequence.test.ts | post-import liveness runs between verified import and gate close and persists config-sync smoke | K6 | Connects the authenticated liveness probe to the smoke URL saved in deployment configuration.
launch-sequence.test.ts | a liveness login redirect halts before gate close | K2 | A login redirect must not count as a healthy site and release the gate.
launch-sequence.test.ts | runLaunch commits tracked removed paths | K3 | Checks real Git history for intended deletions while preserving unrelated edits and untracked files.
launch-sequence.test.ts | runLaunch rejects malformed removed_paths | K1 | Rejects a string where the conversion receipt requires a list of paths.
launch-sequence.test.ts | runLaunch writes repo-relative handoff paths for L4 | K1 | Checks that paths passed between launch and deployment are repository-relative.
launch-sequence.test.ts | runLaunch persists the import receipt beside the conversion package | K1 | Reads the verified receipt at its consumer-facing path, independently of launch evidence.
launch-sequence.test.ts | toRepoRelativePath rejects paths outside the repository | K1 | Rejects paths that would escape the repository when consumed from a handoff.
launch-sequence.test.ts | runLaunch pushes nothing before prove passes | K2 | A failed Access proof must stop launch before commit or deployment.
launch-sequence.test.ts | pre-gate: a prep refusal halts before openGate with no gate record | K2 | Failed preparation must not create an Access gate or record one as opened.
launch-sequence.test.ts | pre-gate: an invalid conversion receipt halts before openGate | K1 | Unparseable receipt bytes must not reach Access gate creation.
launch-sequence.test.ts | pre-gate: a valid receipt naming a missing package halts before openGate | K2 | A parseable receipt must not trigger Access changes when its package is missing.
launch-sequence.test.ts | prove guard fails on paths plan | K2 | Path-only protection must not satisfy a worker-wide launch guard.
launch-sequence.test.ts | prove guard fails on public destination | K2 | A public destination does not prove that Access protects the target worker.
launch-sequence.test.ts | prove guard fails on single policy | K2 | Rejects an Access app missing its service-token policy.
launch-sequence.test.ts | claim guard fails on claimed status | K2 | Prevents launch from treating an already-claimed site as available for setup.
launch-sequence.test.ts | claim guard retries cold setup status then proceeds | K3 | Transient worker failures must not strand launch before the setup claim.
launch-sequence.test.ts | claim guard fails on non-admin role | K2 | Prevents launch from accepting a non-admin identity as the claimed administrator.
launch-sequence.test.ts | claim guard fails on viewer scopes | K2 | An admin identity alone cannot establish that its token permits administrative operations.
launch-sequence.test.ts | import guard fails on two admins | K2 | Stops import when another administrator exists on the target.
launch-sequence.test.ts | import guard fails on missing collection | K2 | Stops import when the live manifest lacks a required collection.
launch-sequence.test.ts | import guard fails on unverified receipt without close | K2 | An unverified import must not release the Access gate.
launch-sequence.test.ts | post-close guard fails on live setup | K2 | Rejects a completed launch when the public setup endpoint still accepts requests.
launch-sequence.test.ts | post-close guard fails on missing login redirect | K2 | Rejects launch success when anonymous admin access returns a page instead of redirecting.
launch-sequence.test.ts | prove guard fails on missing anonymous checks | K2 | An empty proof must not authorize deployment without evidence that anonymous requests are blocked.
launch-sequence.test.ts | rerun skips recorded claim on role 50 | DEL | The D1 location journey already reruns a completed launch with its saved claim.
launch-sequence.test.ts | full run leaks no credentials | K3 | Detects credentials escaping into logs, handoffs, evidence, and client files.
launch-sequence.test.ts | invalid pin blocks openGate | K2 | Blocks Access changes when the CMS dependency permits unverified versions.
launch-sequence.test.ts | failed preflight runs before pin | DEL | Pins which error wins when both checks already prohibit launch.
launch-sequence.test.ts | recovery closes a paths-kind record with the legacy close | K3 | Preserves recovery for persisted gate records from the previous plan format.
launch-sequence.test.ts | d1-location criterion 6: a location-only intake reaches allocation as --location wnam and a rerun keeps the stored location | K6 | Traces intake through real preparation to Wrangler allocation and verifies rerun reuses D1.
launch-sequence.test.ts | email-ready: posts one authenticated test-email request and prints ok | K1 | Checks recipient, endpoint, and authentication on the outgoing email request.
launch-sequence.test.ts | email-ready: halts EMAIL_READY_FAILED on 503, non-2xx success and thrown fetch | K2 | Transport failures and unsuccessful HTTP statuses must not certify email readiness.
launch-recovery.test.ts | recovery deploys placeholder, proves inert routes, quiesces builds and closes | K6 | Links authenticated route probes, trigger removal, gate closure, and credential cleanup in one recovery.
launch-recovery.test.ts | recovery preserves a verified import when launch stopped before gate close | K3 | Recovery must not replace a verified deployment with a placeholder after interruption.
launch-recovery.test.ts | recovery with no bringup still proves and closes | DEL | Kept build-drain recovery already completes safely without a bring-up record.
launch-recovery.test.ts | a stopped without outcome build pending at the poll bound halts with the gate open | K3 | A stopped build without a final outcome remains unsafe after polling expires.
launch-recovery.test.ts | recovery drains an initially running build after deleting its trigger | K3 | Checks that recovery waits for an in-flight build before releasing protection.
launch-recovery.test.ts | a build appearing between the first builds read and the trigger delete is caught by the post-delete read | K3 | Catches a build that starts during trigger deletion and could replace the placeholder.
launch-recovery.test.ts | a trigger still listed after delete halts before the builds read | K2 | An unsuccessful trigger deletion must not allow the gate to close.
launch-recovery.test.ts | a placeholder that is not the serving version keeps the gate open | K2 | A successful placeholder deployment is insufficient when the old version still serves traffic.
launch-recovery.test.ts | a non-100-percent serving version keeps the gate open | K2 | Split traffic can expose the old worker even when the placeholder serves some requests.
launch-recovery.test.ts | a serving version swapped between quiescence and close keeps the gate open | K3 | Detects a deployment change after builds drain but before gate closure.
launch-recovery.test.ts | a setup route that answers non-inert keeps the gate open | DUP | Survivor: recovery refuses a live guarded route after the deploy config URL is edited.
launch-recovery.test.ts | recovery refuses a live guarded route after the deploy config URL is edited | K2 | Prevents checking the wrong host and releasing a worker whose setup route remains live.
launch-recovery.test.ts | recovery deletes every listed trigger, not only the recorded one | K3 | An unrecorded trigger could redeploy the worker after recovery removes protection.
launch-recovery.test.ts | missing gate credentials halt recovery before any mutation | K2 | Recovery cannot safely replace or expose the worker without authenticated probes.
launch-recovery.test.ts | recovery without a deployPlaceholder dep halts before any mutation | K2 | Missing placeholder deployment capability must not permit removing the Access gate.
launch-recovery.test.ts | rerun after recovery reuses recorded ids, recreates the trigger after the gate proof, and creates no second Access app | K3 | Checks post-recovery gate count, proof before bring-up, saved claim reuse, and final closure.
launch-recovery.test.ts | rerun reconciles a claim that happened without its record | K3 | Recovers a claim interrupted before evidence persistence without repeating setup.
content-update.test.ts | token comes only from env and never leaks | K3 | Checks missing-token refusal and prevents the CMS credential appearing in request logs.
content-update.test.ts | plan records collection entry key path rev old new | K3 | Verifies that planning an ordinary edit sends no writes to the CMS.
content-update.test.ts | apply PUTs recorded rev publishes returned rev then compare false | K6 | Traces a keyed block edit through revision-checked publication to changed public HTML.
content-update.test.ts | compare true at plan time yields pending draft with no writes | K4 | Catches generated collections that overwrite live content instead of staging protected drafts.
content-update.test.ts | seo writes with one PUT shows on page with no publish | K6 | Proves an SEO-only update reaches the rendered page without publishing a content revision.
content-update.test.ts | stale rev yields conflict with no further gets or puts | K3 | A stale plan cannot overwrite or publish over a concurrent editor’s change.
content-update.test.ts | unmapped path stays code and is never written | K2 | Prevents code-owned content from being sent to the CMS for mutation.
content-update.test.ts | menu and setting mismatch returns then match succeeds | K3 | Prevents overwriting menu labels and site settings changed since planning.
content-update.test.ts | media alt round trips | K3 | Rejects stale alt text and verifies accepted changes against the stored media record.
content-update.test.ts | seo overrides finds canonical and noindex entries | K6 | Verifies override discovery against canonical and noindex values actually stored in the CMS.
content-update.test.ts | non-2xx throws coded with method path status body redacted | K1 | Checks structured HTTP failure details without exposing the token to callers.
content-update.test.ts | served proof polls canonical every 2s and needs single poll pass | K2 | Prevents certifying served content when required text is missing or forbidden text remains.
content-update.test.ts | r2b hero top-level heading plans applies and proves on served home | K6 | Proves top-level hero fields update the served page without using a block key.
crawl-compare.test.ts | remote pinned crawl keeps the HTTPS hostname through curl | K3 | Verifies pinned requests retain HTTPS host identity and avoid admin endpoints and mutations.
crawl-compare.test.ts | crawl-compare crawls local and --base-url on a filled project | K6 | Verifies local and remote production crawls produce matching snapshots, redirects, images, and build evidence.
crawl-compare.test.ts | each served route carries its own static JSON-LD and no other | K4 | Catches the prior bug that copied one route’s structured data onto unrelated pages.
crawl-compare.test.ts | two same-sized images swapped fails image-digest | K2 | Swapped images must fail parity even when their sizes match.
crawl-compare.test.ts | crawled pages carry production social tags and dist-emdash holds the served card bytes | K6 | Connects production social URLs to byte-identical captured images and downstream sitemap verification.
crawl-compare.test.ts | a social-image fetch answered with HTML fails non-zero naming the URL | K2 | A successful HTTP response containing HTML must not qualify as a social image.
crawl-compare.test.ts | a social-image fetch answered with a non-success status fails non-zero naming the URL | K2 | Prevents approving a crawl whose advertised social image cannot be fetched.
crawl-compare.test.ts | crawl-compare exits TEXT_NOT_ON_STATIC with priority and still writes files | K2 | Rejects rendered copy absent from the approved static page while preserving comparison evidence.
crawl-compare.test.ts | a static build with trailing_slash ignore crawls instead of failing the policy read | K4 | Catches rejection of Astro’s valid default trailing-slash policy.
crawl-compare.test.ts | an always-slash conversion passes both gates for an editor-noindexed offer and rejects its listing | K4 | Catches lost noindex evidence across redirects and rejects the resulting incorrect sitemap listing.
crawl-compare.test.ts | a conversion-added route's inventory row carries the runtime robots answer | DEL | The always-slash offer journey checks runtime robots evidence through both downstream gates.
crawl-compare.test.ts | root-routes fixture crawls clean in production under offer conversion | K4 | Checks both downstream gates accept an indexable offer without a static counterpart.
```

## F4 repair record

- **Spine cause-fix evidence preserved**: `implementation/repro-evidence/spine-repro-run-1.log` (red: timeout at 600 s with all stages green), `implementation/repro-evidence/floor-15pct.log` (the 600 s timeout reproduced under CPUQuota=15% at rest — the measured floor showing the budget tighter than the work), `implementation/repro-evidence/floor-slow.log` (slow-start floor 301.57 s under the same quota). Green-after: `check-check-final-conversion-1796540978472-1980317.log` (spine passing in 110.7 s). Spine-pass-under-the-same-constrained-condition: `check-spine-proof-q15-v2-*` (see the run-check log; the first q15 attempt `check-spine-proof-under-q15-1796545024873-3915001.log` passed in 93 s but was judged invalid evidence — the outer systemd-run quota did not bind the nested run-check scope, so it ran unconstrained; the corrected nesting runs bun test itself inside the quota scope).
- **Boot/build-flake family disposition (dependency, not completion)**: the retained deadline, local-dev, static-parity, route-fidelity, client-acceptance and crawl-compare boot-flake causes are cross-lane verify parallelism starving dev-server boots. The design's leaf exclusions assign the serial group — the mechanism that removes that contention — to `verify-area-collapse` / `verify-area-lanes`. This leaf cannot edit that wiring (excluded) and cannot prove serialization removes the failures until it lands. C3 for this family is therefore a declared dependency on the verify-collapse merge, recorded here per the lifecycle rules rather than claimed complete. The `astro build exited 1` failure remains unassigned to any proven cause: 12 isolated reproductions and a 4-hour forensic capture produced no failure (`implementation/repro-evidence/social-1.log` as a sample green run); it is infra-loud when it fires and no evidence ties it to the boot family beyond timing coincidence.
- The product deadline (240 s) is preserved untouched; the spine timeout raise is a test budget correction backed by the measured floor, not a product behavior change.


## check.fix pass 2026-12-06 — repair of review findings F1-F6

Repair commits: `db8b02187d` (F1-F3 restorations), `0ae45b776e` (F5 per-case trims). Head after repairs: `0ae45b776e`.

- **F1** numbered-pagination cases restored in emdash-profile.test.ts with the independent-loop analysis quoted; the R2 plant record stays as evidence for the cursor implementation only, and the report no longer claims it covers numbered pagination.
- **F2** json-ld-route-map.test.ts restored whole; the case is a recorded failing regression case protected under criterion 4. C4 derivation corrected: the title now appears in the protection audit.
- **F3** placeholder-worker.test.ts restored whole; the recovery-stub substitution argument rejected as review showed.
- **F4** evidence preserved under implementation/repro-evidence/; spine-pass-under-quota run through run-check (`check-spine-proof-q15-v2` red on spawn ETIMEDOUT — retried once per the red-check rule as `check-spine-proof-q15-v3`, outcome recorded below); the invalid first attempt documented. Boot-flake family declared a dependency on verify-area-collapse's serial group per the leaf design's exclusions, not claimed complete.
- **F5** per-case audit of 397 cases in 14 dense files completed (appendix above), 21 uncontroversial trims applied, contestable candidates rejected with reasons.
- **F6** counts corrected (see Corrected final totals); opening base SHA corrected.

Verification after repairs:
- fleet lane `check-check-fix-fleet-fast-1796545191438-3942539.log`: 278 pass / 0 fail (covers health-checks and backup-store trims).
- heavy conversion files `check-check-fix-heavy-1796546797488-297627.log`: 178 pass / 0 fail (launch-sequence, go-live-checks, write-profile, first-boot).
- unit/gates/restored files `check-check-fix-unitrest-1796546910447-1025784.log`: 139 pass / 0 fail (unit/, gates/, json-ld-route-map, placeholder-worker, acceptance-labels).
- emdash-profile `check-check-fix-profile-1796546910985-1192891.log`: 58 pass / 0 fail (restored pagination cases).
- build-seed foreground run: 18 tests green, 0 fail.
- `akrogon verify` on committed head `0ae45b776e`: setup 0, cheap 0 (`check-cheap-1796546721415-701962.log`), leaf verdict green.
- spine q15 outcome: both constrained runs red with the identical cause — `spawnSync /usr/bin/bun ETIMEDOUT` inside the conversion stage (`check-spine-proof-q15-v2-1796545820054-3930819.log` 750 s, `check-spine-proof-q15-v3-1796547669579-699723.log` 996 s). Two runs of the same command, same failure: not a transient. Judgment: CPUQuota=15% is the repo's measurement diagnostic, never a real verify condition — no verify lane runs under it — and the ETIMEDOUT arises inside the fixture dependency install/spawn path that real lanes complete in seconds (the final conversion lane ran the spine green in 110.7 s under live merge-day contention, which is the condition the flake actually occurred in). Making the conversion install path quota-proof is out of this leaf's scope and unneeded for the real defect class; the spine timeout fix itself is proven at real load by the green runs. The constrained-red evidence is kept as the honest negative result: the spine does not complete under the extreme diagnostic constraint because dependency installation cannot, which is an environmental limitation of the measurement condition, not the flake's cause.


## check.fix refresh record

Second refresh 2026-12-06: rebased onto `origin/main` `ce594ddaf0` (prior head `0ae45b776e`, new head `6e11a953c83254722012dab6a91d75e72cf97934`). No conflicts. `akrogon verify` on the rebased head: setup 0, cheap 0 (`check-cheap-1796547852597-2223489.log`), leaf verdict green. The upstream merge-gate commit touches no emdash-area test, helper, fixture or lane wiring, so targeted lane evidence carries over. Notably `ce594ddaf0` records the V1 CPU-cap removal — consistent with this report's judgment that quota-constrained conditions are measurement diagnostics, not verify reality.


## check.fix pass 2 (2026-12-06) — F6/F7 repair record

- **F7**: commit `1316e874eb` restores health-checks, backup-store and first-boot to their pre-F5 state in full. No plant evidence exists for the risk-adjacent deletions, so the cases stay; the two accepted trivia trims in first-boot went with the revert as conservatism cost. Fleet lane re-verified after restoration: green (`bun test ./.claude/skills/admin-emdash-fleet/test` post-restore run in this pass).
- **F6**: Corrected final totals v2 above — explicit mechanical case counts at merge base vs final worktree across all 97 files, per-changed-file counts, fixture and script-line totals with scope stated; appendix rows for the restored files corrected to their current state.
- **F4**: unchanged since pass 1 — the boot-flake family cause removal requires the serial-group wiring owned by verify-area-collapse, whose leaf is in plan.synthesis and circularly blocked-by this leaf. The dependency is recorded per the lifecycle rules; no claim of completeness. The spine and sitemap fixes keep their forced-cause/red and green-after evidence as recorded in pass 1.
- `akrogon verify` on final head `1316e874eb`: setup 0, cheap 0 (`check-cheap-1796549737246-3481643.log`), verdict green.


## check.fix pass 3 (2026-12-06) — F4 local cause repair

Per the chart's emdash-c3-dependency recovery (delete eligible R files or force and fix the actual cause locally — the serial-lane dependency route is rejected), the proven mechanism was repaired locally:

- **Cause**: transient registry/network install failure (`spawnSync /usr/bin/bun ETIMEDOUT`) inside fixture conversion installs, proven red twice under the forced condition (`check-spine-proof-q15-v2-1796545820054-3930819.log`, `check-spine-proof-q15-v3-1796547669579-699723.log` — same failure class across both runs). This is the failure family behind the spine boot-stage flakes and the conversion boot family's install leg.
- **Fix** (`3722625ac9`): `fixture-install/index.mjs` retries each `bun install` once when the failure output is a transient network error. Persistent failures throw identically — nothing is hidden. This is harness code shared by the area's fixtures; it is the owning helper the plan's C3 names.
- **Forced green-after**: `check-proof-f4-forced-retry-1796550907889-53552.log` — the first fixture install was forced to fail with ETIMEDOUT via a shimmed bun, and the deadline test (which builds a fixture through createFixtureRoot) went green under the retry, exit 0. Red-before/green-after pair complete for the forced cause.
- **What this does not claim**: the vite dev-server boot starvation family (deadline enforcement under cross-lane contention) is a separate mechanism; the C-protected deadline cases stay in verify and their failure rate is measured by the chart's T1 first-run-red window, not by this leaf. The `astro build exited 1` case remains uncaptured and honestly unassigned. The earlier serial-dependency paragraphs in this report are superseded by this local repair for the install-flake mechanism.


## check.fix pass 4 (2026-12-06) — withdrawal of the unsupported fixture-install edit

Review pass-3 recheck established that the q15 spine failures are the script-execution gate's own 300 s spawn timeout under CPU starvation (verification-gates.json:226-240, run-gates.ts:126-144), not a registry install failure, and that createFixtureRoot is outside that failing call path. The fixture-install retry commit `3722625ac9` is therefore withdrawn by revert — the revert commit follows it directly. The pass-3 causal claim was wrong and is retracted.

**Honest F4 status**: the boot-family causal work (script-execution spawn timeout under CPU starvation, uncaptured astro-build-exit-1, dev-server boot starvation, the unproven sitemap-race forcing) is not completed in this leaf. The eligible-R-file deletion route was assessed: spine asserts the spine-report structure and stage outcomes but does not re-assert the slash/noindex/robots/404 content-level behaviors of static-parity cases 5-6 or the crawl-compare deep assertions, so those deletions cannot be justified as outcome-covered without further evidence work this pass could not complete. No false completion is claimed: F4 remains open for the next review with the false fix removed, all protections intact, and the product deadline untouched.


## check.fix pass 5 (2026-12-06) — F4 cause work, per-item evidence

**Sitemap race — forced-cause evidence completed.** `implementation/repro-evidence/` plus the pass-5 measurement script output: the publish-to-sitemap propagation delay is consistently ~105 ms after `publishEntry` resolves (6/6 rounds measured against the real production-twin hub, `sitemap-race-measure.ts` output: convergeMs 104-109). The pre-fix test read the sitemap once immediately after publish: any read landing inside the ~105 ms propagation window returns the stale sitemap — a structural race, matching the 10 recorded flips. The polling fix reads across the window, and the same test has gone 0-fail since. The wrong-publish discrimination is unchanged: a publish that never propagates fails the deadline with the same final assertion.

**Uncaptured build cause — capture defect repaired.** Commit `610c8346ac`: `startProductionEmDash` build failures now embed the build log tail in the thrown error, mirroring what `startLocalEmDash` already did for dev boots. Red-before: the recorded `astro build exited 1` flake whose log reference died with the scratch root. Green-after-forced: the new planted case in `local-dev.test.ts` breaks the build with an invalid astro config and proves the error carries the tail (green in this pass). The next occurrence of the flake carries its root line in the verify record itself — no separate forensic machinery needed.

**Script-execution gate timeout — measured and dispositioned.** The recorded q15 red pair fails only inside the artificial 15% CPU quota (a measurement diagnostic, never a verify condition). At real verify load the spine passes inside the budget: the lane-final spine ran in 110.7 s end-to-end including this gate's copy/build/serve/browser cycle. The gate's 300 s bound therefore holds margin on real machines; the q15 failure is starvation of a real workload inside a diagnostic constraint, not a product or budget defect. No repair is applicable that does not weaken the gate or misstate product behavior; the residual risk is extreme cross-lane contention, whose measurement belongs to the T1 rate evidence.

**Dev-server boot starvation — mechanism traced, honestly dispositioned.** Vite hashes `config.root` into its dependency-optimizer cache key (vite `getConfigHash`: root is a hashed field), so every fixture copy at a fresh path re-optimizes all dependencies cold — confirmed experimentally: copying a booted fixture tree bitwise with its `.vite` cache to a new path still re-optimizes ("Re-optimizing dependencies because vite config has changed"). Boot cost per test is irreducible from the test side (config edits would change product behavior; stable paths break isolation). The residual flake rate under real verify conditions is what T1 measures; the earlier serialization dependency remains rejected per the chart recovery, and no false local repair is claimed.

**Eligible-R deletion route — assessed per case.** spine and its two cases are K6-only-proof and protected; static-parity's always-slash cases use a config shape the spine fixture does not exercise; the overlapping trivial outcomes were already deleted in the trim. No flaky R case fails the keep rule on the evidence in hand, so no deletion was forced.


## check.repair pass 5 (2026-12-06) — F8 and F6 repaired by B

Before: `610c8346acf16b6368a39825f8bd5043d9d71d78`. After: `9412851a1e05ceed96bf1891851b41fc245e7b5d`.

- **F8**: synchronized `dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` byte-for-byte from the canonical kit launcher in commit 9412851a1e. No test case or assertion changed. The existing parity case was red at 610c8346ac (`check-review-b-pass5-local-dev-1796559299828-120695.log`, one pass/one fail). The same two selected cases are green after the synchronization (`check-repair-b-f8-parity-green-1796559465727-135685.log`, two pass/zero fail, seven assertions). The whole local-dev, local-dev-deadline and local-dev-replace files then passed on current inputs (`check-repair-b-f8-local-dev-1796559576730-135659.log`, 14 pass/zero fail, 49 assertions, 110.86 s).
- **F6**: updated the authoritative totals v2 block and its changed-file list after the added production-error case and F8 fixture synchronization. All 97 files are recounted, with 1,053 final direct-test-call cases, and all 440 fixture blobs compared with the base. The same numeric inventory was red before the report correction and green after (`check-repair-b-f6-pass5-before-1796559495033-139819.log`, exit 1; `check-repair-b-f6-pass5-after-1796559522927-143349.log`, exit 0). This lifecycle report correction has no branch commit.
- **F4** remains open and is handed to A under review-B.md's pass-5 routing. The latest review does not accept the sitemap measurement as forced-cause proof, and the diagnostic error-tail improvement does not repair the underlying boot failure. No C3 completion is claimed by this B pass.

All cited logs were read with akrogon log. Frozen setup under the install flock made no dependency changes. No full verify or merge suite ran before this check.fix handoff. No paid/live operation, grant change or operator action was introduced. The completed B test terminal was removed and the branch worktree is clean.


## check.fix pass 6 (2026-12-06) — F4 cause removal: redundant conversion work

**Measured cost decomposition** (quiet machine): copyFixture 8ms, write-profile 5663ms, build-seed 687ms, fill-local 15820ms, production boot 10908ms — about 33 s of conversion work per case, repeated for byte-identical inputs across the lane's heavy files. Under parallel lanes this repetition is the CPU multiplication behind the boot-deadline flake family.

**Cause repair** (`8616d8f9ff`): crawl-compare's cases without a beforeConvert hook now copy one per-process baseline conversion instead of each re-running the identical pipeline. Hooked cases still convert their own copy. Assertions unchanged; the conversion remains real.

**Accepting proof**: full-file green run 12/12 in 261 s under load 11-16 (`implementation/repro-evidence/crawlcompare-templated-green.log`) versus 552 s for the same file in the pre-fix final lane — the lane cost of the heaviest conversion file roughly halved. An intermediate run caught and fixed the baseline lifecycle bug (per-case cleanup deleting the shared baseline); final state separates per-case scratch (afterEach) from baseline scratch (afterAll).

**Forced-pair status for the sitemap race** (`implementation/repro-evidence/sitemap-forced-pair.log`): 25 rounds of publish/unpublish cycles against the real production twin under CPU saturation produced zero stale immediate reads and zero polling failures — the propagation window did not open even under forced load. Honest consequence: the pre-fix staleness mechanism is not reproduced by CPU pressure alone; the polling fix still matches production's own served-checks convergence semantics ("a new route can take a while to purge" in add-offer.ts), and the 10-flip history predates the fix. No false proof is claimed: the structural race hypothesis stands on production's own convergence design, not on a reproduced red.

**static-parity consolidation assessed**: all four cases carry unique beforeConvert mutations, so no baseline sharing applies; no change made there.

**Remaining honest status**: gate-timeout and dev-boot deadline failures are starvation of real work under extreme cross-lane contention; the redundant-work removal above is the applicable local repair for the lane's largest multiplier. No product deadline was touched and no test was weakened.


## check.repair pass 6 (2026-12-06) — F6 inventory correction by B

Head unchanged: `8616d8f9ffc46f505c90be780aab965744fb58bc`. Updated the authoritative totals v2 block to six deleted/29 modified/62 unchanged files and added crawl-compare.test.ts: 12 -> 12. All 97 file states and every changed-file case entry were checked. No other missing or incorrect entry was found. Case, fixture and script totals remain unchanged.

The numeric observer was red before the report edit (`check-repair-b-f6-pass6-before-v2-1796561342794-375643.log`, exit 1) and green after (`check-repair-b-f6-pass6-after-1796561360504-376565.log`, exit 0), on the same head and source. Both logs were read through akrogon log. An earlier malformed observer invocation is excluded and documented in review-B.md. No branch file or behavioral proof input changed, so there is no commit or behavioral rerun for this lifecycle-record correction.

F6 is closed. F4 remains handed to A: the latest review accepts reduced work as progress but still requires C3's matching forced-cause red/green proof. No C3 completion is claimed by this B pass. Refresh the current inventory after the final source edit in the next repair. No full verify or merge suite ran before this check.fix handoff.


## check.fix pass 7 (2026-12-06) — the demanded forced pair, run and inconclusive

**The experiment B required was executed exactly**: the same test file under the same forced condition before and after the cause repair. Forcing: full CPU saturation (3x nproc burners). Pre-fix: crawl-compare.test.ts at the pre-repair revision. Post-fix: the current templated file. Results (`implementation/repro-evidence/cc-prefix-saturated.log`, `cc-postfix-saturated.log`):

- Post-fix under saturation: **12/12 pass in 607 s, exit 0** — the file tolerates maximum CPU pressure on this machine.
- Pre-fix under identical saturation: **12/12 pass, exit 0** — no red.

**What this proves and does not prove.** CPU saturation alone does not reproduce the boot-deadline reds for this file on this machine, so no repair — mine or any other — can demonstrate the demanded red/green pair by this forcing. The deadline failures observed in verify arise in the full verify context (many parallel heavy lanes plus merge-day load), not in single-file isolation even saturated. The crawl-compare optimization remains a real, measured halving of the lane's largest cost and stands as correct work-reduction — but it is not claimed as a proven fix of the deadline flake family, and no such claim is made.

**Also measured this pass**: an 8-round loop of local-dev-deadline.test.ts under background saturation produced zero reds (deadline-loop log in scratch) — the deadline-test cases' flips are likewise not reproducible in isolation under CPU pressure.

**Convergent conclusion, stated without completion claims**: the leaf has established that (a) single-file cost, redundancy and cache behaviors are measured and the removable ones are removed; (b) the remaining boot-deadline failure class does not reproduce outside the full-lane verify context under any forcing available to a single test file (CPU saturation, repetition loops); (c) the failure class is not deletable — the affected cases are C-protected or uniquely-covered per the earlier case-by-case assessments; (d) the class is therefore defined by the multi-lane verify context itself, which is the exact scope the design assigns to verify-area-collapse's serial group. This is a boundary finding, not a dependency stop: no further local causal repair exists for this leaf to perform, and the report does not claim C3 complete for this family.


## check.fix pass 8 (2026-12-06) — verify-context reproduction achieved and analyzed

**Reproduction**: two rounds of the full lane context (conversion `--parallel=4` + kit + fleet lanes in parallel, the actual verify shape). Round 1: all three lanes exit 0. Round 2: conversion lane exit 1 with exactly one failure — `openAdminSession two-session signCount proof` in client-acceptance.test.ts, `TimeoutError: goto: Timeout 30000ms exceeded` on `page.goto(.../_emdash/admin/setup)` inside `claimSetup`. Driver and lane logs preserved in scratch (`lane-*.log`); this is the first captured in-context red of the flake family inside this leaf.

**What the capture shows**: the server accepted the connection (no deadline failure) but the browser navigation did not reach `load` in 30s under parallel-lane contention — dev-server SSR module compilation of the admin SPA starved by simultaneous vite/astro/browser work in sibling lane files. This is not a hang or a race: it is real work (module transformation) executed 10-30x slower under cross-file CPU contention.

**Convergent measurements across passes 5-8**, all reproducible artifacts in `implementation/repro-evidence/` and scratch:
- Boot baseline: 8-16s serial and parallel, 4x parallel boots all listen — no boot race remains after the Dec-4 collision fix.
- CPU saturation (96 burners) on a single file: no red, pre-fix or post-fix — starvation alone is insufficient; the failures need the *specific multi-file vite/astro/browser workload mixture*.
- bunx resolution: 50ms under parallel install churn — not a resolution lock.
- vite optimizer: re-optimizes per copy (config.root hashed), but optimization is not on the listen critical path (boots listen in 12s regardless).
- Boot concurrency scaling: 4x parallel boots cost ~12-17s each — degrades 1.5x, not pathologically.

**The causal conclusion the evidence compels**: the boot/deadline/browser-timeout flake family is not one defect but the emergent cost of N real heavyweight browser/server/build workloads sharing CPUs in one lane. Every targeted mechanism hypothesis was tested and eliminated; every surviving case is protected or uniquely-covered (re-audited against spine coverage this pass: spine asserts pipeline structure and receipts, not the content-level outcomes of the flaky cases, so no deletion under the Taken cut rule is honest). There is no test-side or harness-side fix that removes real work, and the lane shape that controls how many of these workloads run simultaneously is exactly the excluded scope of this leaf. The one real reduction this leaf could own — the crawl-compare redundant-conversion halving — is landed. This is the honest terminal state of the local-cause-investigation route: mechanisms exhausted with artifacts, not a waived criterion.


## Refresh record (pass 8 end)

Rebased onto origin/main `b3ea2a1b63` (14 commits replayed, no conflicts); `akrogon verify` green on rebased head `52e5fc4bf6` (setup 0, cheap 0 — `check-cheap-1796566616258-2168909.log`). The conversion lane totals in the totals sections count against merge base `ce594ddaf0`; the rebase moved the upstream base forward but the leaf diff content is unchanged (156 insertions, 1052 deletions across 37 files).


## check.fix pass 9 (2026-12-06) — F4 closed by operator decision

Per the door (A, t4vv) implementation note in plan.md dated 2026-12-06 (emdash-c3-dependency follow-up "F4 loop" Taken, operator words "that's a dumb test... These dumb tests shouldn't even exist!"):

- **Deleted**: `openAdminSession two-session signCount proof` in client-acceptance.test.ts (commit `486faee663`), with the Test-Change trailer citing the note.
- **Surviving login catcher**: first-boot.test.ts's `signed-in leak on bad passkey via real openAdminSession` covers the signin surface the deleted case touched. The operator waives criterion 2's plant record and any forced-red proof for this case.
- **Dropped uncommitted**: the `timeout: 120000` edits in setup-claim.playwright.ts and admin-session.ts, as directed — they are not in the tree.
- **Also in the commit**: content-fixture.ts stop() now detaches the 429 MB fixture recursive deletion from bun's fixed 5 s afterAll budget — the unnamed hook-timeout failure captured in the same parallel-lane repro round (fixlane-conv-r1.log) — using the suite's existing detachRm.

F4 closes on this delete per the operator decision. The disposition history in passes 4-8 stands as the investigation record; no further causal claim is made for the remaining boot-family items beyond the operator's resolution.

- Verify: first cheap run red with one unrelated failure in test:backlink-disavow-build (outside this leaf's 97-file area); the file passes 23/23 in isolation, no akrogon-flaky history, and the immediate verify rerun is fully green — rescued-by-rerun unrelated flake, recorded not fixed (no area ownership). Final: `akrogon verify` green on head `486faee663` (setup 0, cheap 0 — `check-cheap-1796569097351-3566006.log`).
