# Fork notes brief: hero-scope (slot B)

You are slot B, a consultant for the chart door. Write blind fork notes, your own position, not a review of anyone.

Return path (write exactly here): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/slots/hero-scope-B.md

Reading rule: read process text by named section only, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, changed content and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Never cite line ranges of process text. You choose your own evidence in code.

Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (the five parts of a returned peer file).

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/INTAKE.md (sections "Scope", "Source: Tamdoma/tamdoma-framework#366", "Source: Tamdoma/tamdoma-framework#371", "Agent findings").

## Question

Q1. Which part of #366 ships in renderer 1.10.3, and exactly what does the homepage hero look like when it ships (markup and CSS contract, which hero variants, how text stays readable over the photo, how the dark-mode contrast audit and #371's change of the hero photo from CSS background to `<img>` interact with it)?

### Carries

- Locks: 1.10.3 is one new frozen renderer version; frozen versions are never edited (`freeze-renderer.ts` refuses an existing version). Route lifecycle, debate no.
- Off route already: approved homepage headline source in place of "Home", hub guide grid, procedure path/timeline, styled nav with Contact CTA, per-site palettes, mockup steering. #366 stays open and is in no leaf's sources.
- Related fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/forks/leaf-shape.md (Question only).
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite (scripts/render-page.ts heroModule, templates/styles.ts hero and surface rules), the contrast audit in /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network.
- No operator corrections.
