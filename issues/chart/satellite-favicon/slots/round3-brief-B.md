# Slot B brief: satellite-favicon, round 3 (independent notes)

Chart: issues/chart/satellite-favicon/. Read CHART.md and forks/favicon-identity.md, forks/catalog.md (Taken), forks/migration.md, forks/format.md.

Questions (operator answers, you research only):
- Q3. Which existing v2 sites get a separate favicon, and when: new renders only, explicit renderer upgrades, or every active v2 network? 0.3.0 networks stay excluded.
- Q6. SVG only, as today, or also a raster favicon (PNG or ICO) that Google Search lists as supported?

Do:
1. Q3: how a network moves to a new frozen renderer today (render-sites.ts, freeze-renderer.ts, runbook, satellite-current chart). What the network audit does with a site that has no favicon record under Taken Q1 1a (fails). Whether the first recording pass (Taken Q4 4a) can run without redeploying. Options, what each breaks later, recommendation.
2. Q6: verify browser support for SVG favicons (primary source: MDN or caniuse, dated) and Google's list (developers.google.com favicon-in-search). What a raster output would need here: which pinned tool already exists in the repo or its deps to rasterise SVG, and the Carries 3a recording rule. Options, what each breaks later, recommendation.
3. List any other material question an implementer would guess.

Write only to issues/chart/satellite-favicon/slots/round3-B.md. Do not read the other slot's file. Edit nothing else.
