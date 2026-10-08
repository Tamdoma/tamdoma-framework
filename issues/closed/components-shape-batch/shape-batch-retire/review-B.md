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

## 2026-10-08 — merge solo, attempt 81bd0308-bfdf-47f3-a6b8-ae7f60c33713

Prior reviewed head `a8d21bbd4d4f142346e2e168453f3ac8c179a2e3`. Rebase target and refreshed AKROGON_BASE: `90b1701f7b0f3c46e2dcb9b060424bf42c877716`. Resolved head `dc55d2d2541f1ec80e4fd7322782ff46cf009bc7`. Kept the planned retired-worker deletion over main’s log-format update to that deleted file. Preserved main’s sonnet variable rename in the pin test and the leaf’s removal of one medium worker (92 pins, high21/low4/medium58). Regenerated checksum conflicts. No recording was patched.

Range comparison before checks:

```text
 1:  a9a908724 =  1:  244dbcb86 refactor: retire batch route from design-create-components
 2:  9198c2ce6 !  2:  d3dab06c1 chore: delete design-shape-extraction-batch skill
    @@ .claude/skills/design-shape-extraction-batch/SKILL.md (deleted)
     -
     -Never read or write the manifest, batch assignments, business folder, IA, directives or library files. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message. A unit whose `unit_type` has no injected subroutine is failed; log it and continue.
     -
    --Log format:
    --
    --```markdown
    --# Batch [batch_id] Execution Log
    --Route: whole-skill
    --Turns: <n>
    --- Units assigned: N
    --- Written: N
    --- Failed: N (unit_id: reason, one per line)
    --- Written units: unit_id -> output_path, one per line
    --```
    +-Log: write it to the handoff's `outputs.log_path` per the injected `## Log facts` section.
     -
     -Reply with exactly:
     -
 3:  3d89c3c59 =  3:  81e0654fb refactor: migrate design-components phases to default route
 4:  bc4ded368 =  4:  3bc9e2865 chore: regenerate context-loading-coverage after batch-skill deletion
 5:  a8dd69f79 =  5:  f4b9b6e3c test: repoint parallel-mandate suite to write-content
 6:  d0d0847f2 =  6:  e807ee1b6 test: drop retired batch-skill entries from render/fit/allowed-prep suites
 7:  3d13e20ff =  7:  b293f8d07 feat: shape-inline trace run/check pair and unresolved-stem verifier case
 8:  7ae35e1a6 =  8:  af4b5c3f5 fix: satisfy handoff output contract in shape-inline trace seed
 9:  4faa11f17 =  9:  f775d7db4 fix: seed root workspace sentinel for shape-inline trace consumer
10:  0ecaace85 = 10:  b269a1e6d fix: conform trace deliverable and log paths to workspace spec patterns
11:  66b690892 = 11:  5e9097ed8 fix: place trace deliverables under known design agent dir
12:  01b1a5f46 = 12:  576d4071f test: commit recorded shape-inline trace run cd62d62
13:  40021b2fd = 13:  d22c58670 fix: accept ancestor revision for committed shape-inline receipts
14:  97779f137 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 14:  dd5423930 chore: refresh hook checksums
15:  906d36fb3 ! 15:  fcf0e255a test: repoint invalid-selection case to write-content, refresh pin counts, fix js-yaml import
    @@ .claude/hooks/tests/skill-effort-pins.test.ts: test('assertion rejects a wrong m
        }
     -  expect(counts).toEqual({ high: 21, low: 4, medium: 59 });
     +  expect(counts).toEqual({ high: 21, low: 4, medium: 58 });
    -   const sonnetHigh = pins
    +   const sonnet = pins
          .filter((pin) => pin.model === EXPECTED_SONNET_MODEL)
          .map((pin) => pin.name)
     
16:  087ec10c1 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 16:  f9cb8fc4c chore: refresh hook checksums
17:  143833174 = 17:  c9ff74e83 chore: test-change citation for regenerated coverage doc
18:  cd27a7430 ! 18:  4a32da985 test: guard refusal of retired components prep route
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-07T19:41:54.938Z",
    -+  "_generated": "2026-10-07T19:42:00.009Z",
    +-  "_generated": "2026-10-07T23:24:39.700Z",
    ++  "_generated": "2026-10-07T23:24:42.483Z",
        "_version": "1.0.0",
        "files": {
    -     "index.ts": "ff265d1d0ff28d6b637cacea81e8a0eda2d851226ef2fd4feb9951d14afd527c",
    +     "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
     @@
    -     "tests/inject-context.test.ts": "ba68dd55d413d8a4f6721361958eddb2929c7df2b0f1b7259b7a7b1918faa31e",
    -     "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    -     "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
    --    "tests/validate-handoff-schema.test.ts": "e473dee9fb022d85d27f8f75ce85b18771bf8fc339fd02f7c537f66588fc5a10",
    -     "tests/write-lane-reachability.test.ts": "813898c575e0e14f4f20d1830d4e011e0ecfff36ab22645dc29a4e6c109bd975",
    -     "tests/parallel-execution-mandate.test.ts": "6b0544b1b548f6596adaef5b4dbc92602eb1bffed760f62fd651599557bae1a9",
    -     "tests/batch-size-fit.test.ts": "08a3cbd3e64a4bf2d56ddb677847b20231379071d20231e9cd7ec21f24e0134d",
    +     "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    +     "tests/template-shared-source.test.ts": "ac9875d008787a5de65859d23609e359231ec31dde75daa148d65573ec7f8072",
    +     "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
    +-    "tests/validate-handoff-schema.test.ts": "d6e4c384c0c3118773dd37dddd30f55bd375871726b604281f9d79f4ce20bae0",
    +     "tests/validate-log-route.test.ts": "facf0d9f580a49a8ea365b4bbda224c4c052871ccedd1e75ae0f475943fa21d2",
    +     "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    +     "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
     @@
          "tests/check-shape-inline-trace.test.ts": "11e76b5ab2ada4a27ff1f08d432fcf7f595ef7d778eb9b39d3115d0a3f386633",
    -     "tests/skill-effort-pins.test.ts": "be4defff3275b66932b2760b0421e9ee00eb41833b6cac2e2b9e5ccceac1bc88",
    -     "tests/validate-phase-sequence.test.ts": "4c86e880bfc44dbb12fff9063f4c7bc64c3dcecfe314142014e2d843d5235221",
    -+    "tests/validate-handoff-schema.test.ts": "54da3916c27bd2b40cb2a4fd5d100f107a38a0a76dca74ea1c08b40afe0a6579",
    +     "tests/skill-effort-pins.test.ts": "6a4a574330f1817e3248a8f65f932d6dbcc1828f201200001c3de851c5bd4236",
    +     "tests/validate-phase-sequence.test.ts": "56f898078d08b85172a88ac102d6410315897a24afa452872bcec7357d84d3fb",
    ++    "tests/validate-handoff-schema.test.ts": "a3aa368950a5acb0f1539c7221806b856dc8c42303dc77889ffad41bba78e798",
          "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
          "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
          "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
19:  232e89961 = 19:  a0353d86b test: re-record shape-inline trace at rebased head cd27a743
20:  a8d21bbd4 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 20:  dc55d2d25 chore: refresh hook checksums
```

### Second merge check outcome — F2 recurred after another rebase

Tested head `dc55d2d2541f1ec80e4fd7322782ff46cf009bc7`, target `90b1701f7b0f3c46e2dcb9b060424bf42c877716`.

All configured parity/contracts combinations passed: parity (23 pass / 0 fail), contracts, test, test_changed with the refreshed base. `bun run hooks:selftest` exited **1**, 2310 pass / 1 fail, 16268 assertions, 157 files, 103.33 seconds. Only failure:

```text
(fail) committed recorded receipt replays clean (pending until the run lands)
Expected: {"pass":true,"failure":null}
Received: {"pass":false,"failure":"revision-mismatch"}
```

Independent CLI replay also exited 1 with `{"pass":false,"failure":"revision-mismatch"}`. Logs: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-merge2-1zcxm1ez/{parity,contracts,test,test_changed,selftest}.log`. Exit statuses were captured before printing tails. Framework:verify was not started after the blocking selftest failure. No push or merged/check call was made. Worktree clean; git diff --check green.

F2 is again open. The latest real recording legitimately names cd27a7430 as its source, but this second required solo rebase rewrote that source commit. The checker's ancestor condition rejects it. The previous repair was verified correctly at a8d21bbd4, but another merge-base change reintroduced the same acceptance failure. Main also changed injected shared log instructions, so the old recording is not evidence of executing the current consumer.

Handed to A via check.fix: restore the live AC5 recording at the current rebased head under the design's immutable-recording rule. Do not hand-patch the revision or weaken the replay expectation. The repeated failure identifies the current revision/recording lifecycle as fragile under rebases, but no unrelated checker redesign is authorized by this merge pass. Retain F1's refusal test, the retired-worker deletion and main's pin-test changes.

## 2026-10-08 — check.review after second F2 repair

Prior rebased reviewed head: `dc55d2d2541f1ec80e4fd7322782ff46cf009bc7`.
Reviewed repair head: `c5b349eacb54de13256a6c62416734d617d0b24f`.
Verdict: **ready**. F2 is resolved at this head. F1 remains resolved. No defect introduced by this repair was found.

Reviewed only this repair range: the newly captured recording and checksum timestamp. No skill prompt, production code, checker or test assertion changed. The receipt records source dc55d2d2541f1ec80e4fd7322782ff46cf009bc7, capture 2026-10-07T23:27:35.654Z, Claude Code 2.1.293 and the full launch argv. Source ancestry check exits 0. All 12 committed fixture files match `.temp/shape-inline-trace/dc55d2d-20261007T232735Z/` byte-for-byte, so the revision/transcript were not hand-patched. The transcript records five shape-manifest writes, one inventory write, opus-5-5/medium and no retired batch-path tool input. The five sampled ids and completed-unit totals remain correct.

Fresh verification: replay suite exits 0 (7 pass / 0 fail), F1's handoff-schema refusal test exits 0 (1 pass / 0 fail), raw-recording comparison exits 0, source ancestor check exits 0, repair-range diff check exits 0, and the worktree is clean. Reused the repaired-head report's full selftest result (2311 pass / 0 fail) plus stem-sampling, parity (23), contracts, skills/library scans and typecheck. No new code or unresolved concern justified repeating the full suite during review.

Repair-range trailer:

```text
Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace receipt and transcript re-recorded at rebased head; prior receipt's source_revision ceased to be an ancestor after the second merge rebase (AC5 requires a real run bound to current branch)
```

The recording replacement is supported as a batch by brief criterion 5, F2's observed revision failure and the new real run. The directory citation names that complete batch. These fixtures remain additions relative to main, so the merge gate's old-file exact-path citation requirement does not apply to them over the merge range. No existing assertion was changed or deleted.

No AREA.md or documented behavior changed. No Fix, operator action or held reusable Nit remains. Re-recording restored the criterion at this reviewed head without redesigning the checker.

## 2026-10-08 — merge solo, attempt bf221f84-dc3e-48e9-ace0-957712a8f6a8

Prior reviewed head `c5b349eacb54de13256a6c62416734d617d0b24f`. Rebase target and refreshed AKROGON_BASE `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Resolved head `744be0ad50ec87cf32bb358f32c5b4489d914b76`. Only checksum conflicts required manual resolution, each regenerated from the live rebasing tree. No recorded source revision or transcript was patched.

Range comparison before checks:

```text
 1:  244dbcb86 =  1:  8d069386a refactor: retire batch route from design-create-components
 2:  d3dab06c1 =  2:  c6b17182d chore: delete design-shape-extraction-batch skill
 3:  81e0654fb =  3:  4a40d1c0e refactor: migrate design-components phases to default route
 4:  3bc9e2865 =  4:  e9114486b chore: regenerate context-loading-coverage after batch-skill deletion
 5:  f4b9b6e3c =  5:  d31028661 test: repoint parallel-mandate suite to write-content
 6:  e807ee1b6 =  6:  7806a78e7 test: drop retired batch-skill entries from render/fit/allowed-prep suites
 7:  b293f8d07 =  7:  9e35da373 feat: shape-inline trace run/check pair and unresolved-stem verifier case
 8:  af4b5c3f5 =  8:  26c5eb417 fix: satisfy handoff output contract in shape-inline trace seed
 9:  f775d7db4 =  9:  8b96d2bd2 fix: seed root workspace sentinel for shape-inline trace consumer
10:  b269a1e6d = 10:  de99d8931 fix: conform trace deliverable and log paths to workspace spec patterns
11:  5e9097ed8 = 11:  5b7c19526 fix: place trace deliverables under known design agent dir
12:  576d4071f = 12:  19309d5af test: commit recorded shape-inline trace run cd62d62
13:  d22c58670 = 13:  2f23a208d fix: accept ancestor revision for committed shape-inline receipts
14:  dd5423930 ! 14:  f20d520a4 chore: refresh hook checksums
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-07T22:45:25.919Z",
    -+  "_generated": "2026-10-07T23:24:27.627Z",
    +-  "_generated": "2026-10-08T00:10:37.901Z",
    ++  "_generated": "2026-10-08T00:50:05.157Z",
        "_version": "1.0.0",
        "files": {
          "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
     @@
    -     "infrastructure/subroutine-registry.ts": "cda87123cd6669d66bd7c3d7d83584eb33cb1a1b4b0b1bf50939146d3f0daa24",
    -     "infrastructure/verify-deliverables.ts": "961ec15609de43732d4f3e3c815bb4e506c9af0b9060d007e68c545a61647420",
          "infrastructure/walk-receipt.ts": "c8ed4d294652844076e8a743f1ed8212251644f4037b3ec6538cb4d2c8fc2863",
    --    "infrastructure/default-browser-policy.ts": "067beb4d7370db2d1d02baafe77b1675ca36c6d6e65eeaa9fa48a1818f3be205",
          "infrastructure/browser-policy.ts": "d472cbfe20c5a6c5afe96d3ffd95847eeb59e093108822d4c6c3ce94e6410b2f",
    -+    "infrastructure/default-browser-policy.ts": "067beb4d7370db2d1d02baafe77b1675ca36c6d6e65eeaa9fa48a1818f3be205",
    -     "infrastructure/hook-state-checkpoint.ts": "e5713f90af8929327275899e471457ef0d7a812aa523991d584032b4a3d75a86",
    +     "infrastructure/default-browser-policy.ts": "067beb4d7370db2d1d02baafe77b1675ca36c6d6e65eeaa9fa48a1818f3be205",
     +    "infrastructure/log-facts.ts": "3e40fd63d1b6881db952da087f0ecdff8847e601b352ffb30cf333a4ee248515",
          "infrastructure/skill-registry.ts": "69be0f7b747adbddf25c9ef4578bee8b16a3fa5b8720efac78087308e3e969ef",
          "infrastructure/validation-profile.ts": "8691dba646bdeb3359e033a0af2bacf6f9eb98d184762307d8cf2ae8b329c5ff",
     -    "infrastructure/log-facts.ts": "3e40fd63d1b6881db952da087f0ecdff8847e601b352ffb30cf333a4ee248515",
    +     "infrastructure/handoff-resolver.ts": "9105a1a02acc7704cf6926d01524b4d844d20ddc14c0fb2d08577035aac8fa7a",
    +     "infrastructure/hook-state-checkpoint.ts": "713176a09997248c0811c1f666aaf3dbce26ef168d84ba342f064f1d44e32dac",
          "posttool/dispatch-costs.ts": "e34b8d27193f3d0329be726afc6c0572cbf2ebd4cb4bc3605bdfb76028609595",
    -     "posttool/posttool-core.ts": "e5aa47bdf10513da61b9fe9b32410772cb28e812eacf4915311bbb516fb90c15",
    -     "posttool/posttool-failure-skill.ts": "d65bd79e167c46128d6918fd85841cfe2a16c330a4c0593db23bce5da0306c22",
     @@
          "tests/check-slot-scratch-run.test.ts": "83120469f0b2dabb994d4efb13b29243baf68456bed2f01e8490fb42b75f7e7b",
          "tests/checksum-utils.test.ts": "4522de69c5439309d8744a89375b647bf8bec7a2dc08742ad4df7dbdb03c9e62",
    @@ .claude/hooks/checksums.json
          "tests/walk-receipt.test.ts": "26b80f067eb1d8ba8513cd3a193e20a98b780c7e91b780f3739d3163190ee3af",
          "tests/workflow-forbidden-phrases.test.ts": "83f7524c9463240b5a060f435e141c2725e4b73afa5725abb6981a4c2cdf2ee8",
          "tests/analytics-config-contracts.test.ts": "158cf30c079545b510c05995884c88a3bf218d92cb40edc7b08fa7ca7b7115c5",
    --    "tests/context-acceptance-consumer-lock.test.ts": "41303c149c59a502f7593a5bdbea475697f0c99be99c2c4f04e2885205fd2bc2",
    --    "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    --    "tests/extract-worker-reads-proof.test.ts": "86268810c3731242023d3edbb720818c5658ce268784554ba33885eebd3cfc8d",
    -     "tests/apply-change-proof.test.ts": "f9f481a92445346f92cac13613c00087b23cc88ce8ec8d36aded8a27bd479824",
    -     "tests/apply-change-routes.test.ts": "a4d1a9c53e52559adf1494d5e178cbb9d22aeeab6b611e964550f99309d0576e",
    ++    "tests/apply-change-proof.test.ts": "f9f481a92445346f92cac13613c00087b23cc88ce8ec8d36aded8a27bd479824",
    ++    "tests/apply-change-routes.test.ts": "a4d1a9c53e52559adf1494d5e178cbb9d22aeeab6b611e964550f99309d0576e",
          "tests/batch-assignment-staging.test.ts": "0576c82e39998d4cd688d5538ff8df992d6d7b16951e14b4bae3fb8606a19905",
    -@@
    +     "tests/browser-path-policy.test.ts": "646f9fc61c7ea75ef8566789b44642980050303c3b8b45e36b374bef09468029",
          "tests/browser-policy-hooks.test.ts": "6500e0a8721fb180466b519db9eedc16f9d547e2538eb30c81ab18555196f2d7",
          "tests/browser-policy.test.ts": "8207f53d933e798b5f0b2329f77a8f774643582ebbcc138025ef050e46d51581",
          "tests/business-write-process.test.ts": "3965ca23d00b39fa734b9262243f5a128588d1d46632116e49011dbf2cfd86bf",
    -+    "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    +-    "tests/context-acceptance-consumer-lock.test.ts": "41303c149c59a502f7593a5bdbea475697f0c99be99c2c4f04e2885205fd2bc2",
    +     "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    +-    "tests/extract-worker-reads-proof.test.ts": "86268810c3731242023d3edbb720818c5658ce268784554ba33885eebd3cfc8d",
     +    "tests/inject-context.test.ts": "ba68dd55d413d8a4f6721361958eddb2929c7df2b0f1b7259b7a7b1918faa31e",
    -+    "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    -+    "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
    +     "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    +     "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
    +-    "tests/apply-change-proof.test.ts": "f9f481a92445346f92cac13613c00087b23cc88ce8ec8d36aded8a27bd479824",
    +-    "tests/apply-change-routes.test.ts": "a4d1a9c53e52559adf1494d5e178cbb9d22aeeab6b611e964550f99309d0576e",
     +    "tests/batch-lane-fixtures.test.ts": "e399216b032c72afc95294d773afe959b0df904a5cd04ccfbff886bc41cedbae",
     +    "tests/batch-scripts.test.ts": "8ad40cea22744169010cfec72ba659d96783d19156572590fb467d39fb04f448",
          "tests/composition-spine.test.ts": "c563e84a5358a9eb6773dbaa7957faddc4fc9fe0202e40eb19601e79e1925d85",
          "tests/conditional-consumer-ts-binding.test.ts": "824e556fc9a9b3b1d0870f2979214c748d56992e62f1d63895cc69ebce5aa82f",
          "tests/content-authority-normalizer.test.ts": "7acd319090e3ad2f42bbdbf31fd7ed482593b4c4d9dd1132c5c28838ddff0da3",
          "tests/context7-connector.test.ts": "fe3bd4cf36d64ee5c82867211999a2c6016ad830562b07c3ae28dec267dd1078",
    -+    "tests/contracts-verify.test.ts": "ec14217fb4ca42bc35f2f07fa0c5236d764900d57243bdcde55316ca94cf13a7",
    -+    "tests/dispatch-outcome.test.ts": "15c4178a2a015459b7b410b114444e59748eb1418aa66143f0c1d108eafc5e9a",
    -     "tests/docs-identity-proof.test.ts": "75542652809e6bc11245b2b7af629363a830601902aafedb2567c745688919aa",
    -+    "tests/gate-repairs-adapter.test.ts": "f9d64b687eb445fcbe5039f44667137f3b5b874d30e1fcb11af4cee362722b37",
    -+    "tests/hook-state.test.ts": "cbe629962765b78b1a8a35c09767682ce3f480468b3af9f0f6ab2503b5653c75",
    -     "tests/hook-syntax.test.ts": "9a25bb664eb19a3b3ba732a53df15987ec797ecaf8f4b8861b9023fc9063c062",
    +-    "tests/docs-identity-proof.test.ts": "75542652809e6bc11245b2b7af629363a830601902aafedb2567c745688919aa",
    +-    "tests/hook-syntax.test.ts": "9a25bb664eb19a3b3ba732a53df15987ec797ecaf8f4b8861b9023fc9063c062",
     -    "tests/inject-context.test.ts": "ba68dd55d413d8a4f6721361958eddb2929c7df2b0f1b7259b7a7b1918faa31e",
    --    "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    --    "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
    -+    "tests/log-facts-contract.test.ts": "bacc46966066f25715ec48fdc1a235c033359c8006d9f7a933d5361e735149fe",
    -+    "tests/log-facts.test.ts": "e981166bdca7f7af8584b8a4f13c164aeeb7296792d2240441ff1cb72adc9649",
    -+    "tests/phase-advance-replays.test.ts": "cef03c98d111024735ca0f7f6e7a9739f833b16adcfc01414485640e35bc18cf",
    -+    "tests/posttool-read.test.ts": "2b70723ef1f6b55cc130dbc6ed5b3498883496c970841819c10144b90624e5c2",
    -+    "tests/session-lease-replay.test.ts": "eb74dd064e18d6da1b5206dc79215faa01e02fc905b4a9333317c97cdb65c38a",
    -     "tests/skill-effort-pins.test.ts": "761abaa9e888b93cfb0b0f589625e9aa5423fd453b033a275ee54b989e1c5f72",
    -     "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    -     "tests/template-shared-source.test.ts": "ac9875d008787a5de65859d23609e359231ec31dde75daa148d65573ec7f8072",
    -     "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
    -     "tests/validate-handoff-schema.test.ts": "d6e4c384c0c3118773dd37dddd30f55bd375871726b604281f9d79f4ce20bae0",
    +-    "tests/skill-effort-pins.test.ts": "761abaa9e888b93cfb0b0f589625e9aa5423fd453b033a275ee54b989e1c5f72",
    +-    "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    +-    "tests/template-shared-source.test.ts": "ac9875d008787a5de65859d23609e359231ec31dde75daa148d65573ec7f8072",
    +-    "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
     -    "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
     -    "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
     -    "tests/write-lane-reachability.test.ts": "5b654c7e202ebd29e3e11c060c0cd096490b2e203b947e402e5e58ac3a9f6de3",
     -    "tests/batch-lane-fixtures.test.ts": "e399216b032c72afc95294d773afe959b0df904a5cd04ccfbff886bc41cedbae",
     -    "tests/batch-scripts.test.ts": "8ad40cea22744169010cfec72ba659d96783d19156572590fb467d39fb04f448",
     -    "tests/batch-size-fit.test.ts": "9367286361e0897a21afc299d0f477ec65dd2a62eb5b6275878a58d5ec118c71",
    --    "tests/hook-state.test.ts": "cbe629962765b78b1a8a35c09767682ce3f480468b3af9f0f6ab2503b5653c75",
    --    "tests/phase-advance-replays.test.ts": "cef03c98d111024735ca0f7f6e7a9739f833b16adcfc01414485640e35bc18cf",
    --    "tests/posttool-read.test.ts": "2b70723ef1f6b55cc130dbc6ed5b3498883496c970841819c10144b90624e5c2",
    --    "tests/session-lease-replay.test.ts": "eb74dd064e18d6da1b5206dc79215faa01e02fc905b4a9333317c97cdb65c38a",
    --    "tests/validate-phase-sequence.test.ts": "d35c6ef72d719b6a4b62a84b408cd3743805d9f9ee9385fcb125867b1858b2a3",
    --    "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
    --    "tests/log-facts-contract.test.ts": "bacc46966066f25715ec48fdc1a235c033359c8006d9f7a933d5361e735149fe",
    --    "tests/contracts-verify.test.ts": "ec14217fb4ca42bc35f2f07fa0c5236d764900d57243bdcde55316ca94cf13a7",
    --    "tests/log-facts.test.ts": "e981166bdca7f7af8584b8a4f13c164aeeb7296792d2240441ff1cb72adc9649",
    +     "tests/contracts-verify.test.ts": "ec14217fb4ca42bc35f2f07fa0c5236d764900d57243bdcde55316ca94cf13a7",
    +     "tests/dispatch-outcome.test.ts": "15c4178a2a015459b7b410b114444e59748eb1418aa66143f0c1d108eafc5e9a",
    ++    "tests/docs-identity-proof.test.ts": "75542652809e6bc11245b2b7af629363a830601902aafedb2567c745688919aa",
    +     "tests/gate-repairs-adapter.test.ts": "f9d64b687eb445fcbe5039f44667137f3b5b874d30e1fcb11af4cee362722b37",
    +     "tests/hook-state.test.ts": "cbe629962765b78b1a8a35c09767682ce3f480468b3af9f0f6ab2503b5653c75",
    +-    "tests/internal-gate-function.test.ts": "508d84a5bbcb4243dd9d5c7822f1d7d8508207969f887d10b1341164cef7c29e",
    +-    "tests/internal-gate-proof-resume.test.ts": "09c295d01b3c0fa9468f23c973a6c04f8c5acaf9c4a3eed73b6ab553adee1fde",
    ++    "tests/hook-syntax.test.ts": "9a25bb664eb19a3b3ba732a53df15987ec797ecaf8f4b8861b9023fc9063c062",
    +     "tests/log-facts-contract.test.ts": "bacc46966066f25715ec48fdc1a235c033359c8006d9f7a933d5361e735149fe",
    +     "tests/log-facts.test.ts": "e981166bdca7f7af8584b8a4f13c164aeeb7296792d2240441ff1cb72adc9649",
    +     "tests/posttool-read.test.ts": "2b70723ef1f6b55cc130dbc6ed5b3498883496c970841819c10144b90624e5c2",
    +     "tests/session-lease-replay.test.ts": "eb74dd064e18d6da1b5206dc79215faa01e02fc905b4a9333317c97cdb65c38a",
    ++    "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    ++    "tests/template-shared-source.test.ts": "ac9875d008787a5de65859d23609e359231ec31dde75daa148d65573ec7f8072",
    ++    "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
          "tests/validate-log-route.test.ts": "facf0d9f580a49a8ea365b4bbda224c4c052871ccedd1e75ae0f475943fa21d2",
    --    "tests/dispatch-outcome.test.ts": "15c4178a2a015459b7b410b114444e59748eb1418aa66143f0c1d108eafc5e9a",
    --    "tests/gate-repairs-adapter.test.ts": "f9d64b687eb445fcbe5039f44667137f3b5b874d30e1fcb11af4cee362722b37",
    +-    "tests/validate-phase-sequence.test.ts": "d35c6ef72d719b6a4b62a84b408cd3743805d9f9ee9385fcb125867b1858b2a3",
     +    "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    -+    "tests/validate-phase-sequence.test.ts": "d35c6ef72d719b6a4b62a84b408cd3743805d9f9ee9385fcb125867b1858b2a3",
     +    "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
    -+    "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
    +     "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
     +    "tests/write-lane-reachability.test.ts": "5b654c7e202ebd29e3e11c060c0cd096490b2e203b947e402e5e58ac3a9f6de3",
    +     "tests/handoff-resolver.test.ts": "2c071204c09d771c6092888267d8456d17b4b28e2905caf751f0a0f4933bf690",
    +-    "tests/validate-handoff-schema.test.ts": "510a54301bbb843917b05c35144cdf5246c8c498c196e53cfc2d0561746c4369",
    ++    "tests/internal-gate-function.test.ts": "508d84a5bbcb4243dd9d5c7822f1d7d8508207969f887d10b1341164cef7c29e",
    ++    "tests/internal-gate-proof-resume.test.ts": "09c295d01b3c0fa9468f23c973a6c04f8c5acaf9c4a3eed73b6ab553adee1fde",
    +     "tests/phase-advance-replays.test.ts": "821696f2d49f2f5fc7828303c3055f4328d21c3bd9f725b0e5c7ed84e67de6f8",
    +-    "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    +     "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    ++    "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    ++    "tests/skill-effort-pins.test.ts": "761abaa9e888b93cfb0b0f589625e9aa5423fd453b033a275ee54b989e1c5f72",
    ++    "tests/validate-handoff-schema.test.ts": "510a54301bbb843917b05c35144cdf5246c8c498c196e53cfc2d0561746c4369",
    ++    "tests/validate-phase-sequence.test.ts": "d35c6ef72d719b6a4b62a84b408cd3743805d9f9ee9385fcb125867b1858b2a3",
     +    "tests/parallel-execution-mandate.test.ts": "6b0544b1b548f6596adaef5b4dbc92602eb1bffed760f62fd651599557bae1a9",
     +    "tests/batch-size-fit.test.ts": "61b92a260ceff38da85b8c69d67de6f15386a8234f1f463308d44d795972399d",
     +    "tests/context-paging-walk.test.ts": "2de594ab388cd1237fd6e3f8865a9ab9bdde69b579ccfc4383f2f486b39661d9",
    @@ .claude/hooks/checksums.json
          "validation/validate-state-transition.ts": "71e32a327c50c777e9e7e5b02233754525cc495366ca23d080eea0d781c20234",
          "validation/validate-tool-budget.ts": "3dad691d0629520c11b5244cc7cbd4c32860609b359e03b275efd2a0e018bdb5",
          "validation/validate-write-lane-reachability.ts": "f812ea6f2f2c2673b7c904cf5c38624c12392d99eea004fd34e045e3259d7c9b",
    --    "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
          "validation/business-write-gate.ts": "e652ee459a9f0572cca30101dd0dfd7fe6890ca7c6ddf0d9829cd268a32c09f6",
    +-    "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
          "validation/validate-deploy-accounts.ts": "212de96705818eceac27ec507117b58b4d3e743d8b0dd164ecf95d8206011ad8",
          "validation/validate-handoff-schema.ts": "43a9ec30fa5a4192dd8522b7d31ec539649f8c63afe09b6800683824a0ed1a9c",
     -    "validation/validate-partner-identity.ts": "199844517b0ec722b4e54c02aea803b4cd0d1e56eddc386f23a94e0ae425abd1",
    @@ .claude/hooks/checksums.json
     +    "validation/validate-partner-identity.ts": "199844517b0ec722b4e54c02aea803b4cd0d1e56eddc386f23a94e0ae425abd1",
          "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
     +    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185",
    -     "index.ts": "126c55d13ac28f5d6e1dfbcf1eab458e186f4ca97ce77049c42ec7d076da47fd"
    +     "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
    +     "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f"
        }
    - }
    - \ No newline at end of file
15:  fcf0e255a = 15:  c0aae4dc0 test: repoint invalid-selection case to write-content, refresh pin counts, fix js-yaml import
16:  f9cb8fc4c <  -:  --------- chore: refresh hook checksums
 -:  --------- > 16:  7c9fceff8 chore: refresh hook checksums
17:  c9ff74e83 = 17:  242252430 chore: test-change citation for regenerated coverage doc
18:  4a32da985 ! 18:  267c9c742 test: guard refusal of retired components prep route
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-07T23:24:39.700Z",
    -+  "_generated": "2026-10-07T23:24:42.483Z",
    +-  "_generated": "2026-10-08T00:50:05.283Z",
    ++  "_generated": "2026-10-08T00:50:05.408Z",
        "_version": "1.0.0",
        "files": {
          "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
     @@
    -     "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    -     "tests/template-shared-source.test.ts": "ac9875d008787a5de65859d23609e359231ec31dde75daa148d65573ec7f8072",
    -     "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
    --    "tests/validate-handoff-schema.test.ts": "d6e4c384c0c3118773dd37dddd30f55bd375871726b604281f9d79f4ce20bae0",
    -     "tests/validate-log-route.test.ts": "facf0d9f580a49a8ea365b4bbda224c4c052871ccedd1e75ae0f475943fa21d2",
    -     "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    -     "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
    +     "tests/phase-advance-replays.test.ts": "821696f2d49f2f5fc7828303c3055f4328d21c3bd9f725b0e5c7ed84e67de6f8",
    +     "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    +     "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    +-    "tests/validate-handoff-schema.test.ts": "510a54301bbb843917b05c35144cdf5246c8c498c196e53cfc2d0561746c4369",
    +     "tests/parallel-execution-mandate.test.ts": "6b0544b1b548f6596adaef5b4dbc92602eb1bffed760f62fd651599557bae1a9",
    +     "tests/batch-size-fit.test.ts": "61b92a260ceff38da85b8c69d67de6f15386a8234f1f463308d44d795972399d",
    +     "tests/context-paging-walk.test.ts": "2de594ab388cd1237fd6e3f8865a9ab9bdde69b579ccfc4383f2f486b39661d9",
     @@
          "tests/check-shape-inline-trace.test.ts": "11e76b5ab2ada4a27ff1f08d432fcf7f595ef7d778eb9b39d3115d0a3f386633",
          "tests/skill-effort-pins.test.ts": "6a4a574330f1817e3248a8f65f932d6dbcc1828f201200001c3de851c5bd4236",
          "tests/validate-phase-sequence.test.ts": "56f898078d08b85172a88ac102d6410315897a24afa452872bcec7357d84d3fb",
    -+    "tests/validate-handoff-schema.test.ts": "a3aa368950a5acb0f1539c7221806b856dc8c42303dc77889ffad41bba78e798",
    ++    "tests/validate-handoff-schema.test.ts": "e63581a199368c40347b35d8211f4a24367c87172bc5e556982666932ae7ed4d",
          "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
          "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
          "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
19:  a0353d86b = 19:  7444402ff test: re-record shape-inline trace at rebased head cd27a743
20:  dc55d2d25 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 20:  d220b96b5 chore: refresh hook checksums
21:  504d93ab3 = 21:  f14e524d1 test: re-record shape-inline trace at rebased head dc55d2d2
22:  c5b349eac <  -:  --------- chore: refresh hook checksums
 -:  --------- > 22:  744be0ad5 chore: refresh hook checksums
```

### Third merge check outcome — F2 remains reproducible under required rebases

Tested head `744be0ad50ec87cf32bb358f32c5b4489d914b76`, target `e077b26b850e1f83bc53cf3be1a7e827193283c1`.

Configured parity (23/23), contracts, test and test_changed all exited 0. `bun run hooks:selftest` exited **1**, 2349 pass / 1 fail, 16426 assertions, 161 files, 101.52 seconds. The only failure remains the committed shape-inline receipt replay at check-shape-inline-trace.test.ts:

```text
Expected: {"pass":true,"failure":null}
Received: {"pass":false,"failure":"revision-mismatch"}
(fail) committed recorded receipt replays clean (pending until the run lands)
```

CLI replay independently exited 1 with the same result. Log directory: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-merge3-vtis9bbx/`, files parity.log, contracts.log, test.log, test_changed.log and selftest.log. Actual exits captured before output summarization. Framework:verify was not run after the blocking selftest failure. Nothing pushed; no merge-check certification attempted. Worktree clean, diff-check green.

F2 recurred because the new solo rebase rewrote the recording's legitimate dc55d2d2 source commit. The literal ancestor check rejects the recording without checking whether rebasing preserved its recorded source. This leaf-specific source-binding behavior prevents brief criterion 5 from passing at the required merge head. The previous real recording and its review were valid at c5b349eac, but that does not prove replay after the latest rebase.

Handed to A through check.fix: resolve F2's source-binding failure under the required merge lifecycle while preserving the real-run and immutable-recording contract. Re-recording alone has now demonstrably failed to survive subsequent required rebases three times. Do not manufacture acceptance by editing captured source_revision/transcript or deleting the replay expectation. This pass made no checker changes and leaves the repair judgment to A within the leaf's design. F1 remains protected and all other configured check outcomes are green.

## 2026-10-08 — check.review after F2 source-binding repair

Prior rebased reviewed head: `744be0ad50ec87cf32bb358f32c5b4489d914b76`.
Reviewed repair head: `470f36ee6ccac22756cf8bbe783717ac7f13c253`.
Verdict: **fix**. F1 remains resolved. F2 is not fully resolved: the new subtree comparison works only while the original pre-rebase source commit remains in the local object store.

Reviewed only the repair range: sourceBindingValid/subtreeHash in check-shape-inline-trace.ts and the checksum timestamp. The recording, its captured source revision, and all replay expectations are unchanged. The new method preserves acceptance in the current worktree by querying the skill tree at the recording's original revision.

### F2 — Source binding still fails in a fresh checkout

Realistic source: a normal fresh clone of the repaired branch for a developer or build running the committed replay/selftest. Created one using `git clone --no-local --single-branch --no-tags --branch shape-batch-retire <worktree> <random-TMPDIR-checkout>`. This copies the reviewed branch and reachable history without borrowing this worktree's loose/unreachable Git objects.

Trace: the receipt names `dc55d2d2541f1ec80e4fd7322782ff46cf009bc7`. No branch or tag contains that old pre-rebase revision. In the fresh clone, `git cat-file -e <source>^{commit}` exits 128:

```text
fatal: Not a valid object name dc55d2d2541f1ec80e4fd7322782ff46cf009bc7^{commit}
```

The checker attempts `git ls-tree <source_revision> -- .claude/skills/design-create-components`; because that old source object is not present, subtreeHash returns null and sourceBindingValid returns false. Running the actual checker CLI inside the fresh clone exits 1:

```text
{"pass":false,"failure":"revision-mismatch"}
```

The identical CLI against the original worktree exits 0 with `{"pass":true,"failure":null}`. Reused the installed node_modules via a temporary symlink solely to avoid an unrelated dependency install; all checker/source files and Git operations came from the fresh clone. The cloned checker resolves defaultRoot to that clone. No recording was modified.

Consequence today: the committed receipt cannot replay in a fresh build/checkout after the branch's required rebases. Brief criterion 5 / AC5 still fails on that real integration surface. The newly added tree comparison relies on uncommitted Git-object availability; it does not make the recording portable across the required lifecycle. This confirms F2's repair is incomplete, rather than asserting a new unrelated criterion.

Repair outcome needed: preserve immutable captured evidence and make the recorded source identity verifiable from committed/available evidence after rebasing and fresh cloning. Add coverage at that real checkout boundary. Do not accept a recording solely because it claims a matching source, and do not rewrite the captured revision/transcript to conceal the rebase. A new real run or recording-contract change, if needed, follows the standing design and A's ownership.

### Verification and trailers

`bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts`: exit 0, 7 pass / 0 fail in the original worktree. Its synthetic cases/current-worktree replay do not catch the missing old Git object. The fresh clone CLI above does. Logs: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-fresh-i1rrd85_/clone.log` and `replay.log`. Individual subprocess exit codes were captured directly. The random clone and its dependency symlink were removed in finally; no helper files remain in the worktree. This is caused by the leaf's recording source contract, so no default-branch base run is applicable.

Repair trailer:

```text
Test-Change: .claude/hooks/tests/check-shape-inline-trace.test.ts unchanged; checker now accepts a recorded revision whose skill subtree tree hash matches HEAD's, which survives merge rebases that rewrite commit SHAs
```

The cited test file is unchanged in this repair range. The behavioral claim is supported for the existing object-rich worktree, but not the fresh-clone source proven above. No assertion/fixture was modified, and the trailer does not establish fresh-checkout coverage.

No AREA.md or documented behavior changed. No operator action or Nit was added. No code was edited or committed during this review.

## 2026-10-08 — check.repair, portable F2 source binding

Reviewed input head `470f36ee6ccac22756cf8bbe783717ac7f13c253`; repaired code head `ee7e9fb65b47ad600a615048f519dd658b96196c`.

F2's code defect repaired in two commits:

- `b9052fcdb` adds a regression at the real checker CLI in a fresh depth-1 checkout where the recording's source commit is absent, plus rejection of different captured skill source even when source_revision is HEAD. Existing expectations remain unchanged. Synthetic receipts carry the captured-tree field needed for that boundary. Test-Change trailer cites F2's real fresh-checkout source.
- `ee7e9fb65` replaces all commit-ancestry/old-object lookup logic with equality against the current HEAD skill tree. The recorder captures `extension.source_skill_tree` directly from its trusted consumer's source revision during the real run. Source revision remains required metadata, but replay no longer needs that old Git object. Missing captured tree data fails closed; no fallback is added. The current skill tree is independently read from Git for comparison. Regenerated only changed checksum content/timestamp.

The old recording and its transcript were left byte-identical. A new live recording is still required to capture the new field rather than inventing metadata in an old receipt.

### Fail-before / pass-after

Command:

```text
bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts --test-name-pattern 'recorded skill source|changed skill source'
```

Before fix: exit 1, 0 pass / 2 fail. Fresh-checkout replay returned exit 1 instead of 0. The old checker admitted a deliberately different captured tree at source_revision=HEAD, returning exit 0 instead of nonzero.

After fix: exit 0, 2 pass / 0 fail, 6 assertions. The shallow clone's source lookup is nonzero as required by the reproduction, yet the checker succeeds when the captured skill contents match. Different captured tree returns revision-mismatch. These synthetic receipts are test inputs and do not claim a new live run.

### Verification and outstanding recording

All configured checks ran with AKROGON_BASE=e077b26b850e1f83bc53cf3be1a7e827193283c1. Parity (23/23), contracts, test and test_changed exited 0. Selftest exited 1: **2351 pass / 1 fail**, 16432 assertions, 161 files, 104.81 seconds. Its sole failure is the unchanged committed recording, now correctly rejected as `shape-invalid` because it lacks source_skill_tree. Both new regression cases pass in the whole suite. This is the known outstanding live-recording portion of F2, not a default-branch failure or an unrelated red check.

AC1 stem sampling and unresolved-stem cases pass. AC2 F1's route-refusal test passes. AC3 retired declarations, worker folder and components batch subroutine remain absent. AC4 skills scan (91), library scan (95), typecheck, parity and contracts pass; full selftest awaits the AC5 recording below. AC5 checker CLI on the old receipt exits 1 with `{"pass":false,"failure":"shape-invalid"}`. No merge_checks were run.

Logs: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-repair2-2i9p1b8f/`, named stem.log, route.log, scan.log, libraries.log, typecheck.log, parity.log, contracts.log, test.log, test_changed.log and selftest.log. Actual command exits were captured directly before reporting tails. Worktree clean; diff-check green. No iteration-created helper scripts remain. Test-created checkout/dependency symlinks are removed by afterAll.

### Handed to A

F2 live recording: check-issue assigns required live runs to A. Run `bun .claude/workflow/scripts/run-shape-inline-trace.ts` at this clean committed code head, replace the fixture with the new raw receipt/transcript/artifacts, and commit it with exact-file Test-Change citations for changed old fixture files. Verify the new source_skill_tree is generated by the recorder, not manually inserted. Then rerun the committed replay and full selftest. The source metadata should now survive future rebases and fresh clones when the skill tree remains unchanged, while actual skill-tree changes require re-recording. Plan/design were not edited.

No operator actions or held Nits remain. F2's production code is repaired, but its required real-run evidence remains open until A completes the recording.


## 2026-10-08 — check.review, portable F2 recording re-check

Repair baseline `ee7e9fb65b47ad600a615048f519dd658b96196c`; reviewed head `d0f69cd232bcd390e2f15306be9df93d181f852f`. Reviewed only this repair range. F1 remains unchanged. F2's required live-run evidence is now complete, subject to the full selftest result recorded below.

The new receipt captures source revision `eb2d39bf6f19aaa0d65446ee834bc20c18cbdd12` and skill tree `d621dff9c40adf6c6b6a60650c811ffd5c5a7646`. All 12 committed fixture files are byte-identical to `.temp/shape-inline-trace/eb2d39b-20261008T013152Z/`. The recording carries the default dispatch, model/effort, timestamp and command, five expected sample IDs, five shape manifests and one inventory write. No old transcript or revision was patched to satisfy the new contract.

Verified the actual committed recording through the actual checker CLI in a fresh `git clone --no-local --no-tags --depth 1`. Clone exit 0; `git cat-file -e <captured-source>^{commit}` exit 128 establishes that the original source object is absent; checker exit 0 with `{"pass":true,"failure":null}`. Installed dependencies were temporarily symlinked into the clone. The clone and symlink were removed in finally. Logs remain at `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-replay-0838gsk_/clone.log` and `replay.log`. This closes the real fresh-checkout failure from F2, beyond the synthetic regression added by B.

The recorder now uses a dedicated consumer root consistently for creation and dispatch, separating it from concurrent rebuilds of the shared default consumer. The added inventory counting branch recognizes Bash redirects while retaining Write counting and the exactly-one check. The final committed transcript actually uses one Write invocation for the inventory, rather than the Bash invocation described in the report. That report detail does not affect the recorded one-merge result or its verification. No new blocking defect is established by this repair.

`bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts`: exit 0, 9 pass / 0 fail, 20 assertions. Includes committed replay, fresh-checkout source binding, changed-source rejection, double-write rejection and artifact-tampering rejection. `git diff --check` is clean. Worktree is clean. Reused A's green parity (23), contracts, skills scan (91) and typecheck evidence, and B's prior criterion proofs where behavior is unchanged. No merge_checks ran.

### Test-Change trailers

Previously reviewed target..HEAD trailers remain judged in the earlier entries. New repair-range trailers are:

```text
0114a5e6b: Test-Change: .claude/hooks/tests/checksums.json
3406658b3: Test-Change: .claude/hooks/tests/checksums.json
3aa46db4d: Test-Change: .claude/hooks/tests/fixtures/shape-inline-trace
d0f69cd23: Test-Change: .claude/hooks/tests/checksums.json
```

The checksum trailers name a nonexistent test path. Actual regenerated file is `.claude/hooks/checksums.json`, not an old test file, so those surplus trailers have no assertion-change consequence. The fixture-directory trailer's substantive source is the required new live run for F2/AC5, documented in the report and independently checked byte-for-byte above. The fixture files were added by this leaf and are absent at target `e077b26b850e1f83bc53cf3be1a7e827193283c1`, so the old-test exact-file rule does not apply to them. Existing test assertions were not weakened or removed in this repair range.

No AREA.md or user-facing documented behavior changed in the repair. The checker contract's inline documentation was reviewed. No operator action or held Nit remains. No code was edited or committed during this review.

### Final verification and verdict

`bun run hooks:selftest`: exit 0, **2352 pass / 0 fail**, 16433 assertions across 161 files, 102.62 seconds. Log: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-B-review-selftest.log`. The committed recording now passes the configured selftest. F1 and F2 are closed. Verdict: **ready**.

## 2026-10-08 — merge attempt a67ca01a-1554-46fe-8cf6-ba3d1f098fa5, solo

Prior reviewed head `d0f69cd232bcd390e2f15306be9df93d181f852f`; old AKROGON_BASE `e077b26b850e1f83bc53cf3be1a7e827193283c1`. Fetched origin and rebased onto `0b980618412a2ebfcf487598b5076bba53050d0c`. Resolved head `42a9921f16478b589afec2911184d748824848e1`. Refreshed AKROGON_BASE to the rebase target. No outstanding worktree changes existed. Conflicts were only `.claude/hooks/checksums.json`, regenerated at each conflict with the existing generate-checksums.ts script. Main's code/test additions and the leaf's behavioral changes are preserved. No recorded output or test expectation was edited during resolution.

Range-diff command: `git range-diff e077b26b850e1f83bc53cf3be1a7e827193283c1..d0f69cd232bcd390e2f15306be9df93d181f852f 0b980618412a2ebfcf487598b5076bba53050d0c..42a9921f16478b589afec2911184d748824848e1`

```text
 1:  8d069386a =  1:  dc1c6d844 refactor: retire batch route from design-create-components
 2:  c6b17182d =  2:  a441b32ff chore: delete design-shape-extraction-batch skill
 3:  4a40d1c0e =  3:  066fa00d6 refactor: migrate design-components phases to default route
 4:  e9114486b =  4:  942be6a33 chore: regenerate context-loading-coverage after batch-skill deletion
 5:  d31028661 =  5:  73ce9ff39 test: repoint parallel-mandate suite to write-content
 6:  7806a78e7 =  6:  912d04004 test: drop retired batch-skill entries from render/fit/allowed-prep suites
 7:  9e35da373 =  7:  2078176cd feat: shape-inline trace run/check pair and unresolved-stem verifier case
 8:  26c5eb417 =  8:  7343d443d fix: satisfy handoff output contract in shape-inline trace seed
 9:  8b96d2bd2 =  9:  e3b09bc63 fix: seed root workspace sentinel for shape-inline trace consumer
10:  de99d8931 = 10:  53de8b0d9 fix: conform trace deliverable and log paths to workspace spec patterns
11:  5b7c19526 = 11:  8b968ff50 fix: place trace deliverables under known design agent dir
12:  19309d5af = 12:  1c0497f1d test: commit recorded shape-inline trace run cd62d62
13:  2f23a208d = 13:  bd3ad4b30 fix: accept ancestor revision for committed shape-inline receipts
14:  f20d520a4 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 14:  33fbf3989 chore: refresh hook checksums
15:  c0aae4dc0 = 15:  e658793ef test: repoint invalid-selection case to write-content, refresh pin counts, fix js-yaml import
16:  7c9fceff8 ! 16:  b387e9841 chore: refresh hook checksums
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-08T00:50:05.157Z",
    -+  "_generated": "2026-10-08T00:50:05.283Z",
    +-  "_generated": "2026-10-08T05:30:22.198Z",
    ++  "_generated": "2026-10-08T05:30:30.236Z",
        "_version": "1.0.0",
        "files": {
          "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
     @@
    -     "tests/phase-advance-replays.test.ts": "821696f2d49f2f5fc7828303c3055f4328d21c3bd9f725b0e5c7ed84e67de6f8",
    -     "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    -     "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    +     "tests/gate-route-binding-live-list.test.ts": "c66e1a326c6de2c21ce89bd542b86e91d3e58ea0dbb3e313fb666417b514981f",
    +     "tests/gate-route-binding-replay.test.ts": "dbdb17eb4e73073fdb4827742a115e8f752944f601a0a386464869337b1407b8",
    +     "tests/gate-route-binding.test.ts": "36a0b3ce6d7364e1bb934b6623d9dbdd990e7f276160c59e25b0f98e75b5068c",
     -    "tests/skill-effort-pins.test.ts": "761abaa9e888b93cfb0b0f589625e9aa5423fd453b033a275ee54b989e1c5f72",
    -     "tests/validate-handoff-schema.test.ts": "510a54301bbb843917b05c35144cdf5246c8c498c196e53cfc2d0561746c4369",
    +     "tests/validate-handoff-schema.test.ts": "74b821f3efe8ef54d993af54b45511a7fdd9e35ed5f58e0fe313f7f897851aef",
     -    "tests/validate-phase-sequence.test.ts": "d35c6ef72d719b6a4b62a84b408cd3743805d9f9ee9385fcb125867b1858b2a3",
    +     "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
          "tests/parallel-execution-mandate.test.ts": "6b0544b1b548f6596adaef5b4dbc92602eb1bffed760f62fd651599557bae1a9",
          "tests/batch-size-fit.test.ts": "61b92a260ceff38da85b8c69d67de6f15386a8234f1f463308d44d795972399d",
    -     "tests/context-paging-walk.test.ts": "2de594ab388cd1237fd6e3f8865a9ab9bdde69b579ccfc4383f2f486b39661d9",
    +@@
          "tests/slot-render.test.ts": "17d5df9ffb49d2d2a0f91bd419c0fed84835c227587b7569f3f67a24644b205f",
          "tests/validate-parallel-execution.test.ts": "d7d4ed043c5df80c7904bf18974e13ecb35ddc5feec78d8d4a3e82657a431c7b",
          "tests/check-shape-inline-trace.test.ts": "11e76b5ab2ada4a27ff1f08d432fcf7f595ef7d778eb9b39d3115d0a3f386633",
17:  242252430 = 17:  578d95bb1 chore: test-change citation for regenerated coverage doc
18:  267c9c742 ! 18:  60a37941e test: guard refusal of retired components prep route
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-08T00:50:05.283Z",
    -+  "_generated": "2026-10-08T00:50:05.408Z",
    +-  "_generated": "2026-10-08T05:30:30.236Z",
    ++  "_generated": "2026-10-08T05:30:30.367Z",
        "_version": "1.0.0",
        "files": {
          "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
     @@
    -     "tests/phase-advance-replays.test.ts": "821696f2d49f2f5fc7828303c3055f4328d21c3bd9f725b0e5c7ed84e67de6f8",
    -     "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    -     "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    --    "tests/validate-handoff-schema.test.ts": "510a54301bbb843917b05c35144cdf5246c8c498c196e53cfc2d0561746c4369",
    +     "tests/gate-route-binding-live-list.test.ts": "c66e1a326c6de2c21ce89bd542b86e91d3e58ea0dbb3e313fb666417b514981f",
    +     "tests/gate-route-binding-replay.test.ts": "dbdb17eb4e73073fdb4827742a115e8f752944f601a0a386464869337b1407b8",
    +     "tests/gate-route-binding.test.ts": "36a0b3ce6d7364e1bb934b6623d9dbdd990e7f276160c59e25b0f98e75b5068c",
    +-    "tests/validate-handoff-schema.test.ts": "74b821f3efe8ef54d993af54b45511a7fdd9e35ed5f58e0fe313f7f897851aef",
    +     "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
          "tests/parallel-execution-mandate.test.ts": "6b0544b1b548f6596adaef5b4dbc92602eb1bffed760f62fd651599557bae1a9",
          "tests/batch-size-fit.test.ts": "61b92a260ceff38da85b8c69d67de6f15386a8234f1f463308d44d795972399d",
    -     "tests/context-paging-walk.test.ts": "2de594ab388cd1237fd6e3f8865a9ab9bdde69b579ccfc4383f2f486b39661d9",
     @@
          "tests/check-shape-inline-trace.test.ts": "11e76b5ab2ada4a27ff1f08d432fcf7f595ef7d778eb9b39d3115d0a3f386633",
          "tests/skill-effort-pins.test.ts": "6a4a574330f1817e3248a8f65f932d6dbcc1828f201200001c3de851c5bd4236",
          "tests/validate-phase-sequence.test.ts": "56f898078d08b85172a88ac102d6410315897a24afa452872bcec7357d84d3fb",
    -+    "tests/validate-handoff-schema.test.ts": "e63581a199368c40347b35d8211f4a24367c87172bc5e556982666932ae7ed4d",
    ++    "tests/validate-handoff-schema.test.ts": "967c502dc7214129bbd1ea2a0395cb39178af426c39183929e366bd7cd3524d1",
          "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
          "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
          "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
19:  7444402ff = 19:  f23d6fcfc test: re-record shape-inline trace at rebased head cd27a743
20:  d220b96b5 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 20:  bb9e78cb8 chore: refresh hook checksums
21:  f14e524d1 = 21:  2bfa80aa4 test: re-record shape-inline trace at rebased head dc55d2d2
22:  744be0ad5 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 22:  995d84be6 chore: refresh hook checksums
23:  cdc24ef14 = 23:  51e9cdc71 fix: bind shape-inline replay to skill subtree hash, not commit ancestry
24:  470f36ee6 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 24:  53bfcd31a chore: refresh hook checksums
25:  b9052fcdb = 25:  5c5010b35 test: reproduce shape trace source binding failures
26:  ee7e9fb65 ! 26:  cc53ae025 fix: capture portable skill identity in shape trace receipts
    @@ Commit message
      ## .claude/hooks/checksums.json ##
     @@
      {
    --  "_generated": "2026-10-08T00:56:16.057Z",
    -+  "_generated": "2026-10-08T01:02:24.568Z",
    +-  "_generated": "2026-10-08T05:30:30.801Z",
    ++  "_generated": "2026-10-08T05:30:30.954Z",
        "_version": "1.0.0",
        "files": {
          "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
    @@ .claude/hooks/checksums.json
          "tests/slot-render.test.ts": "17d5df9ffb49d2d2a0f91bd419c0fed84835c227587b7569f3f67a24644b205f",
          "tests/validate-parallel-execution.test.ts": "d7d4ed043c5df80c7904bf18974e13ecb35ddc5feec78d8d4a3e82657a431c7b",
     -    "tests/check-shape-inline-trace.test.ts": "11e76b5ab2ada4a27ff1f08d432fcf7f595ef7d778eb9b39d3115d0a3f386633",
    -+    "tests/check-shape-inline-trace.test.ts": "8e35205ba02fef85841e3ce36f1e8c49ec3adc7e8134d6ee30257cade3aefc85",
          "tests/skill-effort-pins.test.ts": "6a4a574330f1817e3248a8f65f932d6dbcc1828f201200001c3de851c5bd4236",
          "tests/validate-phase-sequence.test.ts": "56f898078d08b85172a88ac102d6410315897a24afa452872bcec7357d84d3fb",
    -     "tests/validate-handoff-schema.test.ts": "e63581a199368c40347b35d8211f4a24367c87172bc5e556982666932ae7ed4d",
    +     "tests/validate-handoff-schema.test.ts": "967c502dc7214129bbd1ea2a0395cb39178af426c39183929e366bd7cd3524d1",
    ++    "tests/check-shape-inline-trace.test.ts": "8e35205ba02fef85841e3ce36f1e8c49ec3adc7e8134d6ee30257cade3aefc85",
    +     "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
    +     "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
    +     "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
     
      ## .claude/workflow/scripts/check-shape-inline-trace.ts ##
     @@
27:  0114a5e6b = 27:  2bf15f771 fix: record shape trace on dedicated consumer root
28:  3406658b3 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 28:  13e102c32 chore: refresh hook checksums
29:  eb2d39bf6 = 29:  976fc6e8a fix: count Bash-redirect inventory writes in trace checker
30:  3aa46db4d = 30:  2431bf664 test: refresh shape-inline-trace fixture at eb2d39b
31:  d0f69cd23 <  -:  --------- chore: refresh hook checksums
 -:  --------- > 31:  42a9921f1 chore: refresh hook checksums
```

### Dependency setup correction during merge checks

Initial configured checks passed: parity, contracts, test, test_changed and selftest (2436 pass / 0 fail, 2 existing todo cases). `bun run framework:verify` completed with exit 1; the sole failing component was test:render-satellite, 136 pass / 9 fail. Its Node child could not resolve node-html-parser/package.json, and contact fixture symlinks were dangling. Direct inspection found the worktree node_modules directory absent. This is setup failure, not a changed expectation or recording defect. First-run logs and direct subprocess exit statuses are retained in `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-merge-checks-7wmpdc1o/`. No merge was attempted on that red result.

Restored project dependencies with `bun install --frozen-lockfile`, exit 0 (599 packages). Log: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-merge-install.log`. No lockfile or package configuration changed. Reran the entire failing component with `bun run test:render-satellite`: exit 0, 145 pass / 0 fail, 1931 assertions, 427.59 seconds. Log: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-merge-render-rerun.log`. No source/assertion changes were needed. Full configured commands will be rerun under the restored project install before any green merge-check claim.

### Final green checks on the rebased head

Tested head remains `42a9921f16478b589afec2911184d748824848e1`, base `0b980618412a2ebfcf487598b5076bba53050d0c`. After the locked dependency install, reran every configured checks command in order, then the configured merge_checks command. Parity, contracts, test, test_changed and selftest all exited 0. Selftest: 2436 pass / 0 fail, 2 existing todo cases, 16917 assertions, 159.76 seconds. Full `bun run framework:verify` exited 0. Its rendering component now reports 145 pass / 0 fail within the actual full run, and the final CSP component reports 14 pass / 0 fail plus its 2 existing todo cases. All remaining checks finished green. No advisory commands exist.

Fresh run logs and command/exit records: `/tmp/akrogon-1000/shape-batch-retire-8de48742318b/shape-retire-merge-installed-tzduz1r1/` (results.json, parity.log, contracts.log, test.log, test_changed.log, selftest.log and verify.log). Direct subprocess exits were retained before reporting. The real committed shape recording and the skill tree are byte-identical across the rebase; the committed replay and fresh-checkout regression pass in selftest. F1 and F2 remain closed.

Removed only the untracked Python cache created by these checks under test-audit-backlink-portfolio/scripts/__pycache__. No source was edited after testing. Diff-check is green. Completion context gathered from components-shape-batch/ISSUE.md and its sole leaf brief, shape-batch-retire/brief.md. No operator action or held Nit remains.
