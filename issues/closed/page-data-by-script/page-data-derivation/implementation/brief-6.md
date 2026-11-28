# Brief 6 — check.fix U6: derivation-core repair (B/F2, B/F4, A/F3, A/F4, B/F3-half)

## Assignment
Repair five check.review findings in the derivation core. This is a repair of landed product code on the leaf lane, not a new feature. Findings and their evidence are in `review-B.md` (F2, F3 second half, F4) and `review-A.md` (F3, F4 as A/F3, A/F4) under the leaf folder.

## Lane HEAD
`2fddcca184372ad7ca00fd416374271d5fc5ea84` — the leaf worktree HEAD you check out. B's check.repair commits are already on it.

## Files you own
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts`
- `.claude/skills/dev-build-astro/scripts/lib/page-data/item-grammar.ts`
- `.claude/skills/dev-build-astro/scripts/lib/page-data/writer-units.ts`
- `.claude/skills/dev-build-astro/test/page-data/item-stability.test.ts`

Do not touch `extract-template-family.ts`, `check-review-edit.ts`, `buffalo-snapshot.test.ts`, readers under `scripts/lib/composition/`, or any fixture dir. Another unit owns those.

## Findings to repair

### R1 (B/F2 + A/F1) — wire the stability gate; H3 items bypass `linkBody`
`assertItemStable` is imported at `derive.ts:17` but never invoked; the gate the design (plan D5, brief criterion 11) promises is dead code. Also `item-grammar.ts` H3 branch (~line 197) copies the item child markdown verbatim into `content`, bypassing `linkBody`/`links`, so link-only or link-led H3 bodies write unstable items instead of `LINK_LED_BODY`.

Required:
- Call `assertItemStable` on every item the derivation writes — items and item-array values, including `groups[].items` — at the output boundary of `deriveBoundEntry` (after all item production, before the entry returns). An unstable item must surface as the `ITEM_NOT_NORMALIZED` misfit via `normalizeItem` comparison, using the existing helper; do not duplicate its logic.
- Run the H3 item's child markdown through the same link-handling path other item bodies use (`linkBody`/`links` fold), so a link-led H3 body produces `LINK_LED_BODY` and a link-only body produces `href`.
- Extend `item-stability.test.ts` so a case drives the real production path (`deriveBoundEntry` or `derivePage` on constructed units), not only the helper in isolation. Keep existing cases.

### R2 (B/F4) — heading/prose claims must match by source identity, not text
`derive.ts` ~627-645: leaf-parity dedupe compares `leafText === text` across ALL unit kinds. When a section H2's text is repeated in the following paragraph, the paragraph unit claims the `heading` prop (or vice versa), moving linked prose into a heading prop. Fix so a unit is only eligible for a role's claim when the unit kind matches what the role reads — the `heading` claim may only consume a `heading`-kind unit; `content`-kind props consume non-heading text units. Preserve the still-correct dedupe: paragraph/list-line/quote units that duplicate the *same kind's* parent text still dedupe (the `### 2. Repair` heading-vs-item case is heading→item dedupe and remains valid). The smallest correct change: match on unit kind, not just text equality.

### R3 (A/F3) — attribution regex typo
`derive.ts:610`: `/^[-—–]s*/` lost the backslash. It must be `/^[-—–]\s*/`. An attribution line `—sarah` currently loses the `s`.

### R4 (A/F4) — ordinal stripping is out of contract scope
`writer-units.ts` applies `stripOrdinal` (`^\d+[.)]\s+`) to every heading's `text` and every list-line's text. Design D4 / K1 grants the strip only to an H3 unit in a `process-steps` section — authored `## 2. Second office` or `- 1. …` text elsewhere is copy, not markdown. Scope the strip: only `kind === 'h3'` units whose section role is `process-steps` get `text`/`line` normalized; every other heading and all list items keep their text verbatim. The `id`/`slug` derivation may still ignore the ordinal form. Keep the process-steps normalization itself working (buffalo step H3s `### 1. Call us…` must still normalize).

### R5 (B/F3 half) — `shownErrors` must carry file and line
`shownErrors` returns `{file?,line?,sectionId,prop,detail}`-shaped objects but today emits no `file`/`line`, so `SECTION_FIELD_EMPTY` prints `slug/section:shown:prop` with no location. Change the return to the same `Misfit` shape the other errors use — each entry gains `file` (the writer page path relative to the members dir, as other misfits use) and `line` (the line the shown field's binding names, or the section start line when the field has no single unit). The extractor consumes this in a later unit; pin the shape to `Misfit` exactly.

## Constraints
- Minimum diff. No refactors, no renames, no abstractions the findings don't need.
- `assertItemStable` already exists in `item-grammar.ts` — call it, don't re-implement.
- Every test file you change needs `Test-Change:` trailers in your commit (`path <source and reason>`).
- Follow the file's existing biome style (the leaf's lint config runs on it).
- The dedupe eligibility change in R2 must not re-break the `### 2. Repair` heading-vs-item dedupe (whole-word containment vs item content stays).

## Checks
From the worktree root (bun runs .ts directly):
- `bun test .claude/skills/dev-build-astro/test/page-data/item-stability.test.ts`
- `bun run hooks:typecheck`
- `bun run test:extract-template-family` — the fixture suite must stay green; any red you cause is yours to fix (if an existing fixture expectation is wrong under the repaired contract, report it as a mismatch, don't edit the fixture).

## Report
Commit message: `fix(page-data): <short>` style, `Test-Change:` trailers for every test path. Report back: commit SHA, findings repaired, checks run with exit codes, any mismatches.
