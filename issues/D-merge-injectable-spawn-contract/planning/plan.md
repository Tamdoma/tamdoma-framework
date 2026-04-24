# Planning Plan — injectable-spawn-contract

## User Intent Snapshot

**Requested change**
Harden the framework's skill spawn contract so exactly one canonical runtime envelope is used for framework skill execution, and prove it with regression tests. `Task` remains the canonical injectable worker envelope; native `Skill` is formally non-canonical for registered framework skills until parity is proven by tests.

**Outcome sought**
The framework exposes one documented, enforced spawn contract. Every forked framework skill run starts with the required handoff, principles, libraries, authority proof, and post-run verification discipline — regardless of how Claude Code names the underlying execution primitive. Users do not need to understand or choose between two lanes.

**Why this matters now**
`.claude/workflow/orchestrator.md` describes normal execution as `Task` with `context: fork` while the repo also ships `pretool-skill.ts` and `posttool-skill.ts`. Only the `Task` lane has proven forced library and principles injection via `updatedInput.prompt` (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:56`, `spawn-gate.ts:22`). The word `fork` in the orchestrator doc is ambiguous enough that a future contributor could read it as an endorsement to migrate to native `Skill` — which would silently drop deterministic library loading, spawn-authority enforcement, and handoff gating.

**Constraints and exclusions**
- Do not remove `Task` unless native `Skill` invocation can prove equal or stronger forced-context behavior.
- Do not rely on probabilistic model behavior to load libraries.
- Do not require users to choose between `Task` and `Skill`.
- Do not add fallback behavior that silently uses a weaker lane.
- Keep the implementation minimal and focused on orchestration-contract clarity plus regression protection.
- No user-facing workflow complexity may be added.

**Decision trigger**
Planning synthesis has converged. Both consultants agree on direction. The implementation phase may begin once this plan is approved.

## Scope

In scope:

- Documenting that `Task` is intentionally the injectable worker envelope, with the orchestrator doc and invoke contract saying so explicitly and explaining why.
- Preventing framework docs, hooks, or future contributors from treating native `Skill` invocation as canonical before parity is proven.
- Adding regression tests that pin the canonical `Task` path behavior at TWO levels: direct rule tests against `library-injection` and `spawn-gate`, and adapter-level fixture tests against `pretool-task.ts` that prove `hookSpecificOutput.updatedInput.prompt` is actually emitted.
- Adding a dedicated `Skill`-scoped enforcement rule that blocks native `Skill` invocation for any skill present in the framework skill registry.
- Preserving existing `posttool-skill.ts` behavior as shared observational infrastructure, with a header annotation that prevents it from being misread as evidence of a canonical Skill lane.

Out of scope:

- Replacing `Task` with native `Skill` solely because Claude Code supports `context: fork`.
- Increasing the user's visible workflow, commands, or decisions.
- Changing individual skill behavior unrelated to spawn orchestration.
- App-specific fixes or consumer-project cleanup.
- A full migration to the `Skill` tool in this issue.
- A slash-command carveout for the new guard. None of the current code paths demonstrate a separately-entered native `Skill` flow with equal injection + authority parity, so no exception is warranted today.

## Non-goals

- Replacing `Task` with native `Skill` in this issue.
- Adding fallback behavior that silently tries `Skill` after `Task`, or `Task` after `Skill`.
- Changing `posttool-skill.ts` behavior beyond header wording.
- Rewriting unrelated enforcement rules or post-run handling.

## Deliverables

1. Orchestrator doc updates naming `Task` as canonical and explaining why (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`).
2. Two-level regression test suite pinning the `Task` lane:
   - direct rule tests against `library-injection` and `spawn-gate`;
   - adapter-level fixture tests against `pretool-task.ts` asserting `hookSpecificOutput.updatedInput.prompt` is emitted.
3. Dedicated `Skill`-scoped enforcement rule (`appliesTo: { tools: ['Skill'], phase: 'pre' }`) with a clear rule id, a slot in `RULE_PRIORITIES`, and regression coverage that loops over `getSkillRegistry().skills` to prove the guard fires for every registered framework skill name.
4. Header-wording update on `.claude/hooks/posttool/posttool-skill.ts` that marks it as observational infrastructure and cross-references the new guard rule.
5. Synthesized `plan.md` (this file) reflecting one merged checklist.

## Inputs Reviewed

- `issues/P-draft-injectable-spawn-contract.md` — portable seed report imported as pre-planning source material.
- `.claude/workflow/orchestrator.md:7` — runtime contract diagram (`Task` + `context: fork`).
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 names the Task tool as the invocation surface.
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:56` — `appliesTo.tools: ['Task']`; returns `result.updatedInput.prompt`.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:22` — `appliesTo.tools: ['Task']`; consumes intent gate.
- `.claude/hooks/pretool/pretool-task.ts:49` — lifts `updatedInput` into `writeHookSpecificOutput('PreToolUse', …)`.
- `.claude/hooks/pretool/pretool-skill.ts` — runs enforcement for registered skills but has no matching prompt-mutation path and no intent gate consumption.
- `.claude/hooks/posttool/posttool-skill.ts` — log read, verification gates, halt detection, progression; observational only.
- `.claude/hooks/tests/test-library-default-load-enforcement.ts` — precedent for direct rule-level test style.
- `.claude/hooks/tests/harness/fixtures/posttool-task-baseline.json`, `pretool-skill-baseline.json`, `posttool-skill-baseline.json` — fixture patterns for adapter-level coverage.

## Findings

1. **Only `Task` can inject required context today.** `library-injection` returns `result.updatedInput.prompt`, which `pretool-task.ts` propagates via `writeHookSpecificOutput('PreToolUse', { permissionDecision: 'allow', updatedInput: … })`. Claude Code's Skill tool has no documented mechanism for a PreToolUse hook to mutate the forked skill worker's loaded content the same way. Without that, native `Skill` cannot match the `Task` lane's determinism.
2. **`spawn-gate` is Task-only; `pretool-skill.ts` does not consume the intent gate.** A native `Skill` invocation of a framework skill would route through validation only, silently bypassing user spawn authority.
3. **`posttool-skill.ts` is useful but not proof of parity.** It covers log read, verification gates, halt detection, and progression — all valuable. But post-run observation cannot compensate for missing pre-run forced context or missing pre-run authority.
4. **The phrase `context: fork` is the root of the ambiguity.** It describes a `Task` property but can be misread as an instruction to prefer native `Skill`. The fix is docs + tests + a guard rail, not a migration.
5. **No test pins current Task-lane guarantees today.** A future refactor dropping `updatedInput.prompt` or widening `appliesTo.tools` would pass CI silently. The deterministic-context promise is currently protected only by author attention.
6. **Direct rule tests are necessary but not sufficient.** A rule can correctly return `updatedInput` while the adapter silently drops it on the floor. Full protection requires rule-level AND adapter-level tests.
7. **Guard coverage is registry-membership-shaped, not prefix-shaped.** Looping over `getSkillRegistry().skills` is the correct scope; a representative-per-prefix sample would miss alias and name edge cases.
8. **No slash-command carveout is warranted today.** The native `Skill` hook surface is identified by `toolName === 'Skill'` plus a registered skill name. Any route arriving through that same surface has the same injection and spawn-authority gap. Exempting a hypothetical route would reintroduce the weaker lane.

## Judge Synthesis

Both independent positions converge on the same decision: `Task` stays canonical, native `Skill` is non-canonical for registered framework skills until parity is proven, and the remedy is documentation clarifications plus a two-layer regression suite plus a dedicated guard rule. Both rebuttal addendums acknowledge that convergence and work only on refinements. There is no unresolved direction fork.

Resolved refinements, ordered by where the evidence supported one side or a merge:

1. **Test layering — Merged / Codex-led.** Codex insists on rule-level AND adapter-level tests as independent bullets; Claude had argued this defensively under Risks. The merged plan adopts Codex's explicit split because the adapter-level check is the only thing that catches a future refactor that preserves rule output but drops `writeHookSpecificOutput`.
2. **Guard shape — Codex.** A dedicated enforcement rule with a named id and a `RULE_PRIORITIES` slot beats an inline check in `pretool-skill.ts`, because the engine already centralizes tool/phase rules and an inline check hides from the registry future contributors read first.
3. **Guard coverage — Codex.** Registry-wide coverage (loop over `getSkillRegistry().skills`) is the right default because the guard's contract is registry-membership-shaped. Representative-per-prefix is a fallback only if cost proves unreasonable, which the small registry size makes unlikely.
4. **Slash-command carveout — Codex.** No carveout. Both positions agreed the guard should fail closed; Codex's reasoning is decisive: the same `toolName === 'Skill'` surface has the same injection/authority gap regardless of how it was entered. Loosening later requires a distinct, tested parity path, not a hand-waved exception.
5. **Manual smoke — Codex.** Supplementary / recommended, not acceptance. Automated suite carries the acceptance burden.
6. **`appliesTo.tools === ['Task']` assertion test — Claude.** Kept as an extra self-enforcing tripwire alongside the behavior tests, not instead of them. One line of test, one line of assertion; it catches a class of refactor that preserves behavior tests' inputs but breaks their assumption that the rule scope has not been widened.
7. **admin-`*` / no-principles preservation — Claude.** Explicitly named as a dedicated regression case so a future tightening of `library-injection.ts:146`'s ENOENT handling cannot silently block admin skills.
8. **Real framework skills over synthetic stubs — Merged.** Positive-case tests should exercise real registry entries, real library files, and real principles files. Synthetic fixtures are acceptable only for fail-closed cases (missing library, missing `default_load: true`) where constructing the failure in a real skill would be destructive.
9. **`posttool-skill.ts` disposition — Merged.** Preserved entirely; only its header wording changes so a future contributor cannot mistake its existence for evidence of a canonical Skill lane. The cross-reference should name the new guard rule.

## Decision

Adopt spawn-contract hardening with the following concrete commitments, in this order:

1. **Docs.** Update `.claude/workflow/orchestrator.md` and `.claude/workflow/orchestrator/invoke-contract.md` so `Task` is named as the canonical injectable worker envelope, explain that `context: fork` refers to the Task subagent's forked context (not native `Skill`), and explicitly cite PreToolUse `updatedInput.prompt` as the reason.
2. **Task-lane tests (two levels).** Direct rule tests for `library-injection` and `spawn-gate`; adapter-level fixture tests for `pretool-task.ts` proving `hookSpecificOutput.updatedInput.prompt` is emitted. Plus a cheap `appliesTo.tools === ['Task']` assertion test.
3. **Dedicated `Skill`-scoped guard rule.** New enforcement rule file under `.claude/hooks/infrastructure/enforcement/rules/` with `appliesTo: { tools: ['Skill'], phase: 'pre' }`, keyed off `getSkillByName()` registry membership, named id, added to `RULE_PRIORITIES`. Regression coverage loops over `getSkillRegistry().skills` and also asserts non-framework `Skill` calls still pass.
4. **Priority ordering test.** Pin the guard's `RULE_PRIORITIES` slot so it fires before any less specific block, and does not displace pending-log, checkpoint, halt, user-phase, or verification-gate blocks that intentionally run first.
5. **`posttool-skill.ts` header annotation.** Mark as observational infrastructure; cross-reference the new guard rule. Do not change its runtime behavior.
6. **Preservation tests.** Named regressions for admin-`*` no-principles ENOENT tolerance, `BEGIN INJECTED LIBRARIES` idempotence, `spawn-override` one-shot, and the existing baseline fixtures.
7. **Verification.** `bun run hooks:typecheck` and `bun run hooks:verify` both pass. Manual orchestrator smoke is supplementary.

## Dependencies

- `.claude/hooks/tests/harness/` fixture format (see `posttool-task-baseline.json`, `pretool-skill-baseline.json`, `posttool-skill-baseline.json`).
- `.claude/hooks/tests/test-library-default-load-enforcement.ts` — direct rule test precedent.
- `.claude/hooks/tests/test-enforcement-parity.ts` — adapter-level test precedent (referenced by Codex).
- `skill-registry.ts` — `getSkillByName`, `getSkillLibraries`, registry iteration surface for registry-wide coverage.
- `RULE_PRIORITIES` definition in the enforcement engine — must be updated to slot the new guard rule.
- No external dependency changes expected.

## Detailed Checklist

### A. Contract documentation

- [ ] `.claude/workflow/orchestrator.md`: add an explicit paragraph naming `Task` as the framework's canonical injectable worker envelope. Cite `library-injection.ts` + `pretool-task.ts` + PreToolUse `updatedInput` as the mechanism.
- [ ] `.claude/workflow/orchestrator.md`: clarify that `context: fork` refers to the Task subagent's forked context, not an endorsement of native `Skill`.
- [ ] `.claude/workflow/orchestrator.md`: add a short "Why Task, not Skill" note cross-referencing `invoke-contract.md`.
- [ ] `.claude/workflow/orchestrator/invoke-contract.md`: Step 6 language must make framework skill invocation mean Task tool + handoff path; native `Skill` invocation of a registered framework skill is non-canonical until parity is proven.

### B. `Task` lane rule-level regression proofs

- [ ] `library-injection` — default-load: a skill with `libraries.required[]` declaring `default_load: true` produces `result.updatedInput.prompt` containing the `BEGIN INJECTED LIBRARIES` marker and every declared library's content. Follow the pattern in `test-library-default-load-enforcement.ts`.
- [ ] `library-injection` — force-load: `handoff.libraries.force_load[]` paths are merged in, deduped against default-load, and tagged `(force_load)` in the injected prompt.
- [ ] `library-injection` — principles: assert `## Domain Principles` section appears with the matching `principles-<prefix>.md` content for a skill whose prefix has a principles file.
- [ ] `library-injection` — fail-closed on missing library: required library file missing produces `pushBlock('library-injection-missing', …)` and no `updatedInput`.
- [ ] `library-injection` — fail-closed on missing `default_load`: `libraries.required` without `default_load: true` produces `pushBlock('library-default-load-required', …)`.
- [ ] `library-injection` — idempotence: a prompt already containing `BEGIN INJECTED LIBRARIES` is not re-injected; produces `library-already-injected` notice.
- [ ] `library-injection` — admin preservation: a skill whose prefix has no principles file (e.g. `admin-project-status`) does not block; principles ENOENT is tolerated (`library-injection.ts:146`).
- [ ] `spawn-gate` — block without gate: a Task call for a framework skill without a pre-issued intent gate blocks with `spawn-confirmation-required`.
- [ ] `spawn-gate` — handoff cannot self-authorize: a handoff containing `user_confirmation.proceed: true` without a `consumeIntentGate` success still blocks.
- [ ] `spawn-gate` — pass with consumed gate: a Task call whose intent gate has been consumed via `consumeIntentGate` passes.
- [ ] `spawn-gate` — `spawnOverride` one-shot: a preset spawn override consumes once via `clearSpawnOverride()` and does not persist.

### C. `Task` lane adapter-level fixture proofs

- [ ] `pretool-task.ts` — emits `hookSpecificOutput.updatedInput.prompt`: fixture test proving the adapter propagates the rule's `updatedInput` via `writeHookSpecificOutput('PreToolUse', { permissionDecision: 'allow', updatedInput })`.
- [ ] `pretool-task.ts` — exit path on block: fixture test proving that when the engine returns a block, `pretool-task.ts` exits via `exitBlock()` without emitting `updatedInput`.
- [ ] `pretool-task.ts` — subagent-type guard: a framework-skill Task invocation using a disallowed `subagent_type` is rejected with the existing `subagent-skill-bypass` error (preserve current behavior, `pretool-task.ts:30`).
- [ ] `posttool-task.ts` — `pending_log_read` from `handoff.outputs.log_path`: fixture asserts the pending log read is set and verification gates evaluate for the claimed phase.
- [ ] `posttool-task.ts` — `HALT:` re-arm: fixture asserts that a Task output containing `HALT:` sets `pending_halt` and re-arms the spawn gate via `setSpawnGate(skill, 'halt')`.

### D. Self-enforcing tripwire tests

- [ ] Assert `library-injection` rule's `appliesTo.tools` strictly equals `['Task']`.
- [ ] Assert `spawn-gate` rule's `appliesTo.tools` strictly equals `['Task']`.

### E. `Skill` lane guard rule (new)

- [ ] Create a new enforcement rule file under `.claude/hooks/infrastructure/enforcement/rules/` (suggested id: `skill-invocation-non-canonical` or similar). `appliesTo: { tools: ['Skill'], phase: 'pre' }`. Keys off `getSkillByName(skillName)` registry membership.
- [ ] Block message must cite `invoke-contract.md`, state that framework skills must spawn through `Task` until Skill-tool parity is proven, and include the attempted skill name.
- [ ] Register the rule in `RULE_PRIORITIES` with a slot that fires before any less specific block but does not displace pending-log, checkpoint, halt, user-phase, or verification-gate blocks.
- [ ] Regression test: loop over `getSkillRegistry().skills` and assert the guard blocks every registered framework skill name.
- [ ] Regression test: a synthetic non-framework skill name passes the guard (no block).
- [ ] Priority-ordering test: given a simultaneous condition where multiple blocks could fire, the guard's block wins for a registered framework skill `Skill` invocation.

### F. `posttool-skill.ts` observational annotation

- [ ] Update the header comment block to state explicitly: "Observational infrastructure only. Does not establish a canonical Skill spawn lane. See `invoke-contract.md` and the `skill-invocation-non-canonical` guard rule." Leave runtime behavior unchanged.

### G. Preservation constraints (must not regress)

- [ ] `library-injection` idempotence via `BEGIN INJECTED LIBRARIES` marker still holds.
- [ ] `spawn-override` one-shot escape hatch still works.
- [ ] `admin-*` skills (no principles file expected) still spawn without injection noise; `principles-admin.md` ENOENT tolerated (`library-injection.ts:146`).
- [ ] `posttool-task.ts` / `posttool-skill.ts` verification gate evaluation is not duplicated or skipped.
- [ ] Existing baseline fixtures under `.claude/hooks/tests/harness/fixtures/` still pass.

### H. Verification

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes, including all new regression tests.
- [ ] Supplementary (recommended, not required): manual orchestrator smoke — spawn a framework skill and confirm the injected block appears in a captured Task prompt.

## Acceptance Criteria

- The framework has one documented canonical runtime contract for framework skill execution, and the contract explains why `Task` is used.
- Rule-level regression tests prove default-load libraries, force-loaded libraries, and domain principles are injected; fail-closed cases block with the expected rule ids.
- Adapter-level fixture tests prove `pretool-task.ts` actually emits `hookSpecificOutput.updatedInput.prompt` on the canonical path.
- Regression tests prove user spawn authority cannot be bypassed by handoff contents alone, and that `spawn-override` remains a one-shot user-state mechanism.
- Regression tests prove `posttool-task.ts` still handles `pending_log_read`, verification gates, progression, and `HALT:` re-arm.
- A dedicated `Skill`-scoped guard rule blocks every registered framework skill name, does not block non-framework `Skill` calls, and has a pinned `RULE_PRIORITIES` slot covered by an ordering test.
- `library-injection.appliesTo.tools` and `spawn-gate.appliesTo.tools` are asserted to strictly equal `['Task']`.
- `admin-*` no-principles ENOENT tolerance is covered by a named regression.
- `posttool-skill.ts` header explicitly identifies itself as observational infrastructure and cross-references the new guard rule.
- `bun run hooks:typecheck` and `bun run hooks:verify` both pass.
- No user-facing workflow complexity is added.

## Done Means

- `orchestrator.md` and `invoke-contract.md` clearly say `Task` is canonical and why.
- The regression suite fails loudly if a future refactor (a) drops `updatedInput.prompt`, (b) stops `pretool-task.ts` from emitting `hookSpecificOutput`, (c) widens `library-injection` or `spawn-gate` `appliesTo.tools`, (d) lets a framework skill spawn through `Skill` without the guard firing, (e) tightens ENOENT handling in a way that breaks `admin-*` skills, or (f) changes `RULE_PRIORITIES` so the guard no longer fires in the right slot.
- A new contributor reading the orchestrator doc cannot reasonably conclude that migrating to `Skill` is a clean swap.
- `posttool-skill.ts` continues to observe Skill invocations where they legitimately occur (non-framework cases) while framework-skill Skill invocations are refused at pre-tool time.

## Addendum Log

- 2026-04-24 — Imported from `issues/P-draft-injectable-spawn-contract.md` (portable seed report) via `consult-issue` Portable Seed Report Import Flow. Translated into canonical planning brief structure.
- 2026-04-24 — Claude's initial independent planning position written.
- 2026-04-24 — Codex's initial independent planning position written (recorded in `codex.md` log).
- 2026-04-24 — Claude's rebuttal addendum written against Codex's independent position.
- 2026-04-24 — Codex's rebuttal addendum written against Claude's independent position (recorded in `codex.md` log).
- 2026-04-24 — Planning synthesis: both positions converged on direction; synthesis absorbed Codex's sharper framings on two-level testing, dedicated guard rule, `RULE_PRIORITIES` ordering, registry-wide guard coverage, no slash-command carveout, and manual-smoke supplementary status; absorbed Claude's additional tripwire tests on `appliesTo.tools === ['Task']`, admin-`*` no-principles preservation, and the preference for real framework skills in positive cases. No unresolved decision fork.
