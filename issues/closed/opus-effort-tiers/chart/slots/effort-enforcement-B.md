# Effort enforcement · independent B

Read 2026-09-23. No slot-A material read. Taken model, tier and slot decisions remain fixed. Static conformance, host configuration and observed execution are different checks.

## Findings

**F1 · Static validation currently permits missing or arbitrary pins.** `.claude/workflow/scripts/contracts-verify.ts:270-285` walks skill files but excludes `_template`. At `:323-325` it only rejects a model without an effort field. It does not require either field, validate the model, validate levels or check the approved assignments.

**F2 · Existing orchestrator pre-dispatch checks are about inputs and workflow.** `.claude/workflow/orchestrator/invoke-contract.md:24-84` selects the skill, resolves inputs and runs dispatch-adjacent checks. Startup recovers state and the blueprint (`startup.md:23-33`). Neither is an existing proof of effective effort. The actual dispatch hook claims the slot, runs enforcement and allows execution (`.claude/hooks/pretool/pretool-skill.ts:110-144`). This is where the taken slot/worker pin mismatch must block.

**F3 · Frontmatter does not outrank every host control.** [Model configuration](https://code.claude.com/docs/en/model-config), primary docs read 2026-09-23: skill effort overrides session choices, but not `CLAUDE_CODE_EFFORT_LEVEL`. Managed and organizational caps still apply, with the lower cap winning. Background agents can be clamped silently. A session running at high is therefore not itself a conflict with a medium worker. Model restrictions and fallback chains can also change the model used by a subagent.

**F4 · Effective effort is now documented hook metadata.** [Hooks reference](https://code.claude.com/docs/en/hooks), primary docs read 2026-09-23: tool-context events can carry `effort.level`, with `agent_id` identifying subagent context. SubagentStop supplies `agent_transcript_path`; ordinary `transcript_path` names the parent transcript. SubagentStart cannot block creation. Most hooks have no active-model field. Transcript writes can lag hooks. A parent's PreToolUse:Skill effort is not proof of the child's effort.

**F5 · The existing fixture already demonstrates this.** `.claude/hooks/tests/fixtures/subagent-stop-completion/run-a-subagentstop.json:7-14` records agent identity, `effort.level: medium`, and the child transcript path. That transcript exists locally: `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework-issues-worktrees-subagent-stop-completion--temp-live-consumer/4c0f7175-89b7-496a-ad8a-5be3bff6bf3f/subagents/agent-a794bd9895fe2f24d.jsonl:11` records an assistant response with `message.model: claude-fable-5-1`, top-level `effort: medium`, `perTurnEffort: medium`, and host version `2.1.276`. Only metadata was inspected. This proves the telemetry surface exists, not that Opus 5.5 pins already work.

**F6 · Transcript effort is an upstream feature, not just a guessed field.** The [official Claude Code changelog](https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md), read 2026-09-23, records per-assistant-message effort logging. The observed shape in F5 supplies the concrete parser fixture. Preserve host version and treat absent metadata as unknown, not medium. Compare actual assistant responses, not synthetic/tool/result records.

**F7 · Current completion drops the relevant evidence.** `.claude/settings.json:152-162` registers SubagentStop, with no SubagentStart entry. `.claude/hooks/posttool/subagentstop-skill.ts:32-55` reads agent/session identity and final text, but passes neither effort nor transcript path into completion. Its early-stop queue keeps final text only. `.claude/hooks/posttool/posttool-skill.ts:106-122` binds the fork receipt and drains that queue. Adding evidence only to the usual stop path would miss the already-supported stop-before-receipt case. `.claude/hooks/posttool/skill-completion.ts:87-111` advances verified work and releases slots through the common completion path.

**F8 · Raw capture is optional debugging, not an enforcement record.** `.claude/hooks/posttool/dispatch-costs.ts:15-29` captures stdin only with `TAMDOMA_CAPTURE_HOOK_STDIN=1`. A compact model/effort record must not depend on enabling full raw payload capture. The satellite API call is separate: `.claude/skills/write-satellite-content/scripts/llm/anthropic.ts:22-33,40-45` currently sends an environment-selectable model with no effort and returns response-model identity.

## N1 · What should contracts-verify check?

Research: **operator + primary code** · taken effort-table and slot-execution decisions; F1–F2.

- **A (recommended): verify the approved assignments, not just the value vocabulary.** Require `claude-opus-5-5` and the correct low/medium/high tier on each skill. Encode the six high and eight live-low exceptions once, with medium for the remaining live skills, low retired notices and medium template/slots. Validate exception names exist. Include `_template` for this check without subjecting its placeholders to unrelated live-skill rules. Check all batch workers match every usable slot. Test regeneration preserves the slot pins. Runtime dispatch also rejects slot/worker mismatches before claiming work.
- **B: require the exact model and any of low/medium/high.** Smaller validator, but changing a locked high skill to low would pass. The approved table would depend on review alone.

Include the skill-owned API through a request-construction test asserting the actual model and low effort; grepping a model string is insufficient. Keep frontmatter as the runtime declaration. A small expected-assignment table is a verification oracle, not a new runtime default or tuning registry.

Pitfalls: do not exempt script-lane skill metadata merely because its underlying program is deterministic. Test missing pins, wrong model, unsupported tier, wrong approved tier, template drift and slot mismatch. Do not hardcode today's total file count.

## N2 · What happens when the host overrides or caps the pin?

Research: **primary docs + local runtime** · F3–F5. Host policy remains authoritative; the framework decides whether the resulting execution satisfies its contract.

- **A (recommended): stop affected work on a known conflict; never silently accept a different profile.** Preflight reports relevant environment overrides and known caps/model restrictions. Pre-dispatch rejects an override that disagrees with the target pin or a known cap below it. Matching overrides and unrelated session defaults are not failures. On an observed mismatch after launch, retain the evidence and prevent the affected result from advancing the workflow. Explain requested versus observed values and the control responsible when known. The operator/admin fixes the host setting; the framework does not rewrite personal or managed policy.
- **B: warn and continue at the host-selected level.** Preserves progress on restricted machines, but relaxes the destination from effective per-skill tiers to preferences. Such runs cannot prove the requested tier or enter its paired evaluation as equivalent evidence.

Preflight is not omniscient: local settings cannot reveal every server policy, and policies may change during a session. Do not build a competing settings-resolution engine and call its prediction proof. Runtime evidence closes that gap. Missing evidence is unknown, not an assertion that a cap exists. A completion check detects a mismatch after some work has happened; it cannot promise no wrong-profile tokens or writes ever occurred.

## N3 · How do we prove what actually ran?

Research: **primary host docs, changelog and captured fixture** · F4–F8.

- **A (recommended): record host evidence per framework dispatch and check it before accepting completion.** Bind expected worker/slot pins to the existing dispatch identity. Collect child-context hook effort plus child transcript assistant-message model/effort, retaining the host version, source path and message/agent identifiers. Check the relevant responses across the run, not only its last response: a fallback or mid-run change must remain visible. Preserve these fields through the early-stop queue and shared completion path. A confirmed mismatch fails acceptance. Missing/lagging evidence remains pending or unverified and must be reread before acceptance, never converted into a pass. Release finished slots and close output authority even when evidence fails; do not keep a dead agent occupying the pool.
- **B: run representative low/high/direct/pooled smoke checks and collect evidence only for those and later effort sweeps.** Less runtime machinery, but proves sampled invocations only. It cannot establish that every production dispatch honored the pins.

For A, bound the supported host telemetry contract with fixtures and a real smoke run. Use stop-hook effort as an observation at that event, not proof of every previous request. Capture both effort metadata fields where present and establish their meaning before treating one as authoritative if they differ. Inline skills require the main-transcript interval attributable to that invocation, rather than the entire parent session. A pure script with no model call has no model execution to prove.

For the satellite generator, record the outgoing `model`/`output_config.effort` and returned model/request identity at its API boundary. The wrapper's transcript says nothing about the provider request's effort. Describe this as request evidence plus response-model evidence, not a response effort echo that has not been observed.

Pitfalls: no model self-report, header screenshot, expected pin or token count substitutes for host metadata. Avoid retaining prompts or API secrets in the compact evidence record. A successful rendering fixture proves content equivalence only. Smoke coverage must include differing parent/worker efforts, a known conflicting override, cap behavior, stop-before-receipt, and missing transcript evidence.

No additional question: failure versus continuation belongs to N2, and per-dispatch proof versus sampled proof belongs to N3. The practical limit is explicit: this host exposes post-request evidence, not a general pre-request guarantee of every model decision.
