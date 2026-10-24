# Review A: refused-handback-terminal

- Base: `5ccdda904cb41179a619325d85014d653f77c198`
- Reviewed head: `323c31c14` (2 commits: `5433359fa` tests first, `323c31c14` fix)
- Slot: A, check.review. Debate off (`debate: no`), no positions/rebuttals.

## What the diff does

`offerSignal` gains `priorHandbackCallIds`; its `user` branch returns `not-offered`
when `toolUseResult.success === false` and `toolResultToolUseId` names a prior own
`SubagentHandback` call (structured field only, never wording — D1). `resolveHandbackOffer`
collects own attributed `SubagentHandback` tool_use ids before each signal test (D2, D3).
Latest-signal-wins loop untouched, so re-offer works naturally (D4). No consumer change,
matching D5 (grep confirms `evaluateAgentStopBefore`/`recheck-completion` are the only
offer readers; `not-offered` already owes no handback).

## Criterion walk

- **C1 (refused call → not-offered → terminal):** fixture = lines 151-152 of the named
  recording, byte-identical (diffed against source). Both lines carry `agentId`/`sessionId`
  matching the test constants. `handleSubagentStop` drives the real resolve → judge →
  ledger chain; asserts `rule_outcome 'terminal'`, no `missing-handback` condition, frozen
  `offer.state 'not-offered'`. Red at base (expected "terminal", got "suspended" —
  `check c1-refusal-terminal: 1 implementation/check-c1-refusal-terminal-1792570597391-2269098.log`),
  green at head (`check c1-refusal-terminal: 0 implementation/check-c1-refusal-terminal-1792570901121-2290870.log`).
- **C2 (later advert/call re-offers):** verbatim pair + synthetic `deferred_tools_delta` and
  + synthetic `toolu_synth_reoffer` call each resolve `offered`, stop `suspended` +
  `missing-handback`. Pair-only `resolveHandbackOffer` is the base-red probe (expected
  "not-offered", got "offered" — `check c2-reoffer: 1 .../check-c2-reoffer-1792570633939-2270940.log`),
  green at head (`check c2-reoffer: 0 .../check-c2-reoffer-1792570901126-2290872.log`).
- **C3 (offered, no refusal → still held):** existing `tool_use:` case plus new
  unrelated-refusal boundary (refused `Bash` result never withdraws). Green at head
  (`check c3-still-held: 0 .../check-c3-still-held-1792570908768-2291046.log`); green at
  base is correct for a negative boundary, as the plan named.

## Verification evidence

- `verify cheap: 0 implementation/check-cheap-1792570939823-2292341.log` — full
  sequential `framework:verify:cheap` green (no real failures; only "0 fail" lines and
  test-name prose match a fail grep).
- Report's consumer sweeps (116 + 104 pass under `--isolate`) cover the offer consumers.
- The report's noted non-isolated red is cross-file pollution on base and head alike,
  not diff-caused — consistent with green per-file and isolated runs.

## Doc surface

`.claude/hooks/AREA.md:18` describes `resolveHandbackOffer` generically as "offer
evidence" — the refusal result is offer evidence, so the line is not staled (plan D8).
`docs/reference-index.md` delegates to AREA.md; no path claims changed. Fixture and
test paths in the diff all exist.

## Findings

No Fixes. No Nits promoted: the one reachable boundary the diff declines (a refusal
encoded only in result text, not `toolUseResult`) is an explicit locked-design/plan
limitation, and `success === true` results correctly fall through to the handback
ledger rather than re-offering.

## Verdict

**ready** — every done-criterion has a red→green proof at the real `handleSubagentStop`
boundary, fixture is verbatim recorded input, and the diff is confined to the owned
surfaces the plan names.
