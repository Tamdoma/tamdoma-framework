# Refused handback

## Question

Q3. When a resumed child is advertised SubagentHandback and its call is refused by the harness, is the child still owed a handback?

### Carries

- #315 expected behavior: "A resumed child that cannot hand back (the harness refuses the tool) can still reach a terminal stop, so the parent's phase can close."

## Findings

- better-than-training · `.claude/hooks/infrastructure/effort-evidence.ts` `offerSignal` returns `offered` for a `deferred_tools_delta` adding `SubagentHandback` and for an assistant `SubagentHandback` tool_use; `resolveHandbackOffer` keeps the latest own signal. No signal reads a tool result, so the refusal `{"success":false,"message":"Nothing was sent: SubagentHandback is not active for this agent..."}` (#315) never changes the state. Read 2026-10-21.
- ded9e453c and 042871b1e (2026-10-20) changed offer evidence and suspension but add no refusal signal.

## Taken

A's pick (autopilot, 2026-10-21): 3a. A `SubagentHandback` tool result with `success: false` in the worker's own transcript is a `not-offered` signal; a later advert or call is again `offered` (latest own signal wins). Matched on the result's `success` field, not the message wording. Reason: reads the harness's own evidence that no handback can be recorded, and keeps the obligation whenever the tool is live. Rejected: 3b exempt every SendMessage-resumed child (hides a real missing handback). No consultant dissent (consultants dropped).
