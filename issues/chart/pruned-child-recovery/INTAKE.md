# Intake: pruned-child-recovery

## Scope

Destination: `recheck-completion` completes the exact dispatch attempt whose worker's latest stop was recorded `suspended` while its launched children's `agent_lifecycle` entries were already pruned (pre-#361 state), when surviving evidence proves those children were terminal before that stop, and stays unresolved with a named reason when it does not. One issue, one leaf. Handed under autopilot as one of nine mirrored seeds; the other two new seeds (#379, #380) are separate charts and six (#112, #149, #232, #269, #300, #366) already have owners.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#378
- Operator: 2026-10-23 door pane wA:pMT, autopilot switch-on message

## Source: operator 2026-10-23 wA:pMT

I just pulled nine issues from GitHub. I need you to chart them out. Use slot B which is already an active pane inside of your herder tab. Use autopilot mode.

## Source: Tamdoma/tamdoma-framework#378

# After the #361 fix, a parent stop recorded while its children's agent_lifecycle entries were already pruned stays "suspended", so recheck-completion still cannot replay the deferred progression

Source: Tamdoma/tamdoma-framework#378
URL: https://github.com/Tamdoma/tamdoma-framework/issues/378

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

After updating to release 3cc13e17ec876b16ee4e5642c51c122d6642d7da, which contains the #361 fix (`pruneAgentLifecycle` in `.claude/hooks/infrastructure/hook-state-tracking.ts:487` now retains entries a kept record still references), a workspace whose child lifecycle entries were pruned before the update stays blocked.

Network `dr-v-wellness-2026-q4`, step content-review. Parent review worker `aacdfe91ed949830e` lists 9 `launched_agents`. 8 of them no longer exist in `agent_lifecycle`: `a3b02dd010c6d6c9b`, `a60f54c3300844ae4`, `ade49d78f69343285`, `a39747cae8597c77e`, `a8e5022c7b582ec61`, `aff12f256f4b879cf`, `ad830d1a276e31bec`, `a37ca20365a680ab2`. Only `a4e737993c6512333` remains. The parent's latest stop was recorded with outcome `suspended` while those children were already missing.

After the update, `bun .claude/hooks/scripts/recheck-completion.ts --step content-review` still returns:

```
recheck-completion: unresolved: worker aacdfe91ed949830e latest recorded stop is suspended
```

## Location

Hook lifecycle ledger and completion replay: `.claude/hooks/infrastructure/hook-state-tracking.ts` (`pruneAgentLifecycle`, `evaluateAgentStopBefore`), `.claude/hooks/scripts/recheck-completion.ts` (`ledgerRefusal`). Satellite-network blueprint, content-review step.

## Reproduction

1. Have a parent worker launch background children and stop more than 1h after the children stopped, on a release before 3cc13e17e, so the children's `agent_lifecycle` entries are pruned and the parent's stop is recorded `suspended`.
2. Update to 3cc13e17e.
3. Run `bun .claude/hooks/scripts/recheck-completion.ts --step <step>`.

Seen once, deterministic for this state.

## Expected behavior

#361's expected behavior: recheck-completion can replay the deferred progression for a parent whose children are terminal. That does not happen for state recorded before the fix.

## Urgency

content-review cannot close, so the network is blocked at that step. No legitimate workaround is known. Hand-editing `.hook-state.json` would forge lifecycle evidence.

## Suspected cause

The #361 fix is forward-only. Two conditions keep pre-fix state blocked:
- `ledgerRefusal` (`.claude/hooks/scripts/recheck-completion.ts:225-233`) reads the stored outcome of the worker's latest stop and refuses on `suspended`. It never re-judges that stop.
- Even on a re-judge, `evaluateAgentStopBefore` (`hook-state-tracking.ts` ~1286, `child-not-terminal` pushed at ~1322) finds no lifecycle entry for the 8 pruned children and treats them as not terminal. Nothing restores entries pruned under the old TTL rule.

Whose view: agent.
Files read: `.claude/hooks/infrastructure/hook-state-tracking.ts` (installed copy of release 3cc13e17e, not the destination source), `.claude/hooks/scripts/recheck-completion.ts` (same), `.claude/hooks/tests/lifecycle-prune.test.ts`, local `.spec/workspaces/seo/orchestrator/.hook-state.json`.
Not inspected: whether child stop evidence can be rebuilt from the child transcripts. Would disprove: an existing recovery path that re-judges stored stops or restores pruned entries.
Related reports: Tamdoma/tamdoma-framework#361 (closed, forward fix for the same pruning, this report is the pre-fix state it leaves behind), #342, #315, #295 (closed, different mechanisms). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-21 (limit 20), "agent_lifecycle pruned", "child-not-terminal", "launched_agents", "recheck-completion suspended" (limit 10 each).

## Agent findings

- The refusal text comes from `.claude/hooks/scripts/recheck-completion.ts` `ledgerRefusal`, reached through `replayDeferred` or `replayForkCompletion`; `replayKind` picks `deferred` (or `completion`) before `suspended` for this claimed record, so the existing re-judge in `replaySuspended` is never reached (A,B).
- `ledgerRefusal` reads the stored outcome of the latest stop and never re-judges it (A,B).
- `evaluateAgentStopBefore` in `.claude/hooks/infrastructure/hook-state-tracking.ts` treats a missing child entry as `child-not-terminal`; `.claude/hooks/tests/lifecycle-prune.test.ts` test `C2e: a missing child still reads child-not-terminal` protects this on purpose (B).
- `pruneAgentLifecycle` (commit c0e5b80de, inside release 3cc13e17e) retains referenced entries going forward only and cannot restore deleted ones (A,B).
- `deriveAgentTranscriptPath` in hook-state-tracking.ts locates a child transcript at `<dirname(transcript)>/<session>/subagents/agent-<id>.jsonl` (A,B). `effort-evidence.ts` `inspectWorkerTranscript` and `resolveHandbackOffer` already read launches, handback and offer from a transcript; `inspectWorkerTranscript` leaves background Agent launches open (B).
- The consumer's state (`.spec/workspaces/seo/orchestrator/.hook-state.json` in MDConsultingNY/dr-v-wellness) and child transcripts are not on this machine; the only local Dr. V Wellness `.hook-state.json` is dated 2026-03-05 and is not the incident. Whether the eight children's transcripts still exist there is unknown (A,B).
