# capture-child-reads-replay-test

Date: 2026-10-08
Case: pitch-writing-brief implement, client-voice spine stage 4 pitch capture.

A live capture consumer is a git archive of HEAD, so it ships the replay test that will judge the recording.

Evidence: the first accept capture child ran `grep -rln "markdownFields\|pitch-copy"` in the consumer, then read `.claude/hooks/tests/client-voice-spine.test.ts` lines 200-345 before writing `pitch-copy.json`. Its output matched the test's assertions rather than only the skill brief. The driver now deletes the spine test and spine fixtures from the consumer before launch, and the recapture's child found no test.

Learning: delete the replay test and its fixtures from a capture consumer before the session, and check the child's tool calls for reads of test files before committing a recording.

Applied 2026-11-18 by .claude/workflow/scripts/lib/consumer-exclusions.ts: consumer builders exclude judges for every caller.
