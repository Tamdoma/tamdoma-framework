# Resolve mechanical lint and fixture environment findings

## Intent

Fix the measured framework quality debt through ordinary machinery planning and repair. This is operator-authorized follow-up to produced-code gate coverage.

## Evidence

847 raw mechanical findings, 788 reported as untouched informational findings by current policy, 30 no-undef findings and four nested-fixture parser-project mismatches.

See `issues/lessons/2026-09-07-framework-quality-coverage.json` in the akrogon control checkout. Framework base `9cc65bf3`, machinery `4d7bf2d2`. Raw counts are observations, not a claim every warning is a behavioral defect.

## Scope

First fix project membership for the four browser-policy fixture files without removing them from analysis. Use exact inline browser global declarations where execution requires them. Preserve intentionally negative fixture behavior. Address mechanical debt in bounded groups, preserving semantics by inspection. Do not change thresholds or promote existing informational findings into new blocking policy.

## Completion

Relevant parser and no-undef findings clear. Touched code meets existing mechanical rules. Record remaining informational debt honestly.

Keep verification proportional to the changed surface. Do not require unrelated debt to be fixed inside this leaf or claim the full quality gate is green before all owed checks pass.
