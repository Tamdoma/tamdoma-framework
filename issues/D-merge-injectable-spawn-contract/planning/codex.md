# Position

The planning brief is directionally correct: `Task` should remain the canonical framework skill execution envelope until native `Skill` invocation can prove equal forced-context and authority behavior through tests.

The root contract is not "which Claude Code primitive sounds newer." The root contract is whether every framework skill spawn receives the same non-optional runtime material before execution:

- a validated handoff;
- deterministic library injection;
- deterministic domain-principles injection;
- user spawn authority enforced by hook state, not handoff self-claims;
- post-run log, verification, halt, and progression handling.

The current code only proves that contract for the `Task` lane. `.claude/workflow/orchestrator.md` already describes normal execution as a `Task` subagent with `context: fork`; `.claude/workflow/orchestrator/invoke-contract.md` Step 6 says to invoke through the Task tool. The ambiguity is that the repo also has `pretool-skill.ts` and `posttool-skill.ts`, so a contributor can reasonably mistake those adapters for evidence that native `Skill` is a canonical substitute.

That would be unsafe today. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` applies only to `Task` and returns `result.updatedInput.prompt`. `.claude/hooks/pretool/pretool-task.ts` is the adapter that writes that `updatedInput` back through `hookSpecificOutput`. `.claude/hooks/pretool/pretool-skill.ts` runs enforcement for registered skills, but it has no matching prompt-mutation path. Likewise, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` applies only to `Task`; native `Skill` invocations do not currently consume the intent gate.

So the planning decision should be: `Task` is the canonical injectable worker envelope, native `Skill` is non-canonical for framework skills, and native `Skill` may only become canonical after parity tests prove the same forced-context and gate behavior.

# Recommended Direction

Choose the minimal hardening path:

1. Clarify the docs.

   - Update `.claude/workflow/orchestrator.md` to say `Task` is intentionally the framework's canonical injectable worker envelope.
   - Clarify that `context: fork` describes the forked Task subagent context, not the native `Skill` tool.
   - Update `.claude/workflow/orchestrator/invoke-contract.md` so normal framework skills must be spawned through `Task`.
   - Add a short explanation that the decisive capability is PreToolUse `updatedInput.prompt`, because that is what makes required libraries and principles forced rather than model-dependent.

2. Pin the canonical `Task` path with tests at two levels.

   - Keep direct rule tests around `library-injection`, following `.claude/hooks/tests/test-library-default-load-enforcement.ts`, because they are fast and good at proving exact prompt content.
   - Add hook/fixture tests under `.claude/hooks/tests/harness/fixtures/` and `test-enforcement-parity.ts` coverage for the full `pretool-task.ts` adapter path, because that is where `hookSpecificOutput.updatedInput` must actually be emitted.

3. Enforce the native `Skill` status.

   - Add a pre-execution guard for registered framework skills invoked through native `Skill`.
   - Prefer a dedicated enforcement rule over burying this in `pretool-skill.ts`, because the engine already centralizes tool/phase rules and the guard needs a clear rule id, priority, and test surface.
   - The guard should block with a direct message: framework skills must spawn through `Task` until Skill-tool parity is proven.
   - Leave non-framework `Skill` invocations alone.

4. Keep `posttool-skill.ts`, but document its role precisely.

   - It is useful observational infrastructure for log read, gates, halt, and progression.
   - It must not be presented as proof that native `Skill` has a valid spawn-time context contract.
   - A small header wording change is enough.

5. Make parity an explicit future gate, not a shadow path.

   - If the project later wants native `Skill` to become canonical, require mirrored tests for library injection, force-load, principles, spawn authority, log discipline, verification gates, progression, and halt handling.
   - Until then, do not add fallback behavior that silently tries `Skill` after `Task`, or `Task` after `Skill`.

# Risks

- **Blocking native `Skill` may break existing ad hoc framework-skill users.** That is acceptable if the blocked calls are registered framework skills, because the current native `Skill` lane cannot prove the required injection and authority contract. The error message must point to `invoke-contract.md` so the repair path is clear.
- **A broad guard could accidentally block third-party skills.** The guard must key off `getSkillByName()` registry membership, matching the existing framework-skill detection pattern in `pretool-skill.ts` and `normalize.ts`.
- **Rule ordering matters.** If the guard is added as a rule, `RULE_PRIORITIES` must include it and tests should prove it blocks registered `Skill` invocations before they can be mistaken for valid framework execution. It should not disturb pending-log, checkpoint, halt, user-phase, or verification-gate blocks that intentionally run first.
- **Direct rule tests alone are insufficient.** `library-injection` can return `updatedInput` correctly while `pretool-task.ts` could fail to emit it. The regression suite needs both rule-level and adapter-level coverage.
- **Post-run parity can distract from spawn-time parity.** `posttool-skill.ts` already has meaningful post-run behavior, but that does not solve missing forced prompt context or intent gate consumption before execution. The plan should keep those concerns separate.
- **Manual smoke may be hard to automate in CI.** Treat the manual spawn smoke as extra confidence, not the only acceptance proof. The automated suite must carry the real regression burden.

# Simpler Alternative

The simplest acceptable alternative is documentation plus tests without a new `Skill` guard, but I do not recommend it.

Docs would reduce confusion for careful contributors, and the `Task` regression tests would catch many accidental refactors. They would not stop a native `Skill` call from registered framework skills, though. Because `pretool-skill.ts` currently allows registered framework skills through enforcement when schema checks pass, documentation alone leaves a live weaker lane in the runtime.

The smallest safe plan is therefore docs, `Task` regression tests, and one explicit native-`Skill` guard for registered framework skills. That is still minimal: it does not migrate execution, does not change user workflow, does not add a fallback path, and does not refactor post-run machinery.

# Checklist

Planning should synthesize around this execution contract:

- [ ] Keep `Task` canonical for framework skill execution.
- [ ] Define native `Skill` as non-canonical for registered framework skills until parity is proven.
- [ ] Clarify `.claude/workflow/orchestrator.md` so `context: fork` cannot be read as a native `Skill` endorsement.
- [ ] Clarify `.claude/workflow/orchestrator/invoke-contract.md` Step 6 so framework skill invocation means Task tool plus handoff path.
- [ ] Preserve the existing handoff-first model and user authority gate; do not introduce fallback behavior.
- [ ] Add direct `library-injection` tests for default-load library injection, force-load library injection, domain-principles injection, missing library fail-closed behavior, missing `default_load: true` fail-closed behavior, and idempotence through the injected-library marker.
- [ ] Add `pretool-task.ts` fixture coverage proving `hookSpecificOutput.updatedInput.prompt` is emitted for the canonical lane.
- [ ] Add spawn-gate tests proving a Task handoff without a consumed intent gate blocks, handoff `user_confirmation.proceed: true` does not bypass the gate, a valid consumed gate allows the spawn, and the one-shot spawn override remains user-state based.
- [ ] Add post-run Task coverage proving `outputs.log_path` sets pending log read, verification disposition still runs, phase progression still uses the completed skill and handoff context, and `HALT:` sets pending halt and rearms the spawn gate.
- [ ] Add a registered-framework-skill native `Skill` guard.
- [ ] Add regression coverage proving the guard blocks registered framework skills and still allows non-framework `Skill` calls.
- [ ] Update `posttool-skill.ts` header wording so it is clearly observational infrastructure, not canonical spawn proof.
- [ ] Keep existing `posttool-skill.ts` behavior intact unless a test shows it conflicts with the guard.
- [ ] Verify with `bun run hooks:typecheck`.
- [ ] Verify with `bun run hooks:verify`.

## Rebuttal Addendum

Claude's position converges on the core decision: keep `Task` canonical, treat native `Skill` as non-canonical for registered framework skills until parity is proven, preserve `posttool-skill.ts` as observational infrastructure, and use docs plus tests plus a guard rather than a migration. I agree with that direction.

The useful additions from Claude are:

- Add assertion tests that `library-injection.appliesTo.tools` and `spawn-gate.appliesTo.tools` remain exactly `['Task']`. I agree, as long as these are extra tripwires rather than substitutes for behavior tests. A future refactor can preserve `appliesTo.tools` and still break `updatedInput.prompt`, so the suite still needs prompt-content and adapter-output assertions.
- Prefer real framework skills over synthetic registry stubs where possible. I agree. The strongest tests should exercise `skill-registry.ts`, real frontmatter, real library files, and real principles files. Synthetic skills are still useful for missing-library and missing-`default_load` fail-closed cases because those are easier and safer to construct in temporary test fixtures.
- Preserve the `admin-*` no-principles behavior. I agree. The implementation plan should include an explicit admin/no-principles regression so the issue does not accidentally turn principles ENOENT tolerance into a block.

I would tighten two points before synthesis:

1. **Guard coverage should be registry-wide unless cost proves unreasonable.** Claude suggests one representative registered skill per prefix may be sufficient. I think the safer default is a data-driven test over every registered framework skill name, because the guard's intended rule is not prefix-shaped; it is registry-membership-shaped. A loop over `getSkillRegistry().skills` is cheap, prevents alias/name edge cases from hiding, and proves the actual contract: if the framework registry owns the skill, native `Skill` cannot be the canonical spawn lane. If that becomes too slow or fixture-heavy, then representative-per-prefix coverage is an acceptable fallback, but the planning contract should start with full registry coverage.

2. **Do not carve out a slash-command exception without a concrete separate runtime path.** Claude correctly flags the risk of blocking a user-facing `/skill-name` path if that path is distinct from programmatic framework orchestration. In this repo evidence, the hook surface is `toolName === 'Skill'` plus a registered skill name. If a slash command arrives through that same native `Skill` hook, it has the same injection and spawn-authority gap, so exempting it would reintroduce the weaker lane. The guard should be strict now and only loosen later if a distinct, tested entry point exists with equal or stronger parity.

I also agree with Claude's framing that `posttool-skill.ts` should not be deleted. The issue is not that post-run Skill handling is harmful; the issue is that post-run handling cannot prove pre-run forced context. Synthesis should keep that distinction crisp so implementation changes only the invocation contract and guard rails, not unrelated verification machinery.

Net: Claude's additions improve the plan, but they should be merged as stricter regression tripwires around the same conservative decision, not as a reason to weaken the guard or reduce behavioral proof.

## Addendum Log

- 2026-04-24 - Placeholder scaffold created during `consult-issue` Portable Seed Report Import Flow. Codex independent position was expected next, written from `planning/plan.md` only.
- 2026-04-24 - Codex independent planning position written from `planning/plan.md` and repo inspection of the Task/Skill hook and enforcement surfaces. `planning/claude.md` was not read.
- 2026-04-24 - Codex rebuttal addendum written after reading `planning/plan.md`, Codex's independent position, and Claude's independent position only. Claude's rebuttal addendum was not read.
