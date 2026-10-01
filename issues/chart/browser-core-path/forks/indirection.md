# Unresolved shell indirection

## Question
Q1: Should browser-path-policy keep treating variable-built adapter calls (`node $B`, `bun <path>`) as unrelated, or classify them?

### Carries
- D11 (issues/closed/browser-core-runtime/policy-segments/plan.md:17): variable-built invocations classify unrelated, the connector's pin-once pattern depends on it.
- policy-segments design.md:23 excludes proving arbitrary shell programs.
- Taken after adapter-source.

## Findings
See INTAKE.md Agent findings.
