---
name: loading/kit-quickref
type: shared
version: "2.0.0"
description: |
  Default context loader for kit-based skills.
  Loads kit/quickref.md and required libraries via library injection.
---

# Kit Quickref Loading

## Purpose

Default context loader for kit-based skills. Loads `kit/quickref.md` automatically. Required libraries are injected via the library-injection hook at spawn time.

## When to Use

- At the start of any kit-based skill execution
- Before dispatching to unit subroutines
- When `kit/quickref.md` exists for the skill

## Input

**From Skill Context:**
- Skill folder path (resolved from SKILL.md location)
- Skill frontmatter with `kit` and `libraries` configuration

**Optional:**
- `force_library_load`: Array of library paths to load immediately (for deep reference needs)

## Process

### Step 1: Load Kit Quickref

Read `kit/quickref.md` from skill folder:

1. Resolve path: `[skill_folder]/kit/quickref.md`
2. Read file contents
3. Parse any frontmatter

**If quickref not found:** HALT with "MISSING_KIT: kit/quickref.md not found"

### Step 2: Load Kit Contracts (If Exists)

If `kit/contracts.md` exists:
1. Read file contents
2. Extract schema definitions and hard rules
3. Store for validation during execution

### Step 3: Default and Conditional Library Loading

**Note:** Libraries with `default_load: true` are automatically injected by the library-injection hook at spawn time. This ensures 100% deterministic loading instead of relying on skill prompts.

**3a. Build auto-load list from skill frontmatter:**

```
auto_load_list = []
For each lib in skill.frontmatter.libraries.required:
  If lib.default_load == true:
    auto_load_list.append(lib.path)
```

**3b. Merge with explicit force-load:**

```
effective_force_load = union(force_library_load, auto_load_list)
```

**3c. Load libraries:**

If `effective_force_load` is non-empty:
1. For each library path in `effective_force_load`:
   - Load full library content from `libraries/[name].md`
   - Cache for unit execution
2. Note in context report with "(default_load)" marker for auto-loaded libraries

### Step 4: Report Loaded Context

Return context summary:

```
  CONTEXT LOADED (Kit/Libraries)
==================================
[check] kit/quickref.md (default)
[check] kit/contracts.md (schemas loaded)
[check] libraries/seo-conversion-blueprint.md (default_load: LOADED)

Kit loaded: 2 files (~180 lines)
Libraries: 1 required, 1 loaded (default_load: seo-conversion-blueprint.md)
```

**Note:** Libraries with `default_load: true` show as "LOADED" and are included in the loaded count.

## Output

- Loaded context files in memory
- Context summary for logging

## Token Efficiency

**Default load (quickref only):**
- ~100-150 lines of focused guidance
- No large reference manuals

**On-demand loading:**
- Full libraries loaded only when unit subroutine requests
- Reduces per-unit Task context by 50-70%

## Resolution Priority

| Source | Priority | When Loaded |
|--------|----------|-------------|
| `kit/quickref.md` | 1 | Always (default) |
| `kit/contracts.md` | 2 | If exists |
| `kit/templates.md` | 3 | On unit dispatch |
| `libraries/*.md` (default_load: true) | 4 | Always (injected at spawn) |
| `libraries/*.md` (default_load: false) | 5 | On-demand only |

## Validation

- [ ] `kit/quickref.md` exists and loaded
- [ ] Context report generated

## Notes

- This subroutine replaces `loading/context-files` for kit-based skills
- Libraries with `default_load: true` are injected via the library-injection hook
- Deep library content only loaded when explicitly needed
