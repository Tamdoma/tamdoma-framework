# 2026-09-12: Verify claimed pre-existing test failures on a clean base worktree

## Case

`portal-skeleton-doctor` reported `bun run test:integrations` failing one test (`lens-closure-proof.test.ts`, hook `integration-write-non-canonical` rejecting `handoff.subroutines`) and claimed it was pre-existing on base `228e92c24`.

## Evidence

The diff touched no file the failing test or hook depends on, but that only shows the diff is not the obvious cause — a shared transitive dependency could still differ. Reproducing the identical failure in a detached worktree of the base commit (`git worktree add /tmp/x <base> && bun install && bun test <file>`) proved it in under a minute.

## Learning

When a report claims a suite failure is pre-existing, verify it on a clean base worktree before accepting the claim as a Nit instead of a Fix. Diff-overlap inspection alone cannot rule out a transitive cause; the base reproduction is cheap and settles whether the leaf owns the failure.
