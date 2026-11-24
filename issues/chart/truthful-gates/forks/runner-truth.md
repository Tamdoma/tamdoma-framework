# Runner on a route no gate binds (#812)

## Question

When zero blocking gates bind the dispatch route, what does `run-verification-gates.ts` print and return?

### Carries

Seed decision #812 (forks/seed-812.md). Signposts 3a, 4a. slots/forks-merged.md F1.

## Findings

- main: `.claude/hooks/scripts/run-verification-gates.ts` `main` prints "<skill> gates recorded for attempt …" and returns 0 when `unrecordedGates().missing` is empty, which it is when no gate binds (A, B, C).
- 10 of 13 dev-build-astro routes bind no gate by design; `_shared/subroutines/targeted/apply-change.md` has no build step, so binding dist gates would judge an old build (A, B, C).
- Nothing parses the old line; only tests and recorded logs hold it (B).
- Charting proof: `bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` on main 9c9a9f63d7, 2026-11-22, 23 pass 0 fail; the test already spawns the runner. Limits: proves the existing spawn harness only, not the new line.

## Taken

A's pick under autopilot, 2026-11-22: (a) the runner prints "no gate binds route <route> for <skill>; nothing verified by this run" and exits 0. Reason: the routes are gateless by design, so the truthful line removes the false success without a new check (signpost reading of "simplify"; simplicity). Rejected: (b) non-zero unless the route is in an `ungated_routes` list: a second home for route facts in 5 registries guarding a failure no one reported; (c) bind gates to apply-change: no build to check. Standing dissent: C, exit 0 is read as green whatever the text says (slots/forks-rebuttal-C.md 1).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- A skill with no registry file, or a phase-bound skill whose `dispatchRoute` is null, also gets a true line: `no gate registry for <skill>; nothing verified by this run` or `no gate binds phase <phase> for <skill>; nothing verified by this run`, exit 0 (B R1, C).
- The runner's verdict on a failed gate belongs to one-gate-path (B R2, O1); the two leaves overlap on `run-verification-gates.ts` `main` by merge order only.
