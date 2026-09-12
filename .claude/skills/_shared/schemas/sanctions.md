---
name: sanctions-v1
type: schema
version: "1.0.0"
description: |
  YAML schema for the hand-written sanctions register. Declares per-rule,
  per-scope waivers that downgrade matching validator findings to WARN while
  keeping them visible. Findings are always produced first; a matching entry
  downgrades and cites itself, never suppresses.
---

# Sanctions Register Schema (v1)

## Purpose

Defines the structure of `sanctions.yaml` — the hand-written register of
sanctioned deviations from validation rules. Validators produce findings
first, then consult the register: a finding whose `rule_id` and scope match
an entry is downgraded to WARN and cites the entry's `authority` and
`justification`. No finding is ever suppressed or removed.

**Canonical path:** `/.spec/workspaces/[workspace]/sanctions.yaml`
**Fallback path:** `/.spec/sanctions.yaml` when no workspace is active.

## Top-Level Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `$schema` | string | Yes | Must be `"sanctions-v1"` |
| `sanctions` | array | Yes | One entry per sanctioned deviation |

## Per-Entry Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `rule_id` | string | Yes | Validator rule identifier the entry applies to |
| `scope` | string | Yes | Scope the entry covers. Exact string match against the finding's scope, or the literal `*` to cover every scope for that `rule_id`. No globs, no prefix matching. |
| `authority` | string | Yes | Who granted the sanction (person, role, or decision record) |
| `justification` | string | Yes | Why the deviation is sanctioned |
| `date` | string | Yes | ISO 8601 date (`YYYY-MM-DD`) the sanction was granted, written as a string |

## Matching Semantics

1. The validator produces all findings first, at full severity.
2. For each finding, the register is searched for an entry where
   `entry.rule_id === finding.rule_id` AND (`entry.scope === finding.scope`
   OR `entry.scope === '*'`).
3. A matching finding is downgraded to WARN and its report cites the
   matching entry (`authority`, `justification`, `date`).
4. A sanction never suppresses a finding. The finding remains visible in
   machine and human reports.
5. Entries match exactly or via the literal `*` only — no glob patterns,
   no prefix matching.

## Authoring Rules

- `sanctions.yaml` is hand-written only. No skill, hook, or validator may
  create or modify it.
- A malformed register (YAML parse error, wrong `$schema`, non-array
  `sanctions`, or any entry with a missing, empty, or non-string required
  field) is a hard error: consumers throw `SANCTIONS_REGISTER_INVALID`
  rather than silently ignoring the file.

## Example

```yaml
$schema: sanctions-v1
sanctions:
  - rule_id: ORPHAN_KEY
    scope: custom/homepage
    authority: "operator decision 2026-07-01"
    justification: "Legacy key retained for external deeplink compatibility."
    date: "2026-07-01"
  - rule_id: CONTRAST_RATIO
    scope: "*"
    authority: "brand director"
    justification: "Brand palette approved as-is for all surfaces."
    date: "2026-06-15"
```
