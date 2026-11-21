# Plan: redirect-after-finalize

## Scope

Port Buffalo Exterminators commit `61909e327` item 1: move the `redirect-continuity` extension point from `after_phase: development-page-assembly` to `after_phase: development-page-assembly-finalize` in the three website blueprints, and replace #760 item 2 (`must_follow` manifest field, replaced by contracts pick 3) with one hook test composing every blueprint that offers redirect-continuity and requiring each baseline phase with route `page-assembly-finalize` to precede every redirect-continuity phase, plus an early-anchored negative fixture.

Design conflict note (design wins): the #760 lead agent decided `must_follow`; contracts pick 3 replaced it with this test. No manifest field or `contracts-verify` change is added.

## Read-first list

- `.claude/workspaces/website/blueprints/local-business-website.md` (line ~310 `extension_points`)
- `.claude/workspaces/website/blueprints/national-brand-website.md` (line ~293)
- `.claude/workspaces/website/blueprints/ecommerce-website.md` (line ~291)
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` (line ~37, anchor `apply-approved-fixes`, unchanged)
- `.claude/hooks/infrastructure/phase-actor.ts` (`parseAllSelectablePhases` :600, `composeEffectivePhases` :459, `parseBlueprintPhases` :373, `normalizePhase` :306)
- `.claude/hooks/infrastructure/blueprint-resolution.ts` (`readBlueprint` :331, `resolveBlueprintInPackage` :221, `validatePlacement` :146)
- `.claude/hooks/infrastructure/extension-registry.ts` (`readExtensionRegistry` :368)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`setRepoRootOverride` :16, `resetRepoRootCache` :21)
- `.claude/hooks/tests/extension-verify-gates.test.ts` (conventions: `listBlueprints`, `readBlueprint`, `setupFixture`, `cleanupPaths`)
- Source diff: Buffalo Exterminators `git show 61909e327 -- .claude/workspaces/website/blueprints/` (one-line hunk per blueprint, verified identical to this leaf's edit)

## Needed interfaces

- `parseAllSelectablePhases(qualifiedName)` → `EffectivePhasesResult` with `.phases: ParsedPhase[]` (`name`, `route`, `skill`).
- `readExtensionRegistry(root)` → manifest phase names of `redirect-continuity`.
- `setRepoRootOverride`/`resetRepoRootCache`/`resetWorkspaceCache` — the negative fixture's temp repo root; `parseAllSelectablePhases` has no `repoRoot` option, so the override is the only lane (mirrors `withRepoRootOverride`).
- Test-file `readBlueprint` extended to carry `route` on `BlueprintPhase` (additive field only).

## Decisions

- **D1.** Anchor edit: `after_phase: development-page-assembly` → `after_phase: development-page-assembly-finalize` for the `redirect-continuity` extension point in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`. `technical-seo-fix.md` keeps `after_phase: apply-approved-fixes`. Source: Buffalo `61909e327` ported verbatim; design item 1.
- **D2.** One order assertion in `extension-verify-gates.test.ts`: enumerate blueprints via `listBlueprints(process.cwd())`, keep those whose `extension_points` list `redirect-continuity` (registry-driven, no hand-copied names), compose each with `parseAllSelectablePhases`, and flag every baseline phase (name present in `parseBlueprintPhases`) with `route === 'page-assembly-finalize'` that sits at or after any inserted phase whose name matches a `redirect-continuity` manifest phase. Asserts the offering set is exactly the criterion's four blueprints, `technical-seo-fix` composes `apply-approved-fixes` before `redirect-inventory-crawl`, and no composed phase of it carries route `page-assembly-finalize`.
- **D3.** Negative fixture built in a `mkdtemp` root inside the same test file: a `fixture/early-anchored` blueprint declaring `development-page-assembly` + `development-page-assembly-finalize` (route `page-assembly-finalize`) with `redirect-continuity` anchored on `development-page-assembly`, plus a registry dir copying the real `redirect-continuity` `extension.yaml` and the real `extension.schema.yaml`. The same violation function must report ≥1 violation. No committed fixture blueprint: a second file under `global/blueprints/` would break `blueprint-checkpoint-cadence.test.ts`'s inventory assertions (`expectedNonProduction` list and the count `EXPECTED_CHECKPOINTS + 2`).
- **D4.** No edit to `phase-actor.ts`, `contracts-verify.ts`, `extension.schema.yaml`, `extension.yaml`, `extension.md`, or `.claude/extensions/README.md` (no surface names the old anchor; grep verified).

## Condition checks per done-criterion

Criterion 1 conditions: (a) every redirect-continuity phase composes after the finalize route in all three website blueprints; (b) `technical-seo-fix` keeps its `apply-approved-fixes` anchor and has no finalize phase; (c) the assertion passes all four and fails the early-anchored fixture.

- D1 can break (a): the order loop covers every redirect manifest phase and every baseline phase carrying the route → positive case, red on main today (shown below).
- D2's helper could misclassify extension vs baseline or miss a violation → D3's early-anchored fixture is the deliberate-break case; the helper must report the violation. Red evidence recorded below.
- (b) is pinned by the two explicit assertions on `technical-seo-fix` in D2 (declared `after_phase` text + absent-route scan) — a later anchor change there fails them. Corrected 2026-11-21 (check.review B F1): the original anchor-index comparison accepted any later anchor; the check now reads the declared `after_phase` string.
- (c) cannot reachably be broken by D1/D2 since both cases are the criterion's own proof commands; the fixture case IS the deliberate break.
- No time-dependent expectations, no model stage, no outside stage, no credentials (design names none; `akrogon status` shows no `Missing:` lines; `env_names: []`).

## Waves

Serial-solo: wave 1 is the only unit that writes test code and wave 2 cannot land before its proof exists, so both sit in sequence.

### Wave 1 — U1: order assertion + negative fixture

Owns: `.claude/hooks/tests/extension-verify-gates.test.ts`.
Checklist:
- Extend `BlueprintPhase` with `route?: string`, populated in `readBlueprint` from frontmatter.
- Import `parseAllSelectablePhases`; import `resetRepoRootCache`/`setRepoRootOverride` from `../../skills/_shared/libraries/repo-paths` and `resetWorkspaceCache` from `../infrastructure/paths`.
- Add `redirectOrderViolations(qualifiedName, baselinePhases, redirectPhaseNames)` + `redirectContinuityPhaseNames(root)` helpers.
- Add positive test (D2) and negative test (D3).
- Commit on `redirect-after-finalize` with `Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts (plan.synthesis: new redirect-continuity composed-order criterion cases)` before any blueprint edit.

### Wave 2 — U2: blueprint anchors

Owns: the three blueprint files (one hunk each, identical to Buffalo `61909e327`).
Depends on: U1 (its test is the proof).
Checklist:
- `local-business-website.md`: `after_phase: development-page-assembly` → `development-page-assembly-finalize` under the `redirect-continuity` point only.
- `national-brand-website.md`: same.
- `ecommerce-website.md`: same.

## Docs checklist

- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` — the product change itself.
- No agent or human doc names the old anchor (`.claude/docs/extensions.md`, `.claude/extensions/README.md`, `redirect-continuity/extension.md` checked): one line, no doc affected beyond the three blueprints.

## Criterion proof

**Criterion 1** — composed order, SEO-fix invariants, positive pass + fixture fail.
- Observation: `bun test --isolate ./.claude/hooks/tests/extension-verify-gates.test.ts` runs the new cases; `parseAllSelectablePhases` output order before/after the D1 edit is the real boundary (inserted phases move from between `development-page-assembly` and `development-page-assembly-finalize` to after `development-page-assembly-finalize`).
- Command: `bun test --isolate ./.claude/hooks/tests/extension-verify-gates.test.ts` (configured runner form; `bun test` + `./` path). No new machinery — the runner, function and registry already exist.
- Size: seconds. Rerun trigger: any blueprint `extension_points`/`phases` change, extension manifest phase rename, or `phase-actor` composition change — consumers replay it through `framework:verify` / `hooks:selftest`.
- Catches the product failure: redirect proposal/review/emission reading `pages_root` before finalize writes `404.astro`, `thank-you.astro`, `form-error.astro` (map classified against an incomplete route set; stale-bindings pass on rerun).
- Red evidence (planning, unedited tree, `check extension-verify-gates-red2: 1`): positive case fails on all three website blueprints — `baseline phase "development-page-assembly-finalize" (route page-assembly-finalize) composes at or after redirect-continuity phase "redirect-inventory-crawl"` for each of `website/ecommerce-website`, `website/local-business-website`, `website/national-brand-website`; `website/technical-seo-fix` absent (no finalize route, still anchors on `apply-approved-fixes`). 24 pass / 1 fail.
- Deliberate-break evidence (same run): the negative fixture `early/early-anchored` (anchor `development-page-assembly`, finalize route present) is composed through `parseAllSelectablePhases` under a `setRepoRootOverride` temp root and the same violation function reports `finalizePhase: development-page-assembly-finalize` — the assertion catches the planted violation, green as designed.
- Log: `implementation/check-extension-verify-gates-red2-1795237732112-1037228.log` (first run `extension-verify-gates-red` failed on missing `bun install` in the worktree — deps installed, known lesson).

## Blockers

None. Buffalo repo read-only access used via `git show`; no credentials, grants, live or paid operations.
