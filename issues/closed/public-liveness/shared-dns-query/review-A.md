# Review A: shared-dns-query

Base `49522eb576e7aedfced58b544b271d7a11df258e`, reviewed head `dda007a09e558e3c01675a06e260c7e3d204998c`. 5 leaf commits, 7 files, +132/−83.

## Evidence

- C1: `check c1-readiness-suite: 0` — 422/0 on `deploy-core.test.ts` (log `implementation/check-c1-readiness-suite-*.log`). Per-resolver `a`/`aaaa`/`error`/`working` assertions unchanged and green; T4 NXDOMAIN case green.
- C2: `check c2-golive-suite: 0` — 53/0 on `go-live-checks.test.ts` + `route-cli.test.ts`. T1 (CNAME-first fixture pins `140.82.121.3`), T2 (no type-A → `GO_LIVE_DNS_FAILED`), T3 (DoH 500 → `GO_LIVE_DNS_FAILED`) all pass.
- C3: `check c3-no-doh-outside-transport: 0` — no `application/dns-json` send and no `.Answer`/`.Status` body reads outside cf-transport, tests and fixtures.
- C4: `check c4-lesson-retired: 0` — line absent from `LESSONS.md`; history tail is `Applied 2026-11-12 by .../transport.ts:78` naming the `type === type` filter. Verified `transport.ts:78` is exactly that filter.
- `akrogon verify` green on head (`verify leaf dda007a09e...: green`).
- Grant audit: `grants: []` in readiness.yaml, no paid/live launches; run-check logs all present; `git status` clean; worktrees `-u1`/`-u2` removed.

## Judgments

- **D1/U1**: `queryDns` call per resolver (`types [1,28]`, 30 s cap, injected fetcher). Mapping is observably identical to deleted `fetchDohAddresses`: `nxdomain`/`no-answer` → `[]` no error (Status 3 and empty Answer behave alike, as before); `failure` → `[]` + error; `"; "` join preserved. `outcomeFor` returning undefined on a missing outcome yields `[]`, the same empty result the old code produced.
- **D3/U2**: `resolveGoLiveAddress` picks `positive.get(1)?.[0]` — the type-1 filter kills the punctuation pick (`github.com.` can no longer reach `--resolve`). `GO_LIVE_DNS_FAILED` covers `failure` and absent positive; NXDOMAIN now reports "no type-A record" — wording change allowed by criterion 1/2. `makePinnedFetch`, curl pinned path, all other codes untouched.
- **AC1 correction**: `type=A` → `type=1` is the shared contract's real emission (`DohQueryInput.types: number[]` → `type=${type}`). Cited in the `Test-Change` trailer; the old expectation contradicts the brief-mandated implementation. Valid under the planned-test correction exception.
- **D4 stub fix**: `route-cli` stub gained `Status: 0` + `type: 1` — required so its answers remain answers under typed selection; trailer cited.
- **Lesson retirement**: the deleted `dohIp` was the only reachable punctuation-selection path (readiness already typed, cf-transport typed); removal stops the mechanism on every reachable path. `Applied` line format and content correct. Accepted.
- **Docs**: `dev-cf-workers-deploy/SKILL.md` describes "DoH resolver-set public resolution" — still true post-change; no documented behavior altered. No `AREA.md` in the diff. One line: no documented behavior changed.
- **Scope**: no unplanned files; `test-fixtures` untouched (existing committed fixture reused per D6).

## Findings

Nits (deferred, non-blocking):

- N1: `resolveGoLiveAddress` throws on the first `failure` outcome in settle order; with one resolver that is the only outcome anyway. No consequence today — single-resolver call.
- N2: Readiness dual-type `"; "` error join orders by settle order, not A-then-AAAA. Error wording is free per the brief; both errors still surface.
- N3: `verify-go-live` resolve now bounded at 30 s per request where `dohIp` had no cap (design: per-request cap is a caller argument; D3 chose 30 s, matching the workers cap). Deliberate, recorded in plan/report.

## Verdict

`ready` — all four done-criteria proven green on head, verify green, no Fix-level defect.

Operator actions: none.
