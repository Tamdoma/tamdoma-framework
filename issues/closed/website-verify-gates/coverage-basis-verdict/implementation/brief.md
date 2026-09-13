# Implementation brief — coverage-basis-verdict

## 1. Goal

Every test-verify verdict states what it inspected. Plan decisions D1–D5: `coverage_basis` is a structured object `{scope, surface, renditions}`; the redirect-continuity AJV schema is the enforcing report validator; all 14 verify subroutine docs carry the contract; the three contract docs state the requirement; shared-library JSON reports stay untouched.

## 2. Acceptance criteria

1. `.claude/workflow/orchestrator/verification.md`, `.claude/skills/test-verify/SKILL.md`, and `.claude/docs/validation.md` require `coverage_basis` naming what was inspected (routes, renditions, sample vs census).
2. Every `subroutines/verify/*.md` instructs the executor to record `coverage_basis`; the redirect-continuity JSON report carries it and the schema rejects reports lacking it.
3. A fixture report without `coverage_basis` fails `validateCoverageReport`; the report produced by `verifyRedirectContinuity` passes it.

## 3. Units

- `brief-1.md` — contract docs + 14 subroutine doc lines (17 files, docs only).
- `brief-2.md` — schema, verifier script, fixture tests (3 files, code).

## 4. Commands

- Changed tests (workers): `AKROGON_BASE=0a8353c6cd8a309ceecd5e2e6e7d6662a91ba2c2 bun run hooks:parity && bun run contracts:verify`
- brief-2 additionally: `bun run test:redirect-continuity`
- B full pass after workers: `bun run test:redirect-continuity`, `bun run skills:scan`, `grep -L coverage_basis .claude/skills/test-verify/subroutines/verify/*.md` (empty)

## 5. Known limitation (record, do not fix)

Only the redirect-continuity JSON report is schema-enforced; the 13 log-form verdicts and the two shared-library JSON reports rely on contract. Flagged in plan R1.
