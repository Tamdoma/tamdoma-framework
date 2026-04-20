# Subroutine: passes/systematic-review

## Purpose

Complete systematic review of all remaining files using 10-category checklist.

## When to Use

Invoke during Phase 4 of test-review-code.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file_paths` | array | Yes | Remaining files to review |
| `file_types` | object | No | Categorization by type |

## Process

### Review Order

1. Review remaining files in logical order
2. **Read tests BEFORE implementation** to understand intended behavior
3. Apply 10-category checklist to each file

### 10-Category Checklist

| Category | What to Check |
|----------|---------------|
| **Design** | Architecture, integration, component interactions |
| **Functionality** | Intended behavior, edge cases, concurrency |
| **Complexity** | Quick to understand? Over-engineered? |
| **Tests** | Included? Correct? Sensible? Simple assertions? |
| **Naming** | Clear names that communicate purpose |
| **Comments** | Explain WHY not WHAT. Clear English. |
| **Style** | Consistent with codebase. Follows guide. |
| **Documentation** | READMEs updated? API docs current? |
| **Security** | Input validation? Injection risks? Auth? |
| **Performance** | Bottlenecks? Inefficient algorithms? Leaks? |

### File Type Scope

- **Code files** (.js, .ts, .py): Full review (all 10 categories)
- **Config files** (.yaml, .json): Correctness and consistency only
- **Documentation** (.md): Excluded unless explicitly requested

### Test First Pattern

For each feature:
1. Read the test file first
2. Understand expected behavior
3. Then review implementation
4. Verify implementation matches test expectations

## Output

Returns findings per file with category and severity.

## Validation

- [ ] Tests read before implementation
- [ ] All 10 categories considered per file
- [ ] Each finding has category assigned
- [ ] Each finding has file:line reference
- [ ] File type scope respected
