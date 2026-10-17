# Review A — upload-deploy-config

Base `d6231cde2`, reviewed head `41e1db499`. Blind initial review of the full diff `d6231cde2...HEAD`.

## Evidence read

- Diff: `deploy-core.ts` (render overlay, review-off branch + `assertStaticUploadReviewOffConfig`, `static_config_proof` variant, bring-up bucket/lifecycle ensure, `probeUpload` + two call sites), `contracts.ts`, `deploy-log.schema.json` (`oneOf` alternative), `deploy-error.schema.json` + `halt-codes.ts` (two codes), `r2-lifecycle.ts` (new) + `run-setup.ts` import-back, docs (`SKILL.md`, `kit/quickref.md`, `review-deploy.md`), tests (`deploy-core.test.ts` block + `upload-review-rejection.test.ts` + Miniflare fixture).
- `akrogon verify` receipt in report: `verify leaf 41e1db49: green`; suite runs `upload-deploy-config-final` 316/0, `fleet-final` 253/0, both typechecks clean.
- Live surface checked: `kit/upload-settings.json` shapes match `uploadRatelimits`/`probeUpload` usage (`namespaceId` is a string, matching wrangler's `namespace_id: string`); `kit/upload-worker.mjs` sends exactly the four asserted download headers and reads `x-file-name` case-insensitively; `UPLOAD_KIT_FILES[0]` = `upload-worker.mjs` = asserted `main`; schema `oneOf` arms discriminate on disjoint `required` sets; `projectHasUploads` includes the `runtime === "static"` guard so emdash can't reach the upload block; join/emdash upload entries are fenced by `assertUploadScope` upstream (landed in base).
- No `AREA.md` touched by the diff; none exist in either affected skill directory — no stale-pointer review applies.
- `docs/reference-index.md` unchanged and unchanged-correct: the diff adds no indexable top-level file (r2-lifecycle.ts is inside an already-indexed libraries dir).
- Test-Change trailers: `ed25e327f` (new cases, cited correctly) and `ccc11ec46` (stub correction citing real `UPLOAD_KIT_MISMATCH head_differs` output — the blanket `Bun.spawn` stub broke `assertUploadKitHeadBytes`' `git show`; the git-passthrough helper is the right fix). Both named paths, both satisfy the rule.

## Fixes

- F1 — `probeUpload`'s fetches carry no timeout. `deploy-core.ts` `probeFetch` (~`:3305`) calls global `fetch` without `signal`; every other fetch in this file uses `AbortSignal.timeout(30000)` (`:987`, `:1051`, `:1614`, `:2246`, `:2616`). Realistic source: a real network stall or half-open socket against the workers.dev or canonical edge during a live go-live — ordinary TCP behavior, no exotic setup needed. Consequence today: confirmed `runGoLive` hangs indefinitely with no halt, no rollback trigger, and no operator-visible error; at the post-attach call site (~`:3518`) domains are already attached while `live_commit_sha` and evidence are never written, leaving the leaf's deploy state inconsistent until an operator kills the run. Criterion hit: DC4 (the probe is part of the confirmed cutover path; a probe that cannot terminate silently holds cutover). One-line repair: `signal: AbortSignal.timeout(30000)` in `probeFetch`'s init (both POST and GET flow through it).

## Nits

- N1 — `assertStaticUploadReviewOffConfig` checks `r2_buckets` contains an entry with binding `UPLOADS` but does not compare `bucket_name` to the config's recorded bucket. Deferred: the candidate is built by `wranglerConfigFromProject(config)` in the same call, so a wrong bucket name is unrepresentable today; promotion evidence would be a second candidate source or a test mutating `bucket_name` post-render.
- N2 — the probe GET does not send `cf-connecting-ip`; the POST does. Deferred: rate limiting is per-IP and one probe GET cannot approach the 120/60s download limit; the header's purpose is per-visitor limit simulation for the POST.
- N3 — `ensureR2Rule` gained `verifyAfterAdd` purely for dry-run recording. Deferred: documented in-code, fleet callers keep the default, and the dry-run semantics are locked by the planned test.
- N4 — worker-reported: `ratelimits` assertion matches binding names only, not namespace/limit values. Deferred: locked-test literals ("x" namespace strings) define the contract and the kit JSON is the single source; schema also leaves values unpinned per plan note.

## Verdict

`fix` — F1 blocks; it is in the leaf's own new code and the repair is contained to `probeFetch`.

Verification: F1 confirmed by reading `probeFetch`/`probeUpload` in the committed head and grepping the file's fetch-timeout convention; all other criteria verified green by the cited runs. No criterion untested; no test mocks the unit under test (probe tests stub the network boundary, not `probeUpload`).
