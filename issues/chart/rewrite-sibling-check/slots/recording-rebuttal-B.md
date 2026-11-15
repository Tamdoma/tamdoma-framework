# Recording rebuttal B

## Q1

The run-limit attribution is wrong. B proposed one invocation with no automatic retry, not “one plus a named non-leaf retry” (`issues/chart/rewrite-sibling-check/slots/recording-merged.md:10`, `:36`). A second invocation needs explicit coverage in the grant. The existing standing rule does not make an external failure a budget/run-limit exemption (`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15`).

## Q2

The proposed free check is insufficient to certify the five retained review stages (`issues/chart/rewrite-sibling-check/slots/recording-merged.md:22`). Inspect their seeded **before** pages and the criteria they prove, not only old repeat-removal log rows. The changed precedence can affect what the reviewer retains, including facts that had no deletion row. No assertion reading a log row does not establish that the model-stage behavior is unaffected. The current review judges every passage and treats repetition as a defect (`.claude/skills/write-review-copy/SKILL.md:120`, `:121`), while the product lane independently requires each known fact by meaning (`.claude/skills/write-review-copy/subroutines/lanes/website.md:26`).

I retain the six-review-stage refresh pick unless that input/criterion audit establishes why a particular stage can remain historical evidence without proving the changed rule. A smaller supported capture is preferable to unchanged upstream research runs. Do not invent a stage-only CLI or approve full recaptures beyond N1.

## Q3

none
