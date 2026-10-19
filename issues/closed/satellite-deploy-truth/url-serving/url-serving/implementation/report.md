# Implementation Report — url-serving

Slot A, phase implement, serial-solo (config `subagents` but every wave holds one unit).
Base `5319be6502399d03d1aa668cfd3b963a0cb1afb2` (origin/main). Head `e999f4437`.

## Commits

- `deff3f6b9` test(dev-cf-pages-deploy): add url-serving smoke and config cases (planner red-first)
- `12bb47e4c` feat(dev-cf-pages-deploy): drop-trailing-slash config and emitted-URL smoke on satellite success paths
- `e999f4437` test(dev-cf-pages-deploy): fixtures serve emitted canonical pages for url smoke (test-side edits with Test-Change trailers)

## Changed files and reasons

### `12bb47e4c` (product)

- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` — optional `html_handling` on `WorkersStaticAssetsConfig` and `htmlHandling` input on `renderWorkersStaticAssetsConfig`; key emitted only when defined, so pitch and the Workers skill keep byte-identical output (D1).
- `scripts/libraries/halt-codes.ts` — `URL_SMOKE_FAILED`, `URL_SMOKE_EMPTY`; `data/deploy-error.schema.json` regenerated via `bun run skills:generate-schemas`.
- `scripts/libraries/contracts.ts` — `UrlSmoke` union, required `url_smoke` on `DeployLog`, optional `url_smoke_concurrency` on `NetworkConfig.infrastructure`.
- `data/deploy-log.schema.json` — `url_smoke` property plus `then` clause requiring it on schema `1.1.0` receipts only; 1.0.0 legacy logs stay valid.
- `subroutines/validation/url-smoke/index.ts` — `checkUrlSmoke`: collects emitted page URLs (sitemap locs, canonical + og:url on indexable pages only, anchor hrefs, form actions; same-origin, non-file paths, deduped), fetches each once with `redirect: "manual"`, requires direct 200 and self-canonical on indexable pages. `URL_SMOKE_EMPTY` when none found; `dry_run` returns `skipped`.
- `subroutines/validation/url-smoke.md` — catalog doc required by skill-shape surjection.
- `subroutines/validation/post-deploy/index.ts` — `makeDeployLog` takes `urlSmoke` and emits `url_smoke`.
- `scripts/deploy-core.ts` — `writeWorkersWranglerConfig` accepts/forwards `htmlHandling`; satellite deploy call site passes `"drop-trailing-slash"`. Smoke wired after liveness in `finishLivenessFollowUp`, in `finishActivatedDeploy` (which also covers `maybeHashIdenticalUpdate` because it calls `finishActivatedDeploy` when `recorded` is false), and on the normal deploy path. `recorded` additionally requires `priorLog.url_smoke` present, `skipped === false`, `urls_checked > 0`.
- `scripts/shutdown-core.ts` — shutdown wrangler config passes `"drop-trailing-slash"`; smoke after liveness; `url_smoke` in rewritten receipt.
- `SKILL.md`, `kit/quickref.md` — catalog row, overview line, config field, smoke description.
- `package.json` — `url-smoke.test.ts` added to `test:cf-pages-deploy`.

### `e999f4437` (test-side, all under `Test-Change:` trailers)

- `test/_helpers/site-fixture.ts`, `test/_helpers/network-fixture.ts` — fixture dists emit canonical, og:url, sitemap.xml; shutdown receipt fixture carries `url_smoke`.
- `test/offline-cloudflare/index.ts` — default liveness page gains self-canonical link.
- `test/deploy-core.test.ts` — fetch mock serves self-canonical HTML; new-case expectations corrected (smoke halt resets to prior state `domain_ready`, never `live`); reconcile sub-case moved to `redeploy-reconcile.test.ts` because the in-process runner cannot replay `deployments status` (env allowlist drops `WRANGLER_REPLAY_CASE`).
- `test/redeploy-reconcile.test.ts` — new reconcile gate case; liveness answers carry canonical.
- `test/shutdown-core.test.ts` — fetch mock serves self-canonical HTML.
- `test/url-smoke.test.ts` — corrected origin rewrite (scheme kept) and empty-dist case (assets only); assertions unchanged.

## Done-criteria proofs

- C1 (shared writer emits drop-trailing-slash without touching pitch/Workers bytes): `satellite wrangler config carries drop-trailing-slash assets handling` plus the full `dev-cf-workers-deploy` suite (473 tests) green on head — `check-cf-workers-deploy-1792311359957-2296211.log` (ran on `22ddadbc6` content-identical product files; final `akrogon verify` green on `e999f4437`).
- C2 (satellite and shutdown configs carry it): same config test + `shutdown preflight` cases in `check-deploy-suite-3` (84 pass).
- C3/C4 (each emitted URL fetched once; direct 200 + self-canonical or halt): `url-smoke.test.ts` 4/4 — `check-deploy-suite-3-1792311236696-2218850.log`.
- C5 (all success paths verify liveness then smoke; no smoke, no live): per-site hash-identical halt, receipt-reuse gate, follow-up halt in deploy-core; shutdown mock path; reconcile gate in `redeploy-reconcile.test.ts` — `check-deploy-suite-3`, `check-shutdown-proof-1792311259601-2272291.log`, `check-schema-recheck-1792311434163-2471685.log`.
- C6 (receipt without smoke evidence never reused): enforced at `finishActivatedDeploy` via the `recorded` predicate and required on every new receipt by the 1.1.0 schema clause; legacy 1.0.0 receipts still validate (`legacy Pages deploy evidence schemas` passes).
- `akrogon verify`: green on `e999f4437` — `check-cheap-1792311603081-2562787.log`.
- `skills:scan`: compliant, no surjection finding — `check-skill-scan-1792311557184-2556330.log`.
- `test:migrate-deploy-workers:typecheck` — `check-typecheck-workers-1792311264882-2285788.log`.
- `test:satellite-shutdown-proof` — `check-shutdown-proof-1792311259601-2272291.log`.

Red-first evidence (planner): `check-c3-c4-url-smoke-1792310790031-1820027.log` (module missing), `check-c1-c5-deploy-core-1792310794648-1821053.log` (4 new cases red, 48 green).

## Wall time

- deploy-suite runs ~10–15 s each; cf-pages-rest ~10 s; shutdown-proof ~5 min; cf-workers-deploy ~93 s; akrogon verify ~4 min each (three runs).

## Known limitations and unverified criteria

- `run-network.ts`'s `already_deployed` site-skip still never consults the deploy log; unchanged from base and noted in plan.md. The gate is enforced at finish (`finishActivatedDeploy`), which is the boundary where `live` is written.
- Smoke coverage beyond the four criterion-5 paths: the hash-identical update path and the shutdown receipt rewrite also run the smoke (plan D7), an over-implementation flagged for review.
- No live run (chart proof exists); offline harness + in-process mocks are the proof surface, as planned.

## check.fix (2026-10-18)

Refresh: base `5319be650` → `5d255da16d2296661ba7e3fe72b36a18c56e8353` (new origin/main); head rebased `a51dd1d92` → `4d4c35d3f`, then committed `3d88509e5`.

B repaired A-F1 (`f9523afb1` reproduction + `a51dd1d92` product): `skip_liveness_check` now records `url_smoke: {skipped: true}` and keeps the `LIVENESS_SKIPPED` halt on the per-site tail and `finishActivatedDeploy`; the staged `09-deploy/` and `deploying` state are preserved, and a skipped receipt still fails `recorded`. Plan D5 corrected under `## Implementation notes` in plan.md.

A repaired the two `Handed to A` items as missing cases on existing tools (commit `3d88509e5`, all changes test-only):

- B-F1 (criterion 1): `site-fixture.ts`'s shutdown wrangler wrapper now copies the generated `--config` file to `fixture.wranglerConfigPath`; `shutdown-core.test.ts` asserts `assets` is exactly `{directory, not_found_handling, html_handling: "drop-trailing-slash"}`. Deliberate break: `htmlHandling` removed from `shutdown-core.ts` → only the new case red (`check-bf1-break2`); restored → green (`check-bf-green`).
- B-F2 (criteria 4/5): `url-smoke.test.ts` adds a `Bun.serve` emulation honoring real redirect behavior, driven by the generated `renderWorkersStaticAssetsConfig` output — pass with `drop-trailing-slash`, `URL_SMOKE_FAILED` (307s) without it. Deliberate breaks: writer's `html_handling` emission removed → case red (`check-bf2-writer-break`); production `checkUrlSmoke` call stubbed to `skipped` → criterion-5 case red at `log.url_smoke` (`check-bf2-disconnect`); restored → green (`check-bf-green`, `check-bf-green2`).

Proofs on `3d88509e5`: `check cf-pages-full: 0` (`check-cf-pages-full-1792312278137-3378960.log`, 157/157 across the whole cf-pages suite — the shared `site-fixture.ts` change touches every file using it); `akrogon verify` green (`check-cheap-1792312332514-3429005.log`).

Wall time: break/green runs <1 min each; cf-pages-full ~22 s; akrogon verify ~5 min.

## check.fix (2026-10-18, merge repair after red memberless merge)

Rejected run: merge attempt `6c936ae4` on base/head `975f25d9c747f3dc9dacfeaf6d582ffc51879960` / `9c01dab80e101b4fe56906bcd6a28167ab68ca77`; recorded command `akrogon verify` (`merge_checks` `verify`) failed in `hooks:selftest` with 2 failures B named M-F2/M-F3 (`check-verify-1792327529785-3576774.log`).

Refresh: already on `origin/main` `975f25d9`; base/head unchanged before and after the repair refresh.

Reproducing command (two failing test files, same runner as `hooks:selftest`): `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/prereq-fails.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` → red on the rejected head, `check merge-repro2: 1 implementation/check-merge-repro2-1792327704046-3665159.log` (293 pass, 2 fail).

Repairs (commit `1eb96a834`, test files only):

- M-F2: `prereq-fails.test.ts` `not.toContain('smoke')` narrowed to `not.toContain('smoke/')` — the intended boundary is the live `smoke/real-cloudflare.test.ts` directory path; the leaf's offline `url-smoke.test.ts` remains covered by the per-file inclusion loop and the real suite command.
- M-F3: `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` gains the three `dev-cf-pages-deploy/validation/url-smoke` bindings (`optional.network_root`, `variants[deploy_mode=pitch].pitch_root`, `variants[deploy_mode=satellite].site_root`). Reviewed against the subroutine's actual inputs: the manifest declares the same calling-context inputs as every sibling validation subroutine (`dry_run`/`skip_liveness_check` are real runner inputs; the roots are the shared deploy-context declarations the sweep inventories), so the inventory records them rather than weakening the assertion.

Rerun on repaired head `1eb96a834` (base `975f25d9`): `check merge-repair-green: 0 implementation/check-merge-repair-green-1792327726539-3684987.log` — 295 pass, 0 fail, both prior failures green.

`akrogon verify` on `1eb96a834`: `verify cheap: 0 implementation/check-cheap-1792327770851-3699833.log`, `verify leaf 1eb96a8346f49cfab8ed586df64875b681d5c76e: green`. No merge checks run (this pass repairs the merge rejection; done-criteria proof reruns not required — the repair touches `.claude/hooks/tests/` only, outside every done-criterion surface).

Wall time: repro and repair runs ~3 s each; akrogon verify ~5 min.

## check.fix (2026-10-18, merge repair after isolated red merge)

Rejected run: isolated merge attempt `2d4cd56c` on base/head `e074c1a1a02c099c5af401bd26d2c31df2ad8341` / `7fabfe02fbd52fa5f8f2c6b9a6206a1aa793223a`; recorded command `akrogon verify` (`merge_checks` `verify`) failed in `test:cf-pages-deploy` with 2 failures B named M-F5 (`check-verify-1792351176614-3487744.log`, red on the rejected head: `expected the smoke to halt` for the redirect case and ENOENT on `products-we-use/index.html` for the canonical case).

Refreshes this pass: base `975f25d9` → `e074c1a1` (origin/main advanced with the re-recorded fixture-network content/dist); head rebased `1eb96a834` → `7fabfe02f`, then repair committed `0f4cf87f`. No conflicts.

Reproducing command: `bun test ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` (the failing file under the same runner). Red evidence on the rejected head is the recorded merge log above; the cause is the re-recorded fixture-network dist (landed on main) no longer emitting the hardcoded routes `/custom-shower-systems-and-body-sprays/pie-allen` and `/products-we-use`, so the redirect override never fired and the canonical file was absent.

Repair (commit `0f4cf87f`, test file only): both negative cases now select a real emitted page via a `selfCanonicalPage` helper that requires a `rel="canonical"` link equal to its own emitted URL inside the copied dist, and the canonical case asserts the substitution actually changed the page bytes. Neither control can silently miss its input; the URL/status (`URL_SMOKE_FAILED`, 307) and canonical-mismatch assertions are unchanged.

Rerun on repaired head `0f4cf87f` (base `e074c1a1`): `check mf5-repair-green: 0 implementation/check-mf5-repair-green-1792351264357-3821672.log` — 5 pass, 0 fail, both repaired cases green against the current fixture.

`akrogon verify` on `0f4cf87f`: `verify cheap: 0 implementation/check-cheap-1792351301034-3823557.log`, `verify leaf 0f4cf87f44024b980fc7769d4be29afc17f021b0: green`.

Wall time: repro/repair runs <1 min each; akrogon verify ~5 min.
