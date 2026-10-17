# Brief: check-defect-statements

## What
Every blocking check states, in the place it already lives, the concrete outcome it prevents and one valid variation it must accept:
- the enforcement rules under `.claude/hooks/infrastructure/enforcement/rules/`, in each rule file, except `pending-log-read`, which outcome-delivery removes
- the hook blocks raised outside the engine (the effort guard, host version, resume and retired dispatch, log collision, write validation, the artifact read guard, the bash lease), at each block site
- every blocking entry in the skills' `verification-gates.json` files, in the entry
- every contracts-verify finding kind, beside the kind's declaration
- repository-invariant tests in the `checks` commands, which fail on a property of the repository rather than on product behavior, in the test name or its description
A statement names a real outcome, such as "a deploy runs against an account other than the one the network config names", never "prevents problems". Protection checks (identity, target, approval, secrets, destructive or public effects) are described by the behavior they guard and carry no category marker. There is no registry, no comment grammar and no check that a statement is present. A check whose prevented outcome cannot be named is listed for the operator and stays as it is.

## Why
Check retirement 1.3 and 2 let the operator keep, demote or retire a check on evidence, and admission 1a sends every kept pre-work check into that review with the defect it prevents. Today the rule objects carry only an id, gate entries describe what they verify but not what they stop, and finding kinds carry no reason, so a reviewer of a quiet or wrongly blocking check cannot tell what removing it would let through.

## Done-criteria
1. Every check in the five places above has, where it lives, a statement naming a concrete outcome it prevents and one valid variation it accepts, or is listed under criterion 2. (B) The implementation report lists each check with its location and statement, and the review judges each statement.
2. Each check whose prevented outcome cannot be named is listed in the report under "no recorded defect" with what it refuses today, for the operator's review.
3. No check's decision changes: no rule condition, gate command or argument, finding trigger or test assertion is edited, added or removed, and each gate file still loads in the gate runner.
