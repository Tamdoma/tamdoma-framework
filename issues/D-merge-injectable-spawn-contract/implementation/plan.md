# Implementation Plan — injectable-spawn-contract

## Inherited Intent Snapshot

**Requested change**
Execute the approved spawn-contract hardening from the synthesized `planning/plan.md`: docs clarifications, a two-level `Task`-lane regression suite, a new dedicated `Skill`-scoped guard rule registered in `RULE_PRIORITIES`, a `pretool-skill-baseline.json` fixture update so registered-framework `Skill` calls now fail on the new guard rather than on `handoff-schema`, `posttool-skill.ts` header annotation, and preservation tripwires — all without introducing a user-facing workflow change.

**Execution outcome sought**
After merge: `.claude/workflow/orchestrator.md` and `.claude/workflow/orchestrator/invoke-contract.md` explicitly name `Task` as the canonical injectable worker envelope and explain why; `bun run hooks:typecheck` and `bun run hooks:verify` both pass; the test suite fails loudly if any pinned behavior drifts; a new registry-membership-keyed guard rule blocks every registered framework skill from spawning through native `Skill` while leaving non-framework `Skill` calls untouched and fires before `handoff-schema` so the first failure message names the tool-lane violation.

**Why this implementation matters now**
The deterministic-context promise for framework skill spawns rests on one mechanism: PreToolUse `updatedInput.prompt` on a `Task` spawn, propagated by `pretool-task.ts` via `writeHookSpecificOutput`. No test pins that mechanism today. The `pretool-skill.ts` / `posttool-skill.ts` hooks can be misread as evidence of a canonical Skill lane, so a future contributor could rationalize a migration that would silently drop forced library loading, forced principles loading, and user spawn authority. The approved plan hardens the contract before that misreading becomes a regression.

**Constraints and exclusions**
- Do not remove `Task`.
- Do not migrate to native `Skill` in this issue.
- Do not rely on probabilistic model behavior to load libraries.
- Do not add fallback behavior that silently uses a weaker lane.
- Do not carve out a user-facing slash-command exception to the new guard today.
- Do not change `posttool-skill.ts` runtime behavior; only its header comment.
- Do not increase the user's visible workflow, commands, or decisions.

**Complexity posture**
Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Match the style of `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` and `spawn-gate.ts` for the new guard rule, the style of `.claude/hooks/tests/test-library-default-load-enforcement.ts` for rule-level tests, and the fixture-harness style under `.claude/hooks/tests/harness/fixtures/` consumed by `test-enforcement-parity.ts` for adapter-level tests.

**Execution trigger**
Planning plan synthesized and approved 2026-04-24. Implementation plan synthesized 2026-04-24 with both consultant independent positions and rebuttal addendums. Issue root transitions to `I-synth-injectable-spawn-contract` after synthesis, and to `I-ready-injectable-spawn-contract` once approval makes the plan execution-ready.

## Implementation Scope

Inherited and refined from `planning/plan.md` synthesis plus implementation-consultant convergence:

1. Update orchestrator runtime docs (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`) to name `Task` as canonical and explain `context: fork` refers to the Task subagent's forked context.
2. Add direct rule-level tests for `library-injection` and `spawn-gate`, split across two files for scope clarity: minimally extend `.claude/hooks/tests/test-library-default-load-enforcement.ts` for the tightly-related fail-closed cases it already owns; add a new `.claude/hooks/tests/test-library-injection-regressions.ts` for force-load, principles, admin no-principles, and idempotence; add a dedicated `.claude/hooks/tests/test-spawn-gate-rule.ts` for `spawn-gate` coverage.
3. Add adapter-level fixture tests consumed by `.claude/hooks/tests/test-enforcement-parity.ts` (the existing harness supports `stdout_contains` / `stdout_matches`; no harness extension required). New fixtures target `hookSpecificOutput.updatedInput.prompt` on the canonical path and block-path state effects.
4. Update the existing `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` so registered-framework cases (e.g. `test-review-code`) expect `skill-invocation-non-canonical` instead of `handoff-missing` / `handoff-invalid`; keep non-framework `Skill` pass-through cases unchanged.
5. Add self-enforcing tripwire tests asserting `library-injection.appliesTo.tools` and `spawn-gate.appliesTo.tools` strictly equal `['Task']`.
6. Create `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` with `appliesTo: { tools: ['Skill'], phase: 'pre' }`, keyed off `getSkillByName()` truthy. Register the id in `RULE_PRIORITIES` at slot `19`. The rule file and the priority entry must land as one patch unit at every verification checkpoint.
7. Add regression coverage that loops over `getSkillRegistry().skills` and asserts the guard fires for every registered framework skill; a separate case asserts a synthetic non-framework skill passes; a third case asserts the ordered rule list from `getApplicableRules('Skill', 'pre')` places `skill-invocation-non-canonical` before `handoff-schema`. If the live registry has aliases, include at least one alias case; otherwise record that alias resolution is inherited from `getSkillByName()`.
8. Update `.claude/hooks/posttool/posttool-skill.ts` header comment to mark it observational infrastructure only and cross-reference the new guard rule. Do not change runtime behavior.
9. Add named preservation regressions: admin-`*` no-principles ENOENT tolerance, `BEGIN INJECTED LIBRARIES` idempotence, `spawn-override` one-shot behavior.

## Non-goals

- No changes to the `Task` runtime invocation path itself.
- No new user-facing commands or workflow steps.
- No migration of framework skills to the Skill tool.
- No changes to `posttool-skill.ts` runtime logic.
- No fallback lane that silently retries `Task` after `Skill` or vice versa.
- No slash-command carveout in the new guard.
- No synthetic "same-state" fixture inventing a pending-log + Skill scenario to prove priority ordering. The ordered-rule-list assertion already proves what matters; pending-log / pending-halt apply to state conditions that do not currently arise for Skill pre-tool evaluation.
- No harness extension to `test-enforcement-parity.ts`; the existing `stdout_contains` / `stdout_matches` matchers suffice.

## Deliverables

1. **Docs** — two updated markdown files:
   - `.claude/workflow/orchestrator.md`
   - `.claude/workflow/orchestrator/invoke-contract.md`
2. **Tests** — new files under `.claude/hooks/tests/`:
   - minimal extension of `test-library-default-load-enforcement.ts` for fail-closed cases tightly related to its existing scope
   - new `test-library-injection-regressions.ts` for force-load, principles, admin no-principles, idempotence
   - new `test-spawn-gate-rule.ts` for spawn-gate no-gate / proceed-cannot-bypass / consumed-gate / one-shot override
   - new `test-task-lane-scope-tripwires.ts` for `appliesTo.tools === ['Task']` asserts
   - new `test-skill-invocation-guard.ts` for registry-wide guard coverage, non-framework pass-through, and the `getApplicableRules('Skill', 'pre')` ordered-list check
3. **Fixtures** — new JSON files under `.claude/hooks/tests/harness/fixtures/`:
   - `pretool-task-contract-canonical.json` (asserts `hookSpecificOutput.updatedInput.prompt` contains `BEGIN INJECTED LIBRARIES` via stdout matchers)
   - `pretool-task-contract-block-no-emit.json` (stderr block; stdout does not contain `hookSpecificOutput`)
   - `pretool-task-contract-subagent-bypass.json` (uses a real valid handoff; only `subagent_type` is disallowed)
   - (only if missing from `posttool-task-baseline.json`) `posttool-task-contract-pending-log.json`
   - (only if missing from `posttool-task-baseline.json`) `posttool-task-contract-halt-rearm.json`
4. **Updated fixture** — `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json`:
   - registered-framework cases change expected failure to `skill-invocation-non-canonical`
   - non-framework `Skill` pass-through cases unchanged
5. **New enforcement rule + priority registration (one patch unit)**:
   - `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`
   - `.claude/hooks/infrastructure/enforcement/engine.ts` — add `'skill-invocation-non-canonical': 19,` to `RULE_PRIORITIES`
6. **`posttool-skill.ts`** — header-comment update only.
7. **No new user-facing skills, no new hooks, no new commands.**

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Silent drop on rule registration.** The engine allowlist at `engine.ts:48` silently drops rules whose `id` is not in `RULE_PRIORITIES` (`engine.ts:73`). Mitigated by (a) treating rule-file creation + `RULE_PRIORITIES` entry as one patch unit at every verification checkpoint, and (b) `test-engine-v2-smoke.ts:55–79` count-equality + every-id-loads assertion catching drift in CI.
- **Priority-slot collision from a concurrent branch.** Slot `19` is claimed in this plan. Another in-flight change could claim the same slot. Low probability; if it happens at merge time, slots `15–18` remain open with equivalent `< 20` ordering semantics. Do not re-open the priority-band discussion at merge — pick the lowest open slot in `15–18`.
- **Stale `pretool-skill-baseline.json` expectations.** Without updating the baseline in the same change that registers the guard, `bun run hooks:verify` fails on existing fixture cases because the guard at slot `19` now fires before `handoff-schema` at slot `20`. Mitigated by treating the baseline update as part of the same patch unit as the rule + registration.
- **Adapter-test framing trap — wrong stream inspected.** `writeHookSpecificOutput()` writes JSON to stdout; block diagnostics write to stderr. A fixture whose `expected` assertions target the wrong stream would pass while behavior is silently broken. Each new fixture's `expected` must encode the correct stream: `updatedInput.prompt` assertions via `stdout_contains` / `stdout_matches`; block-path assertions via stderr matchers.
- **Adapter-test framing trap — `subagent-skill-bypass` masked by earlier block.** `pretool-task.ts` evaluates `handoff-required` before reaching the `subagent-skill-bypass` check. A text-only fixture would block earlier on `handoff-required` and produce a test that passes for the wrong reason. Mitigated by writing `pretool-task-contract-subagent-bypass.json` with a real valid handoff and only `subagent_type` set to a disallowed value.
- **Temp-skill registry cache leakage.** Tests that create temporary `test-*` skills must call `invalidateCache()` after setup (so `getSkillByName()` resolves against the new state) and remove the temp folders on exit. Failure leaks synthetic skills into subsequent test runs.
- **Admin-`*` ENOENT tolerance regression.** The branch at `library-injection.ts:146` must stay reachable. The named admin-`*` no-principles case in `test-library-injection-regressions.ts` guards it. Any refactor of the principles-read flow must still route ENOENT specifically to the tolerant branch.
- **Fixture duplication with `posttool-task-baseline.json`.** Before adding new `posttool-task-contract-*.json` fixtures, inspect the baseline to confirm the state effects (`pending_log_read` set, `HALT:` re-arm) are not already asserted. If they are, skip the new fixtures. If the baseline's `expected` only checks exit code or broad stdout, add the new fixtures with precise state-effect matchers.
- **Guard scoping too broad or too narrow.** The guard keys off `getSkillByName(skillName)` truthy, consistent with existing `isTamdomaSkill` usage. `getSkillByName()` resolves aliases, so alias handling is inherited. Registry-wide loop coverage catches canonical-name regressions; if the live registry has aliases, include at least one alias case.
- **Registry-iteration coupling to on-disk skill count.** The loop over `getSkillRegistry().skills` iterates dynamically; adding or removing framework skills will change the assertion count. That is a feature, not a bug. Do not hard-code a count.
- **`posttool-skill.ts` header edit triggering doc-tooling drift.** Confirm the file's top-of-file JSDoc has no `@module` / `@packageDocumentation` / TypeDoc directives consumed downstream before rewriting it. If it does, constrain the edit to an inline annotation below the existing JSDoc rather than replacing it.

## Ordered Execution Structure

### Step 1 — Docs (draft with pinned values)

1.1. Edit `.claude/workflow/orchestrator.md`: add a paragraph naming `Task` canonical, explain PreToolUse `updatedInput.prompt` is the mechanism, clarify `context: fork` refers to Task subagent fork. Cross-reference `invoke-contract.md`.
1.2. Edit `.claude/workflow/orchestrator/invoke-contract.md`: make Step 6 language explicit that framework skill invocation means Task tool + handoff path; native `Skill` invocation of a registered framework skill is non-canonical until parity is proven; cite the rule id `skill-invocation-non-canonical` and priority slot `19`.
1.3. Docs are drafted with the pinned rule id and priority slot. Final prose stabilization happens after Step 5 lands (see Step 8) so any last-minute wording adjustments are reflected in docs against implemented code, not against speculation.

### Step 2 — Self-enforcing tripwire tests

2.1. Add `test-task-lane-scope-tripwires.ts`: assert `require(...library-injection).default.appliesTo.tools` deep-equals `['Task']`.
2.2. Same file: assert `require(...spawn-gate).default.appliesTo.tools` deep-equals `['Task']`.

### Step 3 — Rule-level regression tests

3.1. Minimally extend `test-library-default-load-enforcement.ts` to add:
- fail-closed on missing required library file → `pushBlock('library-injection-missing', …)`, no `updatedInput`.
- fail-closed on `libraries.required` missing `default_load: true` → `pushBlock('library-default-load-required', …)`.

3.2. Create `test-library-injection-regressions.ts`:
- default-load emit: `BEGIN INJECTED LIBRARIES` marker + each declared library's content in `result.updatedInput.prompt` (prefer a real framework skill like `dev-build-astro`).
- `handoff.libraries.force_load[]` merged, deduped against default-load, tagged `(force_load)`.
- principles injection for a prefix that has a principles file (e.g. `design-*` or `dev-*`): `## Domain Principles` section with `principles-<prefix>.md` content.
- admin-`*` no-principles: ENOENT tolerated at `library-injection.ts:146`; no block.
- idempotence: prompt already containing `BEGIN INJECTED LIBRARIES` not re-injected; `library-already-injected` notice fires.

3.3. Create `test-spawn-gate-rule.ts`:
- no intent gate consumed: blocks with `spawn-confirmation-required`.
- handoff `user_confirmation.proceed: true` without `consumeIntentGate` success: still blocks.
- consumed gate via `consumeIntentGate`: passes.
- `spawnOverride` one-shot: preset override consumed once via `clearSpawnOverride()`; second spawn without a new override blocks.

### Step 4 — Adapter-level fixtures

4.1. Add `pretool-task-contract-canonical.json`: expects `hookSpecificOutput.permissionDecision: 'allow'` AND `updatedInput.prompt` containing `BEGIN INJECTED LIBRARIES` via `stdout_contains` / `stdout_matches`. Uses a real framework skill with declared libraries.
4.2. Add `pretool-task-contract-block-no-emit.json`: handoff missing required field → block exit; stdout does NOT contain `hookSpecificOutput`; stderr contains the block diagnostic.
4.3. Add `pretool-task-contract-subagent-bypass.json`: real valid handoff; `subagent_type` set to a disallowed value → `subagent-skill-bypass` block on stderr; no `hookSpecificOutput` on stdout.
4.4. Inspect `posttool-task-baseline.json`. If `pending_log_read` state-effect assertion is missing, add `posttool-task-contract-pending-log.json`.
4.5. Inspect `posttool-task-baseline.json`. If `HALT:` → `pending_halt` + `setSpawnGate(skill, 'halt')` state-effect assertion is missing, add `posttool-task-contract-halt-rearm.json`.

### Step 5 — New Skill guard rule + priority registration (one patch unit)

5.1. Create `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`:
- `id: 'skill-invocation-non-canonical'`
- `appliesTo: { tools: ['Skill'], phase: 'pre' as const }`
- keyed off `getSkillByName(invocation.skillName || '')` truthy
- on match: `pushBlock(result, 'skill-invocation-non-canonical', <message>)`
- block message includes the attempted skill name, references `.claude/workflow/orchestrator/invoke-contract.md` by filename + rule id (not verbatim doc prose), states "Framework skills must spawn through the Task tool until Skill-tool injection and authority parity is proven."
- does not emit `updatedInput` on block.

5.2. In the same patch unit, add `'skill-invocation-non-canonical': 19,` to `RULE_PRIORITIES` in `.claude/hooks/infrastructure/enforcement/engine.ts:23`.

5.3. In the same patch unit, update `pretool-skill-baseline.json`: registered-framework cases (e.g. `test-review-code`) change expected failure from `handoff-missing` / `handoff-invalid` to `skill-invocation-non-canonical`. Keep the non-framework `Skill` pass-through case unchanged.

### Step 6 — Guard regression coverage

6.1. Create `test-skill-invocation-guard.ts`:
- Loop over `getSkillRegistry().skills`: for each, invoke the guard against a `Skill` tool call with that `skillName`. Assert block with id `skill-invocation-non-canonical`.
- If the live registry has aliases, include at least one alias case. If not, record that alias resolution is inherited from `getSkillByName()`.
- Synthetic non-framework skill name (e.g. `'not-a-framework-skill'`): passes the guard with no block. This test creates a temporary skill registration ONLY if needed; if a simpler non-registered name suffices, skip the temp-skill path.
- Any test case that creates temporary `test-*` skills must call `invalidateCache()` after setup and must remove the temp folder on exit.
- Ordered-rule-list assertion: `getApplicableRules('Skill', 'pre')` returns a list where `skill-invocation-non-canonical` appears before `handoff-schema`. Use the `assertOrderedSubset` helper from `test-rule-pipeline-order.ts` or an equivalent inline helper. Do not invent a synthetic same-state fixture to prove what the ordered list already proves.

### Step 7 — posttool-skill.ts header annotation

7.1. Confirm `.claude/hooks/posttool/posttool-skill.ts` top-of-file JSDoc has no TypeDoc directives consumed downstream. If clear, rewrite the block to include the sentence: "Observational infrastructure only. Does not establish a canonical Skill spawn lane. See `.claude/workflow/orchestrator/invoke-contract.md` and the `skill-invocation-non-canonical` guard rule."
7.2. If TypeDoc directives are present, append the annotation as an inline comment below the JSDoc.
7.3. Do not modify any executable line.

### Step 8 — Docs final wording stabilization

8.1. Re-read the docs from Step 1 against the now-implemented rule id, priority slot, and block message text. Adjust any wording that drifted during implementation.
8.2. Confirm the block message in `skill-invocation-non-canonical.ts` cites filename + rule id only, not verbatim doc prose. This keeps future doc-prose edits from cascading into rule edits.

### Step 9 — Verification

9.1. `bun run hooks:typecheck` passes.
9.2. `bun run hooks:verify` passes — includes `test-engine-v2-smoke.ts` (rule count equality + every-id-loads), the two new rule-level test files, `test-enforcement-parity.ts` against the new and updated fixtures, `test-skill-invocation-guard.ts`, and `test-task-lane-scope-tripwires.ts`.
9.3. All five existing baseline fixtures still pass (with `pretool-skill-baseline.json` registered-framework expectations updated per Step 5.3).
9.4. Supplementary (recommended, not gating): manual orchestrator smoke — spawn a framework skill through the orchestrator and inspect the captured Task prompt for the injected `BEGIN INJECTED LIBRARIES` block.

## Review Addendum

- Last review date: 2026-04-24
- Checked by agent: Codex
- Checker LLM: Codex GPT-5 coding agent; exact model variant not exposed in session
- Addendum authored by: Codex
- Issue state: D-merge-injectable-spawn-contract
- Summary: No findings. The staged implementation satisfies the plan, the repaired posttool state-effect coverage is in place, and `bun run hooks:verify` passes.

### Fix Checklist

- [x] No fixes required; issue is merge-ready.

## Regression Checklist

- [x] `bun run hooks:typecheck`
- [x] `bun run hooks:verify`
- [x] `test-engine-v2-smoke.ts` rule count equality + every-id-loads asserts pass with new guard registered.
- [x] All baseline fixtures under `.claude/hooks/tests/harness/fixtures/` still pass with `pretool-skill-baseline.json` registered-framework cases updated to expect `skill-invocation-non-canonical`.
- [x] Non-framework `Skill` pass-through case in `pretool-skill-baseline.json` unchanged and still passes.
- [x] `admin-*` skill spawn (no principles file) still passes cleanly — ENOENT tolerance preserved.
- [x] `spawn-override` one-shot still works via `getSpawnOverride()` + `clearSpawnOverride()`.
- [x] `BEGIN INJECTED LIBRARIES` idempotence still holds.
- [x] Existing `subagent-skill-bypass` block in `pretool-task.ts` still fires for disallowed `subagent_type` (now asserted via real-handoff fixture).
- [x] `posttool-task.ts` and `posttool-skill.ts` verification-gate evaluation is not duplicated or skipped.
- [x] No temporary `test-*` skill folders or registry cache entries leak across test runs.

## Rollout Notes

No runtime migration. Docs + tests + one new enforcement rule + one baseline fixture update + one header-comment edit. No app-side impact expected within the framework. The new guard fires pre-tool, fails closed with a clear message citing `invoke-contract.md` and the rule id; if any consumer codebase is currently invoking a framework-registered skill through native `Skill`, that call will be refused after merge — the repair path (route through `Task` + handoff) is documented in the block message itself.

`pretool-skill-baseline.json` case updates are not a behavior regression: those cases previously exercised handoff-schema failures through the non-canonical Skill lane, which is exactly what the new guard is designed to refuse earlier. The updated expectation reflects the correct runtime behavior under the hardened contract.

## Done Means

- `orchestrator.md` and `invoke-contract.md` clearly name `Task` canonical and explain why; both cite the `skill-invocation-non-canonical` rule id and slot `19` consistently with the implemented code.
- Rule-level tests cover every behavior listed in Step 3, split across `test-library-default-load-enforcement.ts` (minimal extension), `test-library-injection-regressions.ts` (new), and `test-spawn-gate-rule.ts` (new).
- Adapter-level fixture tests cover every behavior listed in Step 4, reuse `test-enforcement-parity.ts`, and assert against the correct stream (stdout for `hookSpecificOutput`, stderr for block diagnostics).
- Self-enforcing `appliesTo.tools === ['Task']` tripwires exist in `test-task-lane-scope-tripwires.ts`.
- The new `Skill`-scoped guard rule exists at slot `19`, is covered by registry-wide regression + non-framework pass-through + ordered-rule-list check in `test-skill-invocation-guard.ts`.
- `pretool-skill-baseline.json` registered-framework cases now expect `skill-invocation-non-canonical`; non-framework case unchanged.
- `posttool-skill.ts` header explicitly identifies itself as observational infrastructure and cross-references the new guard rule; runtime behavior unchanged.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- A new contributor reading the docs and the test suite cannot reasonably conclude that migrating to native `Skill` is a safe swap.

## Addendum Log

- 2026-04-24 — Placeholder implementation plan scaffold created during `consult-issue` Portable Seed Report Import Flow.
- 2026-04-24 — Implementation plan populated with inherited intent and execution structure from the synthesized `planning/plan.md` after planning was approved.
- 2026-04-24 — Claude's initial independent implementation position written (recorded in `claude.md` log).
- 2026-04-24 — Codex's initial independent implementation position written (recorded in `codex.md` log).
- 2026-04-24 — Claude's rebuttal addendum written against Codex's independent position (recorded in `claude.md` log).
- 2026-04-24 — Codex's rebuttal addendum written against Claude's independent position (recorded in `codex.md` log).
- 2026-04-24 — Implementation synthesis: both positions converged on direction; synthesis absorbed Codex's sharper execution details on `pretool-skill-baseline.json` baseline update, stdout-vs-stderr stream discrimination, `subagent-skill-bypass` real-handoff requirement, `invalidateCache()` + cleanup for temp-skill tests, inspect-before-duplicate for `posttool-task-baseline.json`, split library-injection tests, alias-coverage note, and narrowed ordered-rule-list priority assertion; absorbed Claude's explicit naming of rule-file + priority-registration as one patch unit and the both-tripwire-classes framing. Two real forks resolved: `RULE_PRIORITIES` slot pinned at `19` on semantic grounds (permanent structural refusal rule adjacent to schema band, not transient-state-gate band); docs ordering merged (draft docs with pinned values in Step 1; stabilize final wording in Step 8 after code lands; block message cites filename + rule id, not verbatim doc prose, to prevent cascade).
- 2026-04-24 — Implementation plan approved. Issue root renamed `I-synth-injectable-spawn-contract` → `I-ready-injectable-spawn-contract` in both the worktree and the main checkout. Execution phase begins next.
- 2026-04-24 — Review cycle by Codex (checker LLM: Codex GPT-5 coding agent; exact model variant not exposed in session). Issue moved to `C-fix-injectable-spawn-contract` because posttool Task fixtures assert nearby stdout notices but not the `pending_log_reads`, `pending_halt`, and `spawn_gate` state effects required by Step 4.4 and Step 4.5.
- 2026-04-24 — Re-check concurrence by Claude (Opus 4.7 1M). Independently ran `bun run hooks:typecheck` (passed), `bun run hooks:verify` (all suites green including 29 fixture cases and the four new rule/guard/tripwire test files), inspected the new guard rule at slot `19`, baseline fixture updates, docs updates, and the full adapter-level fixture set. The only real finding matches Codex's: `posttool-task-contract-pending-log.json` and `posttool-task-contract-halt-rearm.json` verify stdout notice emission but not the state-file mutations the plan required. Root cause: the harness `Expected` interface at `.claude/hooks/tests/harness/run-hook.ts:33-39` only supports `exitCode`, `stdout_contains`, `stdout_matches`, `stderr_contains`, and `stderr_empty` — there is no state-file matcher today. Fix Checklist extended with explicit options (harness extension vs direct unit test). All other plan items (docs, guard rule, priority slot `19`, tripwires, library-injection regressions, spawn-gate rule tests, baseline fixture update, `posttool-skill.ts` header annotation, `package.json` selftest wiring) are verified complete.
- 2026-04-24 — Repair pass by Codex. Extended the fixture harness with a typed deep-subset `state_contains` matcher, updated both posttool Task contract fixtures to assert persisted `pending_log_reads`, `pending_halt`, and `spawn_gate` state, and added an explicit `skill: test-review-code` marker to the HALT fixture output so the re-armed gate is asserted against the real framework skill. Verified with `bun .claude/hooks/tests/test-enforcement-parity.ts` (29 passed, 0 failed) and `bun run hooks:verify` (passed).
- 2026-04-24 — Post-repair QA by Codex. Reviewed the final staged diff against the Fix Checklist, confirmed no hook-state test artifacts remain under `.spec/`, confirmed the only issue root is `C-ready-injectable-spawn-contract` in both the worktree and main checkout, and staged the complete implementation patch for the next `check-issue` pass.
- 2026-04-24 — Re-check clean by Claude (Opus 4.7 1M). Independently verified the harness extension at `.claude/hooks/tests/harness/run-hook.ts` (typed `state_contains` in `Expected`, recursive `isDeepSubset()` + `isRecord()` helpers, post-run state-file read with subset verification) and the updated `posttool-task-contract-pending-log.json` + `posttool-task-contract-halt-rearm.json` fixtures (now assert `pending_log_reads[<log_path>]`, `pending_halt` with `skill`/`missingInputs`/`reason`, and `spawn_gate` with `skill`/`awaitingProceed`/`proceedConfirmedAt: null`/`reason: "halt"`). Ran `bun run hooks:typecheck` (silent pass) and `bun .claude/hooks/tests/test-enforcement-parity.ts` (29 passed, 0 failed). No regressions; Fix Checklist satisfied. Issue root renamed `C-ready-injectable-spawn-contract` → `D-merge-injectable-spawn-contract` in both the worktree and the main checkout.
- 2026-04-24 — Clean contract review by Codex (checker LLM: Codex GPT-5 coding agent; exact model variant not exposed in session). Reviewed the staged diff against the implementation plan and repaired checklist, reran `bun run hooks:verify` successfully after clearing stale local hook-state artifacts left by an interrupted verification attempt, refreshed the active Review Addendum under Codex ownership, and marked the issue merge-ready.
