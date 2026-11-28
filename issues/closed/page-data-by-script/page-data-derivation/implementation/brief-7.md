# Brief 7 — check.fix U7: extractor orchestration repair (B/F1, B/F10, B/F7, A/F2, B/F3-half)

## Assignment
Repair five findings in `extract-template-family.ts` orchestration plus its fixture suite. You run AFTER U6 lands; your worktree is created at `a87ef4c71a (U6 derive-core repair landed)` which already contains the derive.ts changes (shownErrors now returns `Misfit` with `file`/`line`; assertItemStable runs at the output boundary). Findings: `review-B.md` F1, F10, F7, F3 (half), `review-A.md` F2.

## Lane HEAD
`a87ef4c71a (U6 derive-core repair landed)` — will be filled with the head containing U6's commit before you spawn.

## Files you own
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/**` (fixture additions/edits only as listed below)
- `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` only if a new expected-output mechanism is required

Do not touch `derive.ts`, `item-grammar.ts`, `writer-units.ts`, `check-review-edit.ts`, `buffalo-snapshot.test.ts`, composition readers, or hook tests.

## Findings to repair

### R1 (B/F1) — write mode exits 0 on partial failure
`extract-template-family.ts` ~line 703: failure requires EVERY member to fail. A family with `LINK_LED_BODY` on one member still writes the other files and exits 0, so callers see success with missing/stale output. C2/C4/D6: keep the full member diagnostics, but write mode must exit non-zero when ANY member produced a misfit. Keep the empty-member-set no-op exit 0. Check mode behavior unchanged.

### R2 (B/F10) — N:1 source slices computed but not applied
`resolveSharedSourceSlices` results are used only for `consumer_id` (~lines 415, 447-452, 516); the slice is never applied to which units the consumer may claim. Same whole-source refs matched by `props.eyebrow` write BOTH slices into BOTH consumers (`N1_SOURCE_SLICED` prints, exit 0, duplicated content — the `Set` masks duplicate ownership). Apply the matched slice so each consumer claims only its slice of units; the mechanism lives in the unit-claim path (derive-side claim inputs), not in consumer naming. If the repair needs a `derivePage` signature change, make it — U6 already landed; no other unit owns the call sites.
Fixture: extend or add an N:1 fixture where the two consumers use the SAME whole-source ref (not complementary fragment refs) and expected output shows each consumer with only its slice. Existing `pass-template-shared-source-slices` hard-codes fragment refs — that fixture may stay; add the whole-source case so the gap can't hide.

### R3 (B/F7) — binding-literal image values bypass the fold
`derive.ts:940-944` passthrough writes every `binding.props.*` literal; the image-literal filter (extractor ~208-209, 252) covers only `section.props`. A `binding.props.images.literal` image writes `[{slot:"image",src:"/ignored.jpg"}]` with no fold. Fix so a literal under an image-typed prop (`component_props` kind `image`/`image-array`) is ignored from EITHER literal location (`section.props` or `binding.props`) — same ignore semantics, not a misfit. Extend the `pass-literal-passthrough` fixture (or a sibling) so an ignored image literal also appears under `binding.props` and the expected output lacks it.

### R4 (A/F2) — `PROP_DUAL_SOURCE` double-reported
One defect prints twice: `deriveBoundEntry` reports at `inventoryUnits[0].line`, the section loop in the extractor reports again at `markerLine`. Emit exactly one `PAGE_DATA_MISFIT PROP_DUAL_SOURCE` per (section, prop) at the actionable location — the writer-page line where the bound text sits, not the `<!-- section -->` marker line. Update the `fail-prop-dual-source` fixture's expected outcome if it asserts count/substrings.

### R5 (B/F3 half) — `SECTION_FIELD_EMPTY` carries no location
`emitMisfits` prints `fieldErrors` as `slug/section:shown:prop` — no file:line. `shownErrors` (U6, landed) now returns `Misfit` with `file`/`line`. Merge those entries into the same emission path as other misfits so the output is `PAGE_DATA_MISFIT SECTION_FIELD_EMPTY <slug> <file>:<line> <section> <detail>` — the established line format. Review the `check-review-edit.ts` consumer only to confirm what it parses; that file is another unit's — your format must match `CODE <slug> <file>:<line> …`.

## Fixture rules
- Expected outputs regenerate ONLY where the repair changes legitimate output (R2's new fixture, R3's added literal). Do not regenerate goldens to hide failures.
- Fixture writer pages/compositions you add follow the existing fixture shape exactly (same manifest, `fixture.json`, `compositions/`, `expected/`, `writer/` layout).

## Checks
- `bun run test:extract-template-family` — full fixture suite + snapshot/item tests, must be green.
- `bun run hooks:typecheck`
- Spot-run the repaired CLI twice: once on an N:1 whole-source input (sliced output, exit 0), once on the literal-passthrough fixture (binding literal ignored).

## Constraints
- Minimum diff; no unrelated cleanup. `Test-Change:` trailers for every fixture/test path touched.
- The `--check` vs write exit semantics stay distinct; only the write-mode "any failure" rule changes.

## Report
Commit SHA(s), findings repaired with file:line, check lines (`bun run test:extract-template-family`, typecheck, spot runs) with exits, mismatches.
