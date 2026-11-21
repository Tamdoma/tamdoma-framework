# Slot B review — checker-command

- Phase: `check.review`
- Base and target: `008cc396383522df9389de72bd87e676183e1326` (`origin/main`)
- Reviewed head: `e2d7f119c3f647e1e052e22f29c2392a6a92d46e`
- Verdict: `fix`

## Fixes

### F1. The normal finalize handoff omits required checker inputs

The website and advertising landing blueprints both dispatch the `data-extraction-finalize` route. Its first subroutine is `finalize/completion-check.md`, whose input manifest has only `manifest_path` and `output_path`. That first manifest controls both input drafting and admission (`.claude/hooks/infrastructure/subroutine-registry.ts:294`, `handoff-resolver.ts:1138`). Adding fields to the last subroutine, `finalize/coverage.md:24`, does not cause the normal draft to bind them. A draft using the production blueprint phases and existing manifest and output bindings reports `RESOLVED` on both routes while carrying none of `component_map`, `writer_content_path`, `composition_maps_path` or `landing_copy_path`. The offer draft includes its bound `offer_slug`. The worker still has to find or invent the missing arguments to execute Step 4. This fails the brief's no-invented-input outcome and D5. See `implementation/check-checker-command-review-b-finalize-bindings-1795247812689-2045344.log`.

### F2. The fixture suite does not prove either documented invocation

Done-criterion 1 requires the documented commands to pass on the mixed and offer fixtures. The suite uses the fixture root as the mixed component root and `output/src/offers/offer-a` as the offer component root. Both maps include a `components/` prefix that works only with those substituted roots. The suite also omits the website command's `--secondary` because `mixed-cohort/fixture.json` declares no list. Running the documented arguments on both checked-in fixtures, with the normal temporary path substitutions and a valid empty website secondary list as specified by the list producer, returns `props-unavailable` on both and exits 1. The existing runner can cover this with fixture data and bindings that match Step 4, including the website's declared list. See `implementation/check-checker-command-review-b-documented-1795247702158-2002140.log`, `coverage.md:101` and `:107`, `verify-check-extracted-entries-fixtures.ts:119-143`, and `design-create-compositions/subroutines/finalize/composition-validator.md:102`.

### F3. Page-assembly evidence can satisfy the extraction log check

`check-extracted-entries.js:895-928` loads every request's log by unit ID and treats a unit mentioned by any of them as logged. The real Buffalo store at `61909e327:website/unit-outcomes.json` contains both `development-data-extraction` and `development-page-assembly` requests and both contain `homepage`. When finalizing on a tree with a retained assembly result and no usable extraction log for that unit, the assembly log can hide the missing extraction evidence. In the mixed case the checker reports `homepage missing-unit` with no outcome, then exits 0 when given the recorded Buffalo assembly log for `homepage` as its only outcome log. This violates the brief's requirement to resolve each unit's extraction batch log and D2's intended evidence. Keep the check scoped to extraction and cover the co-located requests case. See `implementation/check-checker-command-review-b-log-source-1795247726468-2009030.log`.

### F4. An explicit batch log no longer controls the log verdict

D2 keeps `--log` as an explicit override, and the source Buffalo checker command at `61909e327` used that flag against the website manifest, whose outcome store was already beside it. The new checker reads outcomes first and appends the explicit file at `check-extracted-entries.js:913-915`. A caller can supply the wrong batch log and still get a pass from stored matches. The mixed fixture with complete outcomes exits 0 when passed the real Buffalo extraction batch 1 log, which does not include the recorded homepage. The prior single-log check would report homepage missing. The explicit-log contract needs a case with an outcome store present, since the existing legacy fixtures only test the no-store case. See `implementation/check-checker-command-review-b-log-source-1795247726468-2009030.log`.

## Verification

- Planned command `bun run test:check-extracted-entries` ran on the reviewed head and passed all 37 fixture directories, including both new cases, with no filtering. `implementation/check-checker-command-review-b-suite-1795247633328-1977608.log`.
- Planned pre-fix run recorded both new cases red at the missing CLI inputs and the existing cases green. `implementation/check-checker-command-red-final-1795247129503-1565887.log`.
- Configured `cheap` check exited 0 in receipt `47f1c8bb-8208-43e5-9a57-3e6693daf9f2` at `89669c7abb`. The citation-only head has the same tree `18cd933376550cdb3918a3d706a7da1282dcf49d`. `implementation/check-cheap-1795247522595-1943660.log`.
- `git diff --check` passed. No `AREA.md` changed. Reviewed the reference index, skills entry, `coverage.md`, extraction and composition prep, and finalize handoff docs.
- No proof-command correction or planned-test bypass found. No grants or paid activity for this leaf. Diagnostics invoked local scripts and read recorded Buffalo evidence without editing the consumer repo.

## Test-Change trailers

Paths below use `.claude/skills/dev-build-astro/` as the prefix. The `src/test-files.ts` rule matches the `test/` paths. The runner is outside that pattern, but its trailers were reviewed because it executes the proof. The leaf changes no pre-existing fixture expectation from the target.

| Commit | Cited path | Judgment |
| --- | --- | --- |
| `ab1c99fc2f` | `scripts/verify-check-extracted-entries-fixtures.ts` | D6 and the brief justify the additional fixture inputs. Existing cases still run. |
| `c50b1290aa` | `test/check-extracted-entries/mixed-cohort/fixture.json,` and `test/check-extracted-entries/offer-census/fixture.json` | The combined trailer does not cite either exact path with a reason. The later exact citations cover the actual changes. |
| `89669c7abb` | `scripts/verify-check-extracted-entries-fixtures.ts` | Bare path. The commit and prior cheap log substantiate the slug narrowing for TS2345, with no expectation change. D6 also has a reasoned citation. |
| `e2d7f119c3` | `scripts/verify-check-extracted-entries-fixtures.ts` | D6 justifies census and outcome arguments and the asset-root field. The claim of matching the documented commands is incomplete (F2). |
| `e2d7f119c3` | `test/check-extracted-entries/mixed-cohort/fixture.json` | D5 and the brief justify setting the asset root to the Astro project in both runs. |
| `e2d7f119c3` | `test/check-extracted-entries/mixed-cohort/output-missing-media/src/data/services/sanitation.json` | D7's named failure requires valid sanitation data so the missing outcome is independently visible. The added gallery matches the shared composition. |
| `e2d7f119c3` | `test/check-extracted-entries/mixed-cohort/output/src/data/services/sanitation.json` | The same D7 template and brief's passing case require the gallery in the valid control. |
| `e2d7f119c3` | `test/check-extracted-entries/mixed-cohort/writer/services-electrical.md` | The shared binding reader's file-source contract accepts `/public/`. This keeps the writer input valid while the extracted data still exercises `/media/`. |
| `e2d7f119c3` | `test/check-extracted-entries/mixed-cohort/writer/services-plumbing.md` | Same binding-reader source contract. The extracted-data missing-media test still exercises `/media/missing.png`. |
| `e2d7f119c3` | `test/check-extracted-entries/mixed-cohort/writer/services-sanitation.md` | The shared template names the gallery section; the writer fixture supplies the source for the matching data. |
| `e2d7f119c3` | `test/check-extracted-entries/offer-census/fixture.json` | The brief and D5 justify the Astro asset root; this citation does not establish the component-root proof in F2. |
| `e2d7f119c3` | `test/check-extracted-entries/mixed-cohort/output-missing-media/public/media/sanitation.png` | The sanitation data references this path. Keeping it available isolates the requested missing plumbing media and missing sanitation log. |
| `e2d7f119c3` | `test/check-extracted-entries/mixed-cohort/output/public/media/sanitation.png` | The sanitation data references this path. The passing control requires it to exist. |

## check.repair — 2026-11-21

Repaired head `75d2b67893b5e06eb0b0ad095326a92dbd68a9f7`.

- **F1** Bind the checker inputs in the first subroutine's receiving manifest. Both production blueprint variants now draft the required inputs. Reproduction `37c57abb3`, fix `36d18675b`, and required test handoff ID `75d2b6789`. The resolver test went red with three required website fields absent, then passed for both the website and the offer. `implementation/check-checker-command-f1-red-1795247976763-2074063.log`, exit 1. `implementation/check-checker-command-f1-green-1795248006973-2079406.log`, exit 0.
- **F3** Read outcomes from `development-data-extraction` requests, the phase used by the production extraction blueprints and captured in the Buffalo store. Reproduction `8ede2a655`, fix `45f35eec2`, assembly log citation `b283b87f6`. With the retained assembly record, the missing extraction finding disappeared before the fix. The same fixture reports it after the fix. `implementation/check-checker-command-f3-red-1795248048443-2082365.log`, exit 1. `implementation/check-checker-command-f3-green-1795248076219-2098169.log`, exit 0.
- **F4** Use the explicit batch log as the sole log source when supplied. Reproduction `17346cf85`, fix `683807f68`. With complete outcomes beside the manifest, the wrong explicit batch log previously passed. The regression now reports both units absent from that log. `implementation/check-checker-command-f4-red-1795248095319-2101635.log`, exit 1. `implementation/check-checker-command-f4-green-1795248123614-2104300.log`, exit 0.

At the repaired head, the planned checker suite passed all 37 fixtures, the handoff resolver suite passed all 139 tests, and the hook typecheck passed. `implementation/check-checker-command-repair-final-suite-1795248172046-2122921.log`, `implementation/check-checker-command-repair-final-handoff-1795248165699-2122941.log`, and `implementation/check-checker-command-repair-final-hook-types-1795248171641-2122931.log`, all exit 0. The planned suite still has the F2 invocation mismatch.

### Handed to A

- **F2** Done-criterion 1 needs the existing `bun run test:check-extracted-entries` runner and the mixed and offer cases to exercise the documented component roots and the website's `--secondary <composition_maps_path>/_secondary-units.txt`. Align the fixture paths and component-map entries with those roots, then rerun the website pass and missing-media cases and the offer census cases. This corrects the acceptance proof using the existing runner. Keep the F3 assembly record and the F4 explicit-log regression.

## check.review re-check — 2026-11-21

- Base: `008cc396383522df9389de72bd87e676183e1326`
- Repair diff: `75d2b67893b5e06eb0b0ad095326a92dbd68a9f7..28e9fc061cd878f92164e78990fa5bf4082b4d6c`. The base did not change.
- Reviewed head: `28e9fc061cd878f92164e78990fa5bf4082b4d6c`
- Verdict: `fix`

**F2 remains open for the website command.** The component roots now match both documented commands, and the documented offer command passes. The mixed fixture sets `secondary: "_secondary-units.txt"`, so the runner passes the list at the fixture root. Its manifest places the actual maps under `compositions/custom/` and `compositions/templates/`. The composition validator writes the list at the composition output root (composition-validator.md:102), and coverage.md:101 binds `--secondary <composition_maps_path>/_secondary-units.txt` to that directory. The documented command against the repaired fixture therefore exits 1 with `INVALID_INPUT: --secondary not found`. Moving the existing list under `compositions/` in a temporary copy makes that same website command pass. This still blocks done-criterion 1. Move the checked-in list there and set `secondary` to `compositions/_secondary-units.txt`. See `implementation/check-checker-command-f2-recheck-documented-1795248372148-2153851.log`.

F1's handoff files, F3's assembly outcome and F4's explicit log case remain in place. The repaired runner keeps the earlier assertions. The planned unfiltered suite passed all 37 fixtures in `implementation/check-checker-command-f2-suite-1795248256893-2130826.log`, with the list still bound at the fixture root. Configured `cheap` passed at the reviewed head in receipt `fb5c7568-57ca-4135-85d6-9b6228f98c64`, log `implementation/check-cheap-1795248299088-2133784.log`. `git diff --check` passed. No documented behavior changed and no `AREA.md` changed. No paid or covered activity.

The `28e9fc061c` Test-Change trailers cite F2. The runner override, both fixture configs, both component maps, and the removal and addition of the mixed component stubs are justified by the documented component roots. The four mixed stub destinations preserve the same source content across the two output trees. The offer stub path `offer-census/components/landing-hero.astro` is a surplus citation for this commit because the two offer stubs were already in their output trees. The new list citation establishes file presence. Its location and the mixed config's binding still disagree with the source contract as detailed in F2.

## check.repair — 2026-11-21, second pass

**F2 fixed in `c7d484f4de80ef142e972b27d700d84084d937ec`.** The earlier repair aligned the component roots but treated passing the `--secondary` flag as sufficient even though its file sat above the composition maps. The mixed fixture now keeps the list in `compositions/` and binds that path, matching the composition validator and coverage Step 4. The runner, existing cases and assertions stayed the same.

Searched every secondary-list reference in the checker fixture suite and traced the current website and offer invocations. The other two list bindings, `landing-full` and `producer-routing`, are legacy direct checker cases with explicit list paths. The offer command gets secondary IDs from its census. No other fixture models the documented website list at the wrong artifact root.

The same direct invocation check exited 1 on `28e9fc061c` because the documented path was absent, then exited 0 on the repaired head. The website and offer passing cases succeeded. The website negative case named both the missing media and the missing extraction log. `implementation/check-checker-command-f2-layout-red-1795248461680-2160191.log` and `implementation/check-checker-command-f2-layout-green-1795248482954-2161879.log`.

The planned `bun run test:check-extracted-entries` passed all 37 fixtures at `c7d484f4d`. `implementation/check-checker-command-f2-layout-suite-1795248493874-2161874.log`. `akrogon verify` passed the configured `cheap` check at the same head, receipt `8909d7bc-2f39-43d8-899f-47c8925d32ac`. `implementation/check-cheap-1795248521006-2168001.log`. `git diff --check` passed. All findings are resolved.

## merge — 2026-11-21

- Attempt: `d9886258-0952-415a-85ba-b2f2247d8abb` (solo).
- Prior base and reviewed head: `008cc396383522df9389de72bd87e676183e1326` and `c7d484f4de80ef142e972b27d700d84084d937ec`.
- Target and resolved head: `f83fcb082f423a647198da6584b41e1e3463d829` and `35a4fd0d442ec00b3dfa86194371291f449172d2`.
- The Step 4 conflict in `coverage.md` kept main's required-field rule link and this leaf's website and offer commands, including their list and path binding. The range diff compares `008cc396383522df9389de72bd87e676183e1326..c7d484f4de80ef142e972b27d700d84084d937ec` with `f83fcb082f423a647198da6584b41e1e3463d829..35a4fd0d442ec00b3dfa86194371291f449172d2`. It shows that conflict resolution and the adjacent import context in the checker. The other 13 commits match. `implementation/check-checker-command-merge-range-1795268558386-243588.log`.
- Retired-lesson reconciliation reported no removals. `implementation/check-checker-command-merge-retired-lessons-1795268552848-243382.log`. `git diff --check` passed.

### Merge verification outcome

`akrogon verify --attempt d9886258-0952-415a-85ba-b2f2247d8abb` exited 1 on the rebased head `35a4fd0d442ec00b3dfa86194371291f449172d2` at base `f83fcb082f423a647198da6584b41e1e3463d829`. Receipt `a48a68bc-ab6d-4351-ac9f-384f1e7e83ed` records setup passing and the configured command `bun run framework:verify` exiting 1. The cheap stage and the planned extraction-checker fixtures passed. The core stage exited 1 with one failing test in the receipt. `implementation/check-verify-1795269329634-243983.log`.

**F1 merge blocker.** The failing test is `input-manifest-vocabulary > live subroutine manifests carry no unlisted required-vs-optional conflicts`. It reports `New subroutine-required keys the owning skill marks optional` for `component_map` and `offer_slug` in both `dev-build-astro/finalize/completion-check` and `dev-build-astro/finalize/coverage`. The leaf's F1 repair declared these required for finalize while the parent declares them optional-only. This is caused by the leaf's manifest changes, so a known-red retry does not apply. Making both keys required at the parent without further changes would invalidate the test's existing entries for other subroutines. Handed to slot A to bring the declarations and existing checks into agreement while preserving the actual website and offer bindings.

Narrow reproduction in the same worktree: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts --test-name-pattern 'live subroutine manifests carry no unlisted required-vs-optional conflicts'`. Rerun the handoff resolver case for both finalize routes and the planned checker suite after the repair.

## check.review after merge repair — 2026-11-21

- Base: `f83fcb082f423a647198da6584b41e1e3463d829`. The branch did not refresh during the repair.
- Reviewed repair: `35a4fd0d442ec00b3dfa86194371291f449172d2..4645c3612a13abbf51fccb9dea6740b954756122`.
- Verdict: `ready`.

**F1 verified.** The advertising landing-page blueprint already binds `offer_slug` for each run. The parent manifest now declares that requirement for the two names of the blueprint. The whole-build path can produce its own component map during mockup analysis, while the finalize route consumes its completed map by path. The two scoped catalog entries represent those distinct routes and leave the vocabulary check in place. The two removed `offer_slug` entries were stale after the parent declaration changed. The `4645c3612a` trailer for `.claude/hooks/tests/validate-handoff-schema.test.ts` is supported by the advertising landing blueprint binding, the mockup-analysis output, and the finalize receiving manifest. No other test paths changed in the repair.

Slot B ran the same focused vocabulary test on both commits. It reproduced the four merge failures on `35a4fd0d44` and passed on `4645c3612a`. The implementation report now links the original merge failure and both focused runs, with exact arguments, heads and base. A's full manifest schema suite passed 299 tests, the handoff resolver passed 139 including both finalize bindings, and the unfiltered planned checker suite passed all 51 fixtures on the repaired tree. `implementation/check-checker-command-vocab-full-1795269470002-717662.log`, `implementation/check-checker-command-handoff-1795269496683-732563.log`, and `implementation/check-checker-command-suite-final-1795269513288-746194.log`. The configured cheap check passed on `4645c3612a`, receipt `b98ae330-bdb6-4663-85a0-567d57286ef5`. `git diff --check` passed. No changes to the checker, fixture bindings or prior F2–F4 repairs.

## merge — 2026-11-21, applied rebase

- Attempt `015652ef-676e-4483-aca3-a775010479e9`. Base `6c41df5204dd4388ce05b8d054e482157a3a467c` and tested head `c09695a0f496cd044b4cac341071a7f610466e5a`.
- `akrogon verify --attempt 015652ef-676e-4483-aca3-a775010479e9` ran `bun run framework:verify`, exit 1, receipt `1628d705-2ab8-4822-be96-36d56e85678d`. The configured cheap stage, original manifest-vocabulary regression and planned checker fixtures passed. One core test failed. `implementation/check-verify-1795279335140-1014345.log`.

**F5. A single-variant test rejects the valid offer input declaration.** In `.claude/hooks/tests/producer-consumer-bindings.test.ts:746`, the guard rejects the dead `subroutines` and `target` condition keys. Its extra count assertion at line 758 expects one `dev-build-astro` variant even when all variants key on blueprint. The reviewed F1 repair adds the advertising landing-page variant for `offer_slug`, which that shipped blueprint already binds as its project identity. The guard reaches the count assertion and reports `Expected: 1 / Received: 2`. This has a direct cause in the leaf diff, so a known-red retry does not apply. Slot A owns the test expectation correction. Preserve the guard against dead condition keys and coverage of the existing website variant, and account for the valid landing blueprint variant without requiring a fixed total.

Narrow reproduction on the tested head: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/producer-consumer-bindings.test.ts --test-name-pattern 'live: the four skills carry no variant keyed on subroutines or target'`, exit 1 with the same count failure. `implementation/check-checker-command-merge-blueprint-variant-count-1795279389915-1440529.log`.

## check.review after F5 merge repair — 2026-11-21

- Base: `6c41df5204dd4388ce05b8d054e482157a3a467c`. The branch did not refresh.
- Reviewed repair: `c09695a0f496cd044b4cac341071a7f610466e5a..8d86482f6e1d6105cd7ec58ff422f9471dff202d`.
- Verdict: `ready`.

**F5 verified.** Each live variant still goes through the forbidden-condition check. The test also requires the real website blueprint variant and validates the blueprint condition on each `dev-build-astro` variant. The fixed total rejected the live landing blueprint's `offer_slug` declaration even though its condition is valid. That shipped binding and the previous merge receipt support the `8d86482f6` Test-Change trailer for `.claude/hooks/tests/producer-consumer-bindings.test.ts`. The repair changes only that file.

The original merge log and the narrow rejected-head log show the same count failure. The same narrow command passed on committed head `8d86482f6`, and slot A's full file run passed 26 tests. Exact commands, arguments, heads, base, and log paths are now in the F5 implementation report supplement. The configured cheap check passed at the repaired head, receipt `4ff2eb64-1fab-47a4-9e63-408e438dff67` (`implementation/check-cheap-1795279489746-1459247.log`). The last full merge run passed the manifest vocabulary test and planned checker fixtures, and the repair touches none of their inputs. `git diff --check` passed. No paid or covered activity.
