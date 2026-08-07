# Position

The issue should be solved as two narrow declaration-to-validator joins, not by relaxing output containment. The output-path join should admit only the active **named** workspace's framework-derived artifact root, and only for envelope deliverables. The output-posture join should preserve the existing `handoff_output_mode: log-only` mechanism for explicit subroutine targets and use the existing skill `output-type: log` declaration only when no explicit subroutine selection is present.

The current policy mismatch is mechanical: `validateOutputPathPolicy` recognizes `.spec`, `.temp`, and the active workspace's `.spec` runtime directory, while named blueprint placement forces `artifact_root` to `<workspace-package>/`; both the schema validator and resolver call the same policy with only a path and output key. (`.claude/hooks/infrastructure/path-security.ts`; `.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/infrastructure/handoff-resolver.ts`)

The deliverable mismatch is also narrower than the seed states. The validator already exempts a non-empty explicit selection when every selected subroutine declares `handoff_output_mode: log-only`, and the skill registry already parses `output-type` as the closed `artifact | log` declaration; the missing join is between those two existing posture sources and `validateHandoffOutputs`. (`.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/hooks/infrastructure/skill-registry.ts`)

One additional planning correction is load-bearing: adding `handoff_output_mode: log-only` to `phases/whole-skill-setup` alone cannot unblock the concrete `seo-spider-preflight` phase. That blueprint phase currently declares no `subroutines`, continuity rejects a handoff that adds a target the phase did not declare, and `test-audit-technical-seo` is `output-type: artifact`; the setup wrapper is selected only later by the skill's prose-defined local-planning table. (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/skills/test-audit-technical-seo/SKILL.md`; `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`)

Therefore the concrete preflight repair must also make the existing target explicit in the blueprint: `seo-spider-preflight` should declare `subroutines: [phases/whole-skill-setup]`, and the handoff should carry that same selection. This adopts an existing target rather than inventing a new output-contract mechanism. The sibling unit-execution plan is compatible with this direction because its corrected mandate admits authored non-batch targets when the dispatch carries no unit evidence; this issue should record the shared-blueprint edit explicitly so implementation ordering does not hide the dependency.

Interview scan:
- scope — no material fuzz; the addendum locks named workspaces only, deliverable keys only, existing posture primitives, and a blueprint-phase acceptance population.
- decision triggers — no material fuzz; all four listed triggers have operator-locked answers in the addendum.
- acceptance criteria — no material fuzz after applying the recorded locks: “every shipped blueprint” must be synthesized as every dispatchable named-scope blueprint phase, while global-scope roots remain a follow-up.
- non-goals — no material fuzz; arbitrary roots, unconditional deliverable omission, root relocation, and sibling-issue merging remain excluded.
- risk/rollout posture — no material fuzz; this is a blocking validator change with fail-closed negative fixtures and full hook verification, not a staged runtime rollout.

# Recommended Direction

## 1. Derive one named artifact-root prefix from ambient framework state

Add a small exported resolver beside the existing workspace/blueprint placement logic that returns the active named workspace's legal artifact root or `null`. It should fresh-read through the existing active-workspace/package declaration path, require named scope, and derive the same `<manifest.name>/` root that `validatePlacement` requires; no handoff field or output value may supply this authority. (`.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/hooks/infrastructure/paths.ts`)

Have `validateOutputPathPolicy` add that root to its prefix set only when `key` is `outputs.deliverable_path` or `outputs.deliverable_dir`. Keep `outputs.log_path` on the existing `.spec`/`.temp` policy, preserve the trailing-slash boundary, and keep `validatePathSecurity` ahead of output-policy evaluation. Both current call sites then inherit identical behavior without threading blueprint data through either caller. (`.claude/hooks/infrastructure/path-security.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/infrastructure/handoff-resolver.ts`)

The helper must return no artifact prefix for no active workspace, a global package, or a package whose named placement cannot resolve. Global blueprints are intentionally asymmetric: their roots are per-blueprint declarations rather than the fixed named-workspace root, so admitting them ambiently would exceed the operator lock. (`.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/docs/llm-context.md`)

## 2. Resolve output posture with explicit-target precedence

Refactor the current boolean into one target-posture decision with this precedence:

1. A non-empty canonical `handoff.subroutines` selection is authoritative. Exempt the deliverable only when every selected target is valid and explicitly `log-only`; mixed, absent-default, missing, or malformed targets retain the requirement.
2. With no explicit selection, exempt only when `getSkillByName(h.skill)?.outputType === 'log'`.
3. Batch `work.items` still requires `outputs.deliverable_dir` regardless of either exemption.

This precedence prevents a broad skill-level `output-type: log` declaration from masking an explicitly selected artifact-producing subroutine, while making direct log skills such as `admin-activate-workspace` representable. (`.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/infrastructure/skill-registry.ts`; `.claude/skills/admin-activate-workspace/SKILL.md`)

Add `handoff_output_mode: log-only` to the four shipped subroutines whose envelope output list contains only `log_path`: `test-audit-technical-seo/phases/whole-skill-setup`, `dev-build-astro/batch/content-extraction-batch`, `dev-build-astro/batch/page-assembly-batch`, and `dev-build-astro/finalize/content-extraction-finalize`. Their current frontmatter declares no envelope deliverable key, so they fit the existing static posture rule. (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`; `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`; `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`; `.claude/hooks/validation/validate-subroutine-output-posture.ts`)

For the reported preflight, add `phases/whole-skill-setup` to the blueprint phase's authored target list. Do not add the crawl wrapper merely for symmetry: crawl already produces an artifact and can remain on the skill's documented local-planning route; only the preflight needs an explicit target so its subroutine-level posture is visible at the validation boundary. (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`; `.claude/skills/test-audit-technical-seo/SKILL.md`)

## 3. Make the regression fence assert policy, not counts alone

Extend the existing path-policy and handoff-subroutine suites rather than creating a parallel validator. The path suite should prove named deliverable acceptance, artifact-root log rejection, global-root rejection, no-workspace rejection, arbitrary-root rejection, and exact prefix boundaries. The posture suite should prove explicit all-log-only, explicit mixed/default, no-selection log skill, no-selection artifact skill, malformed posture, and unchanged batch behavior. (`.claude/hooks/tests/test-path-security-golden.ts`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`)

Add a shipped-contract property test over dispatchable blueprint phases. For named-scope phases, it should construct at least one complete handoff encoding accepted by the canonical validator, with real authored phase targets and truthful output posture; manual/user phases are not dispatch targets and should be excluded explicitly. The root-location assertion must say **named-scope** blueprints, because the operator has locked the two global roots out of this issue.

Update `handoff-schema.md` to document the named artifact-root deliverable class, the explicit-selection precedence, the no-selection `output-type: log` bridge, and the unchanged batch/log-path rules. Update affected reference-index rows only where their summaries materially change. (`.claude/workflow/orchestrator/handoff-schema.md`; `.claude/docs/reference-index.md`)

# Risks

1. **A marker-only patch would leave the reported preflight broken.** The validator cannot observe a prose-selected local plan, and blueprint continuity forbids adding an undeclared handoff target. The blueprint target declaration is required unless the project adds a new machine-readable local-plan mechanism, which the operator explicitly rejected. (`.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/skills/test-audit-technical-seo/SKILL.md`)
2. **An unconditional skill-level bridge would under-validate selected work.** `dev-build-astro` declares `output-type: log` while its catalog contains selected subroutines that materially write project files, so an explicit target must outrank skill posture. (`.claude/skills/dev-build-astro/SKILL.md`; `.claude/hooks/infrastructure/skill-registry.ts`)
3. **Using only the active workspace name would accidentally admit `global/`.** Named/global scope must be checked through the package declaration or equivalent resolved placement, not inferred from a non-empty sentinel value. (`.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/hooks/infrastructure/paths.ts`)
4. **Leading-slash expectations can produce a false-positive test.** The general path-security layer currently admits ordinary repo-relative values but not arbitrary slash-prefixed roots, so the contract test should use the declared repo-relative form (`seo/...`) unless the issue deliberately changes that earlier security layer. (`.claude/hooks/infrastructure/path-security.ts`)
5. **The active workspace is module-cached.** Fixture tests that swap sentinel state must use the existing cache-reset/spec-root seams or process isolation; otherwise a green result can validate the previous fixture's workspace. (`.claude/hooks/infrastructure/paths.ts`)
6. **Shared hook files overlap sibling implementation work.** `validate-handoff-schema.ts`, `handoff-resolver.ts`, tests, checksums, and the technical SEO blueprint need an ordered implementation/merge plan so checksum refreshes and phase fixtures are based on the final combined code.

# Simpler Alternative

The smallest acceptable patch is:

- derive the named artifact prefix inside `path-security.ts` from the active workspace package;
- add it only for deliverable keys;
- add explicit-target-first / no-target-skill-log posture logic in `validateHandoffOutputs`;
- mark the four log-only subroutines;
- declare `phases/whole-skill-setup` on `seo-spider-preflight`;
- extend the two existing test suites and handoff documentation.

This avoids new schema vocabulary, a generalized output-contract algebra, caller-supplied artifact roots, changes to the declared-output window, and global-blueprint support. If exporting a named-root resolver from `blueprint-resolution.ts` would create more churn than a local manifest read, a private helper in `path-security.ts` is acceptable, but it must still validate named scope and use the framework package declaration rather than trusting an output path.

# Checklist

- [ ] Correct the synthesized acceptance wording from all blueprints to all dispatchable named-scope blueprint phases; preserve global roots as a logged follow-up.
- [ ] Add an ambient active-named-artifact-root resolver with no caller-supplied authority.
- [ ] Admit that prefix only for `outputs.deliverable_path` and `outputs.deliverable_dir`.
- [ ] Preserve `outputs.log_path`, arbitrary-root refusal, traversal/sensitive-path checks, and exact directory boundaries.
- [ ] Preserve one shared `validateOutputPathPolicy` implementation for validator and resolver call sites.
- [ ] Give explicit subroutine posture precedence over skill `output-type`.
- [ ] Use skill `output-type: log` only when no explicit subroutine selection exists.
- [ ] Preserve malformed/mixed/default selection failures and unconditional batch-directory enforcement.
- [ ] Mark the four sole-log subroutines with the existing `handoff_output_mode: log-only` value.
- [ ] Add `phases/whole-skill-setup` to the `seo-spider-preflight` blueprint phase and its valid handoff fixture.
- [ ] Add named/global/no-workspace/key-boundary/arbitrary-path output-policy fixtures.
- [ ] Add explicit-selection/skill-bridge/mixed/malformed/batch posture fixtures.
- [ ] Add a validator-valid handoff property for every dispatchable shipped blueprint phase, with manual phases explicitly excluded and sibling-fix prerequisites documented.
- [ ] Update `handoff-schema.md`, affected reference-index rows, and hook checksums.
- [ ] Run `bun run hooks:typecheck`, the focused path and handoff-subroutine tests, `bun run hooks:verify`, and `bun run contracts:verify`.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A's strongest contribution is A1: the implementation should reuse the existing `workspace-artifact-root` placement rule rather than add a second resolver for the same concept. `validateWorkspaceArtifactRoot` already derives `<workspace>/` from the activation sentinel, rejects no-workspace and `global`, normalizes the candidate, and enforces exact-or-descendant placement. Extracting its message-free predicate into `path-security.ts` gives inputs and outputs one definition while preserving input-specific diagnostics. I adopt that correction over my initial helper-placement proposal. (`.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/infrastructure/path-security.ts`; `.claude/workflow/orchestrator/input-manifest.md`)

I also agree with R2, R4, R5, and R7: acceptance must say named-scope blueprints, the pinned policy message must move with the rule, the resolver and full validator must consume one key-aware policy, and the shared hook/checksum collision must be ordered. Those points are complementary rather than disputed.

Three parts of slot A's direction need correction before synthesis.

**1. R1's “unsatisfiable in both directions” claim is false.** `validateBatchOutputs` checks the **handoff envelope** and requires `handoff.outputs.deliverable_dir` when `work.items` is non-empty. `checkSubroutineOutputPosture` checks the **subroutine declaration** and rejects only frontmatter output entries whose keys are literally `deliverable_path` or `deliverable_dir`. A log-only subroutine can therefore be dispatched in a batch handoff that carries `outputs.deliverable_dir`; the marker does not forbid that envelope field, and a declared deliverable does not suppress posture validation. (`.claude/hooks/validation/validate-handoff-schema.ts#validateBatchOutputs`; `.claude/hooks/validation/validate-subroutine-output-posture.ts#checkSubroutineOutputPosture`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`)

The three `dev-build-astro` targets currently declare only `log_path`, so adding the marker is statically valid. On a `work.items` dispatch the batch rule still demands `deliverable_dir`; without `work.items` the marker permits the truthful log-only envelope. Establishing their real dispatch shapes is still useful fixture coverage, but it is not a prerequisite for adopting the marker and does not justify scoping them out. (`.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`; `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`; `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`)

**2. A5's unconditional skill-level disjunct is too broad.** `dev-build-astro` declares `output-type: log`, yet an explicit target such as `phases/page-assembly` declares and writes page files and has the default deliverable posture. If skill posture wins regardless of selection, that target can omit the envelope deliverable solely because its parent skill is labelled `log`, violating the locked requirement that a deliverable-producing target still requires one. (`.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`; `.claude/hooks/infrastructure/subroutine-registry.ts#loadSubroutineHandoffOutputMode`)

Checking skill-level `produces` does not close this hole: selected subroutine output declarations are a separate live contract and are not exhaustively represented by the parent skill's `produces` list. The bridge needs explicit-target precedence: a non-empty selection is exempt only when every selected target is explicitly `log-only`; only an omitted/empty selection falls back to `getSkillByName(h.skill)?.outputType === 'log'`. (`.claude/hooks/infrastructure/skill-registry.ts`; `.claude/hooks/validation/validate-handoff-schema.ts#validateSubroutineOutputModes`)

**3. A4 does not unblock the reported preflight without one blueprint repair.** `seo-spider-preflight` declares no subroutines, `validateBlueprintContinuity` rejects a handoff that adds `phases/whole-skill-setup` when the phase declares none, and an empty selection cannot reach the subroutine posture loader. The skill's body chooses the setup wrapper only after dispatch through prose local planning, while the parent skill declares `output-type: artifact`, so neither A4 nor A5 makes the validator see a log-only target. (`.claude/workspaces/seo/blueprints/technical-seo-audit.md`; `.claude/hooks/validation/validate-handoff-schema.ts#validateBlueprintContinuity`; `.claude/hooks/validation/validate-handoff-schema.ts#validateSubroutineOutputModes`; `.claude/skills/test-audit-technical-seo/SKILL.md`)

Under the operator's “existing primitive, no new mechanism” lock, the smallest complete repair is to declare `subroutines: [phases/whole-skill-setup]` on `seo-spider-preflight` and carry that selection in its handoff. This does not merge the sibling issues; it makes the already documented runtime target visible to the existing output-posture validator. Slot A's preservation constraint that all blueprint declarations remain unmodified must therefore be rejected for this one phase.

The synthesis should combine slot A's shared `workspace-artifact-root` predicate with slot B's target-precedence rule and explicit preflight target repair. That combination keeps containment DRY, preserves batch enforcement, makes all four log-only markers legal, and actually satisfies both concrete phases named by the issue.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07 — Placeholder file created during portable seed import.
- 2026-08-07 — Slot B independent planning position completed. Identified that the existing log-only marker cannot affect `seo-spider-preflight` until its prose-selected setup wrapper becomes an authored blueprint target; recommended explicit-target precedence and the minimal blueprint repair.
- 2026-08-07 — Rebuttal round 1 completed. Adopted slot A's shared `workspace-artifact-root` predicate extraction; corrected the batch/posture layer distinction; retained explicit-target precedence and the preflight blueprint target as necessary for the reported acceptance case.
