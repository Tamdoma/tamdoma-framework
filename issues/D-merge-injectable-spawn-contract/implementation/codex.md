# Position

The implementation plan is directionally correct and executable, but the execution contract needs one sharper implementation decision before code is written: the new native-`Skill` guard must run before `handoff-schema` for registered framework skills. Otherwise a registered framework Skill invocation with no handoff will keep failing as `handoff-missing`, which hides the newly approved contract violation: the caller used the non-canonical tool lane at all.

Codex's implementation position is:

- Keep `Task` as the only canonical injectable worker envelope for framework skills.
- Add the new guard as a normal enforcement rule, not inline special handling in `pretool-skill.ts`.
- Give the guard a priority after the critical state gates and before `handoff-schema`, likely `19`.
- Update the existing `pretool-skill` fixture expectations so registered framework `Skill` calls fail on the new non-canonical rule before handoff validation.
- Keep non-framework `Skill` calls passing exactly as they do now.
- Prove the Task lane at rule level and adapter level, because the regression risk is not just rule output, it is also adapter propagation through `hookSpecificOutput.updatedInput`.

This is the smallest implementation that matches the synthesized planning decision and the live code shape. The current code already has the right extension points: `RULE_PRIORITIES`, `getApplicableRules()`, registry lookup via `getSkillByName()`, and `pretool-task.ts` writing `hookSpecificOutput`. The issue should use those instead of inventing a parallel hook path.

# Recommended Direction

Implement the work in this order:

1. Add focused tests that define the contract before changing runtime code.
2. Add `skill-invocation-non-canonical` as an enforcement rule with `appliesTo: { tools: ['Skill'], phase: 'pre' }`.
3. Register the rule in `RULE_PRIORITIES` at priority `19`, after `verification-gate-failure` and before `handoff-schema`.
4. Update the Skill fixture expectations to reflect the new first failure for registered framework Skill calls.
5. Add the Task-lane behavior and adapter proofs.
6. Update docs and the `posttool-skill.ts` header comment.
7. Run `bun run hooks:typecheck` and `bun run hooks:verify`.

The guard rule should be deliberately small:

```ts
const rule = {
  id: 'skill-invocation-non-canonical',
  appliesTo: {
    tools: ['Skill'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();
    const skillName = invocation.skillName || '';
    const skill = skillName ? getSkillByName(skillName) : null;

    if (!skill) {
      return result;
    }

    pushBlock(result, 'skill-invocation-non-canonical', ...);
    return result;
  }
};
```

The block message should include the attempted skill name and point to `.claude/workflow/orchestrator/invoke-contract.md`. It should say framework skills must be invoked through `Task` until native `Skill` has proven prompt-injection and spawn-authority parity.

For tests, prefer these concrete surfaces:

- `test-skill-invocation-non-canonical.ts` for direct rule behavior, registry-wide coverage, non-framework pass-through, and `RULE_PRIORITIES` slot.
- `test-library-default-load-enforcement.ts` can be extended for missing `default_load`, missing file, real `write-content`, and real `dev-build-astro`, but force-load, idempotence, principles, and admin no-principles coverage may be clearer in a dedicated `test-library-injection-regressions.ts`.
- A dedicated spawn-gate rule test should cover no gate, untrusted `user_confirmation.proceed`, consumed gate, and one-shot `spawnOverride`.
- `pretool-task-baseline.json` should gain cases that match stdout for `"hookSpecificOutput"`, `"permissionDecision":"allow"`, `"updatedInput"`, and `"BEGIN INJECTED LIBRARIES"`.
- `pretool-task-baseline.json` should also cover the existing `subagent-skill-bypass` path with a real handoff, because text-only detection currently blocks earlier on `handoff-required`.
- `pretool-skill-baseline.json` should keep the non-framework pass-through case, but registered framework Skill cases should expect `skill-invocation-non-canonical` once the new guard priority is installed.
- `test-rule-pipeline-order.ts` should be updated so the ordered subset includes the new guard before `handoff-schema` for `Skill` pre rules and preserves the existing Task schema/contract ordering.

Docs should be updated after the rule/test shape is fixed, so wording can cite the actual rule id and priority behavior. The `posttool-skill.ts` edit should stay comment-only.

# Risks

1. **Guard priority can be technically correct but behaviorally invisible.** If the guard priority is `20` or later, `handoff-schema` can block first for missing or invalid handoff paths. That would leave the new contract partly hidden and make the registry-wide guard tests weaker than intended.

2. **Existing Skill fixtures will become stale by design.** `pretool-skill-baseline.json` currently expects `handoff-missing` and `handoff-invalid` for `test-review-code`. After this issue, those are registered framework Skill invocations through the non-canonical lane, so the expected failure should change to the new rule id.

3. **Rule registration failure can silently skip the new rule unless smoke coverage catches it.** `loadRules()` accepts only ids present in `RULE_PRIORITIES`. The existing engine smoke test already checks count parity, but the new rule needs both a priority entry and a targeted test proving it appears in `getApplicableRules('Skill', 'pre')`.

4. **Alias coverage is easy to miss.** `getSkillByName()` resolves aliases. The guard should intentionally use it, and coverage should include at least one alias if the live registry has one. If no aliases exist, record that the registry-wide loop covers canonical names and the helper behavior is inherited from `getSkillByName()`.

5. **Adapter tests can accidentally inspect the wrong stream.** `writeHookSpecificOutput()` writes JSON to stdout. Block diagnostics are on stderr. Fixture expectations must check stdout for the updated-input allow path and stderr for block paths.

6. **Temporary skill fixtures can leak into the registry.** Existing tests already create temporary `test-*` skills. Any new temp-skill tests must call `invalidateCache()` after setup and cleanup, and must remove temp folders on exit.

7. **Strict typing will be uneven if new tests copy older `any` style.** The repo has existing `any` in hooks and test harnesses, but new rule code can still be typed cleanly with `NormalizedInvocation`, `EnforcementContext`, and `RuleResult`. Keep any looser typing localized to test fixture plumbing when the existing harness requires it.

# Simpler Alternative

The smallest acceptable implementation is docs plus the new guard plus three tests:

- direct rule test proving registered framework Skill calls block and non-framework Skill calls pass;
- priority test proving the guard runs before `handoff-schema`;
- adapter fixture proving `pretool-task.ts` emits `hookSpecificOutput.updatedInput.prompt`.

That alternative is only acceptable as a temporary slice if implementation time is constrained. It does not fully satisfy the current execution brief because it skips the required preservation regressions around library injection, spawn authority, admin no-principles, idempotence, and posttool Task behavior.

# Checklist

- [ ] Create `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`.
- [ ] Use `getSkillByName(invocation.skillName || '')` as the guard's registry-membership check.
- [ ] Add `'skill-invocation-non-canonical': 19` to `RULE_PRIORITIES`.
- [ ] Add tests proving the guard appears in `getApplicableRules('Skill', 'pre')` before `handoff-schema`.
- [ ] Add registry-wide guard coverage over `getSkillRegistry().skills`.
- [ ] Add non-framework Skill pass-through coverage.
- [ ] Update `pretool-skill-baseline.json` registered-framework cases to expect `skill-invocation-non-canonical`.
- [ ] Keep `pretool-skill-baseline.json` non-framework pass-through unchanged.
- [ ] Add `library-injection.appliesTo.tools === ['Task']` and `spawn-gate.appliesTo.tools === ['Task']` tripwires.
- [ ] Add library-injection rule tests for default-load, force-load, principles, admin no-principles, missing library, missing `default_load`, and idempotence.
- [ ] Add spawn-gate rule tests for no gate, untrusted handoff proceed, consumed gate, and one-shot spawn override.
- [ ] Add `pretool-task.ts` fixture coverage for stdout `hookSpecificOutput.updatedInput.prompt`.
- [ ] Add `pretool-task.ts` fixture coverage for block path without updated input.
- [ ] Add `pretool-task.ts` fixture coverage for `subagent-skill-bypass` using a real handoff.
- [ ] Add `posttool-task.ts` fixture coverage for `pending_log_read` and `HALT:` re-arm if existing fixture coverage does not already assert those exact state effects.
- [ ] Update `.claude/workflow/orchestrator.md` to name `Task` as the canonical injectable worker envelope.
- [ ] Update `.claude/workflow/orchestrator/invoke-contract.md` Step 6 to make native `Skill` non-canonical for registered framework skills.
- [ ] Update only the header comment in `.claude/hooks/posttool/posttool-skill.ts`; do not change executable code.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.

## Rebuttal Addendum

Claude's implementation position converges on the same execution shape: dedicated guard rule, registry-keyed blocking, no native-`Skill` carveout, two classes of tripwires, adapter-level fixture coverage, and no runtime change to `posttool-skill.ts`. I agree with the direction and accept several refinements.

First, Claude's `RULE_PRIORITIES` slot `15` is better than my suggested `19`. My core requirement was "after the existing critical blockers, before `handoff-schema`." Slot `15` satisfies that exactly and communicates intent more clearly because it is adjacent to the existing `10-14` critical gate band. The implementation synthesis should name `15` unless a concurrent branch has already claimed it; if that happens, any open `16-19` slot keeps the same ordering semantics.

Second, Claude is right that rule creation and `RULE_PRIORITIES` registration must be treated as one implementation unit. The engine allowlist means an unregistered rule file is silently inactive, while a registered id with no loadable file fails smoke coverage. I would phrase this as "one patch unit" rather than "one commit," since the workflow may not commit during implementation, but the technical constraint is correct: do not leave the rule file and priority map out of sync at any verification checkpoint.

Third, I agree that the existing `test-enforcement-parity.ts` fixture harness should carry the adapter-level cases. My earlier position already pointed at `pretool-task-baseline.json` and sibling fixtures; Claude's proposal to add focused new fixture files is cleaner than overloading the baseline files. The current harness already supports `stdout_contains` and `stdout_matches`, so the canonical Task fixture can assert the `hookSpecificOutput` payload directly without extending the harness.

Fourth, I agree that `test-engine-v2-smoke.ts` and the new `appliesTo.tools === ['Task']` tests guard different failure modes. Keep both. Smoke proves the new guard is registered and loadable; scope tripwires prove the Task-only rules did not get widened.

The one place I would tighten Claude's position is the "docs first" ordering. Docs can be edited first, but the block message should not be stabilized until the actual rule id, priority, and tests exist. The safer implementation sequence is: establish the exact rule id and priority in tests/code, then make the docs and block message cite that concrete contract. This avoids churn where docs and rule wording chase each other.

I would also slightly narrow the priority-ordering assertion. The essential test is that `skill-invocation-non-canonical` appears before `handoff-schema` for `Skill` pre rules and that critical blockers with lower numeric priorities still precede it. A full "same state" behavioral fixture for pending-log or pending-halt is useful only if those rules currently apply to `Skill` invocations in the live engine; the synthesis should avoid inventing an awkward state setup just to prove what the ordered rule list already proves.

Net: adopt Claude's `15` slot, atomic rule-plus-priority change, dedicated fixture files, and explicit smoke/tripwire distinction. Preserve Codex's emphasis that the new guard must be the first framework-Skill contract failure, so existing registered-framework `pretool-skill` fixture cases should change from handoff errors to `skill-invocation-non-canonical`, while non-framework `Skill` passthrough stays unchanged.

## Addendum Log

- 2026-04-24 - Placeholder scaffold created during `consult-issue` Portable Seed Report Import Flow. Implementation phase has not started; waiting for planning synthesis.
- 2026-04-24 - Codex independent implementation position written after reading `implementation/plan.md`, inherited `planning/plan.md`, and live hook/test targets. `implementation/claude.md` was not read for this pass.
- 2026-04-24 - Codex implementation rebuttal written after reading `implementation/plan.md`, inherited `planning/plan.md`, Codex's independent implementation position, and Claude's independent implementation position only. Claude's rebuttal addendum was not read.
