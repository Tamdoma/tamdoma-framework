# Fork notes brief: leaf-shape (slot B)

You are slot B, a consultant for the chart door. Write blind fork notes, your own position, not a review of anyone.

Return path (write exactly here): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/slots/leaf-shape-B.md

Reading rule: read process text by named section only, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, changed content and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Never cite line ranges of process text. You choose your own evidence in code.

Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (the five parts of a returned peer file). Leaf rules you may need: /home/ivan/.claude/skills/chart-issues/assets/shapes.md section "Preflight and validation", and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/INTAKE.md (sections "Scope", "Agent findings").

## Question

Q1. How is this release split into leaves: one leaf owning all six fixes plus the 1.10.3 freeze, a set of source-fix leaves plus one freeze leaf blocked by them, or another grouping? For your pick, name what each leaf's done-criteria are proven by (existing tests, existing browser tests, the existing per-site audit including its Lighthouse floor, or a live run), whether any live run is needed, and whether the fixes can merge to main before the freeze without breaking any check that compares live renderer source with the frozen current version.

### Carries

- Locks: 1.10.3 is one new frozen version; `freeze-renderer.ts` refuses an existing version; frozen versions are never edited. Route lifecycle, debate no. Under autopilot the operator's values are simplicity, function over form, removing over adding, systems thinking, speed and price.
- Taken fork /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/forks/hero-scope.md section "Taken" (read it; it is a lock now).
- No other open leaf edits renderer bundle files (checked by A 2026-10-23 across issues/open designs; you may verify).
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite (scripts, templates, test, renderers), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network/scripts (audit-core.ts Lighthouse floor), /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md.
- No operator corrections.
