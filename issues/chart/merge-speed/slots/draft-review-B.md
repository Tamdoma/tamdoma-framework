# Draft review: merge-speed, seat B

## F1. rest-lanes criterion 3 describes assertions that do not exist and violates the criterion shape

The criterion says the mocked retry cases “assert the same wait lengths as today.” On origin/main, those five cases assert responses and, in some cases, request counts. They do not assert retry wait lengths. Only the separate minute-reset case records `sleepCalls` and checks `[3000]`. Implementing the draft literally requires inventing an existing contract or adding new expectations while calling them preserved ones.

The criterion also explicitly specifies assertions, which the review brief and shapes.md Leaf files prohibit in done-criteria.

State the observable outcome instead: mocked retry scenarios retain their retry behavior and results without waiting for real backoff time. Put the proposed sleep-call recording and any newly checked schedule in the design, distinguish it from the assertions already present, and retain the minute-reset behavior.

Evidence: rest-lanes/brief.md criterion 3; rest-lanes/design.md Retry waits; `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`, the five retry scenarios versus “minute near-exhaustion sleeps to the reset boundary and proceeds.”

## F2. selftest-in-core does not carry the operator's green-run keep condition through to acceptance

The binding stages decision says “kept only if several real merge verifies stay green and get shorter, with every red reported.” Criterion 3 requires timing pairs and reporting reds, but does not require the acceptance pairs to be green. All three head samples could be faster red runs and still satisfy that criterion. Preserving non-zero failure exits in criterion 2 does not establish repeated successful operation under the new overlap.

The design's Merge watch declares criterion 3 sufficient for that keep condition, so the missing green requirement reaches the handoff's acceptance rule rather than remaining a reporting detail.

Require green final-head acceptance samples while retaining every diagnostic red in the report. State that these exercise the actual full merge-verification path under the candidate layout, rather than accepting partial timing measurements as the repeated-success evidence. This does not require several separate landed leaves: the binding decision says several merge verifies.

Evidence: forks/stages.md Taken; selftest-in-core/brief.md criteria 2–3; selftest-in-core/design.md Binding decisions and Merge watch.

## F3. The slow-run repair contract is incomplete

Both leaves require full-stage timing comparisons and source repairs when changed overlap causes failures. Their ownership lists cover package.json and a few test expectations, while rest-lanes criterion 4 and selftest-in-core criterion 4 can require isolation repairs in other members. The selftest design explicitly leaves the writing members unknown until the base investigation.

shapes.md Preflight and validation requires a slow-run leaf's brief to state its repair scope and final-proof rule. These briefs give the fix-at-cause instruction but omit the standing limits on cross-member repairs and the required final proof after those repairs. A selftest timeout also need not be a checkout-writing member or a resource named by a guard report, so criterion 4's description of the cause is too narrow.

Add the bounded standing repair contract to the briefs: no locked decision, feature or acceptance-rule changes; each source repair gets a fail-first reproduction in its owning tests; changed stages and affected consumers are rechecked; final acceptance measurements cover the final repaired head. Name isolation repairs as an allowed owned surface within those limits, and leave the actual cause to diagnosis rather than defining every red as a writer/resource violation.

Evidence: both briefs' criterion 4 and designs' Owned surfaces; selftest-in-core/design.md Checkout guard; shapes.md Preflight and validation; standing-design.md slow/live-run repair and final-proof rule. The real consumer `.claude/hooks/scripts/run-with-checkout-guard.ts` reports snapshot differences and child failures through `diffCheckouts` and `describeChildFailure`; it does not identify the responsible core member for the implementer.
