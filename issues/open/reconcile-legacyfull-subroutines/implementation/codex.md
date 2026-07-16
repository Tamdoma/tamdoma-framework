# Position

The synthesized planning decision is implementation-ready even though `implementation/plan.md` is still its import scaffold: execute one surgical production deletion and add two regressions that prove both the repaired rule in isolation and the repaired validator/rule composition. The production change must remove only the legacy-full `selectedEntries` calculation and `library-mode-mismatch-plural` early-return block; the remaining branch already enforces `default_load: true`, loads the full default kit, and fails closed when a required library cannot be read. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts#rule.run`

No replacement warning, validator relaxation, registry change, blueprint edit, skill-frontmatter migration, shared test helper, or documentation edit belongs in this patch. Blueprint targets are process-control inputs that must be carried verbatim, while `legacy_full` is documented only as the policy that loads every required `default_load: true` library. `.claude/workflow/skill-shape-contract.md#blueprint-phase-target-encoding` `.claude/workflow/orchestrator/handoff-schema.md#default-load-libraries` `.claude/workflow/guides/skill-partitioning-migration.md#step-4-move-references-to-libraries`

# Recommended Direction

Implement in three tightly bounded workstreams:

1. **Lock the isolated rule behavior in the existing injection suite.** Add one case beside the current successful legacy-full case in `test-library-injection.ts`. Reuse `writeTempSkill`, `legacyFrontmatter(true)`, `makeInvocation`, `assertNoBlocks`, `assertContains`, and `countOccurrences`; invoke the same temporary skill with `subroutines: ['units/one']`; assert zero blocks, both injection markers, the methodology library section, the `library-injected` notice, and exactly one injected library section. The existing fixture already creates `subroutines/units/one.md` and cleans registry state, so no new fixture helper or temp skill is needed. `.claude/hooks/tests/test-library-injection.ts#writeTempSkill` `.claude/hooks/tests/test-library-injection.ts#makeInvocation`
2. **Add one same-object composition regression to the existing handoff-schema suite.** Construct a single typed `arch-create-ia` handoff for `website/national-brand-website` phase `information-architecture`, including a non-empty objective, the two required skill inputs, and the blueprint's exact seven ordered subroutines. Assert `validateHandoffSchema(handoff, 'arch-create-ia')` is valid, then place that exact `handoff` object reference into a minimal typed `NormalizedInvocation` and call the library-injection rule directly. Assert zero injection blocks, a `library-injected` notice, both injection markers, and exactly seven `### Library:` sections. `arch-create-ia` currently declares seven required default-load libraries and the live phase currently declares seven targets, so the fixture intentionally couples both live sources and its failure messages should name them. `.claude/skills/arch-create-ia/SKILL.md#libraries` `.claude/workspaces/website/blueprints/national-brand-website.md#information-architecture` `.claude/hooks/types/index.ts#NormalizedInvocation`
3. **Apply the production deletion after the red regression is established.** Remove the `selectedEntries` binding and the five-line mismatch block from the `legacy_full` branch. Keep `getCanonicalSubroutines`: the conditional loading path still uses it through `selectedLoadSet` and its uncovered-target diagnostic. Do not change any other branch or diagnostic. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts#selectedLoadSet` `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts#rule.run`

For the composition fixture, prefer a direct typed import of the rule plus `NormalizedInvocation`/`ParsedHandoff`, and use `satisfies ParsedHandoff` for the handoff and `satisfies NormalizedInvocation` for the invocation. That preserves the exact object identity without exporting the injection suite's local `makeInvocation` or adding a shared harness abstraction; the shared harness currently provides test execution and assertions, not a normalized-invocation builder. `.claude/hooks/tests/harness/test-harness.ts` `.claude/hooks/tests/harness/asserts.ts` `.claude/hooks/tests/test-library-injection.ts#makeInvocation`

# Risks

1. **High — a split fixture can recreate the original blind spot.** If schema validation and library injection receive separately constructed handoffs, both halves may pass while their real intersection remains unproven. The injection invocation must reference the identical object that just passed `validateHandoffSchema`. The continuity validator compares the live blueprint list by length, order, and entry. `.claude/hooks/validation/validate-handoff-schema.ts#validateBlueprintContinuity`
2. **Medium — a weak success assertion can hide partial injection.** Merely checking for `updatedInput` or the start marker would not prove the legacy-full kit stayed complete. Count seven library sections in the real composition case and one in the isolated fixture, while retaining the existing byte-equivalence and missing-library tests unchanged. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts#rule.run` `.claude/hooks/tests/test-library-injection.ts`
3. **Medium — an untyped inline invocation can drift from enforcement input shape.** The rule consumes `NormalizedInvocation`, whose handoff is a `ParsedHandoff`; use the exported types instead of introducing another `any`-shaped helper. `.claude/hooks/types/index.ts#NormalizedInvocation` `.claude/hooks/types/index.ts#ParsedHandoff`
4. **Low — live-source coupling will create intentional maintenance failures.** A legitimate future change to the phase target count or skill library count will break the composition assertion. That is desirable because those are the two contracts being composed; assertion messages must identify the blueprint and skill frontmatter so the failure is actionable. `.claude/skills/arch-create-ia/SKILL.md#libraries` `.claude/workspaces/website/blueprints/national-brand-website.md#information-architecture`
5. **Low — scope expansion could disturb preserved safety checks.** `library-default-load-required`, `library-injection-missing`, conditional target selection, and blueprint continuity are independent guards and must remain byte-for-byte unless formatting around the deleted block necessarily shifts. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts#rule.run` `.claude/hooks/validation/validate-handoff-schema.ts#validateBlueprintContinuity`

# Simpler Alternative

The smallest conceivable patch is deleting the mismatch block and adding only the isolated injection case. Reject that testing shortcut: the incident existed because the validator and injection rule were already individually green while their accepted input sets did not intersect. The same-object composition regression is the minimum evidence that the actual dispatch shape is repaired. No production alternative is simpler than the agreed deletion; changing the block to a warning or special-casing one blueprint would add behavior and preserve the false distinction.

# Checklist

- [ ] Baseline and red-proof:
  - [ ] Run `bun .claude/hooks/tests/test-library-injection.ts` and `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` before edits to establish the focused baseline.
  - [ ] Add the isolated legacy-full-with-subroutines case and confirm it fails on `library-mode-mismatch-plural` before the production deletion.
  - [ ] Add the same-object real composition case and confirm schema validation succeeds while injection fails on that same diagnostic before the production deletion.
- [ ] Production patch:
  - [ ] Remove only the legacy-full `selectedEntries` binding and mismatch block from `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`.
  - [ ] Keep `getCanonicalSubroutines`, `library-default-load-required`, default-load-only library collection, missing-library fail-closed behavior, force-load merging, principles injection, and the full conditional branch unchanged.
- [ ] Isolated regression:
  - [ ] Reuse `test-library-default-load-valid`; do not add a temp skill or new test file.
  - [ ] Pass `subroutines: ['units/one']` through the existing invocation helper.
  - [ ] Assert zero blocks, `library-injected`, markers, methodology content, and one library section.
- [ ] Composition regression:
  - [ ] Reuse `createPlaceholder`/`createPlaceholderDir` for valid `business_info_path` and `output_path` values.
  - [ ] Carry the national-brand phase's seven subroutines in exact order.
  - [ ] Keep one `handoff` constant and reuse its object reference in the injection invocation.
  - [ ] Assert schema validity with errors in the failure message, then zero blocks, `library-injected`, markers, and seven library sections.
  - [ ] Keep the invocation inline and typed; do not export `makeInvocation` or create a harness helper.
- [ ] Verification:
  - [ ] Run `bun .claude/hooks/tests/test-library-injection.ts`.
  - [ ] Run `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`.
  - [ ] Run `bun run hooks:typecheck`.
  - [ ] Run `bun run hooks:verify`; it includes both focused suites through `hooks:selftest`. `package.json#scripts`
  - [ ] Run `git diff --check` and inspect the scoped non-interactive diff to confirm only the three agreed files changed.
- [ ] Preservation review:
  - [ ] Existing legacy-full snapshot, missing-default-load, unreadable-library, conditional-selection, force-load, principles, continuity mismatch, omitted-target, and unexpected-target cases remain unchanged and green.
  - [ ] No docs, blueprints, skill frontmatter, validator, registry, harness, package scripts, or consumer files changed.

## Rebuttal Addendum

Claude's independent position confirms the same safe production boundary: delete only the legacy-full `selectedEntries` binding and `library-mode-mismatch-plural` early return, then let the existing `library-default-load-required` check and full default-load injection run unchanged. I agree with its emphasis that the main implementation risk is fixture validity, not the deletion itself, and with its cautions to keep the composition prompt free of the idempotence marker and to invalidate the registry cache after rewriting the temporary skill. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts#rule.run` `.claude/hooks/tests/test-library-injection.ts#writeTempSkill`

I would tighten four execution details before synthesis:

1. **Establish both regressions red before deleting the guard.** Claude orders the production deletion first, but the current rule provides a precise pre-fix proof: both the isolated legacy-full-with-subroutines case and the schema-valid real composition case should fail specifically on `library-mode-mismatch-plural`. Capturing that failure before the deletion distinguishes a repaired contradiction from a fixture that never exercised it. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts#rule.run` `.claude/hooks/validation/validate-handoff-schema.ts#validateBlueprintContinuity`
2. **Type-check the new cross-suite invocation instead of copying the existing untyped helper shape.** Claude proposes a top-level `require` and field mirroring from `test-library-injection.ts`, whose local `makeInvocation` returns `any`. The new composition case should import the rule and the exported types, define the handoff with `satisfies ParsedHandoff`, and define the invocation with `satisfies NormalizedInvocation`; its `handoff` property must reference that same constant. This gives the same bounded direct-rule test while making invocation drift a compile-time failure and avoiding any helper export or harness change. `.claude/hooks/tests/test-library-injection.ts#makeInvocation` `.claude/hooks/types/index.ts#ParsedHandoff` `.claude/hooks/types/index.ts#NormalizedInvocation`
3. **Use a directory placeholder for `output_path`.** Claude suggests the file-placeholder convention for both required path inputs. The validator accepts any existing repo-contained path, but `arch-create-ia` describes `business_info_path` as a structured info file and `output_path` as the destination where deliverables are written; `createPlaceholder(...)` for the former and `createPlaceholderDir(...)` for the latter better models the live contract without adding fixture machinery. `.claude/hooks/validation/validate-handoff-schema.ts#validateInputsAgainstManifest` `.claude/skills/arch-create-ia/SKILL.md:17-26`
4. **Make the isolated success case prove the complete one-library result.** In addition to zero blocks, the markers, and `methodology.md`, assert the `library-injected` notice and exactly one `### Library:` section. The temporary legacy-full contract declares one default-load library, and the rule reports successful injection through that notice; these assertions catch duplicate or partial payload construction while staying structural rather than snapshot-based. `.claude/hooks/tests/test-library-injection.ts#legacyFrontmatter` `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts#rule.run`

These are execution refinements, not a competing design. Claude's structure-only real-skill assertions, explicit schema-validity assertion before injection, actionable source-naming in failure messages, and refusal to add a snapshot or shared helper should all carry into synthesis. No implementation fork remains.

## Addendum Log

- 2026-07-16: Scaffolded at import.
- 2026-07-16: Wrote Codex's independent implementation position from the synthesized planning decision and current live rule, validator, type, and test contracts.
- 2026-07-16: Rebuttal round 1 accepted Claude's production and composition-test direction and tightened red-proof ordering, invocation typing, path-fixture realism, and isolated success assertions.
