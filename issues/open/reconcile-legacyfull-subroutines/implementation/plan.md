# Implementation Brief

Status: Implemented — final QA complete; ready for C-ready.

## Inherited Intent Snapshot

- Requested change: Delete the `library-mode-mismatch-plural` guard and its `selectedEntries` binding from the legacy_full branch of `library-injection.ts`; add one isolated unit case and one same-object composition regression; change nothing else (approved planning decision, `planning/plan.md` `## Decision`).
- Execution outcome sought: Blueprint phases declaring `subroutines:` for `legacy_full` skills dispatch through blueprint mode with the full `default_load` kit injected; both new regressions lock the repaired shape and the composition of the two enforcement layers.
- Why this implementation matters now: ~50 blueprint phase/skill pairs across 8 blueprints are dispatch-deadlocked; consumers are forced into direct-mode workarounds that strip checkpoint and sequence protections.
- Constraints and exclusions: No validator, registry, blueprint, skill-frontmatter, or doc changes; no new test files, no exported helpers, no shared-harness additions, no byte snapshot for the composition case (inherited from planning Non-Goals).
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Operator approves this synthesis (`I-synth` → `I-ready`), then implement-issue executes in the issue worktree.

## Implementation Scope

The original issue changes three files in the primary hooks tree (edits performed in the issue worktree during implement-issue):

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` — the only production change: remove the `selectedEntries` binding (line 151) and the `library-mode-mismatch-plural` guard with its `pushBlock` and early return (lines 152-157) from the `legacy_full` branch. Keep the `getCanonicalSubroutines` import: `selectedLoadSet` (line 74) and the conditional branch (lines 186-188) still use it.
- `.claude/hooks/tests/test-library-injection.ts` — one additive isolated unit case.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — one additive same-object composition regression plus the top-of-file rule load and type imports it needs.

Read-only confirmation surfaces (no change): `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBlueprintContinuity`), `.claude/hooks/infrastructure/skill-registry.ts`, `.claude/skills/arch-create-ia/SKILL.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`.

Operator-authorized verification repair: `.claude/hooks/tests/test-merge-docs-scripts.ts` migrates five stale `classifyIssueRoot` fixture cases from the retired `deliverablesPresentInHead` boolean to the live `DeliverableProof` contract. `issues/.scripts/classify-merged-issue-roots.ts` remains read-only.

## Non-Goals

- No change to `validateBlueprintContinuity`, `conditional`-mode selection, `library-default-load-required`, `library-injection-missing`, force-load merging, or principles injection.
- No new test file, no export of `makeInvocation` or `countOccurrences`, no shared-harness invocation builder, no `TEMP_SKILLS` extension.
- No eighth byte-equivalence snapshot: the composition case asserts structure only; the two existing legacy_full snapshots (`write-content`, `dev-build-astro`) keep byte behavior locked.
- No docs, blueprints, skill frontmatter, registry, validator, package scripts, or consumer files changed.
- No replacement warning or notice for the deleted block: the identifier `library-mode-mismatch-plural` disappears entirely.
- The original three-code-file boundary is superseded only for the operator-authorized stale-fixture migration above; no classifier production behavior changes.

## Deliverables

- `library-injection.ts` with lines 151-157 removed; the legacy_full branch reads: `mode = 'legacy_full'` → `library-default-load-required` check (lines 159-165 pre-edit) → full-kit injection (lines 167-178 pre-edit).
- Isolated unit case in `test-library-injection.ts`: legacy_full temp skill + carried `subroutines` → zero blocks, `library-injected` notice, both injection markers, `### Library: methodology.md` content, and exactly one `### Library:` section.
- Same-object composition regression in `test-handoff-schema-subroutine-contracts.ts`: the real `arch-create-ia` national-brand `information-architecture` handoff passes `validateHandoffSchema`, then the identical object passes the injection rule with zero blocks, the `library-injected` notice, both markers, and exactly seven `### Library:` sections, with failure messages naming the coupled live sources.

## Judge Synthesis

Both independent positions specified the same production deletion, the same two additive cases in the same two files, the same-object constraint, the coupled-source failure messages, and the same no-new-infrastructure boundary. Four execution refinements were debated; all resolved on evidence, none needs an operator call:

1. **Red-proof ordering (resolved to Codex, conceded by Claude).** Add both regressions before the deletion and confirm each fails specifically on `library-mode-mismatch-plural` (the composition case: schema-valid yet injection-blocked — the live incident shape). This proves the new cases exercise the deleted prohibition rather than passing vacuously. The red state is transient within one change; nothing red is committed as an endpoint.
2. **Fixture typing (merged; Codex's claim corrected by Claude's live check).** Codex proposed `import type { NormalizedInvocation, ParsedHandoff }` with `satisfies` on the handoff and invocation literals, arguing it makes invocation drift a compile-time failure. That enforcement claim is false in this codebase: `tsconfig.hooks.json` excludes `.claude/**/tests/**`, so `hooks:typecheck` never checks test files, and bun strips types at runtime. The merged plan keeps the `satisfies` annotations as zero-cost documentation of the intended shapes but records that they are not a guard; the operative drift protection is mirroring the field set `makeInvocation` demonstrably feeds the rule (`test-library-injection.ts:119-143`) plus the behavioral assertions. The rule itself loads via the existing untyped `require('../infrastructure/enforcement/rules/library-injection').default` convention (`test-library-injection.ts:9`), not a new typed import style.
3. **`output_path` fixture realism (resolved to Codex, verified live).** Use `createPlaceholder(...)` for `business_info_path` ("Structured business info file") and `createPlaceholderDir(...)` for `output_path` ("Where to write deliverables"); both helpers already exist in the target file (lines 131, 139) and the directory placeholder models the live input contract with no added machinery.
4. **Composition section count mechanics (Claude, unopposed).** `countOccurrences` is local to `test-library-injection.ts` (line 47), not a shared assert, and exporting it is forbidden by the no-helper-export constraint. The composition case counts sections inline (e.g. `split('### Library:').length - 1`) with a failure message naming the coupled sources.

Also adopted from the round: Codex's pre-edit baseline run of both focused files, its closing diff-scope check that exactly three files changed, and its sharpened isolated-case assertion of exactly one library section (accepted by Claude).

Lens check: QA/repro is carried by the red-proof ordering; Systems/regression by the same-object composition on the real fixture pair plus the untouched preservation suite; Security by the retained fail-closed checks after the deletion; Scale by one deletion recovering all ~50 pairs; Intent by matching the operator's simplest-solution lock; DRY by extending two existing files with their own conventions and refusing every new abstraction.

## Risks

- **Composition fixture fails schema validation for fixture reasons, not contract reasons.** The validator rejects placeholder-looking input values; the fixture must use the file's `createPlaceholder`/`createPlaceholderDir` + `verified_inputs` conventions exactly as the existing blueprint fixtures do (`test-handoff-schema-subroutine-contracts.ts:743-762`). Mitigation: assert `result.valid === true` with the validator's errors embedded in the failure message, as its own labeled step before invoking injection.
- **Split fixture recreating the original blind spot.** If schema validation and injection receive separately constructed handoffs, both can pass while the intersection stays unproven. The injection invocation's `handoff` property must reference the identical constant that passed `validateHandoffSchema`.
- **Idempotence short-circuit.** The rule returns `library-already-injected` when the task prompt contains the injection marker (`library-injection.ts:120-126`); the inline invocation's `taskPrompt` must be a plain string without it.
- **Registry cache staleness (unit case only).** Call `invalidateCache()` after `writeTempSkill`, per the file's own pattern; the composition case uses the real registered skill and needs no cache handling.
- **Assertion brittleness vs weakness.** No byte snapshot for the composition case (intentional coupling is to counts and structure, not bytes); but weak assertions (marker-only) would hide partial injection — hence the exact section counts (seven composition, one isolated).
- **Intentional live-source coupling.** A legitimate future edit to the skill's library count or the phase's subroutine list breaks the composition assertion by design; failure messages name `.claude/skills/arch-create-ia/SKILL.md` and `.claude/workspaces/website/blueprints/national-brand-website.md` so the failure is actionable.

## Ordered Execution Structure

1. **Baseline.** Run `bun .claude/hooks/tests/test-library-injection.ts` and `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` unmodified; both must be green.
2. **Add the isolated unit case (red).** In `test-library-injection.ts`, beside the existing `default_load: true allows legacy injection` case (lines 174-182): `writeTempSkill('test-library-default-load-valid', legacyFrontmatter(true))` (name already in `TEMP_SKILLS`), `invalidateCache()`, `rule.run(makeInvocation('test-library-default-load-valid', { subroutines: ['units/one'] }), { phase: 'pre' })`. Assertions: zero blocks, `library-injected` notice, both injection markers, `### Library: methodology.md`, exactly one `### Library:` section via `countOccurrences`. Confirm it fails on `library-mode-mismatch-plural`.
3. **Add the composition regression (red).** In `test-handoff-schema-subroutine-contracts.ts`: load the injection rule at the top via `require('../infrastructure/enforcement/rules/library-injection').default`, add `import type { NormalizedInvocation, ParsedHandoff } from '../types'` (documentation-only; tests are outside typecheck scope). Build one `handoff` constant (`satisfies ParsedHandoff`): `skill: 'arch-create-ia'`, `mode: 'blueprint'`, `blueprint: 'website/national-brand-website'`, `phase: 'information-architecture'`, the seven subroutines verbatim in blueprint order (`detection/business-scope`, `detection/business-model`, `mapping/solution-hierarchy`, `mapping/industry-verticals`, `mapping/content-hub`, `structure/url-design`, `output/site-tree-diagram`), `inputs.business_info_path` via `createPlaceholder`, `inputs.output_path` via `createPlaceholderDir`, `verified_inputs` per the file's path-input convention, outputs and `user_confirmation` per the existing blueprint fixtures (lines 743-762). Step A: assert `validateHandoffSchema` valid with errors in the failure message. Step B: one inline invocation literal (`satisfies NormalizedInvocation`) mirroring `makeInvocation`'s field set, `handoff` referencing the same constant, plain `taskPrompt` without the injection marker; `rule.run(invocation, { phase: 'pre' })` → zero blocks, `library-injected` notice, both markers, exactly seven `### Library:` sections via an inline count; failure messages name the two coupled live sources. Confirm: step A green, step B fails on `library-mode-mismatch-plural`.
4. **Delete the guard (green).** Remove `library-injection.ts:151-157` (the `selectedEntries` binding, the conditional, the `pushBlock`, the `return`); keep the `getCanonicalSubroutines` import; no other production line changes. Confirm by reading the branch: `library-default-load-required` check → full-kit injection.
5. **Verify.** Run both focused files (all green, including both new cases), the repaired merge-docs fixture suite, then `bun run hooks:typecheck` and `bun run hooks:verify`. Close with `git --no-pager diff --stat` confirming exactly the original three code files plus the operator-authorized fixture file changed and `git diff --check` clean.

Execution placement: code edits happen in the issue worktree per implement-issue; consult artifacts and lifecycle state stay in the primary checkout.

## Review Addendum

QA reviewer pass completed on 2026-07-16 against the active issue worktree.

- [x] Contract compliance: the production diff removes only the obsolete `legacy_full` plural-subroutine guard and its local binding; both required regressions use the agreed host files and assertions.
- [x] Composition integrity: the same `handoff` object is schema-validated and referenced by the injection invocation; the prompt contains no prior injection marker; the live blueprint order and seven default-load libraries match the fixture.
- [x] Preservation coverage: both focused suites pass (18/18 and 52/52), including snapshots, empty-subroutine, fail-closed, conditional, force-load, principles, and blueprint-continuity cases; the existing idempotence regression also passed during `hooks:verify` before the later failure.
- [x] Initial scope and placement: before the operator-authorized verification repair, no new file, helper, export, dependency, `TEMP_SKILLS` entry, or registry/validator/skill/blueprint/doc change; the issue implementation code changes were the three planned files.
- [x] Quality Self-Check workflow compliance: changed-file inventory is complete; AQ-FUNCTION-SIZE-01 reproduces at 72 lines versus 50, the 14-line isolated callback and cyclomatic-complexity sample reproduce below threshold, the plan remains under 200 lines with valid headings, and the stated cognitive/clone-density/maintainability non-measurement bases match the absence of configured analyzers.
- [x] Full verification gate after repair: `bun run hooks:verify` exits 0; the focused merge-docs suite passes 30/30 and the original issue suites remain green at 18/18 and 52/52.
- [x] Operator-authorized repair: only the stale classifier fixtures were migrated to shared typed `declared-present` and `declared-absent` proof objects; the production classifier remains unchanged.
- [x] Final repair QA: independent review confirmed the four-code-file scope, independently reproduced the repaired full gate, and reconciled the refreshed quality evidence against the live diff.

No production or regression-test defect was found in the issue diff. The issue is ready for lifecycle advancement to `C-ready`.

### Quality Self-Check

Assessed inventory: `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (TypeScript production rule, 8 deleted lines), `.claude/hooks/tests/test-library-injection.ts` (TypeScript test, 15 added lines), `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` (TypeScript test, 75 added lines), `.claude/hooks/tests/test-merge-docs-scripts.ts` (TypeScript test, 9 added and 7 deleted lines), and this implementation plan (Agent Markdown). Measured with `git diff --numstat`, numbered test boundaries from `rg -n`, manual McCabe/nesting/parameter counts under the advisory standard, `rg` identifier/reference checks, and the focused/full verification commands. The change creates no file, export, dependency, or shared helper; its direct coupling is the composition regression from the real national-brand blueprint handoff through schema validation into the library-injection rule.

- AQ-FUNCTION-SIZE-01 — low — Function size — the new composition test callback spans 72 physical lines (lines 745-816) versus the 50-line advisory threshold; the isolated callback spans 14 lines and the production `run` function shrank by 8 lines. Source: ESLint/Clean Code/Sandi Metz guidance. Smallest optional remedy: extract local fixture builders, but the implementation contract deliberately requires one inline same-object fixture and forbids new test infrastructure, so no automatic change is made.
- AQ-COMPLEXITY-01 — low — Complexity/nesting/signature width — each new test callback measures cyclomatic complexity 2 from one `||` prompt fallback, maximum control-flow nesting 0, and 0 declared parameters; the one nested `some` callback has complexity 1 and 1 parameter. Thresholds are 10 cyclomatic, depth 4, and 3 parameters (McCabe/NIST and ESLint guidance); no exceedance.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because the repository has no configured Sonar-compatible analyzer for these excluded test files; smallest optional analyzer is `eslint-plugin-sonarjs`. Manual control-flow inspection found no nested control structures in the added callbacks.
- AQ-DRY-01 — low — Duplication/churn — the repair uses one typed present-proof constant and one typed absent-proof constant instead of repeating discriminated-union literals; manual diff inspection found no clone family meeting both 100 tokens and 10 lines. Changed-line duplicate density was not measured because no configured clone analyzer is present. Smallest optional analyzer: `jscpd` over the four changed TypeScript files.
- AQ-MAINTAINABILITY-01 — low — Maintainability index — not measured because Halstead Volume inputs are unavailable in the configured toolchain; a line-count proxy was not substituted. Smallest optional remedy: run a TypeScript analyzer that reports Halstead Volume and apply the Visual Studio rebased formula.
- AQ-DEAD-CODE-01 — low — Dead code/elegance — zero new exports, files, dependencies, schema values, or union members; `library-mode-mismatch-plural` has zero remaining references under `.claude/hooks`, the deleted local binding has no residue, and `deliverablesPresentInHead` has zero remaining references in the repaired merge-docs suite. The diff uses the existing rule, registry, fixture helpers, classifier union, and test harness with no new abstraction or information-free comment.
- AQ-EXECUTION-01 — low — Execution speed — no timing budget is declared. The three focused suites complete in about one second or less each; the full `hooks:verify` gate exits 0 in about 57 seconds. Qualitative inspection found no added loop, I/O loop, or repeated pure computation in a hot path.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — this plan remains under the 200-line always-loaded-context advisory, preserves one H1 and ordered heading levels, and adds one current-state quality block rather than a duplicate report; no threshold exceedance.

## Regression Checklist

- [x] Existing legacy_full byte-equivalence snapshots (`write-content.txt`, `dev-build-astro.txt`) green unchanged.
- [x] Empty-subroutines legacy_full injection case green unchanged.
- [x] `library-default-load-required` still blocks legacy_full skills lacking `default_load: true`.
- [x] `conditional` selection, `library-target-uncovered`, force_load merging, and principles fail-closed cases green unchanged.
- [x] `library-injection-missing` fail-closed behavior unchanged.
- [x] Blueprint continuity cases (mismatch, whitespace, omitted → `phase-subroutines-not-carried`, unexpected → `handoff-subroutines-without-phase-controller`, `phase-not-in-blueprint`) green unchanged.
- [x] No `TEMP_SKILLS` extension; temp-skill cleanup behavior unchanged.
- [x] Verification gates:
  - [x] `bun run hooks:typecheck` green.
  - [x] `bun run hooks:verify` green after the operator-authorized fixture migration.
- [x] Diff scope after operator amendment: only `library-injection.ts`, `test-library-injection.ts`, `test-handoff-schema-subroutine-contracts.ts`, and `test-merge-docs-scripts.ts` change; this plan is the expected issue artifact update.

## Rollout Notes

- The deletion widens accepted dispatch shapes and removes no acceptance, so the change is forward-safe: previously blocked handoffs pass, previously passing handoffs are untouched (identical injection payload path).
- Consumer repos regain blueprint-mode dispatch for the ~50 deadlocked pairs on their next framework update; restoring the consumer blueprint's removed `subroutines:` list is downstream work, out of scope here.
- No migration residue: the deleted identifier `library-mode-mismatch-plural` had no test, doc, or third-rule references (verified during planning), so nothing dangles.

## Done Means

The guard is gone, both new regressions were seen red on `library-mode-mismatch-plural` before the deletion and green after it, the operator-authorized stale merge-classifier fixtures use the live proof contract, all preservation fixtures pass unchanged, `hooks:typecheck` and `hooks:verify` are green, and the code diff touches exactly the original three files plus the authorized fixture file.

## Grounding Anchors

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` — deletion target: guard at lines 151-157, retained obligations at 159-178, `getCanonicalSubroutines` uses at 74 and 186-188, idempotence short-circuit at 120-126.
- `.claude/hooks/tests/test-library-injection.ts` — unit-case machinery: `require` rule load (line 9), `TEMP_SKILLS` (39-45), `writeTempSkill` (51-83), `legacyFrontmatter` (85-92), `makeInvocation` (119-143), `countOccurrences` (47, file-local), existing legacy case (174-182), snapshots (205-225).
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — composition-case host: mixed ES-import/`require` header (14-25), `createPlaceholder` (131), `createPlaceholderDir` (139), real blueprint-mode fixtures with `verified_inputs` (743-762).
- `.claude/hooks/types/index.ts` — `NormalizedInvocation` (line 80, `handoff: ParsedHandoff | null` at 87) and `ParsedHandoff` (line 224) for the documentation-only `satisfies` annotations.
- `tsconfig.hooks.json` — `exclude` contains `.claude/**/tests/**`; test files are outside `hooks:typecheck` scope.
- `package.json` — `hooks:typecheck`, `hooks:selftest` (runs both focused suites), `hooks:verify` chain.
- `.claude/skills/arch-create-ia/SKILL.md` — required inputs `business_info_path` ("Structured business info file") and `output_path` ("Where to write deliverables"), seven `default_load: true` libraries, `context_loading.mode: legacy_full`.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — `information-architecture` phase's seven ordered subroutines (lines 20-27).
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateBlueprintContinuity`; read-only confirmation surface.
- `.claude/hooks/tests/test-merge-docs-scripts.ts` — operator-authorized repair: the five affected `classifyIssueRoot` fixture cases use shared typed `declared-present` and `declared-absent` proof objects.
- `issues/.scripts/classify-merged-issue-roots.ts` — read-only repair contract: `IssueRootSignals.deliverableProof` and the `DeliverableProof` discriminated union.

## Doc/Code Tensions

- Codex's implementation position claims the typed `satisfies NormalizedInvocation` fixture makes invocation drift "a compile-time failure"; live `tsconfig.hooks.json` excludes `.claude/**/tests/**` from the `hooks:typecheck` project, so no gate in `hooks:verify` type-checks test files and the annotation is documentation only. The synthesis keeps the annotation but demotes it from guard to documentation.
- `test-handoff-schema-subroutine-contracts.ts` states a manifest-resolution/schema-validation purpose and imports nothing from the enforcement pipeline today; the composition case extends it with one direct rule invocation. Accepted, bounded purpose-extension inherited from planning — not a harness refactor.
- Live `NormalizedInvocation` requires `command`, while the existing untyped `makeInvocation` fixture omits it. The typed composition fixture includes `command: null` so it satisfies the live interface while otherwise mirroring the existing invocation shape.
- Live `validateHandoffSchema` requires a non-empty `objective` for blueprint mode, which the synthesized fixture recipe did not list. The composition handoff includes a concrete information-architecture objective so schema validation reaches the intended enforcement-layer intersection.
- Commit `ee647b4d` migrated `IssueRootSignals` from `deliverablesPresentInHead` to `deliverableProof` but did not migrate the indexed merge-docs regression suite. The operator authorized updating only those stale fixtures after the mismatch blocked `hooks:verify`; the fixtures now match the live union and the classifier remains unchanged.

## Addendum Log

- 2026-07-16: Scaffolded at import; content pending planning synthesis.
- 2026-07-16: Implementation synthesis — merged both independent implementation positions and both round-1 rebuttals; resolved red-proof ordering (Codex), fixture typing demoted to documentation after the tsconfig exclusion check (merged), `createPlaceholderDir` for `output_path` (Codex, verified live), inline section count for the composition case (Claude); awaiting operator approval to become execution-ready.
- 2026-07-16: Implementation pass — added both red-then-green regressions, removed the obsolete legacy_full plural-subroutine guard, completed focused/typecheck verification, ran the full hook gate, and refreshed the advisory quality evidence for QA.
- 2026-07-16: QA reviewer pass — verified the issue diff and focused/typecheck coverage, reproduced the advisory evidence, and left full verification open because `hooks:verify` currently fails five unchanged merge-docs classifier cases in both the issue worktree and primary checkout.
- 2026-07-16: Operator-authorized repair pass — scope expanded narrowly to migrate the five stale merge-classifier fixtures to the live `DeliverableProof` contract so the required full verification gate can complete.
- 2026-07-16: Repair verification — merge-docs fixtures pass 30/30, original issue suites pass 18/18 and 52/52, `hooks:typecheck` and `hooks:verify` exit 0, retired boolean residue is absent, and the four-code-file diff is clean; final independent QA is pending.
