# Authed probe verdict (#902)

## Question

An authed gate probe counts as passed on any answer that is not the Access redirect, so a 401/403 from a rejected token passes. What must an authed probe see?

Research: better-than-training · `access-gate.ts` verdict (302 to `*.cloudflareaccess.com` = gated) and `satisfied`; callers `launch-core.ts`, `run-access-gate.ts`, `run-upgrade.ts` path plan (`upgrade-plan.ts` `FREEZE_ALLOW_PATHS`); charting proofs P3 (no Access marker on a bad-token 401 observed), P5 (EmDash answers 401 on non-public `/_emdash/api`, `/_emdash/api/health` public in the pinned 1.0.1, placeholder 200).

- 3a (recommended) An authed probe passes only on a status below 400 that is not the Access redirect; the path plan's authed probe for the `/_emdash/api` allow path targets `/_emdash/api/health`.
- 3b A third verdict detected by an Access marker header (B O1): the marker is not observed on a 401.
- 3c Not 401/403 only: an origin 404/500 still passes.

Pitfalls avoided: a rejected token passing (3a, 3c); an honest probe failing on EmDash's own 401 (3a targets the public route); an older EmDash without the route (none: kit pinned 1.0.1).

Reply `3a`.

Challenge check: B D1 asked whether older sites serve `/_emdash/api/health`; answered by P5's pin history, B accepted in final-check-B.md 5.

## Findings

map-merged.md S2; map-rebuttal-B.md D1; final-check-B.md 5, final-check-C.md 5; charting-proofs.md P3, P5.

## Taken

A's pick under full autopilot, not operator words: 3a. Reason: one rule covers Access 302, strict 401/403 and origin errors with no new verdict (operator instruction, fewest lines). Standing dissent: none.
