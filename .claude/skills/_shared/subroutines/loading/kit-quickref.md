---
name: loading/kit-quickref
type: shared
version: "2.1.0"
description: |
  Default context loader for kit-based skills.
  Loads kit/quickref.md and explains library injection through context_loading.
---

# Kit Quickref Loading

## Purpose

Default context loader for kit-based skills. Loads `kit/quickref.md` automatically. Required libraries are injected by the library-injection hook from the skill's `context_loading` contract.

## When to Use

- At the start of any kit-based skill execution
- Before dispatching to unit subroutines
- When `kit/quickref.md` exists for the skill

## Input

**From Skill Context:**
- Skill folder path (resolved from SKILL.md location)
- Skill frontmatter with `kit`, `libraries`, and `context_loading` configuration

**Optional:**
- `force_library_load`: Array of additive library paths for a specific run

## Process

### Step 1: Load Kit Quickref

Read `kit/quickref.md` from skill folder:

1. Resolve path: `[skill_folder]/kit/quickref.md`
2. Read file contents
3. Parse any frontmatter

**If quickref not found:** HALT with "MISSING_KIT: kit/quickref.md not found"

### Step 2: Load Kit Contracts

If `kit/contracts.md` exists:
1. Read file contents
2. Extract schema definitions and hard rules
3. Store for validation during execution

### Step 3: Understand Library Injection

The hook injects libraries before the worker starts.

**legacy_full**
- Requires every `libraries.required[]` entry to declare `default_load: true`.
- Loads every required library for full skill runs and subroutine runs.
- Preserves the historical all-default-load behavior.

**conditional**
- Rejects `default_load` on `libraries.required[]` entries.
- Requires an explicit selected target: `targets.full` when no subroutine is selected, or `targets.subroutines[partition/name]` when `handoff.subroutines` is non-empty.
- Loads `always.libraries[]` plus the selected target's `libraries[]`.
- Allows explicit empty target entries.
- Blocks unknown or absent selected targets with `library-target-uncovered`; `always` alone does not make a missing target valid.

**force_load**
- `handoff.libraries.force_load[]` is additive after target coverage succeeds.
- It cannot unblock a missing conditional target.

## Block Codes

| Code | Meaning |
|------|---------|
| `library-mode-missing` | Library-bearing skill lacks `context_loading.mode` |
| `library-default-load-required` | `legacy_full` library lacks `default_load: true` |
| `library-default-load-in-conditional` | Conditional library still declares `default_load` |
| `library-inventory-orphan` | Conditional inventory entry is referenced by no load set |
| `library-contract-phantom` | Load set references a library outside `libraries.required[]` |
| `library-target-uncovered` | Selected full or subroutine target has no explicit entry |
| `library-target-token-invalid` | Target key is malformed or points to no subroutine file |
| `library-path-missing` | Referenced library file does not exist |

## Output

- Loaded kit files in memory
- Injected libraries already present in the worker prompt
- Context summary for logging

## Resolution Priority

| Source | Priority | When Loaded |
|--------|----------|-------------|
| `kit/quickref.md` | 1 | Always |
| `kit/contracts.md` | 2 | If exists |
| `kit/templates.md` | 3 | When needed by the skill |
| `context_loading.always.libraries[]` | 4 | Conditional mode only |
| Selected target libraries | 5 | Conditional mode only |
| `libraries.required[]` with `default_load: true` | 6 | Legacy mode only |
| `handoff.libraries.force_load[]` | 7 | Additive after coverage succeeds |

## Validation

- [ ] `kit/quickref.md` exists and loaded
- [ ] Library-bearing skills declare `context_loading.mode`
- [ ] Conditional skills cover every callable target
- [ ] Context report generated
