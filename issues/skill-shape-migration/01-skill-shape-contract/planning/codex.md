# Position

Codex supports making this the foundational contract issue. It should define ownership boundaries and leave validation, scanners, and skill rewrites to later issues.

# Recommended Direction

Proceed with the smallest contract that makes later enforcement unambiguous.

# Risks

The main risk is making subroutine selection sound mandatory and increasing the user mental model.

# Simpler Alternative

Only document the contract in one invoke file, but that is too narrow for the later migration work.

# Checklist

- [ ] Keep the issue contract-only.
- [ ] Preserve Direct Mode.
- [ ] Define singular `subroutine` as an optional execution target.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer planning position.

## Addendum Log

- Planning consultant file restored during canonical issue-structure migration.
