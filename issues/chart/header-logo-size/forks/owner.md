# Owner of #416

## Question

Q1. Does `issues/open/satellite-generated-design/renderer-package-cutover` already deliver #416, or does #416 need its own leaf or a 1.11.3 freeze?

### Carries

- Shared opening map K4 (`issues/chart/satellite-slugs/slots/map-merged.md:19`): full match with renderer-package-cutover, no 1.11.3 freeze (A,B).
- Old A's split pick (Mode record, handover 2026-10-26T20:06:16Z): #416 closed with `akrogon close` after that leaf merges, no new leaf.
- Operator 2026-10-26: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."

## Findings

- better-than-training · `issues/open/satellite-generated-design/renderer-package-cutover/brief.md` criterion 1, read 2026-10-26 · "the header shows the package logo in a box sized from the logo's `viewBox` before it loads, so it shifts nothing (#416 class)". The leaf is in phase `implement` (state.yaml).
- better-than-training · same brief criterion 2 · the built fixture site passes the existing audit including the Lighthouse floor, with preload for first-screen faces. #410, the other half of the reported CLS 0.34, is in that leaf's `sources`.
- better-than-training · `renderer-package-cutover/design.md:16` and `:19` · frozen pooled renderers serve only already-built sites, and a new or redesigned site cannot resolve a pooled version. The #416 reproduction (build a new designed network) therefore lands on 1.12.0 after the leaf.
- Contradiction: `issues/chart/satellite-generated-design/CHART.md:47` recorded #416 as a partial match because pinned 1.11.x sites keep the defect. Resolved here: the defect stays only in frozen bundles used to rebuild already-built sites, which passed the audit when built. A 1.11.3 freeze would add a pooled version the epic retires.
- Live code, read 2026-10-26: `.claude/skills/dev-render-satellite/scripts/render-page.ts:229` still emits `<img class="site-mark">` with no size on main, as reported.
- Gap: #416 is not in the leaf's `sources`, so the leaf completion does not close it. The close step under Pending steps covers this.
- `grep` over `issues/open`, `issues/closed` and `issues/chart` finds #416 owned only by renderer-package-cutover (brief) and this chart. GitHub state OPEN on 2026-10-26.

## Taken

A's pick (autopilot, 2026-10-26): 1a, full match with renderer-package-cutover criterion 1, no new leaf, no 1.11.3 freeze. #416 closes after that leaf lands and main is checked. Reason: the leaf already owns the sized logo box and deletes the favicon-as-logo header that carries the bug, so a separate fix or freeze would patch a path being retired (removing over adding, price). Rejected: 1b, freeze 1.11.3 with `width`/`height` on `site-mark` plus the #410 font fix (adds a pooled version only rebuilds of built sites could use, and `design-prep.ts` repins to `DESIGN_MIN_RENDERER` anyway per #416 Urgency); 1c, a standalone leaf on 1.12.0 (duplicates criterion 1). Consultant dissent: none, B not prompted because the shared map holds B's agreement on K4.
