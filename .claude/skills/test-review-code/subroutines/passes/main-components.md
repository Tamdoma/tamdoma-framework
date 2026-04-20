# Subroutine: passes/main-components

## Purpose

Review significant files first to catch design flaws early.

## When to Use

Invoke during Phase 3 of test-review-code.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file_paths` | array | Yes | Files to review |

## Process

### Identify Main Components

Determine the most significant files based on:
- Largest logical changes (not just line count)
- Core business logic modifications
- API surface changes
- Shared utility modifications

### Review Focus Areas

For each main component:

**1. Design:**
- Architecture decisions
- System integration points
- Component interactions
- Separation of concerns

**2. Functionality:**
- Does it achieve intended purpose?
- Edge case handling
- Error scenarios

**3. Complexity:**
- Is it over-engineered?
- Can it be simplified?
- Are there speculative features?

### Major Design Problems

If major design problems exist:
1. Flag immediately with Issue: prefix
2. Note that remaining code may need rework
3. Continue but deprioritize detailed review of dependent code

### Order of Review

1. Entry points (main, index, handlers)
2. Core domain logic
3. Data layer
4. Shared utilities
5. Configuration

## Output

Returns:
- Main components list
- Design findings per component
- Major issues flagged

## Validation

- [ ] Most significant files identified
- [ ] Design reviewed for each
- [ ] Functionality reviewed for each
- [ ] Complexity assessed
- [ ] Major problems flagged immediately
