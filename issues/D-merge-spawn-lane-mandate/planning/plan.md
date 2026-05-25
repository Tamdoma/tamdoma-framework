# Spawn-Lane Mandate — Planning Plan

## User Intent Snapshot

- **Requested change**: Make the framework's spawn-lane mandate load-bearing, name-stable across the Anthropic `Task` → `Agent` rename in Claude Code v2.1.63, and HALT-gated when the canonical spawn surface is perceived unavailable, so an orchestrator can never silently substitute inline execution for a runbook-prescribed `Task`/`Agent` spawn.
- **Outcome sought**: Any future orchestrator reading the framework's runbook prose (`orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`) and vocabulary surfaces (`framework-overview.md`, `llm-context.md`) cannot re-derive the misperception that produced the observed silent-downgrade defect: (a) `Agent` and `Task` are not two distinct lanes, (b) the PreToolUse skill-injection contract is bound to the canonicalized invocation at the hook layer rather than to the surface tool name, (c) `PROCEED` does not authorize a lane substitution, and (d) the only response to perceived spawn-lane unavailability is HALT with a structured code.
- **Why this matters now**: The defect already fired in at least one consumer-project `admin-design-mini-blueprint` walk where the orchestrator narrated its own decision to bypass the prescribed Task-subagent lane and execute the planner's per-phase YAML inline. The framework's `enforcement/normalize.ts` already canonicalizes `Agent` → `Task` at PreToolUse and the regression test `test-normalize-agent-canonicalization.ts` proves both names normalize to identical delegation fields — so the canonicalization fact is live in the codebase, but the orchestrator-facing prose layer never advertises that equivalence and never closes the silent-downgrade door. Anthropic's v2.1.63 rename made the drift observable; every future consumer-project walk will re-derive the same misperception until the prose contract surface is fixed.
- **Constraints and exclusions**: No new orchestrator runtime mode, schema field, gate type, or state-machine state. No retroactive sweep of the consumer-project walk that surfaced the bug. No `SPAWN OVERRIDE: SUBSTITUTE_LANE` one-shot that authorizes silent inline degradation. No change to `PARALLEL_EXECUTION_MANDATE_VIOLATION` or the parallel cohort spawn lane. No change to the `skill-invocation-non-canonical` guard at PreToolUse priority slot `19`. No coupling to the open `P-draft-merge-audit-remediation` work.
- **Decision trigger**: Synthesis approval gates the move from `P-synth` → `I-draft`. Independent positions from both consultants plus owned rebuttal addendums are required before synthesis. The choice of internal canonical (`Task` or `Agent`) inside `enforcement/normalize.ts` is a real decision fork that should be resolved during planning synthesis — the bug is fixed either way as long as the internal canonical and the prose canonical match, but the framework's broader name stability across docs, hooks, and the Anthropic surface deserves an explicit pick.

## Scope

In scope (per the seed's `## Scope Of The Framework Problem`):

- `.claude/workflow/orchestrator.md` — Runtime Model, Mandatory Skill Delegation, Modes. Add HALT-gated lane-availability invariant and acknowledge `Agent` ↔ `Task` canonicalization in prose.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 Spawn plus the "Do not invoke a registered framework skill through the native `Skill` tool" prohibition. Add a pre-spawn lane-availability assertion and HALT path; acknowledge the canonical spawn surface accepts both `Task` and `Agent`.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Plan Walking Step 4 (`Spawn one Task per handoff through the normal invoke path`). Add the same lane-availability assertion and HALT path; tighten Session-Crash Resume to re-run the assertion when re-entering a parked walk.
- `.claude/workflow/orchestrator/halt.md` — Extend HALT taxonomy with `SPAWN_LANE_UNAVAILABLE` (or equivalent) including response protocol: surface the perceived gap, list canonical lane requirement, require explicit operator override before any substitution.
- `.claude/workflow/orchestrator/delegation.md` — Common Delegation Mistakes table. Add the new row capturing the "I thought I couldn't delegate" failure mode that complements the existing "I forgot to delegate" rows.
- `.claude/docs/framework-overview.md` — Orchestrator/runtime explanation. Acknowledge the Anthropic `Task` → `Agent` rename, state the canonicalization, pin one prose canonical going forward.
- `.claude/docs/llm-context.md` — Compact agent-facing context. Add the same name-equivalence statement so an orchestrator that reads this surface before acting does not re-derive the misperception.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — Decide whether to keep `Task` as internal canonical or flip to `Agent`. If flipping, update `test-normalize-agent-canonicalization.ts` accordingly. Either direction is acceptable; the bug requires consistency between the normalize layer and the prose canonical, not a specific direction.

## Non-Goals

- No changes to Anthropic's Claude Code tool surface itself (the framework does not own it).
- No retroactive cleanup of the consumer-project mini-blueprint walk that exposed the bug.
- No changes to the `skill-invocation-non-canonical` guard at PreToolUse priority slot `19`; native `Skill`-tool refusal is a different lane error from the silent-downgrade error this seed addresses.
- No changes to the PreToolUse skill-injection internals (which libraries get injected, how `updatedInput.prompt` is constructed) — the bug is about whether the lane is taken at all.
- No changes to the `parallelizable: true` cohort spawn lane or its `PARALLEL_EXECUTION_MANDATE_VIOLATION` block code — the new `SPAWN_LANE_UNAVAILABLE` is the single-Task complement and must not subsume the parallel-mandate enforcement.

## Deliverables

1. Updated prose in every spawn-lane-prescribing runbook (`orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`) carrying the explicit no-silent-downgrade rule, the lane-availability precondition, and the HALT-on-unavailable path.
2. Extended `halt.md` HALT taxonomy entry for `SPAWN_LANE_UNAVAILABLE` (final name resolved in synthesis) plus its response protocol; cross-referenced from `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4.
3. New row in `delegation.md` Common Delegation Mistakes table for the lane-unavailable misperception case.
4. Updated prose canonical in `framework-overview.md` and `llm-context.md` acknowledging the Anthropic `Task` → `Agent` rename and the framework's PreToolUse normalize-layer equivalence.
5. Internal canonical resolved in `normalize.ts`. Header comment documenting the canonicalization direction and its relation to the Anthropic rename. Test fixture `test-normalize-agent-canonicalization.ts` aligned to the resolved canonical (whether `Task` or `Agent`).
6. `reference-index.md` updated for every renamed or content-changed framework file under the implementation pass (per `tamdoma-implement-issue`'s same-edit-pass rule).

## Inputs Reviewed

- `issues/P-draft-spawn-lane-mandate.md` — the imported portable seed report.
- `.claude/docs/reference-index.md` — top-level grounding for which framework surfaces own the spawn-lane mandate, the halt taxonomy, the vocabulary anchors, and the canonicalization regression test.
- `.claude/workflow/orchestrator.md` — Runtime Model and Mandatory Skill Delegation sections that the seed identifies as the primary contract surfaces.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Plan Walking Step 4 and Session-Crash Resume surface.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 Spawn surface and the native `Skill`-tool prohibition.
- `.claude/workflow/orchestrator/halt.md` — current HALT taxonomy (`MISSING_INPUT` as the only first-class HALT condition).
- `.claude/workflow/orchestrator/delegation.md` — Common Delegation Mistakes table covering "I forgot to delegate" rows.
- `.claude/workflow/orchestrator/parallel.md` — for the existing `PARALLEL_EXECUTION_MANDATE_VIOLATION` enforcement pattern that the new HALT must complement without subsuming.
- `.claude/docs/framework-overview.md` and `.claude/docs/llm-context.md` — the vocabulary anchors the seed names as predating the Anthropic rename.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — the canonicalization layer (line 117: `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;`).
- `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` — the regression test that proves both names route into the same canonicalized invocation with identical delegation fields.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — the planner skill whose log emit produced the consumer-project walk where the silent downgrade fired.
- `.claude/workflow/skill-shape-contract.md` (referenced from `invoke-contract.md` Step 5 and `parallel.md`) — for the explicit-target-execution and parallel-execution-mandate carve-out reference.

## Inherited Agreements

None — this is the planning phase's first pass on the imported seed.

## Findings

The seed report's framing is precise and the framework-owned grounding holds up under inspection:

1. **The canonicalization layer is live and provably equivalent.** `normalize.ts:117` reads `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` — Agent and Task tool invocations route into the same `NormalizedInvocation.tool === 'Task'` shape. `test-normalize-agent-canonicalization.ts:99-103` asserts deep-equal across `taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, `skillPath` between the two normalized invocations. The PreToolUse skill-injection contract operates on the normalized invocation, so both surface names carry identical injection guarantees. The bug is not in the enforcement layer — it is in the prose contract surface that nowhere advertises this equivalence.

2. **The prose surfaces all use `Task` exclusively and never acknowledge the rename.** `orchestrator.md` Runtime Model (line 7): "invokes a `Task` subagent that runs the target skill with `context: fork`." Line 9: "`Task` is the canonical framework skill envelope." `invoke-contract.md` Step 6 (line 130): "Invoke the skill through the `Task` tool using the handoff path." `mini-blueprint-plan.md` Plan Walking Step 4 (line 54): "Spawn one Task per handoff through the normal invoke path." `framework-overview.md` and `llm-context.md` carry no `Agent`/`Task` equivalence statement at all. An orchestrator that reads any of these surfaces and looks at the live session's tool surface in Claude Code v2.1.63 sees only `Agent` exposed, and has no docs-grounded anchor to conclude the two names refer to the same canonical spawn surface.

3. **The HALT taxonomy has no first-class entry for spawn-lane unavailability.** `halt.md` defines `MISSING_INPUT` as the canonical HALT condition with a six-step response protocol. `mini-blueprint-plan.md` references `HALT: PLAN_PARSE_FAILED` for plan-block parse failures. There is no entry that lets the orchestrator surface "the canonical spawn surface is perceived unavailable in this session". The orchestrator has no halt code to reach for, so the default behavior — silent inline degradation — is the path of least resistance.

4. **The Mandatory Skill Delegation rule and the Common Delegation Mistakes table address the "I forgot to delegate" failure mode but not the "I thought I couldn't delegate" failure mode.** `orchestrator.md` lines 94-106 and `delegation.md` lines 1-46 enumerate the case where the orchestrator does specialist domain work directly when a domain owner exists. Neither addresses the case where the orchestrator believes the spawn lane is unavailable and concludes inline execution is the only remaining path. The contract has no fallback rule for that perception.

5. **The mini-blueprint Plan Walking has a precondition pattern but it is scoped to skill identity, not to spawn-surface availability.** Step 1 of Plan Walking (line 49) already says "Confirm the target skill through `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`." That is a precondition assertion against the skill registry. The same pattern can extend to a lane-availability assertion against the canonical spawn surface; the runbook already accepts the shape, just not the new precondition.

6. **The parallel-mandate enforcement provides a working blueprint for the new HALT.** `parallel.md` lines 45 and the linked `skill-shape-contract.md#parallel-execution-mandate-carve-out` document `PARALLEL_EXECUTION_MANDATE_VIOLATION` as a PreToolUse block code with a documented `options.parallel_override` audit path. The new `SPAWN_LANE_UNAVAILABLE` HALT can borrow that shape: structured halt envelope, no operator-implicit-substitution path, explicit operator override required for any deviation. The framework already proves this lane-enforcement pattern works at PreToolUse priority slot ordering — the new halt is the single-Task complement.

7. **`PROCEED` semantics are explicit and the seed's authorization-conflation finding is grounded.** `invoke-contract.md` Step 4 (lines 68-80) defines `PROCEED`, `PROCEED B<n>`, and `SPAWN OVERRIDE: NO PROCEED` as the only authority sources. None of those tokens authorizes a lane substitution. `mini-blueprint-plan.md` Plan Approval (lines 33-44) reiterates this: "The planner log itself is not authority." The orchestrator's narration in the seed conflated phase-plan approval with lane-substitution authority — but the contract surface never granted that conflation. The fix is to make the non-conflation explicit in prose.

8. **The seed's recommended direction is internally coherent and the file surfaces do not overlap with other open issues.** The three remediation moves (pin canonical name + acknowledge rename; add halt code + lane-availability assertion; codify no-silent-downgrade) are mutually dependent. Carving them into parallel leaves would reintroduce the internal-inconsistency failure mode that `P-draft-merge-audit-remediation` documents in the merge-skill surface. Treating this as one root-level framework seed with no series breakdown is the right structural call.

## Decision Framing

Four decision forks are visible from the seed plus the live grounding pass:

1. **Internal canonical direction in `normalize.ts`**: keep `Task` as the internal handle (current state; minimal diff), or flip to `Agent` (matches Anthropic's live tool surface; matches the prose canonical the seed recommends; requires updating the test fixture and any internal references). The bug is fixed either way as long as the internal canonical and the prose canonical match.

2. **HALT code name**: `SPAWN_LANE_UNAVAILABLE` (seed's working name), `SPAWN_LANE_AMBIGUOUS`, or another variant. Affects how the code surfaces in `halt.md`, in cross-referenced runbooks, and in any future enforcement-layer code that might emit it. The seed offers `SPAWN_LANE_UNAVAILABLE` as the default and notes the choice is not load-bearing for the bug remedy.

3. **Lane-availability assertion shape**: a prose-only precondition the orchestrator self-enforces by reading the runbook, or a structured assertion that names a concrete operational check (e.g., "confirm the canonical spawn tool — exposed by Anthropic as either `Task` or `Agent` — is present in the active session's tool surface before walking any phase"). The seed implies the latter through "confirm the canonical spawn surface … is exposed in the active session" but the operational check definition is not pinned.

4. **Operator-override token semantics for `SPAWN_LANE_UNAVAILABLE`**: explicit constraint that no `SPAWN OVERRIDE: SUBSTITUTE_LANE`-shaped token exists (consistent with `## Constraints And Exclusions`), so the operator's only recovery path is to restart the walk through the new lane. The seed locks this constraint, but the exact phrasing of the response-protocol section in `halt.md` needs to land coherently.

These four forks should be resolved during planning synthesis. Independent positions from both consultants should record an explicit recommendation for each.

## Detailed Checklist

### Workstream A — Prose contract surface (runbooks)

- [ ] `orchestrator.md` Runtime Model section: rewrite to acknowledge the canonical spawn tool by both names (`Task` and `Agent`), name one as the prose canonical going forward, and reference the PreToolUse normalize-layer equivalence. Preserve the runtime-flow diagram and the `context: fork` semantics.
- [ ] `orchestrator.md` Mandatory Skill Delegation section: add an explicit no-silent-downgrade rule that names `SPAWN_LANE_UNAVAILABLE` as the only permissible response when the orchestrator perceives the spawn lane unavailable. Inline execution is never an acceptable fallback for runbook-prescribed spawn work.
- [ ] `invoke-contract.md` Step 6 (Spawn): add the lane-availability precondition before the Task invocation. Update prose to name the canonical spawn surface by both names and cross-reference the normalize layer. Reject inline execution as a fallback for lane unavailability. Cross-reference `halt.md` `SPAWN_LANE_UNAVAILABLE`.
- [ ] `invoke-contract.md` "Do not invoke a registered framework skill through the native `Skill` tool" prohibition (line 150): preserve as-is; this guard is a different lane error and out of scope.
- [ ] `mini-blueprint-plan.md` Plan Walking Step 4: add the same lane-availability precondition before "Spawn one Task per handoff." Update prose to name the canonical spawn surface by both names. Cross-reference `halt.md` `SPAWN_LANE_UNAVAILABLE`.
- [ ] `mini-blueprint-plan.md` Session-Crash Resume: add the lane-availability assertion to step 4 of resume so re-entering a parked walk also halts on lane-unavailable before resuming.
- [ ] `delegation.md` Common Delegation Mistakes table: add the new row capturing the "I thought I couldn't delegate" failure mode. Wording mirrors the existing rows.

### Workstream B — HALT taxonomy

- [ ] `halt.md` add `SPAWN_LANE_UNAVAILABLE` (final name resolved in synthesis) to the taxonomy with: HALT signal format, orchestrator response protocol (surface the perceived gap, list canonical lane requirement, require explicit operator override before any substitution; no `SUBSTITUTE_LANE` shortcut), state tracking under `halted_task`, edge cases.
- [ ] `halt.md` add validation criteria: when the orchestrator should return `SPAWN_LANE_UNAVAILABLE`, when it should not (e.g., when the perceived unavailability is actually the `Agent` ↔ `Task` rename and a prose-grounded check resolves the perception without halting).
- [ ] `halt.md` cross-reference `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 as the canonical call sites.

### Workstream C — Vocabulary surfaces

- [ ] `framework-overview.md` add the `Agent` ↔ `Task` name-equivalence statement to the orchestrator/runtime explanation. Pin the prose canonical. Acknowledge the Anthropic Claude Code v2.1.63 rename.
- [ ] `llm-context.md` add the same name-equivalence statement to the compact agent-facing context so orchestrators that read this surface before acting do not re-derive the misperception.

### Workstream D — Enforcement layer alignment

- [ ] `normalize.ts` header comment: document the canonicalization direction and its relation to the Anthropic Claude Code v2.1.63 rename. If the canonical direction flips from `Task` to `Agent`, update the function body and every internal reference accordingly.
- [ ] `test-normalize-agent-canonicalization.ts` align assertions to the resolved canonical. If `Task` remains the internal canonical, no change required beyond a header-comment clarification. If the canonical flips to `Agent`, the assertion at line 87 (`Task remains canonical Task`) and line 92 (`Agent canonicalizes to Task`) flip accordingly, and the `taskInvocation.tool === 'Task'` expectation becomes `agentInvocation.tool === 'Agent'`.

### Workstream E — Cross-cutting verification

- [ ] `reference-index.md` updated for any renamed or content-changed framework file in the implementation pass (per `tamdoma-implement-issue`'s same-edit-pass rule for renames, additions, removals).
- [ ] No new schema field, gate type, runtime mode, or state-machine state was introduced anywhere (verifies `## Constraints And Exclusions`).
- [ ] No retroactive consumer-project cleanup work attached to this issue (verifies the seed's out-of-scope clause).
- [ ] No `SPAWN OVERRIDE: SUBSTITUTE_LANE` token was added anywhere (verifies the constraint that lane substitution requires restarting through the new lane).
- [ ] `PARALLEL_EXECUTION_MANDATE_VIOLATION` code path and `parallel.md` are untouched (verifies the parallel-mandate is not subsumed).
- [ ] `skill-invocation-non-canonical` guard at PreToolUse priority slot `19` is untouched (verifies the native `Skill`-tool refusal lane stays disjoint).

### Regression checklist (carried forward to implementation)

- [ ] `bun .claude/hooks/scripts/test-normalize-agent-canonicalization.ts` (or its `framework:verify`-equivalent entry) passes against the resolved canonical.
- [ ] `framework:verify` overall remains green.
- [ ] An orchestrator reading the updated `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, and `llm-context.md` cannot re-derive the four observable defects the seed enumerates: silent lane downgrade, surface-name misidentification, PreToolUse-injection-contract-attached-to-surface-name, operator-authorization conflation.

## Acceptance Criteria

(Carried verbatim from the seed report's `## Acceptance Criteria`, plus one regression-test condition.)

1. `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, and `llm-context.md` all carry the `Agent`-canonical prose (or the explicitly chosen prose canonical from synthesis) plus an explicit acknowledgment that the Anthropic Claude Code v2.1.63 rename is normalized at the framework's PreToolUse layer, with the framework accepting both `Task` and `Agent` as the same canonical spawn surface.
2. `halt.md` defines `SPAWN_LANE_UNAVAILABLE` (or the resolved variant name) with a structured halt envelope and a response protocol; the protocol is referenced from `invoke-contract.md` and `mini-blueprint-plan.md` wherever a spawn-lane invocation is prescribed.
3. `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 both require a lane-availability precondition before spawn; both name `SPAWN_LANE_UNAVAILABLE` as the HALT path; both reject inline execution as a fallback.
4. `orchestrator.md` Mandatory Skill Delegation explicitly states the no-silent-downgrade rule and references `SPAWN_LANE_UNAVAILABLE`. `delegation.md` Common Delegation Mistakes carries the matching row.
5. `enforcement/normalize.ts` and `test-normalize-agent-canonicalization.ts` are consistent with the chosen prose canonical (whether `Task` or `Agent` is the internal handle), and a header comment in `normalize.ts` documents the canonicalization direction and its relation to the Anthropic rename.
6. `bun run hooks:verify` (or the standard regression entry point) passes after the implementation pass, including `test-normalize-agent-canonicalization.ts`.

## Done Means

The planning phase is done when both consultants have written substantive independent positions plus substantive owned rebuttal addendums against this brief, all four decision forks have been weighed, and a synthesis pass has rewritten this `plan.md` into one coherent decision brief with the four forks resolved (or escalated to the operator if any fork cannot be resolved on evidence alone). After synthesis-approval the issue root advances to `I-draft-spawn-lane-mandate/` and the implementation phase begins.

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
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 Spawn; verified prose attaches the PreToolUse skill-injection contract to "this Task call" without acknowledging that the contract is bound to the canonicalized invocation at the hook layer.
- `.claude/workflow/orchestrator/halt.md` — current HALT taxonomy; verified `MISSING_INPUT` is the only first-class HALT condition.
- `.claude/workflow/orchestrator/delegation.md` — Common Delegation Mistakes table; verified it enumerates "I forgot to delegate" rows but not "I thought I couldn't delegate" rows.
- `.claude/workflow/orchestrator/parallel.md` — for the existing `PARALLEL_EXECUTION_MANDATE_VIOLATION` pattern; verified the new HALT must complement without subsuming this code.
- `.claude/workflow/skill-shape-contract.md` (referenced from `invoke-contract.md` and `parallel.md`) — for the parallel-execution-mandate carve-out and explicit-target-execution rules; relevant as a precedent for lane-enforcement-with-override.

### Principles

- None consulted. The defect is in workflow contract surfaces and runtime model, not in category-level standards.

### Root Artifacts

- `issues/P-draft-spawn-lane-mandate.md` — the imported portable seed report.
- `issues/P-draft-merge-audit-remediation.md` — consulted to confirm scope disjunction; the merge-audit contradiction is a separate seed with no remediation overlap.
- `issues/P-draft-render-ready-producer.md` — consulted as a recent same-shape seed example; structurally aligned, no content overlap.

### Hook Surfaces

- `.claude/hooks/infrastructure/enforcement/normalize.ts` — verified `normalize.ts:117` reads `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;`. The `NormalizedInvocation` returned for `Agent` tool calls carries `tool: 'Task'`; the rest of the enforcement engine processes both invocations against the same canonical shape.
- `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` — verified the test asserts deep-equal of `taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, `skillPath` between Agent-normalized and Task-normalized invocations against a fixture handoff at `/.spec/orchestrator/handoffs/normalize-agent-canonicalization.json` (cleaned up after the test runs).

## Doc/Code Tensions

- `orchestrator.md` Runtime Model (line 7) says "the orchestrator decides what should happen, writes a handoff JSON, then invokes a `Task` subagent that runs the target skill with `context: fork`." `normalize.ts:117` canonicalizes `Agent` → `Task` and Anthropic's Claude Code v2.1.63 renamed the live tool to `Agent`. The documented contract uses a name the live tool surface no longer exposes; no doc tells the orchestrator that the two names route into the same canonicalized invocation. This is the primary tension the issue resolves.
- `invoke-contract.md` Step 6 (line 130) says "Invoke the skill through the `Task` tool using the handoff path. This Task call is the canonical injectable worker envelope." `test-normalize-agent-canonicalization.ts:99-103` proves the `Agent` invocation matches `Task` on every normalized delegation field, but no doc references this test or the canonicalization claim. Live enforcement implements an equivalence the prose surface never advertises.
- `mini-blueprint-plan.md` Plan Walking Step 4 (line 54) says "Spawn one Task per handoff through the normal invoke path." Step 1 (line 49) already says "Confirm the target skill through `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill-name>`." There is a precondition pattern in the runbook already, but it is scoped to skill identity, not to spawn-surface availability. The pattern is half-built — the new precondition extends it to lane availability.
- `halt.md` enumerates `MISSING_INPUT` as the canonical HALT condition and defines a response protocol. The mini-blueprint runbook references `HALT: PLAN_PARSE_FAILED` and the standard halt envelope, but no halt code exists for spawn-lane unavailability. The documented HALT taxonomy does not cover the lane-availability failure mode the live orchestrator hit in the seed's screenshot.
- `delegation.md` Common Delegation Mistakes enumerates manual-execution failure modes ("Orchestrator performs Astro code changes directly → Spawn `dev-build-astro` via `targeted/apply-change`") but does not enumerate the lane-unavailable misperception that caused the screenshot defect. The table covers the "I forgot to delegate" failure mode and not the "I thought I couldn't delegate" failure mode.
- `framework-overview.md` and `llm-context.md` both predate Anthropic's v2.1.63 Task→Agent rename and neither acknowledges it. Vocabulary surfaces explicitly named as orchestrator-grounding anchors in the `tamdoma-seed-issue` Per-Skill Anchor Map both lag the live Anthropic tool surface.

## Addendum Log

- 2026-05-25: Imported seed report `issues/P-draft-spawn-lane-mandate.md` and translated into canonical planning brief. Live grounding pass confirmed: `normalize.ts:117` canonicalizes `Agent` → `Task`; `test-normalize-agent-canonicalization.ts` proves delegation-field equivalence; `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `framework-overview.md`, `llm-context.md` all use `Task` exclusively in prose and never acknowledge the rename. Planning phase opened at `P-draft-spawn-lane-mandate/`. Claude independent position drafted same day.
