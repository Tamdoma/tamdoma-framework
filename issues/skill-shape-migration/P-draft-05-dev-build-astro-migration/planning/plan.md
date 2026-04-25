# 05 Dev Build Astro Migration Planning

## User Intent Snapshot

**Requested change:** Migrate `dev-build-astro` as the first large proof-case skill.
**Outcome sought:** Prove the new shape on the largest or most representative skill before smaller migrations.
**Why this matters now:** A successful proof case validates the contract, templates, validation, and scanner.
**Constraints and exclusions:** Do not migrate unrelated skills in this issue. Preserve Direct Mode behavior.
**Decision trigger:** Approve the first concrete skill migration after scanner baseline exists.

## Scope

- Plan `dev-build-astro` skill-shape migration.
- Preserve existing obligations while relocating specific procedures.
- Update references only as needed for the migrated shape.

## Deliverables

- Migrated `SKILL.md`.
- Targeted subroutines.
- Verification evidence.

## Decision

Proceed with `dev-build-astro` as the proof-case migration after prerequisite contract and scanner work.

## Detailed Checklist

- [ ] Inventory current obligations.
- [ ] Keep universal rules in `SKILL.md`.
- [ ] Move specific procedures to subroutines.
- [ ] Preserve Direct Mode.
- [ ] Run scanner and framework verification.

## Acceptance Criteria

- Behavior and obligations are preserved.
- `SKILL.md` is slimmed to the agreed shape.
- References point at the new structure.

## Done Means

Planning is complete when implementation can migrate only `dev-build-astro` as the proof case.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.
