# Design: derived-schema-placeholder

## Binding decisions, verbatim

### How does the placeholder gate recognize a derived artifact?
Operator 2026-09-16: "4a | 5 yes".
- Q1: exclude the exact canonical artifact `/.spec/schema.md` from the deliverable placeholder mode at the existing path boundary (`validate-placeholders.ts:133`). Reason: one file, existing mechanism. Foreclosed: typed derived-output metadata, bare suffix match on any schema.md, any Bash-rule change (`:976` is intended).
- Q2: own leaf. Reason: independent change point from the skill-lane fix. Foreclosed: folding into the fixer's scope.

Excluded: skill-lane argument handling (chart `issues/chart/skill-lane-argument-kind`, held with the fixer); all other charts.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: no secrets, no user-visible flow. Negative tests are criterion 2 and must prove the exemption is exact.

## Leaf architecture
Owned surfaces: `validate-placeholders.ts` `shouldEnforcePlaceholders`, one hook test file.

Note: `validate-spec-path.ts:336-338` already classifies `.spec/schema.md` as `family: control-plane`. The exemption may reuse that exact pattern for the match so the two hooks agree on what the root artifact is, but must not widen to the whole control-plane family (partner.yaml, shared/business) because that was foreclosed.

Exclusions: no change to `classify-spec-bash-mutation.ts`, `hooks/index.ts` wiring, or `admin-select-blueprint/SKILL.md`.

Dependencies: none.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer, no disagreement.
