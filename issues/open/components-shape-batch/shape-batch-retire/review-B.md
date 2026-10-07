# Review B — shape-batch-retire

Date: 2026-10-07. Phase: check.review, initial blind review.
Base: `e715b9961b4aeefc8082370757541afa453219b7`.
Reviewed head: `9e09986a4864557fe7176a08ee89c49dc3fdd6aa`.
Verdict: **fix**.

Read brief, design, plan, implementation report, configured checks and ponytail guidance before the diff. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review was read. No code was edited or committed.

## Fix

**F1 — Add a boundary regression test for refusal of the retired prep route.**

Criterion: brief done-criterion 2 / plan AC2 explicitly requires a `design-create-components` handoff asking for `route: prep` to receive `phase-route-unknown`. No committed test exercises that scenario.

Source and trace: an old direct caller carrying the retired `prep` route enters `validateHandoffSchema`, then `validateRouteContracts` at `.claude/hooks/validation/validate-handoff-schema.ts:1382–1403`, where refusal depends on the current skill's `routes` map. The map correctly contains only default/targeted today. An actual call to the validator during review returned `phase-route-unknown: route prep is not declared in design-create-components routes (declared: default, targeted)`.

Verification gap today: the reported proof commands pass without an assertion of this required outcome. `validate-handoff-schema.test.ts:4775` checks an invented `not-a-route` on `test-audit-technical-seo`; the direct-route cases at 4052/4102 also exercise other route bindings. The changed parallel suites check `validateParallelExecution`, not route rejection, and the recording exercises only default. Adding a valid `prep` mapping to a surviving subroutine would admit the retired route without violating these assertions. This leaves the explicitly required refusal unguarded. This is the skill's missing-done-criterion-test rule, not a claim that the current validator admits prep.

Repair: add the smallest test at `validateHandoffSchema` using a representative design-create-components direct handoff with `route: prep`, asserting the fixed error code. Ensure the assertion would fail if that route were restored. Reuse the existing handoff fixture and validator harness. No production-code change is needed.

## Verification evidence

- `bun run test:stem-sampling`: exit 0, exact five L04 samples plus both unresolved-stem cases. The original five-sample regression remains intact.
- `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts`: exit 0, 7 pass / 0 fail, including committed replay and negative controls.
- `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts ./.claude/hooks/tests/validate-parallel-execution.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts`: exit 0, 330 pass / 0 fail, 1482 assertions. Log: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-batch-retire-B-tests.lxty01`. Rerun reason: verify the retired-route boundary and test repoints for F1.
- Direct validator probe described under F1 exited 0 after requiring the `phase-route-unknown` result. Other errors were missing fixture inputs, not substituted as proof of route refusal.
- `git diff --check <base>...HEAD`: exit 0. Working tree stayed clean.
- Reused report evidence for parity, contracts, skills scan, library verification, typecheck and isolated full selftest (2223 pass / 0 fail). No code change or contrary result justified repeating those repo-wide checks.

## Scope and recorded proof

The skill's parallel/unit execution declarations, prep route and batch context/catalog entries are removed. The batch skill and components compute-batch-assignments file are deleted. All three blueprint direct callers now use default. The surviving inline extraction and whole-skill sampler remain.

Read the unchanged behavior owner `subroutines/phases/whole-skill-default.md`, the affected extraction/merge documents, `skill-shape-contract.md`, skills AREA and `docs/reference-index.md`. The documents now describe inline extraction before one merge. No AREA.md is changed or deleted in the reviewed diff. The index count is directory-based (93 ordinary directories, two without SKILL.md); this wording does not gate a task or affect the retirement criteria.

The recorded receipt is live-labelled, captured 2026-10-07 with Claude Code 2.1.292, source cd62d62af2b06242a3765c335e610f32abdead0f, and carries the launch argv. Its child is opus-5-5/medium, matching the existing skill pin and the plan's explicit model interpretation. The transcript shows five sampled manifest writes and one section-inventory Write, inline extraction/merge reads, and no retired batch-path dispatch. Artifact hashes replay successfully. SKILL.md and shape-merge.md have not changed between the recorded revision and the reviewed head, so the ancestor revision relaxation does not invalidate this recording.

Remaining retired-name hits are historical transcript listings, negative controls and checker constants. Other compute-batch-assignments hits belong to dev-build-astro or generic authoring examples. No live skill folder, registry entry, blueprint phase, orchestrator instruction or meta-batch slot retains the retired components path.

## Test-Change trailers and source judgment

Trailers in `<base>..HEAD`:

```text
Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by hooks:verify-libraries after skill retirement; no assertion changed
Test-Change: .claude/hooks/tests/validate-phase-sequence.test.ts repoints parallel inference from retired design-create-components to write-content
Test-Change: .claude/hooks/tests/skill-effort-pins.test.ts counts 92/59 after design-shape-extraction-batch removal
Test-Change: .claude/hooks/tests/check-shape-inline-trace.test.ts new replay test file, no existing expectation changed
Test-Change: .claude/hooks/tests/slot-render.test.ts removed design-shape-extraction-batch from WORKERS (skill retired)
Test-Change: .claude/hooks/tests/context-paging-walk.test.ts removed design-shape-extraction-batch from WORKERS (skill retired)
Test-Change: .claude/hooks/tests/batch-size-fit.test.ts removed design-shape-extraction-batch worker row (skill retired)
Test-Change: .claude/hooks/tests/validate-parallel-execution.test.ts removed/repointed design-create-components allowed_prep cases (allowed_prep retired with unit_execution)
Test-Change: .claude/hooks/tests/parallel-execution-mandate.test.ts design-create-components retired its unit_execution path; cases repointed to write-content, stale allowed_prep/catalog assertions removed
```

Checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The new replay file needs no old-expectation citation. Coverage-document regeneration follows plan D4. Retired worker array removals follow the design's explicit batch deletion, preserving coverage for surviving workers. Parallel mandate, parallel validation and phase inference repoints follow D1/D5 and keep equivalent checks on surviving skills. Counts derive from deleting the retired skill and its catalog entries, not an arbitrary weakening. The catalog now asserts 6 skills / 78 entries / 16 units / 62 non-units. Its allowed-prep cases are retained as positive checks and non-prep mandate refusals remain. Pin counts lose exactly one medium skill. No trailer change lacked a supporting brief/design outcome.

## Nits and operator actions

None. No grants, credentials or live mutations were required during review. No reusable Nit needs a lessons entry.

## 2026-10-07 — check.repair

Repaired F1 in commit `904c1630e343f7c3a85e9b5437662024950ba539` (`test: guard refusal of retired components prep route`). Added one test in the existing handoff-schema owner file using its existing input/handoff fixture helpers. It calls the real `validateHandoffSchema` boundary with a direct components handoff and `route: prep`, requiring `phase-route-unknown`. Refreshed only that file's hook checksum and the generator timestamp. Existing assertions are unchanged. The commit has the required Test-Change trailer citing brief done-criterion 2.

This is a missing-test repair, not a production behavior repair, so one commit adds the regression coverage. No production-code fix commit is needed. The test passes against the already-correct implementation.

### Deliberate-break proof

Temporarily restored `routes.prep: [prep/content-shape-extraction]` in the live skill file, ran:

```text
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'design-create-components refuses the retired prep route'
```

Exit 1, 0 pass / 1 fail:

```text
error: Retired prep route must fail closed: expected errors to contain "phase-route-unknown", got: ["Missing required input: page_paths (Written page file paths to process — the stem-sampled set from _sample-list.yaml when produced by phases/whole-skill-default Step 4b)"]
(fail) handoff-schema-subroutine-contracts > design-create-components refuses the retired prep route
```

Restored the exact original skill bytes in a finally block and ran the identical command. Exit 0, 1 pass / 0 fail. Logs retained at `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-break-1j1a8l3t/{red,green}.log`. The temporary prep declaration was neither staged nor committed. No helpers or temporary scripts remain in the worktree.

### Done-criteria proof at repaired head

- AC1: `bun run test:stem-sampling` exited 0 with homepage, about, service-a, location-a, product-a and both synthetic unresolved-stem samples.
- AC2: the new real-boundary refusal test passes in the complete selftest. The frontmatter still has no prep route, unit_execution or parallel declarations; deliberate restoration made the new test fail.
- AC3: authenticated/local source inspection confirmed the retired skill folder and components compute-batch-assignments file are absent, and live skills/registry/blueprint/orchestrator references do not name them. Historical fixtures and negative controls remain as previously reviewed. No retirement content changed in this repair.
- AC4: `bun run hooks:parity` (17 pass / 0 fail), `bun run contracts:verify`, `bun run skills:scan` (91 compliant / 0 failures), `bun run hooks:verify-libraries` (95 classified), `bun run hooks:typecheck`, and `bun run hooks:selftest` all exited 0. Selftest: **2224 pass / 0 fail**, 17915 assertions, 149 files, 115.89 seconds. Contract warnings are on unchanged backlink-portfolio subroutines and do not fail the check.
- AC5: `bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt .claude/hooks/tests/fixtures/shape-inline-trace/trace-receipt.json` exited 0 with `{"pass":true,"failure":null}`. The same committed recording replays in selftest. No model-read prompt changed, so no new recording was required.

Every configured checks command ran separately and exited 0: parity, contracts, test (`bun run hooks:parity && bun run contracts:verify`), test_changed (the configured base-required shell expression plus the same parity/contracts pair, with AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7), and selftest. The installed CLI has no `akrogon checks` verb, so these commands were executed directly. No merge_checks were run.

Criterion command logs: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-criteria-3ksluj86/0.log` through `4.log` in the command order AC1, skills scan, libraries, typecheck, replay. Configured check logs: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-checks-f3v17h5l/{parity,contracts,test,test_changed,selftest}.log`. Each command's own exit status was captured before printing its tail.

Final `git diff --check` passes and the worktree is clean. No Fixes, Handed to A items, operator actions or held reusable Nits remain. Repair is ready for merge.

## 2026-10-07 — merge solo, attempt e93deccc-7971-4f19-bdc8-eeda907a6d1b

Rebased onto origin/main `52efcb8aea8355639ef94561ce31af95b8d687a7`. Prior reviewed/repaired head `904c1630e343f7c3a85e9b5437662024950ba539`; resolved head `cd27a7430`. Refreshed AKROGON_BASE to the rebase target. Resolved checksum conflicts by regeneration. Resolved the pin-count conflict by preserving main’s arch-create-analytics-config medium-to-high change and this leaf’s removal of one medium worker: 92 pins, high 21 / low 4 / medium 58. Source: current main’s skill pin and the retired worker’s medium pin. No production prompts were changed by resolution.

Range comparison before checks:

```text
 1:  a26cf52ee =  1:  a9a908724 refactor: retire batch route from design-create-components
 2:  e76e9823c =  2:  9198c2ce6 chore: delete design-shape-extraction-batch skill
 3:  4821bc442 =  3:  3d89c3c59 refactor: migrate design-components phases to default route
 4:  11978d12a =  4:  bc4ded368 chore: regenerate context-loading-coverage after batch-skill deletion
 5:  884d62669 =  5:  a8dd69f79 test: repoint parallel-mandate suite to write-content
 6:  0e68ea092 =  6:  d0d0847f2 test: drop retired batch-skill entries from render/fit/allowed-prep suites
 7:  3caa0870a =  7:  3d13e20ff feat: shape-inline trace run/check pair and unresolved-stem verifier case
 8:  b07a06131 =  8:  7ae35e1a6 fix: satisfy handoff output contract in shape-inline trace seed
 9:  01a5bc77b =  9:  4faa11f17 fix: seed root workspace sentinel for shape-inline trace consumer
10:  65a02c8b1 = 10:  0ecaace85 fix: conform trace deliverable and log paths to workspace spec patterns
11:  cd62d62af = 11:  66b690892 fix: place trace deliverables under known design agent dir
12:  420521eb8 = 12:  01b1a5f46 test: commit recorded shape-inline trace run cd62d62
13:  8db01edc9 = 13:  40021b2fd fix: accept ancestor revision for committed shape-inline receipts
14:  293fc96c3 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 14:  97779f137 chore: refresh hook checksums
15:  d745890fc ! 15:  906d36fb3 test: repoint invalid-selection case to write-content, refresh pin counts, fix js-yaml import
    @@ .claude/hooks/tests/skill-effort-pins.test.ts: test('assertion rejects a wrong m
        for (const pin of pins) {
          if (pin.effort !== null) counts[pin.effort as Effort] += 1;
        }
    --  expect(counts).toEqual({ high: 20, low: 4, medium: 60 });
    -+  expect(counts).toEqual({ high: 20, low: 4, medium: 59 });
    +-  expect(counts).toEqual({ high: 21, low: 4, medium: 59 });
    ++  expect(counts).toEqual({ high: 21, low: 4, medium: 58 });
        const sonnetHigh = pins
          .filter((pin) => pin.model === EXPECTED_SONNET_MODEL)
          .map((pin) => pin.name)
16:  e77fa2b41 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 16:  087ec10c1 chore: refresh hook checksums
17:  9e09986a4 = 17:  143833174 chore: test-change citation for regenerated coverage doc
18:  904c1630e ! 18:  cd27a7430 test: guard refusal of retired components prep route
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-07T16:07:53.342Z",
    -+  "_generated": "2026-10-07T16:18:25.885Z",
    +-  "_generated": "2026-10-07T19:41:54.938Z",
    ++  "_generated": "2026-10-07T19:42:00.009Z",
        "_version": "1.0.0",
        "files": {
          "index.ts": "ff265d1d0ff28d6b637cacea81e8a0eda2d851226ef2fd4feb9951d14afd527c",
     @@
    -     "tests/validate-handoff-fixtures.test.ts": "f8a2620527a84ceb75e208fe173c7329aba3e9096d098e6a9684ab78d3e43059",
    -     "tests/validate-handoff-schema-at-most-one.test.ts": "8869b898f46848b8bd8c25f43d74f2c01d955489ff816f15b689b907663ac4d6",
    -     "tests/validate-handoff-schema-landing.test.ts": "f07274dbea17f7a8c3481b9ba812d1d53801b9e7de94905e42d6736a195a248f",
    --    "tests/validate-handoff-schema.test.ts": "fbd21a26dd7034bd7ff03d70142229d106e9313fcd6a7f1b2c17ad8c78308d27",
    -+    "tests/validate-handoff-schema.test.ts": "20665f6ba353e7094ab78f0ff2e00b675f781a558c8402edcccadbca32b316c3",
    -     "tests/validate-log-route.test.ts": "da1008410f5b7efaec94b1b97aa9f85863fe20dc7e17f2ab6c27112c6278488b",
    -     "tests/validate-orchestrator-work.test.ts": "9d6daa990520b03c7622757017fc6d8682ad30cc8af15ce7ff1ec51b2c1cb2fd",
    -     "tests/validate-paragraph-rhythm.test.ts": "32fdfb14654e7734c524878d4ce276c7f5a3dbbc050ff08615dc5a1faf1f401e",
    +     "tests/inject-context.test.ts": "ba68dd55d413d8a4f6721361958eddb2929c7df2b0f1b7259b7a7b1918faa31e",
    +     "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    +     "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
    +-    "tests/validate-handoff-schema.test.ts": "e473dee9fb022d85d27f8f75ce85b18771bf8fc339fd02f7c537f66588fc5a10",
    +     "tests/write-lane-reachability.test.ts": "813898c575e0e14f4f20d1830d4e011e0ecfff36ab22645dc29a4e6c109bd975",
    +     "tests/parallel-execution-mandate.test.ts": "6b0544b1b548f6596adaef5b4dbc92602eb1bffed760f62fd651599557bae1a9",
    +     "tests/batch-size-fit.test.ts": "08a3cbd3e64a4bf2d56ddb677847b20231379071d20231e9cd7ec21f24e0134d",
    +@@
    +     "tests/check-shape-inline-trace.test.ts": "11e76b5ab2ada4a27ff1f08d432fcf7f595ef7d778eb9b39d3115d0a3f386633",
    +     "tests/skill-effort-pins.test.ts": "be4defff3275b66932b2760b0421e9ee00eb41833b6cac2e2b9e5ccceac1bc88",
    +     "tests/validate-phase-sequence.test.ts": "4c86e880bfc44dbb12fff9063f4c7bc64c3dcecfe314142014e2d843d5235221",
    ++    "tests/validate-handoff-schema.test.ts": "54da3916c27bd2b40cb2a4fd5d100f107a38a0a76dca74ea1c08b40afe0a6579",
    +     "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
    +     "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
    +     "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
     
      ## .claude/hooks/tests/validate-handoff-schema.test.ts ##
     @@ .claude/hooks/tests/validate-handoff-schema.test.ts: test('direct handoff naming an undeclared route is rejected', () => {
```

### Merge check outcome — repair required

Tested head: `cd27a7430d12dc8c7c2429135f3c1ba6e023d36a`.
Rebase target: `52efcb8aea8355639ef94561ce31af95b8d687a7`.

All configured parity/contracts combinations passed: parity (17/17), contracts, test, test_changed with refreshed AKROGON_BASE. `bun run hooks:selftest` exited **1**, 2187 pass / 1 fail, 15976 assertions, 95.45 seconds. The only failing test is `committed recorded receipt replays clean (pending until the run lands)` at `.claude/hooks/tests/check-shape-inline-trace.test.ts:214`:

```text
Expected: {"pass":true,"failure":null}
Received: {"pass":false,"failure":"revision-mismatch"}
(fail) committed recorded receipt replays clean (pending until the run lands)
```

Independent CLI replay exited 1 with `{"pass":false,"failure":"revision-mismatch"}`. Logs are in `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-merge-5ofzaxmy/`, named parity.log, contracts.log, test.log, test_changed.log and selftest.log. Each actual command exit was captured before reporting. The runner stopped on the blocking selftest failure, so framework:verify was not run. No push or merge-completion call occurred. Working tree is clean and `git diff --check` passes.

**F2 — Restore committed live replay on the rebased branch.** Source: the required solo merge rebases this leaf onto current main, rewriting the recording source commit. The receipt still records `cd62d62af2b06242a3765c335e610f32abdead0f`, while its equivalent rebased code commit is `66b690892`. `checkShapeInlineTrace` requires source_revision to be HEAD or its ancestor, so it now rejects the real recording. Consequence today: the blocking selftest fails, and brief done-criterion 5 / plan AC5 cannot be proved at the merge head. This failure is caused by this leaf's receipt/revision contract, not a default-branch defect.

Handed to A through check.fix: restore AC5 at the rebased head, following the standing design's real-run and immutable-recording requirements. A new run via run-shape-inline-trace.ts and a newly committed receipt can bind the evidence to the current branch. Do not hand-patch the recorded revision or transcript to manufacture acceptance. Retain the refusal test added for F1 and the resolved main/leaf pin counts. No operator action is required by the observed failure.

## 2026-10-07 — check.review after A's F2 repair

Prior rebased reviewed head: `cd27a7430d12dc8c7c2429135f3c1ba6e023d36a`.
Reviewed repair head: `a8d21bbd4d4f142346e2e168453f3ac8c179a2e3`.
Verdict: **ready**. F2 is resolved, F1 remains resolved, and no repair-introduced blocking defect was found.

Inspected only the repair range: newly recorded trace artifacts/transcript/receipt/evidence and the checksum generator timestamp. A's repair report identifies a real run against cd27a7430, captured 2026-10-07T19:45:26.081Z, Claude Code 2.1.292. All 12 committed recording files match their raw `.temp/shape-inline-trace/cd27a74-20261007T194526Z/` output byte-for-byte. The new source_revision is an ancestor of the reviewed head. The transcript records opus-5-5/medium, five sampled-page manifest writes, one section-inventory Write and no retired worker/subroutine/assignment tool input. The sampled ids and all-completed-unit totals remain the required L04 values. No checker, skill prompt or acceptance expectation was relaxed.

Verification:

- `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts`: exit 0, 7 pass / 0 fail. Committed replay and all negative controls pass.
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'design-create-components refuses the retired prep route'`: exit 0, 1 pass / 0 fail. F1 remains protected.
- Raw/committed file byte comparison: exit 0, all 12 recording files identical.
- `git diff --check cd27a7430..HEAD`: exit 0. Worktree clean.
- Reused A's repaired-head full-selftest evidence: 2188 pass / 0 fail, plus stem sampling, parity, contracts, skill/library scans and typecheck. No code change or unresolved concern requires another whole-suite review run.

Test-Change trailer in the repair range:

```text
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace receipt and transcript re-recorded at rebased head; prior receipt's source_revision ceased to be an ancestor after rebase (AC5 requires a real run bound to current branch)
```

Judged the replacement as one recording batch against brief criterion 5, the standing design's re-record requirement and the actual new run above. The trailer names the fixture directory and cites the concrete source/reason for replacing the recording. All changed artifacts belong to that recorded run. These files are additions relative to current main, so the configured merge citation gate's old-file exact-path requirement is not triggered for them over the leaf merge range. No existing assertion was changed or deleted.

No AREA.md or documented behavior changed in this repair. No open Fix, operator action or held reusable Nit remains.
