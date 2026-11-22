# Intake: capture-review-budget

## Scope

Raise the timeout of the one test that turns most merge verify runs red under load, so the overnight merge queue drains.

## Provenance

- Operator words to w-framework (t1xw), relayed verbatim by w-framework 2026-11-22: "I give you full permission to oversee everything and make sure nothing gets stuck and everything gets merged overnight. In any doubt, consult with the consultant c-framework to see what to do." and "Make sure to keep everything moving. Consult with c-framework and agy neon high consultant ... to see what to do in order to merge and keep them all going."
- Operator words in this door (t1xr), 2026-11-21, on a stuck lifecycle seat: "come on, do it yourself".

## Source: w-framework hc message (t1xw), 2026-11-22

Second opinion from an agy Gemini-4-Neon-High consultant, report /tmp/claude-1000/fw-agy-consult.md: .claude/hooks/tests/capture-review.test.ts timed out at its 120_000 ms budget (line 83) in 9 of 12 merge verify runs since 20:19Z (122-171 s under load); passing runs took 110-116 s. Sibling capture-failure-mode.test.ts:439 has 480_000. A lifecycle fix leaf would queue last (turn 8); a direct 1-line raise (120_000 -> 300_000, Test-Change trailer) lands in time.

## Agent findings

- Checked 2026-11-22: issues/open/suite-regrowth/updater-history-walk/implementation/check-verify-1795303721306-2347232.log on dfc0e125 shows "(fail) satellite record keeps the prior fixture when the verifier exits nonzero [136709.57ms] ^ this test timed out after 120000ms." The test's own comment cites capture-failure-mode.test.ts as its budget model; that file's replay-consumer test uses 480_000.
- wrangler-removed.fixtures.ts passed three times on dfc0e125 (2026-11-22, A); its intermittent failure is a separate load flake, not in scope.
