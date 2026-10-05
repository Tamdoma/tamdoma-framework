# Brief: spec-mutation-anchors

## What
Repair the two wording tests in `.claude/skills/test-verify/test/spec-contracts.test.ts` that pass falsely when their anchor phrase is gone: `:40-46` (replaces `both sections 3 and 4 carry`) and `:103-105` (replaces `must hard-fail`). Each must first assert its anchor occurs the intended number of times and that the replacement changed the text, then run the check.

## Why
If the test-verify rewrite rewords either phrase, `.replace` changes nothing, the check sees the real spec, and the test still passes. The test then proves nothing, and the anchor sentence cannot be released from protection.

## Done-criteria
1. With the anchor phrase already reworded in the spec (counterexample, for example `must hard-fail` changed to `must stop with failure`), the wording check reports the missing anchor instead of passing. Same for `both sections 3 and 4 carry`.
2. On today's spec text the wording checks pass.
