# Whole-leaf contract: framework-lint-environments

This contract retains every source clause set below. Source labels identify provenance, not schedulable chunks or required milestones. Whole-leaf implementation and one QA report replace prior per-chunk handoffs and certificates. Functional requirements, owned paths, checks and substantive prerequisites remain binding. Archived planning and completion records are historical evidence, not additional scheduling gates.

## Goal

### chunk-01

Fix membership for each of the four nested fixture files while retaining typed analysis and their scanner behavior. Establish the configuration prerequisite before source repairs.

Plan directly from brief.md and design.md. No consult or approval hold. Implement only this chunk's bounded group, inspect each changed artifact and its consumer before advancing, and preserve earlier completions and QA evidence. Required independent machinery review remains in force.

All commands run from the worktree root unless stated otherwise. Verification input declarations are intentionally omitted because these commands have transitive repository, dependency, and process inputs. Machinery must treat their inputs as unknown and rerun them at each completed repair snapshot. No live or paid checks belong in Verification.

Read first: `issues/.scripts/quality/diff-scope.ts`, `quality-effective-config.ts`, `quality-discovery.ts`, `diff-gate.ts`, `eslint.config.mjs`, and `tsconfig.json` under the same quality directory, `issues/.scripts/quality.ts`, `issues/config.yaml`, `.claude/hooks/tests/default-browser-policy.test.ts`, `.claude/hooks/infrastructure/default-browser-policy.ts`, and each fixture below.

Symbols to change: `effectiveTsconfigContent` and its full-project callers `writeEffectiveConfigs` and `cruiseDependents` as needed, plus `runEffectiveConfigSelfTest` and `runDiffScopeSelfTest`. Trace `runLint` and `runScopedLint` through generated configs. The narrowed files-selection route must retain its existing semantics.

D1 (advisory): Reuse `sourceFiles`/`walkFiles` and the existing explicit `files` selection if TypeScript's wildcard treatment of hidden directories explains the mismatch. A shared selection mechanism should give full lint and diff lint the same membership without a second crawler. Inspect installed TypeScript's config parser and test actual parsed membership, not just serialized glob strings. Keep filesystem discovery at the existing effectful boundary.

### chunk-02

Clear the 23 no-undef findings across the twelve motion files below. Address the eight unused-variable findings and one unused-expression finding in the same bounded fixture group without changing what the motion analyzer detects.

Plan directly from brief.md and design.md. No consult or approval hold. Implement only this chunk's bounded group, inspect each changed artifact and its consumer before advancing, and preserve earlier completions and QA evidence. Required independent machinery review remains in force.

All commands run from the worktree root unless stated otherwise. Verification input declarations are intentionally omitted because these commands have transitive repository, dependency, and process inputs. Machinery must treat their inputs as unknown and rerun them at each completed repair snapshot. No live or paid checks belong in Verification.

Read first: every owned source, `.claude/skills/_shared/libraries/motion-vocabulary/index.js`, its `scripts/verify-fixtures.ts` and each drift directory's `expected-error.json`, `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js`, `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js`, and the lint config from chunk 01.

Symbols to change: file-level lint global declarations for the actual `document`, `window`, and `IntersectionObserver` references. Inspect `motionSelector`, `visibleClass`, `delayAttribute`, `reducedMotionQuery`, the intentionally bare `document.body.dataset.delay` expression, and their uses in `extractObserverContract`. Trace both kit consumers and both coverage fixture runners before editing.

D2 (advisory): Keep exact read-only browser global lists local to each browser-executed file. This resolves environment mismatches without granting browser globals to Node scripts.

### chunk-03

Clear the seven remaining no-undef findings in five files: browser asset code, the DOM anonymizer fixture, the Worker wrapper and two intentionally broken sitemap fixtures. Finish the leaf with measured, honest residual-debt evidence.

Plan directly from brief.md and design.md. No consult or approval hold. Implement only this chunk's bounded group, inspect each changed artifact and its consumer before advancing, and preserve earlier completions and QA evidence. Required independent machinery review remains in force.

All commands run from the worktree root unless stated otherwise. Verification input declarations are intentionally omitted because these commands have transitive repository, dependency, and process inputs. Machinery must treat their inputs as unknown and rerun them at each completed repair snapshot. No live or paid checks belong in Verification.

Read first: every owned source, `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js` (`verifyHelperTemplate`), `.claude/skills/dev-anonymize-dom/test/js-rewriting-boundary.test.ts`, its `_fixtures/build-dist-fixture.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (`runSitemapFinalizerSelfTest`), and the sitemap-finalizer fixture expectations.

Symbols to change: file-level environment annotations for `document` and `HTMLRewriter`, and exact fixture-line lint treatment for unbound `dir` and `finalizeSitemapOutput`. Trace the template-copy and class-rewriting consumers as well as the Worker wrapper's `fetch` path. Do not change the missing import or move the misplaced call into the build hook.

D3 (advisory): Distinguish real environment declarations from deliberately unbound fixture names. A statement-specific no-undef directive explaining the negative premise preserves the sitemap test without falsely declaring those names as runtime globals.

## Owned paths

### chunk-01

- `issues/.scripts/quality/diff-scope.ts`
- `issues/.scripts/quality/quality-effective-config.ts`
- `issues/.scripts/quality/diff-gate.ts`
- `.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/scripts/red-team.ts`
- `.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/workspaces/site/scripts/red-team.ts`
- `.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts`
- `.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`
- `.akrogon/framework-lint-environments/implementation.md`
- `.akrogon/framework-lint-environments/qa/implementation.md`

### chunk-02

- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-class/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-delay/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-reduced-query/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-selector/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/modified-delay/observer.js`
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/modified-reduced-query/observer.js`
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/fail/src/scripts/motion-observer.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/pass/src/scripts/motion-observer.js`
- `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js`
- `.claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/fail/src/scripts/motion-observer.js`
- `.claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/pass/src/scripts/motion-observer.js`
- `.akrogon/framework-lint-environments/implementation.md`
- `.akrogon/framework-lint-environments/qa/implementation.md`

### chunk-03

- `.claude/skills/dev-anonymize-dom/test/_fixtures/real-astro-dist/_astro/app.abc123.js`
- `.claude/skills/dev-build-astro/kit/pattern-asset-base.js`
- `.claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/misplaced-call/astro.config.mjs`
- `.claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/missing-import/astro.config.mjs`
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`
- `.akrogon/framework-lint-environments/lint-evidence.md`
- `.akrogon/framework-lint-environments/implementation.md`
- `.akrogon/framework-lint-environments/qa/implementation.md`

## Must not change

### chunk-01

Keep all nine produced-code scopes plus machinery, thresholds, exclusion policy, lane attribution, untouched-complexity policy, knip behavior, import resolution and compiler strictness. Do not disable typed lint, ignore the fixtures, install Playwright/Puppeteer merely to satisfy intentionally forbidden fixture imports, or turn negative fixtures into valid examples. Keep source discovery's dependency/worktree exclusions. Do not change `issues/config.yaml` or generated run configs as the fix.

### chunk-02

Preserve observer runtime statements, reduced-motion behavior, classes, selectors, delay handling and kit equivalence. Preserve masked constants, misleading expressions and modified contracts that make the drift fixtures negative. Do not remove a supposedly unused fixture constant before checking the extractor. Do not broaden allowed globals, disable no-undef globally, change expected errors, or repair unrelated analyzer complexity.

### chunk-03

Preserve generated browser behavior, class rewriting, Worker deployment/authentication/CSP behavior, sitemap rejection behavior, all scopes and thresholds. No deployments, live services or external credentials are needed. Do not treat passing lane lint as proof that repository-wide lint, types, architecture or duplication are green. Do not expand into the hundreds of untouched informational findings.

## Verification

### chunk-01

- `bun -e 'import { runEffectiveConfigSelfTest } from "./issues/.scripts/quality/quality-effective-config.ts"; runEffectiveConfigSelfTest()'`
- `bun -e 'import { runDiffScopeSelfTest } from "./issues/.scripts/quality/diff-scope.ts"; runDiffScopeSelfTest()'`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/default-browser-policy.test.ts`

### chunk-02

- `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts`
- `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js --self-test`
- `node .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js --self-test`

### chunk-03

- `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test`
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-sitemap-finalizer`
- `bun test ./.claude/skills/dev-anonymize-dom/test/js-rewriting-boundary.test.ts`

## Acceptance criteria

### chunk-01

A1. Test actual TypeScript project membership separately for each owned fixture: positive scripts/red-team, positive workspaces/site/scripts/red-team, negative browser-core/internal, negative kit/pattern-playwright.config.template. Check both full and diff full-project config routes. Include ordinary TS, nested hidden TS, TSX when selected by existing discovery, excluded dependency/worktree paths, and the existing narrow selection in configuration regression coverage. The test must fail on the original membership defect.

A2. Capture targeted ESLint JSON using the regenerated effective config and existing rules. All four files appear exactly once with zero fatal parser-project errors. Inspect newly exposed ordinary findings for each file. Preserve forbidden imports and require expressions and their scanner expectations. Resolve incidental mechanical findings locally. If a rule flags deliberately invalid fixture syntax, use only a justified statement-specific directive for that rule, never a file-wide disable or pretend runtime dependency.

A3. The scanner-positive cases remain violations, scanner-negative cases remain clean, and malformed MCP input remains a path-specific failure. Updated quality code passes existing touched-code mechanical rules and its focused tests. No green full-gate claim follows from a passing lane-scoped lint result.

### chunk-02

A4. Each owned path has zero no-undef findings under existing ESLint configuration. Declare only names actually supplied by the browser and referenced in that file. Both kit templates remain equivalent in executable behavior.

A5. Verify separately the six drift artifacts: masked-class, masked-delay, masked-reduced-query, masked-selector, modified-delay, modified-reduced-query. Every original expected CONTRACT_DRIFT outcome remains. The eight unused variables and bare expression intentionally test misleading source shapes. Prefer preserving the exact fixture program with a documented statement-specific rule directive where a semantics-preserving repair would erase the test premise. No file-wide or shared rule suppression.

A6. Verify each Astro and pitch pass/fail fixture individually through the existing runners, and each canonical kit through the vocabulary runner. Inspect each diff before advancing to the next artifact. Existing parser-error location and malformed-input coverage stays intact. Touched production code meets existing mechanical rules, and any intentional fixture exemption is named with its path, rule and preserved negative premise.

The implementer fills Completion only after implementation, with `### Premises to examine, weakest first`, `### Preserved invariants`, `### Alternatives rejected`, `### Decisions made` (reasons shared with the checkpoint), `### Done`, `### Next`, `### Surprises and gotchas`, `### Verification state` (one Status/Proof row per work item), and a harness-sourced `spend:` line. Keep the decisions record within 8192 bytes. Commit the machinery QA certificate with the completed chunk. Do not fabricate approval or spend.

### chunk-03

A7. Verify individually: pattern-asset-base.js has its three document findings cleared; app.abc123.js has its document finding cleared without changing its executable fixture content; lens-review-worker.mjs declares only its actual platform-provided HTMLRewriter reference. Existing template and rewriting consumers still pass.

A8. Verify misplaced-call and missing-import separately. Each retains the original invalid call/import shape and original rejection by the architecture checker. Use justified line-specific fixture exemptions instead of pretending dir or finalizeSitemapOutput is a provided global. Neither fixture is removed from analysis.

A9. Commit lint-evidence.md with a per-file table covering all four parser fixtures and all seventeen JavaScript files. Include original counts, final counts, commands, revision and statuses, mechanical corrections/exemptions with reasons, and evidence for each fixture's original outcome. Produce targeted ESLint JSON with all existing rules for the owned sources using the generated config. Confirm zero fatal membership errors and zero no-undef findings across the targeted set, and no unresolved incidental mechanical failures in touched code. Store bulky raw logs under gitignored .evidence and summarize sufficient results in the committed carrier.

A10. Remeasure lint once after the changed evidence, retaining all nine scopes plus machinery. Record residual informational complexity and other findings by rule and relevant carrier. The planning probe returned lane lint exit 0 and 788 informational complexity findings, which is NOT a full repository quality pass. The historical carrier `/home/ivan/Work/infra/akrogon/issues/lessons/2026-09-07-framework-quality-coverage.json` reports 847 raw mechanical complexity-family findings, 30 no-undef, four parser failures, 345 typecheck errors, architecture violations and 48 duplicate clones / 950 lines. Preserve the distinction between historical counts and current measurements. Name inherited unrelated red checks and that carrier rather than claim they passed. Do not require their repair in this leaf. Full-gate reruns are owed only if existing machinery requires them, and never repeated without changed evidence.

Mandatory leaf checks:

- `bun -e 'import { runDiffGateSelfTest } from "./issues/.scripts/quality/diff-gate.ts"; await runDiffGateSelfTest()'`

The implementer fills Completion only after implementation, with `### Premises to examine, weakest first`, `### Preserved invariants`, `### Alternatives rejected`, `### Decisions made` (reasons shared with the checkpoint), `### Done`, `### Next`, `### Surprises and gotchas`, `### Verification state` (one Status/Proof row per work item), and a harness-sourced `spend:` line. Keep the decisions record within 8192 bytes. Commit the machinery QA certificate with the completed chunk. Do not fabricate approval or spend.

spend: 748740 tokens; harness field `event_msg.payload.info.total_token_usage.total_tokens`; snapshot `2026-09-06T23:56:24.766Z` from session `01a07922-87cf-7920-bc1d-73cf1dfd21dc`. This is recorded token usage at planning finalization, not a dollar estimate.

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `bun run --cwd issues/.scripts lint`
- `ISSUES_QUALITY_TSCONFIG="$PWD/issues/run/quality/tsconfig.json" issues/.scripts/node_modules/.bin/eslint --config issues/.scripts/quality/eslint.config.mjs --format json .claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-class/observer.js .claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-delay/observer.js .claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-reduced-query/observer.js .claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-selector/observer.js .claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/modified-delay/observer.js .claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/modified-reduced-query/observer.js .claude/skills/dev-anonymize-dom/test/_fixtures/real-astro-dist/_astro/app.abc123.js .claude/skills/dev-build-astro/kit/pattern-asset-base.js .claude/skills/dev-build-astro/kit/pattern-motion-observer.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/fail/src/scripts/motion-observer.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/pass/src/scripts/motion-observer.js .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/misplaced-call/astro.config.mjs .claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/missing-import/astro.config.mjs .claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs .claude/skills/dev-create-pitch/kit/pattern-motion-observer.js .claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/fail/src/scripts/motion-observer.js .claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/pass/src/scripts/motion-observer.js .claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts .claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts .claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/scripts/red-team.ts .claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/workspaces/site/scripts/red-team.ts`

The deployment test is the existing local mocked suite, not a real deploy. These checks are leaf-level, not intermediate dependency checks. Independent review assesses all A1–A10, including raw targeted findings that a lane exit status can hide.

The implementer fills Completion only after implementation, with `### Premises to examine, weakest first`, `### Preserved invariants`, `### Alternatives rejected`, `### Decisions made` (reasons shared with the checkpoint), `### Done`, `### Next`, `### Surprises and gotchas`, `### Verification state` (one Status/Proof row per work item), and a harness-sourced `spend:` line. Keep the decisions record within 8192 bytes. Commit the machinery QA certificate with the completed chunk. Do not fabricate approval or spend.

## Resume from existing work

Prior implementation: commit 30d795b140f5748a84636197995ddda81eca4e40 completed the former chunk-01 nested lint-fixture membership repair. Its independent historical report remains at .akrogon/framework-lint-environments/qa/chunk-01.md. Read that report, the commit and history/chunks/chunk-01.md before editing. Former clause sets 02 and 03 remain owed. The whole-leaf Completion is intentionally empty; prior chunk-01 evidence does not certify the whole leaf.

## Completion

### Premises to examine, weakest first

- A line-specific lint directive can preserve an intentionally invalid fixture without changing its analyzer input. Confirmed by the six drift checks and both sitemap negative cases.
- Browser globals are execution-provided only in the files that use them. Confirmed by targeted ESLint and the browser, asset, motion, anonymizer, and Worker tests.
- The completed chunk-01 membership repair remains valid after the chunk-02 and chunk-03 source changes. Confirmed by the effective-config, diff-scope, and browser-policy self-tests.

### Preserved invariants

- All nine quality scopes, existing thresholds, typed analysis, exclusions, import resolution, scanner behavior, and narrow diff selection remain unchanged.
- Motion selectors, classes, delay handling, reduced-motion behavior, canonical kit equivalence, and all six drift contracts remain unchanged.
- Browser asset rewriting, generated fixture content, Worker authentication/CSP behavior, sitemap rejection behavior, and mocked deployment behavior remain unchanged.
- No dependency, live service, credential, deployment, threshold, or global lint configuration was added or changed.

### Alternatives rejected

- A shared browser environment was rejected because it would grant globals to Node scripts and hide environment mismatches.
- Removing masked constants, rewriting the bare expression, repairing the missing import, or moving the misplaced call was rejected because each would erase a negative fixture premise.
- Installing Playwright or Puppeteer was rejected because the missing imports are scanner fixtures, not runtime dependencies.
- A file-wide or shared lint suppression was rejected. The remaining exemptions are statement-specific and name the preserved premise.
- A repository-wide green claim was rejected because current lint still reports 788 informational findings and the historical carrier records unrelated typecheck, architecture, and duplication debt.

### Decisions made

- D1: Declare only the browser globals actually referenced by each browser-executed file. This clears environment findings without changing Node analysis.
- D2: Keep masked constants, the bare delay expression, and invalid sitemap shapes, using narrow directives where a code repair would change the test.
- D3: Reuse the diff-gate fixture path set and shorten one self-test assertion. This clears the owned machinery `max-lines` finding without changing the gate route.
- D4: Use the planning-finalization harness spend record supplied by the packet. It is recorded token usage, not a dollar estimate.

### Done

- Cleared the 30 targeted `no-undef`, 8 unused-variable, and 1 unused-expression findings. All 21 targeted files report zero errors and zero fatal parser errors.
- Completed the chunk-02 and chunk-03 behavior repairs and retained the chunk-01 membership/scanner evidence.
- Committed source and machinery repairs in `41ae8bae`, then prepared the committed lint evidence, whole-leaf completion, and single leaf QA report.
- Measured residual lint debt honestly in `lint-evidence.md`.

### Next

- Run the reconciler-owned independent check and merge lifecycle actions.

### Surprises and gotchas

- The first full lint after the fixture repairs exposed an existing `diff-gate.ts` `max-lines` failure because chunk-01 had increased that owned file. The self-test fixture setup was shortened and the final lint passed.
- The mockup-prefix self-test passes its fixture checks but reports that representative Astro calibration is unavailable because Astro is not installed.
- The planning carrier's 847 raw complexity-family findings and the current carrier's 788 informational findings are different measurements and are recorded separately.

### Verification state

| Work item                                            | Status  | Proof                                                                              |
| ---------------------------------------------------- | ------- | ---------------------------------------------------------------------------------- |
| A1 membership and narrow selection                   | PASS    | effective-config and diff-scope self-tests passed, plus prior chunk-01 QA evidence |
| A2 targeted parser and lint findings                 | PASS    | final JSON has 21 reports, 0 errors, 0 warnings, and 0 fatal errors                |
| A3 scanner and malformed-input behavior              | PASS    | browser-policy harness: 7 passed, 0 failed                                         |
| A4 browser globals and kit equivalence               | PASS    | targeted ESLint and motion vocabulary runner passed                                |
| A5 six drift artifacts                               | PASS    | motion vocabulary runner passed 60 corpus and 9 drift cases                        |
| A6 Astro and pitch coverage                          | PASS    | both runners passed and retained expected negative findings                        |
| A7 asset, generated fixture, and Worker environments | PASS    | mockup-prefix, anonymizer, and Worker tests passed                                 |
| A8 sitemap negative fixtures                         | PASS    | sitemap finalizer architecture self-test passed                                    |
| A9 committed per-file lint evidence                  | PASS    | `lint-evidence.md`, raw JSON under `.evidence`, and 21-file table                  |
| A10 residual debt measurement                        | PASS    | repository lint exit 0, 788 informational findings recorded, no full-gate claim    |
| Mandatory diff-gate self-test                        | PASS    | `runDiffGateSelfTest` exited 0                                                     |
| Historical repository-wide typecheck/full gate       | NOT_RUN | inherited carrier records 345 typecheck errors; this leaf makes no full-gate claim |

spend: 748740 tokens (harness field `event_msg.payload.info.total_token_usage.total_tokens`, snapshot `2026-09-06T23:56:24.766Z`, session `01a07922-87cf-7920-bc1d-73cf1dfd21dc`; planning-finalization record, not a dollar estimate)
