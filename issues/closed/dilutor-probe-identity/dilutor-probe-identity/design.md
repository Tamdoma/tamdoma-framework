# Design: dilutor-probe-identity

## Binding decisions, verbatim

From `issues/chart/dilutor-liveness/forks/liveness-agreement.md`, Taken 2026-10-21, A's pick under autopilot (not an operator answer):

- Q1: remove `DILUTOR_USER_AGENT` so the audit sends the runtime default, the same as `probe-source.ts`. Manual redirects, hop limit, timeout, retry, verdicts and evidence rows stay as locked on 2026-10-18. Reason: honest per `## Browser Access`, proven 200 on the reported hosts, and needs no artifact or schema change, so existing consumer networks unblock after a framework update. Rejected: a fuller browser header set (spoofing, TLS still Bun's); a new explicit honest UA on both sides (arbitrary per host, re-rolls existing pools).
- Q2: one loopback check at the real boundary runs `probe-source.ts --url` and the audit's dilutor-liveness check against the same local server and asserts the full set of request headers each sent is identical. The guarantee is stated as matching client identity at one runtime, not identical verdicts. Reason: comparing all headers, not only the UA, closes the future-header gap with one test and no new module. Rejected: extracting a shared probe core, because it forces one redirect and retry policy on both, changing `probe-source.ts` behavior and fixtures for a guarantee the header check already gives.
- Q3: no title parity in this leaf. The audit stays status plus `cf-mitigated`. Reason: #313 is live pages failed as dead; a 200 soft-block page passing the audit exists with either UA and is a different defect. Rejected: mirroring `citationRejection`.
- Q4: `unverified` and `challenge` stay terminal halts with their evidence rows. Reason: the prior lock rejected a browser path, the skill promises no bypass, and v2 dilutors all passed the same honest request at sourcing. Rejected: a recorded browser-evidence exit. Cost accepted: a host that later blocks `Bun/x` stops network-build until its sources are replaced.
- Carried lock, `issues/chart/satellite-deploy-truth/forks/dilutor-audit.md` Taken 2026-10-18: one direct GET per distinct URL, manual redirects within a limit, explicit timeout, bounded concurrency, one retry; 2xx pass, 403/429/challenge halt unverified, 404/410/persistent 5xx/timeout/transport halt dead; no browser.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

- Criterion 1 is the red-first reproduction of #313's cause: today the audit sends Chrome 126 and the sourcing probe sends `Bun/<version>`, so the header sets differ. It runs both real scripts at their real boundary (the `probe-source.ts` CLI and the audit's dilutor liveness check) against a loopback server that records each request's headers. No live internet call is needed, and none may be added to the tests.
- Criterion 2 shows the observable fix on a Cloudflare-shaped loopback host. It fails before the change (Chrome UA gets 403 challenge) and passes after.
- The test reads headers the server actually received. It never keeps a hand-copied header list or user agent string to compare against; it compares the two observed sets and checks the user agent does not contain `Mozilla/`.
- No machinery is built. A `Bun.serve` loopback server inside the test is ordinary test setup.
- Existing dilutor liveness verdict tests keep passing unchanged, since verdicts do not change.

## Leaf architecture

- Owned: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` dilutor-liveness block (`DILUTOR_USER_AGENT` removed, `fetchDilutorOnce` sends no custom headers), and tests under `.claude/skills/test-audit-satellite-network/test/` for the two criteria.
- Read only: `.claude/skills/arch-discover-providers/scripts/probe-source.ts` is the reference identity and is not changed.
- Consumers of the changed request: `checkDilutorLiveness` via `run-per-site.ts` and dev-render-satellite `render-sites.ts`. They read only the verdict and evidence rows, whose shape does not change.
- `dilutor-liveness-stub.ts` and the `run-fixtures.ts` dilutor server answer regardless of headers, so existing fixtures stay valid.
- Open for the plan: how the test reaches the audit's dilutor liveness check with a dilutors manifest citing a loopback URL (existing helpers in `dilutor-liveness.test.ts` build such manifests), and whether the stub's global fetch patch must be kept out of the header-observing test process.
- Excluded: title-based acceptance (Q3), browser escalation (Q4), 429 retry and network-level probe caching (chart Off route), consumer framework updates (operator).
