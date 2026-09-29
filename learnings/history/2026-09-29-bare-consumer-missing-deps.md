# Bare consumer checkout fails gate scripts on missing third-party deps

Date: 2026-09-29
Leaf: sonnet-writer-pins (implementation, slot B repair; recorded during check.review slot A)

## Case

`run-batch-lane-trace.ts` `buildConsumer` copies `.claude/` and `integrations/`
into a scratch consumer but never installed dependencies. Gate scripts under
`.claude/workflow/` import third-party packages (`js-yaml` default import), so
the clean gate failed on the consumer run even though the same commands pass in
the worktree where `node_modules` exists.

## Evidence

- First live trace attempt at head `2c7b1e7` failed at the clean gate; B's
  repair commit `6bbb050` copies `package.json` + `bun.lock` into the consumer
  and runs `bun install` before seeding.
- Rerun at `6bbb050` passed: `{"pass":true,"failure":null}`.

## Learning

Any script that copies `.claude/` into a bare consumer must also install the
project's third-party deps (copy `package.json` + `bun.lock`, run
`bun install`) before invoking gate or hook scripts, or the failure surface
looks like a contract violation when it is only a missing `node_modules`.
