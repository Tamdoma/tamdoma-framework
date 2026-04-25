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

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Planning consultant file restored during canonical issue-structure migration.
