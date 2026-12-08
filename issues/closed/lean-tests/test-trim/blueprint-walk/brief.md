# Brief: blueprint-walk

## What

Add one fast, table-driven essentials walk for blueprints, run on every merge. The driver reads each blueprint's own phase list. Per phase it runs the real resolver, handoff schema, validators and gates on a tiny recorded producer output, and advance's refusal of a missing declared output. Checkpoints stop. Only outside work is stubbed (model, build, browser, deploy, purchase, network). This leaf builds the driver and the rows for the four website blueprints (local-business, national-brand, ecommerce, technical-seo-fix) and satellite-network-v2. `blueprint-walk-rows` adds the other blueprints as data.

## Why

Operator, 2026-12-07, verbatim (via watch t1xw): "The idea is to have a minimal check per blueprint that will check the most important parts really really fast ... Just so we have some kind of a full blueprint pass of the essentials." After heavy-out and the cuts, merge verify runs no end-to-end check (issues/chart/lean-tests/forks/blueprint-essentials.md).

## Done-criteria

1. One driver in a test file under `.claude/hooks/tests/` reads each listed blueprint's phase list from the blueprint file. A phase added to a blueprint is walked with no test edit, shown on a scratch blueprint copy.
2. Each row has a small data folder with a minimal sample input and tiny recorded outputs per phase, reusing `.claude/hooks/tests/fixtures/` recordings where they exist. Per phase, the walk resolves the skill and route, passes the handoff schema, runs the phase's real validators and route-bound gates on the recorded output, and shows advance refusing a missing declared output. Each checkpoint stops.
3. Website rows: route-bound gates run on a tiny recorded dist, and the selected page reaches verified output. The technical-seo-fix row consumes only approved findings. Satellite row: approval before purchase and deploy, reject, a per-site halt and partial deploy recovery, reusing the stubs of `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. That script, its `package.json` line and its `verify-on-demand.txt` entry are deleted in the same diff.
4. Each row plants one wrong input, and the consumer refuses it before any stub side effect is recorded. Each row is shown red under that plant and green after.
5. The walk runs no build, no browser and no model. Under verify-scoped-collapse's K1 it passes with the stub launchers first on PATH. All rows together take under 10 s, and each case under 10 s (K2). The wall time is in the report.
6. The walk is wired into `framework:verify:core` as one lane, with its K3 reason file. It does not repeat the structure checks of `blueprint-resolution.test.ts` and its four siblings.
7. Proof: `akrogon run-check` on the new test file and on cheap. No full verify in the seat.
