# Implementation report: dilutor-probe-identity

Serial-solo run (single plan unit U1, `implement: subagents` but every wave holds one unit, so A implemented directly, no workers).

## Changes

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — removed `DILUTOR_USER_AGENT` const and the `headers` option in `fetchDilutorOnce`; the probe now sends the runtime default request identity identical to `probe-source.ts`. Redirect handling, hop limit, timeout, retry, verdicts and evidence rows unchanged. Commit `152ea7a23`.
- `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` — criterion tests (plan.synthesis commit `a2fffc91d`, red-verified there). No test changed during implement.

Base: `905eb1491c7a01939c14ec6bca249b14a524d0f7` (`AKROGON_BASE`, fetched `origin/main` unchanged — no refresh moved the branch). Head: `152ea7a238e5d74030a37004d12947e836ae030e`.

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| C1 identical request identity | `bun test --test-name-pattern 'identical header sets' ./.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` | `152ea7a23` | pass (8 expects) — `check c1-identity: 0` `implementation/check-c1-identity-1792579550470-735451.log` |
| C2 challenged host reported live | `bun test --test-name-pattern 'cf-mitigated 403 challenge' ./.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts` | `152ea7a23` | pass (5 expects), row `outcome: live`, `status: 200`, `attempts: 1` — `check c2-challenge: 0` `implementation/check-c2-challenge-1792579550468-735453.log` |
| Regression: existing verdict tests | `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` | `152ea7a23` | 12 pass, 0 fail — `check dilutor-regression: 0` `implementation/check-dilutor-regression-1792579553231-736426.log` |

`akrogon verify` on committed head `152ea7a2`: green (`verify cheap: 0`, `implementation/check-cheap-1792579586958-737143.log`).

## Notes

- During plan.synthesis the red run first deadlocked: `Bun.spawnSync` blocks the event loop the loopback `Bun.serve` answers on (lesson 2026-09-26). The committed test uses async `Bun.spawn`; the mechanism is stopped on this path by the code itself plus an inline comment.
- No env blockers (`env_names: []`), no doc updates (no doc names the removed constant; transport docs say "direct HTTP", still true).
- Known limitation carried from design Q4: a host that later blocks `Bun/x` halts network-build unverified until its sources are replaced.
