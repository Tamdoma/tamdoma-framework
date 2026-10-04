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

## Operator answer 2026-10-04
Verbatim: "1a"

## Taken
- 1a: unresolved shell calls (`node "$B"`, `$runner …`) stay unclassified, and the limit is documented in `browser-default.md`. Literal bare `blepsis` is the only approved form, matched on the exact executable token, not a basename (`browser-policy.ts:561-571`). Visible direct script runs of blepsis or browser-core are blocked under node and bun, with per-segment block precedence (`:657-672`). Data (echo, heredoc) is not execution. Supersedes D11's reason. Foreclosed: blocking unresolvable node/bun tokens.
