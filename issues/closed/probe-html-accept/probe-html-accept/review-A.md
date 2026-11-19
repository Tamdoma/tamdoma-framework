# Review A: probe-html-accept

check.review, slot A, 2026-11-18. Reviewed `513133c1e..f180fe503` (2 commits: tests `f2ce79846`, product `f180fe503`).

## Findings

None. Verdict: **ready**.

## What I checked

- D1 (constant): `lib/probe-request-headers.ts` exports exactly `accept: text/html,application/xhtml+xml,*/*;q=0.8`, no User-Agent, no `application/xml` — matches brief item 1 and design locks 1-2.
- D2 (every hop): `headers: PROBE_REQUEST_HEADERS` sits inside `fetchDilutorOnce`'s `while` loop before each `fetch(current,…)` — redirects carry it. `dilutorRetryable`/`dilutorOutcome`/timeout/hop limit untouched, per liveness-agreement lock.
- D3 (probe): `probe-source.ts` sends the same imported constant; output shape, redirect follow, PROBE_TRANSPORT_FAILED path unchanged — its existing suite passed (`check c3-probe-suite: 0`, 5/5 on this head).
- D4 (wording): both "runtime default" comments corrected — test file header and `audit-core.ts:1085`. Assertions unchanged (design lock 3); test-first commit then product commit.
- Criteria: C1 proven by gated-Accept test (probe 200 + check pass/live/attempts 1) and hop test — `check c1-identity: 0` on `f180fe503`; red-before recorded (`check-c1-identity-…1980393.log`, probe 500 + halt dead status-500×2). C2 negative control green (`check c2-liveness: 0`, 13/13); red shown under discarded `MAX_ATTEMPTS=1` break. C3 unchanged identity test, green in same run.
- `akrogon verify` (checks.cheap) green on `f180fe503` — `verify leaf f180fe503…: green`, log `implementation/check-cheap-1795032762006-2058957.log`.
- Docs: no `AREA.md` in diff; grep across skill docs/subroutines finds no "runtime default" or Accept claims made stale. No documented behavior changed beyond the code comments this leaf owns.
- Tests vs criteria: each criterion has a catching test; new cases sit at the real boundary (loopback `Bun.serve` + real CLI + real `runNamedCheck`); no mocks, no expectation deleted or weakened.
- Exclusions respected: no UA, no retry change, no challenge handling, no pre-pass dedup, no evidence-row header field.
- Fixture routing note: `/html-gated-hop` redirects before the Accept check so the hop request is what gets gated — correct, verified in diff.
- Grants: none used; no count lines owed. No `.env` reads.

## Verification evidence cited

- `check c1-identity: 0` log `implementation/check-c1-identity-1795032706717-2044053.log` (head `f180fe503`)
- `check c2-liveness: 0` log `implementation/check-c2-liveness-1795032709776-2047579.log`
- `check c3-probe-suite: 0` log `implementation/check-c3-probe-suite-1795032710134-2049045.log`
- `verify leaf f180fe50331e6f95026f41417e463f5b8e58a9c2: green`

## Operator actions

None.
