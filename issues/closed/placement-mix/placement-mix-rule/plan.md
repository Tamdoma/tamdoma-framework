# Plan: placement-mix-rule

Debate off (`debate: "no"` in state.yaml): synthesized directly from brief and design.

## Decisions

- D1. Reviewer text: the Step 3 "Photos" paragraph in `rendered-satellite-review.md` is rewritten so placements and `photos.json` still enter the review, but photo failure is judged per entry during P1 on the PNG; set, mix, or count sameness across sites is stated as never a failure. The paragraph stays inside Step 3 to keep it near the P2 peer-comparison text and within the design's owned surface.
- D2. Reviewer findings map: the `photo` row becomes `P1 fail: concrete defect in one photo entry` with `entry_index` pointing at the defective `entries[]` index and `failure` naming the capture or `photos.json` evidence. The `photos` field set is unchanged, so `satellite-review-records.ts` and `verify-rendered-review.ts` keep working untouched.
- D3. Producer text: the photo-gate vary bullet is rewritten to "vary placements across sites where pages allow" with no mandate to repeat or exhaust a set and no enumerated list of all four types; page fit stays on the existing first bullet. The reviewer and producer then state the same rule verbatim in meaning.
- D4. `verify-rendered-review.test.ts` is left untouched: its `"placement mix repeated on site-2"` fixture strings are test inputs for the `PHOTO_REPAIR_REQUIRED` halt path, which stays. Design permits staying or rewording; staying keeps the diff to owned surfaces only.
- D5. No new tests: the change is rule text read by model agents; a prose assertion would be a vanity test. Proof is grep absence plus the diff read against the criteria. Concrete defect examples in the new text cover real gaps: the gate's `alt`-required validation misses decorative/content mismatches, and a visible broken-render is per-entry.
- D6. Open design question answered: no other `.claude/skills` `.md` restates the placement-set rule — `grep -rln "hero-background|section-background|hero-image"` over `.claude/skills/*.md` returns only `photo-gate.md`, `rendered-satellite-review.md`, and two unrelated `dev-build-astro` files (a comment and an unrelated usage). Those two are untouched.
- D7. One unit implements both files; single-unit waves are serial-solo, so A implements directly per implement-issue's rule.

## Read-first

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — Step 3 Photos paragraph (line ~94), Step 4 `photo` finding row (line ~109), P1 fail-list context (Step 2).
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — "Placement agent instructions" vary bullet (line ~46), neighboring bullets for tone.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (lines ~440-470) — `photo` finding validator; confirms the fields the finding may carry.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (lines ~232-240) — `PHOTO_REPAIR_REQUIRED` halt on any `photo` finding; untouched consumer.
- Before-state evidence: `check before-text: 0 .../implementation/check-before-text-1792580660796-1407400.log` (recorded at plan; shows the two offending lines verbatim).

## Needed interfaces

None new or changed. `photo` finding fields `{photos_path, entry_index, failure}` and the `PHOTO_REPAIR_REQUIRED` halt stay as-is; schema and validator untouched.

## Checklist

### Wave 1 (single unit — serial-solo, A implements)

**U1 — rule text rewrite**

Owns:

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`

Changes:

1. `rendered-satellite-review.md` Step 3 — replace the whole "Photos:" paragraph (line ~94) with text of this meaning: "Photos: `06-images/photos.json` still enters the review so placed entries can be judged. A photo failure is per entry, judged during P1 on the entry's page PNG: emit a `photo` finding and fail the P1 entry only on a concrete defect visible in that one placed entry — for example a non-decorative photo missing meaningful `alt` while marked otherwise, a decorative photo that clearly carries content, or a rendered photo visibly broken on the page. Two sites choosing the same placement-type set, mix or count is never a failure: no P2 pair fails and no `photo` finding names placement-type sameness."
2. `rendered-satellite-review.md` Step 4 — replace the `photo` findings-map row (line ~109) with: `| P1 fail: concrete defect in one photo entry | \`photo\` | \`photos_path\` (repo-rooted \`06-images/photos.json\`), \`entry_index\` (index into \`entries[]\` of the defective entry), \`failure\` (names the capture or photos.json evidence) |`
3. `photo-gate.md` — replace the "Collect used placements before choosing:" bullet (line ~46) with: "- Choose each placement by page fit and vary placements across sites where the pages allow: when two placements fit a page equally, prefer the one earlier sites have not used; sameness of placement types across sites is never a failure. Read-only peers and earlier affected sites' `photos.json` may be read for that tie-break, but there is no required mix and no rule to cover every placement type."

No shared test resource; no dependencies on other units.

Criteria covered: 1, 2.

## Doc checklist

Agent-facing docs changed: `rendered-satellite-review.md`, `photo-gate.md` (the two owned files). Human docs: none affected — no human-facing doc states this rule.

## Verification per done-criterion

### Criterion 1 — review file holds no set-sameness fail rule; `photo` finding covers only per-entry concrete defects

- Observation: the file's rule text after the edit; boundary is the `rendered-satellite-review.md` file itself.
- Before: line 94 fails sites on "identical mix repeated across sites"; line 109 row is "P2 fail: site-level photo placement mix repeated across sites" (see `check before-text` log above).
- After: no set/mix/count-sameness fail rule anywhere in the file; `photo` row says P1 fail, per-entry concrete defect, `entry_index` names the defective entry.
- Catches: reviewer halting `PHOTO_REPAIR_REQUIRED` on a site pair whose only sin is matching placement types — the #340 dead end.
- Proof command: `akrogon run-check --name 'no-set-rule' -- grep -nE 'placement mix|identical mix|repeated mix|set of .?entries\[\]\.placement' .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — expect exit 1 (no matches). Plus `git diff` of the file read against the criterion: the mechanical grep proves absence of the fail rule; the diff proves the row now names only per-entry defects and `entry_index` names the entry.
- Size: seconds. Rerun trigger: any edit to `rendered-satellite-review.md`.

### Criterion 2 — `photo-gate.md` placement instructions and the reviewer's photo rule state the same rule

- Observation: the two edited passages read side by side; boundary is the two `.md` files.
- Before: producer told to "mix `hero-background`, `hero-image`, `section-background` and `inline` across pages and sites" (must-mix), reviewer fails equal sets — contradictory.
- After: producer chooses by page fit and varies across sites where pages allow with no required set; reviewer judges only per-entry defects and states sameness is never a failure.
- Catches: the producer/reviewer contradiction that makes a compliant network fail every site.
- Proof command: `akrogon run-check --name 'same-rule' -- sh -c 'grep -nE "mix .hero-background|does not repeat one site|must.*mix" .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md'` — expect exit 1 (no must-mix instruction). Plus `git diff` of both files read together: both passages state choose-by-page-fit + vary-where-allowed + sameness-never-a-failure.
- Size: seconds. Rerun trigger: any edit to either file.

## Notes for review

- The `photo` finding's halt path (`PHOTO_REPAIR_REQUIRED`) is unchanged; it now carries per-entry defects only. Reviews that currently emit `photo` findings name set sameness — those finding emitters are live model runs, not committed records, so no committed fixture restates the old rule as contract.
- Design interpretation confirmed: no script changes behavior, so no new test; proof is the diff read against the criteria plus the greps above.
- Standing dissent noted: C holds the vary goal is guidance only; the plan's producer text is advisory ("where the pages allow", "prefer the one…"), consistent with that.

## Implementation notes

- 2026-10-21: F1 repair adds page-fit and vary-where-pages-allow guidance to the reviewer photo paragraph, as brief done-criterion 2 and the design's binding Q1 1a decision require both producer and reviewer to state the same rule; the existing planned side-by-side diff review proves this addition.
