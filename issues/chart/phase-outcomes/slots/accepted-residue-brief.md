# Fork brief for B: accepted-residue (chart phase-outcomes)

Intake: issues/chart/phase-outcomes/INTAKE.md (Source section for #152 mainly; #159 for batch context).

## Question
Q1: Is operator-accepted residue a valid terminal outcome, and if so how is it scoped and recorded?
(Also consider: which failure kinds may an operator accept: worker-named Coverage residue only, or also failed verification gates and HALTs?)

## Carries
- Lock L02: issues/closed/phase-completion/phase-advance/brief.md:17-28.
- Binding: forks/selection.md `## Taken` and `## Correction 2026-10-06`; forks/close-rule.md `## Taken`. Operator decisions are stated in plain words to the orchestrator, recorded through one script, never by workers.
- Related open fork: forks/review-outcome.md (question only).
