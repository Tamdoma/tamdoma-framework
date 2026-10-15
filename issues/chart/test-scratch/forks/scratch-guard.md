# Scratch guard

## Question
Q2. Should a guard test fail when a new test makes temp dirs without cleanup?
- 2a: no guard. Fix the known sites only.
- 2b: a guard test that greps test files for `mkdtemp(` outside the harness, with an allow list.

### Carries
- 2026-10-13 operator: "don't put any caps, it must not be the solution."
- akrogon tmp-sweep deletes leaf temp entries older than 2 h every 15 minutes (akrogon chart idle-processes, slots/temp-gc-merged.md "Built").
- Related: [socket-location](socket-location.md).

## Findings
- Known leak sites (B, C, D: slots/map-merged.md M3, B R1):
  - csp-spine setup/runPrep throws (`.claude/hooks/tests/csp-spine.test.ts:296-345,565-584`)
  - scratch-repo failed construction (`.claude/hooks/tests/harness/scratch-repo.ts:18-21`)
  - cfm teardown order (`capture-failure-mode.test.ts:275-276`)
  - spec-sandbox preload root per process (`spec-sandbox-preload.ts:6`)
  - spec setter roots and the canary that demands the leak (`scratch-writer-isolation.test.ts:168-173`)
  - six files with no rm at all
- Deliberately retained proof holders must stay (`scratch-writer-isolation.test.ts:348-366`, B R3). A guard would need to allow them.
- C withdrew its registry and guard (slots/rebuttal-C.md). D defended a grep guard (slots/rebuttal-D.md). B rejected a new allocation API (slots/rebuttal-B.md R3).

## Taken
2026-10-14 operator: "1a | 2a"

2a. No guard test. Fix the known sites only.

Reason: the 2 h tmp-sweep already catches new leaks. A guard adds a rule that blocks tests that keep files on purpose.

Foreclosed: 2b's grep guard, a registering harness, a repo-wide mkdtemp migration.

2026-10-14 note (operator "q8 - whatever you recommend", GC round E3): tmp-sweep no longer ages out disk leaf temp in `/var/tmp/akr-<uid>`. New leaks are caught by run-root removal under run-check and by akrogon reconcile when the leaf ends. 2a stands.
