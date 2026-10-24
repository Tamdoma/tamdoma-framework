# Opening map brief: satellite-layout-spread, slot C

You are consultant slot C for the chart door (slot A) of chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-layout-spread. Work blind: do not read any other slot's map file under that chart's slots/ folder.

## Task

Write an independent territory map for this chart's destination: per-site variant assignments and photo placements spread across a satellite network, so the photo gate never halts on a valid renderer upgrade and rendered review never fails a site for a mix it was told to use (#321, #326, #340). Cover:
1. Whether the three reports belong together in this chart or should be regrouped into separate issues, and whether any part is already fixed on framework main (check git history and the live code, not only the reports, which cite consumer copies).
2. The material forks: each decision that changes the outcome, with the options and what each could break or invite later, not only now. Examples to test, not to accept: who writes a site's first variant assignment (photo gate versus network spread) and whether existing seeded files are re-spread; how large the module pool must be for the network sizes the blueprint allows and whether that needs new modules and a new frozen renderer version, or a smaller distinctness rule; whether hero-plain and hero-lede really render alike; how the photo gate gets past a pending renderer_upgrade (migrate in the gate, skip the version check in prepare, re-record hashes without prepare, or order network-build differently); which rule owns placement-mix variety, producer or reviewer, and what "distinct mix" means so a network of N sites can always satisfy it.
3. Questions an experienced practitioner would ask (deterministic assignment, network footprint detection, frozen renderer versioning and shipped-version expectations in this repo).
4. Pitfalls over the work's lifetime and what removes each (a part of an option, a probe before handoff, a done-criterion, or an operator step).
5. Your recommended split into leaves (one independently checkable outcome per leaf) and any real dependency between them.
6. Evidence per claim with tier (operator, practitioner, better-than-training, model-knowledge), source path plus function name or URL, and date read.

Keep it compact. This repository's mechanism claims cite the inspected file and function.

## Inputs

- Intake (operator words and GitHub reports #321, #326, #340, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-layout-spread/INTAKE.md
- Live surface (framework repo /home/ivan/Work/infra/tamdoma/framework, renderer skill /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite): scripts/photo-gate.ts, scripts/site-dist.ts, scripts/variant-assignment.ts, scripts/render-sites.ts, renderers/1.8.4/modules.json, templates/, subroutines/phases/photo-gate.md, test/; the reviewer rule /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md; the gate /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md and its scripts/verify-rendered-review.ts; the blueprint's network-size limits (find where satellite-network-v2 or the network config schema bounds site count).
- Lessons to weigh, in /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md: the 2026-09-29 line about an occupancy scan reading the pre-migration value (ensureNetworkAssignments before migrateVariantAssignment), the 2026-09-29 line about integration deferred to the last leaf (share one function between writer and checker, prove a check is satisfiable at target scale), and the 2026-09-29 line about frozen renderer suites and re-recorded expectations.
- Existing locks: none on this chart. An open leaf, /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-page-fit/satellite-viewport-fit (brief.md), will also freeze a new renderer version; say whether this chart's work collides with it. Destination repo is framework; leaves edit only TypeScript (never .js) and never paths under issues/. Autopilot is on: no human approvals are available inside a leaf.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the renderer, gate and reviewer files above are the subject here). Name sections, never line ranges, when you read process text.

## Return

Write your map to exactly this path, and nothing else: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-layout-spread/slots/map-C.md
Do not edit any other file.
