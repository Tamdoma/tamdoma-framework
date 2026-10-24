# Merged map: dilutor-liveness (#313)

Sources: [map-A](map-A.md), [map-B](map-B.md), [map-C](map-C.md). Tags list the slots that hold each line.

## Evidence

- Probe 2026-10-21, Bun 1.4.3, operator host, manual redirects: dos.ny.gov and cdc.gov return 200 to Bun's default UA and 403 to the fake Chrome UA (dos.ny.gov with `cf-mitigated: challenge`, cdc.gov from AkamaiGHost). (A,C) `probe-source.ts` returns 200 with real titles for all four intake URLs. (B,C)
- Custom honest UA strings are arbitrary: `tamdoma-audit/1.0.0` 403 on cdc.gov, another honest string 200. (A,C) nih.gov challenges every UA, nyc.gov 403s Bun's default but not Chrome. (A)
- `orchestrator.md` `## Browser Access` forbids UA spoofing and requires honest client identity. (A,B,C)
- Prior lock `issues/chart/satellite-deploy-truth/forks/dilutor-audit.md` Taken 2026-10-18: direct GET, manual redirects, 403/429/challenge halt unverified, no browser. UA not decided there. (A) Skill description says "without bypass flags or soft-failure modes". (C)
- Sourcing acceptance is `probe-source.ts` status plus `build-pools.ts` `citationRejection` (2xx, non-empty title, no bot/error title tokens). The audit is status plus `cf-mitigated` header, no title. (A,B,C)
- `citations.json` and `dilutors.json` drop the probe status, so the audit cannot reuse the sourcing result without a schema change, and `verified_at` is allocation time, not a request. (B,C)
- Fixture stub and run-fixtures server ignore the UA, so no test catches this regression. (A,B,C)
- satellite-network-v2 builds dilutors through `arch-plan-satellite-network` (`link-allocator.ts`, `source: 'fresh'` from frozen pool citations). `write-network-link-plan` with `blepsis-verify` is not on the v2 blueprint (`.claude/workspaces/seo/blueprints/satellite-network-v2.md` lists only arch-plan-satellite-network for planning). (A, checked after maps) This narrows C's browser-sourced population (C T5, R2) to legacy networks.

## Q1 Request identity

- Remove the fake Chrome UA so the audit sends the runtime default, the same as `probe-source.ts`. Keep manual redirects, timeout, retry, verdicts and evidence. (A,B,C)
- Rejected: fuller browser header set (spoofing, TLS fingerprint still Bun). (A,B,C) A new explicit honest UA on both sides (arbitrary, re-rolls every host, invalidates existing pools). (A,C)
- Cost: hosts that block `Bun/x` fail audit, but sourcing already rejects them for pool-sourced dilutors. Bun upgrades move both sides together. (A,B,C)

## Q2 How agreement is held

- One loopback check that observes the actual `user-agent` both scripts send and asserts they match. (A,C) B: a local server that rejects browser impersonation and accepts the sourcing identity. (B)
- Extract one shared probe core used by both scripts. (C, preferred if the leaf can carry it) Cost: unifies redirect and retry semantics, changes `probe-source.ts` behavior and its fixtures. (C) Rejected by A as more moving parts than the drift it removes, once the agreement check exists. (A)

## Q3 Title-based acceptance parity

- Narrow: keep the audit status plus header only. Agreement means the same request, not the same HTML judgement. (A,B)
- Mirror `citationRejection` in the audit (read body, extract title, reject bot/error tokens, record title). (C) Reason: a 200 soft-block page without `cf-mitigated` passes audit while sourcing would reject it. Cost: body download with size cap, inherits the crude token list (`403` substring false positives). (C)
- A note: the soft-block false pass exists today with either UA. It is not the #313 failure (live pages failed as dead), so it would be a separate intake.

## Q4 Exit for URLs still blocked under the honest identity

- Keep `DILUTOR_LIVENESS_UNVERIFIED` terminal. The exit is replacing the source, the same path sourcing would have taken. (A,B for this leaf)
- Browser verification for the unverified subset via recorded evidence from `blepsis-verify`, bound to URL, final URL, title, timestamp, only for unverified/challenge rows, short expiry. (C) Reason: the residual set is guaranteed non-empty over the work's lifetime. Cost: a bypass-shaped input surface and freshness rules. (C)
- B: browser escalation is a separate cost decision, only if the destination promises passing sources that stay blocked under honest HTTP. (B)

## Pitfalls

- P1 drift between two probes: removed by the Q2 check. (A,C)
- P2 manual redirect evidence lost if switched to auto-follow: keep manual. (B,C)
- P3 stub patches fetch and cannot see headers: the Q2 check uses a loopback server at the real boundary. (A,B,C)
- P4 IP, geography and time variance: not guaranteed, the halt keeps its evidence. (A,B,C)
- P5 self-inflicted 429 from per-site re-probing with no 429 retry. (C) Separate later fork, not this leaf. (C)
- P6 consumer pin: apollo-house needs a framework update to pick up the fix. (C)

## Open questions from slots

- PDFs or non-HTML dilutors (C Q1): only matters under Q3 mirror.
- Evidence row records the UA sent (C R1).
