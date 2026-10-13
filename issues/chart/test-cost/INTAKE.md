# Intake: test-cost

## Scope
Framework destination split from akrogon chart permit-bypass (its leverage 1).

## Provenance
- Operator: chat 2026-10-13, same intake as /home/ivan/Work/infra/akrogon/issues/chart/permit-bypass/INTAKE.md (three framework-watch reports and two operator notes).

## Source: operator 2026-10-13
See /home/ivan/Work/infra/akrogon/issues/chart/permit-bypass/INTAKE.md (verbatim there; not duplicated). Latest operator note: "I don't want the line to even be there, but we need to optimize everything else, too. I just don't want the PC to blow up, but we need to make sure there's no clogging and everything's going fast, and the tests don't take up so much time."

## Agent findings
- test_changed selected 101-106 of 139-140 lanes, 97 always (test-changed-ownership.json, check logs); subset runs --sequential (run-test-changed.ts:440) at 12.2-13.8 min; all-lane runs use framework:verify:core --parallel (package.json:168) at 4.0-4.7 min.
