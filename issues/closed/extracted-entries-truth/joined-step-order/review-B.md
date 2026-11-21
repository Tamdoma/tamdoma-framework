# Slot B review

Date `2026-11-21`  
Base `008cc396383522df9389de72bd87e676183e1326`  
Reviewed head `28f1de2fe926fa56d36cc22a1fc34781be6ef5fb`  
Verdict **fix**

## Findings

### F1. JSON field order changes the verdict

The extraction producer writes named component Props. The source port's Buffalo consumer at `61909e327:website/src/components/data-display/SectionProcessSteps.astro` reads `itemTitle` and `itemBody` by field name, then `website/src/components/cards/BlockProcessStep.astro` renders title before body. Approved data such as `website/src/data/_approved/industry/government-buildings.json` uses this step shape. Saving a step object with its fields listed in a different order preserves what the component renders.

In `check-extracted-entries.js:315` the leaf values follow `Object.entries`. The new join at lines 457–465 reads that serialization order as rendered order. The CLI accepted the fixture control, then returned exit 1 with `broken-relation steps#ordered-step-1` after moving the first object's `body` key ahead of `title`. It also returned exit 0 with no evidence when the first object's title and body *values* were exchanged and their keys listed body first. Both outcomes violate done-criterion 1. Keep writer-order certification and rejection of swapped content independent of JSON member order. Add a case at the existing fixture boundary that exercises the two member orders.

Evidence: `check jso-review-step-fields-file: 0` ([log](implementation/check-jso-review-step-fields-file-1795247207918-1583517.log)). The log reports the checker exits separately.

### F2. A shared H3 slice hides reversed steps

The CUSTOM N:1 extraction path projects a shared source into per-consumer H3 entries (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, Step 3a). The composition guide explicitly requires document order for steps within a slice (`.claude/skills/design-create-compositions/subroutines/build/page-composition.md:220`). The CLI probe put the fixture's steps under the first of two H3 consumers of one source and kept the second consumer's content correct. The checker exited 0 with no output for the writer-order control and for the reversed array.

`check-extracted-entries.js:564–575` replaces the sorted refs with a single H3 ref. `resolvePropValue` expands that ref in writer order before `candidate-binding.js:719–729` checks order. This lets reversed data through finalize without a finding or evidence, violating done-criterion 1 and plan D4. Preserve the verified destination order through the shared-slice path and cover the reversed array at the CLI boundary.

Evidence: `check jso-review-shared-source: 0` ([log](implementation/check-jso-review-shared-source-1795247247093-1587015.log)).

### F3. Crossing every split step body returns exit 0

A numbered writer list can contain only split steps. On the fixture's two bold-led writer steps, the real CLI returned exit 0 in writer order and exit 1 with the items reversed. Swapping only the two bodies returned exit 0 with two `unbound-unit` evidence lines. The shipped crossed case has a third, intact step. That step creates the partially claimed relationship which makes the fixture return exit 1.

`candidate-binding.js:710–717` raises a relationship finding only if exactly one endpoint is claimed. When both items are crossed, neither endpoint is claimed and `check-extracted-entries.js:1088` excludes their coverage evidence from the exit status. Done-criterion 1 calls for a title and body from different items to fail. Cover the two-step case at the fixture boundary and make the definite crossed-item result a failure while preserving the existing treatment of general coverage evidence.

Evidence: `check jso-review-fully-crossed: 0` ([log](implementation/check-jso-review-fully-crossed-1795247276001-1589002.log)).

## Verification

- The planned `bun run test:check-extracted-entries` and `bun test --isolate ./.claude/hooks/tests/joint-step-order.test.ts` ran through `akrogon run-check` after the product commit and passed. Their commands, runner configuration and existing inputs are untouched by the diff. No proof-command substitution was used. [Fixture log](implementation/check-jso-fixtures-1795247005055-1518844.log) [Hook log](implementation/check-jso-hooks-1795247005346-1526922.log)
- Before the product change, the fixture's good split-step run was red and the existing hook was green. The recorded deliberate breaks exercise claim ordering and the item bound. The three CLI probes above exercise gaps outside the green fixture cases. [Red fixture log](implementation/check-jso-fixtures-1795246861350-1476029.log) [Baseline hook log](implementation/check-jso-hooks-1795246928976-1496341.log)
- The configured `cheap` check passed on the reviewed head. `git diff --check` passed. [Configured check log](implementation/check-cheap-1795247033799-1531203.log)
- No grant, live or paid operation was required. Local check logs agree with the timings records. The empty initial `jso-review-step-fields` diagnostic produced no evidence. Its file-based rerun above contains the checker output.

## Docs and scope

Reviewed the reference index, extraction instructions, finalize coverage, and the composition rules. No `AREA.md` or documentation file changed. F2 violates the existing documented order rule. The diff excludes the sibling shown-field, path-like-copy, and loader changes.

## Test trailers

All twelve trailers on `44539a2351` refer to paths added by that commit which match `src/test-files.ts` via the `test` segment. Done-criterion 1 supports the three cases. The remaining files provide those cases' inputs to the existing runner. The writer file carries the steps from the cited Buffalo fixture. No existing assertion or fixture changed. The product commit has no test trailer.

    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/component-map.json brief done-criterion 1: new fixture, matched comp-section-steps entry
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/components/comp-section-steps.astro brief done-criterion 1: new fixture, Props steps {title, body?}[]
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/composition.json brief done-criterion 1: new fixture, steps section binding
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/data/page-cross.json brief done-criterion 1: new fixture, title and body joined across items fails
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/data/page-ok.json brief done-criterion 1: new fixture, writer-order {title, body} steps pass
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/data/page-rev.json brief done-criterion 1: new fixture, reversed items fail broken-relation
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/fixture.json brief done-criterion 1: new fixture, three run expectations
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/ia.md brief done-criterion 1: new fixture, route table
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/log.md brief done-criterion 1: new fixture, worker log facts
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/manifest.yaml brief done-criterion 1: new fixture, dispatch manifest
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/writer-manifest.yaml brief done-criterion 1: new fixture, writer manifest
    Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/joined-step-order/writer/plumbing.md brief done-criterion 1: new fixture, three numbered steps (two bold-titled, one plain)

## 2026-11-21 check.repair

Repaired head `2a7d5a6077`.

| Finding | Repair | Commits | Red before | Green after |
|---|---|---|---|---|
| F1 | Synthesize ordered-step text from the named title followed by body in the same array item. Keep the item's destination position. | `c8ad7a516f`, `4b62afaedb` | [`check jso-f1-repro: 1`](implementation/check-jso-f1-repro-1795247561201-1964571.log). Equivalent field order returned a broken relation. | [`check jso-f1-fixed: 0`](implementation/check-jso-f1-fixed-1795247565446-1965559.log). Correct fields pass and swapped values fail. |
| F2 | Give the existing binding order check the actual per-prop step sequence before a shared H3 ref expands it in writer order. | `4cb4c6448c`, `28483fd0f2` | [`check jso-f2-red: 1`](implementation/check-jso-f2-red-1795247590832-1972373.log). Reversed data exited 0. | [`check jso-f2-fixed: 0`](implementation/check-jso-f2-fixed-1795247612789-1975058.log). The ordered control passes and the reversal emits `broken-relation`. |
| F3 | Detect an unclaimed writer step whose exact normalized title and body are present in different records of the same array. Emit a step relation failure when the existing step check has no failure. | `7564372180`, `2a7d5a6077` | [`check jso-f3-red: 1`](implementation/check-jso-f3-red-1795247661588-1994253.log). Fully crossed data exited 0. | [`check jso-f3-fixed: 0`](implementation/check-jso-f3-fixed-1795247695722-2001313.log). The ordered control passes and the fully crossed data fails. |

On the final committed head, the planned [fixture suite](implementation/check-jso-fixtures-1795247719975-2004768.log) and [joint-step-order hook](implementation/check-jso-hooks-1795247715855-2004765.log) both passed. The existing fixture cases and expectations still run. The legacy partial-string hook preserves its original invocation. Its missing component root also contributes an exit-1 finding, so its unbound-unit assertion is the evidence that fragments do not certify. The new tests pass a component root and check the step relationship directly.

`akrogon verify` is green on `2a7d5a6077e811e266459ce8310fa61fc75e03bc`. [Configured check](implementation/check-cheap-1795247757605-2010527.log)

## 2026-11-21 solo merge

Attempt `531e619a-aec6-4d89-8c36-db985051285d`. Rebased from base `008cc396383522df9389de72bd87e676183e1326` and repaired head `2a7d5a6077e811e266459ce8310fa61fc75e03bc` onto `origin/main` at `165294685ee10ca8284633b580a7e42dcb871a5d`. Resolved head `0ad50a0d057b61d2c7ca1663b407873dfd9bf058`.

The three conflicts were in `check-extracted-entries.js`. The first direct claim keeps its position while repeated values still add per-prop coverage. The synthesized entry returns both main's per-prop coverage and the ordered-step data used to check shared slices and crossed records.

`git range-diff 008cc396383522df9389de72bd87e676183e1326..2a7d5a6077e811e266459ce8310fa61fc75e03bc 165294685ee10ca8284633b580a7e42dcb871a5d..0ad50a0d057b61d2c7ca1663b407873dfd9bf058` maps all eight commits. The three patches with conflict resolutions changed. All test patches replayed as written. [Range diff](implementation/check-jso-merge-final-range-1795262877549-3045310.log)

The rebase restored no retired lessons. [Lesson check](implementation/check-jso-merge-lessons-1795262907312-3052342.log)

Both planned proofs passed on the resolved head. The fixture suite includes the sibling changes already on main, and the hook suite passed all four step cases. [Fixture suite](implementation/check-jso-fixtures-1795262935029-3062536.log) [Hook suite](implementation/check-jso-hooks-1795262928792-3062535.log)

`akrogon verify --attempt 531e619a-aec6-4d89-8c36-db985051285d` returned green for rebased head `0ad50a0d057b61d2c7ca1663b407873dfd9bf058`. Configured merge check `verify` exited 0. [Merge verification](implementation/check-verify-1795263712692-3052818.log)
