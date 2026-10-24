# Liveness agreement

## Question

### Q1 Request identity

How does the audit's dilutor probe identify itself so it matches the sourcing probe?

### Q2 How agreement is held

What keeps the two probes' requests from drifting apart again?

### Q3 Title-based acceptance

Does the audit also copy sourcing's title rejection (`build-pools.ts` `citationRejection`)?

### Q4 Exit for URLs still blocked under the honest identity

Does an `unverified` or `challenge` row get a browser-verification exit, or stay a terminal halt?

### Carries

- Prior lock `issues/chart/satellite-deploy-truth/forks/dilutor-audit.md` Taken 2026-10-18: one direct GET, manual redirects within a limit, 403/429/challenge halt unverified, 404/410/5xx/timeout halt dead, no browser.
- `orchestrator.md` `## Browser Access`: honest client identity, never spoof a browser User-Agent.
- `test-audit-satellite-network/SKILL.md` description: no bypass flags or soft-failure modes.
- No operator corrections. Autopilot session, consultants B (codex) and C (pi).

## Findings

Full notes: [map-A](../slots/map-A.md), [map-B](../slots/map-B.md), [map-C](../slots/map-C.md), [merged](../slots/map-merged.md), [rebuttal B](../slots/map-rebuttal-B.md), [rebuttal C](../slots/map-rebuttal-C.md).

- Probe 2026-10-21, Bun 1.4.3, operator host, `fetch(url, {redirect:'manual', headers})`: dos.ny.gov/medspas and cdc.gov/.../adults.html return 200 to Bun's default UA and 403 to the audit's Chrome 126 UA (dos.ny.gov `cf-mitigated: challenge`, cdc.gov AkamaiGHost). (A,C) `probe-source.ts` returns 200 with real titles for all four intake URLs. (B,C)
- Honest custom UA strings behave arbitrarily: `tamdoma-audit/1.0.0` 403 on cdc.gov, a different honest string 200. nih.gov challenges every UA. nyc.gov 403s Bun's default only. (A,C)
- `probe-source.ts` `main` sends no headers (Bun sends `User-Agent: Bun/1.4.3`, `Accept: */*`, C via httpbin). `audit-core.ts` `fetchDilutorOnce` sends only `DILUTOR_USER_AGENT`. (A,B,C)
- Sourcing acceptance is status plus title (`citationRejection`). Audit acceptance is status plus `cf-mitigated`. (A,B,C) `citations.json` and `dilutors.json` drop the probe status, so the audit cannot reuse the sourcing result without a schema change. (B,C)
- satellite-network-v2 plans dilutors only through `arch-plan-satellite-network` `link-allocator.ts` from frozen pool citations. `write-network-link-plan` with `blepsis-verify` is not on the v2 blueprint (`.claude/workspaces/seo/blueprints/satellite-network-v2.md`). (A)
- No existing fixture observes request headers: `dilutor-liveness-stub.ts` and the `run-fixtures.ts` server answer regardless of UA. (A,B,C)
- Rebuttal B: the guarantee is matching client identity, not identical results, since redirects and retries differ by design. Sourcing and audit run days apart, so a Bun upgrade in between can still change the audit's identity alone.
- Rebuttal C D3: a UA-only check misses a future header added to one side, and lives in one skill's suite while running the other skill's script.
- Rebuttal C D1/D2: terminal `UNVERIFIED` at audit costs re-weaving finalized pages (about 65 in the intake), not the cheap drop sourcing makes, and the residual blocked set is not empty over time.

- Operation proof 2026-10-21T10:12:28Z: `bun <scratchpad>/proof.ts` running `fetch(url, {redirect: 'manual', signal: AbortSignal.timeout(20000)})` with no headers (the leaf's request shape) from the operator host, Bun 1.4.3, read-only GET, no identity or credential. All four intake URLs returned 200, no `cf-mitigated`, no redirect. Cleanup: none needed, the scratch script is deleted at chart close. Limits: one host, one IP, one time; does not prove other hosts, other egress IPs or future bot policy.

## Taken

2026-10-21, A's pick under autopilot (not an operator answer).

- Q1: remove `DILUTOR_USER_AGENT` so the audit sends the runtime default, the same as `probe-source.ts`. Manual redirects, hop limit, timeout, retry, verdicts and evidence rows stay as locked on 2026-10-18. (A,B,C) Reason: honest per `## Browser Access`, proven 200 on the reported hosts, and needs no artifact or schema change, so existing consumer networks unblock after a framework update. Rejected: a fuller browser header set (spoofing, TLS still Bun's); a new explicit honest UA on both sides (arbitrary per host, re-rolls existing pools).
- Q2: one loopback check at the real boundary runs `probe-source.ts --url` and the audit's dilutor-liveness check against the same local server and asserts the full set of request headers each sent is identical. The guarantee is stated as matching client identity at one runtime, not identical verdicts. Reason: comparing all headers, not only the UA, closes rebuttal C D3's future-header gap with one test and no new module. Rejected: extracting a shared probe core (C) because it forces one redirect and retry policy on both, changing `probe-source.ts` behavior and fixtures for a guarantee the header check already gives. Standing dissent: C prefers the shared core.
- Q3: no title parity in this leaf. The audit stays status plus `cf-mitigated`. (A,B) Reason: #313 is live pages failed as dead. A 200 soft-block page passing the audit exists with either UA and is a different defect. Rejected: mirroring `citationRejection` (C), which adds body download, a size cap and a crude token list with known `403` false positives. Standing dissent: C.
- Q4: `unverified` and `challenge` stay terminal halts with their evidence rows. (A,B) Reason: the prior lock rejected a browser path (no main-document status), the skill promises no bypass, and v2 dilutors all passed the same honest request at sourcing, so the residual set is hosts that changed policy or IP variance. Rejected: a recorded browser-evidence exit (C), a bypass-shaped input needing freshness and binding rules. Cost accepted: a host that later blocks `Bun/x` stops network-build until its sources are replaced, which means re-weaving finished pages. Standing dissent: C (rebuttal D1/D2).
