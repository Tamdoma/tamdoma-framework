# R1. M2 misstates the measured cancellation behavior

The B probe used the pinned Bun's own `run --parallel red slow`, without `--no-exit-on-error`. It exited 7 after 0.309 seconds, printed `slow | Signaled: SIGINT`, skipped the parent's `finally`, and left its ordinary child alive. It did not use a separate interrupting runner. Therefore “Bun has no cancel” and “siblings finish anyway” cannot be presented as settled facts. The two probes need reconciliation of their script shapes and process ownership. The B result supports rejecting flag-only core cancellation because termination is incomplete.

Evidence: `issues/chart/merge-gate/slots/fail-fast-merged.md:7` states the conflicting claims. Named source: Slot B pinned-Bun cancellation probe, `node_modules/.bin/bun run --parallel red slow`, runtime `1.4.3-canary.1+620b50f6a`, retained under F3 in `fail-fast-B.md`. Tier: better-than-training, measured result. Date: 2026-10-10.

# R2. Stage-local reporting does not supply every failure to a repair seat

I disagree with X2's claim that core on a fast-red head is noise and with treating M6's stage-local reporting as sufficient. The agreed seat checks are cheap plus selftest, which omit core. My proposed narrowing of the merge reporting lock depended on a mandatory full diagnostic run at repair, including the failed integration snapshot when a batch was restored. Without that step, independent core failures remain undiscovered until another merge.

There is a concrete counterexample beyond lint: finished-site-review's applied stack had a nested-selftest build-binding failure in fast and two independent core failures, receipt binding in operator-disposition tests and uncovered library targets. A narrower retained-log sample cannot establish that the only independent both-red cases were lint-first. Distinguish the samples and keep this recorded case.

Evidence: `issues/chart/merge-gate/slots/fail-fast-merged.md:11,17`; `issues/chart/merge-gate/forks/cheap-checks.md:24` defines seat checks; `issues/closed/composition-contract/finished-site-review/review-B.md:633-637` records the three distinct failures. Tier: operator for Taken, better-than-training for the recorded merge result. Date: 2026-10-10.

# R3. M4 attributes C's timing figures to B

I did not write the “Fast 171 s, core longest lane 445 s, wall 616 s” comparison. My notes cite fast 170.52 seconds from the raw hot-suite-concurrency log, but do not give that three-number comparison or its report source. Attribute those figures to C alone. The B attribution remains valid for the 24-run count and the 431.39/439.09-second core costs.

Evidence: `issues/chart/merge-gate/slots/fail-fast-merged.md:9` attaches `(B,C)` to that comparison. Named source: Slot B blind notes, F1-F2, which contain the count and two completed-core costs. Tier: better-than-training, peer attribution record. Date: 2026-10-10.
