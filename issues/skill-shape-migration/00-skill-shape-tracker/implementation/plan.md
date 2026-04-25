# 00 Skill Shape Tracker

## Inherited Intent Snapshot

**Requested change:** Create the umbrella control issue for a multi-issue migration from oversized skill files to universal-rule `SKILL.md` files plus targeted subroutines.

**Execution outcome sought:** A durable tracker that records sequence, dependencies, status, migration exceptions, and the final acceptance bar across all subissues.

**Why this implementation matters now:** The migration touches every major framework surface. Without a tracker, later issues can drift, duplicate work, or migrate skills before the contract and meta-skill generators are ready.

**Constraints and exclusions:** This tracker must not implement runtime behavior. It must coordinate the numbered issues and preserve the user-approved sequence.

**Complexity posture:** Prefer one small tracking artifact over embedding global status into every subissue.

**Execution trigger:** Start before any implementation subissue is executed.

## Scope

- Add and maintain umbrella status for the skill-shape migration.
- Track dependencies among the numbered subissues.
- Track which current skills are oversized, migrated, intentionally deferred, or exempt.
- Track verification gates required before closing the umbrella.

## Non-Goals

- Do not edit skill runtime behavior.
- Do not migrate individual skills.
- Do not create new schema behavior.

## Target Surfaces

- `issues/skill-shape-migration/README.md`
- Optional tracker artifact such as `issues/skill-shape-migration/status.md`
- Outputs from later scanner issue once available

## Ordered Execution Plan

1. Create a status table with all numbered subissues and their dependency order.
2. Record the global contract in short form: `SKILL.md` universal, subroutines specific, external controller selects optional target.
3. Record Direct Mode constraints: subroutine optional, whole-skill invocation remains valid, orchestrator selects subroutine only when obvious.
4. Record Blueprint Mode constraints: specific phases may select exact subroutine, handoff must carry the selected target, validation must prove alignment.
5. Track current known oversized skills:
   - `dev-build-astro`
   - `design-create-components`
   - `design-create-mockup`
   - `test-audit-technical-seo`
   - `meta-create-skill`
   - `arch-design-landing-wireframe`
6. Track migration status per skill after scanner output exists.
7. Keep final cleanup blocked until scanner exceptions are resolved or explicitly documented.

## Regression Checklist

- [ ] Tracker does not claim implementation completion for unexecuted subissues.
- [ ] Tracker preserves issue order.
- [ ] Tracker distinguishes planned, active, blocked, migrated, and deferred status.
- [ ] Tracker records Direct Mode preservation as a global constraint.

## Verification

- [ ] Confirm every numbered subissue folder exists.
- [ ] Confirm every subissue has `planning/plan.md`, `planning/codex.md`, `planning/claude.md`, `implementation/plan.md`, `implementation/codex.md`, and `implementation/claude.md`.
- [ ] Confirm tracker references match folder names exactly.
- [ ] Confirm no source code or skill behavior changed in this tracker-only issue.

## Done Means

The umbrella has an accurate status artifact and can be used to decide which numbered issue is next without rereading the whole conversation.

## Addendum Log

- Created as the umbrella tracking issue for the skill-shape migration program.
