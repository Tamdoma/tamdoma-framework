# Opening map brief, slot B

You are consultant slot B for a chart door (A) charting framework issue #470. Work blind: do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-load-wait/slots/.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work (here: the capture code, the deploy tests and fixtures, verify logs). Reads name sections, never line ranges.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-load-wait/INTAKE.md (operator words verbatim, issue #470 verbatim, A's findings F1-F5). Operator values for picks: simplicity, function over form, removing over adding, systems thinking (loops, targets, sensors, inputs, outputs), speed and price.

## Live surfaces

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts (`captureRoute`, `captureSite`, `createRouteInterception`)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts (callers of `captureSite`)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-cf-workers-deploy/test/ (deploy-core.test.ts join prep tests, fixtures/unchanged-output/)
- the failing log /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/chain-evidence-capture/implementation/check-verify-1793184788378-3867299.log and /home/ivan/Work/infra/tamdoma/framework/issues/closed/satellite-homepage-design/home-display-copy/review-B.md
- /home/ivan/Work/infra/tamdoma/framework/node_modules/playwright-core/types/types.d.ts (`waitForLoadState`, `waitUntil`)
- /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- `akrogon flaky` output

## Locks

None. Destination repo: framework. Route: lifecycle. Related open chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-verify-time (verify time; do not re-chart it).

## Task

Write your own territory map, proportional to the work:
1. The most likely mechanism for the timeout with evidence (tier, source, date), and what would confirm or disprove it.
2. The system view: why a flaky merge test persists (loops, sensors, targets).
3. Material forks with options, your pick and reason, and what each option could break or invite later.
4. Pitfalls over the work's lifetime and what removes each.
5. A proposed leaf split.

Do not change any repo file. Measurements must use a scratch copy, not the main checkout.

Return: write your map to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-load-wait/slots/map-B.md and end your turn.
