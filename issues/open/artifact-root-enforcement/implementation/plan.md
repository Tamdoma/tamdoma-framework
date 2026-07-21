# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Enforce at handoff validation that artifact-root paths equal or descend from the active workspace's `<workspace>/` folder as named by the root activation sentinel.
- Execution outcome sought: The `path_class` contract from the approved planning brief lands as working validator enforcement, marked manifests, migrated guidance, and regression fixtures — with every commit boundary green.
- Why this implementation matters now: The seed failure (Astro project scaffolded into invented repo-root `site/`) remains reproducible until enforcement is live; every dev-build dispatch is exposed.
- Constraints and exclusions: Inherited from `planning/plan.md` — inputs-lane only, no existence check for classed paths, fail closed on missing sentinel and `global`, strict from day one, no relocation of misplaced projects, deviation lane untouched.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. All new runtime logic stays inside `validate-handoff-schema.ts`; all new tests land in existing suites.
- Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

- `.claude/hooks/types/contracts.ts` — `MANIFEST_PATH_CLASSES` closed constant, `ManifestPathClass` type, `path_class?` on `ManifestEntry`.
- `.claude/hooks/validation/validate-handoff-schema.ts` — structure validator for the field; classed branch in `validatePathInput` delegating to a sibling `validateWorkspaceArtifactRoot` helper; provided-optional selection extension in `manifestInputsToValidate`.
- Skill/subroutine manifest frontmatter — the sweep edits `SKILL.md` and subroutine `.md` YAML frontmatter (parent manifests load via `getSkillInputs` from the registry; subroutine manifests parse from frontmatter via `loadSubroutineInputs`), including moving `dev-build-astro/phases/environment-check.output_path` from `optional` to `required`.
- Guidance docs — `input-manifest.md` (schema documentation), the three canonical invocation docs (class-specific verification semantics), four stale `"."` prescriptions.
- Test suites — `test-input-manifest-vocabulary.ts` (structure cases + pinned classed-binding set), `test-handoff-schema-subroutine-contracts.ts` and `test-handoff-resolver.ts` (boundary fixtures, `'.'` fixture migration, sentinel seeding in state helpers).

## Non-Goals

Inherited from `planning/plan.md`: no outputs-lane classing, no deviation/escalation-lane changes, no relocation of existing misplaced projects, no multi-workspace semantics, no new hook files, no new test harness, no warning-first window. Additionally: no generalization of `path-security.ts` — the descent rule is manifest-class semantics and lives beside the other manifest value validators.

## Deliverables

- Closed-union `path_class` carrier in `contracts.ts` with structure validation in the `validateManifestEntry` chain.
- `validateWorkspaceArtifactRoot` enforcement: security → sentinel fail-closed (`null`/empty, `global`) → normalized segment descent → no `fs.existsSync`; diagnostics naming the expected `<workspace>/`, the offending path, and the sentinel source.
- Selection extension: provided optional classed paths validated alongside provided optional integers.
- Registry-pinned manifest sweep across parent and shadowing subroutine frontmatter, with the classed binding set pinned as an assertion in the vocabulary test.
- `environment-check.output_path` promoted to `required` with its omission-to-`.` instructions removed (restores parity with the parent manifest, which already requires it).
- Guidance migration: four `"."` sites replaced; three invocation docs redefined to class-specific verification with `verified_inputs` retained.
- Full regression matrix including the seed reproduction, the omitted-`output_path` regression, and the subroutine-frontmatter-fallback fixture.

## Risks

- **Omission bypass (highest severity, closed by design):** a classed-but-optional entry is never value-validated when omitted, and `environment-check` Step 1 resolves omission to `.` inside the worker after validation. Requiredness is the only enforceable fix; the selection extension covers provided values only. Sweep rule: every classed entry must be `required` in every effective manifest unless omission provably has no worker-side path default.
- **Activation-boundary de-sync:** the validator branch alone is latent (no live manifest carries the class); the three existing `output_path: '.'` fixtures break at the moment live manifests are *marked*, not when the branch lands. The marking change is the atomic unit (see Ordered Execution Structure step 3).
- **Silent unclassing via subroutine fallback:** `loadSubroutineInputs` returns `null` on missing/unparsable frontmatter and `resolveEffectiveInputManifest` silently degrades to the parent manifest — parents must carry the class too, and the degradation path gets its own fixture.
- **Sweep misclassification:** key-name matching would class `.spec` deliverables (`arch-create-ia.output_path`); classification is semantic, verified per entry against the skill's produces/docs.
- **Cache-contaminated fixtures:** `activeWorkspace()` memoizes; every sentinel mutation must reset. Reset plumbing already exists in both target suites and the shared harness — the missing piece is sentinel *seeding* (`workspace: website`) in `writeBlueprintState`/`setBlueprintState`.
- **Documentation/runtime split:** invocation docs currently mandate on-disk existence for all path inputs; if the doc rewrite trails enforcement activation, live sessions are instructed to reject legal not-yet-existing scaffold targets. Docs migrate in the same change as marking.

## Ordered Execution Structure

Every step leaves `bun run hooks:typecheck` and `bun run hooks:verify` green. Steps 1–2 are runtime-inert (no live manifest is marked yet); step 3 is the activation boundary and is atomic.

1. **Schema carrier (inert).** Add `MANIFEST_PATH_CLASSES = ['workspace-artifact-root'] as const`, `ManifestPathClass`, and `path_class?: ManifestPathClass` on `ManifestEntry` in `contracts.ts`, mirroring the `MANIFEST_INPUT_TYPES` pattern. Add `validateManifestEntryPathClass` to the `validateManifestEntry` chain after `validateManifestEntryType` (position relative to `validateManifestEntrySource` is immaterial; it must follow type validation so the path-only rule is meaningful): `path_class` legal only on `type: path`, only with a closed-set value; typos and illegal type combinations are loud structure errors. Document the class in `input-manifest.md` (Schema, Type Reference, Path Security Rules, one example). Add valid/invalid structure cases to `test-input-manifest-vocabulary.ts`.

2. **Validator enforcement (latent).** In `validatePathInput`, branch on `path_class === 'workspace-artifact-root'`: run `validatePathSecurity` unchanged, then delegate to sibling helper `validateWorkspaceArtifactRoot` — resolve `activeWorkspace()`; `null`/empty → error stating an artifact-root path requires an active workspace; `'global'` → error citing the no-physical-`/global/` prohibition; then `normalizeRepoRelativePath` and require `p === ws || p.startsWith(ws + '/')`; return without `fs.existsSync`. Unclassed entries keep the existing body byte-for-byte (array path items are structurally unclassable — `validateArrayPathItem` synthesizes `{ key, type: 'path' }`). Extend the `manifestInputsToValidate` provided-optional filter to `input.type === 'integer' || input.path_class !== undefined`. Keep `requiresVerification`/`enforceEntry` untouched. Add boundary fixtures against synthetic classed manifests (they don't depend on live marking): exact root, existing descendant, nonexistent descendant pass; sibling (`site/`), prefix lookalike (`websites/x`), `.`, missing sentinel, `global` reject — asserting diagnostic content, not just invalidity; provided-optional-classed coverage; unclassed preservation. Extend `writeBlueprintState`/`setBlueprintState` to seed `workspace: website` (reset plumbing already present in both suites).

3. **Activation: marking + migration (atomic).** In one change: mark every verified in-scope entry in parent `SKILL.md` frontmatter AND every shadowing subroutine frontmatter — start from the consultant inventory (`dev-build-astro.output_path`, `dev-create-pitch.output_root`, `design-bootstrap-image-slots.output_path`, `design-pick-from-pool.output_path`, `write-satellite-content.output_dir`, `dev-anonymize-dom.dist_path`, `dev-cf-pages-deploy` variants `site_root`/`pitch_root`/`network_root`, `dev-cf-workers-deploy` variants `project_root`/`root_directory`/`output_dir`), verify each semantically against `skill-registry.ts manifest <skill>`, reconcile against the full registry, drop failed candidates with a note. Apply the optionality audit: promote `environment-check.output_path` to `required` and remove its Step 1 omission-to-`.` instructions; confirm no other classed entry is optional with a worker-side path default. Migrate the three existing `output_path: '.'` fixtures to canonical workspace descendants in the same change. Replace the four stale `"."` prescriptions (`input-resolution.md:298`, `dev-build-astro/subroutines/phases/environment-check.md`, `.../whole-skill-default.md`, and the parent `dev-build-astro/SKILL.md` `output_path` description "use '.' for single-project"). Rewrite the three invocation docs to class-specific verification (classed roots: security + sentinel descent, no on-disk existence, `verified_inputs` retained; ordinary paths: unchanged on-disk verification) — `invoke-contract.md` Step 3, `handoff-schema.md` Input Verification, `input-resolution.md` Pre-Handoff Path Verification (check the adjacent Development Skills: Required Inputs section for `.` residue). Pin the reviewed classed binding set as an assertion in `test-input-manifest-vocabulary.ts` so future unmarking or subroutine redeclaration without the class fails loudly.

4. **Regression completion.** Seed reproduction against the live marked manifests: classed `output_path: site/` rejected pre-spawn when workspace is `website`. Omitted-`environment-check.output_path` regression: an omitted artifact root is now a missing-required-input error, never worker-side `.`. Subroutine-shadowing coverage (classed subroutine manifest enforces) and subroutine-frontmatter-fallback coverage (parent classing still enforces when the subroutine manifest is absent/unparsable) — the fallback fixture is additive to, not a replacement for, the omission regression. Global-scope blueprint without classed inputs still passes. Full `bun run hooks:typecheck` and `bun run hooks:verify`.

## Review Addendum

Status: Complete through degraded self-QA because this environment exposes no agent-spawn tool.

- [x] Contract compliance: the closed path class, structure validation, workspace-root enforcement, optional-value coverage, required `environment-check.output_path`, manifest sweep, and guidance migration match the synthesized plan.
- [x] Scope and placement: all 30 changed files are named implementation surfaces; no output-lane policy, deviation lane, new hook file, dependency, or unrelated worktree file changed.
- [x] Regression and verification: focused boundary, resolver, vocabulary, and conformance suites passed; full typecheck and hook verification passed; the root sentinel was absent after verification.
- [x] Duplication and host fit: runtime changes reuse `ManifestEntry`, `validatePathInput`, `activeWorkspace`, and `normalizeRepoRelativePath`; no parallel validator or path-policy abstraction was introduced.
- [x] Quality evidence: the Quality Self-Check covers all six TypeScript and 24 Agent Markdown files, records two advisory threshold findings, and identifies no blocking defect.
- [x] Unresolved blocking findings: none.

### Quality Self-Check

Changed-file inventory and bands: 30 files measured from `git diff --name-only`/`--numstat` (361 additions, 50 deletions): six TypeScript files under the cross-language/TypeScript band and 24 skill, subroutine, or orchestrator documents under Agent Markdown. No new files, dependencies, or clone relationships were introduced. Function metrics used a temporary TypeScript-compiler-API scanner over every function whose body intersects an added-line range; it assessed 37 functions and callbacks.

- AQ-COMPLEXITY-01 — medium — Complexity — `collectWorkspaceArtifactRootBindings` measured cyclomatic complexity 13 against the advisory 10 threshold (11–15 justification band) by counting its `for`/`if`, conditional-expression, and short-circuit constructs with `/tmp/measure-changed-functions.js`; it is test-only registry-pin collection with maximum nesting 3 and 18 physical body lines, and the smallest optional remedy is to extract required/optional/variant collectors if this advisory is promoted.
- AQ-DRY-01 — medium — DRY — an exact normalized added-line scan measured 111 duplicated occurrences among 311 nonblank, non-structural added lines (35.69%) against the less-than-3% advisory threshold; 27 occurrences are the required machine-readable `path_class` annotation and the remainder is test/sentinel boilerplate. A separate contiguous scan found zero exact clone families meeting both 10 lines and 100 tokens. The smallest remedy would be manifest generation or shared fixture reshaping, but neither is applied because explicit per-entry frontmatter and existing suite-local fixtures are the implementation contract.
- AQ-MARKDOWN-01 — low — Agent Markdown — `wc -l` measured 24 changed documents; four canonical orchestrator references are 230–780 lines and the edited `whole-skill-default.md` is 1,511 lines, above the approximately-100-line reference/TOC advisory, with no short contents block near the top. This is pre-existing organization debt; this diff adds only the required contract wording and removes stale instructions. The smallest optional remedy is a separate contents/splitting pass rather than scope expansion here.
- AQ-SPEED-01 — low — Execution speed — no validator timing budget exists. Qualitative inspection found one bounded optional-input filter and constant-time normalization/equality/prefix checks, with no new unbounded nested-loop recomputation; the smallest optional measurement is a handoff-validation throughput benchmark with a declared fixture count and budget.
- AQ-COGNITIVE-01 — not measured — Readability — no compatible Sonar cognitive-complexity analyzer is configured, so no substitute score was invented; the smallest optional analyzer is `eslint-plugin-sonarjs` over the six changed TypeScript files.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not computed, so the Visual Studio rebased Maintainability Index cannot be calculated honestly; the smallest optional analyzer is a TypeScript Halstead/MI tool over the two runtime files and four test files.
- AQ-STRUCTURE-01 — pass — Nesting, size, and signatures — the TypeScript AST scan measured maximum nesting 3 against 4 and maximum parameters 3 against 3. Its 53-line maximum belongs to a pre-existing resolver test callback whose size was unchanged by the one-line fixture-value edit; all newly added or structurally changed functions remain at or below 27 lines.
- AQ-DEADCODE-01 — pass — Dead code — recursive reference search confirms `MANIFEST_PATH_CLASSES`, `ManifestPathClass`, and `path_class` are consumed by the validator, 26 live manifest bindings, canonical docs, and tests; there are zero new unused exports, files, dependencies, or dead representable class values.
- AQ-ELEGANCE-01 — pass — Elegance/churn — the runtime diff adds one closed constant/type, one optional contract field, one sibling value helper, and branches at the existing validator seam; tests pass, intent is explicit, no single-call-site abstraction with a speculative consumer was added, and the only repeated machine value is required at each independently parsed manifest boundary.

## Regression Checklist

- [x] Seed reproduction: classed `site/` rejected under workspace `website`, diagnostic names `website/`.
- [x] Exact root, existing descendant, and not-yet-existing descendant pass (no existence check for classed entries).
- [x] Prefix lookalike `websites/x`, `.`, missing sentinel, and `global` each rejected with their specific diagnostic (content asserted).
- [x] Provided optional classed path is value-validated; missing-input errors stay scoped to required and active-variant entries.
- [x] Omitted `environment-check.output_path` fails as missing required input (omission bypass closed).
- [x] Subroutine-manifest dispatch enforces the class; parent fallback enforces when subroutine frontmatter is absent/unparsable.
- [x] Unclassed `type: path` inputs keep existence checks and all current behavior; `verified_inputs` enforcement unchanged; `validateOutputPathPolicy` untouched.
- [x] `scope: global` blueprints with no classed artifact-root input keep working.
- [x] Vocabulary test rejects `path_class` on non-`path` types and unknown values; pinned binding-set assertion matches the swept manifests.
- [x] Three migrated `'.'` fixtures pass with seeded `workspace: website` sentinel; no cross-case cache contamination.
- [x] No live surface still prescribes `output_path: "."` (four sites migrated).
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` green.

## Rollout Notes

Strict from the first activating commit (operator-locked). Steps 1–2 are safe to land independently; step 3 is the single behavior-changing boundary and must be complete in one change (marking, requiredness repair, fixture migration, guidance rewrite, binding pin). Commit count within that constraint is implementer discretion; the recommended split is the four steps above. If step 3 must be rolled back, reverting that one change fully deactivates enforcement without touching the schema or validator plumbing.

## Done Means

Enforcement is live at the handoff choke point: a non-canonical artifact root — provided or omitted — cannot reach a worker; the seed failure is a rejected fixture; conforming handoffs, unclassed paths, and global-scope blueprints behave exactly as before; guidance and validator agree; both hook verification commands pass.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for the handoff validator, manifest contracts, registry, tests, and canonical invocation docs.
- `.claude/hooks/types/contracts.ts` - live `ManifestEntry` and `ProducesEntry` shapes; `MANIFEST_INPUT_TYPES` pattern; `ProducesEntry.format` collision avoidance.
- `.claude/hooks/validation/validate-handoff-schema.ts` - `validatePathInput`, `manifestInputsToValidate`, `validateManifestEntry` chain, `resolveEffectiveInputManifest`, `validateArrayPathItem`, `requiresVerification`, verified-input enforcement.
- `.claude/hooks/infrastructure/paths.ts` - `activeWorkspace()` sentinel reader and memoization, `resetWorkspaceCache()`.
- `.claude/hooks/infrastructure/path-security.ts` - `normalizeRepoRelativePath`, `validateOutputPathPolicy` (untouched output-lane policy).
- `.claude/hooks/infrastructure/skill-registry.ts` - `getSkillInputs` (parent manifests from registry), `manifest` CLI verb.
- `.claude/hooks/infrastructure/subroutine-registry.ts` - `loadSubroutineInputs` frontmatter parse and null fallback to the parent manifest.
- `.claude/workflow/orchestrator/input-manifest.md` - canonical manifest vocabulary.
- `.claude/workflow/orchestrator/invoke-contract.md` - canonical pre-handoff verification procedure.
- `.claude/workflow/orchestrator/handoff-schema.md` - canonical handoff path and `verified_inputs` contract.
- `.claude/workflow/orchestrator/input-resolution.md` - canonical input-resolution procedure and stale single-project placement instruction.
- `.claude/workflow/orchestrator/workspace-activation.md` - artifact-root ownership, sentinel location, lazy materialization, global-workspace prohibition.
- `.claude/skills/dev-build-astro/SKILL.md` - parent manifest requires `output_path`; stale `'.'` description text.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` - effective subroutine manifest whose optional `output_path` defaults to `.`.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` - effective whole-skill manifest and stale `.` placement instruction.
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts` - manifest-structure lane and `scanSkillManifests`/`scanSubroutineManifests` live discovery.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` - effective-manifest validation fixtures, `writeBlueprintState`, existing `resetWorkspaceCache` plumbing.
- `.claude/hooks/tests/test-handoff-resolver.ts` - resolver parity fixtures, `setBlueprintState`, existing `resetWorkspaceCache` plumbing.
- `.claude/hooks/tests/test-handoff-schema-conformance.ts` - live-manifest conformance fixtures that require an activated workspace once classed bindings are marked.
- `.claude/hooks/tests/harness/state-fixtures.ts` - shared `resetWorkspaceCache` helper.

## Doc/Code Tensions

- `environment-check.md` declared `output_path` optional with a worker-side `.` default while the parent `dev-build-astro` manifest declared the same key required — a shadowing contradiction that was also the live omission bypass. Resolved in implementation: the subroutine entry is now required, its `.` default is removed, and genuinely optional classed entries remain supported only when provided.
- The parent `dev-build-astro` manifest's `output_path` description prescribed `"use '.' for single-project"` — a fourth stale `.` site beyond the three pinned at planning. Resolved in implementation together with the other stale prescriptions.
- Planning recorded the enforcement/fixture atomicity boundary as the validator change; implementation review corrected it to the manifest-marking change — the three `'.'` fixtures dispatch against live manifests and break at marking, not at branch landing (resolved at implementation synthesis; step 3 is the atomic unit).
- The pre-synthesis scaffold tension ("implementation scaffold still says planning synthesis is pending") is resolved by this rewrite.
- All remaining tensions inherited from `planning/plan.md` stand as recorded there.

## Addendum Log

- 2026-07-21: Scaffold created at issue import.
- 2026-07-21: Implementation grounding identified the optional `environment-check.output_path` omission bypass and recorded the required manifest/default repair for synthesis.
- 2026-07-21: Implementation synthesis — both independent positions plus both round-1 rebuttals merged. Adopted from Codex: the omission-bypass required-promotion fix, the marking-boundary atomicity correction, the vocabulary-test binding-set pin, the four-slice order. Adopted from Claude: frontmatter edit surfaces, parent-fallback safety net with dedicated fixture, sweep-wide optionality audit generalization, parent-manifest parity evidence, fourth `.` guidance site, helper placement beside manifest value validators, seeding-only fixture refinement. No operator fork remained.
- 2026-07-21: Implementation and degraded self-QA completed; all regression items verified, full hook checks green, and advisory quality evidence recorded without promoting advisory findings into scope.
