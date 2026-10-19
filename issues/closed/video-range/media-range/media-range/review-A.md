# review-A — media-range check.review

- Reviewed base: `630ddf37a` (rebased onto origin/main), head: `f5fa94260`
- Inputs: `plan.md` + implementation notes, `design.md`, `implementation/report.md`, diff `630ddf37a..HEAD`, live `deploy-core.ts` call sites.

## Fixes

### F1 — go_live media check fetches the disabled workers.dev origin, not the canonical host

`deploy-core.ts` in `runGoLive` (post-cutover, ~`:3856`):

```ts
await (dependencies.checkMediaRange ?? checkMediaRange)(
  handoff.inputs.project_root,
  liveCommitSha,
  config.worker.workers_dev_url,   // <- wrong origin
  "validation/media-range",
  fetch,
);
```

Realistic source: a confirmed non-dry `go_live` on the default `workers_dev_post_go_live: "disable_after_config_sync"` config — prep stamps this value for every new site (`deploy-core.ts:494`), and the go-live renderers set `workersDev: false` for it (`:838` upload path and `:862`/`3495` static paths), so the workers.dev host no longer serves the site after cutover. Plan D9 and the design sensor line name `https://${config.worker.canonical_host}` and `liveCommitSha` for this call.

Consequence today: any static site whose deployed commit contains media under `public/` halts `MEDIA_RANGE_FAILED` at the last step of go-live — the checker's full GET gets a non-200 from the disabled workers.dev host (or a raw fetch failure propagating past `writeFailure`). The deployment is live and cutover already mutated DNS, so a false `MEDIA_RANGE_FAILED` error blocks the success evidence and reports a live-broken state that does not exist. Neighboring post-cutover checks (`verifyServedCsp` at `:3827`, `probeUpload` at `:3843`) both fetch `https://${config.worker.canonical_host}`, proving the canonical host is reachable at that point. Criterion 6 hit (success/failure records through the real writers on the real phase path).

Fix: `config.worker.workers_dev_url` → `\`https://${config.worker.canonical_host}\`` at this call site only (workers.dev remains correct for review_deploy, bring_up and review_off, where the site is served on workers.dev and canonical is not yet cut over).

## Nits

- N1 — `REVIEW_WRAPPER_FILES` (`deploy-core.ts:531`) is dead: only `REVIEW_WRAPPER_SOURCES` is referenced. Repro: `grep -n REVIEW_WRAPPER_FILES deploy-core.ts` shows declaration only. Deferred: no consequence today; promotion = any code that reads the stale list.
- N2 — On a malformed `Range` after the counting pass consumed the source, `serveMediaRange` re-fetches the full asset instead of returning the already-fetched response. Extra origin request per malformed request, no behavioral change. Promotion = measured origin-load cost on media-heavy pages.
- N3 — `runReviewDeploy` runs `checkMediaRange` before `probeReviewWidget`, reversing plan D9's stated order ("after the widget probe"). Same halt-before-write semantics either way. Promotion = a probe ordering the plan pins for observability.

## Verification

- `git diff 630ddf37a..HEAD` fully read; all plan D1–D11 surfaces traced to the diff.
- `akrogon verify` receipt on prior head `1534c8bc` green; only trailer-only commits land since.
- `check cheap: 0` (`implementation/check-cheap-1792290263434-2481548.log`), `check cf-workers-deploy: 0` (`implementation/check-cf-workers-deploy-1792290200065-2374388.log`), `check deploy-core: 0` (`implementation/check-deploy-core-1792290066540-2309607.log`).
- Confirmed `workers_dev_post_go_live` enum has only `keep_enabled`/`disable_after_config_sync` (project-deploy.schema.json:43) and prep defaults to the disabled variant.

## Verdict

**fix** — one Fix (F1), three Nits.
