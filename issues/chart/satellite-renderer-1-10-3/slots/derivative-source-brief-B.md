# Fork notes brief: derivative-source (slot B)

You are slot B, a consultant for the chart door. Write blind fork notes, your own position, not a review of anyone.

Return path (write exactly here): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/slots/derivative-source-B.md

Reading rule: read process text by named section only, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, changed content and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Never cite line ranges of process text. You choose your own evidence in code.

Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md section "Blind peer exchange" (the five parts of a returned peer file).

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/INTAKE.md (sections "Scope", "Agent findings").

## Question

Q1. Where are the hero WebP derivatives for the `srcset` (#371) made, given that `record-expectations.ts` `importCheck` allows only built-in imports in a frozen `render.js`? Name the encode boundary, how source ownership, derivative identity and provenance are kept, which runtime or library version affects the bytes, and how repeated renders stay byte-identical. If your answer changes the intake line "Reuse the existing sharp encode in photo-intake-optimizer.ts:256-262", say so and why.

### Carries

- Locks: 1.10.3 is one new frozen version; frozen versions are never edited; `renderers/<v>/runtimes.json` pins the Bun version. Route lifecycle, debate no. Autopilot values: simplicity, function over form, removing over adding, systems thinking, speed and price.
- Taken forks (locks): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/forks/hero-scope.md section "Taken", /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/forks/leaf-shape.md section "Taken".
- Your own leaf review R3 raised this: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/slots/leaf-review-B.md.
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite (scripts, templates, test, renderers), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/photo-intake-optimizer.ts, /home/ivan/Work/infra/tamdoma/framework/node_modules/bun-types (the installed Bun 1.4.3 API types).
- No operator corrections.
