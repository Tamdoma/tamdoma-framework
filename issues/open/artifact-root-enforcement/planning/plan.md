# Planning Brief

## User Intent Snapshot

- Requested change: Enforce, at handoff validation time, that any handoff input path designating a real-artifact root (project scaffold target, build output root) equals or descends from the active workspace's canonical artifact folder `<workspace>/` as named by the root activation sentinel.
- Outcome sought: A wrong artifact root can never pass validation, so misplacement stops before any worker is spawned — no reliance on the orchestrator remembering the ownership model across compacted sessions.
- Why this matters now: A live blueprint dev-build track scaffolded a production Astro project into an invented repo-root `site/` folder; the misplacement propagated silently through six phases until caught at deployment staging.
- Constraints and exclusions: No relocation of existing misplaced projects; no multi-workspace artifact sharing semantics; must not break `scope: global` blueprints that intentionally produce no physical artifact folder. Operator-locked: fail closed when no workspace is active and when the active workspace is `global`; no existence check on artifact-root-classed paths; full sweep of artifact-producing skill manifests in this issue; deviation/escalation lane untouched; strict enforcement from day one, no warning-first window.
- Decision trigger: Planning synthesis approved. Both consultants converged through one rebuttal round plus an operator-requested round 2; no operator fork remains.

## Observed Symptom

During a blueprint dev-build track, the orchestrator directed a build skill to scaffold the production Astro project into an invented repo-root folder (`site/`) instead of the active workspace's artifact folder (`website/`), which had already lazily materialized empty. The handoff-schema validator accepted the arbitrary relative `output_path` without comment. The build skill's own single-project placement rule fired a BLOCK, but the orchestrator recorded an "orchestrator-approved deviation" and proceeded. The wrong placement propagated through six subsequent blueprint phases until the operator caught it while staging deployment.

## Expected Behavior

A handoff input that designates a real-artifact root must be validated against the active workspace: it must equal or descend from `<workspace>/` as named by the root activation sentinel (`workspace:` in `/.spec/orchestrator/state.md`). A non-conforming path fails handoff validation with a specific diagnostic naming the canonical folder — before any worker is spawned. Enforcement is scoped to the handoff **inputs** lane: `handoff.outputs.*` is already fail-closed to `.spec/`/`.temp/`/workspace-spec prefixes by `validateOutputPathPolicy`, has no manifest declaration carrier, and physically cannot carry a real-artifact root today; the seed failure's `output_path` traveled as an input.

## Violated Intent

The workspace ownership model exists precisely so artifact placement is not a per-session judgment call: `.claude/` is framework software, `.spec/` is project truth, `<workspace>/` is for real workspace artifacts only. The intent is one canonical artifact root per workspace; the current enforcement surface lets any relative path through.

## Broken Systemic Contract

The workspace ownership model ("`<workspace>/` is for real workspace artifacts only", `.claude/workflow/orchestrator/workspace-activation.md`) is documented but enforced nowhere in the validation pipeline. Handoff input-path validation checks existence, ownership of `.spec` targets, and path security — but has no path class for "real workspace artifact root" and never consults the root activation sentinel's `workspace:` value for path validation. Skill-level placement rules are advisory in practice because the orchestrator can classify a BLOCK as an approved deviation without any grounding requirement.

## Scope

- Manifest schema (`.claude/hooks/types/contracts.ts`, `.claude/workflow/orchestrator/input-manifest.md`): new `path_class?: 'workspace-artifact-root'` qualifier on `ManifestEntry`, legal only on `type: path`, closed value set.
- Handoff validation (`.claude/hooks/validation/validate-handoff-schema.ts`): structure validation for the new field; value validation resolving classed paths against `activeWorkspace()`; selection extension so provided optional classed paths are validated; fail-closed diagnostics.
- Skill manifest marking: full sweep of parent skill manifests AND effective subroutine manifests (subroutine manifests shadow parents via `resolveEffectiveInputManifest`).
- Guidance migration: replace stale `output_path: "."` single-project prescriptions; redefine classed-root verification semantics in the three canonical invocation docs (`invoke-contract.md`, `handoff-schema.md`, `input-resolution.md`); update affected test fixtures.
- Documentation: `.claude/workflow/orchestrator/input-manifest.md` Schema/Type Reference plus the manifest vocabulary test.
- Regression fixtures reproducing the seed failure and the boundary cases, with sentinel-seeded sandboxed state.

## Non-Goals

- Relocating any existing misplaced project.
- Multi-workspace artifact sharing semantics; the check binds to the single active workspace.
- New hooks; enforcement lands at the existing handoff-schema validation choke point.
- Classing the `handoff.outputs.*` lane: it has no manifest declaration carrier and is already policy-restricted away from real-artifact roots; defining an output declaration surface is a candidate follow-up issue, not part of this one.
- The skill-level BLOCK / "approved deviation" lane: the validator makes deviations moot for placement specifically; the general deviation/escalation contract stays as-is (candidate follow-up issue).
- Warning-first rollout: enforcement is strict from the first commit.

## Deliverables

- `path_class?: 'workspace-artifact-root'` on `ManifestEntry` with an exported closed-union constant.
- Structure validator for the field (path-only, closed set) in the `validateManifestEntry` chain.
- Sentinel-derived descent enforcement in `validate-handoff-schema.ts` with fail-closed diagnostics, plus optional-entry selection coverage.
- Manifest markings on every in-scope parent skill and effective subroutine manifest (registry-pinned list).
- Guidance migration: `output_path: "."` replacements, class-specific verification semantics in `invoke-contract.md` / `handoff-schema.md` / `input-resolution.md`, and fixture updates.
- Regression fixtures covering the seed failure and all boundary cases.
- Updated input-manifest documentation and vocabulary test.

## Inputs Reviewed

- Seed report: `issues/open/artifact-root-enforcement.md` (imported; also recorded as lifecycle `seed_path`).
- Both planning consultant positions plus both rebuttal addendums, including the operator-requested round 2 on each side (`planning/claude.md`, `planning/codex.md`).
- `.claude/docs/reference-index.md` (Skills and Hooks sections relevant to handoff validation).
- `.claude/workflow/orchestrator/workspace-activation.md`, `input-manifest.md`, `input-resolution.md`, `invoke-contract.md`, `handoff-schema.md`.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/types/contracts.ts`, `.claude/hooks/infrastructure/paths.ts`, `.claude/hooks/infrastructure/path-security.ts`.
- Live dev-build-astro subroutine surfaces and the hook-test fixtures using `output_path: "."`.

## Findings

- The activation sentinel reader already exists: `activeWorkspace()` (`.claude/hooks/infrastructure/paths.ts:258`) parses `workspace:` from `/.spec/orchestrator/state.md` frontmatter, memoizes per process, and is already imported by the validator. `resetWorkspaceCache()` (`paths.ts:435`) exists for cache resets between fixture cases.
- `ManifestEntry` has no `format` field; `format?: string` exists only on `ProducesEntry`, where it means produced-artifact representation. `ManifestEntry.source` (`source: deliverable`, validated by the closed-set `validateManifestEntrySource`) is the existing precedent for an orthogonal qualifier.
- Enforcement is inputs-lane only: `validateOutputPathPolicy` (`.claude/hooks/infrastructure/path-security.ts:63`) restricts `outputs.*` to `.spec/`/`.temp/`/workspace-spec prefixes, and `HandoffObject.outputs` has no manifest declaration carrier to hang a class on.
- `manifestInputsToValidate` (`validate-handoff-schema.ts:685`) value-validates only required entries, active-variant entries, and provided optional **integers**; a provided optional `type: path` never reaches `validatePathInput`. Provided optional paths do get verified-inputs enforcement (`enforceEntry`, :900), but the descent check would be silently skipped without extending the selection.
- `resolveEffectiveInputManifest` (`validate-handoff-schema.ts:1072`) returns the first selected subroutine's manifest **instead of** the parent skill manifest; parent-only marking leaves subroutine dispatches unprotected.
- Live guidance prescribes `output_path: "."` for single-project builds (`input-resolution.md:298`, `dev-build-astro/subroutines/phases/environment-check.md:56`, `.../whole-skill-default.md:144`); strict descent enforcement rejects `.`. Three hook-test fixtures also pass `output_path: '.'` (`test-handoff-schema-subroutine-contracts.ts:1138`, `test-handoff-resolver.ts:594`, `:764`), and their state helpers (`writeBlueprintState`, `setBlueprintState`) seed no root `workspace:` sentinel — without seeding one, fail-closed validation would reject even canonical paths.
- The canonical invocation docs require every `type: path` input to exist on disk, be confirmed via Glob, and be recorded in `verified_inputs` (`invoke-contract.md` Step 3: Verify Inputs on Disk; `handoff-schema.md` Input Verification (MANDATORY); `input-resolution.md` Pre-Handoff Path Verification). This conflicts with the operator-locked no-existence-check rule for classed scaffold targets and must be resolved by class-specific verification semantics, not by dropping provenance.
- Descent must be segment-based (`p === ws || p.startsWith(ws + '/')` after `normalizeRepoRelativePath`), never raw prefix, so `websites/evil` cannot pass for workspace `website`.
- The physical `<workspace>/` folder lazily materializes; a scaffold-target path may name a not-yet-existing subpath at validation time. `scope: global` activation must never create a physical `/global/` folder (workspace-activation.md).

## Judge Synthesis

Both consultants independently reached the same architecture: an orthogonal closed-set qualifier on `ManifestEntry` layered on `type: path` (following the `source: deliverable` registration pattern), sentinel-derived segment descent, fail-closed on missing sentinel and on `global`, no existence check, path security preserved, inputs-lane-only enforcement. The rebuttal rounds resolved everything else:

- **Carrier name** — Codex's `path_class` wins over Claude's `format`: `format` already means artifact representation on `ProducesEntry`, and one word carrying two meanings in one contracts file is avoidable ambiguity. Claude conceded in round 1.
- **Lane scope** — merged: both found the outputs lane already fail-closed and carrier-less; the original "both lanes" wording is narrowed to classed destination inputs, with output-lane classing named a candidate follow-up.
- **Optional coverage mechanism** — Claude's round-2 resolution adopted: extend the `manifestInputsToValidate` selection with provided optional classed paths (mirroring the provided-optional-integer precedent) rather than adding a second validation pass; one dispatch path, no double validation, missing-input errors stay scoped to required/active-variant entries.
- **Sweep authority** — merged rule, accepted by both in round 2: Codex's ten-entry candidate list is the starting inventory; registry enumeration (`skill-registry.ts manifest`) plus effective subroutine manifests is the completeness authority. Candidates failing semantic verification are dropped with a note; registry entries missing from the list are added.
- **Migration obligations** — Codex's findings adopted (subroutine-manifest propagation, `"."` guidance repair); Claude's fixture addition adopted (the three fixtures using `"."` change in the same commit), refined by Codex's round 2: those fixtures' state helpers must also seed `workspace: website` and reset the workspace cache between cases, or fail-closed validation rejects even canonical paths.
- **Verification-contract conflict** — Codex's round-2 discovery adopted: the three canonical invocation docs mandate on-disk existence plus Glob confirmation for every `type: path` input, which would forbid a legal not-yet-existing classed scaffold target. Resolution: classed roots **stay** in `verified_inputs` (`requiresVerification` already covers every `type: path`), but their verification proof is defined as path security plus sentinel exact-or-descendant validation instead of filesystem existence; the three docs are updated accordingly, and ordinary path inputs keep mandatory on-disk verification.

## Decision

Add `path_class?: 'workspace-artifact-root'` to `ManifestEntry`, structure-validated as legal only on `type: path` with a closed value set. In the inputs lane, classed paths pass `validatePathSecurity`, then resolve `activeWorkspace()` (fail closed on null/empty and on `global`), then must be segment-equal-or-descendant of `<workspace>/`; the filesystem existence check is skipped, with `verified_inputs` provenance retained under class-specific verification semantics documented in the three canonical invocation docs. Extend `manifestInputsToValidate` so provided optional classed paths are validated. Mark every in-scope entry across parent skill manifests and effective subroutine manifests, pinning the final list from registry enumeration seeded by the consultant inventory. Rewrite the `output_path: "."` guidance and affected fixtures (with sentinel seeding) in the same change. Outputs-lane classing is explicitly deferred.

## Detailed Checklist

### Workstream 1: Manifest schema class

- [ ] Add `ManifestPathClass` closed union (`'workspace-artifact-root'`) and `path_class?: ManifestPathClass` on `ManifestEntry` in `.claude/hooks/types/contracts.ts`, with an exported constant mirroring the `MANIFEST_INPUT_TYPES` pattern.
- [ ] Add a structure validator beside `validateManifestEntrySource` in the `validateManifestEntry` chain: `path_class` legal only on `type: path`, only with the closed-set value; unknown values and illegal type combinations are structure errors (a typo must fail loudly, never silently unclass).
- [ ] Document the class in `.claude/workflow/orchestrator/input-manifest.md` (Schema, Type Reference, Path Security Rules, one example).
- [ ] Extend `.claude/hooks/tests/test-input-manifest-vocabulary.ts` for valid/invalid `path_class` combinations.

### Workstream 2: Validator enforcement

- [ ] In `validatePathInput`, branch on `path_class`: run `validatePathSecurity` unchanged; resolve `activeWorkspace()`; null/empty → error stating an artifact-root path requires an active workspace; `global` → error citing the no-physical-`/global/` prohibition; then require segment-equal-or-descendant of `<workspace>/` after `normalizeRepoRelativePath` (`p === ws || p.startsWith(ws + '/')`); skip `fs.existsSync` for classed entries.
- [ ] Extend `manifestInputsToValidate` to include provided optional classed paths, mirroring the provided-optional-integer selection; keep missing-input errors scoped to required and active-variant entries.
- [ ] Keep classed entries covered by `requiresVerification` / verified-inputs enforcement unchanged (they remain `type: path`).
- [ ] Diagnostics name the expected canonical `<workspace>/` folder, the offending path, and the sentinel source.
- [ ] Preserve existing path-security checks and all unclassed `type: path` behavior; the class check is additive.

### Workstream 3: Skill manifest sweep and guidance migration

- [ ] Pin the sweep list: start from the consultant inventory (`dev-build-astro.output_path`, `dev-create-pitch.output_root`, `design-bootstrap-image-slots.output_path`, `design-pick-from-pool.output_path`, `write-satellite-content.output_dir`, `dev-anonymize-dom.dist_path`, `dev-cf-pages-deploy` variants `site_root`/`pitch_root`/`network_root`, `dev-cf-workers-deploy` variants `project_root`/`root_directory`/`output_dir`), verify each semantically against `skill-registry.ts manifest` output, and reconcile against the full registry so no artifact-root-declaring skill is missed.
- [ ] Propagate `path_class` into every effective subroutine manifest that redeclares a classed key (`resolveEffectiveInputManifest` prefers the subroutine manifest over the parent).
- [ ] Verify no non-artifact entry (`.spec` deliverable such as `arch-create-ia.output_path`, log, shared business data) is mismarked; classification is semantic, never by key name.
- [ ] Replace `output_path: "."` single-project guidance with sentinel-named workspace-root wording at `input-resolution.md:298`, `dev-build-astro/subroutines/phases/environment-check.md`, and `dev-build-astro/subroutines/phases/whole-skill-default.md`.
- [ ] Update the three canonical invocation docs to define class-specific verification: classed roots are verified by path security plus sentinel descent (no on-disk existence), remain listed in `verified_inputs`; ordinary path inputs keep mandatory on-disk verification (`invoke-contract.md` Step 3, `handoff-schema.md` Input Verification, `input-resolution.md` Pre-Handoff Path Verification).
- [ ] Confirm marked skills still pass registry manifest inspection (`skill-registry.ts manifest <skill>`).

### Workstream 4: Verification and regression

- [ ] Fixture: seed reproduction — invented sibling folder (`site/`) as classed `output_path` rejected pre-spawn when workspace is `website`.
- [ ] Fixtures: exact root passes; existing descendant passes; not-yet-existing descendant passes (no existence check).
- [ ] Fixtures: prefix lookalike rejected (`websites/x` when workspace is `website`); `.` rejected; no-active-workspace rejected; `global` workspace rejected — each with its specific diagnostic.
- [ ] Fixture: provided optional classed path is validated (selection-extension coverage).
- [ ] Fixture: subroutine-manifest dispatch enforces the class (shadowing coverage).
- [ ] Fixture: unclassed path inputs (`.spec` deliverables, logs, shared business data) unaffected.
- [ ] Update the three fixtures using `output_path: '.'` (`test-handoff-schema-subroutine-contracts.ts:1138`, `test-handoff-resolver.ts:594`, `:764`) to canonical descendants, and extend their state helpers (`writeBlueprintState`, `setBlueprintState`) to seed `workspace: website`; reset via `resetWorkspaceCache()` between workspace states, inside the existing sandboxed hook-test lane.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.

### Preservation constraints

- [ ] Existing `type: path` semantics unchanged for unclassed entries, including mandatory on-disk verification.
- [ ] `scope: global` blueprints that produce no physical artifact folder keep working.
- [ ] `handoff.outputs.*` behavior unchanged (`validateOutputPathPolicy` untouched).
- [ ] No new hook files; enforcement lives in the existing validator pass.

## Acceptance Criteria

- A handoff whose classed input path names any folder other than the active workspace's artifact root (or a descendant) fails validation pre-spawn with a diagnostic naming `<workspace>/`.
- A handoff targeting `<workspace>/` or a subpath — existing or not — passes with zero new orchestrator obligations beyond class-specific verification.
- The check derives the workspace name only from the root activation sentinel via `activeWorkspace()`.
- A classed path is rejected when no workspace is active and when the active workspace is `global`, each with a specific diagnostic.
- A provided optional classed path is validated; unclassed path inputs are unaffected.
- A prefix-lookalike sibling (`websites/` for workspace `website`) and `.` are rejected.
- Classed roots remain listed in `verified_inputs`; the three canonical invocation docs define their verification as security-plus-descent without on-disk existence, and ordinary path inputs keep on-disk verification.
- Every artifact-root-declaring parent skill manifest and effective subroutine manifest carries `path_class` after this issue (full sweep, registry-pinned).
- No live surface still instructs `output_path: "."`; affected test fixtures are updated with sentinel seeding.
- A regression fixture reproduces the seed failure and is rejected.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Constraints And Exclusions

- Out of scope: relocating any existing misplaced project; multi-workspace artifact sharing; outputs-lane classing (deferred, needs its own declaration surface); the deviation/escalation lane.
- Must not break `scope: global` blueprints that intentionally produce no physical artifact folder.
- Strict enforcement from the first commit; no warning-first window.

## Done Means

A handoff naming a non-canonical artifact root cannot pass validation; the seed failure is reproduced by a fixture and rejected; conforming handoffs, unclassed paths, and global-scope blueprints behave exactly as before; no live guidance still prescribes `output_path: "."` or demands on-disk existence for classed scaffold targets.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for validation-pipeline and skill rows (Skills section read in full; Hooks section read via targeted rows for handoff/path-authority surfaces).
- `.claude/workflow/orchestrator/workspace-activation.md` - ownership model, sentinel field location, lazy materialization, `scope: global` prohibition.
- `.claude/workflow/orchestrator/input-manifest.md` - manifest schema vocabulary, path security rules, type reference.
- `.claude/workflow/orchestrator/invoke-contract.md` - canonical pre-handoff input-verification procedure and `verified_inputs` obligation.
- `.claude/workflow/orchestrator/handoff-schema.md` - handoff path-verification vocabulary and mandatory filesystem-existence rule.
- `.claude/workflow/orchestrator/input-resolution.md` - resolver-to-handoff path verification procedure and stale single-project `output_path` guidance.
- `.claude/hooks/validation/validate-handoff-schema.ts` - choke point: `validatePathInput`, `manifestInputsToValidate`, `validateManifestEntrySource`, `resolveEffectiveInputManifest`, `enforceEntry`, `requiresVerification`, `validateOutputPaths`.
- `.claude/hooks/types/contracts.ts` - `ManifestEntry`, `ProducesEntry.format`, `MANIFEST_INPUT_TYPES`, `HandoffObject.outputs`.
- `.claude/hooks/infrastructure/paths.ts` - `activeWorkspace()` sentinel reader, memoization, `resetWorkspaceCache()`.
- `.claude/hooks/infrastructure/path-security.ts` - `normalizeRepoRelativePath`, `validateOutputPathPolicy`.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md`, `.../whole-skill-default.md` - live `"."` placement instructions.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`, `.claude/hooks/tests/test-handoff-resolver.ts` - fixtures using `output_path: '.'` and their state helpers.

## Doc/Code Tensions

- `workspace-activation.md` asserts "`<workspace>/` is for real workspace artifacts only," but the validator has no artifact-root path class and never consults `activeWorkspace()` for path validation (diverged; the gap this issue closes).
- Seed's `format: workspace-artifact-root` suggested an existing `format` manifest field; live `ManifestEntry` has none and `ProducesEntry.format` means artifact representation. Resolved: the carrier is the new `path_class` field (diverged; resolved at synthesis).
- Seed treated input and output artifact-root paths uniformly; live code restricts `outputs.*` to `.spec/`/`.temp/` via `validateOutputPathPolicy` and provides no output declaration carrier. Resolved: enforcement is inputs-lane only; outputs classing deferred (diverged; resolved at synthesis).
- `input-resolution.md` and dev-build-astro subroutines prescribe `output_path: "."` for single-project builds — a value the new contract rejects under any named workspace. Resolved: guidance migration is in scope, Workstream 3 (diverged; repair scheduled).
- The operator-locked contract allows a classed scaffold target to name a not-yet-existing workspace descendant, but `invoke-contract.md` Step 3, `handoff-schema.md` Input Verification, and `input-resolution.md` Pre-Handoff Path Verification require every `type: path` input to exist on disk and be Glob-confirmed before handoff creation. Resolved: class-specific verification — security plus sentinel descent, `verified_inputs` retained, docs updated in Workstream 3 (diverged; discovered during rebuttal round 2, resolved at synthesis).
- `manifestInputsToValidate` skips provided optional path values entirely while the verified-inputs pass does enforce them — an asymmetry the selection extension closes for classed entries, Workstream 2 (diverged; repair scheduled).

## Addendum Log

- 2026-07-21: Issue imported from portable seed `issues/open/artifact-root-enforcement.md`; grounding anchors re-resolved against live surfaces.
- 2026-07-21: Planning grill pass — six operator answers locked (fail closed on no-workspace and global, no existence check, full manifest sweep, deviation lane out of scope, strict from day one).
- 2026-07-21: Planning synthesis — both positions plus both rebuttal rounds merged; `path_class` carrier selected, inputs-lane scope finalized, optional-coverage selection extension adopted, class-specific verification semantics defined for the invocation docs, sweep pinning rule and `"."` guidance/fixture migration folded in. No operator fork remained.
