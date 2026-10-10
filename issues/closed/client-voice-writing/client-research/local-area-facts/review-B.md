# Review B: local-area-facts

- Phase: check.review, initial blind review, 2026-10-09.
- Base: `e8b66d89ce39562fb855543292d026f2d3cce298`.
- Reviewed head: `751a42d5d0d05b939b0cd009a2990a6ad3411d5d`. Code worktree clean before and after verification.
- Verdict: **fix**.
- Debate is off. No positions-B.md or rebuttal-B.md exists. No peer review was read.

## Findings

### F1 — SAB service-area pages request no area facts

**Fix.** `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:708` selects a location page's places by comparing `scope.places[].location` to its location slug. Research explicitly stores `location: null` for every SAB place (`write-research-voc/libraries/local-facts.md:11`). This comparison cannot select an SAB area.

**Real source and trace:** `arch-create-ia/subroutines/mapping/sab-service-areas.md` emits `SERVICE-AREA` county pages, such as `/service-areas/union-county/`. Its architecture template has county pages under `/service-areas/<county-slug>/`. Prep's existing type map at line 684 maps `SERVICE-AREA` to `location-page`. An area section on that page therefore enters Step 5b, but its county slug matches none of the null locations. `local-facts-check.test.ts:97-98` already records the valid SAB representation for Union County. Applying Step 5b's literal selection to that representation produced:

```json
{"page":"/service-areas/union-county/","unit_type":"location-page","step5bRequest":[]}
```

**Consequence today:** supported SAB service-area pages receive `inputs.area_facts: []` despite available county facts and owner text. The allocator prints zero allocated rows without exhaustion, and the location writer is instructed to make no area claim outside these rows. The county's intended area content has no supplied source.

**Contract hit:** brief's LBW/SAB scope and area-using location pages, D4's SAB records, D7/D8's allocation and writer contracts. Existing allocation/spine tests use PLB places; the SAB test validates parsing only and cannot catch prep's request selection.

**Required repair:** select an SAB service-area page's covered county/place through the current IA/business service-area membership, respecting the null-location format. Prove the prep-to-allocator boundary supplies that area's facts and preserves sibling reservations. Update the affected prep recording under the existing capture rules.

### F2 — Selecting covered places from the saved pool hides unresearched places

**Fix.** The same Step 5b instruction at `extract-unit-specs.md:708-709` derives location-page requests solely from saved `scope.places` rows. A place absent from that snapshot is never sent to the allocator. `allocate-area-facts.ts:39-41` can report `UNRESEARCHED` only for a requested place absent from the pool.

**Real source and trace:** the design's fact-pool Q3-3a explicitly allows IA to add an unresearched place and requires prep to report it without researching. The live owner workflow already has a concrete addition in this leaf's recording: S1 facts contain five places, and S3's `locations/summit/geo-areas.md` adds Quillmere Hollow. A prep run after that owner addition and before another research pass is allowed. Applying the current Step 5b instruction to these actual recorded files and calling the real allocator produced:

```json
{"ownerHasQuillmereHollow":true,"step5bRequest":["Summit","New Providence","Chatham","Berkeley Heights","Madison"],"unresearched":[]}
```

The proof read `local/recording/snapshots/s1/business/facts/local.md` and `local/recording/snapshots/s3/business/locations/summit/geo-areas.md`. No facts or source files were edited.

**Consequence today:** a newly served place present in current IA/business inputs is silently omitted from a location page's allocation and operator summary. The operator receives no gap notification. The direct allocator test injects Springfield into a handcrafted request, bypassing the prep instruction that prevents this request from being built.

**Contract hit:** design fact-pool Q3-3a and D6/D7's `UNRESEARCHED` reporting. D7 repeats the problematic selection rule, so the acceptance-aligned request source must also be settled in the plan by A if needed.

**Required repair:** derive covered places from current IA/business membership independently of the saved facts snapshot, then let the allocator compare that request with the pool. Verify an actual prep request includes an added place and the summary reports `UNRESEARCHED` without outside research.

## Verification

- Read brief.md, full plan.md including implementation notes, design.md, implementation/report.md, readiness.yaml, reference-index.md and the skills AREA entry before inspecting the changed behavior. Reviewed the research route, facts parser, allocator, prep and four writers, website review lane, LBW blueprint/dependencies, capture driver, recording metadata/snapshots and changed tests. Read the unchanged SAB mapping and architecture template to trace the affected live source.
- Report evidence covers all configured checks on this exact head: selftest exit 0, 3442 pass/1 todo/0 fail; hooks:typecheck exit 0; parity/contracts exit 0. No code was changed in this review, so those completed whole-suite checks were reused.
- Dependency setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`, exit 0, no dependency changes.
- Specific concern rerun: `bun test --isolate ./.claude/hooks/tests/area-facts-allocation.test.ts ./.claude/hooks/tests/local-facts-check.test.ts ./.claude/hooks/tests/local-area-facts.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/research-route.test.ts ./.claude/hooks/tests/website-writer-context.test.ts ./.claude/hooks/tests/research-voc-context.test.ts ./.claude/hooks/tests/review-copy-edit.test.ts`, exit 0, **215 pass, 1 todo, 0 fail**, 902 assertions, 5.66 seconds. The todo belongs to copy-gates-cleanup stage 6.
- The first targeted invocation omitted the leading `./`; Bun treated the paths as filters and matched no files. It ran no tests. Corrected invocation above completed. This was an invocation error, not a red test or check requiring a base run.
- Read-only `bun -e` traces applied Step 5b's documented selection and called the actual allocator for F2. Their outputs are recorded above. These supplement the live source traces, not a claim of a fresh model capture.
- Recording source_revision is `6ad1bd35a89185865e66a9a79118a7f17630afc8`. Later commits record output and add replay tests/export declarations. Per-session model, effort, wall time, cost and model usage are present. The report includes acceptable source samples and rejection of the release-year/filming-year plant. Reuse, gap, owner conflict, allocation, rewrite reservations and review plants pass their focused replay checks.
- Criteria 1-3 and 5-8 have the reported/replayed proof. The PLB fixture part of criterion 4 passes. That fixture does not cover F1 or the current-membership request boundary in F2.
- No outside mutation or model rerun. No grant expansion, operator action, code edit, commit, or reusable Nit recorded.

## AREA paths and documented behavior

One shell command listed the paths named by changed `.claude/skills/AREA.md` and their existence from the repository root. All concrete repo-root pointers exist, including the skill directory, shared scripts/libraries, schema contract and linked AREA/guides. Raw relative/example references were also listed; resolving `scripts/check-local-facts.ts` and `scripts/check-voc-research.ts` under their named `write-research-voc/` directory succeeds. `00-network/`, `pools/`, package `@playwright/test` and wildcard/example test paths describe consumer outputs, dependencies or patterns, not missing repo pointers. No dead-pointer Fix.

The changed route/allocation/review behavior is described in the updated research skill/library/quickref, prep/contracts/writers, website review lane and LBW blueprint. F1/F2 identify the affected documented allocation behavior. No unrelated documented behavior changed.

## Test-Change trailers

Read the changed-file rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The following trailers occur in `e8b66d89ce39562fb855543292d026f2d3cce298..HEAD`:

- Test-Change: .claude/hooks/tests/client-voice-spine.test.ts adds stage 2 local cases on S1-S3, a facts/local.md no-write case per default research case, and the stage 3 area_facts allocation describe on S4 and S7 of the local recording, including the location-page per-place case (one research row per researched place, a folder row and an EXHAUSTED line per entry-less place); deletes the stage 3 local-area-facts todo. No existing expectation changed; researchToolUses and writesToResearch now share toolUsesOf and writesTo with the new cases.
- Test-Change: .claude/hooks/tests/area-facts-allocation.test.ts swaps the FIXTURE facts, spec names and request for the local recording (S3 facts/local.md, S4 spec names and unit types, the S4 request piped into allocate-area-facts.ts, the S7 rewrite unit). Every case keeps its assertion; counts, ids and places now come from that recording, and the location case asserts the per-place rule from ce58e3076 on it. The lane case "allocate-area-facts location page with an entry-less place" is kept unchanged on its FIXTURE input, since it needs a place requested alone with scope and no entries.
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts exports CONFLICT_ROW, CONFLICT_ROW_SEEDED and GAP_ROW so the spine can rebuild the seeded geo-areas.md. Export only, no behavior change.
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/replay.ts adds allocateRequestOf, which reads the request a recorded session piped into allocate-area-facts.ts from its printf JSON argument without running any recorded shell; the spine and allocation tests use it. No existing expectation changed.
- Test-Change: .claude/hooks/tests/local-facts-check.test.ts added the thin-space INVISIBLE_CHARACTER case; no existing expectation changed
- Test-Change: .claude/hooks/tests/area-facts-allocation.test.ts added the entry-less place case for a location page; no existing expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts S7 rewrite id derived from S4 spec names; live run 1 prep wrote services-sports-injury.yaml, no expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts exported BLUEPRINT, PROJECT, WS_REL, HANDOFF_DIR_REL, INPUTS_REL, CONTENT_REL, SPEC_DIR_REL, BUSINESS_REL, RESEARCH_REL, WRITE_BATCH_LOG_DIR_REL, BATCH_LANE, TARGET, prepHandoff, handoffFilesFrom, runSlots for capture-local; no behaviour changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts exported reviewHandoff for capture-local; no behaviour changed
- Test-Change: .claude/hooks/tests/website-writer-context.test.ts added a website prep area facts describe; no existing expectation changed
- Test-Change: .claude/hooks/tests/research-route.test.ts added a location-page describe; no existing expectation changed
- Test-Change: .claude/hooks/tests/research-voc-context.test.ts added a route-local injector case; no existing expectation changed
- Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by hooks:verify-libraries for the new local-facts library; generated report, no hand edit

Each trailer was checked against its commit diff and cited plan/live source. Existing-file changes add local cases, retire the planned stage-3 todo, share equivalent replay helpers, regenerate library coverage, export capture helpers, or replace temporary allocation inputs with the real recording. The thin-space and entry-less-location cases cite failures from prior live runs. No unrelated old regression expectation was removed. Newly added recording/test files require no old-file trailer.

## Phase result

`akrogon phase local-area-facts check.repair --slot B --verdict fix` returned **moved check.repair**. No repair was started during this review.


## check.repair — 2026-10-09

Reviewed both initial reports at `751a42d5d0d05b939b0cd009a2990a6ad3411d5d`. References below use A-F1 for review-A F1 and B-F1/B-F2 for this review's findings.

### Repaired

- **A-F1:** commit `5d62c0aa4` adds one stage-2 replay case in `client-voice-spine.test.ts`. It checks the S1-S3 facts decisions, nonnegative integer call counts, valid ordered start/end timestamps, and all seven sessions' positive wall time/cost plus present nonnegative integer token counters with nonzero usage. It changes no existing assertion, prompt, recording or production behavior. The commit includes the required Test-Change trailer citing criterion 2 and A-F1. This missing-test repair needs only the test commit.
- Deliberate break 1: temporarily removed S1 `facts_calls`. The new test exited 1 at its integer-call assertion. Evidence: `repair-B-logging-calls-red.log`.
- Deliberate break 2: temporarily replaced S1 `model_usage` with an empty map. The new test exited 1 at its nonempty-usage assertion. Evidence: `repair-B-logging-tokens-red.log`.
- Original fixture bytes were restored in each mutation's finally block. The restored test exited 0, 1 pass, 157 assertions. Evidence: `repair-B-logging-green.log`. The commit changes only the test file.

### Handed to A

- **B-F1:** SAB service-area request selection needs a plan decision for null-location county membership and a fresh prep run/recording after changing the prompt. The skill assigns plan changes and required live runs to A. No partial prompt change was made here.
- **B-F2:** selecting current covered places independently of the saved pool changes D7's explicit request-source decision and needs a fresh prep gap proof. A must settle the plan and update the affected live recording. No plan.md or design.md edit was made here.

### Checks and done-criteria

- parity, contracts, test and test_changed each exited 0 using their exact configured command and frozen-install lock; test_changed used the recorded AKROGON_BASE. Corresponding evidence: `repair-B-parity.log`, `repair-B-contracts.log`, `repair-B-test.log`, `repair-B-test_changed.log`.
- `bun run hooks:typecheck` exited 0. Evidence: `repair-B-typecheck.log`.
- Full selftest exited 0: **3443 pass, 1 unrelated stage-6 todo, 0 fail**, 22482 assertions, 3444 tests across 232 files, 144.33 seconds. Evidence: `repair-B-selftest.log`.
- Proof for criterion 2 now includes the missing recording-logging assertions and their deliberate breaks. The full selftest runs the configured replay/script proofs for criteria 1-8 on the repaired test tree. B-F1/B-F2 still leave the SAB/current-membership boundary unresolved, as detailed above.
- No merge_checks were run. No new live session is needed for A-F1 because only the replay assertions changed. No operator action is open. Review-A's N1/N2 are deferred concerns, not repair Fixes.

### Repair phase result

`akrogon phase local-area-facts check.fix --slot B` returned **moved check.fix**. A-F1 is repaired. B-F1/B-F2 are handed to A. Code worktree clean at `5d62c0aa4`.


## check.review re-check — 2026-10-09

- Prior reviewed head: `751a42d5d0d05b939b0cd009a2990a6ad3411d5d`.
- B's already verified repair checkpoint: `5d62c0aa4`; A's repair diff reviewed from that checkpoint to `009ef5366c3607d6c20e665ed644deb90c234d3b`.
- Original leaf base: `e8b66d89ce39562fb855543292d026f2d3cce298`.
- Reviewed head: `009ef5366c3607d6c20e665ed644deb90c234d3b`. Code worktree clean.
- Verdict: **ready**. No blocking finding introduced by the repair and no reusable Nit held by B.

### Findings disposition

- **A-F1 resolved:** the logging case added in `5d62c0aa4` remains and passes on the new PLB recording. It validates calls, times and capture usage instead of prose wording.
- **B-F1 resolved:** prep Step 5b explicitly selects an SAB service-area page's own area from the current business `service_areas` record. The SAB IA maps Union County and Morris County SERVICE-AREA pages to location-page specs. The real recorded request names only Union County for union-county, only Morris County for morris-county, and both for sports-injury. County specs receive their own county's research rows and no research id is assigned twice. Plan IN5/IN7 documents the decision and separate live proof.
- **B-F2 resolved:** prep derives covered places from the current folder and IA independently of the saved facts pool. The driver adds Larkspur Glen after S3 and before S4. S4's real request includes it for the area-using units, the allocator returns `UNRESEARCHED Larkspur Glen`, and the prep transcript contains no outside research call. Existing rewrite reservation and untouched-spec assertions still pass. Plan IN5/IN6 records the corrected request source and capture boundary.

### Repair scope and evidence

Reviewed the five-line prep instruction change, capture driver's late-place addition/SAB case and per-case recording changes, SAB fixture inputs, updated/new replay tests, refreshed PLB and new SAB recording metadata, requests and specs, README and plan implementation notes. No AREA.md changed in this repair. The affected documented behavior is the prep instruction already opened, with the recapture procedure updated in local/README.md. No additional documentation defect.

PLB source revision: `27e62d70ba3766924966e9db573317b2d0384a4b`. Its seven-session capture was restarted after the prompt change rather than mixing stages. SAB source revision: `083b71b01fba82413d31e0db299edc363fb34afd`. Its two-session capture uses the added operator-authorized SAB operation in readiness.yaml grants[0]. The report records costs, source judgments and cleanup/absence results for both cases. No operator action remains.

Verification on reviewed head:

- Frozen-install setup completed with no dependency changes. Focused replay/script rerun across the eight affected suites exited 0: **220 pass, 1 unrelated stage-6 todo, 0 fail**, 1082 assertions, 5.76 seconds. Saved output: `recheck-B-tests.log`.
- Independently ran `tierOf` on both SAB transcripts with `declaredPin` for write-research-voc and write-content: both returned `{"pass":true,"failure":null}`. This confirms research opus-5-5/medium and prep sonnet-5-5/high.
- The first auxiliary tier probe used sessionAt.expectedChild, but this capture's metadata stores `pin`; the helper's unchanged expected_child convention returned undefined. Corrected the probe to use declaredPin, as the existing local tier tests do. This probe invocation error is not a repair regression or red check.
- Reused the implementation report's completed full checks on this exact head: typecheck exit 0, parity/contracts exit 0, selftest exit 0 with **3447 pass, 1 todo, 0 fail**, 146 seconds, verify-libraries PASS. No concern warrants repeating those whole-suite checks.
- `git diff --check` passes. No code edits, commits, live recapture or external mutation during this re-check.

### Test-Change review

All 97 modified/deleted existing test paths in A's repair diff have exact-path trailers. Reviewed sources: the fresh run-5 recording justifies replacing old captures and expectations as a batch; the actual run-5 conflict row justifies replacing exact subject wording with place/owner-year identification; the real S4 request justifies UNRESEARCHED stdout; new SAB capture/replay cases add proof without weakening an earlier regression assertion. New-file additions require no old-file trailer. B's logging test trailer was also checked. The trailers since the prior reviewed head are listed below:

- Test-Change: .claude/hooks/tests/client-voice-spine.test.ts adds the SAB service-area area_facts describe (three cases on local/sab-recording); no existing expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts adds the sab case (seedSab, sabPrepHandoff, a shared prep helper, per-case recording dir); the local case's seed, sessions and handoffs are unchanged and no existing expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/README.md adds the SAB variant section and the --case sab recapture line; no existing expectation changed
- Test-Change: .claude/hooks/tests/client-voice-spine.test.ts adds the S4 UNRESEARCHED case; the owner-conflict case now finds the row by place and the wrong year in owner_value instead of the exact subject wording, because live run 5 (da1cd67c0) wrote a correct row with subject "incorporation date of the borough"
- Test-Change: .claude/hooks/tests/area-facts-allocation.test.ts expected allocator stdout gains one UNRESEARCHED line per requested place absent from scope.places, because the run-5 S4 request (da1cd67c0) names Larkspur Glen after the Step 5b fix (review-B F2)
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/01-s1-research-build/captures/posttool-toolu_01Lon6MHsn4xa1rgHacThabX.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/01-s1-research-build/captures/subagentstop-aa6a320e7dd636dff.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/01-s1-research-build/claude-result.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/01-s1-research-build/return.txt replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/01-s1-research-build/session.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/01-s1-research-build/transcript-child.jsonl replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/02-s2-research-reuse/captures/posttool-toolu_015zAJtbFZeWxQPv44vL4fwp.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/02-s2-research-reuse/captures/subagentstop-aa7b29871047eab9b.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/02-s2-research-reuse/claude-result.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/02-s2-research-reuse/return.txt replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/02-s2-research-reuse/session.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/02-s2-research-reuse/transcript-child.jsonl replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/03-s3-research-gap/captures/posttool-toolu_017jJ6fvZbRdsGJo4py6aNcu.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/03-s3-research-gap/captures/subagentstop-abf3679cd7148136d.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/03-s3-research-gap/claude-result.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/03-s3-research-gap/return.txt replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/03-s3-research-gap/session.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/03-s3-research-gap/transcript-child.jsonl replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/04-s4-prep/captures/posttool-toolu_0175kmzddDZYSmyZDQMDq5Wz.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/04-s4-prep/captures/subagentstop-acb4e98644abcebaf.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/04-s4-prep/claude-result.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/04-s4-prep/return.txt replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/04-s4-prep/session.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/04-s4-prep/transcript-child.jsonl replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/claude-result.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/handoff.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/session.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/05-s5-write-1/transcript-child.jsonl replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/captures/posttool-toolu_01Tqr16ty23SBA4ddmvwS3ph.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/captures/subagentstop-a68d20e07907e053e.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/claude-result.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/return.txt replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/session.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/transcript-child.jsonl replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/07-s7-prep-rewrite/captures/posttool-toolu_01419Sy78myHgp53UZRhPjrz.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/07-s7-prep-rewrite/captures/subagentstop-af47c159a33ea41ec.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/07-s7-prep-rewrite/claude-result.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/07-s7-prep-rewrite/handoff.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/07-s7-prep-rewrite/return.txt replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/07-s7-prep-rewrite/session.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/07-s7-prep-rewrite/transcript-child.jsonl replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/meta.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/core-pages/contact.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/core-pages/homepage.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/location-pages/locations-summit.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/manifest.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/service-pages/services-pelvic-floor.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/service-pages/services-post-surgical-rehab.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/service-pages/services-sports-injury.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/unit-outcomes.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before/core-pages/contact.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before/core-pages/homepage.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before/location-pages/locations-summit.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before/manifest.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before/service-pages/services-pelvic-floor.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before/service-pages/services-post-surgical-rehab.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before/service-pages/services-sports-injury.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/before/unit-outcomes.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/diff.txt replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/log.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/plants.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/scripts.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/hashes.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s1/business/facts/local.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s1/business/voc/research.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s1/log.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s2/business/facts/local.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s2/business/voc/research.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s2/log.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s3/business/facts/local.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s3/business/voc/research.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s3/log.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s4/unit-specs/_batch-assignments.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s4/unit-specs/contact.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s4/unit-specs/homepage.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s4/unit-specs/internal-links.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/core-pages/contact.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/core-pages/homepage.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/location-pages/locations-summit.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/manifest.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/service-pages/services-pelvic-floor.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/service-pages/services-post-surgical-rehab.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/service-pages/services-sports-injury.md replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s5/pages/unit-outcomes.json replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s7/unit-specs-after/_batch-assignments.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s7/unit-specs-after/contact.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s7/unit-specs-after/homepage.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s7/unit-specs-after/internal-links.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s7/unit-specs-before/_batch-assignments.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s7/unit-specs-before/contact.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s7/unit-specs-before/homepage.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/recording/snapshots/s7/unit-specs-before/internal-links.yaml replaced by live run 5 on 27e62d70b after the Step 5b covered-places fix (review-B F1/F2); recorded output, not hand-edited
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts adds LATE_PLACE/LATE_ROW and appends the row before S4 (review-B F2, design fact-pool Q3-3a); no existing expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/README.md S4 row names the added place and the UNRESEARCHED line (review-B F2); no existing expectation changed
- Test-Change: .claude/hooks/tests/client-voice-spine.test.ts review-A F1 and brief criterion 2 require calls, time and tokens logged; adds the missing recording assertions without changing existing expectations

### Re-check phase result

`akrogon phase local-area-facts merge --slot B --verdict ready` returned **moved merge**.


## merge — 2026-10-09

Attempt: `5b50280b-a092-4ed9-bfde-4ec866667f92`, solo. Prior reviewed head: `009ef5366c3607d6c20e665ed644deb90c234d3b`. Old base: `e8b66d89ce39562fb855543292d026f2d3cce298`. Fetched origin and rebased onto `633713f4187d495269c10011e89d95627697ee7f`. Resolved head: `e8bf27dca16d41475f20e4bbbe9082a070b3cfab`. The sole conflict was a capture-shared import in client-voice-spine.test.ts. Kept main's restore import and the leaf's local-facts imports, preserving both test behaviors. Range diff: `merge-B-range-diff.log`. Refreshed AKROGON_BASE from akrogon config to the new target. No outstanding worktree changes. Checks pending.

- `parity`: exit 0; evidence `merge-B-parity.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity'`.

- `contracts`: exit 0; evidence `merge-B-contracts.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run contracts:verify'`.

- `test`: exit 0; evidence `merge-B-test.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'`.

- `test_changed`: exit 0; evidence `merge-B-test_changed.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`.

- `selftest`: exit 0; evidence `merge-B-selftest.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`.

- `verify`: exit 1; evidence `merge-B-verify.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`.

### Merge check failure

`framework:verify` exited 1 on tested head `e8bf27dca16d41475f20e4bbbe9082a070b3cfab`, rebased onto `633713f4187d495269c10011e89d95627697ee7f`. The lint stage reports one error. A read-only diagnostic run `bun run lint --diagnostic-level=error` exited 1 and isolated:

```text
.claude/hooks/tests/local-area-facts.test.ts:56:7 lint/suspicious/noShadowRestrictedNames
Do not shadow the global "escape" property.
const escape = (text: string): string => text.replace(...);
```

The error is in this leaf's review replay test. Rename the helper and its two uses without changing the regex behavior or assertions. This is a named configured merge-check failure. No code repair was made by the merge seat. All five configured checks preceding framework:verify passed; standalone selftest had 3455 pass, 0 fail. Full merge-check output is saved in `merge-B-verify.log`. The generated untracked backlink-portfolio __pycache__ directory was removed after verification. No push, tested-head registration or broadcast occurred. Routing to check.fix under the same merge attempt.

`akrogon phase local-area-facts check.fix --slot B --attempt 5b50280b-a092-4ed9-bfde-4ec866667f92` returned **moved check.fix**.


## check.review re-check — merge lint repair, 2026-10-09

- Prior rebased reviewed head: `e8bf27dca16d41475f20e4bbbe9082a070b3cfab`.
- Reviewed head: `7d849e9fd61a9b5a2a74cb4fda051680a9ae2d5e`.
- Scope: the single repair commit after the merge-check failure. Only local-area-facts.test.ts changed: escape renamed to escapeRegExp at its declaration and both call sites. Regex, assertions, prompts and recordings are unchanged.
- Verdict: **ready**. The configured lint failure is resolved. No new defect or reusable Nit.
- Independently ran `bun run lint --diagnostic-level=error`: exit 0, 1373 files checked, no fixes applied. `git diff --check` passes and the worktree is clean.
- Reused A's completed checks on this exact head: typecheck and parity/contracts exit 0, full lint exit 0, verify-libraries exit 0, focused eight suites 224 pass/0 fail, selftest 3455 pass/0 fail. The full framework:verify remains the merge seat's required rerun.
- Test-Change: .claude/hooks/tests/local-area-facts.test.ts renames the escape helper to escapeRegExp for biome noShadowRestrictedNames (merge framework:verify, review-B merge 2026-10-09); no expectation changed
- Trailer judged against the recorded actual lint diagnostic and this two-line diff. No documented behavior or AREA pointer changed.
- `akrogon phase local-area-facts merge --slot B --verdict ready` returned **moved merge**.


## merge — attempt 11e224cd-0105-4c05-8645-1ee68fa834ef, 2026-10-09

Applied top `7d849e9fd61a9b5a2a74cb4fda051680a9ae2d5e` matches HEAD. Worktree clean. Refreshed AKROGON_BASE: `633713f4187d495269c10011e89d95627697ee7f`. No fetch, rebase or commit. Completion briefs from all client-voice-writing leaves were gathered in the prior merge pass and remain available in context. Configured checks and merge_checks are rerun after the lint repair.

- `parity`: exit 0; evidence `merge2-B-parity.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity'`.

- `contracts`: exit 0; evidence `merge2-B-contracts.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run contracts:verify'`.

- `test`: exit 0; evidence `merge2-B-test.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'`.

- `test_changed`: exit 0; evidence `merge2-B-test_changed.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`.

- `selftest`: exit 0; evidence `merge2-B-selftest.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`.

- `verify`: exit 0; evidence `merge2-B-verify.log`. Command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify'`.

All configured checks and framework:verify completed with exit 0 on recorded top 7d849e9fd61a9b5a2a74cb4fda051680a9ae2d5e. Standalone selftest: 3455 pass, 0 fail, 202.54 seconds. The first merged --check call refused the test-generated untracked backlink-portfolio scripts/__pycache__ directory. Removed that generated cache, leaving tested code unchanged, before retrying.

`akrogon phase local-area-facts merged --slot B --check --attempt 11e224cd-0105-4c05-8645-1ee68fa834ef` returned **ok**, registering the tested top and accepting Test-Change trailers. Completion owner context: client-research ISSUE.md and all three briefs, client-voice-writing EPIC.md and all ten leaf briefs gathered.
