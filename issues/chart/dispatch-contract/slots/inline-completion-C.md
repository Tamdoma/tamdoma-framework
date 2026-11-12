# Blind notes: inline-completion Q1, slot C

Evidence detail: slots/work-C-inline-completion.md.

## 1. Pick: c, stated as one selection order in posttool-skill main

1. No dispatch record and no declared `output-type`: no completion, no pending entry, no print. There is no dispatch to judge and no output to judge it by.
2. Inline skill (or a pin exists, today's selector kept): defer through the existing pending-inline machinery. Completion runs at the next Skill PreToolUse or the reconcile CLI, never in the launch PostToolUse.
3. Otherwise (forked, the Skill call returned with the work's result): complete now, as today.

Reason: the two populations have opposite defects. A recordless positional launch gets a completion verdict for a run that does not exist as a dispatch (#586). An inline handoff dispatch gets a real completion at the wrong time: the claim in the brief is confirmed. At launch, completeDispatchResult claims the record, closeSkillDeclaredOutputWindow deletes the window, the missing log records a hard-break triage problem, finalizeDispatch writes blocked NO_LOG, and gates, step-commit, and progression never run. The skill's later log is never re-judged except by manual recheck-completion. One timing rule keyed on inline-ness fixes the second; only rule 1 stops verdicts on nothing.

Cost: `PendingInlineCompletion.expected` is non-nullable today and classifyEvidence on an empty pin yields mismatch poison, so deferral for unpinned inline skills needs expected made nullable and effort evidence skipped when no pin exists. Effort evidence becomes a pin-only sub-step of reconcile, not the reason reconcile exists. The declared-output window also stays open for the whole inline interval instead of closing at launch.

## 2. Rejected

- a alone: silences #586 but leaves inline handoff dispatches finalized blocked at launch with window closed and gates skipped. Silent ungated work is worse than a false notice.
- b alone: creates pending entries for recordless skills that declare no output. When drained there is still nothing to judge, and when never drained the entry is stale state. Read strictly (inline replaces pin as selector) it also kills effort verification for pinned fork skills run inline, the deferral's original job. The selector must be inline OR pin.
- d: suppresses a print line and leaves the wrong completion in place, including the launch-time window close and blocked finalization for inline handoff. It also hides recordless NO_LOG notices that are real: tests at posttool-skill.test.ts L784 and L793 assert them for killed runs.

## 3. Evidence

- practitioner, .claude/hooks/pretool/pretool-skill.ts runAdmission and .claude/hooks/infrastructure/hook-state-tracking.ts openDeclaredOutputWindow, read 2026-11-12: a handoff Skill call opens the window and writes the dispatch record at admission, inline or not. getSkillEffortPin in skill-registry.ts requires `context: fork`, so an inline record carries no pin.
- practitioner, .claude/hooks/posttool/posttool-skill.ts main and skill-completion.ts completeDispatchResult, closeSkillDeclaredOutputWindow, finalizeDispatch, read 2026-11-12: no pin means no deferral, so completion runs in the launch PostToolUse and finalizes blocked NO_LOG in that same call.
- practitioner, .claude/skills/dev-build-emdash/SKILL.md and dev-build-redirects/SKILL.md frontmatter, read 2026-11-12: both `lane: script`, documented as Bash execution. Nothing in the hooks enforces lane, so a Skill call still takes the launch-completion path above.
- practitioner, .claude/hooks/infrastructure/hook-state-tracking.ts openPendingInlineCompletion, hook-state-core.ts PendingInlineCompletion, effort-guard.ts classifyEvidence, read 2026-11-12: pending entries are keyed session and tool_use_id, expected is a non-nullable pin, and an empty pin classifies as mismatch.
- practitioner, .claude/hooks/pretool/pretool-skill.ts reconcilePendingInline and reconcileOneInline, and effort-evidence-reconcile.ts, read 2026-11-12: reconcile already branches on a resolved dispatch record, so recorded inline dispatches fit the consumer. No session-end drain exists.
- practitioner, git show e00fd7e461, read 2026-11-12: the unpinning that moved every inline skill onto the launch-completion path.
- practitioner, .claude/hooks/tests/posttool-skill.test.ts, read 2026-11-12: no test breaks under rule 1 (fixtures declare output-type or are pinned). The L551 stray-effort test changes under the additive selector. L784 and L793 pin the recordless killed-run NO_LOG that d would hide.
- practitioner, the 7 inline positional SKILL.md frontmatters, read 2026-11-12: none declares `output-type`, so rule 1 covers all of #586's real population at HEAD.
- operator, issues/chart/dispatch-contract/INTAKE.md #586 and forks/signposts.md Taken 1a, 3a, 4a, read 2026-11-12: no false blocked notice, fewer parts wins, no new block.

## 4. Pitfalls

- P1 Pending entries never drain if no next Skill call and nobody runs the CLI. This hole exists today and c widens the population in it. Removed by a done-criterion: the leaf names the drain owner for a session that ends with a pending inline completion, or proves a later session's first Skill PreToolUse still reconciles it correctly.
- P2 The window stays open across the whole inline interval, so its grant scope is wider in time. Removed by a done-criterion: window close still happens exactly once, at reconcile, per the lost-receipt carries, with a test on a recorded inline dispatch.
- P3 Making expected nullable can leak into evidence paths that assume a pin. Removed inside the option: evidence classification runs only when expected is non-null, pinned tests unchanged.
- P4 An inline positional skill that later declares `output-type` falls under rule 2 and starts deferring. That is correct behavior, and the contracts check is the place that already reads that frontmatter. No extra part needed.
- P5 Frozen outputs and step-commit for an inline handoff now run at reconcile, after an interval that can include operator edits. Removed by a probe before handoff: the leaf's fixture writes an unrelated file during the inline interval and shows the freeze does not absorb it.

## 5. Question the fork does not ask

Should a `lane: script` skill be Skill-invocable at all? The 7 admins and both inline handoff skills are script lane, and no hook enforces lane. If a Skill call on a script-lane skill is unsupported input, refusing it once at pretool deletes most of this fork's population. If it is supported, lane is documentation only and should stop looking like a routing fact.
