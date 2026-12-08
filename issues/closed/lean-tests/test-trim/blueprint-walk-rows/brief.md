# Brief: blueprint-walk-rows

## What

Add the remaining blueprints as data rows to the `blueprint-walk` driver: advertising-landing-page, client-pitch-presentation, journey-strategy-audit, backlink-portfolio-audit, data-led-pr-campaign, live-site-audit and technical-seo-audit. The driver is not changed except for a demonstrated missing hook.

## Why

Operator, 2026-12-07, verbatim (via watch t1xw): "The idea is to have a minimal check per blueprint that will check the most important parts really really fast ... Just so we have some kind of a full blueprint pass of the essentials." (issues/chart/lean-tests/forks/blueprint-essentials.md)

## Done-criteria

1. Each blueprint above has a row: a small data folder with a minimal sample input and tiny recorded outputs per phase, reusing `.claude/hooks/tests/fixtures/` recordings (`backlink-audit-spine`, `technical-seo-crawl` and others) where they exist.
2. Essentials per row:
   - landing: the offer form and analytics action, and offer-slug collision refused.
   - seo audits and data-led PR: missing credentials refuse, the spend gate stops, the report is written from a recorded pull, and promotion happens only where declared.
   - pitch: approved copy and clip reach the publish package.
   - strategy: reach evidence feeds the verified report, and only reviewed output is promoted.
3. Each row plants one wrong input, and the consumer refuses it before any stub side effect. Each row is shown red under that plant and green after.
4. All rows of the walk together, including `blueprint-walk`'s, stay under 10 s, and each case under 10 s. No build, browser or model is used. The wall time is in the report.
5. Each row's data comes with the leaf's K3 reason file.
6. Proof: `akrogon run-check` on the walk's test file and on cheap. No full verify in the seat.
