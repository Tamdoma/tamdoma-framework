# Design: registry-allowlist

## Binding decisions, verbatim

### Who may edit deploy-accounts.yaml?
Operator 2026-09-15: "4a".
- Allowlist `deploy-accounts.yaml` only, with env-name-only validation. Reason: the file holds variable names, not secrets, and the partner.yaml precedent already exists. Foreclosed: forcing edits through repair_registry, and any broader spec-path opening.

Excluded: readiness semantics, deploy path.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: "No hardcoded secrets" is enforced here as the content check on credential-reference fields (criterion 3). Secrets stay in the consumer `.env`; the registry names them. No user-visible flow.

## Leaf architecture
Owned surfaces: `validate-spec-path.ts` root control-plane pattern list (one `prefixedPattern` entry); the content-validation surface on the Write path (`hooks/index.ts:69` schema wiring in `validate-yaml-frontmatter.ts` SCHEMA_MAP plus a schema file under `.claude/schemas/` if that path handles plain YAML, otherwise a path-scoped check in the Write hook where content is available) (B); one hook test file.

Interfaces: the registry document shape is `deploy-accounts.schema.json`; the content check adds only the env-name pattern on the four `*_env` fields.

Exclusions: no other shared/ path; no quickref change; no change to non-credential field validation.

Dependencies: none.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer (R9, R10), A merged.
