# Design: rejects-assert

## Binding decisions, verbatim
From issues/chart/merge-flow/forks/core-speed.md, Taken, operator 2026-10-11 `1a | 2a | 3a`:
- 1a: replace `expect().rejects` with try/catch plus `expect(thrown).toMatchObject` at deploy-core.test.ts:6368 and :6485, as its own small leaf. It adds no load, so it does not wait for the flake leaf. Done means both tests under 10 s, the same assertions, and a resolving mutation still failing.
- 3a: no deploy-core file split now.
Excluded here: 2a (motion-probe-lane).
Line note (C rebuttal): the first site is :6368, not :6369.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- The deliberate break is the resolving mutation, run once and recorded in the report, not committed.
- Timing (C): bun prints per-test durations only on a TTY. Time each with `time bun test -t '<name>' .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Each test builds a worktree fixture under `.temp` with `bun install --frozen-lockfile` (unchanged-output.ts:949-956), so the leaf checkout needs node_modules.
- The other 92 `.rejects` uses are out of scope. Only these two wrap browser work.

## Leaf architecture
- Owned: those two assertions in deploy-core.test.ts.
- The thrown value is captured in a typed variable. The matcher stays outside the catch, so an unexpected resolve fails.
- Excluded: capture code, other tests, test file layout.
