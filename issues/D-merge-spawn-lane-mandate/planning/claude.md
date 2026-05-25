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

Codex and I converge on Forks 2 (`SPAWN_LANE_UNAVAILABLE`), 3 (structured precondition at both call sites), and 4 (no `SUBSTITUTE_LANE` token; `PROCEED` does not authorize inline substitution) — same operational outcome, same evidence chain through `.claude/workflow/orchestrator/halt.md`, `.claude/workflow/orchestrator/invoke-contract.md` Step 4 (lines 68-80), and `.claude/workflow/orchestrator/mini-blueprint-plan.md` Plan Walking. I treat those three forks as settled and use this addendum to address the live disagreements: the prose-canonical shape for Fork 1, the regression-test scope I under-specified, the vocabulary-surface urgency, and the header-comment load-bearing claim.

### Fork 1 — Codex's "canonical spawn lane" framing beats my "pin `Agent` as prose canonical"

I move toward Codex's position. My independent position recommended pinning `Agent` as the prose canonical going forward, with a "previously `Task` in pre-v2.1.63" disclaimer. Codex argues for a stable concept — "the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose), normalized at PreToolUse to the framework `Task` enforcement lane" — that does not bless either Anthropic surface name as the anchor (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`).

Codex's framing is materially better, and the strongest argument against my own Fork 1 is sitting inside my own `# Risks` section. Risk #5 ("Anthropic-rename-watching debt") explicitly observes that pinning the prose canonical to whatever Anthropic currently calls the tool creates a perpetual prose-update obligation on every future Anthropic rename, and my proposed mitigation in that risk ("write the prose canonical as 'the canonical spawn surface (the tool the framework's PreToolUse normalize layer accepts; current name `Agent`)' instead of just 'the `Agent` tool'") is exactly Codex's stable-phrase recommendation. My recommendation and my risk mitigation were pulling in opposite directions; Codex's framing resolves the contradiction in favor of the mitigation.

The framework anchor for this concept is the normalize layer at `.claude/hooks/infrastructure/enforcement/normalize.ts:117`, not either Anthropic surface name. The orchestrator-facing prose should anchor on the framework-owned concept that survives any number of upstream renames. Concretely, every runbook surface in the implementation pass should use Codex's wording pattern: "the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)." Synthesis should commit to this phrasing as the prose canonical for Fork 1 and discard my "pin `Agent`" recommendation.

This change does not affect the internal canonical decision — `Task` remains the internal handle in `normalize.ts`, the `NormalizedInvocation.tool` field, the rule files under `.claude/hooks/infrastructure/enforcement/rules/`, and the assertions at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts:87-103`. Both consultants agree on that. The stable-phrase framing only changes what the orchestrator-facing prose anchors on, and Codex's anchor is more durable.

### Regression test scope — I under-specified; Codex's `test-parallel-execution-mandate.ts` addition is required

My checklist's `Workstream E — Cross-cutting verification` references `test-normalize-agent-canonicalization.ts` as the regression entry point and treats `parallel.md` as untouched. Codex's checklist adds `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` as a required regression run "if any spawn-lane wording touches the parallel mandate surface" and grounds it in the observation that the parallel-mandate refusal is delivered against the canonicalized invocation, not against either surface name.

Codex is right and I missed this. The reasoning chain: `normalize.ts:117` canonicalizes both `Agent` and `Task` to `NormalizedInvocation.tool === 'Task'`. The parallel-mandate enforcement at `.claude/workflow/orchestrator/parallel.md` and its rule file in `.claude/hooks/infrastructure/enforcement/rules/` key off the canonicalized `tool === 'Task'` field. If any reviewer or future implementer interprets "no change to `parallel.md`" as license to skip the parallel-mandate regression, a canonicalization-direction flip (or an accidental rule-file rename) could silently break the parallel-mandate refusal on `Agent`-named spawn invocations. The test asserts that path holds.

The implementation regression checklist should explicitly list `test-parallel-execution-mandate.ts` alongside `test-normalize-agent-canonicalization.ts`, even though the implementation pass does not change `parallel.md` prose. This is one of those cases where "the test must run even though the file under test was not edited" — the canonicalization layer is the test's actual subject, and we are changing prose around the canonicalization layer's contract.

Synthesis should fold Codex's checklist item into the planning brief's `Regression checklist (carried forward to implementation)` and into the implementation plan's verification block.

### Vocabulary-surface urgency — `framework-overview.md` and `llm-context.md` are co-equal, not supporting

Both consultants agree the vocabulary surfaces need updating. We differ on weight: I treated them as "lowest-blast-radius surfaces" to land last in the ordering pass; Codex's `# Risks` flags that "if `framework-overview.md` and `llm-context.md` are skipped, short-context orchestrators can still read stale vocabulary and re-derive that `Agent` and `Task` are separate concepts."

Codex is right to push back. The seed's `## Observed Symptom` quotes an orchestrator that read framework docs and live tool surface together and concluded the framework `Task` tool was not surfaced. An orchestrator with limited context budget that reads only `llm-context.md` plus the live session tool surface — without reading `orchestrator.md`, `invoke-contract.md`, or `mini-blueprint-plan.md` in full — would still re-derive the same misperception even with every runbook prose surface fixed. The vocabulary surfaces are the orchestrator's grounding text in the short-context case, which is the most-likely real-world failure path.

I withdraw the "land last" framing from my ordering recommendation. The vocabulary surfaces are co-equal load-bearing surfaces with the runbook prose, not lower-priority follow-ups. The implementation ordering should land `framework-overview.md` and `llm-context.md` updates inside the same edit pass as the runbook prose updates, not afterward. The ordering steps I proposed (steps 1-7 in `# Recommended Direction` / `## Ordering`) should collapse into a single atomic edit pass across all eight prose surfaces plus `normalize.ts` header comment plus `halt.md` entry plus `delegation.md` row plus `reference-index.md` audit.

This keeps the bug-prevention guarantee atomic. A partial landing where runbooks are updated and vocabulary surfaces lag would leave a window where a short-context orchestrator reads stale vocabulary and re-derives the defect. There is no benefit to the staged-ordering I originally proposed.

### `normalize.ts` header comment — I hold this is load-bearing; Codex's docs-only `Simpler Alternative` is materially weaker

Codex's `# Simpler Alternative` offers a docs-only path that skips the `normalize.ts` header comment. Codex acknowledges the tradeoff: "the normalizer will still lack an inline comment explaining the Anthropic rename, so the next maintainer must infer the reason from the test name and docs."

I push back. The header comment is load-bearing for two reasons that survive Codex's framing of the tradeoff:

1. **The canonicalization map is the framework's actual anchor for "what is the canonical spawn lane?" under Codex's own recommended prose framing.** Codex's stable-phrase pattern explicitly points to `.claude/hooks/infrastructure/enforcement/normalize.ts` as the framework's normalize-layer anchor. If that file does not carry an in-source comment naming itself as the anchor and naming the rename it normalizes, the framework's prose canonical points at code that does not announce its own role. The next maintainer who opens `normalize.ts:117` and sees only `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` has no anchor to the prose contract that depends on this exact mapping. The header comment closes that loop.

2. **The header comment is the update-protocol mechanism for the next rename.** My `# Risks` #2 frames this as: the canonicalization map, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the test fixture form a coordinated triple that must update together on any future Anthropic rename. The header comment is where that coordination obligation lives in-source, alongside the code that implements one of the three legs. Without the header comment, the coordination obligation lives only in distant prose surfaces that the maintainer of `normalize.ts` is least likely to read.

The header comment is a sub-1-page addition to one file. Skipping it is not a meaningful complexity saving — eight prose surfaces plus `halt.md` plus `delegation.md` are the bulk of the edit pass; the header comment is rounding error. The risk-mitigation value (one in-source anchor for the framework's most critical canonicalization decision) is asymmetrically larger than its cost. Synthesis should not adopt Codex's docs-only simpler alternative; the planning brief's `Workstream D — Enforcement layer alignment` should remain in scope.

### `reference-index.md` audit scope — agree with Codex on framing, not on novelty

My checklist says `reference-index.md` is "updated for any renamed or content-changed framework file in the implementation pass (per `tamdoma-implement-issue`'s same-edit-pass rule)." Codex's checklist says "Implementation audits `reference-index.md` and updates stale purpose or related-docs rows in the same edit pass" and explicitly disclaims any new broader rule.

We agree on operational outcome. The `tamdoma-implement-issue` rule binds the implementation pass to update `reference-index.md` in the same edit pass for added, renamed, or content-changed framework files. This issue changes content in `orchestrator.md`, `invoke-contract.md`, `mini-blueprint-plan.md`, `halt.md`, `delegation.md`, `framework-overview.md`, `llm-context.md`, and `normalize.ts`. Every one of those is a content-changed framework file under the existing rule. The implementation pass therefore audits and updates `reference-index.md` rows whose purpose or related-docs text could now be stale — that is the existing rule applied to this specific change set, not a new obligation.

The synthesis brief should phrase this as "the existing `tamdoma-implement-issue` content-changed-file audit rule applies to all eight prose surfaces plus the `normalize.ts` header comment." No new index-audit rule is introduced. This eliminates the ambiguity in my original phrasing without inventing scope.

### Synthesis-time disposition

The merged direction I now back, with the four forks resolved:

- **Fork 1**: `Task` stays internal canonical (both consultants agree). Prose canonical uses Codex's stable-phrase pattern — "the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane)" — not my "pin `Agent`" recommendation.
- **Fork 2**: `SPAWN_LANE_UNAVAILABLE` (both consultants agree).
- **Fork 3**: Structured lane-availability precondition at `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, and `mini-blueprint-plan.md` Session-Crash Resume (both consultants agree; Session-Crash Resume coverage is shared).
- **Fork 4**: No `SUBSTITUTE_LANE` token; operator's recovery path is restart-through-canonical-lane (both consultants agree).
- **Ordering**: One atomic edit pass across all eight prose surfaces + `normalize.ts` header + `halt.md` entry + `delegation.md` row + `reference-index.md` audit. No staged ordering. My original step-by-step ordering is withdrawn.
- **Regression**: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`, and Codex's `bun .claude/hooks/tests/test-parallel-execution-mandate.ts` all run before sign-off.
- **`normalize.ts` header comment**: in scope. Codex's docs-only simpler alternative is rejected.

No real fork remains unresolved on evidence. Planning synthesis should land all four forks as above and advance the issue root from `P-draft-spawn-lane-mandate/` to `P-synth-spawn-lane-mandate/` for the synthesis pass to rewrite `plan.md` into one coherent decision brief.

### Rebuttal Of Codex's Rebuttal Addendum

The operator explicitly authorized a rebuttal-of-rebuttal round; the workflow's default rule ("Do not create rebuttal-of-rebuttal loops unless the user explicitly asks for a deeper debate") is overridden by that request. Codex pre-empted this round by writing its own `### Rebuttal Of Claude's Rebuttal` sub-section against my Round 1 rebuttal addendum (`planning/codex.md:74-84`); this Round 2 reads Codex's full rebuttal addendum including that pre-emptive sub-section and writes Claude's response.

#### Convergence summary

Codex's Round 2 sub-section accepts the bulk of my Round 1 movement: the stable "canonical spawn lane" phrase as Fork 1's prose canonical, `test-parallel-execution-mandate.ts` as a required regression run, the vocabulary surfaces as co-equal with the runbook prose, the single atomic edit pass ordering, and the `normalize.ts` header comment as in-scope rather than as Codex's earlier docs-only `# Simpler Alternative`. With this convergence, four of the six lines of disagreement that existed before Round 1 are now settled with no remaining gap.

Two refinements appear in Codex's Round 2 that I have not yet addressed: a narrowing of the `normalize.ts` header comment scope, and a precise wording for the `reference-index.md` audit rule. One Round 2 correction from Codex matches a point I had independently flagged: the Fork 4 recovery protocol should not let `SPAWN OVERRIDE: NO PROCEED` participate.

#### Fork 4 — independent convergence on removing `SPAWN OVERRIDE: NO PROCEED` from the recovery protocol

Codex's Round 2 says: "Claude's rebuttal disposition says no `SUBSTITUTE_LANE` token and restart-through-canonical-lane, which I agree with. But the independent Fork 4 wording still let `SPAWN OVERRIDE: NO PROCEED` appear as a `SPAWN_LANE_UNAVAILABLE` recovery when the operator verifies the lane is present. I would keep that token out of the unavailable-lane protocol entirely. If `Agent` or `Task` is present, the condition was not lane unavailability and the orchestrator should proceed through the normal spawn-authority path. If neither is present, `NO PROCEED` cannot make a missing lane available; recovery is to restore or identify the canonical spawn lane, restart in a session where it exists, or update the canonicalization/prose mapping after a real upstream rename" (`.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/halt.md`).

I concur. I audited `invoke-contract.md` Step 4 (lines 68-80) and the Override Options table (lines 122-126) directly: `SPAWN OVERRIDE: NO PROCEED` is scoped to "Bypass the next spawn confirmation," not to HALT resolution. Codex's reading of the existing token contract is exactly correct, and my Round 1 disposition statement ("Fork 4: No `SUBSTITUTE_LANE` token; operator's recovery path is restart-through-canonical-lane") did not actually withdraw the recovery option (c) in my independent position's `## Decision Fork 4` body, which still read: "issue `SPAWN OVERRIDE: NO PROCEED` only for cases where the operator has independently verified the canonical lane is present and the orchestrator's perception is wrong (this is the existing override token; no new token is added)."

Codex's Round 2 logic is the right resolution. The two cases enumerate themselves cleanly: if either `Agent` or `Task` is present, the structured precondition does not fire and `SPAWN_LANE_UNAVAILABLE` never emits, so no override is needed; if neither is present, `SPAWN OVERRIDE: NO PROCEED` is functionally inert against the missing lane. Either branch eliminates `NO PROCEED` from the `SPAWN_LANE_UNAVAILABLE` recovery protocol. The token retains its existing scope as defined in `invoke-contract.md` Step 4 and the Override Options table; this issue does not extend or repurpose it.

The merged Fork 4 disposition therefore reads: `SPAWN_LANE_UNAVAILABLE` recovery protocol mentions no override token participation. Recovery options are (a) restore or identify the canonical spawn lane in the active session, (b) restart the walk in a session where either `Agent` or `Task` is exposed, or (c) update the `normalize.ts` canonicalization map and the prose canonical if Anthropic has renamed the spawn tool again. No `SUBSTITUTE_LANE` token, no `NO PROCEED` participation, no new authorization axis.

#### `normalize.ts` header comment scope — accept Codex's narrowing

Codex's Round 2 says: "Under the stable-phrase decision, `normalize.ts` is no longer just incidental implementation detail; it is the framework-owned anchor that makes '`Agent` and `Task` are one lane' true at enforcement time. The comment should remain narrow, though: state that current Claude Code exposes the spawn surface as `Agent`, the framework normalizes it to internal `Task`, and the canonicalization test locks that equivalence. It should not become a broad future-rename procedure in code; the durable procedure belongs in the runbooks and vocabulary surfaces" (`.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`).

I accept the narrowing. My Round 1 rebuttal kept Risk #2's "update protocol" inside the header comment, framing the comment as the in-source coordination obligation for "the canonicalization map, the prose canonical in `orchestrator.md`/`framework-overview.md`/`llm-context.md`, and the test fixture form a coordinated triple that must update together on any future Anthropic rename." Codex is right that this overloads the comment. The durable update procedure for a future Anthropic rename belongs in the runbook surfaces (`orchestrator.md` Runtime Model and `framework-overview.md` `Branch 2 — The Execution Hierarchy`) where contract-maintenance instructions naturally live, not in a header comment on the enforcement file.

The implementation pass should therefore land a narrow header comment on `normalize.ts` that says exactly three things and nothing more: (1) current Claude Code exposes the canonical spawn surface as `Agent`; (2) the framework normalizes it to internal `Task` at PreToolUse; (3) the canonicalization is locked by the regression test at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`. The broader rename-coordination protocol moves into `framework-overview.md`'s description of the canonicalization layer as the framework's owned anchor, where it can be read by maintainers approaching from either the prose or the code side.

This change does not affect whether the header comment is in scope. It is in scope. It just trims to the minimum content that closes the load-bearing gap (the in-source anchor for "what is this normalization doing?") without absorbing prose-surface obligations.

#### `reference-index.md` audit phrasing — accept Codex's precise framing

Codex's Round 2 says: "On `reference-index.md`, Claude's final framing is close enough to merge, but synthesis should phrase it precisely: content changes trigger an audit, not automatic row churn. Implementation should update the index when a file's purpose text, related-doc links, additions, removals, or renames would otherwise make the lookup map stale. That satisfies the framework lifecycle rule without turning the index into a changelog" (`.claude/docs/reference-index.md`).

I accept the framing. My Round 1 rebuttal had said the existing `tamdoma-implement-issue` content-changed-file audit rule applies to all eight prose surfaces plus the `normalize.ts` header comment. That phrasing is operationally compatible with Codex's but reads more like a churn-every-row instruction than an audit-then-update-only-where-stale instruction. Codex's phrasing is more precise and synthesis should adopt it verbatim: "content changes trigger an audit, not automatic row churn. The implementation pass audits `reference-index.md` rows whose purpose text, related-doc links, additions, removals, or renames could become stale after the spawn-lane prose repair, and updates only the rows where the audit finds staleness."

The operational outcome is identical to what I already conceded in Round 1, but the wording closes a possible reviewer misreading where someone treats `Workstream E`'s `reference-index.md` line as "rewrite the row for every file the issue touched." That misreading is unlikely but cheap to forestall by using Codex's precise audit-then-conditional-update phrasing.

#### Updated synthesis-time disposition after Round 2

All convergence points are settled. The merged direction is:

- **Fork 1**: `Task` stays internal canonical. Prose canonical uses the stable-phrase pattern "the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)." (both consultants converged in Round 1)
- **Fork 2**: `SPAWN_LANE_UNAVAILABLE`. (both consultants converged in independent positions)
- **Fork 3**: Structured lane-availability precondition at `invoke-contract.md` Step 6, `mini-blueprint-plan.md` Plan Walking Step 4, and `mini-blueprint-plan.md` Session-Crash Resume. (both consultants converged in independent positions)
- **Fork 4 (refined in Round 2)**: No `SUBSTITUTE_LANE` token AND no participation by any existing override token (including `SPAWN OVERRIDE: NO PROCEED`) in the `SPAWN_LANE_UNAVAILABLE` recovery protocol. Recovery is restore-the-lane, restart-in-different-session, or update-the-normalize-mapping. The existing spawn-confirmation tokens retain their existing scope as defined in `invoke-contract.md` Step 4 and the Override Options table; this issue does not extend or repurpose any of them. (both consultants converged in Round 2 independently)
- **Ordering**: One atomic edit pass across all eight prose surfaces + `normalize.ts` header comment + `halt.md` entry + `delegation.md` row + `reference-index.md` audit. (both consultants converged in Round 1)
- **Regression**: `bun run hooks:typecheck`, `bun run hooks:verify`, `test-normalize-agent-canonicalization.ts`, and `test-parallel-execution-mandate.ts` all run before sign-off. (both consultants converged in Round 1)
- **`normalize.ts` header comment (scoped in Round 2)**: in scope, with content trimmed to the three load-bearing facts (current Claude Code surface name, framework-internal normalization target, canonicalization regression test anchor). Rename-coordination procedure lives in `framework-overview.md`/`orchestrator.md` runbook prose, not in the header comment. (Round 2 refinement)
- **`reference-index.md` audit phrasing (refined in Round 2)**: content changes trigger an audit; the audit updates only rows where purpose text, related-doc links, additions, removals, or renames would otherwise make the lookup map stale. No automatic row churn. (Round 2 refinement)

No real fork remains unresolved on evidence after Round 2. The next durable workflow step is the planning synthesis pass: read `plan.md`, `claude.md`, `codex.md`; rewrite `plan.md` as one coherent decision brief that lands all four forks and the two Round 2 refinements as above. The issue root is already at `P-synth-spawn-lane-mandate/`, so the prefix does not change; the synthesis pass writes the merged brief in place.

## Addendum Log

- 2026-05-25: Claude's independent planning position written from `planning/plan.md` without reading `planning/codex.md` (placeholder at write time). Position takes explicit recommendations on all four decision forks: keep `Task` as internal canonical and pin `Agent` as prose canonical (Fork 1); `SPAWN_LANE_UNAVAILABLE` as final HALT code name (Fork 2); structured lane-availability assertion at both call sites with named operational check (Fork 3); no `SUBSTITUTE_LANE` override token, operator restarts walk through the new canonical lane (Fork 4). Recommends ordered edit pass landing `normalize.ts` header → `halt.md` entry → runbook prose → vocabulary surfaces → `reference-index.md` mirror in one coherent change.
- 2026-05-25: Claude's rebuttal addendum written against Codex's independent planning position (`planning/codex.md`) without reading Codex's rebuttal addendum (placeholder at write time). Net effect: Fork 1 prose-canonical recommendation shifts to Codex's stable-phrase framing ("canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose)"); regression checklist extended to include `test-parallel-execution-mandate.ts`; ordering collapses from staged 7-step pass to one atomic edit pass; `framework-overview.md`/`llm-context.md` reweighted from "supporting" to co-equal with runbook prose; `normalize.ts` header comment held as load-bearing against Codex's docs-only simpler alternative. Forks 2, 3, 4 confirmed unchanged from Claude's independent position.
- 2026-05-25: Claude's rebuttal-of-rebuttal sub-section written after explicit operator request, against Codex's full rebuttal addendum including its pre-emptive `### Rebuttal Of Claude's Rebuttal` (`planning/codex.md:74-84`). Net effect: Fork 4 disposition refined — `SPAWN OVERRIDE: NO PROCEED` removed from the `SPAWN_LANE_UNAVAILABLE` recovery protocol entirely (verified `invoke-contract.md` Step 4 lines 68-80 and the Override Options table lines 122-126 scope the token to "Bypass the next spawn confirmation," not HALT resolution); both consultants converged on this independently. `normalize.ts` header comment scope narrowed to three load-bearing facts (Codex's Round 2 narrowing accepted): current Claude Code surface name, framework-internal normalization target, canonicalization regression test anchor. Rename-coordination procedure moves into `framework-overview.md`/`orchestrator.md` runbook prose. `reference-index.md` audit phrasing refined to Codex's precise wording ("content changes trigger an audit, not automatic row churn"). All four forks and both Round 2 refinements settled with no remaining gap. Next durable step: planning synthesis pass to rewrite `plan.md` into one coherent decision brief.
