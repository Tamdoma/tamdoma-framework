# Review B: skill-type-fixes

Date: 2026-11-14
Phase: check.review, initial blind review
Base: `10d79e7a7524eb6fbaf7c683a5469a09fb1cd271`
Reviewed head: `5ea2048d4a2170ef7393c92f84f90259ecc8f613`
Verdict: `ready`

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed all 21 changed files against the brief, design, plan and implementation report. No code was changed or committed during review. The peer's review was not read.

## Criteria and proof audit

- C1: `tsconfig.skills.json` matches the design's exact settings and include/exclude lists. The unchanged strict base config remains inherited. `check skills-typecheck: 0 implementation/check-skills-typecheck-1794651633941-2775905.log` proves the full program, not the still-unwired package script. Read back with `akrogon log`; the successful run has no diagnostics. Its exit and completion are also recorded in `issues/timings.jsonl`.
- C2: `check c2-membership: 0 implementation/check-c2-membership-1794651642501-2777595.log` reports `intake=2 kit=0 tests=0`. Read back with `akrogon log`. Both required intake paths remain included, and the exclusion rules match the locked design. Planning's dropped-exclusion cases demonstrate the observations detect tests and kit patterns entering the program.
- C3: `@types/babel__traverse` is present in both package metadata and lockfile. The lockfile unifies `@babel/types` at 7.29.14 without changing parser/traverse dependency ranges. The visitor now infers the real Babel path/node types. `check c3-babel-types: 0 implementation/check-c3-babel-types-1794651645563-2777905.log` reports `c3 ok`; read back with `akrogon log`. The clean whole-program run covers the secret-env script.
- C4: Read the complete added TypeScript diff. It adds none of the banned constructs. `check c4-banned-scan: 0 implementation/check-c4-banned-scan-1794651645710-2777968.log` agrees; read back with `akrogon log`. Existing disallowed constructs in untouched code were not treated as additions.

All final criterion runs follow the six implementation commits and apply to the reviewed head. The planned product invocation and cases were retained. No proof-command correction, test filtering, runner change, changed test, helper or fixture after those runs invalidates their evidence. Worker-scoped scratch runs are supplementary, not substitutes for the final program run.

## Required check

The existing `akrogon verify` receipt is complete and green for this exact head and tree `2ee2d7d6b2ea02f46ea096b0490cd0f32bcb1d9c`: run `76bf5d84-41cc-46ac-bf77-8678ffdf9380`, scope `leaf`, setup exit 0, `cheap` exit 0, completed 2026-11-14T10:21:17.088Z. The receipt is in the registered checkout's `issues/verify-runs.jsonl`.

`check cheap: 0 implementation/check-cheap-1794651677085-2779268.log` was read through `akrogon log`. The required command ran without a skipped or blocked check. No full-suite rerun was needed on the unchanged head. Merge checks remain the merge seat's work.

## Runtime and contract review

- F1: The `never` helper declaration changes preserve their existing throws/exits and restore narrowing at callers. The setup context's additional `undefined` and `string[]` members describe the existing `runSmokeHandoff` call at `setup-core.ts:562-566`; its JSON output and refusal remain unchanged.
- F2: The ledger casts use the existing `UpdateCycle` array contract. `readSatelliteConfig` validates the schema that requires `dilutor_count_range`, supporting the config intersection. The batch handoff cast moved to the existing JSON boundary, while its identity and receipt checks remain. The registry predicate rejects the same non-object/null/array values, and its final cast remains on the validated module value.
- F3: The parser `HTMLElement` import binds the actual node-html-parser object. The routes input omits a field this route never reads. Section fields and browser context variants are type changes. Both prior-record commands retain the spread metadata's status. `calibrationCheck` produces pass/fail objects without `reason`, while every not-run constructor supplies it, so the reordered scorer branches preserve all three outcomes.
- F4: The invalid-pinning path still prints only `.rule` and `.detail` and exits 1 after constructing `SitePackageViolation`. The fixture writer's three additional empty hash fields follow its existing absent-input convention. Review specifically exercised real consumers of these runtime-touching changes rather than relying only on compilation.

Additional review proof, after the configured locked setup:

```sh
akrogon run-check --name review-b-runtime -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts ./.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts'
```

`check review-b-runtime: 0 implementation/check-review-b-runtime-1794651842946-2809805.log` was read back with `akrogon log`: 67 pass, 0 fail. This covers regenerated cadence snapshots and real ledger consumers, pass/fail/demoted calibration outcomes, and the CLI's invalid-pinning refusal. It supplements the required check receipt. The run completed normally and its temporary terminal was removed. Worktree HEAD and tracked files remained unchanged.

## Test-Change trailers

`git log --format='%(trailers:key=Test-Change)' 10d79e7a7524eb6fbaf7c683a5469a09fb1cd271..HEAD` contains no `Test-Change:` trailers. None are required: no changed path matches the installed command's `src/test-files.ts` rule. In particular, `scripts/regenerate-fixture.ts` is a script basename, not a fixture path segment or test basename. No existing assertion, expected output, recorded fixture or regression test was changed or deleted.

## Documentation, bounds and lessons

No documented behavior changed. Read the reference index, skills AREA, integration overview, cadence skill contract, diffusion scoring subroutine and satellite fixture documentation. The package's existing `skills:typecheck` command remains untouched as required. No AREA file or index pointer changed, and no lesson was removed.

`readiness.yaml` has no grants or retained resources. The artifacts and timing entries account for local compiler, membership, dependency, diff and check runs. Review launched no paid model operation or live mutation and found no unexplained covered activity or abandoned review run. No reusable Nit remains to record.
