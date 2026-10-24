# Terminal signals: blind notes B

2026-10-19. Destination inspected at `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`. Independent position on Q1–Q3. No other seat's notes or current fork Findings read. No paid host or model launch made.

## Q1: Legacy background Bash replay

### Pick, reason and cost

D1: Amend the blanket legacy-launch refusal only for a background Bash whose completion is explicitly recorded before the worker's final successful handback. Require all of these:

- Attribute the Bash call, its correlated non-error tool result, notification and handback to the selected worker and session. Match the notification's `tool-use-id` to that Bash call. Match its task ID to the receipt too when the receipt supplies one.
- Read the completion from a host notification entry, using its structured provenance (`type: user`, `isMeta: true`, `origin.kind: task-notification`, `origin.producer: session-task`), rather than finding notification-shaped text anywhere in the file. Accept the recorded `completed` status. Every background Bash must have such a notice after its launch and before the final handback.
- Preserve the complete, attributed transcript requirement. Its last attributed user/assistant entry must be the result of the worker's own successful handback, correlated by tool-use ID and `toolEndsTurn: true`. Use the call's input message as the report.
- Keep any async Agent launch unresolved in pre-ledger replay, including an Agent that reports completed. Keep the current ledger replay path and no-cascade rule.

The Bash notice closes that shell. The final handback closes this worker's run. An Agent notice cannot provide the missing child lifecycle history, as p12 demonstrates. Cost: a bounded transcript parser and legacy CLI regression cases. This changes what blocks and must be recorded as an explicit amendment to terminal-evidence R1 under the carried operator authority.

### Rejected options

- O1: Accept any completed task notification. Agent notifications can describe a waiting stop or a worker that later resumes. Limit the amendment to correlated Bash notices.
- O2: Accept a landed DONE log, elapsed time, an absent task, or the worker's statement that Bash finished. None proves shell closure before the worker ended.
- O3: Keep refusing every legacy background Bash. p10 supplies the missing closure evidence, so this retains a demonstrated false block.

### Evidence with tier, source and date

- F1, `operator`, intake `## Source: Tamdoma/tamdoma-framework#303`, supplied 2026-10-19. Reports a matching completed Bash notice followed by successful handback. This is unverified incident evidence, not a recovered consumer recording.
- F2, `operator`, supplied `issues/chart/dispatch-records/probes/EVIDENCE.md` H3–H5 and preserved `transcripts/p10-fork-a9d813455d4e72a30.jsonl.gz`, captured 2026-10-17, inspected 2026-10-19. Transcript row 16 launches Bash `toolu_016YNXBXBy5wAKSSvyeTXic6`, row 17 returns task `b8d6j46tp`, and row 26 is a host-origin completion notice with both IDs and status completed. Rows 33–34 are the worker's handback call and successful ending result. This is a usable positive recording for D1.
- F3, `operator`, related `terminal-evidence.md` Taken, amendment R1, dated 2026-10-17, plus p12 recordings and EVIDENCE H3. The fork handed back before its resumed child stopped. This keeps Agent launches outside D1.
- F4, `better-than-training`, destination `.claude/hooks/infrastructure/effort-evidence.ts::inspectWorkerTranscript`, `lastEntryClosesRun`, `buildForkEvidence`, and `.claude/hooks/scripts/recheck-completion.ts::legacyTerminalEvidence`, inspected 2026-10-19 at the revision above. The inspector records launch attempts without matching their closure. Its handback scan finds the first successful handback anywhere, while the effort builder separately checks transcript arrival at the tail. Preserve both obligations when narrowing the launch refusal.

### Pitfalls and what removes each

- R1: Quoted or model-written XML clears a launch. Require host-entry provenance and exact worker/session/tool-use correlation, and reject missing or conflicting identifiers.
- R2: A later completion notice repairs an earlier worker ending. Require transcript order through the final handback. A notice after it does not qualify. Keep later worker activity and async Agent launches unresolved.
- R3: Shell closure is mistaken for skill success. Keep the shared completer's effort, HALT, failed-status, log, delivery and other existing gates. Unsupported, failed, killed or uncorrelated notification statuses do not gain acceptance through this amendment.

### Additional question

Q4: Is support for failed or killed Bash notifications requested? My pick covers the recorded completed case only. Do not infer success from a shell merely ending.

## Q2: Whether this worker owes a handback

### Pick, reason and cost

D2: Replace `permission_mode === auto` as the handback obligation with evidence of the host's effective contract for this worker at the stop being evaluated. Represent required, not required and unknown separately. Apply one resolved decision in live stop handling, held-stop drain and replay, preserving its source and the transcript boundary it describes.

A host-authored handback instruction or exposed SubagentHandback definition is affirmative evidence. A host countermand explicitly withdrawing the contract is negative evidence. A complete reconstruction of the effective exposed tool surface may establish absence only if its initial state, deferred additions/removals and request association are all proven. A missing instruction, missing tool call, environment setting, current feature flag or plain end_turn alone cannot establish absence. Do not read skill text or a child's report as the host's contract.

When required, require the successful correlated handback as today. When positively not required, use the existing no-handback stop rule: own shells clear, every own Agent child terminal before this stop, no later worker start, and complete attributed transcript matching the stop's final assistant message. Preserve that message for HALT and failed-status checks. Apply the rule to children too.

When unknown, suspend or return unresolved with the selected worker, evidence source and missing contract information. Do not claim that setting `CLAUDE_CODE_SENDMESSAGE_HANDBACK` will repair an already recorded run. Reading later evidence may clarify the earlier contract, but a contract change on resume cannot rewrite the earlier stop.

Cost: a worker-specific evidence reader and its connection to every terminal-rule consumer. Some #305 attempts can remain unresolved until their recorded tool exposure is available. A fixed boolean for the worker's whole lifetime is insufficient because exposure changes across resumes.

### Rejected options

- O4: Require handback for every auto worker or force the environment flag. The installed binary has additional spawn and tool-surface conditions.
- O5: Treat absent handback instructions, absent calls or plain end_turn as permission to skip. This accepts truncated evidence and workers that ignored an actual obligation.
- O6: Infer absence from `api-request-shape.shape.tools`. The existing positive handback recordings disprove that inference. Deferred tool exposure is separate.
- O7: Let unknown cases pass on DONE logs. This changes the protection rather than recovering the missing evidence.

### Evidence with tier, source and date

- F5, `operator`, intake `## Source: Tamdoma/tamdoma-framework#305`, supplied 2026-10-19. Reports two auto workers without offered handback and another same-version worker that received it. The consumer transcripts were described in the intake but are outside this brief's available recordings, so the actual two attempts remain unverified here.
- F6, `better-than-training`, installed `/home/ivan/.local/share/mise/installs/claude/latest/claude`, 2.1.303 per brief, bytes inspected 2026-10-19. Around byte 250953701, `CC` computes `ro=Lt===!0&&!ae&&!Vt&&Yt!==void 0&&!Ti&&YPs(Ue)&&Xn(Ue).mode==="auto"`, where its arguments name `Lt` handbackOptIn, `ae` useExactTools, `Vt` requiresStructuredOutput and `Yt` handbackTool. `Ti` detects another matching handback tool. Around byte 250957008 it adds the reminder for `ro`, or countermand for a previous reminder when `ro` is false. Around byte 241999440, `dpt` reads the env setting or feature flag and `YPs` also checks mode. This independently confirms that mode and env alone do not decide exposure. It does not identify which condition failed in #305.
- F7, `operator`, supplied p10 and p12 raw fork transcripts, captured 2026-10-17, inspected 2026-10-19. p10 attachment row 2 does not add handback, while row 27 `deferred_tools_delta` adds and surfaces its definition, followed by host reminder row 28. p12 adds it at attachment row 26 and reminder row 27. Their `api-request-shape` row 11 tool lists omit SubagentHandback, including the shape referenced by requests that lead to successful handbacks. These recordings prove exposure can change and disprove the shape-only absence test. They do not by themselves establish every completeness condition for reconstructing a negative contract.
- F8, `better-than-training`, `.claude/hooks/infrastructure/hook-state-tracking.ts::evaluateAgentStopBefore`, `.claude/hooks/posttool/lifecycle-posttool.ts::handleLifecyclePosttool`, and recheck consumers, inspected 2026-10-19 at the revision above. The gate tests auto mode while the receipt hook records only successful handback. There is no per-stop record of whether the tool was offered. The existing rule already separates shell closure from child terminality.

### Pitfalls and what removes each

- R4: A tool-list omission is read as unavailable even though deferred exposure exists. Require a proven complete effective surface or explicit host countermand. Otherwise return unknown.
- R5: A resumed worker's new contract is applied to a previous stop, including a held stop. Resolve and retain evidence against that stop's transcript boundary and preserve event order.
- R6: New no-handback acceptance bypasses protections elsewhere. Resolve the obligation once for the shared terminal rule, keep no-cascade and child ordering, and pass the selected final report through the same completer and effort verification in every entry path.

### Additional question

Q5: Where are the original #305 worker transcripts and any associated tool-exposure records? They are needed to determine whether the actual attempts are recoverable under D2. Missing markers alone do not answer that question.

## Q3: Leaves and proof

### Pick, reason and cost

D3: Use two implementation leaves, landed serially because both touch transcript inspection and replay. Keep capture of missing incident evidence a prerequisite for any criterion promising recovery of those exact incidents.

- L1, legacy Bash replay: implement D1 only. Use unmodified p10 as the positive model-stage input to the real replay CLI, with an exact-attempt fixture and valid downstream inputs. Prove the pre-fix refusal and post-fix completion, then verify repeated replay does not complete twice. Keep p12 legacy Agent refusal. Add clearly synthetic negatives for wrong worker/session/tool ID, missing notice, notice after handback, spoofed notice, an additional unresolved shell, failed handback and later worker activity. Keep effort mismatch and HALT/failed-status refusal covered by their owning tests.
- L2, worker-specific handback contract: implement D2 across live, held and replay paths. Use unmodified p6/p10/p12 for required-handback behavior and p11 for the real no-handback branch. Exercise required-without-success, known-not-required, unknown and contract changes at stop boundaries. Include live/held/replay agreement and refusal of an earlier parent stop after a later child stop. Label synthetic auto/no-tool and countermand cases honestly.

The existing fork-terminal-stop suite already exercises the stop handler, held-stop drain, recorded host sequences and effort boundary. Extend its existing fixtures and CLI tests. Do not build another runner. Run the affected suites and `hooks:typecheck`, then the destination's configured required checks. No production tests were run for these notes because no product code changed.

For a claim that #305 itself is fixed, preserve a real auto/no-handback recording through the actual consumer boundary. Prefer the existing incident recording if reliable and sufficient. Otherwise the criterion needs the smallest fresh interaction under a covering grant before it can pass. No such launch is authorized in this exchange. The existing recordings prove positive handback exposure and default-mode no-handback behavior, not the reported 2.1.303 auto/no-tool success case.

Cost: two bounded changes with shared acceptance rules. Any unresolved need for a new capture is explicit before the affected leaf opens.

### Rejected options

- O8: Split the evidence reader, stop handler, drain and replay into independent feature leaves. This creates intermediate versions with conflicting authority and adds coordination without a separate product.
- O9: Make a paid whole-run launch mandatory for every check. Recorded host outputs already exercise most of these boundaries, and the standing rule requires the cheapest sufficient proof.
- O10: Hand-edit a positive recording to manufacture an auto/no-handback host result and call it recorded proof. Synthetic negatives are useful, but they do not establish real host exposure.

### Evidence with tier, source and date

- F9, `operator`, `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, recorded-output rule supplied for this exchange, read 2026-10-19. Real consumers run on the current head over preserved real stage outputs. A changed or missing model-facing contract needs investigation and any required fresh call needs a covering grant.
- F10, `operator`, supplied dispatch-records `EVIDENCE.md` Facts/Limits and terminal-evidence amendment R3, 2026-10-17. Raw transcripts are preserved, hook recordings contain a documented subset, and handback-off interactive behavior was not captured. Keep those limits and do not invent omitted hook fields.
- F11, `better-than-training`, destination `.claude/hooks/tests/fork-terminal-stop.test.ts` test declarations and fixtures, plus package scripts, inspected 2026-10-19. Existing cases cover p6/p10/p12, missing child task-list entries, p11, held stops, resumed workers, null stop_reason, effort mismatch and HALT. Existing verification entry points include `hooks:selftest` and `hooks:typecheck`.

### Pitfalls and what removes each

- R7: The positive passes only because an old refusal was removed. Pair each new acceptance with a consequential refusal that remains red when its protection is deliberately broken. Show the bug regression failing before its fix.
- R8: A test fixture silently supplies fields the host recording omitted. Preserve the recorded payload and transcript. Keep constructed setup and synthetic cases separately identified.
- R9: An incident-recovery criterion is declared complete from p11 or a synthetic auto case. Require the missing auto/no-tool incident evidence, or explicitly leave that criterion unproven. Do not turn absence of launch permission into a silent live-call fallback.

### Additional question

Q6: Must acceptance recover the two named #305 attempts, or establish correct behavior for future workers with readable host contracts? Choose that before locking L2's done-criteria, because the available recordings support different proof claims.
