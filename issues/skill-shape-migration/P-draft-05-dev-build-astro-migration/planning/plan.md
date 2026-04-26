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
- Preserve Direct Mode by adding `SKILL.md` guidance for best-fit local planning across advertised dev subroutines.

## Deliverables

- Migrated `SKILL.md`.
- Targeted subroutines.
- Advertised subroutine catalog with purpose/use-when detail for Direct Mode local planning.
- Verification evidence.

## Decision

Proceed with `dev-build-astro` as the proof-case migration after prerequisite contract and scanner work.

## Detailed Checklist

- [ ] Inventory current obligations.
- [ ] Keep universal rules in `SKILL.md`.
- [ ] Move specific procedures to subroutines.
- [ ] Preserve Direct Mode.
- [ ] Ensure SKILL.md local planning chooses helpful advertised dev subroutine(s) (one or an ordered set) when `handoff.subroutines` is omitted or empty.
- [ ] Run scanner and framework verification.

## Acceptance Criteria

- Behavior and obligations are preserved.
- `SKILL.md` is slimmed to the agreed shape.
- References point at the new structure.
- Direct Mode workers can discover the best-fit advertised dev subroutine or subroutine sequence from `SKILL.md` without orchestrator skill-body reads.

## Done Means

Planning is complete when implementation can migrate only `dev-build-astro` as the proof case.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. `dev-build-astro` migration must keep a `SKILL.md` advertised subroutine catalog and encourage best-fit Direct Mode local planning across one or multiple dev subroutines.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Migrated SKILL.md local-planning instructions reference the plural field name. Any blueprints that target this skill use `subroutines:` (plural ordered array). See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
