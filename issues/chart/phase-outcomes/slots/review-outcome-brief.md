# Fork brief for B: review-outcome (chart phase-outcomes)

Intake: issues/chart/phase-outcomes/INTAKE.md (read the Source section for #158; #159 for context).

## Question
Q1: How does a review-only batch unit record that it is done, so retry rounds carry only unfinished reviews?

## Carries
- Lock L02: issues/closed/phase-completion/phase-advance/brief.md:17-28.
- Binding: forks/close-rule.md `## Taken` (per-unit current obligations, evidence bound to artifact revision, each unit needs its own complete outcome from the shared evaluator).
- Binding: forks/accepted-residue.md `## Taken` (separate operator-accepted outcome, triage per problem, hard breaks never acceptable).
- Binding: forks/selection.md `## Taken` (active artifact set).

## Ask
Write a blind operator round to issues/chart/phase-outcomes/slots/review-outcome-B.md in the questions.md structure (opening paragraph, numbered questions with Research line and file:line evidence at HEAD, options with one recommended and costs, Pitfalls avoided, reply key, Challenge check). Cover every producer of review_only units at HEAD, not only batch-lane/batch-size-fit, and say whether review_only is one concept or several. Do not read slots/review-outcome-A.md or other review-outcome slots.
