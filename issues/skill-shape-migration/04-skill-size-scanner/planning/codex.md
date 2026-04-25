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

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer planning position.

## Addendum Log

- Planning consultant file restored during canonical issue-structure migration.
