# Implementation report: delegation-reads-public-dns

Slot A, implement pass, 2026-11-25. Serial-solo (plan D9: every wave holds one unit). No workers, no sub-briefs, no paid operations. No env requirements (`akrogon status` `Missing:` lines empty). Base after final refresh: `880da6e233` (origin/main); committed head: `a77625b0a7`.

## Changes

| File | Change | Reason |
|---|---|---|
| `.claude/skills/_shared/libraries/cf-transport/transport.ts` | `resolveNs` member, `node:dns/promises` import and header mention deleted | D8, criterion 5 |
| `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` | `offlineResolveNs` and `dns` call kind deleted; `offlineFetch` answers type 2 for exact zone names with trailing-dotted `name_servers`, honoring `controls.doh[name]` | D7, criterion 6 |
| `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` | `CF_ZONE_DELEGATION_UNVERIFIED` added to `HALT_CODES`; `DELEGATION_RESOLVERS` constant; `adoptExistingZone` takes `queryDns` (D4) and runs one call per resolver both awaited (D1); verdict per D2; halt rendering per D5; pass record per D6; `ResolveNs`/`resolveNsDefault` deleted | D1–D6, criteria 1–4 |
| `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts` | `RunDomainReadyOptions.queryDns` replaces `resolveNs`; `lookup` passes it; header comment updated | D4 |
| `subroutines/validation/verify-activation.md` | Rewritten: two public resolvers, per-resolver attempts, both halt codes, no polling | plan docs line |
| `subroutines/prep/adopt-existing-zone.md` | `queryDns?` signature, `CF_ZONE_DELEGATION_UNVERIFIED` added to the failure list | plan docs line |
| `subroutines/phases/per-network.md` | "one nameserver read per public resolver over DNS-over-HTTPS"; halt list gains the new code | plan docs line |

Tests were written in the plan pass (commit `84828eb36a`, rebased as `a4eaa90fa5`); implementation wrote no test except the typed-binding repair below.

## Commits

- `a4eaa90fa5` test commit (plan pass, rebased onto `880da6e233` without conflict)
- `062301ff7f` wave 1: transport removal and seam type-2 answer
- `196225c8ed` wave 2: purchase-lane verdict, wiring and docs
- `a77625b0a7` repair: typed `adopted` binding in `run-fixtures.ts` (biome `noImplicitAnyLet` is error-severity in this repo; the untyped declaration in the plan-pass test broke the cheap lint step on the leaf tree)

## Refreshes

- Before first unit: rebased `84828eb36a` onto `origin/main` — base `6c7fa4b3bf` → `880da6e233`, head `84828eb36a` → `a4eaa90fa5`, clean, main touched no leaf file.
- After last unit: already up to date, no move.

## Proof results

| Criterion | Command | Commit | Result | Kept log |
|---|---|---|---|---|
| 1–4 (adoption verdict, record, halts) | `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` | `a77625b0a` | 28/28 PASS, exit 0 | `check impl-proof-fixtures-final: 0 implementation/check-impl-proof-fixtures-final-1795574175705-127267.log` |
| 2, 6 (command boundary, offline seam wiring) | `bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts` | `196225c8e` (inputs unchanged by `a77625b0a`, which touches only `run-fixtures.ts`) | 15 pass 0 fail, exit 0 | `check impl-proof-domain-ready: 0 implementation/check-impl-proof-domain-ready-1795573907777-37724.log` |
| 5 (OS resolver gone; production compiles) | `bun run framework:verify:cheap` inside `akrogon verify` (skills:typecheck et al.) | `a77625b0a` | exit 0 | `verify cheap: 0 implementation/check-cheap-1795574163582-112656.log` |
| Seam/transport regressions (trimmed suites) | `bun test --isolate` over cf-transport, doh-pinned, self-test, redeploy-reconcile, deploy-core, shutdown-core | `196225c8e` (inputs unchanged by `a77625b0a`) | exit 0 | `check impl-proof-transport-seam: 0 implementation/check-impl-proof-transport-seam-1795573932225-37978.log` |
| Leaf verify | `akrogon verify` | `a77625b0a` | `verify leaf a77625b0a7cba5286635d459cb8d4d374d9cfea8: green` | stdout in `implementation/report.md` context; verify keeps its own receipt |

An earlier `akrogon verify` on `196225c8e` ran red (`verify cheap: 1 implementation/check-cheap-1795573986612-72022.log`). The retry (`check cheap-retry: 1 implementation/check-cheap-retry-1795574046666-92267.log`) reproduced it; judgment read both logs: the single error-severity diagnostic was `noImplicitAnyLet` in the leaf's own `run-fixtures.ts` — a cause inside the leaf diff, so no known-red judgment applied and it was repaired in `a77625b0a`. The thousands of `useNodejsImportProtocol` infos/warnings in the same log are pre-existing base diagnostics at warning/info severity and are not errors.

Wall time of minutes-sized commands: `akrogon verify` ≈ 4–5 minutes per run (three runs total: one red on `196225c8e`, one green on `a77625b0a`, plus the aborted duplicate early in the pass). All other commands are seconds.

## Deliberate-break and red evidence

Recorded in `plan.md` with per-condition traces; all plan-pass red logs cited there (`implementation/check-red-plan-*.log`). Green confirmations of the correct verdict shape before the test commit: `check green-plan-final-*` logs. Implementation reproduced exactly the verified shape.

## Known limitations and unverified criteria

- The 5000 ms per-request cap value is not observable in the fast offline runs (every answer settles in milliseconds); it is a constant in the wiring reviewed as code (plan, criterion 6).
- A symmetric defect normalizing neither side of the set comparison could in theory pass the criterion-1 case while being wrong; traced in plan.md as unreachable for the decided implementation, which applies `normalizeNameserver` to both sides in one expression.
- `redeploy-reconcile`, `deploy-core`, `shutdown-core`, `self-test`, `cf-transport` and `doh-pinned` suites pass with the deletions applied (proof above); `network-deploy.test.ts`, `wrangler-replay.test.ts` and `run-satellite-update-replay.test.ts` are exercised by the full `framework:verify` merge lane, not leaf scope — the leaf `checks` config runs only `cheap`, which passed.
- No test was removed beyond the design's correction list; no existing expectation changed except the `resolveNs`-coupled injections rewritten per the locked design.

## Lessons

No new reusable lesson found. The `noImplicitAnyLet` failure is repo lint policy catching ordinary untyped code, not a mechanism worth a lesson line.
