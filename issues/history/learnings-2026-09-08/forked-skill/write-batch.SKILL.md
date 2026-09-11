---
name: write-batch
description: Forked batch writer. Writes every unit named in a write-content execution handoff, one page per unit, with the writing libraries injected into its prompt. Invoke with the handoff path as the argument.
context: fork
agent: general-purpose
background: true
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

## Unit subroutines (one per unit type present in this batch)

!`jq -r '.inputs.units[].unit_type' "${CLAUDE_PROJECT_DIR}$ARGUMENTS" | sort -u | while read t; do echo "### $t"; cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/subroutines/units/$t.md"; echo; done`

## Service page geo section (operator directive, only when the batch has service pages)

!`if jq -e '.inputs.units[] | select(.unit_type=="service-page")' "${CLAUDE_PROJECT_DIR}$ARGUMENTS" >/dev/null; then cat "${CLAUDE_PROJECT_DIR}/.spec/user/directives/service-page-geo-sections.md"; echo; echo "### Geo areas"; cat "${CLAUDE_PROJECT_DIR}/.spec/shared/business/locations/moonachie-nj/geo-areas.md"; else echo "(no service pages in this batch)"; fi`

<!-- END INJECTED LIBRARIES -->

## Task

Everything you need is above. Do not read any file other than the unit specs named in the handoff. Every request re-sends your whole context, so use exactly two turns:

**Turn 1.** Read every `spec_path` in `inputs.units` in one message (one Read call per spec, all in parallel). The subroutine for every unit type in this batch is already above. For service pages, apply the geo section directive above.

**Turn 2.** In one message, Write every page to its `output_path` and Write the log to `outputs.log_path`. Compose each page per the subroutine and the injected libraries. Skip every subroutine step that reads or updates the manifest. Use the title and meta description from the spec verbatim. Honor `editorial_constraints`. Do not invent client facts. No verification re-read.

Never read or write the manifest, batch assignments, business folder, IA, directives or library files. Never use Bash. If a Write is blocked by a hook, stop and report `HALT` with the exact hook message.

Log format:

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
