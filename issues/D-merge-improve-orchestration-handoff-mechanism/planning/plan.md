# Improve Orchestration Handoff Mechanism — Planning Brief (Synthesized)

## User Intent Snapshot

**Requested change.** Introduce a contract-based pre-spawn handoff resolver that drafts only the parts of a handoff the framework can prove, classifies the rest as `AMBIGUOUS` or `MISSING`, and hands those diagnostics back to the orchestrator. Do not replace orchestrator judgement, do not introduce guessing, and do not change the user-facing mental model.

**Outcome sought.** Common mechanical handoff mistakes (forgotten required inputs, incomplete `verified_inputs`, stale path copies, drifted output and log paths, Direct-mode custom values overwritten by blueprint defaults, shared-business subfolders misread as stable) stop happening, while project-specific intent and sparse shared-business shape are left untouched.

**Why this matters now.** The current invoke contract relies on the orchestrator assembling handoff JSON from long-lived context across user messages, blueprint state, prior logs, skill manifests, and filesystem globs. The same context that gives the orchestrator flexibility also makes it the mechanical failure point. A naïve deterministic "handoff compiler" would make the problem worse by silently picking arbitrary folders or rewriting user-provided custom intent. The framework needs a narrower, contract-only drafting layer.

**Constraints and exclusions.**

- Do not add user-facing workflow modes or new required commands.
- Do not replace the orchestrator with a fully automatic planner.
- Do not infer meaning from arbitrary folder names.
- Do not use confidence scoring or semantic guessing for required handoff paths.
- Do not overwrite Direct-mode custom paths with blueprint defaults.
- Do not rewrite user-supplied custom prompt intent into a generic objective.
- Do not bypass PreToolUse hook enforcement (`validate-handoff-schema.ts`, manifest required inputs, `verified_inputs` coverage, path security, spawn authority).
- The resolver is not an alternate validator — `validate-handoff-schema.ts` remains authoritative.

**Decision trigger.** Approve the resolver's shape, ownership boundary (orchestrator-time drafting tool, not a new hook layer), precedence rules, Direct-mode overlay contract, shared-business two-behavior contract, canonical-path single-source rule, and v1 scope. Once approved, the implementation phase can be opened.

## Scope

In scope:

- Add `.claude/hooks/infrastructure/handoff-resolver.ts` as a deterministic, side-effect-free TypeScript helper with a CLI entrypoint, sibling in shape to `skill-registry.ts`.
- Define `ResolverReport`, `ResolverField`, `ResolverSource`, `VerificationAction`, `OrchestratorNextStep`, and `UserOverlay` types in `.claude/hooks/types/contracts.ts` (or an adjacent contract module if repo convention prefers it).
- Codify the eight-level resolution precedence, applied field by field and short-circuiting at the first contract-backed source.
- Preserve Direct-mode user input as a typed `user_overlay` object whose keys are protected from replacement; invalid or unverifiable overlay values surface as `AMBIGUOUS` entries with `source: user_overlay` and a `fix_overlay` next-step, never replaced by blueprint defaults or canonical paths.
- Split shared-business resolution into two explicit declarative contracts (exact-named vs broad-discovery). Any shared-business path outside either contract becomes `AMBIGUOUS` when multiple candidates exist and `MISSING` when none do. No ranking, frequency, or semantic tiebreakers.
- Integrate the resolver at invoke-contract Step 2 without weakening Step 3 Glob verification or Step 4 user authority.
- Consult per-subroutine input manifests alongside the top-level skill manifest so subroutine-bearing handoffs report the correct MISSING set.
- Enforce one owner for `media_path` auto-resolution — either the resolver or `input-resolution.md` Step 2.6, not both.
- Provide one machine-readable canonical-path source used by the resolver and covered by drift tests. Host it in `skill-dependencies.yaml` under `generate-skill-deps.ts` governance when that can be added without destabilizing generation; otherwise add a small dedicated canonical-path contract file adjacent to the resolver and update the runbooks to reference it as source-of-truth.
- Carry `fidelity_sources`, `libraries.force_load`, `outputs.ownership`, `work.items`, `options`, `user_confirmation`, and `delta.*` through only from explicit sources (existing handoff, user overlay, or blueprint phase contract). The resolver does not synthesize them.
- Add regression coverage: manifest-required fixtures for exemplar skills, Direct-mode overlay preservation, shared-business ambiguity, subroutine-manifest resolution, `media_path` single-owner test, delta-handoff preservation, and a hook-parity test against `validate-handoff-schema.ts`.

Out of scope:

- Replacing the orchestrator with an automatic planner.
- Inferring meaning from arbitrary folder names.
- Confidence scoring or semantic guessing for required handoff paths.
- Overwriting Direct-mode custom paths with blueprint defaults.
- Rewriting custom prompt intent into a generic objective.
- Adding user-facing workflow modes, commands, PROCEED tokens, or overrides.
- Moving skill-owned discovery into the resolver.
- Synthesizing any advanced handoff field (`fidelity_sources`, `libraries.force_load`, `outputs.ownership`, `work.items`, `options`, `user_confirmation`, `delta.*`) in v1.

## Non-Goals

- Not a new PreToolUse hook and not an enforcement layer.
- Not a replacement for `skill-dependencies.yaml`, `input-verification-prompts.md`, skill input manifests, or `validate-handoff-schema.ts`.
- Not a blueprint-planning engine.
- Not a behavior change to the HALT protocol, parallel policy, deliverable verification policy, or spawn authority.

## Deliverables

- `.claude/hooks/infrastructure/handoff-resolver.ts` (new): read-only TypeScript helper with a CLI entrypoint.
- `.claude/hooks/types/contracts.ts` (extended): `ResolverReport`, `ResolverField`, `ResolverSource`, `VerificationAction`, `OrchestratorNextStep`, `UserOverlay`.
- Machine-readable canonical-path contract, hosted in `skill-dependencies.yaml` if generator work permits, otherwise in a small adjacent contract file named by implementation.
- Runbook updates:
  - `.claude/workflow/orchestrator/invoke-contract.md` Step 2 — call the resolver during drafting; Step 3 unchanged.
  - `.claude/workflow/orchestrator/input-resolution.md` — document `user_overlay` shape and `ResolverReport` consumption; align `media_path` ownership with the chosen owner.
  - `.claude/workflow/orchestrator/handoff-drafting.md` (new): CLI reference, `ResolverReport` shape, precedence table, two-behavior shared-business contract, anti-patterns.
  - `.claude/workflow/orchestrator/halt.md` — one-paragraph note that pre-spawn resolver use reduces but does not remove the HALT protocol.
- Regression fixtures and tests (see Acceptance Criteria).

## Inputs Reviewed

- `issues/P-draft-improve-orchestration-handoff-mechanism.md` (seed report, imported and then removed after folder creation; record preserved here).
- `.claude/workflow/orchestrator.md`, `invoke-contract.md`, `handoff-schema.md`, `input-resolution.md`, `input-manifest.md`, `halt.md`, `verification.md`.
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md`, `kit/delta-handoff-checklist.md`.
- `.claude/workflow/skill-dependencies.yaml` (generated by `.claude/workflow/scripts/generate-skill-deps.ts`).
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/skill-registry.ts`, and path helpers in `.claude/hooks/infrastructure/paths.ts`.
- `planning/claude.md` (independent position + rebuttal addendum).
- `planning/codex.md` (independent position + rebuttal addendum).

## Findings

1. The framework already holds most of the raw material: skill input manifests, `skill-dependencies.yaml`, the canonical-path kit, the handoff-schema validator, the HALT "check existing resources" step. The gap is not missing contracts; it is that every spawn reassembles them from the orchestrator's long-lived context, which is where mechanical drift originates.
2. A deterministic drafting tool that runs every spawn and emits a structured, machine-checkable draft is the right shape of intervention. Prose-only guidance is exactly the pattern that is drifting today. A new PreToolUse hook would duplicate `validate-handoff-schema.ts` and blur the separation the seed brief asks for.
3. `RESOLVED` must stay a draft-time classification. Every path-backed or deliverable-backed RESOLVED field carries `verification_required: true`, and `verified_inputs` is populated only after the orchestrator performs Step 3 Glob verification on the filesystem. `validate-handoff-schema.ts` remains the authoritative blocker for `verified_inputs` coverage.
4. Direct-mode user input must enter as a typed overlay, not as a free-form note in prompt context. The current overwrite bug exists because custom paths and custom objectives survive only as natural-language remarks that blueprint-default prose can silently override. Overlay values are protected against replacement but are still validated; invalid overlay values surface as `AMBIGUOUS` with `source: user_overlay` and a `fix_overlay` next-step — never silently substituted.
5. Shared-business resolution is two contracts, not one. Exact-named inputs (`business_info_path`, `media_manifest_path`, `source_photos_path`, `team_data_path`, `brand_assets_path`) resolve only to declared canonical paths. Broad-discovery inputs receive the shared-business root only when the receiving skill declares category-aware discovery. Any other shared-business subfolder is `AMBIGUOUS` (or `MISSING`), never auto-picked.
6. Per-subroutine input manifests must be mirrored by the resolver. `validate-handoff-schema.ts` already loads subroutine inputs from `subroutines/[partition]/[name].md`; a resolver that reads only top-level manifests under-reports MISSING fields on `dev-build-astro`'s `prep/*`, `phases/component-build`, and `phases/page-assembly` flows. Both consultants agreed on this explicitly.
7. Delta handoffs must coexist: delta-excluded items stay verbatim in `draft_handoff.delta.items_excluded`, and the resolver must not re-resolve their keys. Accept delta context through explicit resolver inputs (`--existing-handoff` + `--delta-scope`) rather than re-parsing.
8. The resolver must be side-effect-free, idempotent, and pure under identical inputs. The orchestrator iterates — call resolver, surface diagnostics, gather answers, update overlay, call resolver again — and that loop only closes if the resolver carries no hidden state.
9. Reuse existing framework surfaces aggressively: `getSkillByName`, `getSkillInputs`, subroutine manifest loader, `paths.ts` path-security helpers, and `skill-dependencies.yaml` loader. The resolver introduces no parallel hard-coded models.
10. Canonical paths need a single machine-readable source. Best case, they live inside `skill-dependencies.yaml` and the canonical-path kit (`kit/input-verification-prompts.md`) is validated from the YAML. If extending `generate-skill-deps.ts` for that is destabilizing in v1, ship a small dedicated contract file adjacent to the resolver and make the kit reference it. The non-negotiable is single-source plus drift tests, not the host file.
11. `media_path` auto-resolution must have exactly one owner. The simplest v1 path is to leave `input-resolution.md` Step 2.6 unchanged and declare `media_path` a resolver-skip key, unless the same patch that introduces the resolver also migrates Step 2.6 and deletes the prose. "One owner only" is the invariant; the migration itself is not a gate for v1.
12. The v1 resolver is narrow: `inputs`, `outputs.log_path`, `outputs.deliverable_path` / `outputs.deliverable_dir` (when the manifest declares them), and the core fields. Advanced fields (`fidelity_sources`, `libraries.force_load`, `outputs.ownership`, `work.items`, `options`, `user_confirmation`, `delta.*`) pass through only from explicit sources. No synthesis.
13. Phase ordering: overlay preservation ships in phase 1. Shipping required-input resolution without overlay protection would actively reintroduce the overwrite bug this issue exists to fix; that is unacceptable even as a transitional state.

## Judge Synthesis

Both consultants converged on every structural decision: the resolver placement, the `ResolverReport` shape, the eight-level precedence, the Direct-mode overlay protection rule, the two-behavior shared-business contract, the RESOLVED-as-draft-time discipline, the resolver-is-not-a-validator framing, the runbook update list, and the v1 scope boundary. Four genuine forks remained; all resolve cleanly on the evidence.

- **Canonical-path ownership (Fork A).** Merged. Claude's "YAML-owned, generator-governed, drift-tested" target stays the goal because it gives a single truth that cannot silently diverge from the canonical-path kit. Codex's pragmatic hedge — if generator redesign is destabilizing in v1, ship a small dedicated contract file — becomes the permitted fallback. Both variants satisfy the non-negotiable: exactly one machine-readable source of canonical paths, with tests that fail when the runbook kit and the machine source disagree.
- **`media_path` auto-resolution home (Fork B).** Codex. Keeping the existing Step 2.6 behavior for v1 unless the same patch migrates and deletes the prose is lower-risk and preserves a working rule. Claude's "one owner only" invariant is retained; Codex's version just declines to gate v1 on the migration itself.
- **Phase-1 scope (Fork C).** Claude. Overlay preservation must ship in phase 1, because phase 1 without overlay can actively overwrite Direct-mode custom paths — the bug this issue exists to fix. Codex's staged-delivery sequence is otherwise accepted, with phases 1 and 2 collapsed into one phase-1 delivery.
- **Invalid-overlay reporting (Fork D).** Merged. Keep three statuses (`RESOLVED` / `AMBIGUOUS` / `MISSING`). Invalid or unverifiable overlay values become entries in `ambiguous_fields` with `source: user_overlay`, `verification_required: true`, and a corresponding `orchestrator_next_steps` entry of type `fix_overlay`. This honors the seed brief's three-outcome contract while ensuring the orchestrator never adopts a bad overlay path silently.

Codex's rebuttal tightened three points that this synthesis adopts verbatim: (a) overlay is authoritative against replacement but not magically valid — path-security validation and existence checking still run at the resolver boundary; (b) the resolver reuses `getSkillByName`, `getSkillInputs`, and existing path helpers instead of rescanning skill files; (c) `skill-dependencies.yaml` is read through one typed loader rather than duplicated in code. Claude's rebuttal added five items Codex did not initially address but which Codex's own rebuttal confirmed or left uncontested: the resolver must mirror the subroutine manifest loader (Codex's rebuttal confirmed this); delta handoffs must be carried through without re-resolution; the resolver must be idempotent under identical inputs; the CLI flag surface must be concrete (`--mode`, `--blueprint`, `--phase`, `--scope`, `--subroutine`, `--workspace`, `--overlay`, `--prior-log`, `--existing-handoff`, `--delta-scope`, `--state`); `fidelity_sources` joins `libraries.force_load` as overlay-only in v1.

## Decision

Approve the resolver as synthesized above. Proceed to the implementation phase on this decision set once the user authorizes.

## Dependencies

- `.claude/hooks/infrastructure/skill-registry.ts` — source of `getSkillByName`, `getSkillInputs`, subroutine manifest loader.
- `.claude/hooks/infrastructure/paths.ts` — path helpers and path-security constants; the path-security rules now need to be shared between `validate-handoff-schema.ts` and the resolver.
- `.claude/workflow/skill-dependencies.yaml` and `.claude/workflow/scripts/generate-skill-deps.ts` — producer registry and (preferred) host for canonical paths.
- `.claude/hooks/validation/validate-handoff-schema.ts` — authoritative final validator; used unchanged.

## Detailed Checklist

### Workstream 1 — Types and CLI surface

- [ ] Add `ResolverReport`, `ResolverField`, `ResolverSource`, `VerificationAction`, `OrchestratorNextStep`, and `UserOverlay` to `.claude/hooks/types/contracts.ts`.
- [ ] `ResolverField.status` is one of `RESOLVED | AMBIGUOUS | MISSING`.
- [ ] `ResolverField.source` is one of `existing_handoff | user_overlay | prior_verified_output | blueprint_phase_contract | skill_manifest | skill_dependencies_yaml | canonical_path | filesystem`.
- [ ] Every path-backed or deliverable-backed `ResolverField` carries `verification_required: true`.
- [ ] `OrchestratorNextStep.type` includes `ask_user`, `run_producer`, `glob`, `read`, `inspect_prior_log`, and `fix_overlay`.
- [ ] Implement `.claude/hooks/infrastructure/handoff-resolver.ts` with the CLI surface: `draft <skill-name> --mode <blueprint|direct> [--blueprint <name>] [--phase <name>] [--scope <name>] [--subroutine <id>] [--workspace <name>] [--overlay <json-file-or-inline>] [--prior-log <path>...] [--existing-handoff <path>] [--delta-scope <json>] [--state <path>]`.
- [ ] Emit exactly one JSON `ResolverReport` document on stdout; no additional output, no disk writes, no Task spawns, no hook invocations, no network calls.
- [ ] Reject unknown `user_overlay` keys at the CLI boundary with a non-zero exit and a clear error; do not silently drop.

### Workstream 2 — Precedence and resolution

- [ ] Implement the eight-level precedence, first match wins per field:
  1. existing handoff value;
  2. Direct-mode `user_overlay`;
  3. prior verified skill output or execution log supplied via `--prior-log`;
  4. blueprint phase contract;
  5. skill manifest and `skill-dependencies.yaml` `output_path_pattern`;
  6. exact canonical framework path;
  7. ambiguous candidates (list, do not select);
  8. missing required value.
- [ ] No semantic similarity, path frequency, or session-history tiebreakers. "Most recent" is never a tiebreaker.
- [ ] Reuse `getSkillByName` and `getSkillInputs` for manifest loading; do not reparse skill files.
- [ ] Load `skill-dependencies.yaml` through one typed loader; do not duplicate producer-pattern data in code.
- [ ] Mirror the subroutine manifest loader used by `validate-handoff-schema.ts`; when a handoff carries `subroutine`, resolve both top-level and subroutine inputs.
- [ ] Keep `delta.items_excluded` and the keys those items touch unchanged from the `--existing-handoff` input; do not re-resolve excluded keys.
- [ ] Carry `fidelity_sources`, `libraries.force_load`, `outputs.ownership`, `work.items`, `options`, and `user_confirmation` through only from explicit sources. Do not synthesize.
- [ ] Guarantee idempotence: the same inputs must produce the same `ResolverReport`. No cached state. No hidden accumulation.

### Workstream 3 — Direct-mode `user_overlay`

- [ ] Define the overlay shape: `inputs.*`, `objective`, `outputs.deliverable_path`, `outputs.deliverable_dir`, `outputs.log_path`, `constraints.*`, `libraries.force_load`, `fidelity_sources`.
- [ ] Overlay keys are protected: the resolver must not mutate, normalize into a different meaning, or replace them with blueprint defaults.
- [ ] Overlay values are still validated: reuse `paths.ts` path-security rules (no `..`, no absolute Windows, no UNC, no sensitive paths, repo-relative only) at the resolver boundary; factor the constants out of `validate-handoff-schema.ts` into a shared helper if not already shared.
- [ ] Overlay paths that fail path-security produce a CLI error with a non-zero exit.
- [ ] Overlay paths that are syntactically valid but missing on disk produce an `ambiguous_fields` entry with `source: user_overlay`, `verification_required: true`, and a `fix_overlay` next-step. Never replace with a blueprint default or canonical path.
- [ ] `objective` is never synthesized; if the overlay provides one, pass through verbatim. If it does not and the manifest has no explicit `objective` input contract, leave it unset.

### Workstream 4 — Shared-business two-behavior contract

- [ ] Declare `shared_business_exact_canonical`: maps input keys to exact canonical paths. Seed examples (from current registry and canonical kit): `business_info_path → /.spec/shared/business/business/info.md`, `media_manifest_path → /.spec/shared/business/media/media-manifest.json`, `team_data_path → /.spec/shared/business/team/team-data.json`, `source_photos_path → /.spec/shared/business/media/photos/`, `brand_assets_path → /.spec/shared/business/brand/`.
- [ ] Declare `shared_business_root_discovery`: marks inputs that legitimately receive the `/.spec/shared/business/` root because the receiving skill performs category-aware discovery.
- [ ] Any shared-business path not in either list is never RESOLVED automatically. Multiple candidates → `AMBIGUOUS` (list candidates, no selection). No candidates for a required key → `MISSING`.
- [ ] Host these lists in the same file as the canonical paths (see Workstream 5).

### Workstream 5 — Canonical-path single source

- [ ] Pick a host for the machine-readable canonical-path contract and the shared-business lists. Preferred: `skill-dependencies.yaml`, governed by `generate-skill-deps.ts`, with a preserved-on-regeneration field so manual edits are not clobbered.
- [ ] Fallback if extending the generator is destabilizing in v1: a small dedicated contract file adjacent to the resolver (for example, `.claude/hooks/infrastructure/canonical-paths.yaml`). Update runbooks to reference it as source of truth.
- [ ] Add a drift test that fails when `kit/input-verification-prompts.md` and the machine-readable source disagree. The goal is zero silent drift, not a specific host file.

### Workstream 6 — Invoke-contract integration

- [ ] Update `.claude/workflow/orchestrator/invoke-contract.md` Step 2: "Load the skill manifest, construct the resolver overlay from Direct-mode user input (if any), and call `handoff-resolver.ts draft`. Adopt `resolved_fields` into the draft handoff verbatim. Work through `ambiguous_fields` and `missing_fields` using `orchestrator_next_steps`. Repeat the resolver pass after each newly-learned fact is added to the overlay."
- [ ] Leave Steps 0a, 0, 1, 3, 4, 5, 6, 7, 8 unchanged.
- [ ] Step 3 Glob verification runs for every `type: path` and `source: deliverable` input regardless of `RESOLVED` status. Promotion into `verified_inputs` is gated on Step 3 evidence, not on resolver status.
- [ ] Step 4 user authority is unchanged. The resolver never emits `user_confirmation.proceed: true`.
- [ ] Step 5 handoff writing is unchanged. The resolver only writes JSON to stdout.

### Workstream 7 — `media_path` ownership

- [ ] For v1, keep `input-resolution.md` Step 2.6 behavior unchanged unless the same patch that ships the resolver also migrates the rule into the resolver and deletes the Step 2.6 prose.
- [ ] Declare `media_path` a resolver-skip key for any v1 release that does not migrate the rule.
- [ ] Enforce "one owner only" with a regression test that fails if both the resolver and Step 2.6 prose claim to set `media_path`.

### Workstream 8 — Runbook updates

- [ ] Update `.claude/workflow/orchestrator/input-resolution.md`: add the `user_overlay` shape, `ResolverReport` consumption, and the `media_path` owner decision.
- [ ] Add `.claude/workflow/orchestrator/handoff-drafting.md`: CLI reference, `ResolverReport` shape, precedence table, overlay contract, shared-business two-behavior contract, anti-patterns.
- [ ] Update `.claude/workflow/orchestrator/halt.md`: one-paragraph note that pre-spawn resolver use reduces but does not remove the HALT protocol; keep the protocol itself unchanged.
- [ ] Do not change `CLAUDE.md`, user-facing commands, or runtime spawn authority.

### Workstream 9 — Regression coverage

- [ ] Manifest-required fixtures for three exemplar skills covering the three input shapes: single file (`arch-create-ia`), directory (`dev-build-astro` page-assembly), deliverable-backed (`write-content`).
- [ ] Direct-mode overlay preservation fixture: `user_overlay.objective` and `user_overlay.outputs.deliverable_path` round-trip verbatim into `draft_handoff` even when a blueprint phase is active.
- [ ] Shared-business ambiguity fixture: two plausible `services/*.md` files; discovery input not in the exact-canonical list → `AMBIGUOUS`, never `RESOLVED`.
- [ ] Subroutine-manifest fixture: `dev-build-astro` with `subroutine: phases/component-build` reports subroutine-declared MISSING inputs correctly.
- [ ] Delta-preservation fixture: `--existing-handoff` + `--delta-scope` with `items_excluded` preserved verbatim.
- [ ] `media_path` single-owner fixture: asserts one and only one owner.
- [ ] Invalid-overlay fixture: overlay path that passes path-security but does not exist → `ambiguous_fields` entry with `source: user_overlay`, `fix_overlay` next-step; no blueprint-default substitution.
- [ ] Hook-parity test: feed a `ResolverReport`-derived draft handoff plus synthetic `verified_inputs` into `validate-handoff-schema.ts` and assert `valid: true`. Repeat with `verified_inputs` omitted and assert the existing blocking error still fires.
- [ ] Canonical-path drift test: fail when `kit/input-verification-prompts.md` and the machine-readable canonical-path source disagree.
- [ ] `bun run hooks:typecheck` passes. `bun run hooks:verify` passes.

## Acceptance Criteria

- A contract-based handoff resolver exists at `.claude/hooks/infrastructure/handoff-resolver.ts` with a CLI entrypoint and emits a `ResolverReport` JSON document with exactly the three statuses `RESOLVED`, `AMBIGUOUS`, `MISSING`.
- The resolver never writes ambiguous candidates into `draft_handoff.inputs`.
- The resolver preserves explicit user-provided paths, objectives, constraints, `libraries.force_load`, and `fidelity_sources` and records them as RESOLVED with `source: user_overlay` (or, when invalid on disk, as AMBIGUOUS with a `fix_overlay` next-step — never replaced by blueprint defaults).
- Direct-mode custom paths and objectives are never replaced by blueprint defaults.
- Shared-business subfolders are not selected automatically unless an exact-named input contract names the path or a declared broad-discovery input receives the shared-business root.
- Missing required inputs produce actionable `orchestrator_next_steps` with concrete action types (`ask_user`, `run_producer`, `glob`, `read`, `inspect_prior_log`, `fix_overlay`).
- Path-backed resolved inputs are still Glob-verified by the orchestrator at Step 3 before promotion into `verified_inputs`; the resolver does not bypass Step 3, and `RESOLVED` status does not retire Step 3.
- Subroutine-bearing handoffs resolve both top-level and subroutine manifests; the resolver mirrors `validate-handoff-schema.ts`'s subroutine loader behavior.
- Delta handoffs preserve `delta.items_excluded` and the keys those items touch verbatim; the resolver does not re-resolve excluded keys.
- Canonical paths have one machine-readable source, referenced by both the resolver and the runbook kit; a drift test enforces consistency.
- `media_path` has exactly one owner, enforced by test.
- The resolver is side-effect-free (no disk writes, no Task spawns, no hook invocations, no network calls) and idempotent (same inputs → same output).
- `validate-handoff-schema.ts`, manifest enforcement, spawn authority gating, and post-run verification remain authoritative. A hook-parity test confirms that resolver-derived drafts still fail validation when required `verified_inputs` evidence is missing.
- The user-facing mental model does not change: users still provide intent and approve spawns; the framework quietly removes mechanical handoff mistakes.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Done Means

- Planning phase: this brief is approved and the implementation phase is opened with it as the inherited decision context.
- Implementation phase: resolver, canonical-path contract, runbook updates, fixtures, and tests ship together, with overlay preservation included in phase 1 (not deferred).
- Checking phase: verify that the resolver does not overwrite overlay values, does not auto-pick shared-business subfolders, does not bypass Step 3 verification or hook enforcement, respects subroutine manifests, preserves delta exclusions, and owns `media_path` exactly once.

## Addendum Log

- Imported from seed report `issues/P-draft-improve-orchestration-handoff-mechanism.md`. The seed file has been removed from this branch after import; source text is preserved in this plan's User Intent Snapshot, Scope, Constraints, and this Addendum Log.
- Synthesized after both consultants wrote substantive independent positions and substantive rebuttal addendums. Four real forks were identified and resolved: canonical-path ownership (merged — one machine-readable source with drift tests; prefer `skill-dependencies.yaml`, fall back to a dedicated contract file if generator work is destabilizing); `media_path` ownership home (Codex — keep Step 2.6 for v1 unless same-patch migration; enforce one-owner-only by test); phase-1 scope (Claude — overlay preservation ships in phase 1); invalid-overlay reporting (merged — three statuses retained, invalid overlays surface as `AMBIGUOUS` with `fix_overlay` next-step).
- Issue root prefix advanced from `P-draft-` to `P-synth-` once both rebuttal addendums were substantive and before the synthesis rewrite landed.
