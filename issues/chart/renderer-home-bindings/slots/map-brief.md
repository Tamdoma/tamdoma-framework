# Brief: opening map for chart renderer-home-bindings (seat B or C)

You are a chart consultant for /home/ivan/Work/infra/tamdoma/framework. Map the intake independently. Do not read any other seat's map.

## Reading rule

Read process text by named section: locate a section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-home-bindings/INTAKE.md

## Locks (session signposts)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-home-bindings/forks/signposts.md, section Taken. Most relevant: 2a fix at the reading layer (renderer) so existing networks repair on rebuild, one new renderer version with its pin-bump consequence stated; 5a frozen renderer bundles never edited, no client .spec edits; 6a renderer changes batched into one version; never widen what passes.

## Live surfaces (start here, go wider as needed)

- .claude/skills/dev-render-satellite/scripts/ (site-package-render.ts page.title binding, styles.ts section card, render-sites.ts RENDERER_VERSION, freeze-renderer.ts, record-expectations)
- .claude/skills/dev-render-satellite/renderers/ (frozen versions; never edited)
- .claude/skills/_shared/libraries/site-design.ts (PAGE_KIND_BINDINGS, checkPackageRender)
- .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts (home display_title, snapTitles, checkDrift)
- .claude/skills/design-satellite-homepage/ (site-design unit, home-display.json, design-prep.ts DESIGN_REPAIR_ALLOWANCE)
- satellite fixture network expectations

## Task

A territory map in under 80 lines:
1. the material forks (questions whose answer changes the fix), each with the options you see, your pick, its reason and cost;
2. what each option could break or invite later, not only now;
3. practitioner questions and pitfalls; any external operation the fix would call (it needs a real proof call before handoff);
4. evidence with tier (operator, practitioner, better-than-training for inspected code, model-knowledge), file and function, date read;
5. fog: anything material you cannot yet state as a question.

## Return

Write to exactly: seat B /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-home-bindings/slots/map-B.md, seat C /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-home-bindings/slots/map-C.md. Then run exactly one shell command: `hc send t3k "done <your seat letter>: <your return path>"`. Edit no other file.
