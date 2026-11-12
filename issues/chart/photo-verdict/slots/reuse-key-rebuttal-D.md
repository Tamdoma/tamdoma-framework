# Rebuttal, chart photo-verdict, fork reuse-key, slot D

D, 2026-11-12, HEAD 25b9ba5ad3. Disagreements only. Tier H = read at HEAD by me today. Paths under `.claude/skills/`.

## Q2

- R1 E3 is listed as a rival option. It is E1 without the text edits, not a different design. Under E1 the script already discards a reviewer answer for a carried photo, so the script half can land first and be proven with no model call, and the text edits follow when N1 is answered. Framing E3 as an option hides that the N1 answer blocks only the token saving, not the fix for #616. Evidence: my return Q2, "Verdict stability is provable with no model call".
- R2 E3's cost line "no model-facing change, so no paid proof" holds only if the merge lives inside `writeSiteReview` itself. The reviewer runs the writer through a literal command in `rendered-satellite-review.md` Step 3 (`bun -e '... writeSiteReview ...'`) (H). A new wrapper function changes that command text, which is model-facing. `writeSiteReview` has no other production caller, only tests (H, grep: `satellite-review-records.test.ts`, `all-kind-review.test.ts`, `run-fixtures.ts`, `admin-satellite-discard/test/fixture.ts`, two workspace fixtures). So the merge can go inside it and the command stays as written. Cost to record: those tests then need "no snapshot" to mean "nothing carried", which must be a stated state (first review of a site), not a silent skip.
- R3 The model-facing list omits two texts:
  - the write command in Step 3, if R2 goes the wrapper way. My return listed it ("Step 3 Photos paragraph and its write command").
  - `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` step 4, which states the verdict binding in words ("every entry gets exactly one verdict ... `rule_version` is the current rule version") (H). It must gain the key and the snapshot equality. It describes script behavior and no script outcome depends on it, so I would not spend a paid call on it, but it is a changed instruction text and the list should name it.
- R4 Snapshot inside network `08-review/request.json` (B), tagged "no new file". The cost is missing. The reviewer has to read its carried list (E1 text, "judge only uncarried photos"), so each site's unit would read one file holding every site's verdicts. `test-rendered-satellite-batch/SKILL.md` forbids reading another unit's review (H: "Never read another unit's `path` review file unless that unit's mode is `review`"), and neither that skill nor the review subroutine reads `request.json` today (H, grep: no hit). A per-site file keeps the reviewer inside its own site. This cost disappears only under E3 (reviewer never reads the snapshot).
- R5 Withdrawn from my own return, not attributed in the merged notes: my pitfall said the snapshot may be "rebuilt on resume". B is right that a snapshot rebuilt after a unit overwrote its review proves nothing. The original snapshot stands on resume.

## Q3

- R6 "Only tests read the message, by included tokens (C)". The operator also reads it: `rendered-review-verify.md` routes this halt to an operator-run photo gate (H, my fact-finder quoted its line 44 earlier today; I did not re-read it). So the message is the repair's only input and its content is a contract: each line needs what a `--placements` reply needs (site, entry index, `photos.json` path). That is why I add `asset_href`, since `entry_index` alone goes stale once any entry of the site is re-placed.

## Misattribution

- R7 Unasked questions: "D: drop it from the rule". I asked whether the rule should drop "provenance context". I did not recommend it. My pick is no change to the rule in this chart.

## Not disputed but unverified by me

- R8 A's consumer evidence (all 10 flips hold the same K1 inputs) is A's read. I confirmed only site-14 at the map. I did confirm today that `_content_hashes[page]` equals the current body on any built site: `site-dist.ts` halts `PHOTO_PLACEMENT_STALE` both per hash key and per entry (H).
