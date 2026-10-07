# Placeholder rule scope

## Question
Q1: Exempt framework-owned runtime records by family, make the content check semantic so quoted copy passes, or both?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L08 placeholder exemption scope: issues/closed/spec-write-gate/derived-schema-placeholder/design.md:7,18.

## Findings
- A F3.3: family exemption and drop bare schema.md exemption; B C06-Q1: both narrowly, never blanket .spec.
- bash-capabilities Round 21b (2026-10-06): Bash enforcement removed, so the intake's Bash route (INTAKE.md:42,47,53) is historical. The Write/Edit placeholder question stays (slots/operation-capability-final-check-r2-B.md F6).
- Round 25 exchange (2026-10-06, batched with sibling forks): A view csp-authority/slots/round25-A.md, B blind round csp-authority/slots/round25-B.md, merged csp-authority/slots/round25-merged.md (rebuttal applied), rebuttal csp-authority/slots/round25-rebuttal-B.md. Recommend 1a one pure CSP compiler fed by typed contributions and materialized by the build owner, 2a project-bound status archetype with shared lead script, 3a lexical placeholder blocking retires with required-binding checks and agent review (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 25 Q3: 3a.

Reason (operator, recommended option): word matching is a form judgment, so it stops blocking. Truly empty required fields are still caught.

- validate-placeholders.ts stops blocking on bracket tokens, wording regexes, HTML comments and deferral phrases (:68,74-104,162-166,240). The whole-file "user approved" suppression goes (:179).
- Unresolved tokens are rejected only in declared required bindings, by their existing owners (index.ts:85,89). L08's business and control-plane protection lives there. The exact schema.md exemption stays.
- The agent review judges authored completion and quoted client copy (test-audit-deliverable). A narrow runtime-record list (state, logs, receipts, captured evidence, not the whole framework-owned set) is outside that content review.
- Done criteria: quoted "Coming Soon" in a report writes, intended published text writes, quoted [Name] writes, a missing required binding blocks.

Foreclosed: bracket blocker in deliverables (3b); runtime exemption alone (3c); blanket .spec or control-plane exemption.
