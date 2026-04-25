# Position

Codex supports making this the scanner-driven closure issue, not a general refactor pass.

# Recommended Direction

Use scanner output to decide exact cleanup targets and keep permanent exceptions explicit.

# Risks

The main risk is turning final cleanup into broad aesthetic normalization.

# Simpler Alternative

Close after the named migrations, but that could leave stale exceptions and old-shape guidance behind.

# Checklist

- [ ] Use scanner output.
- [ ] Resolve stale exceptions.
- [ ] Avoid broad refactors.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer planning position.

## Addendum Log

- Planning consultant file restored during canonical issue-structure migration.
