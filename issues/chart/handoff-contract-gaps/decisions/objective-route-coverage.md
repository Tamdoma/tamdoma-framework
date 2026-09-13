# When a route already fixes the work list, what is the objective allowed to mean?

## Question
skill-shape-contract.md:118 defines the objective only for empty routes; :90 mandates exact route execution; the validator checks objective non-empty only (:1295). Validation accepts a `writing` route whose objective demands header checks the route cannot perform. coverage_basis and the Route line do not express unexecuted objective obligations. test-verify/SKILL.md:120 still branches on the removed field.

### Carries
slots/map-merged.md, INTAKE.md.

## Findings
(both) live contract hole. (B) no word-count heuristic in the validator; comparison is semantic. (B, narrowing A's P8) a subroutine may report what it could not cover but must not change dispatch (skill-shape-contract.md:61-62).

## Resolution
Operator 2026-09-13: "3a". Coverage reporting: with route entries the objective is scoping context; the skill ends log and summary with a coverage line naming objective obligations its route did not execute, outcome marked incomplete when any remain; reconciliation stays with the dispatching layer. Foreclosed: stripping the objective by authoring rule alone; any validator heuristic on objective length; weakening exact route execution.
