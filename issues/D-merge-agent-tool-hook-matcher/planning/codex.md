# Position

The planning brief is directionally correct: this should be a narrow boundary-alignment fix, not a rule-layer rename. The framework vocabulary should resolve the apparent `Task`/`Agent` split this way: `Agent` is the current external Claude Code tool name, while `Task` remains the framework's internal canonical skill-delegation envelope for the same lane (`.claude/workflow/skill-shape-contract.md`). That preserves the orchestrator contract that skill execution goes through the injectable worker envelope where PreToolUse can validate handoffs, enforce spawn authority, and inject libraries through `updatedInput.prompt` (`.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/invoke-contract.md`).

The live code confirms the bypass is not inside any individual enforcement rule. `.claude/settings.json` only registers Task-lane hooks for `"matcher": "Task"`, `.claude/hooks/pretool/pretool-task.ts` and `.claude/hooks/posttool/posttool-task.ts` exit unless `toolName === 'Task'`, and `.claude/hooks/infrastructure/enforcement/normalize.ts` only runs the delegation parsing branch for `case 'Task'`. If `Agent` reaches the normalizer today, it falls through as an unknown tool with no `taskPrompt`, no parsed handoff, and `invocation.tool === 'Agent'`; the enforcement engine then filters rules by `invocation.tool`, so Task-scoped rules never run. Hooks are the framework quality guardrails, and the validation layer explicitly owns handoff validation, gate management, priority-based enforcement, and post-skill verification (`.claude/docs/validation.md`).

The least risky decision is to adapt the external name at the ingress boundaries and keep rule semantics unchanged. The framework model is still `Workspace > Blueprint > Phase > Skill > Subroutine`; this issue only repairs the tool name used to enter the Skill execution lane, not the execution hierarchy or the leaf-executor contract (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`). The reference index points hook changes to `.claude/hooks/*` plus `.claude/docs/validation.md`, and workflow changes to `.claude/workflow/orchestrator.md` and the skill-shape contract; those are exactly the surfaces this plan should touch (`.claude/docs/reference-index.md`).

# Recommended Direction

Use the planning brief's Approach A: canonicalize once in `normalizeInvocation()` before constructing the `NormalizedInvocation` and before the switch. The implementation should introduce a local value equivalent to `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;`, assign `invocation.tool` from that canonical value, and switch on that canonical value. `invocation.raw` should continue to preserve the unmodified `toolInput`, because raw input is evidence, not policy.

Update the two Task-lane entry guards to accept both external names, with no other behavior change:

```ts
if (toolName !== 'Task' && toolName !== 'Agent') {
  exitAllow();
}
```

For `.claude/settings.json`, prefer duplicated exact-match hook stanzas for `"Task"` and `"Agent"` over a combined matcher such as `"Task|Agent"`. The local settings file and `.claude/hooks/README.md` only demonstrate exact matcher strings, and this issue is supposed to be a silent-bypass repair, not a dependency on undocumented matcher pattern semantics. The extra two stanzas are slightly more verbose, but they make the hook-spawn boundary deterministic.

Do not edit any `appliesTo.tools` arrays or rule-body `invocation.tool === 'Task'` checks. The existing rule layer already expresses the intended canonical lane, and `.claude/hooks/tests/test-task-lane-scope-tripwires.ts` deliberately asserts that `library-injection` and `spawn-gate` stay scoped to `['Task']`. Treat that test as a contract, not cleanup work.

Add tests at the same layers where the bypass exists:

- A normalizer test proving `normalizeInvocation('Agent', taskInput).tool === 'Task'` and that prompt, description, model, `subagent_type`, handoff parsing, and skill detection match the `Task` case.
- PreToolUse and PostToolUse fixture or harness coverage proving the Task-lane scripts do not early-exit for `toolName: 'Agent'`.
- Pipeline-level regression coverage proving `Agent` still reaches `library-injection`, `handoff-schema`, and `spawn-gate` through the existing `Task` rule scope.
- Keep the existing `Task` tests and the Task-lane tripwire unchanged to prove backwards compatibility.

No reference-index edit is needed if the implementation only adds cases to existing test files. If it adds a new hook test file, update `.claude/docs/reference-index.md` under Hooks because the index is the framework's merge-time documentation map for hook surfaces (`.claude/docs/reference-index.md`).

# Risks

The highest risk is changing the rule layer instead of the boundary. Adding `'Agent'` to every `appliesTo.tools` array would force follow-on edits in rule bodies that already branch on `invocation.tool === 'Task'`, and it would weaken the existing tripwire that keeps library injection and spawn gating on the canonical Task lane.

The second risk is trusting a combined settings matcher without local proof. If `"Task|Agent"` is not accepted by Claude Code's matcher engine in this repository's hook configuration shape, the entry guards and normalizer could be correct while the hook process still never starts for `Agent`.

The third risk is under-testing PostToolUse. PreToolUse is the obvious failure because library injection is visible, but PostToolUse owns pending log reads, checkpoint progression, halt rearming, and artifact tracking; those are part of the framework's layered validation and gate behavior (`.claude/docs/validation.md`).

The fourth risk is expanding scope into documentation cleanup. The skill-shape contract already names the `Agent`/`Task` terminology tension and the planning brief excludes the deferred-note cleanup. Implementation should capture behavior in tests now and leave prose cleanup to its own issue (`.claude/workflow/skill-shape-contract.md`).

# Simpler Alternative

The absolute smallest viable repair is:

1. Add exact `Agent` hook matcher stanzas beside the existing Task stanzas.
2. Widen the two Task-lane entry guards to accept `Agent`.
3. Canonicalize `Agent` to `Task` in `normalizeInvocation()`.
4. Add one normalizer test and one end-to-end PreToolUse `Agent` regression.

That would probably fix the production bypass, but I would not choose it as the final plan because it leaves PostToolUse and spawn-gate regression coverage too thin. The slightly broader test set above is still small and directly matches the failure chain.

# Checklist

- Confirm `.claude/settings.json` registers PreToolUse and PostToolUse for both `Task` and `Agent` using exact matcher stanzas.
- Confirm `.claude/hooks/pretool/pretool-task.ts` accepts only `Task` or `Agent`, then runs the existing enforcement path unchanged.
- Confirm `.claude/hooks/posttool/posttool-task.ts` accepts only `Task` or `Agent`, then runs the existing log/checkpoint/artifact path unchanged.
- Confirm `.claude/hooks/infrastructure/enforcement/normalize.ts` maps `Agent` to canonical `Task` before assigning `invocation.tool` and before the switch.
- Confirm `normalizeInvocation('Task', input)` remains byte-for-byte equivalent in returned fields, except for unavoidable object identity differences.
- Confirm `normalizeInvocation('Agent', input)` returns `tool: 'Task'` while preserving raw input and matching Task parsing behavior.
- Confirm no enforcement rule source file is edited unless a test import path forces a mechanical harness adjustment.
- Confirm `library-injection` and `spawn-gate` still expose `appliesTo.tools === ['Task']`.
- Confirm malformed Agent handoffs are blocked by `handoff-schema`.
- Confirm Agent skill spawns without user authority are blocked by `spawn-gate`.
- Confirm Agent library-bearing skill spawns receive `updatedInput.prompt`.
- Confirm Agent PostToolUse output with `DONE` and `Log: ...` sets pending-log behavior like Task.
- Run `bun .claude/hooks/tests/test-task-lane-scope-tripwires.ts`.
- Run any new or changed hook tests directly.
- Run `bun run hooks:typecheck`.
- Run `bun run hooks:verify`.

## Rebuttal Addendum

Claude and I agree on the central shape: accept `Agent` at the hook entry boundaries, immediately canonicalize it to `Task` in `normalizeInvocation()`, and leave every enforcement rule scoped to the existing canonical Task lane. I fully support that core recommendation. It matches the framework contract that spawned skill execution uses the injectable Task envelope for handoff validation, spawn authority, and library injection (`.claude/workflow/orchestrator/invoke-contract.md`; `.claude/docs/validation.md`).

My main pushback is on test placement. Claude first argues for adding `Agent` rows inside existing fixture files to avoid extra test infrastructure and reference-index churn, then recommends a new `test-normalize-agent-canonicalization.ts` as the cleanest home for the normalizer test. I think synthesis should resolve this as a preference, not a hard rule: use the smallest existing test surface that can express the assertion clearly; create a new normalizer-focused test only if no current file can hold it without muddying that file's purpose. The existing `test-task-lane-scope-tripwires.ts` is intentionally narrow, so it should keep its current `appliesTo.tools === ['Task']` contract. If adding canonicalization coverage there would blur that fence, a new normalizer test file is acceptable, with `.claude/docs/reference-index.md` updated because the reference index is the framework's hook lookup map (`.claude/docs/reference-index.md`).

I also would soften Claude's proposed comment addition in `test-task-lane-scope-tripwires.ts`. The explanation is useful, but it is not required to meet the user intent and it slightly expands the implementation beyond the bypass fix. If the implementation touches that file for a nearby assertion, a single concise comment is fine. If the file is otherwise unchanged, do not open it just to add prose; the planning brief and tests already capture the contract.

Claude's extra pre-implementation greps are good verification steps, but they should not turn into additional implementation scope. A quick search for `invocation.tool` and `toolName` is useful to confirm no hidden external-name consumer exists. If the search finds only the known hook guards, normalizer, engine filter, and Task/Skill rule branches, the implementation should proceed without adding logging, alias registries, or audit-field changes. The skill-shape contract already records that `Agent` and `Task` are names for the same delegation lane, and this issue excludes broader prose cleanup (`.claude/workflow/skill-shape-contract.md`).

I disagree mildly with making stretch coverage too broad. The mandatory acceptance bar should prove the failing chain end to end: settings matcher, pretool guard, normalizer, library injection, handoff schema, spawn gate, posttool log tracking, and Task backward compatibility. Adding `Agent` rows to checkpoint, context-embed, and full pipeline-order tests is useful if cheap, but not needed if those behaviors are already exercised through the canonicalized `Task` rule path. The framework uses layered validation, so targeted coverage at the layer boundaries is higher signal than duplicating every downstream Task fixture (`.claude/docs/validation.md`).

So my synthesis recommendation stays close to Claude's position with two scope trims: require exact sibling `Agent` matchers and the one-line normalizer canonicalization, require high-leverage `Agent` tests at the actual bypass boundaries, and make new test-file/reference-index work conditional on whether an existing file can host the normalizer assertion cleanly.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal usefully tightens the plan in one place: PostToolUse coverage should be explicit, not implied. I accept that refinement. The framework's validation model treats pending log reads, checkpoint gates, and post-skill verification as first-class guardrails, so an `Agent` fix that only proves PreToolUse would leave half the original bypass under-tested (`.claude/docs/validation.md`). The synthesized acceptance criteria should name one `Agent`-flavored PostToolUse fixture that proves log tracking and, where practical, checkpoint progression behaves like the existing `Task` path.

I still think the dedicated normalizer-test-file decision should remain conditional until implementation. Claude is right that `test-task-lane-scope-tripwires.ts` should not become a mixed-purpose normalizer test. But that does not automatically mean a brand-new file is the only clean option. If an existing enforcement or pipeline test already imports `normalizeInvocation()` or already owns invocation normalization behavior, adding one `Agent` row there is lower churn and avoids `reference-index.md` work. If no such file exists, create `test-normalize-agent-canonicalization.ts`, wire it into `hooks:selftest`, and update the Hooks section of `.claude/docs/reference-index.md`. The decision rule should be "clearest existing home first; new file when clarity requires it," not "new file by default" (`.claude/docs/reference-index.md`).

On the tripwire comment, I remain more conservative than Claude. A one-line comment is harmless if the file is touched for a related assertion, but the implementation should not open an otherwise unchanged file just to document intent. The planning artifact already records that `Task` is the internal canonical delegation-lane name and `Agent` is the external Claude Code tool name. The rule arrays staying `['Task']` are also verified by the tripwire itself. If synthesis wants a durable explanation, put it in `planning/plan.md` under `## Doc/Code Tensions` and let the test file stay purely executable unless implementation naturally touches it.

I agree with Claude that one integration-style `Agent` smoke is worth adding if it is cheap. The per-rule tests prove the rule behaviors; one entry-to-engine smoke proves the chain shape. The important distinction is that the smoke should be the smallest path that crosses settings/entry guard/normalizer/enforcement, not an invitation to mirror every existing downstream `Task` fixture. The framework hierarchy remains unchanged: this issue repairs the tool-name boundary into the Skill execution lane, not the Skill, Subroutine, or Blueprint contracts themselves (`.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`).

So the remaining synthesis choice is small and implementation-facing: make PostToolUse parity mandatory, make the normalizer test home conditional on repository fit, and document the Task/Agent vocabulary in the plan rather than forcing extra comments into untouched test files. That preserves Claude's stronger coverage point while keeping the patch as narrow as the user requested.

## Addendum Log

- Replaced the placeholder with Codex's independent planning position after reading `planning/plan.md`, framework grounding docs, and the live hook matcher, entry-guard, normalizer, enforcement-engine, and test surfaces.
- Added Codex's rebuttal against Claude's independent planning position, keeping the response focused on matcher certainty, test placement, and scope control.
- Added a second-round rebuttal against Claude's rebuttal after the user explicitly requested a rebuttal-of-rebuttal pass; accepted explicit PostToolUse parity coverage while holding the conditional test-file and no-prose-churn scope positions.
