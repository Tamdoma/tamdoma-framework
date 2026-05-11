# Position

The implementation plan is directionally correct and should stay a boundary-alignment patch, not a rule-layer migration. `Agent` is the external Claude Code tool name and `Task` remains the framework's canonical delegation-lane envelope, so implementation should accept both external names before normalization and expose only canonical `Task` to the enforcement engine (`.claude/workflow/skill-shape-contract.md`). The hook system is the framework's quality and gate layer, so a missed delegation hook means handoff validation, spawn authority, library injection, log tracking, and checkpoint progression are all bypassed (`.claude/docs/validation.md`; `.claude/workflow/orchestrator/invoke-contract.md`).

I would implement the approved plan with one execution-plan refinement: create a dedicated normalizer unit test and wire it explicitly into `hooks:selftest`, because the existing parity runner is a JSON fixture harness, not a clean home for direct `normalizeInvocation()` assertions. That means `package.json` becomes a conditional touched file along with `.claude/docs/reference-index.md` if the new test file is created. This is not scope growth; it is the minimum work required for the mandatory normalizer assertion to run under `bun run hooks:verify`.

The pre-edit greps in the implementation brief are worth keeping as the first executable step. Current evidence is favorable: `invocation.tool` production reads are limited to the enforcement engine and rule bodies, and `posttool-task.ts` reads `toolName` only at destructuring plus the line-259 guard. No logger or audit surface appears to require the raw external name. `invocation.raw` should remain the evidence surface for the original tool input.

# Recommended Direction

Implement in this order:

1. Add `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` at the top of `normalizeInvocation()`, assign `invocation.tool` from that value, and switch on that value. Do not add `case 'Agent'`; the existing `Task` branch already reads `prompt`, `description`, `subagent_type`, and `model`.
2. Widen the two entry guards only:
   - `.claude/hooks/pretool/pretool-task.ts`: allow `Task` or `Agent`.
   - `.claude/hooks/posttool/posttool-task.ts`: allow `Task` or `Agent`.
3. Add exact sibling matchers in `.claude/settings.json` for `Agent` in both PreToolUse and PostToolUse. Keep the existing `Task` stanzas intact.
4. Add a new `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` unless the implementer finds a better existing normalizer-specific test home. Wire it into `package.json` `hooks:selftest` and add the reference-index row. The assertion should compare an `Agent` input to the matching `Task` input for `tool`, `taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, and `skillPath`.
5. Put hook-chain Agent fixtures in the existing CLI fixture lanes, not rule-only unit tests:
   - `pretool-task-contract-canonical.json` for Agent library injection through `hookSpecificOutput.updatedInput`.
   - a new or existing pretool contract fixture for Agent spawn-gate blocking.
   - `pretool-task-contract-block-no-emit.json` for Agent malformed-handoff blocking with no `hookSpecificOutput`.
   - `test-checkpoint-gate-integration.ts` for Agent PostToolUse pending-log plus checkpoint behavior.

This keeps rule files, priorities, and `appliesTo.tools` arrays untouched. It also preserves the framework hierarchy: the change is only at the delegation tool boundary before skill execution, not in Workspace, Blueprint, Phase, Skill, or Subroutine semantics (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`).

# Risks

1. **Unwired normalizer test.** A new test file will not run under `bun run hooks:verify` unless it is added to `package.json` `hooks:selftest`. This is the main implementation-plan gap I see.
2. **False confidence from rule-only tests.** Adding `Agent` cases directly to `test-library-injection.ts` or `test-spawn-gate-rule.ts` would not prove the entry guard, settings matcher, or normalizer path. Agent coverage must include CLI hook execution for the end-to-end fixtures.
3. **PostToolUse undercoverage.** A pending-log-only PostTool fixture would prove the widened guard, but not checkpoint progression. The implementation should add an Agent case in `test-checkpoint-gate-integration.ts` because that file already owns stateful PostTool checkpoint behavior.
4. **Settings matcher assumptions.** Exact sibling stanzas are safer than regex-like matchers because the local settings examples only prove exact matcher strings.
5. **Accidental rule-layer drift.** Editing `appliesTo.tools`, rule bodies, or `test-task-lane-scope-tripwires.ts` would undermine the chosen canonicalization design.

# Simpler Alternative

The only simpler acceptable variant is to host the normalizer assertion inside an existing normalizer-specific test file if one is discovered during implementation. I do not see one in the current test set. Hosting the assertion inside `test-enforcement-parity.ts` is technically possible, but it would mix a direct unit assertion into a fixture runner and still leave the behavior less discoverable.

The rejected simpler-looking variant is to duplicate existing `Task` fixture cases by string replacement across broad test files. That would add volume without proving new behavior. The focused set above exercises the five real boundaries: settings reachability, entry guards, normalization, PreToolUse enforcement, and PostToolUse state.

# Checklist

- Run the two pre-edit greps from `implementation/plan.md` and record any unexpected production consumers before editing.
- Edit `.claude/hooks/infrastructure/enforcement/normalize.ts` only at `normalizeInvocation()`.
- Edit `.claude/hooks/pretool/pretool-task.ts` only at the tool-name guard.
- Edit `.claude/hooks/posttool/posttool-task.ts` only at the tool-name guard.
- Add exact `Agent` stanzas beside the existing `Task` stanzas in `.claude/settings.json`.
- Add the normalizer canonicalization test, wire it into `package.json`, and update `.claude/docs/reference-index.md` if the file is new.
- Add Agent CLI fixtures for library injection, spawn-gate, handoff-schema blocking, and PostToolUse pending-log/checkpoint behavior.
- Verify no enforcement rule file changed.
- Verify `test-task-lane-scope-tripwires.ts` remains byte-clean.
- Run `bun run hooks:typecheck`.
- Run `bun run hooks:verify`.
- Run `bun .claude/hooks/tests/test-task-lane-scope-tripwires.ts` directly if `hooks:verify` output does not make that test's execution obvious.

## Rebuttal Addendum

Claude's implementation position is mostly a useful tightening pass, and I would adopt its two strongest refinements.

First, Claude is right that `test-enforcement-parity.ts` is not a clean host for the normalizer assertion. It is a JSON fixture runner, not a direct unit-test file. The implementation synthesis should collapse my earlier conditional wording into a concrete instruction: create `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`, wire it into `package.json` `hooks:selftest`, and add the reference-index row. That keeps the keystone invariant directly pinned under the same hook verification layer that protects the rest of this change (`.claude/docs/reference-index.md`; `.claude/docs/validation.md`).

Second, Claude is right that `package.json` is not optional once the new test file exists. `hooks:verify` only runs the normalizer test if `hooks:selftest` names it. The execution plan should therefore list `package.json` as a conditional-but-expected touched file, not merely an incidental side effect. This fits the framework's hook verification model because the hooks layer is the deterministic enforcement surface for this issue (`.claude/docs/validation.md`).

My main pushback is on fixture hosting. Claude leans toward putting fixtures 2-5 in the JSON parity harness, with a fallback only if a matching TypeScript host already owns a case. I would invert that slightly: host each Agent fixture beside the strongest existing Task proof for the behavior. The parity harness is a good home for PreToolUse contract cases that assert CLI hook output. It is not automatically the best home for PostToolUse checkpoint progression, because `test-checkpoint-gate-integration.ts` already owns stateful blueprint/checkpoint behavior. If the mandatory PostToolUse fixture is supposed to prove pending-log plus checkpoint progression, the TypeScript integration host is likely the clearer fit.

I also would not require "total fixture count rises by exactly four cases" as an implementation invariant. The approved planning contract says exactly five Agent-flavored fixtures land. Whether those are four JSON fixture cases plus one TypeScript file, or three JSON cases plus one TypeScript integration case plus the normalizer file, should follow the existing test ownership. The real invariant is that all five behaviors are exercised by `bun run hooks:verify`, not that the parity harness count changes by a specific number.

One smaller caution: Claude's position marks the pre-edit greps as closed by static inspection. That evidence is useful and should feed synthesis, but the final execution checklist should still tell the implementer to rerun or at least re-confirm those greps immediately before editing. The worktree can move between consult and implementation. The check is cheap, and it protects the same root-cause boundary without adding runtime code.

So my merged recommendation is: adopt Claude's dedicated normalizer test and mandatory `package.json` registration; keep the rule-layer byte-clean constraints; keep exact sibling settings matchers; and make fixture placement behavior-owned rather than harness-owned. That preserves the framework hierarchy and delegation-lane vocabulary: the change still repairs only the tool-name boundary before Skill execution, not Workspace, Blueprint, Phase, Skill, or Subroutine semantics (`.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`).

## Addendum Log

- Initial independent implementation position written from `implementation/plan.md`, approved `planning/plan.md`, framework anchors, and live hook/test surfaces. Claude's implementation position was not read for this pass.
- Rebuttal addendum written against Claude's independent implementation position only. Adopted Claude's dedicated normalizer-test and `package.json` selftest-registration refinements; pushed back on forcing all end-to-end Agent fixtures into the JSON parity harness when existing TypeScript integration hosts own stronger behavior coverage.
