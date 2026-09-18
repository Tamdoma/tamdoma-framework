# Round 3 · B independent research

Read-only, 2026-09-18. Scope remains orchestrator → background forked Skill → existing handoff/log contracts. No coordinator, Agent dispatch, browser launch or live Skill experiment. Taken: bounded lifetime (3a), automatic dedicated-profile behavior (4a), rare explicit personal-browser exception (5b). Existing chart files created by another slot were not edited.

## T1 · The two-worker mechanism is now visible in the installed runtime

**F1 · The framework deliberately reduced five to two without a measurement.** `git show 3fc7fc223 -- .claude/skills/dev-build-astro/SKILL.md` changes `parallel_max: 5` to `2`. Commit `b2633a15a` rewrites `.claude/workflow/orchestrator/parallel.md` from five-task waves to two forked batches pending a probe. Current :88,97,104 teaches the orchestrator to send at most two calls. Closed `issues/closed/skill-lane-rebuild/batch-model/batch-skills/design.md:5-10` records the operator's September 12 choice and explicitly says the purported host limit was undocumented and required measurement. Its review-B.md confirms the parent frontmatter changes. No `fork-concurrency` result exists in LESSONS.md. This alone explains compliant two-wide dispatches, but it is not the whole host behavior.

**F2 · Installed Claude 2.1.276 also serializes same-name Skill dispatch in a way that produces two live workers.** I inspected the JavaScript embedded in the installed executable, not just inferred from docs:

`/home/ivan/.local/share/mise/installs/claude/2.1.276/claude`

SHA-256: `8a56c8a14bd3cb246e2bdb7e60aefe0f609bff78c8bbcc5ea6b1817c111c6145`.

Offsets below are zero-based byte offsets because the bundle is minified:

- **E1** · 193654113: tool defaults set `isConcurrencySafe` false. `At` applies these defaults at 193655788 approximately. Skill's `XWe` definition at 204006129 through 204011950 does not override concurrency safety.
- **E2** · 203707033: tool batching groups concurrency-safe calls; `aa` then awaits unsafe calls sequentially. One assistant message does not force its Skill calls to execute concurrently.
- **E3** · 203961777: background launcher `nMt` searches live `local_agent` tasks for `forkedSkillName === command.name`. On a match it returns null, including a second check after an asynchronous persistence step. It is keyed to the resolved canonical command name, not the argument or handoff.
- **E4** · 203999050–204001327: Skill calls `nMt`; a successful launch returns immediately. A null result falls through to synchronous `US(...)` execution and awaits that new worker's result. It does not wait for the first worker before starting the second.

Therefore five same-name calls in one message normally schedule as follows: call 1 starts background worker A and returns; call 2 sees A, starts synchronous worker B and holds the Skill tool call; calls 3–5 wait behind call 2. When B finishes, call 3 repeats the check. If A remains live, call 3 runs synchronously beside A. If A has ended, call 3 can become the next background worker. “Two” is an emergent result of serial tool dispatch plus duplicate-name background suppression, not “a skill may spawn only two subagents.” Fast completion can reduce observed overlap below two. This is installed-source evidence, not a captured trace of the operator's session.

**F3 · Public docs corroborate the branch, but do not explain the whole scheduler.** [Skills: Run skills in a subagent](https://code.claude.com/docs/en/skills#run-skills-in-a-subagent) says a repeated invocation waits when the same skill is already running. [Subagent limits](https://code.claude.com/docs/en/sub-agents#concurrent-subagent-limit) and [environment variables](https://code.claude.com/docs/en/env-vars) document a session Agent-spawn limit (default 20), tool concurrency (10), and nesting depth (3). None is a documented knob removing E3. Raising them does not make five identical canonical Skill names background together. Do not assert the Agent admission limit necessarily applies identically to Skill launches.

Research: **operator** · observed two-at-once and closed batch decision. **better-than-training** · installed runtime E1–E4, repo history and Anthropic docs, all inspected 2026-09-18. The prior rounds stopped too early at “docs do not establish a limit.” Installed code now supplies the missing mechanism.

## T2 · Ways to retain orchestrator Skill dispatch

**O1 · Existing name, higher parallel_max.** Least repo change, but E3 still suppresses backgrounding repeated live names. Does not meet five simultaneous workers on this runtime.

**O2 · Distinct canonical worker-slot names with shared implementation (recommended).** For a five-batch round, invoke five registered names, each once, with separate handoffs. Serial launch calls return quickly because none finds its own canonical name live; the workers overlap afterward. Slot wrappers must inject the existing batch implementation directly, not invoke the original same-name Skill internally. Share batch contracts/body rather than copy worker logic. This preserves full isolated worker contexts and uses existing Skill/files/hooks primitives.

Cost: explicit wrapper identity must resolve to the correct batch contract throughout registry, handoff validation, context injection, logs and blueprint ownership. This mapping is real implementation work. Existing `batch.parent` already references shared parent implementation, but it is not a general alias mechanism. A slot must not be reused until its prior run completes. The usable width is bounded by available distinct registered slots and machine/service capacity, not automatically an unlimited N.

**O3 · One genuinely distinct skill per phase or operation.** Allows overlap between independent phases with distinct identities. Five batches within one phase still share a name, so this does not satisfy the example. Inventing phase names merely to make slots would obscure the blueprint contract.

**O4 · One generated canonical skill per batch/run.** Avoids slot reuse but creates catalog churn, new names per run and cleanup/discovery requirements. More moving parts than a reusable slot pool. Same shared implementation is still needed.

**O5 · Existing aliases, qualified spellings or symlinks to one canonical skill.** Not a reliable workaround: E3 compares resolved `command.name`. A different spelling helps only if it actually registers a distinct canonical command, which makes it O2/O4. Changing handoff IDs, arguments, `agent`, `background: true`, or launch message grouping alone does not change the comparison.

**O6 · Separate Claude sessions or a modified upstream scheduler.** Separate task registries or an upstream change could remove the restriction, but new session orchestration/runtime patching is outside the requested primitives. Nested dispatch and Agent coordinators are rejected by the operator and are not recommendations.

Research: **better-than-training** · E2–E4 and `.claude/skills/dev-assemble-batch/SKILL.md:2-13`, `invoke-contract.md:124-151`. O2–O6 are design deductions from inspected identity behavior, not claims of live-tested throughput.

## T3 · Smallest complete lifecycle using settings hooks and existing handoffs/logs

**F4 · Actual Skill receipts carry the identity needed for correlation.** Embedded output schema at byte 204001450 distinguishes `{status:"forked", agentId, background?:boolean, result}`. Background return at 203999502 contains `background:true`; synchronous return at 204001327 omits it. This is not the old Agent receipt `{isAsync:true,status:"async_launched"}`. `.claude/hooks/posttool/dispatch-costs.ts:15-26` already captures actual `tool_response` when enabled, keyed by `tool_use_id`.

**F5 · Forked skills reach subagent hooks in this installed implementation.** Both E4 branches call `US` with the selected agent definition. Its SubagentStart invocation at byte 203806044 passes the new agent ID and `agentDefinition.agentType`; its cleanup at 203819205 invokes SubagentStop for interrupted runs when not already observed. Batch manifests set `agent: general-purpose` at :5, so the expected hook type is `general-purpose`, not `write-batch` or the slot name. Runtime validation must confirm emitted payloads and failure cases.

[Hooks reference](https://code.claude.com/docs/en/hooks#subagentstart) documents Start identity fields; Stop adds transcript path and final assistant message. Neither automatically provides a handoff path. Settings registration is supported. The newer SubagentHandback report may differ from `last_assistant_message`, so use the existing structured log for outcome, not free-text pattern matching as the completion authority.

**D1 · Proposed flow.**

1. PreToolUse:Skill validates the handoff and opens authority as today. Record its unique dispatch identity `(session_id, tool_use_id)`, canonical skill, handoff and expected log alongside the window. Do not reuse an active handoff/run identity.
2. PostToolUse:Skill binds the receipt's `agentId` to that dispatch. A background receipt leaves authority open and performs no gates/progression. A synchronous result enters the same completion function used by Stop.
3. Register SubagentStop in `.claude/settings.json`. Resolve the run by `(session_id, agent_id)`, not `agent_type`. On completion, close only that run's authority, validate/read its log, run the existing success/HALT/failure behavior, and set the pending-log read notice. Non-framework subagents must not close anything.
4. Handle Stop-before-receipt: retain an unmatched Stop event by agent ID and drain it when the receipt binding arrives. Otherwise a fast worker can complete before PostToolUse knows its ID. SubagentStart cannot safely pair “the next general-purpose start” with a handoff. Start is optional for diagnostics, not required to invent a pairing.
5. Share one completion implementation and a durable per-run completion claim between both entrypoints. Make progression/notifications idempotent for that run, with interrupted processing visible and resumable. An in-memory boolean or marking done before gates finish is insufficient.
6. Launch failures use PostToolUseFailure cleanup. Stops without a completed log become failed/killed, not successful. The accepted bounded lifetime remains the crash backstop, not normal closure or proof of completion. A Stop hook that keeps the worker running cannot revoke its window and then demand more writes.

No new Agent dispatch lane, coordinator, external service or process supervisor is needed. The small added correlation state is unavoidable if concurrent general-purpose workers must close their own handoffs. Reuse existing hook state and strict mutation machinery (`hook-state-tracking.ts:24-45`), rather than recreating the deleted admission ledger. Current `.claude/settings.json:120-141` lacks Stop handling; `posttool-skill.ts:489-513` holds the completion work to extract.

**D2 · Progress can stay cheap.** Existing `userprompt-controls.ts:194-208` formats task notifications into one batch/log completion line. Reuse that after measuring whether Skill notifications reach this hook on the installed runtime. Otherwise queue one completion notice through existing hook state for the next orchestrator interaction. Do not poll worker logs or call another model for progress. Report completed/failed/remaining counts from correlated runs, not invented percentages.

**F6 · Required acceptance evidence.** Capture real Pre/Post Skill and SubagentStop envelopes in an isolated consumer: five distinct names, five same-name calls, fast finish before receipt, synchronous duplicate, HALT, absent log, cancellation, duplicated Stop, reused handoff attempt and expiry. Prove all five distinct workers overlap and can write until their own completion, while one worker finishing does not revoke another. Confirm general-purpose hook type, receipt shape, Stop behavior on cancellation, normal terminal ordering and notification delivery. Source establishes feasibility, not these integration results. The existing probe must be adapted in scratch: its `prepare` currently writes `run-dir` inside the repo and its two-second sleep is a weak overlap sample.

Research: **better-than-training** · installed source offsets, primary hook docs and cited repo files, read 2026-09-18. Historical `agent-lane-removal/brief.md:4-10` explicitly removed SubagentStart registration; the new scoped completion hooks supersede that absence requirement without restoring Agent dispatch. Operator's instruction to keep background workers necessarily supersedes the older universal-terminal-Skill assumption.

## T4 · Automatic dedicated-profile Chrome does not require the auto-connect permission dialog

**F7 · Two CDP startup modes must not be conflated.** Chromium [remote_debugging_server.cc](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/devtools/remote_debugging_server.cc), source lines 332-364, starts `--remote-debugging-port` in `kDefault` mode, explicitly taking precedence over the approval mode. Lines 169-173 and 208-226 reserve per-connection approval for the preference-enabled `chrome://inspect` route. [Chrome's configuration guide](https://developer.chrome.com/docs/devtools/agents/get-started/configuration) likewise separates auto-connect with Allow from command-line port connection. Use the latter against the dedicated non-default data directory. The current connector's claim that every first tab interaction needs Allow (`connectors/browser-automation.md:30`) is wrong for this selected launch path.

**F8 · An informational automation banner is not a blocking prompt.** Chromium [infobar_utils.cc](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/startup/infobar_utils.cc):89-92,184-192 gates the standard automation infobar on `--enable-automation`. [automation_infobar_delegate.cc](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/startup/automation_infobar_delegate.cc):49-54 supplies its text and no action buttons. Repo `cdp-core.mjs:474-481` does not add `--enable-automation`. This does not warrant promising that Chrome can never display any informational UI, crash recovery, OS dialog or website login prompt. It does establish that the normal automation infobar does not wait for an Allow click.

**F9 · CDP can still fail for explicit reasons.** Non-default user data is required for branded Chrome; enterprise policy can disable remote debugging (`remote_debugging_server.cc:148-165,309-310`). Port failure and profile ownership conflicts remain errors. Do not switch to approval-mode attachment or personal-profile discovery when the dedicated launch fails. Manual account setup/MFA remains distinct from automatic CDP control after setup. Preserve the taken rare personal-browser exception as a separate explicitly requested path.

Research: **practitioner** · Will Harris, [Chrome remote-debugging changes](https://developer.chrome.com/blog/remote-debugging-port). **better-than-training** · Chromium primary code, Chrome configuration documentation and repo launch arguments, inspected 2026-09-18. Chromium main is not proof of every consumer's installed build; acceptance should attach and run a CDP command without any click on the supported Chrome build. No browser was launched during this read-only pass.

## Operator round

### Q1 · Use distinct reusable Skill slot names to run all batches concurrently on this host?

- **A (recommended):** Distinct canonical slot wrappers sharing the current worker implementation, one handoff/run per slot. This directly avoids the verified duplicate-name branch while preserving orchestrator Skill dispatch.
- **B:** Keep identical canonical names and accept the installed runtime's effective two-worker scheduling until upstream changes it. Raising parallel_max alone does not achieve the requested five simultaneous workers.

Research: **operator** · five batches means five workers, no coordinator. **better-than-training** · F1–F3/E1–E4. Pitfalls: wrapper names must be real distinct identities and fit registry/log/phase contracts. Do not copy whole worker bodies or rename phases to simulate slots.

### Q2 · Use run-correlated SubagentStop completion for the background Skill lane?

- **A (recommended):** D1's receipt binding plus settings SubagentStop hook, sharing terminal processing and handling reversed event order.
- **B:** Keep windows until TTL and rely on log reads. This retains leaked authority and lacks a reliable worker-end event, so it does not meet correct per-run completion.

Research: **better-than-training** · F4–F6 and installed hook execution paths. Pitfalls: receipt correlation and idempotent completion must be tested before handoff is called settled. `agent_type=general-purpose` cannot identify a batch; neither log existence nor human-readable return wording replaces run identity.

Chrome's accepted automatic dedicated-profile design needs implementation correction and verification, not another profile-policy question. The remaining material uncertainty is emitted event ordering and cancellation, not whether settings.json supports these hook types.

Reply `1-A 2-A`, or give numbered corrections. Challenge check: source inspection now explains two-at-once and yields a concrete receipt shape, but no five-worker live run or Chrome no-click acceptance has been performed. Do not label either measured until it is.
