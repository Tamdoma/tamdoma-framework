---
version: "1.0.0"
skill: [prefix]-[skill-name]
---

# [Skill Name] Quick Reference

Default-loaded context for `[prefix]-[skill-name]`. Provides 80/20 guidance for most execution scenarios.

## Required Libraries

| Library | Purpose |
|---------|---------|
| `libraries/[domain]-reference.md` | [Purpose description] |

**Note:** Libraries are injected at spawn time from the skill's `context_loading` contract. Use `legacy_full` with `default_load: true` for every required library unless complete per-target bindings are supplied.

---

## Decision Tree

### Unit Type Selection

```
Input → Unit Type
─────────────────
[condition 1] → [unit-type-1]
[condition 2] → [unit-type-2]
[condition 3] → [unit-type-3]
default       → [fallback-type]
```

### Kit Usage

**Libraries:** Automatically injected at spawn time via `context_loading`. `legacy_full` gives units full methodology context; `conditional` loads only `always` plus the selected target.

**Quickref purpose:**
- Navigation index to library sections
- Validation shortcuts (quick checks)
- Decision trees for unit-type selection
- Common gotchas to avoid
- Dispatch contract anchor: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
- Subroutines catalog anchor: `/.claude/skills/_shared/common-boilerplate.md#subroutines-catalog`
- Focused-change slot: artifact-producing skills should include `targeted/apply-change` as a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

**NOT for:** Duplicating library content, serving as "lite mode" alternative, being a source of truth for methodology.

---

## Core Principles Summary

These rules are extracted from `libraries/[domain]-reference.md` and MUST be applied in every unit execution. This section provides quick reference for library rules.

### Principle 1: [Name]

**Rule:** [1-2 sentence summary]
**Evidence:** [What to include in output to prove this was applied]

### Principle 2: [Name]

**Rule:** [1-2 sentence summary]
**Evidence:** [What to include in output to prove this was applied]

### Principle 3: [Name]

**Rule:** [1-2 sentence summary]
**Evidence:** [What to include in output to prove this was applied]

[Add more principles as needed - aim for 5-10 core principles]

---

## Validation Shortcuts

### Quick Checks (Run Always)

| Check | Pass Condition | Fail Action |
|-------|----------------|-------------|
| [Check 1] | [Condition] | [Action] |
| [Check 2] | [Condition] | [Action] |
| [Check 3] | [Condition] | [Action] |

### Unit-Specific Checks

**[unit-type-1]:**
- [ ] [Specific check 1]
- [ ] [Specific check 2]

**[unit-type-2]:**
- [ ] [Specific check 1]
- [ ] [Specific check 2]

---

## Deliverable Metadata Boundary (If Applicable)

If the skill produces markdown deliverables consumed by downstream skills:

- Insert `<!-- METADATA -->` on its own line before internal metadata sections
- Keep internal notes (for example handoff or audit notes) below that delimiter
- Follow `/_shared/subroutines/conventions/deliverable-metadata-boundary.md`

---

## Common Gotchas

### 1. [Gotcha Title]

**Problem:** [What goes wrong]
**Fix:** [How to avoid/fix it]

### 2. [Gotcha Title]

**Problem:** [What goes wrong]
**Fix:** [How to avoid/fix it]

### 3. [Gotcha Title]

**Problem:** [What goes wrong]
**Fix:** [How to avoid/fix it]

---

## Unit Templates (Quick Reference)

### [unit-type-1] Structure

```markdown
---
[frontmatter fields]
---

# [Title]

### [Section 1]
[Content pattern]

### [Section 2]
[Content pattern]
```

### [unit-type-2] Structure

```markdown
---
[frontmatter fields]
---

# [Title]

### [Section 1]
[Content pattern]
```

---

## Quickref vs Library Roles

| Quickref (this file) | Library (injected) |
|----------------------|-------------------|
| Navigation index | Full methodology |
| Validation shortcuts | Complete checklists |
| Decision trees | All edge cases |
| Common gotchas | Deep examples |

**Both are loaded at spawn time.** Quickref provides quick navigation and checklists. Library provides full methodology and nuance. Don't duplicate content between them.
