# Review B: project-block-rows

Date: 2026-10-16. Phase: check.review. Verdict: **fix**.

Base: `251f9e4e9411278f1e5c9fdd49d32fa866ed7277`.
Reviewed head: `7a248534de981cc30555fe6b9386c0686e150398`.
Worktree was clean and HEAD unchanged throughout review. Initial review is blind. Debate is disabled, so no positions-B/rebuttal-B artifacts exist. No code edits or commits made.

## Fixes

### F1. Incomplete row validation permits conversion writes before malformed nested fields fail

Location: `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts:107-130`, especially the array-only `items` check at lines 122-123 and subsequent cast.

Criterion: brief done-criterion 3 and design's requirement that invalid project rows be refused by the fit check before any write. This is an explicitly named outcome, not an extra edge case.

Source and trace: the site-owned `block-map.project.json` is external JSON, read by `loadMergedBlockMap`, accepted by `readProjectRow`, passed through `collectConvertFitFindings` to write-profile, and later consumed by `mapSectionsToSchema` / `toSchemaSubField` in build-seed. A project row with a repeater whose items include `null` passes the loader and yields zero fit findings. Write-profile then writes the converted site. Build-seed subsequently crashes reading `item.name`, instead of refusing the input before conversion.

Reproduction on a scratch copy of the shipped `test/fixture`:

1. Write the following to `inputs/composition-maps/block-map.project.json`.
2. In `custom/about.json`, switch the `body-prose` section's shape to `promo-banner` and retain `content_source: "story"` and its existing component.
3. Run the collector with the fixture's deploy config, maps dir, and `offerSlug: null`, then write-profile with the fixture's project, deploy/analytics configs, registry and maps dir. Use the existing fixture footer/sender env pins.
4. Run build-seed with the project and maps dir.

```json
[{"role":"promo-banner","blockType":"promo-banner","pageFields":null,"fields":[{"name":"blocks","type":"repeater","required":false,"items":[null]}]}]
```

Observed:

```text
fit findings []
write-profile exit 0 middleware now exists true
build-seed exit 1 BUILD_SEED_FAILED: null is not an object (evaluating 'item.name')
```

Evidence: `check review-b-malformed-row: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-review-b-malformed-row-1792144168819-3597979.log`, read back with `akrogon log`. The probe completed successfully because it observed the defect, not because the product behaved correctly. Scratch fixture and probe script were removed.

Repair the shared boundary to validate the complete declared `BlockMapRow`/field/subfield shape, including nested items, required booleans, optional markdown values and pageFields elements. Refuse malformed input as `BLOCK_MAP_INVALID` with the project file and offending row/field. Add a reproduction that fails on this head and proves the malformed row is refused before writes. Do not patch downstream consumers to tolerate invalid rows.

### F2. Criterion 3 lacks the planned deliberate-break evidence

Criterion: standing design says each new refusal is shown by one deliberate break. The review test-proof rule requires new behavior to demonstrate a deliberate break turning its test red.

The recorded C3 red is `check-c3-loader-refusals-1792143017044-3509514.log`: the entire file fails to import because `loadMergedBlockMap` does not exist. It runs zero tests. Earlier attempts fail file discovery or dependency loading. The later `check-u1-loader-unit-1792143157024-3518343.log` failure is an invalid collision expectation, corrected afterward. None demonstrates that the five refusal tests detect a broken refusal guard. The final `check-u1-loader-unit-1792143172300-3519275.log` is green (16 pass), which proves current examples execute but does not supply the required negative sensitivity evidence. These logs were read with `akrogon log`.

Consequence today: the required C3 verification is incomplete. F1 also shows why a broad “missing row shape” example is insufficient evidence for the boundary's declared invalid-row behavior.

Record the five planned deliberate breaks against the actual loader and the corresponding red tests, restore the implementation, and record the current green run. This needs recordings using the existing unit runner, not new proof machinery. Keep the malformed-row reproduction for F1 separate from this missing-evidence work.

## Verification and scope

Read brief, design, plan including implementation notes, implementation report, ponytail guidance, skills area/index, the affected convert/add-offer route docs, and the component contract pointer. No AREA.md or lesson file changed in the diff. No planned runner configuration, filtering or disabling change was introduced. The reported suites cover the planned files, with C4's two files run separately. No full-check rerun was needed: the existing verify receipt is green on the reviewed head and the review found a specific defect with its own CLI probe.

Existing evidence inspected through `akrogon log`:

- C1/C6: `check-c1-project-row-seed-1792143403987-3530263.log`, project-row schema/seed/registry plus original story heading pass. Full `check-build-seed-suite-1792143508559-3533784.log`: 16 pass.
- C2: `check-c2-add-offer-rows-1792143398853-3530115.log`: source/registry project row pass. `check-add-offer-suite-1792144008791-3555430.log`: 27 pass after the offer-hub helper correction.
- C4: `check-c4-role-fork-1792143377384-3528344.log`: 5 pass, including hero and page/offer exclusion. `check-c4-write-profile-fork-1792143379998-3528781.log`: no-write refusal passes. Base reds `check-c4-role-fork-1792143026103-3509811.log` and `check-c4-write-profile-fork-1792143034396-3510499.log` show absent findings and successful conversion, respectively.
- C5: `check-write-profile-suite-1792143451111-3530941.log`: 34 pass, alongside the full seed suite without project rows.
- Required checks/C7: report records `akrogon verify` green on `7a248534d`; `check-cheap-1792144045656-3575427.log` was read back. Route docs describe the file, refusal list, operator choices, hero restriction, content binding, component contract and restart steps.

All filenames above are under this leaf's `implementation/`. C3 remains incomplete as F1/F2 describe. The inspection-only `review-b-registry` command ended 2 because its final read named a nonexistent helper file, not because a product test or required check failed. Its preceding registry reads succeeded. No finding relies on that missing helper.

## Test-Change trailers

Path rule inspected at the installed akrogon repository's `src/test-files.ts`: test directories, fixtures and helpers all qualify. All changed pre-existing test paths have trailers.

`2b99aa172` trailers, each judged against the cited brief outcome:

- `test/add-offer.test.ts`: criterion 2, schema/routes read project rows. Valid new behavior.
- `test/build-seed.test.ts`: criteria 1/6, project-row seed and binding; required composition-maps argument. Valid CLI contract repair.
- `test/convert-fit.test.ts`: criterion 4, generic/hero forks and page/offer exclusion. Valid new behavior.
- `test/fixture-simple-banner/inputs/composition-maps/templates/locations.json`: criterion 4, one hero renderer per registry key. Valid fixture correction required by the new refusal.
- `test/fixture/inputs/composition-maps/templates/locations.json`: same source and judgment.
- `test/unit/block-mapping.test.ts`: criterion 3 refusal cases. Valid additions, subject to F1/F2.
- `test/write-profile.test.ts`: criterion 4 refusal before writes. Valid new behavior.

`5597c887b` trailers:

- `test/add-offer.test.ts`: criterion 2, fixture overlay and cp import supply the actual offer data/image. Valid fixture setup correction, not an expectation weakening.
- `test/fixture/inputs/composition-maps/custom/about.json` and `custom/homepage.json`: criterion 4, one CTA component per registry key. Valid fixture correction to the first-wins output the fixture previously generated.
- `test/fixture/src/pages/index.astro`: criterion 4, render the declared CTA component. Valid alignment with that corrected composition.
- `test/fixture-structure.test.ts`: criterion 4, remove the assertion that index imports the removed CTA import. Valid because the corrected fixture now uses comp-contact-form, still asserted by this test.
- `test/unit/block-mapping.test.ts`: criterion 3, use actual lowercase slug collisions and test invalid case separately. Valid correction against the real `toSchemaSlug` implementation.

`7a248534d` trailer:

- `test/helpers/offer-hub.ts`: write-profile requires `--composition-maps` since `65c9ec983`. Valid contract repair. Current full add-offer suite supplies passing evidence after the change.

Paths in this section are relative to `.claude/skills/dev-build-emdash/`. The summaries preserve every trailer's path and cited source. No old regression test was deleted. Existing expectation changes are justified by criterion 4's explicit rejection of multiple designs in one registry entry.

## Operator actions

None. All fixes and missing proof are local.

## check.repair — 2026-10-16

Input head `7a248534de981cc30555fe6b9386c0686e150398`; repaired head `2a43edc3a7336485f8dc169e6d939fa230086cba`. Read both initial reviews. A-F1 and B-F1 describe the same shared-boundary defect and are repaired together. No locked decision, old test expectation, route doc or kit file changed.

### Repaired: A-F1 / B-F1

- Reproduction commit `7751c9f7e`: one CLI regression test in `test/write-profile.test.ts`, with ten malformed-row examples covering null/malformed nested items, invalid types/booleans/markdown, empty names and pageFields elements. It asserts `CONVERT_UNFIT`/`BLOCK_MAP_INVALID`, the project file and role, and byte-equal project files before/after refusal. Existing test helpers clean fixture copies in afterEach. Its Test-Change trailer cites the documented site-author input and brief criterion 3.
- Fix commit `2a43edc3a`: replace partial checks and unsafe casts in `readProjectRow` with one compiled schema using the already installed Ajv. Nested subfield shape is shared with field shape. Names must map to valid field slugs. All three consumers continue to use this single loader; no downstream tolerance or fallback added. No dependency or lockfile change.
- Before: `check repair-b-f1-red-cli: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-repair-b-f1-red-cli-1792144353780-3620297.log`. Command: `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t 'malformed project row fields'`. On the original implementation it expected exit 1 but received 0. The earlier filter-only invocation did not discover the file and is not bug evidence.
- After: same command, `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-repair-b-f1-green-1792144394465-3641364.log`: one test, ten invalid rows, 60 assertions pass. The full C4 run below repeats it on the committed repair head.
- Independent planned proof, not written by B: `check repair-b-c3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-repair-b-c3-1792144394600-3642009.log`, command `bun test ./.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts`: 16 pass, unchanged test file. It exercises the repaired contents later committed as `2a43edc3a`.

### Current verification

The loader is an input to every conversion proof, so C1–C6 were rerun, with C5/C6 covered by the existing seed and write-profile suites. Command paths use `./` to make Bun treat the hidden `.claude` path as an explicit file. C2 uses `-t 'project block.map'` to match the actual hyphenated test title (one case ran).

- `check repair-b-c1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-repair-b-c1-1792144471307-3642894.log`: full `build-seed.test.ts`, 16 pass, including C1/C6 and unchanged no-project-file conversion.
- `check repair-b-c2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-repair-b-c2-1792144405268-3643111.log`: planned schema/routes project-row test, 1 pass.
- `check repair-b-c4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-repair-b-c4-1792144459314-3643190.log`: full `convert-fit.test.ts` plus `write-profile.test.ts`, 40 pass. Includes fork findings, hero, offer exclusion, no-write regression, unchanged fixture conversion and reruns.
- `check repair-b-preflight: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-repair-b-preflight-1792144430785-3646922.log`: full launch-preflight suite, 11 pass.
- `akrogon verify` on committed head `2a43edc3a7336485f8dc169e6d939fa230086cba`: green. `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-cheap-1792144445032-3644303.log`. This supplies C7's configured checks. No merge_checks run.

All cited proof logs were read back with `akrogon log`. Final diff check passed, worktree clean. No external resources or credentials were used. No reusable Nit is held by B; A's cosmetic N1–N3 are left unchanged.

### Handed to A

- **B-F2, criterion 3:** missing proof recordings only, using the existing `bun test ./.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` runner. Record each of the five deliberate breaks (kit-role reuse, slug collision, duplicate project role, invalid row, null blockType), restore the implementation, then record the green current tests. This is the check.repair exception for a missing case/capture/recording with existing machinery. F1's reproduction and passing suites do not close F2.

No operator actions are open. Requested destination: `check.fix` for this proof-only handoff.

## Re-check after check.fix — 2026-10-16

Verdict: **ready**. Original reviewed base `251f9e4e9411278f1e5c9fdd49d32fa866ed7277`, original reviewed head `7a248534de981cc30555fe6b9386c0686e150398`, repaired/reviewed head `2a43edc3a7336485f8dc169e6d939fa230086cba`.

Reviewed only the repair diff `7a248534d..2a43edc3a`: reproduction commit `7751c9f7e` and shared-loader fix `2a43edc3a`. A's check.fix made no code changes and did not refresh/rebase the branch, so no range-diff is required. Worktree is clean and matches the head whose verification was recorded in check.repair. No documented behavior changed in the repair; it enforces the existing invalid-row refusal contract. No AREA.md, test configuration or old assertion changed.

F1 (both seats) is closed: the shared schema validates nested items and declared attributes before conversion writes. The CLI regression exercises the original null-item case plus related invalid shapes, checks the refusal's file/role/code and compares file contents before/after. The previously recorded fail-before/pass-after and full suites remain current because neither implementation nor tests changed afterward.

F2 is closed: read A's check.fix report and all seven new logs with `akrogon log`. Five deliberate breaks actually execute the corresponding tests and turn them red; the restored loader then passes all 16 existing tests. Evidence, under this leaf's implementation directory:

- `check break-kit-role: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-break-kit-role-1792144585386-3665418.log`: kit-role refusal expects `BLOCK_MAP_INVALID`, receives null.
- `check break-slug-collision: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-break-slug-collision-1792144590938-3666026.log`: both kit/project collision refusals fail. The earlier `1792144589150-3665848` attempt matched zero tests and is excluded from proof.
- `check break-dup-role: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-break-dup-role-1792144594657-3666334.log`: duplicate-project-role refusal fails.
- `check break-invalid-row: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-break-invalid-row-1792144598361-3666839.log`: malformed-row refusal fails. Report explicitly records bypassing both schema refusal and the later slug error wrapper so the wrapper cannot mask the deliberately broken shape validation.
- `check break-null-blocktype: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-break-null-blocktype-1792144601115-3667046.log`: null-blockType refusal fails under that deliberate bypass.
- `check c3-loader-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-c3-loader-green-1792144606471-3667695.log`: restored current implementation, 16 pass and 44 assertions.

Repair Test-Change trailer reviewed: `Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts review F1: project rows authored through the convert build-it steps must reject malformed nested fields before site writes (brief criterion 3)`. Its source and new regression are valid. No further trailer was added by A because no code changed in check.fix.

Existing `akrogon verify` receipt on exactly `2a43edc3a` remains green, as do C1–C6's repair runs listed above. No rerun is warranted by this evidence-only handoff. No new blocking defect, Nit held by B, operator action or outstanding handoff remains. Requested destination: merge.

## Merge — 2026-10-16

Attempt `a96b0f71-72ea-426c-8c57-483405b6214f`, applied top `2a43edc3a7336485f8dc169e6d939fa230086cba`, no members. Worktree clean, configured remote/default branch `origin/main` at `251f9e4e9411278f1e5c9fdd49d32fa866ed7277`. No fetch, rebase or code change made by B. Read the owning emdash-convert-fit ISSUE.md and all four leaf briefs for completion context.

Started `akrogon verify --attempt a96b0f71-72ea-426c-8c57-483405b6214f` on that top. Configured merge_checks.verify covers cheap; the command runs the full configured framework verification.

Result: `verify merge 2a43edc3a7336485f8dc169e6d939fa230086cba: green`.
Evidence: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/project-block-rows/implementation/check-verify-1792144998716-3686400.log`, read with `akrogon log`. No advisory checks are configured. No repairs were needed during merge.

`akrogon phase project-block-rows merged --slot B --check --attempt a96b0f71-72ea-426c-8c57-483405b6214f` returned `ok`. The subsequent `merged` call under the same attempt returned `moved merged` and `deployed 251f9e4e9411..2a43edc3a733`. The command performed the push. It printed no issue/epic completion line, so no broadcast is due for this leaf.
