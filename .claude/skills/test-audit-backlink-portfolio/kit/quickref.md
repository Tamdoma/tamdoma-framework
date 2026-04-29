---
version: "1.0.0"
skill: test-audit-backlink-portfolio
---

# Backlink Portfolio Audit Scaffold Quick Reference

Default-loaded context for `test-audit-backlink-portfolio`. Provides the scaffold contract for the empty audit skill.

## Dispatch Summary

| Input | Expected handling |
|-------|-------------------|
| `scope=setup` | Validate scaffold dispatch and write a log |
| `scope=pull` | Validate scaffold dispatch and write a log |
| `scope=analysis` | Validate scaffold dispatch and write a log |
| `scope=review` | Validate scaffold dispatch and write a log |

## Quick Checks

| Check | Pass Condition | Fail Action |
|-------|----------------|-------------|
| Scope present | `scope` is one of the four parent blueprint scopes | Halt with missing or invalid input |
| Procedure body absent | No concrete audit method is added by this scaffold | Stop and escalate to the owning implementation issue |
| Log path present | `handoff.outputs.log_path` is available | Halt with invalid handoff |

## Common Gotchas

### 1. Treating the scaffold as a finished audit

**Problem:** A caller expects findings from a skill that only creates the destination shape.
**Fix:** Record dispatch and stop without creating audit data.

### 2. Encoding later-owned output shapes

**Problem:** The scaffold defines file names or schemas for later issues.
**Fix:** Keep outputs limited to logs and explicit orchestrator paths.

### 3. Filling absent procedures

**Problem:** The scaffold grows method text before its owning issue lands.
**Fix:** Leave procedure content out of this skill.
