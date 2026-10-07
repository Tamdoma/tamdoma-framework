# Fork brief for B: bundle (chart mockup-delivery)

Intake: issues/chart/mockup-delivery/INTAKE.md (Source #127 mainly; #123, #129 for context).

## Question
Q1: Does a mockup ship as a self-contained bundle with its photos inside, or do review and Lens serve external media roots?

## Carries
- Binding: issues/chart/phase-outcomes/forks/selection.md `## Taken` and `## Correction` (import F1-F3: reference mapping, full dependency set including CSS-referenced files, isolated hashed snapshot).
- Binding: issues/chart/mockup-delivery/forks/lens-review-set.md `## Taken` (publication reads the active set and its dependency closure; Lens mirror/prune).
- Lock L01; correction 2026-09-23: Lens-specific testing dropped, Lens-safe output rules stay.
- Related open forks (questions only): video, extension-authority, direct-route, motion-analysis. Related chart: issues/chart/media-delivery (questions only).

## Ask
Write a blind operator round to issues/chart/mockup-delivery/slots/bundle-B.md in the questions.md structure (opening paragraph, numbered questions with Research line and file:line evidence at HEAD, options with one recommended and costs, Pitfalls avoided, reply key, Challenge check). Cover every producer and consumer of mockup photo paths (builder, assembler, review server, staging, Lens limits, refine, downstream components/build reuse of mockup photos), size handling against Lens per-file limits, and when the copy happens. Do not re-ask what Taken files bind. Do not read other bundle slots.
