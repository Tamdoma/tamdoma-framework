# Intake: handback-offer-withdrawn

## Scope

Destination: A background child whose SubagentHandback offer the harness withdrew without a call becomes terminal, so the parent phase can close, while a child that still owes a handback is held. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#342
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#342

# Background child stays "not yet terminal" forever when SubagentHandback is offered and later removed without a call, so the phase cannot close

Source: Tamdoma/tamdoma-framework#342
URL: https://github.com/Tamdoma/tamdoma-framework/issues/342

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

In network `dr-v-wellness-2026-q4` (blueprint `satellite-network-v2`), step `content-review` cannot close. `recheck-completion --step content-review` keeps returning:

```
unresolved: background child a4e737993c6512333 not yet terminal
```

Two background helper children of the review worker (`a37ca20365a680ab2`, `a4e737993c6512333`) each have two `deferred_tools_delta` attachments in their transcripts:

- 2026-10-20T09:59:07Z with `addedNames: ["SubagentHandback"]`
- 2026-10-20T10:45:24Z with `removedNames: ["SubagentHandback"]`

Both helpers were resumed and ended on plain text without calling SubagentHandback.

- `a37ca20365a680ab2` became terminal (offer "not-offered", "the SubagentHandback offer was withdrawn"), because it had an earlier refused SubagentHandback call (the #315 fix path).
- `a4e737993c6512333` never called SubagentHandback. After the removal it can no longer call it. Its latest stop still resolves offer "offered", so it stays suspended and is never terminal.

The parent review worker `aacdfe91ed949830e` (launched 9 children, including both helpers) is also stuck. All its stops are suspended with offer "offered", the last at 1792490871125.

## Location

- `.claude/hooks/infrastructure/effort-evidence.ts:511` `offerSignal`
- `.claude/hooks/infrastructure/effort-evidence.ts:561` `resolveHandbackOffer`
- `.claude/hooks/infrastructure/hook-state-tracking.ts:1199` `evaluateAgentStopBefore` (parent context)
- Workflow: satellite-network-v2, content-review phase close via `recheck-completion`

Framework release 9fe3a6d10de0bb093266e3accdd7a65e67445d4b, Linux.

## Reproduction

1. A forked worker launches background Agent children.
2. A child's transcript gets a `deferred_tools_delta` adding SubagentHandback.
3. The child does not call SubagentHandback, and a later `deferred_tools_delta` removes it.
4. The child stops. Run `recheck-completion` for the step.

Seen once on this network, 1 of 2 helpers affected (the other was saved only by an earlier refused call).

## Expected behavior

A child whose SubagentHandback offer was withdrawn by the harness resolves to "not-offered" on its next stop and can become terminal, the same as the countermand reminder or a refused call.

## Urgency

content-review cannot close, so the network cannot reach content-verify. No legitimate workaround is known. Hand-editing `.hook-state.json` would forge stop evidence.

## Suspected cause

`offerSignal` (`effort-evidence.ts:511`) handles `deferred_tools_delta` attachments by reading only `addedNames`. It returns "offered" when SubagentHandback is added and `null` otherwise. A delta whose `removedNames` contains SubagentHandback is never a signal. `resolveHandbackOffer` (line 561) keeps the last non-null signal, so the earlier "offered" stays in force after the harness removes the tool. The only paths back to "not-offered" are the countermand reminder text and a refused result of a prior call, and a child that never called the tool hits neither. No non-test hook file under `.claude/hooks` reads `removedNames`. It appears only in test fixtures, for example `.claude/hooks/tests/fork-terminal-stop.test.ts:441` with `removedNames: []`.

Contributing (parent, F3): `evaluateAgentStopBefore` (`hook-state-tracking.ts:1199`) counts only child events before the parent's stop. So the parent needs a new stop after the children resolve, and that stop would likely hit the same removal case.

Whose view: both (reporter observation, agent code reading).

Files read: `.claude/hooks/infrastructure/effort-evidence.ts` (lines 495-605), `.claude/hooks/infrastructure/hook-state-tracking.ts` around 1199, child transcripts of both helpers. These are the consumer copies from release 9fe3a6d10, not the framework source repo.

Not inspected: whether the harness emits a countermand reminder in other removal cases. Would disprove: a production path that reads `removedNames` elsewhere.

Related reports: Tamdoma/tamdoma-framework#315 (closed). Related but different, it covers a refused SubagentHandback call, and this case has no call. Tamdoma/tamdoma-framework#295 (closed) is a different first-stop killed-run case. Searched Tamdoma/tamdoma-framework, state all: author @me since 2026-10-19 (limit 20), "SubagentHandback removedNames" (limit 10), "resolveHandbackOffer" (limit 10), "not yet terminal" (limit 10), "deferred_tools_delta" (limit 10).

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
