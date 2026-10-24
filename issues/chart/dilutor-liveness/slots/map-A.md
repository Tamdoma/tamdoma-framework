# Opening map: slot A

## Evidence

- E1 (better-than-training, probe 2026-10-21 ~10:10Z, Bun 1.4.3, this host): `fetch(url, {redirect:'manual', headers})` per user agent.
  - dos.ny.gov/medspas: Bun default 200, Chrome UA 403 `cf-mitigated: challenge`, custom tool UA 200.
  - cdc.gov/.../adults.html: Bun default 200, Chrome UA 403 (AkamaiGHost), custom tool UA 403.
  - nih.gov: 403 challenge for all three. nyc.gov: Bun default 403, Chrome and tool UA 301.
  - So no single user agent passes every host. What matters for #313 is that the audit sends the same request the sourcing probe sent.
- E2 (code): `audit-core.ts` `fetchDilutorOnce` sends `DILUTOR_USER_AGENT` (fake Chrome 126). `probe-source.ts` `main` sends no headers, so Bun's default `Bun/<version>`.
- E3 (code): `build-pools.ts` `citationRejection` rejects any non-2xx sourcing status and bot-check titles (#310). A URL that 403s for Bun's default never enters `citations.json`.
- E4 (repo rule): `orchestrator.md` `## Browser Access`: honest client identity, "never spoof a browser User-Agent". The audit's constant breaks this rule.
- E5 (prior lock): `issues/chart/satellite-deploy-truth/forks/dilutor-audit.md` Taken 2026-10-18: one direct GET, manual redirects within a limit, 403/429/challenge halt as unverified, no browser (the script browser library returns no main-document status). The user agent was not decided there.
- E6 (tests): `test-audit-satellite-network/test/dilutor-liveness.test.ts` covers verdicts over a loopback stub. Nothing compares the audit's request with the sourcing probe's.

## Forks

1. Request identity. How does the audit identify itself so it agrees with the sourcing probe?
   - Pick: remove the fake Chrome UA so the audit sends the runtime default, the same as `probe-source.ts`. Add one agreement criterion: both scripts' requests to one loopback server carry the same `user-agent`. Removes the drift class instead of choosing a better header. Cost: hosts that block `Bun/x` (nyc.gov) stay unusable, but sourcing already rejects them, so the two stay consistent.
   - Rejected: a fuller browser header set (more spoofing, breaks E4, Akamai and Cloudflare fingerprint TLS too, so it rots). A custom honest tool UA (fails cdc.gov per E1, and must then also change sourcing). Browser escalation via blepsis (E5 rejected it: no main-document status, plus Chrome launch per audit).
2. Verdict for 403/challenge after alignment. Keep halting as unverified (E5 lock, SKILL "no bypass flags or soft-failure modes"). Trusting the sourced `http_status: 200` instead would let a page that died after sourcing deploy. Not a real fork, recorded as a carry.

## Pitfalls

- P1: a shared constant that is never read by one side drifts again. Removed by the agreement criterion that observes the actual request from both scripts.
- P2: the fixture stub patches global fetch and may drop headers. The agreement test uses a loopback server directly, both scripts at the real boundary.
- P3: Bun upgrades change `Bun/<version>`. Both sides change together, so agreement holds.
- P4: IP reputation or time-varying blocks (not inspected). Out of scope: a re-run shows the same unverified halt with evidence, which is the intended behavior.

## Off route

- Sourcing-side gaps for hosts that block Bun's default (nyc.gov): separate intake if it appears.
