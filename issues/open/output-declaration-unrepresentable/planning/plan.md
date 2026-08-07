# Planning Brief

Seed: `issues/open/output-declaration-unrepresentable.md`

## User Intent Snapshot

**Requested change** — Let a handoff declare the outputs a phase actually produces, at the locations the framework itself declares for them: make a blueprint's declared `artifact_root` a legal output location, and make the deliverable requirement track what the resolved target really produces.

**Outcome sought** — `technical-seo-audit` phase `seo-spider-crawl` dispatches declaring an output under `seo/`, the root the blueprint declares and the integration actually writes to; and phase `seo-spider-preflight`, whose target subroutine declares only `log_path`, dispatches without a fabricated deliverable. Arbitrary repo paths stay refused.

**Why this matters now** — Both refusals land after the phase is correctly chosen and the work correctly scoped, so the orchestrator's only remaining moves are to name a path nothing writes, omit a field the validator requires, or stop. The first is fabrication, and it is the dangerous one: the post-run verification step then checks a path chosen to satisfy a validator rather than to describe the work, and reports success. A verification pointed at a fabricated target is worse than no verification, because it produces false assurance.

**Constraints and exclusions** — Do not weaken containment generally; the artifact-root distinction must be enforced from the framework's own declaration, not from a caller-supplied value. Do not relocate artifact roots under `.spec/`. Do not make the deliverable field unconditionally optional. Two sibling issues (`unit-execution-mandate-overreach`, `intra-phase-dependency-undispatchable`) block other phases of this same blueprint through different contracts — plan them together, do not merge them.

**Decision trigger** — Planning is complete when both consultants agree on: (a) where the legal artifact-root prefix is derived from and which blueprint scopes it covers, (b) which `outputs` keys may name it, (c) whether the deliverable facet is adoption of the existing `handoff_output_mode: log-only` primitive or a new mechanism, and (d) what the two acceptance-criteria tests actually assert.

## Scope

Named live surfaces this issue touches or reads.

Output-policy core:

- `.claude/hooks/infrastructure/path-security.ts`
  - `validateOutputPathPolicy` (L63-76) — the prefix allowlist. `['/.spec/', '.spec/', '/.temp/', '.temp/', ...getWorkspaceSpecPrefixes()]`. Signature is `(outputPath: string, key: string)`; it takes no handoff, blueprint, or workspace argument.
  - `getWorkspaceSpecPrefixes` (L3-6) — the existing precedent for a context-aware prefix. It derives the extra prefix from `workspaceSpecRelative()`, i.e. from ambient runtime state, not from a caller-supplied value. This is the shape the issue's own constraint demands, and it already exists.
  - `validatePathSecurity` (L12-61) — the broader input-path check, which already admits `.claude/` and bare relative paths. Not the refusing rule here.
- `.claude/hooks/infrastructure/paths.ts`
  - `activeWorkspace` (L136-163) — reads the root sentinel `.spec/orchestrator/state.md` frontmatter `workspace`, module-cached in `cachedWorkspace`.
  - `workspaceSpecRelative` (L191-197) — the ambient resolver `getWorkspaceSpecPrefixes` consumes.
- Call sites (both pass only the path and the key; neither currently has blueprint context threaded in):
  - `.claude/hooks/validation/validate-handoff-schema.ts` `validateOutputPaths` (L1357-1382) — checks `log_path`, `deliverable_path`, `deliverable_dir`.
  - `.claude/hooks/infrastructure/handoff-resolver.ts` `outputOverlayError` (called at L193) — the same three keys, on the delta/overlay path.

Deliverable-requirement core:

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - `validateHandoffOutputs` (L1205-1222) — requires `log_path` always, then requires `deliverable_path` or `deliverable_dir` unless `hasLogOnlySelection`.
  - `validateSubroutineOutputModes` (L1186-1203) — the existing exemption. Returns true only when the handoff carries a non-empty canonical `subroutines` selection **and every** selected subroutine's frontmatter declares `handoff_output_mode: log-only`.
  - `validateBatchOutputs` (L1174-1184) — `work.items` always retains `deliverable_dir`.
- `.claude/hooks/infrastructure/subroutine-registry.ts` `loadSubroutineHandoffOutputMode` (L109-136) — closed posture value `log-only`; anything else is `frontmatter-unparseable`.
- `.claude/hooks/validation/validate-subroutine-output-posture.ts` (L28) — enforces that a log-only subroutine declares no envelope deliverable key.

Blueprint / manifest declaration surfaces:

- `.claude/hooks/infrastructure/blueprint-resolution.ts` `validatePlacement` (L146-195) — for `workspace_scope: named`, the artifact root is **forced** to `${manifest.name}/` (L175-179); a named blueprint cannot declare anything else. For `workspace_scope: global` it must be a non-empty, non-`./`, non-`global/` directory (L180-184).
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` (L55-78) — materializes `default_artifact_root` at repo root for named-scope workspaces during activation.
- `integrations/seo-spider/shared.ts` (L360-376, L616-620) — the runtime that resolves the workspace manifest's `default_artifact_root`, joins it to `repoRoot()`, and writes `latest.json` there.

Affected population (re-derived this pass, not carried from the seed):

- 13 blueprint files under `.claude/workspaces/*/blueprints/`, every one declaring an `artifact_root` outside `.spec/`: `docs/` (`_template.md`), `fixture-extension-proof/`, `landing-pages/`, `pitch/`, `seo/` (×4), `strategy/`, `website/` (×4).
- Exactly two subroutines in the whole tree declare `handoff_output_mode: log-only`: `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` and `.../verify-closures.md`.
- 17 files declare `output-type: log` at skill level, including `admin-activate-workspace`, `dev-build-astro`, `test-verify`, and `test-content-quality`.

Contract and test surfaces:

- `.claude/workflow/orchestrator/handoff-schema.md` (L220, L229) — the documented deliverable rule and the log-only posture contract.
- `.claude/hooks/tests/test-path-security-golden.ts` (L71-78) — pins the exact `validateOutputPathPolicy` error string.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` (L569-592, L663-677) — existing log-only coverage.
- `.claude/hooks/checksums.json` and `hooks:parity` — every edited hook file needs a checksum refresh.
- `.claude/docs/reference-index.md` — rows for every added or materially re-described file.

## Non-Goals

- Weakening containment generally, or admitting an artifact-root prefix supplied by the caller rather than derived from the framework's own declaration.
- Relocating any blueprint's artifact root under `.spec/`.
- Making `outputs.deliverable_path` / `deliverable_dir` unconditionally optional.
- Removing the always-required `outputs.log_path`.
- Relaxing the orchestrator-write guard or the declared-output window; the seed records that the guard behaved correctly.
- Merging this issue with `unit-execution-mandate-overreach` or `intra-phase-dependency-undispatchable`.

## Deliverables

- An artifact-root-aware output-path policy that admits a blueprint's framework-declared artifact root and continues to refuse arbitrary repo paths.
- A deliverable requirement that tracks what the resolved target declares, covering the phases the seed names.
- Decisions, with decision IDs, on: the derivation source and scope coverage for the legal artifact root; which `outputs` keys it applies to; and whether the deliverable facet extends the existing `handoff_output_mode: log-only` primitive or introduces a new one.
- Regression fixtures: a declared artifact-root output passes; an arbitrary repo-root path still fails; a log-only target dispatches without a deliverable; a deliverable-producing target still requires one.
- A test asserting every shipped blueprint's `artifact_root` is a legal output location.
- A test asserting every shipped subroutine's declared outputs are sufficient to satisfy the handoff validator for a dispatch targeting it (assertion shape to be settled — see `## Acceptance Criteria`).
- `handoff-schema.md` updated so the documented output rules match validator behavior.
- `.claude/docs/reference-index.md` rows for every added or materially re-described file.

## Inputs Reviewed

- `issues/open/output-declaration-unrepresentable.md` (seed report).
- The live surfaces enumerated under `## Scope`, read during the import grounding pass.
- `.claude/docs/reference-index.md` (partial: targeted lookups for `path-security`, `validate-handoff-schema`, `handoff-schema.md`, blueprint and workspace rows; the full 729-line index was not read).

## Findings

To be written from the consultant positions in `a.md` and `b.md`.

## Judge Synthesis

Pending planning synthesis.

## Decision

Pending planning synthesis.

## Dependencies

- Sibling issues `unit-execution-mandate-overreach` and `intra-phase-dependency-undispatchable` block other phases of `technical-seo-audit` and touch the same dispatch-validation path. `intra-phase-dependency-undispatchable` edits `validate-handoff-schema.ts` input validation; this issue edits its output validation. The two must not contradict each other, and both refresh `.claude/hooks/checksums.json`.
- Any change to `validateOutputPathPolicy` is shared by `validate-handoff-schema.ts` and `handoff-resolver.ts`; the two call sites must stay consistent.
- `activeWorkspace()` is module-cached, so any ambient derivation must be checked against fixture runners that operate in a temporary project root.

## Detailed Checklist

Pending planning synthesis. The synthesized brief must satisfy `authoring-reference.md` `## Checklist Quality Bar`.

## Acceptance Criteria

- A handoff for a phase of a blueprint declaring `artifact_root: seo/` can declare an output under that root.
- A phase whose target subroutine declares only `log_path` dispatches without declaring a deliverable.
- `admin-activate-workspace` and other `output-type: log` skills dispatch without a fabricated deliverable.
- Arbitrary repo paths with no basis in a declared artifact root are still refused; containment is not weakened.
- A test asserts that every shipped blueprint's `artifact_root` is a legal output location.
- A test asserts that every shipped subroutine's declared outputs are sufficient to satisfy the handoff validator for a dispatch targeting it. (Open: "sufficient" and "a dispatch targeting it" are undefined for subroutines that are only ever dispatched as part of a multi-subroutine selection; the assertion shape must be settled before this becomes a decision.)

## Done Means

Pending planning synthesis.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured `grounding.index`; first lookup surface for framework file purpose and related docs.
- `.claude/hooks/infrastructure/path-security.ts` — live contract for the output prefix allowlist and the existing ambient-prefix precedent.
- `.claude/hooks/infrastructure/paths.ts` — live contract for `activeWorkspace()` and `workspaceSpecRelative()`, the ambient resolvers the policy already consumes.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live contract for the deliverable requirement, the log-only exemption, and the output-path call site.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — second live call site of the same policy.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — live contract for the closed `handoff_output_mode: log-only` posture value.
- `.claude/hooks/validation/validate-subroutine-output-posture.ts` — live contract for what a log-only subroutine may declare.
- `.claude/hooks/infrastructure/blueprint-resolution.ts` — live contract for how `artifact_root` is resolved and constrained per workspace scope.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` — live surface that materializes the artifact root at repo root during activation.
- `.claude/workflow/orchestrator/handoff-schema.md` — vocabulary source for `outputs`, the deliverable rule, and the log-only posture.
- `.claude/workspaces/*/blueprints/*.md` — the 13 live blueprints whose declared artifact roots are the affected population.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`, `.../whole-skill-crawl.md` — the two live subroutine contracts behind the seed's concrete failures.
- `.claude/skills/admin-activate-workspace/SKILL.md` — live `output-type: log` skill named in the seed.
- `integrations/seo-spider/shared.ts` — live runtime that resolves and writes the declared artifact root.
- `.claude/hooks/tests/test-path-security-golden.ts` — live test pinning the policy's exact error string.

## Doc/Code Tensions

- The seed states "there is no way for a contract to express 'log only'". That is false. `validateSubroutineOutputModes` (`validate-handoff-schema.ts` L1186-1203) plus `loadSubroutineHandoffOutputMode` (`subroutine-registry.ts` L109-136) implement exactly that, and `handoff-schema.md` L220/L229 document it. The real gap is narrower and has two parts: (a) the four subroutines the seed names have not adopted the marker, and (b) the exemption keys off an explicit `handoff.subroutines` selection, so skill-level `output-type: log` never reaches it. Recorded as a seed/code divergence; the brief's scope is restated accordingly (diverged).
- Blueprint frontmatter declares `artifact_root`, `blueprint-resolution.ts` resolves it, `ensure-spec-exists.ts` materializes it at repo root, and `integrations/seo-spider/shared.ts` joins it to `repoRoot()` and writes there — while `validateOutputPathPolicy` admits only `.spec/`/`.temp/` prefixes and has no knowledge of the field. All 13 shipped blueprints declare a root the policy refuses (diverged).
- The constraint "enforced from the blueprint declaration rather than from a caller-supplied value" is already satisfiable with an existing primitive: `getWorkspaceSpecPrefixes` derives its extra prefix from `activeWorkspace()`, ambient state, with no caller argument. `validateOutputPathPolicy`'s signature therefore may not need to change at all (confirmed).
- Named-scope and global-scope blueprints are not symmetric. `validatePlacement` (L175-179) forces a named blueprint's artifact root to `${manifest.name}/`, so it is derivable from `activeWorkspace()` alone. Global-scope roots (`docs/`, `fixture-extension-proof/`) are declared per blueprint and are not derivable from the active workspace. Any fix must state which scopes it covers (confirmed).
- Runtime derives the artifact root from the workspace **manifest**'s `default_artifact_root` (`ensure-spec-exists.ts` L69, `integrations/seo-spider/shared.ts` L366), while `blueprint-resolution.ts` lets blueprint frontmatter override it (L164). For named scope the override is constrained to the same value, so the two agree today; for global scope they can differ. The chosen derivation source must be stated explicitly (diverged).
- The seed treats both facets as blocked at dispatch by a single class of refusal. Mechanically they are separate functions with separate call paths — `validateOutputPaths` (path legality) and `validateHandoffOutputs` (field presence) — and the second already has a working escape hatch. They share a theme, not a mechanism (confirmed).
- `.claude/hooks/tests/test-path-security-golden.ts` (L71-78) pins the exact error string `outputs must target /.spec/ or /.temp/ directories`. If the policy admits a third class of location, that message becomes misleading and the golden test must be updated deliberately rather than incidentally (confirmed).
- `activeWorkspace()` caches its result in module scope (`paths.ts` L136-139). Any ambient artifact-root derivation inherits that caching, which matters for fixture runners that construct a temporary project root; the seed does not mention it (confirmed).

## Addendum Log

- 2026-08-07 — Imported from `issues/open/output-declaration-unrepresentable.md` through `consult-issue`. Seed grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`. Blueprint population re-derived independently: 13 blueprint files, all declaring a non-`.spec` artifact root.
