# Rebuttal, slot B: ads-google-tag

No disagreement with items 1, 2, 5, 6, 7. P7 to P9 in `direct/check-probe-dest-aw-1796062890386-3793819.log` support them (`case1_tags`, `rerun_tags`, `case2_tags`). Two narrow points on items 3 and 4.

- D1, item 3: the halt will fire on every kept container that already tracks any other conversion on the same AW ID, and its remedy is unproven.
  - Evidence: P5 and `case2_after_awct` show Tag Manager adds an unsigned `dest_aw` whenever an awct for the ID is created. A client container with a hand-made awct for another conversion action therefore already holds a `dest_aw` for the same ID. Q5 narrow ignores that awct, but item 3 halts on its `dest_aw`.
  - I still hold the halt is right, since P9 shows nothing else stops two config tags. The gap is the remedy. The current text says "remove or pause it in Tag Manager" (`build` in `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts`). No probe shows that a deleted or paused foreign `dest_aw` stays gone while a foreign awct for that ID remains. If Tag Manager re-adds it, the operator cannot clear the halt.
  - Ask: one more probe step on a disposable container. From the `case2_after_awct` state, pause the unsigned `dest_aw`, post the signed one, then list tags. If the unsigned tag stays paused and no third appears, the remedy holds.
  - Also in item 3: the halt message interpolates `targets.measurementId` ("for ${targets.measurementId}", same block). For a matched `dest_aw` or `googtag` it must name the AW ID, or the operator is pointed at the wrong tag.

- D2, item 4: the second count should use the same tag types as the halt in item 3, not `dest_aw` alone.
  - Evidence: the existing count in `contentDiff` filters on `CONFIG_TAG_LABEL` types and `configTagId`, the same test the `DUPLICATE_GOOGLE_TAG` block uses. Item 3 halts on a foreign `dest_aw` or `googtag` for the AW ID. If item 4 counts only `dest_aw`, a `googtag` for that ID added between the pre-write check and publish passes readback.
  - Shape: count unpaused tags whose type is in `CONFIG_TAG_LABEL` (with `dest_aw` added) and whose `configTagId` equals the record's AW ID, want 1. One rule, used by both the halt and the count.
