# Position

Codex agrees with the planning brief's core diagnosis: the framework does not need a broader orchestrator, and it does not need a guessing-based handoff compiler. It needs a deterministic pre-spawn drafting helper that can assemble only contract-backed handoff fields, report everything else as structured work for the orchestrator, and leave existing hooks as the final enforcement boundary.

The best planning direction is a TypeScript resolver CLI that lives beside the existing hook infrastructure, reuses current contract sources, and emits a `ResolverReport` without writing handoff files or spawning skills. The resolver should be treated as Step 2 drafting assistance for `.claude/workflow/orchestrator/invoke-contract.md`, not as a new PreToolUse gate and not as prose-only guidance.

The repo evidence supports this direction:

- `.claude/hooks/infrastructure/skill-registry.ts` already exposes skill manifests, `produces`, workspace, and output scope without semantic scoring.
- `.claude/hooks/types/contracts.ts` already contains the shared manifest and skill contract types where resolver report types can be added.
- `.claude/workflow/skill-dependencies.yaml` already maps input keys to producer skills, output path patterns, prerequisites, fallback options, and directory-vs-file format.
- `.claude/workflow/orchestrator/invoke-contract.md` already separates Step 2 input resolution from Step 3 on-disk verification, Step 4 user authority, Step 5 handoff writing, and hook-owned enforcement.
- `.claude/hooks/validation/validate-handoff-schema.ts` already enforces manifest-required inputs, path existence, `verified_inputs`, path security, output path policy, subroutine shape, and blueprint-mode objective presence.

That means the resolver should not become an alternate validator. It should produce a draft and diagnostics that make the orchestrator less likely to forget required inputs, stale paths, output/log path shapes, or overlay intent. The validator should continue to reject invalid final handoffs.

# Recommended Direction

Implement the resolver as a deterministic, read-only TypeScript helper with a CLI, for example `.claude/hooks/infrastructure/handoff-resolver.ts`, and define its shared types in `.claude/hooks/types/contracts.ts`.

Recommended report shape:

```ts
type ResolverStatus = 'RESOLVED' | 'AMBIGUOUS' | 'MISSING';

interface ResolverField {
  key: string;
  status: ResolverStatus;
  source: ResolverSource;
  value?: unknown;
  candidates?: ResolverCandidate[];
  evidence_paths: string[];
  verification_required: boolean;
  disambiguator_required?: string;
}

interface ResolverReport {
  draft_handoff: Partial<HandoffObject>;
  resolved_fields: ResolverField[];
  ambiguous_fields: ResolverField[];
  missing_fields: ResolverField[];
  verification_actions: VerificationAction[];
  orchestrator_next_steps: OrchestratorNextStep[];
}
```

The exact type names can follow repo conventions during implementation, but the semantics should be fixed in planning: `RESOLVED` means "safe to draft from a contract-backed source"; it does not mean "safe to skip Step 3 verification." Every path-backed or deliverable-backed resolved field should still produce a verification action, and only the orchestrator's subsequent filesystem verification should allow promotion into `verified_inputs`.

The resolver should consume narrow inputs:

- target skill name;
- mode (`blueprint` or `direct`);
- optional blueprint, phase, scope, subroutine, and workspace context;
- existing handoff draft values, if any;
- structured user overlay for Direct-mode custom values;
- known prior execution logs or verified prior output references supplied by the orchestrator;
- current repo filesystem state for exact path existence checks.

Resolution precedence should stay exactly as the brief proposes, with one refinement: explicit existing handoff values and Direct-mode user overlay should both be treated as authoritative only after path-security validation and filesystem verification planning. If a user overlay path is invalid or missing, the resolver should not replace it with a blueprint default. It should report the overlay key as needing orchestrator action with the invalid or missing evidence preserved.

Recommended precedence:

1. Explicit existing handoff value.
2. Direct-mode user overlay (`inputs.*`, `objective`, output paths, constraints, `libraries.force_load`).
3. Prior verified skill output or execution log supplied by the orchestrator.
4. Blueprint phase contract.
5. Skill manifest and `skill-dependencies.yaml` pattern.
6. Exact canonical framework path.
7. Ambiguous candidates, listed but not selected.
8. Missing required value, with next-step guidance.

Direct-mode overlay should be a structured object, not an instruction buried in prose. Keys present in the overlay should become resolver-owned protected keys. The resolver may validate and report problems for those keys, but must not mutate, normalize into a different meaning, or replace them with blueprint defaults.

Shared-business handling should be split into two explicit contracts:

- Exact named inputs, such as `business_info_path`, `media_manifest_path`, `source_photos_path`, and `team_data_path`, may resolve only to declared canonical paths after existence checks.
- Broad discovery inputs, especially `business_data_path`, may receive `/.spec/shared/business/` only when the receiving skill declares that it performs category-aware discovery.

The resolver should never choose arbitrary shared-business subfolders based on name similarity, folder count, or confidence. If multiple plausible subfolders exist and no exact contract names one, the field is `AMBIGUOUS`. If none exist and the field is required, the field is `MISSING`.

Documentation should change only where the orchestrator needs to know how to use the resolver:

- update `.claude/workflow/orchestrator/invoke-contract.md` Step 2 to call the resolver during drafting;
- update `.claude/workflow/orchestrator/input-resolution.md` to describe overlay passing and report consumption;
- add a focused `.claude/workflow/orchestrator/handoff-drafting.md` if the resolver contract is too large for existing pages;
- keep `halt.md`, spawn authority, and post-run verification behavior conceptually unchanged.

# Risks

The largest risk is boundary creep. If the resolver starts ranking project folders, synthesizing objectives, selecting shared-business categories, or deciding which producer skill to run, it becomes the planner the brief explicitly rejects. Planning should prohibit semantic scoring and keep all unresolved choices in `AMBIGUOUS` or `MISSING` diagnostics.

A second risk is weakening verification by making `RESOLVED` sound final. The repo already has two important enforcement layers: the orchestrator's Step 3 verification and `validate-handoff-schema.ts` validation. The resolver must preserve both. In implementation terms, `verification_required: true` should be a first-class report property for every path-backed or deliverable-backed field.

A third risk is duplicating contract sources. The resolver should reuse `skill-registry.ts`, `contracts.ts`, `skill-dependencies.yaml`, and any canonical path table extracted from existing runbooks. It should not maintain a parallel hard-coded model of every skill if an existing manifest or dependency surface can supply the same fact.

A fourth risk is schema drift between `ResolverReport.draft_handoff` and the real handoff validator. Planning should require tests that feed resolver-derived drafts into `validate-handoff-schema.ts`, including failures when `verified_inputs` has not yet been populated. This catches accidental mismatch early.

A fifth risk is treating Direct-mode user overlay as automatically correct. User overlay is authoritative, but not magically valid. The resolver should protect it from replacement while still reporting invalid paths, missing files, path-security failures, or output-shape conflicts as orchestrator action items.

# Simpler Alternative

The smallest acceptable alternative is a prose-only resolver protocol added to `input-resolution.md` and `invoke-contract.md`. It would document the precedence table, Direct-mode overlay protection, shared-business rules, and `RESOLVED`/`AMBIGUOUS`/`MISSING` meanings without adding code.

That alternative is useful as a first documentation slice but insufficient as the final plan. The specific failures in the brief are mechanical: forgotten required inputs, stale copied paths, incomplete `verified_inputs`, and drifted output/log paths. Prose keeps those checks in the orchestrator's long-lived context, which is where the failures originate. A CLI report gives the orchestrator a fresh, structured checklist at the exact point of handoff drafting.

If implementation risk needs to be reduced, the plan can phase the CLI narrowly:

1. Add types and a read-only CLI that resolves manifest-required inputs and output/log path shape.
2. Add Direct-mode overlay preservation.
3. Add dependency-registry and canonical-path resolution.
4. Add shared-business ambiguity handling.
5. Add broader fixtures and hook-parity tests.

This staged version still preserves the main architectural decision: code-backed drafting diagnostics, not prose-only reminders and not a blocking hook.

# Checklist

- [ ] Add resolver report and field status types to `.claude/hooks/types/contracts.ts` or a nearby shared contract module.
- [ ] Implement `.claude/hooks/infrastructure/handoff-resolver.ts` as a read-only helper with a CLI entrypoint.
- [ ] Reuse `getSkillByName`, `getSkillInputs`, and existing path helpers instead of rescanning skill files independently.
- [ ] Read `.claude/workflow/skill-dependencies.yaml` through one typed loader; do not duplicate producer-pattern data in code.
- [ ] Represent Direct-mode user overlay as structured data with protected keys for `inputs`, `objective`, output paths, constraints, and `libraries.force_load`.
- [ ] Preserve overlay values exactly in meaning; validate/report them without replacing them with blueprint defaults.
- [ ] Implement the explicit precedence order and stop at the first contract-backed resolution.
- [ ] For ambiguous filesystem candidates, list candidates and evidence paths but leave the field out of `draft_handoff.inputs`.
- [ ] For missing required fields, emit orchestrator next steps that distinguish targeted read, glob, prior-log inspection, producer-skill invocation, and user question.
- [ ] Treat `RESOLVED` as draft-time only; emit verification actions for every path-backed or deliverable-backed field.
- [ ] Populate `verified_inputs` only after orchestrator Step 3 verification, not directly from resolver status.
- [ ] Preserve `validate-handoff-schema.ts` as the authoritative validator for manifest required inputs, variant rules, `one_of`, path security, output path policy, `verified_inputs`, subroutine shape, and blueprint objective requirements.
- [ ] Split shared-business rules into exact named inputs and broad discovery inputs.
- [ ] Resolve exact shared-business inputs only when a declared canonical path exists and the receiving input contract matches.
- [ ] Pass `/.spec/shared/business/` as a broad discovery root only when the skill declares category-aware discovery.
- [ ] Add fixtures for a single-file input, a directory input, a deliverable-backed input, Direct-mode overlay preservation, and shared-business ambiguity.
- [ ] Add hook-parity tests that prove resolver-derived drafts still fail validation when required verification evidence is missing.
- [ ] Update `invoke-contract.md` Step 2 to call the resolver before final handoff writing.
- [ ] Update `input-resolution.md` to describe report consumption and Direct-mode overlay passing.
- [ ] Add or update a focused handoff-drafting runbook for CLI usage, statuses, precedence, and examples.
- [ ] Keep user-facing workflow modes, PROCEED authority, HALT protocol, and post-run deliverable verification unchanged.

## Rebuttal Addendum

Claude's independent position substantially agrees with Codex on the central architecture: a side-effect-free TypeScript resolver CLI at invoke-contract Step 2, not prose-only guidance and not a new hook. Codex accepts that convergence as strong evidence for the synthesis. Both positions independently land on the same core boundary: the resolver drafts and diagnoses; the orchestrator verifies, asks, writes, and receives user authority; hooks remain authoritative.

Codex also agrees with Claude's hardening of several edge surfaces:

- `RESOLVED` must be explicitly draft-time only, with `verification_required: true` on path-backed or deliverable-backed fields.
- Direct-mode user intent should enter as a typed `user_overlay`, and unknown overlay keys should be rejected at the resolver boundary rather than silently dropped.
- The resolver must consult subroutine input manifests, because `validate-handoff-schema.ts` already gives subroutine inputs priority when present.
- The resolver should not synthesize `user_confirmation`, `outputs.ownership`, advanced prompt-facing fields, or arbitrary `work.items` in v1.
- Shared-business behavior needs declarative exact-canonical and broad-discovery lists, not path similarity.

The main place Codex would temper Claude's proposal is canonical-path ownership. Claude recommends extending `skill-dependencies.yaml` and `generate-skill-deps.ts` governance so canonical paths are machine-readable there. That may be the right end state, but planning should not require generator redesign as a prerequisite for v1. The safer implementation contract is: v1 must have one machine-readable canonical-path source used by the resolver and covered by tests. If that can be added to `skill-dependencies.yaml` without destabilizing generation, do it. If not, add a small dedicated canonical-path contract next to the resolver and update the runbooks to point to it as source-of-truth. The important planning decision is single-source machine readability plus drift tests, not the exact host file.

Codex partly agrees with Claude's `media_path` point but would choose the narrower synthesis path: keep existing `input-resolution.md` Step 2.6 behavior unchanged for v1 unless implementation explicitly moves it into the resolver and deletes the duplicate prose in the same patch. Media auto-resolution is already a small working rule. It should not become a blocker for the handoff resolver's core purpose. The synthesis should require "one owner only" for media auto-resolution, but should not require migrating it into the resolver before the first resolver can land.

Codex also wants one refinement to Claude's "overlay keys become RESOLVED and frozen" language. Overlay values are authoritative against replacement, but an invalid overlay path should not be described as cleanly `RESOLVED` in a way that could be adopted into `draft_handoff` without alarm. Better semantics: the resolver records the overlay source as protected, preserves the exact value, emits a blocking verification or validation diagnostic when the value is invalid or missing on disk, and forbids fallback replacement. In the final report this can still appear in `resolved_fields` with `verification_required: true` plus an action, or in a separate invalid/protected diagnostic. The synthesis should pick wording that prevents the orchestrator from treating a bad overlay path as ready just because the user supplied it.

On scope, Codex agrees with Claude's v1 limit: focus on core fields, `inputs`, output path shape, manifest/dependency/canonical resolution, Direct-mode overlay, and shared-business ambiguity. Delta fields, fidelity sources, libraries, and advanced work surfaces should be carried through only from explicit existing handoff, overlay, or blueprint contract. The resolver should not infer them.

For synthesis, Codex recommends merging the two positions into this decision:

1. Approve the resolver as a side-effect-free TypeScript CLI at `.claude/hooks/infrastructure/handoff-resolver.ts`.
2. Define shared report and overlay types in `.claude/hooks/types/contracts.ts` or an adjacent contract file.
3. Make `RESOLVED` draft-time only; Step 3 verification and `verified_inputs` promotion remain orchestrator-owned.
4. Treat user overlay keys as protected from replacement while still reporting invalid or unverifiable values.
5. Add one machine-readable canonical-path/shared-business contract, with tests preventing drift from runbook guidance.
6. Keep v1 narrow and explicitly carry advanced fields only from existing explicit sources.
7. Add hook-parity, overlay, shared-business ambiguity, subroutine-manifest, and media-owner regression coverage.

## Addendum Log

- Replaced placeholder with Codex's independent planning position after reading `planning/plan.md` and relevant framework surfaces, without reading `planning/claude.md`.
- Added Codex rebuttal after reading Claude's independent planning position only; Claude's rebuttal addendum was not read or answered.
