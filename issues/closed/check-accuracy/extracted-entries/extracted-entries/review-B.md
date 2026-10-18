# Review B: extracted-entries

Date: 2026-10-18. Phase: check.review. Verdict: **fix**.

Base: `9b83da420e2fe7f48f7caf998158fcc6227769bb`.
Reviewed head: `7004dbf19eea11599b96a7b4fb2123415a50f880`.

Initial blind review of the entire leaf diff. Debate is disabled, so no positions/rebuttal artifacts were expected. No peer review was read. No code or tests changed, and no commits were made.

## Fixes

### F1: Secondary data without meta passes the extraction contract

Location: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:656–665`.

The new secondary branch validates only `content`. Its real consumer, `subroutines/phases/page-assembly.md:365–375`, imports the secondary JSON and evaluates `data.meta.title` in `ProseLayout`. Missing `meta` therefore breaks secondary page assembly after this check approves the data. This violates brief criterion 2, which requires secondary units to be checked against their own extraction contract and missing secondary data to fail. The implementation report acknowledges this omission, but the brief and live consumer do not exclude metadata.

Reproduction: copy `landing-full`, remove only `meta` from `data/privacy-policy.json`, then run the checker from the copied project root with all normal inputs and `--secondary secondary.txt`. It exits **0 with no findings**. The same run before the deletion also exits 0. The retained probe contains the exact invocation and modification.

Required outcome: missing or invalid required secondary metadata produces a named finding without halting the remaining units. Add a boundary regression for this real consumer requirement.

### F2: A blank required media target passes

Location: `check-extracted-entries.js:612`, with the `shown` filtering at `:932–945`.

In the planned landing case, gallery explicitly declares `binding.shown: ["images"]`. Set its existing `images[0].url` to the empty string. The checker exits **0 with no findings**. `checkLeafTargets` skips the blank before classifying the media leaf, and the vocabulary-based `shown` exemption leaves no other check for the required image value.

This is the missing-required-media outcome in brief criterion 3. The current planted test checks a nonempty nonexistent filename, which does not catch a missing target value. Consequence: finalize can save an approved gallery whose displayed media target is empty. This is a synthetic variation of the explicitly required planted-defect scenario, not a claim of a recorded production incident.

Required outcome: a missing/blank target in the required media entry fails without treating metadata such as slot/source as copy. Add a regression that catches this absence rather than only a bad nonempty path.

### F3: Canonical image-prop-wiring output still fails as unresolved references

Locations: `check-extracted-entries.js:568–575` (`leafMediaResolves`), `:613` (array-only walk), and `:897–918` (unfiltered first binding pass).

Real source: `subroutines/phases/image-prop-wiring.md:88,119–141` writes `SectionImage.src` from the published map URL, such as `/media/photos/pages/home/hero.webp`, with bytes under the project's `public/` directory. It also derives `entry.image = entry.images[0]` for a single image. `kit/contracts.md:295–325` defines this shape and its metadata. The new fixture instead uses `images[].url: /public/photos/...` and omits the singular alias, so its happy result does not establish compatibility with the real producer.

Representative contract-output probe: replace the fixture image's `url` with `src: /media/photos/pages/landing/hero.webp`, retain its slot/alt/source, and create `public/media/photos/pages/landing/hero.webp`. From the project root the checker exits **1**, reporting `unresolved-ref images[0].src=/media/photos/pages/landing/hero.webp` despite the file existing. Adding the documented singular alias produces four additional findings treating `hero`, the alt text, `media-manifest-v1`, and the valid src as media paths.

Consequence today: correct image integration remains blocked at finalize, preventing the approved snapshot. Hits criteria 1 and 4 and the design's rule that correct producer output passes. The plan's D3 prefix rule copied the older reader rule and conflicts with the current producer contract. Resolve that conflict against the live producer, preserving missing-media detection and shared-owner exclusions. The singular alias also needs metadata-aware handling in this checker, rather than passing its entire object through the scalar-media rule. Add a representative producer-shape regression, keeping fixture adaptations labelled synthetic.

## Verification evidence

Logs below are relative to this leaf. Each cited log was read back with `akrogon log`.

- `check review-b-probes: 0 implementation/check-review-b-probes-1792282284183-2617106.log`. Setup used the configured frozen install under the worktree install lock. Project-root baseline passes. Missing secondary meta and blank media each incorrectly pass. Dropped secondary heading correctly yields `unbound-unit`. Temporary fixture copies were removed on exit.
- `check review-b-canonical-media-r2: 0 implementation/check-review-b-canonical-media-r2-1792282327169-2631156.log`. The probe records each checker subprocess exit separately: canonical src fails with one finding, and canonical src plus alias fails with five. The public file exists. Temporary fixture copy removed on exit. The earlier `review-b-canonical-media` invocation consumed no Python input and is not evidence.
- `check fixtures-r3: 0 implementation/check-fixtures-r3-1792282144196-2565811.log`. All 21 fixture cases pass, including all seven landing runs. This is the planned runner after the latest fixture/helper changes.
- `check regressions: 0 implementation/check-regressions-1792282101607-2556107.log`. All three existing recorded composition-spine regressions pass on the final implementation tree.
- Implementation's `akrogon verify` reports green for reviewed head, with kept `implementation/check-cheap-1792282181755-2570351.log`, read back. No planned command, runner configuration, existing assertion or fixture expectation was disabled or filtered. No whole-suite rerun was needed for this unchanged head.
- Original red proof read back: `implementation/check-landing-full-red-1792281691812-2315557.log` shows the secondary missing-composition halt on the unmodified checker. No modified existing test expectations require additional fail-before justification.
- `check review-b-diff: 0 implementation/check-review-b-diff-1792282261406-2609725.log` records clean status, reviewed head, commits and implementation/runner/docs diff.
- `check review-b-contracts: 0 implementation/check-review-b-contracts-1792282267036-2611606.log`, `check review-b-source: 0 implementation/check-review-b-source-1792282272911-2613621.log`, `check review-b-final-contracts: 0 implementation/check-review-b-final-contracts-1792282304823-2623878.log`, and `check review-b-media-source: 0 implementation/check-review-b-media-source-1792282314522-2627114.log` retain the affected consumer, shared binding rules, image producer contract and relevant code. An exploratory `review-b-media-contract` search exited 1 because two guessed paths did not exist. Correct paths were located and read subsequently. This was not a test/check failure.

## Docs and Test-Change audit

Read `docs/reference-index.md`, its skills entry point, changed `finalize/coverage.md`, unchanged secondary assembly contract and image-prop-wiring/SectionImage contract. The changed coverage instruction is consistent with the intended secondary invocation, but F1 and F3 show the stated extraction contract is not fully enforced. No AREA.md changed or was deleted.

Trailer in base..HEAD:

`f42727117`: `Test-Change: .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts adds optional fixture fields (secondary, component_map, component_root, writer, writer_manifest); no existing expectation changed`

This accurately describes the runner change. Inspection of the installed `src/test-files.ts` rule confirms that the existing runner filename itself does not match the test-path rule. All matched fixture paths in the diff are new files, so no changed old test file lacks a required trailer. Existing cases and expected findings are unchanged. New fixtures are justified by the brief, but they miss the three outcomes above.

## Nits and operator actions

None. No live mutation, credential or operator action was required. No lesson line was removed by this diff.

## 2026-10-18 check.repair

Started from reviewed head `7004dbf19eea11599b96a7b4fb2123415a50f880`; repaired head `4009b8627eb554b70707fb787105fe19b7bdc32c`. Read both initial reviews. All four Fixes are repaired. No shared loader, inventory, vocabulary, locked design, existing fixture expectation or original regression assertion changed.

| Finding | Reproduction commit | Fix commit | Result |
|---|---|---|---|
| A F1, route URL treated as media | `b7f996281` | `3e0c736ba` | Nested undeclared URL fields use route semantics; declared copy stays copy, and project-media prefixes retain file checks. |
| B F1, missing secondary metadata | `4a031368d` | `cad24b510` | Secondary `meta.title` must be a nonblank string, matching the prose-layout consumer. Violations are findings, not halts. |
| B F2, blank required media | `3774f3275` | `588875c01` | Blank media targets reach validation. Legacy gallery `url` classification derives from the vocabulary's corresponding asset field instead of classifying every URL as media. |
| B F3, canonical image output | `a8f2b5e43` | `4009b8627` | The local adapter projects SectionImage objects onto `src` for the shared binding reader and maps published URLs to project-public paths. Nested target checks use the same projection. Metadata is not treated as a file path. The regression also deletes the actual file and confirms a failure. |

Each finding has one new CLI-boundary reproduction test, committed red before its separate product fix. Every test commit has a `Test-Change:` trailer naming the actual source or brief criterion. These extend the planned regression file, so the planned command exercises them. Existing assertions and test expectations were preserved. The copied landing artifacts and canonical-image adaptation are synthetic, grounded in the producer contracts. The original three composition-spine regressions retain their real recorded inputs.

Added the single dated implementation-note line to `plan.md` before the omitted secondary metadata and canonical-image steps, citing brief criteria 1/2/4 and design system rule 1. This completes the existing contract and does not change the locked design. No operator action, live service mutation or widened grant was needed.

### Red/green evidence

All logs are under this leaf and were read back with `akrogon log`. Every command below was `bun test ./.claude/hooks/tests/extracted-entries-regressions.test.ts`, with configured setup under the install lock before the first dependency-using proof.

- A F1: `check repair-b-a-f1-red: 1 implementation/check-repair-b-a-f1-red-1792282542966-2702860.log`; `check repair-b-a-f1-green-r2: 0 implementation/check-repair-b-a-f1-green-r2-1792282560414-2706848.log`. The first implementation iteration also flagged the real FAQ's `Answer:` prose as a scheme; the final vocabulary-aware copy branch fixed that before committing.
- B F1: `check repair-b-b-f1-red: 1 implementation/check-repair-b-b-f1-red-1792282566660-2707702.log`; `check repair-b-b-f1-green: 0 implementation/check-repair-b-b-f1-green-1792282577705-2709276.log`.
- B F2: `check repair-b-b-f2-red: 1 implementation/check-repair-b-b-f2-red-1792282625411-2713959.log`; `check repair-b-b-f2-green: 0 implementation/check-repair-b-b-f2-green-1792282635663-2718421.log`.
- B F3: `check repair-b-b-f3-red: 1 implementation/check-repair-b-b-f3-red-1792282667413-2725175.log`; `check repair-b-b-f3-green: 0 implementation/check-repair-b-b-f3-green-1792282677308-2731204.log`. Latest test/helper changes are included: **7 pass, 0 fail**, including the original three recorded regressions.

### Final validation

- Planned proof not written by B: `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`, `check repair-b-fixtures: 0 implementation/check-repair-b-fixtures-1792282685946-2737357.log`. All **21 cases pass**, including the seven planned landing runs and every original fixture. This is after the final product change and proves criteria 1–5 alongside the current regression run.
- `akrogon verify`: **green** for committed head `4009b8627eb554b70707fb787105fe19b7bdc32c`; `verify cheap: 0 implementation/check-cheap-1792282719695-2741709.log`. No merge checks run in repair.
- `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792282686096-2740336.log` records clean status, the eight commits, and `git diff --check` with no errors. Fixture copies are removed in `finally` on passing and failing tests. No iteration-created files remain in the worktree.

### Handed to A

None. No test expectation needed correction and no locked decision needed changing. A's N2 is resolved by B F1. A's N1/N3 have no new source evidence and were not promoted or adopted as reusable findings in this repair pass. No reusable Nit is held by B, and no lesson edit is needed.

Disposition: all Fixes repaired, planned proofs and required verification green. Ready for merge.

## 2026-10-18 merge attempt 5d3c5567-5a20-45ca-b641-ebd77696c022

Applied stack top: `1a2459213e2eb1066d447bbe55e4a87f77e345b7`. Fetched base recorded by the command: `f465760d67b9ba0cf902d66c6c735edbff2f662d`. Members: pages-replay, frozen-assignment, frozen-status-read, inventory-projection, launch-inputs, image-delivery, media-range, forms-declaration-scope, preflight-transition, producer-walk-check. Holder: extracted-entries.

`check merge-stack-context: 0 implementation/check-merge-stack-context-1792305404947-1928765.log`, read back, confirms HEAD equals the supplied top and the worktree is clean. No fetch, rebase, code edit or commit was performed on the applied stack. Read the holder's brief, design, plan, implementation report and both reviews. Gathered the member briefs and the complete check-accuracy and blueprint-walk epic briefs, the two epics whose remaining leaves are in this stack, before completion.

### Red merge verification

`akrogon verify --attempt 5d3c5567-5a20-45ca-b641-ebd77696c022` exited 1 on tested head `1a2459213e2eb1066d447bbe55e4a87f77e345b7`, built on `f465760d67b9ba0cf902d66c6c735edbff2f662d`. Receipt: `verify verify: 1 implementation/check-verify-1792305487455-1929325.log`; `verify merge 1a2459213e2eb1066d447bbe55e4a87f77e345b7: red`. Read the retained log with `akrogon log` and inspected both failing test traces.

Configured failing command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

- **M1, holder regression:** `.claude/hooks/tests/writer-proof.test.ts`, `proof extraction check > recorded pair passes with zero findings`, expected exit 0 but received 1. Actual findings: `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and the equivalent `blocks[2].heading=Complete: $19/mo`. The newly broadened nested-target scheme heuristic in this leaf treats genuine recorded pricing copy as URI schemes when the vocabulary has no copy-role entry for that path. This is caused by the holder's product change and violates criterion 5's preservation of existing recorded results. Correct the sensor, preserving the existing recorded expectation.
- **M2, member integration:** `.claude/hooks/tests/prereq-fails.test.ts`, `real-cloudflare.test.ts leaves merge coverage with the reason recorded > test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path`, expected the configured command to include `wrangler-replay.test.ts`, but it is absent. The pages-replay member adds that file without including it in the explicit package command. Add the new file to the intended runner rather than weakening the runner-completeness assertion.

The failing runner reports 4261 passing and 2 failing tests. `check merge-red-cause: 0 implementation/check-merge-red-cause-1792305498441-1984580.log` confirms both plausible stack causes: the changed extraction checker and the added Pages replay test/configuration. These are stack-caused failures, so no unrelated-red retry or known-red disposition applies. No code change or commit is permitted on this stack with members. No push, owner completion or broadcast occurred. Returning through `check.fix --attempt` to let the command record the rejected members and restore the holder for its solo turn.

Actual phase result: `akrogon phase extracted-entries check.fix --slot B --attempt 5d3c5567-5a20-45ca-b641-ebd77696c022` exited 0 and printed `stack red; holder turn restarts alone`. The stack was rejected, not merged and not moved to check.fix. This pass ends pending the command's next solo-holder turn.

## 2026-10-18 memberless merge attempt f4d79c5c-30a2-4f96-a319-129945465f31

Supplied and tested top: `e4e4dc5f59ea47810ce705cb624f1318e47fb475`; base/rebase target: `f465760d67b9ba0cf902d66c6c735edbff2f662d`. No members. `check merge-alone-context: 0 implementation/check-merge-alone-context-1792305551824-2037149.log`, read back, confirms the supplied head, clean worktree and base. No fetch, rebase, code edit or commit in this pass.

`akrogon verify --attempt f4d79c5c-30a2-4f96-a319-129945465f31` exited 1. Receipt: `verify verify: 1 implementation/check-verify-1792305637275-2037614.log`; `verify merge e4e4dc5f59ea47810ce705cb624f1318e47fb475: red`. Read the kept log with `akrogon log`, including the failing test's actual output. The failing configured command is exactly:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

The sole failure is **M1** from the rejected stack, now confirmed on the holder alone: `.claude/hooks/tests/writer-proof.test.ts:244`, `proof extraction check > recorded pair passes with zero findings`. The real recorded extraction should exit 0 but exits 1, printing:

```text
water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo dev-extract-batch
water-heater-plans pricing-tiers unresolved-ref blocks[2].heading=Complete: $19/mo dev-extract-batch
```

The runner completed with 4241 passing and 1 failing test. `check merge-alone-prior-cause: 0 implementation/check-merge-alone-prior-cause-1792305561344-2060377.log`, read back, traces the failure to the changed checker: undeclared `blocks[].heading` goes through `EXTERNAL_SCHEME_RE`, so a pricing label followed by a colon is classified as a URI scheme. This is a deterministic product regression in the leaf, not an unrelated red or a mechanical merge repair. It violates brief criterion 5. Preserve the real recorded test expectation and fix the classification. The rejected stack's Pages runner failure M2 is absent from this memberless run and remains with its owning member.

No unrelated-red retry or known-red run applies. No push, completion or broadcast occurred. Handing the leaf to A through `check.fix` for M1's sensor repair, with this rejected base/head and full failing command retained for the required rerun evidence.

Actual phase result: `akrogon phase extracted-entries check.fix --slot B --attempt f4d79c5c-30a2-4f96-a319-129945465f31` exited 0 and printed `moved check.fix`.

## 2026-10-18 check.review after check.fix round 1

Verdict: **ready**. Reviewed repair `e4e4dc5f59ea47810ce705cb624f1318e47fb475..ad82fb8b537122a3399eb949b3180278e1017cd2`. Prior reviewed/rejected base and handed-off base are both `f465760d67b9ba0cf902d66c6c735edbff2f662d`. Worktree is clean. No code, test, fixture or implementation artifact changed during this review.

`check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1792305834195-2307402.log`, read back, shows exactly one repair commit, `ad82fb8b5`, changing only the extraction check's scheme regex and its explanatory comment. `check recheck-b-range: 0 implementation/check-recheck-b-range-1792305876828-2335958.log`, read back, independently computes:

```sh
git range-diff f465760d67b9ba0cf902d66c6c735edbff2f662d..e4e4dc5f59ea47810ce705cb624f1318e47fb475 f465760d67b9ba0cf902d66c6c735edbff2f662d..ad82fb8b537122a3399eb949b3180278e1017cd2
```

All ten prior commits are unchanged, and only `ad82fb8b5` is added. There are no new main commits, conflict resolutions, runner edits or test expectation changes to review.

### Findings and contract check

**M1 is resolved.** Requiring a non-space character immediately after the colon stops `Essential: $9/mo` and `Complete: $19/mo` from entering the undeclared-leaf URI heuristic. Explicit link fields still take the link-target branch, valid schemes without that prose separator still reach validation, and the direct javascript/data rejection remains before scheme classification. The fix changes classification rather than suppressing the recorded finding or weakening its assertion.

Read the current finalize coverage contract and component-build input rule. No documented behavior changed: correct copy must pass, route-valued fields remain data-driven, and bad targets still fail. No AREA.md, docs, shared owner, lesson line, test or fixture was changed by this repair. No `Test-Change:` trailer appears in the repair range, and none is required because its sole changed file is the product checker.

The earlier A F1 and B F1/F2/F3 repairs remain green in the seven-test regression proof below. M2 belongs to the excluded Pages member and is not part of this repair. No new Fix or reusable Nit is held, and no operator action is required.

### Rejected-run and repair evidence

The implementation report's round-1 entry records the rejected memberless merge, its head, the narrowed red/green reproduction, the final repaired head, and an unchanged-base refresh. Together with this review's rejected-run entry and independently checked range, these establish the same base `f465760d67b9ba0cf902d66c6c735edbff2f662d` for the rejected head `e4e4dc5f59ea47810ce705cb624f1318e47fb475` and green rerun head `ad82fb8b537122a3399eb949b3180278e1017cd2`. The original recorded merge command is retained above under attempt f4d79c5c. The narrower reproduction exercises the whole `.claude/hooks/tests/writer-proof.test.ts` file through Bun's test runner, including its unchanged checker invocation and input arguments at lines 244–261.

Read back all following logs with `akrogon log`:

- `check m1-red: 1 implementation/check-m1-red-1792305723653-2153247.log`: 14 pass, 1 fail on the rejected head, with the two actual pricing-heading findings.
- `check m1-green: 0 implementation/check-m1-green-1792305764050-2199542.log`: the same 15 tests all pass after the repair, including `proof extraction check > recorded pair passes with zero findings`.
- `check fixtures-m1: 0 implementation/check-fixtures-m1-1792305768750-2203500.log`: all 21 planned fixture cases pass, including all landing runs.
- `check regressions-m1: 0 implementation/check-regressions-m1-1792305769966-2209642.log`: all seven tests pass, including the original recorded composition-spine regressions and four earlier repair cases.
- `verify cheap: 0 implementation/check-cheap-1792305808791-2218514.log`: required `akrogon verify` is green on committed repair head, as recorded in the implementation report. No required check was skipped or filtered.

No new test or helper was changed after those runs. Their retained evidence is current, so no duplicate rerun was needed. The red-merge regression is fixed, the earlier criteria retain passing proof, and the leaf can return to merge.


## 2026-10-18 merge attempt 1e3e2cf6-3edd-49e9-8554-b32358b6b98e

Applied and tested top: `e28af34da0471e1e68ddc953be410092bbd62573`. Base/rebase target: `d7fa9693a77811943ef7a0334de634071c85b3ae`. Members: run-binding, url-serving, dilutor-liveness, image-delivery, registered-rule-loading, project-status-pages, purchase-facts, formspark-settings-update, shown-prop-coverage. Clean worktree and supplied HEAD confirmed by `check merge-context: 0 implementation/check-merge-context-1792325104723-2550125.log`, read back. Read holder brief, design, plan, implementation report and both reviews. Completion-owner briefs gathered in `check merge-completion-briefs: 0 implementation/check-merge-completion-briefs-1792325128600-2553699.log`, read back. No fetch, rebase, code change or commit performed.

`akrogon verify --attempt 1e3e2cf6-3edd-49e9-8554-b32358b6b98e` exited 1. Receipt: `verify verify: 1 implementation/check-verify-1792325191937-2550954.log`; `verify merge e28af34da0471e1e68ddc953be410092bbd62573: red`. Read the kept log with `akrogon log`, including all four failing traces. Hooks runner completed with 4337 passing and 4 failing tests.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

### Stack-caused failures

- **M3, url-serving runner integration:** `prereq-fails.test.ts:142`, `test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path`, fails `expect(cmd).not.toContain('smoke')`. The member correctly adds the local `url-smoke.test.ts` to the explicit command, but the existing substring assertion also rejects that filename. The intended exclusion is the external `smoke/real-cloudflare.test.ts`; the owning repair must reconcile the actual runner contract without dropping required local coverage. This differs from prior M2's missing replay file.
- **M4, formspark-settings-update scratch isolation:** `scratch-root-inventory.test.ts:285`, `no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout`, reports checkout writes at `integrations/tests/formspark-update.test.ts:123,124,130,131`. The new fixture constructs its root under the checkout's `.temp` and creates directories and a spam-word file there. Move its fixture to the approved isolated temporary-root pattern while preserving dependency resolution and test behavior.
- **M5, url-serving manifest inventory:** `validate-handoff-schema.test.ts:1937`, `every live skill and subroutine manifest uses the shared vocabulary`, fails the reviewed workspace artifact-root binding inventory comparison. Actual bindings add `dev-cf-pages-deploy/validation/url-smoke.inputs.optional.network_root` and the pitch/satellite variant `pitch_root`/`site_root` bindings from the new manifest. The earlier vocabulary-error assertion passes. The owning review must judge and reconcile the new manifest against the inventory contract.
- **M6, purchase-facts runner input contract:** `validate-handoff-schema.test.ts:2047`, `live runner scripts carry no unlisted undeclared input reads`, reports `.claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`. The new helper reads `spec.inputs.purchase_facts`; the manifest scanner classifies this as an undeclared owning-skill input. The owning repair must reconcile the actual unit-spec reader with the declaration/scanner contract.

`check merge-red-cause: 0 implementation/check-merge-red-cause-1792325206544-2606157.log`, read back, retains the changed manifest, new purchase-facts reader, package runner diff, Formspark fixture root and the assertions. The exploratory `merge-red-scope` command exited 2 because a guessed test-file glob did not exist; corrected concrete paths were read in merge-red-cause. All four failures have direct causes in stacked member changes, so the unrelated-red rerun and known-red path do not apply.

No operator action or live mutation was needed. No push, completion or broadcast occurred. A stack with members permits no repair commit here. Returning through `check.fix --attempt` to record the rejected stack and restore the holder for its next turn.

Actual phase result: `akrogon phase extracted-entries check.fix --slot B --attempt 1e3e2cf6-3edd-49e9-8554-b32358b6b98e` exited 0 and printed `stack red; holder turn restarts alone`. The stack was rejected. The holder remains in merge for a new turn alone.


## 2026-10-18 memberless merge attempt 1c520957-2fbb-4d87-808d-d92a423e0a9b

Supplied and tested top: `3b36f3f04bd359b09adc3c771ef599ce94af12ac`. Base/rebase target: `d7fa9693a77811943ef7a0334de634071c85b3ae`. No members. Re-read the merge skill, brief, design, plan, implementation report and reviews. `check merge-alone-current: 0 implementation/check-merge-alone-current-1792325253478-2611439.log`, read back, confirms clean status and the supplied top. `check merge-alone-owner-read: 0 implementation/check-merge-alone-owner-read-1792325316997-2644071.log`, read back, confirms the current attempt, empty member list and all other check-accuracy leaves merged. Completion-owner briefs were gathered and read in this session through `check merge-completion-briefs: 0 implementation/check-merge-completion-briefs-1792325128600-2553699.log`. No fetch, rebase, product edit or commit was performed.

`akrogon verify --attempt 1c520957-2fbb-4d87-808d-d92a423e0a9b` exited 0. Receipt: `verify verify: 0 implementation/check-verify-1792326012133-2611662.log`; `verify merge 3b36f3f04bd359b09adc3c771ef599ce94af12ac: green`. Read the kept log with `akrogon log`, including extraction checks and the final runner result. The complete configured merge verification passed, including fast checks and core/browser tests. Existing lint warnings and infos are nonblocking diagnostics. No advisory failure, skipped required check, live mutation or operator action occurred. Previous stack failures M3–M6 belong to excluded members and do not recur here.

`akrogon phase extracted-entries merged --slot B --check --attempt 1c520957-2fbb-4d87-808d-d92a423e0a9b` exited 0 and printed `ok`, accepting the tested top and trailer audit. Proceeding to the command-owned push and owner completion.

Completion result: the merge command printed `moved merged` and `epic complete check-accuracy`. The owner moved to `issues/closed/check-accuracy`; `git ls-remote origin refs/heads/main` confirms pushed head `3b36f3f04bd359b09adc3c771ef599ce94af12ac`. Post-merge automatic self-update reported `Cannot sync over ignored operator paths` under the write-satellite-publish-cadence drip-cadence fixture deployment tree. Merge and epic completion remain complete. No ignored operator files were changed to bypass that refusal.
