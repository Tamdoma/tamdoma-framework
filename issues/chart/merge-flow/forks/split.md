# split

## Question
Q1 How do the taken forks split into leaves, and which leaves really wait on others?
Q2 Does the cheap-checks gap (typecheck and lint run only at merge, sent to akrogon as F5-F7) join this chart as a leaf?

### Carries
- The original question (one repair leaf first, then replay the blocked leaves, plan-merged.md Q4) is moot: d78282a71 fixed the base red, and recording-consumers, root-influence and copyfile-install merged.
- Chart rule: only a real dependency orders work, never file overlap.

## Findings
- Proposed leaves, one issue `merge-flow`:
  - L1 spec-restore (sandbox 1a). No dependency.
  - L2 checkout-sensor (sandbox 2a). Blocked by check-scratch.
  - L3 probe-waits (flake 1a 2a 3b). No dependency.
  - L4 parallel-selftest (gate-speed 1a). Blocked by check-scratch and L5, because L5 takes the only browser test out of selftest before load rises.
  - L5 playback-to-core (gate-speed 2a). Blocked by L3, because core runs in parallel and the probe must not race first.
  - L6 prereq-fails (silent-pass). No dependency. Needs CHROME_PATH declared as a check input.
  - L7 rejects-assert (core-speed 1a). No dependency.
  - L8 motion-probe-lane (core-speed 2a). Blocked by L3.
- Cheap-checks gap: framework issues/config.yaml `checks` lacks typecheck and lint, which framework:verify:cheap (package.json:163) runs at merge. formspark-build-wiring was ejected for F15-F17 after passing 3540 selftest tests.

## Taken
Taken 1a | 2a (operator, 2026-10-11), with "that should be akrogon rule too".
- 1a: eight leaves L1-L8 under one issue `merge-flow`, dependencies as in Findings.
- 2a: L9 cheap-checks adds framework:verify:cheap to framework issues/config.yaml `checks`, no dependency. The operator wants the same as an akrogon rule; sent to the akrogon chart door.
- 2026-10-11, door: L9 touches issues/config.yaml, and a leaf may not touch `issues/` (shapes preflight). So it was done as an operator step on main, not as a leaf: `cheap: bun run framework:verify:cheap` added to `checks` and to `merge_covers`. `akrogon config` parses it. framework:verify:cheap exits 0 on the root checkout in 11.7 s with AKROGON_BASE=origin/main. It needs AKROGON_BASE, which run-check sets (akrogon src/run-check.ts:120). Not yet committed.
