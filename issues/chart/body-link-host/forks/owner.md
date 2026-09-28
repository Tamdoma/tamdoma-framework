# Owner and shape of the body link blocker

## Question
Who owns the missing planned body link, and does the audit honour refusals or does the refusal fail earlier?

### Carries
- live-replay report blocker #5: "Owner: content-batch (instruct sentinel placement; and either honor refusals in the payload check or fail the refusal loudly at finalize instead of at audit)."
- verify-network.ts:400: "A NO verdict already recorded as a refusal is terminal".

## Findings
- Refusals are a designed terminal outcome with an explaining renderer (`refusals-explained-renderer.ts`), so failing all refusals at finalize contradicts the existing contract.
- The root cause is that workers are never told to place the sentinel, so refusals happen by chance.

## Taken
Operator 2026-09-28: "whatever needs to be done", "keep it moving", after "You are my complete replacement." Watcher decision under that authority: one leaf does both. Workers get explicit sentinel instruction, and `checkLinkPayload` accepts a planned link only when a matching refusal is recorded for that page and target. Foreclosed: dropping the payload check, failing every refusal at finalize.
