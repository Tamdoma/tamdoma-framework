# Core speed

## Question
Q1 framework:verify:core takes 296-327 s, set by two concurrent lanes: framework:verify:rest-a (327 s, a long sequential list) and test:cf-workers-deploy (296-313 s, 355 tests in 3 files, one 40 s test). What is the smallest change that cuts the core wall, and what does each option cost in risk?

### Carries
- slots/gate-speed-merged.md, slots/gate-rebuttal-B.md F1, slots/gate-speed-C.md measured table.
- package.json:164-166. Logs: /tmp/akrogon-1000/recording-consumers-ae8dc99fbced/merge-base-verify.log.
- Locks: Taken in forks/sandbox.md, flake.md, gate-speed.md. Off route: retries, quarantine, dropping coverage without an explicit decision.

## Findings
- deploy-core.test.ts:6368 and :6485 assert a rejection with `expect().rejects` around browser capture work. Each test takes 36-41 s. The same assertion as try/catch plus `expect(thrown).toMatchObject` takes 4.4-4.8 s. Reproduced by B and C in scratch, 2026-10-11. A resolving mutation still fails the try/catch form (B). (B,C)
- test:cf-workers-deploy is deploy-core.test.ts (312.5 of 313.4 s). File-level --parallel moves nothing. (B,C)
- Lane times in the retained run: rest-a 327 s, cf 313 s, rest-b 293 s. rest-a is 235 s alone. cf set the core wall in 6 of 8 runs. (B,C)
- After the assertion fix, the wall is set by rest-a, then rest-b at about 293 s. Splitting rest-a cannot go below rest-b. (B, C conceded)
- The assertion fix adds no lane or load, so it does not wait for the flake leaf. Added lanes do. (A,B,C)
- test:factory-update is red in a fresh clone without release-history refs. (C)

## Taken
Taken 1a | 2a | 3a (operator, 2026-10-11)
- 1a: replace `expect().rejects` with try/catch plus `expect(thrown).toMatchObject` at deploy-core.test.ts:6368 and :6485, as its own small leaf. It adds no load, so it does not wait for the flake leaf. Done means both tests under 10 s, the same assertions, and a resolving mutation still failing.
- 2a: move test:motion-probe out of rest-a into its own core member, then measure the full core. Keep it only if the measured wall is shorter. Ordered after the flake leaf because it adds a lane.
- 3a: no deploy-core file split now. Reconsider only if a measured core after 1a and 2a shows test:cf-workers-deploy is the pole again.
