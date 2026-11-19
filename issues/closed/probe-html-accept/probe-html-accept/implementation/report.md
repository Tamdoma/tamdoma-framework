# Report: probe-html-accept

Implement, slot A, serial-solo (one unit per plan.md), 2026-11-18.

## Base and head

- Refresh at pass start: base `38d6fe113` → `513133c1e` (origin/main moved +8); test commit rebased `8b2866579` → `f2ce79846`. `AKROGON_BASE` reread: `513133c1e0e9aa8fab4de7d18913c5e4077a31ae`.
- Committed head: `f180fe50331e6f95026f41417e463f5b8e58a9c2`.
- Branch commits: `f2ce79846` tests-first (planning pass), `f180fe503` product code.

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/lib/probe-request-headers.ts` (new): `PROBE_REQUEST_HEADERS = { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }`, no User-Agent (D1; design lock 2; #313 no-UA lock).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `fetchDilutorOnce` passes `headers: PROBE_REQUEST_HEADERS` inside the redirect loop so every hop carries it (D2); dilutor-liveness comment reworded "runtime default request identity" → shared `lib/probe-request-headers` identity (D4, design corr D). Retry, hop limit, timeout, `dilutorRetryable`, `dilutorOutcome` untouched.
- `.claude/skills/arch-discover-providers/scripts/probe-source.ts`: probe fetch sends `headers: PROBE_REQUEST_HEADERS` (D3); signature, output shape, transport-failure path unchanged.
- Test files: changed only in planning commit `f2ce79846` (`Test-Change:` trailers there); no test touched in this pass.

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| C1 liveness live under Accept gate + probe 200 + hop headers | `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` | `f180fe503` | green, 4/4 — `check c1-identity: 0`, log `implementation/check-c1-identity-1795032706717-2044053.log` |
| C2 always-500 dead after 2 attempts | `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` | `f180fe503` | green, 13/13 — `check c2-liveness: 0`, log `implementation/check-c2-liveness-1795032709776-2047579.log` |
| C3 equal header sets, no browser UA | same c1 file run, first test (unchanged assertions) | `f180fe503` | green in the run above |

Red-before evidence from plan.synthesis stands: `check-c1-identity-1795032625234-1980393.log` (probe 500, halt dead status-500×2), `check-c2-break-1795032633203-1982274.log` (attempts 1 under temporary `DILUTOR_MAX_ATTEMPTS=1`, discarded).

Collateral: `bun test --isolate ./.claude/skills/arch-discover-providers/test/probe-source.test.ts` green 5/5 on `f180fe503` — `check c3-probe-suite: 0`, log `implementation/check-c3-probe-suite-1795032710134-2049045.log`.

## checks commands

`akrogon verify` (configured `checks.cheap`: install + guard + `framework:verify:cheap`) on `f180fe503`: **green** — `verify leaf f180fe50331e6f95026f41417e463f5b8e58a9c2: green`, log `implementation/check-cheap-1795032762006-2058957.log`. Wall time ~42 s.

## Grants, environment, limitations

- No grants used; all proof loopback, no paid or outside call. `env_names: []`, no `Missing:` lines.
- Limitation (per design corr / P695-1): the proof is loopback-only; the #695 client host is not named, so nothing is claimed about that host or other routers that gate on more than `Accept`.
- Held dissent recorded in the chart: C's `application/xml;q=0.9` token and pre-pass dedup stay rejected/off-route.
