# Rebuttal: test-scope, slot D, 2026-11-20

Two facts checked on main. Paths are under `.claude/`.

## R1. Q1: I withdraw 1b and take B's 1a

B's fact holds. `package.json` `hooks:selftest` runs under `hooks/scripts/run-with-checkout-guard.ts`. Its `snapshotCheckout` and `diffCheckouts` cover tracked hashes, untracked files, `.spec` paths and ignored entries (`snapshotIgnoredEntries` in `hooks/scripts/checkout-guard-shared.ts`). My 1b repeats that check.

## R2. Missing pitfall under 1a: the flake moves up, it does not leave

`diffCheckouts` is the same whole-checkout before and after diff, with a window of the whole suite instead of one case. A `hooks:selftest` run beside live writers still exits 1, now from `[checkout-guard] new untracked file` or `new path under .spec`. That is the seed's reproduction (a consumer repo with 5 forks writing), so the seed's expected behavior is met for the file and not for the suite.

Options:

- O1 state it as the contract: a suite run needs a checkout with no other writer, which merge verify already has in its verify worktree. The chart records that a suite run beside live forks stays red by design.
- O2 change the guard. That is a new chart, not this one.
- Pick O1. The guard cannot tell whose write it saw.

## R3. The Pitfalls done-criterion needs its two halves at different levels

The merged criterion reads as one run. Under R2 an unrelated writer fails the suite guard too. Write two observations:

- the single file passes with a concurrent unrelated writer;
- a planted leak fails `run-with-checkout-guard.ts` in a quiet checkout.

## R4. Tag stretch on the Facts line citing D M6

My M6 did not say `capture-failure-mode.test.ts` asserts per case. On main that file reads `gitStatus()` through `gitWatch`, an entry watch, and has no `expectNoNewEntries` call. Only `driver-failure-mode.test.ts` (4 call sites) and `recorder-proof-isolation.test.ts` (1) hold the per-case assertion. Under 1a the leaf must read how `gitWatch` is used before removing anything there. I did not read that.

## R5. Q2: 2b stands against 2a

B's cost line for 2a says the warning is cheap and visible. It is not visible: `hooks:selftest` runs `bun test --parallel=8` over the whole tests folder, and a `console.warn` from a passing test has no reader and no exit code. B's own pitfall (an old green replay cannot prove new gate prose) is met by the re-record owed under signposts 5a.
