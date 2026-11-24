# Design: runner-names-unbound-route

## Binding decisions, verbatim

### Seed decision #812 (issues/chart/truthful-gates/forks/seed-812.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#812, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Runner on a route no gate binds (#812) (issues/chart/truthful-gates/forks/runner-truth.md)

A's pick under autopilot, 2026-11-22: (a) the runner prints "no gate binds route <route> for <skill>; nothing verified by this run" and exits 0. Reason: the routes are gateless by design, so the truthful line removes the false success without a new check (signpost reading of "simplify"; simplicity). Rejected: (b) non-zero unless the route is in an `ungated_routes` list: a second home for route facts in 5 registries guarding a failure no one reported; (c) bind gates to apply-change: no build to check. Standing dissent: C, exit 0 is read as green whatever the text says (slots/forks-rebuttal-C.md 1).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot.

- A skill with no registry file, or a phase-bound skill whose `dispatchRoute` is null, also gets a true line: `no gate registry for <skill>; nothing verified by this run` or `no gate binds phase <phase> for <skill>; nothing verified by this run`, exit 0 (B R1, C).
- The runner's verdict on a failed gate belongs to one-gate-path (B R2, O1); the two leaves overlap on `run-verification-gates.ts` `main` by merge order only.

### Signposts (issues/chart/truthful-gates/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a.

Reason: each pick removes a layer or a copy instead of guarding it, which is what the session goal ("as efficient, as cheap, and as fast as possible") and the eight locks saying "removing or simplifying a step rather than adding another check" ask for. Reading of "simplify" used in every chart (B S7): a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. #804 (a browser look per template) and #795 (proof scripts) are locked additions and are charted as written.

Gives up: migration of in-flight sites, per-page review depth on every round, and repairs of hooks or gates whose layer is being removed.

Drops A would make: none.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: Whether a gate binds a route has one right answer, so the script decides it. Proven at the runner's CLI boundary through the existing spawn test, red before the change. No model-facing input changes; no paid call.

## Leaf architecture

Owned:
- `.claude/hooks/scripts/run-verification-gates.ts` `main` (the branch on zero applicable gates)
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` (new case)

Interfaces:
- `unrecordedGates` already filters by `gateBindingMatches`; the zero-applicable count comes from the same applicability, never a second route parse.

Changed state and consumers:
- Only the printed line changes on gateless routes. Nothing parses the old line (slot B, map-B.md); recorded logs keep the old text.

- one-gate-path also edits `main` (the failed-gate verdict); merge order only.

Exclusions:
- no `ungated_routes` list, no exit change (forks/runner-truth.md)
- no gate binding for `apply-change`

Open for the plan:
- none
