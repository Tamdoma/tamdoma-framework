# Class check

## Question
Q1. Does a verify check reject a required path input that equals the same subroutine's declared output, and do the redirect keys leave `KNOWN_REQUIRED_OPTIONAL_CONFLICTS`?

### Carries
- destination-mechanism answer.

## Findings
- `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` at `.claude/hooks/tests/validate-handoff-schema.test.ts:1585` already lists these keys. `contracts-verify.ts:211-228` checks `outputs_written` shape only.
Research: better-than-training · `.claude/hooks/tests/validate-handoff-schema.test.ts:1583-1611, 2415-2416` (read 2026-09-29) · `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` lists a different defect: keys a subroutine requires but its owning skill declares only as optional. It is not an input-equals-output list. Its stale check (:2416) fails when a listed defect disappears, so the leaf must update it if it touches those keys · corrected the territory map's claim.
Research: better-than-training · subroutine frontmatter declares `outputs` as keys (e.g. `existing-url-inventory`), never linked to the input key that holds the path. Script calls pass destinations in mixed forms: 18 `--output` uses across subroutines, only 3 naming a destination input key · a general "input is its own output" detector would have to guess from descriptions or command text, which is a format check, not a function check.
- Options: a regression test that validates every redirect-continuity phase handoff on a fresh workspace with no pre-existing outputs; a heuristic static detector; no check.

## Taken
2026-09-29 operator: "2a" (the round mislabeled the question 1 with options 2a-2c; 2a is the recommended regression test)
One test validates all 5 redirect-continuity phase handoffs as a fresh workspace, with none of the output files existing, and fails if any is refused for a missing destination. `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` is updated if the fix changes any listed redirect key. Reason: reliable and simple, and the `write-destination` label makes the right way easy for future steps. Foreclosed: a heuristic cross-skill detector, no test.
