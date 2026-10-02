# Implementation report: emdash-offer-join (slot A)

Outcome: STOPPED. `bun run test:emdash-conversion` (done-criterion 13) is red on base. Phase ended with `akrogon phase emdash-offer-join failed`.

- Base SHA: `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`
- Head SHA: `7fc625b275e148dc9a1f78a3c35f53bbea1769d9` (11 commits, 36 files, +5392 -285)

## Red on base

Command: `bun run test:emdash-conversion` (453 tests, 46 files).

Leaf run (head `7fc625b27`): 448 pass, 5 fail, 1668 s. Log: `implementation/evidence/test-emdash-conversion-leaf-7fc625b27.log`.

| Test | Leaf | Base `ac98d5c13` | Cause |
|---|---|---|---|
| `overlap-deploy-core`: "deploy-core overlap is the one export line only" | fail | fail | Hash mismatch. Expected `dc80b3b4…`, received `8025abe5…`. The leaf does not touch `dev-cf-workers-deploy`. |
| `route-fidelity`: "documented convert and import routes forward gate inputs and land evidence in the resolved dir" | fail | fail | `SCRIPT_EXECUTION_ADAPTER_FAILED: navigate: daemon_start_failed` |
| `simple-banner`: "simple_banner fixture converts with banner preserved and all gates green" | fail | fail | A step exits 1 (expected 0), same browser start failure. |
| `spine`: "spine runs four stages with real and recorded modes and leaves the committed fixture identical" | fail | fail | `runSpineCli` exits 1 (expected 0), same browser start failure. |
| `served-page-proof`: "prove passes when new appears and old is gone on the canonical URL" | fail | pass | Timing flake under full-suite load (polls >= 3 within 2 s). Alone on the leaf: 3 pass, 0 fail (`served-page-proof-leaf.log`). |

Base runs (detached checkout of `ac98d5c13`, deps installed, worktree removed afterwards):
- 4 files (overlap-deploy-core, simple-banner, spine, served-page-proof): 4 pass, 3 fail, 148 s. Log: `implementation/evidence/conversion-4-files-base-ac98d5c13.log`.
- `route-fidelity` alone: 0 pass, 1 fail, 55 s. Log: `implementation/evidence/route-fidelity-base-ac98d5c13.log`.

No file in the leaf diff touches these four tests or what they exercise. The browser daemon does not start in this environment on base either.

Operator action: fix the browser daemon start (`navigate: daemon_start_failed`) and the `overlap-deploy-core` expected hash on main, then rerun `bun run test:emdash-conversion` on the leaf.

## Commands and results (head `7fc625b27`)

| Command | Exit | Wall |
|---|---|---|
| `bun run hooks:typecheck` | 0 | 2 s |
| `bun run contracts:verify` | 0 | 0 s |
| `bun run hooks:parity` | 0 | 1 s |
| `bun run test:emdash-offer-join` | 0 | 475 s |
| `bun run test:emdash-launch` | 0 | 178 s |
| `bun run hooks:verify` (first run) | 1 | 94 s |
| `bun run hooks:selftest` (first run) | 1 | 95 s |
| `bun run hooks:verify` (after fix) | 0 | 96 s |
| `bun run hooks:selftest` (after fix) | 0 | 93 s |
| `bun run test:emdash-conversion` | 1 | 1668 s |

Add-offer, end-offer and unit suites: 202 pass, 7m48s. Summary log: `implementation/evidence/cheap-proofs-summary.log`.

## In-branch fixes

- `input-manifest-vocabulary` red in `hooks:verify` and `hooks:selftest`: new subroutine docs mark `offer_slug` required, `SKILL.md` marks it optional. Fixed by five `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` entries in `validate-handoff-schema.test.ts` (`7fc625b27`).
- Offer rendered blank: block registry not updated in the route step. Fixed in `c3a26c54b` with a real-server render test.
- Entry SEO missing: `createDraftEntry` now sends `seo` in the create POST (`c3a26c54b`).
- end-offer "other routes unchanged" failures (4 tests): shared browser context recorded an asset only on the route that got a 200. Fixed with per-route `captureRoutes` (`49ab05ab0`, `cec3e71c7`), with a fail-first test.
- U5 M2: a U4 test used `publish` as its unknown-mode word. Changed to `bogus` (`c3a26c54b`).

## Changed files and reasons

- `scripts/lib/emdash-api.ts`: typed REST client, no delete method (`081f88636`).
- `scripts/lib/offer-content.ts`, `offer-routes.ts`, `offer-registry.ts`, `site-capture.ts`: shared offer mapping, route writes, block registry entries and per-route capture. `build-seed.ts` and `write-profile.ts` use them, first-offer output unchanged.
- `scripts/add-offer.ts`: check, schema, routes, publish with receipt `add-offer-receipt-v1`.
- `scripts/end-offer.ts`: redirect or 410, unpublish, hide collection, receipt.
- `.claude/extensions/emdash-add-offer/`, `advertising-landing-page.md`, `SKILL.md`, `kit/quickref.md`, five subroutine docs, `package.json` script `test:emdash-offer-join`: wiring and docs.
- Tests, helpers and fixtures for all of the above, plus splice cases in `extension-selection-flow.test.ts`.

## Limitations

1. Media ids are not read back on resume.
2. Crash windows at `createEntry` and publish are not covered by the receipt.
3. A missing `workers-prep.json` is not a refusal.
4. `EmDashApi` has no redirect read.
5. The real `joinDeploy` is only exercised through a double.
6. The approved static side is built by the harness.
7. A trace holds the full preview token.
8. The upstream `captureSite` keeps `.catch(() => undefined)`.

## Unverified criteria

- Criteria 10 and 12 (real-hub parts): U7, the live Cloudflare and GitHub run, was not started because this pass ends in the stop.
- Criterion 13: red on base, see above.
- R2/N5: the join gate on a real EmDash build is unproven until U7.
