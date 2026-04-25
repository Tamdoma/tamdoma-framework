# Position

Codex supports migrating these two skills after the earlier proof migrations because they affect both verification and future framework generation.

# Recommended Direction

Keep the work focused on the named skills and preserve generated-output behavior.

# Risks

The main risk is changing `meta-create-skill` behavior while only intending to reshape where its instructions live.

# Simpler Alternative

Leave these for final cleanup, but their framework impact makes an explicit issue safer.

# Checklist

- [ ] Scope to the two named skills.
- [ ] Preserve audit and generation behavior.
- [ ] Verify scanner progress.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer planning position.

## Addendum Log

- Planning consultant file restored during canonical issue-structure migration.
