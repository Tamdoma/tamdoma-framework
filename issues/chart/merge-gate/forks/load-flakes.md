# Load flakes

## Question
What makes each named framework#207 load flake fail under a full `framework:verify` run, and what fix in the test or the code under test removes it: deploy EPIPE ×2, 5 s timeouts and audit-satellite fixtures ×3, blepsis "No page list cached" ×1?

### Carries
- Operator note 2026-10-10 (INTAKE.md, "Source: operator 2026-10-10 (load flakes)").
- akrogon issues/chart/merge-load-flakes/forks/flake-cause.md Taken 1a: the named flakes are one fork in this chart, not akrogon work. Taken 2a: akrogon records /proc/pressure totals per merge attempt; no capacity limit until records show stall during failing gates.
- verify-speed round 3 lock: every failure shown.

## Findings
- INTAKE.md:41-45 (#207): EPIPE in candidate-binding-check 2026-10-08 11:16 and lens-review-hub-publish 12:40; 5 s timeouts in apply-change-routes, hot-suite-concurrency, declared-surfaces-contrast 20:44; blepsis "No page list cached" ×1.
- Nested `bun test --isolate` zombie stall: closed by bun-spawnsync-stall (Closed 2026-10-08, 4ecbcc8d9, Bun pin). Out of this fork.
- akrogon flake-cause Findings: EPIPE cause unexplained, rerun passed (candidate-binding-check review-B.md:508-519); causes unproven either way. Practitioner (Fowler, nonDeterminism; Google Testing Blog 2017): flakes mostly come from the test's own timing and resource use, fixed in the test.
- better-than-training · A 2026-10-10: the root checkout has no node_modules/.bin/bun, so it runs /usr/bin/bun 1.4.2 (the stalling version) despite the package.json:242 pin; recent worktrees have a repo-local bun (formspark-* show 1.4.3), older ones (before 2026-10-08) have none. C's 13-minute hooks:selftest stall today ran at the root (cheap-checks-C.md). `bun install` in a scratch dir does install the pinned binary.
