# Slot B review

- Phase `check.review`
- Base `5351fc6f3f095b03762fc1a6a092e3b45156797e` (`origin/main`)
- Reviewed head `42446eb8e892d3de7889eb6bf940dd73d1bbbf1d`
- Verdict `fix`

## Fixes

- **F1. The local checker accepts a single record row for three offices.** `business-facts.ts:263–270` stringifies the supplied names and joins both lists with newlines. A YAML block scalar containing the three actual Buffalo office names produces the same joined string as the three profile rows. The parser then returns one normalized row and the CLI prints `ok`. The live input surface is the coordinates YAML supplied verbatim or rendered by `admin-add-business-records` and checked after Write. The kept CLI run used the committed three-office Buffalo profiles, location lists and one malformed coordinates row. This violates C2 and plan D1/D5. Compare row count and raw names by position, and cover this rejected shape at the CLI boundary. Evidence `implementation/check-occ-review-row-count-1795540720628-2648260.log`.

- **F2. The Buffalo replay lets a service-area route publish geo.** `ia-spine.test.ts:6287` decides which routes require no geo from the generated plan's `bound.template`. The committed page plan already identifies `/locations/buffalo-ny/alden` as `SERVICE-AREA`. In a temp copy I bound that route to a declared `SERVICE-AREA-WITH-GEO` graph and stamped the Buffalo coordinates. The replay passed with the injected geo present, because that template name bypasses the omission assertion and the numeric values match a storefront. C4 and plan note N2 require this test to catch geo on the service-area routes. Use the route type from the input page plan to select the no-geo assertion. Keep the committed capture verbatim. Evidence `implementation/check-occ-review-sab-proof-1795540759419-2649353.log`.

- **F3. The documented coordinates-only recovery repeats the operator confirmation and business-info read.** `halt.md:128` sends a local project that already has `gbp-profiles.yaml` through blueprint record steps 1–5. Steps 2 and 5 at `local-business-website.md:731,734` explicitly request a DataForSEO read and operator confirmation. The new required-file check can now stop a project that has the saved builder inputs and only lacks `office-coordinates.yaml`. The recovery recipe makes that project repeat gathering despite the saved evidence. The committed Buffalo inputs reproduce the missing-file halt, then the existing CLI generates the exact expected record and the local check passes using only those inputs. Document reuse of the saved offices input, responses, lists and confirmation for this recovery path. This preserves the #716 lock and design decisions 1 and 3. Evidence `implementation/check-occ-review-saved-recovery-1795540773704-2650379.log`.

## Verification

- `implementation/check-occ-final-replays-1795540497038-2606785.log` shows 313 pass, 0 fail on the reviewed head. The run includes the full five files named across C1–C4, replacing the earlier partial C3 run on `3916f0ab4c` that was still using the old producer-local recording. The final command expands the earlier stage and name filters and runs those same cases, including the joined-run cases and the worker graph replay. The diff makes no runner configuration change and removes no planned test. The original C1/C2/C3 red runs and the C3 no-geo variant and token-drop deliberate breaks match the plan. F2 records the remaining deliberate break that the Buffalo test misses.
- `implementation/check-cheap-1795540523471-2619887.log` is the kept green configured check for the reviewed head. `implementation/check-occ-stages-2-6-grep-impl-1795539348131-2452775.log` is the passing planned source search. The diff preserves Buffalo's committed business folder, the GBP fixtures and the earlier recorded stages. Stage 1 runs the new local check on a temp copy, as planned.
- On the recorded Buffalo plan, HOME and the sole LOCATION route carry the Buffalo coordinates `42.8754464`, `-78.8559144`. The log identifies Buffalo as the office whose address the organization carries and the only office named by a route in that page plan. All 16 SERVICE-AREA bindings use graphs without geo. The producer-local log records Harrison's null row and all four route bindings omit geo. The worker consumes the updated producer-local plan. The chosen HOME office is supported by that recorded input and rationale.
- The three planned capture receipts and corresponding metadata agree on one Claude session each. Producer-local `60495479-b908-4029-bf31-e04aeacae9f5` took 348 s, worker `e5dce6d7-1774-48b4-a405-e41e4e83a46b` took 157 s, and Buffalo `ba42d651-ac8f-41ef-817d-7696695598b3` took 390 s at $2.31. The schema-spine driver records no costs for the first two. The standing grant lists these operations, and the drivers take no n/m budget arguments. Capture logs `implementation/check-occ-rec-producer-local-1795539752242-2467991.log`, `implementation/check-occ-rec-worker-1795539942750-2515756.log`, `implementation/check-occ-rec-buffalo-1795540354510-2529457.log`.
- `docs/reference-index.md` resolves to `.claude/skills/AREA.md`. A path listing from the worktree resolved its source pointers, including all four scripts on the business records line. The `facts/` pointers there refer to project records. Reviewed the local blueprint, halt recovery, records skill, schema planner, kit, rendering contract, and the two recording READMEs. F3 records the recovery gap.

## Test-Change trailers

Reviewed `origin/main..HEAD` against `src/test-files.ts`. All listed paths below match its test-path rule. `49a2113267` cites the binding result for each existing test input change. `42446eb8e8` cites the actual capture for each path touched by re-recording, including removed and added capture files. The two new coordinate seed fixtures are planning-era additions with no previous expectation.

### Planning commit `49a2113267`

- `Test-Change: .claude/hooks/tests/ia-spine.test.ts adds the criterion 1 coordinates and builder byte-identity cases and the criterion 4 recorded Buffalo plan case; design 7 requires the Buffalo local checks (records, trust build, trust-check loop) to run on temp copies holding facts/office-coordinates.yaml, so those three move to withCoordinates copies with no expectation changed`
- `Test-Change: .claude/hooks/tests/schema-spine.test.ts adds the criterion 3 hand-plan injector and gate case and the criterion 4 producer-local no-geo case; no existing expectation changed`
- `Test-Change: .claude/hooks/tests/business-facts-check.test.ts adds the criterion 2 parser refusal and script stop cases; design 5 makes the record required on the local route, so the four local pass cases gain a matching facts/office-coordinates.yaml with no expectation changed`
- `Test-Change: .claude/hooks/tests/business-record-lane.test.ts design 3 and 5: the local check halts until facts/office-coordinates.yaml exists and halt.md names both records, so the lane case declares and writes the second record and expects the halt for it`
- `Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts design 7 stages office-coordinates.yaml into the seo-planning case inputs; adds the Buffalo staged entry`
- `Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md design 7: stage 7 Buffalo inputs and re-record trigger name buffalo/office-coordinates.yaml`

### Capture trailer commit `42446eb8e8`

Each path below has a `Test-Change:` trailer citing the real `occ-rec-buffalo` capture under design decision 8. The worker capture also cites plan D13.

- `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/handoff.json`
- `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/meta.json`
- `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/log.md`
- `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/meta-mapping.md`
- `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/output/schema-recommendations.md`
- `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/session.json`
- `.claude/hooks/tests/fixtures/ia-spine/seo-planning/buffalo/transcript-child.jsonl`

Each path below has a `Test-Change:` trailer citing the real `occ-rec-producer-local` capture under design decision 8. The worker capture also cites plan D13.

- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/posttool-toolu_0199tMkSHkqpjqTHb6UXZrnj.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/posttool-toolu_01CSKJJKTYiUbJHnMXF9UdcJ.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/pretool-toolu_0199tMkSHkqpjqTHb6UXZrnj.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/pretool-toolu_01CSKJJKTYiUbJHnMXF9UdcJ.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/subagentstop-a6986a167052bca7b.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/captures/subagentstop-acf3e6a8e81d3aabb.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/handoff.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/meta.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/log.md`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/schema-recommendations.md`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/session.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/transcript-child.jsonl`

Each path below has a `Test-Change:` trailer citing the real `occ-rec-worker` capture under design decision 8. The worker capture also cites plan D13.

- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_019FHEFLtDq6wfna19VLm5ED.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/posttool-toolu_01D6QwzSngzkJzVhLRifqTFG.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_019FHEFLtDq6wfna19VLm5ED.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/pretool-toolu_01D6QwzSngzkJzVhLRifqTFG.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-a03dc3767a2f57990.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/captures/subagentstop-a586a1f3e391f41ef.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/manifest.yaml`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/inputs/schema-recommendations.md`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/meta.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/build-origin.cjs`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/contact.astro`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/index.astro`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/services/drain-cleaning.astro`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/pages/thank-you.astro`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/utils/section-content.ts`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/session.json`
- `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/transcript-child.jsonl`

## 2026-11-24 check.repair

Repaired head `4db74eb3d7a83207655836ebd9b9613085b36d80`. Reviewed both initial records and routed F1 before editing.

- **F2 repaired in `6f8111f1875e82a4d71db344ecc7c4e76d5f732d`.** Criterion 4 and plan note N2 take service-area route types from the recorded Buffalo input page plan. The same ia-spine case now selects the no-geo assertion from `entry.type` instead of `bound.template`. The old test passed with geo injected for Alden under a different template name (`implementation/check-occ-review-sab-proof-1795540759419-2649353.log`). The same deliberate break fails the corrected test on Alden's geo assertion (`implementation/check-occ-repair-sab-proof-break-1795540916875-2663121.log`). The corrected test passes on the intact capture in the full replay below.
- **F3 repaired in `4db74eb3d7a83207655836ebd9b9613085b36d80`.** The old halt text directed both cases to “run record steps 1-5,” including the business-info read and operator confirmation. The revised text says “For a coordinates-only halt, reuse the saved offices input, its `business-info` responses, both location lists and the confirmation file if the build used one.” It sends the successful builder output through the existing create-only lane. The before/after command observation in `implementation/check-occ-review-saved-recovery-1795540773704-2650379.log` shows the missing-file halt, exact regenerated Buffalo record and passing local check with the saved inputs. The lane replay also passed on the revised docs.

Full criterion replay on the repaired head ran the same five test files and all 313 cases passed (`implementation/check-occ-repair-replays-1795540980148-2664479.log`). The replay includes the corrected Buffalo geo assertion, joined-run cases, worker graphs and local records lane. No model-facing capture inputs changed, so the three recordings retain their evidence. This handoff uses the `check.fix` path, which does not require a new configured verification receipt.

### Handed to A

- **F1.** The parser fix and its red-first CLI regression go together to A. The existing omission test expects a shorter list with different joined text and stays green with the delimiter bug. Use the committed Buffalo profiles and the one-row multiline-name reproduction from `implementation/check-occ-review-row-count-1795540720628-2648260.log` to reject the mismatch. C2 and plan D1/D5 require exact row count and office names in order.

## 2026-11-24 check.review after repair

- Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`
- Prior reviewed head `42446eb8e892d3de7889eb6bf940dd73d1bbbf1d`
- Reviewed head `3578d4e6feaf8b32095c1a2ff733e2a68a6c6138`
- Verdict `ready`

The range-diff shows the seven original commits and four repair commits. Slot A's change from `4db74eb3d7` adds only the F1 regression case and parser fix.

- **F1 closed.** `3578d4e6fe` requires matching row counts and compares the raw name at each position with the parsed profiles. The new CLI case in `957ae31ea0` failed before the fix because the malformed record returned 0, then passed after the fix. Read the red and green logs `implementation/check-occ-f1-repro-red-1795541028947-2682268.log` and `implementation/check-occ-f1-fix-green-1795541042137-2683628.log`. My CLI replay on the original three-office Buffalo input confirmed the malformed one-row record exits 1 with a rebuild diagnostic and the valid three-row record passes. Evidence `implementation/check-occ-recheck-row-count-1795541163212-2721967.log`.
- **F2 closed.** The corrected Buffalo assertion runs and passes on the reviewed head. Its deliberate-break evidence remains in the repair entry above.
- **F3 closed.** The saved-input recovery text remains in place and the business-record lane replay passes on the reviewed head. The records skill still documents the exact row count and order.

The five planned suites ran after the parser and test changes and passed 314 cases (`implementation/check-occ-fix-replays-1795541085874-2687465.log`). The configured `cheap` check was green on this head (`implementation/check-cheap-1795541110279-2702366.log`). The diff changes no runner configuration or capture input.

`957ae31ea0` carries `Test-Change: .claude/hooks/tests/business-facts-check.test.ts adds the F1 reproduction case (one row whose name joins every office, from review-B F1 and implementation/check-occ-review-row-count-1795540720628-2648260.log); no existing expectation changed`. The cited run reproduces the same parser defect on the real Buffalo saved profiles.

## 2026-11-24 check.repair after red merge

- Merge exit `red`, verification run `a3174b1e-00fc-43c1-900d-ec43704f07e0`, rejected top `3578d4e6feaf8b32095c1a2ff733e2a68a6c6138`.
- The state supplied no refusal, base or base-verdict fields. The run receipt identifies patch base `5351fc6f3f095b03762fc1a6a092e3b45156797e`. The full `bun run framework:verify` and its named-failure rerun both recorded the same byte-port test failing at the worker recording checksum. Read both kept logs with `akrogon log` (`implementation/check-verify-1795541589138-2724126.log` and `implementation/check-verify-1795541589267-2724126.log`).
- **F4 repaired in `4055186fd75299694419d32b64f1521391346843`.** The failure came from this leaf. The worker re-capture required by design decision 8 replaced `recordings/worker/output/site/src/utils/section-content.ts` in `17a17cbb5c`. The byte guard in `section-reader.test.ts` still named the earlier capture's SHA-256. The earlier value `4b189a378c0eabd34144241d921c6bc48d740b080a8fb25b7697861d83a4e550` matches the recorded file at the patch base. The new value `ec8cd8903c3f63a7c424e9c6ab87c8c83b0e75401bfc92c62f218281d9bf082e` matches both the blob in the capture commit and the current fixture. The worker receipt `implementation/check-occ-rec-worker-1795539942750-2515756.log` and metadata identify session `e5dce6d7-1774-48b4-a405-e41e4e83a46b`. The expectation correction keeps both fixture-copy checks and the exact digest comparison.
- All three runs used `bun run test:section-reader` with the same 12 cases. The rejected head produced 11 pass and 1 fail (`implementation/check-occ-merge-section-reader-red-1795541659957-3089754.log`). The corrected expectation produced 12 pass (`implementation/check-occ-merge-section-reader-green-1795541679728-3091028.log`). Substituting the prior capture's bytes in a scratch copy failed the corrected checksum assertion (`implementation/check-occ-merge-section-reader-break-1795541679779-3091029.log`).
- The five criterion suites retain their 314-pass result. The checksum constant is the sole change and is used only by the section-reader suite. `akrogon verify` passed on the committed repair in run `97d7e9f5-a169-41b8-b25d-b4b5ca187560` (`implementation/check-cheap-1795541716938-3092827.log`).
