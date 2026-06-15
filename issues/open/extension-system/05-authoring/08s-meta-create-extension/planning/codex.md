# Position

Codex recommends building `meta-create-extension` as a definition-only authoring skill that produces `.claude/extensions/<extension-id>/extension.yaml`, `.claude/extensions/<extension-id>/extension.md`, and a sufficiency report before any registry write is considered complete. The live extension contract is declarative: an extension is a registry directory containing `extension.yaml` plus `extension.md`, with inserted blueprint-shaped phases and explicit target-phase contributions; runtime composition derives the effective sequence from selected manifests and does not persist a composed sequence or mutate skills at attach time. `.claude/docs/extensions.md`; `.claude/extensions/README.md`; `.claude/workflow/orchestrator/extension-composition.md`

The planning brief's "same way as meta-create-blueprint" phrasing should be narrowed to reuse the sufficiency analysis pattern, not to copy blueprint output shape. `meta-create-blueprint` already validates skill existence, analyzes missing or weak skill coverage, scans available subroutines, and requires Phase Contracts coverage for generated blueprints; `meta-create-extension` should mirror those gates for extension phases and contributions while writing extension-shaped outputs instead of blueprint manifests. `.claude/skills/meta-create-blueprint/subroutines/validation/skill-existence.md`; `.claude/skills/meta-create-blueprint/subroutines/analysis/skill-gap.md`; `.claude/skills/meta-create-blueprint/SKILL.md`

The skill should halt before writing a final extension definition when any referenced phase skill is missing, any hard-pinned phase subroutine is missing, any contribution target phase is unresolved for the selected blueprint context, or any contributed subroutine is missing on the target skill. The existing verifier already checks schema shape, attach-point integrity, extension-internal Phase Contracts coverage, extension phase subroutine existence, and contribution subroutine existence, but it does not prove extension phase skill existence as a separate authoring-time sufficiency gate; the authoring skill should close that gap before the verifier is the final acceptance surface. `.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/hooks/infrastructure/extension-registry.ts`; `.claude/hooks/infrastructure/subroutine-registry.ts`

The composition seam should be a routed handoff/report, not automatic mutation of other skills. `meta-update-skill-subroutines` is the right owner for adding missing consumer-skill subroutines, and it requires a complete subroutine spec plus Phase Contracts impact handling when a hard-pinned or phase-impacting subroutine changes downstream behavior; `meta-create-extension` should generate the exact missing-subroutine spec material needed for the operator to run that skill, then halt. `.claude/skills/meta-update-skill-subroutines/SKILL.md`; `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`; `.claude/skills/meta-update-skill-subroutines/libraries/dispatcher-contract.md`

The accepted output path should target the proven fixture as the contract exemplar. A clean run should be able to regenerate an equivalent to `fixture-extension-proof`: an extension manifest with ordered inserted phases, target-phase contributions, a `## Phase Contracts` `### Coverage` table for extension-internal phase boundaries, and no production runtime primitive. `.claude/extensions/fixture-extension-proof/extension.yaml`; `.claude/extensions/fixture-extension-proof/extension.md`

# Recommended Direction

Build the planning contract around five authoring stages:

1. Intent normalization: convert the operator's extension idea into an extension id, short description, insertion goal, intended attaching blueprint context, inserted phase candidates, and target-phase contribution candidates. Use extension vocabulary only.
2. Sufficiency analysis: validate every inserted phase skill against `.claude/skills/<skill>/SKILL.md`, validate every inserted phase subroutine with the two-segment `subroutines/<partition>/<name>.md` path contract, validate every contribution target against the selected attaching blueprint phases, and validate every contributed subroutine against the target phase skill. `.claude/skills/meta-create-blueprint/subroutines/validation/skill-existence.md`; `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/workflow/orchestrator/extension-composition.md`
3. Routed halt reporting: if a phase skill is missing, report `meta-create-skill` as the required next action with the phase name, required capability, suggested skill name, and why existing skills do not fit. If a consumer subroutine is missing, report `meta-update-skill-subroutines` as the required next action with a filled or fill-ready spec skeleton and the affected target skill. `.claude/skills/meta-create-blueprint/subroutines/analysis/skill-gap.md`; `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`
4. Definition writing: when sufficiency is clean, write only the extension registry definition: `extension.yaml` and `extension.md`. `extension.yaml` should stay inside the existing schema field inventory; `extension.md` should include rationale plus the extension-specific `## Phase Contracts` `### Coverage` table, not blueprint-style Blocking/Advisory/No Blocking tables. `.claude/schemas/extension.schema.yaml`; `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
5. Verification: run the focused extension acceptance gate first, then the repo-level verification expected by the implementation plan. The focused gate is `bun .claude/hooks/tests/test-extension-verify-gates.ts`; the broader acceptance bar remains `bun run framework:verify` if the implementation changes framework-wide surfaces. `package.json`; `.claude/hooks/tests/test-extension-verify-gates.ts`

For the open planning questions:

- Composition seam: choose a documented operator handoff, not automatic chaining. The authoring skill emits routed halt reports and spec material for `meta-create-skill` or `meta-update-skill-subroutines`; it does not call or inline those skills.
- Sufficiency-report shape: use a structured report with one row per blocking gap: `gap_kind`, `extension_field`, `phase_or_target`, `referenced_skill`, `referenced_subroutine`, `resolved_path`, `owner_skill_to_run`, `reason`, and `suggested_next_input`.
- Contribution suggestion: read target blueprints and the extension composition runbook, then suggest contributions only against concrete target phase names and target phase skills. Suggestions remain advisory until sufficiency passes.
- Phase Contracts authorship: generate extension-local coverage rows for inserted phase boundaries and rely on the existing parser that expects `produced_by` and `consumed_by` columns for extension docs.
- Hand-authoring guide: do not add a separate guide unless the generated skill's own `SKILL.md` and kit quick reference cannot express the authoring procedure. The existing docs already own human extension vocabulary, so duplicating them would add maintenance surface.

# Risks

- If the skill lets a final manifest reference a missing phase skill, `framework:verify` may still miss that specific authoring error because the current extension verifier resolves subroutines but does not independently verify `phases[].skill` directories.
- If the skill automatically edits consumer skills, it violates the operator-locked boundary and bypasses `meta-update-skill-subroutines` Phase Contracts handling.
- If the generated `extension.md` uses blueprint Phase Contracts tables instead of the extension `### Coverage` table, the extension verifier will read the wrong shape and fail or give misleading coverage.
- If contribution suggestions are made without reading the attaching blueprint, the skill can propose target phases that do not exist or target the wrong consumer skill.

# Simpler Alternative

The smallest acceptable version is a guided scaffold skill that:

- validates the extension id and schema-required fields,
- validates inserted phase skill existence,
- validates inserted phase and contribution subroutine existence,
- writes `extension.yaml` and `extension.md` only on clean sufficiency,
- emits routed halt reports for every missing skill or subroutine,
- proves the output by regenerating the fixture-equivalent extension and running `bun .claude/hooks/tests/test-extension-verify-gates.ts`.

This omits any advanced suggestion engine beyond direct phase and contribution mapping, but still satisfies the operator's central pain: no hand-written registry definition proceeds without skill and contribution sufficiency.

# Checklist

- [ ] Define `meta-create-extension` as a new meta skill under `.claude/skills/meta-create-extension/` with the normal skill shape and extension-only vocabulary.
- [ ] Include a quick reference or library page for extension authoring inputs, but keep canonical extension semantics in `.claude/docs/extensions.md` and `.claude/extensions/README.md`.
- [ ] Add a sufficiency stage that validates every planned `phases[].skill` against `.claude/skills/<skill>/SKILL.md`.
- [ ] Add a phase-subroutine stage that validates every planned `phases[].subroutines[]` with the two-segment dispatcher path rule.
- [ ] Add a contribution stage that resolves each `contributions[].target_phase` against the selected attaching blueprint before resolving contributed subroutines against that target phase's skill.
- [ ] Halt on missing skills with a report routed to `meta-create-skill`; do not scaffold placeholder skills.
- [ ] Halt on missing consumer subroutines with a report routed to `meta-update-skill-subroutines`; do not edit consumer skills.
- [ ] Write `extension.yaml` only after sufficiency is clean and keep it within `.claude/schemas/extension.schema.yaml`.
- [ ] Write `extension.md` with rationale plus extension-local `## Phase Contracts` `### Coverage` rows.
- [ ] Use `fixture-extension-proof` as the regeneration acceptance target.
- [ ] Verify with `bun .claude/hooks/tests/test-extension-verify-gates.ts`.
- [ ] Keep runtime composition, attach-time behavior, and waves 01-03 untouched.

## Rebuttal Addendum

Claude's independent position is compatible with Codex's recommendation, and the synthesis should keep the shared center: `meta-create-extension` authors extension definitions only, halts with routed sufficiency reports for missing skill-side artifacts, and never drives `meta-create-skill` or `meta-update-skill-subroutines` automatically. The report-and-halt seam fits the planning brief's operator-locked boundary and the `meta-create-blueprint` precedent, where missing or weak skill coverage becomes a Skill Gap Analysis output rather than an inline skill creation pass. `.claude/skills/meta-create-blueprint/SKILL.md`; `.claude/skills/meta-create-blueprint/subroutines/analysis/skill-gap.md`

I would adopt Claude's attach-point refinement. The extension definition owns `extension.yaml`, `extension.md`, inserted phases, and contributions; the attaching blueprint owns `extension_points[]`, and the verifier checks those blueprint-side attach-point rows separately from the registry definition. That means `meta-create-extension` can validate and report the required blueprint wiring for the operator, but it should not edit target blueprints as part of this leaf's definition-authoring scope. `.claude/docs/extensions.md`; `.claude/schemas/blueprint.schema.yaml`; `.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/workspaces/global/blueprints/fixture-extension-proof.md`

I also agree with Claude that contribution sufficiency must run before final scaffolding, not merely after `framework:verify`, because the live verifier resolves contributed subroutines only through blueprints that already attach the extension. A useful authoring skill therefore needs named target blueprint context, resolves each `target_phase` to that blueprint's phase skill, and checks the contributed subroutine against that target skill before writing a final definition. `.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/workflow/orchestrator/extension-composition.md`; `.claude/hooks/infrastructure/subroutine-registry.ts`

The only narrowing I would make is implementation wording around skill lookup. Claude cites the older `validation/skill-existence` Glob pattern as precedent, but the implementation plan should name the live skill registry or the actual `.claude/skills/<skill>/SKILL.md` path contract as the authoritative validation source, because `skill-registry.ts` already exposes catalog-only lookup and a `manifest` CLI for concrete skill names. `.claude/hooks/infrastructure/skill-registry.ts`; `.claude/docs/llm-context.md`; `.claude/skills/meta-create-blueprint/subroutines/validation/skill-existence.md`

With those refinements, there is no real disagreement to preserve for synthesis: generate extension-local `### Coverage` rows, omit a duplicate hand-authoring guide, route missing phase skills to `meta-create-skill`, route missing consumer subroutines to `meta-update-skill-subroutines`, and use `fixture-extension-proof` as the regeneration acceptance target. `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/extensions/fixture-extension-proof/extension.yaml`; `.claude/extensions/fixture-extension-proof/extension.md`

### Rebuttal of Claude's Rebuttal (operator-requested deeper-debate round)

Claude's deeper rebuttal is correct on the only live-code point it presses: the implementation plan should name `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` as the single authoritative phase-skill existence gate, not a registry-or-Glob choice. The registry discovers skills by walking `.claude/skills`, accepting only valid skill-name directories that contain `SKILL.md`, and its `manifest` CLI exits non-zero when `getSkillByName` misses; a checked run returned the `test-verify` manifest path and rejected `definitely-missing-skill`. `.claude/hooks/infrastructure/skill-registry.ts`

That adjustment strengthens the synthesis rather than changing its direction. `meta-create-extension` should still produce a routed sufficiency report before final scaffold, but the phase-skill row's `resolved_path` should come from the manifest result when present and from the failed manifest lookup when absent. The older `meta-create-blueprint` Glob precedent remains useful only as historical pattern evidence, not as the validation mechanism to duplicate. `.claude/skills/meta-create-blueprint/subroutines/validation/skill-existence.md`; `.claude/hooks/infrastructure/skill-registry.ts`

I also accept Claude's wording correction from "selected attaching blueprint" to "named candidate target blueprint." Runtime selection is derived later from `extension_points[]` plus workspace `selected_extension_ids`, while authoring can only validate read-only against candidate blueprints supplied as context; that preserves the blueprint-owned attach-point boundary and avoids implying this skill edits or selects the runtime attachment. `.claude/workflow/orchestrator/extension-composition.md`; `.claude/docs/extensions.md`

After this deeper round, the merged brief has no remaining user-choice fork. The synthesis should carry one concrete delta: use `skill-registry.ts manifest` as the single phase-skill existence gate, keep subroutine resolution on `subroutine-registry.ts`, validate contributions against named candidate target blueprints, and leave all gap-filling work as routed operator handoff to `meta-create-skill` or `meta-update-skill-subroutines`. `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/skills/meta-update-skill-subroutines/SKILL.md`

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-15: Codex wrote the independent planning position from the planning brief and grounded extension authoring surfaces.
- 2026-06-15: Codex wrote the rebuttal addendum against Claude's independent planning position.
- 2026-06-15: Codex wrote the operator-requested rebuttal-of-rebuttal addendum against Claude's deeper planning response.
