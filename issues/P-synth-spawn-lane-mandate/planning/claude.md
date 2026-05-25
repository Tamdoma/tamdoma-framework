# Position

The seed report's framing is sound and the live grounding pass confirms every claim it makes about the framework-owned surfaces. The defect is genuinely framework-owned and the fix lives in prose contract surfaces, the HALT taxonomy, and a header-comment alignment on the existing canonicalization layer — exactly as the seed's `## Scope Of The Framework Problem` enumerates. I land on a positive recommendation to proceed with all three remediation moves the seed proposes, treated as one coherent change rather than as parallel leaves. The four decision forks the planning brief surfaces all have evidence-grounded preferred answers, and the implementation can be ordered to land each fork's resolution in a single edit pass.

The core diagnosis is unambiguous: the framework's PreToolUse enforcement layer already canonicalizes `Agent` and `Task` into one invocation through `.claude/hooks/infrastructure/enforcement/normalize.ts:117` and the regression test at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts:99-103` proves both names route into a `NormalizedInvocation` with identical `taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, and `skillPath` fields. That is the canonicalization fact. The prose surfaces never advertise it. Every orchestrator running on Anthropic's Claude Code v2.1.63 sees only `Agent` in the live session's tool surface, reads `Task` exclusively in every runbook (`orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`), and has no anchor to conclude the two names refer to the same canonical spawn surface. The misperception in the seed's screenshot is fully derivable from framework-owned text. Until the prose contract surface advertises the canonicalization, every consumer-project walk through any spawn-lane-prescribing runbook is at risk of re-deriving the same silent-downgrade defect.

The fix has three load-bearing pieces that must land together: (a) acknowledge the rename and pin a prose canonical in `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, and `llm-context.md`; (b) add `SPAWN_LANE_UNAVAILABLE` to the HALT taxonomy at `.claude/workflow/orchestrator/halt.md` with a response protocol that explicitly forbids inline-execution fallback; (c) add a lane-availability precondition to `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 that names the new HALT as the only response when the precondition fails. Carving these into parallel leaves would reintroduce the internal-inconsistency failure mode that `P-draft-merge-audit-remediation` documents in the merge-skill surface (`issues/P-draft-merge-audit-remediation.md`), so the seed's call to treat this as one root-level framework seed with no series breakdown is the right structural call.

# Recommended Direction

## Decision Fork 1 — Internal canonical direction in `normalize.ts`

**Recommendation: Keep `Task` as the internal canonical handle; pin `Agent` as the prose canonical going forward.**

The internal canonical is invisible to the orchestrator's reasoning model — it lives at `.claude/hooks/infrastructure/enforcement/normalize.ts:117` (`const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;`) and feeds the `NormalizedInvocation.tool` field that every downstream rule in `.claude/hooks/infrastructure/enforcement/` reads. The orchestrator's perception model anchors on prose and on the live session's tool surface, not on hook-layer internals. Decoupling these two canonicals is the lowest-blast-radius fix:

- The prose canonical should be `Agent` because that is what Anthropic's Claude Code v2.1.63+ exposes in every live session. Every orchestrator that reads `orchestrator.md` Runtime Model (`.claude/workflow/orchestrator.md`) and then looks at the session's tools will see the same name. Stability across the live tool surface is the property the prose canonical must carry.
- The internal canonical should remain `Task` because `NormalizedInvocation.tool === 'Task'` is the current invariant every consumer in the enforcement engine relies on. Flipping it to `Agent` ripples through every rule file in `.claude/hooks/infrastructure/enforcement/rules/` and the test fixture `.claude/hooks/tests/test-normalize-agent-canonicalization.ts:87-103` (which currently asserts `taskInvocation.tool === 'Task'` and `agentInvocation.tool === 'Task'`). That is real churn for zero extra defect-prevention value.
- The asymmetry is made safe by an explicit header comment in `normalize.ts` documenting the direction: "`Task` is the framework's internal canonical handle for the spawn surface Anthropic exposes as `Agent` (renamed from `Task` in Claude Code v2.1.63). The PreToolUse normalize layer maps both names to `Task` for internal enforcement; orchestrator-facing prose uses `Agent`."

The opposite direction (flip internal to `Agent`) is coherent, and I would not reject it in synthesis if the operator prefers strict name alignment between hook layer and prose. But it has a larger blast radius and the framework's current invariant is well-tested at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` with the existing direction.

## Decision Fork 2 — HALT code final name

**Recommendation: `SPAWN_LANE_UNAVAILABLE`** (the seed's default).

The word "unavailable" matches the orchestrator's actual mental state in the observed defect — the seed's quoted self-narration reads "The framework Task tool isn't surfaced in this session". The orchestrator perceived zero canonical lanes, not a choice between two. `SPAWN_LANE_AMBIGUOUS` would carry the opposite framing (the orchestrator weighing two real lanes), which does not match the observed failure mode. `SPAWN_LANE_UNAVAILABLE` is the precise mental state to halt on, and the response protocol can resolve the perception by checking the canonicalization fact: if either `Task` or `Agent` is exposed, the canonical spawn surface is available; if neither is, the HALT fires.

## Decision Fork 3 — Lane-availability assertion shape

**Recommendation: structured assertion with a named operational check.**

A prose-only precondition leaves the door open for the same misperception under a different name. The orchestrator in the seed read prose, looked at the live tool surface, and made the wrong call because the prose said `Task` and the live surface said `Agent`. A structured assertion explicitly resolves that perception against the canonicalization fact:

> Before spawning any phase, confirm the canonical spawn surface — exposed by Anthropic's Claude Code as either `Task` (pre-v2.1.63) or `Agent` (v2.1.63+) — is present in the active session's tool surface. The framework's PreToolUse normalize layer at `.claude/hooks/infrastructure/enforcement/normalize.ts` canonicalizes both names to one invocation, so the presence of either name in the session's tool surface satisfies the precondition. If neither `Task` nor `Agent` is exposed in the active session, HALT with `SPAWN_LANE_UNAVAILABLE`. Inline execution is never a permissible fallback.

This is what the orchestrator should actually do at the spawn boundary. It is short, deterministic, and references the canonicalization fact at the hook layer where it lives. The same assertion text can be inlined into both `invoke-contract.md` Step 6 (Spawn) and `mini-blueprint-plan.md` Plan Walking Step 4 verbatim, since the operational check is identical at both call sites.

## Decision Fork 4 — Operator-override token semantics

**Recommendation: no override token. The operator's only recovery path is to restart the walk through the new canonical lane.**

The whole defect class is "silent inline degradation." Adding any token that authorizes lane substitution mid-walk — `SPAWN OVERRIDE: SUBSTITUTE_LANE` or similar — reopens the door, because the operator's authorization channel becomes "I trust the orchestrator's perception of the spawn lane" rather than "I trust the canonicalization fact." The seed's `## Constraints And Exclusions` already locks this constraint; the planning recommendation should preserve it explicitly.

The HALT response protocol in `halt.md` should read: "On `SPAWN_LANE_UNAVAILABLE`, the orchestrator surfaces the perceived gap (which tool surface names it saw, which it expected per the canonicalization layer), names the canonical lane requirement, and waits for the operator. The operator's recovery options are: (a) restart the walk in a session where the canonical spawn surface is exposed; (b) update the framework's `normalize.ts` canonicalization map and the prose canonical if Anthropic has renamed the tool again; (c) issue `SPAWN OVERRIDE: NO PROCEED` only for cases where the operator has independently verified the canonical lane is present and the orchestrator's perception is wrong (this is the existing override token; no new token is added)."

This preserves the framework's existing authority model from `.claude/workflow/orchestrator/invoke-contract.md` Step 4 (lines 68-80) without adding a new authorization axis.

## Cross-cutting prose canonicalization

The same prose canonical (`Agent`, with the "previously `Task` in Anthropic's pre-v2.1.63 versions; the framework's PreToolUse normalize layer accepts both names" disclaimer) should land in every orchestrator-facing surface in one pass:

- `.claude/workflow/orchestrator.md` — Runtime Model section, line 7 ("invokes a `Task` subagent"); line 9 ("`Task` is the canonical framework skill envelope"). Both rewritten to `Agent`-canonical with the canonicalization-layer reference.
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 (line 130), "Invoke the skill through the `Task` tool using the handoff path" rewritten with `Agent` canonical and explicit acknowledgment that the PreToolUse skill-injection contract is bound to the canonicalized invocation at the hook layer, not to the surface tool name.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Plan Walking Step 4 (line 54), "Spawn one Task per handoff" rewritten with `Agent` canonical.
- `.claude/workflow/orchestrator/delegation.md` — new row in Common Delegation Mistakes table (lines 36-42): "Orchestrator believes the spawn lane is unavailable and inline-executes anyway → HALT with `SPAWN_LANE_UNAVAILABLE` and wait for operator authority."
- `.claude/docs/framework-overview.md` — the orchestrator/runtime explanation in the `Branch 2 — The Execution Hierarchy` section and the `## Full Picture — Everything Together` diagram. Both prose mentions of "Task" should reference `Agent` with the disclaimer.
- `.claude/docs/llm-context.md` — add a "Spawn surface" entry to the Key Rules or How Things Are Created section: "The canonical spawn surface is the tool Anthropic exposes as `Agent` (v2.1.63+, renamed from `Task`). The framework's PreToolUse normalize layer at `.claude/hooks/infrastructure/enforcement/normalize.ts` accepts both names. Inline execution is never a permissible substitute for a runbook-prescribed spawn."

## Ordering

The edit pass should be ordered to keep the canonical-name change atomic across all prose:

1. Land `normalize.ts` header comment first (no functional change; just documents the direction).
2. Land `halt.md` `SPAWN_LANE_UNAVAILABLE` entry second (introduces the code that the next edits will reference).
3. Land `invoke-contract.md` Step 6 + `mini-blueprint-plan.md` Plan Walking Step 4 + Session-Crash Resume in one pass, all referencing the new HALT code and using `Agent` canonical prose.
4. Land `orchestrator.md` Runtime Model + Mandatory Skill Delegation in the same pass, referencing the new HALT code and using `Agent` canonical prose.
5. Land `delegation.md` Common Delegation Mistakes row in the same pass.
6. Land `framework-overview.md` + `llm-context.md` vocabulary updates last (these are the lowest-blast-radius surfaces and benefit from being updated after the runbook prose stabilizes).
7. Update `.claude/docs/reference-index.md` in the same edit pass for any renamed or content-changed framework file per `tamdoma-implement-issue`'s rule.

# Risks

1. **Cross-doc internal-consistency drift.** Eight prose surfaces plus one hook-layer header comment must reach internal consistency in one pass, or the bug reappears in a different shape (e.g., one runbook says `Agent`, another still says `Task`, and the orchestrator concludes from the inconsistency that the canonical lane is whichever the runbook it happens to be reading prescribes). Mitigation: the implementation plan should require a single edit pass that touches every surface; `check-issue` should grep for residual `Task` mentions in the orchestrator-facing prose and validate every mention either matches the canonical-prose pattern (`Agent` with the disclaimer) or is intentionally preserved (e.g., the `skill-invocation-non-canonical` guard's references to the native `Skill` tool, which are out of scope).

2. **Header-comment drift in `normalize.ts`.** If a future Anthropic rename happens and the framework updates `normalize.ts:117` but not the header comment or the prose canonical, the canonical names drift again under a new variant. Mitigation: the header comment should explicitly state that the comment, the function body, and the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md` are a coordinated triple that must update together. Include a one-line "update protocol" inside the comment: "If Anthropic renames the spawn tool again, update the canonicalization map below, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the test fixture `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` in one PR."

3. **Two precondition call sites are easy to miss in audits.** `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 are the two call sites where the new lane-availability assertion must land. If a future runbook adds a third call site (e.g., a parallel-cohort spawn lane variant, or a new mini-blueprint resume path), the precondition can drift out of coverage. Mitigation: the response-protocol section in `halt.md` should explicitly list "where the precondition must run" and the two current call sites; any future runbook that adds a spawn boundary inherits the obligation by reference, not by copy-paste.

4. **HALT overuse on any tool-surface perception flutter.** A new HALT code in `halt.md` without a clear validation criterion gets emitted on every minor tool-surface variation the orchestrator perceives. Mitigation: the validation criterion section in `halt.md` should be explicit: "Emit `SPAWN_LANE_UNAVAILABLE` only when neither `Task` nor `Agent` is exposed in the active session's tool surface. Do not emit when only one of the two names is exposed — the canonicalization at the hook layer guarantees identical injection semantics."

5. **Anthropic-rename-watching debt.** The fix encodes Anthropic's current tool name (`Agent`) and the pre-v2.1.63 name (`Task`) into framework prose. If Anthropic renames the tool a third time, every prose surface needs another update pass. Mitigation: write the prose canonical as "the canonical spawn surface (the tool the framework's PreToolUse normalize layer accepts; current name `Agent`)" instead of just "the `Agent` tool." The framework's canonical anchor is the normalize layer, not the upstream tool name. This way a future rename only requires updating the normalize layer and one disclaimer sentence.

6. **`PARALLEL_EXECUTION_MANDATE_VIOLATION` confusion.** The new `SPAWN_LANE_UNAVAILABLE` code is a sibling of the existing parallel-mandate enforcement at `.claude/workflow/orchestrator/parallel.md:45`. Reviewers and orchestrators may confuse the two. Mitigation: `halt.md`'s `SPAWN_LANE_UNAVAILABLE` entry should explicitly disclaim: "Distinct from `PARALLEL_EXECUTION_MANDATE_VIOLATION`. That code fires at PreToolUse when a parallelizable-declared skill is spawned through the wrong batch/internal-parallel lane. `SPAWN_LANE_UNAVAILABLE` fires before any spawn attempt, when the orchestrator perceives the canonical single-Task spawn surface is missing from the active session."

7. **Test-fixture canonical-direction drift.** If the operator picks the opposite canonical-direction option in Fork 1 (flip internal to `Agent`), the test fixture at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts:87-103` needs to update every assertion. The current assertions at line 87 (`'Task remains canonical Task'`) and line 92 (`'Agent canonicalizes to Task'`) become semantically wrong under the flipped direction. Mitigation: the implementation regression checklist already pairs the canonical decision with the fixture update; this risk is fully addressable in implementation, but the planning synthesis should pick the direction explicitly so the implementation pass knows which path to take.

# Simpler Alternative

The simplest possible defensible fix would be to leave the HALT taxonomy unchanged, leave the canonicalization layer unchanged, and add only the prose canonical sweep plus the no-silent-downgrade rule in `orchestrator.md` Mandatory Skill Delegation. That is genuinely simpler — six files touched instead of eight, no new halt code, no precondition assertion — but it leaves the structural failure mode unaddressed. The orchestrator in the seed's screenshot did not know the canonicalization layer existed; even after a prose canonical sweep, an orchestrator reading the same runbook in a different rename future would still find no anchor for "what do I do when I perceive the canonical lane is missing?" The HALT code + precondition assertion is the load-bearing part of the fix; the prose canonical sweep is the supporting context.

A different simpler framing: "Just rewrite `orchestrator.md` Runtime Model to say `Agent`, and trust that any orchestrator reading it on a Claude Code v2.1.63+ system will see consistency between prose and live session." This is the cheapest fix and addresses the surface-name-misidentification defect (Defect 2 in the seed's `## Observed Symptom`). But it does not address Defects 1 (silent lane downgrade), 3 (PreToolUse-injection-contract-attached-to-surface-name), or 4 (operator-authorization conflation), all of which require explicit prose contract additions. The simpler path leaves three of the four observable defects unfixed.

I do not recommend either simpler path. The seed's three remediation moves are mutually dependent and the full fix is correctly scoped at one root-level framework seed.

# Checklist

(Mirrors the planning brief's `## Detailed Checklist`. Reproduced here as Claude's owned execution-ready view; implementation pass will reorder per the ordering recommendation in `# Recommended Direction`.)

### Workstream A — Prose contract surface (runbooks)

- [ ] `orchestrator.md` Runtime Model section (lines 6-24): rewrite to acknowledge the canonical spawn tool by both names, name `Agent` as prose canonical, and reference the PreToolUse normalize-layer equivalence at `.claude/hooks/infrastructure/enforcement/normalize.ts`. Preserve the runtime-flow diagram and the `context: fork` semantics. (`.claude/workflow/orchestrator.md`)
- [ ] `orchestrator.md` Mandatory Skill Delegation section (lines 94-106): add the no-silent-downgrade rule naming `SPAWN_LANE_UNAVAILABLE` as the only permissible response when the orchestrator perceives the spawn lane unavailable. (`.claude/workflow/orchestrator.md`)
- [ ] `invoke-contract.md` Step 6 (lines 128-152): add the lane-availability precondition before the Task invocation. Update prose to name the canonical spawn surface by both names. Reject inline execution as a fallback. Cross-reference `halt.md` `SPAWN_LANE_UNAVAILABLE`. (`.claude/workflow/orchestrator/invoke-contract.md`)
- [ ] `invoke-contract.md` "Do not invoke a registered framework skill through the native `Skill` tool" prohibition (line 150): preserve as-is. This guard is a different lane error and out of scope. (`.claude/workflow/orchestrator/invoke-contract.md`)
- [ ] `mini-blueprint-plan.md` Plan Walking Step 4 (line 54): add the same lane-availability precondition before "Spawn one Task per handoff." Update prose to name the canonical spawn surface by both names. Cross-reference `halt.md` `SPAWN_LANE_UNAVAILABLE`. (`.claude/workflow/orchestrator/mini-blueprint-plan.md`)
- [ ] `mini-blueprint-plan.md` Session-Crash Resume (lines 122-130): add the lane-availability assertion to step 4 of resume so re-entering a parked walk also halts on lane-unavailable before resuming. (`.claude/workflow/orchestrator/mini-blueprint-plan.md`)
- [ ] `delegation.md` Common Delegation Mistakes table (lines 36-42): add the new row capturing the "I thought I couldn't delegate" failure mode. (`.claude/workflow/orchestrator/delegation.md`)

### Workstream B — HALT taxonomy

- [ ] `halt.md` add `SPAWN_LANE_UNAVAILABLE` to the taxonomy with: HALT signal format, orchestrator response protocol (surface the perceived gap, list canonical lane requirement, require explicit operator override before any substitution; no `SUBSTITUTE_LANE` shortcut), state tracking under `halted_task`, edge cases, and the explicit disclaimer distinguishing it from `PARALLEL_EXECUTION_MANDATE_VIOLATION`. (`.claude/workflow/orchestrator/halt.md`)
- [ ] `halt.md` validation criteria section: emit only when neither `Task` nor `Agent` is exposed in the active session's tool surface; do not emit on tool-surface perception flutter. (`.claude/workflow/orchestrator/halt.md`)
- [ ] `halt.md` cross-reference `invoke-contract.md` Step 6 and `mini-blueprint-plan.md` Plan Walking Step 4 as the canonical call sites; cross-reference `mini-blueprint-plan.md` Session-Crash Resume as the additional emit site. (`.claude/workflow/orchestrator/halt.md`)

### Workstream C — Vocabulary surfaces

- [ ] `framework-overview.md` add the `Agent` ↔ `Task` name-equivalence statement to the orchestrator/runtime explanation in `Branch 2 — The Execution Hierarchy` and the `Full Picture — Everything Together` diagram. Pin `Agent` as prose canonical. Acknowledge the Anthropic Claude Code v2.1.63 rename. (`.claude/docs/framework-overview.md`)
- [ ] `llm-context.md` add the same name-equivalence statement to the Key Rules or How Things Are Created section. (`.claude/docs/llm-context.md`)

### Workstream D — Enforcement layer alignment

- [ ] `normalize.ts` header comment: document the canonicalization direction (`Agent` → `Task` internal canonical), its relation to the Anthropic Claude Code v2.1.63 rename, and the "update protocol" requiring the canonicalization map, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the test fixture to update together on any future rename. (`.claude/hooks/infrastructure/enforcement/normalize.ts`)
- [ ] `test-normalize-agent-canonicalization.ts` no functional change required under the recommended Fork 1 direction (keep `Task` as internal canonical). If synthesis picks the opposite direction, update lines 87-103 to flip assertion expectations. (`.claude/hooks/tests/test-normalize-agent-canonicalization.ts`)

### Workstream E — Cross-cutting verification

- [ ] `reference-index.md` updated for any renamed or content-changed framework file in the implementation pass (per `tamdoma-implement-issue`'s same-edit-pass rule for renames, additions, removals). (`.claude/docs/reference-index.md`)
- [ ] No new schema field, gate type, runtime mode, or state-machine state was introduced anywhere.
- [ ] No retroactive consumer-project cleanup work attached to this issue.
- [ ] No `SPAWN OVERRIDE: SUBSTITUTE_LANE` token was added anywhere.
- [ ] `PARALLEL_EXECUTION_MANDATE_VIOLATION` code path and `.claude/workflow/orchestrator/parallel.md` are untouched.
- [ ] `skill-invocation-non-canonical` guard at PreToolUse priority slot `19` is untouched.

### Regression checklist (carried forward to implementation)

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes (including `test-normalize-agent-canonicalization.ts` regression).
- [ ] An orchestrator reading the updated `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `delegation.md`, `framework-overview.md`, and `llm-context.md` cannot re-derive the four observable defects the seed enumerates.

## Rebuttal Addendum

Pending Codex's independent planning position.

## Addendum Log

- 2026-05-25: Claude's independent planning position written from `planning/plan.md` without reading `planning/codex.md` (placeholder at write time). Position takes explicit recommendations on all four decision forks: keep `Task` as internal canonical and pin `Agent` as prose canonical (Fork 1); `SPAWN_LANE_UNAVAILABLE` as final HALT code name (Fork 2); structured lane-availability assertion at both call sites with named operational check (Fork 3); no `SUBSTITUTE_LANE` override token, operator restarts walk through the new canonical lane (Fork 4). Recommends ordered edit pass landing `normalize.ts` header → `halt.md` entry → runbook prose → vocabulary surfaces → `reference-index.md` mirror in one coherent change.
