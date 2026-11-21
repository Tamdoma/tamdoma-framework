# Review A: domain-ready-command (check.review)

Base `23039a695`, reviewed head `c18fc4dcb`. Blind initial review, no peer contact.

## Inputs read

brief.md, design.md, plan.md (D1-D12, criteria map), implementation/report.md, check-issue ponytail.md, the full diff `23039a695..c18fc4dcb` (domain-ready.ts, satellite-ledger.ts split, package.json, seven docs, tests), and for interaction `purchase-domains.ts:279-410`, `purchase-approval.ts:57-72`, `site-state.ts`, `buildAdoptionPurchaseLog`.

## Verification evidence

- No code change since implement, so no rerun. Implement's proof on this head: `check proof-unit: 0 …/implementation/check-proof-unit-1795173400411-3589683.log` (76 pass, 0 fail, C1-C6).
- `akrogon verify` red only on `test:satellite-fixture-network` (`RENDERER_RUNTIME_UNTESTED`, Bun 1.4.5 vs renderer 1.18.1 `runtimes.json` 1.4.4), same on base `23039a695`. `verify known-red c18fc4dcb…: pass`. Filed as Tamdoma/tamdoma-framework#768. I agree: the leaf's diff touches no renderer or fixture-network file.
- Deliberate breaks: the 10 conditions in report.md each went red and were reverted.

## Plan conformance

- D1-D9 match the code: lock acquired outside `try` (`domain-ready.ts:124`), ready skip before any read (:128), transition check before the log read and lookup (:132), writes only after `adoptExistingZone` returns ok, index rebuilt over all ledger ids in `finally` (:195), D6 re-read (:199-215), site-scoped halts into `NETWORK_INCOMPLETE` (:217-223).
- GET only: the only outside calls are `adoptExistingZone` and `resolveNs`. Every test stub returns 405 on any other method.
- Existing mode cannot be refused by its own earlier log: `buildAdoptionPurchaseLog` sets no `approval`, so the `PURCHASE_LOG_OCCUPIED` rule at :138 only stops a log that carries spend.
- Route interaction: purchase-domains.ts skips a site through `siteDomainReady` (state or domain status ready), so an existing site at `configured`/`domain_ready` stays skipped on later purchase runs. No new transition halt appears.
- Test-Change trailers on `0b5ee44b1` cover both changed test files and the README row.
- No AREA.md is in the diff.

## Docs

per-network.md, per-site.md, adopt-existing-zone.md, cf-zone-resolve.md, verify-activation.md, post-purchase.md and SKILL.md name `scripts/domain-ready.ts` and state the rerun loop, one check per run, no zone creation, null TTLs, `configured` for existing mode, and completion only on the command's DONE. Each launch line carries the three `--env-file` flags. No documented behavior outside this route changed.

## Findings

No Fix.

### N1 (Nit): a D6 failure is not retried, and report.md's recovery line is wrong

- Concern: when a new-mode log reads `registered` while the ledger `domain.status` is still `planned`, the command writes the log and `current_state: domain_ready` (:174-182), then D6 fails it. On the next run the site's state is ready, so :128 skips it with no check and the run reads `DONE`. purchase-domains.ts skips it too (`siteDomainReady` by state), so `purchased` is never written. report.md "Known limitations" says rerunning purchase-domains.ts fixes this. That is false once domain-ready has run.
- Why deferred: no realistic source reaches it through the route. The route runs purchase-domains.ts first, and it calls `markPurchased` for any `registered`/`zone_ready`/`domain_ready` log (purchase-domains.ts:397-406) before domain-ready runs. Only a manual domain-ready launch after a purchase-domains crash reaches it. No consumer of `domain.status: planned` on a ready site was found.
- What would promote it to a Fix: a route or operator path that runs domain-ready.ts without a preceding purchase-domains.ts run, or a downstream step that reads `domain.status`. The smallest fix would refuse a new-mode site before any write when `domain.status` is not `purchased`.

## Operator actions

None.

## Verdict

nits
