# Intake: verify-flakes

## Scope

Stop three parallel-suite test failures from failing merge verify on leaves that do not touch them. The failures make competition-read-skill go red at landing three times on unchanged head 48092ce59e.

## Provenance

- Relayed from the watch terminal t1xw to door t1xr on 2026-11-17. The operator's words were quoted by t1xw from its own chat. The door did not read them in its own transcript.

## Source: operator (relayed by watch t1xw, 2026-11-17)

"Do not wait for me for anything. Just come up with the best solutions you possibly can To keep everything going, and to fix stalled leaves."

## Agent findings

- F1 `dilutor liveness pre-pass > criterion 5` (`.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`) asserts that `dilutorHits` is empty. `dilutorHits` records every path on a shared loopback `Bun.serve({port: 0})`. In the failing run it received `["/", "/"]`, while the dilutor path under test is `/challenge`. Recorded in issues/open/ia-revamp/competition-read-skill/review-B.md, merge attempt a3f00b49.
- F2 `c3: WebSockets are blocked and listed without contacting their server` (`.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`) counts every request on a `port: 0` loopback server. It received 2 requests, while the aborted URL list matched the expected `ws://127.0.0.1:<port>/probe` exactly. Recorded in the same review-B.md, merge attempt 618841aa.
- F3 `about identity titles > criterion 1` (`.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`) timed out at 5449 ms against a 5000 ms limit. It passes in about 1.3 s on base. Script `test:satellite-network-plan` is the only unit in `framework:verify:core` with no `--timeout`. Its peer units use 30000 to 240000. After the timeout, `resetRoots()` in the next case removed the tree the timed-out case was still writing, so the `ENOENT` is a consequence of the timeout. Recorded in the same review-B.md.
- F4 All three pass in narrow reruns and on base, and none is touched by competition-read-skill. F1 and F2 share one mechanism: under parallel load, stray loopback traffic from another process reaches a reused ephemeral port. A test that counts every request treats that traffic as its own.
