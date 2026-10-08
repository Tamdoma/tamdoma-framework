# ordinary-batch

Hand-written stand-in for the ordinary-generation leg of the outcome-chain
spine (design.md "Outcome chain spine", stage 1). This is NOT a recorded
worker run: no evidence.json, no transcript, no capture command.

It exists because log-facts-reader merged without an ordinary-batch
recording (its proof fixture at .claude/workflow/scripts/fixtures/log-facts-proof/
carries no manifest and no store interaction, so it cannot feed the
evaluator). The logs are in the log-facts frontmatter contract format.

Replace this directory with log-facts-reader's criterion-7 ordinary-batch
recording when it lands.

## Layout

- manifest.yaml      — three ordinary units (spine-alpha/-beta/-gamma), mirrored at files/spine/manifest.yaml
- handoff-r1.json    — round-1 batch handoff over all three units
- files/spine/       — snapshot mirror: manifest, spec inputs, produced outputs, both round logs
- files/spine/logs/round-2.md — round-2 log for the retry handoff the test synthesizes (failed + not_run units only)

Scenario: round 1 reports alpha done, beta failed, gamma not_run. The test
synthesizes a round-2 handoff (new attempt id, beta+gamma items) whose log
reports beta done and gamma failed, so the store ends with alpha and beta
complete, gamma failed — the next round carries only gamma.
