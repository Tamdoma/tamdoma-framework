# Lint evidence

## Measurement

Targeted ESLint used the generated `issues/run/quality/tsconfig.json`, the checked-in `issues/.scripts/quality/eslint.config.mjs`, JSON output, and the 21 paths in the leaf command. The original snapshot was the worktree at `9936954f` after the completed chunk-01 commit. The final snapshot is commit `41ae8bae591a29fcb334d587bbaf230142ab553a`. Raw JSON is retained under gitignored `.evidence/framework-lint-environments/`.

| File                                                                                                                                    | Original errors | Final errors | Status   |
| --------------------------------------------------------------------------------------------------------------------------------------- | --------------: | -----------: | -------- |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-class/observer.js`                                            |               3 |            0 | PASS     |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-delay/observer.js`                                            |               5 |            0 | PASS     |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-reduced-query/observer.js`                                    |               3 |            0 | PASS     |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/masked-selector/observer.js`                                         |               3 |            0 | PASS     |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/modified-delay/observer.js`                                          |               3 |            0 | PASS     |
| `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/drift/modified-reduced-query/observer.js`                                  |               3 |            0 | PASS     |
| `.claude/skills/dev-anonymize-dom/test/_fixtures/real-astro-dist/_astro/app.abc123.js`                                                  |               1 |            0 | PASS     |
| `.claude/skills/dev-build-astro/kit/pattern-asset-base.js`                                                                              |               3 |            0 | PASS     |
| `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`                                                                         |               3 |            0 | PASS     |
| `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/fail/src/scripts/motion-observer.js`                                   |               1 |            0 | PASS     |
| `.claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/pass/src/scripts/motion-observer.js`                                   |               2 |            0 | PASS     |
| `.claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/misplaced-call/astro.config.mjs`                                        |               1 |            0 | PASS     |
| `.claude/skills/dev-build-astro/test/sitemap-finalizer-fixtures/missing-import/astro.config.mjs`                                        |               1 |            0 | PASS     |
| `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs`                                                                       |               1 |            0 | PASS     |
| `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js`                                                                        |               3 |            0 | PASS     |
| `.claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/fail/src/scripts/motion-observer.js`                            |               1 |            0 | PASS     |
| `.claude/skills/dev-create-pitch/scripts/fixtures/pitch-motion-coverage/pass/src/scripts/motion-observer.js`                            |               2 |            0 | PASS     |
| `.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts`                                         |               0 |            0 | PASS     |
| `.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts` |               0 |            0 | PASS     |
| `.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/scripts/red-team.ts`                                              |               0 |            0 | PASS     |
| `.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/workspaces/site/scripts/red-team.ts`                              |               0 |            0 | PASS     |
| **Total**                                                                                                                               |          **39** |        **0** | **PASS** |

Original targeted counts were 30 `no-undef`, 8 `@typescript-eslint/no-unused-vars`, and 1 `@typescript-eslint/no-unused-expressions`. The final JSON contains 21 reports, zero errors, zero warnings, and zero fatal parser errors. Commands were:

- Original and final targeted measurement: `ISSUES_QUALITY_TSCONFIG="$PWD/issues/run/quality/tsconfig.json" issues/.scripts/node_modules/.bin/eslint --config issues/.scripts/quality/eslint.config.mjs --format json <the 21 table paths>`.
- Membership and scanner regression: `bun -e 'import { runEffectiveConfigSelfTest } from "./issues/.scripts/quality/quality-effective-config.ts"; runEffectiveConfigSelfTest()'`, `bun -e 'import { runDiffScopeSelfTest } from "./issues/.scripts/quality/diff-scope.ts"; runDiffScopeSelfTest()'`, and `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/default-browser-policy.test.ts`.
- Motion regression: `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts`, `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js --self-test`, and `node .claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js --self-test`.
- Remaining fixture regression: `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test`, `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-sitemap-finalizer`, `bun test ./.claude/skills/dev-anonymize-dom/test/js-rewriting-boundary.test.ts`, and `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- Machinery gate and lint: `bun -e 'import { runDiffGateSelfTest } from "./issues/.scripts/quality/diff-gate.ts"; await runDiffGateSelfTest()'` and `bun run --cwd issues/.scripts lint`.

## Fixture outcomes

- The six drift directories each retained the expected `MOTION_CONTRACT_DRIFT` result. The vocabulary run passed 60 corpus cases and 9 drift cases. The two canonical motion kits remained equivalent and passed their analyzer checks.
- Astro and pitch pass fixtures still pass. Their negative fixtures still emit one `MOTION_HIDE_WITHOUT_DRIVER` finding and the runners still report the expected negative result.
- The browser policy harness still reports 7 passed and 0 failed. Its positive cases remain violations, negative cases remain clean, and malformed MCP input remains a path-specific failure. The four parser fixtures have no targeted ESLint errors before or after the leaf.
- The mockup-prefix self-test passes. Its representative Astro calibration is unavailable because Astro is not installed in this repository.
- The sitemap architecture self-test still rejects both `misplaced-call` and `missing-import` while retaining their original invalid call/import shapes.
- The anonymizer boundary suite passes 4 tests with 27 expectations. The app fixture's executable statement is unchanged in behavior and now reads `document.body.classList.add('bg-red');`: the required `--single-quote` formatter normalized its string quoting when the file was touched.
- The mocked Worker deployment suite passes 136 tests with 732 expectations. No deployment or live credential was used.

## Corrections and exemptions

- Added exact local `/* global ... */` annotations only in browser-executed files: `document`, `window`, `IntersectionObserver`, and `HTMLRewriter` appear only where referenced and supplied by the runtime.
- Added eight statement-level `@typescript-eslint/no-unused-vars` directives to retain the six drift fixtures' masked constants. Added one statement-level `@typescript-eslint/no-unused-expressions` directive to retain the bare `document.body.dataset.delay` premise.
- Added one line-specific `no-undef` directive to each sitemap negative fixture. The directives cover only the intentionally unbound `dir` call and `finalizeSitemapOutput` call. The missing import and misplaced call remain unchanged.
- The owned `diff-gate.ts` machinery reused one fixture path set for both route checks and compressed one self-test assertion. This removed its incidental `max-lines` finding without changing gate behavior. Direct ESLint reports zero findings for the file.
- Prettier was applied with the required diff-scoped formatter before committing. No dependency, config threshold, scanner allowlist, or generated run file was changed.

## Residual debt

The final repository lint command exited 0 with zero complexity-red findings and 788 informational complexity-family findings. The current carrier is `issues/run/quality/complexity-info.txt`, with rule counts: `complexity` 273, `max-depth` 211, `max-params` 101, `max-lines-per-function` 75, and `sonarjs/cognitive-complexity` 128. These are informational under the existing untouched-complexity policy.

The historical carrier `/home/ivan/Work/infra/akrogon/issues/lessons/2026-09-07-framework-quality-coverage.json` records the planning baseline separately: 847 raw complexity-family findings, 30 `no-undef`, 4 parser failures, 345 typecheck errors, 21 architecture violations, and 48 duplicate clones covering 950 lines. Those inherited repository-wide typecheck, architecture, and duplication results were not repaired or represented as passing here. The leaf does not claim a repository-wide quality pass.
