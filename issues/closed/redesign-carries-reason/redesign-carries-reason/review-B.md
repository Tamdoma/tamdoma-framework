# Slot B review

Base: `2bc76891e7d9e7f35cdfd7e91bc83cf9bf104fa3`  
Reviewed head: `ccdb09f268ca7c18a4d0ecd0399048b75e27d292`  
Verdict: `fix`

## Fixes

- **F1. A second block for the same site can lose the current revision's reasons.** The rendered-review gate reads the saved package's revision and repair count, takes design findings from the failed site review, and writes exhausted findings to the blocked file without a new review request (`.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:995`, `:1128`, `:1179`). On a later block after a redesign and another spent repair, `mergeBlockedVarietyRows` (`:849`) appends the new reason to the existing row while keeping its old revision. Prep filters that row out at `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:835`, so the next operator-requested redesign starts without the current gate reason. The gate's [rendered-review instructions](../../../../.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md) describe this merge under step 5. This breaks criterion 1 and D3. Preserve the reasons' revision at the shared write boundary, and verify repeated blocks through the merge and prep CLI. Keep criterion 2's stale-reason exclusion. The current criterion 1/2 fixtures write rows directly and bypass the merge.
  - `check review-b-blocked-revisions: 0 implementation/check-review-b-blocked-revisions-1795111319515-3825863.log`. A local diagnostic used the gate's production merge functions, then ran prep on their output. The gate generated a revision 3 row, the saved row held both reasons under revision 2, and prep emitted `replaced_revision: 3` with `gate_reasons: []`. Exit 0 means the diagnostic completed.
- **F2. The worker receives conflicting instructions about redesign steering.** `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:26` requires resolving every redesign reason, while line 32 says industry, direction and kind ideas are the only steering inputs. The frontmatter also says the whole-site package is based on those inputs only, and `SKILL.md:3` lists its inputs without redesign reasons. A worker dispatched with an operator request to replace a look-alike mark reads both rules in the same instructions. The restriction excludes the exact instruction that criterion 6 and D8 require it to act on. Qualify the existing limits for redesign reasons while keeping the ban on prescribed layouts and reference catalogs. The instruction check passed, and reading the text exposed this conflict.

## Nit

- **F3. Explicit JSON null has no boundary case.** The current code refuses it. The string/array cases cover criterion 3's non-object refusal, but they would miss a regression to the earlier null-coalescing read. A consumed or empty named-site list with explicit null becoming accepted would demonstrate a separate failure of D2.

## Verification

- Read back implementation logs on the reviewed head. Criteria 1–5 passed 11 tests. The full instruction suite passed 21, including acceptance of all declared redesign keys and refusal of an undeclared key. The subroutine check passed. The six old-fixture files passed 133 tests. Both typechecks and the configured `cheap` receipt were green. The main-first logs show the intended missing-behavior failures. Dropping the revision filter, consumed exception, and finished-log guard turned their intended cases red in the three recorded runs.
- The report ran the specific network-plan fixture filter (2 pass). The plan also calls for the unfiltered file at implement end. Ran that command on the same head and read back `check review-b-network-plan: 0 implementation/check-review-b-network-plan-1795111340279-3805952.log` (119 pass, 0 fail). No proof-command correction or runner change was needed. Test files and their helpers stayed at the tested versions.
- For criterion 7, the homepage-design runbook row and SKILL.md both name `00-network/homepage-design-request.json`, `operator_named_sites`, and `operator_reasons`, and explain when a reason is required for each site. Followed the reference-index pointers to the skill area and satellite fixture spine. No AREA file changed. The existing package, spec, and request paths match prep's live file conventions.
- No covered operation or grant count. Reviewed the criterion 6 instructions as text. Designer behavior remains unverified by design.

## Test-Change trailers

All seven are from `f3d434c8b` and match the changed-file rule in `src/test-files.ts`. The source in each trailer is #726 as specified by the brief. No existing assertion was removed or relaxed.

- `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts Tamdoma/tamdoma-framework#726 criteria 1-5 cases and operator_reasons in old-shape request fixtures`. Criteria 1–5 support the added CLI cases. Existing successful prep fixtures now supply the required reason and keep their assertions.
- `Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts Tamdoma/tamdoma-framework#726 spec gate accepts declared redesign keys and refuses others`. New mechanical check for criterion 1 and D7.
- `Test-Change: .claude/skills/design-satellite-homepage/test/repair-regressions.test.ts Tamdoma/tamdoma-framework#726 old-shape request fixture gains operator_reasons`. The exhausted-request regression still exercises successful operator redesign.
- `Test-Change: .claude/hooks/tests/unit-path-authority.test.ts Tamdoma/tamdoma-framework#726 old-shape request fixture gains operator_reasons`. The emitted unit still exercises the original path-authority assertions with a valid request.
- `Test-Change: .claude/hooks/tests/record-design-step-timing.test.ts Tamdoma/tamdoma-framework#726 old-shape request fixture gains operator_reasons`. The timing fixture still gets its real prep handoff.
- `Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts Tamdoma/tamdoma-framework#726 old-shape request fixture gains operator_reasons`. The chrome integration still reaches prep with each named site eligible under the new request contract.
- `Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts Tamdoma/tamdoma-framework#726 old-shape request fixture gains operator_reasons`. The preview and prep test still checks that a redesign completed before the replan is skipped afterward.

## 2026-11-19 check.repair

Repaired head: `c06514e940e61bbdcb142f803316a55869f79766`.

- **F1 repaired.** `5602020e2` adds the red-first prep CLI reproduction using the rendered-review merge. `9f8a66afb` repairs the merge used by both rendered review and prep. Each site keeps one row for its newest blocked revision. Same-revision additions still deduplicate reasons and preserve the first timestamp. Prep still admits only reasons matching the saved package revision. The gate instructions now describe the revised merge. Rows previously merged across revisions lack the per-reason revision needed to split them.
  - Same command before and after: `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t 'a repeated rendered-review block carries'`.
  - Before: `check repair-b-blocked-red: 1 implementation/check-repair-b-blocked-red-1795111479733-3881672.log`, red on the reviewed implementation with the new test. The spec emitted `gate_reasons: []` for revision 4.
  - After: `check repair-b-blocked-green: 0 implementation/check-repair-b-blocked-green-1795111530156-3906921.log`. The spec carried the revision 4 reason alone.
  - Rendered-review gate fixtures: `check repair-b-rendered-review: 0 implementation/check-repair-b-rendered-review-1795111554613-3914037.log` (two existing blocked-gate cases).
- **F2 repaired.** `c06514e94` includes redesign reasons as steering inputs in the worker text and metadata. Before, that list ended with “ideas only.” It now ends with “and any `redesign` reasons.” The unit still tells the designer to resolve every listed reason, use the old package only to identify what failed, and avoid prescribed designs. `check repair-b-subroutines: 0 implementation/check-repair-b-subroutines-1795111529674-3906929.log`. Designer behavior remains unmeasured.

### Planned proof reruns

- Criteria 1–5: `check repair-b-criteria: 0 implementation/check-repair-b-criteria-1795111534858-3906925.log` (12 pass, including the original 11 cases).
- Criterion 1 spec check: `check repair-b-spec: 0 implementation/check-repair-b-spec-1795111529773-3906933.log`.
- The six old-fixture suites, including all 21 instruction tests: `check repair-b-old-fixtures: 0 implementation/check-repair-b-old-fixtures-1795111577380-3906927.log` (134 pass).
- The full network-plan file: `check repair-b-network-plan: 0 implementation/check-repair-b-network-plan-1795111599522-3906942.log` (119 pass).
- Hooks and skills typechecks: `check repair-b-typecheck: 0 implementation/check-repair-b-typecheck-1795111544188-3906937.log`.
- Criterion 7: reread the request instructions in SKILL.md and the runbook. Both still give the path and both fields.

No grants used.

Configured check: `akrogon verify` returned green on `c06514e940e61bbdcb142f803316a55869f79766`. The `cheap` check exited 0 in `implementation/check-cheap-1795111627326-3922284.log`.

## 2026-11-19 merge attempt `7c0a31e5-9409-4e80-8603-84d3384d4608`

Base `f491e9678f308cae631c51e3f430026684ea8f06`, head `fbbf02021a82b0a91bf96305b206026f21529ea0`. The worktree was clean. Range-diff matched all eight commits from the reviewed tree to the rebased tree without patch changes.

- Handoff run `8c00e994-30b5-477c-acf9-e2bbadab6ed9` ran `bun run framework:verify`, exit 1. Log: `implementation/check-verify-1795118031841-3019237.log`. The failing test was `bounded remote renditions and width-srcset fallbacks are not flagged` in `.claude/skills/test-verify/test/storefront-capture-repairs.test.ts`, reached by `bun run test:meta-content-coverage`. Its capture subprocess returned 1 with `CAPTURE_FAILED: CDP Emulation.setFocusEmulationEnabled timed out`. The suite completed. The token-contrast seeded failure messages came from a passing aggregation test.
- The test builds a standalone storefront fixture and directly calls `run-site-capture.ts`. The leaf changes no code in that path, the browser helper, verify configuration, or dependency lock. Retrying the configured merge check at the same head under `akrogon verify --attempt 7c0a31e5-9409-4e80-8603-84d3384d4608`, run `d5f9e4e2-09f6-48de-a45a-c60c18582582`.
- Retry on the unchanged head passed. `verify verify: 0 implementation/check-verify-1795118811691-3469509.log` and `verify merge fbbf02021a82b0a91bf96305b206026f21529ea0: green`. The previously failing storefront case passed and its suite reported 73 pass, 0 fail. Recorded the original timeout as inconsistent.
