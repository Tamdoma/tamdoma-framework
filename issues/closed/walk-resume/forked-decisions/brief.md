# Brief: forked-decisions

## What
dev-cf-workers-setup and dev-cf-domain-purchase stay forked and never depend on asking the operator mid-run. The parent collects approvals, secrets and choices before dispatch or after a HALT, both skills drop AskUserQuestion, and the framework's own tests refuse any forked skill that lists it. The legacy 0.3.0 purchase path reads a recorded approval before any billable call.

## Why
A forked skill cannot ask the operator, yet both skills list AskUserQuestion and describe asking, so a run reaching that step halts or guesses, as in #179 (#298).

## Done-criteria
1. Neither skill lists AskUserQuestion in `tools` or `allowed-tools`, and neither tells the fork to ask the operator.
2. The framework's own tests refuse any skill with `context: fork` that lists AskUserQuestion in `tools` or `allowed-tools`, reading every SKILL.md, and a planted one makes them fail.
3. workers-setup's contract sends every operator item to its readiness report by class, and a mutating step whose required approval or input is missing HALTs naming it before mutation. No secret value appears in a report, handoff or HALT.
4. On the legacy 0.3.0 path, a new-mode registration with no recorded approval, or with one whose domain, account, price, currency or caps differ from the run's plan, stops naming the site with no registration request sent, and a matching record lets the registration proceed. (A,B)
5. The 0.4.0 renderer path behaves as today, including the ready-domain path with no purchase.
