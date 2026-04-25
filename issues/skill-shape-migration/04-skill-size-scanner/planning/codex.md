# Position

Codex supports adding a scanner before major skill migrations so the project can measure progress and prevent regression.

# Recommended Direction

Implement scanner checks and a temporary exception list, then let later issues burn down that list.

# Risks

The main risk is making scanner exceptions permanent by default.

# Simpler Alternative

Use manual `rg` checks, but that is too easy to skip during later work.

# Checklist

- [ ] Add measurable checks.
- [ ] Make exceptions explicit.
- [ ] Avoid migrating skills in this issue.

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Planning consultant file restored during canonical issue-structure migration.
