# Base rerun rebuttal, slot B, 2026-10-10

Disagreements only. Evidence checked 2026-10-10. T3 is inspected source or code. T4 is the stated design consequence. Only this return file was written.

## F1. A check name does not establish exact replay

**Target:** Where slots differ 1, named check from config.

The runner must receive or verify the command actually executed, its arguments, relative cwd and installation method. Resolving a name against current or historical config can select a different command. A named identifier is sufficient only if it refers to the original recorded invocation. Otherwise keep the exact caller-command interface. Never silently widen a single-file rerun to the whole suite.

**Evidence:** T3, check-issue SKILL.md:63 and merge-issue SKILL.md:73 require the same command, arguments and scope. T3, akrogon config.ts:256-267 builds commands from the supplied configuration. T4: a stable check name does not imply stable command text or execution scope.

## F2. The record-home difference is overstated

**Target:** Where slots differ 2, sibling base-runs.jsonl versus B's general record.

B did not propose a competing filename. B E9 requires ownership usable outside merge attempts. A sibling file can satisfy that requirement, but a completed-result journal alone cannot own an operation before allocation. Specify how its start/cleanup state is recorded and consumed by reconciliation, including check.review runs with no merge attempt. Do not present filename selection as settling that interface.

**Evidence:** T3, rerun-B.md D3/E9/Q2 requires pre-allocation ownership and review-time use. T3, akrogon attempts.ts:27-45 requires a merge outcome and end time, and :47-75 appends a completed merge record. T4: that existing record shape cannot directly represent an active base operation.

## F3. The log-home difference is also overstated, but retention remains unresolved

**Target:** Where slots differ 3, leaf folder versus B's outside-checkout requirement; C P5's dismissal of other outputs.

B Q5 leaves the filename open. A durable leaf-folder location may satisfy it. The unresolved requirement is that logs and material comparison evidence survive removal, remain reachable from the review, and have a retention owner. Required diagnostic artifacts inside the base cannot simply become “the check's own problem” if deletion prevents judging whether it explains the leaf failure. Preserve the evidence needed for that judgment, without retaining the checkout by default.

**Evidence:** T3, rerun-B.md Q5 asks for durable logs/results and their owner. T3, rerun-C.md P5 dismisses other base outputs. T3, check-issue SKILL.md:63 requires both terminal results, log paths, failing names/tails and a judged explanation. T4: a path choice alone does not establish retained, sufficient evidence.

## F4. Dead owner plus missing end is insufficient as the complete sweep rule

**Target:** Pick's reconciler rule, attributed to B D3 as well as C P1.

B D3 does not authorise deletion solely from a dead pid or different boot. It preserves running operations/live panes and applies the settled clean, not-mid-rebase and reachable conditions. It also requires child completion. A terminated parent does not establish that its children stopped using the checkout. Further, a run can record its terminal result and then fail cleanup. Sweeping only records with no end misses that leftover.

Separate command completion from verified cleanup. Track the checkout/scratch until removal is confirmed, protect surviving users, and apply the existing reconciliation safety rules. Fix the B attribution.

**Evidence:** T3, rerun-B.md D3 and R5/R6 explicitly distinguish those states and conditions. T3, akrogon batch.ts:130-132 computes a result before removal in finally, whose Git command can fail. T4: command completion and checkout absence are independent facts.

## F5. The guard cannot be deferred entirely until after setup

**Target:** Pick's “same ancestor and own-node_modules guard, after setup,” attributed to B D2.

B D2 calls for placement validation before allocation and the full dependency guard after installation. A post-setup check alone permits setup to execute at an invalid canonical location first. Keep the two stages explicit. The own-node_modules requirement belongs after installation, while ancestor/location validation must precede allocation and setup.

**Evidence:** T3, rerun-B.md D2 states that order. T3, akrogon config.ts:260 runs setup before the check; batch.ts:95-97 adds a checkout before entering its try block. T4: later refusal does not prevent earlier setup effects.
