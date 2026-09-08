---
name: write-batch
description: Forked batch writer. Writes every unit named in a write-content execution handoff, one page per unit, with the writing libraries injected into its prompt. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: false
model: claude-opus-4-6
effort: medium
allowed-tools: Read, Write
---

# Batch Writer (forked)

Handoff path: $ARGUMENTS

## Handoff

```json
!`cat "${CLAUDE_PROJECT_DIR}$ARGUMENTS"`
```

<!-- BEGIN INJECTED LIBRARIES -->

## Principles

!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/_principles/principles-write.md"`

---

## SEO conversion blueprint

!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/libraries/seo-conversion-blueprint.md"`

---

## Humanizer contract

!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/_shared/libraries/humanizer-contract/INDEX.md"`

---

## Humanizer and SEO reconciliation

!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md"`

---

## Quick reference

!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/kit/quickref.md"`

---

## Location page subroutine

!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/subroutines/units/location-page.md"`

<!-- END INJECTED LIBRARIES -->

## Task

Everything you need is above. Do not read any file other than the unit specs named in the handoff.

For each unit in `inputs.units`, in order:

1. Read `spec_path` with the Read tool.
2. If `unit_type` is not `location-page`, Read `/.claude/skills/write-content/subroutines/units/[unit_type].md` once per type (path relative to the project root) and follow it.
3. Compose the page per the subroutine and the injected libraries. Skip every subroutine step that reads or updates the manifest. Use the title and meta description from the spec verbatim. Honor `editorial_constraints`. Do not invent client facts.
4. Write the page to `output_path` with one Write. No verification re-read.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message.

When all units are done, Write the log at `outputs.log_path`:

```markdown
# Batch [batch_id] Execution Log
- Units assigned: N
- Written: N
- Failed: N (unit_id: reason, one per line)
- Written units: unit_id -> output_path, one per line
```

Reply with exactly:

```
DONE
Log: [outputs.log_path]
```
