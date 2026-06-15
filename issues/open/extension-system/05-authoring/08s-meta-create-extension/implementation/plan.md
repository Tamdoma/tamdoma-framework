# Implementation Brief

Status: Approved for execution (`I-ready`).

## Inherited Intent Snapshot

- **Requested change:** Build the `meta-create-extension` authoring skill as a definition-only meta-skill that plans an extension's inserted phase list and contribution map, runs skill/subroutine sufficiency analysis, halts with a routed report on any gap, and on clean sufficiency scaffolds a schema-valid `extension.yaml` + `extension.md` that passes the extension verify gates unedited.
- **Execution outcome sought:** A new `.claude/skills/meta-create-extension/` skill that regenerates a definition equivalent to `.claude/extensions/fixture-extension-proof/` without hand-editing, routing every skill-side gap to the meta-skill that owns it instead of creating skills itself.
- **Why this implementation matters now:** This is the terminal leaf of the `extension-system` series; the runtime mechanism (waves 01-03), the verify gates (06), and the proven fixture (07) all exist, so the only remaining deliverable is automating authorship.
- **Constraints and exclusions:** Never authors skills (`meta-create-skill` owns that); never edits a consumer skill (changes land only through `meta-update-skill-subroutines` and its blocking Phase Contracts impact gate, Decision 5); no runtime mutation of skills at attach time; no change to the waves 01-03 mechanism; extension-only vocabulary (Decision 11); no duplicate hand-authoring guide (`.claude/docs/extensions.md` stays the reference).
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror the established meta-skill silhouette rather than inventing a new one.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-ready`).

## Implementation Scope

- New `.claude/skills/meta-create-extension/` following the meta-skill shape contract (`.claude/workflow/skill-shape-contract.md`): a `SKILL.md` pipeline orchestrator plus a small partitioned subroutine set.
- Output is exactly two registry files per extension: `.claude/extensions/<id>/extension.yaml` (manifest) and `.claude/extensions/<id>/extension.md` (rationale plus the `### Coverage` Phase Contracts table).
- Composition with `meta-create-skill` and `meta-update-skill-subroutines` by report-and-halt routing only — never inlining or auto-invoking their work.
- The acceptance run regenerates a definition equivalent to `fixture-extension-proof` into a scratch target (never overwriting the production fixture) and confirms shape-equivalence and gate-cleanliness.

## Non-Goals

- No skill authoring inside this skill; missing phase skills are reported, not scaffolded.
- No consumer-skill edits; missing consumer subroutines are routed to `meta-update-skill-subroutines` with an advisory spec skeleton only.
- No blueprint `extension_points[]` editing; required attach-point wiring is reported as an operator next-step.
- No runtime-mechanism (waves 01-03) change and no new TypeScript validator unless execution discovers a genuinely missing primitive.
- No new hand-authoring guide; `.claude/docs/extensions.md` remains the authoring reference.

## Deliverables

1. `.claude/skills/meta-create-extension/SKILL.md` — frontmatter, handoff-v1 BLOCKING read, the hard rule, a `## Subroutines` catalog, the whole-skill default pipeline (runs all stages when `handoff.subroutines` is empty), and the inline verification stage.
2. `.claude/skills/meta-create-extension/subroutines/analysis/intent-normalization.md`
3. `.claude/skills/meta-create-extension/subroutines/validation/sufficiency-analysis.md`
4. `.claude/skills/meta-create-extension/subroutines/finalize/routed-report.md`
5. `.claude/skills/meta-create-extension/subroutines/finalize/write-definition.md`

## Complexity Posture

Mirror the established meta-skill silhouette. `meta-create-blueprint` partitions into four subroutines (`analysis/semantic-matching`, `analysis/skill-gap`, `detection/subroutine-scanning`, `validation/skill-existence`) and `meta-create-skill` into three (`phases/whole-skill-default`, `semantic/description-generation`, `validation/placeholder-scanning`); host precedent is 3-4 partitions and neither splits a thin standalone verification file. The four-subroutine layout above matches that precedent. The subroutine count is a soft target, not a frozen contract: if intent-normalization proves too thin to justify a separate file during execution, it may fold into `SKILL.md`, but verification stays inline regardless (it is a single gate invocation).

## Risks

- **Phase-skill gap survives to runtime if the manifest gate is skipped.** The extension verifier never validates that `phases[].skill` names an existing skill (confirmed-negative — see Doc/Code Tensions), so `framework:verify` alone cannot catch a missing phase skill; the authoring-time `skill-registry.ts manifest` check is a true gate, not a convenience (`.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/hooks/infrastructure/extension-registry.ts`).
- **Contribution validation is ungrounded without a named candidate blueprint.** `contributionSubroutineFindings` filters to already-attaching blueprints, an empty set at authoring time, so contributions are unverifiable until attach unless the skill validates read-only against the operator-named candidate target blueprint (`.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/workflow/orchestrator/extension-composition.md`).
- **Subroutine validation has no CLI.** `subroutine-registry.ts` exposes `resolveSubroutinePath` / `subroutineFileExists` as library functions with no `require.main` entrypoint, so the check must be a direct two-segment path-existence test (`.claude/skills/<skill>/subroutines/<partition>/<name>.md`) shaped by that module — never an implied command-line validator (`.claude/hooks/infrastructure/subroutine-registry.ts`).
- **Alias drift.** `skill-registry.ts manifest` resolves aliases via `getSkillByName` → `aliasMap`, so a phase naming a skill by alias passes existence but could persist a non-canonical `phases[].skill`; the writer must persist the canonical resolved name from the manifest output (`.claude/hooks/infrastructure/skill-registry.ts`).
- **Grammar confusion.** Emitting blueprint Blocking/Advisory/`enforced_by` Phase Contracts into `extension.md` instead of the `### Coverage` table fails the `phase-contracts` gate (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`; `.claude/hooks/tests/test-extension-verify-gates.ts`).
- **Fixture corruption during acceptance.** Overwriting `.claude/extensions/fixture-extension-proof/` during the smoke run, or regenerating it with any field-shape drift, breaks the "production extension registry verifies cleanly" assertion. The acceptance run must write to a scratch target and compare shape-equivalence, leaving the production fixture untouched (`.claude/hooks/tests/test-extension-verify-gates.ts`).
- **Leaf-executor temptation.** Auto-invoking `meta-create-skill`/`meta-update-skill-subroutines` is structurally forbidden by the fork/no-Agent/`disable-model-invocation` contract; the hard rule and a terminating routed report must enforce report-and-halt (`.claude/workflow/skill-shape-contract.md`).

## Ordered Execution Structure

1. **Rewrite-first is done.** This synthesis replaces the placeholder `implementation/plan.md` with the execution brief; no separate rewrite step remains.
2. **Scaffold `SKILL.md`.** Create `.claude/skills/meta-create-extension/SKILL.md`. Frontmatter: do not freeze an abbreviated field list — mirror the local meta-skill manifest shape from `meta-create-blueprint/SKILL.md` and `meta-update-skill-subroutines/SKILL.md`, then select the minimal fields this skill needs (it runs `context: fork`, omits `Agent`/`Task`, sets `disable-model-invocation: true`). Include the handoff-v1 BLOCKING read, the hard rule (never writes a skill folder, never edits a consumer skill; consumer-subroutine change only via routed handoff to `meta-update-skill-subroutines`), the `## Subroutines` catalog, and the whole-skill default pipeline that runs the five stages in order when `handoff.subroutines` is empty.
3. **Write `analysis/intent-normalization.md`.** Convert the operator idea into `id`, `description`, `activation_mode`, `nesting`, candidate `phases[]` (each naming an existing skill), candidate `contributions[]`, and the operator-named candidate target blueprint(s). Extension vocabulary only (Decision 11). Candidate target blueprint is conditionally required: required iff `contributions[]` is non-empty; if absent while contributions exist, HALT `NEEDS_CLARIFICATION` rather than guess an attach target.
4. **Write `validation/sufficiency-analysis.md`** with the three checks:
   - Phase-skill existence: `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>`; non-zero exit is the missing-skill signal; persist the canonical resolved name, not the operator alias. This is the single authoritative skill-existence gate — cite `meta-create-blueprint`'s `validation/skill-existence.md` Glob as pattern precedent only.
   - Phase-subroutine existence: direct path-existence test on the two-segment contract `.claude/skills/<skill>/subroutines/<partition>/<name>.md`, citing `resolveSubroutinePath` as the path-shape authority (no CLI).
   - Contribution sufficiency: read the named candidate target blueprint's `phases[]`, find the phase whose `name === contribution.target_phase`, take its `skill`, then path-check each `contributions[].subroutines[]` under that skill — the read-only mirror of `contributionSubroutineFindings`, grounded in the Contribution Merge + Merged-Array Validation rules (`.claude/workflow/orchestrator/extension-composition.md`).
5. **Write `finalize/routed-report.md`.** Emit one structured row per blocking gap — `gap_kind`, `extension_field`, `phase_or_target`, `referenced_skill`, `referenced_subroutine`, `resolved_path`, `owner_skill_to_run`, `reason`, `suggested_next_input` — and HALT before any definition write. Missing phase skill routes to `meta-create-skill`. Missing consumer subroutine routes to `meta-update-skill-subroutines` carrying a fill-ready spec skeleton (`.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`) as advisory input only — never a pre-applied edit, never a pre-emption of that skill's blocking Phase Contracts impact gate. Routing is on subroutine **existence** only; suitability judgments belong to `meta-update-skill-subroutines`, so the report does not render an authoring-time "unsuitable" verdict. Never scaffold a placeholder skill.
6. **Write `finalize/write-definition.md`** (runs only on clean sufficiency). Write `.claude/extensions/<id>/extension.yaml` against the schema field inventory (`.claude/schemas/extension.schema.yaml`: `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, `contributions`; real field `contributions[].subroutines`) and `.claude/extensions/<id>/extension.md` with rationale plus the `## Phase Contracts` `### Coverage` table (`produced_by | consumed_by` rows for each extension-internal phase boundary), parsed by `.claude/hooks/infrastructure/phase-contracts-coverage.ts`. Report required blueprint `extension_points[]` wiring as an operator next-step; never edit a blueprint.
7. **Inline verification stage in `SKILL.md`.** The skill's runtime output check runs only the focused gate `bun .claude/hooks/tests/test-extension-verify-gates.ts` against the authored extension.
8. **Build-time verification (implementer action, not skill body).** After scaffolding the skill, run `bun run framework:verify` once — adding a skill changes the framework registry/shape inventory, and that script runs `skills:scan` (`.claude/hooks/scripts/scan-skill-shape.ts`) plus the extension verifier, even though no TypeScript runtime surface was edited (`package.json`).
9. **Acceptance run.** Drive the skill against the `fixture-extension-proof` intent, writing to a scratch extension id (never overwriting `.claude/extensions/fixture-extension-proof/`), and confirm the generated definition is shape-equivalent to the fixture and passes `test-extension-verify-gates.ts` unedited. The production fixture stays untouched so its registry-clean assertion stays green.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-15
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: I-ready in control-root state; review requested against implemented worktree
- Merge readiness: ready for independent check
- Summary: The added skill is narrowly scoped, the focused/framework verification passes, the contribution target-phase miss handling is fixed, and the scratch fixture-equivalence acceptance run is complete.

#### Fix Checklist
- [x] `validation/sufficiency-analysis.md` must block when a contribution's `target_phase` is not found in each named candidate target blueprint before it can path-check contributed subroutines.
  - [x] Match `.claude/hooks/tests/test-extension-verify-gates.ts` target-phase behavior for attaching blueprints: missing target phases are blocking findings, not clean sufficiency.
  - [x] Preserve the no-blueprint-edit rule; report the gap or clarification need without mutating candidate blueprints.
- [x] Run and record the acceptance check from Ordered Execution Structure item 9.
  - [x] Drive `meta-create-extension` against the `fixture-extension-proof` intent into a scratch extension id.
  - [x] Confirm the scratch definition is shape-equivalent to `.claude/extensions/fixture-extension-proof/`.
  - [x] Confirm the scratch output passes `bun .claude/hooks/tests/test-extension-verify-gates.ts` unedited and leaves `.claude/extensions/fixture-extension-proof/` untouched.

## Regression Checklist

- [x] `bun run hooks:typecheck` clean (no TypeScript surface changed, but confirm the scan picks up the new skill cleanly).
- [x] `bun .claude/hooks/tests/test-extension-verify-gates.ts` green, including the production-registry-clean assertion (fixture untouched).
- [x] `bun run framework:verify` green after scaffolding (skills:scan + extension verifier).
- [x] No diff to `.claude/extensions/fixture-extension-proof/` after the acceptance run.
- [x] No diff to waves 01-03 runtime mechanism, blueprint `extension_points[]` ownership, or `.claude/docs/extensions.md`.

## Rollout Notes

Pure additive skill authoring — a new skill directory plus two-file extension output. No runtime mechanism change, no migration residue. The only framework-wide surface touched is the skill registry/shape inventory, covered by the build-time `framework:verify` run. Acceptance writes to a scratch target, so there is no production-fixture rollback concern.

## Done Means

The operator can run one skill that plans an extension's phases and contributions, halts with a routed structured report when any referenced skill or consumer subroutine is missing, and on clean sufficiency scaffolds a two-file `extension.yaml` + `extension.md` definition that passes the extension verify gates unedited and regenerates a definition shape-equivalent to the proven fixture — without authoring skills, editing consumer skills, editing blueprints, or mutating the runtime mechanism.

## Grounding Anchors

- `.claude/workflow/skill-shape-contract.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-blueprint/subroutines/analysis/semantic-matching.md`
- `.claude/skills/meta-create-blueprint/subroutines/analysis/skill-gap.md`
- `.claude/skills/meta-create-blueprint/subroutines/detection/subroutine-scanning.md`
- `.claude/skills/meta-create-blueprint/subroutines/validation/skill-existence.md`
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`
- `.claude/skills/meta-create-skill/subroutines/semantic/description-generation.md`
- `.claude/skills/meta-create-skill/subroutines/validation/placeholder-scanning.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/hooks/infrastructure/subroutine-registry.ts`
- `.claude/hooks/infrastructure/extension-registry.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/schemas/extension.schema.yaml`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/docs/extensions.md`
- `.claude/extensions/fixture-extension-proof/extension.yaml`
- `.claude/extensions/fixture-extension-proof/extension.md`
- `package.json`

## Doc/Code Tensions

- **Resolved (was planning Open Question #2):** whether the extension verifier independently proves `phases[].skill` directory existence. Confirmed-negative by both consultants against `.claude/hooks/infrastructure/extension-registry.ts` (`coercePhase` only `String(raw.skill)`s the value; `readExtensionRegistry` never resolves the skill to disk) and `.claude/hooks/tests/test-extension-verify-gates.ts` (the four gates are `attach-point`, `extension-schema`, `phase-contracts`, `subroutine`; `phaseSubroutineFindings` only uses `phase.skill` to resolve a subroutine path, so a phase naming a skill with no subroutines never has its skill touched). The authoring-time `skill-registry.ts manifest` check is therefore a true gate, not a convenience.
- `subroutine-registry.ts` has no CLI entrypoint; "validate via `subroutine-registry.ts`" means use its path contract (`resolveSubroutinePath` / `subroutineFileExists`) as a library-shaped direct path check, not an executable invocation. (Confirmed against `.claude/hooks/infrastructure/subroutine-registry.ts`.)
- `skill-registry.ts` "catalog-only" means no semantic scoring, not non-disk-backed: the `manifest` CLI is disk-backed (`fs.existsSync(<prefix>-<name>/SKILL.md)`) and resolves aliases via `aliasMap`, so it is the authoritative existence gate but its output must be canonicalized before persisting. (Confirmed against `.claude/hooks/infrastructure/skill-registry.ts`.)

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-15: Independent implementation positions written by both consultants; both rebuttal addendums written.
- 2026-06-15: Implementation synthesis. Both consultants converged on a definition-only meta-skill mirroring `meta-create-blueprint`. Resolved the one design fork (subroutine count) to four partitions on host precedent, with verification folded inline and the count a soft target. Adopted Codex's three rebuttal tightenings: mirror the host meta-skill frontmatter shape rather than freeze an abbreviated field list; phrase the build-time `framework:verify` reason as registry/shape-inventory change; and run acceptance against a scratch target so the production fixture is never overwritten. Carried forward Claude's refinements (conditionally-required candidate blueprint with `NEEDS_CLARIFICATION` halt, alias canonicalization, no-CLI subroutine path check, existence-only routing). Recorded the phase-skill-existence Doc/Code Tension as resolved confirmed-negative. No decision fork remains; brief awaits operator approval to begin execution.
- 2026-06-15: Review - Codex (GPT-5). Checked implemented worktree against the plan. `skills:scan --json`, `hooks:typecheck`, `test-extension-verify-gates.ts`, and `framework:verify` passed; scoped diff showed no production fixture, waves 01-03 runtime, blueprint ownership, or `.claude/docs/extensions.md` changes. Required fixes were found for contribution target-phase miss handling and the scratch fixture-equivalence acceptance run.
- 2026-06-15: Review fixes - Codex. Added blocking handling for missing contribution target phases in named candidate blueprints, completed the scratch fixture-equivalence acceptance run, removed the scratch extension directory, and reran `skills:scan --json` plus `test-extension-verify-gates.ts` green.
