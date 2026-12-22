# Implementation report: refs-pick-slices (slot A, phase implement)

Base: `265835f09ffdb558bfa52db87cd1c57a80fc05ab` (origin/main, `AKROGON_BASE`).
Head: `44f25315ff67b8552ee287f6d1726599bca8d653`. Planning commit `5314456e38` added the two kept steps (red on base, log `check-criteria-red-1797470057081-2449827.log`).

Refreshes: fetched before coding and again before the final verify. Prior base = new base `265835f09f`, prior head = new head at each refresh (already on origin/main, no rebase, no stash). No refresh moved the branch.

## What changed

Product code (tried form from `slots/charting-diff.patch`, applied as-is, 40 added / 311 removed):

- `extract-template-family.ts`: `resolveSharedSourceSlices`, `sliceRefTargets`, the slice part of `effectiveBindingProps`, `sourceConsumers` and the derived `<source>--<slug>` consumer ID removed. Image-literal filter, `referenced` set, orphan sweep and `CONSUMER_ID_COLLISION` kept.
- `verify-composition-coverage.js`: shared-source block removed whole (`selectExpectedCustomKey`, `buildSourceKeyIndex`, `manifestConsumerCountForPage`, `checkN1DuplicateBodies`, template pre-pass). `expectedCustomSectionKey` keeps the consumer ID and the canonical lookup for a section without its own `consumer`.
- `lib/composition/n1-source.js`: only `slugifyN1Heading` stays; `normalizeN1MatchText`, `customN1MatchHeadings`, `duplicateContentSignature` removed (no other script imported them).
- `lib/composition/section-contract.js`: `propTargetedProps` targets the prop's own field for every ref when the entry holds no blocks, whatever the ref form. `@heading` rule unchanged.
- `lib/page-data/writer-units.ts`: non-heading unit ids start with `@u-`, which no heading slug can equal, so `### U-8` no longer costs the text below it.
- `check-candidate-bindings.js`: `id-collision` also fires when two non-canonical writer sections resolve to one consumer ID. Header comments updated to match (a sliced section whose consumer ID is the bare source ID does offer `#<writer section id>`).

Instructions (criterion 9): the six files the plan names
(`dev-build-astro/kit/contracts.md`, `content-extraction.md`, `page-assembly.md`,
`finalize/coverage.md`, `design-create-compositions/subroutines/finalize/composition-validator.md`,
`design-create-compositions/kit/contracts.md`) now say the consumer ID is the data key
(`consumer` field, else bare source ID, unique on a page), binding refs pick slices, and no key
is derived from an eyebrow or heading prop. Gate 7 drops the shadow row and `consumerCountByPage`;
Gate 12 states the collision rule and the bare-ID anchor.

Tests and fixtures:

- Eyebrows out of `pass-template-shared-source-slices` (composition and expected output) and of the
  buffalo-pages shared-source test (which also gained section-level `consumer: service-body` /
  `intro-again`), so a returning heading-prop rule turns both red.
- Deleted the ten `n1-content-source-fixtures` and three `extract-template-family-fixtures` dirs the
  design lists; removed `consumerCountByPage` from `pass-props-only-consumer-count`.
- `template-shared-source.test.ts`: the two fail cases expecting `N1_SOURCE_UNRESOLVED` are gone; the
  pass case stays.
- `buffalo-pages.test.ts`: the `N1_SOURCE_UNRESOLVED` halt test and its header line are gone.
- `.claude/test-growth/refs-pick-slices.md`: census reason for the planned steps (see verify below).

Every changed or deleted test/fixture path carries a `Test-Change:` trailer on commit `b0658add66`.

## Proofs (each on the tree noted; final runs on head `44f25315`)

Criterion 1: recorded run `report-exact` as custom — gate, build `--check`, build write and coverage
all exit 0; `alpha` holds `Alpha\n\nA` only, `beta` holds `Beta\n\nB\n\nExtra`.
Command: `bun …/slots/charting-cases.ts <worktree> -v` via run-check `charting-final`
(`check-charting-final-1797470385901-2508077.log`, exit 0). Same result before commit in
`check-charting-after-1797470203771-2474726.log`. Red on base recorded at planning:
`N1_SOURCE_UNRESOLVED`.

Criterion 2: same recorded run — `report-shape`, `report-matching-eyebrow`, `report-other-eyebrow`,
`eyebrow-names-other-slice` pass all three as custom and as template with the copy their refs name.
Lasting guard: eyebrow-free `pass-template-shared-source-slices` fixture passes under
`verify-extract-template-family-fixtures.ts` (`check-extract-fixtures-1797470230418-2479637.log`,
exit 0, head `b0658add66` tree) and the buffalo shared-source test passes
(`check-buffalo-n1-1797470215201-2479297.log`, exit 0).

Criterion 3: recorded run `two-single` as custom and template passes all three.
Criterion 4: recorded run `one-without-consumer` and `one-without-consumer-manifest` pass all three,
the section without `consumer` stored under bare `hub`.

Criterion 5: recorded run `scalar-unshared-h3`/`scalar-unshared-h2` pass coverage filled; blanking the
written `body` prints `SECTION_FIELD_EMPTY` (charting-cases does this itself). Kept step in
`template-shared-source.test.ts` passes filled and fails blank
(`check-stepped-tests-1797470212945-2479009.log`, 13 pass / 0 fail, exit 0).

Criterion 6: same kept step asserts the written body holds both `U-8` and `No contact training.`;
recorded run `heading-like-line-id-alone` as custom ships both.

Criterion 7: recorded run `two-single-no-consumer` exits gate 1 printing `id-collision`; kept step in
`heading-only-ref.test.ts` (`Gate 12 CLI refuses two writer sections resolving to one consumer ID`)
passes, same stepped-tests log.

Criterion 8: recorded run shows `same-slice-twice` and `bare-ref-shared` (and its eyebrow variant)
gate exit 1 on the final head. Deliberate break proof: with sibling-claim collection emptied and
`sharedSources` cleared in `candidate-binding.js`, the same sites pass the gate (`gate=0`,
`check-criterion8-break3-1797470335511-2495091.log`), then the break was reverted
(`git checkout`, file clean) and the final-head run above shows gate 1 again. Two earlier break
attempts (`check-criterion8-break-…`, `check-criterion8-break2-…`) did not lift the refusal and are
not the proof.

Criterion 9: search over `.claude/skills/` for `N1_SOURCE_`, `consumerCountByPage`,
`customN1MatchHeadings` and `<content_source>--` returns no matches. The composition contract and the
build contract state the consumer-ID rule quoted above. Remaining `props.eyebrow` mentions under
`.claude/skills/` are display-prop authoring examples, and `dev-build-emdash` still names a
`<source>--<slug>` slice key for the offer lane, which the design excludes and which never reaches
this build.

Other targeted runs, all exit 0 on the `b0658add66` tree: `verify-n1-content-source-fixtures.js`
(`check-n1-fixtures-…`, the five kept fixtures), buffalo-pages whole file 19 pass
(`check-buffalo-full-…`), section-reader 25 pass with heading-only-extraction
(`check-writer-units-tests-…`).

`akrogon verify`: first run on head `b0658add66` was red only on `check:test-census`
(`.claude/hooks` census rose +91 from the planned steps with no reason file,
`check-cheap-1797470398856-2518557.log`). Cause is in this diff, so no retry or known-red: commit
`44f25315` adds the census reason file, and verify is green on head `44f25315`
(`check-cheap-1797470422719-2523018.log`, `verify leaf …: green`). Sizes: charting-cases seconds per
site under two minutes total; each test run seconds; verify setup plus cheap under a minute each.
No paid or live run, no grant use, no slow run.

## Known limitations

- Sites that stay `gate=0` with an `ORPHAN_CONTENT` build stop after the change (template
  `report-exact`, template scalar sites, `unclaimed-h3`) are Tamdoma/tamdoma-framework#1077, out of
  scope per the design. The full agree/disagree list on the final head matches the tried form's
  recorded after-state exactly.
- Criterion 2's template form is proven for `items` bindings, as the criterion states; template
  scalar sites above are the #1077 set.
