# Brief: rejects-assert

## What
In `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, the two join-prep refusal tests at :6368 and :6485 assert the rejection with try/catch plus `expect(thrown).toMatchObject(...)` instead of `await expect(runPrep(...)).rejects.toMatchObject(...)`. The same object is asserted, and a resolving call still fails.

## Why
Under Bun 1.4.x, awaiting browser capture work inside `expect().rejects` makes each Playwright round trip take about 1 s. These two tests take 36-41 s each. The try/catch form takes 4.4-4.8 s (reproduced by slots B and C, 2026-10-11). test:cf-workers-deploy set the core wall in 6 of 8 runs.

## Done-criteria
1. The dropped live-built route refusal and the protected emdash dropped-route refusal each complete in under 10 s on this machine. (B)
2. Each refusal still reports the same error code and context as before.
3. If the join-prep call stops refusing, each of these proofs fails.
