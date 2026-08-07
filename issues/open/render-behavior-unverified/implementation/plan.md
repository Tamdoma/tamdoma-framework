# Implementation Brief - render-behavior-unverified

## Inherited Intent Snapshot

- **Requested change:** Make the built-site review deploy pipeline render and statically assert the Wrangler behavior required for Lens injection before either deployment-input write, while retaining the live runtime probe as the final external proof.
- **Execution outcome sought:** Implement planning decisions D1 through D10 as one review-scoped repair: emit `assets.run_worker_first: true`, reject malformed review renderings before mutation, keep the key absent from static modes, persist build identifiers in halt evidence, and place the corrected type under a repository type-check.
- **Why this implementation matters now:** The current pipeline can commit, push, build, and deploy a byte-correct wrapper that Cloudflare never invokes for asset-backed pages. The current renderer and exact-shape test both preserve that defective configuration, so the final widget probe is the first detector of a defect that is fully knowable in memory.
- **Constraints and exclusions:** Keep the live widget probe, exact-file commit scope, wrapper byte check, remote-commit equality, static renderer, prep/go-live shapes, redirect-continuity verifier, and existing halt-code set unchanged. Do not add a shared validation framework, a rendered-config schema, relaxed compiler flags, casts, non-null assertions, or parallel deployment paths. Structured failure logging remains allowed and required when the new pre-write assertion halts; the no-mutation guarantee covers the project configuration, `wrangler.jsonc`, and outward-facing actions.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse the existing `ReviewDeployDependencies` seam, existing test fixtures, existing conditional-spread evidence writer, and existing type-check command instead of adding new infrastructure.
- **Execution trigger:** Planning D1-D10 are approved. This synthesized brief is ready for the slot-A fidelity audit; execution begins only after a fresh `faithful` verdict advances the issue to `I-ready`.

## Scope

1. Repair the review-only Wrangler type and renderer in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`.
2. Add a pure producer-side behavioral assertion over a narrowly typed candidate and call it in `runReviewDeploy` before the project YAML and `wrangler.jsonc` writes.
3. Add one assertion dependency to the existing `ReviewDeployDependencies` seam so the pipeline-ordering failure path is directly testable without weakening the production renderer's return type.
4. Extend the review-off runtime guard through a pure helper while leaving the shared static renderer and go-live behavior otherwise unchanged.
5. Preserve `build_uuid` from `DeployHalt.context` in the closed deploy-error artifact and advance all five `1.1.0` literals to `1.2.0`.
6. Pay the bounded strict-type debt exposed when `deploy-core.ts` is added to the existing deploy type-check, then add the file to that command.
7. Strengthen the focused deploy tests, update the review phase contract, and record the planning vocabulary in the two sibling briefs without changing their decisions or lifecycle state.

## Implementation Decisions

### E1 - Use an assertion dependency, not a renderer dependency

The remaining round-1 disagreement does not require a second rebuttal round because it changes neither runtime behavior nor policy. The synthesized mechanism is the narrower assertion seam from slot B's rebuttal. `wranglerReviewConfigFromProject` remains the one production renderer and retains a literal-strict `WranglerReviewConfig` return type. A separate `WranglerReviewConfigCandidate` admits only the Wrangler values the pure assertion must reject: optional/string binding and optional `boolean | string[]` worker-first routing. The real assertion accepts that candidate, the kit-verified absolute wrapper path, and the project root.

`ReviewDeployDependencies` gains only `assertReviewConfig?: typeof assertReviewConfig`. Production defaults to the real assertion. Unit tests exercise the real assertion against malformed candidates; the pipeline-ordering test injects a typed assertion that throws `INVALID_CONFIG` before either deployment-input write. This proves predicate correctness and placement separately without making malformed rendered output a legal production dependency result.

### E2 - Normalize the cross-source path comparison

The renderer writes a project-relative, forward-slash `main`; `assertReviewWrapperMatchesKit` verifies an absolute native filesystem path. The assertion compares `path.resolve(projectRoot, candidate.main)` with the exact absolute `wrapperPath` already verified against the kit. A raw string comparison is forbidden because it would reject every valid fixture.

### E3 - Keep failure evidence outside the no-mutation claim

The assertion runs before the project YAML and `wrangler.jsonc` writes and before commit, push, remote verification, build trigger, and probe. The existing catch path still writes `workers-deploy-error.json` beneath the logs directory. Existing fixtures place logs, project files, and project configuration in separate roots, so structured failure evidence does not violate the project-tree byte-equality guarantee.

### E4 - Make review-off leakage directly testable

Extract a pure `assertStaticReviewOffConfig` helper from the condition currently embedded in `staticReviewOffConfig`. The helper rejects `main`, `assets.binding`, or `assets.run_worker_first` with the existing `REVIEW_MODE_ACTIVE` code and `validation/review-off` phase. `staticReviewOffConfig` keeps its current signature and single runtime caller and delegates to the helper after rendering. Direct tests pass poisoned static candidates to the helper; end-to-end go-live tests continue to exercise the unchanged caller.

### E5 - Treat D8 as a prerequisite, not one-line wiring

The current `test:migrate-deploy-workers:typecheck` passes. Running the same strict compiler command with `deploy-core.ts` appended reports 24 errors across `deploy-core.ts`, `halt-codes.ts` consumers, `env-resolver.ts`, `github-rest.ts`, and `repo-provision.ts`. Round-1 measurement established that explicitly typing the `halt` variable as a never-returning function removes the false fall-through errors and leaves seven real narrowing errors: four nested handoff discriminants, one optional build-token environment name, and two reads from an unchecked GitHub result.

Repair only those residual classes. Use real type predicates or discriminant checks; do not use casts, non-null assertions, optional chaining that hides an illegal state, or compiler-flag relaxation. `repo-provision.ts` is verification-only: the `halt` declaration correction should make it clean without editing it. Add `deploy-core.ts` to `package.json` only after the expanded command is green.

### E6 - Apply the advisory quality constraints to changed surfaces

For changed TypeScript functions, measure or manually account for cyclomatic complexity (target at most 10), nesting depth (at most 4), function body size (target at most 50 physical lines), and signature width (at most 3 parameters); report advisory exceedances rather than refactoring unrelated pre-existing debt. Cognitive complexity is measured only if a compatible installed analyzer exists; otherwise record `not measured`. Add no unused export, dependency, representable dead state, re-inlined single-source constant, qualifying clone family, information-free comment, or single-call-site abstraction without a named consumer. For JSON Schema and agent Markdown, preserve machine-parsed identifiers, paths, schema closure, heading hierarchy, and locked lifecycle semantics exactly except where D6, D9, and D10 authorize a change.

## Ordered Execution Steps

### Stage 0 - Integrate vocabulary before further sibling drift

1. Re-read `issues/open/csp-contract-drift/planning/plan.md` and `issues/open/export-schema-unvalidated/planning/plan.md`, then add the three D10 terms under `## Vocabulary` as naming-only coupling with an explicit no-shared-code statement. Preserve every active decision ID, implementation join, addendum, and lifecycle file. **Basis: D10. Verify:** both files contain `Consumer contract`, `Producer-side behavioural assertion`, and `Runtime probe`, plus a no-shared-code statement; `git --no-pager diff -- issues/open/csp-contract-drift/state.yaml issues/open/export-schema-unvalidated/state.yaml` is empty.

### Stage 1 - Make the future type-check honest

2. Give `halt` an explicit variable-level function type returning `never`, preserving its parameters, defaults, body, thrown error, and exports. **Basis: D8. Verify:** the expanded strict compile no longer reports false fall-through errors in `deploy-core.ts`, `github-rest.ts`, or `repo-provision.ts`.
3. Repair the four `require*Handoff` return narrowings with real action-discriminant predicates or equivalent checked narrowing; do not assert the union member. **Basis: D8. Verify:** the expanded compile reports no TS2322 errors at `requirePrepHandoff`, `requireBringUpHandoff`, `requireGoLiveHandoff`, or `requireReviewDeployHandoff`.
4. Restructure the optional build-token environment resolution so `halt` receives a concrete environment-variable name only in the branch where that name exists. **Basis: D8. Verify:** the expanded compile reports no error in `scripts/libraries/env-resolver.ts`.
5. Check `GithubRequestResult.found` before reading the authenticated-user response value; preserve the existing typed GitHub halt semantics. **Basis: D8. Verify:** the expanded compile reports no unchecked `.value` access in `scripts/libraries/github-rest.ts`.
6. Run the existing focused deploy suite after the narrowing repairs and confirm no runtime behavior changed. **Basis: D8. Verify:** `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` reports 91 passing baseline tests before feature-test additions.

### Stage 2 - Capture the failing renderer proof

7. Update the existing review-renderer whole-object expectation to include `assets.run_worker_first: true`; retain the sorted top-level key-set assertion unchanged. Run only that focused file before production changes and record the expected object-diff failure in the implementation execution evidence. **Basis: D7. Verify:** `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` fails on `review config adds only main and the named assets binding to the static shape`, and the failure is not a zero-test filter result.

### Stage 3 - Repair the review type and renderer

8. Add the narrow candidate type for assertion inputs without weakening `WranglerReviewConfig`; the strict type requires `binding: "ASSETS"` and `run_worker_first: true`. **Basis: D1, D2. Verify:** malformed assertion fixtures compile without casts, while the production renderer's declared return type still requires both literals.
9. Add `run_worker_first: true` to `wranglerReviewConfigFromProject` beside the existing assets binding. Leave `wranglerConfigFromProject`, `wranglerGoLiveConfigFromProject`, and `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` unchanged. **Basis: D1. Verify:** the Stage 2 renderer test passes and `git --no-pager diff -- .claude/skills/_shared/libraries/cf-workers-deploy/index.ts` is empty.

### Stage 4 - Add and place the producer assertion

10. Export one pure review-config assertion beside `forbiddenRoutingKeys`. Check resolved `main`, exact binding, and literal `run_worker_first === true`; reject false, arrays, absence, wrong binding, and mismatched main with `INVALID_CONFIG` at `validation/preflight`, naming the failed member and carrying its observed value in context. **Basis: D2, D4. Verify:** focused unit tests accept the complete triple and reject each malformed case while `HALT_CODES` and the schema enum remain unchanged.
11. Add `assertReviewConfig?: typeof assertReviewConfig` to `ReviewDeployDependencies`, default it to the real assertion through an explicitly typed local, and add no renderer override. **Basis: D2, D3. Verify:** `ReviewDeployDependencies` has exactly one new member and production `runReviewDeploy` still calls `wranglerReviewConfigFromProject` directly exactly once.
12. In `runReviewDeploy`, preserve this order: read and resolve inputs; compute and byte-verify `wrapperPath`; build `reviewOnConfig`; render one review value; run the selected assertion with that value, `wrapperPath`, and `projectRoot`; then write project YAML and `wrangler.jsonc` from the checked values. **Basis: D2, D3. Verify:** source order places the assertion before both writes, and all commit/push/build/probe calls remain below them.
13. Add a pipeline test whose injected assertion throws `INVALID_CONFIG`; snapshot the project config and `wrangler.jsonc` bytes before the call, then prove both remain byte-identical and no commit, push, remote verification, build trigger, or probe event occurs. Also prove the normal structured failure artifact is written and schema-valid outside the project tree. **Basis: D3, D4. Verify:** the focused test asserts byte equality, an empty event list, the halt code, and a valid error artifact.

### Stage 5 - Lock the negative direction

14. Extract and export the pure review-off guard, have `staticReviewOffConfig` call it, and extend the forbidden condition to `assets.run_worker_first` without changing the existing halt code, phase, or `turnReviewModeOff` call shape. **Basis: D5. Verify:** direct tests reject `main`, binding, and worker-first candidates with `REVIEW_MODE_ACTIVE`, and the existing review-off go-live tests pass.
15. Extend existing prep, review-off, and config-declared go-live fixtures with explicit `run_worker_first` absence assertions; do not create a parallel fixture family. **Basis: D5, D10. Verify:** all three absence assertions pass in the focused suite.

### Stage 6 - Preserve failing build identity

16. Add optional top-level string `build_uuid` to `data/deploy-error.schema.json`, keep `additionalProperties: false`, mirror it on `DeployError`, and project it in `writeFailure` only when `error.context.build_uuid` is a string by using the existing conditional-spread idiom. **Basis: D6. Verify:** schema validation accepts the optional property, still rejects an unknown top-level property, and no `halt(` call site changes.
17. Advance all five deploy-error `_schema_version` literals from `1.1.0` to `1.2.0`: schema const, `writeFailure`, `DeployError`, and two test fixtures. **Basis: D6. Verify:** `rg -n '1\.1\.0' .claude/skills/dev-cf-workers-deploy` returns no matches and the schema parity test passes.
18. Extend the existing review build-failure and review-off build-failure tests to assert the persisted identifier, and add/retain a no-context case proving the optional field is omitted. **Basis: D6. Verify:** review `BUILD_POLL_FAILED` records `review-build-1`; review-off `REVIEW_MODE_ACTIVE` records its build id; the no-context artifact has no `build_uuid`; all validate against the closed schema.

### Stage 7 - Wire enforcement and phase prose

19. Append only `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` to `test:migrate-deploy-workers:typecheck` in `package.json`. **Basis: D8. Verify:** `bun run test:migrate-deploy-workers:typecheck` exits zero and `git --no-pager diff -- package.json` shows one changed script line.
20. Add one sentence to `subroutines/phases/review-deploy.md` naming worker-first review routing as the pre-write producer-side precondition of the blocking exactly-once runtime/widget probes. **Basis: D9. Verify:** the phase contract names this precondition alongside exact-file commit scope, remote equality, build success, and probes without changing any machine-parsed identifier.

### Stage 8 - Final verification and advisory measurement

21. Run the focused suite and enforced strict type-check. **Basis: D1-D8. Verify:** `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run test:migrate-deploy-workers:typecheck` both exit zero; the `./` prefix is mandatory for the Bun test path.
22. Inspect preservation surfaces and the final diff. **Basis: D1, D9, D10. Verify:** `git --no-pager diff -- .claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs .claude/skills/_shared/libraries/cf-workers-deploy/index.ts .claude/skills/test-verify/scripts/verify-redirect-continuity.ts` is empty; no diff touches `probeReviewWidget` or `expectedReviewCommit`.
23. Record the applicable advisory measurements for changed TypeScript and Agent Markdown surfaces without installing analyzers or expanding the patch to remediate unrelated pre-existing debt. **Basis: D1-D10. Verify:** implementation evidence inventories changed files/functions and reports each applicable Tier-1 or Agent-Markdown dimension with a measured value, `not measured`, or `not applicable to this diff` and its basis.

## Target Surfaces

### Production TypeScript

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - review candidate/strict types, producer assertion, dependency seam, pipeline ordering, review-off guard, and failure projection.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - explicit never-returning variable type.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` - concrete build-token environment-name narrowing.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` - checked authenticated-user result narrowing.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - `DeployError` version and optional identifier.

### Tests, schema, and wiring

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - red/green renderer proof, predicate cases, pipeline no-mutation proof, review-off leakage, build identifiers, static-mode absence, and schema closure.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - optional top-level `build_uuid` and `1.2.0` version.
- `package.json` - one path appended to `test:migrate-deploy-workers:typecheck`.

### Contract and vocabulary prose

- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` - one producer-precondition sentence.
- `issues/open/csp-contract-drift/planning/plan.md` - vocabulary-only D10 integration.
- `issues/open/export-schema-unvalidated/planning/plan.md` - vocabulary-only D10 integration.

### Verification-only surfaces

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision.ts` - must become strict-clean through the `halt` annotation without a direct edit.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts`, `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`, `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` - must remain unchanged.

## Regression Sub-Checklists

### Review-on behavior

- [x] The exact rendered object contains `main`, `assets.binding`, and `assets.run_worker_first: true`. **Basis: D1, D7. Verify:** focused renderer equality test.
- [x] Top-level keys remain exactly `assets`, `compatibility_date`, `main`, and `name`. **Basis: D7. Verify:** existing sorted key-set assertion.
- [x] False, array, absent, wrong-binding, and wrong-main candidates halt before project writes. **Basis: D2-D4. Verify:** assertion unit cases plus injected pipeline-ordering case.
- [x] Valid review deploy still commits only declared files, verifies the remote commit, builds, probes, and persists evidence. **Basis: D3. Verify:** existing config-only first-enable test retains its event order.

### Review-off and static modes

- [x] Prep, go-live, review-off, and redirect-continuity inputs do not acquire worker-first routing. **Basis: D5, D10. Verify:** three output absence assertions and empty diff for the redirect verifier/shared renderer.
- [x] A poisoned review-off candidate halts `REVIEW_MODE_ACTIVE` before source persistence or DNS mutation. **Basis: D5. Verify:** pure guard test and existing no-DNS-mutation go-live tests.
- [x] The live absent-widget proof remains required for go-live. **Basis: D5. Verify:** existing review-off proof tests still pass with `probeReviewWidget` unchanged.

### Error evidence and type safety

- [x] Closed-schema behavior remains intact after adding optional `build_uuid`. **Basis: D6. Verify:** valid-with-id, valid-without-id, and unknown-property-rejection cases.
- [x] Every new narrowing represents a checked runtime branch; no suppression enters the diff. **Basis: D8. Verify:** `git --no-pager diff` contains no new ` as ` cast, non-null assertion used for the repair, `@ts-ignore`, `@ts-expect-error`, or relaxed TypeScript flag.
- [x] The existing deploy test file and expanded type-check both execute real work. **Basis: D7, D8. Verify:** Bun reports a nonzero test count and TypeScript exits zero with `deploy-core.ts` present in the command.

## Verification Steps

1. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
2. `bun run test:migrate-deploy-workers:typecheck`
3. `rg -n '1\.1\.0' .claude/skills/dev-cf-workers-deploy` - expect no output.
4. `git --no-pager diff -- package.json` - expect one changed script line.
5. `git --no-pager diff -- .claude/skills/_shared/libraries/cf-workers-deploy/index.ts .claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs .claude/skills/test-verify/scripts/verify-redirect-continuity.ts` - expect no output.
6. `git --no-pager diff -- issues/open/csp-contract-drift/state.yaml issues/open/export-schema-unvalidated/state.yaml` - expect no output.

## Acceptance Criteria

- Review rendering emits literal `assets.run_worker_first: true` only while review mode is on.
- The exact behavioral triple is checked on the in-memory rendered value against the kit-verified wrapper path before either deployment-input write.
- A malformed review candidate cannot mutate project configuration or `wrangler.jsonc` and cannot commit, push, verify a remote commit, trigger a build, or probe; it still produces normal structured failure evidence outside the project tree.
- The assertion rejects false, array, absent, wrong-binding, and wrong-main candidates with `INVALID_CONFIG` at `validation/preflight` and diagnostic context.
- Review-off runtime guarding rejects worker-first leakage with `REVIEW_MODE_ACTIVE`; prep, go-live, review-off, shared static rendering, and redirect-continuity behavior remain unchanged.
- Halt evidence preserves any string `context.build_uuid` under optional top-level `build_uuid` and remains closed to unknown properties at schema version `1.2.0`.
- `deploy-core.ts` is included in a strict repository type-check, and the bounded prerequisite repairs use checked narrowing rather than suppression.
- The focused renderer test is observed red before the production repair and green afterward; the full focused file and deploy type-check both pass.
- The live widget probes, wrapper bytes, exact-file commit scope, remote equality, halt-code set, and named non-goal surfaces do not regress.
- The phase contract and both sibling planning briefs carry the agreed producer/consumer/runtime vocabulary without shared code or sibling lifecycle transitions.

## Done Means

D1 through D10 have an implementation item and verification above; every executable item cites an active planning decision; the focused suite and expanded type-check exit zero; all five schema literals are `1.2.0`; preservation diffs are empty; advisory measurements are recorded; and no unresolved implementation fork remains. Slot A then audits this revision bidirectionally against `planning/plan.md` before lifecycle advancement to `I-ready`.

### Quality Self-Check

Changed-file inventory and bands: TypeScript production surfaces are `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, `scripts/libraries/env-resolver.ts`, `scripts/libraries/github-rest.ts`, and `scripts/libraries/halt-codes.ts`; the TypeScript test surface is `test/deploy-core.test.ts`; the JSON/JSON Schema surfaces are `data/deploy-error.schema.json` and `package.json`; the Agent Markdown surface is `subroutines/phases/review-deploy.md`; and the two sibling planning briefs are lifecycle Markdown rather than always-loaded agent context. No file or dependency was added. The direct dependency relationships added are the candidate type to the strict renderer/assertion, the assertion to `ReviewDeployDependencies` and the pre-write pipeline boundary, `DeployError` to its closed schema, and `deploy-core.ts` to the existing strict type-check command.

Measurement method: temporary Bun AST scripts using the repository-installed `@babel/parser` intersected function spans with `git diff --unified=0` added-line ranges, counted the advisory-standard decision constructs and lexical control blocks, and were deleted after output. Independent QA assessed 46 changed-hunk-intersecting functions. `git --no-pager diff --check`, focused type-check/test output, reference searches for every new export, and manual final-diff inspection supplied the non-numeric checks.

- AQ-SIGNATURE-01 — medium — Signature width — pre-existing `writeFailure` remains at 6 parameters and `halt` remains at 4 versus the 3-parameter advisory threshold (manual declaration count; Clean Code); this diff changes neither call shape, and an input-object migration would broaden unrelated call sites, so the smallest optional remedy is a separately planned call-contract migration.
- AQ-FUNCTION-01 — low — Function size — `runReviewDeploy` measures 73 physical body lines versus the 50-line advisory threshold, while this diff adds only the three-line render/assert boundary (AST body-delimiter span count; ESLint/Clean Code); the smallest optional remedy is extraction of a cohesive post-assert deployment stage, outside this issue's bounded repair.
- AQ-FUNCTION-02 — low — Function size — `createGithubRestClient` measures 121 physical body lines and its modified `createRepo` method measures 55 versus 50 (AST body-delimiter span count; ESLint/Clean Code); the diff adds one required discriminant check and does not worsen control structure, so the smallest optional remedy is a separately scoped connector-method extraction.
- AQ-SPEED-01 — low — Execution speed — no timing budget exists for the deploy type-check or focused fixture suite; qualitative hot-loop inspection found no new loop or repeated I/O, and the assertion adds three constant-time comparisons before writes (manual scan; host timing-gate precedent); the smallest optional analyzer is a declared fixture wall-time budget.
- AQ-COMPLEXITY-01 — low — Complexity and nesting — the changed-function maximum is cyclomatic 9 and nesting depth 2 versus thresholds 10 and 4; `assertReviewConfig` measures cyclomatic 6 including its two diagnostic conditional expressions and depth 1, with nullish coalescing excluded as required (temporary AST count; McCabe/NIST), so no remedy is indicated.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because no compatible Sonar analyzer is installed and cyclomatic complexity was not substituted (SonarSource); the smallest optional analyzer is `eslint-plugin-sonarjs` using the repository's ESLint toolchain.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured because Halstead Volume was not computed and line count was not used as a proxy (Visual Studio rebased MI); the smallest optional analyzer is a TypeScript Halstead/MI reporter over the six changed TypeScript files.
- AQ-DRY-01 — low — DRY and churn — duplicate-line density was not mechanically measured because no clone analyzer is installed; manual changed-line inspection found no clone family meeting 100 tokens and 10 lines, no re-inlined single-source constant, no information-free comment, and the shared review-candidate fixture has two consumers (SonarQube/GitClear); the smallest optional analyzer is `jscpd` over the changed TypeScript files.
- AQ-DEADCODE-01 — low — Dead code and elegance — reference search found every new export consumed by production or focused tests, strict type-check and 97 focused tests pass, and the diff adds no dependency or representable dead state (Knip/Beck/Ousterhout qualitative scan); no remedy is indicated.
- AQ-ARTIFACT-01 — low — JSON Schema and Agent Markdown — the schema remains closed, machine identifiers and heading hierarchy are preserved, `review-deploy.md` remains 29 lines with one H1, and the sibling vocabulary additions are naming-only with no shared code (manual schema and heading inspection); no remedy is indicated.

## Review Addendum

### Review - qa

- Last review date: 2026-08-07
- Checked by: qa
- Checker LLM: OpenAI API coding agent (model identifier not exposed)
- QA verdict: ready for `C-ready`
- Summary: The targeted repair removes all six test casts without weakening prep/review-off absence or build-error shape assertions. The strict type-check and focused 97-test suite pass, so no QA blocker remains.

#### Findings

- **Resolved — forbidden test casts removed.** `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` adds no ` as ` cast. Typed declarations and explicit string/key absence checks preserve the prep/review-off absence and build-error shape proofs; no non-null assertion, TypeScript suppression, or compiler relaxation was added. The repair is ready for `C-ready`.

#### Fix Checklist

- [x] Remove the six newly added ` as ` assertions from `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` without weakening the tests.
  - [x] Confirm `git --no-pager diff --unified=0 -- .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts | grep '^+.* as '` has no output attributable to this implementation.
  - [x] Rerun `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun run test:migrate-deploy-workers:typecheck`.

#### Evidence

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 97 pass, 0 fail, 412 expectations.
- `bun run test:migrate-deploy-workers:typecheck` — exit 0 with `deploy-core.ts` in the command.
- Relative fixture-root identity and all five malformed review candidates were exercised independently; every malformed case produced `INVALID_CONFIG` at `validation/preflight` with member-specific context.
- Package wiring is one changed script line; no `1.1.0` literal remains; shared renderer, wrapper kit, redirect verifier, sibling state files, `expectedReviewCommit`, and `probeReviewWidget` are unchanged.

#### Quality Evidence Verdict

- The changed-file inventory is complete. Independent AST measurement corrected the implementation report from 45 to 46 changed-hunk-intersecting functions, corrected physical body-line counts to 73 for `runReviewDeploy` and 121 for `createGithubRestClient` while retaining 55 for `createRepo`, corrected `assertReviewConfig` cyclomatic complexity from 7 to 6, and corrected the focused test count from 96 to 97.
- All reported threshold exceedances remain reproduced and advisory: `writeFailure` has 6 parameters, `halt` has 4, and the three function bodies above exceed 50 lines. The below-threshold maxima are cyclomatic 9 and nesting depth 2.
- Cognitive complexity and Maintainability Index remain honestly not measured because no compatible analyzer or Halstead inputs are present. Duplicate density is not mechanically measured because no clone analyzer is installed; manual diff inspection found no qualifying clone family. No timing budget exists, and the new production path adds no loop or repeated I/O.
- Main execution stages contain no task-list checkboxes. Regression checklist state after QA recheck is 10 of 10 verified; no blocking item remains.

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (Claude Code session model)
- Addendum authored by: A
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Every ordered step, target surface, regression item, and acceptance criterion is satisfied in `worktree-render-behavior-unverified`; the focused suite (97 pass / 412 expectations) and the expanded strict type-check both exit zero. No required fix.

#### Fix Checklist

- [x] No blocking findings. Contract coverage verified independently against the worktree diff (`af893018..2a56d887`).
  - [x] Producer assertion placement verified at `deploy-core.ts:1009-1012`: render, then assert, then the project-YAML and `wrangler.jsonc` writes; all commit/push/remote-verify/build/probe calls remain below.
  - [x] No-mutation proof verified: the injected-assertion test snapshots both deployment inputs, asserts byte equality, asserts `events` is empty against a dependency set that records `commit`, `push`, `verify-remote`, `trigger-build`, and `probe`, and validates the failure artifact under `logsDir` against the closed schema.
  - [x] Static-mode absence verified in prep, review-off proof, and config-declared go-live fixtures; `assertStaticReviewOffConfig` rejects `main`, `assets.binding`, and `assets.run_worker_first` with `REVIEW_MODE_ACTIVE`.
  - [x] Evidence versioning verified: `grep -rn '1\.1\.0' .claude/skills/dev-cf-workers-deploy` returns nothing, `additionalProperties: false` is retained at schema root (`deploy-error.schema.json:199`), and the closed-schema rejection test is present.
  - [x] Suppression scan verified: the full diff adds no ` as ` cast, non-null assertion, `@ts-ignore`, `@ts-expect-error`, or relaxed compiler flag.
  - [x] Preservation verified: empty diff for `_shared/libraries/cf-workers-deploy/index.ts`, `kit/lens-review-worker.mjs`, and `test-verify/scripts/verify-redirect-continuity.ts`; the only diff line naming `probeReviewWidget` or `expectedReviewCommit` is the test import list.
  - [x] Stage 0 verified: both sibling planning briefs carry the three D10 terms plus the no-shared-code statement, and both sibling `state.yaml` files are unmodified.
  - [x] Fidelity gate verified: `implementation/a.md` records attempt-1 verdict `faithful` from the non-synthesizing slot for the synthesized revision.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIGNATURE-01 — medium — Signature width — pre-existing `writeFailure` declares 6 parameters (`deploy-core.ts:147-152`) and `halt` declares 4 (`halt-codes.ts:72-83`) versus the 3-parameter advisory threshold (manual declaration count; ESLint `max-params`/Clean Code); this diff changes neither call shape, so the smallest remedy is a separately planned input-object call-contract migration.
- AQ-FUNCTION-01 — low — Function size — `runReviewDeploy` body spans `deploy-core.ts:988-1063`, about 73 physical lines versus the 50-line threshold, while this diff adds only the three-line render/assert boundary (delimiter-span count; ESLint `max-lines-per-function`/Clean Code); the smallest remedy is extraction of a cohesive post-assert deployment stage, outside this bounded repair.
- AQ-FUNCTION-02 — low — Function size — `createRepo` spans `github-rest.ts:132-186`, 55 physical lines, inside `createGithubRestClient` at `github-rest.ts:64-188`, both above 50 (delimiter-span count; ESLint/Clean Code); the diff adds one required discriminant check and no new control structure, so the smallest remedy is a separately scoped connector-method extraction.
- AQ-ELEGANCE-01 — low — Elegance and idiom — `resolveAccount` introduces an immediately-invoked arrow expression (`env-resolver.ts:13-18`) to scope the narrowed `build_token_uuid_env`; `grep -rn '= (() => {' --include=*.ts .claude` finds no other occurrence, while named module-level arrow helpers are the established narrowing idiom in this diff (`isPrepHandoff` and siblings). Behavior, complexity, and the plan requirement are unaffected, so this stays advisory rather than a conventions-drift blocking finding; the smallest remedy is a named `resolveBuildTokenUuid(envName: string): string` helper beside `resolveAccount`.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared for the focused suite or the deploy type-check; the observed focused run was 1240 ms and qualitative hot-loop inspection found no new loop or repeated I/O, with the assertion adding three constant-time comparisons before the writes (manual scan; host timing-gate precedent); the smallest remedy is a declared fixture wall-time budget.
- AQ-COMPLEXITY-01 — low — Complexity and nesting — no changed function exceeds either threshold; `assertReviewConfig` reproduces at cyclomatic 6 (base 1, three `if`, two control-flow conditional expressions in the `run_worker_first` diagnostic; `??` excluded) with maximum nesting depth 2 versus thresholds 10 and 4 (manual decision-point count; McCabe/NIST); no remedy is indicated.
- AQ-DEADCODE-01 — low — Dead code — reference search confirms all three new exports (`assertReviewConfig`, `assertStaticReviewOffConfig`, `WranglerReviewConfigCandidate`) have production or focused-test consumers, and the diff adds no file, dependency, or representable dead state (manual reference search; Knip/ts-prune convention); no remedy is indicated.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured; `package.json` declares no ESLint toolchain and no `eslint-plugin-sonarjs`, and cyclomatic complexity was not substituted (SonarSource); the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured; Halstead Volume was not computed and line count was not used as a proxy (Visual Studio rebased MI); the smallest optional analyzer is a TypeScript Halstead/MI reporter over the six changed TypeScript files.
- AQ-DRY-01 — low — DRY and churn — duplicate-line density not mechanically measured because no clone analyzer is installed; manual changed-line inspection found no clone family meeting both 100 tokens and 10 lines, no re-inlined single-source constant, no information-free comment, and no single-call-site abstraction without a consumer (SonarQube/GitClear); the smallest optional analyzer is `jscpd` over the changed TypeScript files.
- AQ-ARTIFACT-01 — low — JSON Schema and Agent Markdown — `deploy-error.schema.json` remains closed at every level and its halt enum is unchanged; `review-deploy.md` remains 29 lines with one H1, unchanged frontmatter identifiers, and one added sentence; the sibling vocabulary additions are naming-only (manual schema and heading inspection); no remedy is indicated.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: OpenAI API coding agent (model identifier not exposed)
- Addendum authored by: B
- Issue state: D-merge
- Merge readiness: merge-ready, advanced to D-merge
- Summary: No blocking findings. The worktree implementation satisfies D1-D10, preserves the named non-goal surfaces, and passes the focused 97-test suite plus the expanded strict type-check.

#### Fix Checklist

- [x] No required fixes identified.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIGNATURE-01 — medium — Signature width — AST/manual declaration count reproduces 6 parameters for changed `writeFailure` and 4 for changed `halt` versus the advisory threshold of 3; both signatures pre-existed and the diff preserves their call contracts, so the smallest optional remedy is a separately scoped input-object migration.
- AQ-FUNCTION-01 — low — Function size — Bun plus `@babel/parser` measured the changed `runReviewDeploy` body at 73 physical lines versus the advisory threshold of 50; the diff adds the three-line render/assert boundary, so the smallest optional remedy is a separately scoped extraction of the post-assert deployment stage.
- AQ-FUNCTION-02 — low — Function size — Bun plus `@babel/parser` measured changed `createGithubRestClient` at 121 physical body lines and its changed `createRepo` method at 55 versus the advisory threshold of 50; the diff adds one required discriminant check, so the smallest optional remedy is a separately scoped connector-method extraction.
- AQ-ELEGANCE-01 — low — Elegance and idiom — changed `resolveAccount` uses the repository's only immediately invoked arrow expression to scope the optional build-token narrowing; behavior and thresholds remain sound, and the smallest optional remedy is a named `resolveBuildTokenUuid` helper in a separate quality pass.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared for the focused suite or deploy type-check; the observed focused run completed in 1309 ms and manual hot-loop inspection found no new loop, repeated I/O, or non-constant-time assertion work, so the smallest optional remedy is a declared fixture wall-time budget.
- AQ-COMPLEXITY-01 — low — Complexity and nesting — manual AST decision-point counting across 46 changed-hunk-intersecting functions measured maximum cyclomatic complexity 9 and maximum lexical control-block depth 2 versus thresholds 10 and 4; `assertReviewConfig` measures cyclomatic 6, so no remedy is indicated.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because no compatible Sonar analyzer is installed and cyclomatic complexity was not substituted; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured because Halstead Volume was not computed and line count was not used as a proxy; the smallest optional analyzer is a TypeScript Halstead/MI reporter over the six changed TypeScript files.
- AQ-DRY-01 — low — DRY and churn — duplicate-line density was not mechanically measured because no clone analyzer is installed; manual changed-line inspection found no clone family meeting 100 tokens and 10 lines, re-inlined single-source constant, information-free comment, or unsupported single-call-site abstraction, and the smallest optional analyzer is `jscpd`.
- AQ-DEADCODE-01 — low — Dead code — reference search found every new export consumed by production code or focused tests, no file or dependency was added, strict type-check and 97 focused tests pass, and no representable dead state was introduced; no remedy is indicated.
- AQ-ARTIFACT-01 — low — JSON Schema and Agent Markdown — the deploy-error schema remains closed, the phase contract preserves machine identifiers and heading hierarchy, and `review-deploy.md` remains 29 lines with one H1; no remedy is indicated.
- AQ-APPLICABILITY-01 — low — Tier-2 applicability — Python, CSS, HTML/accessibility, and web-performance bands are not applicable because the diff contains TypeScript, JSON/JSON Schema, package wiring, and Agent Markdown only; no remedy is indicated.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured lookup index; the `dev-cf-workers-deploy` rows point to the live renderer, runner, phase, kit, and schema surfaces used here.
- `.claude/docs/llm-context.md` - configured vocabulary source for phase, skill, subroutine, verification, and issue-lifecycle terms.
- `.claude/docs/framework-overview.md` - configured high-level source for phase-to-skill execution and checkpoint vocabulary.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` - live review renderer, dependency seam, write order, review-off guard, build failures, and common failure writer.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` - variable-level never-returning `halt` contract and runtime halt semantics.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/env-resolver.ts` - checked optional build-token environment-name resolution.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts` - discriminated GitHub result shape and checked authenticated-user reads.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` - current `DeployError` `1.2.0` type with optional `build_uuid`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` - current 97-test fixture suite, repaired review shape, ordering seams, and closed-schema fixtures.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` - current closed `1.2.0` error evidence schema with optional `build_uuid`.
- `.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt` - pinned Wrangler `4.54.0` toolchain.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` - live blocking review-deploy contract.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` - shared static renderer that must remain unchanged.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` - static-mode consumer that rejects worker-first `true`.
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` - generic redirect-continuity input contract.
- `package.json` - live type-check wiring and focused command source.
- `C:/Users/ijura/AppData/Roaming/npm/node_modules/wrangler/config-schema.json` - installed pinned-version consumer schema for `Assets.run_worker_first`.
- `C:/Users/ijura/AppData/Roaming/npm/node_modules/wrangler/wrangler-dist/cli.d.ts` - installed pinned-version declaration corroborating `boolean | string[]`.

## Doc/Code Tensions

- **T1 (resolved in implementation).** The review phase requires exactly-once runtime/widget probes, and `wranglerReviewConfigFromProject` now emits literal `assets.run_worker_first: true`; the pre-write producer assertion binds that routing behavior before either deployment-input write.
- **T2 (diverged, execution precision).** Planning W1/W4/W8 and `Done Means` use `bun test .claude/...`; Bun 1.3.4 treats that form as a filter and runs zero tests. The executable command in this brief uses `bun test ./.claude/...`; independent QA ran 97 tests and 412 expectations.
- **T3 (resolved prerequisite).** Planning D8 describes one `package.json` path addition, while the pre-implementation expanded strict command reported 24 errors across four files. The bounded Stage 1 narrowing repairs now make the expanded command pass without relaxed flags; all production edits remain inside `dev-cf-workers-deploy`.
- **T4 (confirmed, normalized units).** Planning D2 says rendered `main` equals the kit-verified wrapper path, while live code represents those values as relative-forward-slash and absolute-native paths. E2 preserves the decision by comparing their resolved filesystem identities.
- **T5 (confirmed, failure evidence is separate).** `runReviewDeploy` writes failure evidence from its catch path, and the fixtures place logs outside both the project root and project-config path. The no-mutation acceptance criterion therefore must not prohibit the D6 failure artifact.
- **T6 (resolved, sibling timing).** Planning `## Dependencies` says both vocabulary siblings are at `P-draft`; independent QA reads place `csp-contract-drift` at `I-ready` and `export-schema-unvalidated` at `I-synth`. Both planning briefs now carry the D10 vocabulary as naming-only coupling, and their state files have no implementation diff.
- **T7 (confirmed, pinned consumer semantics).** The repository pin and installed Wrangler package both report `4.54.0`; its schema and declaration accept `run_worker_first` as `boolean | string[]`, with literal `true` routing every request to the User Worker. The review renderer selects literal `true`; static-mode guards reject its leakage.
- **T8 (confirmed, index spot-check).** The configured index rows for `dev-cf-workers-deploy`, `run-review-deploy.ts`, and `review-deploy.md` still match the live ownership and phase flow consulted here. No relevant index drift was observed.
- **T9 (diverged, wrapper path absoluteness).** E2 and the inherited anchor wording call the kit-verified `wrapperPath` absolute, but live `reviewWrapperPath` uses `path.join` and therefore preserves a relative fixture `project_root`. The implemented identity check resolves both the rendered `main` against `projectRoot` and the supplied wrapper path before comparison; production behavior and the cross-source contract are unchanged.

## Addendum Log

- 2026-08-07 - Scaffolded during portable seed import.
- 2026-08-07 - Implementation round-2 classification under `orchestrator.rebuttal_rounds: auto`: not required. Both round-1 responses agree on D1-D10, the type-debt prerequisite, path normalization, review-off runtime guarding, error-evidence versioning, corrected Bun command, and the need for a test seam. The only remaining choice was renderer dependency versus assertion dependency; it changes internal test composition rather than observable behavior or policy, so synthesis selected the narrower assertion dependency without freezing a second-round fork.
- 2026-08-07 - Slot B implementation synthesis. Adopted slot A's measured type-debt prerequisite and command correction; adopted the shared exact-value candidate type, resolved path comparison, pure review-off guard, five-literal `1.2.0` evidence bump, and D10-first ordering; selected slot B's rebuttal assertion dependency over the broader renderer dependency. Added applicable TypeScript, JSON Schema, and Agent Markdown advisory constraints and recorded current sibling-phase drift.
- 2026-08-07 - Implementation execution self-check. Captured the renderer red proof, completed D1-D10 code and vocabulary changes, recorded the wrapper-path absoluteness divergence, measured 45 changed-hunk-intersecting functions, and prepared the focused suite and strict type-check for independent QA.
- 2026-08-07 - Independent QA review. Verified 9 of 10 regression items, corrected advisory measurement evidence, refreshed implemented grounding/tension descriptions, and held `C-ready` on six newly added test casts that violate the no-cast contract.
- 2026-08-07 - QA recheck. Confirmed the no-cast repair, strict type-check, and 97-test focused suite; all regression and QA fix items are resolved for `C-ready`.
- 2026-08-07 - Slot A contract review (checker LLM `claude-opus-5[1m]`). Independently verified all 23 ordered steps, the assertion placement and no-mutation proof, static-mode absence, evidence versioning and schema closure, suppression-free diff, preservation surfaces, Stage 0 vocabulary, and the fidelity gate; focused suite 97 pass / 412 expectations and expanded strict type-check exit zero. No required fix; verdict merge-ready, awaiting peer verdict.
- 2026-08-07 - Slot A advisory pass (checker LLM `claude-opus-5[1m]`). 10 advisory items: 1 medium, 9 low; measurement gaps are cognitive complexity, Maintainability Index, and duplicate-line density (no compatible analyzer installed) plus no declared timing budget.
- 2026-08-07 - Slot B check-issue review by OpenAI API coding agent (model identifier not exposed): merge-ready with no required fixes; 12 advisory entries recorded, with cognitive complexity, Maintainability Index, duplicate density, and timing-budget measurement gaps disclosed.
