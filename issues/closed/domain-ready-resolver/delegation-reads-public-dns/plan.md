# Plan: delegation-reads-public-dns

Slot A plan.synthesis, 2026-11-25. Base `6c7fa4b3bf`. No env requirements: `akrogon status` shows no `Missing:` lines (needs: none; the DoH calls are unauthenticated). No operator blockers.

## Decisions

- **D1. One `queryDns` call per resolver.** `adoptExistingZone` launches one `queryDns` call per resolver with `resolvers: [resolver]` and awaits both with `Promise.all`. A single-resolver `queryDns` never drops an outcome (its early exit only deletes siblings of a positive, and there are none), so every attempt is recorded in `outcomes` exactly once. Q2's "one call per resolver" is read as one queryDns invocation per resolver; `queryDns` itself is unchanged (locked exclusion).
- **D2. Verdict.** Pass when any resolver's `addresses` set equals the zone's set compared with `normalizeNameserver` on both sides (trailing dots, case, order all normalized away); mismatch when at least one resolver returned `addresses` and none equals it; unverified when no resolver returned `addresses`. `nxdomain`, `no-answer` and `failure` never count as a set. No try/catch: `queryOne` folds every failure into the outcome, so rejection is unrepresentable.
- **D3. Wiring.** `DELEGATION_RESOLVERS = ['https://cloudflare-dns.com/dns-query', 'https://dns.google/resolve']` exported once from `domain-purchase-core.ts`; type literal `2`; per-request cap `5000` ms (bound source: the pages lane settle poll cap). The DoH fetcher is `cloudflareTransport().fetch` read at call time inside `adoptExistingZone`, exactly as liveness's `queryAddresses` does, and stays separate from the Cloudflare API `fetcher: FetchLike` parameter.
- **D4. Dependency seam.** `adoptExistingZone(fetcher, token, account_id, domain, queryDns?)` with `queryDns: CloudflareTransport["queryDns"]` defaulting to `cloudflareTransport().queryDns` (evaluated at call time, so a registered offline transport or a patched `globalThis.fetch` is honored). `RunDomainReadyOptions.resolveNs` becomes `queryDns` (same type, same default); `finishSites` `lookup` passes it through. `ResolveNs` and `resolveNsDefault` are deleted.
- **D5. Halt rendering.** One renderer for both halts: per attempt, `<resolver>: <rendered outcome>` joined `'; '` in constant `DELEGATION_RESOLVERS` order; `addresses` renders the wire strings comma-joined as returned, `failure` renders `failure <error>`. Both halts carry `resolver_outcomes` in context. UNVERIFIED message: no resolver returned a set, names outcomes, says rerun later. MISMATCH message names each resolver's returned set through the same rendering and pins the sentence `a recent nameserver change needs a later rerun`.
- **D6. Pass record.** `propagation_check.attempts` on pass only (unchanged): one entry per resolver `{ resolver, outcome, nameservers? , timestamp }`, `outcome` the outcome kind, `nameservers` only for `addresses`, `all_resolved: true`, TTL keys stay `null`. No schema change (`purchase-log.schema.json` `attempts` items are free objects).
- **D7. Offline twin.** `offlineFetch` answers `type=2` only for an exact `state.zones[].name` match with that zone's `name_servers` each suffixed one trailing dot, Status 0; `controls.doh[name]` set forces Status 3 regardless of type; every other name/type keeps today's shapes (type 1 world hostnames positive; anything else Status 3). `offlineResolveNs` and the `dns` member of `OfflineCall["kind"]` are deleted.
- **D8. Deletions.** `CloudflareTransport.resolveNs` and its `realTransport` member, the `node:dns/promises` import and the header comment mention in `transport.ts`. No new static guard (locked: removal is the fix; a call to the deleted member is a type error).
- **D9. Serial-solo waves.** Two units in two one-unit waves: every wave ends up holding exactly one unit because criterion 6's proof (U2) needs the seam's type-2 answer (U1) landed first, so implement-issue's serial-solo rule applies: A implements the plan itself with no workers.

## Open for the plan (design) — answered

- *Whether any other file names `CloudflareTransport.resolveNs` (repo grep at plan time).* Grep of the worktree (2026-11-25): the only production readers are `transport.ts` itself, `domain-purchase-core.ts`, `domain-ready.ts` and the offline seam preload; `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` imports only `resolve4/resolve6` (exclusion, untouched); `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/no-network.ts` references `node:dns` inside a fixture that asserts network refusal, unrelated. Test doubles carrying `resolveNs` (`domain-ready.test.ts`, `run-fixtures.ts`, `cf-transport.test.ts`, `self-test.test.ts`, `deploy-core.test.ts`, `shutdown-core.test.ts` mocks, `redeploy-reconcile.test.ts` `dns` assertion) are all owned edits in this leaf, already applied in the test commit — answering the design's (A,B,C) note that a leftover `resolveNs:` key in a test double would send that test to the live DoH endpoints.

## Brief/design conflict notes

None. Design wins were not needed; brief and design agree.

## Read-first paths

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`adoptExistingZone`, `normalizeNameserver`, `HALT_CODES`)
- `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts` (`finishSites` `lookup`, header comment)
- `.claude/skills/_shared/libraries/cf-transport/transport.ts` (`queryDns`, `queryOne`, `DohQueryResult`)
- `.claude/skills/_shared/libraries/cf-transport/index.ts` (exports)
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (PRELOAD `offlineFetch`, `OfflineCall`)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (`queryAddresses` pattern: `cloudflareTransport().fetch` read at call time; `RESOLVERS`; 5000 ms bound source)
- `.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`, `test/domain-ready.test.ts`
- `.claude/skills/_shared/libraries/cf-transport/doh-pinned.test.ts` (fixture replay pattern)
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json` (free attempt objects)
- `learnings/LESSONS.md` read; none apply to this change (no browser-heavy async expects, no new machinery).

## Units and waves (serial-solo: every wave holds one unit)

### Wave 1 — U1: transport removal and offline-seam type-2 answer

Owned paths:
- `.claude/skills/_shared/libraries/cf-transport/transport.ts` (delete `resolveNs` member, `node:dns/promises` import, header mention)
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (delete `offlineResolveNs` and `dns` call kind, add type-2 answer per D7)

Test surfaces already committed in the plan pass: `cf-transport.test.ts` trims, `offline-cloudflare/self-test.test.ts` trims, `redeploy-reconcile.test.ts` `dns` assertion removal, `deploy-core.test.ts` and `shutdown-core.test.ts` mock trims.

Must land first: nothing. Later units depend on it: U2's criterion-6 proof runs `domain-ready` under this seam.

Verification: `bun run framework:verify:cheap` (typecheck steps prove the member deletion compiles, criterion 5); the seam/transport tests listed under criterion proofs.

### Wave 2 — U2: purchase-lane DoH verdict, wiring and docs

Owned paths:
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (D1–D6)
- `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts` (D4 plus header comment)
- Docs (one line each below)

Test surfaces already committed: `run-fixtures.ts` (criterion 1–4 cases plus rewrites), `domain-ready.test.ts` (injection rewrite, criterion-2 command test, criterion-6 seam tests).

Depends on: U1 (criterion-6 proof needs the seam's type-2 answer).

Verification: `bun run test:cf-domain-purchase` plus `framework:verify:cheap`.

## Affected docs (one line each)

- `.claude/skills/dev-cf-domain-purchase/subroutines/validation/verify-activation.md` — rewrite: two public resolvers over DoH, per-resolver attempts on pass, the two halt codes, still no polling.
- `.claude/skills/dev-cf-domain-purchase/subroutines/prep/adopt-existing-zone.md` — update the `adoptExistingZone` signature (`queryDns?` for `resolveNs?`) and the failure-code list (adds `CF_ZONE_DELEGATION_UNVERIFIED`).
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` — step 2 "one nameserver read" becomes one read per resolver over public DoH; the domain-ready halt list gains `CF_ZONE_DELEGATION_UNVERIFIED`.
- `.claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts` header comment — "one NS read per site per run" becomes one NS read per public resolver per site per run.
- No other agent or human doc is affected (grep over `.claude/skills/dev-cf-domain-purchase/` and the transport/pages lanes found no other mention).

## New fixture inputs (committed in the plan pass)

- `.claude/skills/_shared/libraries/cf-transport/test-fixtures/doh/cloudflare-example.com-NS.json`, `google-example.com-NS.json` — recorded raw bodies, capture command `bun fetch` of `<resolver>?name=example.com&type=2` with header `accept: application/dns-json` exactly as `queryOne` sends it, 2026-11-25T02:12Z, both answered `hera.ns.cloudflare.com.`, `elliott.ns.cloudflare.com.` (Status 0).
- `.claude/skills/_shared/libraries/cf-transport/test-fixtures/doh/cloudflare-zz-no-such-name-4k7q2.com-NS.json` — raw NXDOMAIN body (Status 3), same capture command and date.
- Provenance lines appended to `test-fixtures/doh/CAPTURED`; capture scratch script (`/tmp/capture-doh-ns.ts`) deleted after use. Never hand-patch these bodies; re-record with the same command.

## Criterion proofs, red evidence and condition traces

Commands run through `akrogon run-check`; logs under `implementation/`. Sizes: seconds each except `cheap` (tens of seconds). Rerun trigger for all: any change to the leaf's touched files; the DoH fixtures are committed recordings replayed by the tests, so no fresh outside call is ever needed.

### Criterion 1 (pass with one NXDOMAIN and one matching resolver; attempts per resolver)

Test: `run-fixtures.ts` case `adoption passes when one resolver NXDOMAINs and the other answers the zone nameservers` — real `queryDns` over `globalThis.fetch` replaying the recorded bodies verbatim: cloudflare returns the recorded NXDOMAIN body, google returns the recorded example.com NS body; the zone's `name_servers` are the same names uppercased, no trailing dots, order reversed, so trailing dots, case and order all exercise the comparison. Asserts pass plus `attempts` holding exactly one entry per resolver naming the resolver URL, its outcome kind, nameservers for the answering resolver, and a timestamp.
Proof command: `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts` (runner exists at base; also inside `bun run test:cf-domain-purchase`). Size: seconds.
Red evidence:
- Missing behavior at base: `check red-plan-fixtures-missing: 1 implementation/check-red-plan-fixtures-missing-1795573127448-3766488.log` — the case fails because the old API ignores the DoH path.
- Condition trace (normalization must hold for trailing dots, case, order): decision D2's comparison can violate it by comparing un-normalized strings. Case: the criterion-1 case itself (zone entries uppercase without dots vs wire lowercase with dots). Deliberate break: comparison on raw strings without `normalizeNameserver` → red, `check red-plan-c1-normalization-break: 1 implementation/check-red-plan-c1-normalization-break-1795573573681-4129521.log` (`FAIL adoption passes when one resolver NXDOMAINs...`), reverted after the run. A symmetric normalization defect on both sides would cancel and evade this case; traced: the zone-side entries differ from the wire data in case and dots, so any implementation dropping normalization on either side fails the case; only an implementation that independently normalizes nothing but rewrites one side through the other could pass falsely, which is not a reachable defect of D2 since D2 names `normalizeNameserver` for both sides.
- Green confirmation of the same suite with the correct verdict shape (throwaway implementation, discarded): `check green-plan-final-fixtures-scratch: 0 implementation/check-green-plan-final-fixtures-scratch-1795573642338-4137084.log`.

### Criterion 2 (UNVERIFIED, context per resolver, command leaves log and state unchanged)

Tests: adoption-level `run-fixtures.ts` case `adoption halts unverified when no resolver returns a nameserver set` (three hand-built outcome combinations: nxdomain+nxdomain, nxdomain+no-answer, failure+nxdomain; exact `resolver_outcomes` strings asserted); command-level `domain-ready.test.ts` test `delegation-unverified: the command leaves the log and ledger unchanged and reports the code in NETWORK_INCOMPLETE` (one case per outcome kind at the `runDomainReady` boundary; purchase log bytes and ledger bytes compared before and after; code asserted inside the `NETWORK_INCOMPLETE` outcomes).
Proof commands: `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`; `bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts`. Size: seconds.
Red evidence:
- Missing behavior: same red fixtures log as criterion 1 plus `check red-plan-domain-ready-missing: 1 implementation/check-red-plan-domain-ready-missing-1795573128492-3766607.log` (`(fail) delegation-unverified: ...` — at base the OS resolver throws ENOTFOUND into the old MISMATCH path).
- Condition trace (the halt must be UNVERIFIED, never MISMATCH, when no resolver returned a set): decision D2's answered-set classification can violate it by counting a non-positive outcome as a set. Case: all three adoption combinations and the three command cases. Deliberate break: `answered` extended to nxdomain/no-answer/failure kinds → red in both suites, `check red-plan-c2-nonset-as-set-break: 1 implementation/check-red-plan-c2-nonset-as-set-break-1795573592628-4130203.log` (`FAIL adoption halts unverified...`) and `check red-plan-c2-nonset-command-break: 1 implementation/check-red-plan-c2-nonset-command-break-1795573600432-4130675.log` (`(fail) delegation-unverified: ...`), reverted after each run.
- Condition trace (log and ledger unchanged on halt): decision D4/D5 wiring writes nothing before the verdict because `adoptExistingZone` returns before `writeTerminal` runs; a violation would require moving the writes ahead of the adoption return, which the unchanged-log bytes assertion catches in the same command test. Traced through the call chain: `lookup` throws the halt before any write call site in `finishSites` executes, and the per-site catch skips the write block entirely — no intermediate mutation exists between the verdict and the catch.
- The deliberate break the brief names (mapping the case back to the mismatch code) is exactly violation 3 above: the unverified outcomes halt MISMATCH and every case in the criterion-2 tests goes red.

### Criterion 3 (MISMATCH only for an answered, different set)

Test: `run-fixtures.ts` case `adoption halts mismatch when resolver nameservers differ from the zone` — hand-built inputs: cloudflare answers `x.ns.other-dns.com.,y.ns.other-dns.com.`, google answers `z.ns.parking.example.`; asserts the code, both rendered sets in the message, and the pinned sentence `a recent nameserver change needs a later rerun`. Command-level coverage: existing `C4` case (rewritten injection) asserts site-3 fails `CF_ZONE_DELEGATION_MISMATCH` inside `NETWORK_INCOMPLETE`.
Proof commands: as criterion 2. Size: seconds.
Red evidence:
- Missing behavior: red fixtures log above (`FAIL adoption halts mismatch...` at base, old path ignores the injected DoH dependency).
- Condition trace (mismatch must not collapse into unverified or drop the rerun sentence): decision D5's branch assignment can violate it by swapping the codes. Case: the criterion-3 case asserts the exact code and sentence; the criterion-2 cases catch the reverse direction. Deliberate break: halt codes swapped between branches → red, `check red-plan-c3-codes-swapped-break: 1 implementation/check-red-plan-c3-codes-swapped-break-1795573609914-4131121.log` (both `FAIL adoption halts unverified...` and `FAIL adoption halts mismatch...`), reverted.

### Criterion 4 (slower matching resolver still passes)

Test: `run-fixtures.ts` case `adoption passes when the slower resolver answers the matching set` — hand-built: cloudflare settles immediately with a different set, google settles after a 50 ms delay with the matching set; asserts pass and two recorded attempts.
Proof command: fixtures suite. Size: seconds.
Red evidence:
- Missing behavior: red fixtures log (`FAIL adoption passes when the slower resolver...`).
- Condition trace (both resolver calls must settle before the verdict): decision D1's `Promise.all` can violate it by racing or early-returning. Case: the criterion-4 case. Deliberate break: verdict reads only the first settled call's outcomes (`Promise.race` shape) → red, `check red-plan-c4-first-settle-break: 1 implementation/check-red-plan-c4-first-settle-break-1795573584712-4129959.log`, reverted.

### Criterion 5 (OS resolver path gone from production)

Proof: `bun run framework:verify:cheap` (its `skills:typecheck` step typechecks the skills tree with the member deleted; `hooks:typecheck` and `fingerprint:typecheck` cover the rest). Size: tens of seconds. No dedicated test: a surviving caller is a compile error, and the deliberate-break requirement does not apply to a deletion proven by the typechecker (no new behavior). Rerun trigger: any change under `.claude/skills`.
Green at base plus tests-only commit is expected to stay green (tests are excluded from the typecheck); the implementer reruns it after the product edits.

### Criterion 6 (production default wiring under the offline seam)

Tests: `domain-ready.test.ts` `delegation-reads-public-dns criterion 6: the offline seam answers production-wired NS reads and the site reaches domain_ready` and `delegation-reads-public-dns criterion 6: controls.doh halts the site unverified with log and state unchanged`. Both run the real CLI (`scripts/domain-ready.ts` as a child process) with no injected dependency under `installOfflineCloudflare`; the positive case asserts exit 0, `DONE`, ledger `domain_ready`, `propagation_check.all_resolved` with two attempts, and exactly two seam `fetch` calls to `cloudflare-dns.com/dns-query` and `dns.google/resolve` whose query is `name=<domain> type 2` — the production resolver list, record type and endpoint shapes proven at the wire. The negative case asserts exit 1, `FAILED` with `CF_ZONE_DELEGATION_UNVERIFIED` in `site_outcomes`, unchanged ledger bytes and no purchase log write.
Proof command: `bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/domain-ready.test.ts`. Size: seconds.
Stays unproven: the 5000 ms cap value itself is not observable in these fast runs (every answer settles in milliseconds); it is a constant in the wiring, reviewed as code.
Red evidence:
- Missing behavior: `check red-plan-domain-ready-missing` — both criterion-6 tests fail at base (`(fail) delegation-reads-public-dns criterion 6: ...` ×2) because the seam never answers type 2 and the old path ignores the transport.
- Condition trace (the twin must answer type 2 from the exact zone row): decision D7's positive gate can violate it by never answering. Case: the positive criterion-6 test. Deliberate break: `positiveNs` forced false (base shape) → red, `check red-plan-c6-no-type2-answer-break: 1 implementation/check-red-plan-c6-no-type2-answer-break-1795573616751-4131447.log` (`(fail) ... reaches domain_ready` while the negative test still passes), reverted.
- Condition trace (the twin must honor `controls.doh` over the zone row): the negative criterion-6 test is itself that case (zone row present, control set, outcome must be unverified). A violation ordering the zone answer before the control read turns exactly that test red; demonstrated implicitly because the base shape (no type-2 answer at all) is the stronger violation of the same gate — the control-first ordering is one line inside D7's positive gate and both orderings are checked by the two tests reading opposite outcomes for the same zone row.

## Plan-pass verification records

Baseline at base (before any edit, after `bun install --frozen-lockfile --backend=copyfile`, `check setup: 0`): `check plan-base-purchase: 0 implementation/check-plan-base-purchase-1795572649718-2795641.log` (89 pass 0 fail) and `check plan-base-transport: 0 implementation/check-plan-base-transport-1795572656460-2796500.log` (28 pass 0 fail over cf-transport, doh-pinned and self-test). Full-scratch green confirmations (correct throwaway implementation, since discarded): `check green-plan-final-fixtures-scratch: 0`, `check green-plan-final-domain-ready-scratch: 0`, `check green-plan-final-transport-seam-scratch: 0`. Every deliberate-break edit was reverted and the four product files restored to HEAD before the test commit (`git status` shows only test files, fixtures and CAPTURED modified).

## Implementation notes

(Old-means replacements recorded here by the implementing seat, per lifecycle rules.)

- 2026-11-25, check.repair B. Brief criterion 6 and design Q2/Q4 require the production 5000 ms cap and registered DoH fetcher. Observe both inputs in the existing offline CLI preload while forwarding each query to the seam's real DoH implementation.

## Restart boundaries

Not a slow-run leaf: every proof is seconds to tens of seconds. Restart unit: one implement pass per wave; a resumed pass restarts at the first uncommitted checklist item in the current unit.
