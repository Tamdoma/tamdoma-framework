# Brief: compositions-rules

## What
Bind template framing props from data, add the CTA-terminal, one-geo-surface and orphan-section rules, and make background parity an error.

## Why
Intake A69, A70, A74, A89. Gate 9 in `design-create-compositions/subroutines/finalize/composition-validator.md:217-223` demands literal eyebrow/headline/subhead on the service-area grid; no rule says pages end on a CTA or carry one geo surface; orphan FAQ sections passed; Gate 6 background parity only warns.

## Done-criteria
1. `kit/contracts.md` and `build/template-composition.md` express framing props as a dataSource projection from the unit spec; Gate 9 validates the binding and rejects literals.
2. `build/template-composition.md` states the ends-on-CTA and one-geo-surface rules and the validator enforces both.
3. The validator gains an orphan-section gate (a section with no page referencing it fails) and Gate 6 background parity is ERROR.
4. Fixtures for each new rule fail and pass as expected; existing composition tests pass.
