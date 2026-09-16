# Who may edit deploy-accounts.yaml?

## Question
Q1: `quickref.md:6` assigns the registry write to repair_registry, and `validate-spec-path.ts:342` admits partner.yaml but not deploy-accounts.yaml, so the orchestrator is blocked from the documented edit. Add `deploy-accounts.yaml` to the allowlist with env-name-only validation (A), or keep mutation exclusively in repair_registry and route the operator through it (B)?

### Carries
- Env-name-only validation is already the documented rule at quickref `:21`.
- Standing design: every secret lives in the consumer repo's gitignored .env, the registry holds env variable names only.

## Findings
- (B) This is an authority choice, not automatically a missing allowlist entry. Small policy decision, no provider research needed.
- (A) partner.yaml precedent at `:342` shows the allowlist is the intended mechanism for this class of file.
- Disagreements: none.

## Taken
Operator 2026-09-15: "4a".
- Allowlist `deploy-accounts.yaml` only, with env-name-only validation. Reason: the file holds variable names, not secrets, and the partner.yaml precedent already exists. Foreclosed: forcing edits through repair_registry, and any broader spec-path opening.
