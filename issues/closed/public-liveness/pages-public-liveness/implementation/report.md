# Implementation report — pages-public-liveness

Run: serial-solo (config `implement: subagents`, every plan wave holds one unit). Paid worker runs: 0 (no workers spawned).

Base: `be597f3f52` (origin/main at implement end). Committed head: `9a8565431e`. Prior base `84e53c1e11`, prior head `779423a323` — the opening refresh rebased the planned-test commit onto the new base; the closing refresh was a no-op.

## Changed files and reasons

- `.claude/skills/_shared/libraries/cf-transport/transport.ts` — `CloudflareTransport` gains `queryDns` (one DoH JSON GET per resolver/type folded into named outcomes; first positive per type wins) and `pinnedFetch` (address URL + hostname TLS `serverName` + Host); `lookup` deleted; `resolveNs` kept for the nameserver check.
- `.claude/skills/_shared/libraries/cf-transport/index.ts` — export the new members and DoH types.
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` — `controls.doh` per-name NXDOMAIN override; `offlineFetch` answers `cloudflare-dns.com`/`dns.google` (world names get one fixed A record, others NXDOMAIN); registration registers the shared `queryDns` against `offlineFetch` and a `pinnedFetch` that answers hostname URLs; `lookup` member deleted; preload template gains `__TRANSPORT_PATH__`.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — settle and GETs re-plumbed through the transport: `settleAddresses` (single DoH round), `resolveLivenessAddresses` (poll-until-deadline halting `LIVENESS_SETTLE_TIMEOUT` naming each resolver's last answer), pinned GETs with manual redirect following (limit 20) and per-attempt address failover; return adds `addresses` beside `livenessCheck`.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` — `input.addresses` + `deps.{doh,pinned}`; with an injected `deps.fetch` the smoke never resolves (serving fakes); otherwise it settles once per run and pins every emitted URL with address failover.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — all three liveness-then-smoke callsites pass `addresses` through; `maybeHashIdenticalUpdate` keeps its own settle; pitch destructures `livenessCheck`.
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` — same address hand-off.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness.md` — documents the public DoH settle and pinned GETs.
- Tests: committed red at `779423a323`; three authored expectations corrected at `33d76ac054` (hung-resolver outcome legitimately absent under first-positive return; Bun's node:https compat never invokes `SNICallback` — the hostname-certificate 200/UA mismatch/no-ca matrix carries the proof; `resolveNs` still records `dns` kind, scan asserts the deleted `lookup` detail prefix; source scan excludes `*.test.ts`). Reconcile settle-timeout test patched fixture settle to 0 at `9a8565431e`.
- `test-fixtures/doh/` — byte-identical copies of the eight recorded DoH bodies + CAPTURED from `issues/chart/deploy-lane/fixtures/` (cmp-verified at plan time).

## Commands run (pasted results)

- `bun run test:cf-pages-deploy` on `9a8565431e`: `196 pass / 0 fail / 1017 expect() calls` (~18s).
- `bun test --isolate cf-transport.test.ts doh-pinned.test.ts test/smoke/real-cloudflare.test.ts` on `9a8565431e`: `16 pass / 1 skip / 0 fail` (live smoke skipped, needs credentials).
- `npx tsc --strict` on the owned sources (transport, liveness, url-smoke, shutdown-core, offline-cloudflare): exit 0. `bun run test:migrate-deploy-workers:typecheck` (includes deploy-core.ts): clean.
- `npx biome lint .claude/skills/_shared/libraries/cf-transport/ .claude/skills/dev-cf-pages-deploy/`: exit 0 (36 pre-existing warnings, no errors).
- `akrogon verify` on `9a8565431e`: `verify leaf ... : green` — receipt written.

## Criterion proofs

- C1 (deploy works with OS resolver dead): deploy-core lane cases "per-site deploy passes liveness and smoke with the OS resolver dead", "pitch deploy passes liveness with the OS resolver dead", shutdown "redeploy passes liveness and smoke with the OS resolver dead" — green; each asserts `lookupCalls === 0` and `dohCalls > 0`. Command `bun test --isolate ... deploy-core.test.ts shutdown-core.test.ts` inside `test:cf-pages-deploy` on `9a8565431e`: green.
- C2 (public DNS decides; per-resolver/type outcomes; failures never block): doh-pinned DoH cases over the eight recorded bodies — green on `9a8565431e`.
- C3 (pinned GET binds TLS to hostname): real local openssl-CA cases (match 200, mismatch reject, no-ca reject, Host + port preserved) — green on `9a8565431e`.
- C4 (no code path resolves hostnames for page fetches): liveness failover-in-one-attempt and redirect-hop-resolved-once cases — green.
- C5 (smoke resolve once/run, settle failure = LIVENESS_SETTLE_TIMEOUT): url-smoke cases + deploy-core hash-identical halt + redeploy-reconcile spawned halt on NXDOMAIN `controls.doh` — green on `9a8565431e`.
- C6 (zero production lookups): `no production source resolves hostnames through node:dns lookup` scan over `cf-transport/` + `dev-cf-pages-deploy/` — green; the `lookup` member is deleted and the seam registers `queryDns`/`pinnedFetch`.

## Known limitations

- Redirect-hop resolution uses the single settle round (no polling); a transient NXDOMAIN on a hop host fails the attempt (implementation note N4).
- IPv4 only per locked design; `mergeAddresses` reads type 28 defensively.
- The `dns` call kind remains in `OfflineCall` for `resolveNs` records; only the `lookup` detail prefix is gone.
- Live Cloudflare smoke (`test/smoke/real-cloudflare.test.ts`) is skipped without operator credentials — unchanged pre-existing gate.

## Known-red/base state

None observed in this leaf's lane: `bun run test:cf-pages-deploy` and the cf-transport suite are all green on the committed head; `akrogon verify` is green.

## check.fix repairs (2026-11-12)

Handed-off head `cce1e0217f`; base `ee56902b25` after the second refresh; committed head `01606f568d`.

- B-F4 → `501d866e94`: successful-AAAA case in doh-pinned.test.ts over the recorded fixtures; asserts both `positive.get(1)` and `positive.get(28)` (would go red if type-28 answers were dropped).
- B-F1 → `86f37e2f72` (regression test, shown red on the pre-fix head: 2 launches vs 1 cap-bounded round) + `a559926243` (fix): each settle round is capped by `min(SETTLE_POLL_SECONDS, time-left)`, no round launches after the deadline, a positive landing past a positive deadline does not count, and every page GET plus redirect-hop DoH query shares one per-attempt `AbortSignal`.
- B-F3 → `01606f568d`: `laneFetch` in deploy-core/shutdown tests counts direct non-API hostname requests; the three C1 lane cases assert `directPageCalls === 0`; a new lane-seam case proves a direct page request is detected (the detector a pinning bypass would trip); the network seam flags `pinned: true` on `pinnedFetch`-routed world requests and the live-run case asserts every page call is pinned; both suites' `lookupImpl` now throws by default.
- A-F1 (review-A): dismissed by B — `existingSkippedDeployLog` (preflight/index.ts:186) returns null when `skipLiveness`/`dryRun` is set, so the follow-up always carries real addresses; unreachable path, no fix needed.

Verification after repairs, on `01606f568d`: `bun run test:cf-pages-deploy` 199 pass / 0 fail; cf-transport suite 18 pass / 0 fail; strict tsc on owned files exit 0; `akrogon verify` green (receipt on `01606f568d`).

## Proof-command correction record (B review request)

The plan's criterion proofs named grouped `bun test` invocations (`bun test <file> ...`); the runs recorded above use the repository's configured runner `bun run test:cf-pages-deploy` (which invokes `bun test --isolate` over the same files plus the pre-existing lane tests) and `bun test --isolate` over the cf-transport files. Reason for equivalence: `--isolate` changes only module-registry isolation per file; every planned file and case runs (the plan's file list is a subset of the script's), and the deliberate-break evidence shows the detector works in this mode: the B-F1 settle-cap case went red against the pre-fix head (1.4 s, two launches vs one), the deploy-core `laneFetch` counter went red when a direct hostname request was made (new detector case), and B's own preload-bypass probe was replaced by the `pinned` flag assertion that a bypass cannot satisfy. Old command: `bun test <paths>`; new command: `bun test --isolate <paths>` / `bun run test:cf-pages-deploy`.

## check.fix round 2 (2026-11-12)

- Residual B-F1 → `e318e1a1e` (test reconciliation) + `32a453bde` (product): `liveness_settle_timeout_sec: 0` is an expired budget that now halts `LIVENESS_SETTLE_TIMEOUT` before any query launches, naming each resolver "no answer before deadline". Removed the first-round exemption, the `Math.max(remaining, 1)` cap floor and the zero-budget success bypass. Reconciled expectations: per-site C1 success case gets `settle=1`; the two liveness settle tests poll under `settle=1` with real sleep; NXDOMAIN lane/network cases assert zero DoH calls; new liveness case proves zero launches at zero budget.
- B-F5 was repaired by B at `2716b18b0d` (per-candidate timeout signals); my edits preserved it — the redirect-hop DoH query keeps its own bounded signal rather than a shared attempt signal.
- Verification on `32a453bde`: `bun run test:cf-pages-deploy` 200 pass / 0 fail; isolate liveness + cf-transport 31 pass / 0 fail; strict tsc clean; `akrogon verify` green.

## check.fix round 3 (2026-11-12) — red merge replay

Recorded in review-B.md merge section: attempt `d5e9ce41-7932-4d3b-a615-70f67692318d`, rejected run command `bun run framework:verify` red on head `bd8612ce10` (base `ee56902b25`), failing case `a successful AAAA reply lands in its own positive beside A` (Google's recorded A reply won the concurrent race). Reproducing command: `bun test --isolate --test-name-pattern "a successful AAAA reply lands in its own positive beside A" ./.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts`.

- `check f6-repro: 0` — green this run (nondeterministic race), logged `implementation/check-f6-repro-1794509628373-2874318.log`; the recorded failing output in `check-verify-1794509544328-2556364.log` stands as the red evidence.
- Repair `a45ba4b6f`: the A assertion accepts either resolver's recorded reply (both satisfy the first-positive contract); AAAA stays exact.
- Rerun on `a45ba4b6f`: `check f6-rerun: 0` green (`implementation/check-f6-rerun-1794509637253-2877686.log`); `bun run test:cf-pages-deploy` 211 pass / 0 fail (12 files, now including doh-pinned via B's wiring commit); `akrogon verify` green.
