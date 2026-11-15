# recording final check, slot D (2026-11-14)

Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude`. `FX` = `hooks/tests/fixtures/client-voice-spine`. Read today, nothing run.

## Defects

- F1, C1's last clause contradicts a kept recording and the "only narrows" reason. C1 says a cross-page business-record fact outside the four exemptions "stays a defect", citing the removed $145 line (`FX/review/website/log.md:27`). The kept local review decided the opposite: `FX/local/recording/review/log.md:36` keeps "the USP sentences (one-on-one, same therapist, insurance and $145 self-pay)" on all three service pages as "core business facts ... that each page needs on its own. They are not repeated copy." So the two recorded reviews judged this case differently under today's text, and C1 turns one of the two judgments into a written rule. That is a new instruction, not a narrowing, and the Q2 reason for keeping local ("a kept recording changes only through a recorded removal or rewording C1 now forbids") does not cover it: a fresh local run under C1 would be told to remove what the recording kept.
  - It is also a function loss on the rewrite walk. A rewritten service page would lose its price and insurance line because an untouched sibling states them.
  - Fix: drop the clause "and so does a business-record fact that is not one of the above" and its example. C1 then only lists what is not a defect, `skills/write-review-copy/SKILL.md:121` keeps governing everything else as it does today, and the "only narrows" reason holds for all five kept recordings.
- F2, no stated proof that the review edit reaches page JSON. Q1's replay asserts the plant is gone from the `sports-injury` page and `pelvic-floor` is byte-identical. Nothing asserts the extracted output. The leaf criterion A named as unproven is exactly this (`issues/chart/rewrite-sibling-check/forks/sibling-owner.md`, Proofs, K1 limits). Fix: also assert the planted paragraph is absent from the recorded page JSON and rendered HTML for `sports-injury`, next to the existing token checks (`hooks/tests/website-rewrite.test.ts:292-302`). This also proves the order: an extraction run before the review would carry the plant.
- F3, "a structural output the writer brief requires" names more than is meant. The brief's section lists frontmatter, section markers, the H1, the hero's hook, value line and CTA line, real links, proper nouns and the metadata delimiter (`skills/write-content/libraries/writer-brief.md:35-44`). "Proper nouns only from the records" and "real links only" are limits, not required passages, and the lane already freezes frontmatter and markers (`skills/write-review-copy/subroutines/lanes/website.md:18-22`). An implementer has to guess which items the exemption covers. The kept logs show the two that matter: the hero CTA line and the spec's internal link (`FX/ecommerce/equivalent-fact/artifacts/workspaces/website/logs/writing/write-review-copy/2026-10-18-granite-run-supply-content-writing-review.md:19`, `:23`). Fix: name those two, or cite the brief line for the hero (`writer-brief.md:40`).
- F4, the post-sync snapshot has no stated home. Q1's replay and Q3's expected set both read it, so it must be a committed fixture file. The rewrite case already commits `hashes-before.json` and `hashes-after.json` (`FX/website/README.md:24`). Say the snapshot is a third hashes file there, written by the driver.

## File facts

- Q2 cites the ecommerce logs as `log.md`. The files are `FX/ecommerce/<case>/artifacts/workspaces/website/logs/writing/write-review-copy/2026-10-18-granite-run-supply-content-writing-review.md`. Only `review/website` and `local/recording/review` have a `log.md`.
- `contradict-fact :19` is listed among repeat rows. It is an insert of a missing hero value line, CTA and price ("Matches sibling product heroes"), not a repeat removal. It does not change the conclusion.

## Checked, no defect

- The cross-page rows I read in the kept logs agree with the shape once F1 is fixed: local `:19`, `:24` are discretionary service copy; omit-fact `:29` removes a within-page price repeat and rewords a link line; equivalent-fact `:19`, `:23` remove a second link on the same page.
- Q3 as written is consistent with the driver order (`FX/scripts/capture-website.ts:797-801`).
