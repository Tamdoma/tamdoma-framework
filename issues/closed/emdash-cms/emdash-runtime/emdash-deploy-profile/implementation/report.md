# Implementation report: emdash-deploy-profile

Base: `37ca7c8d231cb6d030451097d692de0b79b553c5`
Head: `3154a25d3` (17 commits: 9 worker picks, 8 A commits)
Diff: 51 files, +3443/-118. No `issues/` paths on the branch.

## Changed files and reasons

Worker units, one brief each, landed in five waves:

- U1 `743928634` pins, five schemas, halt codes, contracts, static baselines. Baselines recorded from pre-edit code via `runPrep`, byte-stable across reruns.
- U2 `f1a3e5653` env template plus test-dir script plus typecheck list entries.
- U3 `c97e910fd` project-local runner with `secretPut` and `exportToFile`, pattern-package wrangler 4.143.1.
- U4 `780b4f9e8` twelve cf-rest methods with dry-run results, trigger env delegation.
- U5 `a26234d1c` runtime docs in SKILL.md, preflight.md, two prep manifests, builds-wiring, bring-up, quickref.
- U6 `0032f2cf7` emdash-profile library: constants, renderers, checker, account resolve, preflight, pure helpers.
- U7 `4061d2542` deploy-core prep, bring_up and go-live branches plus liveness opts and pin wiring.
- U8 `c7ae3e293` emdash fixtures plus 38 profile, runner and REST tests.
- U9 `9034a3cce` deploy-core test additions: shim, stubs, parity, pins, hermetic bring_up and go-live.

A commits:

- `67286775a` preflight `trigger_count` optional, filled at trigger audit (worker question: tag unknown inside preflight).
- `0245f8b2b` injectable `resolveTransportRemote` in bring_up deps (hermetic tests need it).
- `165b09052` adapter reconciliation C6: checker resolution bases, hardcoded `./src/worker.ts` main, `{mode: smart}` placement in schemas, contracts, deploy-core, fixtures, tests and four doc lines. Real adapter receipt, dist config and dry-run tail recorded as fixtures.
- `853d1d15b` subscription fixtures reconciled with the live capture (`prod_workers`, `images_v2_basic`).
- `0b0a50536` sender zone apex stripping with fail-first tests (live sender is a subdomain).
- `5b5cb8ab1` sender match on the real `name` field with fail-first tests (was invented `subdomain`).
- `4e94f243e` trigger audit redesign C7: Builds API has no trigger list or read, so the audit deletes the persisted preview uuid and trusts the persisted production uuid; R2 list unwrapped from `result.buckets`; `listWorkerTriggers` removed with its tests; delete tolerates 12019 already-absent.
- `3154a25d3` settings vars derived from `plain_text` bindings with fail-first tests (real settings carry no `vars` key).

## Commands run with pasted results

Unit verification (each wave plus final):

- `bun run test:cf-workers-deploy` → 209 pass, 1 fail across 2 files. The failure is `prep review files leave the consumer build output unchanged`, reproduced on a clean base worktree at `37ca7c8d2` (0 pass, 1 fail), so pre-existing and environmental (fixture tsc vs hoisted `@types/markdown-it`).
- `bun run skills:typecheck` → exit 0, both new files in the list.
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → ok. `bun run skills:scan` → 90 compliant, 0 failures. `bun run test:schema-version-bumps` → confirmation not required.

Live runs on TAMDOMA (throwaway worker `eddprobe-0930-01`, repo id 1397327642, both deleted after):

- Static prep plus bring_up → DONE. Worker tag `14c3b17f...`, production trigger `ad385cbb...`, preview trigger `60ff03df...`, first build success, liveness 200, sitemap skipped all_noindex.
- Emdash prep → DONE. Runtime block with derived names, `{mode: smart}`, workers.dev site URL, bun 1.4.2, inbox. Builds plus smoke preserved. No wrangler render, no `_headers`, authority without finalizer version.
- Emdash bring_up run4 → DONE after three fail-fast runs (zone strip, sender field, R2 unwrap; no resources stranded except run3's D1, reused by name in run4). Evidence: preflight paid plus sender plus wrangler 4.143.1, D1 `d95994e3...` plus KV `c601970b...` persisted, both OAuth secret names set, BUN_VERSION 1.4.2, preview removed, first build `b7fd4f0f...` success, GET / 200 in 25.8s, setup wizard 200 with no siteUrl refusal, entry proof with all five bindings.
- Read-back confirmations: secrets listed via `wrangler secret list` (both names, secret_text). Script settings show EMAIL send_email plus plain_text SITE_URL. Trigger env shows SITE plus BUN_VERSION. Preview re-delete returns 12019 (proven absent). Setup page title "EmDash Admin".
- Go-live run3 → DONE after two DNS-timing runs (propagation; google caught up, quad9 DoH unreachable from here). Evidence: `emdash_site_url` https://eddprobe-0930-01.tamdoma.ai read back from settings, readiness ready, domain 200, workers.dev 404 under disable_after_config_sync.
- Cleanup → worker, DNS (already absent with worker), D1, KV, R2 (0 objects), repo all deleted, each proven by list read-back.

Artifacts: `implementation/evidence/` holds redacted bring-up, go-live, prep and static evidence plus final deploy.yaml. A values scan over the archived files confirms no secret value present (`EVIDENCE_CLEAN`).

Wall time: installs and unit commands seconds each; typecheck about 1 min; static bring_up about 3 min; starter scaffold plus install about 4 min; emdash bring_up about 4 min; each go-live about 5 min; cleanup seconds.

## Slow-run record

In-branch fixes, each with fail-first tests: sender apex strip, sender `name` field, R2 `buckets` unwrap, trigger audit redesign, settings vars derivation, adapter reconciliation (checker bases, hardcoded main, smart placement), subscription fixture values. No other leaf's code touched.

Reused stages: static bring_up kept as scaffolding. Run4 reused run3's partial D1 by name read-back (allocation is name-idempotent; run3 persisted nothing). Go-live run3 reused the rendered config from run1 (same content, new commit).

Blocked checks: none. Quad9 DoH is unreachable from this machine but the gate needs two of three public resolvers and passed on cloudflare plus google.

## Known limitations

- Out-of-band triggers are undiscoverable: the Builds API has no list or read, so the audit covers the persisted pair only.
- Every push to main triggers a CI build that redeploys; starter pushes deployed half-baked configs onto the probe worker before bring_up (confirmed the pin-IDs rule, harmless here).
- Dry-run output parser accepts the KiB gzip form only; a MiB form halts build-failed.
- `secretPut` halts on empty values even in dry runs (fail-fast choice).
- `exportToFile` writes the output file even on failure and keeps only placeholders in the record.
- Existing static projects need project-local wrangler installed or they halt with a clear message.
- Static pin moved 4.54.0 to 4.143.1 per plan C2; cross-version behavior delta unprobed.
- The minimal starter is not the L6 kit; adapter churn reconciles in L6.

## Unverified criteria

None. AC1 through AC8 verified: AC1 suite green modulo the proven pre-existing failure, AC2 through AC4 by unit tests, AC5 through AC7 by the live runs above, AC8 by typecheck exit 0.

## Repair round 1 (check.fix)

Before: `3154a25d3` (reviewed head). After: `15a379736`.

A-direct docs: quoted three subroutine frontmatter descriptions (backticked colons broke YAML parsing), catalogued four `emdash_placement` identities in `KNOWN_OBJECT_INPUT_DEFECTS`, scoped the temp-config guarantee plus artifact-authority paragraph to static with emdash failure-state sentences, fixed the template target to root `.env.example`.

Worker R1 `0d3d6f054`: restore DNS on `BUILDS_TRIGGER_FAILED` plus `BUILD_POLL_FAILED` with two restore tests; `exportToFile` no longer writes the wrangler-owned file and verifies existence, with an executable-shim test replacing the stdout-write test; page-loop pagination for D1, KV and subscriptions with page-two tests; three prep-validation tests (schema conditional, missing inputs, bun mismatch); template-pointer suffix on both env-value halts with substring assertions.

Verification after repair: suite 217 pass plus the one pre-existing failure; typecheck exit 0; parity, contracts, scan and schema-bumps green; `hooks:selftest` 1974 pass, 0 fail (the 8 review-found failures resolved). No live rerun: all repairs are covered by unit tests, and the changed live paths (restore codes, delete tolerance, pagination, messages) either preserve tested behavior or trigger only on failure branches.

## Repair round 2 (check.fix)

Before: `15a379736` (round 1 head). After: `8aafd0a04`.

Worker R2 `8176a7d36`: removed the 50-page list cap so pagination runs until the first short page, with a page-51 boundary test proving all three lists find a 5001st target; resolved the export existence check against the runner project root, with a relative-output shim test mirroring the absolute case. Both tests verified red before the fixes.

Verification after repair: suite 219 pass plus the one pre-existing failure; typecheck exit 0; parity, contracts green; `hooks:selftest` 1974 pass, 0 fail. No live rerun: pagination and path resolution are covered deterministically by unit tests against the real client and runner.
