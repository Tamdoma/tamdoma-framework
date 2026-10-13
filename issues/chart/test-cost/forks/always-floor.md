# Always floor

## Question
Q1. How do 97 always-scripts become path-owned without hiding a test a change can break: what measurement ranks them, and what catches a miss?

### Carries
- framework test-changed-ownership.json, test-changed-reads.ts:984-988, closed leaf test-changed-shared-files, merge verify as backstop.

## Findings
Round 2026-10-13, notes slots/scope-{A,B,C}.md, merge slots/scope-merged.md, rebuttals slots/scope-rebuttal-{B,C}.md. Operator ask, verbatim: "what about making the actual tests shorter and not running all of them all the time? that just doesn't make sense for the framework."
- Count is not the cost: top 10 always-lanes 77% of an 825 s run (A,B), 16 lanes 90% of a 731 s solo run (C); 80 lanes under a minute total (A,C).
- test:cf-workers-deploy 218-227 s every run, ~30%; one dominant file does live+candidate capture per case and mutates globalThis.fetch (deploy-core.test.ts:7397-7417), so the fix is setup/capture rework, not a parallel flag (B,C).
- Resolver crash: test:emdash-kit, test-changed-reads.ts:860 via :556 (B). Six always lanes already resolve bounded, three of them top-cost (motion-probe, e2e:emdash-kit, version-migration) (B,C).
- Paths: de-always by resolvable reads inside the breadth lock (A,B,C); two-tier leaf gate reopens the lock (A,B,C hold closed).
- Order (B,C; A yields): crash and bounded six, then cf-workers-deploy setup, then expensive lanes top-down; parallel pool last, sized by the akrogon sweep. B: no new timing record before fixes.
- Fold framework-test-scope questions here; release-gate stays a separate open fork (B; C would leave it out).

## Taken
2026-10-13, operator, verbatim: "1a | 2a |"
1a: keep the breadth lock (a leaf never quietly skips a test its change can break; merge keeps one full framework:verify). Make the slow lanes cheap, in order: (1) fix the resolver crash (test-changed-reads.ts:860) and path-own the six lanes that already resolve bounded; (2) rework test:cf-workers-deploy setup/capture, keeping a real integration case per distinct behavior; (3) make the expensive always-lanes' reads resolvable, top cost first; (4) bounded parallel pool last (subset-speed), sized by the akrogon sweep. Reason: 10 lanes are 77-90% of the time; skipping the fast ones saves under a minute.
Foreclosed: 1b slow lanes only at merge; selection by failure history or agent guess; folder-guess maps.
