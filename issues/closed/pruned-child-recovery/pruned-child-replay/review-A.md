# Review A — pruned-child-replay

Base: `dc0390e269b9532c739bbdb41f59808dab797e87` · Reviewed head: `2fea010578747fcdcb273524262d362b71e4e785`

## Verification evidence

- `check pcr-criteria: 0 implementation/check-pcr-criteria-1792759090449-1703337.log` — 5/5 green on head (was all-red at base, log `check-pcr-criteria-1792758778357-1670479.log`)
- `check pcr-c6: 0 implementation/check-pcr-c6-1792759090570-1703766.log` — C2e locked exclusion unchanged
- `check pcr-adjacent: 0 implementation/check-pcr-adjacent-1792759029369-1684129.log` — 118 pass across lifecycle-prune, fork-terminal-stop, subagent-stop, effort-evidence suites
- `check pcr-replays: 0 implementation/check-pcr-replays-1792759040852-1690937.log` — 39 pass, every prior suspended/deferred replay scenario preserved
- `akrogon verify` — `verify leaf 2fea0105…: green` (`check-cheap-1792759123651-1703931.log`)

## Judgments against plan and design

- D1/1a: `proveAbsentChildTerminal` checks exactly the promised gate — strict per-line parse, non-unknown offer, no open launches, last attributed entry a successful handback result stamped strictly before the worker stop. `inspection.handbackMessage !== null` provably makes the last attributed entry the successful result, so the timestamp is read on the right entry.
- D2/2a: the judge is consulted only when `childEntry === undefined`; retained entries take the ledger branch verbatim. Live `evaluateAgentStop` passes no judge; the field stays absent (C2e green).
- D3: `rejudgeLatestWorkerStop` refuses in the suspended route's canonical order; `no recorded stop` now precedes the start-after check, matching plan D3 exactly. `ledger === null` still routes to `legacyTerminalEvidence` untouched on both routes.
- D4/D5: terminal evidence expression and `recovered_children` plumbing match; field written only when defined, and routes pass it only when non-empty.
- `conditionReason` child-not-terminal pass-through is the planned mechanism for naming the child; the ledger-judged detail string is byte-identical to the old ternary's output.
- Refusal behavior equivalence verified by trace: on the legacy paths `lastAssistantMessage` is now `null` where `suspended_stop.last_assistant_message` previously flowed, but it is dead input there — `legacyTerminalEvidence` already requires the final entry to be a successful handback result, which short-circuits `lastEntryClosesRun`. No behavioral change.
- `workerTranscript()` prefers `suspended_stop.agent_transcript_path`, so the re-resolved offer reads the same transcript the stop was judged on, identical to the old suspended path.
- Doc check: `.claude/hooks/AREA.md` claims still hold (`evaluateAgentStop` remains the one terminal-stop rule; live path passes no judge). No documented behavior changed. All six changed paths exist.

## Findings

### Fix

None.

### Nit

- N1 — `proveAbsentChildTerminal`'s `lastAttributed` filters `type === 'assistant' || 'user'` while `inspectWorkerTranscript`'s attributed set has no type filter. Today the timestamp target is guaranteed to be the handback result either way, but the duplicated filter is coupled to inspection's internal definition. Deferred: both reach the same entry on every reachable input; promoting evidence would be an attributed non-assistant/user record appearing after the handback result in a real transcript (already refused earlier).
- N2 — `rejudgeLatestWorkerStop` reads `dispatch.suspended_stop?.last_assistant_message` for deferred/fork records that may carry no `suspended_stop`; optional-chains to undefined, matching D4 verbatim. Deferred: planned expression, no wrong value today.

## Verdict

`ready`
