# Implementation report: emdash-offer-join (slot A)

Outcome: implement done. All `checks` and every runnable done-criterion proof are green on the head. Real-hub proof (U7) was not run.

- Base SHA: `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`
- Head SHA: `cec45302738dcabef27ac9e1c9c169b2e5d1a767` (12 commits, 39 files, +5411 -295)

## Base-red history (resolved)

A first `bun run test:emdash-conversion` on `7fc625b27` failed 5 tests (448 pass, 1668 s). Four were red on base `ac98d5c13` too (detached base checkout, deps installed, worktree removed):

| Test | Cause on base |
|---|---|
| `overlap-deploy-core` | Stale pinned hash. Expected `dc80b3b4…`, received `8025abe5…`. |
| `route-fidelity` | `navigate: daemon_start_failed`. The browser daemon Unix socket path is too long under the seat's long `TMPDIR`. |
| `simple-banner` | Same socket path cause. |
| `spine` | Same socket path cause. |

The fifth, `served-page-proof`, is a timing flake under full-suite load. It passes alone and on base.

Base logs: `evidence/conversion-4-files-base-ac98d5c13.log` (4 pass, 3 fail, 148 s), `evidence/route-fidelity-base-ac98d5c13.log` (0 pass, 1 fail, 55 s). First leaf log: `evidence/test-emdash-conversion-leaf-7fc625b27.log`.

The operator then committed `cec453027` on the leaf branch: short `/tmp` browser runtime dir in `route-fidelity` and `simple-banner`, and the current hash in `overlap-deploy-core`. Those three tests are now part of the leaf diff.

## Commands and results

| Command | Head | Exit | Wall |
|---|---|---|---|
| `bun test` of the 5 previously red conversion files | `cec453027` | 0 (8 pass, 0 fail) | 307 s |
| `bun run test:emdash-conversion` | `cec453027` | 0 (453 tests, 46 files) | 1606 s |
| `bun run hooks:typecheck` | `cec453027` | 0 | 1 s |
| `bun run contracts:verify` | `cec453027` | 0 | 0 s |
| `bun run hooks:parity` | `cec453027` | 0 | 1 s |
| `bun run hooks:verify` | `cec453027` | 0 | 96 s |
| `bun run hooks:selftest` | `cec453027` | 0 | 92 s |
| `bun run test:emdash-offer-join` | `7fc625b27` | 0 | 475 s |
| `bun run test:emdash-launch` | `7fc625b27` | 0 | 178 s |
| add-offer, add-offer-publish, end-offer, unit suites | `7fc625b27` | 0 (202 pass) | 468 s |

The last three rows ran on `7fc625b27`. `cec453027` only changes three conversion tests, so they were not rerun.

Logs in `evidence/`: `test-emdash-conversion-leaf-cec453027.log`, `conversion-5-files-leaf-cec453027.log`, `final-cheap-cec453027.log`, `cheap-proofs-summary.log` (earlier run, includes the first `hooks:verify` and `hooks:selftest` failures).

## In-branch fixes

- `input-manifest-vocabulary` red in `hooks:verify` and `hooks:selftest`: new subroutine docs mark `offer_slug` required, `SKILL.md` marks it optional. Fixed with five `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` entries (`7fc625b27`).
- Offer rendered blank: block registry not updated in the route step. Fixed in `c3a26c54b` with a real-server render test.
- Entry SEO missing: `createDraftEntry` sends `seo` in the create POST (`c3a26c54b`).
- end-offer "other routes unchanged" failures (4 tests): shared browser context recorded an asset only on the route that got a 200. Fixed with per-route `captureRoutes` (`49ab05ab0`, `cec3e71c7`), with a fail-first test.
- U5 M2: a U4 test used `publish` as its unknown-mode word. Changed to `bogus` (`c3a26c54b`).

## Changed files and reasons

- `scripts/lib/emdash-api.ts`: typed REST client, no delete method.
- `scripts/lib/offer-content.ts`, `offer-routes.ts`, `offer-registry.ts`, `site-capture.ts`: shared offer mapping, route writes, block registry entries and per-route capture. `build-seed.ts` and `write-profile.ts` use them, first-offer output unchanged.
- `scripts/add-offer.ts`: check, schema, routes, publish with receipt `add-offer-receipt-v1`.
- `scripts/end-offer.ts`: redirect or 410, unpublish, hide collection, receipt.
- `.claude/extensions/emdash-add-offer/`, `advertising-landing-page.md`, `SKILL.md`, `kit/quickref.md`, five subroutine docs, `package.json` script `test:emdash-offer-join`: wiring and docs.
- Tests, helpers and fixtures for all of the above, plus splice cases in `extension-selection-flow.test.ts` and the lint entries in `validate-handoff-schema.test.ts`.
- `overlap-deploy-core.test.ts`, `route-fidelity.test.ts`, `simple-banner.test.ts` (operator commit `cec453027`): base-red fixes.

## Limitations

1. Media ids are not read back on resume.
2. Crash windows at `createEntry` and publish are not covered by the receipt.
3. A missing `workers-prep.json` is not a refusal.
4. `EmDashApi` has no redirect read.
5. The real `joinDeploy` is only exercised through a double.
6. The approved static side is built by the harness.
7. A trace holds the full preview token.
8. The upstream `captureSite` keeps `.catch(() => undefined)`.
9. `served-page-proof` can flake under full-suite load (passes alone and on base).

## Unverified criteria

- Criteria 10 and 12 (real-hub parts): U7, the live Cloudflare and GitHub run, was not started.
- R2/N5: the join gate on a real EmDash build is unproven until a real run.

## check.fix round 1 (2026-10-02)

Before: `cec453027`. After: `3a6950815` (worker commit `816a2473d`, cherry-picked). Worker worktree removed.

### Repairs

| Finding | Repair |
|---|---|
| A-F1 | `check` and `schema` take required `--deploy-evidence-dir` (I11). Join evidence is read there. The harness writes it to `.spec/workspaces/<ws>/logs/development/dev-cf-workers-deploy/`. Docs and SKILL.md list `deploy_evidence_dir`. |
| B-F2 | `verifyReceipt` reads each recorded media id with new `EmDashApi.getMedia`. A 404 is `RECEIPT_DRIFT` (I12). |
| B-F3 | `createDraftEntry` records a missing `entry_id` from the recorded `draft_entry` id and rev, with no create request (I13). |
| B-F4 | Baseline and served checks include each running offer's `/<slug>/v/<variant>` routes (I14). |

Each repair has a test that failed on the old code (worker logs `c1-red.log`, `keep-*-red.log`).

### Commands after the repair (head `3a6950815`)

| Command | Exit | Wall |
|---|---|---|
| `bun run hooks:typecheck` | 0 | 2 s |
| `bun run contracts:verify` | 0 | 0 s |
| `AKROGON_BASE=ac98d5c13 bun run hooks:parity` | 0 | 1 s |
| `bun run test:emdash-offer-join` (132 tests, includes end-offer) | 0 | 511 s |
| `bun run hooks:verify` | 0 | 138 s |
| `bun run hooks:selftest` | 0 | 102 s |
| `bun run test:emdash-launch` | 0 | 176 s |

`test:emdash-conversion` was not rerun. The repair touches no conversion code (`add-offer.ts`, `emdash-api.ts`, add-offer docs and test helpers only).

### Earlier blocker: U7 inputs (resolved, the operator added the hostname variable and the registry)

U7 needs a hub hostname on a Tamdoma Cloudflare zone. The by-name check (after the operator fixed the deny rules) found these present: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`, `TAMDOMA_EMDASH_BACKUP_BUCKET`, `EMDASH_TOKEN`. It found `TAMDOMA_HUB_HOSTNAME`, `TAMDOMA_EMDASH_HUB_HOSTNAME` and `TAMDOMA_CF_ZONE_ID` absent. The `.env` holds no other hostname, domain or zone variable (listed by name: only `TAMDOMA_EMAIL_SENDER_DOMAIN`, the email sender). No real `deploy-accounts.yaml` exists in the registered checkout. The only copies are test fixtures under `.temp/`.

Operator action:
1. Add `TAMDOMA_EMDASH_HUB_HOSTNAME` to `.env` (`add TAMDOMA_EMDASH_HUB_HOSTNAME to .env`): a hostname on a Cloudflare zone in the Tamdoma account that the test hub may use, which the operator picks.
2. Create `.spec/shared/infrastructure/deploy-accounts.yaml` from `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml` (account label `tamdoma-primary`) with that zone.

Then run U7 per the plan (launch, add-offer phases 1 to 6, `end-offer` with `gone` and `--confirm-ads-stopped`, cleanup with listing proof) and keep evidence in `implementation/hub-run/`.

### Unverified criteria

- Criteria 10 and 12 (real-hub parts) and R2/N5 (join gate on a real EmDash build).

## U7 live run (2026-10-02), stopped by D14

Worker worktree `emdash-offer-join-u7` (detached at `3a6950815`), no code changes. Evidence: `hub-run/`. Both runs used the Tamdoma account, hostname from `TAMDOMA_EMDASH_HUB_HOSTNAME`, resource prefix `emdash-offer-join-u7`.

### Run 1: stopped at criterion 1

`launch-core.ts` (line 599) commits only the conversion receipt's `written_paths`, never `removed_paths`. `write-profile` deletes the static `src/pages/about.astro`, the launch commit leaves the deletion out, and the stale file beats `[slug].astro`. `GET /about` returns 200 with an empty body, and first-boot fails with `FIRST_BOOT_COLLECTION_DRIFT`. Evidence: `hub-run/run1-launch-core-removed-paths-mismatch/`. Owner: `emdash-launch`. Not fixed here (D14). Cleanup proven by listing.

### Run 2: criterion 1 passed, stopped at criterion 2

Workaround for run 1: a scratch fixture without `about.astro`, not committed (`hub-run/scratch-fixture.diff`).

| Step | Result | Wall |
|---|---|---|
| Static bring-up (attempt 3) | pass | 63.2 s |
| Convert (6 steps) | pass, 0 issues | 61 s total |
| launch-preflight, launch | pass | launch 287.0 s |
| first-boot (2 cron events captured first) | pass, 0 findings | 52.7 s |
| Baseline go-live to the hub domain | pass | 100.9 s |
| Hub `captureSite` baseline (7 routes) | pass | 16.0 s |
| Join prep (twice) | pass | 21.0 s, 19.2 s |
| add-offer `check` (with `--deploy-evidence-dir`, the real join prep dir) | pass | 0.4 s |
| add-offer `schema` | pass | 15.9 s |
| add-offer `routes` | pass | 3.8 s |
| Approved static build, production push | pass | 0.6 s, 3.2 s |
| Join bring-up | **fail** `CUSTOM_DOMAIN_HTTP_FAILED` | 245.9 s |
| Cleanup | pass | 18.5 s |

This run is the first real-input proof of the repaired F1: `add-offer-check` read `hub-check.json` and `workers-prep.json` from the real deploy-written folder and passed.

### Finding M2 (outside this leaf, D14): join bring-up requires 200 on the joining offer's own routes

`deploy-core.ts` `runJoinBringUp` and `fetchJoinRouteStatuses` require 200 on the joining offer's routes. In the add-offer flow those routes are 404 until publish, because the kit pattern `pattern-emdash-offer-route.astro` returns 404 for a draft entry, and publish must come after the bring-up (the preview compare needs the deployed routes). Live: `/autumn-promo`, `/autumn-promo/v/early` and `/autumn-promo/v/late` returned 404, `/spring-sale`, `/spring-sale/v/alt` and the setup page returned 200. The routes were deployed (deployment `7790dcdd-f7ed-41b1-be78-58663647f4f8`, about 56 s from push). Evidence: `hub-run/join-bring-up.log`, `hub-run/join-spec-evidence/workers-deploy-error.json`, `workers-bring-up.json`. This is R2/N5 confirmed. Owner: `dev-cf-workers-deploy` (`offer-join-deploy`). Repair options for that owner: the join bring-up tolerates 404 on the joining offer's routes until publish (recommended), or the routes are declared `optional_routes` (hides the check).

### Other observations

- The join prep unchanged-output gate is empty on an EmDash hub: the dist holds only `client` and `server`, `routesCompared` is 0, the routes sit in `notBuilt`, and the gate passes without comparing anything.
- Static bring-up attempt 2 halted `SITEMAP_HOST_MISMATCH` while four push-triggered builds ran. Attempt 3 passed unchanged.
- The cron tail captured 0 scheduled events in 22 minutes, then 2 within 278 s on a fresh tail. Cause unknown.
- A hub project needs an `origin` remote or the join push fails with `GITHUB_PUSH_FAILED`. The `end-offer` `off_site` push has the same need.

### Cleanup, proven by listing

Both runs returned the account to the baseline inventory: 31 Workers, 23 domains, 7 D1, 4 KV, 10 R2, 0 DNS, 0 Access apps, 59 GitHub repos, 2 build tokens. Read-backs return 404 for the Worker, D1, KV, R2, both Builds triggers, the repo connection and the GitHub repo. Files: `hub-run/cleanup-deletes.log`, `cleanup-verify.log`, `evidence/inventory-before-cleanup.json`, `evidence/inventory-after-cleanup.json`. A secret scan over `hub-run/` found 0 hits. No resources were left behind.

### Unverified criteria

- Criterion 10: add-offer `publish`, `preview-compare.json`, `publish.json`, `served-checks.json`, served captures, and the route time-to-show (R3).
- Criterion 12 (real part): `end-offer` with `gone`, `ended-checks.json`, and the unchanged proof of the first offer and `/spring-sale/v/alt` on the real hub.
- Human-only items not performed: GitHub OAuth sign-in on the domain, client invite.

Operator action: repair M2 in `dev-cf-workers-deploy` (and the run-1 `launch-core.ts` defect in `emdash-launch`) in the owning leaves, then rerun U7 at the final commit.
