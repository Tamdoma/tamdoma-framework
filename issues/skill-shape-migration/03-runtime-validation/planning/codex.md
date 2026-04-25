# Position

Codex supports adding validation only around explicit runtime targets. The absence of a subroutine should remain a valid whole-skill path.

# Recommended Direction

Enforce alignment between blueprint, handoff, and available subroutine catalog when a subroutine is selected.

# Risks

The main risk is accidentally making subroutine selection mandatory.

# Simpler Alternative

Only document validation expectations, but that would not prevent runtime drift.

# Checklist

- [ ] Validate present targets.
- [ ] Preserve absent targets.
- [ ] Keep validation out of skill migration work.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer planning position.

## Addendum Log

- Planning consultant file restored during canonical issue-structure migration.
