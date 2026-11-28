# Brief 9 — check.fix U9: website-review lane + Buffalo snapshot repair (B/F3, B/F1-tail, A/F4-tail, B/F4-tail)

## Assignment
Repair the `check website` review lane and the Buffalo snapshot test so they accept the corrected product behavior. You run LAST, after U6/U7/U8 land; `9117758bd8 (U6+U7+U8 all landed)` contains all of them. Findings: `review-B.md` F3 (primary), F1 tail, F4 tail; `review-A.md` F4 tail.

## Lane HEAD
`9117758bd8 (U6+U7+U8 all landed)` — filled before spawn; contains all repairs.

## Files you own
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts`
- `.claude/hooks/tests/check-review-edit-derivation.test.ts`
- `.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts`
- `.claude/skills/dev-build-astro/test/buffalo-snapshot/expected-outcomes.yaml` (only if a locked misfit's line/format legitimately changed)

Do not touch extractor/derive/readers or fixture dirs.

## Findings to repair

### R1 (B/F3) — website review loses binding drift and its location
Two defects in `check-review-edit.ts`:

(a) ~lines 392-426: the lane counts ALL misfits printed by the family run, including misfits belonging to other members, before filtering to the selected member. When a different member's misfit prints earlier than the selected member's structural halt, the halt is suppressed and only the pre-existing marker finding prints — the selected rewrite's binding drift is lost, and an early structural halt after another member's misfit makes the selected member's findings vanish.

Fix: per-member accounting — collect the extractor's `PAGE_DATA_MISFIT` lines keyed by the page slug they name, attribute them to the member they belong to, and report the selected member's own findings plus any family-level `COMPOSITION_IGNORED` halt. A member's misfit must not mask or replace another member's halt.

(b) `SECTION_FIELD_EMPTY` lines now carry `<file>:<line>` (U7 landed; format `PAGE_DATA_MISFIT SECTION_FIELD_EMPTY <slug> <file>:<line> <section> <detail>`). Parse and preserve that location in the emitted `REVIEW_EDIT_FINDING … <file>:<line>` — blank shown fields must keep their actionable location, not collapse to a bare `slug/section:shown:prop` string.

Add hook-test cases to `check-review-edit-derivation.test.ts`: (i) a selected member whose binding renames while another member's pre-existing misfit prints first — the selected member's binding finding must still appear; (ii) an early structural halt after another member's misfit — findings for the selected member still produced; (iii) a blank `shown` misfit — emitted finding carries `file:line`.

### R2 (B/F1 tail) — snapshot write-mode exit expectation
`buffalo-snapshot.test.ts` ~line 284 asserts exit 0 on write. The extractor (U7 landed) now exits non-zero when ANY member misfits — and the snapshot's `location-sanborn`/`home` families have locked misfits (gasport `LINK_LED_BODY`, lancaster). Update the write-mode assertion: expect non-zero exit for families with locked misfits, exit 0 for clean families, and still require all member files that derive to be written. Check-mode run expectations unchanged (`--check` semantics are the harness's lane). The four locked misfits in `expected-outcomes.yaml` are still the expected output set.

### R3 (A/F4 tail) — snapshot oracle must not strip ordinals globally
`unitLine` strips `^\d+[.)]\s+` from every line it compares, masking the previous global `stripOrdinal` bug and now masking nothing — but it also can't detect a regression that eats authored `N.` text. Make the oracle match the contract: only strip the leading ordinal when the line's unit is an H3 inside `process-steps` (or compare against the grammar's actual `text` field rather than re-deriving it). The goal: the oracle detects verbatim-copy violations outside process-steps while still accepting the legit normalization inside them.

### R4 (B/F4 tail) — snapshot oracle must prove unit→prop assignment
The oracle only checks text containment among bound props, so it passed while a paragraph's text sat in `heading` (B/F4). Strengthen the oracle so each bound prop's text is checked against units of the matching kind — `heading`-prop text must come from a heading unit, `content`-prop text from non-heading text units — while keeping the heading `>= 1` count rule for legit sibling echo. Do not rebuild the whole oracle; tighten the claim check.

## Constraints
- Minimum diff. `Test-Change:` trailers for `buffalo-snapshot.test.ts`, `check-review-edit-derivation.test.ts`, and `expected-outcomes.yaml`.
- The four locked misfits stay in `expected-outcomes.yaml`; their printed line updates only if the new emission format legitimately changed it. Additionally, the now-wired `assertItemStable` gate (U6, landed) surfaces REAL misfits the gate could not previously report: lancaster (`LINK_LED_BODY` + `ITEM_NOT_NORMALIZED`), gasport (`ITEM_NOT_NORMALIZED` co-report), youngstown (`ITEM_NOT_NORMALIZED` on an unstable table-cell content `[a](/x), [b](/y)`). These are contract-correct reports — add them to the locked outcomes as they actually print; do not suppress them by weakening the test.
- `SECTION_FIELD_EMPTY` lines now print `PAGE_DATA_MISFIT SECTION_FIELD_EMPTY <slug> <file>:<line> <cid> shown:<field>` — R1(b) must parse that.
- The lane's `copy_shape`/`binding_drift` classification (D12) stays.

## Checks
- `bun test .claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts --isolate` (or the alias) — 19+ cases green.
- `bun test .claude/hooks/tests/check-review-edit-derivation.test.ts` — green.
- `bun run hooks:typecheck`
- Confirm the four locked misfits still print on a check run.

## Report
Commit SHA(s), findings repaired, check lines with exits, mismatches.
