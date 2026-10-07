# Fork brief for B: extension-authority (chart mockup-delivery)

Intake: issues/chart/mockup-delivery/INTAKE.md (Source #123 extension gap, #129, Agent findings "11 extension lists").

## Question
Q1: Which single source defines allowed mockup asset types: the Lens server MOCKUP_CONTENT_TYPES, one framework constant, or each list patched?

## Carries
- Binding: forks/video.md `## Taken` (admit .mp4, .webm, .vtt text/vtt; 25 MiB per file end to end; Lens deployed before framework limit rises).
- Binding: forks/bundle.md and forks/lens-review-set.md `## Taken`.
- Lens is a separate registered repo (/home/ivan/Work/infra/tamdoma/lens) deployed independently of framework releases; consumer repos run pinned framework releases.
- Lens-testing correction 2026-09-23 (no Lens simulation suite).

## Ask
Write a blind operator round to issues/chart/mockup-delivery/slots/extension-authority-B.md in the questions.md structure (opening paragraph, numbered questions with Research line and file:line evidence at HEAD, options with one recommended and costs, Pitfalls avoided, reply key, Challenge check). Cover: every list at HEAD that admits or types mockup asset extensions (framework and Lens), which are true policy vs MIME maps vs prose instructions vs unrelated (font-only, image-only checks), how the framework could learn Lens's accepted set (shared package, runtime endpoint, copied constant with a drift check), version skew between deployed Lens and pinned consumer releases, and where size limits live. Do not re-ask Taken decisions. Do not read other extension-authority slots.
