# Unresolved shell indirection

## Question
Q1: Should browser-path-policy keep treating variable-built adapter calls (`node $B`, `bun <path>`) as unrelated, or classify them?

### Carries
- D11 (issues/closed/browser-core-runtime/policy-segments/plan.md:17): variable-built invocations classify unrelated, the connector's pin-once pattern depends on it.
- policy-segments design.md:23 excludes proving arbitrary shell programs.
- Taken after adapter-source.

## Findings
See INTAKE.md Agent findings.

## Findings (2026-10-04)
- Full returns: slots/indirection-A.md, -B.md, -merged.md. Rebuttal: no disagreement.
- (A,B) D11's reason is gone after framework-link 5a. Recommend keeping unresolved calls unclassified, with the limit documented.
