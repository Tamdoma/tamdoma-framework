# Merged map: renderer-home-bindings (#547, #548, #550)

Sources: A, slots/map-B.md, slots/map-C.md, 2026-11-04.

## Agreed (B,C)

- Q1 Home title (#547): the renderer, for the home source, takes `<title>`, og:title and the one `page.title` h1 from the `home-display.json` headline, through the existing `parseHomeDisplay` boundary; non-home titles, nav labels and plan snapshots unchanged; planner retitle rejected (`checkDrift`, strands built sites). (C) JSON-LD WebPage `name` for home can follow in the same branch; `| <Brand>` suffix stays. (B Q3) 404 reusing the home template must not take home copy: select by source route.
- Q2 Missing sidecar on a package home route halts `INPUT_MISSING` (C O1; B D4 no silent default); the fixture seed gains a sidecar. (B) empty headline passes structural parse today; find the owning gate before adding one.
- Q5 Card padding (#550): `:where(section[data-section][style] > .bg-surface-card)` padding plus first/last-child margin resets in `packageStylesheetLines`; zero specificity, package CSS still wins (B D5, C F6).
- Q6 One new frozen version after all fixes (source is 1.15.0, frozen 2026-11-04); frozen bundles and old expectations untouched; freeze then record expectations on the listed Bun runtimes (B D6, C).
- No external operation (B,C).

## Differ

- Q3 Binding shape (#548): (B) home-only `display.headline` plus a renderer-owned `display.lines` collection (0-3 lines, count changes need no redesign); (C) optional `display.headline` and `display.line.1..3` slots. Both: optional (a required binding refuses every shipped package at build, C F3), home kind only.
- Q4 Old literal templates: (B) convert only demonstrated semantic hosts reader-side, no package migration; hosts unproven, so no automatic repair can be claimed. (C) one-shot deterministic migration in `design-prep`'s upgrade block (precedent: the nav_routes chrome migration) replacing a template text node exactly equal to the current sidecar headline or a line with its binding, for sites admitted to the pin; paraphrased literals stay for the human gate. (B) matching prose fails once the sidecar has changed.
- Q7 Who pins built sites: (C) design-prep admits every built package site of the network below `RENDERER_VERSION` when its prep runs (today only emitted units), cost: a prep run re-renders and re-audits the whole package network; (B) an explicit upgrade per affected site, rollout prerequisite stated; a plain rebuild never adopts the fix.

## A's proposed pick

Q1, Q2, Q5, Q6 as agreed (JSON-LD name follows). Q3 B's collection. Q4 C's migration, with B's limit stated: it fires only on an exact match with the sidecar at migration time; a site whose sidecar already changed keeps its literal hero and needs a design repair. Q7 C's widening, scoped to the network whose design prep runs. Split: renderer leaf first (title, bindings, card, freeze), then a design-prep leaf (pin widening, migration, unit text) blocked by it.
