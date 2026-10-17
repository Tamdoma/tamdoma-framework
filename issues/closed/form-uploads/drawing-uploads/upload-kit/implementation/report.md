# Implementation report: upload-kit

Mode: serial-solo (one wave, one unit) — A implemented directly, no workers.

## Changed files

- `kit/upload-settings.json` (new) — the single home for paths, bindings, limits, types, caps and retention, per plan D1–D2.
- `kit/upload-worker.mjs` (new) — POST `/_uploads` upload handler, GET `/_uploads/<key>` download handler, everything else to `env.ASSETS.fetch`. Implements D3–D10.
- `test/upload-worker.test.ts` — committed red at planning (`adffae4e6`), then two corrections by A, each in its own commit with `Test-Change:` trailer:
  - `1320ed21e` — DC3 test used one shared limiter fake for all three bindings; its `keys` mixed site keys into the per-IP assertion (red: expected true, received false). Per-binding fakes; assertion tightened to `key === site.example:<ip>`.
  - `5fede8136` — biome `lint/useIterableCallbackReturn` on the spy-restore `forEach` plus `noNonNullAssertion` warnings; braces and `?.`, no expectation changed.

## Base and head

- Base: `28d1f011c` (`origin/main`, unchanged at refresh — rebase no-op)
- Head: `5fede8136` — commits `adffae4e6` (planned tests), `bde0553ba` (kit files), `1320ed21e`, `5fede8136` (test corrections).

## Commands and results

- `akrogon run-check --name 'upload-kit-tests' -- bun test --timeout=30030 ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts`
  - run `4f12b511` on `adffae4e6`: red, module-not-found (intended red for missing kit files, recorded in plan.md).
  - on `bde0553ba`: 24 pass / 1 fail — the DC3 shared-limiter test defect above (test bug, not product).
  - on `5fede8136`: 25 pass / 0 fail / 59 expect calls. Seconds.
- `npx --no-install biome lint` on the three leaf files: clean after `5fede8136`.
- `akrogon verify` on `5fede8136`: `verify cheap: 0`, `verify leaf …5fede8136: green`. Minutes (~4 min). First verify attempt on `1320ed21e` was red on the lint error above; fixed and re-verified.

## Done-criteria proof map

| Criterion | Test proving it | Result |
|---|---|---|
| 1 round-trip, key shape, headers | "same-origin POST returns { url }…" — key regex, no client name in key, stored `customMetadata.name`, identical bytes, attachment/nosniff/noindex/no-store/server content-type | pass |
| 2 refusals + ASSETS fallthrough | 14 tests: 415 ext, 413 streamed cap+1 without content-length, 400 empty/missing/malformed name, 403 origin, 400 malformed keys ×4, 404 unknown key, 405 ×2, ASSETS passthrough ×3 | pass |
| 3 limits + host keys | sequential 200s then 429 under reported limit; `site.example:<ip>` IP keys, `site.example` site key; download limiter 429 | pass |
| 4 retention refusal | `retentionDays+1`-old key → 410 while object exists; `retentionDays`-old → 200 | pass |
| 5 no key/content logging | console spies through upload/download/refusals; neither key nor body marker in logged args | pass |

## Limitations

- Real R2/ratelimits binding behavior and Workers Builds deploy were proven at charting (readiness.yaml proofs, 2026-10-15); this leaf's coverage is the fake-binding boundary per the standing design.
- `downloadIp` limit 120/60s and namespace `911103` are plan choices (D2), not probe-proven values — binding shape is; the numeric value lands when the deploy leaf renders it.
