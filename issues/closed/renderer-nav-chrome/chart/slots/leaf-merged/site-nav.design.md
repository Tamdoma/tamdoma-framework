# Design: site-nav

## Binding decisions, verbatim

### Header and nav (framework chart renderer-nav-chrome, operator 2026-09-28, "1a")
- QX-O1: three CSS header behaviours, whole header pinned, top bar pinned, static. Static on about one site in five, allocated per network with peers reserved first. No shrink-on-scroll.
- Settled in the round (both): nav holds section roots by kind, short labels authored per site, three mobile menu presentations (drawer, overlay, sheet) that open with JS off, per-site chrome copy with a repeat check, 404 noindex with no canonical, open-menu and scrolled review captures, a new frozen renderer version.

### Excluded decisions
- Chrome copy and 404 belong to `chrome-copy`. Photos belong to `operator-photos`.

## Merge notes
- (both) Network allocation with peers reserved, not a weighted hash pick, which has no floor (`variant-assignment.ts:134-147`). Quota formula from (B).
- (C) `<details>` menus, which open with JS off and pass the review's `js_off_visibility` check (`rendered-satellite-review.md:66`). Held (B) D2: B wanted native modal dialogs with focus containment. Not taken because `showModal()` needs JS, so the menu would not open with JS off.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: criterion 8 runs the real planner, renderer and browser capture.
- Negative and edge cases: criteria 2, 3 and 8.
- End to end: criterion 8's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `dev-render-satellite`: header, nav and menu modules, styles, the menu script, `modules.json`, new frozen version.
- `arch-plan-satellite-network`: header behaviour and menu allocation.
- `arch-plan-satellite-network`: `03-ia/chrome-plan.json` (C).
- `_shared/libraries/build-record.ts` and its schema: chrome plan freshness (B).
- `_shared/libraries/satellite-site-capture.ts`, `_shared/libraries/satellite-review-records.ts`, `_shared/libraries/site-review.schema.json`, `test-audit-satellite-network/scripts/verify-rendered-review.ts` and `rendered-satellite-review.md`: new capture states and checks (B).

Dependencies: blocked by `chrome-copy`, which supplies the section-root function and labels. Held (C) F6: C wanted this blocked by `satellite-review`. Not taken because that leaf is already in phase merged, so its capture, records and repair are on main.

Scope: newly planned networks. Existing networks keep recorded renderer versions until upgraded.
