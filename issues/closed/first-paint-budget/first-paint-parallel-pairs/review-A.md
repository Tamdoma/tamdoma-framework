# Review A: first-paint-parallel-pairs

Base `0977bcd96ba7f169a6514377834a76e9af3b7c81`, reviewed head `f779f2f75e`. Reviewed blind; B's review not read.

## Diff scope

`0977bcd9..HEAD`: 6 files, +320/−53. `verify-first-paint.js` pool port, `verification-gates.json` timeout/description, `verification-gates.ts` timeout line, `run.js` two new cases + tightened registry assertion (Test-Change trailer on `f09366d1c2`), new `gate-timeout-failure.test.ts`, new `scale-run.mjs`. No `AREA.md` touched; no doc page describing the changed behavior needs an edit (`post-build-gate.md` states no timeout; its first-paint line describes checks unchanged by pooling — verified live).

## Criteria judgment

- C1: `check c1-scale-green: 0` — 195 routes, 256.6 s under `timeout_ms` 600000, `status=0`, `first-paint: ok`, 390/390 pass-A traces. Proves the observable outcome end-to-end at the real spawn boundary.
- C2: `check u1-pick-suite: 0` on `1b5a536057` — whole suite green under the pool including `simultaneous-findings` (exact 8-line set) and `sentinel-stops-pairs`. Port is faithful to Buffalo `f772a0b07` lines 207/437–507 minus the excluded verdicts reuse and already-landed font holds; `break`→`return` conversion verified line by line; main's re-copy hint kept. Sentinel claim race is bounded and the bound is tested.
- C3: `check u2-pick-hook: 0` — killed gate records `Gate "slow-gate" killed at its timeout_ms of 500` with pre-kill `GATE_TIMEOUT_PARTIAL`; ordinary non-zero exit records no timeout line.
- `akrogon verify` on `f779f2f75e`: green (cheap checks).
- No grants, no paid launches, no `Missing:` env lines; count audit vacuous.

## Test-vs-criteria check

Planned tests ran under the commands `plan.md` names, after the code they exercise landed. No test skips, filters or runner-config changes. The red-demonstrated cases at planning (`c2-pool-red2`, `c3-gate-timeout-red`, `c1-scale-red`) match the conditions they guard. No model-choice reading applies (all values named-source: Bash foreground maximum, operator-bound 4, operator-bound 600000).

## Findings

Fixes: none.

### Nits

- N1 — `sentinel-stops-pairs` bound is slack (≤40 of 80 measured). A pool claiming far more pairs than expected before the sentinel read completes still passes. Deferred: a tighter bound risks a flaky red on slow hosts (claims race detection while it loads; the in-flight + claimed set is unbounded in principle); the case comment records the pick. Promoting evidence: a real run where pre-detection claims exceed a saner bound such as 12.
- N2 — `scale-run.mjs` logs `status=1` on an ETIMEDOUT kill (observed red run), not the `status=null` node's docs suggest. Cosmetic only; the pass condition requires `status === 0` and `error=ETIMEDOUT` is printed, so nothing slips. Promoting evidence: a platform where a successful early-exiting gate reports non-null status in a way that confuses a human reading the log.
- N3 — `Gate "unknown"` fallback in the timeout line when `gate.id` is missing mirrors the surrounding emits; a `gateId === null` script gate would record `<unknown>` rather than the registry id. Deferred: gates without ids are an existing accepted shape and the executor already emits `unknown` for them; no criterion names this surface.

Docs line: no documented behavior changed beyond what the plan named; `post-build-gate.md` states no timeout value.

## Verdict

ready — `akrogon phase first-paint-parallel-pairs merge --slot A --verdict ready` requested next.
