# Verification: framework-lint-environments

revision: 3aeb64e7ba3fe87bc2213f15617c894e71bfa9bc
step: verification, attempt 1, framework-verifier-0
spend: 2093974 tokens (harness field `message.usage` summed over 29 assistant messages in session transcript `ffd29252-ff23-4ed0-a662-6d781f8e569c.jsonl`: input 808, output 20071, cache_creation_input 130959, cache_read_input 1942136; snapshot 2026-09-07T09:46:42.477Z before this file was written; token usage, not a dollar figure)
result: RED. The fork gate exited 2. All four mandatory leaf checks passed. Every gate failure is inherited baseline debt measured identically at the merge base and outside this leaf's owned paths. No pass is reported while the gate failure lines below stand; the reconciler decides whether inherited red steps block this leaf.

## Fork gate

- gate `bun run quality` (quality.ts gate) | dir `issues/.scripts` | exit 2 | evidence `.evidence/framework-lint-environments/verification/framework-verifier-0/gate/quality.log`
- green steps: lint complexity-red 0 (complexity-info 788, resultFiles 1127), test-self-unit 5/5, test-self-full 7/7, build 74/74 outputs 71, dead-code, secrets-red 0, evidence-digest-red 0.

## Mandatory leaf checks (deduped, run once at 3aeb64e7)

- `bun -e 'import { runDiffGateSelfTest } from "./issues/.scripts/quality/diff-gate.ts"; await runDiffGateSelfTest()'` | dir worktree root | exit 0 | evidence `.evidence/framework-lint-environments/verification/framework-verifier-0/leaf/1-diff-gate-selftest.log` (output: `quality diff gate: self-test ok`)
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | dir worktree root | exit 0 | evidence `.evidence/framework-lint-environments/verification/framework-verifier-0/leaf/2-deploy-core-test.log` (136 pass, 0 fail, 732 expect calls)
- `bun run --cwd issues/.scripts lint` | dir worktree root | exit 0 | evidence `.evidence/framework-lint-environments/verification/framework-verifier-0/leaf/3-lint.log` (complexity-red 0, complexity-info 788)
- `ISSUES_QUALITY_TSCONFIG="$PWD/issues/run/quality/tsconfig.json" issues/.scripts/node_modules/.bin/eslint --config issues/.scripts/quality/eslint.config.mjs --format json <21 leaf paths>` | dir worktree root | exit 0 | evidence `.evidence/framework-lint-environments/verification/framework-verifier-0/leaf/4-targeted-eslint.log` (21 reports, 0 errors, 0 warnings, 0 fatal)

## Red runs

- commit 3aeb64e7 | gate `quality.ts gate` step typecheck | signature: tsc -p issues/run/quality/tsconfig.json status 2, 345 `error TS` lines across 74 files; 0 errors in any of the 24 non-.akrogon files this branch changed (git diff --name-only main...HEAD).
- commit 3aeb64e7 | gate `quality.ts gate` step architecture | signature: dependency-cruiser 21 error-severity violations (child-process-capability-imports-are-adapted 8, no-circular-runtime-dependencies 8, production-does-not-import-tests 5). One violation names a branch-changed file, `quality-effective-config.ts` importing `quality-count-fixtures.ts`; that import exists unchanged at merge base 9cc65bf3 and was introduced by commit 3867c70a, so it is inherited.
- commit 3aeb64e7 | gate `quality.ts gate` step duplication | signature: jscpd 48 clones, 950 duplicated lines; 0 clones name a branch-changed file.

## Attribution

Merge base with main is 9cc65bf3. The historical carrier `/home/ivan/Work/infra/akrogon/issues/lessons/2026-09-07-framework-quality-coverage.json` records framework_revision 9cc65bf3 with 345 typecheck errors, 21 architecture violations, and 48 clones over 950 lines. The gate at 3aeb64e7 reports the same three counts, so this leaf added no red finding to any gate step. The contract (A10, chunk-03 Must not change) names these inherited checks and does not require their repair here.

## Scope check of repair commits

- 41ae8bae changed 17 fixture/kit files plus `issues/.scripts/quality/diff-gate.ts`; 30d795b1 changed 4 parser fixtures, 3 quality machinery files, and two chunk-01 records. Every path is inside the contract's Owned paths.
- Nothing in this dispatch was authored by the verifier; no fixes applied.
