# Opening map brief, slot B

You are consultant slot B for a chart door (A) charting framework issue #456. Work blind: do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-verify-time/slots/.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. Sections not yet read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work (here: the test runner, package.json scripts, the verify logs). Reads name sections, never line ranges.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-verify-time/INTAKE.md (operator words verbatim, issue #456 verbatim, A's inspected findings F1-F5). The operator's goal: merge verify drastically faster and simpler, faster than the 4-6 min before the cutover, and the problem "fixed yesterday" solved in a better way. The operator asks for a systems view: reinforcing and balancing loops, targets, sensors, inputs and outputs.

## Live surfaces

- /home/ivan/Work/infra/tamdoma/framework/package.json scripts `framework:verify*`, `test:satellite-network`, `test:satellite-fixture-network`
- /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts (`chainRunBuild`, `execChainSiteRender`, `execChainVarietyReview`, the `--child` determinism loop, `mainRelSet`)
- /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/test/ (test files importing the runner)
- /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/scripts/run-verify-stages.ts
- /home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl, /home/ivan/Work/infra/tamdoma/framework/issues/merge-attempts.jsonl
- latest merge log /home/ivan/Work/infra/tamdoma/framework/issues/open/template-image-slots/secondary-census-audit/implementation/check-verify-1793170399790-1083587.log
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/ (the `--isolate` fix landed 2026-10-27)
- the renderer-package-cutover leaf under /home/ivan/Work/infra/tamdoma/framework/issues/closed/ and its review-B F2 (why live lighthouse/blepsis entered the chain)
- /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (recorded-output rule, cheapest sufficient test, "no merge requires a live model run")
- akrogon config: `akrogon config` (checks vs merge_checks)

## Locks

None. Destination repo: framework. Route: lifecycle.

## Task

Write your own territory map, proportional to the work:
1. Where the 21 minutes go and what share is removable, with evidence (tier, source, date).
2. The system view: the loops that pushed verify time up and the missing balancing loop; what is wrong with the target, sensors, inputs and outputs.
3. Material forks (questions whose answer changes the outcome), each with options, your pick and reason, what each option could break or invite later.
4. Which "issue fixed yesterday" the operator most likely means and the better fix.
5. Pitfalls over the work's lifetime and what removes each.
6. A proposed leaf split by destination (only real dependencies order work).

Do not change any repo file. Measurements you run must use a scratch copy, not the main checkout.

Return: write your map to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-verify-time/slots/map-B.md and end your turn.
