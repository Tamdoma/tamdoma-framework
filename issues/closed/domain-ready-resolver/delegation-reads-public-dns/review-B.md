# Slot B review

Base `880da6e2331fb8b2ff81912cec406ff50b41a10b`. Head `a77625b0a7cba5286635d459cb8d4d374d9cfea8`. Verdict `fix`.

## Fixes

**F1. Criterion 6 has no test that detects a change to the 5000 ms cap or a bypass of the transport fetcher.** The real existing-mode CLI reaches the cap and fetcher at `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:505–506`. The offline CLI tests at `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts:664–703` check site state, halt code, and fetch destinations and record type. The offline answers settle immediately, and the seam assigns the same function to the registered transport and `globalThis.fetch` (`.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts:197,249–261`). Changing the cap to 60000 or substituting the global fetch therefore leaves the existing assertions satisfied. A slow public resolver would then hold up the real CLI beyond its specified bound, and the alternate fetch path would still satisfy the seam proof. The current values are correct in code. Extend the existing proof to observe the exact cap and distinguish the registered fetcher while still running the real DoH path offline. The shared transport tests already cover using a supplied cap, so the purchase proof can inspect the inputs without waiting for a timer to elapse.

**F2. The per-network command reference gives the wrong network destination.** `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md:52` says the documented command sends only GET requests to Cloudflare. Following the command for a site with an active zone sends the domain's NS query to Google as well. The current CLI proof records both destinations, and `subroutines/validation/verify-activation.md:7` names both. An operator or agent using the primary route instructions gets an incomplete account of where the domain name is sent. Update the route description to name the Cloudflare API and both public DNS resolvers, as required by Q1 and exercised by criterion 6.

## Verification

- `check review-b-purchase: 0 implementation/check-review-b-purchase-1795574293478-225135.log`. Ran the plan's `bun run test:cf-domain-purchase` at the reviewed head. All 28 fixture cases and 92 Bun tests passed.
- Read `implementation/check-impl-proof-fixtures-final-1795574175705-127267.log` at the head and `implementation/check-impl-proof-domain-ready-1795573907777-37724.log` and `implementation/check-impl-proof-transport-seam-1795573932225-37978.log` at `196225c8ed`. The final commit adds only a type annotation in `run-fixtures.ts`; the two earlier suites' inputs are unchanged. The proof commands match the plan and the runner configuration is unchanged. There was no proof-command replacement.
- Criterion 5 passes in the head's green leaf verify receipt `e871fea5-265d-4858-9200-5f6298e1231c` and `implementation/check-cheap-1795574163582-112656.log`. The earlier lint error was in the leaf's fixture script and the typed binding fixes it. The production transport, local resolver call path, and offline `dns` kind are removed. The Workers diagnostic and shared `queryDns` are unchanged.
- Confirmed the named cases in the kept deliberate-break logs for normalization, non-set classification at adoption and command boundaries, swapped halt codes, first-settle verdicts and a disabled offline NS answer. The criterion 1 fixture replays the recorded NXDOMAIN and matching NS bodies through the real transport. The CLI checks confirm the two halt codes reach site outcomes and the unverified outcome leaves purchase log and ledger bytes unchanged.
- Read the purchase skill and route references, activation and adoption docs, connector and post-purchase boundaries, and framework index. The changed behavior is documented except for F2. No `AREA.md` or index changed. No live or paid operations were launched in review.

## Test-Change trailers

Trailers from `origin/main..HEAD`, with the cited source checked against the diff.

| Commit | Path | Citation and review |
|---|---|---|
| `a77625b0a7` | `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` | Implementation lint repair adds the type only. The old cheap run reports `noImplicitAnyLet`, and every expectation remains intact. |
| `062301ff7f` | `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` | Design Q4 and its correction require deleting the OS DNS seam and answering type 2 from the exact zone row with the DoH control applied. |
| `a4eaa90fa5` | `.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts` | Design Q4 changes the injection, and criteria 2 and 6 add the halt and CLI cases. Existing no-lookup, mismatch and state assertions keep their meaning. |
| `a4eaa90fa5` | `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` | Design Q4 changes the injection, criteria 1–4 cover the new contract, and the design correction removes the old unresolvable-equals-mismatch case. The pass case still validates and persists a terminal log. |
| `a4eaa90fa5` | `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | Design's mock trim removes only `resolveNs`. The test's `lookup` behavior is retained. |
| `a4eaa90fa5` | `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` | Design correction removes the deleted probes and DNS-kind assertion. API, DoH, pinned fetch and unmatched-request assertions stay. |
| `a4eaa90fa5` | `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | Design Q4 removes the deleted kind. The assertion that no DoH request happens before the zero-budget halt stays. |
| `a4eaa90fa5` | `.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts` | Design's mock trim removes only `resolveNs`. The test's `lookup` behavior is retained. |
| `a4eaa90fa5` | `.claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts` | Design correction removes the deleted member and assertion and retitles the affected test. Fetch and registered transport coverage remain. |

All modified test paths under the installed path rule are cited. The new recordings and their `test-fixtures/doh/CAPTURED` entry fall outside that path rule.

## 2026-11-25 check.repair

Both fixes were repairable in slot B. Slot A recorded no fixes. Reviewed head was `a77625b0a7`.

- **F1** (`cd689e5903`). The existing Bun CLI test and offline preload now observe exactly two DoH inputs, each with `perRequestCapMs: 5000` and the registered transport fetcher. Before, the proof asserted neither input. The preload binds the registered offline fetch to distinguish it from the seam's global fetch and forwards each observed query through the real DoH implementation. The existing wire and outcome assertions still run. Brief criterion 6 and design Q2/Q4 supply the expected values. The plan's implementation notes record the added observation.
  - Old proof with both faults: `check repair-b-f1-old-coverage: 0 implementation/check-repair-b-f1-old-coverage-1795574604365-270966.log`. All 15 cases passed even with a 60000 ms cap and global fetch.
  - Updated proof with only the cap fault: `check repair-b-f1-cap-break: 1 implementation/check-repair-b-f1-cap-break-1795574626804-279005.log`. Criterion 6 reported 60000 for both queries.
  - Updated proof with only the fetch fault: `check repair-b-f1-fetch-break: 1 implementation/check-repair-b-f1-fetch-break-1795574635886-281832.log`. Criterion 6 reported `usesTransportFetch: false` for both queries.
  - With both temporary changes restored, `check repair-b-f1-domain-ready: 0 implementation/check-repair-b-f1-domain-ready-1795574643560-283968.log`. All 15 cases passed in the exact planned `bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts` run, covering criteria 2 and 6. The repair commits contain no production code changes.
- **F2** (`007c81e5f0`). The per-network route previously said “It sends only GET requests to Cloudflare.” It now says “Its only network requests are GETs to the Cloudflare API and the Cloudflare and Google public DNS resolvers.” The criterion 6 CLI test checks both resolver destinations. Design Q1 names both endpoints.
- Final head `007c81e5f098174b6c46716c3e594373d88e1f19`. `check repair-b-purchase: 0 implementation/check-repair-b-purchase-1795575071586-294744.log` ran the planned full purchase suite. All 28 fixture cases and 92 Bun tests passed. `akrogon verify` returned green on that head, receipt `2c81a6e7-527d-47d7-82ed-b10c0f646c8c`, with `cheap` exit 0 in `implementation/check-cheap-1795575088270-295061.log`. No review fixes remain.
