# Design: part-label-headings

## Binding decisions, verbatim

Source: `issues/chart/satellite-content-output/forks/reader-output.md`, section Taken and its Corrections 1 and 2 (A, autopilot, 2026-10-29, round in door pane wA:pMT), quoted verbatim below. Each later correction binds over the earlier lines it names; where lines conflict, the later correction wins. Q2, Q4 and Q5 belong to sibling leaves of issue satellite-content-output and are excluded; Q3 has no leaf.

From Taken (A's pick under autopilot, 2026-10-29, `1a 2a 3a 4a 5a 6a`):

- Q1 = 1a: `normalizeLabel` drops one leading article and folds a trailing `s` per word, applied to both labels and headings; `PART_LABELS` unchanged. `assertMethodologyNote` drops `/methodology/i` and requires `ranking.label` in non-heading body text; refusal name `methodology_note_missing` kept. The "(heading plus prose)" phrase beside part labels in `page-kind-*.md` is removed. Reason: one shared transform, no second name list (C-R1), and the instruction that invites the heading goes. Rejected: 1b aliases (a second registry); labels stored without the article (template churn); a verify-side heading rule (second owner). Standing dissent: B (explicit aliases, not a fold).
- Q6 = 6a: one issue, five leaves, no blocked-by. Reason: independent outcomes; shared files are not dependencies. Standing dissent: C (C-R9, three leaves by shared file).

From Correction 1, after the final-shape check (A, autopilot, 2026-10-29):

- Q1: the "(heading plus prose)" phrase stays; it is a two-value structure annotation paired with "(prose only)" across 13 kind files (C-F5). The kind files' existing "never placeholder or field names" heading rule stands. Rest of 1a unchanged.
- Q6: one issue, four leaves (#477, #487, #474, #475), no blocked-by; #478 needs none.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation here: a bug fix, so criteria 1 and 3 show the base failing first. Proof is the leaf's own cases in the existing `write-satellite-content/test/assemble-page.test.ts`, `ranking-label-contract.test.ts` and `direction-instructions.test.ts` (criterion 4 is the existing agreement test, which reads the kind files and `PART_LABELS`), run by `bun run test:satellite-content`; criterion 2's ranked-list detection uses `_shared/libraries/ranked-list.ts` `isRankedListHeading` as its consumer reads it. Captured bodies in `.claude/hooks/tests/client-voice-spine.test.ts` that newly refuse are a consequence to check, not a new criterion. No live or model run; no new machinery.

## Leaf architecture

Owned surfaces: `assemble-page.ts` `normalizeLabel` and the `part_label_heading` loop; `content-weaver-contract.ts` `assertMethodologyNote`; tests named above.

Changed preconditions and their consumers: `normalizeLabel` output changes for every heading and label. Consumers: the part_label_heading loop only (check that no other caller of `normalizeLabel` exists; if one does, it is an `Open for the plan:` question whether it takes the new transform). `assertMethodologyNote` is called from `runReviewPageChecks` for review-kind pages except provider_review; `verify-network.ts` routes `methodology_note_missing` to review (name unchanged). Existing assembled pages with label headings refuse at their next assembly and go through the existing paragraphs repair route; no migration.

Open for the plan: how "non-heading body text" is taken from the parsed body (reuse `findBodyHeadings` line numbers or the existing paragraph splitter) so that a label printed only in a heading does not satisfy the floor.

Exclusions: `PART_LABELS` and the kind files' text unchanged; no alias list; no verify-network heading rule; ranked-list detection unchanged.
