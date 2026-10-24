# Opening map brief: satellite-page-fit, slot B

You are consultant slot B for the chart door (slot A) of chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-fit. Work blind: do not read any other slot's map file under that chart's slots/ folder.

## Task

Write an independent territory map for this chart's destination: satellite pages fit the viewport at 360px and 1440px, so photos (#320), the hero-plain banner (#334) and comparison tables (#335) never make a page scroll sideways. Cover:
1. Whether the three reports belong together in this chart or should be regrouped, and whether any is already fixed on framework main.
2. The material forks: each decision that changes the outcome, with the options and what each could break or invite later, not only now (for example: per-element CSS rules versus one general containment rule, table wrapper markup versus CSS-only, new frozen renderer version and how shipped versions/expectations are handled, how the fix is proven at 360px and 1440px).
3. Questions an experienced practitioner would ask (responsive images, flex/grid min-content overflow, wide tables on mobile, frozen renderer versioning in this repo).
4. Pitfalls over the work's lifetime and what removes each (a part of an option, a probe before handoff, a done-criterion, or an operator step).
5. Your recommended split into leaves (an independently checkable outcome per leaf) and any real dependency between them.
6. Evidence per claim with tier (operator, practitioner, better-than-training, model-knowledge), source path plus function name or URL, and date read.

Keep it compact. This repository's mechanism claims cite the inspected file and function. CSS behavior claims cite a primary source (MDN, CSS spec) or say you could not find one.

## Inputs

- Intake (operator words and GitHub reports #320, #334, #335, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-fit/INTAKE.md
- Live surface (framework repo /home/ivan/Work/infra/tamdoma/framework, renderer skill /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite): templates/styles.ts, scripts/render-page.ts (photo, hero-plain and markdown table emission), scripts/tokens-css.ts, scripts/freeze-renderer.ts, renderers/ (frozen versions, latest 1.8.4), test/ (render-page.test.ts, page-measure-case-browser.test.ts, record-expectations.ts, site-nav-e2e and other browser tests), and the rendered-review gate under /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network and test-rendered-satellite-batch.
- Lesson to weigh: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md, the 2026-09-29 line about integration deferred to the last leaf (run rendered-review checks in the renderer's tests).
- Existing locks: none on this chart. Destination repo is framework; leaves edit only TypeScript (never .js) and never paths under issues/. Autopilot is on: no human approvals are available inside the leaf.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the renderer source files above are the subject here). Name sections, never line ranges, when you read process text.

## Return

Write your map to exactly this path, and nothing else: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-fit/slots/map-B.md
Do not edit any other file.
