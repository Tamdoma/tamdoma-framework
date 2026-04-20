---
name: loading/context-files
type: shared
version: "2.0.0"
description: |
  Parameter-driven reference file loading. Reads context files specified
  in skill frontmatter or spawn parameters.
  Delegates to loading/kit-quickref when kit/quickref.md exists.
---

# Context Files Loading

## Purpose

Loads reference files that provide context for skill execution.
Files are specified in skill frontmatter `context-files` or passed as input.

## Process

### Step 1: Identify Context Files

Check for context files in:
1. Skill frontmatter `context-files` array
2. Spawn parameters `context-files` input
3. Standard locations based on skill type

### Step 2: Read Each File

For each context file:
1. Resolve path (relative to skill's `libraries/` folder or absolute)
2. Read file contents
3. Store in memory for skill execution

### Step 3: Verify Loaded

Confirm all required context files were loaded:
- List loaded files with paths
- Note any missing files

## Frontmatter Format

```yaml
context-files:
  - path: libraries/seo-conversion-blueprint.md
    purpose: SEO copywriting patterns
  - path: libraries/brand/voice.md
    purpose: Brand voice guidelines
```

## Resolution Rules

| Path Type | Resolution |
|-----------|------------|
| `kit/[file]` | Relative to skill folder (operational docs, default-loaded) |
| `kit/pattern-[file]` | Relative to skill folder (code templates) |
| `libraries/[file]` | Relative to skill folder (reference material, on-demand) |
| `/.spec/[path]` | Absolute from project root |
| `/.claude/[path]` | Framework resource |

## Output

Report loaded context:

**Kit-based skill:**
```
CONTEXT LOADED (Kit/Libraries)
============================
[checkmark] kit/quickref.md (80/20 guidance)
[checkmark] kit/contracts.md (Schemas and rules)
[info] libraries/seo-conversion-blueprint.md (On-demand)
```

**Legacy skill:**
```
CONTEXT LOADED (Legacy)
=======================
[checkmark] libraries/seo-conversion-blueprint.md (SEO patterns)
[checkmark] /.spec/shared/business/brand/voice.md (Brand guidelines)
[x] libraries/missing.md - NOT FOUND
```

## Usage from Skills

**Kit-based skills** load kit automatically:
```markdown
### Step 1: Load Kit Context

Kit files loaded by default:
- `kit/quickref.md` - 80/20 guidance (always loaded)
- `kit/contracts.md` - Schemas and rules

Libraries on-demand:
- `libraries/seo-conversion-blueprint.md` - Load only if quickref insufficient
```

**Legacy skills** use context-files:
```markdown
### Step 1: Load Context

Load context files from frontmatter:
- `libraries/seo-conversion-blueprint.md` - SEO patterns for content
- `libraries/brand/voice.md` - Brand voice guidelines
```

## Notes

- Context files are read-only during skill execution
- Missing optional files should be noted but not block execution
- Missing required files should trigger HALT

---

## Kit-Based Skill Handling (v2.0.0)

If `kit/quickref.md` exists for the skill, this subroutine delegates to `loading/kit-quickref` instead.

### Detection

Check for kit-based structure:
```yaml
kit:
  quickref: kit/quickref.md
```

### Delegation

If `kit/quickref.md` exists:
1. Skip legacy `context-files` processing
2. Dispatch to `loading/kit-quickref` subroutine
3. Log: "Kit-based skill detected, using kit/quickref loading"

### Resolution Priority (Kit-Based Skills)

| Source | Priority | When Loaded |
|--------|----------|-------------|
| `kit/quickref.md` | 1 | Always (default) |
| `kit/contracts.md` | 2 | If exists |
| `kit/templates.md` | 3 | On unit dispatch |
| `libraries/*.md` | 4 | On-demand only |
| `context-files` | 5 | Deprecated fallback |

### Backwards Compatibility

- Skills without `kit/quickref.md` continue using legacy `context-files` loading
- Skills with both `kit` and `context-files` prefer `kit` (log deprecation warning)
- No breaking changes for existing skills
