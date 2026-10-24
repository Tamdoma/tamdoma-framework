# Variant pool size (#321)

## Question

Q1. How do 10 and 15 site networks get distinct (hero, columns) and (header_nav, footer) pairs: grow both pools with visibly distinct modules and a new frozen renderer, or weaken the distinctness rule?

Q2. Does the pool leaf wait for `satellite-viewport-fit` to merge?

### Carries

- No locks. Package sizes 5, 10, 15 (`.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`). Lesson: LESSONS.md 2026-09-29 frozen renderer suites and re-recorded expectations.
- Related: [assignment-prepass](assignment-prepass.md); open leaf `issues/open/satellite-page-fit/satellite-viewport-fit`.

## Findings

Map exchange: [../slots/map-merged.md](../slots/map-merged.md) (M5, M6, M9, D4, D5, R3, R4, R6).

- better-than-training · `S/modules.json`, `S/renderers/1.8.4/modules.json`, `S/scripts/render-page.ts` `RENDERED_MODULES`, `heroModule`, `S/templates/styles.ts`, `S/test/variant-geometry.test.ts`, `S/test/package-pool-size.test.ts`, `S/scripts/freeze-renderer.ts` · read 2026-10-21 · pools are 3x2 = 6 per axis; a probe of `assignNetworkPairs` halts at 10 and 15 (B); the guard test covers contact and identity pools but not variant pairs (C); `variant-geometry.test.ts` holds hand-written module lists (C); hero-plain and hero-lede differ in source, closest with an empty meta description (A,B,C); `freeze-renderer.ts` halts `RENDERER_VERSION_FROZEN` on an existing folder (C).
- Reviewer rule (`rendered-satellite-review.md` Step 3 main and chrome) fails a site pair sharing both slots of a pair, so the pair rule is the visible standard (A,B,C).
- B: at least 15 is enough capacity; C: headroom above 15 for review-pinned pairs.

## Taken

A's pick under autopilot, 2026-10-21 (not operator words): 1a, 2a.

- Q1 1a: add visibly distinct modules so each pair pool, (hero x columns) and (header_nav x footer), holds at least 16 pairs; the plan picks the module split; one new frozen version via `freeze-renderer.ts`; the package-pool guard covers the variant pair pools; module lists in the geometry proof come from modules.json. Rejected a weaker tuple rule (same main pair looks alike) and capping package size (contradicts sold packages). Reason: keeps the reviewer's visible standard; 16 costs the same 6 new modules as 15 and leaves headroom (C; B accepts 16).
- Q2 2a: `blocked-by: satellite-viewport-fit`. Both freeze a renderer derived from the same source files and the freeze refuses an existing folder, so parallel work forces renumbering and re-freezing (B,C; A's merge-rebase view dropped).
- Binding avoidance: new modules exist only in the new version's table; every pre-existing `renderers/<v>/` folder and expectation file stays byte-identical; each hero module stays distinct with an empty meta description.
- Standing dissent: none.
