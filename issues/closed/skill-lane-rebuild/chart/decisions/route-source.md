# Where does a dispatch's subroutine route come from, and what does the handoff still carry?

## Question
Seed D7/D8/D11: drop `handoff.subroutines` and `handoff.libraries` entirely, injector and hook read the route from the blueprint phase record at dispatch. Which envelope fields does the orchestrator still author (phase, scope, ownership, verified_inputs, objective, inputs)? Does the schema slim happen now (A4) or only after the route rule lands?

### Carries
- Seed F19 operator rule: the blueprint phase decides, never the handoff, never the agent.
- hooks-selftest-green decision batch-writer-dispatch-contract.md: delete the blueprint batch/batch-writer declaration and the test exemption when batch/* goes.

## Findings
- (both) validate-handoff-schema.ts:240-259 mirrors handoff.subroutines against the phase (April rule), and the August mandate wants authored phases route-free. Both go when the phase record is the only source.
- (B) `phase-route-undeclared` (F19) does not exist in the framework validator.
- (A, F17) With an empty list the fork chose its own route and skipped two of three subroutines. This is the precision failure the operator named.
- (A, F16) Three blocks on one correct handoff: scope mismatch reported as phase-not-found, undeclared-phase rule, parity slash. A29/A33 fix the messages, D11 removes the cause.
- (A, F19) Routes declared on 5 phases in the website blueprint; 62 phases across 9 blueprints still need a declared route (A42).

## Resolution (partial)
Operator 2026-09-12: "11a - is there a better system where the skill itself decides and subcommands call it conditionally so it's more deterministic? I don't like the idea of control being outside of the skill, but it needs to be deterministic without fail | 12a | 13 - I don't understand | 14a". Handoff drops `subroutines` and `libraries` in the same leaf as the route rule. Orchestrator hand-authors id, blueprint, phase, objective, inputs, verified_inputs, outputs only. Open: whether the route lives in the skill (named routes in skill frontmatter, blueprint phase names one, injector selects by data) instead of the blueprint phase record. Q13 depends on that answer.

## Resolution
Operator 2026-09-12: "11c". The route lives in the skill. Each skill's frontmatter declares named routes (`routes: {default: [...], <name>: [...]}`). A blueprint phase names a route by name only, or nothing, which means `default`. The handoff carries no subroutines or libraries. The injector script selects subroutine files from the skill's routes, the phase's route name and handoff data (unit types present, repair field present); conditional per-unit lines in batch skills stay data-driven. The hook checks only that the named route exists in the skill. No path where the model chooses. Q13 closes with this: undeclared phases get the skill's default route, so the 62 undeclared phases need no work. Foreclosed: route on the blueprint phase record (11a); checked copy on the handoff (11b); blocking undeclared phases (13a).
