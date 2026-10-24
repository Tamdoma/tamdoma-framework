# Design: single-visit

## Binding decisions, verbatim

### production-gain (chart issues/chart/capture-session/forks/production-gain.md)

Operator 2026-10-19: "1a | 2a | 3a |" (after "elid" and "elid, dumb it down").

- 3a: remove the second page visit (`measureRouteExtras` re-opening the same URL) as its own first leaf; it counts only if every screenshot and measured JSON stays identical (except `timings` and the per-run loopback origin).

Placement (C, slots/gain-merged.md): the two evals run in the scroll-0 `afterScreenshot` evidence before the consent click, so they run before the focus walk and the script-off reload too; what remains different from today is first load versus second load in one browser profile (cache, storage). Proof bar (B): every PNG and measured JSON equal on a representative real build, not only the fixture's consent route.

Failure behavior (C): the moved evals keep `evalOnPage`'s throwing behavior, so a failed eval still halts the capture as today; they are not routed through `tryEval`, which would store an evidence object under the array-valued keys and let the capture succeed.

Foreclosed: changing what the evals measure, adding waits or settle logic to reach equality, widening the equality exceptions, touching satellite capture (`satellite-site-capture.ts`, off route in CHART.md).

If equality fails for a cause the first-load placement creates, the leaf ends failed with the differing fields named; it does not normalize them.

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation for this leaf: criterion 1 is a structural cost criterion (one page per route-width), proven by the capture's own op stream on the fixture. Criteria 2 and 3 are end-to-end runs of the real capture (`run-site-capture.ts`) at base and head with recorded artifacts; criterion 3 uses a real built site on this host because the fixture is small and has one consent shape; it is a readiness file input, and one scratch copy serves both base and head runs. The capture serves the build locally and may fetch remote fonts or scripts the site links, as accepted in production-gain 1a; no network restriction is added (B). No machinery.

## Leaf architecture

Owned surface: `finished-site-review/site-capture.ts` (`measureRouteExtras`, `routeScrollEvidence`, the route loop that merges extras) and its tests.

Consumers: `test-verify/scripts/run-site-capture.ts` and every reader of the measured JSON; the JSON keys and values stay the same, so none changes. `page-measure.mjs` is unchanged.
