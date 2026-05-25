# Spawn-Lane Mandate — Planning Plan

## User Intent Snapshot

- **Requested change**: Make the framework's spawn-lane mandate load-bearing, name-stable across the Anthropic `Task` → `Agent` rename in Claude Code v2.1.63, and HALT-gated when the canonical spawn surface is perceived unavailable, so an orchestrator can never silently substitute inline execution for a runbook-prescribed `Task`/`Agent` spawn.
- **Outcome sought**: Any future orchestrator reading the framework's runbook prose (`orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`) and vocabulary surfaces (`framework-overview.md`, `llm-context.md`) cannot re-derive the misperception that produced the observed silent-downgrade defect: (a) `Agent` and `Task` are not two distinct lanes, (b) the PreToolUse skill-injection contract is bound to the canonicalized invocation at the hook layer rather than to the surface tool name, (c) `PROCEED` does not authorize a lane substitution, and (d) the only response to perceived spawn-lane unavailability is HALT with a structured code.
- **Why this matters now**: The defect already fired in at least one consumer-project `admin-design-mini-blueprint` walk where the orchestrator narrated its own decision to bypass the prescribed Task-subagent lane and execute the planner's per-phase YAML inline. The framework's `enforcement/normalize.ts` already canonicalizes `Agent` → `Task` at PreToolUse and the regression test `test-normalize-agent-canonicalization.ts` proves both names normalize to identical delegation fields — so the canonicalization fact is live in the codebase, but the orchestrator-facing prose layer never advertises that equivalence and never closes the silent-downgrade door. Anthropic's v2.1.63 rename made the drift observable; every future consumer-project walk will re-derive the same misperception until the prose contract surface is fixed.
- **Constraints and exclusions**: No new orchestrator runtime mode, schema field, gate type, or state-machine state. No retroactive sweep of the consumer-project walk that surfaced the bug. No `SPAWN OVERRIDE: SUBSTITUTE_LANE` one-shot that authorizes silent inline degradation. No participation by any existing override token (including `SPAWN OVERRIDE: NO PROCEED`) in the `SPAWN_LANE_UNAVAILABLE` recovery protocol. No change to `PARALLEL_EXECUTION_MANDATE_VIOLATION` or the parallel cohort spawn lane. No change to the `skill-invocation-non-canonical` guard at PreToolUse priority slot `19`. No coupling to the open `P-draft-merge-audit-remediation` work.
- **Decision trigger**: Planning synthesis is complete; this brief locks the merged direction. Operator approval gates the move from `P-synth` → `I-draft`.

## Scope

In scope (per the seed's `## Scope Of The Framework Problem`, plus the operator-confirmed broader docs sweep):

**Primary spawn-lane surfaces** (the runbooks and vocabulary docs the seed enumerates):

- `.claude/workflow/orchestrator.md` — Runtime Model, Mandatory Skill Delegation, Modes. Add HALT-gated lane-availability invariant and the canonical-spawn-lane stable-phrase prose.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 Spawn plus the "Do not invoke a registered framework skill through the native `Skill` tool" prohibition. Add a pre-spawn lane-availability assertion and HALT path; adopt the canonical-spawn-lane stable-phrase prose; preserve the native-`Skill` prohibition unchanged.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Plan Walking Step 4 (`Spawn one Task per handoff through the normal invoke path`). Add the same lane-availability assertion and HALT path; tighten Session-Crash Resume to re-run the assertion when re-entering a parked walk.
- `.claude/workflow/orchestrator/halt.md` — Extend HALT taxonomy with `SPAWN_LANE_UNAVAILABLE` including response protocol: surface the perceived gap, list canonical lane requirement, recover by restoring/identifying the lane, restarting in a session that exposes it, or updating the canonicalization map after a real upstream rename. No override-token participation.
- `.claude/workflow/orchestrator/delegation.md` — Common Delegation Mistakes table. Add the new row capturing the "I thought I couldn't delegate" failure mode that complements the existing "I forgot to delegate" rows.
- `.claude/docs/framework-overview.md` — Orchestrator/runtime explanation. Adopt the canonical-spawn-lane stable-phrase prose, name the normalize layer as the framework-owned anchor, and locate the future-rename coordination procedure here.
- `.claude/docs/llm-context.md` — Compact agent-facing context. Add the same canonical-spawn-lane stable-phrase prose so a short-context orchestrator that reads only this surface does not re-derive the misperception.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — Keep `Task` as the internal canonical. Add a narrow header comment stating the three load-bearing facts: current Claude Code exposes the canonical spawn surface as `Agent`; the framework normalizes it to internal `Task` at PreToolUse; the canonicalization is locked by `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`. No rename-coordination procedure inside the comment.

**Secondary spawn-lane surfaces** (added on operator scope confirmation; surfaced by the post-synthesis `Task`-mention audit). These files use `Task` to mean the spawn tool/lane or the spawn-prompt envelope and need the canonical-spawn-lane stable-phrase treatment:

- `.claude/workflow/orchestrator/input-resolution.md` — line 10 ("spawning any skill via Task tool"), line 185 ("after Task completion"). Rewrite to canonical-spawn-lane stable-phrase prose at the spawn-surface mentions; keep instance-language ("after the spawned worker completes") where the reference is to a running worker rather than the tool.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` — line 345 ("After Task returns with first item"). Section headers using `Mid-Task` / `Quick Task` / `Batch Task` describe lifecycle modes rather than the spawn tool itself; preserve those headers and audit only the body prose for spawn-tool references that need the stable-phrase pattern.
- `.claude/workflow/orchestrator/parallel.md` — lines 25, 179, 286, 464, 473, 481, 514, 587. Rewrite spawn-tool references to the stable-phrase pattern; preserve `PARALLEL_EXECUTION_MANDATE_VIOLATION` and the parallel-cohort enforcement contract unchanged (constraint enforced in Workstream E).
- `.claude/workflow/orchestrator/resume-round-trip-example.md` — line 38 ("the normal Task invoke lane"). Rewrite to canonical-spawn-lane stable-phrase prose.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — line 31 ("Task dispatch gate ... Task dispatch ... Task exception"). Rewrite spawn-surface references to the stable-phrase pattern; `Task dispatch gate` as a named gate retains its name but the prose around it acknowledges canonicalization.
- `.claude/workflow/orchestrator/handoff-schema.md` — lines 73, 97 (`Task prompt` references for the library-injection payload). Rewrite to canonical-spawn-lane stable-phrase prose; the `library-injection.ts` reference at line 97 stays anchored on the rule-file path.
- `.claude/workflow/patterns.md` — lines 115, 131 (`Task prompt:` heading in two pattern examples). Rewrite to canonical-spawn-lane stable-phrase prose.
- `.claude/docs/batched-delivery.md` — line 20 (`Orchestrator → Task(agent)` flow-diagram label). Update the diagram label to reflect the canonical-spawn-lane stable-phrase pattern (e.g., `Orchestrator → Spawn(Agent/Task)`).
- `.claude/workflow/skill-shape-contract.md` — line 54 currently reads "`Agent` is the current Claude Code tool name. `Task` is the historical framework runbook name for the same delegation lane; deeper naming alignment is a follow-up issue if needed." This issue IS that follow-up. Rewrite to point at the canonical-spawn-lane stable-phrase pattern and the normalize-layer anchor at `.claude/hooks/infrastructure/enforcement/normalize.ts`, and drop the "if needed" deferral.

**Out-of-scope `Task` mentions** (confirmed by the audit; no edits):

- `.claude/workflow/orchestrator/craftsmanship.md:7,11` — `Task` is the `T` in the COAT acronym (Context, Objective, Audience, Task). Different concept; do not touch.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` — `Mid-Task` / `Quick Task` / `Batch Task` section headers describe lifecycle modes, not the spawn tool. Headers preserved; only spawn-surface body prose rewritten.
- `.claude/workflow/templates/skill-log-template.md:9` (`Execution Log: [Task Name]`) and `state-template.md:49,79` — generic English usage in template placeholders. Do not touch.
- `.claude/workflow/scripts/git-executor.ts:210` (`// Task commit`) — code comment about a git task commit. Do not touch.
- `.claude/workflow/.spec-template/learnings/corrections.md:10` (`Task: [description]`) — template field for capturing a corrective-action description. Do not touch.
- `.claude/docs/reference-index.md` lines 266, 270, 271 — already use correct framing ("`Task` enforcement lane", "Task dispatch blocking") that aligns with the stable-phrase pattern. Confirm during the Workstream E audit; rewrite only if the audit finds staleness.
- Rule files under `.claude/hooks/infrastructure/enforcement/rules/` and the regression tests under `.claude/hooks/tests/` — the literal string `'Task'` is the framework-internal enforcement-lane discriminant for `NormalizedInvocation.tool`. Untouched. (Same constraint as the `## Non-Goals` clause forbidding the internal-canonical flip.)

## Non-Goals

- No changes to Anthropic's Claude Code tool surface itself (the framework does not own it).
- No retroactive cleanup of the consumer-project mini-blueprint walk that exposed the bug.
- No changes to the `skill-invocation-non-canonical` guard at PreToolUse priority slot `19`; native `Skill`-tool refusal is a different lane error from the silent-downgrade error this seed addresses.
- No changes to the PreToolUse skill-injection internals (which libraries get injected, how `updatedInput.prompt` is constructed) — the bug is about whether the lane is taken at all.
- No changes to the `parallelizable: true` cohort spawn lane or its `PARALLEL_EXECUTION_MANDATE_VIOLATION` block code — the new `SPAWN_LANE_UNAVAILABLE` is the single-Task complement and must not subsume the parallel-mandate enforcement.
- No internal-canonical flip from `Task` to `Agent` inside `normalize.ts`, `NormalizedInvocation.tool`, the rule files under `.claude/hooks/infrastructure/enforcement/rules/`, or the assertions at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts:87-103`. The internal canonical stays `Task`.
- No new override-token semantics anywhere. No `SPAWN OVERRIDE: SUBSTITUTE_LANE` token introduced; no extension of `SPAWN OVERRIDE: NO PROCEED` into `SPAWN_LANE_UNAVAILABLE` recovery.

## Deliverables

1. Updated prose in every spawn-lane-prescribing runbook (`orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`) adopting the canonical-spawn-lane stable-phrase pattern, carrying the explicit no-silent-downgrade rule, the lane-availability precondition, and the HALT-on-unavailable path.
2. Extended `halt.md` HALT taxonomy entry for `SPAWN_LANE_UNAVAILABLE` plus its response protocol; cross-referenced from `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 plus Session-Crash Resume.
3. New row in `delegation.md` Common Delegation Mistakes table for the lane-unavailable misperception case.
4. Updated vocabulary surfaces in `framework-overview.md` and `llm-context.md` adopting the canonical-spawn-lane stable-phrase pattern. `framework-overview.md` additionally hosts the future-rename coordination procedure (the canonicalization map, the prose canonical, and the test fixture form a coordinated triple that must update together on any future Anthropic rename).
5. `normalize.ts` carries a narrow header comment stating only: (a) current Claude Code exposes the canonical spawn surface as `Agent`; (b) the framework normalizes it to internal `Task` at PreToolUse; (c) the canonicalization is locked by `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`. No rename-coordination procedure embedded inside the comment.
6. `reference-index.md` audited in the implementation pass: content changes trigger an audit, not automatic row churn. Rows are updated only where purpose text, related-doc links, additions, removals, or renames would otherwise make the lookup map stale.
7. Secondary spawn-lane surfaces (eight additional doc/workflow files plus `skill-shape-contract.md`) are swept for spawn-tool `Task` mentions and rewritten to the canonical-spawn-lane stable-phrase pattern. Out-of-scope `Task` mentions (COAT acronym, lifecycle-mode headers, template placeholders, code comments, internal enforcement-lane literals) are explicitly preserved.

## Inputs Reviewed

- `issues/P-draft-spawn-lane-mandate.md` — the imported portable seed report.
- `.claude/docs/reference-index.md` — top-level grounding for which framework surfaces own the spawn-lane mandate, the halt taxonomy, the vocabulary anchors, and the canonicalization regression test.
- `.claude/workflow/orchestrator.md` — Runtime Model and Mandatory Skill Delegation sections that the seed identifies as the primary contract surfaces.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Plan Walking Step 4 and Session-Crash Resume surface.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 Spawn surface, the native `Skill`-tool prohibition, Step 4 spawn-authority sources (lines 68-80), and the Override Options table (lines 122-126) scoping `SPAWN OVERRIDE: NO PROCEED` to spawn-confirmation bypass rather than HALT resolution.
- `.claude/workflow/orchestrator/halt.md` — current HALT taxonomy (`MISSING_INPUT` as the only first-class HALT condition).
- `.claude/workflow/orchestrator/delegation.md` — Common Delegation Mistakes table covering "I forgot to delegate" rows.
- `.claude/workflow/orchestrator/parallel.md` — for the existing `PARALLEL_EXECUTION_MANDATE_VIOLATION` enforcement pattern that the new HALT must complement without subsuming.
- `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` — the vocabulary anchors the seed names as predating the Anthropic rename.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — the canonicalization layer (line 117: `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;`).
- `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` — the regression test that proves both names route into the same canonicalized invocation with identical delegation fields.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — the planner skill whose log emit produced the consumer-project walk where the silent downgrade fired.
- `.claude/workflow/skill-shape-contract.md` (referenced from `invoke-contract.md` Step 5 and `parallel.md`) — for the explicit-target-execution and parallel-execution-mandate carve-out reference; also names `Agent` as the current Claude Code tool surface and `Task` as the historical framework runbook name for the same delegation lane.
- `planning/claude.md` and `planning/codex.md` — both consultant files including independent positions, owned rebuttal addendums, and Round 2 rebuttal-of-rebuttal sub-sections.

## Inherited Agreements

None — this is the planning phase's first synthesis pass on the imported seed.

## Findings

The seed report's framing is precise and the framework-owned grounding holds up under inspection:

1. **The canonicalization layer is live and provably equivalent.** `normalize.ts:117` reads `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` — Agent and Task tool invocations route into the same `NormalizedInvocation.tool === 'Task'` shape. `test-normalize-agent-canonicalization.ts:99-103` asserts deep-equal across `taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, `skillPath` between the two normalized invocations. The PreToolUse skill-injection contract operates on the normalized invocation, so both surface names carry identical injection guarantees. The bug is not in the enforcement layer — it is in the prose contract surface that nowhere advertises this equivalence.

2. **The prose surfaces all use `Task` exclusively and never acknowledge the rename.** `orchestrator.md` Runtime Model (line 7) says "invokes a `Task` subagent that runs the target skill with `context: fork`"; line 9 says "`Task` is the canonical framework skill envelope." `invoke-contract.md` Step 6 (line 130) says "Invoke the skill through the `Task` tool using the handoff path." `mini-blueprint-plan.md` Plan Walking Step 4 (line 54) says "Spawn one Task per handoff through the normal invoke path." `framework-overview.md` and `llm-context.md` carry no `Agent`/`Task` equivalence statement at all. An orchestrator that reads any of these surfaces and looks at the live session's tool surface in Claude Code v2.1.63 sees only `Agent` exposed, and has no docs-grounded anchor to conclude the two names refer to the same canonical spawn surface.

3. **The HALT taxonomy has no first-class entry for spawn-lane unavailability.** `halt.md` defines `MISSING_INPUT` as the canonical HALT condition with a six-step response protocol. `mini-blueprint-plan.md` references `HALT: PLAN_PARSE_FAILED` for plan-block parse failures. There is no entry that lets the orchestrator surface "the canonical spawn surface is perceived unavailable in this session". The orchestrator has no halt code to reach for, so the default behavior — silent inline degradation — is the path of least resistance.

4. **The Mandatory Skill Delegation rule and the Common Delegation Mistakes table address the "I forgot to delegate" failure mode but not the "I thought I couldn't delegate" failure mode.** `orchestrator.md` lines 94-106 and `delegation.md` lines 1-46 enumerate the case where the orchestrator does specialist domain work directly when a domain owner exists. Neither addresses the case where the orchestrator believes the spawn lane is unavailable and concludes inline execution is the only remaining path. The contract has no fallback rule for that perception.

5. **The mini-blueprint Plan Walking has a precondition pattern but it is scoped to skill identity, not to spawn-surface availability.** Step 1 of Plan Walking (line 49) already says "Confirm the target skill through `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`." That is a precondition assertion against the skill registry. The same pattern can extend to a lane-availability assertion against the canonical spawn surface; the runbook already accepts the shape, just not the new precondition.

6. **The parallel-mandate enforcement provides a working blueprint for the new HALT.** `parallel.md` line 45 and the linked `skill-shape-contract.md#parallel-execution-mandate-carve-out` document `PARALLEL_EXECUTION_MANDATE_VIOLATION` as a PreToolUse block code with a documented `options.parallel_override` audit path. The new `SPAWN_LANE_UNAVAILABLE` HALT can borrow the structured-halt shape without subsuming the parallel-mandate enforcement: the parallel code fires at PreToolUse against a wrong-lane spawn; the new HALT fires before any spawn attempt against a perceived missing lane.

7. **`PROCEED` and `SPAWN OVERRIDE: NO PROCEED` semantics are explicit and the seed's authorization-conflation finding is grounded.** `invoke-contract.md` Step 4 (lines 68-80) defines `PROCEED`, `PROCEED B<n>`, and `SPAWN OVERRIDE: NO PROCEED` as the only authority sources. The Override Options table (lines 122-126) explicitly scopes `SPAWN OVERRIDE: NO PROCEED` to "Bypass the next spawn confirmation" — not to HALT resolution, not to lane substitution. None of those tokens authorizes a lane substitution. The orchestrator's narration in the seed conflated phase-plan approval with lane-substitution authority — but the contract surface never granted that conflation. The fix is to make the non-conflation explicit in prose; additionally, no existing override token should appear in the `SPAWN_LANE_UNAVAILABLE` recovery protocol because (a) if either `Agent` or `Task` is present the HALT does not fire and the normal authority path handles spawn, and (b) if neither is present, no token can make a missing lane available.

8. **The seed's recommended direction is internally coherent and the file surfaces do not overlap with other open issues.** The three remediation moves (adopt canonical-spawn-lane stable-phrase prose + acknowledge rename; add halt code + lane-availability assertion; codify no-silent-downgrade) are mutually dependent. Carving them into parallel leaves would reintroduce the internal-inconsistency failure mode that `P-draft-merge-audit-remediation` documents in the merge-skill surface. Treating this as one root-level framework seed with no series breakdown is the right structural call.

9. **The vocabulary surfaces are co-equal load-bearing, not "supporting".** Short-context orchestrators that read only `llm-context.md` plus the live session tool surface — without reading `orchestrator.md`, `invoke-contract.md`, or `mini-blueprint-plan.md` in full — would still re-derive the misperception even with every runbook prose surface fixed. The vocabulary surfaces are the orchestrator's grounding text in the short-context case, which is the most-likely real-world failure path. The implementation ordering must land vocabulary surfaces inside the same atomic edit pass as runbook prose, not afterward.

## Judge Synthesis

Both consultants independently converged on the same core diagnosis — the defect is framework-owned, the canonicalization layer is live and correct, and the prose surfaces never advertise the canonicalization. Both consultants reached the same operational answers on Forks 2, 3, and 4 in independent positions: `SPAWN_LANE_UNAVAILABLE` as the HALT code, structured lane-availability precondition at `invoke-contract.md` Step 6 plus `mini-blueprint-plan.md` Plan Walking Step 4 plus Session-Crash Resume, and no `SUBSTITUTE_LANE` token.

The Round 1 rebuttal exchange resolved Fork 1: Claude initially proposed pinning `Agent` as the prose canonical; Codex argued for the stable-phrase "canonical spawn lane" pattern; Claude conceded in Round 1 after observing that the stable-phrase framing matches Claude's own Risk #5 mitigation and that `skill-shape-contract.md` already treats `Agent` as the current Claude Code surface name and `Task` as the historical framework name for the same lane. Claude also conceded the regression-test scope extension (`test-parallel-execution-mandate.ts` joins `test-normalize-agent-canonicalization.ts`) and the co-equal-vocabulary reweighting in the same round.

The Round 2 rebuttal-of-rebuttal exchange — authorized by explicit operator request — refined two points. First, Codex correctly observed that Claude's independent Fork 4 wording let `SPAWN OVERRIDE: NO PROCEED` appear as a `SPAWN_LANE_UNAVAILABLE` recovery option; Claude independently converged on removing the token entirely after auditing `invoke-contract.md` Step 4 lines 68-80 and the Override Options table lines 122-126, which scope the token to spawn-confirmation bypass rather than HALT resolution. Second, Codex narrowed the `normalize.ts` header comment to three load-bearing facts (current Claude Code surface name, framework-internal normalization target, regression-test anchor) and relocated the rename-coordination procedure to the runbook prose; Claude accepted the narrowing.

No real decision fork remains. The merged direction is locked below.

## Decision

### Fork 1 — Internal canonical and prose canonical

**Internal canonical**: `Task` stays as the framework-internal handle inside `.claude/hooks/infrastructure/enforcement/normalize.ts`, `NormalizedInvocation.tool`, every rule file under `.claude/hooks/infrastructure/enforcement/rules/`, and the assertions at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts:87-103`. Both consultants agreed on this in independent positions.

**Prose canonical**: the stable-phrase pattern — "the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)". This is the durable concept name that survives any number of upstream renames. Every runbook prose surface and every vocabulary surface uses this pattern. No prose surface pins either Anthropic surface name as the anchor.

### Fork 2 — HALT code name

`SPAWN_LANE_UNAVAILABLE`. The word "unavailable" matches the orchestrator's actual mental state in the observed defect ("The framework Task tool isn't surfaced in this session"). `SPAWN_LANE_AMBIGUOUS` would carry the opposite framing (the orchestrator weighing two real lanes), which does not match the observed failure mode.

### Fork 3 — Lane-availability assertion shape

Structured assertion with a named operational check, inlined at three call sites with identical wording: `invoke-contract.md` Step 6 (Spawn), `mini-blueprint-plan.md` Plan Walking Step 4, and `mini-blueprint-plan.md` Session-Crash Resume step 4. The assertion text:

> Before spawning any phase, confirm the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose) is reachable through either accepted surface name in the active session's tool surface. The framework's PreToolUse normalize layer at `.claude/hooks/infrastructure/enforcement/normalize.ts` canonicalizes both names to the framework `Task` enforcement lane, so the presence of either name in the session's tool surface satisfies the precondition. If neither `Agent` nor `Task` is exposed in the active session, HALT with `SPAWN_LANE_UNAVAILABLE`. Inline execution is never a permissible fallback.

### Fork 4 — Recovery protocol for `SPAWN_LANE_UNAVAILABLE`

No `SUBSTITUTE_LANE` token introduced; no participation by any existing override token (including `SPAWN OVERRIDE: NO PROCEED`) in the `SPAWN_LANE_UNAVAILABLE` recovery protocol. The existing spawn-confirmation tokens retain their existing scope as defined in `invoke-contract.md` Step 4 (lines 68-80) and the Override Options table (lines 122-126); this issue does not extend, repurpose, or reference any of them inside the new HALT entry.

Recovery options listed in `halt.md`'s `SPAWN_LANE_UNAVAILABLE` entry are exactly three:

- (a) restore or identify the canonical spawn lane in the active session;
- (b) restart the walk in a session where either `Agent` or `Task` is exposed;
- (c) update the `normalize.ts` canonicalization map and the prose canonical (per the future-rename coordination procedure in `framework-overview.md`) if Anthropic has renamed the spawn tool again.

The rationale is dispositive: if either `Agent` or `Task` is present, the structured precondition does not fire and `SPAWN_LANE_UNAVAILABLE` never emits; if neither is present, no override token can make a missing lane available.

### Ordering

One atomic edit pass touching all of: eight prose surfaces (`orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, `llm-context.md`, `halt.md`'s new entry, the cross-reference back to `halt.md` from the three call sites), plus the `normalize.ts` narrow header comment, plus the `reference-index.md` audit. No staged ordering; partial landings leave a window where a short-context orchestrator reads stale vocabulary and re-derives the defect.

### `normalize.ts` header comment scope

In scope, with content trimmed to exactly three facts and nothing more:

1. Current Claude Code exposes the canonical spawn surface as `Agent`.
2. The framework normalizes it to internal `Task` at PreToolUse.
3. The canonicalization is locked by `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`.

The broader rename-coordination procedure (the canonicalization map, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the test fixture form a coordinated triple that must update together on any future Anthropic rename) lives in `framework-overview.md`'s description of the canonicalization layer as the framework's owned anchor, not in the `normalize.ts` header comment.

### `reference-index.md` audit phrasing

Content changes trigger an audit; the audit updates only rows where purpose text, related-doc links, additions, removals, or renames would otherwise make the lookup map stale. No automatic row churn; the index is not a changelog.

### Regression scope

Before sign-off: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`, and `bun .claude/hooks/tests/test-parallel-execution-mandate.ts`. The parallel-mandate test runs even though `parallel.md` prose is untouched, because the canonicalization layer is the test's actual subject and prose around the canonicalization layer's contract is changing.

## Detailed Checklist

### Workstream A — Prose contract surface (runbooks)

- [ ] `orchestrator.md` Runtime Model section (lines 6-24): rewrite using the canonical-spawn-lane stable-phrase pattern; preserve the runtime-flow diagram and the `context: fork` semantics; reference the PreToolUse normalize layer at `.claude/hooks/infrastructure/enforcement/normalize.ts`. (`.claude/workflow/orchestrator.md`)
- [ ] `orchestrator.md` Mandatory Skill Delegation section (lines 94-106): add the no-silent-downgrade rule naming `SPAWN_LANE_UNAVAILABLE` as the only permissible response when the orchestrator perceives the canonical spawn lane unavailable. Inline execution is never an acceptable fallback for runbook-prescribed spawn work. (`.claude/workflow/orchestrator.md`)
- [ ] `invoke-contract.md` Step 6 (lines 128-152): add the lane-availability precondition before the spawn instruction using the assertion text in `## Decision` § Fork 3. Update prose to use the canonical-spawn-lane stable-phrase pattern. Acknowledge that the PreToolUse skill-injection contract is bound to the canonicalized invocation at the hook layer rather than to the surface tool name. Reject inline execution as a fallback. Cross-reference `halt.md` `SPAWN_LANE_UNAVAILABLE`. (`.claude/workflow/orchestrator/invoke-contract.md`)
- [ ] `invoke-contract.md` "Do not invoke a registered framework skill through the native `Skill` tool" prohibition (line 150): preserve as-is. This guard is a different lane error and out of scope. (`.claude/workflow/orchestrator/invoke-contract.md`)
- [ ] `mini-blueprint-plan.md` Plan Walking Step 4 (line 54): add the same lane-availability precondition before "Spawn one Task per handoff." Update prose to the canonical-spawn-lane stable-phrase pattern. Cross-reference `halt.md` `SPAWN_LANE_UNAVAILABLE`. (`.claude/workflow/orchestrator/mini-blueprint-plan.md`)
- [ ] `mini-blueprint-plan.md` Session-Crash Resume step 4 (lines 122-130): add the lane-availability assertion so re-entering a parked walk also halts on lane-unavailable before resuming. (`.claude/workflow/orchestrator/mini-blueprint-plan.md`)
- [ ] `delegation.md` Common Delegation Mistakes table (lines 36-42): add the new row — "Orchestrator believes delegation is impossible because `Task` is not visible → Use the canonical spawn lane exposed as `Agent`/`Task`; if neither is available, halt with `SPAWN_LANE_UNAVAILABLE`." (`.claude/workflow/orchestrator/delegation.md`)

### Workstream A.5 — Task-mention audit and stable-phrase sweep (secondary surfaces)

The audit applies a per-mention classification rule and rewrites only the spawn-surface category. Every edit lands in the same atomic edit pass as Workstream A.

**Classification rule applied to every `\bTask\b` occurrence under `.claude/docs/` and `.claude/workflow/`:**

1. **Spawn tool/lane reference in prose** (e.g., "invoke through the Task tool", "spawn one Task per handoff", "Task prompt") → rewrite to the canonical-spawn-lane stable-phrase pattern from `## Decision` § Fork 1.
2. **Spawned-worker INSTANCE reference** (e.g., "after Task completion", "after Task returns") → keep the noun usage where it refers to a running worker, but ensure the surrounding paragraph carries the canonical-lane context at least once (via the stable-phrase pattern in a nearby sentence).
3. **Dual-named existing reference** (e.g., `Task`/`Agent` pairs already present in `skill-shape-contract.md` lines 46, 51, 94) → keep with optional cross-reference to the normalize-layer anchor at `.claude/hooks/infrastructure/enforcement/normalize.ts`.
4. **Non-spawn concept reference** (COAT acronym, `Mid-Task` / `Quick Task` / `Batch Task` lifecycle-mode headers, template placeholders, generic English usage, code comments) → keep unchanged.
5. **Framework-internal enforcement-lane literal** (rule-file source code, regression-test source code, `NormalizedInvocation.tool === 'Task'` discriminant) → out of prose-sweep scope entirely; do not touch.

**Specific files in scope for this workstream:**

- [ ] `.claude/workflow/orchestrator/input-resolution.md` — rewrite line 10 ("Before spawning any skill via Task tool") to the stable-phrase pattern; preserve line 185's "after Task completion" as a worker-instance reference and add the canonical-lane context in a nearby sentence if absent.
- [ ] `.claude/workflow/orchestrator/interaction-checkpoints.md` — rewrite the spawn-tool reference at line 345 ("After Task returns with first item") to use stable-phrase prose; preserve `Mid-Task Questions`, `Quick Task`, `Batch Task Checkpoints` section headers and table entries (lifecycle-mode concepts, not spawn-tool references).
- [ ] `.claude/workflow/orchestrator/parallel.md` — rewrite spawn-tool references at lines 25, 179, 286, 464, 473, 481, 514, 587 to stable-phrase prose; preserve `PARALLEL_EXECUTION_MANDATE_VIOLATION` references, the parallel-cohort enforcement contract, and the multi-Task-spawn cohort mechanism itself (terminology change only).
- [ ] `.claude/workflow/orchestrator/resume-round-trip-example.md` — rewrite line 38 ("the normal Task invoke lane") to stable-phrase prose.
- [ ] `.claude/workflow/orchestrator/compact-boundary-resume.md` — rewrite line 31 spawn-surface references to stable-phrase prose; `Task dispatch gate` as a named gate retains its name but the surrounding prose acknowledges canonicalization.
- [ ] `.claude/workflow/orchestrator/handoff-schema.md` — rewrite lines 73 and 97 (`Task prompt` references for the library-injection payload) to stable-phrase prose; the `library-injection.ts` rule-file reference at line 97 keeps its existing path anchor.
- [ ] `.claude/workflow/patterns.md` — rewrite lines 115 and 131 (`Task prompt:` heading in two pattern examples) to stable-phrase prose.
- [ ] `.claude/docs/batched-delivery.md` — rewrite line 20 (`Orchestrator → Task(agent)` flow-diagram label) to reflect the canonical-spawn-lane stable-phrase pattern (e.g., `Orchestrator → Spawn(Agent/Task)` or equivalent diagram-friendly shorthand consistent with the stable-phrase pattern).
- [ ] `.claude/workflow/skill-shape-contract.md` — rewrite line 54 ("`Agent` is the current Claude Code tool name. `Task` is the historical framework runbook name for the same delegation lane; deeper naming alignment is a follow-up issue if needed.") to point at the canonical-spawn-lane stable-phrase pattern and the normalize-layer anchor; drop the "if needed" deferral since this issue IS that follow-up.
- [ ] Confirm during the implementation pass that out-of-scope mentions (COAT acronym in `craftsmanship.md`, lifecycle-mode headers in `interaction-checkpoints.md`, template placeholders, code comments, rule-file enforcement-lane literals) are preserved unchanged.

### Workstream B — HALT taxonomy

- [ ] `halt.md` add `SPAWN_LANE_UNAVAILABLE` to the taxonomy with: HALT signal format, when-to-emit criterion (neither `Agent` nor `Task` exposed in the active session's tool surface), when-not-to-emit criterion (seeing `Agent` instead of `Task` is not lane unavailability because PreToolUse normalizes the two names), exact halt envelope, state tracking under `halted_task`, recovery options (a), (b), (c) per `## Decision` § Fork 4 with no override-token participation, and the explicit disclaimer distinguishing it from `PARALLEL_EXECUTION_MANDATE_VIOLATION`. (`.claude/workflow/orchestrator/halt.md`)
- [ ] `halt.md` cross-reference `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, and `mini-blueprint-plan.md` Session-Crash Resume step 4 as the call sites where the precondition must run. (`.claude/workflow/orchestrator/halt.md`)

### Workstream C — Vocabulary surfaces

- [ ] `framework-overview.md` add the canonical-spawn-lane stable-phrase pattern to the orchestrator/runtime explanation in `Branch 2 — The Execution Hierarchy` and the `Full Picture — Everything Together` diagram. Name the normalize layer as the framework-owned anchor. Locate the future-rename coordination procedure here (the canonicalization map, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the test fixture form a coordinated triple that must update together on any future Anthropic rename). (`.claude/docs/framework-overview.md`)
- [ ] `llm-context.md` add the canonical-spawn-lane stable-phrase pattern to the Key Rules or How Things Are Created section so short-context orchestrators have a docs-grounded anchor without reading the full runbook stack. (`.claude/docs/llm-context.md`)

### Workstream D — Enforcement layer alignment

- [ ] `normalize.ts` header comment: state exactly the three load-bearing facts and nothing more — (1) current Claude Code exposes the canonical spawn surface as `Agent`, (2) the framework normalizes it to internal `Task` at PreToolUse, (3) the canonicalization is locked by `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`. No rename-coordination procedure embedded inside the comment. (`.claude/hooks/infrastructure/enforcement/normalize.ts`)
- [ ] `test-normalize-agent-canonicalization.ts` unchanged. The internal canonical stays `Task`, so the existing assertions at lines 87-103 remain correct. (`.claude/hooks/tests/test-normalize-agent-canonicalization.ts`)

### Workstream E — Cross-cutting verification

- [ ] `reference-index.md` audited for rows whose purpose text, related-doc links, additions, removals, or renames would otherwise make the lookup map stale after the spawn-lane prose repair. Updates applied only where the audit finds staleness. No automatic row churn. (`.claude/docs/reference-index.md`)
- [ ] No new schema field, gate type, runtime mode, or state-machine state was introduced anywhere (verifies `## Constraints And Exclusions`).
- [ ] No retroactive consumer-project cleanup work attached to this issue (verifies the seed's out-of-scope clause).
- [ ] No `SPAWN OVERRIDE: SUBSTITUTE_LANE` token added anywhere; no override-token participation in the `SPAWN_LANE_UNAVAILABLE` recovery protocol (verifies the constraint that lane substitution requires restarting through the canonical lane).
- [ ] `PARALLEL_EXECUTION_MANDATE_VIOLATION` code path and `parallel.md` are untouched (verifies the parallel-mandate is not subsumed).
- [ ] `skill-invocation-non-canonical` guard at PreToolUse priority slot `19` is untouched (verifies the native `Skill`-tool refusal lane stays disjoint).
- [ ] Implementation pass executes as one atomic edit landing all eight prose surfaces, the `normalize.ts` header comment, and the `reference-index.md` audit in one pass. No staged ordering.

### Regression checklist (carried forward to implementation)

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes overall.
- [ ] `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` passes against the unchanged internal canonical.
- [ ] `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` passes; this runs even though `parallel.md` prose is untouched, because the canonicalization layer is the test's actual subject.
- [ ] An orchestrator reading the updated `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, and `llm-context.md` cannot re-derive the four observable defects the seed enumerates: silent lane downgrade, surface-name misidentification, PreToolUse-injection-contract-attached-to-surface-name, operator-authorization conflation.

## Acceptance Criteria

1. `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, and `llm-context.md` all carry the canonical-spawn-lane stable-phrase pattern: "the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)." No surface pins either Anthropic surface name as the anchor.
2. `halt.md` defines `SPAWN_LANE_UNAVAILABLE` with a structured halt envelope, when-to-emit and when-not-to-emit criteria, the three recovery options (a/b/c per `## Decision` § Fork 4), and no override-token participation. The entry is cross-referenced from `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, and `mini-blueprint-plan.md` Session-Crash Resume step 4.
3. `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 and Session-Crash Resume step 4 all require the structured lane-availability precondition before spawn; all name `SPAWN_LANE_UNAVAILABLE` as the HALT path; all reject inline execution as a fallback.
4. `orchestrator.md` Mandatory Skill Delegation explicitly states the no-silent-downgrade rule and references `SPAWN_LANE_UNAVAILABLE`. `delegation.md` Common Delegation Mistakes carries the matching row.
5. `enforcement/normalize.ts` is unchanged in behavior; `Task` remains the internal canonical. A narrow header comment states the three load-bearing facts only (current Claude Code surface name, framework-internal normalization target, regression-test anchor). The broader rename-coordination procedure lives in `framework-overview.md`, not in the header comment.
6. `framework-overview.md` hosts the future-rename coordination procedure: the canonicalization map at `normalize.ts:117`, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the test fixture at `test-normalize-agent-canonicalization.ts` form a coordinated triple that must update together on any future Anthropic rename.
7. `reference-index.md` rows whose purpose text, related-doc links, additions, removals, or renames would otherwise make the lookup map stale are updated in the same edit pass. Rows that the audit finds non-stale are unchanged.
8. `bun run hooks:typecheck`, `bun run hooks:verify`, `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`, and `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` all pass after the implementation pass.
9. No `SPAWN OVERRIDE: SUBSTITUTE_LANE` token appears anywhere; no override-token participation in the `SPAWN_LANE_UNAVAILABLE` recovery protocol; the existing `SPAWN OVERRIDE: NO PROCEED` token retains its existing scope as defined in `invoke-contract.md` Step 4 and the Override Options table without extension or reference inside the new HALT entry.
10. The secondary spawn-lane surfaces enumerated in `## Scope` (nine additional files: `input-resolution.md`, `interaction-checkpoints.md`, `parallel.md`, `resume-round-trip-example.md`, `compact-boundary-resume.md`, `handoff-schema.md`, `patterns.md`, `batched-delivery.md`, `skill-shape-contract.md`) have all spawn-tool `Task` mentions rewritten to the canonical-spawn-lane stable-phrase pattern per Workstream A.5's classification rule. Out-of-scope mentions (COAT acronym, lifecycle-mode headers, template placeholders, code comments, rule-file enforcement-lane literals) are preserved unchanged.
11. A post-implementation `\bTask\b` grep across `.claude/docs/` and `.claude/workflow/` returns only mentions that match the classification rule's keep categories (spawned-worker instance with nearby canonical-lane context, dual-named pair, non-spawn concept, or framework-internal enforcement-lane literal). No standalone spawn-tool `Task` reference remains in prose without canonical-spawn-lane context.

## Done Means

The planning phase is done when the operator approves this synthesis brief. After approval the issue root advances from `P-synth-spawn-lane-mandate/` to `I-draft-spawn-lane-mandate/` and the implementation phase begins.

The implementation phase is done when every checklist item in workstreams A through E is checked, the regression checklist passes, and the acceptance criteria above all hold.

## Framework Anchors

### Skills

- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — the planner skill whose log emit triggered the consumer-project walk where the silent downgrade fired; verified Step 5 emits a log with `## Phase Plan` for the orchestrator to parse, and that the planner does not write handoff JSON itself.

### Documentation

- `.claude/docs/reference-index.md` — top-level grounding for which framework surfaces own the spawn-lane mandate, the halt taxonomy, the vocabulary anchors, and the canonicalization regression test.
- `.claude/docs/framework-overview.md` — vocabulary anchor; verified it predates the Anthropic `Task` → `Agent` rename and carries no name-equivalence statement.
- `.claude/docs/llm-context.md` — compact agent-facing context anchor; verified it carries no name-equivalence statement.

### Workflow

- `.claude/workflow/orchestrator.md` — Runtime Model and Mandatory Skill Delegation sections; verified prose says `Task` exclusively and never acknowledges the rename.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Plan Walking Step 4 and Session-Crash Resume; verified Step 4 has no lane-availability precondition and Session-Crash Resume re-enters the walk without re-asserting lane availability.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 Spawn (no lane-availability precondition; prose attaches the PreToolUse skill-injection contract to "this Task call" without acknowledging the canonicalized-invocation binding); Step 4 (lines 68-80, defines `PROCEED`/`PROCEED B<n>`/`SPAWN OVERRIDE: NO PROCEED` as the only authority sources); Override Options table (lines 122-126, scopes `SPAWN OVERRIDE: NO PROCEED` to spawn-confirmation bypass rather than HALT resolution).
- `.claude/workflow/orchestrator/halt.md` — current HALT taxonomy; verified `MISSING_INPUT` is the only first-class HALT condition.
- `.claude/workflow/orchestrator/delegation.md` — Common Delegation Mistakes table; verified it enumerates "I forgot to delegate" rows but not "I thought I couldn't delegate" rows.
- `.claude/workflow/orchestrator/parallel.md` — for the existing `PARALLEL_EXECUTION_MANDATE_VIOLATION` pattern; verified the new HALT must complement without subsuming this code.
- `.claude/workflow/skill-shape-contract.md` (referenced from `invoke-contract.md` and `parallel.md`) — for the parallel-execution-mandate carve-out and explicit-target-execution rules; also names `Agent` as the current Claude Code tool surface and `Task` as the historical framework runbook name for the same delegation lane.

### Principles

- None consulted. The defect is in workflow contract surfaces and runtime model, not in category-level standards.

### Root Artifacts

- `issues/P-draft-spawn-lane-mandate.md` — the imported portable seed report.
- `issues/P-draft-merge-audit-remediation.md` — consulted to confirm scope disjunction; the merge-audit contradiction is a separate seed with no remediation overlap.
- `issues/P-draft-render-ready-producer.md` — consulted as a recent same-shape seed example; structurally aligned, no content overlap.

### Hook Surfaces

- `.claude/hooks/infrastructure/enforcement/normalize.ts` — verified `normalize.ts:117` reads `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;`. The `NormalizedInvocation` returned for `Agent` tool calls carries `tool: 'Task'`; the rest of the enforcement engine processes both invocations against the same canonical shape.
- `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` — verified the test asserts deep-equal of `taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, `skillPath` between Agent-normalized and Task-normalized invocations against a fixture handoff at `/.spec/orchestrator/handoffs/normalize-agent-canonicalization.json` (cleaned up after the test runs).
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` — included in the regression scope because the parallel-mandate refusal is delivered against the canonicalized invocation, not against either surface name; the test asserts the canonicalization path holds for the parallel-mandate enforcement and runs even though `parallel.md` prose is untouched in this issue.

## Doc/Code Tensions

- `orchestrator.md` Runtime Model (line 7) says "the orchestrator decides what should happen, writes a handoff JSON, then invokes a `Task` subagent that runs the target skill with `context: fork`." `normalize.ts:117` canonicalizes `Agent` → `Task` and Anthropic's Claude Code v2.1.63 renamed the live tool to `Agent`. The documented contract uses a name the live tool surface no longer exposes; no doc tells the orchestrator that the two names route into the same canonicalized invocation. This is the primary tension the issue resolves.
- `invoke-contract.md` Step 6 (line 130) says "Invoke the skill through the `Task` tool using the handoff path. This Task call is the canonical injectable worker envelope." `test-normalize-agent-canonicalization.ts:99-103` proves the `Agent` invocation matches `Task` on every normalized delegation field, but no doc references this test or the canonicalization claim. Live enforcement implements an equivalence the prose surface never advertises.
- `mini-blueprint-plan.md` Plan Walking Step 4 (line 54) says "Spawn one Task per handoff through the normal invoke path." Step 1 (line 49) already says "Confirm the target skill through `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`." There is a precondition pattern in the runbook already, but it is scoped to skill identity, not to spawn-surface availability. The pattern is half-built — the new precondition extends it to lane availability.
- `halt.md` enumerates `MISSING_INPUT` as the canonical HALT condition and defines a response protocol. The mini-blueprint runbook references `HALT: PLAN_PARSE_FAILED` and the standard halt envelope, but no halt code exists for spawn-lane unavailability. The documented HALT taxonomy does not cover the lane-availability failure mode the live orchestrator hit in the seed's screenshot.
- `delegation.md` Common Delegation Mistakes enumerates manual-execution failure modes ("Orchestrator performs Astro code changes directly → Spawn `dev-build-astro` via `targeted/apply-change`") but does not enumerate the lane-unavailable misperception that caused the screenshot defect. The table covers the "I forgot to delegate" failure mode and not the "I thought I couldn't delegate" failure mode.
- `framework-overview.md` and `llm-context.md` both predate Anthropic's v2.1.63 Task→Agent rename and neither acknowledges it. Vocabulary surfaces explicitly named as orchestrator-grounding anchors in the `tamdoma-seed-issue` Per-Skill Anchor Map both lag the live Anthropic tool surface.
- `invoke-contract.md` Step 4 (lines 68-80) and the Override Options table (lines 122-126) scope `SPAWN OVERRIDE: NO PROCEED` to "Bypass the next spawn confirmation" — explicitly not HALT resolution. The seed's original framing left room to interpret this token as a `SPAWN_LANE_UNAVAILABLE` recovery option; the existing contract does not support that reading. The synthesis closes this ambiguity by excluding all override tokens from the `SPAWN_LANE_UNAVAILABLE` recovery protocol.
- `skill-shape-contract.md:54` explicitly defers "deeper naming alignment" to a follow-up issue. This issue IS the deferred follow-up, so the line's "if needed" deferral is stale on arrival. The synthesis closes the deferral by directing the implementation pass to update this line to the canonical-spawn-lane stable-phrase pattern.
- Eight additional doc/workflow surfaces (`input-resolution.md`, `interaction-checkpoints.md`, `parallel.md`, `resume-round-trip-example.md`, `compact-boundary-resume.md`, `handoff-schema.md`, `patterns.md`, `batched-delivery.md`) carry spawn-tool `Task` mentions in prose without canonical-lane context. The seed report enumerated the primary surfaces but did not catch the broader tree; the synthesis's post-Round-2 `\bTask\b` audit surfaces these as secondary spawn-lane surfaces in Workstream A.5.

## Addendum Log

- 2026-05-25: Imported seed report `issues/P-draft-spawn-lane-mandate.md` and translated into canonical planning brief. Live grounding pass confirmed: `normalize.ts:117` canonicalizes `Agent` → `Task`; `test-normalize-agent-canonicalization.ts` proves delegation-field equivalence; `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `framework-overview.md`, `llm-context.md` all use `Task` exclusively in prose and never acknowledge the rename. Planning phase opened at `P-draft-spawn-lane-mandate/`. Claude independent position drafted same day.
- 2026-05-25: Codex independent planning position written in `planning/codex.md` from `plan.md` and host-codebase context without reading `planning/claude.md`. Position takes explicit recommendations across all four forks: keep `Task` as internal canonical (Fork 1); `SPAWN_LANE_UNAVAILABLE` as halt code name (Fork 2); structured precondition at `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, and Session-Crash Resume (Fork 3); no `SUBSTITUTE_LANE` token (Fork 4). Diverges from Claude's position on Fork 1 prose-canonical shape by recommending a stable phrase ("canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose), normalized at PreToolUse to the framework `Task` enforcement lane") instead of pinning `Agent` as prose canonical. Extends regression-test scope to `test-parallel-execution-mandate.ts`. Reweights `framework-overview.md`/`llm-context.md` as load-bearing for short-context orchestrators. Offers a docs-only simpler alternative that skips the `normalize.ts` header comment.
- 2026-05-25: Claude rebuttal addendum written in `planning/claude.md` against Codex's independent position without reading Codex's rebuttal addendum (placeholder at write time). Claude moves toward Codex on Fork 1 (adopts Codex's stable-phrase prose canonical and withdraws "pin `Agent`"), adopts Codex's `test-parallel-execution-mandate.ts` regression addition, reweights vocabulary surfaces from "lowest-blast-radius last" to co-equal with runbook prose, and collapses the staged 7-step ordering into one atomic edit pass. Holds the line that `normalize.ts` header comment remains in scope against Codex's docs-only simpler alternative. Forks 2, 3, 4 confirmed unchanged from Claude's independent position. Next durable step: Codex rebuttal addendum against Claude's independent position, then planning synthesis. Issue root remains `P-draft-spawn-lane-mandate` until both consultant files carry substantive rebuttal addendums.
- 2026-05-25: Codex rebuttal addendum written in `planning/codex.md` against Claude's independent planning position, without reading Claude's rebuttal addendum. Codex disagrees with Claude's "pin `Agent`" prose-canonical recommendation in favor of the stable-phrase "canonical spawn lane" anchor, objects to Claude's Fork 4 recovery wording letting `SPAWN OVERRIDE: NO PROCEED` participate, and offers narrower `reference-index.md` audit scope. Codex's pre-emptive `### Rebuttal Of Claude's Rebuttal` sub-section was then written after operator request for a deeper-debate round; that sub-section accepts Claude's Round 1 Fork 1 stable-phrase convergence, `test-parallel-execution-mandate.ts` addition, vocabulary co-equality, atomic ordering, and `normalize.ts` header-comment-in-scope, while narrowing the comment scope and reiterating the `SPAWN OVERRIDE: NO PROCEED` objection. Issue root advanced to `P-synth-spawn-lane-mandate/` once both consultant files carried substantive rebuttal addendums.
- 2026-05-25: Claude rebuttal-of-rebuttal sub-section written in `planning/claude.md` after explicit operator request, against Codex's full rebuttal addendum including its pre-emptive Round 2 sub-section. Net effect on the merged direction: Fork 4 disposition refined — `SPAWN OVERRIDE: NO PROCEED` removed from the `SPAWN_LANE_UNAVAILABLE` recovery protocol entirely (both consultants converged independently after verifying `invoke-contract.md` Step 4 and the Override Options table scope the token to spawn-confirmation bypass, not HALT resolution). `normalize.ts` header comment scope narrowed to three load-bearing facts; rename-coordination procedure moves into `framework-overview.md`/`orchestrator.md` runbook prose. `reference-index.md` audit phrasing refined to "content changes trigger an audit, not automatic row churn." All four forks and both Round 2 refinements settled with no remaining gap.
- 2026-05-25: Planning synthesis pass written. `plan.md` rewritten as one coherent decision brief that lands all four forks (Fork 1: `Task` internal, canonical-spawn-lane stable-phrase prose; Fork 2: `SPAWN_LANE_UNAVAILABLE`; Fork 3: structured precondition at three call sites; Fork 4: no override-token participation in recovery) and both Round 2 refinements (narrow `normalize.ts` header comment; `reference-index.md` audit-not-churn). New `## Judge Synthesis` and `## Decision` sections added; older `## Decision Framing` open-fork list replaced. No real decision fork remains; the brief awaits operator approval to advance the issue root from `P-synth-spawn-lane-mandate/` to `I-draft-spawn-lane-mandate/`. Next durable step: implementation phase.
- 2026-05-25: Post-synthesis scope addition on operator question "can we remove mention of Task anywhere?" Operator confirmed docs sweep needs to be broader than the primary surfaces. Grep across `.claude/docs/` and `.claude/workflow/` for `\bTask\b` surfaced nine additional doc/workflow files with spawn-tool prose mentions that the synthesis brief did not include: `input-resolution.md`, `interaction-checkpoints.md`, `parallel.md`, `resume-round-trip-example.md`, `compact-boundary-resume.md`, `handoff-schema.md`, `patterns.md`, `batched-delivery.md`, and `skill-shape-contract.md` (whose line 54 explicitly deferred "deeper naming alignment" to this follow-up). Added Workstream A.5 (Task-mention audit and stable-phrase sweep) with a five-category classification rule that distinguishes spawn-tool references (rewrite), worker-instance references (keep with nearby context), dual-named pairs (keep), non-spawn concepts (keep — COAT acronym, `Mid-Task`/`Quick Task`/`Batch Task` lifecycle modes, template placeholders, code comments), and rule-file enforcement-lane literals (out-of-scope entirely). Full `Task` removal from prose is not viable because (a) the internal `NormalizedInvocation.tool` discriminant is the literal string `'Task'` and the prose has to anchor on it, (b) multiple non-spawn-surface uses of "Task" exist in the framework with distinct meanings, and (c) the historical Anthropic surface name is the rationale for the canonicalization and erasing it from prose erases the reason the fix exists. Acceptance Criteria extended with criteria 10 and 11 covering the audit completeness and the post-implementation grep verification. Issue root stays at `P-synth-spawn-lane-mandate/` pending operator approval.
