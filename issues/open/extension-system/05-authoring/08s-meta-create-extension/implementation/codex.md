# Position

Codex's implementation position is that this phase should not proceed from the current `implementation/plan.md` as written, because it is still a scaffold that says "Pending planning synthesis" while the sibling planning brief now contains the real five-stage decision contract. The implementation synthesis should first rewrite `implementation/plan.md` into an execution-grade brief inherited from `planning/plan.md`, then implementation can safely build the skill.

The eventual implementation should stay definition-only and framework-native: create `.claude/skills/meta-create-extension/` as a prompt-native meta skill, use the existing handoff-v1 and subroutine dispatch conventions, and avoid runtime TypeScript changes unless execution discovers a missing primitive. Framework skills are local `SKILL.md` entrypoints with optional partitioned subroutines, and omitted `handoff.subroutines` delegates bounded local planning to the skill rather than requiring a new executor. `.claude/workflow/skill-shape-contract.md`; `.claude/skills/meta-create-blueprint/SKILL.md`

The live verifier confirms the planning brief's load-bearing gap. `test-extension-verify-gates.ts` collects extension schema findings, attach-point findings, phase-contract findings, phase subroutine findings, and contribution subroutine findings, but it does not validate that each extension `phases[].skill` exists. Therefore `meta-create-extension` needs an authoring-time phase-skill sufficiency gate using `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` before it writes a clean definition. `.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/hooks/infrastructure/extension-registry.ts`; `.claude/hooks/infrastructure/skill-registry.ts`

Contribution and subroutine checks should reuse the existing on-disk rules rather than inventing a second validator. Phase-level subroutines resolve through `subroutine-registry.ts`; contribution subroutines must be resolved against the named candidate target blueprint's target phase skill, matching the runtime contribution merge and merged-array validation model. `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/workflow/orchestrator/extension-composition.md`; `.claude/docs/extensions.md`

# Recommended Direction

1. First implementation-synthesis action: rewrite `implementation/plan.md` from the approved `planning/plan.md`, replacing every pending placeholder with concrete ordered workstreams, target files, verification steps, and explicit non-goals.
2. Implement the skill as `.claude/skills/meta-create-extension/SKILL.md` plus a small partitioned subroutine set only where it removes real complexity: one sufficiency/validation subroutine, one routed-report subroutine, and one definition-writer subroutine are enough unless implementation discovers a simpler existing local pattern.
3. The skill input contract should require an extension intent plus named candidate target blueprint context. Without candidate target blueprint context, contribution validation cannot resolve `contributions[].target_phase` or the target skill for contributed subroutines.
4. The sufficiency stage should build one gap row per blocker using the planning brief's row schema: `gap_kind`, `extension_field`, `phase_or_target`, `referenced_skill`, `referenced_subroutine`, `resolved_path`, `owner_skill_to_run`, `reason`, and `suggested_next_input`.
5. Missing phase skills route to `meta-create-skill`. Missing or unsuitable consumer subroutines route to `meta-update-skill-subroutines` with an advisory spec skeleton shaped by its schema, never a direct edit or auto-invocation. `.claude/skills/meta-update-skill-subroutines/SKILL.md`; `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`
6. On clean sufficiency, write only `.claude/extensions/<id>/extension.yaml` and `.claude/extensions/<id>/extension.md`. The manifest must use the real `contributions[].subroutines` field, and the markdown must use the extension `## Phase Contracts` `### Coverage` table rather than blueprint Blocking/Advisory tables. `.claude/schemas/extension.schema.yaml`; `.claude/extensions/fixture-extension-proof/extension.yaml`; `.claude/extensions/fixture-extension-proof/extension.md`

# Risks

- If implementation skips the `implementation/plan.md` rewrite, the executable issue contract will remain out of sync with the approved planning decision.
- If the skill relies only on `framework:verify`, a missing `phases[].skill` can survive until a later runtime failure because the extension verifier does not check that field against the skill registry. `.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/hooks/infrastructure/skill-registry.ts`
- If contribution validation happens without a named candidate target blueprint, the skill cannot know which target skill owns a contributed subroutine, so the report may look precise while being ungrounded.
- If the routed missing-subroutine skeleton becomes a pre-applied edit, it bypasses `meta-update-skill-subroutines` and its blocking Phase Contracts impact gate. `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- If `extension.md` copies blueprint Phase Contracts grammar, it will be the wrong contract surface for extension-internal coverage. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/docs/extensions.md`

# Simpler Alternative

The simpler alternative is a single `SKILL.md` with no partitioned subroutines, containing the whole intent normalization, sufficiency report, definition writing, and verification procedure inline. That is acceptable only if the implementation remains short and readable. Codex does not recommend it as the default because sufficiency analysis, routed reporting, and definition writing are separable enough to justify a small subroutine catalog under the existing skill-shape contract. `.claude/workflow/skill-shape-contract.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` from the approved planning decision before executing code changes.
- [ ] Create `.claude/skills/meta-create-extension/` using the existing skill shape: `SKILL.md`, optional `kit/quickref.md`, and only the subroutine files the workflow actually needs.
- [ ] Define a handoff input contract for extension intent, extension id/description when supplied, inserted phase candidates, contribution candidates, and named candidate target blueprint path or package/name.
- [ ] Encode hard exclusions in `SKILL.md`: no skill authoring, no consumer-skill editing, no blueprint attach-field editing, no runtime mechanism changes.
- [ ] Implement phase-skill validation with `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` as the authoritative existence check.
- [ ] Implement phase-subroutine validation with the two-segment `subroutines/<partition>/<name>.md` path contract through `subroutine-registry.ts`.
- [ ] Implement contribution validation by resolving `target_phase` against the named candidate target blueprint, then resolving each contributed subroutine against that target phase's skill.
- [ ] Emit structured routed gap rows and HALT before any definition write when a blocker exists.
- [ ] Generate missing-consumer-subroutine `suggested_next_input` as an advisory `meta-update-skill-subroutines` spec skeleton that satisfies the required-field vocabulary in `subroutine-spec-schema.md`.
- [ ] Write `extension.yaml` with schema fields `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, and `contributions`.
- [ ] Write `extension.md` with rationale and extension-local `## Phase Contracts` `### Coverage` rows for inserted phase boundaries.
- [ ] Report required target blueprint `extension_points[]` wiring as a next operator action; do not edit the blueprint.
- [ ] Verify with `bun .claude/hooks/tests/test-extension-verify-gates.ts`.
- [ ] Run `bun run framework:verify` only if implementation touches framework-wide verification or package wiring.
- [ ] Acceptance-smoke the authored procedure against the `fixture-extension-proof` shape: ordered inserted phases, contribution to `fixture-final-check`, valid `### Coverage`, and no runtime primitive change.

## Rebuttal Addendum

Codex agrees with Claude's core implementation position. The peer read usefully resolves the planning brief's open Doc/Code Tension: the extension verifier checks schema, attach points, extension Phase Contracts, phase subroutines, and contribution subroutines, but it never independently validates that `phases[].skill` names an existing skill. The implementation synthesis should record this as confirmed-negative, not leave it as an open implementation question. `.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/hooks/infrastructure/extension-registry.ts`

Codex also accepts Claude's correction on subroutine validation mechanics. `subroutine-registry.ts` exposes `resolveSubroutinePath` and `subroutineFileExists` as library functions and has no CLI lane, so the lowest-complexity authoring check is a direct two-segment path-existence check shaped by that module. The execution plan should say "use the `subroutine-registry.ts` path contract" rather than imply a missing command-line validator exists. `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/workflow/skill-shape-contract.md`

Two details need tightening before synthesis. First, Claude's proposed `SKILL.md` frontmatter list is directionally right but too partial to make canonical. Existing meta skills include `version`, `_schema_version`, `model` when applicable, `tools`, `allowed-tools`, `context`, `disable-model-invocation`, `argument-hint`, `inputs`, `kit`, libraries, and sometimes `context_loading`. The implementation plan should say to mirror the local meta-skill manifest shape from `meta-create-blueprint` and `meta-update-skill-subroutines`, then choose the minimal fields required by this skill, rather than freezing Claude's abbreviated list as the exact manifest. `.claude/skills/meta-create-blueprint/SKILL.md`; `.claude/skills/meta-update-skill-subroutines/SKILL.md`

Second, Claude is right that build-time verification should include `bun run framework:verify` after adding the new skill because that script runs `skills:scan` and the extension verifier. The reason should be phrased precisely: adding a skill changes framework registry/shape inventory, even if no TypeScript runtime surface was edited. The skill's own runtime verification stage should still run only the focused extension gate for authored extension output. `package.json`; `.claude/hooks/scripts/scan-skill-shape.ts`; `.claude/hooks/tests/test-extension-verify-gates.ts`

One acceptance guard should be made explicit. "Regenerate the fixture" must not mean overwriting `.claude/extensions/fixture-extension-proof/` during the smoke. The implementation should generate an equivalent definition in a controlled scratch target or compare the would-be output shape, then keep the production registry-clean assertion green. `.claude/extensions/fixture-extension-proof/extension.yaml`; `.claude/extensions/fixture-extension-proof/extension.md`; `.claude/hooks/tests/test-extension-verify-gates.ts`

Codex supports carrying forward Claude's other refinements: candidate target blueprint is required when contributions exist, aliases resolved by `skill-registry.ts manifest` should persist the canonical skill name, and missing contribution context should HALT with `NEEDS_CLARIFICATION` rather than guessing an attach target. These are host-fit additions, not scope creep. `.claude/hooks/infrastructure/skill-registry.ts`; `.claude/workflow/orchestrator/extension-composition.md`

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-15: Codex wrote the initial independent implementation position, noting that the current implementation brief is still a placeholder and should be rewritten from the approved planning decision before execution.
- 2026-06-15: Codex added the implementation rebuttal, accepting Claude's verifier and subroutine-mechanics confirmations while tightening frontmatter, verification, and fixture-smoke wording for synthesis.
