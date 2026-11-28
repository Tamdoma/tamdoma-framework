# Slot B review

2026-11-26. Initial review of `family-route-unit`.

- Verdict **fix**.
- Base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0` (also the `origin/main` merge base).
- Reviewed head `98f3a55875840b3729ac9896fe2e8dadb67c0e79`. Tree `635c083f699ed2e7c32663e5a200c8aec3baee76`.

## Fixes

- **F1 — Prep Step 3 still assigns individual family members.** The orchestrator follows `compute-batch-assignments.md:126–158` to publish the candidate. The example counts `pages.length` and puts `services-plumbing`, `services-electrical`, and `services-hvac` into the machine-read `unit_ids` list. Steps 2 and 4.5 publish one `family:services` manifest row instead. `batch-lane.ts:102–121` refuses that combination before dispatch. The CLI probe below reproduced `unmatched unit_ids` for member assignments and passed with the family batch ID. Update the example and its unit count to agree with the manifest. This is explicitly required by brief criterion 2.

- **F2 — The shared schema library gives batch workers incompatible source rules.** Prep Step 2.2 creates the file only with a bound schema plan. `schema-graph-rendering.md:9–15` still tells a worker with a bound plan to read the producer artifact and tells an unbound worker to emit generic JSON-LD. Lines 28–37 tell every page to import the prep file, omit JSON-LD for absent rows, and never open the producer artifact. The library is injected for the `dev-assemble-batch` page subroutine via `dev-build-astro/SKILL.md`. The local-business assembly edge supplies `schema_recommendations_path` (blueprint lines 204–219), triggering both bound-source instructions. The advertising landing-page blueprint uses the same worker without that input (lines 164–180). An offer that follows the file-import instruction on a clean run imports a file that prep never writes. State when the batch file contract applies and make the library and the family, custom, and secondary assembly instructions agree on the bound and unbound paths. This hits design 1a and plan D2, including the named offer path.

- **F3 — The recorded worker opened the facts file during assembly.** In session `0b5be93c-8b5a-423c-8324-addc62fabffb`, `recordings/worker/transcript-child.jsonl:26` expands `site/src/data/shared/*.json` in a loop that runs `cat`. The successful result at line 27 contains the contents of `site/src/data/shared/schema-facts.json` entry. This puts the facts back into the worker's context, including the route set that can be hundreds of KB in the source build (#649). The report's statement that the rule is observable in the transcript is correct, and the observation contradicts compliance. Make the worker's file boundary apply to shell reads and obtain criterion 3 evidence that follows it under the recorded-output rule. The current build proves import and rendering. It supplies no conforming read-boundary proof for the brief's explicit worker rule and design 1a.

- **F4 — The committed scale test exercises a different payload.** `batch-lane-fixtures.test.ts:764–805` creates a fabricated `members` field with 150 short rows and an unused `memberData` array. The emitted item has no `data_files` or `composition_path`, and the spec is a Markdown stub. Prep Step 2 sends `data_files` for every member and points both composition references to the template JSON. Because the lane paginates the serialized handoff (`batch-size-fit.ts:133–179`), the committed test could pass while the actual path list exceeds the slot. Criterion 1 requires the committed test to use the new shape. The separate review probe establishes that the representative 150-path payload fits today.

- **F5 — The binding proof duplicates the composition membership it should read.** The replay's expected members come from the hard-coded `FAMILY_MEMBERS` array (`schema-spine.test.ts:195–198,573–589`), while the recording worker gets its members from the template composition's `pages[]` (`recordings/worker/inputs/compositions/service.json`). A re-record over an expanded composition that omits its new member from both the route file and log can still pass both comparisons. Read membership from that captured input, resolve expected routes from the corresponding member data, and check those entries against built URLs and recorded bindings. Keep the deliberate binding-row break on the corrected proof. This hits criterion 3 and standing design's rule against copying entries between proof inputs.

- **F6 — The deletion of the injector's missing-route test lacks its source.** `d7c912230e` removes the stage 5 case added by `167f6ddedc`. It supplied an incomplete facts input to the real injector on the recorded plan and asserted `SCHEMA_FACTS_MISSING:/services/drain-cleaning/`. Design 1a retains the injector halt as a safety net after the lane refusal is removed. The cited D4a recording rewrite therefore does not cover this deletion. `inject-schema-facts.test.ts:132–140` still tests the same refusal on a smaller fixture. Keep the old case or cite that surviving test and explain why it covers the same defect.

## Verification

- `akrogon verify` receipt `3c735b99-a7da-4975-afdd-f9bfbd825301` records exit 0 for the configured `cheap` leaf check on the reviewed tree. It identifies pre-trailer head `482fc9093b`. Git shows identical trees. The separate `fru-verify-full-2` log is the implementation's full-suite evidence.
- `check fru-b-lane-150: 0 implementation/check-fru-b-lane-150-1795654649309-2278438.log` ran the exact filtered criterion 1 command. Its fixture discrepancy is F4. Independent CLI probe `check fru-b-prep-shape: 0 implementation/check-fru-b-prep-shape-1795654731498-2308498.log` used the recorded manifest shape and 150 member data file paths. The per-member assignment failed `fit` and `create` as expected. The family assignment passed both, emitted `services` and `family:services`, and returned all 150 data paths. `fit` reported 7 pages.
- `check fru-b-lane: 0 implementation/check-fru-b-lane-1795654765078-2318924.log` replayed the planned full lane command, 24/24. For criterion 5, `check-plan-red-c5-repair-stages-1795647871252-1725671.log` shows the old refusal and `check-plan-pin-c5-create-shape-1795647878384-1727319.log` is the no-facts create regression pin. The extraction repair still proves the lane manifest by `source_paths`.
- `check fru-b-spine: 0 implementation/check-fru-b-spine-1795654652383-2278441.log` replayed the planned command on this head, 37/37. The real Astro build emitted all recorded fixture routes, applied the file edit only to drain-cleaning JSON-LD, and passed the schema gate with the rowless member. Kept red runs `check-fru-break-c3-binding-removal-1795653160885-922535.log` and `check-fru-break-c4-exact-lookup-1795653150521-921299.log` fail on the missing binding and the lost mutation respectively. The binding red covers the two hard-coded members. F5 covers using the actual composition as the oracle. No runner, selection, skip, or configuration changes suppressed a planned command. The two parser/import corrections change assertions, and the proof commands stay the same.
- Prep Step 2 emits the namespaced family row and one rest route file per family, with a template spec. Step 2.2 writes the injector output verbatim to the site or offer path when bound, preserves the covered-route and status-page rules, and names prep as the refresh path. Step 4.4 matches any member route and strips `routes`. Step 4.5 has a family manifest row. The remaining prep mismatch is F1. `render-coverage.md` still derives owner by the route file, and finalize still gathers member bindings and feeds status-page facts directly to the generator. The reference index and area files do not document the old transport. No `AREA.md` or lesson changes.
- The paid proof used the standing grant on the logged-in harness with a planned six-minute bound and two sessions (one capture plus spare). The kept worker logs and committed metadata account for `c806d85e-b3f1-45fa-87b9-2a6babf5122b` and `0b5be93c-8b5a-423c-8324-addc62fabffb`. One other invocation refused a dirty worktree before session launch. The final recording was made on `e0adc57e4c`, with the reviewed worker instructions and corrected fixture input. The two sessions are within the recorded count. The final transcript's read is F3. Producer recordings stay valid on unchanged producer inputs. The existing composition-spine stage 10 has no bound schema plan and serves as a family-shape precedent, with no re-recording needed for that precedent. F2 covers the live unbound assembly instructions.

## Test-Change audit

The installed `src/test-files.ts` rule covers all 37 changed or deleted fixture/test paths. The range has 48 trailers covering those 37 paths.

- `d7c912230e` cites the brief and design for the lane tests, spine rewrites, capture inputs, and conversion of drain-cleaning to a family member. Removing the inline-lane expectations is justified by the deleted behavior. One assertion in the spine trailer concerns the retained injector and needs the source in F6. Scale and membership proof quality is covered by F4 and F5.
- `21b99bc5f2` cites the brief's deleted repair join and preserves the extraction source-path assertion.
- `3f795da4ac` cites the first real worker output. The report and recorded log support the glob import, quoted bindings and blocks-shaped data. The log capture makes the binding evidence available to the replay.
- `e0adc57e4c` cites the first actual worker capture under design 4a. The final recording supersedes it. `1144c5059d` correctly cites session `0b5be93c` for the new capture and the log serialization the parser accepts. The normalized route/member check still fails on a dropped row. F3 is about the underlying session behavior.
- `98f3a55875` cites design 4a and the final session for the outstanding recording paths. Those changes replace superseded worker artifacts or document the new transport. No producer artifact was replaced.

```text
98f3a55875 family-route-unit: schema-spine recordings README on the family shape and file transport
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/README.md implement family-route-unit: fixture documentation update required by the wholesale recording replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_014ryNciNYvAXz1kg6Jy3u3r.json implement family-route-unit: hook capture of the superseded recording deleted by the wholesale replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_014ryNciNYvAXz1kg6Jy3u3r.json implement family-route-unit: hook capture of the superseded recording deleted by the wholesale replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-aa6a1a8b0f8045d79.json implement family-route-unit: hook capture of the superseded recording deleted by the wholesale replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/compositions/drain-cleaning.json implement family-route-unit: stale per-member composition input deleted by the wholesale replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/specs/drain-cleaning.yaml implement family-route-unit: stale per-member spec input deleted by the wholesale replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/pages/drain-cleaning.json implement family-route-unit: stale per-member custom-page data deleted by the wholesale replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/contact.astro implement family-route-unit: recorded capture output replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/index.astro implement family-route-unit: recorded capture output replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/services/drain-cleaning.astro implement family-route-unit: stale static member page deleted by the wholesale replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/thank-you.astro implement family-route-unit: recorded capture output replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01JX9XrN2eZg39cckud7iCyG.json implement family-route-unit: hook capture of the final recorded session 0b5be93c per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_01JX9XrN2eZg39cckud7iCyG.json implement family-route-unit: hook capture of the final recorded session 0b5be93c per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-acf695e7be407b236.json implement family-route-unit: hook capture of the final recorded session 0b5be93c per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/compositions/service.json implement family-route-unit: family template composition recording input added per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/schema-facts.json implement family-route-unit: facts-file recording input added as evidence of the file transport per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/services/drain-cleaning.json implement family-route-unit: recorded capture output replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/services/pipe-repair.json implement family-route-unit: recorded capture output replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/data/shared/schema-facts.json implement family-route-unit: consumer-site facts file output added as evidence of the file transport per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/[...service].astro implement family-route-unit: recorded rest route output added per design 4a

1144c5059d family-route-unit: final worker recording session 0b5be93c, DONE over blocks-shaped data
Test-Change: .claude/hooks/tests/schema-spine.test.ts implement family-route-unit exception: binding parser extended for the second recording's serialization, citing the real output of capture 0b5be93c-8b5a-423c-8324-addc62fabffb
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json implement family-route-unit: recorded capture input replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/manifest.yaml implement family-route-unit: recorded capture input replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json implement family-route-unit: recorded capture provenance replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json implement family-route-unit: recorded capture replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl implement family-route-unit: recorded capture replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/log.md implement family-route-unit: recorded capture replacement per design 4a

e0adc57e4c family-route-unit: worker recording session c806d85e over the family-shape manifest
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json implement family-route-unit: recorded capture input replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/manifest.yaml implement family-route-unit: recorded capture input replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/_batch-assignments.yaml implement family-route-unit: recorded capture input replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json implement family-route-unit: recorded capture provenance replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json implement family-route-unit: recorded capture replacement per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl implement family-route-unit: recorded capture replacement per design 4a

3f795da4ac family-route-unit: correct the spine harness and fixture inputs after the first re-record
Test-Change: .claude/hooks/tests/schema-spine.test.ts implement family-route-unit exception: one wrong expectation corrected, citing the real output of recorded capture c806d85e-b3f1-45fa-87b9-2a6babf5122b whose glob import and quoted binding rows are contract-conformant
Test-Change: .claude/hooks/tests/fixtures/schema-spine/fixture-site/src/data/services/drain-cleaning.json implement family-route-unit: member data in the blocks shape ContentBlock reads, fixing the authoring error the first recording's residue exposed
Test-Change: .claude/hooks/tests/fixtures/schema-spine/fixture-site/src/data/services/pipe-repair.json implement family-route-unit: member data in the blocks shape ContentBlock reads, fixing the authoring error the first recording's residue exposed
Test-Change: .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts implement family-route-unit: worker log copied into the recording output for the binding proof

21b99bc5f2 family-route-unit: delete the inline schema-facts transport from batch-lane
Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts implement family-route-unit brief deletion list: the schema_facts join it asserted is removed from batch-lane repair, no existing non-schema expectation changed

dabb85707a family-route-unit: worker contract and prep prose for family units and schema-facts file transport

d7c912230e family-route-unit: tests and inputs for family units and schema-facts file transport
Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts plan-issue family-route-unit: criterion-1 and criterion-5 lane cases added, three inline-facts tests removed ahead of the lane deletion
Test-Change: .claude/hooks/tests/schema-spine.test.ts plan-issue family-route-unit: stages 6-10 rewritten onto family shape and facts-file transport per design 4a
Test-Change: .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts plan-issue family-route-unit: workerStage writes schema-facts.json and emits the family-shape manifest
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/compositions/service.json plan-issue family-route-unit: template composition for the service family added
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/compositions/drain-cleaning.json plan-issue family-route-unit: custom composition removed as drain-cleaning converts to a family member
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/specs/drain-cleaning.yaml plan-issue family-route-unit: custom spec removed as drain-cleaning converts to a family member
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/objective.md plan-issue family-route-unit: objective rewritten onto file transport and the family unit
Test-Change: .claude/hooks/tests/fixtures/schema-spine/fixture-site/src/data/pages/drain-cleaning.json plan-issue family-route-unit: custom data file removed as drain-cleaning converts to a family member
Test-Change: .claude/hooks/tests/fixtures/schema-spine/fixture-site/src/data/services/drain-cleaning.json plan-issue family-route-unit: member data file added in derive-page-data shape
Test-Change: .claude/hooks/tests/fixtures/schema-spine/fixture-site/src/data/services/pipe-repair.json plan-issue family-route-unit: unplanned member data file added

```

## 2026-11-26 check.repair

Repair started at `98f3a55875840b3729ac9896fe2e8dadb67c0e79`. Slot A's F1 and slot B's F1 describe the same Step 3 defect. B takes F1, F4, F5, and F6.

### Handed to A

- **F2** — Correct the scope of the schema branch in the worker-facing library and assembly guidance. The current replay starts with a preseeded file and runs committed pages, so it cannot verify changed authoring instructions for bound and unbound assembly. This needs a product instruction change and evidence that exercises it together with F3.
- **F3** — Make the writer avoid inspecting the facts file, including shell reads, then re-capture the worker on current inputs under the existing grant. Session `0b5be93c` actually read it. The current unchanged recording cannot accept a correction to the worker's instructions. The free replay and transcript read verify different parts of the same criterion.

### Repaired

- **F1** — `4d9a3ddd45` makes prep Step 3 assign and count manifest units. The old family example named its three members in `unit_ids` and counted three. The repaired example assigns `family:services` once and counts one. `check fru-b-prep-shape: 0 implementation/check-fru-b-prep-shape-1795654731498-2308498.log` shows both CLI verbs reject per-member assignments on a family manifest. `check fru-b-f1-step3-example: 0 implementation/check-fru-b-f1-step3-example-1795655122757-2482994.log` parsed the repaired YAML example itself and ran the real `fit` and `create`. Both passed and the second handoff held exactly `family:services`.

- **F4** — `993d1379f5` uses the captured service template shape, 150 member JSON paths, and both composition references for brief criterion 1. The old fixture used a `members` list and a Markdown spec, so it gave no coverage of the emitted data paths. The old complete suite passed despite deliberately dropping family `data_files` in the item copier (`check fru-b-f4-before-drop-paths: 0 implementation/check-fru-b-f4-before-drop-paths-1795655078487-2477514.log`). With the same break the corrected suite failed its data-path assertion, 23/24 (`check fru-b-f4-drop-data-files: 1 implementation/check-fru-b-f4-drop-data-files-1795655184944-2491382.log`). With the copier restored, the planned full lane command passed 24/24 (`check fru-b-f4-lane: 0 implementation/check-fru-b-f4-lane-1795655200576-2497954.log`), and the exact planned criterion 1 command passed (`check fru-b-f4-lane-150: 0 implementation/check-fru-b-f4-lane-150-1795655268168-2511940.log`).

- **F5** — `1b674e6b04` reads member IDs from the captured composition and routes from the same fixture data the Astro replay builds. The existing URL, binding, and graph tests use those routes. The rule for an unplanned route's absent graph now covers all unplanned routes, and criterion 3 keeps its two-member minimum. A scratch-only added member with a data file and neither a route nor binding passed the old replay 37/37 (`check fru-b-f5-before-omitted-member: 0 implementation/check-fru-b-f5-before-omitted-member-1795655094634-2480605.log)). The corrected replay identified both missing artifacts (`check fru-b-f5-after-omitted-member: 1 implementation/check-fru-b-f5-after-omitted-member-1795655241014-2508938.log`). A separate break removing just the pipe-repair binding failed one case, 36/37 (`check fru-b-f5-drop-binding: 1 implementation/check-fru-b-f5-drop-binding-1795655253045-2510158.log`). With inputs restored, the full planned spine command passed 37/37 (`check fru-b-f5-spine: 0 implementation/check-fru-b-f5-spine-1795655271024-2511938.log`).

- **F6** — Trailer-only commit `a94ebed61c` names the existing `inject-schema-facts.test.ts:132` proof for the removed Stage 5 duplicate, as also identified in slot A's review. Both cases omit a bound route from the facts map, run the actual injector, and require `SCHEMA_FACTS_MISSING:<route>`. Disabling only that guard turned the retained case red (`check fru-b-f6-remove-injector-halt: 1 implementation/check-fru-b-f6-remove-injector-halt-1795655261204-2511609.log`). With the guard restored, the injector suite passed 6/6 (`check fru-b-f6-injector: 0 implementation/check-fru-b-f6-injector-1795655267847-2511939.log`).

The temporary breaks were restored before the green runs and commits. Repair head is `a94ebed61c`. B used zero paid launches. The existing worker-stage grant covers the fresh bound-plan capture in F3. For F2 the unbound branch can be checked against the real blueprint inputs and assembly instructions. The handoff requests no new live scope.

## 2026-11-26 check.review after check.fix

Verdict **fix**. Base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`; initial reviewed head `98f3a55875840b3729ac9896fe2e8dadb67c0e79`; B repair head `a94ebed61c`; current reviewed head `d4edc1ec78037706b3091bc2a0eec2e8c2f87ff7`, tree `071fc313d0e08f28b53653751fc2421b8b257a1f`. The base did not change. A's handoff report and receipt name `06cab2607b`, whose tree is identical to the trailer-only head.

- **F1, F4, F5, F6** — B's four repairs are present. The accepted recording still contains both members and their bindings, and the test still derives them from the composition and fixture data. F8 concerns the new binding-proof restriction.
- **F2** — The revised library now distinguishes direct, unbound batch, and bound batch assembly. The advertising-landing-page blueprint has no schema input, and the revised unbound branch leaves its existing structured-data fallback usable. F7 concerns whether the accepted worker replay actually proves the new bound branch.
- **F3** — The accepted `d19a9568-6981-4b21-914d-2d4ef1b5a2be` transcript shows member data and injector-source reads. The worker never opens the seeded graph file. The recorded pages import it at build time. The red baseline shows the earlier real worker's shell glob, and the new exact-lookup and missing-binding breaks both fail when applied to the acceptance recording.

### Fixes introduced by this repair

- **F7 — The new bound-only contract is bypassed by the acceptance capture.** `schema-graph-rendering.md:13–18,31–35` selects the file branch from the schema-plan binding and directs an unbound worker to the generic branch. Real local-business assembly declares that binding in its phase inputs (blueprint lines 211–219, `orchestrator/input-manifest.md:16`). The accepted real session's `schema-spine-test` handoff has no `inputs.schema_recommendations_path`. `capture.ts:460–471` supplies the business input only. The changed fixture objective tells the worker to import the file explicitly, even though the new selection input is absent. The actual acceptance run therefore cannot catch a bound worker taking the fallback. Align the capture handoff with the real branch and use the recorded-output rule for criterion 3. Check the same binding signal at real create and schema-repair dispatch, since the shared CLI envelope at `batch-size-fit.ts:74–79` does not carry it by itself. The current acceptance recording is valid evidence of a worker leaving a seeded file unopened. It is insufficient evidence for the new branch selection.
- **F8 — The repair rejects usable binding records based on presentation.** The new rule in `page-assembly.md:431` imposes one heading and YAML flow form on all page assembly, and `schema-spine.test.ts:217–231` accepts only that flow form. Finalize Step 11 gathers the structured fields and writes `.page-bindings.json`. The real writer checks the five fields in that file. It never sees the log's Markdown. The actual `c4fad43c` session produced all five fields for both members under its binding heading in key=value form. The reviewer extracted those same values and the real writer accepted all routes, while the new checker recognized zero member bindings. Conversely the checker still recognized both IDs with the accepted recording's heading changed, and recognized both when the pipe-repair row lost `sources`, which the real writer refused. The new rule blocks the fixture on form while missing a field its actual consumer needs. This is a criterion 3 proof defect and a change to the generic unbound worker's output contract. Judge the binding's functional fields against the actual consumer contract. The unchanged composition-spine Stage 10 also used the generic worker without this newly prescribed log serialization, so the old schema-only reason does not cover that global instruction change.
- **F9 — Six changed recording paths lack current Test-Change citations.** The three custom page fixture outputs changed at `06cab2607b` and the old `0b5be93c` posttool, pretool and subagentstop captures were removed at `0a65d736c8`. The last-touch-to-head trailer audit finds no exact path for those changes. Existing custom-page trailers cite the earlier capture, while the new acceptance commit and transcript identify `d19a9568` as their source. Add the exact path trailers for the affected output replacements and superseded capture deletions under the locked-test rule.

### Verification

- Receipt `82a5283c-7cee-4a7f-a1ad-c838b44c820d` completed the configured `cheap` check at exit 0 on the reviewed tree. Kept planned commands `check-fru-fix-final-lane-1795656732904-2742748.log` and `check-fru-fix-final-spine-1795656729112-2741661.log` passed 24/24 and 38/38 after the final test and artifact changes. The existing runner commands and case selection remain intact.
- `check-fru-fix-f3-test-red-on-violating-recording-1795655598576-2537982.log` fails on the earlier shell read. `check-fru-fix-break-c3-binding-removal-1795656719021-2741244.log` names the missing pipe-repair binding, and `check-fru-fix-break-c4-exact-lookup-1795656713484-2740295.log` fails the file-mutation propagation assertion. All deliberate breaks were restored before the green proof.
- `check fru-b-recheck-binding-contract: 0 implementation/check-fru-b-recheck-binding-contract-1795656977790-2814898.log` compares the acceptance and prior real logs through the current parser and the real page-map writer, and checks the missing binding in the acceptance handoff. The negative controls were kept outside the worktree.
- The repair reports a five-minute bound per capture and one planned session plus spare. Kept check-end evidence accounts for `d69830cf` (198 seconds, no bindings), `c4fad43c` (176 seconds, complete key=value bindings), and `d19a9568` (174 seconds, accepted YAML bindings). Two dirty-worktree exits happened before launch. Five paid sessions across implementation and repair are accounted for by the two original runs and these three. B used zero paid launches in this review.
- Reference-index and area files carry no conflicting description of the repaired branch. No `AREA.md` or lesson files changed.

### Test-Change audit

The trailers in the earlier entry cover the initial diff, and the repair entry records B's three test citations. A's new read-boundary case and correction cite actual violating and clean transcripts. The narrow parser's citation points to real output, but that output demonstrates F8. The capture refresh and objective citations trace to the recorded sessions, with the missing exact paths listed in F9. The removed old captures end in `01JX9XrN2eZg39cckud7iCyG.json` (pretool and posttool) and `subagentstop-acf695e7be407b236.json`.

```text
d4edc1ec78 family-route-unit: citations for the acceptance recording's remaining paths
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01XgWLi9gK48nNicMpGiJAyq.json check.fix family-route-unit: hook capture of the acceptance session d19a9568 per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_01XgWLi9gK48nNicMpGiJAyq.json check.fix family-route-unit: hook capture of the acceptance session d19a9568 per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-af7d30214b4253dca.json check.fix family-route-unit: hook capture of the acceptance session d19a9568 per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/[...service].astro check.fix family-route-unit: recorded rest route output replacement per the F3 fresh-run trigger

06cab2607b family-route-unit: acceptance worker recording session d19a9568
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json check.fix family-route-unit: recorded capture input replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json check.fix family-route-unit: recorded capture provenance replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/log.md check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/manifest.yaml check.fix family-route-unit: recorded capture input replacement per the F3 fresh-run trigger

d39ea1367d family-route-unit: worker recording session c4fad43c, bindings present in unpinned key=value prose
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json check.fix family-route-unit: recorded capture provenance replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/log.md check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/.build-published.json check.fix family-route-unit: worker verification-build residue captured verbatim with the recording

f0b8caa4bd family-route-unit: pin the binding serialization to one YAML flow mapping
Test-Change: .claude/hooks/tests/schema-spine.test.ts check.fix family-route-unit exception: binding parser narrowed to the contract-pinned serialization, citing the real output variance of captures c806d85e, 0b5be93c and c4fad43c that the unpinned contract produced

0a65d736c8 family-route-unit: worker recording session d69830cf, read boundary clean, bindings missing
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json check.fix family-route-unit: recorded capture input replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json check.fix family-route-unit: recorded capture provenance replacement per the F3 fresh-run trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/log.md check.fix family-route-unit: recorded capture replacement per the F3 fresh-run trigger

83f7b29cc3 family-route-unit: pin bindings to the log body, correct the read scan per-statement
Test-Change: .claude/hooks/tests/schema-spine.test.ts check.fix family-route-unit exception: scanner over-fire corrected per-statement, citing the real transcript of capture d69830cf-1e8f-4544-bd56-39570b6e208c whose legitimate contract research and directory listing are not consumption

b09c038a74 family-route-unit: scope the batch facts-file contract and close the shell-read hole
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/objective.md check.fix family-route-unit F3: capture input rewritten to close the shell-read hole the recorded session 0b5be93c exhibited

513ca91f8b family-route-unit: read-boundary case for criterion 3, red on the current recording
Test-Change: .claude/hooks/tests/schema-spine.test.ts check.fix family-route-unit criterion-3 read boundary case added per B's F3 handoff on the existing schema-spine runner; no existing expectation changed

```

## 2026-11-26 check.repair after the worker re-capture

Repair started at `d4edc1ec78037706b3091bc2a0eec2e8c2f87ff7`. B takes F9.

### Handed to A

- **F7** — Repair the worker-visible schema selection signal and the capture that proves it together. The real batch slot renderer includes the handoff as loaded. The shared batch serializer does not forward the plan binding, and the ordinary create and repair dispatch instructions do not invoke the draft resolver between staging and dispatch. The draft resolver merges phase inputs only when called. The capture currently substitutes the import instruction through its objective. Verify the signal for real create and schema repair, exercise the same bound decision in the planned worker capture, and record the new replay. An existing proof cannot validate that combined product and capture change.
- **F8** — Repair the newly imposed log presentation rule and the binding proof that depends on it together. The existing replay both rejects the actual `c4fad43c` bindings the page-map writer can use and accepts a member missing a required field. Restore a binding contract based on what finalize and the page-map writer consume, then prove that contract through the replay. F7 and F8 share the worker-facing inputs, so the same planned capture can cover both once those inputs are fixed.

### Repaired

- **F9** — Trailer-only commit `b42ca9dc68` cites the three removed hook artifacts from `0b5be93c` and the three custom pages written in `d19a9568`. The previous citation commit covered the incoming hook artifacts and the family route, and missed the outgoing artifacts and custom route replacements. I audited every test and fixture path changed since B's prior repair, from each path's last touch to the selected head, using the installed `testFile` matcher. At `d4edc1ec78` the audit returned 1 with `Changed test/fixture paths 17 with current citations 11`. At `b42ca9dc68` it returned 0 with `Changed test/fixture paths 17 with current citations 17`. The exact path trailers are in `b42ca9dc68`. The queued run-check was canceled before it acquired the repository's land lock, and the pinned Git audit supplied the before and after evidence directly.

The repair head is `b42ca9dc6893e22b04363c919dc21292c79a2bcd`, tree `071fc313d0e08f28b53653751fc2421b8b257a1f`. The tree matches the previous reviewed head, so its targeted replay results and configured-check receipt still cover all existing inputs. B used zero paid launches.

## 2026-11-26 check.review after check.fix round 2

Verdict **fix**. Prior reviewed head `d4edc1ec78`; B repair head `b42ca9dc68`; current head `f21735e5340b12a3d5b77c31cd82ed750f6afa37`, tree `3843481de4700024115254b5dcebf10cc3de150f`. The branch's merge base remains `be02b87fab`. The tracked target has advanced to `93b904c256`; this review covers the unre-based repair delta. The report and configured check receipt name `f1dec62e23`, whose tree matches the trailer-only head.

- **F7** — The manifest binding now reaches the real create and repair handoffs. The new live fixture puts it in the manifest and the accepted `e5e86634-e502-4f18-ad12-b7907c00203a` worker handoff carries it. The objective describes the bound branch conditionally. The transcript shows research in the injector source, and the seeded facts file was left unopened. The worker output imports it at Astro build time. F10 tracks the preflight mismatch introduced by the new passthrough.
- **F8** — The product contract no longer prescribes one Markdown shape. A's four-format probe confirms the parser accepts the real keyed, backticked, YAML-flow, and pipe-table rows. The new functional checks catch absence of a binding and absence of the sources field. F11 remains because the replay does not check the value that maps a finding back to the family.
- **F9** — B's six citations remain in history. F12 concerns artifacts changed again by the new capture.

### Fixes introduced or repeated by this repair

- **F10 — Bound page assembly preflight measures a smaller handoff than create.** `batch-lane.ts:294–312` passes the declared schema plan path to the serializer for create, and repair uses it for its sizing and emission. The standalone `fit` at lines 381–395 drops it when building the sizing fields. Prep Step 4.6 uses this command to decide whether to publish batch assignments. With the real local-business worker context, a bound manifest with one 150-member family and its custom hub, and identical objective, log directory, phase, ID and round, the real CLI returned `fit 0 batch=1 pages=10 size=276527` and `create 1 reason=context-over-limit ... size=276671 pages_needed=11 max_pages=10`. The member paths were padded in scratch to reach the slot boundary. The actual changed schema-path line accounts for the gap. Forward the same manifest input through preflight and prove that the two commands agree on the bound payload. This hits criterion 1 and the prep publication gate. It needs no new worker capture because the emitted worker inputs were already verified.
- **F11 — The new binding proof accepts a wrong repair source.** `schema-spine.test.ts:226–250,653–666` retains a boolean for `sources` and searches the entire log row for `FAMILY_FILE`. Using the real `e5e86634` pipe-repair row, replacing only the source value `src/pages/[...service].astro` with `src/pages/[...service].astro.bak` still passes all of the new binding assertions. The real page-map writer preserves the wrong pathname, and render-coverage requires exact equality with the manifest's output path to identify the repair unit. In the scratch probe the original row matched that owner and the changed row did not. Check the actual list stored in `sources`, including the exact rest-route path, while retaining the existing four real serialization cases. This is the unresolved consumer-facing part of criterion 3/F8. It can use the current recording and an isolated deliberate break.
- **F12 — The same citation gap recurs for three replacement pages.** The last touches on `recordings/worker/output/site/src/pages/contact.astro`, `index.astro`, and `thank-you.astro` are in `9809515933`. None has a path-specific trailer at or after that commit. The earlier F9 trailers cite session `d19a9568`; the three replacements came from `e5e86634`. Add the three exact path trailers and audit the whole last-touch range again.

### Verification

- Receipt `b297b087-6863-402f-98d2-be02f7f57e02` records the configured `cheap` check green on the reviewed tree. The final logs `check-fru-fix2-lane-after-typefix-1795659941625-154749.log` and `check-fru-fix2-final-spine-head-1795659988691-174948.log` report 25/25 and 38/38. The planned runners and cases still run.
- `check-fru-fix2-f7-repro-red-1795657525859-3249210.log` shows the old create handoff without the binding. `check-fru-fix2-break-c3-removal-1795659817587-107719.log` and `check-fru-fix2-break-c4-exact-2-1795659803886-107029.log` fail on the omitted pipe-repair binding and changed lookup respectively. The final green spine uses the restored recording. The four-format evidence is `check-fru-fix2-f8-four-forms-1795659207467-3872071.log`.
- B's two free boundary probes used scratch directories and cleaned them. The run-check wrappers waited for the repository's active land run and were canceled before either started. The direct scratch invocations supplied the quoted CLI and page-map results above.
- `check-fru-fix2-recapture-1795659121495-3784659.log` and timing run `28ffbab2-9de0-4474-9f86-bdffb5179e18` account for one recorded paid session this round, 166 seconds under the reported five-minute limit. The report's “paid session 4 this pass” is read as the fourth repair capture across both passes. There are six logged sessions total, two in implementation and four in repair. The report identifies the preceding empty-session attempt as pre-lease. B launched no sessions.
- No worktree edits, `AREA.md`, or lesson changes in the repair delta. The only whitespace diagnostic is in the recorded Astro-generated declaration.

### Test-Change audit

The current fixture input, objective and expected-field changes cite the earlier counterexamples or the new worker session. The worker outputs and build artifacts trace to the same real run. The last-touch audit found exact citations for 20 of 23 changed test and fixture paths in this delta. F12 lists the three missing paths.

```text
f21735e534 family-route-unit: citations for the acceptance recording's remaining paths
Test-Change: .claude/hooks/tests/schema-spine.test.ts check.fix family-route-unit F8: binding parser extended for the pipe-table serialization session e5e86634 produced, validated against all four real forms in check-fru-fix2-f8-four-forms
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/.astro/content.d.ts check.fix family-route-unit: worker verification-build residue captured verbatim with the recording
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/.astro/types.d.ts check.fix family-route-unit: worker verification-build residue captured verbatim with the recording
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/.build-published.json check.fix family-route-unit: worker verification-build residue captured verbatim with the recording

f1dec62e23 family-route-unit: HandoffFields declares the passthrough field

9809515933 family-route-unit: worker recording session e5e86634, binding-driven branch
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01SLxnH9p1yNcTVi6ewRCcb7.json check.fix family-route-unit: hook capture of the F7/F8 acceptance session e5e86634 per the input change trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_01SLxnH9p1yNcTVi6ewRCcb7.json check.fix family-route-unit: hook capture of the F7/F8 acceptance session e5e86634 per the input change trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-a6908f09ba8d980c8.json check.fix family-route-unit: hook capture of the F7/F8 acceptance session e5e86634 per the input change trigger
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01XgWLi9gK48nNicMpGiJAyq.json check.fix family-route-unit: superseded d19a9568 capture removed by the replacement recording
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_01XgWLi9gK48nNicMpGiJAyq.json check.fix family-route-unit: superseded d19a9568 capture removed by the replacement recording
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-af7d30214b4253dca.json check.fix family-route-unit: superseded d19a9568 capture removed by the replacement recording
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json check.fix family-route-unit: recorded handoff input replacement per the F7 input change
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/manifest.yaml check.fix family-route-unit: recorded capture input replacement per the F7 input change
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json check.fix family-route-unit: recorded capture provenance replacement per the F7 input change
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/log.md check.fix family-route-unit: recorded capture replacement per the F7 input change
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/[...service].astro check.fix family-route-unit: recorded rest route output replacement per the F7 input change
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl check.fix family-route-unit: recorded capture replacement per the F7 input change
Test-Change: .claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json check.fix family-route-unit: recorded capture replacement per the F7 input change

59504cb969 family-route-unit: carry the schema binding to batch workers, revert the format pin
Test-Change: .claude/hooks/tests/schema-spine.test.ts check.fix family-route-unit F7/F8: input-carry assertions extended for the repaired passthrough, binding parser re-based on the real consumer contract citing B's F8 negative controls
Test-Change: .claude/hooks/tests/fixtures/schema-spine/family/objective.md check.fix family-route-unit F7: capture input rewritten to exercise branch selection instead of prescribing the outcome
Test-Change: .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts check.fix family-route-unit F7: capture manifest declares the binding per prep step 4.5

52633bfaf8 family-route-unit: reproduction for the missing schema binding passthrough
Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts check.fix family-route-unit reproduction test for B's F7 finding, red on the head before the fix, citing the real emitted handoff inputs of the fixture create run

```

## 2026-11-26 check.repair after check.fix round 2

Repair started at `f21735e5340b12a3d5b77c31cd82ed750f6afa37`. B takes F11 and F12.

### Handed to A

- **F10** — Carry the schema binding through standalone `fit` and add the proof that would fail without it. The scale case uses an unbound manifest and the bound lane case exercises only create and repair. Neither unchanged case detects the mismatch. The previous boundary probe gives the red scenario for the paired product and proof change. `fit` is a preflight command, so correcting its sizing does not change the recorded worker handoff or require a fresh capture.

### Repaired

- **F11** — `7f158061e0` now parses the actual `sources` list and requires exactly the family rest route among that binding's `src/pages/` paths. The earlier repair checked field presence and searched the whole log row, which let a path ending in `.astro.bak` match. I checked both the table and keyed parser branches and the member assertion. Both branches now extract paths and the test no longer uses the boolean or the substring check. On the old test, changing only the pipe-repair source to `src/pages/[...service].astro.bak` passed 38/38 (`check fru-b-f11-before-wrong-source: 0 implementation/check-fru-b-f11-before-wrong-source-1795660459412-542441.log`). The same break on the corrected test failed the binding assertion alone, 37/38 (`check fru-b-f11-wrong-source: 1 implementation/check-fru-b-f11-wrong-source-1795660516846-565177.log`). The current fixture was restored. The existing runner replayed all 38 cases green (`check fru-b-f11-final-spine: 0 implementation/check-fru-b-f11-final-spine-1795660536229-566898.log)). A direct replay through the same parser confirmed both members' exact paths in the four real capture shapes (`check fru-b-f11-four-binding-forms: 0 implementation/check-fru-b-f11-four-binding-forms-1795660513709-565178.log`).

- **F12** — Trailer-only commit `38dd509c19` cites the real `e5e86634` contact, index, and thank-you replacements. The previous citation pass listed the parser, build records, hook captures and family route but did not enumerate the custom page paths after their last touch. The installed `testFile` matcher and last-touch audit covered the whole delta since `b42ca9dc68`, including fixture removals. Before the commit, 20 of 23 paths had current citations and the audit exited 1. After the commit and again at final B head, all 23 did and it exited 0.

B repair head `7f158061e09405a3d6a9d7c626c3bc5827c9743a`. No recording, worker-facing input, or product change was made in this pass. The changed spine proof ran on the committed head. The lane proof's inputs stay at the tree from the last run. F10 is still open. A can compare the preflight's reported size with the real rendered context of the emitted handoff using the same create-time flags, which avoids a test bound to a fixed page-count threshold. B used zero paid launches.

## 2026-11-26 check.review after check.fix round 3

Verdict **ready**. Prior reviewed head `f21735e534`; B repair head `7f158061e0`; reviewed head `cdf145e6908f2d92d4f8ddc122579616692b86af`, tree `413157bf4798cd1aa74b1f3ccb4d749b8b4d912e`. The merge base remains `be02b87fab`. The tracked target has advanced to `b991cd4870`, so this covers the unre-based repair delta. No new blocking findings or nits.

- **F10** — Standalone `fit` now reads the schema binding from the same manifest loader and passes it to the shared handoff serializer for both overhead and batch sizing. The added test uses equal-length fixture paths and fails before the fix when both reported sizes are 162541. The unchanged command then passes on the repaired code. Kept logs are `check-fru-fix3-f10-repro-red-1795660688205-580093.log` and `check-fru-fix3-f10-green-1795660725046-588052.log`.
- **F11** — The exact-source assertion is intact. The final schema-spine run passed all 38 cases. B's earlier real fixture mutation failed the source assertion alone, and the four real binding shapes still have proof in `check-fru-b-f11-four-binding-forms-1795660513709-565178.log`.
- **F12** — The final last-touch audit using the installed `testFile` matcher reports 23 of 23 changed test and fixture paths with current citations since `b42ca9dc68`. A's only newly touched test path is cited on the F10 reproduction commit.

### Verification

- `check fru-b-f10-emitted-size-parity: 0 implementation/check-fru-b-f10-emitted-size-parity-1795660904406-616028.log` reran real CLI preflight and dispatch with matching flags over the bound 150-member family and its custom hub. Two cases fit in ten pages. Their preflight sizes, 276063 and 276663, matched the verbatim emitted handoffs when placed in the same staging layout for slot rendering, and both retained the binding. Two larger cases produced identical eleven-page refusals in both commands. The two earlier diagnostic attempts assumed a fixed boundary or rendered the emitted file under a different filename. Both assumptions were corrected in the kept passing comparison.
- The full lane and spine runs passed 26/26 and 38/38 in `check-fru-fix3-lane-full-1795660729445-588356.log` and `check-fru-fix3-final-spine-1795660810058-605778.log`. Receipt `e4415bdd-fed3-4425-b168-6e578748cb9b` records exit 0 for the configured `cheap` check on the reviewed head and tree.
- The production change is confined to standalone preflight, so the emitted worker handoff and the accepted recording have the same authoring inputs. No paid launches in this repair or review. No area, index, or lesson changes.

### Test-Change audit

```text
cdf145e690 family-route-unit: fit sizes the handoff create emits

0aaf1a932d family-route-unit: reproduction for fit sizing without the schema binding
Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts check.fix family-route-unit reproduction test for B's F10 finding, red on the head before the fix, citing the equal bound/unbound fit measurements of the fixture runs

```

## 2026-11-26 check.repair after merge conflict

- Merge exit `conflict`, target base `b991cd4870f2139eea0d68577f6c561fe0d4593a`.
- Prior base `be02b87fab`, prior head `cdf145e6908f2d92d4f8ddc122579616692b86af`.
- Resolved head `b6eeb0b805a5a808885bef94f69979bfa83b78d1`, tree `dd2d4d410e2a86f3c7bafa5862fbe9c641c2e57e`.

Git stopped while applying `59504cb969` to `batch-lane.ts`. The new loader return and emitter destructuring retain main's `afterStage` callback for selected writer rewrite state and the leaf's schema plan path. Both values reach `emitHandoffs`. The rebase applied the leaf's preflight sizing change over that resolution and retained all 29 commits. Re-running the retired-lesson check returned `none`. The last-touch audit found current citations for all 40 changed test and fixture paths against the new base.

- `check fru-b-conflict-lane: 0 implementation/check-fru-b-conflict-lane-1795661066173-637566.log` passed 26/26. `check fru-b-conflict-spine: 0 implementation/check-fru-b-conflict-spine-1795661065180-637568.log` passed 38/38.
- `check fru-b-conflict-shared-lane: 0 implementation/check-fru-b-conflict-shared-lane-1795661075153-637567.log` passed 128/128 across rewrite, batch sizing, batch scripts, and slot injection. The selected rewrite test verifies that the callback updates stale record paths while preserving the other outcomes.
- `check fru-b-conflict-fit-parity: 0 implementation/check-fru-b-conflict-fit-parity-1795661063088-637569.log` passed the bound 150-member case on both sides of the page limit. The accepted handoffs matched the preflight sizes, and the refused handoffs produced the same eleven-page error.
- `akrogon verify` approved the resolved tree. Receipt `88ab8ef7-5d84-4e1f-9c2f-adf63aaf6b15`, `check-cheap-1795661108705-645207.log`.
- The rebase changes injected log guidance for script-written outcomes and preserves the existing agent frontmatter fields used by `dev-assemble-batch`. The assembly instructions, handoff input and recorded agent log remain valid for the schema and binding proof. B used zero paid launches.

### Range diff

```text
 1:  d7c912230e =  1:  b78844fb4d family-route-unit: tests and inputs for family units and schema-facts file transport
 2:  dabb85707a =  2:  b309f6b181 family-route-unit: worker contract and prep prose for family units and schema-facts file transport
 3:  21b99bc5f2 !  3:  f43b6f06ef family-route-unit: delete the inline schema-facts transport from batch-lane
    @@ .claude/skills/_shared/scripts/batch-lane.ts: const loadDeclaredBatches = (mAbs:
     -    }
     -  }
      
    -   const items = itemsFor(manifest, dirname(mAbs), outdirRel);
    +   const { items, afterStage } = itemsFor(manifest, mAbs, outdirRel);
        const emitted = batches
     @@ .claude/skills/_shared/scripts/batch-lane.ts: const repair = (args: string[]): number => {
        }
 4:  3f795da4ac =  4:  fa663e964a family-route-unit: correct the spine harness and fixture inputs after the first re-record
 5:  e0adc57e4c =  5:  aa7767710d family-route-unit: worker recording session c806d85e over the family-shape manifest
 6:  1144c5059d =  6:  0158d80221 family-route-unit: final worker recording session 0b5be93c, DONE over blocks-shaped data
 7:  98f3a55875 =  7:  6ad7e501f9 family-route-unit: schema-spine recordings README on the family shape and file transport
 8:  4d9a3ddd45 =  8:  4ff13c9f73 family-route-unit: partition prep by assembly unit
 9:  993d1379f5 =  9:  6dda1972cd family-route-unit: measure the declared 150-member payload
10:  1b674e6b04 = 10:  16e01ffe86 family-route-unit: prove routes and bindings from the composition
11:  a94ebed61c = 11:  b8c2d0922a family-route-unit: cite retained injector refusal test
12:  513ca91f8b = 12:  9a52325a72 family-route-unit: read-boundary case for criterion 3, red on the current recording
13:  b09c038a74 = 13:  dc6cb4a6d6 family-route-unit: scope the batch facts-file contract and close the shell-read hole
14:  83f7b29cc3 = 14:  68636f3607 family-route-unit: pin bindings to the log body, correct the read scan per-statement
15:  0a65d736c8 = 15:  7a53c31e20 family-route-unit: worker recording session d69830cf, read boundary clean, bindings missing
16:  f0b8caa4bd = 16:  9763b2a65d family-route-unit: pin the binding serialization to one YAML flow mapping
17:  d39ea1367d = 17:  35c4dc910f family-route-unit: worker recording session c4fad43c, bindings present in unpinned key=value prose
18:  06cab2607b = 18:  385291db89 family-route-unit: acceptance worker recording session d19a9568
19:  d4edc1ec78 = 19:  61d613eccc family-route-unit: citations for the acceptance recording's remaining paths
20:  b42ca9dc68 = 20:  997cd8abdd family-route-unit: cite six worker recording changes
21:  52633bfaf8 = 21:  0887c61376 family-route-unit: reproduction for the missing schema binding passthrough
22:  59504cb969 ! 22:  5de066c5d8 family-route-unit: carry the schema binding to batch workers, revert the format pin
    @@ .claude/skills/_shared/scripts/batch-lane.ts: const loadDeclaredBatches = (mAbs:
        subject_identity: unknown;
     +  schema_recommendations_path: unknown;
        emitted: { batch_id: unknown; items: Unit[] }[];
    +   afterStage?: () => void;
      } => {
    -   const manifest = loadYaml(mAbs);
     @@ .claude/skills/_shared/scripts/batch-lane.ts: const loadDeclaredBatches = (mAbs: string, aAbs: string, who: string, batchType?
          .filter((b) => batchType === undefined || b.batch_type === batchType)
          .map((b) => ({ batch_id: b.batch_id, items: items(b) }))
          .filter((b) => b.items.length > 0);
    --  return { blueprint, outdirRel, subject_identity: manifest.subject_identity, emitted };
    -+  return { blueprint, outdirRel, subject_identity: manifest.subject_identity, schema_recommendations_path: manifest.schema_recommendations_path, emitted };
    +-  return { blueprint, outdirRel, subject_identity: manifest.subject_identity, emitted, afterStage };
    ++  return {
    ++    blueprint,
    ++    outdirRel,
    ++    subject_identity: manifest.subject_identity,
    ++    schema_recommendations_path: manifest.schema_recommendations_path,
    ++    emitted,
    ++    afterStage,
    ++  };
      };
      
      // create/rewrite shared emit over the published assignments.
    @@ .claude/skills/_shared/scripts/batch-lane.ts: const emitDeclared = (positional:
        mkdirSync(hAbs, { recursive: true });
      
        const objective = readFileSync(absPath(obj), 'utf8');
    --  const { blueprint, outdirRel, subject_identity, emitted } = loadDeclaredBatches(mAbs, aAbs, who, batchType, itemsFor);
    -+  const { blueprint, outdirRel, subject_identity, schema_recommendations_path, emitted } = loadDeclaredBatches(mAbs, aAbs, who, batchType, itemsFor);
    +-  const { blueprint, outdirRel, subject_identity, emitted, afterStage } = loadDeclaredBatches(mAbs, aAbs, who, batchType, itemsFor);
    ++  const { blueprint, outdirRel, subject_identity, schema_recommendations_path, emitted, afterStage } =
    ++    loadDeclaredBatches(mAbs, aAbs, who, batchType, itemsFor);
      
        emitHandoffs({
          batches: emitted,
    @@ .claude/skills/_shared/scripts/batch-lane.ts: const emitDeclared = (positional:
          pool: workerPoolCapacity(skill),
          subject_identity,
     +    schema_recommendations_path,
    +     afterStage,
        });
      };
    - 
     @@ .claude/skills/_shared/scripts/batch-lane.ts: const repair = (args: string[]): number => {
          manifestAbs = outdirAbs + '/manifest.yaml';
        }
23:  9809515933 = 23:  45140450f3 family-route-unit: worker recording session e5e86634, binding-driven branch
24:  f1dec62e23 = 24:  3613fedff4 family-route-unit: HandoffFields declares the passthrough field
25:  f21735e534 = 25:  d3e886d886 family-route-unit: citations for the acceptance recording's remaining paths
26:  38dd509c19 = 26:  9acc9db522 family-route-unit: cite replacement custom page fixtures
27:  7f158061e0 = 27:  97868aa9dd family-route-unit: verify the exact repair source in bindings
28:  0aaf1a932d = 28:  7de2c6bcc5 family-route-unit: reproduction for fit sizing without the schema binding
29:  cdf145e690 = 29:  b6eeb0b805 family-route-unit: fit sizes the handoff create emits
```
