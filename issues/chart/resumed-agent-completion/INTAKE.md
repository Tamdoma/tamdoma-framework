# Intake: resumed-agent-completion

## Scope

Destination: a resumed slot worker (#314) or a resumed forked child (#315) can reach a completion the framework accepts, so the phase that resumed it closes without hand-edited hook state. Grouped because both fail on how resumed agents are judged at stop. Part of the autopilot handed list (#313-#341).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#314
- GitHub: Tamdoma/tamdoma-framework#315
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

## Source: Tamdoma/tamdoma-framework#314

# Resumed slot worker completion checks its log against the slot name, the log edit hook demands the worker name, and the phase cannot close

Source: Tamdoma/tamdoma-framework#314
URL: https://github.com/Tamdoma/tamdoma-framework/issues/314

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Linux, blueprint `satellite-network-v2`, network `sbb-scarsdale-ny-2026-q4`, phase `content-writing`.

- Round-1 handoffs `r1-b1`, `r1-b2` and `r1-b3` were dispatched through `meta-batch-slot-6`, `-7` and `-8`, each rendering `write-satellite-batch`. Round 2 rewrote their units, and `batch-lane.ts sync` reports 80 of 80 units complete.
- `advance-phase.ts --from content-writing` refused on the three unfinished round-1 records.
- `stop-excluded-worker.ts <task-id> --force` required `completed_at` on each record. TaskStop could not find the old tasks. The workers were resumed with SendMessage and each handed back `DONE` with its log path.
- The completion for each resumed run was recorded as failed: `LOG_FACTS_UNRESOLVED — field: skill — skill is "write-satellite-batch" but the dispatched skill is "meta-batch-slot-6"; set skill to the dispatched skill name`. The same happened with slots 7 and 8.
- Fresh slot dispatches whose logs carry the same `skill: write-satellite-batch` passed, for example `r1-b10` ("Skill write-satellite-batch passed") and all round-2 batches.
- The fix the error asks for cannot be applied. An Edit of line 2 of the log to `skill: meta-batch-slot-6` is blocked by PreToolUse with the reverse message, `[log-route] log-facts-unresolved: skill is "meta-batch-slot-6" but the dispatched skill is "write-satellite-batch"`. It is also blocked by `[log-size] Log too large (4799 chars; max 2400)` on a log the worker had already written.
- `advance-phase.ts` now refuses with `failed record …/round-1/content-sbb-scarsdale-ny-2026-q4-r1-b1.json is not superseded for phase content-writing: uncovered units: site-1/home, …`. The round-2 records opened at about 09:50Z, before the resumed completions at about 09:57Z, so they do not count as superseding.
- `recheck-completion.ts` for the b1 window returns the same `LOG_FACTS_UNRESOLVED`.

## Location

- `.claude/hooks/posttool/skill-completion.ts:209` and `:303` (completion skill identity and log-facts context)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `resolveDispatchIdentity`, `pruneSlotDispatches`, `releaseSlotDispatch`
- `.claude/hooks/infrastructure/log-facts.ts:178-181` `checkContext`, `:429` `logFactsContextForLogPath`
- `.claude/hooks/validation/validate-log-route.ts:98`
- `.claude/workflow/scripts/advance-phase.ts` (`recordSuperseded` / `unitsProvenComplete`)
- `.claude/workflow/scripts/stop-excluded-worker.ts`, `.claude/hooks/scripts/recheck-completion.ts`

## Reproduction

1. Dispatch a batch handoff through a `meta-batch-slot-N` skill and leave the worker unfinished.
2. Let a later round rewrite and complete the same units.
3. More than 60 minutes after the slot claim, resume the old worker so it hands back DONE (needed so `stop-excluded-worker.ts` finds `completed_at`).
4. The completion is recorded as `LOG_FACTS_UNRESOLVED` on `skill`. Editing the log's `skill` to the slot name is blocked by the log-route hook. `advance-phase.ts` refuses because the later round opened before this completion.

Seen on all three affected handoffs in this run.

## Expected behavior

A resumed or late slot-worker completion checks its log against the same skill identity that a fresh completion and the log-route edit hook use. A failed record left over from a run whose units a later clean round completed does not block phase close forever.

## Urgency

This blocks `content-writing` with no supported way out, so the network cannot move on to `content-finalize`. The only exits are hand-editing `.hook-state.json`, which project rules forbid, or re-dispatching batches that are already written, which would overwrite the round-2 rewrites.

## Suspected cause

- Main condition: the slot-to-worker mapping lives only in `slot_dispatches`, keyed `session_id:slot`. It is released on completion and pruned after `DECLARED_OUTPUT_WINDOW_TTL_MS` (`pruneSlotDispatches`). `resolveDispatchIdentity` returns the slot name when no record exists, and `slot_dispatches` was empty in hook state at the time. A completion that arrives after the mapping is gone, such as a resumed worker or `recheck-completion.ts`, builds its log-facts context with `meta-batch-slot-N` (`skill-completion.ts:209`, `:303`). `checkContext` then compares that against the log's `write-satellite-batch`.
- Contributing condition: `logFactsContextForLogPath`, used by `validate-log-route.ts` at edit time, takes the skill from `handoff.skill` (`write-satellite-batch`). The two checks disagree, so the error's suggested fix is always refused.
- Contributing condition: the superseding rule compares a later record's `opened_at` with the failed record's `completed_at`. A late completion of an old run therefore moves its failure after every existing clean rerun.
- Whose view: agent, from the reporter's run evidence and the source.
- Files read: `log-facts.ts` (check, context builders), `skill-completion.ts` (lines 200-400 grep), `hook-state-tracking.ts` (slot claim, prune, release, resolve), `recheck-completion.ts:295-315`. These are the consumer's vendored framework copies, not the destination source.
- Not inspected: `advance-phase.ts` `recordSuperseded` in this pass (the behaviour is quoted from its refusal), and whether `recheck-completion.ts` resolves the worker through another path. A completion that resolves `write-satellite-batch` after slot-record expiry would disprove the main condition.
- Related reports: Tamdoma/tamdoma-framework#291 (stop-excluded-worker path for unfinished slot records, a different mechanism), #261 (failed record never excused after a clean rerun, a different trigger), #303 and #305 (recheck and handback gaps on fork completions). Searches: `--author @me created:>=2026-10-18`, `meta-batch-slot`, `LOG_FACTS_UNRESOLVED`, `superseded`, `stop-excluded-worker`, `dispatched skill`, `resolveDispatchIdentity`, `slot_dispatches`, all states, limits 8-30. None covers this failure.

## Source: Tamdoma/tamdoma-framework#315

# Phase cannot close when a forked skill resumes its forked children: resume advertises SubagentHandback, calling it is refused as "not active", and the child stays suspended on missing-handback

Source: Tamdoma/tamdoma-framework#315
URL: https://github.com/Tamdoma/tamdoma-framework/issues/315

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

Phase `content-review` (blueprint `seo/satellite-network-v2`, skill `write-review-copy` route `satellite`, handoff `.spec/workspaces/seo/orchestrator/handoffs/2026-10-20T10-30-00Z__content-review.json`) could not close after the worker finished DONE.

- The review agent launched 10 forked site-review children. Each stopped once with outcome `terminal`, offer `not-offered`.
- The review agent then resumed 3 of them (`a23cf7112a464c42d`, `a7df2f15d93e57d43`, `a73897467203ae435`) with SendMessage for follow-up fixes.
- On each resume, the child transcript gets a `deferred_tools_delta` attachment with `addedNames: ["SubagentHandback"]` (site-5 child at 2026-10-20T10:14:35.663Z).
- The child then calls `SubagentHandback` and gets `{"success":false,"message":"Nothing was sent: SubagentHandback is not active for this agent. Write your report as plain text instead."}`, and ends on text.
- Every stop after resume is recorded in `.spec/workspaces/seo/orchestrator/.hook-state.json` `agent_lifecycle` as `outcome: suspended`, offer `offered` ("SubagentHandback was offered to the worker"), with no `handback` on the child entry.
- `bun .claude/hooks/scripts/recheck-completion.ts --step content-review` returns `unresolved: background child a23cf7112a464c42d not yet terminal; background child a7df2f15d93e57d43 not yet terminal; background child a73897467203ae435 not yet terminal`.
- A second explicit request to hand back had the same result: the tool is refused, the stop stays suspended. No worker action can satisfy the check.

Platform: Linux, Claude Code 2.1.304. Not Windows-related.

## Location

- `.claude/hooks/infrastructure/effort-evidence.ts` `offerSignal` / `resolveHandbackOffer`
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `evaluateAgentStopBefore` (missing-handback and child-not-terminal conditions)
- `.claude/hooks/scripts/recheck-completion.ts`

## Reproduction

1. A `context: fork` skill launches background forked children.
2. A child stops terminal.
3. The parent resumes that child with SendMessage.
4. The child is shown SubagentHandback as a deferred tool, calls it, is refused as "not active for this agent", and ends on text.
5. `recheck-completion --step <phase>` returns `unresolved: background child <id> not yet terminal`.

Frequency: 3 of 3 resumed children in this run. The 7 children that were not resumed closed normally.

## Expected behavior

A resumed child that cannot hand back (the harness refuses the tool) can still reach a terminal stop, so the parent's phase can close.

## Urgency

Blocks phase close for any forked skill that resumes its own children, with no in-framework path past it. Workaround used: appended a terminal stop event to each of the 3 child entries in `.hook-state.json`, then `recheck-completion --step content-review` completed and advanced the phase.

## Suspected cause

`offerSignal` treats a `deferred_tools_delta` that adds `SubagentHandback` (and an assistant `SubagentHandback` tool_use) as `offered`, and has no signal for the harness refusing the call as "not active for this agent". On resume, Claude Code advertises the tool but refuses it, so the ledger requires a handback that can never be recorded. Contributing condition: Claude Code's resume behavior is inconsistent (advertises then refuses), which is harness-side. The framework-side gap is that a refused call is never read as a withdrawn offer.
Whose view: agent.
Files read: `.claude/hooks/infrastructure/effort-evidence.ts` (offerSignal, resolveHandbackOffer), `.claude/hooks/infrastructure/hook-state-tracking.ts` (recordHandback, evaluateAgentStopBefore), `.claude/hooks/scripts/recheck-completion.ts` header, child transcript for `a73897467203ae435`.
Not inspected: the stop hook that calls `resolveHandbackOffer`, and whether the HANDBACK_COUNTERMAND text appears in any refusal path.
Related reports: Tamdoma/tamdoma-framework#305 (worker never offered SubagentHandback; this is the offer evidence from its fix misreading a resumed fork), Tamdoma/tamdoma-framework#314 (resumed slot worker blocks phase close, different mechanism: log slot name), Tamdoma/tamdoma-framework#295 (forked skill waiting on children recorded as killed, different mechanism). Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-18 (limit 30), "offerSignal resumed" (limit 10), "child not terminal" (limit 10).

## Agent findings

- #314: resolveDispatchIdentity (.claude/hooks/infrastructure/hook-state-tracking.ts), skill-completion.ts and log-facts.ts judge a resumed slot worker against the invoked skill name; no commit since 2026-10-10 changes them (door triage 2026-10-21).
- #315: ded9e453c and 042871b1e (2026-10-20) changed handback offer evidence but no code reads a refused SubagentHandback ("not active for this agent") as a withdrawn offer (grep of effort-evidence.ts and hook-state-tracking.ts found no match).
