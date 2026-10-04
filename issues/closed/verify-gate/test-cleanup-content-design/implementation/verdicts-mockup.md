# Verdicts W1-U1: design-create-mockup

## Baseline evidence (D12)

Worktree base 23fe386316be7f45e4d79e3eb171c936653a109c, after bun install.

- `bun run test:mockup-refine` → exit 0: `PASS .claude/skills/design-create-mockup/test/refine-fixtures/two-round-baseline`
- `bun run test:variant-plan` → exit 0: 16 lines `<case>: <status>`, `[PASS] variant-plan fixtures verified (5 pass, 11 fail)`
- `bun test ./.claude/skills/design-create-mockup/` → exit 1: "The following filters did not match any test files" (no test files existed at base)

## Runner aggregation check (D7/AC3)

- `verify-refine-fixtures.ts`: already collect-all. `fixtureDirectories().map(runFixture)` runs every case, prints PASS/FAIL plus every reason, throws once at the end. No conversion, no conversion test required.
- `verify-variant-plan.ts`: stopped at first failure in both modes (`selfTest` returned on first bad case; `main` returned on first bad dir). Converted to the I2 contract; conversion test added at `test/variant-plan-runner.test.ts` (proof in I4-1, I4-2).

## Verdict table (D4)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|----|------|---------|-----------|----------|----------|--------------|-------|
| R-01 | scripts/verify-refine-fixtures.ts | keep | data | module-level invariant: normalized SHA-256 identical for LF vs CRLF of the same text | | n/a | Precondition of R-21's base-variant digest |
| R-02 | scripts/verify-refine-fixtures.ts | keep | required-behavior | isManifest schema gate; invalid manifest returns one failure line and the run continues | | n/a | applied-annotations-v1 contract |
| R-03 | scripts/verify-refine-fixtures.ts | keep | required-behavior | round blocks must number sequentially from 1 | | n/a | append-only rounds contract |
| R-04 | scripts/verify-refine-fixtures.ts | keep | required-behavior | manifest round count must equal authored expected.rounds count | | n/a | expected.json is authored, not derived (D5 ok) |
| R-05 | scripts/verify-refine-fixtures.ts | keep | required-behavior | every expected round must exist in the manifest | | n/a | missing-round guard |
| R-06 | scripts/verify-refine-fixtures.ts | keep | data | snapshot_pulled_at must equal the snapshot's pulledAtIso | | n/a | manifest cites the pulled snapshot |
| R-07 | scripts/verify-refine-fixtures.ts | keep | data | duplicate entry ids inside a round fail | | n/a | annotation uniqueness |
| R-08 | scripts/verify-refine-fixtures.ts | keep | data | entry ids must cover snapshot annotation ids exactly | | n/a | "annotations must never be silently dropped" |
| R-09 | scripts/verify-refine-fixtures.ts | keep | data | recorded fingerprint must equal recomputed annotationFingerprint() | | n/a | fingerprints are evidence, not cosmetic |
| R-10 | scripts/verify-refine-fixtures.ts | keep | required-behavior | recorded disposition must equal authored expected disposition | | n/a | expected answers authored in expected.json |
| R-11 | scripts/verify-refine-fixtures.ts | keep | required-behavior | needs_operator entries must carry a non-empty reason | | n/a | operator-actionable routing |
| R-12 | scripts/verify-refine-fixtures.ts | keep | required-behavior | applied_content entries must carry non-empty applied_text | | n/a | feeds R-23/R-24 parity |
| R-13 | scripts/verify-refine-fixtures.ts | keep | required-behavior | identical fingerprint on reentry must route to already_applied | | n/a | reentry routing contract |
| R-14 | scripts/verify-refine-fixtures.ts | keep | required-behavior | changed fingerprint must route to needs_operator | | n/a | reentry routing contract |
| R-15 | scripts/verify-refine-fixtures.ts | keep | data | previous_fingerprint must equal the prior recorded fingerprint | | n/a | chain of custody across rounds |
| R-16 | scripts/verify-refine-fixtures.ts | keep | data | applied_* entries must carry edit_evidence with non-empty, non-blank paths/present/absent | | n/a | evidence contract required by Lens closure |
| R-17 | scripts/verify-refine-fixtures.ts | keep | data | evidence paths: forward slashes, deliverable-relative, no ".." | | n/a | same path-shape rule the closure parser enforces |
| R-18 | scripts/verify-refine-fixtures.ts | keep | data | every evidence path must be a member of the round's touched_files | | n/a | evidence must anchor to declared edits |
| R-19 | scripts/verify-refine-fixtures.ts | keep | data | an absent literal must not be a substring of a present literal | | n/a | contradictory anchors rejected |
| R-20 | scripts/verify-refine-fixtures.ts | keep | required-behavior | applied_content evidence must cover the rendered surface plus one non-rendered surface, and present must contain applied_text verbatim | | n/a | E4 coverage + D3 cross-check, named in code |
| R-21 | scripts/verify-refine-fixtures.ts | keep | data | base variant files must hash to the authored expected.variant_sha256 | | n/a | guards that refine never edits base variants |
| R-22 | scripts/verify-refine-fixtures.ts | keep | required-behavior | touched_files must name final.html and no base variant file | | n/a | touched-files contract |
| R-23 | scripts/verify-refine-fixtures.ts | keep | data | applied_text (normalized) must appear in final.html corpus | | n/a | text-presence, not snapshot diff |
| R-24 | scripts/verify-refine-fixtures.ts | keep | data | applied_text must appear in the writer deliverable (shared-string parity) | | n/a | cross-deliverable parity |
| R-25 | scripts/verify-refine-fixtures.ts | keep | none | collects all fixture results; prints FAIL per case plus reasons; throws once at end | | n/a | already I2-conformant (AC3 recorded, no conversion test) |
| D-01 | test/refine-fixtures/two-round-baseline/ | keep | data | sole fixture dir consumed by runFixture; baseline PASS | | n/a | live fixture inputs |
| V-01 | scripts/verify-variant-plan.ts (explore-freely) | keep | required-behavior | baseline: "explore-freely: pass" | | n/a | positive plan shape, direction "explore freely" |
| V-02 | scripts/verify-variant-plan.ts (with-direction) | keep | required-behavior | baseline: "with-direction: pass" | | n/a | positive plan with named direction |
| V-03 | scripts/verify-variant-plan.ts (reskin-bound) | keep | required-behavior | baseline: "reskin-bound: pass" | | n/a | reskin reference bound correctly |
| V-04 | scripts/verify-variant-plan.ts (shared-structure) | keep | required-behavior | baseline: "shared-structure: pass" | | n/a | positive plan |
| V-05 | scripts/verify-variant-plan.ts (fail-count-2) | keep | required-behavior | baseline: exits 1 with VARIANT_PLAN_COUNT | | n/a | halt-code contract, exact prefix named (D6) |
| V-06 | scripts/verify-variant-plan.ts (fail-missing-brief) | keep | required-behavior | baseline: VARIANT_PLAN_MISSING_BRIEF | | n/a | missing brief file halted |
| V-07 | scripts/verify-variant-plan.ts (fail-empty-brief) | keep | required-behavior | baseline: VARIANT_PLAN_EMPTY_BRIEF | | n/a | empty brief halted |
| V-08 | scripts/verify-variant-plan.ts (fail-unit-missing-key) | keep | required-behavior | baseline: VARIANT_PLAN_UNIT_KEY | | n/a | all 10 unit keys required |
| V-09 | scripts/verify-variant-plan.ts (fail-dangling-spec) | keep | required-behavior | baseline: VARIANT_PLAN_DANGLING_PATH | | n/a | unreadable referenced path halted |
| V-10 | scripts/verify-variant-plan.ts (fail-undeclared-requirement) | keep | required-behavior | baseline: VARIANT_PLAN_UNKNOWN_REQUIREMENT | | n/a | requirement ids must be declared |
| V-11 | scripts/verify-variant-plan.ts (fail-missing-requirement) | keep | required-behavior | baseline: VARIANT_PLAN_MISSING_REQUIREMENT | | n/a | every declared requirement per variant |
| V-12 | scripts/verify-variant-plan.ts (landing-pass) | keep | required-behavior | baseline: "landing-pass: pass" | | n/a | positive landing plan |
| V-13 | scripts/verify-variant-plan.ts (fail-landing-empty-field) | keep | required-behavior | baseline: VARIANT_PLAN_LANDING_FIELD | | n/a | five landing keys non-empty |
| V-14 | scripts/verify-variant-plan.ts (fail-landing-unreadable-copy) | keep | required-behavior | baseline: VARIANT_PLAN_LANDING_COPY | | n/a | approved copy must be readable |
| V-15 | scripts/verify-variant-plan.ts (fail-landing-missing-copy) | keep | required-behavior | baseline: VARIANT_PLAN_LANDING_CONTENT | | n/a | approved copy must sit in unit content_files |
| V-16 | scripts/verify-variant-plan.ts (fail-landing-forbidden-variants) | keep | required-behavior | baseline: VARIANT_PLAN_LANDING_FORBIDDEN | | n/a | landing-page-variants.md forbidden in content_files |
| V-17 | scripts/verify-variant-plan.ts (selfTest aggregation) | keep | required-behavior | was first-failure; converted to collect-all FAIL lines + exit 1 | test/variant-plan-runner.test.ts | I4-1 | repaired in this unit; standing proof is the new test |
| V-18 | scripts/verify-variant-plan.ts (multi-dir aggregation) | keep | required-behavior | was first-failure; converted to collect-all FAIL lines + exit 1 | test/variant-plan-runner.test.ts | I4-2 | repaired in this unit; standing proof is the new test |
| V-19 | scripts/verify-variant-plan.ts (usage error) | keep | required-behavior | no args prints usage to stderr, returns 1 | | n/a | CLI contract |
| D-02 | test/variant-plan-fixtures/*/ (16 dirs) | keep | required-behavior | consumed by SELF_TEST_CASES; baseline 16/16 behave as expected | | n/a | live fixture inputs |
| D-03 | test/batch-fixtures/ | keep | required-behavior | consumed by .claude/hooks/tests/direct-variant-route.test.ts and validate-handoff-schema-landing.test.ts (manifest.yaml, unit paths) | | n/a | input data for out-of-folder checks; not edited |
| D-04 | fixtures/handoffs/invalid-missing-reference.json | keep | required-behavior | scanned by scanLiveHandoffFixtures() via .claude/hooks/tests/validate-handoff-fixtures.test.ts; an invalid- fixture that validated would be an error there | | n/a | live negative handoff fixture |
| D-05 | test/variant-plan-fixtures/generator/ | delete | none | no consumer: grep for the dir name and "generator" across .claude, integrations, shared finds only variant-planner.md's prose word; lacks _variant-assignments.yaml so no verifier can read it | | I4-3 | unreferenced fixture data, not a check |

## Old to new proof mapping (D5)

| removed/changed | replacement proof | landed |
|---|---|---|
| selfTest stop-at-first-failure loop | selfTest(cases) collect-all + FAIL lines; test/variant-plan-runner.test.ts "self-test names two seeded failing cases" | this commit |
| main() stop-at-first-failure dir loop | main() collect-all + FAIL <dir> lines; test "multi-dir run names two failing dirs" | this commit |
| test/variant-plan-fixtures/generator/ | none required: no consumer exists to guard it | this commit |

## Seeded-break records (I4)

### I4-1 — selfTest aggregation

- check: verify-variant-plan.ts selfTest case loop
- guard: every failing self-test case is named and exit is non-zero
- break: flipped two case expectations in the committed table (explore-freely 0->1, with-direction 0->1) on the pre-conversion runner
- red-cmd: sed flip both expectations; `bun .claude/skills/design-create-mockup/scripts/verify-variant-plan.ts --self-test`
- red-output: `explore-freely: expected exit 1, got 0` then exit=1 — with-direction failure masked by the early return
- green-cmd: `bun test ./.claude/skills/design-create-mockup/test/` against the converted runner
- green-output: `(pass) verify-variant-plan runner aggregation > self-test names two seeded failing cases and exits non-zero`; both `FAIL explore-freely` and `FAIL fail-count-2` asserted in one run
- the added test seeds two failing cases via a two-entry table with wrong expectations; no fixture files are mutated

### I4-2 — multi-dir aggregation

- check: verify-variant-plan.ts main() dir loop
- guard: every failing plan dir is named and exit is non-zero
- break: none needed beyond two genuinely failing dirs; the pre-conversion loop returned on the first
- red-cmd: `bun .claude/skills/design-create-mockup/scripts/verify-variant-plan.ts .../fail-count-2 .../fail-empty-brief`
- red-output: `VARIANT_PLAN_COUNT: variants: expected 3, got 2` then exit=1 — fail-empty-brief never checked
- green-cmd: same command on the converted runner, plus the bun test
- green-output: both halt codes printed plus `FAIL <dir>` for each, exit=1; `(pass) ... multi-dir run names two failing dirs and exits non-zero`

### I4-3 — unreferenced fixture data

- check: none existed — generator/ is data, not a check
- guard: no consumer reads the directory
- break: none applicable
- red-cmd: `grep -rln "variant-plan-fixtures/generator" .claude integrations shared`
- red-output: no matches (the break would be deleting live data; there is no live reader to break)
- green-cmd: `bun run test:variant-plan && bun run test:mockup-refine` after deletion
- green-output: both exit 0
- note: I4 applies to removed checks; a directory no check reads cannot produce a red run. Deletion recorded here instead of silently skipped.

## package.json changes

Edited owned line `test:variant-plan`: appended `&& bun test ./.claude/skills/design-create-mockup/test/` so the new runner test is wired. `test:mockup-refine` unchanged. Proposals file: none needed beyond this owned-line edit.
