# Implementation report — upload-deploy-config

Base `d6231cde2` (post-refresh; plan-era base `84a74f14` moved past by `upload-scope-guards` — rebased clean, test commit replayed as `ed25e327f`). Committed head `41e1db499`. Mode `subagents`; wave 1 = U1+U2 in parallel, wave 2 = U4+U6 in parallel. U5 was already landed during `plan.synthesis` and dropped out.

## Worker waves

| Unit | Worker | Commit on lane | Result |
|---|---|---|---|
| U1 render+proof | sa-1 (`a5fb8781d` picked as `763c582dc`) | deploy-core.ts render overlay, review-off branch + `assertStaticUploadReviewOffConfig`, contracts.ts + deploy-log.schema.json proof union | 10/10 own tests green; A reverted one extra change (below) |
| U2 r2-lifecycle | sa-2 (`2b521d6d9` picked as `57a19b75a`) | new `libraries/r2-lifecycle.ts`; run-setup.ts imports back + `SetupRule` alias | fleet 253/253, deploy subset 24/24, typecheck clean |
| U4 bucket+probe | sa-3 (`6025229c5` picked as `a336f5312`) | halt codes + schema enum, `runBringUp` bucket create + `ensureR2Rule`, `probeUpload` + two call sites, `ensureR2Rule` gained `verifyAfterAdd` flag | 15/15 upload block, 86/86 regression, 20/20 fleet, typechecks clean |
| U6 docs | sa-4 (`d4c8bbed3` picked as `41e1db499`) | review-deploy.md, SKILL.md, kit/quickref.md | text-only, `git diff --stat` verified |

## A corrections

- U1 shipped a `reviewOff.commitSha === undefined` gate that skipped the `config_declared` route-declaring `wrangler deploy` after review-off and fell into the API-attach path — a plain-site behavior change beyond scope. A reverted it (`ccc11ec46`) and corrected the locked test's stub to `installUploadBringUpStubs` (git passthrough) after debugging showed `assertUploadKitHeadBytes` calls `git show` via `Bun.spawn` and the blanket `{}` stub produced `UPLOAD_KIT_MISMATCH head_differs`. `Test-Change:` trailer on the same commit.

## Changed files and reasons

- `scripts/deploy-core.ts` — upload render overlay on `wranglerConfigFromProject`/`wranglerGoLiveConfigFromProject`; review renderer kept plain; `assertStaticUploadReviewOffConfig` + `static_config_proof` variant; `runBringUp` bucket create + lifecycle ensure before first deploy (`client` hoisted above the deploy); `probeUpload` POST/GET with download-header asserts before DNS mutation and post-attach on the canonical host; `verifyAfterAdd=!dryRun` so dry-run records create+add without re-list assert.
- `scripts/libraries/contracts.ts` — `static_config_proof` union member `{main, run_worker_first, r2_binding, ratelimit_bindings}`.
- `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json` — `UPLOAD_BUCKET_SETUP_FAILED`, `UPLOAD_PROBE_FAILED`.
- `data/deploy-log.schema.json` — upload `static_config_proof` alternative (`oneOf`).
- `scripts/libraries/r2-lifecycle.ts` (new) — `LabelledRule`, `R2Rule`, `parseLabelled`, `enabledRules`, `parseLockRules`, `parseLifecycleRules`, `ensureR2Rule` extracted from fleet.
- `admin-emdash-fleet/scripts/run-setup.ts` — imports back from the library, `SetupRule` alias kept.
- `test/deploy-core.test.ts` — planned upload-deploy block + `r2_buckets` answer in `installLiveBringUpStubs` (plan.synthesis commit `ed25e327f`) + A's stub correction (`ccc11ec46`).
- `test/upload-review-rejection.test.ts` + `test/fixtures/upload-review-miniflare/` — Miniflare Lens-rejection cases (plan.synthesis commit).
- `subroutines/phases/review-deploy.md`, `SKILL.md`, `kit/quickref.md` — upload render/bucket/probe/halts documentation and the workers.dev test-only rule.

## Commands and proofs

- `check upload-deploy-config-final: 0` `check-upload-deploy-config-final-1792112700887-1370880.log` — `bun test deploy-core.test.ts upload-review-rejection.test.ts`, 316 pass / 0 fail on `41e1db499` (~79s).
- `check fleet-final: 0` `check-fleet-final-1792112713409-1412303.log` — fleet suite 253/253 on `41e1db499`.
- `check typecheck-final: 0` + `check deploy-typecheck-final: 0` `check-deploy-typecheck-final-1792112721566-1417804.log` — `hooks:typecheck` and `test:migrate-deploy-workers:typecheck` (the latter covers deploy-core.ts).
- `verify leaf 41e1db49: green` `check-cheap-1792112752064-1419723.log` — `akrogon verify` on committed head.
- Wave worker check lines cited in each return: `u1-render`, `u1-regression`, `u1-typecheck`, `u2-fleet`, `u2-deploy`, `u2-typecheck`, `u4-upload`, `u4-regression`, `u4-fleet`, `u4-typecheck`.

## Criterion → proof

- DC1 render: `prep emits the upload render`, `go-live committed wrangler.jsonc carries upload fields`, `review render ... byte-identical` — green in `upload-deploy-config-final`.
- DC2 review-off proof: `review-off of an upload site ... static_config_proof` + `assertStaticUploadReviewOffConfig` table — green.
- DC3 bucket/lifecycle: create/skip/halt/dry-run cases — green; fleet parity via `fleet-final`.
- DC4 probe: ordering before `deleteDnsRecord`, after widget probe when review on, both post/get failure halts — green.
- DC5 Lens rejection: both Miniflare cases — green.
- DC6 join keeps upload wrangler: green.

## Known limitations / unverified criteria

- Worker-noted: `ratelimits[].namespace_id` is a string from the kit JSON; assertion is binding-name/exact-value where the locked test demands, not a strict namespace-value check.
- `ensureR2Rule`'s `verifyAfterAdd` flag exists only for dry-run call sites; fleet callers keep the default true.
- Miniflare fixture install is inside the test (green already; ~minutes on a cold cache — plan-size note only).
- No unverified done-criteria.

## Wall time

`upload-deploy-config-final` ~79 s; `fleet-final` ~3.5 s; `akrogon verify` ~10 min (fresh-checkout cheap suite).
